// import { t } from '@lingui/core/macro';
// import { Trans } from '@lingui/react/macro';
// import {
//   ActionIcon,
//   Badge,
//   Code,
//   Group,
//   JsonInput,
//   Modal,
//   Stack,
//   Text as MantineText,
//   Tooltip
// } from '@mantine/core';
// import { useDisclosure } from '@mantine/hooks';
// import {
//   IconCalendar,
//   IconEye,
//   IconFileText,
//   IconTrash
// } from '@tabler/icons-react';
// import { DataTable } from 'mantine-datatable';
// import { useCallback, useMemo, useState } from 'react';

// import { ModelInformationDict } from '@lib/enums/ModelInformation';
// import { getDetailUrl } from '@lib/functions/Navigation';
// import dayjs from 'dayjs';
// import { useNavigate } from 'react-router-dom';
// import { useUserState } from '../../states/UserState';
// import type { LabelScanItem } from '../../pages/Index/LabelScan';

// interface LabelScanTableProps {
//   records: LabelScanItem[];
//   onItemsSelected: (ids: string[]) => void;
//   onItemsDeleted: (ids: string[]) => void;
// }

// export default function LabelScanTable({
//   records,
//   onItemsSelected,
//   onItemsDeleted
// }: LabelScanTableProps) {
//   const navigate = useNavigate();
//   const user = useUserState();
  
//   const [selectedRecords, setSelectedRecords] = useState<LabelScanItem[]>([]);
//   const [detailItem, setDetailItem] = useState<LabelScanItem | null>(null);
//   const [detailOpened, { open: openDetail, close: closeDetail }] = useDisclosure(false);

//   const handleSelectionChange = useCallback(
//     (selection: LabelScanItem[]) => {
//       setSelectedRecords(selection);
//       onItemsSelected(selection.map((item) => item.id));
//     },
//     [onItemsSelected]
//   );

//   const handleDelete = useCallback(
//     (item: LabelScanItem) => {
//       onItemsDeleted([item.id]);
//     },
//     [onItemsDeleted]
//   );

//   const handleViewDetails = useCallback(
//     (item: LabelScanItem) => {
//       setDetailItem(item);
//       openDetail();
//     },
//     [openDetail]
//   );

//   const handleNavigate = useCallback(
//     (item: LabelScanItem) => {
//       if (item.model && item.pk && user.hasViewPermission(item.model)) {
//         const url = getDetailUrl(item.model, item.pk);
//         navigate(url);
//       }
//     },
//     [navigate, user]
//   );

//   const columns = useMemo(
//     () => [
//       {
//         accessor: 'timestamp',
//         title: t`Time`,
//         width: 120,
//         render: (item: LabelScanItem) => (
//           <Group gap='xs'>
//             <IconCalendar size={16} />
//             <MantineText size='sm'>
//               {dayjs(item.timestamp).format('HH:mm:ss')}
//             </MantineText>
//           </Group>
//         )
//       },
//       {
//         accessor: 'extractedData',
//         title: t`Extracted Data`,
//         render: (item: LabelScanItem) => (
//           <Stack gap='xs'>
//             {Object.entries(item.extractedData || {}).slice(0, 3).map(([key, value]) => (
//               <Group key={key} gap='xs'>
//                 <MantineText size='xs' fw={500} c='dimmed'>
//                   {key}:
//                 </MantineText>
//                 <Code size='xs'>
//                   {typeof value === 'string' && value.length > 30 
//                     ? `${value.substring(0, 30)}...` 
//                     : String(value)}
//                 </Code>
//               </Group>
//             ))}
//             {Object.keys(item.extractedData || {}).length > 3 && (
//               <MantineText size='xs' c='dimmed'>
//                 +{Object.keys(item.extractedData || {}).length - 3} more fields
//               </MantineText>
//             )}
//           </Stack>
//         )
//       },
//       {
//         accessor: 'model',
//         title: t`Type`,
//         width: 100,
//         render: (item: LabelScanItem) => (
//           item.model ? (
//             <Badge color='blue' variant='light' size='sm'>
//               {ModelInformationDict[item.model]?.label || item.model}
//             </Badge>
//           ) : (
//             <Badge color='gray' variant='light' size='sm'>
//               {t`Unknown`}
//             </Badge>
//           )
//         )
//       },
//       {
//         accessor: 'instance',
//         title: t`Item`,
//         render: (item: LabelScanItem) => (
//           item.instance ? (
//             <Group gap='xs'>
//               <MantineText size='sm'>
//                 {item.instance.name || 
//                  item.instance.description || 
//                  item.instance.reference ||
//                  `#${item.pk}`}
//               </MantineText>
//               {item.model && item.pk && user.hasViewPermission(item.model) && (
//                 <Tooltip label={t`View Details`}>
//                   <ActionIcon
//                     size='sm'
//                     variant='subtle'
//                     onClick={() => handleNavigate(item)}
//                   >
//                     <IconEye size={14} />
//                   </ActionIcon>
//                 </Tooltip>
//               )}
//             </Group>
//           ) : (
//             <MantineText size='sm' c='dimmed'>
//               {t`Not identified`}
//             </MantineText>
//           )
//         )
//       },
//       {
//         accessor: 'source',
//         title: t`Source`,
//         width: 100,
//         render: (item: LabelScanItem) => (
//           <Group gap='xs'>
//             <IconFileText size={16} />
//             <MantineText size='sm'>{item.source}</MantineText>
//           </Group>
//         )
//       },
//       {
//         accessor: 'actions',
//         title: t`Actions`,
//         width: 80,
//         render: (item: LabelScanItem) => (
//           <Group gap='xs'>
//             <Tooltip label={t`View Extracted Data`}>
//               <ActionIcon
//                 size='sm'
//                 variant='subtle'
//                 onClick={() => handleViewDetails(item)}
//               >
//                 <IconEye size={14} />
//               </ActionIcon>
//             </Tooltip>
//             <Tooltip label={t`Delete`}>
//               <ActionIcon
//                 size='sm'
//                 variant='subtle'
//                 color='red'
//                 onClick={() => handleDelete(item)}
//               >
//                 <IconTrash size={14} />
//               </ActionIcon>
//             </Tooltip>
//           </Group>
//         )
//       }
//     ],
//     [user, handleNavigate, handleViewDetails, handleDelete]
//   );

//   return (
//     <>
//       <DataTable
//         records={records}
//         columns={columns}
//         selectedRecords={selectedRecords}
//         onSelectedRecordsChange={handleSelectionChange}
//         withTableBorder
//         withColumnBorders
//         striped
//         highlightOnHover
//         verticalSpacing='xs'
//         horizontalSpacing='md'
//         minHeight={200}
//         noRecordsText={t`No labels scanned yet`}
//         rowStyle={(item: LabelScanItem) => ({
//           backgroundColor: item.instance 
//             ? 'var(--mantine-color-green-0)' 
//             : item.model 
//             ? 'var(--mantine-color-yellow-0)' 
//             : undefined
//         })}
//       />

//       {/* Detail Modal */}
//       <Modal
//         opened={detailOpened}
//         onClose={closeDetail}
//         title={t`Extracted Data Details`}
//         size='lg'
//       >
//         {detailItem && (
//           <Stack gap='md'>
//             <Group justify='space-between'>
//               <Text fw={500}>{t`Scan Time`}</Text>
//               <Text>{dayjs(detailItem.timestamp).format('YYYY-MM-DD HH:mm:ss')}</Text>
//             </Group>
            
//             <Group justify='space-between'>
//               <Text fw={500}>{t`Source`}</Text>
//               <Badge>{detailItem.source}</Badge>
//             </Group>

//             {detailItem.model && (
//               <Group justify='space-between'>
//                 <Text fw={500}>{t`Identified Type`}</Text>
//                 <Badge color='blue'>
//                   {ModelInformationDict[detailItem.model]?.label || detailItem.model}
//                 </Badge>
//               </Group>
//             )}

//             {detailItem.instance && (
//               <Group justify='space-between'>
//                 <Text fw={500}>{t`Linked Item`}</Text>
//                 <Text>
//                   {detailItem.instance.name || 
//                    detailItem.instance.description || 
//                    detailItem.instance.reference ||
//                    `#${detailItem.pk}`}
//                 </Text>
//               </Group>
//             )}

//             <Stack gap='xs'>
//               <Text fw={500}>{t`Extracted Data`}</Text>
//               <JsonInput
//                 value={JSON.stringify(detailItem.extractedData, null, 2)}
//                 readOnly
//                 autosize
//                 minRows={4}
//                 maxRows={15}
//               />
//             </Stack>
//           </Stack>
//         )}
//       </Modal>
//     </>
//   );
// }