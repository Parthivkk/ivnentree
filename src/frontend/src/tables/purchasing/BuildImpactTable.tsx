import { t } from '@lingui/core/macro';
import {
  Alert,
  Button,
  Checkbox,
  Collapse,
  Group,
  NumberInput,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  Title,
  ActionIcon,
  Box
} from '@mantine/core';
import { IconAlertCircle, IconActivity, IconChevronDown, IconChevronRight } from '@tabler/icons-react';
import React, { type ReactNode, useMemo, useState, useEffect } from 'react';

import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { UserRoles } from '@lib/enums/Roles';
import { apiUrl } from '@lib/functions/Api';
import { useTable } from '../../hooks/UseTable';
import { useUserState } from '../../states/UserState';
import type { TableColumn } from '../Column';
import { InvenTreeTable } from '../InvenTreeTable';
// Update the import path below to the correct location of your api instance:
import { api } from '../../App'; // adjust the path as needed
import { notifications } from '@mantine/notifications';

interface BuildData {
  build_id: number;
  build: string;
  description?: string;
  can_fulfill: boolean;
  max_build_possible: number;
  expected_completion_date?: string | null;
  parts: PartData[];
}

interface PartData {
  part?: {
    id: number;
    name: string;
    description?: string;
    MPN?: string;
  };
  required: number;
  allocated: number; // ⭐ ADD THIS
  used_available_stock: number;
  available_stock_total: number;
  used_incoming_stock: number;
  incoming_stock_total: number;
  virtual_stock: number;
  shortfall: number;
  can_fulfill: boolean;
  // Optional list of purchase order references associated with this part
  po_list?: {
    id?: number;
    reference: string;
    received_date?: string;  // ⭐ new
    quantity?: number;
  }[];

  // ⭐ ADD THIS FIELD
  substitutes_used?: {
    sub_part_id: number;
    name: string;
    description?: string;
    MPN?: string;
    used_available_stock: number;
    source: "stock" | "po";
    required: number;
    available_stock_total: number;
    used_incoming_stock: number;
    incoming_stock_total: number;
    virtual_stock: number;
    shortfall: number;
    can_fulfill: boolean;
    po_list?: {
      id?: number;
      reference: string;
      received_date?: string;
      quantity?: number;
    }[];
  }[];
}

interface PendingPO {
  id: number;
  reference: string;
  supplier__name: string;
  target_date: string;
}

interface BuildImpactData {
  results: BuildData[];
  pending_pos: PendingPO[];
}

/*
 * Construct a table listing build impact analysis
 */
export function BuildImpactTable(): ReactNode {
  const table = useTable('buildimpact');
  const user = useUserState();

  // State for build impact data
  const [buildData, setBuildData] = useState<BuildData[]>([]);
  const [pendingPos, setPendingPos] = useState<PendingPO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for expanded rows
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  // State for shortfall assignment
  const [showShortfallAssignment, setShowShortfallAssignment] = useState(false);
  const [selectedPo, setSelectedPo] = useState<string | null>(null);
  const [selectedParts, setSelectedParts] = useState<Set<string>>(new Set());
  const [shortfalls, setShortfalls] = useState<Record<string, number>>({});
  const [expandedPo, setExpandedPo] = useState<Record<string, boolean>>({});
  const [expandedSubPo, setExpandedSubPo] = useState<Record<string, boolean>>({});

  const [prices, setPrices] = useState<Record<string, number>>({});

  const togglePoExpand = (partKey: string) => {
    setExpandedPo(prev => ({ ...prev, [partKey]: !prev[partKey] }));
  };

  const toggleSubPoExpand = (key: string) => {
    setExpandedSubPo(prev => ({ ...prev, [key]: !prev[key] }));
  };
  const getBuildStatus = (build: BuildData) => {
    if (build.can_fulfill) {
      // But still could be fulfilled via PO; detect that:
      const usesPO = build.parts.some(p => (p.used_incoming_stock ?? 0) > 0);
      return usesPO
        ? { label: t`On Order`, color: "orange" }   // fulfilled but needs PO
        : { label: t`In Stock`, color: "green" };  // fulfilled with current stock
    }

    // cannot fulfill: check if any PO exists
    const hasPO = build.parts.some(p => (p.incoming_stock_total ?? 0) > 0);
    const hasStock = build.parts.some(p => (p.used_available_stock ?? 0) > 0);

    if (hasPO) return { label: t`Partially On Order`, color: "yellow" };
    if (hasStock) return { label: t`Partially Stocked`, color: "yellow" };

    return { label: t`Partially Stocked`, color: "yellow" };
  };


  const getPartStatus = (part: PartData) => {
    const shortfall = part.shortfall ?? 0;
    const usedPO = (part.used_incoming_stock ?? 0) > 0;
    const hasPO = (part.incoming_stock_total ?? 0) > 0;
    const usedStock = (part.used_available_stock ?? 0) > 0;

    // ✅ In Stock → fully satisfied WITHOUT any PO dependency
    if (shortfall === 0 && !usedPO && !hasPO) {
      return { label: t`In Stock`, color: "green" };
    }

    // 🟠 On Order → fulfilled BUT depends on PO
    if (shortfall === 0 && (usedPO || hasPO)) {
      return { label: t`On Order`, color: "orange" };
    }

    // 🟡 Partially Stocked → some stock available, no PO yet
    if (shortfall > 0 && usedStock && !hasPO) {
      return { label: t`Partially Stocked`, color: "yellow" };
    }

    // 🟡 Partially On Order → PO exists but still insufficient
    if (shortfall > 0 && hasPO) {
      return { label: t`Partially On Order`, color: "yellow" };
    }

    // Fallback (should not happen)
    return { label: t`Partially Stocked`, color: "yellow" };
  };




  // Load build impact data
  useEffect(() => {
    setLoading(true);
    fetch(apiUrl(ApiEndpoints.build_impact))
      .then(async (res) => {
        const contentType = res.headers.get("Content-Type");
        if (!res.ok || !contentType?.includes("application/json")) {
          const text = await res.text();
          throw new Error(`Unexpected response: ${text}`);
        }
        return res.json();
      })
      .then((data: BuildImpactData) => {
        console.log('✅ Full Build Impact API Response:', data);
        setBuildData(data.results || []);
        setPendingPos(data.pending_pos || []);
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  // Toggle row expansion
  const toggleRowExpansion = (buildId: number) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(buildId)) {
      newExpanded.delete(buildId);
    } else {
      newExpanded.add(buildId);
    }
    setExpandedRows(newExpanded);
  };

  const getPartUrl = (id: number) => `/web/part/${id}/details`;
  const getPoUrl = (id: number) => `/web/purchasing/purchase-order/${id}/`;

  // Construct table columns for build summary
  const tableColumns: TableColumn[] = useMemo(() => {
    return [
      {
        accessor: 'expand',
        title: '',
        sortable: false,
        width: 40,
        render: (record: any) => (
          <ActionIcon
            variant="subtle"
            size="sm"
            onClick={() => toggleRowExpansion(record.build_id)}
          >
            {expandedRows.has(record.build_id) ?
              <IconChevronDown size={16} /> :
              <IconChevronRight size={16} />
            }
          </ActionIcon>
        )
      },
      {
        accessor: 'build_summary',
        title: t`Build Order`,
        sortable: true,
        render: (record: any) => (
          <div
            style={{ cursor: 'pointer' }}
            onClick={() => toggleRowExpansion(record.build_id)}
          >
            <Group gap="md" wrap="nowrap">
              <div>
                <Text fw={500} size="sm">
                  {t`Build:`} {record.build}
                </Text>
                <Group gap="sm">
                  <Text
                    size="xs"
                    c={record.can_fulfill ? 'green' : 'red'}
                    fw={500}
                  >
                    {record.can_fulfill ? '✅ Can Fulfill' : '❌ Cannot Fulfill'}
                  </Text>
                  <Text size="xs" c="blue" fw={500}>
                    {t`Can Builds:`} {record.max_build_possible}
                  </Text>
                </Group>
              </div>
            </Group>
          </div>
        )
      },

    ];
  }, [expandedRows]);

  // Custom row renderer for expanded content
  const renderExpandedRow = (record: any) => {
    if (!expandedRows.has(record.build_id)) return null;

    const buildDetails = buildData.find(b => b.build_id === record.build_id);
    if (!buildDetails) return null;

    return (
      <tr>
        <td colSpan={2}>
          <Box p="md" style={{ backgroundColor: 'var(--mantine-color-gray-0)' }}>
            <Table striped withTableBorder withColumnBorders>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t`Part`}</Table.Th>
                  <Table.Th>{t`Required`}</Table.Th>
                  <Table.Th>{t`Available`}</Table.Th>
                  <Table.Th>{t`Purchased`}</Table.Th>
                  <Table.Th>{t`Virtual Stock`}</Table.Th>
                  <Table.Th>{t`Shortfall`}</Table.Th>
                  <Table.Th>{t`Status`}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {buildDetails.parts.map((part: PartData, idx: number) => (
                  <Table.Tr key={idx}>
                    <Table.Td>
                      <Text fw={500}>{part.part?.name || 'Unknown Part'}</Text>
                    </Table.Td>
                    <Table.Td>{part.required}</Table.Td>
                    <Table.Td>
                      {part.allocated > 0 && (
                        <Text size="xs" c="blue">
                          Allocated: {part.allocated}
                        </Text>
                      )}
                      <Text size="sm">
                        {part.used_available_stock} / {part.available_stock_total}
                      </Text>
                    </Table.Td>

                    <Table.Td>
                      {part.used_incoming_stock} / {part.incoming_stock_total}
                    </Table.Td>
                    <Table.Td>{part.virtual_stock}</Table.Td>
                    <Table.Td>
                      <Text c={part.shortfall > 0 ? 'red' : 'gray'}>
                        {part.shortfall > 0 ? part.shortfall : 0}
                      </Text>
                    </Table.Td>
                    <Table.Td>
                      <Text c={part.can_fulfill ? 'green' : 'red'} fw={500}>
                        {(() => {
                          const status = getPartStatus(part);
                          return (
                            <Text c={status.color} fw={500}>
                              {status.label}
                            </Text>
                          );
                        })()}

                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Box>
        </td>
      </tr>
    );
  };

  // Table actions
  const tableActions = useMemo(() => {
    const can_manage = user.hasChangeRole(UserRoles.purchase_order);

    return [
      <Button
        key="show-shortfall-assignment"
        color="yellow"
        leftSection={<IconAlertCircle size={16} />}
        onClick={() => setShowShortfallAssignment(!showShortfallAssignment)}
        disabled={!can_manage}
      >
        {t`Assign Shortfalls`}
      </Button>
    ];
  }, [user, showShortfallAssignment]);

  // Shortfall assignment functions
  const toggleSelected = (key: string) => {
    const updated = new Set(selectedParts);
    if (updated.has(key)) updated.delete(key);
    else updated.add(key);
    setSelectedParts(updated);
  };

  const updateShortfall = (key: string, value: number) => {
    setShortfalls((prev) => ({ ...prev, [key]: value }));
  };

  const updatePrice = (key: string, value: number) => {
    setPrices(prev => ({ ...prev, [key]: value }));
  };


  if (error) {
    return (
      <Alert icon={<IconAlertCircle size={16} />} title={t`Error`} color="red">
        {t`Failed to load build impact report.`} <br />
        <Text size="xs" mt="xs" c="dimmed">{error}</Text>
      </Alert>
    );
  }

  const shortfallData = useMemo(() => {
    const rows: any[] = [];

    buildData.forEach(build => {
      build.parts.forEach(p => {

        // 1️⃣ MAIN PART SHORTFALL
        if (p.shortfall > 0 && p.part?.id) {
          rows.push({
            key: `${build.build_id}::${p.part.id}`,
            build_name: build.build,
            part_id: p.part.id,
            part_name: p.part.name,
            MPN: p.part.MPN,
            shortfall: p.shortfall,
            is_substitute: false
          });
        }

        // 2️⃣ SUBSTITUTE SHORTFALLS
        if (p.substitutes_used && p.substitutes_used.length > 0) {
          p.substitutes_used.forEach(sub => {
            if (sub.shortfall > 0) {
              rows.push({
                key: `${build.build_id}::${sub.sub_part_id}`,  // ⭐ FIXED
                build_name: build.build,
                part_id: sub.sub_part_id,
                part_name: sub.name,
                MPN: sub.MPN,
                shortfall: sub.shortfall,
                is_substitute: true
              });
            }
          });
        }

      });
    });

    return rows;
  }, [buildData]);

  const partNameByKey: Record<string, string> = {};
  shortfallData.forEach(item => {
    partNameByKey[item.key] = item.part_name;
  });

  const handleAssignShortfalls = () => {
    const payloadShortfalls: Record<string, number> = {};

    // Include actual shortfall values
    buildData.forEach((build) => {
      build.parts.forEach((p) => {

        // MAIN PART
        if (p.shortfall > 0 && p.part?.id) {
          const key = `${build.build_id}::${p.part.id}`;
          payloadShortfalls[key] = shortfalls[key] ?? p.shortfall;
        }

        // SUBSTITUTE PARTS
        if (p.substitutes_used && p.substitutes_used.length > 0) {
          p.substitutes_used.forEach(sub => {
            if (sub.shortfall > 0) {
              const subKey = `${build.build_id}::${sub.sub_part_id}`;
              payloadShortfalls[subKey] = shortfalls[subKey] ?? sub.shortfall;
            }
          });
        }

      });
    });

    api.post(ApiEndpoints.assign_shortfalls, {
      selected_po: selectedPo,
      selected_parts: Array.from(selectedParts),
      ...Object.fromEntries(
        Object.entries(payloadShortfalls).map(([key, val]) => [
          `shortfall_${key.replace("::", "_")}`, val
        ])
      ),
      ...Object.fromEntries(
        Object.entries(prices).map(([key, val]) => [
          `price_${key.replace("::", "_")}`, val
        ])
      ),
    })
      .then((res) => {

        const assigned = res.data.assigned || [];

        const assignedNames = assigned
          .map((item: { build_id: number; part_id: number }) => partNameByKey[`${item.build_id}::${item.part_id}`])
          .filter(Boolean)   // remove undefined
          .join(", ");

        notifications.show({
          title: 'Shortfalls Assigned',
          message: assigned.length > 0
            ? `Assigned: ${assignedNames}`
            : 'Shortfalls assigned successfully.',
          color: 'green',
          autoClose: 4000,
          withBorder: true,
        });

        setShowShortfallAssignment(false);
        setSelectedParts(new Set());
        setSelectedPo(null);
        setShortfalls({});
      })
  };

  if (loading) {
    return (
      <Group justify="center" mt="xl">
        <Text>{t`Loading Build Impact Report...`}</Text>
      </Group>
    );
  }

  if (buildData.length === 0) {
    return (
      <Alert color="yellow" icon={<IconAlertCircle size={16} />}>
        {t`No build orders found.`}
      </Alert>
    );
  }

  return (
    <Stack>
      {/* Main Table */}
      <Table striped withTableBorder withColumnBorders highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th style={{ width: 40 }}></Table.Th>
            <Table.Th>{t`Build Order`}</Table.Th>
            <Table.Th>{t`Description`}</Table.Th>
            <Table.Th>{t`Status`}</Table.Th>
            <Table.Th>{t`Can Build`}</Table.Th>
            <Table.Th>{t`Expected Completion`}</Table.Th> {/* ⭐ NEW COLUMN */}
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {buildData.map((build) => (
            <React.Fragment key={build.build_id}>
              {/* Main row */}
              <Table.Tr>
                <Table.Td>
                  <ActionIcon
                    variant="subtle"
                    size="sm"
                    onClick={() => toggleRowExpansion(build.build_id)}
                  >
                    {expandedRows.has(build.build_id) ? (
                      <IconChevronDown size={16} />
                    ) : (
                      <IconChevronRight size={16} />
                    )}
                  </ActionIcon>
                </Table.Td>
                <Table.Td
                  style={{ cursor: 'pointer' }}
                  onClick={() => toggleRowExpansion(build.build_id)}
                >
                  {build.build}
                </Table.Td>
                                {/* description */}
                <Table.Td>{build.description || '—'}</Table.Td>

                <Table.Td>
                  {(() => {
                    const status = getBuildStatus(build);
                    return (
                      <Text c={status.color} fw={500}>
                        {status.label}
                      </Text>
                    );
                  })()}
                </Table.Td>

                <Table.Td>
                  <Text c="blue" fw={500}>
                    {build.max_build_possible}
                  </Text>
                </Table.Td>
                {/* ⭐ Expected Completion Column */}
                <Table.Td>
                  {build.expected_completion_date === "READY" ? (
                    <Text fw={500} c="green">✔ Ready</Text>
                  ) : build.expected_completion_date === "NO_PO" ? (
                    <Text fw={500} c="red">❌ Insufficient — No PO</Text>
                  ) : build.expected_completion_date === "PARTIAL_PO_WAITING" ? (
                    <Text fw={500} c="orange">⏳ Some PO Missing Dates</Text>
                  ) : build.expected_completion_date === "WAITING_PO_DATE" ? (
                    <Text fw={500} c="orange">⏳ Waiting for PO Date</Text>
                  ) : typeof build.expected_completion_date === "string" ? (
                    <Text fw={500} c="blue">📅 {build.expected_completion_date}</Text>
                  ) : (
                    <Text fw={500} c="gray">Unknown</Text>
                  )}
                </Table.Td>

              </Table.Tr>

              {/* Expanded row (single TR, spans across all columns) */}
              {expandedRows.has(build.build_id) && (
                <Table.Tr>
                  <Table.Td colSpan={5}>
                    <Box
                      p="md"
                      style={{ backgroundColor: 'var(--mantine-color-gray-0)' }}
                    >
                      <Table striped withTableBorder withColumnBorders>
                        <Table.Thead>
                          <Table.Tr>
                            <Table.Th>{t`PO`}</Table.Th>
                            <Table.Th>{t`Part`}</Table.Th>
                            <Table.Th>{t`Description`}</Table.Th>
                            <Table.Th>{t`MPN`}</Table.Th>
                            <Table.Th>{t`Required`}</Table.Th>
                            <Table.Th>{t`Available`}</Table.Th>
                            <Table.Th>{t`Purchased`}</Table.Th>
                            <Table.Th>{t`Virtual Stock`}</Table.Th>
                            <Table.Th>{t`Receive Date`}</Table.Th>  {/* ⭐ NEW COLUMN */}
                            <Table.Th>{t`Shortfall`}</Table.Th>
                            <Table.Th>{t`Status`}</Table.Th>
                          </Table.Tr>
                        </Table.Thead>
                        <Table.Tbody>
                          {build.parts.map((part: PartData, idx: number) => {
                            const partKey = `${build.build_id}_${idx}`;
                            const poList = part.po_list || [];
                            const firstPo = poList[0];
                            const extraPos = poList.slice(1);

                            return (
                              <React.Fragment key={idx}>
                                {/* MAIN PART ROW */}
                                <Table.Tr>
                                  <Table.Td>
                                    {firstPo ? (
                                      <a
                                        href={getPoUrl(firstPo.id ?? 0)}
                                        style={{ color: "var(--mantine-color-blue-7)", textDecoration: "underline" }}
                                      >
                                        #{firstPo.reference}
                                      </a>
                                    ) : (
                                      <Text size="xs" c="dimmed">—</Text>
                                    )}

                                    {extraPos.length > 0 && (
                                      <Text
                                        size="xs"
                                        style={{ cursor: "pointer", color: "var(--mantine-color-blue-7)" }}
                                        onClick={() => togglePoExpand(partKey)}
                                      >
                                        {expandedPo[partKey] ? "▲ Hide" : `+${extraPos.length} more`}
                                      </Text>
                                    )}
                                  </Table.Td>

                                  <Table.Td>
                                    <a
                                      href={getPartUrl(part.part?.id ?? 0)}
                                      style={{ textDecoration: "underline", color: "var(--mantine-color-blue-7)" }}
                                    >
                                      {part.part?.name}
                                    </a>
                                  </Table.Td>

                                  <Table.Td>{part.part?.description ?? "—"}</Table.Td>
                                  <Table.Td>{part.part?.MPN ?? "—"}</Table.Td>
                                  <Table.Td>{part.required}</Table.Td>
                                  <Table.Td>
                                    {part.allocated > 0 && (
                                      <Text size="xs" c="blue">
                                        Allocated: {part.allocated}
                                      </Text>
                                    )}
                                    <Text size="sm">
                                      {part.used_available_stock} / {part.available_stock_total}
                                    </Text>
                                  </Table.Td>

                                  <Table.Td>{part.used_incoming_stock} / {part.incoming_stock_total}</Table.Td>
                                  <Table.Td>{part.virtual_stock}</Table.Td>

                                  <Table.Td>
                                    {!firstPo ? (
                                      <Text size="xs" c="dimmed">—</Text>
                                    ) : firstPo.received_date ? (
                                      <Text c="green">{firstPo.received_date}</Text>
                                    ) : (
                                      <Text c="orange">Pending</Text>
                                    )}
                                  </Table.Td>

                                  <Table.Td>
                                    <Text c={part.shortfall > 0 ? "red" : "gray"} fw={500}>
                                      {part.shortfall || 0}
                                    </Text>
                                  </Table.Td>

                                  <Table.Td>
                                    {(() => {
                                      const status = getPartStatus(part);
                                      return (
                                        <Text c={status.color} fw={500}>
                                          {status.label}
                                        </Text>
                                      );
                                    })()}
                                  </Table.Td>

                                </Table.Tr>

                                {/* ⭐ EXTRA PO ROWS FOR PART */}
                                {expandedPo[partKey] &&
                                  extraPos.map((po, i) => (
                                    <Table.Tr key={`po_${idx}_${i}`} style={{ background: "#f8f9fa" }}>
                                      <Table.Td>
                                        <a
                                          href={getPoUrl(po.id ?? 0)}
                                          style={{ color: "var(--mantine-color-blue-7)", textDecoration: "underline" }}
                                        >
                                          #{po.reference}
                                        </a>
                                      </Table.Td>

                                      <Table.Td colSpan={5}></Table.Td>
                                      <Table.Td>{po.quantity}</Table.Td>
                                      <Table.Td></Table.Td>

                                      <Table.Td>
                                        {po.received_date ? (
                                          <Text c="green">{po.received_date}</Text>
                                        ) : (
                                          <Text c="orange">Pending</Text>
                                        )}
                                      </Table.Td>

                                      <Table.Td colSpan={2}></Table.Td>
                                    </Table.Tr>
                                  ))}

                                {/* SUBSTITUTE ROWS */}
                                {part.substitutes_used && part.substitutes_used.length > 0 &&
                                  part.substitutes_used.map((sub, sIdx) => (
                                    <React.Fragment key={`sub_${idx}_${sIdx}`}>

                                      {/* SUBSTITUTE MAIN ROW */}
                                      <Table.Tr style={{ background: "#eef9ff" }}>
                                        <Table.Td>
                                          {sub.po_list && sub.po_list.length > 0 ? (
                                            <>
                                              <a
                                                href={getPoUrl(sub.po_list[0].id ?? 0)}
                                                style={{ textDecoration: "underline", color: "var(--mantine-color-blue-7)" }}
                                              >
                                                #{sub.po_list[0].reference}
                                              </a>

                                              {/* PO EXPAND */}
                                              {sub.po_list.length > 1 && (
                                                <Text
                                                  size="xs"
                                                  style={{ cursor: "pointer", color: "var(--mantine-color-blue-7)" }}
                                                  onClick={() => toggleSubPoExpand(`sub_${idx}_${sIdx}`)}
                                                >
                                                  {expandedSubPo[`sub_${idx}_${sIdx}`]
                                                    ? "▲ Hide"
                                                    : `+${sub.po_list.length - 1} more`}
                                                </Text>
                                              )}
                                            </>
                                          ) : (
                                            <Text size="xs" c="dimmed">—</Text>
                                          )}
                                        </Table.Td>

                                        <Table.Td>
                                          <Text fw={600} c="blue">↳ Substitute:</Text>
                                          <a
                                            href={getPartUrl(sub.sub_part_id)}
                                            style={{ textDecoration: "underline", color: "var(--mantine-color-blue-7)" }}
                                          >
                                            {sub.name}
                                          </a>
                                        </Table.Td>

                                        <Table.Td>{sub.description || "—"}</Table.Td>
                                        <Table.Td>{sub.MPN || "—"}</Table.Td>
                                        <Table.Td>{sub.required ?? "—"}</Table.Td>
                                        <Table.Td>{sub.used_available_stock} / {sub.available_stock_total}</Table.Td>
                                        <Table.Td>{sub.used_incoming_stock ?? 0} / {sub.incoming_stock_total ?? "—"}</Table.Td>
                                        <Table.Td>{sub.virtual_stock ?? sub.virtual_stock}</Table.Td>

                                        <Table.Td>
                                          {sub.po_list?.length ? (
                                            sub.po_list[0].received_date ? (
                                              <Text c="green">{sub.po_list[0].received_date}</Text>
                                            ) : (
                                              <Text c="orange">Pending</Text>
                                            )
                                          ) : (
                                            <Text size="xs" c="dimmed">—</Text>
                                          )}
                                        </Table.Td>

                                        <Table.Td>
                                          <Text c={sub.shortfall > 0 ? "red" : "gray"} fw={500}>
                                            {sub.shortfall ?? 0}
                                          </Text>
                                        </Table.Td>

                                        <Table.Td>
                                          {(() => {
                                            const status = getPartStatus({
                                              // normalize substitute into PartData shape
                                              shortfall: sub.shortfall ?? 0,
                                              used_available_stock: sub.used_available_stock ?? 0,
                                              used_incoming_stock: sub.used_incoming_stock ?? 0,
                                              incoming_stock_total: sub.incoming_stock_total ?? 0,
                                            } as PartData);

                                            return (
                                              <Text c={status.color} fw={500}>
                                                {status.label}
                                              </Text>
                                            );
                                          })()}
                                        </Table.Td>

                                      </Table.Tr>

                                      {/* SUBSTITUTE EXTRA PO ROWS — INSERTED HERE */}
                                      {expandedSubPo[`sub_${idx}_${sIdx}`] &&
                                        sub.po_list?.slice(1).map((po, i) => (
                                          <Table.Tr key={`subpo_${idx}_${sIdx}_${i}`} style={{ background: "#f0f7ff" }}>

                                            {/* PO NUMBER */}
                                            <Table.Td>
                                              <a
                                                href={getPoUrl(po.id ?? 0)}
                                                style={{ textDecoration: "underline", color: "var(--mantine-color-blue-7)" }}
                                              >
                                                #{po.reference}
                                              </a>
                                            </Table.Td>

                                            <Table.Td colSpan={5}></Table.Td>

                                            <Table.Td>{po.quantity}</Table.Td>
                                            <Table.Td></Table.Td>

                                            <Table.Td>
                                              {po.received_date ? (
                                                <Text c="green">{po.received_date}</Text>
                                              ) : (
                                                <Text c="orange">Pending</Text>
                                              )}
                                            </Table.Td>

                                            <Table.Td colSpan={2}></Table.Td>
                                          </Table.Tr>
                                        ))}

                                    </React.Fragment>
                                  ))}


                              </React.Fragment>

                            );
                          })}
                        </Table.Tbody>
                      </Table>
                    </Box>
                  </Table.Td>
                </Table.Tr>
              )}
            </React.Fragment>
          ))}
        </Table.Tbody>
      </Table>


      {/* Table Actions */}
      <Group justify="flex-end">
        {user.hasChangeRole(UserRoles.purchase_order) && (
          <Button
            color="yellow"
            leftSection={<IconAlertCircle size={16} />}
            onClick={() => setShowShortfallAssignment(!showShortfallAssignment)}
          >
            {t`Assign Shortfalls`}
          </Button>
        )}
      </Group>

      {/* Shortfall Assignment Section */}
      <Collapse in={showShortfallAssignment}>
        <Paper withBorder shadow="xs" p="md" mt="md">
          <Title order={4} mb="sm">
            {t`Assign Shortfalls to Purchase Order`}
          </Title>

          <Select
            label={t`Select Pending Purchase Order`}
            placeholder={t`Choose...`}
            data={pendingPos.map((po: PendingPO) => ({
              value: String(po.id),
              label: `#${po.reference} — ${po.supplier__name} — ${po.target_date}`
            }))}
            value={selectedPo}
            onChange={setSelectedPo}
            required
            mb="md"
          />

          {shortfallData.length > 0 ? (
            <>
              <Group mb="md">
                <Checkbox
                  label={t`Select All`}
                  onChange={(e) => {
                    const checked = e.currentTarget.checked;
                    const allKeys = shortfallData.map((item) => item.key);
                    setSelectedParts(new Set(checked ? allKeys : []));
                  }}
                />
              </Group>

              {/* Table instead of Stack */}
              <Table striped withTableBorder withColumnBorders highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th style={{ width: 50 }}></Table.Th>
                    <Table.Th>{t`Build`}</Table.Th>
                    <Table.Th>{t`Part`}</Table.Th>
                    <Table.Th>{t`MPN`}</Table.Th>
                    <Table.Th style={{ width: 120 }}>{t`Shortfall`}</Table.Th>
                    <Table.Th>{t`Unit Price`}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {shortfallData.map((item) => (
                    <Table.Tr
                      key={item.key}
                      style={{
                        backgroundColor: item.is_substitute ? "#f0f7ff" : "white"
                      }}
                    >
                      <Table.Td>
                        <Checkbox
                          checked={selectedParts.has(item.key)}
                          onChange={() => toggleSelected(item.key)}
                        />
                      </Table.Td>

                      <Table.Td>
                        <Text size="sm" fw={500}>
                          {item.build_name}
                        </Text>
                      </Table.Td>

                      <Table.Td>
                        {item.is_substitute ? (
                          <Text fw={600} c="blue">↳ Substitute:</Text>
                        ) : null}
                        <a
                          href={getPartUrl(item.part_id)}
                          style={{ textDecoration: "underline", color: "var(--mantine-color-blue-7)" }}
                        >
                          {item.part_name}
                        </a>
                      </Table.Td>

                      <Table.Td>
                        <Text size="sm">{item.MPN ?? "—"}</Text>
                      </Table.Td>

                      <Table.Td>
                        <NumberInput
                          size="xs"
                          w={100}
                          min={0}
                          value={shortfalls[item.key] ?? item.shortfall}
                          onChange={(val) => updateShortfall(item.key, Number(val))}
                        />
                      </Table.Td>

                      <Table.Td>
                        <NumberInput
                          size="xs"
                          w={100}
                          min={0}
                          value={prices[item.key] ?? 0}
                          onChange={(val) => updatePrice(item.key, Number(val))}
                        />
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>

              <Group mt="md" justify="flex-end">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowShortfallAssignment(false);
                    setSelectedParts(new Set());
                    setSelectedPo(null);
                    setShortfalls({});
                  }}
                >
                  {t`Cancel`}
                </Button>
                <Button
                  onClick={handleAssignShortfalls}
                  disabled={!selectedPo || selectedParts.size === 0}
                >
                  {t`Assign to Purchase Order`}
                </Button>
              </Group>
            </>
          ) : (
            <Alert color="blue" icon={<IconAlertCircle size={16} />}>
              {t`No shortfalls found to assign.`}
            </Alert>
          )}
        </Paper>
      </Collapse>

    </Stack>
  );
}

export default function BuildImpactReport() {
  return <BuildImpactTable />;
}