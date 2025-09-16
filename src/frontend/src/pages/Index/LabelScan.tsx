// import { t } from '@lingui/core/macro';
// import { Trans } from '@lingui/react/macro';
// import {
//   ActionIcon,
//   Alert,
//   Button,
//   Divider,
//   Grid,
//   Group,
//   Paper,
//   Space,
//   Stack,
//   Text as MantineText
// } from '@mantine/core';
// import { randomId, useListState, useLocalStorage } from '@mantine/hooks';
// import {
//   IconAlertCircle,
//   IconFileText,
//   IconNumber,
//   IconQuestionMark,
//   IconEdit,
//   IconTrash
// } from '@tabler/icons-react';
// import { useCallback, useEffect, useMemo, useState } from 'react';

// import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
// import { ModelInformationDict } from '@lib/enums/ModelInformation';
// import type { ModelType } from '@lib/enums/ModelType';
// import { apiUrl } from '@lib/functions/Api';
// import { hideNotification, showNotification } from '@mantine/notifications';
// import dayjs from 'dayjs';
// import { api } from '../../App';
// import { LabelTextInput } from '../../components/barcodes/LabelTextInput';
// import { StylishText } from '../../components/items/StylishText';
// import PageTitle from '../../components/nav/PageTitle';
// import {
//   notYetImplemented,
//   showApiErrorMessage
// } from '../../functions/notifications';
// import LabelScanTable from '../../tables/general/LabelScanTable';

// // Interface for label scan items
// export interface LabelScanItem {
//   id: string;
//   extractedData: any;
//   rawText?: string;
//   data?: any;
//   instance?: any;
//   timestamp: Date;
//   source: string;
//   model?: ModelType;
//   pk?: string;
// }

// export default function LabelScan() {
//   const [history, historyHandlers] = useListState<LabelScanItem>([]);

//   const [historyStorage, setHistoryStorage] = useLocalStorage<LabelScanItem[]>({
//     key: 'label-scan-history',
//     defaultValue: []
//   });

//   const [selection, setSelection] = useState<string[]>([]);

//   // Fetch model instance based on scan item
//   const fetchInstance = useCallback(
//     (item: LabelScanItem) => {
//       if (!item.model || !item.pk) {
//         return;
//       }

//       // Prevent duplicates
//       if (history.find((i) => i.model == item.model && i.pk == item.pk)) {
//         hideNotification('duplicate-label');

//         showNotification({
//           id: 'duplicate-label',
//           title: t`Duplicate`,
//           message: t`Item already scanned`,
//           color: 'orange'
//         });
//         return;
//       }

//       const model_info = ModelInformationDict[item.model];

//       api
//         .get(apiUrl(model_info.api_endpoint, item.pk))
//         .then((response) => {
//           item.instance = response.data;
//           historyHandlers.append(item);
//         })
//         .catch((error) => {
//           showApiErrorMessage({
//             error: error,
//             title: t`API Error`,
//             message: t`Failed to fetch instance data`
//           });
//         });
//     },
//     [api, history]
//   );

//   // Label text extraction callback function
//   const extractLabelText = useCallback(
//     (extractedData: any) => {
//       // Try to match extracted data with known patterns
//       const scanItem: LabelScanItem = {
//         id: randomId(),
//         extractedData: extractedData,
//         timestamp: dayjs().toDate(),
//         source: 'label_scan'
//       };

//       // Try to identify model type from extracted data
//       let match = false;

//       // Check if extracted data contains identifiable information
//       if (extractedData.orderNo || extractedData.reference) {
//         // Might be a purchase order
//         api
//           .post(apiUrl(ApiEndpoints.barcode), { 
//             barcode: extractedData.orderNo || extractedData.reference 
//           })
//           .then((response) => {
//             const data = response?.data ?? {};
            
//             for (const model_type of Object.keys(ModelInformationDict)) {
//               if (data[model_type]?.pk) {
//                 scanItem.model = model_type as ModelType;
//                 scanItem.pk = data[model_type]?.pk;
//                 scanItem.data = data;
//                 fetchInstance(scanItem);
//                 match = true;
//                 break;
//               }
//             }

//             if (!match) {
//               historyHandlers.append(scanItem);
//             }
//           })
//           .catch(() => {
//             historyHandlers.append(scanItem);
//           });
//       } else if (extractedData.partNumber || extractedData.serialNumber) {
//         // Might be a part or stock item
//         const searchTerm = extractedData.partNumber || extractedData.serialNumber;
        
//         api
//           .post(apiUrl(ApiEndpoints.barcode), { barcode: searchTerm })
//           .then((response) => {
//             const data = response?.data ?? {};
            
//             for (const model_type of Object.keys(ModelInformationDict)) {
//               if (data[model_type]?.pk) {
//                 scanItem.model = model_type as ModelType;
//                 scanItem.pk = data[model_type]?.pk;
//                 scanItem.data = data;
//                 fetchInstance(scanItem);
//                 match = true;
//                 break;
//               }
//             }

//             if (!match) {
//               historyHandlers.append(scanItem);
//             }
//           })
//           .catch(() => {
//             historyHandlers.append(scanItem);
//           });
//       } else {
//         // No identifiable data, just add to history
//         historyHandlers.append(scanItem);
//       }

//       showNotification({
//         title: t`Label Scanned`,
//         message: t`Text extracted and processed`,
//         color: 'green'
//       });
//     },
//     [fetchInstance, historyHandlers]
//   );

//   // Save history data to session storage
//   useEffect(() => {
//     if (history.length === 0) return;
//     setHistoryStorage(history);
//   }, [history, setHistoryStorage]);

//   // Load data from session storage on mount
//   useEffect(() => {
//     historyHandlers.setState(historyStorage);
//   }, [historyStorage]);

//   // Items selected for action
//   const selectedItems: LabelScanItem[] = useMemo(() => {
//     return history.filter((item) => selection.includes(item.id));
//   }, [selection, history]);

//   // Selected actions component
//   const SelectedActions = useMemo(() => {
//     const uniqueObjectTypes = new Set(selectedItems.map((item) => item.model));

//     if (selectedItems.length === 0) {
//       return (
//         <Alert title={t`No Items Selected`} color='blue'>
//           <Trans>Extract text from labels and select items to perform actions</Trans>
//         </Alert>
//       );
//     }

//     if (uniqueObjectTypes.size === 0) {
//       return (
//         <Group gap={0}>
//           <IconQuestionMark color='orange' />
//           <Trans>Selected elements are not identified</Trans>
//         </Group>
//       );
//     } else if (uniqueObjectTypes.size > 1) {
//       return (
//         <Group gap={0}>
//           <IconAlertCircle color='orange' />
//           <Trans>Multiple object types selected</Trans>
//         </Group>
//       );
//     }

//     return (
//       <>
//         <MantineText fz='sm' c='dimmed'>
//           <Trans>Actions for {selectedItems.length} items</Trans>
//         </MantineText>
//         <Group>
//           <ActionIcon
//             onClick={notYetImplemented}
//             title={t`Count Selected Items`}
//             variant='default'
//           >
//             <IconNumber />
//           </ActionIcon>
//           <ActionIcon
//             onClick={notYetImplemented}
//             title={t`Edit Selected Items`}
//             variant='default'
//           >
//             <IconEdit />
//           </ActionIcon>
//           <ActionIcon
//             onClick={() => {
//               const newHistory = history.filter(
//                 (item) => !selection.includes(item.id)
//               );
//               historyHandlers.setState(newHistory);
//               setHistoryStorage(newHistory);
//               setSelection([]);
//             }}
//             title={t`Remove Selected Items`}
//             variant='default'
//             color='red'
//           >
//             <IconTrash />
//           </ActionIcon>
//         </Group>
//       </>
//     );
//   }, [selectedItems, selection, history, historyHandlers, setHistoryStorage]);

//   return (
//     <>
//       <PageTitle title={t`Label Text Scanning`} />
//       <Group justify='space-between'>
//         <Group justify='left'>
//           <StylishText size='xl'>
//             <Trans>Label Text Scanning</Trans>
//           </StylishText>
//         </Group>
//       </Group>
//       <Space h={'md'} />
//       <Grid maw={'100%'}>
//         <Grid.Col span={4}>
//           <Paper p='sm' shadow='xs'>
//             <Stack gap='xs'>
//               <StylishText size='lg'>{t`Label Text Input`}</StylishText>
//               <Divider />
//               <LabelTextInput onExtract={extractLabelText} />
//             </Stack>
//           </Paper>
//           <Paper p='sm' shadow='xs'>
//             <Stack gap='xs'>
//               <StylishText size='lg'>{t`Actions`}</StylishText>
//               <Divider />
//               {SelectedActions}
//             </Stack>
//           </Paper>
//         </Grid.Col>
//         <Grid.Col span={8}>
//           <Paper p='sm' shadow='xs'>
//             <Stack gap='xs'>
//               <Group justify='space-between'>
//                 <StylishText size='lg'>{t`Scanned Labels`}</StylishText>
//                 <Group>
//                   <MantineText size='sm' c='dimmed'>
//                     {history.length} {t`items`}
//                   </MantineText>
//                   <ActionIcon
//                     onClick={() => {
//                       historyHandlers.setState([]);
//                       setHistoryStorage([]);
//                       setSelection([]);
//                     }}
//                     title={t`Clear All`}
//                     variant='outline'
//                     color='red'
//                     size='sm'
//                   >
//                     <IconTrash size={14} />
//                   </ActionIcon>
//                 </Group>
//               </Group>
//               <Divider />
//               <LabelScanTable
//                 records={history}
//                 onItemsSelected={(ids: string[]) => {
//                   setSelection(ids);
//                 }}
//                 onItemsDeleted={(ids: string[]) => {
//                   const newHistory = history.filter(
//                     (item) => !ids.includes(item.id)
//                   );

//                   historyHandlers.setState(newHistory);
//                   setHistoryStorage(newHistory);
//                 }}
//               />
//             </Stack>
//           </Paper>
//         </Grid.Col>
//       </Grid>
//     </>
//   );
// }