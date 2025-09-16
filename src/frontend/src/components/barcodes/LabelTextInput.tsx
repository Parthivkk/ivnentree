import { t } from '@lingui/core/macro';
import {
  Alert,
  Box,
  Button,
  Card,
  Divider,
  Group,
  LoadingOverlay,
  SegmentedControl,
  type SegmentedControlItem,
  Stack,
  Text as MantineText,
  Tooltip
} from '@mantine/core';
import { IconCamera, IconUpload } from '@tabler/icons-react';
import { useCallback, useMemo, useState, useRef, useEffect } from 'react';
import { useLocalStorage } from '@mantine/hooks';
import { useGlobalSettingsState } from '../../states/SettingsStates';
import { Boundary } from '../Boundary';
import Tesseract from 'tesseract.js';

export type LabelTextInputProps = {
  onExtract: (extractedData: any) => void;
  processing?: boolean;
  error?: string;
  label?: string;
  actionText?: string;
};

export function LabelTextInput({
  onExtract = () => {},  
  error,
  processing,
  label = t`Label Text`,
  actionText = t`Extract`
}: Readonly<LabelTextInputProps>) {
  const globalSettings = useGlobalSettingsState();
  
  const [extractedData, setExtractedData] = useState<any>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [extractionError, setExtractionError] = useState<string>('');

  const [inputType, setInputType] = useLocalStorage<string | null>({
    key: 'labelTextInputType',
    defaultValue: 'upload'
  });

  const inputOptions: SegmentedControlItem[] = useMemo(() => {
    const options: SegmentedControlItem[] = [];

    if (globalSettings.isSet('LABEL_TEXT_WEBCAM_SUPPORT', true)) {
      options.push({
        value: 'camera',
        label: (
          <Tooltip label={t`Camera Input`}>
            <IconCamera size={20} aria-label='label-text-input-camera' />
          </Tooltip>
        )
      });
    }

    options.push({
      value: 'upload',
      label: (
        <Tooltip label={t`Upload Image`}>
          <IconUpload size={20} aria-label='label-text-input-upload' />
        </Tooltip>
      )
    });

    return options;
  }, [globalSettings]);

  const handleExtractedData = useCallback((data: any) => {
    setExtractedData(data);
    setExtractionError('');
    onExtract(data);
  }, [onExtract]);

  const handleExtractionError = useCallback((errorMsg: string) => {
    setExtractionError(errorMsg);
    setExtractedData(null);
  }, []);

  const scannerInput = useMemo(() => {
    switch (inputType) {
      case 'camera':
        return (
          <LabelTextCameraInput 
            onExtract={handleExtractedData} 
            onError={handleExtractionError}
            setProcessing={setIsProcessing}
          />
        );
      case 'upload':
      default:
        return (
          <LabelTextUploadInput 
            onExtract={handleExtractedData} 
            onError={handleExtractionError}
            setProcessing={setIsProcessing}
          />
        );
    }
  }, [inputType, handleExtractedData, handleExtractionError]);

  return (
    <Box>
      <Boundary label='LabelTextInput'>
        <LoadingOverlay visible={processing || isProcessing} />
        <Stack gap='xs'>
          <SegmentedControl
            aria-label='label-text-input-type'
            size='xs'
            data={inputOptions}
            value={inputType || 'upload'}
            onChange={setInputType}
          />
          <Divider />
          <Card p='sm' withBorder>
            {extractedData ? (
              <Alert color='blue' title={t`Extracted Data`} p='xs'>
                <pre className="text-sm overflow-auto max-h-40 bg-white p-2 rounded border">
                  {JSON.stringify(extractedData, null, 2)}
                </pre>
              </Alert>
            ) : (
              <Alert color='yellow' title={t`No data extracted`} p='xs'>
                {t`Capture or upload an image to extract text`}
              </Alert>
            )}
            {(error || extractionError) && (
              <Alert color='red' title={t`Error`} p='xs'>
                {error || extractionError}
              </Alert>
            )}
          </Card>

          <Card p='sm' withBorder>
            {scannerInput}
          </Card>
        </Stack>
      </Boundary>
    </Box>
  );
}

// Camera Input Component for Label Text
function LabelTextCameraInput({ 
  onExtract, 
  onError, 
  setProcessing 
}: {
  onExtract: (data: any) => void;
  onError: (error: string) => void;
  setProcessing: (processing: boolean) => void;
}) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const startCamera = useCallback(async () => {
    try {
      setCameraError('');
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      
      const mediaStream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      
      setStream(mediaStream);
    } catch (err) {
      const errorMsg = t`Could not access camera. Please check permissions.`;
      setCameraError(errorMsg);
      onError(errorMsg);
    }
  }, [stream, onError]);

  const stopCamera = useCallback(() => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
  }, [stream]);

  const capturePhoto = useCallback(async () => {
    if (videoRef.current && canvasRef.current && stream) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        const errorMsg = t`Camera not ready. Please try again.`;
        setCameraError(errorMsg);
        onError(errorMsg);
        return;
      }
      
      const context = canvas.getContext('2d');
      if (!context) return;
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const imageDataUrl = canvas.toDataURL('image/jpeg', 0.8);
      
      setProcessing(true);
      try {
        const result = await Tesseract.recognize(imageDataUrl, 'eng');
        const text = result.data.text || t`No text could be extracted from the image.`;
        const parsedData = parseTextToJson(text);
        onExtract(parsedData);
      } catch (err) {
        const errorMsg = t`Failed to process image. Please try again.`;
        onError(errorMsg);
        console.error('OCR processing error:', err);
      } finally {
        setProcessing(false);
      }
    }
  }, [stream, onExtract, onError, setProcessing]);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  return (
    <Stack gap='sm'>
      <Group justify='space-between' align='center'>
        <MantineText fw={500}>{t`Camera Input`}</MantineText>
        {!stream ? (
          <Button
            onClick={startCamera}
            size='sm'
            variant='filled'
          >
            {t`Start Camera`}
          </Button>
        ) : (
          <Button
            onClick={stopCamera}
            size='sm'
            color='red'
            variant='filled'
          >
            {t`Stop Camera`}
          </Button>
        )}
      </Group>

      {cameraError && (
        <Alert color='red' p='xs'>
          {cameraError}
        </Alert>
      )}

      {stream ? (
        <Stack gap='sm'>
          <Box pos='relative'>
            <Box 
              w='100%' 
              h={300} 
              bg='black' 
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                borderRadius: '8px',
                overflow: 'hidden'
              }}
            >
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover'
                }}
              />
            </Box>
            
            <Box
              pos='absolute'
              top='50%'
              left='50%'
              style={{
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'none'
              }}
            >
              <Box
                w={200}
                h={120}
                style={{
                  border: '2px dashed white',
                  borderRadius: '8px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'rgba(0, 0, 0, 0.1)'
                }}
              >
                <MantineText c='white' size='sm' ta='center'>
                  {t`Position label here`}
                </MantineText>
              </Box>
            </Box>
          </Box>

          <Group justify='center'>
            <Button
              onClick={capturePhoto}
              size='md'
              variant='filled'
              color='green'
              leftSection={<IconCamera size={16} />}
            >
              {t`Capture`}
            </Button>
          </Group>
        </Stack>
      ) : (
        <Box 
          bg='gray.1' 
          p='xl' 
          style={{ 
            borderRadius: '8px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <IconCamera size={32} color='gray' />
          <MantineText c='dimmed' mt='sm'>
            {t`Camera not active`}
          </MantineText>
        </Box>
      )}

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </Stack>
  );
}

// Upload Input Component for Label Text
function LabelTextUploadInput({ 
  onExtract, 
  onError, 
  setProcessing 
}: {
  onExtract: (data: any) => void;
  onError: (error: string) => void;
  setProcessing: (processing: boolean) => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState<string>('');

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      setUploadError('');
      
      const reader = new FileReader();
      reader.onload = async (e) => {
        const imageDataUrl = e.target?.result as string;
        
        setProcessing(true);
        try {
          const result = await Tesseract.recognize(imageDataUrl, 'eng');
          const text = result.data.text || t`No text could be extracted from the image.`;
          const parsedData = parseTextToJson(text);
          onExtract(parsedData);
        } catch (err) {
          const errorMsg = t`Failed to process image. Please try again.`;
          setUploadError(errorMsg);
          onError(errorMsg);
          console.error('OCR processing error:', err);
        } finally {
          setProcessing(false);
        }
      };
      reader.readAsDataURL(file);
    } else {
      const errorMsg = t`Please select a valid image file`;
      setUploadError(errorMsg);
      onError(errorMsg);
    }
  }, [onExtract, onError, setProcessing]);

  return (
    <Stack gap='sm'>
      <MantineText fw={500}>{t`Image Upload`}</MantineText>
      
      {uploadError && (
        <Alert color='red' p='xs'>
          {uploadError}
        </Alert>
      )}

      <Box 
        style={{
          border: '2px dashed #ced4da',
          borderRadius: '8px',
          padding: '2rem',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'border-color 0.2s',
          ':hover': {
            borderColor: '#339af0'
          }
        }}
        onClick={() => fileInputRef.current?.click()}
      >
        <IconUpload size={32} color='gray' style={{ margin: '0 auto 8px' }} />
        <MantineText c='dimmed'>{t`Click to upload an image`}</MantineText>
        <MantineText size='sm' c='dimmed'>{t`or drag and drop`}</MantineText>
      </Box>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileUpload}
        style={{ display: 'none' }}
      />
    </Stack>
  );
}

// Text parsing function
function parseTextToJson(text: string): any {
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  const result: any = {};
  
  // Common patterns for key-value pairs
  const keyValuePatterns = [
    /([A-Za-z\s]+):\s*(.+)/,
    /([A-Za-z\s]+)[\s\-|]+\s*(.+)/,
    /([A-Za-z\s]+)=(.+)/,
    /([A-Za-z\s]+)\s-\s(.+)/
  ];
  
  // Specific known patterns
  const specificPatterns = {
    orderNo: /OrderNo:\s*([A-Z0-9\-]+)/i,
    delivery: /Delivery:\s*(\d{4}-\d{2}-\d{2})/i,
    internalNo: /Internal\s*No:\s*(\d+[A-Z0-9%]+)/i,
    gerberFile: /GerberFile:\s*([A-Z0-9_#\.]+)/i,
    quantity: /QTY:\s*(\d+)/i
  };
  
  lines.forEach(line => {
    let matched = false;
    
    // Try specific patterns first
    for (const [key, pattern] of Object.entries(specificPatterns)) {
      const match = line.match(pattern);
      if (match) {
        const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toLowerCase());
        result[formattedKey] = key === 'quantity' ? parseInt(match[1]) : match[1];
        matched = true;
        break;
      }
    }
    
    // Try generic key-value patterns
    if (!matched) {
      for (const pattern of keyValuePatterns) {
        const match = line.match(pattern);
        if (match) {
          const key = match[1].trim().toLowerCase().replace(/\s+(.)/g, (_, chr: string) => chr.toUpperCase());
          const value = match[2].trim();
          
          if (key.length <= 30) {
            result[key] = value;
            matched = true;
            break;
          }
        }
      }
    }
    
    // Look for date patterns
    if (!matched) {
      const dateMatch = line.match(/(\d{4}-\d{2}-\d{2})/);
      if (dateMatch && !result.deliveryDate) {
        result.deliveryDate = dateMatch[1];
        matched = true;
      }
    }
  });
  
  // If no structured data, include raw text
  if (Object.keys(result).length === 0) {
    result.rawText = lines;
  }
  
  return result;
}

export default LabelTextInput;