import React, { useState, useEffect } from 'react';
import { Spinner } from './Spinner';
import { ImageComparator } from './ImageComparator';
import type { GeneratedImageData } from '../types';

interface ResultDisplayProps {
  isLoading: boolean;
  imageData: GeneratedImageData | null;
  originalImage: string | null | undefined;
  refinementPrompt: string;
  setRefinementPrompt: (value: string) => void;
  onRefine: (maskData: string | null, prompt: string) => void;
  onEditClick: () => void;
  onStartOver: () => void;
  currentIndex: number;
  totalImages: number;
  onNavigate: (direction: 'prev' | 'next') => void;
  onImageClick: (imageData: GeneratedImageData) => void;
}

// Icons
const ImageIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>);
const DownloadIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>);
const CompareIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM2 10a8 8 0 1116 0 8 8 0 01-16 0z" clipRule="evenodd" /><path d="M10 4a1 1 0 011 1v10a1 1 0 11-2 0V5a1 1 0 011-1z" /></svg>);
const BrushIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" /></svg>);

export const ResultDisplay: React.FC<ResultDisplayProps> = ({ isLoading, imageData, originalImage, refinementPrompt, setRefinementPrompt, onRefine, onEditClick, onStartOver, currentIndex, totalImages, onNavigate, onImageClick }) => {
  const [isComparing, setIsComparing] = useState(false);
  const [imageAspectRatio, setImageAspectRatio] = useState('auto');
  
  useEffect(() => {
      if (!imageData) {
          setImageAspectRatio('auto');
          setIsComparing(false);
      }
  }, [imageData]);

  const handleDownload = () => {
    if (!imageData?.imageUrl) return;
    const link = document.createElement('a');
    link.href = imageData.imageUrl;
    const mimeType = imageData.imageUrl.split(';')[0].split(':')[1];
    const extension = mimeType.split('/')[1] || 'png';
    link.download = `ai-studio-result.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
      const { naturalWidth, naturalHeight } = e.currentTarget;
      if(naturalWidth > 0 && naturalHeight > 0) {
          setImageAspectRatio(`${naturalWidth} / ${naturalHeight}`);
      }
  };

  const handleToggleCompare = () => setIsComparing(prev => !prev);
  
  const renderContent = () => {
    if (isLoading && !imageData && originalImage) {
        return (
          <div className="relative w-full h-full flex items-center justify-center">
            <img src={`data:image/png;base64,${originalImage}`} alt="Processing..." className="max-w-full max-h-full object-contain rounded-lg opacity-40" />
            <div className="absolute inset-0 bg-base-100/40 flex flex-col items-center justify-center text-center gap-4">
              <Spinner size="large" />
              <p className="text-text-primary font-semibold text-lg animate-pulse-fast bg-black/50 px-4 py-2 rounded-lg">
                Generating your masterpiece...
              </p>
            </div>
          </div>
        );
    }
    
    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center text-center gap-4">
                <Spinner size="large" />
                <p className="text-text-secondary animate-pulse-fast">
                    {imageData ? 'Refining your image...' : 'Generating...'}
                </p>
            </div>
        );
    }
    
    if (imageData?.imageUrl) {
      const fullOriginalImageUrl = originalImage ? `data:image/png;base64,${originalImage}` : '';

       if (isComparing && fullOriginalImageUrl) {
            return (
                <div className="w-full h-full flex flex-col gap-4 justify-between">
                    <div className="flex-grow flex items-center justify-center min-h-0" style={{ aspectRatio: imageAspectRatio }}>
                        <ImageComparator beforeSrc={fullOriginalImageUrl} afterSrc={imageData.imageUrl} aspectRatio={imageAspectRatio} />
                    </div>
                    <div className="flex-shrink-0 pt-4 flex items-center justify-center">
                         <button onClick={handleToggleCompare} className="w-auto bg-base-100 text-text-secondary font-bold py-2 px-6 rounded-lg hover:bg-opacity-80 transition-colors">
                            Exit Compare
                        </button>
                    </div>
                </div>
            );
       }

      return (
         <div className="w-full h-full flex flex-col gap-4 justify-between">
          <div 
            className="flex-grow flex items-center justify-center min-h-0 relative cursor-zoom-in" 
            style={{ aspectRatio: imageAspectRatio }}
            onClick={() => onImageClick(imageData)}
            >
            <img src={imageData.imageUrl} alt="Generated result" className="max-w-full max-h-full object-contain rounded-lg" onLoad={handleImageLoad} />
            {totalImages > 1 && (
              <>
                <button onClick={(e) => { e.stopPropagation(); onNavigate('prev');}} disabled={currentIndex === 0} className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full p-2 hover:bg-black/60 disabled:opacity-30 disabled:cursor-not-allowed transition-all" aria-label="Previous image"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button>
                <button onClick={(e) => { e.stopPropagation(); onNavigate('next');}} disabled={currentIndex >= totalImages - 1} className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full p-2 hover:bg-black/60 disabled:opacity-30 disabled:cursor-not-allowed transition-all" aria-label="Next image"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></button>
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/50 text-white text-xs font-bold px-3 py-1 rounded-full pointer-events-none">{currentIndex + 1} / {totalImages}</div>
              </>
            )}
          </div>
          
          <div className="flex-shrink-0 pt-4">
            <label htmlFor="refine-prompt" className="block text-sm font-medium text-text-secondary mb-1">Describe changes to refine the image</label>
            <textarea id="refine-prompt" rows={3} className="w-full bg-base-100 border border-gray-600 rounded-lg p-2 text-text-secondary focus:ring-2 focus:ring-brand-secondary focus:outline-none transition" placeholder="e.g., make the background darker, add a lemon slice..." value={refinementPrompt} onChange={(e) => setRefinementPrompt(e.target.value)} disabled={isLoading} />
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <button title="Regenerate with new prompt" onClick={() => onRefine(null, refinementPrompt)} disabled={isLoading || !refinementPrompt.trim()} className="flex-grow bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-bold py-2 px-4 rounded-lg hover:opacity-90 transition-opacity duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">Refine</button>
              <button title="Mask and edit a region" onClick={onEditClick} disabled={isLoading} className="flex-grow bg-purple-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"><BrushIcon /> Edit</button>
              <button title="Compare with original" onClick={handleToggleCompare} disabled={isLoading || !originalImage} className="flex-grow bg-blue-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"><CompareIcon/> Compare</button>
              <button title="Download image" onClick={handleDownload} disabled={isLoading} className="flex-grow bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"><DownloadIcon/> Download</button>
              <button title="Reset everything" onClick={onStartOver} disabled={isLoading} className="flex-grow bg-base-300 text-text-secondary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-colors duration-300 disabled:opacity-50 disabled:cursor-not-allowed">Start Over</button>
            </div>
          </div>
        </div>
      );
    }
    
    if(originalImage) {
        return <img src={`data:image/png;base64,${originalImage}`} alt="Original product" className="w-full h-full object-contain rounded-lg opacity-30" />
    }

    return (
        <div className="flex flex-col items-center justify-center text-center gap-4 text-gray-500">
            <ImageIcon />
            <p>Your generated image will appear here</p>
        </div>
    );
  };

  return (
    <div className="w-full h-full min-h-[300px] bg-base-300 rounded-lg flex items-center justify-center p-4 border border-dashed border-gray-600">
      {renderContent()}
    </div>
  );
};