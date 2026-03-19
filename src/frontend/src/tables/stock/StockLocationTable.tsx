
import { t } from '@lingui/core/macro';
import { Group, SegmentedControl } from '@mantine/core';
import { IconLayoutGrid, IconList } from '@tabler/icons-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { UserRoles } from '@lib/enums/Roles';
import { apiUrl } from '@lib/functions/Api';
import type { TableFilter } from '@lib/types/Filters';
import { api } from '../../App';
import { AddItemButton } from '../../components/buttons/AddItemButton';
import { ActionDropdown } from '../../components/items/ActionDropdown';
import { ApiIcon } from '../../components/items/ApiIcon';
import { StockLocationCardGrid } from '../../components/stock/StockLocationCard';
import { stockLocationFields } from '../../forms/StockForms';
import { InvenTreeIcon } from '../../functions/icons';
import {
  useBulkEditApiFormModal,
  useCreateApiFormModal,
  useEditApiFormModal
} from '../../hooks/UseForm';
import { useTable } from '../../hooks/UseTable';
import { useUserState } from '../../states/UserState';
import type { TableColumn } from '../Column';
import { BooleanColumn, DescriptionColumn } from '../ColumnRenderers';
import { InvenTreeTable } from '../InvenTreeTable';
import { type RowAction, RowEditAction } from '../RowActions';

/**
 * Stock location table with Table ↔ Card view toggle and My Groups filter.
 */
export function StockLocationTable({ parentId }: Readonly<{ parentId?: any }>) {
  const table = useTable('stocklocation');
  const user = useUserState();

  // View mode: table or grid
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // All fetched records (used for grid view)
  const [allRecords, setAllRecords] = useState<any[]>([]);

  // Group name map: { groupId -> groupName } for card badges
  const [groupMap, setGroupMap] = useState<Record<number, string>>({});

  // Load group name map once
  useEffect(() => {
    api
      .get(apiUrl(ApiEndpoints.group_list), { params: { limit: 200 } })
      .then((res) => {
        const results = res.data?.results ?? res.data ?? [];
        const map: Record<number, string> = {};
        for (const g of results) map[g.pk] = g.name;
        setGroupMap(map);
      })
      .catch(() => { });
  }, []);

  // Fetch records for grid view
  useEffect(() => {
    if (viewMode !== 'grid') return;

    api
      .get(apiUrl(ApiEndpoints.stock_location_list), {
        params: {
          parent: parentId,
          top_level: parentId === undefined ? true : undefined,
          limit: 500
        }
      })
      .then((res) => {
        setAllRecords(res.data?.results ?? res.data ?? []);
      })
      .catch(() => { });
  }, [viewMode, parentId]);

  const tableFilters: TableFilter[] = useMemo(() => {
    return [
      {
        name: 'cascade',
        label: t`Include Sublocations`,
        description: t`Include sublocations in results`
      },
      {
        name: 'structural',
        label: t`Structural`,
        description: t`Show structural locations`
      },
      {
        name: 'external',
        label: t`External`,
        description: t`Show external locations`
      },
      {
        name: 'has_location_type',
        label: t`Has location type`
      },
      {
        name: 'location_type',
        label: t`Location Type`,
        description: t`Filter by location type`,
        apiUrl: apiUrl(ApiEndpoints.stock_location_type_list),
        model: ModelType.stocklocationtype,
        modelRenderer: (instance: any) => instance.name
      }
    ];
  }, []);

  const tableColumns: TableColumn[] = useMemo(() => {
    return [
      {
        accessor: 'name',
        switchable: false,
        render: (record: any) => (
          <Group gap='xs'>
            {record.icon && <ApiIcon name={record.icon} />}
            {record.name}
          </Group>
        )
      },
      DescriptionColumn({}),
      {
        accessor: 'pathstring',
        sortable: true
      },
      {
        accessor: 'items',
        sortable: true
      },
      BooleanColumn({
        accessor: 'structural',
        defaultVisible: false
      }),
      BooleanColumn({
        accessor: 'external',
        defaultVisible: false
      }),
      {
        accessor: 'location_type',
        sortable: false,
        render: (record: any) => record.location_type_detail?.name
      }
    ];
  }, []);

  const newLocation = useCreateApiFormModal({
    url: ApiEndpoints.stock_location_list,
    title: t`Add Stock Location`,
    fields: stockLocationFields(),
    focus: 'name',
    initialData: {
      parent: parentId
    },
    follow: true,
    modelType: ModelType.stocklocation,
    table: table
  });

  const [selectedLocation, setSelectedLocation] = useState<number>(-1);

  const editLocation = useEditApiFormModal({
    url: ApiEndpoints.stock_location_list,
    pk: selectedLocation,
    title: t`Edit Stock Location`,
    fields: stockLocationFields(),
    onFormSuccess: (record: any) => table.updateRecord(record)
  });

  const setParent = useBulkEditApiFormModal({
    url: ApiEndpoints.stock_location_list,
    items: table.selectedIds,
    title: t`Set Parent Location`,
    fields: {
      parent: {}
    },
    onFormSuccess: table.refreshTable
  });

  const tableActions = useMemo(() => {
    const can_add = user.hasAddRole(UserRoles.stock_location);
    const can_edit = user.hasChangeRole(UserRoles.stock_location);

    return [
      // View mode toggle
      <SegmentedControl
        key='view-toggle'
        size='xs'
        value={viewMode}
        onChange={(v) => setViewMode(v as 'table' | 'grid')}
        data={[
          { value: 'table', label: <IconList size={14} /> },
          { value: 'grid', label: <IconLayoutGrid size={14} /> }
        ]}
      />,

      <ActionDropdown
        key='location-actions'
        tooltip={t`Location Actions`}
        icon={<InvenTreeIcon icon='location' />}
        disabled={!table.hasSelectedRecords}
        actions={[
          {
            name: t`Set Parent`,
            icon: <InvenTreeIcon icon='location' />,
            tooltip: t`Set parent location for the selected items`,
            hidden: !can_edit,
            disabled: !table.hasSelectedRecords,
            onClick: () => setParent.open()
          }
        ]}
      />,
      <AddItemButton
        key='add-stock-location'
        tooltip={t`Add Stock Location`}
        onClick={() => newLocation.open()}
        hidden={!can_add}
      />
    ];
  }, [user, table.hasSelectedRecords, viewMode]);

  const rowActions = useCallback(
    (record: any): RowAction[] => {
      const can_edit = user.hasChangeRole(UserRoles.stock_location);
      return [
        RowEditAction({
          hidden: !can_edit,
          onClick: () => {
            setSelectedLocation(record.pk);
            editLocation.open();
          }
        })
      ];
    },
    [user]
  );

  return (
    <>
      {newLocation.modal}
      {editLocation.modal}
      {setParent.modal}

      {viewMode === 'grid' ? (
        <>
          <Group justify='flex-end' mb='sm' gap='xs'>
            {tableActions}
          </Group>
          <StockLocationCardGrid
            records={allRecords}
            groupMap={groupMap}
            onEdit={(pk) => {
              setSelectedLocation(pk);
              editLocation.open();
            }}
          />
        </>
      ) : (
        <InvenTreeTable
          url={apiUrl(ApiEndpoints.stock_location_list)}
          tableState={table}
          columns={tableColumns}
          props={{
            enableSelection: true,
            enableDownload: true,
            enableLabels: true,
            enableReports: true,
            params: {
              parent: parentId,
              top_level: parentId === undefined ? true : undefined
            },
            tableFilters: tableFilters,
            tableActions: tableActions,
            rowActions: rowActions,
            modelType: ModelType.stocklocation
          }}
        />
      )}
    </>
  );
}
