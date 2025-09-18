import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ImageEditorCanvas, ImageEditorCanvasRef } from './ImageEditorCanvas';
import { generateSubjectMask } from '../services/geminiService';
import { Spinner } from './Spinner';

interface ImageEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (maskData: string | null, prompt: string) => void;
  imageUrl: string;
  initialPrompt: string;
  isLoading: boolean;
}

// Icons
const CloseIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>);
const BrushIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" /></svg>);
const EraserIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>);
const MagicMaskIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" /></svg>);
const InvertIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>);
const ClearIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>);

/**
 * Converts a semi-transparent visual mask into a binary black-and-white mask required by the AI.
 * @param maskDataUrl The base64 data URL of the visual mask (e.g., semi-transparent red).
 * @returns A promise that resolves to the base64 data URL of the binary mask (white on black).
 */
const createBinaryMask = (maskDataUrl: string): Promise<string> => {
  return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = maskDataUrl;
      img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          if (!ctx) {
              return reject(new Error('Could not get canvas context'));
          }
          
          // Fill background with black
          ctx.fillStyle = 'black';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Draw the user's visual mask (e.g., semi-transparent red) on top
          ctx.drawImage(img, 0, 0);

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const data = imageData.data;

          // Iterate over every pixel. If it has any transparency, it was part of the mask.
          // Make these pixels pure white, otherwise they remain black.
          for (let i = 0; i < data.length; i += 4) {
               if (data[i+3] > 0) { // Check alpha channel
                  data[i] = 255;     // R = white
                  data[i + 1] = 255; // G = white
                  data[i + 2] = 255; // B = white
                  data[i + 3] = 255; // A = opaque
               }
          }
          // Put the modified, binary image data back onto the canvas
          ctx.putImageData(imageData, 0, 0);
          
          resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = (err) => reject(err);
  });
};


export const ImageEditorModal: React.FC<ImageEditorModalProps> = ({ isOpen, onClose, onApply, imageUrl, initialPrompt, isLoading }) => {
  const editorCanvasRef = useRef<ImageEditorCanvasRef>(null);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [brushSize, setBrushSize] = useState(30);
  const [activeTool, setActiveTool] = useState<'brush' | 'eraser'>('brush');
  const [maskData, setMaskData] = useState<string | null>(null);
  const [isMasking, setIsMasking] = useState(false);
  const [isProcessingMask, setIsProcessingMask] = useState(false);
  const [cursorPosition, setCursorPosition] = useState({ x: -100, y: -100 });
  const [isCursorVisible, setIsCursorVisible] = useState(false);
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (isOpen) {
      setPrompt(initialPrompt);
      // Reset mask when modal opens for a new session
      editorCanvasRef.current?.clearMask();
      setMaskData(null);
    }
  }, [isOpen, initialPrompt]);

  const handleMagicMask = async () => {
    setIsMasking(true);
    try {
        const [header, base64Data] = imageUrl.split(',');
        if (!base64Data) throw new Error("Invalid image data");
        const mimeType = header.match(/:(.*?);/)?.[1] || 'image/png';
        const maskUrl = await generateSubjectMask(base64Data, mimeType);
        editorCanvasRef.current?.applyMaskFromDataUrl(maskUrl);
    } catch (e) {
        console.error("Magic Mask failed:", e);
    } finally {
        setIsMasking(false);
    }
  };

  const handleApply = async () => {
    if (prompt.trim() && maskData) {
      setIsProcessingMask(true);
      try {
        const binaryMask = await createBinaryMask(maskData);
        onApply(binaryMask, prompt);
      } catch (error) {
        console.error("Failed to create binary mask", error);
      } finally {
        setIsProcessingMask(false);
      }
    }
  };
  
  const updateCursorPosition = (e: React.MouseEvent<HTMLDivElement>) => {
    if(canvasContainerRef.current) {
        const rect = canvasContainerRef.current.getBoundingClientRect();
        setCursorPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }
  };

  const ToolButton = useCallback(({ title, tool, icon, disabled }: {title: string, tool: 'brush' | 'eraser', icon: React.ReactNode, disabled?: boolean}) => (
    <button
        title={title}
        disabled={disabled}
        onClick={() => setActiveTool(tool)}
        className={`p-3 rounded-lg transition-colors duration-200 w-full flex items-center justify-center gap-2 ${activeTool === tool ? 'bg-brand-primary text-white' : 'bg-base-300 text-text-secondary hover:bg-base-100'}`}
    >
        {icon}
        <span className="lg:hidden">{title}</span>
    </button>
  ), [activeTool]);

  if (!isOpen) return null;
  
  const isBusy = isLoading || isMasking || isProcessingMask;

  return (
    <div className="fixed inset-0 bg-base-200/80 backdrop-blur-lg z-50 flex flex-col p-4 animate-fade-in" aria-modal="true" role="dialog">
      {/* Header */}
      <header className="flex-shrink-0 flex items-center justify-between pb-4">
        <h2 className="text-2xl font-bold text-text-primary">Edit Mask</h2>
        <button onClick={onClose} disabled={isBusy} className="p-2 rounded-full hover:bg-base-300 transition-colors disabled:opacity-50" aria-label="Close editor"><CloseIcon/></button>
      </header>

      {/* Main Content (responsive layout) */}
      <div className="flex-grow flex flex-col lg:flex-row gap-4 min-h-0">
        
        {/* Left Panel (Tools) - becomes footer on mobile */}
        <div className="order-2 lg:order-1 lg:w-24 bg-base-200 p-2 rounded-xl flex lg:flex-col gap-2 justify-around lg:justify-start">
          <ToolButton title="Brush" tool="brush" icon={<BrushIcon/>} disabled={isBusy}/>
          <ToolButton title="Eraser" tool="eraser" icon={<EraserIcon/>} disabled={isBusy}/>
          <div className="w-full h-px lg:h-auto lg:w-px bg-base-300 my-2"></div>
          <div className="flex lg:flex-col items-center gap-2 text-text-secondary w-full">
            <label htmlFor="brush-size" className="text-sm font-medium whitespace-nowrap lg:hidden">Size</label>
            <input type="range" id="brush-size" min="5" max="100" value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} disabled={isBusy} className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer lg:w-2 lg:h-32 lg:[-webkit-appearance:slider-vertical]"/>
          </div>
        </div>

        {/* Center Panel (Canvas) */}
        <div className="order-1 lg:order-2 flex-grow bg-base-300 rounded-xl flex items-center justify-center min-h-0 relative border border-dashed border-gray-600">
           <div 
              ref={canvasContainerRef}
              className="w-full h-full flex items-center justify-center cursor-none"
              onMouseMove={updateCursorPosition}
              onMouseEnter={() => setIsCursorVisible(true)}
              onMouseLeave={() => setIsCursorVisible(false)}
            >
              {isCursorVisible && (
                 <div 
                  className="absolute rounded-full pointer-events-none -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 z-50"
                  style={{
                    left: `${cursorPosition.x}px`,
                    top: `${cursorPosition.y}px`,
                    width: `${brushSize}px`,
                    height: `${brushSize}px`,
                    border: activeTool === 'brush' ? '2px solid rgba(255, 0, 0, 0.7)' : '2px solid rgba(255, 255, 255, 0.7)',
                    backgroundColor: activeTool === 'brush' ? 'rgba(255, 0, 0, 0.2)' : 'rgba(255, 255, 255, 0.2)',
                  }}
                 />
              )}
              <ImageEditorCanvas
                ref={editorCanvasRef}
                imageUrl={imageUrl}
                brushSize={brushSize}
                tool={activeTool}
                onMaskUpdate={setMaskData}
              />
              {isBusy && (
                <div className="absolute inset-0 bg-base-100/70 flex flex-col items-center justify-center gap-2 z-20 rounded-xl">
                    <Spinner/>
                    <span className="text-text-primary font-semibold">
                      {isMasking ? "Creating Magic Mask..." : isProcessingMask ? "Processing Mask..." : "Applying Edits..."}
                    </span>
                </div>
              )}
            </div>
        </div>

        {/* Right Panel (Actions & Prompt) - becomes footer on mobile */}
        <div className="order-3 lg:w-72 bg-base-200 p-4 rounded-xl flex flex-col gap-4">
            <h3 className="text-lg font-semibold text-text-primary border-b border-gray-600 pb-2">Actions</h3>
            <div className="grid grid-cols-3 gap-2">
                <button title="Magic Mask" onClick={handleMagicMask} disabled={isBusy} className="p-2 rounded-lg bg-base-300 text-text-secondary hover:bg-purple-600 hover:text-white transition-colors flex flex-col items-center gap-1 text-xs disabled:opacity-50"><MagicMaskIcon /><span>Magic</span></button>
                <button title="Invert Mask" onClick={() => editorCanvasRef.current?.invertMask()} disabled={isBusy} className="p-2 rounded-lg bg-base-300 text-text-secondary hover:bg-blue-500 hover:text-white transition-colors flex flex-col items-center gap-1 text-xs disabled:opacity-50"><InvertIcon /><span>Invert</span></button>
                <button title="Clear Mask" onClick={() => editorCanvasRef.current?.clearMask()} disabled={isBusy} className="p-2 rounded-lg bg-base-300 text-text-secondary hover:bg-red-500 hover:text-white transition-colors flex flex-col items-center gap-1 text-xs disabled:opacity-50"><ClearIcon /><span>Clear</span></button>
            </div>
            
            <div className="flex-grow flex flex-col gap-2">
                <label htmlFor="editor-prompt" className="text-lg font-semibold text-text-primary border-b border-gray-600 pb-2">Prompt</label>
                <textarea
                    id="editor-prompt"
                    className="w-full flex-grow bg-base-300 border border-gray-600 rounded-lg p-2 text-text-secondary focus:ring-2 focus:ring-brand-secondary focus:outline-none transition resize-none"
                    placeholder="Describe changes for the selected area..."
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    disabled={isBusy}
                />
            </div>

            <div className="grid grid-cols-2 gap-2">
                <button onClick={handleApply} disabled={isBusy || !prompt.trim() || !maskData} className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-bold py-3 px-4 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed">
                  Apply
                </button>
                <button onClick={onClose} disabled={isBusy} className="bg-base-300 text-text-secondary font-bold py-3 px-4 rounded-lg hover:bg-opacity-80 transition-colors disabled:opacity-50">
                  Cancel
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};