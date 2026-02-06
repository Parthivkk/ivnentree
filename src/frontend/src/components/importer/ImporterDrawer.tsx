// import { t } from '@lingui/core/macro';
// import {
//   Alert,
//   Button,
//   Divider,
//   Drawer,
//   Group,
//   Loader,
//   LoadingOverlay,
//   Paper,
//   Space,
//   Stack,
//   Stepper,
//   Text
// } from '@mantine/core';
// import { IconCheck } from '@tabler/icons-react';
// import { type ReactNode, useMemo } from 'react';

// import { ModelType } from '@lib/enums/ModelType';
// import { useImportSession } from '../../hooks/UseImportSession';
// import useStatusCodes from '../../hooks/UseStatusCodes';
// import { StylishText } from '../items/StylishText';
// import ImporterDataSelector from './ImportDataSelector';
// import ImporterColumnSelector from './ImporterColumnSelector';
// import ImporterImportProgress from './ImporterImportProgress';

// /*
//  * Stepper component showing the current step of the data import process.
//  */
// function ImportDrawerStepper({
//   currentStep
// }: Readonly<{ currentStep: number }>) {
//   /* TODO: Enhance this with:
//    * - Custom icons
//    * - Loading indicators for "background" states
//    */

//   return (
//     <Stepper
//       active={currentStep}
//       onStepClick={undefined}
//       allowNextStepsSelect={false}
//       iconSize={20}
//       size='xs'
//     >
//       <Stepper.Step label={t`Upload File`} />
//       <Stepper.Step label={t`Map Columns`} />
//       <Stepper.Step label={t`Import Data`} />
//       <Stepper.Step label={t`Process Data`} />
//       <Stepper.Step label={t`Complete Import`} />
//     </Stepper>
//   );
// }

// export default function ImporterDrawer({
//   sessionId,
//   opened,
//   onClose
// }: Readonly<{
//   sessionId: number;
//   opened: boolean;
//   onClose: () => void;
// }>) {
//   const session = useImportSession({ sessionId: sessionId });

//   const importSessionStatus = useStatusCodes({
//     modelType: ModelType.importsession
//   });

//   // Map from import steps to stepper steps
//   const currentStep = useMemo(() => {
//     switch (session.status) {
//       case importSessionStatus.INITIAL:
//         return 0;
//       case importSessionStatus.MAPPING:
//         return 1;
//       case importSessionStatus.IMPORTING:
//         return 2;
//       case importSessionStatus.PROCESSING:
//         return 3;
//       case importSessionStatus.COMPLETE:
//         return 4;
//       default:
//         return 0;
//     }
//   }, [session.status]);

//   const widget = useMemo(() => {
//     if (session.sessionQuery.isLoading || session.sessionQuery.isFetching) {
//       return <Loader />;
//     }

//     switch (session.status) {
//       case importSessionStatus.INITIAL:
//         return <Text>Initial : TODO</Text>;
//       case importSessionStatus.MAPPING:
//         return <ImporterColumnSelector session={session} />;
//       case importSessionStatus.IMPORTING:
//         return <ImporterImportProgress session={session} />;
//       case importSessionStatus.PROCESSING:
//         return <ImporterDataSelector session={session} />;
//       case importSessionStatus.COMPLETE:
//         return (
//           <Stack gap='xs'>
//             <Alert
//               color='green'
//               title={t`Import Complete`}
//               icon={<IconCheck />}
//             >
//               {t`Data has been imported successfully`}
//             </Alert>
//             <Button color='blue' onClick={onClose}>{t`Close`}</Button>
//           </Stack>
//         );
//       default:
//         return (
//           <Stack gap='xs'>
//             <Alert color='red' title={t`Unknown Status`} icon={<IconCheck />}>
//               {t`Import session has unknown status`}: {session.status}
//             </Alert>
//             <Button color='red' onClick={onClose}>{t`Close`}</Button>
//           </Stack>
//         );
//     }
//   }, [session.status, session.sessionQuery]);

//   const title: ReactNode = useMemo(() => {
//     return (
//       <Stack gap='xs' style={{ width: '100%' }}>
//         <Group
//           gap='xs'
//           wrap='nowrap'
//           justify='space-apart'
//           grow
//           preventGrowOverflow={false}
//         >
//           <StylishText size='lg'>
//             {session.sessionData?.statusText ?? t`Importing Data`}
//           </StylishText>
//           <ImportDrawerStepper currentStep={currentStep} />
//           <Space />
//         </Group>
//         <Divider />
//       </Stack>
//     );
//   }, [session.sessionData]);

//   return (
//     <Drawer
//       position='bottom'
//       size='80%'
//       title={title}
//       opened={opened}
//       onClose={onClose}
//       withCloseButton={true}
//       closeOnEscape={false}
//       closeOnClickOutside={false}
//       styles={{
//         header: {
//           width: '100%'
//         },
//         title: {
//           width: '100%'
//         }
//       }}
//     >
//       <Stack gap='xs'>
//         <LoadingOverlay visible={session.sessionQuery.isFetching} />
//         <Paper p='md'>{session.sessionQuery.isFetching || widget}</Paper>
//       </Stack>
//     </Drawer>
//   );
// }
import { t } from '@lingui/core/macro';
import {
  Alert,
  Button,
  Divider,
  Drawer,
  Group,
  Loader,
  LoadingOverlay,
  Paper,
  Space,
  Stack,
  Stepper,
  Text
} from '@mantine/core';
import { useInterval } from '@mantine/hooks';
import { IconCheck } from '@tabler/icons-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';

import { ModelType } from '@lib/enums/ModelType';
import { useImportSession } from '../../hooks/UseImportSession';
import useStatusCodes from '../../hooks/UseStatusCodes';
import { StylishText } from '../items/StylishText';
import ImporterDataSelector from './ImportDataSelector';
import ImporterColumnSelector from './ImporterColumnSelector';
import ImporterImportProgress from './ImporterImportProgress';

function ImportDrawerStepper({
  currentStep
}: Readonly<{ currentStep: number }>) {
  return (
    <Stepper
      active={currentStep}
      onStepClick={undefined}
      allowNextStepsSelect={false}
      iconSize={20}
      size='xs'
    >
      <Stepper.Step label={t`Upload File`} />
      <Stepper.Step label={t`Map Columns`} />
      <Stepper.Step label={t`Import Data`} />
      <Stepper.Step label={t`Process Data`} />
      <Stepper.Step label={t`Complete Import`} />
    </Stepper>
  );
}

export default function ImporterDrawer({
  sessionId,
  opened,
  onClose
}: Readonly<{
  sessionId: number;
  opened: boolean;
  onClose: () => void;
}>) {
  const session = useImportSession({ sessionId: sessionId });
  const [, forceUpdate] = useState(0);

  // 🔴 Poll and force re-render while IMPORTING
  const interval = useInterval(async () => {
    if (session.status === 20) {
      console.log('[Drawer] Polling... current status:', session.status);
      await session.sessionQuery.refetch();
      forceUpdate(n => n + 1);  // Force re-render
    }
  }, 1000);

  useEffect(() => {
    if (opened) {
      interval.start();
    }
    return () => interval.stop();
  }, [opened]);

  // Stop polling when no longer IMPORTING
  useEffect(() => {
    if (session.status !== 20) {
      console.log('[Drawer] Status changed to:', session.status, '- stopping poll');
      interval.stop();
    }
  }, [session.status]);

  const currentStep = useMemo(() => {
    const status = session.status;
    if (status === 0) return 0;
    if (status === 10) return 1;
    if (status === 20) return 2;
    if (status === 30) return 3;
    if (status === 40) return 4;
    return 0;
  }, [session.status]);

  const widget = useMemo(() => {
    if (session.sessionQuery.isLoading) {
      return <Loader />;
    }

    const status = session.status;

    if (status === 0) {
      return <Text>Initial : TODO</Text>;
    }
    if (status === 10) {
      return <ImporterColumnSelector session={session} />;
    }
    if (status === 20) {
      return <ImporterImportProgress session={session} />;
    }
    if (status === 30) {
      return <ImporterDataSelector session={session} />;
    }
    if (status === 40) {
      return (
        <Stack gap='xs'>
          <Alert color='green' title={t`Import Complete`} icon={<IconCheck />}>
            {t`Data has been imported successfully`}
          </Alert>
          <Button color='blue' onClick={onClose}>{t`Close`}</Button>
        </Stack>
      );
    }

    return (
      <Stack gap='xs'>
        <Alert color='red' title={t`Unknown Status`} icon={<IconCheck />}>
          {t`Import session has unknown status`}: {status}
        </Alert>
        <Button color='red' onClick={onClose}>{t`Close`}</Button>
      </Stack>
    );
  }, [session.status, session.sessionQuery.isLoading]);

  const title: ReactNode = useMemo(() => {
    return (
      <Stack gap='xs' style={{ width: '100%' }}>
        <Group gap='xs' wrap='nowrap' justify='space-apart' grow preventGrowOverflow={false}>
          <StylishText size='lg'>
            {session.sessionData?.statusText ?? t`Importing Data`}
          </StylishText>
          <ImportDrawerStepper currentStep={currentStep} />
          <Space />
        </Group>
        <Divider />
      </Stack>
    );
  }, [session.sessionData, currentStep]);

  return (
    <Drawer
      position='bottom'
      size='80%'
      title={title}
      opened={opened}
      onClose={onClose}
      withCloseButton={true}
      closeOnEscape={false}
      closeOnClickOutside={false}
      styles={{
        header: { width: '100%' },
        title: { width: '100%' }
      }}
    >
      <Stack gap='xs'>
        <LoadingOverlay visible={session.sessionQuery.isLoading} />
        <Paper p='md'>{widget}</Paper>
      </Stack>
    </Drawer>
  );
}