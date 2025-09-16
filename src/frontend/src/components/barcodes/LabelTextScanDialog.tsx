import { t } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';
import {
  Box,
  Divider,
  Modal
} from '@mantine/core';
import { useCallback, useState } from 'react';
import { type NavigateFunction, useNavigate } from 'react-router-dom';
import { StylishText } from '../items/StylishText';
import { LabelTextInput } from './LabelTextInput';

export type LabelTextScanResult = {
  success?: string;
  error?: string;
};

// Callback function for handling label text extraction
// This function should return true if the data was handled successfully
export type LabelTextScanCallback = (
  extractedData: any,
  response: any
) => Promise<LabelTextScanResult>;

export default function LabelTextScanDialog({
  title,
  opened,
  callback,
  onClose
}: Readonly<{
  title?: string;
  opened: boolean;
  callback?: LabelTextScanCallback;
  onClose: () => void;
}>) {
  const navigate = useNavigate();

  return (
    <Modal
      size='xl'
      opened={opened}
      onClose={onClose}
      title={<StylishText size='xl'>{title ?? t`Extract Label Text`}</StylishText>}
    >
      <Divider />
      <Box>
        <LabelTextInputHandler
          navigate={navigate}
          onClose={onClose}
          callback={callback}
        />
      </Box>
    </Modal>
  );
}

export function LabelTextInputHandler({
  callback,
  onClose,
  navigate
}: Readonly<{
  callback?: LabelTextScanCallback;
  onClose: () => void;
  navigate: NavigateFunction;
}>) {
  const [error, setError] = useState<string>('');
  const [processing, setProcessing] = useState<boolean>(false);

  const onExtract = useCallback(
    (extractedData: any) => {
      if (!extractedData) {
        return;
      }

      setProcessing(true);
      setError('');

      if (callback) {
        callback('', extractedData) // Pass empty string as barcode equivalent
          .then((result: LabelTextScanResult) => {
            if (result.success) {
              onClose();
            } else {
              setError(result.error ?? t`Failed to process extracted data`);
            }
          })
          .catch((error) => {
            setError(t`Failed to process extracted data`);
          })
          .finally(() => {
            setProcessing(false);
          });
      } else {
        // Default behavior - just close the dialog
        onClose();
        setProcessing(false);
      }
    },
    [callback, onClose]
  );

  return (
    <LabelTextInput 
      onExtract={onExtract} 
      error={error} 
      processing={processing}
      label={t`Label Text`}
      actionText={t`Extract`}
    />
  );
}

export function useLabelTextScanDialog({
  title,
  callback
}: Readonly<{
  title: string;
  callback: LabelTextScanCallback;
}>) {
  const [opened, setOpened] = useState(false);

  const open = useCallback(() => {
    setOpened(true);
  }, []);

  const dialog = (
    <LabelTextScanDialog
      title={title}
      opened={opened}
      callback={callback}
      onClose={() => setOpened(false)}
    />
  );

  return {
    open,
    dialog
  };
}