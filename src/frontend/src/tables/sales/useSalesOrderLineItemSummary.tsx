import { t } from '@lingui/core/macro';
import { Modal } from '@mantine/core';
import { useState } from 'react';
import { apiUrl } from '@lib/functions/Api';
import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { InvenTreeTable } from '../InvenTreeTable';
import { useTable } from '../../hooks/UseTable';
import { useApi } from '../../../src/contexts/ApiContext';
import { showNotification } from '@mantine/notifications';

export function useSalesOrderLineItemSummary(table: any) {
  const api = useApi();
  const summaryTable = useTable('salesorder-lineitem-summary');

  const [open, setOpen] = useState(false);
  const [data, setData] = useState<any[]>([]);
  const [orderCount, setOrderCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const openModal = async () => {
    const ids = (table.selectedRecords ?? []).map((r: any) => r.pk);

    if (!ids.length) {
      showNotification({
        title: t`No Orders Selected`,
        message: t`Select at least one Sales Order`,
        color: 'yellow'
      });
      return;
    }

    setLoading(true);

    try {
      const res = await api.post(
        apiUrl(ApiEndpoints.sales_order_line_item_summary),
        { order_ids: ids }
      );

      setData(res.data.line_item_summary);
      setOrderCount(res.data.order_count);
      setOpen(true);
    } catch (err: any) {
      showNotification({
        title: t`Error`,
        message: err.message,
        color: 'red'
      });
    } finally {
      setLoading(false);
    }
  };

  const modal = (
    <Modal
      opened={open}
      onClose={() => setOpen(false)}
      title={t`Line Item Summary (Orders: ${orderCount})`}
      size="lg"
    >
      <InvenTreeTable
        tableState={summaryTable}
        tableData={data}
        columns={[
          { accessor: 'part__name', title: t`Part` },
          { accessor: 'part__description', title: t`Description` },
          { accessor: 'total_qty', title: t`Total Qty` }
        ]}
        props={{
          enablePagination: false,
          enableSelection: false,
          enableDownload: false,
          enableReports: false,
          enableColumnSwitching: false,
          enableRefresh: false,
          enableSearch: false
        }}
      />
    </Modal>
  );

  return {
    open: openModal,
    modal,
    loading
  };
}
