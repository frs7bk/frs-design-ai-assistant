import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef, useCallback } from 'react';

interface ImageEditorCanvasProps {
  imageUrl: string;
  brushSize: number;
  tool: 'brush' | 'eraser';
  brushColor?: string;
  onMaskUpdate: (maskBase64: string | null) => void;
}

export interface ImageEditorCanvasRef {
  clearMask: () => void;
  invertMask: () => void;
  applyMaskFromDataUrl: (maskDataUrl: string) => void;
}

export const ImageEditorCanvas = forwardRef<ImageEditorCanvasRef, ImageEditorCanvasProps>(({
  imageUrl,
  brushSize,
  tool,
  brushColor = 'rgba(255, 0, 0, 0.5)', // semi-transparent red
  onMaskUpdate,
}, ref) => {
  const imageCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const lastPosition = useRef<{ x: number; y: number } | null>(null);

  const getCanvasContext = useCallback(() => drawingCanvasRef.current?.getContext('2d'), []);

  const handleMaskUpdate = useCallback(() => {
    const canvas = drawingCanvasRef.current;
    const ctx = getCanvasContext();
    if (canvas && ctx) {
      const pixelBuffer = new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
      const isEmpty = !pixelBuffer.some(color => color !== 0);
      onMaskUpdate(isEmpty ? null : canvas.toDataURL('image/png'));
    }
  }, [getCanvasContext, onMaskUpdate]);

  useImperativeHandle(ref, () => ({
    clearMask() {
      const ctx = getCanvasContext();
      if (ctx && drawingCanvasRef.current) {
        ctx.clearRect(0, 0, drawingCanvasRef.current.width, drawingCanvasRef.current.height);
        onMaskUpdate(null);
      }
    },
    invertMask() {
      const canvas = drawingCanvasRef.current;
      const ctx = getCanvasContext();
      if (canvas && ctx) {
        // Save current mask
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = canvas.width;
        tempCanvas.height = canvas.height;
        const tempCtx = tempCanvas.getContext('2d');
        if (!tempCtx) return;
        tempCtx.drawImage(canvas, 0, 0);

        // Fill with brush color
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = brushColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Punch out the old mask
        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(tempCanvas, 0, 0);
        
        // Reset
        ctx.globalCompositeOperation = 'source-over';
        handleMaskUpdate();
      }
    },
    applyMaskFromDataUrl(maskDataUrl: string) {
      const canvas = drawingCanvasRef.current;
      const ctx = getCanvasContext();
      if (!canvas || !ctx) return;

      const maskImg = new Image();
      maskImg.crossOrigin = "anonymous";
      maskImg.src = maskDataUrl;
      maskImg.onload = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Draw the black and white mask
        ctx.drawImage(maskImg, 0, 0, canvas.width, canvas.height);
        // Use 'source-in' to replace the drawn content (white pixels) with our brush color
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = brushColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        // Reset for normal drawing
        ctx.globalCompositeOperation = 'source-over';
        handleMaskUpdate();
      };
    }
  }));

  // Effect to load the image onto the background canvas
  useEffect(() => {
    const imageCanvas = imageCanvasRef.current;
    const drawingCanvas = drawingCanvasRef.current;
    if (!imageCanvas || !drawingCanvas) return;

    const imageCtx = imageCanvas.getContext('2d');
    if (!imageCtx) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl;
    img.onload = () => {
      const container = imageCanvas.parentElement;
      if (!container) return;

      const containerAspect = container.clientWidth / container.clientHeight;
      const imageAspect = img.width / img.height;
      
      let canvasWidth, canvasHeight;
      if (containerAspect > imageAspect) {
        canvasHeight = container.clientHeight;
        canvasWidth = canvasHeight * imageAspect;
      } else {
        canvasWidth = container.clientWidth;
        canvasHeight = canvasWidth / imageAspect;
      }

      imageCanvas.width = canvasWidth;
      imageCanvas.height = canvasHeight;
      drawingCanvas.width = canvasWidth;
      drawingCanvas.height = canvasHeight;
      
      imageCtx.clearRect(0, 0, imageCanvas.width, imageCanvas.height);
      imageCtx.drawImage(img, 0, 0, canvasWidth, canvasHeight);
    };
  }, [imageUrl]);
  
  const getPointerPos = (evt: React.MouseEvent | React.TouchEvent) => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in evt ? evt.touches[0].clientX : evt.clientX;
    const clientY = 'touches' in evt ? evt.touches[0].clientY : evt.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const drawLine = useCallback((start: {x: number, y: number}, end: {x: number, y: number}) => {
    const ctx = getCanvasContext();
    if (!ctx) return;
    
    ctx.strokeStyle = brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = tool === 'brush' ? 'source-over' : 'destination-out';

    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  }, [brushColor, brushSize, getCanvasContext, tool]);


  const startDrawing = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const pos = getPointerPos(e);
    setIsDrawing(true);
    // Draw a single dot on click
    drawLine(pos, pos);
    lastPosition.current = pos;
  }, [drawLine]);
  
  const stopDrawing = useCallback(() => {
    if (!isDrawing) return;
    setIsDrawing(false);
    lastPosition.current = null;
    handleMaskUpdate();
  }, [isDrawing, handleMaskUpdate]);

  const draw = useCallback((e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !lastPosition.current) return;
    e.preventDefault();
    const pos = getPointerPos(e);
    drawLine(lastPosition.current, pos);
    lastPosition.current = pos;
  }, [isDrawing, drawLine]);

  return (
    <div className="relative w-full h-full flex items-center justify-center" style={{ touchAction: 'none' }}>
        <canvas ref={imageCanvasRef} className="absolute inset-0 m-auto" style={{ pointerEvents: 'none' }} />
        <canvas 
            ref={drawingCanvasRef}
            className="absolute inset-0 m-auto cursor-none"
            onMouseDown={startDrawing}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onMouseMove={draw}
            onTouchStart={startDrawing}
            onTouchEnd={stopDrawing}
            onTouchCancel={stopDrawing}
            onTouchMove={draw}
        />
    </div>
  );
});