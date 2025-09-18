import React, { useState } from 'react';
import type { PhotoshootResultData } from '../types';
import { Spinner } from './Spinner';

interface PhotoshootResultProps {
  isGenerating: boolean;
  results: PhotoshootResultData[];
  originalImage: string | null | undefined;
  onStartOver: () => void;
  onImageClick: (result: PhotoshootResultData) => void;
  onRegenerateClick: (index: number) => void;
  regeneratingIndex: number | null;
}

const DownloadIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>);
const ImageIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>);
const RegenerateIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 110 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" /></svg>);
const DownloadAllIcon = () => ( <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path d="M2 6a2 2 0 012-2h5l2 2h5a2 2 0 012 2v6a2 2 0 01-2 2H4a2 2 0 01-2-2V6z" /><path fillRule="evenodd" d="M10 12.586l2.293-2.293a1 1 0 011.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 111.414-1.414L9 12.586V8a1 1 0 112 0v4.586z" clipRule="evenodd" /></svg>);


export const PhotoshootResult: React.FC<PhotoshootResultProps> = ({ isGenerating, results, originalImage, onStartOver, onImageClick, onRegenerateClick, regeneratingIndex }) => {
    const [isZipping, setIsZipping] = useState(false);

    const handleDownload = (e: React.MouseEvent, imageUrl: string, title: string) => {
        e.stopPropagation();
        const link = document.createElement('a');
        link.href = imageUrl;
        const mimeType = imageUrl.split(';')[0].split(':')[1];
        const extension = mimeType.split('/')[1] || 'png';
        const safeTitle = title.replace(/ /g, '_');
        link.download = `ai-photoshoot-${safeTitle}.${extension}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };
    
    const handleRegenerate = (e: React.MouseEvent, index: number) => {
        e.stopPropagation();
        onRegenerateClick(index);
    };

    const handleDownloadAll = async () => {
        if (results.length === 0 || !(window as any).JSZip) {
            console.error("JSZip library not found or no results to download.");
            return;
        }
        setIsZipping(true);
        try {
            const JSZip = (window as any).JSZip;
            const zip = new JSZip();

            for (const result of results) {
                const { imageUrl, title } = result;
                const [header, base64Data] = imageUrl.split(',');
                if (!base64Data) continue;

                const mimeType = header.match(/:(.*?);/)?.[1] || 'image/png';
                const extension = mimeType.split('/')[1] || 'png';
                const safeTitle = title.replace(/ /g, '_').replace(/[^a-zA-Z0-9_.-]/g, '');
                const filename = `ai-photoshoot-${safeTitle}.${extension}`;
                
                zip.file(filename, base64Data, { base64: true });
            }

            const zipBlob = await zip.generateAsync({ type: "blob" });
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(zipBlob);
            link.download = "ai-photoshoot-results.zip";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);

        } catch (error) {
            console.error("Failed to create zip file:", error);
        } finally {
            setIsZipping(false);
        }
    };

    const renderContent = () => {
        if (isGenerating || results.length > 0) {
            const placeholdersNeeded = isGenerating ? Math.max(0, 6 - results.length) : 0;
            return (
                <div className="flex flex-col gap-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-bold text-text-primary">
                            {isGenerating ? `Generating... (${results.length}/6)` : "Your Photoshoot is Ready!"}
                        </h2>
                        <div className="flex items-center gap-2">
                             <button 
                                title="Download all as ZIP" 
                                onClick={handleDownloadAll} 
                                disabled={isGenerating || isZipping || results.length === 0}
                                className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                            >
                                {isZipping ? <><Spinner/> Zipping...</> : <><DownloadAllIcon /> Download All</>}
                            </button>
                            <button 
                                title="Reset everything" 
                                onClick={onStartOver} 
                                disabled={isGenerating || isZipping}
                                className="bg-base-300 text-text-secondary font-bold py-2 px-4 rounded-lg hover:bg-opacity-80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Start Over
                            </button>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                        {results.map((result, index) => (
                             <div 
                                key={result.imageUrl} 
                                className="bg-base-300 rounded-lg shadow-lg overflow-hidden group relative aspect-square cursor-zoom-in"
                                onClick={() => onImageClick(result)}
                              >
                                <img src={result.imageUrl} alt={result.title} className="w-full h-full object-cover transition-all duration-300" />
                                
                                {regeneratingIndex === index && (
                                    <div className="absolute inset-0 bg-base-100/70 flex flex-col items-center justify-center gap-2 z-20">
                                        <Spinner />
                                        <span className="text-text-primary font-semibold">Regenerating...</span>
                                    </div>
                                )}
                        
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-start justify-end p-2 gap-2 z-10">
                                    <button 
                                        onClick={(e) => handleRegenerate(e, index)} 
                                        className="p-2 rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-white/40 transition-colors"
                                        title="Regenerate Image"
                                        disabled={regeneratingIndex !== null || isZipping}
                                    >
                                        <RegenerateIcon />
                                    </button>
                                    <button 
                                        onClick={(e) => handleDownload(e, result.imageUrl, result.title)} 
                                        className="p-2 rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-white/40 transition-colors"
                                        title="Download Image"
                                        disabled={regeneratingIndex !== null || isZipping}
                                    >
                                        <DownloadIcon />
                                    </button>
                                </div>
                                
                                <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent pointer-events-none">
                                    <h3 className="text-white font-bold text-lg drop-shadow-md">{result.title}</h3>
                                </div>
                            </div>
                        ))}
                        {Array.from({ length: placeholdersNeeded }).map((_, index) => {
                            const placeholderIndex = results.length + index;
                            return (
                               <div key={`placeholder-${placeholderIndex}`} className="bg-base-300 rounded-lg shadow-lg overflow-hidden relative aspect-square flex flex-col items-center justify-center text-text-secondary border border-dashed border-gray-600">
                                    <div className="animate-pulse-fast flex flex-col items-center justify-center gap-2">
                                        <Spinner />
                                        <span className="font-semibold">{`Generating Idea ${placeholderIndex + 1}...`}</span>
                                    </div>
                               </div>
                            );
                        })}
                    </div>
                </div>
            );
        }

        return (
             <div className="w-full h-full min-h-[300px] flex flex-col items-center justify-center text-center gap-4 text-gray-500 border border-dashed border-gray-600 rounded-2xl">
                <ImageIcon />
                <h2 className="text-2xl font-bold text-text-secondary">AI Product Photoshoot</h2>
                <p>Upload your product and select your style to begin.</p>
                <p className="max-w-md">Our AI will generate a complete set of 6 professional, ready-to-use images for your marketing needs.</p>
            </div>
        );
    };

    return (
        <div className="w-full h-full bg-base-200 p-6 rounded-2xl shadow-lg relative">
            {renderContent()}
        </div>
    );
};