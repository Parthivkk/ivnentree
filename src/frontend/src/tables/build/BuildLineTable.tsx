import { t } from '@lingui/core/macro';
import { ActionIcon, Alert, Badge, Button, Divider, Group, Modal, NumberInput, Paper, Select, Stack, Text, ThemeIcon, Tooltip } from '@mantine/core';
import {
  IconArrowRight,
  IconCheck,
  IconCircleMinus,
  IconPackageImport,
  IconShoppingCart,
  IconTool,
  IconTrash,
  IconWand,
  IconFileSpreadsheet,
  IconSwitch3
} from '@tabler/icons-react';
import { DataTable, type DataTableRowExpansionProps } from 'mantine-datatable';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notifications } from '@mantine/notifications';
import { api } from '../../App';

import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { UserRoles } from '@lib/enums/Roles';
import { apiUrl } from '@lib/functions/Api';
import type { TableFilter } from '@lib/types/Filters';
import { ActionButton } from '../../components/buttons/ActionButton';
import { ProgressBar } from '../../components/items/ProgressBar';
import OrderPartsWizard from '../../components/wizards/OrderPartsWizard';
import {
  useAllocateStockToBuildForm,
  useBuildOrderFields
} from '../../forms/BuildForms';
import {
  useCreateApiFormModal,
  useDeleteApiFormModal,
  useEditApiFormModal
} from '../../hooks/UseForm';
import useStatusCodes from '../../hooks/UseStatusCodes';
import { useTable } from '../../hooks/UseTable';
import { useUserState } from '../../states/UserState';
import type { TableColumn } from '../Column';
import {
  BooleanColumn,
  DescriptionColumn,
  LocationColumn,
  PartColumn
} from '../ColumnRenderers';
import { InvenTreeTable } from '../InvenTreeTable';
import {
  type RowAction,
  RowActions,
  RowDeleteAction,
  RowEditAction,
  RowViewAction
} from '../RowActions';
import RowExpansionIcon from '../RowExpansionIcon';
import { TableHoverCard } from '../TableHoverCard';
import { PrintingActions } from '../../components/buttons/PrintingActions';
import { bomItemFields, useEditBomSubstitutesForm } from '../../forms/BomForms';

/**
 * Render a sub-table of allocated stock against a particular build line.
 *
 * - Renders a simplified table of stock allocated against the build line
 * - Provides "edit" and "delete" actions for each allocation
 *
 * Note: We expect that the "lineItem" object contains an allocations[] list
 */
export function BuildLineSubTable({
  lineItem,
  onEditAllocation,
  onDeleteAllocation
}: Readonly<{
  lineItem: any;
  onEditAllocation?: (pk: number) => void;
  onDeleteAllocation?: (pk: number) => void;
}>) {
  const user = useUserState();
  const navigate = useNavigate();

  const tableColumns: any[] = useMemo(() => {
    return [
      {
        accessor: 'part',
        title: t`Part`,
        render: (record: any) => {
          return <PartColumn part={record.part_detail} />;
        }
      },
      {
        accessor: 'quantity',
        title: t`Quantity`,
        render: (record: any) => {
          if (!!record.stock_item_detail?.serial) {
            return `# ${record.stock_item_detail.serial}`;
          }
          return record.quantity;
        }
      },
      {
        accessor: 'stock_item_detail.batch',
        title: t`Batch`
      },
      LocationColumn({
        accessor: 'location_detail'
      }),
      {
        accessor: '---actions---',
        title: ' ',
        width: 50,
        render: (record: any) => {
          return (
            <RowActions
              title={t`Actions`}
              index={record.pk}
              actions={[
                RowViewAction({
                  title: t`View Stock Item`,
                  modelType: ModelType.stockitem,
                  modelId: record.stock_item,
                  navigate: navigate
                }),
                RowEditAction({
                  hidden:
                    !onEditAllocation || !user.hasChangeRole(UserRoles.build),
                  onClick: () => {
                    onEditAllocation?.(record.pk);
                  }
                }),
                RowDeleteAction({
                  hidden:
                    !onDeleteAllocation || !user.hasDeleteRole(UserRoles.build),
                  onClick: () => {
                    onDeleteAllocation?.(record.pk);
                  }
                })
              ]}
            />
          );
        }
      }
    ];
  }, [user, onEditAllocation, onDeleteAllocation]);

  return (
    <Paper p='md'>
      <Stack gap='xs'>
        <DataTable
          minHeight={50}
          withTableBorder
          withColumnBorders
          striped
          pinLastColumn
          idAccessor='pk'
          columns={tableColumns}
          records={lineItem.filteredAllocations ?? lineItem.allocations}
        />
      </Stack>
    </Paper>
  );
}

/**
 * Render a table of build lines for a particular build.
 */
export default function BuildLineTable({
  build,
  output,
  params = {}
}: Readonly<{
  build: any;
  output?: any;
  params?: any;
}>) {
  // console.log("build",build)
  const user = useUserState();
  const navigate = useNavigate();
  const buildStatus = useStatusCodes({ modelType: ModelType.build });

  const hasOutput: boolean = useMemo(() => !!output?.pk, [output]);

  const table = useTable(hasOutput ? 'buildline-output' : 'buildline');

  const [selectedBomItem, setSelectedBomItem] = useState<any>({});

  const editSubstitutes = useEditBomSubstitutesForm({
    bomItemId: selectedBomItem?.bom_item_detail?.pk,
    substitutes: selectedBomItem?.substitutes ?? [],
    onClose: () => {
      table.refreshTable();
    }
  });

  const isActive: boolean = useMemo(() => {
    return (
      build?.status == buildStatus.PRODUCTION ||
      build?.status == buildStatus.PENDING ||
      build?.status == buildStatus.ON_HOLD
    );
  }, [build, buildStatus]);

  const tableFilters: TableFilter[] = useMemo(() => {
    return [
      {
        name: 'allocated',
        label: t`Allocated`,
        description: t`Show allocated lines`
      },
      {
        name: 'available',
        label: t`Available`,
        description: t`Show items with available stock`
      },
      {
        name: 'consumable',
        label: t`Consumable`,
        description: t`Show consumable lines`
      },
      {
        name: 'optional',
        label: t`Optional`,
        description: t`Show optional lines`
      },
      {
        name: 'assembly',
        label: t`Assembly`,
        description: t`Show assembled items`
      },
      {
        name: 'testable',
        label: t`Testable`,
        description: t`Show testable items`
      },
      {
        name: 'tracked',
        label: t`Tracked`,
        description: t`Show tracked lines`
      }
    ];
  }, []);

  const renderAvailableColumn = useCallback((record: any) => {
    const bom_item = record?.bom_item_detail ?? {};
    const extra: any[] = [];
    let available = record?.available_stock;

    // Account for substitute stock
    if (record.available_substitute_stock > 0) {
      available += record.available_substitute_stock;
      extra.push(
        <Text key='substitite' size='sm'>
          {t`Includes substitute stock`}
        </Text>
      );
    }

    // Account for variant stock
    if (bom_item.allow_variants && record.available_variant_stock > 0) {
      available += record.available_variant_stock;
      extra.push(
        <Text key='variant' size='sm'>
          {t`Includes variant stock`}
        </Text>
      );
    }

    // Account for in-production stock
    if (record.in_production > 0) {
      extra.push(
        <Text key='production' size='sm'>
          {t`In production`}: {record.in_production}
        </Text>
      );
    }

    // Account for stock on order
    if (record.on_order > 0) {
      extra.push(
        <Text key='on-order' size='sm'>
          {t`On order`}: {record.on_order}
        </Text>
      );
    }

    // Account for "external" stock
    if (record.external_stock > 0) {
      extra.push(
        <Text key='external' size='sm'>
          {t`External stock`}: {record.external_stock}
        </Text>
      );
    }

    const sufficient = available >= record.quantity - record.allocated;

    if (!sufficient) {
      extra.push(
        <Text key='insufficient' c='orange' size='sm'>
          {t`Insufficient stock`}
        </Text>
      );
    }

    return (
      <TableHoverCard
        icon={sufficient ? 'info' : 'exclamation'}
        iconColor={sufficient ? 'blue' : 'orange'}
        value={
          available > 0 ? (
            available
          ) : (
            <Text
              c='red'
              style={{ fontStyle: 'italic' }}
            >{t`No stock available`}</Text>
          )
        }
        title={t`Available Stock`}
        extra={extra}
      />
    );
  }, []);

  // Map of build_line_id -> virtual allocated qty (fetched from API)
  const [virtualAllocMap, setVirtualAllocMap] = useState<Record<number, number>>({});

  const refreshVirtualAllocs = useCallback(() => {
    if (!build?.pk) return;
    api
      .get(ApiEndpoints.virtual_build_allocations, { params: { build_id: build.pk, converted: false } })
      .then((res) => {
        const map: Record<number, number> = {};
        for (const va of res.data?.results ?? []) {
          map[va.build_line] = (map[va.build_line] ?? 0) + Number(va.quantity);
        }
        setVirtualAllocMap(map);
      })
      .catch(() => {});
  }, [build?.pk]);

  useEffect(() => {
    refreshVirtualAllocs();
  }, [build?.pk, table.tableKey]);

  const tableColumns: TableColumn[] = useMemo(() => {
    return [
      {
        accessor: 'bom_item',
        title: t`Component`,
        ordering: 'part',
        sortable: true,
        switchable: false,
        render: (record: any) => {
          const hasAllocatedItems = record.allocatedQuantity > 0;

          return (
            <Group wrap='nowrap'>
              <RowExpansionIcon
                enabled={hasAllocatedItems}
                expanded={table.isRowExpanded(record.pk)}
              />
              <PartColumn part={record.part_detail} />
            </Group>
          );
        }
      },
      {
        accessor: 'part_detail.IPN',
        sortable: false,
        title: t`IPN`
      },
      DescriptionColumn({
        accessor: 'part_detail.description'
      }),
      {
        accessor: 'part_detail.MPN',
        sortable: false,
        title: t`MPN`
      },
      {
        accessor: 'bom_item_detail.reference',
        ordering: 'reference',
        sortable: true,
        title: t`Reference`
      },
      BooleanColumn({
        accessor: 'bom_item_detail.optional',
        ordering: 'optional',
        hidden: hasOutput,
        defaultVisible: false
      }),
      BooleanColumn({
        accessor: 'bom_item_detail.consumable',
        ordering: 'consumable',
        hidden: hasOutput,
        defaultVisible: false
      }),
      BooleanColumn({
        accessor: 'bom_item_detail.allow_variants',
        ordering: 'allow_variants',
        hidden: hasOutput,
        defaultVisible: false
      }),
      BooleanColumn({
        accessor: 'bom_item_detail.inherited',
        ordering: 'inherited',
        title: t`Gets Inherited`,
        hidden: hasOutput,
        defaultVisible: false
      }),
      BooleanColumn({
        accessor: 'part_detail.trackable',
        ordering: 'trackable',
        hidden: hasOutput,
        defaultVisible: false
      }),
      {
        accessor: 'bom_item_detail.quantity',
        sortable: true,
        title: t`Unit Quantity`,
        defaultVisible: false,
        ordering: 'unit_quantity',
        render: (record: any) => {
          return (
            <Group justify='space-between' wrap='nowrap'>
              <Text>{record.bom_item_detail?.quantity}</Text>
              {record?.part_detail?.units && (
                <Text size='xs'>[{record.part_detail.units}]</Text>
              )}
            </Group>
          );
        }
      },
      {
        accessor: 'quantity',
        title: t`Required Quantity`,
        sortable: true,
        defaultVisible: false,
        switchable: false,
        render: (record: any) => {
          // If a build output is specified, use the provided quantity
          return (
            <Group justify='space-between' wrap='nowrap'>
              <Text>{record.requiredQuantity}</Text>
              {record?.part_detail?.units && (
                <Text size='xs'>[{record.part_detail.units}]</Text>
              )}
            </Group>
          );
        }
      },
      {
        accessor: 'available_stock',
        sortable: true,
        switchable: false,
        render: renderAvailableColumn
      },
      {
        accessor: 'allocated',
        switchable: false,
        sortable: true,
        hidden: !isActive,
        render: (record: any) => {
          if (record?.bom_item_detail?.consumable) {
            return <Text style={{ fontStyle: 'italic' }}>{t`Consumable item`}</Text>;
          }
          const virtualAllocated = record.virtualAllocated ?? 0;
          return (
            <Stack gap={2}>
              <ProgressBar
                progressLabel={true}
                value={record.allocatedQuantity}
                maximum={record.requiredQuantity}
              />
              {virtualAllocated > 0 && (
                <Tooltip label={t`Virtually received from PO — will auto-allocate on receipt`} withArrow>
                  <Badge size='xs' color='violet' variant='light' radius='sm'>
                    +{virtualAllocated} {t`virtual`}
                  </Badge>
                </Tooltip>
              )}
            </Stack>
          );
        }
      },
      {
        accessor: 'virtual_receive',
        title: '',
        switchable: false,
        hidden: !isActive,
        width: 50,
        render: (record: any) => {
          const consumable = record?.bom_item_detail?.consumable ?? false;
          const trackable = record?.trackable ?? false;
          const shortfall = (record.requiredQuantity ?? record.quantity ?? 0) - (record.allocatedQuantity ?? record.allocated ?? 0);
          if (consumable || trackable || shortfall <= 0) return null;
          const virtualAllocated = record.virtualAllocated ?? 0;
          return (
            <Tooltip
              label={virtualAllocated > 0 ? t`Update virtual receive` : t`Virtual Receive from PO`}
              withArrow
            >
              <Button
                size='compact-xs'
                color='violet'
                variant={virtualAllocated > 0 ? 'filled' : 'light'}
                onClick={(e) => {
                  e.stopPropagation();
                  const sq = Math.max(1, shortfall);
                  setVirtualReceiveRecord(record);
                  setVirtualReceiveQty(sq);
                  setVirtualReceivePoLines([]);
                  setVirtualReceivePoLineId(null);
                  setVirtualReceiveOpen(true);
                }}
              >
                <IconPackageImport size={14} />
              </Button>
            </Tooltip>
          );
        }
      }
    ];
  }, [hasOutput, isActive, table, output, virtualAllocMap]);

  const buildOrderFields = useBuildOrderFields({
    create: true,
    modalId: 'new-build-order'
  });

  const [initialData, setInitialData] = useState<any>({});

  const [selectedLine, setSelectedLine] = useState<number | null>(null);

  const [selectedRows, setSelectedRows] = useState<any[]>([]);

  // Virtual Receive state
  const [virtualReceiveOpen, setVirtualReceiveOpen] = useState(false);
  const [virtualReceiveRecord, setVirtualReceiveRecord] = useState<any>(null);
  const [virtualReceivePoLines, setVirtualReceivePoLines] = useState<any[]>([]);
  const [virtualReceivePoLineId, setVirtualReceivePoLineId] = useState<string | null>(null);
  const [virtualReceiveQty, setVirtualReceiveQty] = useState<number>(0);
  const [virtualReceiveSaving, setVirtualReceiveSaving] = useState(false);
  const [existingVirtualAllocs, setExistingVirtualAllocs] = useState<any[]>([]);

  // When virtual receive modal opens for a record, fetch PO lines AND existing virtual allocs
  useEffect(() => {
    if (!virtualReceiveOpen || !virtualReceiveRecord) return;
    const partId = virtualReceiveRecord.part;
    const lineId = virtualReceiveRecord.pk;
    if (!partId) return;

    api
      .get(apiUrl(ApiEndpoints.purchase_order_line_list), { params: { part: partId, order_status: 20, order_detail: true, limit: 50 } })
      .then((res) => {
        const lines = res.data?.results ?? [];
        setVirtualReceivePoLines(lines);
        if (lines.length > 0) setVirtualReceivePoLineId(String(lines[0].pk));
      })
      .catch(() => setVirtualReceivePoLines([]));

    api
      .get(ApiEndpoints.virtual_build_allocations, { params: { build_line: lineId, converted: false } })
      .then((res) => setExistingVirtualAllocs(res.data?.results ?? []))
      .catch(() => setExistingVirtualAllocs([]));
  }, [virtualReceiveOpen, virtualReceiveRecord]);

  const handleDeleteVirtualAlloc = useCallback(async (pk: number) => {
    try {
      await api.delete(`${ApiEndpoints.virtual_build_allocations}${pk}/`);
      setExistingVirtualAllocs((prev) => prev.filter((va) => va.pk !== pk));
      refreshVirtualAllocs();
      table.refreshTable();
      notifications.show({ title: t`Deleted`, message: t`Virtual allocation removed`, color: 'orange', autoClose: 3000 });
    } catch {
      notifications.show({ title: t`Error`, message: t`Failed to delete virtual allocation`, color: 'red', autoClose: 4000 });
    }
  }, [refreshVirtualAllocs, table]);

  const handleSaveVirtualReceive = useCallback(async () => {
    if (!virtualReceiveRecord || !virtualReceivePoLineId || virtualReceiveQty <= 0) return;
    setVirtualReceiveSaving(true);
    try {
      await api.post(apiUrl(ApiEndpoints.virtual_build_allocations), {
        build_line: virtualReceiveRecord.pk,
        po_line: Number(virtualReceivePoLineId),
        quantity: virtualReceiveQty,
      });
      notifications.show({
        title: t`Virtual Receive Saved`,
        message: `${virtualReceiveQty} × ${virtualReceiveRecord.part_detail?.name} virtually received`,
        color: 'violet',
        autoClose: 4000
      });
      setVirtualReceiveOpen(false);
      table.refreshTable();
    } catch (err: any) {
      const msg = err?.response?.data?.non_field_errors?.[0]
        ?? err?.response?.data?.detail
        ?? t`Failed to save virtual allocation`;
      notifications.show({ title: t`Error`, message: msg, color: 'red', autoClose: 5000 });
    } finally {
      setVirtualReceiveSaving(false);
    }
  }, [virtualReceiveRecord, virtualReceivePoLineId, virtualReceiveQty, table]);

  const newBuildOrder = useCreateApiFormModal({
    url: ApiEndpoints.build_order_list,
    title: t`Create Build Order`,
    fields: buildOrderFields,
    modalId: 'new-build-order',
    initialData: initialData,
    follow: true,
    modelType: ModelType.build
  });

  const autoAllocateStock = useCreateApiFormModal({
    url: ApiEndpoints.build_order_auto_allocate,
    pk: build.pk,
    title: t`Allocate Stock`,
    fields: {
      location: {
        filters: {
          structural: false
        }
      },
      exclude_location: {},
      interchangeable: {},
      substitutes: {},
      optional_items: {}
    },
    initialData: {
      location: build.take_from,
      interchangeable: true,
      substitutes: true,
      optional_items: false
    },
    successMessage: t`Auto allocation in progress`,
    table: table,
    preFormContent: (
      <Alert color='green' title={t`Auto Allocate Stock`}>
        <Text>{t`Automatically allocate stock to this build according to the selected options`}</Text>
      </Alert>
    )
  });

  const allocateStock = useAllocateStockToBuildForm({
    build: build,
    outputId: output?.pk ?? null,
    buildId: build.pk,
    lineItems: selectedRows,
    onFormSuccess: () => {
      table.refreshTable();
    }
  });

  const deallocateStock = useCreateApiFormModal({
    url: ApiEndpoints.build_order_deallocate,
    pk: build.pk,
    title: t`Deallocate Stock`,
    fields: {
      build_line: {
        hidden: true
      },
      output: {
        hidden: true
      }
    },
    initialData: {
      build_line: selectedLine,
      output: output?.pk ?? null
    },
    preFormContent: (
      <Alert color='red' title={t`Deallocate Stock`}>
        {selectedLine == undefined ? (
          <Text>{t`Deallocate all untracked stock for this build order`}</Text>
        ) : (
          <Text>{t`Deallocate stock from the selected line item`}</Text>
        )}
      </Alert>
    ),
    successMessage: t`Stock has been deallocated`,
    table: table
  });

  const [selectedAllocation, setSelectedAllocation] = useState<number>(0);

  const editAllocation = useEditApiFormModal({
    url: ApiEndpoints.build_item_list,
    pk: selectedAllocation,
    title: t`Edit Stock Allocation`,
    fields: {
      stock_item: {
        disabled: true
      },
      quantity: {}
    },
    table: table
  });

  const deleteAllocation = useDeleteApiFormModal({
    url: ApiEndpoints.build_item_list,
    pk: selectedAllocation,
    title: t`Delete Stock Allocation`,
    table: table
  });

  const [partsToOrder, setPartsToOrder] = useState<any[]>([]);

  const orderPartsWizard = OrderPartsWizard({
    parts: partsToOrder
  });

  const rowActions = useCallback(
    (record: any): RowAction[] => {
      const part = record.part_detail ?? {};
      const in_production = build.status == buildStatus.PRODUCTION;
      const consumable = record.bom_item_detail?.consumable ?? false;

      const hasOutput = !!output?.pk;

      // Can allocate
      const canAllocate =
        in_production &&
        !consumable &&
        user.hasChangeRole(UserRoles.build) &&
        record.allocated < record.quantity &&
        record.trackable == hasOutput;

      // Can de-allocate
      const canDeallocate =
        in_production &&
        !consumable &&
        user.hasChangeRole(UserRoles.build) &&
        record.allocated > 0 &&
        record.trackable == hasOutput;

      const canOrder =
        !consumable &&
        user.hasAddRole(UserRoles.purchase_order) &&
        part.purchaseable;

      // Can virtually receive: build line has a shortfall and part is not trackable
      const canVirtualReceive =
        in_production &&
        !consumable &&
        !record.trackable &&
        user.hasChangeRole(UserRoles.build) &&
        record.allocated < record.quantity;

      const canBuild =
        in_production &&
        !consumable &&
        user.hasAddRole(UserRoles.build) &&
        part.assembly;

      return [
        {
          icon: <IconArrowRight />,
          title: t`Allocate Stock`,
          hidden: !canAllocate,
          color: 'green',
          onClick: () => {
            setSelectedRows([record]);
            allocateStock.open();
          }
        },
        {
          icon: <IconPackageImport />,
          title: t`Virtual Receive`,
          hidden: !canVirtualReceive,
          color: 'violet',
          onClick: () => {
            const shortfall = record.quantity - record.allocated;
            setVirtualReceiveRecord(record);
            setVirtualReceiveQty(Math.max(1, shortfall));
            setVirtualReceivePoLines([]);
            setVirtualReceivePoLineId(null);
            setExistingVirtualAllocs([]);
            setVirtualReceiveOpen(true);
          }
        },
        {
          icon: <IconTrash />,
          title: t`Clear Virtual Allocations`,
          hidden: !(in_production && (record.virtualAllocated ?? 0) > 0),
          color: 'red',
          onClick: async () => {
            try {
              const res = await api.get(ApiEndpoints.virtual_build_allocations, {
                params: { build_line: record.pk, converted: false }
              });
              const allocs: any[] = res.data?.results ?? [];
              await Promise.all(allocs.map((va: any) => api.delete(`${ApiEndpoints.virtual_build_allocations}${va.pk}/`)));
              notifications.show({
                title: t`Cleared`,
                message: `${allocs.length} virtual allocation(s) removed`,
                color: 'orange',
                autoClose: 3000
              });
              refreshVirtualAllocs();
              table.refreshTable();
            } catch {
              notifications.show({ title: t`Error`, message: t`Failed to clear virtual allocations`, color: 'red', autoClose: 4000 });
            }
          }
        },
        {
          icon: <IconCircleMinus />,
          title: t`Deallocate Stock`,
          hidden: !canDeallocate,
          color: 'red',
          onClick: () => {
            setSelectedLine(record.pk);
            deallocateStock.open();
          }
        },
        {
          icon: <IconShoppingCart />,
          title: t`Order Stock`,
          hidden: !canOrder,
          color: 'blue',
          onClick: () => {
            setPartsToOrder([record.part_detail]);
            orderPartsWizard.openWizard();
          }
        },
        {
          icon: <IconTool />,
          title: t`Build Stock`,
          hidden: !canBuild,
          color: 'blue',
          onClick: () => {
            setInitialData({
              part: record.part,
              parent: build.pk,
              quantity: record.quantity - record.allocated
            });
            newBuildOrder.open();
          }
        },
        RowViewAction({
          title: t`View Part`,
          modelType: ModelType.part,
          modelId: record.part,
          navigate: navigate
        }),
        {
          title: t`Edit Substitutes`,
          icon: <IconSwitch3 />,
          color: 'blue',
          hidden: !user.hasChangeRole(UserRoles.bom_upload),
          onClick: async () => {
            const bomItemId = record?.bom_item_detail?.pk;

            try {
              const response = await fetch(
                apiUrl(ApiEndpoints.bom_substitute_list) + `?bom_item=${bomItemId}`
              );

              const data = await response.json();

              setSelectedBomItem({
                ...record,
                substitutes: data   // 🔥 inject fetched substitutes
              });

              editSubstitutes.open();
            } catch (error) {
              console.error('Failed to fetch substitutes', error);
            }
        }}
      ];
    },
    [user, navigate, output, build, buildStatus]
  );

  const tableActions = useMemo(() => {
    const production = build.status == buildStatus.PRODUCTION;
    const canEdit = user.hasChangeRole(UserRoles.build);
    const visible = production && canEdit;
    return [
    /* 🔹 PRINT SELECTED PARTS */
      <PrintingActions
        key="print-parts"
        modelType={ModelType.part}
        items={table.selectedRecords.map((r) => r.part)}
        enableReports
        enableLabels
      />,
      <ActionButton
        key='auto-allocate'
        icon={<IconWand />}
        tooltip={t`Auto Allocate Stock`}
        hidden={!visible || hasOutput}
        color='blue'
        onClick={() => {
          autoAllocateStock.open();
        }}
      />,
      <ActionButton
        key='auto-virtual-receive'
        icon={<IconPackageImport />}
        tooltip={t`Auto Virtual Receive from PO`}
        hidden={!visible || hasOutput}
        color='violet'
        onClick={async () => {
          if (!build?.pk) return;
          try {
            const res = await api.post(
              apiUrl(ApiEndpoints.build_auto_virtual_receive, build.pk)
            );
            const { created, skipped, no_po, details } = res.data;
            let msg: string;
            let color: string;
            if (created > 0) {
              msg = `${created} allocation(s) created for ${details.length} part(s)`;
              if (no_po > 0) msg += `. ${no_po} part(s) have no open PO.`;
              color = 'violet';
            } else if (skipped > 0 && no_po === 0) {
              msg = t`All parts are already fully covered by existing virtual allocations`;
              color = 'green';
            } else if (no_po > 0) {
              msg = `${no_po} part(s) have a shortfall but no matching open PO line. Order those parts first.`;
              color = 'orange';
            } else {
              msg = t`Nothing to do — all parts are fully allocated`;
              color = 'green';
            }
            notifications.show({
              title: t`Auto Virtual Receive`,
              message: msg,
              color,
              autoClose: 6000,
            });
            if (created > 0) {
              refreshVirtualAllocs();
              table.refreshTable();
            }
          } catch (err: any) {
            notifications.show({
              title: t`Error`,
              message: err?.response?.data?.error ?? t`Failed to auto virtual receive`,
              color: 'red',
              autoClose: 5000,
            });
          }
        }}
      />,
      <ActionButton
        key='order-parts'
        hidden={!user.hasAddRole(UserRoles.purchase_order)}
        disabled={!table.hasSelectedRecords}
        icon={<IconShoppingCart />}
        color='blue'
        tooltip={t`Order Parts`}
        onClick={() => {
          setPartsToOrder(
            table.selectedRecords
              .filter(
                (r) => r.part_detail?.purchaseable && r.part_detail?.active
              )
              .map((r) => r.part_detail)
          );
          orderPartsWizard.openWizard();
        }}
      />,
      // <ActionButton
      //   key="export-insufficient-stock"
      //   icon={<IconFileSpreadsheet />}
      //   tooltip="Download Insufficient Stock CSV"
      //   color="grape"
      //   onClick={() => {
      //     if (!build?.pk) {
      //       console.error("No build ID available");
      //       return;
      //     }
      //     const url = `/api/build/${build.pk}/export-insufficient-stock/`;
      //     // console.log(`Downloading Insufficient Stock CSV from: ${url}`);
      //     window.open(url, "_blank");  // open in new tab to trigger download
      //   }}
      // />,

        <ActionButton
          key="export-insufficient-stock"
          icon={<IconFileSpreadsheet />}
          tooltip="Download Insufficient Stock CSV"
          color="grape"
          onClick={() => {
            if (!build?.pk) {
              console.error("No build ID available");
              return;
            }

            const url = `/api/build/${build.pk}/export-insufficient-stock/`;

            // Create a hidden link and click it to trigger download
            const link = document.createElement("a");
            link.href = url;
            link.download = ""; // let server suggest filename
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          }}
        />,

      <ActionButton
        key='allocate-stock'
        icon={<IconArrowRight />}
        tooltip={t`Allocate Stock`}
        hidden={!visible}
        disabled={!table.hasSelectedRecords}
        color='green'
        onClick={() => {
          let rows = table.selectedRecords
            .filter((r) => r.allocatedQuantity < r.requiredQuantity)
            .filter((r) => !r.bom_item_detail?.consumable);

          if (hasOutput) {
            rows = rows.filter((r) => r.trackable);
          } else {
            rows = rows.filter((r) => !r.trackable);
          }

          setSelectedRows(rows);
          allocateStock.open();
        }}
      />,
      <ActionButton
        key='deallocate-stock'
        icon={<IconCircleMinus />}
        tooltip={t`Deallocate Stock`}
        hidden={!visible || hasOutput}
        disabled={table.hasSelectedRecords}
        color='red'
        onClick={() => {
          setSelectedLine(null);
          deallocateStock.open();
        }}
      />
    ];
  }, [
    user,
    build,
    buildStatus,
    hasOutput,
    table.hasSelectedRecords,
    table.selectedRecords,
    refreshVirtualAllocs
  ]);

  /**
   * Format the records for the table, before rendering
   *
   * - Filter the "allocations" field to only show allocations for the selected output
   * - Pre-calculate the "requiredQuantity" and "allocatedQuantity" fields
   */
  const formatRecords = useCallback(
    (records: any[]): any[] => {
      return records.map((record) => {
        let allocations = [...record.allocations];

        // If an output is specified, filter the allocations to only show those for the selected output
        if (output?.pk) {
          allocations = allocations.filter((a) => a.install_into == output.pk);
        }

        let allocatedQuantity = 0;
        let requiredQuantity = record.quantity;

        // Calculate the total allocated quantity
        allocations.forEach((a) => {
          allocatedQuantity += a.quantity;
        });

        // Calculate the required quantity (based on the build output)
        if (output?.quantity && record.bom_item_detail) {
          requiredQuantity = output.quantity * record.bom_item_detail.quantity;
        }

        return {
          ...record,
          filteredAllocations: allocations,
          requiredQuantity: requiredQuantity,
          allocatedQuantity: allocatedQuantity,
          virtualAllocated: virtualAllocMap[record.pk] ?? 0
        };
      });
    },
    [output]
  );

  // Control row expansion
  const rowExpansion: DataTableRowExpansionProps<any> = useMemo(() => {
    return {
      allowMultiple: true,
      expandable: ({ record }: { record: any }) => {
        // Only items with allocated stock can be expanded
        return table.isRowExpanded(record.pk) || record.allocatedQuantity > 0;
      },
      content: ({ record }: { record: any }) => {
        return (
          <BuildLineSubTable
            lineItem={record}
            onEditAllocation={(pk: number) => {
              setSelectedAllocation(pk);
              editAllocation.open();
            }}
            onDeleteAllocation={(pk: number) => {
              setSelectedAllocation(pk);
              deleteAllocation.open();
            }}
          />
        );
      }
    };
  }, [table.isRowExpanded, output]);

  return (
    <>
      {autoAllocateStock.modal}
      {newBuildOrder.modal}
      {allocateStock.modal}
      {deallocateStock.modal}
      {editAllocation.modal}
      {deleteAllocation.modal}
      {orderPartsWizard.wizard}
      {editSubstitutes.modal}

      {/* Virtual Receive Modal */}
      <Modal
        opened={virtualReceiveOpen}
        onClose={() => { setVirtualReceiveOpen(false); setExistingVirtualAllocs([]); }}
        title={
          <Group gap={8}>
            <ThemeIcon color='violet' variant='light' size='sm'>
              <IconPackageImport size={14} />
            </ThemeIcon>
            <Text fw={700}>{t`Virtual Receive`}</Text>
          </Group>
        }
        size='md'
      >
        <Stack gap='sm'>
          <Text size='sm' c='dimmed'>
            {t`Reserve incoming PO stock for this build line. When the PO is physically received, the stock will be automatically allocated to this build.`}
          </Text>
          <Divider />
          <Group justify='space-between'>
            <Text size='sm' fw={600}>{t`Part`}</Text>
            <Text size='sm'>{virtualReceiveRecord?.part_detail?.name}</Text>
          </Group>
          <Group justify='space-between'>
            <Text size='sm' fw={600}>{t`Required`}</Text>
            <Text size='sm'>{virtualReceiveRecord?.quantity}</Text>
          </Group>
          <Group justify='space-between'>
            <Text size='sm' fw={600}>{t`Already Allocated`}</Text>
            <Text size='sm'>{virtualReceiveRecord?.allocated ?? 0}</Text>
          </Group>
          <Group justify='space-between'>
            <Text size='sm' fw={600}>{t`On Order`}</Text>
            <Badge color='blue' variant='light'>{virtualReceiveRecord?.on_order ?? 0}</Badge>
          </Group>
          {existingVirtualAllocs.length > 0 && (
            <>
              <Divider label={t`Existing Virtual Allocations`} labelPosition='left' />
              <Stack gap={4}>
                {existingVirtualAllocs.map((va: any) => (
                  <Group key={va.pk} justify='space-between' p={6} style={{ background: 'var(--mantine-color-violet-0)', borderRadius: 6 }}>
                    <div>
                      <Text size='xs' fw={600}>{va.po_reference ?? `PO Line #${va.po_line}`}</Text>
                      <Text size='xs' c='dimmed'>{t`Qty`}: {va.quantity}</Text>
                    </div>
                    <Tooltip label={t`Delete this virtual allocation`} withArrow>
                      <ActionIcon color='red' variant='subtle' size='sm' onClick={() => handleDeleteVirtualAlloc(va.pk)}>
                        <IconTrash size={14} />
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                ))}
              </Stack>
            </>
          )}
          <Divider label={t`Add New`} labelPosition='left' />
          {virtualReceivePoLines.length === 0 ? (
            <Text size='sm' c='dimmed' fs='italic'>{t`Loading purchase order lines...`}</Text>
          ) : (
            <Select
              label={t`Purchase Order Line`}
              placeholder={t`Select PO line`}
              data={virtualReceivePoLines.map((line: any) => ({
                value: String(line.pk),
                label: `${line.order_detail?.reference ?? `PO #${line.order}`} — qty: ${line.quantity} (rcvd: ${line.received})`
              }))}
              value={virtualReceivePoLineId}
              onChange={setVirtualReceivePoLineId}
            />
          )}
          <NumberInput
            label={t`Quantity to Virtually Receive`}
            value={virtualReceiveQty}
            onChange={(v) => setVirtualReceiveQty(Number(v) || 0)}
            min={1}
          />
          <Group justify='flex-end' mt='sm'>
            <Button variant='default' onClick={() => setVirtualReceiveOpen(false)}>{t`Cancel`}</Button>
            <Button
              color='violet'
              loading={virtualReceiveSaving}
              disabled={!virtualReceivePoLineId || virtualReceiveQty <= 0 || virtualReceivePoLines.length === 0}
              onClick={handleSaveVirtualReceive}
              leftSection={<IconCheck size={16} />}
            >
              {t`Save`}
            </Button>
          </Group>
        </Stack>
      </Modal>
      <InvenTreeTable
        url={apiUrl(ApiEndpoints.build_line_list)}
        tableState={table}
        columns={tableColumns}
        props={{
          params: {
            ...params,
            build: build.pk,
            part_detail: true
          },
          tableActions: tableActions,
          tableFilters: tableFilters,
          rowActions: rowActions,
          dataFormatter: formatRecords,
          enableDownload: true,
          enableSelection: true,
          rowExpansion: rowExpansion
        }}
      />
    </>
  );
}
