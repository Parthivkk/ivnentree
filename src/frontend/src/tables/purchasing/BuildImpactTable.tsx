// import { t } from '@lingui/core/macro';
// import {
//   Alert,
//   Button,
//   Checkbox,
//   Collapse,
//   Group,
//   NumberInput,
//   Paper,
//   Select,
//   Stack,
//   Table,
//   Text,
//   Title,
//   ActionIcon,
//   Box
// } from '@mantine/core';
// import { IconAlertCircle, IconActivity, IconChevronDown, IconChevronRight } from '@tabler/icons-react';
// import React, { type ReactNode, useMemo, useState, useEffect } from 'react';

// import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
// import { ModelType } from '@lib/enums/ModelType';
// import { UserRoles } from '@lib/enums/Roles';
// import { apiUrl } from '@lib/functions/Api';
// import { useTable } from '../../hooks/UseTable';
// import { useUserState } from '../../states/UserState';
// import type { TableColumn } from '../Column';
// import { InvenTreeTable } from '../InvenTreeTable';
// // Update the import path below to the correct location of your api instance:
// import { api } from '../../App'; // adjust the path as needed
// import { notifications } from '@mantine/notifications';

// interface BuildData {
//   build_id: number;
//   build: string;
//   description?: string;
//   can_fulfill: boolean;
//   max_build_possible: number;
//   expected_completion_date?: string | null;
//   parts: PartData[];
// }

// interface PartData {
//   part?: {
//     id: number;
//     name: string;
//     description?: string;
//     MPN?: string;
//   };
//   required: number;
//   allocated: number; // ⭐ ADD THIS
//   used_available_stock: number;
//   available_stock_total: number;
//   used_incoming_stock: number;
//   incoming_stock_total: number;
//   virtual_stock: number;
//   shortfall: number;
//   can_fulfill: boolean;
//   // Optional list of purchase order references associated with this part
//   po_list?: {
//     id?: number;
//     reference: string;
//     received_date?: string;  // ⭐ new
//     quantity?: number;
//   }[];

//   // ⭐ ADD THIS FIELD
//   substitutes_used?: {
//     sub_part_id: number;
//     name: string;
//     description?: string;
//     MPN?: string;
//     used_available_stock: number;
//     source: "stock" | "po";
//     required: number;
//     available_stock_total: number;
//     used_incoming_stock: number;
//     incoming_stock_total: number;
//     virtual_stock: number;
//     shortfall: number;
//     can_fulfill: boolean;
//     po_list?: {
//       id?: number;
//       reference: string;
//       received_date?: string;
//       quantity?: number;
//     }[];
//   }[];
// }

// interface PendingPO {
//   id: number;
//   reference: string;
//   supplier__name: string;
//   target_date: string;
// }

// interface BuildImpactData {
//   results: BuildData[];
//   pending_pos: PendingPO[];
// }

// /*
//  * Construct a table listing build impact analysis
//  */
// export function BuildImpactTable(): ReactNode {
//   const table = useTable('buildimpact');
//   const user = useUserState();

//   // State for build impact data
//   const [buildData, setBuildData] = useState<BuildData[]>([]);
//   const [pendingPos, setPendingPos] = useState<PendingPO[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   // State for expanded rows
//   const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

//   // State for shortfall assignment
//   const [showShortfallAssignment, setShowShortfallAssignment] = useState(false);
//   const [selectedPo, setSelectedPo] = useState<string | null>(null);
//   const [selectedParts, setSelectedParts] = useState<Set<string>>(new Set());
//   const [shortfalls, setShortfalls] = useState<Record<string, number>>({});
//   const [expandedPo, setExpandedPo] = useState<Record<string, boolean>>({});
//   const [expandedSubPo, setExpandedSubPo] = useState<Record<string, boolean>>({});

//   const [prices, setPrices] = useState<Record<string, number>>({});

//   const togglePoExpand = (partKey: string) => {
//     setExpandedPo(prev => ({ ...prev, [partKey]: !prev[partKey] }));
//   };

//   const toggleSubPoExpand = (key: string) => {
//     setExpandedSubPo(prev => ({ ...prev, [key]: !prev[key] }));
//   };
//   const getBuildStatus = (build: BuildData) => {
//     if (build.can_fulfill) {
//       // But still could be fulfilled via PO; detect that:
//       const usesPO = build.parts.some(p => (p.used_incoming_stock ?? 0) > 0);
//       return usesPO
//         ? { label: t`On Order`, color: "orange" }   // fulfilled but needs PO
//         : { label: t`In Stock`, color: "green" };  // fulfilled with current stock
//     }

//     // cannot fulfill: check if any PO exists
//     const hasPO = build.parts.some(p => (p.incoming_stock_total ?? 0) > 0);
//     const hasStock = build.parts.some(p => (p.used_available_stock ?? 0) > 0);

//     if (hasPO) return { label: t`Partially On Order`, color: "yellow" };
//     if (hasStock) return { label: t`Partially Stocked`, color: "yellow" };

//     return { label: t`Partially Stocked`, color: "yellow" };
//   };


//   const getPartStatus = (part: PartData) => {
//     const shortfall = part.shortfall ?? 0;
//     const usedStock = (part.used_available_stock ?? 0) > 0;
//     const hasStock = (part.available_stock_total ?? 0) > 0;
//     const usedPO = (part.used_incoming_stock ?? 0) > 0;
//     const hasPO = (part.incoming_stock_total ?? 0) > 0;

//     // 1️⃣ In Stock — magavana j nathi
//     if (shortfall === 0 && !usedPO && !hasPO) {
//       return { label: t`In Stock`, color: "green" };
//     }

//     // 3️⃣ On Order — complete thai jase, PO che
//     if (shortfall === 0 && (usedPO || hasPO)) {
//       return { label: t`On Order`, color: "orange" };
//     }

//     // 2️⃣ Partially Stocked — thodak stock che, PO nathi
//     if (shortfall > 0 && (usedStock || hasStock) && !hasPO) {
//       return { label: t`Partially Stocked`, color: "yellow" };
//     }

//     // 4️⃣ Partially On Order — PO che pan sufficient nathi
//     if (shortfall > 0 && hasPO) {
//       return { label: t`Partially On Order`, color: "yellow" };
//     }

//     // 5️⃣ Not Stocked — na stock, na PO
//     if (shortfall > 0 && !hasStock && !hasPO) {
//       return { label: t`Not Stocked`, color: "red" };
//     }

//     // Fallback (should never hit)
//     return { label: t`Not Stocked`, color: "red" };
//   };





//   // Load build impact data
//   useEffect(() => {
//     setLoading(true);
//     fetch(apiUrl(ApiEndpoints.build_impact))
//       .then(async (res) => {
//         const contentType = res.headers.get("Content-Type");
//         if (!res.ok || !contentType?.includes("application/json")) {
//           const text = await res.text();
//           throw new Error(`Unexpected response: ${text}`);
//         }
//         return res.json();
//       })
//       .then((data: BuildImpactData) => {
//         console.log('✅ Full Build Impact API Response:', data);
//         setBuildData(data.results || []);
//         setPendingPos(data.pending_pos || []);
//         setError(null);
//       })
//       .catch((err) => {
//         setError(err.message);
//       })
//       .finally(() => setLoading(false));
//   }, []);

//   // Toggle row expansion
//   const toggleRowExpansion = (buildId: number) => {
//     const newExpanded = new Set(expandedRows);
//     if (newExpanded.has(buildId)) {
//       newExpanded.delete(buildId);
//     } else {
//       newExpanded.add(buildId);
//     }
//     setExpandedRows(newExpanded);
//   };

//   const getPartUrl = (id: number) => `/web/part/${id}/details`;
//   const getPoUrl = (id: number) => `/web/purchasing/purchase-order/${id}/`;

//   // Construct table columns for build summary
//   const tableColumns: TableColumn[] = useMemo(() => {
//     return [
//       {
//         accessor: 'expand',
//         title: '',
//         sortable: false,
//         width: 40,
//         render: (record: any) => (
//           <ActionIcon
//             variant="subtle"
//             size="sm"
//             onClick={() => toggleRowExpansion(record.build_id)}
//           >
//             {expandedRows.has(record.build_id) ?
//               <IconChevronDown size={16} /> :
//               <IconChevronRight size={16} />
//             }
//           </ActionIcon>
//         )
//       },
//       {
//         accessor: 'build_summary',
//         title: t`Build Order`,
//         sortable: true,
//         render: (record: any) => (
//           <div
//             style={{ cursor: 'pointer' }}
//             onClick={() => toggleRowExpansion(record.build_id)}
//           >
//             <Group gap="md" wrap="nowrap">
//               <div>
//                 <Text fw={500} size="sm">
//                   {t`Build:`} {record.build}
//                 </Text>
//                 <Group gap="sm">
//                   <Text
//                     size="xs"
//                     c={record.can_fulfill ? 'green' : 'red'}
//                     fw={500}
//                   >
//                     {record.can_fulfill ? '✅ Can Fulfill' : '❌ Cannot Fulfill'}
//                   </Text>
//                   <Text size="xs" c="blue" fw={500}>
//                     {t`Can Builds:`} {record.max_build_possible}
//                   </Text>
//                 </Group>
//               </div>
//             </Group>
//           </div>
//         )
//       },

//     ];
//   }, [expandedRows]);

//   // Custom row renderer for expanded content
//   const renderExpandedRow = (record: any) => {
//     if (!expandedRows.has(record.build_id)) return null;

//     const buildDetails = buildData.find(b => b.build_id === record.build_id);
//     if (!buildDetails) return null;

//     return (
//       <tr>
//         <td colSpan={2}>
//           <Box p="md" style={{ backgroundColor: 'var(--mantine-color-gray-0)' }}>
//             <Table striped withTableBorder withColumnBorders>
//               <Table.Thead>
//                 <Table.Tr>
//                   <Table.Th>{t`Part`}</Table.Th>
//                   <Table.Th>{t`Required`}</Table.Th>
//                   <Table.Th>{t`Available`}</Table.Th>
//                   <Table.Th>{t`Purchased`}</Table.Th>
//                   <Table.Th>{t`Virtual Stock`}</Table.Th>
//                   <Table.Th>{t`Shortfall`}</Table.Th>
//                   <Table.Th>{t`Status`}</Table.Th>
//                 </Table.Tr>
//               </Table.Thead>
//               <Table.Tbody>
//                 {buildDetails.parts.map((part: PartData, idx: number) => (
//                   <Table.Tr key={idx}>
//                     <Table.Td>
//                       <Text fw={500}>{part.part?.name || 'Unknown Part'}</Text>
//                     </Table.Td>
//                     <Table.Td>{part.required}</Table.Td>
//                     <Table.Td>
//                       {part.allocated > 0 && (
//                         <Text size="xs" c="blue">
//                           Allocated: {part.allocated}
//                         </Text>
//                       )}
//                       <Text size="sm">
//                         {part.used_available_stock} / {part.available_stock_total}
//                       </Text>
//                     </Table.Td>

//                     <Table.Td>
//                       {part.used_incoming_stock} / {part.incoming_stock_total}
//                     </Table.Td>
//                     <Table.Td>{part.virtual_stock}</Table.Td>
//                     <Table.Td>
//                       <Text c={part.shortfall > 0 ? 'red' : 'gray'}>
//                         {part.shortfall > 0 ? part.shortfall : 0}
//                       </Text>
//                     </Table.Td>
//                     <Table.Td>
//                       <Text c={part.can_fulfill ? 'green' : 'red'} fw={500}>
//                         {(() => {
//                           const status = getPartStatus(part);
//                           return (
//                             <Text c={status.color} fw={500}>
//                               {status.label}
//                             </Text>
//                           );
//                         })()}

//                       </Text>
//                     </Table.Td>
//                   </Table.Tr>
//                 ))}
//               </Table.Tbody>
//             </Table>
//           </Box>
//         </td>
//       </tr>
//     );
//   };

//   // Table actions
//   const tableActions = useMemo(() => {
//     const can_manage = user.hasChangeRole(UserRoles.purchase_order);

//     return [
//       <Button
//         key="show-shortfall-assignment"
//         color="yellow"
//         leftSection={<IconAlertCircle size={16} />}
//         onClick={() => setShowShortfallAssignment(!showShortfallAssignment)}
//         disabled={!can_manage}
//       >
//         {t`Assign Shortfalls`}
//       </Button>
//     ];
//   }, [user, showShortfallAssignment]);

//   // Shortfall assignment functions
//   const toggleSelected = (key: string) => {
//     const updated = new Set(selectedParts);
//     if (updated.has(key)) updated.delete(key);
//     else updated.add(key);
//     setSelectedParts(updated);
//   };

//   const updateShortfall = (key: string, value: number) => {
//     setShortfalls((prev) => ({ ...prev, [key]: value }));
//   };

//   const updatePrice = (key: string, value: number) => {
//     setPrices(prev => ({ ...prev, [key]: value }));
//   };


//   if (error) {
//     return (
//       <Alert icon={<IconAlertCircle size={16} />} title={t`Error`} color="red">
//         {t`Failed to load build impact report.`} <br />
//         <Text size="xs" mt="xs" c="dimmed">{error}</Text>
//       </Alert>
//     );
//   }

//   const shortfallData = useMemo(() => {
//     const rows: any[] = [];

//     buildData.forEach(build => {
//       build.parts.forEach(p => {

//         // 1️⃣ MAIN PART SHORTFALL
//         if (p.shortfall > 0 && p.part?.id) {
//           rows.push({
//             key: `${build.build_id}::${p.part.id}`,
//             build_name: build.build,
//             part_id: p.part.id,
//             part_name: p.part.name,
//             MPN: p.part.MPN,
//             shortfall: p.shortfall,
//             is_substitute: false
//           });
//         }

//         // 2️⃣ SUBSTITUTE SHORTFALLS
//         if (p.substitutes_used && p.substitutes_used.length > 0) {
//           p.substitutes_used.forEach(sub => {
//             if (sub.shortfall > 0) {
//               rows.push({
//                 key: `${build.build_id}::${sub.sub_part_id}`,  // ⭐ FIXED
//                 build_name: build.build,
//                 part_id: sub.sub_part_id,
//                 part_name: sub.name,
//                 MPN: sub.MPN,
//                 shortfall: sub.shortfall,
//                 is_substitute: true
//               });
//             }
//           });
//         }

//       });
//     });

//     return rows;
//   }, [buildData]);

//   const partNameByKey: Record<string, string> = {};
//   shortfallData.forEach(item => {
//     partNameByKey[item.key] = item.part_name;
//   });

//   const handleAssignShortfalls = () => {
//     const payloadShortfalls: Record<string, number> = {};

//     // Include actual shortfall values
//     buildData.forEach((build) => {
//       build.parts.forEach((p) => {

//         // MAIN PART
//         if (p.shortfall > 0 && p.part?.id) {
//           const key = `${build.build_id}::${p.part.id}`;
//           payloadShortfalls[key] = shortfalls[key] ?? p.shortfall;
//         }

//         // SUBSTITUTE PARTS
//         if (p.substitutes_used && p.substitutes_used.length > 0) {
//           p.substitutes_used.forEach(sub => {
//             if (sub.shortfall > 0) {
//               const subKey = `${build.build_id}::${sub.sub_part_id}`;
//               payloadShortfalls[subKey] = shortfalls[subKey] ?? sub.shortfall;
//             }
//           });
//         }

//       });
//     });

//     api.post(ApiEndpoints.assign_shortfalls, {
//       selected_po: selectedPo,
//       selected_parts: Array.from(selectedParts),
//       ...Object.fromEntries(
//         Object.entries(payloadShortfalls).map(([key, val]) => [
//           `shortfall_${key.replace("::", "_")}`, val
//         ])
//       ),
//       ...Object.fromEntries(
//         Object.entries(prices).map(([key, val]) => [
//           `price_${key.replace("::", "_")}`, val
//         ])
//       ),
//     })
//       .then((res) => {

//         const assigned = res.data.assigned || [];

//         const assignedNames = assigned
//           .map((item: { build_id: number; part_id: number }) => partNameByKey[`${item.build_id}::${item.part_id}`])
//           .filter(Boolean)   // remove undefined
//           .join(", ");

//         notifications.show({
//           title: 'Shortfalls Assigned',
//           message: assigned.length > 0
//             ? `Assigned: ${assignedNames}`
//             : 'Shortfalls assigned successfully.',
//           color: 'green',
//           autoClose: 4000,
//           withBorder: true,
//         });

//         setShowShortfallAssignment(false);
//         setSelectedParts(new Set());
//         setSelectedPo(null);
//         setShortfalls({});
//       })
//   };

//   if (loading) {
//     return (
//       <Group justify="center" mt="xl">
//         <Text>{t`Loading Build Impact Report...`}</Text>
//       </Group>
//     );
//   }

//   if (buildData.length === 0) {
//     return (
//       <Alert color="yellow" icon={<IconAlertCircle size={16} />}>
//         {t`No build orders found.`}
//       </Alert>
//     );
//   }

//   return (
//     <Stack>
//       {/* Main Table */}
//       <Table striped withTableBorder withColumnBorders highlightOnHover>
//         <Table.Thead>
//           <Table.Tr>
//             <Table.Th style={{ width: 40 }}></Table.Th>
//             <Table.Th>{t`Build Order`}</Table.Th>
//             <Table.Th>{t`Description`}</Table.Th>
//             <Table.Th>{t`Status`}</Table.Th>
//             <Table.Th>{t`Can Build`}</Table.Th>
//             <Table.Th>{t`Expected Completion`}</Table.Th> {/* ⭐ NEW COLUMN */}
//           </Table.Tr>
//         </Table.Thead>
//         <Table.Tbody>
//           {buildData.map((build) => (
//             <React.Fragment key={build.build_id}>
//               {/* Main row */}
//               <Table.Tr>
//                 <Table.Td>
//                   <ActionIcon
//                     variant="subtle"
//                     size="sm"
//                     onClick={() => toggleRowExpansion(build.build_id)}
//                   >
//                     {expandedRows.has(build.build_id) ? (
//                       <IconChevronDown size={16} />
//                     ) : (
//                       <IconChevronRight size={16} />
//                     )}
//                   </ActionIcon>
//                 </Table.Td>
//                 <Table.Td
//                   style={{ cursor: 'pointer' }}
//                   onClick={() => toggleRowExpansion(build.build_id)}
//                 >
//                   {build.build}
//                 </Table.Td>
//                                 {/* description */}
//                 <Table.Td>{build.description || '—'}</Table.Td>

//                 <Table.Td>
//                   {(() => {
//                     const status = getBuildStatus(build);
//                     return (
//                       <Text c={status.color} fw={500}>
//                         {status.label}
//                       </Text>
//                     );
//                   })()}
//                 </Table.Td>

//                 <Table.Td>
//                   <Text c="blue" fw={500}>
//                     {build.max_build_possible}
//                   </Text>
//                 </Table.Td>
//                 {/* ⭐ Expected Completion Column */}
//                 <Table.Td>
//                   {build.expected_completion_date === "READY" ? (
//                     <Text fw={500} c="green">✔ Ready</Text>
//                   ) : build.expected_completion_date === "NO_PO" ? (
//                     <Text fw={500} c="red">❌ Insufficient — No PO</Text>
//                   ) : build.expected_completion_date === "PARTIAL_PO_WAITING" ? (
//                     <Text fw={500} c="orange">⏳ Some PO Missing Dates</Text>
//                   ) : build.expected_completion_date === "WAITING_PO_DATE" ? (
//                     <Text fw={500} c="orange">⏳ Waiting for PO Date</Text>
//                   ) : typeof build.expected_completion_date === "string" ? (
//                     <Text fw={500} c="blue">📅 {build.expected_completion_date}</Text>
//                   ) : (
//                     <Text fw={500} c="gray">Unknown</Text>
//                   )}
//                 </Table.Td>

//               </Table.Tr>

//               {/* Expanded row (single TR, spans across all columns) */}
//               {expandedRows.has(build.build_id) && (
//                 <Table.Tr>
//                   <Table.Td colSpan={5}>
//                     <Box
//                       p="md"
//                       style={{ backgroundColor: 'var(--mantine-color-gray-0)' }}
//                     >
//                       <Table striped withTableBorder withColumnBorders>
//                         <Table.Thead>
//                           <Table.Tr>
//                             <Table.Th>{t`PO`}</Table.Th>
//                             <Table.Th>{t`Part`}</Table.Th>
//                             <Table.Th>{t`Description`}</Table.Th>
//                             <Table.Th>{t`MPN`}</Table.Th>
//                             <Table.Th>{t`Required`}</Table.Th>
//                             <Table.Th>{t`Available`}</Table.Th>
//                             <Table.Th>{t`Purchased`}</Table.Th>
//                             <Table.Th>{t`Virtual Stock`}</Table.Th>
//                             <Table.Th>{t`Receive Date`}</Table.Th>  {/* ⭐ NEW COLUMN */}
//                             <Table.Th>{t`Shortfall`}</Table.Th>
//                             <Table.Th>{t`Status`}</Table.Th>
//                           </Table.Tr>
//                         </Table.Thead>
//                         <Table.Tbody>
//                           {build.parts.map((part: PartData, idx: number) => {
//                             const partKey = `${build.build_id}_${idx}`;
//                             const poList = part.po_list || [];
//                             const firstPo = poList[0];
//                             const extraPos = poList.slice(1);

//                             return (
//                               <React.Fragment key={idx}>
//                                 {/* MAIN PART ROW */}
//                                 <Table.Tr>
//                                   <Table.Td>
//                                     {firstPo ? (
//                                       <a
//                                         href={getPoUrl(firstPo.id ?? 0)}
//                                         style={{ color: "var(--mantine-color-blue-7)", textDecoration: "underline" }}
//                                       >
//                                         #{firstPo.reference}
//                                       </a>
//                                     ) : (
//                                       <Text size="xs" c="dimmed">—</Text>
//                                     )}

//                                     {extraPos.length > 0 && (
//                                       <Text
//                                         size="xs"
//                                         style={{ cursor: "pointer", color: "var(--mantine-color-blue-7)" }}
//                                         onClick={() => togglePoExpand(partKey)}
//                                       >
//                                         {expandedPo[partKey] ? "▲ Hide" : `+${extraPos.length} more`}
//                                       </Text>
//                                     )}
//                                   </Table.Td>

//                                   <Table.Td>
//                                     <a
//                                       href={getPartUrl(part.part?.id ?? 0)}
//                                       style={{ textDecoration: "underline", color: "var(--mantine-color-blue-7)" }}
//                                     >
//                                       {part.part?.name}
//                                     </a>
//                                   </Table.Td>

//                                   <Table.Td>{part.part?.description ?? "—"}</Table.Td>
//                                   <Table.Td>{part.part?.MPN ?? "—"}</Table.Td>
//                                   <Table.Td>{part.required}</Table.Td>
//                                   <Table.Td>
//                                     {part.allocated > 0 && (
//                                       <Text size="xs" c="blue">
//                                         Allocated: {part.allocated}
//                                       </Text>
//                                     )}
//                                     <Text size="sm">
//                                       {part.used_available_stock} / {part.available_stock_total}
//                                     </Text>
//                                   </Table.Td>

//                                   <Table.Td>{part.used_incoming_stock} / {part.incoming_stock_total}</Table.Td>
//                                   <Table.Td>{part.virtual_stock}</Table.Td>

//                                   <Table.Td>
//                                     {!firstPo ? (
//                                       <Text size="xs" c="dimmed">—</Text>
//                                     ) : firstPo.received_date ? (
//                                       <Text c="green">{firstPo.received_date}</Text>
//                                     ) : (
//                                       <Text c="orange">Pending</Text>
//                                     )}
//                                   </Table.Td>

//                                   <Table.Td>
//                                     <Text c={part.shortfall > 0 ? "red" : "gray"} fw={500}>
//                                       {part.shortfall || 0}
//                                     </Text>
//                                   </Table.Td>

//                                   <Table.Td>
//                                     {(() => {
//                                       const status = getPartStatus(part);
//                                       return (
//                                         <Text c={status.color} fw={500}>
//                                           {status.label}
//                                         </Text>
//                                       );
//                                     })()}
//                                   </Table.Td>

//                                 </Table.Tr>

//                                 {/* ⭐ EXTRA PO ROWS FOR PART */}
//                                 {expandedPo[partKey] &&
//                                   extraPos.map((po, i) => (
//                                     <Table.Tr key={`po_${idx}_${i}`} style={{ background: "#f8f9fa" }}>
//                                       <Table.Td>
//                                         <a
//                                           href={getPoUrl(po.id ?? 0)}
//                                           style={{ color: "var(--mantine-color-blue-7)", textDecoration: "underline" }}
//                                         >
//                                           #{po.reference}
//                                         </a>
//                                       </Table.Td>

//                                       <Table.Td colSpan={5}></Table.Td>
//                                       <Table.Td>{po.quantity}</Table.Td>
//                                       <Table.Td></Table.Td>

//                                       <Table.Td>
//                                         {po.received_date ? (
//                                           <Text c="green">{po.received_date}</Text>
//                                         ) : (
//                                           <Text c="orange">Pending</Text>
//                                         )}
//                                       </Table.Td>

//                                       <Table.Td colSpan={2}></Table.Td>
//                                     </Table.Tr>
//                                   ))}

//                                 {/* SUBSTITUTE ROWS */}
//                                 {part.substitutes_used && part.substitutes_used.length > 0 &&
//                                   part.substitutes_used.map((sub, sIdx) => (
//                                     <React.Fragment key={`sub_${idx}_${sIdx}`}>

//                                       {/* SUBSTITUTE MAIN ROW */}
//                                       <Table.Tr style={{ background: "#eef9ff" }}>
//                                         <Table.Td>
//                                           {sub.po_list && sub.po_list.length > 0 ? (
//                                             <>
//                                               <a
//                                                 href={getPoUrl(sub.po_list[0].id ?? 0)}
//                                                 style={{ textDecoration: "underline", color: "var(--mantine-color-blue-7)" }}
//                                               >
//                                                 #{sub.po_list[0].reference}
//                                               </a>

//                                               {/* PO EXPAND */}
//                                               {sub.po_list.length > 1 && (
//                                                 <Text
//                                                   size="xs"
//                                                   style={{ cursor: "pointer", color: "var(--mantine-color-blue-7)" }}
//                                                   onClick={() => toggleSubPoExpand(`sub_${idx}_${sIdx}`)}
//                                                 >
//                                                   {expandedSubPo[`sub_${idx}_${sIdx}`]
//                                                     ? "▲ Hide"
//                                                     : `+${sub.po_list.length - 1} more`}
//                                                 </Text>
//                                               )}
//                                             </>
//                                           ) : (
//                                             <Text size="xs" c="dimmed">—</Text>
//                                           )}
//                                         </Table.Td>

//                                         <Table.Td>
//                                           <Text fw={600} c="blue">↳ Substitute:</Text>
//                                           <a
//                                             href={getPartUrl(sub.sub_part_id)}
//                                             style={{ textDecoration: "underline", color: "var(--mantine-color-blue-7)" }}
//                                           >
//                                             {sub.name}
//                                           </a>
//                                         </Table.Td>

//                                         <Table.Td>{sub.description || "—"}</Table.Td>
//                                         <Table.Td>{sub.MPN || "—"}</Table.Td>
//                                         <Table.Td>{sub.required ?? "—"}</Table.Td>
//                                         <Table.Td>{sub.used_available_stock} / {sub.available_stock_total}</Table.Td>
//                                         <Table.Td>{sub.used_incoming_stock ?? 0} / {sub.incoming_stock_total ?? "—"}</Table.Td>
//                                         <Table.Td>{sub.virtual_stock ?? sub.virtual_stock}</Table.Td>

//                                         <Table.Td>
//                                           {sub.po_list?.length ? (
//                                             sub.po_list[0].received_date ? (
//                                               <Text c="green">{sub.po_list[0].received_date}</Text>
//                                             ) : (
//                                               <Text c="orange">Pending</Text>
//                                             )
//                                           ) : (
//                                             <Text size="xs" c="dimmed">—</Text>
//                                           )}
//                                         </Table.Td>

//                                         <Table.Td>
//                                           <Text c={sub.shortfall > 0 ? "red" : "gray"} fw={500}>
//                                             {sub.shortfall ?? 0}
//                                           </Text>
//                                         </Table.Td>

//                                         <Table.Td>
//                                           {(() => {
//                                             const status = getPartStatus({
//                                               // normalize substitute into PartData shape
//                                               shortfall: sub.shortfall ?? 0,
//                                               used_available_stock: sub.used_available_stock ?? 0,
//                                               used_incoming_stock: sub.used_incoming_stock ?? 0,
//                                               incoming_stock_total: sub.incoming_stock_total ?? 0,
//                                             } as PartData);

//                                             return (
//                                               <Text c={status.color} fw={500}>
//                                                 {status.label}
//                                               </Text>
//                                             );
//                                           })()}
//                                         </Table.Td>

//                                       </Table.Tr>

//                                       {/* SUBSTITUTE EXTRA PO ROWS — INSERTED HERE */}
//                                       {expandedSubPo[`sub_${idx}_${sIdx}`] &&
//                                         sub.po_list?.slice(1).map((po, i) => (
//                                           <Table.Tr key={`subpo_${idx}_${sIdx}_${i}`} style={{ background: "#f0f7ff" }}>

//                                             {/* PO NUMBER */}
//                                             <Table.Td>
//                                               <a
//                                                 href={getPoUrl(po.id ?? 0)}
//                                                 style={{ textDecoration: "underline", color: "var(--mantine-color-blue-7)" }}
//                                               >
//                                                 #{po.reference}
//                                               </a>
//                                             </Table.Td>

//                                             <Table.Td colSpan={5}></Table.Td>

//                                             <Table.Td>{po.quantity}</Table.Td>
//                                             <Table.Td></Table.Td>

//                                             <Table.Td>
//                                               {po.received_date ? (
//                                                 <Text c="green">{po.received_date}</Text>
//                                               ) : (
//                                                 <Text c="orange">Pending</Text>
//                                               )}
//                                             </Table.Td>

//                                             <Table.Td colSpan={2}></Table.Td>
//                                           </Table.Tr>
//                                         ))}

//                                     </React.Fragment>
//                                   ))}


//                               </React.Fragment>

//                             );
//                           })}
//                         </Table.Tbody>
//                       </Table>
//                     </Box>
//                   </Table.Td>
//                 </Table.Tr>
//               )}
//             </React.Fragment>
//           ))}
//         </Table.Tbody>
//       </Table>


//       {/* Table Actions */}
//       <Group justify="flex-end">
//         {user.hasChangeRole(UserRoles.purchase_order) && (
//           <Button
//             color="yellow"
//             leftSection={<IconAlertCircle size={16} />}
//             onClick={() => setShowShortfallAssignment(!showShortfallAssignment)}
//           >
//             {t`Assign Shortfalls`}
//           </Button>
//         )}
//       </Group>

//       {/* Shortfall Assignment Section */}
//       <Collapse in={showShortfallAssignment}>
//         <Paper withBorder shadow="xs" p="md" mt="md">
//           <Title order={4} mb="sm">
//             {t`Assign Shortfalls to Purchase Order`}
//           </Title>

//           <Select
//             label={t`Select Pending Purchase Order`}
//             placeholder={t`Choose...`}
//             data={pendingPos.map((po: PendingPO) => ({
//               value: String(po.id),
//               label: `#${po.reference} — ${po.supplier__name} — ${po.target_date}`
//             }))}
//             value={selectedPo}
//             onChange={setSelectedPo}
//             required
//             mb="md"
//           />

//           {shortfallData.length > 0 ? (
//             <>
//               <Group mb="md">
//                 <Checkbox
//                   label={t`Select All`}
//                   onChange={(e) => {
//                     const checked = e.currentTarget.checked;
//                     const allKeys = shortfallData.map((item) => item.key);
//                     setSelectedParts(new Set(checked ? allKeys : []));
//                   }}
//                 />
//               </Group>

//               {/* Table instead of Stack */}
//               <Table striped withTableBorder withColumnBorders highlightOnHover>
//                 <Table.Thead>
//                   <Table.Tr>
//                     <Table.Th style={{ width: 50 }}></Table.Th>
//                     <Table.Th>{t`Build`}</Table.Th>
//                     <Table.Th>{t`Part`}</Table.Th>
//                     <Table.Th>{t`MPN`}</Table.Th>
//                     <Table.Th style={{ width: 120 }}>{t`Shortfall`}</Table.Th>
//                     <Table.Th>{t`Unit Price`}</Table.Th>
//                   </Table.Tr>
//                 </Table.Thead>
//                 <Table.Tbody>
//                   {shortfallData.map((item) => (
//                     <Table.Tr
//                       key={item.key}
//                       style={{
//                         backgroundColor: item.is_substitute ? "#f0f7ff" : "white"
//                       }}
//                     >
//                       <Table.Td>
//                         <Checkbox
//                           checked={selectedParts.has(item.key)}
//                           onChange={() => toggleSelected(item.key)}
//                         />
//                       </Table.Td>

//                       <Table.Td>
//                         <Text size="sm" fw={500}>
//                           {item.build_name}
//                         </Text>
//                       </Table.Td>

//                       <Table.Td>
//                         {item.is_substitute ? (
//                           <Text fw={600} c="blue">↳ Substitute:</Text>
//                         ) : null}
//                         <a
//                           href={getPartUrl(item.part_id)}
//                           style={{ textDecoration: "underline", color: "var(--mantine-color-blue-7)" }}
//                         >
//                           {item.part_name}
//                         </a>
//                       </Table.Td>

//                       <Table.Td>
//                         <Text size="sm">{item.MPN ?? "—"}</Text>
//                       </Table.Td>

//                       <Table.Td>
//                         <NumberInput
//                           size="xs"
//                           w={100}
//                           min={0}
//                           value={shortfalls[item.key] ?? item.shortfall}
//                           onChange={(val) => updateShortfall(item.key, Number(val))}
//                         />
//                       </Table.Td>

//                       <Table.Td>
//                         <NumberInput
//                           size="xs"
//                           w={100}
//                           min={0}
//                           value={prices[item.key] ?? 0}
//                           onChange={(val) => updatePrice(item.key, Number(val))}
//                         />
//                       </Table.Td>
//                     </Table.Tr>
//                   ))}
//                 </Table.Tbody>
//               </Table>

//               <Group mt="md" justify="flex-end">
//                 <Button
//                   variant="outline"
//                   onClick={() => {
//                     setShowShortfallAssignment(false);
//                     setSelectedParts(new Set());
//                     setSelectedPo(null);
//                     setShortfalls({});
//                   }}
//                 >
//                   {t`Cancel`}
//                 </Button>
//                 <Button
//                   onClick={handleAssignShortfalls}
//                   disabled={!selectedPo || selectedParts.size === 0}
//                 >
//                   {t`Assign to Purchase Order`}
//                 </Button>
//               </Group>
//             </>
//           ) : (
//             <Alert color="blue" icon={<IconAlertCircle size={16} />}>
//               {t`No shortfalls found to assign.`}
//             </Alert>
//           )}
//         </Paper>
//       </Collapse>

//     </Stack>
//   );
// }

// export default function BuildImpactReport() {
//   return <BuildImpactTable />;
// }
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
  Box,
  TextInput,
  Badge,
  SegmentedControl,
  Tooltip,
  ThemeIcon,
  Divider,
  Pagination,
  MantineColor,
  Center,
  rem
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import {
  IconAlertCircle,
  IconChevronDown,
  IconChevronRight,
  IconSearch,
  IconFilter,
  IconCheck,
  IconArrowRight,
  IconPackage,
  IconReplace,
  IconX
} from '@tabler/icons-react';
import React, { type ReactNode, useMemo, useState, useEffect, memo, useCallback } from 'react';

import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { apiUrl } from '@lib/functions/Api';
import { useUserState } from '../../states/UserState';
import { UserRoles } from '@lib/enums/Roles';
import { api } from '../../App';
import { notifications } from '@mantine/notifications';

// --- 1. INTERFACES ---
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
  allocated: number;
  used_available_stock: number;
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

interface StatusBadgeProps {
  label: string;
  color: MantineColor;
  variant: 'light' | 'outline' | 'filled' | 'dot' | 'transparent';
  code: 'ok' | 'ordered' | 'issue';
}

// --- 2. ISOLATED SEARCH COMPONENT ---
const TableSearch = memo(({ onSearch }: { onSearch: (query: string) => void }) => {
  const [value, setValue] = useState('');
  const [debounced] = useDebouncedValue(value, 300);

  useEffect(() => {
    onSearch(debounced);
  }, [debounced, onSearch]);

  return (
    <TextInput
      placeholder={t`Search by Build, Part Name or MPN...`}
      leftSection={<IconSearch size={16} />}
      value={value}
      onChange={(e) => setValue(e.currentTarget.value)}
      size="sm"
    />
  );
});

// --- 3. HELPER FUNCTIONS ---

const getPartStatus = (part: PartData): StatusBadgeProps => {
  const shortfall = part.shortfall ?? 0;
  const usedStock = (part.used_available_stock ?? 0) > 0;
  const hasStock = (part.available_stock_total ?? 0) > 0;
  const usedPO = (part.used_incoming_stock ?? 0) > 0;
  const hasPO = (part.incoming_stock_total ?? 0) > 0;

  // 1. In Stock ("magavana j nath e")
  if (shortfall === 0 && !usedPO && !hasPO) {
    return { label: t`IN STOCK`, color: "green", variant: "light", code: 'ok' };
  }

  // 3. On Order ("complete stock thai jase")
  if (shortfall === 0 && (usedPO || hasPO)) {
    return { label: t`ON ORDER`, color: "blue", variant: "light", code: 'ordered' };
  }

  // 4. Partially On Order ("po generate thayo che pan sufficient nathi")
  if (shortfall > 0 && hasPO) {
    return { label: t`PARTIALLY ON ORDER`, color: "orange", variant: "outline", code: 'issue' };
  }

  // 2. Partially Stocked ("thodak padya che, magavaana baki che")
  if (shortfall > 0 && (usedStock || hasStock) && !hasPO) {
    return { label: t`PARTIALLY STOCKED`, color: "yellow", variant: "outline", code: 'issue' };
  }

  // 5. Missing / Not Stocked ("stock 0 and not order")
  return { label: t`NOT STOCKED`, color: "red", variant: "filled", code: 'issue' };
};

const getBuildStatus = (build: BuildData): StatusBadgeProps => {
  // If can fulfill fully
  if (build.can_fulfill) {
    const usesPO = build.parts.some(p => (p.used_incoming_stock ?? 0) > 0);
    return usesPO
      ? { label: t`ON ORDER`, color: "blue", variant: "light", code: 'ordered' }
      : { label: t`IN STOCK`, color: "green", variant: "light", code: 'ok' };
  }

  // If cannot fulfill, check what we have
  const hasPO = build.parts.some(p => (p.incoming_stock_total ?? 0) > 0);
  const hasStock = build.parts.some(p => (p.used_available_stock ?? 0) > 0);

  // If any critical missing part exists (Red status), mark build as Not Stocked
  const hasCriticalMissing = build.parts.some(p => p.shortfall > 0 && (p.available_stock_total ?? 0) === 0 && (p.incoming_stock_total ?? 0) === 0);
  if (hasCriticalMissing) {
    return { label: t`NOT STOCKED`, color: "red", variant: "outline", code: 'issue' };
  }

  if (hasPO) return { label: t`PARTIALLY ON ORDER`, color: "orange", variant: "outline", code: 'issue' };
  if (hasStock) return { label: t`PARTIALLY STOCKED`, color: "yellow", variant: "outline", code: 'issue' };

  return { label: t`NOT STOCKED`, color: "red", variant: "outline", code: 'issue' };
};

const DescriptionCell = ({ text }: { text?: string }) => {
  if (!text) return <Text c="dimmed" size="xs">—</Text>;
  return (
    <Tooltip
      label={text}
      multiline
      w={220}
      withArrow
      position="top-start"
      transitionProps={{ duration: 200 }}
    >
      <Text truncate size="sm" c="dimmed" style={{ cursor: 'help' }}>{text}</Text>
    </Tooltip>
  );
};

// --- 4. MEMOIZED ROW COMPONENT ---
const BuildRow = memo(({
  build,
  isExpanded,
  onToggleExpand,
  expandedPo,
  onTogglePo,
  expandedSubPo,
  onToggleSubPo,
  getPoUrl,
  getPartUrl
}: any) => {
  const buildStatus = getBuildStatus(build);

  const [partFilter, setPartFilter] = useState<string>('all');

  const counts = useMemo(() => {
    let issue = 0, ordered = 0, ok = 0;
    build.parts.forEach((p: PartData) => {
      const c = getPartStatus(p).code;
      if (c === 'issue') issue++;
      else if (c === 'ordered') ordered++;
      else ok++;
    });
    return { issue, ordered, ok };
  }, [build.parts]);

  const visibleParts = useMemo(() => {
    if (partFilter === 'all') return build.parts;
    return build.parts.filter((part: PartData) => {
      const status = getPartStatus(part);
      if (partFilter === 'issue') return status.code === 'issue';
      if (partFilter === 'ordered') return status.code === 'ordered';
      if (partFilter === 'ok') return status.code === 'ok';
      return true;
    });
  }, [build.parts, partFilter]);

  return (
    <React.Fragment>
      {/* Main Row */}
      <Table.Tr style={{ transition: 'background-color 0.2s' }} bg={isExpanded ? "var(--mantine-color-gray-0)" : undefined}>
        <Table.Td>
          <ActionIcon variant="transparent" color="gray" onClick={() => onToggleExpand(build.build_id)}>
            {isExpanded ? <IconChevronDown size={18} /> : <IconChevronRight size={18} />}
          </ActionIcon>
        </Table.Td>
        <Table.Td style={{ cursor: 'pointer' }} onClick={() => onToggleExpand(build.build_id)}>
          <Text fw={700} size="sm" c="blue.7">{build.build}</Text>
        </Table.Td>
        <Table.Td style={{ maxWidth: 300 }}>
          <DescriptionCell text={build.description} />
        </Table.Td>
        <Table.Td>
          <Badge color={buildStatus.color} variant={buildStatus.variant} radius="sm" size="sm">
            {buildStatus.label}
          </Badge>
        </Table.Td>
        <Table.Td>
          <Group gap={4}>
            <Badge variant="outline" color="dark" size="md" circle style={{ borderWidth: 1 }}>
              {build.max_build_possible}
            </Badge>
          </Group>
        </Table.Td>
        <Table.Td>
          {build.expected_completion_date === "READY" ? (
            <Group gap={6}>
              <ThemeIcon color="green" variant="transparent" size="sm"><IconCheck /></ThemeIcon>
              <Text c="teal.8" fw={700} size="sm">Ready</Text>
            </Group>
          ) : build.expected_completion_date === "NO_PO" ? (
            <Group gap={6}>
              <ThemeIcon color="red" variant="transparent" size="sm"><IconX /></ThemeIcon>
              <Text c="red.8" fw={600} size="sm">No PO</Text>
            </Group>
          ) : typeof build.expected_completion_date === "string" ? (
            <Text size="sm" fw={600} c="blue.8">{build.expected_completion_date}</Text>
          ) : (
            <Text c="dimmed" size="sm">—</Text>
          )}
        </Table.Td>
      </Table.Tr>

      {/* Expanded Inner Table */}
      {isExpanded && (
        <Table.Tr>
          <Table.Td colSpan={6} p={0} style={{ borderBottom: '1px solid var(--mantine-color-gray-3)' }}>
            <Box style={{ borderLeft: '4px solid var(--mantine-color-blue-filled)' }}>

              {/* Inner Filter Control Header */}
              <Group justify="space-between" p="sm" bg="gray.0" style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}>
                <Group gap={10}>
                  <Text size="xs" fw={800} c="dimmed" tt="uppercase" style={{ letterSpacing: 0.5 }}>{t`Part List`}</Text>
                  <Badge size="sm" color="gray" variant="filled" radius="xl">{build.parts.length}</Badge>
                </Group>
                <SegmentedControl
                  size="xs"
                  radius="sm"
                  value={partFilter}
                  onChange={setPartFilter}
                  bg="white"
                  data={[
                    { label: t`All`, value: 'all' },
                    {
                      label: (
                        <Group gap={6} align="center">
                          <Text size="xs">{t`Issues`}</Text>
                          {counts.issue > 0 && <Box w={6} h={6} bg="red" style={{ borderRadius: '50%' }} />}
                        </Group>
                      ), value: 'issue'
                    },
                    {
                      label: (
                        <Group gap={6} align="center">
                          <Text size="xs">{t`On Order`}</Text>
                          {counts.ordered > 0 && <Box w={6} h={6} bg="blue" style={{ borderRadius: '50%' }} />}
                        </Group>
                      ), value: 'ordered'
                    },
                    {
                      label: (
                        <Group gap={6} align="center">
                          <Text size="xs">{t`Ready`}</Text>
                          {counts.ok > 0 && <Box w={6} h={6} bg="teal" style={{ borderRadius: '50%' }} />}
                        </Group>
                      ), value: 'ok'
                    },
                  ]}
                />
              </Group>

              {/* Inner Table */}
              <Table verticalSpacing="xs" bg="white">
                <Table.Thead bg="gray.0">
                  <Table.Tr>
                    <Table.Th style={{ width: 130 }} fz="xs" fw={700}>{t`PO Ref`}</Table.Th>
                    <Table.Th style={{ width: 160 }} fz="xs" fw={700}>{t`Part`}</Table.Th>
                    <Table.Th style={{ maxWidth: 250 }} fz="xs" fw={700}>{t`Description`}</Table.Th>
                    <Table.Th style={{ width: 140 }} fz="xs" fw={700}>{t`MPN`}</Table.Th>
                    <Table.Th style={{ width: 70 }} fz="xs" fw={700}>{t`Req.`}</Table.Th>
                    <Table.Th fz="xs" fw={700}>{t`Stock`}</Table.Th>
                    <Table.Th fz="xs" fw={700}>{t`On Order`}</Table.Th>
                    <Table.Th fz="xs" fw={700}>{t`Virtual Stock`}</Table.Th> {/* ⭐ ADDED */}
                    <Table.Th fz="xs" fw={700}>{t`Received`}</Table.Th> {/* ⭐ ADDED */}
                    <Table.Th style={{ width: 80 }} fz="xs" fw={700}>{t`Shortfall`}</Table.Th>
                    <Table.Th style={{ width: 150 }} fz="xs" fw={700}>{t`Status`}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {visibleParts.length === 0 ? (
                    <Table.Tr>
                      <Table.Td colSpan={11}>
                        <Center p="xl">
                          <Stack align="center" gap={5}>
                            <ThemeIcon variant="light" color="gray" size="lg"><IconSearch size={20} /></ThemeIcon>
                            <Text c="dimmed" size="sm">{t`No parts match this filter.`}</Text>
                          </Stack>
                        </Center>
                      </Table.Td>
                    </Table.Tr>
                  ) : visibleParts.map((part: PartData, idx: number) => {
                    const partStatus = getPartStatus(part);
                    const partKey = `${build.build_id}_${idx}`;
                    const poList = part.po_list || [];
                    const firstPo = poList[0];
                    const extraPos = poList.slice(1);

                    return (
                      <React.Fragment key={idx}>
                        <Table.Tr style={{ borderBottom: '1px solid #f1f3f5' }}>
                          <Table.Td>
                            {firstPo ? (
                              <Group gap={4}>
                                <a href={getPoUrl(firstPo.id ?? 0)} style={{ color: "var(--mantine-color-blue-6)", textDecoration: 'none', fontWeight: 600, fontSize: '13px' }}>#{firstPo.reference}</a>
                                {extraPos.length > 0 && (
                                  <ActionIcon size="xs" variant="transparent" onClick={() => onTogglePo(partKey)}>
                                    {expandedPo[partKey] ? <IconChevronDown size={12} /> : <Text size="xs" c="blue" fw={700}>+{extraPos.length}</Text>}
                                  </ActionIcon>
                                )}
                              </Group>
                            ) : <Text c="dimmed" size="xs">—</Text>}
                          </Table.Td>
                          <Table.Td>
                            <Group gap={8} wrap="nowrap">
                              <ThemeIcon size="sm" variant="light" color="gray" radius="sm"><IconPackage size={14} /></ThemeIcon>
                              <a href={getPartUrl(part.part?.id ?? 0)} style={{ color: "var(--mantine-color-dark-8)", fontWeight: 600, textDecoration: 'none', fontSize: '13px' }}>
                                {part.part?.name}
                              </a>
                            </Group>
                          </Table.Td>
                          <Table.Td style={{ maxWidth: 250 }}><DescriptionCell text={part.part?.description} /></Table.Td>
                          <Table.Td><Text fz="xs" c="dimmed">{part.part?.MPN || '—'}</Text></Table.Td>
                          <Table.Td><Text size="sm">{part.required}</Text></Table.Td>
                          <Table.Td>
                            <Text size="sm">{part.used_available_stock} / {part.available_stock_total}</Text>
                            {part.allocated > 0 && <Text size="xs" c="blue" fw={500}>Alloc: {part.allocated}</Text>}
                          </Table.Td>
                          <Table.Td>{part.used_incoming_stock} / {part.incoming_stock_total}</Table.Td>

                          {/* ⭐ NEW COLUMN: Virtual Stock */}
                          <Table.Td><Text size="sm">{part.virtual_stock}</Text></Table.Td>
                          {/* ⭐ NEW COLUMN: Received Date */}
                          <Table.Td>
                            {firstPo?.received_date ? <Text c="teal" size="sm">{firstPo.received_date}</Text> : <Text c="dimmed" size="sm">—</Text>}
                          </Table.Td>

                          <Table.Td>
                            <Text fw={part.shortfall > 0 ? 700 : 400} c={part.shortfall > 0 ? 'red.7' : 'dimmed'}>
                              {part.shortfall || 0}
                            </Text>
                          </Table.Td>
                          <Table.Td>
                            <Badge size="xs" variant={partStatus.variant} color={partStatus.color} radius="sm">{partStatus.label}</Badge>
                          </Table.Td>
                        </Table.Tr>

                        {/* Extra PO Rows */}
                        {expandedPo[partKey] && extraPos.map((po, i) => (
                          <Table.Tr key={`po_${idx}_${i}`} bg="gray.0">
                            <Table.Td><a href={getPoUrl(po.id ?? 0)} style={{ color: "var(--mantine-color-blue-6)", fontSize: '12px' }}>#{po.reference}</a></Table.Td>
                            <Table.Td colSpan={5}><Text size="xs" fs="italic" c="dimmed">Additional PO Line</Text></Table.Td>
                            <Table.Td>{po.quantity}</Table.Td>
                            <Table.Td colSpan={4} />
                          </Table.Tr>
                        ))}

                        {/* Substitutes */}
                        {part.substitutes_used?.map((sub, sIdx) => {
                          const subKey = `sub_${idx}_${sIdx}`;
                          const subStatus = getPartStatus({
                            shortfall: sub.shortfall ?? 0,
                            used_available_stock: sub.used_available_stock ?? 0,
                            used_incoming_stock: sub.used_incoming_stock ?? 0,
                            incoming_stock_total: sub.incoming_stock_total ?? 0,
                          } as any);

                          return (
                            <React.Fragment key={subKey}>
                              <Table.Tr bg="indigo.0">
                                <Table.Td>{sub.po_list && sub.po_list.length > 0 ? (<Group gap={4}><a href={getPoUrl(sub.po_list[0].id ?? 0)} style={{ color: "var(--mantine-color-indigo-7)", fontWeight: 600 }}>#{sub.po_list[0].reference}</a>{sub.po_list.length > 1 && (<ActionIcon size="xs" variant="transparent" onClick={() => onToggleSubPo(subKey)}>{expandedSubPo[subKey] ? <IconChevronDown size={12} /> : <Text size="xs" c="indigo" fw={700}>+{sub.po_list.length - 1}</Text>}</ActionIcon>)}</Group>) : <Text c="dimmed" size="xs">—</Text>}</Table.Td>
                                <Table.Td><Group gap={6} wrap="nowrap"><IconArrowRight size={14} style={{ color: 'var(--mantine-color-indigo-4)' }} /><a href={getPartUrl(sub.sub_part_id)} style={{ color: "var(--mantine-color-indigo-9)", fontWeight: 500, fontSize: '13px' }}>{sub.name}</a></Group></Table.Td>
                                <Table.Td style={{ maxWidth: 250 }}><DescriptionCell text={sub.description} /></Table.Td>
                                <Table.Td><Text fz="xs" c="indigo.7">{sub.MPN || '—'}</Text></Table.Td>
                                <Table.Td>{sub.required}</Table.Td>
                                <Table.Td>{sub.used_available_stock} / {sub.available_stock_total}</Table.Td>
                                <Table.Td>{sub.used_incoming_stock} / {sub.incoming_stock_total}</Table.Td>

                                {/* ⭐ NEW COLUMN: Virtual Stock (Sub) */}
                                <Table.Td><Text size="sm">{sub.virtual_stock}</Text></Table.Td>
                                {/* ⭐ NEW COLUMN: Received Date (Sub) */}
                                <Table.Td>
                                  {sub.po_list?.[0]?.received_date ? <Text c="teal" size="sm">{sub.po_list[0].received_date}</Text> : <Text c="dimmed" size="sm">—</Text>}
                                </Table.Td>

                                <Table.Td><Text c={sub.shortfall > 0 ? 'red' : 'dimmed'}>{sub.shortfall}</Text></Table.Td>
                                <Table.Td><Badge size="xs" variant={subStatus.variant} color={subStatus.color}>{subStatus.label}</Badge></Table.Td>
                              </Table.Tr>
                              {expandedSubPo[subKey] && sub.po_list?.slice(1).map((po, i) => (
                                <Table.Tr key={`subpo_${subKey}_${i}`} bg="indigo.0">
                                  <Table.Td><a href={getPoUrl(po.id ?? 0)} style={{ color: "var(--mantine-color-indigo-6)" }}>#{po.reference}</a></Table.Td>
                                  <Table.Td colSpan={7}></Table.Td>
                                  <Table.Td>{po.received_date ? <Text c="teal" size="xs">{po.received_date}</Text> : <Text c="dimmed" size="xs">Pending</Text>}</Table.Td>
                                  <Table.Td>{po.quantity}</Table.Td>
                                  <Table.Td colSpan={1} />
                                </Table.Tr>
                              ))}
                            </React.Fragment>
                          );
                        })}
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
  );
});

// --- 5. MAIN COMPONENT ---
export function BuildImpactTable(): ReactNode {
  const user = useUserState();

  // State
  const [buildData, setBuildData] = useState<BuildData[]>([]);
  const [pendingPos, setPendingPos] = useState<PendingPO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [activeSearchQuery, setActiveSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string | null>('all');

  // Pagination
  const [activePage, setPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Expansion States
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
  const [expandedPo, setExpandedPo] = useState<Record<string, boolean>>({});
  const [expandedSubPo, setExpandedSubPo] = useState<Record<string, boolean>>({});

  // Assignment States
  const [showShortfallAssignment, setShowShortfallAssignment] = useState(false);
  const [selectedPo, setSelectedPo] = useState<string | null>(null);
  const [selectedParts, setSelectedParts] = useState<Set<string>>(new Set());
  const [shortfalls, setShortfalls] = useState<Record<string, number>>({});
  const [prices, setPrices] = useState<Record<string, number>>({});

  // Callbacks
  const getPartUrl = (id: number) => `/web/part/${id}/details`;
  const getPoUrl = (id: number) => `/web/purchasing/purchase-order/${id}/`;

  const toggleRowExpansion = useCallback((buildId: number) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(buildId)) next.delete(buildId);
      else next.add(buildId);
      return next;
    });
  }, []);

  const togglePoExpand = useCallback((partKey: string) => {
    setExpandedPo(prev => ({ ...prev, [partKey]: !prev[partKey] }));
  }, []);

  const toggleSubPoExpand = useCallback((key: string) => {
    setExpandedSubPo(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  // Update search query only when the child component debounces it
  const handleSearchChange = useCallback((query: string) => {
    setActiveSearchQuery(query);
    setPage(1);
  }, []);

  // Load Data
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
        setBuildData(data.results || []);
        setPendingPos(data.pending_pos || []);
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, []);

  // Filter Logic
  const filteredBuilds = useMemo(() => {
    return buildData.filter((build) => {
      const query = activeSearchQuery.toLowerCase();

      const matchBuild =
        build.build.toLowerCase().includes(query) ||
        (build.description || '').toLowerCase().includes(query);

      const matchParts = build.parts.some((p) => {
        const partName = (p.part?.name || '').toLowerCase();
        const partMPN = (p.part?.MPN || '').toLowerCase();

        if (partName.includes(query) || partMPN.includes(query)) return true;

        if (p.substitutes_used) {
          return p.substitutes_used.some(sub =>
            sub.name.toLowerCase().includes(query) ||
            (sub.MPN || '').toLowerCase().includes(query)
          );
        }
        return false;
      });

      const matchText = matchBuild || matchParts;

      let matchStatus = true;
      if (statusFilter === 'fulfillable') matchStatus = build.can_fulfill;
      if (statusFilter === 'unfulfillable') matchStatus = !build.can_fulfill;

      return matchText && matchStatus;
    });
  }, [buildData, activeSearchQuery, statusFilter]);

  // Pagination Logic
  const paginatedBuilds = useMemo(() => {
    const start = (activePage - 1) * ITEMS_PER_PAGE;
    return filteredBuilds.slice(start, start + ITEMS_PER_PAGE);
  }, [activePage, filteredBuilds]);

  useEffect(() => {
    setPage(1);
  }, [activeSearchQuery, statusFilter]);

  // Assignment Logic
  const shortfallData = useMemo(() => {
    const rows: any[] = [];
    buildData.forEach(build => {
      build.parts.forEach(p => {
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
        if (p.substitutes_used && p.substitutes_used.length > 0) {
          p.substitutes_used.forEach(sub => {
            if (sub.shortfall > 0) {
              rows.push({
                key: `${build.build_id}::${sub.sub_part_id}`,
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
  shortfallData.forEach(item => { partNameByKey[item.key] = item.part_name; });

  const toggleSelected = (key: string) => {
    const updated = new Set(selectedParts);
    if (updated.has(key)) updated.delete(key); else updated.add(key);
    setSelectedParts(updated);
  };

  const updateShortfall = (key: string, value: number) => {
    setShortfalls((prev) => ({ ...prev, [key]: value }));
  };

  const updatePrice = (key: string, value: number) => {
    setPrices(prev => ({ ...prev, [key]: value }));
  };

  const handleAssignShortfalls = () => {
    const payloadShortfalls: Record<string, number> = {};
    buildData.forEach((build) => {
      build.parts.forEach((p) => {
        if (p.shortfall > 0 && p.part?.id) {
          const key = `${build.build_id}::${p.part.id}`;
          payloadShortfalls[key] = shortfalls[key] ?? p.shortfall;
        }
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
      ...Object.fromEntries(Object.entries(payloadShortfalls).map(([key, val]) => [`shortfall_${key.replace("::", "_")}`, val])),
      ...Object.fromEntries(Object.entries(prices).map(([key, val]) => [`price_${key.replace("::", "_")}`, val])),
    })
      .then((res) => {
        const assigned = res.data.assigned || [];
        const assignedNames = assigned.map((item: { build_id: number; part_id: number }) => partNameByKey[`${item.build_id}::${item.part_id}`]).filter(Boolean).join(", ");
        notifications.show({ title: 'Shortfalls Assigned', message: assigned.length > 0 ? `Assigned: ${assignedNames}` : 'Shortfalls assigned successfully.', color: 'green', autoClose: 4000, withBorder: true });
        setShowShortfallAssignment(false);
        setSelectedParts(new Set());
        setSelectedPo(null);
        setShortfalls({});
      });
  };

  if (loading) return <Group justify="center" mt="xl"><Text>{t`Loading Build Impact Report...`}</Text></Group>;
  if (error) return <Alert icon={<IconAlertCircle size={16} />} title={t`Error`} color="red"><Text size="xs">{error}</Text></Alert>;

  return (
    <Stack gap="lg">

      {/* --- Filter Toolbar --- */}
      <Paper shadow="sm" p="md" radius="md" withBorder>
        <Group justify="space-between" align="center" mb="sm">
          <Group gap="xs">
            <ThemeIcon variant='light' color='blue' size="lg"><IconFilter size={20} /></ThemeIcon>
            <Title order={5} fw={600} c="dark.6">{t`Filter Builds`}</Title>
          </Group>
          <Group>
            {user.hasChangeRole(UserRoles.purchase_order) && (
              <Button
                variant={showShortfallAssignment ? "filled" : "outline"}
                color="orange"
                size="xs"
                leftSection={<IconAlertCircle size={16} />}
                onClick={() => setShowShortfallAssignment(!showShortfallAssignment)}
              >
                {t`Assign Shortfalls`}
              </Button>
            )}
          </Group>
        </Group>

        <Group grow align="flex-start">
          <Box style={{ flex: 1 }}>
            <Text size="xs" fw={600} mb={3}>{t`Search`}</Text>
            <TableSearch onSearch={handleSearchChange} />
          </Box>

          <Box style={{ flex: 1 }}>
            <Text size="xs" fw={600} mb={3}>{t`Filter by Status`}</Text>
            <Select
              value={statusFilter}
              onChange={setStatusFilter}
              allowDeselect={false}
              size="sm"
              data={[
                { value: 'all', label: t`All Statuses` },
                { value: 'fulfillable', label: t`In Stock` },
                { value: 'unfulfillable', label: t`Partially Stocked / On Order` },
              ]}
            />
          </Box>
        </Group>
      </Paper>

      {/* --- Main Data Table --- */}
      <Paper shadow="md" radius="md" withBorder >
        {filteredBuilds.length === 0 ? (
          <Box p={rem(50)} style={{ textAlign: 'center' }}>
            <Text c="dimmed">{t`No builds match your filter criteria.`}</Text>
          </Box>
        ) : (
          <Table striped highlightOnHover withColumnBorders={false} verticalSpacing="sm">
            <Table.Thead bg="gray.1">
              <Table.Tr>
                <Table.Th style={{ width: 40 }}></Table.Th>
                <Table.Th style={{ width: 180, textTransform: 'uppercase', fontSize: '11px', color: 'black', fontWeight: 800 }}>{t`Build Order`}</Table.Th>
                <Table.Th style={{ minWidth: 200, maxWidth: 350, textTransform: 'uppercase', fontSize: '11px', color: 'black', fontWeight: 800 }}>{t`Description`}</Table.Th>
                <Table.Th style={{ width: 140, textTransform: 'uppercase', fontSize: '11px', color: 'black', fontWeight: 800 }}>{t`Status`}</Table.Th>
                <Table.Th style={{ width: 100, textTransform: 'uppercase', fontSize: '11px', color: 'black', fontWeight: 800 }}>{t`Can Build`}</Table.Th>
                <Table.Th style={{ width: 160, textTransform: 'uppercase', fontSize: '11px', color: 'black', fontWeight: 800 }}>{t`Expected Completion`}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {paginatedBuilds.map((build) => (
                <BuildRow
                  key={build.build_id}
                  build={build}
                  isExpanded={expandedRows.has(build.build_id)}
                  onToggleExpand={toggleRowExpansion}
                  expandedPo={expandedPo}
                  onTogglePo={togglePoExpand}
                  expandedSubPo={expandedSubPo}
                  onToggleSubPo={toggleSubPoExpand}
                  getPoUrl={getPoUrl}
                  getPartUrl={getPartUrl}
                />
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Paper>

      {/* Pagination */}
      <Group justify="center" mt="md">
        <Pagination
          total={Math.ceil(filteredBuilds.length / ITEMS_PER_PAGE)}
          value={activePage}
          onChange={setPage}
          color="blue"
          withEdges
        />
      </Group>

      {/* --- Shortfall Assignment Modal --- */}
      <Collapse in={showShortfallAssignment}>
        <Paper withBorder shadow="md" p="lg" radius="md" mt="md" style={{ borderColor: 'var(--mantine-color-orange-4)' }}>
          <Group mb="md">
            <ThemeIcon color="orange" variant="light" size="lg"><IconAlertCircle size={20} /></ThemeIcon>
            <Title order={4} c="dark.7">{t`Assign Shortfalls to Purchase Order`}</Title>
          </Group>

          <Select
            label={t`Select Pending Purchase Order`}
            placeholder={t`Choose a PO...`}
            data={pendingPos.map((po) => ({
              value: String(po.id),
              label: `#${po.reference} — ${po.supplier__name} (Due: ${po.target_date})`
            }))}
            value={selectedPo}
            onChange={setSelectedPo}
            searchable
            mb="lg"
            styles={{ input: { borderColor: 'var(--mantine-color-blue-3)' } }}
          />

          {shortfallData.length > 0 ? (
            <>
              <Table striped highlightOnHover withTableBorder>
                <Table.Thead bg="gray.1">
                  <Table.Tr>
                    <Table.Th style={{ width: 40 }}>
                      <Checkbox
                        onChange={(e) => {
                          const checked = e.currentTarget.checked;
                          const allKeys = shortfallData.map((item) => item.key);
                          setSelectedParts(new Set(checked ? allKeys : []));
                        }}
                        checked={shortfallData.length > 0 && selectedParts.size === shortfallData.length}
                        indeterminate={selectedParts.size > 0 && selectedParts.size < shortfallData.length}
                      />
                    </Table.Th>
                    <Table.Th>{t`Build`}</Table.Th>
                    <Table.Th>{t`Part`}</Table.Th>
                    <Table.Th>{t`MPN`}</Table.Th>
                    <Table.Th>{t`Shortfall Qty`}</Table.Th>
                    <Table.Th>{t`Est. Price`}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {shortfallData.map((item) => (
                    <Table.Tr key={item.key} bg={item.is_substitute ? "indigo.0" : undefined}>
                      <Table.Td>
                        <Checkbox
                          checked={selectedParts.has(item.key)}
                          onChange={() => toggleSelected(item.key)}
                        />
                      </Table.Td>
                      <Table.Td><Text size="sm">{item.build_name}</Text></Table.Td>
                      <Table.Td>
                        <Group gap="xs">
                          {item.is_substitute && <IconChevronRight size={14} style={{ opacity: 0.5 }} />}
                          <Text size="sm" fw={500}>{item.part_name}</Text>
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        <Text fz="xs" ff="monospace" c="dimmed">
                          {item.MPN || '—'}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <NumberInput
                          size="xs"
                          min={0}
                          value={shortfalls[item.key] ?? item.shortfall}
                          onChange={(val) => updateShortfall(item.key, Number(val))}
                          style={{ maxWidth: 100 }}
                        />
                      </Table.Td>
                      <Table.Td>
                        <NumberInput
                          size="xs"
                          min={0}
                          decimalScale={2}
                          prefix="$"
                          value={prices[item.key] ?? 0}
                          onChange={(val) => updatePrice(item.key, Number(val))}
                          style={{ maxWidth: 100 }}
                        />
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>

              <Group mt="xl" justify="flex-end">
                <Button variant="default" onClick={() => setShowShortfallAssignment(false)}>{t`Cancel`}</Button>
                <Button
                  onClick={handleAssignShortfalls}
                  disabled={!selectedPo || selectedParts.size === 0}
                  leftSection={<IconCheck size={16} />}
                  color="teal"
                >
                  {t`Assign Selected`}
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