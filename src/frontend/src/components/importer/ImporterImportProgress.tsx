// import { t } from '@lingui/core/macro';
// import { Center, Container, Loader, Stack, Text } from '@mantine/core';
// import { useInterval } from '@mantine/hooks';
// import { useEffect } from 'react';

// import { ModelType } from '@lib/enums/ModelType';
// import type { ImportSessionState } from '../../hooks/UseImportSession';
// import useStatusCodes from '../../hooks/UseStatusCodes';
// import { StylishText } from '../items/StylishText';

// export default function ImporterImportProgress({
//   session
// }: Readonly<{
//   session: ImportSessionState;
// }>) {
//   const importSessionStatus = useStatusCodes({
//     modelType: ModelType.importsession
//   });

//   // Periodically refresh the import session data
//   const interval = useInterval(() => {
//     if (session.status == importSessionStatus.IMPORTING) {
//       session.refreshSession();
//     }
//   }, 1000);

//   useEffect(() => {
//     interval.start();
//     return interval.stop;
//   }, []);

//   return (
//     <Center>
//       <Container>
//         <Stack gap='xs'>
//           <StylishText size='lg'>{t`Importing Records`}</StylishText>
//           <Loader />
//           <Text size='lg'>
//             {t`Imported Rows`}: {session.sessionData.row_count}
//           </Text>
//         </Stack>
//       </Container>
//     </Center>
//   );
// }
import { t } from '@lingui/core/macro';
import { Center, Container, Loader, Stack, Text, Progress } from '@mantine/core';
import { useInterval } from '@mantine/hooks';
import { useEffect } from 'react';

import { ModelType } from '@lib/enums/ModelType';
import type { ImportSessionState } from '../../hooks/UseImportSession';
import useStatusCodes from '../../hooks/UseStatusCodes';
import { StylishText } from '../items/StylishText';

export default function ImporterImportProgress({
  session
}: {
  session: ImportSessionState;
}) {
  const importStatus = useStatusCodes({ modelType: ModelType.importsession });

  const isImporting =
    session.status === importStatus.IMPORTING || session.status === 2;

  const isProcessing =
    session.status === importStatus.PROCESSING || session.status === 3;

  // 🔄 Poll during importing + processing
  const interval = useInterval(() => {
    if (isImporting || isProcessing) {
      session.refreshSession();
    }
  }, 1000);

  useEffect(() => {
    interval.start();
    return () => interval.stop();
  }, []);

  const rowCount = session.rowCount ?? 0;
  const completed = session.completedRowCount ?? 0;

  return (
    <Center>
      <Container>
        <Stack gap="xs" align="center">
          <StylishText size="lg">
            {isImporting ? t`Importing Records` : t`Processing Records`}
          </StylishText>

          <Loader />

          {/* During IMPORTING, DB rows are not created yet (bulk_create), so count won't increase */}
          {isImporting && (
            <Text size="lg">{t`Reading file... Please wait`}</Text>
          )}

          {/* During PROCESSING, counts can make sense */}
          {isProcessing && (
            <>
              <Text size="lg">
                {t`Imported Rows`}: {completed} / {rowCount}
              </Text>
              <Progress
                w={320}
                value={rowCount ? (completed / rowCount) * 100 : 0}
              />
            </>
          )}
        </Stack>
      </Container>
    </Center>
  );
}
