import { t } from '@lingui/core/macro';
import { useMemo, useCallback, useState } from 'react';

import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { UserRoles } from '@lib/enums/Roles';
import { apiUrl } from '@lib/functions/Api';

import { useTable } from '../../hooks/UseTable';
import { useUserState } from '../../states/UserState';

import { AddItemButton } from '../../components/buttons/AddItemButton';

import { InvenTreeTable } from '../InvenTreeTable';
import type { TableColumn } from '../Column';
import { RowEditAction, RowCancelAction, type RowAction } from '../RowActions';

import {
  useCreateApiFormModal,
  useEditApiFormModal,
  useDeleteApiFormModal
} from '../../hooks/UseForm';

export default function CourierCompanyTable() {

  const table = useTable('courier-company');
  const user = useUserState();

  const [selectedCourier, setSelectedCourier] = useState<any>({});

  /* -----------------------------
     FORM FIELDS (MATCH BACKEND)
  ----------------------------- */

  const courierCompanyFields = useMemo(() => {
    return {
      company_name: {
        type: 'text',
        label: t`Company Name`,
        required: true
      },
      website: {
        type: 'url',
        label: t`Website`
      },
      tracking_link: {
        type: 'url',
        label: t`Tracking Link`
      }
    };
  }, []);

  /* -----------------------------
     CREATE
  ----------------------------- */

  const newCourierCompany = useCreateApiFormModal({
    url: ApiEndpoints.courier_company_list,
    fields: courierCompanyFields,
    title: t`Add Courier Company`,
    table: table
  });

  /* -----------------------------
     EDIT
  ----------------------------- */

  const editCourierCompany = useEditApiFormModal({
    url: ApiEndpoints.courier_company_list,
    pk: selectedCourier.pk,
    fields: courierCompanyFields,
    title: t`Edit Courier Company`,
    table: table
  });

  /* -----------------------------
     DELETE
  ----------------------------- */

  const deleteCourierCompany = useDeleteApiFormModal({
    url: ApiEndpoints.courier_company_list,
    pk: selectedCourier.pk,
    title: t`Delete Courier Company`,
    table: table
  });

  /* -----------------------------
     TABLE COLUMNS
  ----------------------------- */

  const tableColumns: TableColumn[] = useMemo(() => {
    return [
      {
        accessor: 'company_name',
        title: t`Company Name`,
        sortable: true
      },
      {
        accessor: 'website',
        title: t`Website`,
        render: (record: any) =>
          record.website ? (
            <a href={record.website} target="_blank" rel="noreferrer">
              {record.website}
            </a>
          ) : (
            '-'
          )
      },
      {
        accessor: 'tracking_link',
        title: t`Tracking Link`,
        render: (record: any) =>
          record.tracking_link ? (
            <a href={record.tracking_link} target="_blank" rel="noreferrer">
              {t`Track`}
            </a>
          ) : (
            '-'
          )
      }
    ];
  }, []);

  /* -----------------------------
     ROW ACTIONS
  ----------------------------- */

  const rowActions = useCallback(
    (record: any): RowAction[] => {
      return [
        RowEditAction({
          hidden: !user.hasChangeRole(UserRoles.sales_order),
          tooltip: t`Edit Courier Company`,
          onClick: () => {
            setSelectedCourier(record);
            editCourierCompany.open();
          }
        }),

        RowCancelAction({
          hidden: !user.hasDeleteRole(UserRoles.sales_order),
          tooltip: t`Delete Courier Company`,
          onClick: () => {
            setSelectedCourier(record);
            deleteCourierCompany.open();
          }
        })
      ];
    },
    [user]
  );

  /* -----------------------------
     TABLE ACTIONS
  ----------------------------- */

  const tableActions = useMemo(() => {
    return [
      <AddItemButton
        key="add-courier-company"
        tooltip={t`Add Courier Company`}
        hidden={!user.hasAddRole(UserRoles.sales_order)}
        onClick={() => newCourierCompany.open()}
      />
    ];
  }, [user]);

    /* -----------------------------
    TABLE FILTERS
    ----------------------------- */

    const tableFilters = useMemo(() => {
    return [
        {
        name: 'website_missing',          // ⭐ MUST MATCH backend
        label: t`Website Missing`,
        description: t`Show courier companies without website`
        },
        {
        name: 'tracking_link_missing',   // ⭐ MUST MATCH backend
        label: t`Tracking Link Missing`,
        description: t`Show courier companies without tracking link`
        }
    ];
    }, []);
  /* -----------------------------
     RENDER
  ----------------------------- */

  return (
    <>
      {newCourierCompany.modal}
      {editCourierCompany.modal}
      {deleteCourierCompany.modal}

      <InvenTreeTable
        url={apiUrl(ApiEndpoints.courier_company_list)}
        tableState={table}
        columns={tableColumns}
        props={{
          modelType: ModelType.couriercompany,
          tableActions: tableActions,
          tableFilters: tableFilters,   // ⭐ ADD THIS
          rowActions: rowActions,
          enableSelection: false,
          enableReports: false
        }}
      />
    </>
  );
}