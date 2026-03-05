
// import { t } from '@lingui/core/macro';
// import { useMemo } from 'react';
// import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
// import { ModelType } from '@lib/enums/ModelType';
// import { UserRoles } from '@lib/enums/Roles';
// import { apiUrl } from '@lib/functions/Api';
// import type { TableFilter } from '@lib/types/Filters';
// import { AddItemButton } from '../../components/buttons/AddItemButton';
// import { ProgressBar } from '../../components/items/ProgressBar';
// import { formatCurrency } from '../../defaults/formatters';
// import { useSalesOrderFields } from '../../forms/SalesOrderForms';
// import { useCreateApiFormModal } from '../../hooks/UseForm';
// import { useTable } from '../../hooks/UseTable';
// import { useUserState } from '../../states/UserState';
// import { companyFields } from '../../forms/CompanyForms';
// import { Modal, ScrollArea, Group } from '@mantine/core';
// import {
//   CompanyColumn,
//   CreatedByColumn,
//   CreationDateColumn,
//   DescriptionColumn,
//   LineItemsProgressColumn,
//   ProjectCodeColumn,
//   ReferenceColumn,
//   ResponsibleColumn,
//   ShipmentDateColumn,
//   StartDateColumn,
//   StatusColumn,
//   TargetDateColumn,
//   ShippingLabelColumn
// } from '../ColumnRenderers';
// import {
//   AssignedToMeFilter,
//   CompletedAfterFilter,
//   CompletedBeforeFilter,
//   CreatedAfterFilter,
//   CreatedBeforeFilter,
//   CreatedByFilter,
//   HasProjectCodeFilter,
//   MaxDateFilter,
//   MinDateFilter,
//   OrderStatusFilter,
//   OutstandingFilter,
//   OverdueFilter,
//   ProjectCodeFilter,
//   ResponsibleFilter,
//   StartDateAfterFilter,
//   StartDateBeforeFilter,
//   TargetDateAfterFilter,
//   TargetDateBeforeFilter,
//   PartFilter
// } from '../Filter';
// import { InvenTreeTable } from '../InvenTreeTable';
// import { Anchor } from '@mantine/core';
// import { Link } from 'react-router-dom';
// import type { ApiFormFieldSet } from '@lib/types/Forms';
// import { Button, Progress, Stack, Text } from '@mantine/core';
// import { IconFileDownload } from '@tabler/icons-react';
// import { showNotification } from '@mantine/notifications'; // optional but nice
// import { useState } from 'react';
// import { api } from '../../../src/App';
// import { ActionButton } from '../../components/buttons/ActionButton';

// export function SalesOrderTable({
//   partId,
//   customerId
// }: Readonly<{
//   partId?: number;
//   customerId?: number;
// }>) {
//   const table = useTable(!!partId ? 'salesorder-part' : 'salesorder-index');
//   const user = useUserState();

//   // UI state for label generation
//   const [generating, setGenerating] = useState(false);
//   const [progress, setProgress] = useState<number>(0);
//   const [total, setTotal] = useState<number>(0);
//   const [statusMessage, setStatusMessage] = useState<string | null>(null);
//   const [taskId, setTaskId] = useState<string | null>(null);
//   const [invoiceLoading, setInvoiceLoading] = useState(false);
//   const [dtdcLoading, setDtdcLoading] = useState(false);
//   const [labelsLoading, setLabelsLoading] = useState(false);
//   const [dtdcResultOpen, setDtdcResultOpen] = useState(false);
//   const [dtdcCreated, setDtdcCreated] = useState<any[]>([]);
//   const [dtdcErrors, setDtdcErrors] = useState<any[]>([]);
//   // Helper: get selected PKs from the table state
//   const getSelectedIds = (): number[] => {
//     // table.selectedRecords is the pattern used by the InvenTree tableState
//     return (table.selectedRecords ?? []).map((r: any) => r.pk).filter(Boolean);
//   };

//   // Helper: download blob as file
//   const downloadBlob = (blob: Blob, filename: string) => {
//     console.log("Downloading blob:", filename, blob.size);

//     const url = window.URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = filename;
//     document.body.appendChild(a);
//     a.click();
//     a.remove();
//     window.URL.revokeObjectURL(url);
//   };

//   // ----------------------
//   // Utility: Get cookie value
//   // ----------------------
//   function getCookie(name: string): string | null {
//     const value = `; ${document.cookie}`;
//     const parts = value.split(`; ${name}=`);
//     if (parts.length === 2) {
//       const part = parts.pop();
//       if (part) return part.split(';').shift() || null;
//     }
//     return null;
//   }

//   // ----------------------
//   // Main handler function
//   // ----------------------
//   const handleBatchLabelWithProgress = async () => {
//     const ids = getSelectedIds();
//     if (!ids.length) {
//       showNotification({
//         title: "No Orders Selected",
//         message: "Select at least one Sales Order.",
//         color: "yellow",
//       });
//       return;
//     }

//     try {
//       setLabelsLoading(true);          // 🔴 disable Labels button
//       setGenerating(true);             // 🔁 show progress bar block
//       setStatusMessage("Starting...");
//       setProgress(0);
//       setTotal(0);

//       const start = await api.post(
//         apiUrl(ApiEndpoints.sales_order_batch_label),
//         { order_ids: ids }
//       );

//       const taskId = start.data.task_id;
//       setTaskId(taskId);
//       console.log("🚀 Received taskId:", taskId);

//       const interval = setInterval(async () => {
//         try {
//           console.log("⏳ Polling running...", taskId);
//           const progressUrl = `/api/order/so/batch-shipping-label-progress/${taskId}/`;
//           const res = await api.get(progressUrl);
//           const data = res.data;
//           console.log("Progress response:", data);

//           if (data.status === "in-progress") {
//             setProgress(data.progress);
//             setTotal(data.total);
//             setStatusMessage(`Processing ${data.progress}/${data.total}...`);
//           }

//           if (data.status === "ready") {
//             clearInterval(interval);

//             const labelUrl = data.label_download_url;
//             const invoiceUrl = data.invoice_download_url;

//             const labelBlob = await api.get(labelUrl, { responseType: "blob" });
//             downloadBlob(labelBlob.data, `SalesOrder_Labels_${Date.now()}.pdf`);

//             showNotification({
//               title: "Done",
//               message: "Labels downloaded.",
//               color: "green",
//             });

//             if (invoiceUrl) {
//               setStatusMessage("Downloading invoices...");
//               const invoiceBlob = await api.get(invoiceUrl, { responseType: "blob" });
//               downloadBlob(invoiceBlob.data, `SalesOrder_Invoices_${Date.now()}.pdf`);

//               showNotification({
//                 title: "Done",
//                 message: "Invoices downloaded.",
//                 color: "green",
//               });
//             }
//             // ✅ hide progress + re-enable button
//             setGenerating(false);
//             setLabelsLoading(false);
//             setStatusMessage(null);
//             setProgress(0);
//             setTotal(0);
//           }

//           if (data.status === "failed") {
//             clearInterval(interval);
//             showNotification({
//               title: "Failed",
//               message: data.error,
//               color: "red",
//             });

//             setGenerating(false);
//             setLabelsLoading(false);
//             setStatusMessage(`Failed: ${data.error ?? ""}`);
//           }
//         } catch (pollErr: any) {
//           console.error("Polling error:", pollErr);
//           clearInterval(interval);
//           setGenerating(false);
//           setLabelsLoading(false);
//           showNotification({
//             title: "Error",
//             message: pollErr.message,
//             color: "red",
//           });
//         }
//       }, 800);
//     } catch (err: any) {
//       console.error("Start job error:", err);
//       setGenerating(false);
//       setLabelsLoading(false);
//       showNotification({ title: "Error", message: err.message, color: "red" });
//     }
//   };


//   const handleGenerateDTDC = async () => {
//     setDtdcLoading(true);

//     try {
//       const ids = getSelectedIds();
//       if (!ids.length) {
//         showNotification({
//           title: "No Orders Selected",
//           message: "Select at least one Sales Order.",
//           color: "yellow",
//         });
//         return;
//       }

//       const res = await api.post(
//         apiUrl(ApiEndpoints.sales_order_generate_dtdc),
//         { order_ids: ids }
//       );

//       const created = res.data.created_shipments || [];
//       const errors = res.data.errors || [];

//       setDtdcCreated(created);
//       setDtdcErrors(errors);
//       setDtdcResultOpen(true); // 🔥 OPEN POPUP

//       (table as any).refresh?.();

//     } catch (err: any) {
//       showNotification({
//         title: "DTDC Error",
//         message: err.message,
//         color: "red",
//       });
//     } finally {
//       setDtdcLoading(false);
//     }
//   };



//   const handleGenerateInvoice = async () => {
//     setInvoiceLoading(true);
//     try {
//       const ids = getSelectedIds();
//       if (!ids.length) {
//         showNotification({
//           title: "No Orders Selected",
//           message: "Select at least one Sales Order.",
//           color: "yellow",
//         });
//         return;
//       }

//       const res = await api.post(
//         apiUrl(ApiEndpoints.sales_order_generate_invoice),
//         { order_ids: ids },
//         { responseType: "blob" }
//       );

//       const blob = new Blob([res.data], { type: "application/pdf" });
//       const url = window.URL.createObjectURL(blob);
//       const a = document.createElement("a");
//       a.href = url;
//       a.download = `Invoices_${Date.now()}.pdf`;
//       a.click();
//       window.URL.revokeObjectURL(url);

//       showNotification({
//         title: "Invoice Generated",
//         message: "PDF downloaded successfully.",
//         color: "green",
//       });
//     } catch (err: any) {
//       showNotification({
//         title: "Error",
//         message: err.message,
//         color: "red",
//       });
//     } finally {
//       setInvoiceLoading(false);
//     }
//   };

//   // Function to download the label file
//   // const downloadLabel = (url: string, filename: string): void => {
//   //   const link = document.createElement('a');
//   //   link.href = url;
//   //   link.download = filename; // Set the filename
//   //   link.setAttribute('download', filename);
//   //   link.style.display = 'none';

//   //   // Append to body, trigger the download, and remove the link
//   //   document.body.appendChild(link);
//   //   link.click();

//   //   // Cleanup
//   //   setTimeout(() => {
//   //     document.body.removeChild(link);
//   //   }, 100);
//   // };


//   const tableFilters: TableFilter[] = useMemo(() => {
//     const filters: TableFilter[] = [
//       OrderStatusFilter({ model: ModelType.salesorder }),
//       OutstandingFilter(),
//       OverdueFilter(),
//       AssignedToMeFilter(),
//       MinDateFilter(),
//       MaxDateFilter(),
//       CreatedBeforeFilter(),
//       CreatedAfterFilter(),
//       TargetDateBeforeFilter(),
//       TargetDateAfterFilter(),
//       StartDateBeforeFilter(),
//       StartDateAfterFilter(),
//       {
//         name: 'has_target_date',
//         type: 'boolean',
//         label: t`Has Target Date`,
//         description: t`Show orders with a target date`
//       },
//       {
//         name: 'has_start_date',
//         type: 'boolean',
//         label: t`Has Start Date`,
//         description: t`Show orders with a start date`
//       },
//       CompletedBeforeFilter(),
//       CompletedAfterFilter(),
//       HasProjectCodeFilter(),
//       ProjectCodeFilter(),
//       ResponsibleFilter(),
//       CreatedByFilter(),
//       PartFilter()
//     ];

//     if (!!partId) {
//       filters.push({
//         name: 'include_variants',
//         type: 'boolean',
//         label: t`Include Variants`,
//         description: t`Include orders for part variants`
//       });
//     }

//     // Add part_name filter for searching parts by name/SKU
//     // In SalesOrderTable.tsx
//     filters.push(
//       //   {
//       //   name: 'part_name',
//       //   type: 'text',
//       //   label: t`Part Name / SKU`,
//       //   description: t`Search sales orders by part name or SKU`
//       // },
//       {
//         name: 'include_part',
//         type: 'boolean',
//         label: t`Include Part`,
//         description: t`Include or exclude matching parts`,
//       },
//       {
//         name: 'fifo_stock_status',
//         type: 'choice',
//         label: t`Stock Based Status`,
//         description: t`Filter by sales orders that are complete or pending based on stock`,
//         choices: [
//           { value: 'complete', label: t`Complete` },
//           { value: 'pending', label: t`Pending` }
//         ]
//       },
//       {
//         name: 'region_type',
//         type: 'choice',
//         label: t`Country Orders`,
//         description: t`Filter sales orders for customers in a specific country`,
//         choices: [
//           { value: 'india', label: t`India` },
//           { value: 'international', label: t`International` }
//         ]
//       },
//       {
//         name: 'gujarat_orders',
//         type: 'boolean',
//         label: t`Gujarat Orders`,
//         description: t`Filter sales orders for customers in Gujarat`
//       },
//       {
//         name: 'shipment_delivered',
//         type: 'boolean',
//         label: t`Shipment Delivered`,
//         description: t`Filter sales orders based on whether their shipments have been delivered`
//       },
//       {
//         name: 'country',
//         type: 'text',
//         label: t`Customer Country`,
//         description: t`Filter sales orders by the country of the customer`
//       },
//       {
//         name: 'usa_orders',
//         type: 'boolean',
//         label: t`USA Orders`,
//         description: t`Filter sales orders for customers in the USA`
//       },
//       {
//         name: 'batch',
//         type: 'text',
//         label: t`Batch`,
//         description: t`Filter sales orders by batch identifier`
//       },
//       {
//         name: 'shipment_tracking_missing',
//         type: 'boolean',
//         label: t`Missing Shipment Tracking`,
//         description: t`Filter sales orders with shipments missing tracking information`
//       }
//     );

//     return filters;
//   }, [partId]);

//   const params = { is_customer: true };
//   // New modal for Add Company
//   const newCompany = useCreateApiFormModal({
//     url: ApiEndpoints.company_list,
//     title: t`Add Company`,
//     fields: companyFields(),
//     initialData: params,
//     follow: true,
//     modelType: ModelType.company
//   });

//   const addressFields: ApiFormFieldSet = useMemo(() => {
//     return {
//       company: {},
//       title: {},
//       primary: {},
//       line1: {},
//       line2: {},
//       postal_code: {},
//       postal_city: {},
//       province: {},
//       country: {},
//       shipping_notes: {},
//       internal_shipping_notes: {},
//       link: {}
//     };
//   }, []);

//   const newAddress = useCreateApiFormModal({
//     url: ApiEndpoints.address_list,
//     title: t`Add Address`,
//     fields: addressFields,
//     // initialData: {
//     //   company: companyId
//     // },
//     successMessage: t`Address created`,
//     table: table
//   });

//   // Pass the newCompany modal to the salesOrderFields
//   const salesOrderFields = useSalesOrderFields({
//     modals: {
//       company: newCompany,
//       address: newAddress
//     }

//   });

//   const newSalesOrder = useCreateApiFormModal({
//     url: ApiEndpoints.sales_order_list,
//     title: t`Add Sales Order`,
//     fields: salesOrderFields,
//     initialData: {
//       customer: customerId
//     },
//     follow: true,
//     modelType: ModelType.salesorder
//   });

//   const tableActions = useMemo(() => [
//     <AddItemButton
//       key="add"
//       tooltip="Add Sales Order"
//       onClick={() => newSalesOrder.open()}
//       hidden={!user.hasAddRole(UserRoles.sales_order)}

//     />,

//     <Button
//       key="invoice"
//       leftSection={<IconFileDownload size={16} />}
//       color="grape"
//       variant="filled"
//       loading={invoiceLoading}
//       disabled={!table.selectedRecords?.length || invoiceLoading}
//       onClick={handleGenerateInvoice}
//       style={{ whiteSpace: 'nowrap', flexShrink: 0 }}

//     >
//       Generate Invoice
//     </Button>,

//     <Button
//       key="dtdc"
//       leftSection={<IconFileDownload size={16} />}
//       color="blue"
//       variant="filled"
//       loading={dtdcLoading}
//       disabled={!table.selectedRecords?.length || dtdcLoading}
//       onClick={handleGenerateDTDC}
//       style={{ whiteSpace: 'nowrap', flexShrink: 0 }}

//     >
//       Generate DTDC
//     </Button>,

//     <Button
//       key="labels"
//       leftSection={<IconFileDownload size={16} />}
//       variant="default"
//       loading={labelsLoading}
//       disabled={!table.selectedRecords?.length || labelsLoading}
//       onClick={handleBatchLabelWithProgress}
//       style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
//     >
//       Generate Labels
//     </Button>

//   ], [
//     table.selectedRecords,
//     invoiceLoading,
//     dtdcLoading,
//     labelsLoading,
//     newSalesOrder,
//     user
//   ]);


//   const tableColumns = useMemo(() => {
//     return [
//       ReferenceColumn({}),
//       // {
//       //   accessor: 'customer__name',
//       //   title: t`Customer`,
//       //   sortable: true,
//       //   render: (record: any) => <CompanyColumn company={record.customer_detail} />
//       // },
//       {
//         accessor: 'customer__name',
//         title: t`Customer`,
//         sortable: true,
//         render: (record: any) => {
//           const customer = record?.customer_detail;
//           if (!customer) return '-';

//           const url = `/company/${customer.pk}/details`;

//           return (
//             <Anchor component={Link} to={url} title={customer.name}>
//               <CompanyColumn company={customer} />
//             </Anchor>
//           );
//         }
//       },
//       // Use the ShippingLabelColumn here
//       ShippingLabelColumn({}),  // This is where you add the custom column for shipping labels

//       {
//         accessor: 'customer_reference',
//         title: t`Customer Reference`
//       },
//       DescriptionColumn({}),
//       LineItemsProgressColumn(),
//       {
//         accessor: 'shipments_count',
//         title: t`Shipments`,
//         render: (record: any) => (
//           <ProgressBar progressLabel value={record.completed_shipments_count} maximum={record.shipments_count} />
//         )
//       },
//       StatusColumn({ model: ModelType.salesorder }),
//       ProjectCodeColumn({ defaultVisible: false }),
//       CreationDateColumn({ defaultVisible: false }),
//       CreatedByColumn({ defaultVisible: false }),
//       StartDateColumn({ defaultVisible: false }),
//       TargetDateColumn({}),
//       ShipmentDateColumn({}),
//       ResponsibleColumn({}),
//       {
//         accessor: 'total_price',
//         title: t`Total Price`,
//         sortable: true,
//         render: (record: any) => formatCurrency(record.total_price, { currency: record.order_currency || record.customer_detail?.currency })
//       },
//       {
//         accessor: 'batch',
//         title: t`Batch`,
//         defaultVisible: false
//       }
//     ];
//   }, []);
//   const downloadDTDCErrorCSV = (errors: any[]) => {
//     const rows = [
//       ["Reference", "Order ID", "Error"],
//       ...errors.map(e => [
//         e.reference || "",
//         e.order_id || "",
//         typeof e.error === "string" ? e.error : e.error?.message || ""
//       ])
//     ];

//     const csv = rows.map(r => r.join(",")).join("\n");
//     const blob = new Blob([csv], { type: "text/csv" });

//     downloadBlob(blob, `DTDC_Errors_${Date.now()}.csv`);
//   };

//   return (
//     <>
//       {newSalesOrder.modal}
//       {newCompany.modal} {/* Keep this modal rendering here */}
//       {newAddress.modal}

//       {/* {generating && (
//         <Stack gap="xs" mb="sm">
//           <Text size="sm">{statusMessage}</Text>
//           <Progress value={total ? (progress / total) * 100 : 0} w={300} />
//           <Text size="xs">Progress: {progress}/{total}</Text>
//         </Stack>
//       )} */}

//       {generating && (
//         <div
//           style={{
//             position: "fixed",
//             bottom: "20px",
//             right: "20px",
//             zIndex: 9999,
//             width: "260px",
//             background: "white",
//             padding: "12px",
//             borderRadius: "8px",
//             boxShadow: "0 2px 12px rgba(0,0,0,0.15)"
//           }}
//         >
//           <Stack gap={6}>
//             <Text size="sm">{statusMessage}</Text>

//             <ProgressBar
//               value={progress}
//               maximum={total || 1}
//               progressLabel
//               animated
//               size="sm"
//             />
//           </Stack>
//         </div>
//       )}
//       <Modal
//         opened={dtdcResultOpen}
//         onClose={() => setDtdcResultOpen(false)}
//         title="DTDC Bulk Result"
//         size="lg"
//       >
//         <ScrollArea h={300}>
//           <Stack gap="sm">

//             {/* ✅ SUCCESS */}
//             {dtdcCreated.length > 0 && (
//               <>
//                 <Text fw={600} c="green">✅ Created Shipments</Text>
//                 {dtdcCreated.map((s, i) => (
//                   <Text size="sm" key={i}>
//                     📦 {s.reference} → {s.tracking_number}
//                   </Text>
//                 ))}
//               </>
//             )}

//             {/* ❌ ERRORS */}
//             {dtdcErrors.length > 0 && (
//               <>
//                 <Text fw={600} c="red" mt="sm">❌ Errors</Text>
//                 {dtdcErrors.map((e, i) => (
//                   <Text size="sm" key={i}>
//                     {e.reference || `SO-${e.order_id}`} —{" "}
//                     {typeof e.error === "string"
//                       ? e.error
//                       : e.error?.message || "Unknown error"}
//                   </Text>
//                 ))}
//               </>
//             )}
//           </Stack>
//         </ScrollArea>

//         {/* FOOTER ACTIONS */}
//         <Group justify="space-between" mt="md">
//           {dtdcErrors.length > 0 && (
//             <Button
//               variant="outline"
//               color="red"
//               onClick={() => downloadDTDCErrorCSV(dtdcErrors)}
//             >
//               Download Error Orders
//             </Button>
//           )}

//           <Button onClick={() => setDtdcResultOpen(false)}>
//             Close
//           </Button>
//         </Group>
//       </Modal>

//       <InvenTreeTable
//         url={apiUrl(ApiEndpoints.sales_order_list)}
//         tableState={table}
//         columns={tableColumns}
//         props={{
//           params: {
//             customer_detail: true,
//             part: partId,
//             customer: customerId
//           },
//           tableFilters: tableFilters,
//           tableActions: tableActions,
//           modelType: ModelType.salesorder,
//           enableSelection: true,
//           enableDownload: true,
//           enableReports: true,
//           enableAdvancedSearch: true,  // ← Add this
//           searchFields: [  // ← Add custom search fields
//             { value: 'all', label: 'All Fields' },
//             { value: 'order_id', label: t`Order ID` },
//             { value: 'customer__name', label: 'Customer Name' },
//             { value: 'customer__individual_name', label: 'Individual Name' },
//             { value: 'customer__email', label: 'Email' },
//             { value: 'reference', label: 'Reference' },
//             { value: 'customer_reference', label: 'Customer Reference' },
//             { value: 'description', label: 'Description' },
//             { value: 'wordpress_order_id', label: 'WordPress Order ID' }


//           ]
//         }}
//       />
//     </>
//   );
// } 


// ---------------------------------------

// import { t } from '@lingui/core/macro';
// import { useMemo, useRef, useEffect } from 'react';
// import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
// import { ModelType } from '@lib/enums/ModelType';
// import { UserRoles } from '@lib/enums/Roles';
// import { apiUrl } from '@lib/functions/Api';
// import type { TableFilter } from '@lib/types/Filters';
// import { AddItemButton } from '../../components/buttons/AddItemButton';
// import { ProgressBar } from '../../components/items/ProgressBar';
// import { formatCurrency } from '../../defaults/formatters';
// import { useSalesOrderFields } from '../../forms/SalesOrderForms';
// import { useCreateApiFormModal } from '../../hooks/UseForm';
// import { useTable } from '../../hooks/UseTable';
// import { useUserState } from '../../states/UserState';
// import { companyFields } from '../../forms/CompanyForms';
// import { Modal, ScrollArea, Group } from '@mantine/core';
// import {
//   CompanyColumn,
//   CreatedByColumn,
//   CreationDateColumn,
//   DescriptionColumn,
//   LineItemsProgressColumn,
//   ProjectCodeColumn,
//   ReferenceColumn,
//   ResponsibleColumn,
//   ShipmentDateColumn,
//   StartDateColumn,
//   StatusColumn,
//   TargetDateColumn,
//   ShippingLabelColumn
// } from '../ColumnRenderers';
// import {
//   AssignedToMeFilter,
//   CompletedAfterFilter,
//   CompletedBeforeFilter,
//   CreatedAfterFilter,
//   CreatedBeforeFilter,
//   CreatedByFilter,
//   HasProjectCodeFilter,
//   MaxDateFilter,
//   MinDateFilter,
//   OrderStatusFilter,
//   OutstandingFilter,
//   OverdueFilter,
//   ProjectCodeFilter,
//   ResponsibleFilter,
//   StartDateAfterFilter,
//   StartDateBeforeFilter,
//   TargetDateAfterFilter,
//   TargetDateBeforeFilter,
//   PartFilter
// } from '../Filter';
// import { InvenTreeTable } from '../InvenTreeTable';
// import { Anchor } from '@mantine/core';
// import { Link } from 'react-router-dom';
// import type { ApiFormFieldSet } from '@lib/types/Forms';
// import { Button, Progress, Stack, Text } from '@mantine/core';
// import { IconFileDownload } from '@tabler/icons-react';
// import { showNotification } from '@mantine/notifications'; // optional but nice
// import { useState } from 'react';
// import { api } from '../../../src/App';
// import { ActionButton } from '../../components/buttons/ActionButton';
// import { useSalesOrderLineItemSummary } from '../sales/useSalesOrderLineItemSummary';

// export function SalesOrderTable({
//   partId,
//   customerId
// }: Readonly<{
//   partId?: number;
//   customerId?: number;
// }>) {
//   const table = useTable(!!partId ? 'salesorder-part' : 'salesorder-index');
//   const user = useUserState();

//   // UI state for label generation
//   const [generating, setGenerating] = useState(false);
//   const [progress, setProgress] = useState<number>(0);
//   const [total, setTotal] = useState<number>(0);
//   const [statusMessage, setStatusMessage] = useState<string | null>(null);
//   const [taskId, setTaskId] = useState<string | null>(null);
//   const [invoiceLoading, setInvoiceLoading] = useState(false);
//   const [dtdcLoading, setDtdcLoading] = useState(false);
//   const [labelsLoading, setLabelsLoading] = useState(false);
//   const [dtdcResultOpen, setDtdcResultOpen] = useState(false);
//   const [dtdcCreated, setDtdcCreated] = useState<any[]>([]);
//   const [dtdcErrors, setDtdcErrors] = useState<any[]>([]);
//   const pollingRef = useRef<NodeJS.Timeout | null>(null);
//   const lineItemSummary = useSalesOrderLineItemSummary(table);

//   // Helper: get selected PKs from the table state
//   const getSelectedIds = (): number[] => {
//     // table.selectedRecords is the pattern used by the InvenTree tableState
//     return (table.selectedRecords ?? []).map((r: any) => r.pk).filter(Boolean);
//   };

//   // Helper: download blob as file
//   const downloadBlob = (blob: Blob, filename: string) => {
//     console.log("Downloading blob:", filename, blob.size);

//     const url = window.URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = filename;
//     document.body.appendChild(a);
//     a.click();
//     a.remove();
//     window.URL.revokeObjectURL(url);
//   };

//   // ----------------------
//   // Utility: Get cookie value
//   // ----------------------
//   function getCookie(name: string): string | null {
//     const value = `; ${document.cookie}`;
//     const parts = value.split(`; ${name}=`);
//     if (parts.length === 2) {
//       const part = parts.pop();
//       if (part) return part.split(';').shift() || null;
//     }
//     return null;
//   }

//   // ----------------------
//   // Main handler function
//   // ----------------------
//   const handleBatchLabelWithProgress = async () => {
//     const ids = getSelectedIds();
//     if (!ids.length) {
//       showNotification({
//         title: "No Orders Selected",
//         message: "Select at least one Sales Order.",
//         color: "yellow",
//       });
//       return;
//     }

//     try {
//       setLabelsLoading(true);          // 🔴 disable Labels button
//       setGenerating(true);             // 🔁 show progress bar block
//       setStatusMessage("Starting...");
//       setProgress(0);
//       setTotal(0);

//       const start = await api.post(
//         apiUrl(ApiEndpoints.sales_order_batch_label),
//         { order_ids: ids }
//       );

//       const taskId = start.data.task_id;
//       setTaskId(taskId);
//       console.log("🚀 Received taskId:", taskId);

//       const interval = setInterval(async () => {
//         try {
//           console.log("⏳ Polling running...", taskId);
//           const progressUrl = `/api/order/so/batch-shipping-label-progress/${taskId}/`;
//           const res = await api.get(progressUrl);
//           const data = res.data;
//           console.log("Progress response:", data);

//           if (data.status === "in-progress") {
//             setProgress(data.progress);
//             setTotal(data.total);
//             setStatusMessage(`Processing ${data.progress}/${data.total}...`);
//           }

//           if (data.status === "ready") {
//             clearInterval(interval);

//             const labelUrl = data.label_download_url;
//             const invoiceUrl = data.invoice_download_url;

//             const labelBlob = await api.get(labelUrl, { responseType: "blob" });
//             downloadBlob(labelBlob.data, `SalesOrder_Labels_${Date.now()}.pdf`);

//             showNotification({
//               title: "Done",
//               message: "Labels downloaded.",
//               color: "green",
//             });

//             if (invoiceUrl) {
//               setStatusMessage("Downloading invoices...");
//               const invoiceBlob = await api.get(invoiceUrl, { responseType: "blob" });
//               downloadBlob(invoiceBlob.data, `SalesOrder_Invoices_${Date.now()}.pdf`);

//               showNotification({
//                 title: "Done",
//                 message: "Invoices downloaded.",
//                 color: "green",
//               });
//             }
//             // ✅ hide progress + re-enable button
//             setGenerating(false);
//             setLabelsLoading(false);
//             setStatusMessage(null);
//             setProgress(0);
//             setTotal(0);
//           }

//           if (data.status === "failed") {
//             clearInterval(interval);
//             showNotification({
//               title: "Failed",
//               message: data.error,
//               color: "red",
//             });

//             setGenerating(false);
//             setLabelsLoading(false);
//             setStatusMessage(`Failed: ${data.error ?? ""}`);
//           }
//         } catch (pollErr: any) {
//           console.error("Polling error:", pollErr);
//           clearInterval(interval);
//           setGenerating(false);
//           setLabelsLoading(false);
//           showNotification({
//             title: "Error",
//             message: pollErr.message,
//             color: "red",
//           });
//         }
//       }, 800);
//     } catch (err: any) {
//       console.error("Start job error:", err);
//       setGenerating(false);
//       setLabelsLoading(false);
//       showNotification({ title: "Error", message: err.message, color: "red" });
//     }
//   };

//   useEffect(() => {
//     return () => {
//       if (pollingRef.current) {
//         clearInterval(pollingRef.current);
//         pollingRef.current = null;
//       }
//     };
//   }, []);

//   const handleGenerateDTDC = async () => {
//     const ids = getSelectedIds();

//     if (!ids.length) {
//       showNotification({
//         title: "No Orders Selected",
//         message: "Select at least one Sales Order.",
//         color: "yellow",
//       });
//       return;
//     }

//     // 🛑 Stop any existing polling before starting new one
//     if (pollingRef.current) {
//       clearInterval(pollingRef.current);
//       pollingRef.current = null;
//     }

//     try {
//       setDtdcLoading(true);
//       setGenerating(true);
//       setProgress(0);
//       setTotal(ids.length);
//       setStatusMessage("Starting DTDC generation...");

//       // 🔥 Start async DTDC job
//       const start = await api.post(
//         apiUrl(ApiEndpoints.sales_order_generate_dtdc),
//         { order_ids: ids }
//       );

//       const taskId = start.data.task_id;
//       console.log("🚀 DTDC task started:", taskId);

//       // 🔁 Start polling
//       pollingRef.current = setInterval(async () => {
//         try {
//           const progressUrl = `/api/order/so/batch-dtdc-progress/${taskId}/`;
//           const res = await api.get(progressUrl);
//           const data = res.data;

//           // ⏳ In progress
//           if (data.status === "pending" || data.status === "in-progress") {
//             setProgress(data.progress || 0);
//             setTotal(data.total || ids.length);
//             setStatusMessage(`Processing ${data.progress}/${data.total}...`);
//             return;
//           }

//           // ✅ Finished successfully
//           if (data.finished === true || data.status === "ready") {
//             clearInterval(pollingRef.current!);
//             pollingRef.current = null;

//             setDtdcCreated(data.created || []);
//             setDtdcErrors(data.errors || []);
//             setDtdcResultOpen(true);

//             setGenerating(false);
//             setDtdcLoading(false);
//             setStatusMessage(null);
//             setProgress(0);
//             setTotal(0);

//             // 🔄 Refresh table
//             (table as any).refresh?.();
//             return;
//           }

//           // ❌ Failed
//           if (data.status === "failed") {
//             clearInterval(pollingRef.current!);
//             pollingRef.current = null;

//             showNotification({
//               title: "DTDC Failed",
//               message: data.error || "Unknown error",
//               color: "red",
//             });

//             setGenerating(false);
//             setDtdcLoading(false);
//             setStatusMessage(null);
//             setProgress(0);
//             setTotal(0);
//           }
//         } catch (pollErr: any) {
//           if (pollingRef.current) {
//             clearInterval(pollingRef.current);
//             pollingRef.current = null;
//           }

//           setGenerating(false);
//           setDtdcLoading(false);
//           setStatusMessage(null);

//           showNotification({
//             title: "DTDC Error",
//             message: pollErr.message,
//             color: "red",
//           });
//         }
//       }, 800);
//     } catch (err: any) {
//       setGenerating(false);
//       setDtdcLoading(false);
//       setStatusMessage(null);

//       showNotification({
//         title: "DTDC Error",
//         message: err.message,
//         color: "red",
//       });
//     }
//   };





//   const handleGenerateInvoice = async () => {
//     setInvoiceLoading(true);
//     try {
//       const ids = getSelectedIds();
//       if (!ids.length) {
//         showNotification({
//           title: "No Orders Selected",
//           message: "Select at least one Sales Order.",
//           color: "yellow",
//         });
//         return;
//       }

//       const res = await api.post(
//         apiUrl(ApiEndpoints.sales_order_generate_invoice),
//         { order_ids: ids },
//         { responseType: "blob" }
//       );

//       const blob = new Blob([res.data], { type: "application/pdf" });
//       const url = window.URL.createObjectURL(blob);
//       const a = document.createElement("a");
//       a.href = url;
//       a.download = `Invoices_${Date.now()}.pdf`;
//       a.click();
//       window.URL.revokeObjectURL(url);

//       showNotification({
//         title: "Invoice Generated",
//         message: "PDF downloaded successfully.",
//         color: "green",
//       });
//     } catch (err: any) {
//       showNotification({
//         title: "Error",
//         message: err.message,
//         color: "red",
//       });
//     } finally {
//       setInvoiceLoading(false);
//     }
//   };

//   // Function to download the label file
//   // const downloadLabel = (url: string, filename: string): void => {
//   //   const link = document.createElement('a');
//   //   link.href = url;
//   //   link.download = filename; // Set the filename
//   //   link.setAttribute('download', filename);
//   //   link.style.display = 'none';

//   //   // Append to body, trigger the download, and remove the link
//   //   document.body.appendChild(link);
//   //   link.click();

//   //   // Cleanup
//   //   setTimeout(() => {
//   //     document.body.removeChild(link);
//   //   }, 100);
//   // };


//   const tableFilters: TableFilter[] = useMemo(() => {
//     const filters: TableFilter[] = [
//       OrderStatusFilter({ model: ModelType.salesorder }),
//       OutstandingFilter(),
//       OverdueFilter(),
//       AssignedToMeFilter(),
//       MinDateFilter(),
//       MaxDateFilter(),
//       CreatedBeforeFilter(),
//       CreatedAfterFilter(),
//       TargetDateBeforeFilter(),
//       TargetDateAfterFilter(),
//       StartDateBeforeFilter(),
//       StartDateAfterFilter(),
//       {
//         name: 'has_target_date',
//         type: 'boolean',
//         label: t`Has Target Date`,
//         description: t`Show orders with a target date`
//       },
//       {
//         name: 'has_start_date',
//         type: 'boolean',
//         label: t`Has Start Date`,
//         description: t`Show orders with a start date`
//       },
//       CompletedBeforeFilter(),
//       CompletedAfterFilter(),
//       HasProjectCodeFilter(),
//       ProjectCodeFilter(),
//       ResponsibleFilter(),
//       CreatedByFilter(),
//       PartFilter()
//     ];

//     if (!!partId) {
//       filters.push({
//         name: 'include_variants',
//         type: 'boolean',
//         label: t`Include Variants`,
//         description: t`Include orders for part variants`
//       });
//     }

//     // Add part_name filter for searching parts by name/SKU
//     // In SalesOrderTable.tsx
//     filters.push(
//       //   {
//       //   name: 'part_name',
//       //   type: 'text',
//       //   label: t`Part Name / SKU`,
//       //   description: t`Search sales orders by part name or SKU`
//       // },
//       {
//         name: 'include_part',
//         type: 'boolean',
//         label: t`Include Part`,
//         description: t`Include or exclude matching parts`,
//       },
//       {
//         name: 'fifo_stock_status',
//         type: 'choice',
//         label: t`Stock Based Status`,
//         description: t`Filter by sales orders that are complete or pending based on stock`,
//         choices: [
//           { value: 'complete', label: t`Complete` },
//           { value: 'pending', label: t`Pending` }
//         ]
//       },
//       {
//         name: 'region_type',
//         type: 'choice',
//         label: t`Country Orders`,
//         description: t`Filter sales orders for customers in a specific country`,
//         choices: [
//           { value: 'india', label: t`India` },
//           { value: 'international', label: t`International` }
//         ]
//       },
//       {
//         name: 'gujarat_orders',
//         type: 'boolean',
//         label: t`Gujarat Orders`,
//         description: t`Filter sales orders for customers in Gujarat`
//       },
//       {
//         name: 'shipment_delivered',
//         type: 'boolean',
//         label: t`Shipment Delivered`,
//         description: t`Filter sales orders based on whether their shipments have been delivered`
//       },
//       {
//         name: 'country',
//         type: 'text',
//         label: t`Customer Country`,
//         description: t`Filter sales orders by the country of the customer`
//       },
//       {
//         name: 'usa_orders',
//         type: 'boolean',
//         label: t`USA Orders`,
//         description: t`Filter sales orders for customers in the USA`
//       },
//       {
//         name: 'batch',
//         type: 'text',
//         label: t`Batch`,
//         description: t`Filter sales orders by batch identifier`
//       },
//       {
//         name: 'shipment_tracking_missing',
//         type: 'boolean',
//         label: t`Missing Shipment Tracking`,
//         description: t`Filter sales orders with shipments missing tracking information`
//       }
//     );

//     return filters;
//   }, [partId]);

//   const params = { is_customer: true };
//   // New modal for Add Company
//   const newCompany = useCreateApiFormModal({
//     url: ApiEndpoints.company_list,
//     title: t`Add Company`,
//     fields: companyFields(),
//     initialData: params,
//     follow: false,
//     modelType: ModelType.company
//   });

//   const addressFields: ApiFormFieldSet = useMemo(() => {
//     return {
//       company: {},
//       title: {},
//       primary: {},
//       line1: {},
//       line2: {},
//       postal_code: {},
//       postal_city: {},
//       province: {},
//       country: {},
//       shipping_notes: {},
//       internal_shipping_notes: {},
//       link: {}
//     };
//   }, []);

//   const newAddress = useCreateApiFormModal({
//     url: ApiEndpoints.address_list,
//     title: t`Add Address`,
//     fields: addressFields,
//     // initialData: {
//     //   company: companyId
//     // },
//     successMessage: t`Address created`,
//     table: table
//   });

//   // Pass the newCompany modal to the salesOrderFields
//   const salesOrderFields = useSalesOrderFields({
//     modals: {
//       company: newCompany,
//       address: newAddress
//     }

//   });

//   const newSalesOrder = useCreateApiFormModal({
//     url: ApiEndpoints.sales_order_list,
//     title: t`Add Sales Order`,
//     fields: salesOrderFields,
//     initialData: {
//       customer: customerId
//     },
//     follow: true,
//     modelType: ModelType.salesorder
//   });

//   const tableActions = useMemo(() => [
//     <AddItemButton
//       key="add"
//       tooltip="Add Sales Order"
//       onClick={() => newSalesOrder.open()}
//       hidden={!user.hasAddRole(UserRoles.sales_order)}

//     />,

//     <Button
//       key="invoice"
//       leftSection={<IconFileDownload size={16} />}
//       color="grape"
//       variant="filled"
//       loading={invoiceLoading}
//       disabled={!table.selectedRecords?.length || invoiceLoading}
//       onClick={handleGenerateInvoice}
//       style={{ whiteSpace: 'nowrap', flexShrink: 0 }}

//     >
//       Generate Invoice
//     </Button>,

//     <Button
//       key="dtdc"
//       leftSection={<IconFileDownload size={16} />}
//       color="blue"
//       variant="filled"
//       loading={dtdcLoading}
//       disabled={!table.selectedRecords?.length || dtdcLoading}
//       onClick={handleGenerateDTDC}
//       style={{ whiteSpace: 'nowrap', flexShrink: 0 }}

//     >
//       Generate DTDC
//     </Button>,

//     <Button
//       key="labels"
//       leftSection={<IconFileDownload size={16} />}
//       variant="default"
//       loading={labelsLoading}
//       disabled={!table.selectedRecords?.length || labelsLoading}
//       onClick={handleBatchLabelWithProgress}
//       style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
//     >
//       Generate Labels
//     </Button>,

//     <Button
//       key="line-item-summary"
//       variant="default"
//       disabled={!table.selectedRecords?.length}
//       onClick={lineItemSummary.open}
//       color="teal"
//       loading={lineItemSummary.loading}
//       style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
//     >
//       Line Item Summary
//     </Button>

//   ], [
//     table.selectedRecords,
//     invoiceLoading,
//     dtdcLoading,
//     labelsLoading,
//     newSalesOrder,
//     user
//   ]);


//   const tableColumns = useMemo(() => {
//     return [
//       ReferenceColumn({}),
//       // {
//       //   accessor: 'customer__name',
//       //   title: t`Customer`,
//       //   sortable: true,
//       //   render: (record: any) => <CompanyColumn company={record.customer_detail} />
//       // },
//       {
//         accessor: 'customer__name',
//         title: t`Customer`,
//         sortable: true,
//         render: (record: any) => {
//           const customer = record?.customer_detail;
//           if (!customer) return '-';

//           const url = `/company/${customer.pk}/details`;

//           return (
//             <Anchor component={Link} to={url} title={customer.name}>
//               <CompanyColumn company={customer} />
//             </Anchor>
//           );
//         }
//       },
//       // Use the ShippingLabelColumn here
//       ShippingLabelColumn({}),  // This is where you add the custom column for shipping labels

//       {
//         accessor: 'customer_reference',
//         title: t`Customer Reference`
//       },
//       DescriptionColumn({}),
//       LineItemsProgressColumn(),
//       {
//         accessor: 'shipments_count',
//         title: t`Shipments`,
//         render: (record: any) => (
//           <ProgressBar progressLabel value={record.completed_shipments_count} maximum={record.shipments_count} />
//         )
//       },
//       StatusColumn({ model: ModelType.salesorder }),
//       ProjectCodeColumn({ defaultVisible: false }),
//       CreationDateColumn({ defaultVisible: false }),
//       CreatedByColumn({ defaultVisible: false }),
//       StartDateColumn({ defaultVisible: false }),
//       TargetDateColumn({}),
//       ShipmentDateColumn({}),
//       ResponsibleColumn({}),
//       {
//         accessor: 'total_price',
//         title: t`Total Price`,
//         sortable: true,
//         render: (record: any) => formatCurrency(record.total_price, { currency: record.order_currency || record.customer_detail?.currency })
//       },
//       {
//         accessor: 'batch',
//         title: t`Batch`,
//         defaultVisible: false
//       }
//     ];
//   }, []);
//   const downloadDTDCErrorCSV = (errors: any[]) => {
//     const rows = [
//       ["Reference", "Order ID", "Error"],
//       ...errors.map(e => [
//         e.reference || "",
//         e.order_id || "",
//         typeof e.error === "string" ? e.error : e.error?.message || ""
//       ])
//     ];

//     const csv = rows.map(r => r.join(",")).join("\n");
//     const blob = new Blob([csv], { type: "text/csv" });

//     downloadBlob(blob, `DTDC_Errors_${Date.now()}.csv`);
//   };

//   return (
//     <>
//       {newSalesOrder.modal}
//       {newCompany.modal} {/* Keep this modal rendering here */}
//       {newAddress.modal}
//       {lineItemSummary.modal}

//       {/* {generating && (
//         <Stack gap="xs" mb="sm">
//           <Text size="sm">{statusMessage}</Text>
//           <Progress value={total ? (progress / total) * 100 : 0} w={300} />
//           <Text size="xs">Progress: {progress}/{total}</Text>
//         </Stack>
//       )} */}

//       {generating && (
//         <div
//           style={{
//             position: "fixed",
//             bottom: "20px",
//             right: "20px",
//             zIndex: 9999,
//             width: "260px",
//             background: "white",
//             padding: "12px",
//             borderRadius: "8px",
//             boxShadow: "0 2px 12px rgba(0,0,0,0.15)"
//           }}
//         >
//           <Stack gap={6}>
//             <Text size="sm">{statusMessage}</Text>

//             <ProgressBar
//               value={progress}
//               maximum={total || 1}
//               progressLabel
//               animated
//               size="sm"
//             />
//           </Stack>
//         </div>
//       )}
//       <Modal
//         opened={dtdcResultOpen}
//         onClose={() => setDtdcResultOpen(false)}
//         title="DTDC Bulk Result"
//         size="lg"
//       >
//         <ScrollArea h={300}>
//           <Stack gap="sm">

//             {/* ✅ SUCCESS */}
//             {dtdcCreated.length > 0 && (
//               <>
//                 <Text fw={600} c="green">✅ Created Shipments</Text>
//                 {dtdcCreated.map((s, i) => (
//                   <Text size="sm" key={i}>
//                     📦 {s.reference} → {s.tracking_number}
//                   </Text>
//                 ))}
//               </>
//             )}

//             {/* ❌ ERRORS */}
//             {dtdcErrors.length > 0 && (
//               <>
//                 <Text fw={600} c="red" mt="sm">❌ Errors</Text>
//                 {dtdcErrors.map((e, i) => (
//                   <Text size="sm" key={i}>
//                     {e.reference || `SO-${e.order_id}`} —{" "}
//                     {typeof e.error === "string"
//                       ? e.error
//                       : e.error?.message || "Unknown error"}
//                   </Text>
//                 ))}
//               </>
//             )}
//           </Stack>
//         </ScrollArea>

//         {/* FOOTER ACTIONS */}
//         <Group justify="space-between" mt="md">
//           {dtdcErrors.length > 0 && (
//             <Button
//               variant="outline"
//               color="red"
//               onClick={() => downloadDTDCErrorCSV(dtdcErrors)}
//             >
//               Download Error Orders
//             </Button>
//           )}

//           <Button onClick={() => setDtdcResultOpen(false)}>
//             Close
//           </Button>
//         </Group>
//       </Modal>

//       <InvenTreeTable
//         url={apiUrl(ApiEndpoints.sales_order_list)}
//         tableState={table}
//         columns={tableColumns}
//         props={{
//           params: {
//             customer_detail: true,
//             part: partId,
//             customer: customerId
//           },
//           tableFilters: tableFilters,
//           tableActions: tableActions,
//           modelType: ModelType.salesorder,
//           enableSelection: true,
//           enableDownload: true,
//           enableReports: true,
//           enableAdvancedSearch: true,  // ← Add this
//           searchFields: [  // ← Add custom search fields
//             { value: 'all', label: 'All Fields' },
//             { value: 'order_id', label: t`Order ID` },
//             { value: 'customer__name', label: 'Customer Name' },
//             { value: 'customer__individual_name', label: 'Individual Name' },
//             { value: 'customer__email', label: 'Email' },
//             { value: 'reference', label: 'Reference' },
//             { value: 'customer_reference', label: 'Customer Reference' },
//             { value: 'description', label: 'Description' },
//             { value: 'wordpress_order_id', label: 'WordPress Order ID' }


//           ]
//         }}
//       />
//     </>
//   );
// }

import { t } from '@lingui/core/macro';
import { useMemo, useRef, useEffect } from 'react';
import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { UserRoles } from '@lib/enums/Roles';
import { apiUrl } from '@lib/functions/Api';
import type { TableFilter } from '@lib/types/Filters';
import { AddItemButton } from '../../components/buttons/AddItemButton';
import { ProgressBar } from '../../components/items/ProgressBar';
import { formatCurrency } from '../../defaults/formatters';
import { useSalesOrderFields } from '../../forms/SalesOrderForms';
import { useCreateApiFormModal } from '../../hooks/UseForm';
import { useTable } from '../../hooks/UseTable';
import { useUserState } from '../../states/UserState';
import { companyFields } from '../../forms/CompanyForms';
import { Modal, ScrollArea, Group } from '@mantine/core';
import { modals } from '@mantine/modals';
import {
  CompanyColumn,
  CreatedByColumn,
  CreationDateColumn,
  DescriptionColumn,
  LineItemsProgressColumn,
  ProjectCodeColumn,
  ReferenceColumn,
  ResponsibleColumn,
  ShipmentDateColumn,
  StartDateColumn,
  StatusColumn,
  TargetDateColumn,
  ShippingLabelColumn
} from '../ColumnRenderers';
import {
  AssignedToMeFilter,
  CompletedAfterFilter,
  CompletedBeforeFilter,
  CreatedAfterFilter,
  CreatedBeforeFilter,
  CreatedByFilter,
  HasProjectCodeFilter,
  MaxDateFilter,
  MinDateFilter,
  OrderStatusFilter,
  OutstandingFilter,
  OverdueFilter,
  ProjectCodeFilter,
  ResponsibleFilter,
  StartDateAfterFilter,
  StartDateBeforeFilter,
  TargetDateAfterFilter,
  TargetDateBeforeFilter,
  PartFilter
} from '../Filter';
import { InvenTreeTable } from '../InvenTreeTable';
import { Anchor } from '@mantine/core';
import { Link } from 'react-router-dom';
import type { ApiFormFieldSet } from '@lib/types/Forms';
import { Button, Progress, Stack, Text, List } from '@mantine/core';
import { IconFileDownload, IconAlertTriangle } from '@tabler/icons-react';
import { showNotification } from '@mantine/notifications';
import { useState } from 'react';
import { api } from '../../../src/App';
import { ActionButton } from '../../components/buttons/ActionButton';
import { useSalesOrderLineItemSummary } from '../sales/useSalesOrderLineItemSummary';

export function SalesOrderTable({
  partId,
  customerId
}: Readonly<{
  partId?: number;
  customerId?: number;
}>) {
  const table = useTable(!!partId ? 'salesorder-part' : 'salesorder-index');
  const user = useUserState();

  // UI state for label generation
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [total, setTotal] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [dtdcLoading, setDtdcLoading] = useState(false);
  const [labelsLoading, setLabelsLoading] = useState(false);
  const [dtdcResultOpen, setDtdcResultOpen] = useState(false);
  const [dtdcCreated, setDtdcCreated] = useState<any[]>([]);
  const [dtdcErrors, setDtdcErrors] = useState<any[]>([]);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const lineItemSummary = useSalesOrderLineItemSummary(table);
  const [labelErrorsOpen, setLabelErrorsOpen] = useState(false);
  const [labelErrors, setLabelErrors] = useState<any[]>([]);
  const labelJobFinishedRef = useRef(false);

  // Helper: get selected PKs from the table state
  const getSelectedIds = (): number[] => {
    return (table.selectedRecords ?? []).map((r: any) => r.pk).filter(Boolean);
  };

  // Helper: download blob as file
  const downloadBlob = (blob: Blob, filename: string) => {
    console.log("Downloading blob:", filename, blob.size);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  };

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
      }
    };
  }, []);

  const resetLabelUI = () => {
    setGenerating(false);
    setLabelsLoading(false);
    setStatusMessage(null);
    setProgress(0);
    setTotal(0);
    setTaskId(null);
  };

  // ----------------------
  // LABELS GENERATION
  // ----------------------
  const handleBatchLabelWithProgress = async () => {
    const ids = getSelectedIds();
    if (!ids.length) {
      showNotification({
        title: "No Orders Selected",
        message: "Select at least one Sales Order.",
        color: "yellow",
      });
      return;
    }

    try {
      setLabelsLoading(true);
      setGenerating(true);
      setStatusMessage("Starting...");
      setProgress(0);
      setTotal(0);
      // ✅ ADD THESE
      labelJobFinishedRef.current = false;
      setTaskId(null);
      const start = await api.post(
        apiUrl(ApiEndpoints.sales_order_batch_label),
        { order_ids: ids }
      );

      const taskId = start.data.task_id;
      setTaskId(taskId);
      console.log("🚀 Received taskId:", taskId);

      pollingRef.current = setInterval(async () => {
        try {
          const res = await api.get(
            `/api/order/so/batch-shipping-label-progress/${taskId}/`
          );
          const data = res.data;

          if (data.status === "in-progress") {
            setProgress(data.progress);
            setTotal(data.total);
            setStatusMessage(`Processing ${data.progress}/${data.total}...`);
          }

          if (data.status === "ready") {
            if (labelJobFinishedRef.current) return;
            labelJobFinishedRef.current = true;

            if (pollingRef.current) {
              clearInterval(pollingRef.current);
              pollingRef.current = null;
            }

            // ⛔ STOP loader + progress FIRST
            resetLabelUI();

            // ✅ Show errors (if any)
            if (data.failed?.length) {
              setLabelErrors(data.failed);
              setLabelErrorsOpen(true);
            }

            // ✅ Download PDF if exists
            if (data.label_download_url) {
              const blob = await api.get(data.label_download_url, {
                responseType: "blob",
              });
              downloadBlob(blob.data, `SalesOrder_Labels_${Date.now()}.pdf`);
            }
          }

        if (data.status === "failed") {
          if (labelJobFinishedRef.current) return;
          labelJobFinishedRef.current = true;

          if (pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
          }

          resetLabelUI();

          showNotification({
            title: "Failed",
            message: data.error,
            color: "red",
          });
        }
        } catch (err: any) {
            if (labelJobFinishedRef.current) return;
            labelJobFinishedRef.current = true;

            if (pollingRef.current) {
              clearInterval(pollingRef.current);
              pollingRef.current = null;
            }

            resetLabelUI();

            showNotification({
              title: "Error",
              message: err.message,
              color: "red",
            });
          }
      }, 800);

    } catch (err: any) {
      console.error("Start job error:", err);
      setGenerating(false);
      setLabelsLoading(false);
      showNotification({ title: "Error", message: err.message, color: "red" });
    }
  };

  // ----------------------
  // DTDC GENERATION - EXECUTION FUNCTION
  // ----------------------
  const executeDTDCGeneration = async (ids: number[]) => {
    // Stop any existing polling before starting new one
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }

    try {
      setDtdcLoading(true);
      setGenerating(true);
      setProgress(0);
      setTotal(ids.length);
      setStatusMessage("Starting DTDC generation...");

      // Start async DTDC job
      const start = await api.post(
        apiUrl(ApiEndpoints.sales_order_generate_dtdc),
        { order_ids: ids }
      );

      const taskId = start.data.task_id;
      console.log("🚀 DTDC task started:", taskId);

      // Start polling
      pollingRef.current = setInterval(async () => {
        try {
          const progressUrl = `/api/order/so/batch-dtdc-progress/${taskId}/`;
          const res = await api.get(progressUrl);
          const data = res.data;

          // In progress
          if (data.status === "pending" || data.status === "in-progress") {
            setProgress(data.progress || 0);
            setTotal(data.total || ids.length);
            setStatusMessage(`Processing ${data.progress}/${data.total}...`);
            return;
          }

          // Finished successfully
          if (data.finished === true || data.status === "ready") {
            clearInterval(pollingRef.current!);
            pollingRef.current = null;

            setDtdcCreated(data.created || []);
            setDtdcErrors(data.errors || []);
            setDtdcResultOpen(true);

            setGenerating(false);
            setDtdcLoading(false);
            setStatusMessage(null);
            setProgress(0);
            setTotal(0);

            // Refresh table
            (table as any).refresh?.();
            return;
          }

          // Failed
          if (data.status === "failed") {
            clearInterval(pollingRef.current!);
            pollingRef.current = null;

            showNotification({
              title: "DTDC Failed",
              message: data.error || "Unknown error",
              color: "red",
            });

            setGenerating(false);
            setDtdcLoading(false);
            setStatusMessage(null);
            setProgress(0);
            setTotal(0);
          }
        } catch (pollErr: any) {
          if (pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
          }

          setGenerating(false);
          setDtdcLoading(false);
          setStatusMessage(null);

          showNotification({
            title: "DTDC Error",
            message: pollErr.message,
            color: "red",
          });
        }
      }, 800);
    } catch (err: any) {
      setGenerating(false);
      setDtdcLoading(false);
      setStatusMessage(null);

      showNotification({
        title: "DTDC Error",
        message: err.message,
        color: "red",
      });
    }
  };

  // ----------------------
  // DTDC GENERATION - MAIN HANDLER WITH BACKEND VALIDATION
  // ----------------------
  const handleGenerateDTDC = async () => {
    const ids = getSelectedIds();

    if (!ids.length) {
      showNotification({
        title: "No Orders Selected",
        message: "Select at least one Sales Order.",
        color: "yellow",
      });
      return;
    }

    try {
      console.log('🔍 Checking for existing shipments via backend...');

      // ✅ Call backend validation endpoint
      const checkResponse = await api.post('/api/order/so/check-existing-shipments/', {
        order_ids: ids
      });

      const { orders_with_tracking, will_create_new } = checkResponse.data;

      console.log('Backend validation result:', {
        orders_with_tracking,
        will_create_new
      });

      // Show confirmation modal if any orders will get NEW shipments
      if (will_create_new && orders_with_tracking.length > 0) {
        const orderList = orders_with_tracking.map((o: any) => o.reference).join(", ");

        console.log('⚠️ Showing confirmation modal for orders:', orderList);

        modals.openConfirmModal({
          title: (
            <Group gap="xs">
              <IconAlertTriangle size={24} color="orange" />
              <Text fw={600}>Duplicate Shipment Warning</Text>
            </Group>
          ),
          centered: true,
          children: (
            <Stack gap="md">
              <Text size="sm">
                <strong>{orders_with_tracking.length} order(s)</strong> already have shipment(s) with tracking numbers.
              </Text>

              <Text size="sm" c="dimmed">
                Generating DTDC will create a <strong>NEW shipment</strong> for:
              </Text>

              <ScrollArea h={orders_with_tracking.length > 5 ? 150 : undefined}>
                <List size="sm" spacing="xs">
                  {orders_with_tracking.map((o: any, i: number) => (
                    <List.Item key={i}>
                      <Text size="sm" span fw={500}>{o.reference}</Text>
                      <Text size="xs" c="dimmed" span> ({o.existing_shipments} existing)</Text>
                    </List.Item>
                  ))}
                </List>
              </ScrollArea>

              <Text size="sm" mt="sm" p="sm" style={{
                backgroundColor: 'var(--mantine-color-yellow-0)',
                borderRadius: '4px',
                border: '1px solid var(--mantine-color-yellow-3)'
              }}>
                ⚠️ <strong>Note:</strong> Orders with empty tracking numbers will be updated instead of creating new shipments.
              </Text>

              <Text size="sm" fw={600} c="orange">
                Are you sure you want to proceed?
              </Text>
            </Stack>
          ),
          labels: {
            confirm: 'Yes, Generate DTDC',
            cancel: 'Cancel'
          },
          confirmProps: { color: 'orange' },
          onCancel: () => {
            console.log('❌ User cancelled DTDC generation');
          },
          onConfirm: () => {
            console.log('✅ User confirmed - proceeding with DTDC generation');
            executeDTDCGeneration(ids);
          },
        });
        return;
      }

      // No duplicates - proceed directly
      console.log('✅ No duplicate shipments detected - proceeding directly');
      executeDTDCGeneration(ids);

    } catch (err: any) {
      console.error("❌ Error checking shipments:", err);

      showNotification({
        title: "Error",
        message: `Failed to check existing shipments: ${err.message}`,
        color: "red",
      });
    }
  };

  // ----------------------
  // INVOICE GENERATION
  // ----------------------
  const handleGenerateInvoice = async () => {
    setInvoiceLoading(true);
    try {
      const ids = getSelectedIds();
      if (!ids.length) {
        showNotification({
          title: "No Orders Selected",
          message: "Select at least one Sales Order.",
          color: "yellow",
        });
        return;
      }

      const res = await api.post(
        apiUrl(ApiEndpoints.sales_order_generate_invoice),
        { order_ids: ids },
        { responseType: "blob" }
      );

      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Invoices_${Date.now()}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);

      showNotification({
        title: "Invoice Generated",
        message: "PDF downloaded successfully.",
        color: "green",
      });
    } catch (err: any) {
      showNotification({
        title: "Error",
        message: err.message,
        color: "red",
      });
    } finally {
      setInvoiceLoading(false);
    }
  };

  // ----------------------
  // DOWNLOAD ERROR CSV
  // ----------------------
  const downloadDTDCErrorCSV = (errors: any[]) => {
    const rows = [
      ["Reference", "Order ID", "Error"],
      ...errors.map(e => [
        e.reference || "",
        e.order_id || "",
        typeof e.error === "string" ? e.error : e.error?.message || ""
      ])
    ];

    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });

    downloadBlob(blob, `DTDC_Errors_${Date.now()}.csv`);
  };

  // ----------------------
  // TABLE FILTERS
  // ----------------------
  const tableFilters: TableFilter[] = useMemo(() => {
    const filters: TableFilter[] = [
      OrderStatusFilter({ model: ModelType.salesorder }),
      OutstandingFilter(),
      OverdueFilter(),
      AssignedToMeFilter(),
      MinDateFilter(),
      MaxDateFilter(),
      CreatedBeforeFilter(),
      CreatedAfterFilter(),
      TargetDateBeforeFilter(),
      TargetDateAfterFilter(),
      StartDateBeforeFilter(),
      StartDateAfterFilter(),
      {
        name: 'has_target_date',
        type: 'boolean',
        label: t`Has Target Date`,
        description: t`Show orders with a target date`
      },
      {
        name: 'has_start_date',
        type: 'boolean',
        label: t`Has Start Date`,
        description: t`Show orders with a start date`
      },
      CompletedBeforeFilter(),
      CompletedAfterFilter(),
      HasProjectCodeFilter(),
      ProjectCodeFilter(),
      ResponsibleFilter(),
      CreatedByFilter(),
      PartFilter()
    ];

    if (!!partId) {
      filters.push({
        name: 'include_variants',
        type: 'boolean',
        label: t`Include Variants`,
        description: t`Include orders for part variants`
      });
    }

    filters.push(
      {
        name: 'include_part',
        type: 'boolean',
        label: t`Include Part`,
        description: t`Include or exclude matching parts`,
      },
      {
        name: 'fifo_stock_status',
        type: 'choice',
        label: t`Stock Based Completion`,
        description: t`Filter by sales orders that are complete or pending based on stock`,
        choices: [
          { value: 'complete', label: t`Complete` },
          { value: 'pending', label: t`Pending` }
        ]
      },
      {
        name: 'region_type',
        type: 'choice',
        label: t`Country Orders`,
        description: t`Filter sales orders for customers in a specific country`,
        choices: [
          { value: 'india', label: t`India` },
          { value: 'international', label: t`International` }
        ]
      },
      {
        name: 'gujarat_orders',
        type: 'boolean',
        label: t`Gujarat Orders`,
        description: t`Filter sales orders for customers in Gujarat`
      },
      {
        name: 'shipment_delivered',
        type: 'boolean',
        label: t`Shipment Delivered`,
        description: t`Filter sales orders based on whether their shipments have been delivered`
      },
      {
        name: 'country',
        type: 'text',
        label: t`Customer Country`,
        description: t`Filter sales orders by the country of the customer`
      },
      {
        name: 'usa_orders',
        type: 'boolean',
        label: t`USA Orders`,
        description: t`Filter sales orders for customers in the USA`
      },
      {
        name: 'batch',
        type: 'text',
        label: t`Batch`,
        description: t`Filter sales orders by batch identifier`
      },
      {
        name: 'shipment_tracking_missing',
        type: 'boolean',
        label: t`Missing Shipment Tracking`,
        description: t`Filter sales orders with shipments missing tracking information`
      },
      {
        name: 'payment_type',
        type: 'choice',
        label: t`Payment Type`,
        description: t`Filter sales orders by payment type`,
        choices: [
          {value: 'full', label: t`Full Payment`},
          {value: 'partial', label: t`Partial Payment`},
          {value: 'future', label: t`Future Payment`},
          ]
      }

    );

    return filters;
  }, [partId]);

  // ----------------------
  // MODALS SETUP
  // ----------------------
  const params = { is_customer: true };

  const newCompany = useCreateApiFormModal({
    url: ApiEndpoints.company_list,
    title: t`Add Company`,
    fields: companyFields(),
    initialData: params,
    follow: false,
    modelType: ModelType.company
  });

  const addressFields: ApiFormFieldSet = useMemo(() => {
    return {
      company: {},
      title: {},
      primary: {},
      line1: {},
      line2: {},
      postal_code: {},
      postal_city: {},
      province: {},
      country: {},
      shipping_notes: {},
      internal_shipping_notes: {},
      link: {}
    };
  }, []);

  const newAddress = useCreateApiFormModal({
    url: ApiEndpoints.address_list,
    title: t`Add Address`,
    fields: addressFields,
    successMessage: t`Address created`,
    table: table
  });

  const salesOrderFields = useSalesOrderFields({
    modals: {
      company: newCompany,
      address: newAddress
    }
  });

  const newSalesOrder = useCreateApiFormModal({
    url: ApiEndpoints.sales_order_list,
    title: t`Add Sales Order`,
    fields: salesOrderFields,
    initialData: {
      customer: customerId
    },
    follow: true,
    modelType: ModelType.salesorder
  });

  // ----------------------
  // TABLE ACTIONS
  // ----------------------
  const tableActions = useMemo(() => [
    <AddItemButton
      key="add"
      tooltip="Add Sales Order"
      onClick={() => newSalesOrder.open()}
      hidden={!user.hasAddRole(UserRoles.sales_order)}
    />,

    <Button
      key="invoice"
      leftSection={<IconFileDownload size={16} />}
      color="grape"
      variant="filled"
      loading={invoiceLoading}
      disabled={!table.selectedRecords?.length || invoiceLoading}
      onClick={handleGenerateInvoice}
      style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
    >
      Generate Invoice
    </Button>,

    <Button
      key="dtdc"
      leftSection={<IconFileDownload size={16} />}
      color="blue"
      variant="filled"
      loading={dtdcLoading}
      disabled={!table.selectedRecords?.length || dtdcLoading}
      onClick={handleGenerateDTDC}
      style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
    >
      Generate DTDC
    </Button>,

    <Button
      key="labels"
      leftSection={<IconFileDownload size={16} />}
      variant="default"
      loading={labelsLoading}
      disabled={!table.selectedRecords?.length || labelsLoading}
      onClick={handleBatchLabelWithProgress}
      style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
    >
      Generate Labels
    </Button>,

    <Button
      key="line-item-summary"
      variant="default"
      disabled={!table.selectedRecords?.length}
      onClick={lineItemSummary.open}
      color="teal"
      loading={lineItemSummary.loading}
      style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
    >
      Line Item Summary
    </Button>

  ], [
    table.selectedRecords,
    invoiceLoading,
    dtdcLoading,
    labelsLoading,
    newSalesOrder,
    user,
    lineItemSummary,
    handleGenerateInvoice,
    handleGenerateDTDC,
    handleBatchLabelWithProgress
  ]);

  // ----------------------
  // TABLE COLUMNS
  // ----------------------
  const tableColumns = useMemo(() => {
    return [
      ReferenceColumn({}),
      {
        accessor: 'customer__name',
        title: t`Customer`,
        sortable: true,
        render: (record: any) => {
          const customer = record?.customer_detail;
          if (!customer) return '-';

          const url = `/company/${customer.pk}/details`;

          return (
            <Anchor component={Link} to={url} title={customer.name}>
              <CompanyColumn company={customer} />
            </Anchor>
          );
        }
      },
      ShippingLabelColumn({}),
      {
        accessor: 'customer_reference',
        title: t`Customer Reference`
      },
      DescriptionColumn({}),
      LineItemsProgressColumn(),
      {
        accessor: 'shipments_count',
        title: t`Shipments`,
        render: (record: any) => (
          <ProgressBar
            progressLabel
            value={record.completed_shipments_count}
            maximum={record.shipments_count}
          />
        )
      },
      StatusColumn({ model: ModelType.salesorder }),
      ProjectCodeColumn({ defaultVisible: false }),
      CreationDateColumn({ defaultVisible: false }),
      CreatedByColumn({ defaultVisible: false }),
      StartDateColumn({ defaultVisible: false }),
      TargetDateColumn({}),
      ShipmentDateColumn({}),
      ResponsibleColumn({}),
      {
        accessor: 'total_price',
        title: t`Total Price`,
        sortable: true,
        render: (record: any) => formatCurrency(
          record.total_price,
          { currency: record.order_currency || record.customer_detail?.currency }
        )
      },
      {
        accessor: 'batch',
        title: t`Batch`,
        defaultVisible: false
      }
    ];
  }, []);

  // ----------------------
  // RENDER
  // ----------------------
  return (
    <>
      {/* Modals */}
      {newSalesOrder.modal}
      {newCompany.modal}
      {newAddress.modal}
      {lineItemSummary.modal}

      {/* Progress Indicator - Fixed Bottom Right */}
      {generating && (
        <div
          style={{
            position: "fixed",
            bottom: "20px",
            right: "20px",
            zIndex: 9999,
            width: "260px",
            background: "white",
            padding: "12px",
            borderRadius: "8px",
            boxShadow: "0 2px 12px rgba(0,0,0,0.15)"
          }}
        >
          <Stack gap={6}>
            <Text size="sm">{statusMessage}</Text>
            <ProgressBar
              value={progress}
              maximum={total || 1}
              progressLabel
              animated
              size="sm"
            />
          </Stack>
        </div>
      )}

      {/* DTDC Result Modal */}
      <Modal
        opened={dtdcResultOpen}
        onClose={() => setDtdcResultOpen(false)}
        title="DTDC Bulk Result"
        size="lg"
      >
        <ScrollArea h={300}>
          <Stack gap="sm">
            {/* Success Section */}
            {dtdcCreated.length > 0 && (
              <>
                <Text fw={600} c="green">✅ Created/Updated Shipments</Text>
                {dtdcCreated.map((s, i) => (
                  <Text size="sm" key={i}>
                    📦 {s.shipment_reference || s.reference} → {s.tracking_number}
                  </Text>
                ))}
              </>
            )}

            {/* Error Section */}
            {dtdcErrors.length > 0 && (
              <>
                <Text fw={600} c="red" mt="sm">❌ Errors</Text>
                {dtdcErrors.map((e, i) => (
                  <Text size="sm" key={i}>
                    {e.reference || `Order-${e.reference}`} —{" "}
                    {typeof e.error === "string"
                      ? e.error
                      : e.error?.message || "Unknown error"}
                  </Text>
                ))}
              </>
            )}
          </Stack>
        </ScrollArea>

        {/* Footer Actions */}
        <Group justify="space-between" mt="md">
          {dtdcErrors.length > 0 && (
            <Button
              variant="outline"
              color="red"
              onClick={() => downloadDTDCErrorCSV(dtdcErrors)}
            >
              Download Error Orders
            </Button>
          )}

          <Button onClick={() => setDtdcResultOpen(false)}>
            Close
          </Button>
        </Group>
      </Modal>

      <Modal
        opened={labelErrorsOpen}
        onClose={() => setLabelErrorsOpen(false)}
        title="Shipping Label Errors"
        size="lg"
      >
        <ScrollArea h={300}>
          <Stack gap="sm">
            {labelErrors.map((e, i) => (
              <Text size="sm" key={i}>
                ❌ <b>{e.reference || `Order-${e.order_id}`}</b> — {e.error}
              </Text>
            ))}
          </Stack>
        </ScrollArea>

        <Group justify="space-between" mt="md">
          <Button
            variant="outline"
            color="red"
            onClick={() => downloadDTDCErrorCSV(labelErrors)}
          >
            Download Error Orders
          </Button>

          <Button onClick={() => setLabelErrorsOpen(false)}>
            Close
          </Button>
        </Group>
      </Modal>

      {/* Main Table */}
      <InvenTreeTable
        url={apiUrl(ApiEndpoints.sales_order_list)}
        tableState={table}
        columns={tableColumns}
        props={{
          params: {
            customer_detail: true,
            part: partId,
            customer: customerId
          },
          tableFilters: tableFilters,
          tableActions: tableActions,
          modelType: ModelType.salesorder,
          enableSelection: true,
          enableDownload: true,
          enableReports: true,
          enableAdvancedSearch: true,
          searchFields: [
            { value: 'all', label: 'All Fields' },
            { value: 'order_id', label: t`Order ID` },
            { value: 'customer__name', label: 'Customer Name' },
            { value: 'customer__individual_name', label: 'Individual Name' },
            { value: 'customer__email', label: 'Email' },
            { value: 'reference', label: 'Reference' },
            { value: 'customer_reference', label: 'Customer Reference' },
            { value: 'description', label: 'Description' },
            { value: 'wordpress_order_id', label: 'WordPress Order ID' }
          ]
        }}
      />
    </>
  );
}