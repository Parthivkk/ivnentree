// import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
// import { Camera, Upload, X, RotateCcw, Download, Image, Type } from 'lucide-react';
// import Tesseract from 'tesseract.js';

// // Main component
// export function LabelTextInput({
//   onExtract,
//   processing = false,
//   error = null,
//   label = 'Label Text',
//   actionText = 'Extract'
// }) {
//   const [inputType, setInputType] = useState('camera');
//   const [extractedData, setExtractedData] = useState(null);
//   const [isProcessing, setIsProcessing] = useState(false);
//   const [extractionError, setExtractionError] = useState(null);

//   const inputOptions = [
//     {
//       value: 'camera',
//       label: (
//         <div title="Camera Input">
//           <Camera size={20} />
//         </div>
//       )
//     },
//     {
//       value: 'upload',
//       label: (
//         <div title="Upload Image">
//           <Upload size={20} />
//         </div>
//       )
//     }
//   ];

//   const handleExtractedData = useCallback((data) => {
//     setExtractedData(data);
//     setExtractionError(null);
//     if (onExtract) {
//       onExtract(data);
//     }
//   }, [onExtract]);

//   const handleExtractionError = useCallback((errorMsg) => {
//     setExtractionError(errorMsg);
//     setExtractedData(null);
//   }, []);

//   const scannerInput = useMemo(() => {
//     switch (inputType) {
//       case 'upload':
//         return (
//           <ImageUploadInput 
//             onExtract={handleExtractedData} 
//             onError={handleExtractionError}
//             setProcessing={setIsProcessing}
//           />
//         );
//       case 'camera':
//       default:
//         return (
//           <CameraInput 
//             onExtract={handleExtractedData} 
//             onError={handleExtractionError}
//             setProcessing={setIsProcessing}
//           />
//         );
//     }
//   }, [inputType, handleExtractedData, handleExtractionError]);

//   return (
//     <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-4">
//       <div className="flex flex-col space-y-4">
//         {/* Input Type Selector */}
//         <div className="flex justify-center">
//           <div className="flex bg-gray-100 rounded-lg p-1">
//             {inputOptions.map((option) => (
//               <button
//                 key={option.value}
//                 onClick={() => setInputType(option.value)}
//                 className={`px-3 py-2 rounded-md flex items-center justify-center ${
//                   inputType === option.value
//                     ? 'bg-blue-500 text-white'
//                     : 'text-gray-600 hover:text-gray-800'
//                 }`}
//               >
//                 {option.label}
//               </button>
//             ))}
//           </div>
//         </div>

//         <div className="border-t border-gray-200"></div>

//         {/* Extracted Data Display */}
//         <div className="bg-gray-50 rounded-lg p-4 border">
//           {extractedData ? (
//             <div className="bg-blue-50 border border-blue-200 rounded p-3">
//               <h3 className="font-semibold text-blue-800 mb-2">Extracted Data</h3>
//               <pre className="text-sm overflow-auto max-h-40 bg-white p-2 rounded border">
//                 {JSON.stringify(extractedData, null, 2)}
//               </pre>
//             </div>
//           ) : (
//             <div className="bg-yellow-50 border border-yellow-200 rounded p-3">
//               <h3 className="font-semibold text-yellow-800">No data extracted</h3>
//               <p className="text-sm text-yellow-600">Capture or upload an image to extract text</p>
//             </div>
//           )}
          
//           {(error || extractionError) && (
//             <div className="bg-red-50 border border-red-200 rounded p-3 mt-3">
//               <h3 className="font-semibold text-red-800">Error</h3>
//               <p className="text-sm text-red-600">{error || extractionError}</p>
//             </div>
//           )}
//         </div>

//         {/* Input Component */}
//         <div className="bg-gray-50 rounded-lg p-4 border">
//           {scannerInput}
//         </div>
//       </div>
      
//       {(processing || isProcessing) && (
//         <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
//           <div className="bg-white rounded-lg p-6 flex flex-col items-center">
//             <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4"></div>
//             <p className="text-gray-700">Processing image...</p>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// // Camera Input Component
// function CameraInput({ onExtract, onError, setProcessing }) {
//   const [stream, setStream] = useState(null);
//   const [cameraError, setCameraError] = useState('');
//   const videoRef = useRef(null);
//   const canvasRef = useRef(null);

//   useEffect(() => {
//     if (videoRef.current && stream) {
//       videoRef.current.srcObject = stream;
//     }
//   }, [stream]);

//   const startCamera = useCallback(async () => {
//     try {
//       setCameraError('');
//       if (stream) {
//         stream.getTracks().forEach(track => track.stop());
//       }
      
//       const mediaStream = await navigator.mediaDevices.getUserMedia({ 
//         video: { facingMode: 'environment' } 
//       });
      
//       setStream(mediaStream);
//     } catch (err) {
//       const errorMsg = 'Could not access camera. Please check permissions.';
//       setCameraError(errorMsg);
//       onError(errorMsg);
//     }
//   }, [stream, onError]);

//   const stopCamera = useCallback(() => {
//     if (stream) {
//       stream.getTracks().forEach(track => track.stop());
//       setStream(null);
//     }
//   }, [stream]);

//   const capturePhoto = useCallback(async () => {
//     if (videoRef.current && canvasRef.current && stream) {
//       const canvas = canvasRef.current;
//       const video = videoRef.current;
      
//       // Make sure video is ready
//       if (video.videoWidth === 0 || video.videoHeight === 0) {
//         const errorMsg = 'Camera not ready. Please try again.';
//         setCameraError(errorMsg);
//         onError(errorMsg);
//         return;
//       }
      
//       const context = canvas.getContext('2d');
//       canvas.width = video.videoWidth;
//       canvas.height = video.videoHeight;
//       context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
//       const imageDataUrl = canvas.toDataURL('image/jpeg', 0.8);
      
//       // Process the image
//       setProcessing(true);
//       try {
//         const result = await Tesseract.recognize(
//           imageDataUrl,
//           'eng'
//         );
        
//         const text = result.data.text || 'No text could be extracted from the image.';
//         const parsedData = parseTextToJson(text);
//         onExtract(parsedData);
//       } catch (err) {
//         const errorMsg = 'Failed to process image. Please try again.';
//         onError(errorMsg);
//         console.error('OCR processing error:', err);
//       } finally {
//         setProcessing(false);
//       }
//     }
//   }, [stream, onExtract, onError, setProcessing]);

//   useEffect(() => {
//     return () => {
//       if (stream) {
//         stream.getTracks().forEach(track => track.stop());
//       }
//     };
//   }, [stream]);

//   return (
//     <div className="space-y-4">
//       <div className="flex justify-between items-center">
//         <h3 className="font-semibold">Camera Input</h3>
//         {!stream ? (
//           <button
//             onClick={startCamera}
//             className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm"
//           >
//             Start Camera
//           </button>
//         ) : (
//           <button
//             onClick={stopCamera}
//             className="bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm"
//           >
//             Stop Camera
//           </button>
//         )}
//       </div>

//       {cameraError && (
//         <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">
//           {cameraError}
//         </div>
//       )}

//       {stream ? (
//         <div className="relative">
//           <div className="w-full h-64 bg-black flex items-center justify-center rounded-lg overflow-hidden">
//             <video
//               ref={videoRef}
//               autoPlay
//               playsInline
//               muted
//               className="w-full h-full object-cover"
//             />
//           </div>
          
//           <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
//             <div className="border-2 border-white border-dashed rounded-lg w-48 h-32 opacity-80">
//               <div className="text-white text-center mt-12 text-sm">
//                 Position label here
//               </div>
//             </div>
//           </div>

//           <div className="flex justify-center mt-4">
//             <button
//               onClick={capturePhoto}
//               className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-full flex items-center gap-2"
//             >
//               <Camera size={16} />
//               Capture
//             </button>
//           </div>
//         </div>
//       ) : (
//         <div className="bg-gray-100 rounded-lg p-8 flex items-center justify-center">
//           <div className="text-center text-gray-500">
//             <Camera size={32} className="mx-auto mb-2" />
//             <p>Camera not active</p>
//           </div>
//         </div>
//       )}

//       <canvas ref={canvasRef} className="hidden" />
//     </div>
//   );
// }

// // Image Upload Component
// function ImageUploadInput({ onExtract, onError, setProcessing }) {
//   const fileInputRef = useRef(null);
//   const [uploadError, setUploadError] = useState('');

//   const handleFileUpload = useCallback(async (event) => {
//     const file = event.target.files[0];
//     if (file && file.type.startsWith('image/')) {
//       setUploadError('');
      
//       const reader = new FileReader();
//       reader.onload = async (e) => {
//         const imageDataUrl = e.target.result;
        
//         // Process the image
//         setProcessing(true);
//         try {
//           const result = await Tesseract.recognize(
//             imageDataUrl,
//             'eng'
//           );
          
//           const text = result.data.text || 'No text could be extracted from the image.';
//           const parsedData = parseTextToJson(text);
//           onExtract(parsedData);
//         } catch (err) {
//           const errorMsg = 'Failed to process image. Please try again.';
//           setUploadError(errorMsg);
//           onError(errorMsg);
//           console.error('OCR processing error:', err);
//         } finally {
//           setProcessing(false);
//         }
//       };
//       reader.readAsDataURL(file);
//     } else {
//       const errorMsg = 'Please select a valid image file';
//       setUploadError(errorMsg);
//       onError(errorMsg);
//     }
//   }, [onExtract, onError, setProcessing]);

//   return (
//     <div className="space-y-4">
//       <h3 className="font-semibold">Image Upload</h3>
      
//       {uploadError && (
//         <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">
//           {uploadError}
//         </div>
//       )}

//       <div 
//         className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-400 transition-colors"
//         onClick={() => fileInputRef.current?.click()}
//       >
//         <Upload size={32} className="mx-auto mb-2 text-gray-400" />
//         <p className="text-gray-600">Click to upload an image</p>
//         <p className="text-sm text-gray-500">or drag and drop</p>
//       </div>

//       <input
//         ref={fileInputRef}
//         type="file"
//         accept="image/*"
//         onChange={handleFileUpload}
//         className="hidden"
//       />
//     </div>
//   );
// }

// // Text parsing function
// function parseTextToJson(text) {
//   const lines = text.split('\n').filter(line => line.trim().length > 0);
//   const result = {};
  
//   // Common patterns for key-value pairs
//   const keyValuePatterns = [
//     /([A-Za-z\s]+):\s*(.+)/,
//     /([A-Za-z\s]+)[\s\-|]+\s*(.+)/,
//     /([A-Za-z\s]+)=(.+)/,
//     /([A-Za-z\s]+)\s-\s(.+)/
//   ];
  
//   // Specific known patterns
//   const specificPatterns = {
//     orderNo: /OrderNo:\s*([A-Z0-9\-]+)/i,
//     delivery: /Delivery:\s*(\d{4}-\d{2}-\d{2})/i,
//     internalNo: /Internal\s*No:\s*(\d+[A-Z0-9%]+)/i,
//     gerberFile: /GerberFile:\s*([A-Z0-9_#\.]+)/i,
//     quantity: /QTY:\s*(\d+)/i
//   };
  
//   lines.forEach(line => {
//     let matched = false;
    
//     // Try specific patterns first
//     for (const [key, pattern] of Object.entries(specificPatterns)) {
//       const match = line.match(pattern);
//       if (match) {
//         const formattedKey = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toLowerCase());
//         result[formattedKey] = key === 'quantity' ? parseInt(match[1]) : match[1];
//         matched = true;
//         break;
//       }
//     }
    
//     // Try generic key-value patterns
//     if (!matched) {
//       for (const pattern of keyValuePatterns) {
//         const match = line.match(pattern);
//         if (match) {
//           const key = match[1].trim().toLowerCase().replace(/\s+(.)/g, (_, chr) => chr.toUpperCase());
//           const value = match[2].trim();
          
//           if (key.length <= 30) {
//             result[key] = value;
//             matched = true;
//             break;
//           }
//         }
//       }
//     }
    
//     // Look for date patterns
//     if (!matched) {
//       const dateMatch = line.match(/(\d{4}-\d{2}-\d{2})/);
//       if (dateMatch && !result.deliveryDate) {
//         result.deliveryDate = dateMatch[1];
//         matched = true;
//       }
//     }
//   });
  
//   // If no structured data, include raw text
//   if (Object.keys(result).length === 0) {
//     result.rawText = lines;
//   }
  
//   return result;
// }

// export default LabelTextInput;