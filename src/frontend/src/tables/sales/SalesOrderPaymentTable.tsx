import { t } from '@lingui/core/macro';
import { IconEdit, IconTrash, IconCash } from '@tabler/icons-react';
import { useMemo, useCallback, useState } from 'react';

import { ApiEndpoints } from '../../../lib/enums/ApiEndpoints';
import { UserRoles } from '../../../lib/enums/Roles';
import { apiUrl } from '../../../lib/functions/Api';
import { AddItemButton } from '../../components/buttons/AddItemButton';
import { formatCurrency } from '../../defaults/formatters';
import {
  useCreateApiFormModal,
  useDeleteApiFormModal,
  useEditApiFormModal
} from '../../hooks/UseForm';
import { useTable } from '../../hooks/UseTable';
import { useUserState } from '../../states/UserState';
import type { TableColumn } from '../Column';
import { InvenTreeTable } from '../InvenTreeTable';
import {
  type RowAction,
  RowDeleteAction,
  RowEditAction
} from '../RowActions';

export default function SalesOrderPaymentTable({
  orderId,
  currency,
  orderDetailRefresh,
  editable
}: {
  orderId: number;
  currency: string;
  orderDetailRefresh: () => void;
  editable: boolean;
}) {
  const table = useTable('sales-order-payments');
  const user = useUserState();
  const [selectedPaymentId, setSelectedPaymentId] = useState<number>(0);

  /* -------------------- constants -------------------- */

  const PAYMENT_STATUS_LABELS: Record<string, string> = {
    received: t`Received`,
    pending: t`Pending`,
    overdue: t`Overdue`,
    cancelled: t`Cancelled`
  };

  const PAYMENT_STATUS_CHOICES = [
    { value: 'received', display_name: t`Received` },
    { value: 'pending', display_name: t`Pending` },
    { value: 'cancelled', display_name: t`Cancelled` }
  ];

  /* -------------------- table columns -------------------- */

  const tableColumns: TableColumn[] = useMemo(
    () => [
      {
        accessor: 'status',
        title: t`Status`,
        sortable: true,
        render: (r: any) => PAYMENT_STATUS_LABELS[r.status] ?? r.status
      },
      {
        accessor: 'payment_date',
        title: t`Payment Date`,
        sortable: true,
        render: (r: any) => r.payment_date || '-'
      },
      {
        accessor: 'expected_date',
        title: t`Expected Date`,
        sortable: true,
        render: (r: any) => r.expected_date || '-'
      },
      {
        accessor: 'amount',
        title: t`Amount`,
        sortable: true,
        render: (r: any) => formatCurrency(r.amount, { currency })
      },
      { accessor: 'payment_method', title: t`Method` },
      { accessor: 'reference', title: t`Reference` },
      {
        accessor: 'received_by_detail',
        title: t`Received By`,
        render: (r: any) =>
          r.received_by_detail
            ? `${r.received_by_detail.first_name} ${r.received_by_detail.last_name}`.trim() ||
              r.received_by_detail.username
            : '-'
      },
      {
        accessor: 'notes',
        title: t`Notes`,
        render: (r: any) => r.notes || '-'
      }
    ],
    [currency]
  );

  /* -------------------- shared handlers -------------------- */

  const onSuccess = useCallback(() => {
    table.refreshTable();
    orderDetailRefresh();
  }, [table, orderDetailRefresh]);

  /* -------------------- modals -------------------- */

  const paymentFields = {
    status: {
      label: t`Status`,
      required: true,
      choices: PAYMENT_STATUS_CHOICES
    },
    amount: { label: t`Amount`, required: true },
    payment_date: {
      label: t`Payment Date`,
      required: false
    },
    expected_date: {
      label: t`Expected Date`,
      required: false
    },
    payment_method: { label: t`Payment Method` },
    reference: { label: t`Reference` },
    notes: { label: t`Notes` }
  };

  const newPayment = useCreateApiFormModal({
    url: ApiEndpoints.sales_order_payment_list,
    title: t`Add Payment`,
    fields: {
      order: { hidden: true, value: orderId },
      ...paymentFields
    },
    initialData: {
      order: orderId,
      status: 'received'
    },
    table,
    onFormSuccess: onSuccess
  });

  const editPayment = useEditApiFormModal({
    url: ApiEndpoints.sales_order_payment_list,
    pk: selectedPaymentId,
    title: t`Edit Payment`,
    fields: paymentFields,
    table,
    onFormSuccess: onSuccess
  });

  const deletePayment = useDeleteApiFormModal({
    url: ApiEndpoints.sales_order_payment_list,
    pk: selectedPaymentId,
    title: t`Delete Payment`,
    table,
    onFormSuccess: onSuccess
  });

const receivePayment = useCreateApiFormModal({
  url: apiUrl(
    `${ApiEndpoints.sales_order_payment_list}${selectedPaymentId}/receive/`
  ),
  title: t`Receive Payment`,
  onFormSuccess: onSuccess,
  preFormWarning: t`Mark this payment as received?`,
  successMessage: t`Payment received`,
  fields: {}
});


  /* -------------------- row actions -------------------- */

const rowActions = useCallback(
  (record: any): RowAction[] => [
    {
      title: t`Receive`,
      icon: <IconCash />,
      hidden:
        !editable ||
        record.status === 'received' ||
        !user.hasChangeRole(UserRoles.sales_order),
      onClick: () => {
        setSelectedPaymentId(record.pk);
        receivePayment.open();
      }
    },
    RowEditAction({
      hidden: !editable || !user.hasChangeRole(UserRoles.sales_order),
      onClick: () => {
        setSelectedPaymentId(record.pk);
        editPayment.open();
      }
    }),
    RowDeleteAction({
      hidden:
        !editable ||
        !user.hasDeleteRole(UserRoles.sales_order) ||
        record.status === 'received',
      onClick: () => {
        setSelectedPaymentId(record.pk);
        deletePayment.open();
      }
    })
  ],
  [editable, user, editPayment, deletePayment, receivePayment]
);

  /* -------------------- table actions -------------------- */

  const tableActions = useMemo(
    () => [
      <AddItemButton
        key="add-payment"
        tooltip={t`Add Payment`}
        hidden={!editable || !user.hasAddRole(UserRoles.sales_order)}
        onClick={newPayment.open}
      />
    ],
    [editable, user, newPayment]
  );

  /* -------------------- render -------------------- */

  return (
    <>
      {newPayment.modal}
      {editPayment.modal}
      {deletePayment.modal}
      {receivePayment.modal}

      <InvenTreeTable
        url={apiUrl(ApiEndpoints.sales_order_payment_list)}
        tableState={table}
        columns={tableColumns}
        props={{
          params: { order: orderId },
          tableActions,
          rowActions,
          enableSelection: false,
          enableDownload: true,
          enableSearch: true
        }}
      />
    </>
  );
}
