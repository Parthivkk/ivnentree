import { t } from '@lingui/core/macro';
import { useMemo, useState } from 'react';
import { apiUrl } from '@lib/functions/Api';
import { InvenTreeTable } from '../InvenTreeTable';
import { TableColumn } from '../Column';
import { useTable } from '../../hooks/UseTable';
import { AddItemButton } from '../../components/buttons/AddItemButton';
import { RowDeleteAction, RowEditAction } from '../RowActions';
import {
  useCreateApiFormModal,
  useDeleteApiFormModal,
  useEditApiFormModal
} from '../../hooks/UseForm';
import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { useUserState } from '../../states/UserState';
import { ModelType } from '@lib/enums/ModelType';
import { UserRoles } from '@lib/enums/Roles';
import type { ApiFormFieldSet } from '@lib/types/Forms';

export function StockPermissionTable() {
  const table = useTable('stock-permission-table');
  const user = useUserState();
  const [selectedPk, setSelectedPk] = useState<number | null>(null);

  const editable = user.isStaff() || user.isSuperuser();

const columns: TableColumn[] = useMemo(() => [
  { accessor: 'user_display', title: t`User`, sortable: true },
  { accessor: 'location_display', title: t`Location`, sortable: true },
  { accessor: 'can_view', title: t`View`, render: r => r.can_view ? '✔' : '❌' },
  { accessor: 'can_edit', title: t`Edit`, render: r => r.can_edit ? '✔' : '❌' },
  { accessor: 'can_delete', title: t`Delete`, render: r => r.can_delete ? '✔' : '❌' },
], []);

  /** Shared Fields */
const permissionFields: ApiFormFieldSet = {
  user: {
    field_type: 'related field',
    api_url: `/api/${ApiEndpoints.user_list}`,
    model: ModelType.user,
    label: t`User`,
    adjustValue: v => v?.id ?? v
  },

  location: {
    field_type: 'related field',
    api_url: `/api/${ApiEndpoints.stock_location_list}`,
    model: ModelType.stocklocation,
    label: t`Stock Location`,
    adjustValue: v => v?.id ?? v
  },

  can_view: { field_type: 'boolean', label: t`Can View` },
  can_edit: { field_type: 'boolean', label: t`Can Edit` },
  can_delete: { field_type: 'boolean', label: t`Can Delete` }
};

  const createPermission = useCreateApiFormModal({
    url: ApiEndpoints.stock_permission_list,
    title: t`Add Stock Permission`,
    fields: permissionFields,
    successMessage: t`Permission Added`,
    table
  });

  const editPermission = useEditApiFormModal({
    url: ApiEndpoints.stock_permission_list,
    pk: selectedPk ?? undefined,
    title: t`Edit Stock Permission`,
    fields: permissionFields,
    fetchInitialData: true,
    onFormSuccess: updated => table.updateRecord(updated)
  });

  const deletePermission = useDeleteApiFormModal({
    url: ApiEndpoints.stock_permission_list,
    pk: selectedPk ?? undefined,
    title: t`Delete Permission`,
    successMessage: t`Permission Deleted`,
    onFormSuccess: () => table.refreshTable()
  });

  interface StockPermissionRecord {
    id: number;
  }

  const rowActions = (record: StockPermissionRecord) => [
    RowEditAction({
      onClick: () => {
        setSelectedPk(record.id);
        editPermission.open();
      },
      hidden: !editable
    }),
    RowDeleteAction({
      onClick: () => {
        setSelectedPk(record.id);
        deletePermission.open();
      },
      hidden: !editable
    })
  ];

  return (
    <>
      {createPermission.modal}
      {editPermission.modal}
      {deletePermission.modal}

      <InvenTreeTable
        url={apiUrl(ApiEndpoints.stock_permission_list)}
        tableState={table}
        columns={columns}
        props={{
          enableSearch: true,
          rowActions,
          tableFilters: [
            {
              name: 'location',
              label: t`Location`,
              type: 'choice',
              apiUrl: `/api/${ApiEndpoints.stock_location_list}`,
            }
          ],


          tableActions: [
            <AddItemButton
              key="new"
              hidden={!editable}
              onClick={createPermission.open}
              tooltip={t`Add Permission`}
            />
          ]
        }}
      />
    </>
  );
}
