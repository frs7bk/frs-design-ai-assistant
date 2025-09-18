import React from 'react';
import { ImageUploader } from './ImageUploader';
import { OptionSelector } from './OptionSelector';
import { Spinner } from './Spinner';
import { PRODUCT_CATEGORIES, TARGET_AUDIENCES, PHOTO_STYLES } from '../constants';
import type { PhotoshootOptions } from '../types';

interface PhotoshootWorkspaceProps {
    onImageUpload: (file: File, base64: string) => void;
    options: PhotoshootOptions;
    onOptionChange: (id: keyof PhotoshootOptions, value: string) => void;
    onGenerate: () => void;
    isGenerating: boolean;
    error: string | null;
    uploaderKey: number;
    isThinkingMode: boolean;
    onThinkingModeChange: (enabled: boolean) => void;
}

export const PhotoshootWorkspace: React.FC<PhotoshootWorkspaceProps> = ({
    onImageUpload,
    options,
    onOptionChange,
    onGenerate,
    isGenerating,
    error,
    uploaderKey,
    isThinkingMode,
    onThinkingModeChange
}) => {
    return (
        <div className="bg-base-200 p-6 rounded-2xl shadow-lg flex flex-col gap-6 h-fit">
            <div>
                <h2 className="text-2xl font-bold text-text-primary border-b-2 border-brand-primary pb-2 mb-4">1. Upload Product</h2>
                <ImageUploader
                    key={`photoshoot-uploader-${uploaderKey}`}
                    label="Product Photo"
                    onImageUpload={onImageUpload}
                    id="photoshoot-uploader"
                />
            </div>

            <div>
                <h2 className="text-2xl font-bold text-text-primary border-b-2 border-brand-primary pb-2 mb-4">2. Define Style</h2>
                <div className="bg-base-300/50 p-3 rounded-lg mb-4">
                    <div className="flex items-center justify-between">
                        <label htmlFor="thinking-mode-toggle" className="font-semibold text-text-primary flex items-center gap-2">
                             <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-brand-secondary" viewBox="0 0 20 20" fill="currentColor">
                                <path fillRule="evenodd" d="M10 2a1 1 0 00-1 1v1a1 1 0 002 0V3a1 1 0 00-1-1zM4 10a1 1 0 011-1h1a1 1 0 110 2H5a1 1 0 01-1-1zM14 10a1 1 0 011-1h1a1 1 0 110 2h-1a1 1 0 01-1-1zM10 16a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1z" clipRule="evenodd" />
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm0-2a6 6 0 100-12 6 6 0 000 12z" clipRule="evenodd" />
                             </svg>
                            Thinking Mode
                        </label>
                        <button
                            id="thinking-mode-toggle"
                            role="switch"
                            aria-checked={isThinkingMode}
                            onClick={() => onThinkingModeChange(!isThinkingMode)}
                            className={`${
                                isThinkingMode ? 'bg-brand-primary' : 'bg-gray-600'
                            } relative inline-flex h-6 w-11 items-center rounded-full transition-colors`}
                        >
                            <span
                                className={`${
                                isThinkingMode ? 'translate-x-6' : 'translate-x-1'
                                } inline-block h-4 w-4 transform rounded-full bg-white transition-transform`}
                            />
                        </button>
                    </div>
                    <p className="text-xs text-text-secondary mt-2">
                        {isThinkingMode
                          ? "ON: AI acts as a creative director for unique photoshoot ideas. Slower, more creative."
                          : "OFF: Uses standard shot types for faster, more predictable results."}
                    </p>
                </div>

                <div className="flex flex-col gap-4">
                    {/* Product Category */}
                    <div>
                        <OptionSelector label="Product Category" id="productCategory" options={PRODUCT_CATEGORIES} value={options.productCategory} onChange={onOptionChange} />
                        {options.productCategory === '_custom_' && (
                        <input
                            type="text"
                            aria-label="Custom Product Category"
                            value={options.customProductCategory}
                            onChange={(e) => onOptionChange('customProductCategory', e.target.value)}
                            placeholder="e.g., Hand-stitched leather goods"
                            className="mt-2 w-full bg-base-100 border border-gray-600 rounded-lg p-2 text-text-secondary focus:ring-2 focus:ring-brand-secondary focus:outline-none transition"
                        />
                        )}
                    </div>

                    {/* Target Audience */}
                    <div>
                        <OptionSelector label="Target Audience" id="targetAudience" options={TARGET_AUDIENCES} value={options.targetAudience} onChange={onOptionChange} />
                        {options.targetAudience === '_custom_' && (
                        <input
                            type="text"
                            aria-label="Custom Target Audience"
                            value={options.customTargetAudience}
                            onChange={(e) => onOptionChange('customTargetAudience', e.target.value)}
                            placeholder="e.g., Urban professionals, 25-40"
                            className="mt-2 w-full bg-base-100 border border-gray-600 rounded-lg p-2 text-text-secondary focus:ring-2 focus:ring-brand-secondary focus:outline-none transition"
                        />
                        )}
                    </div>

                    {/* Photo Style */}
                    <div>
                        <OptionSelector label="Photo Style" id="photoStyle" options={PHOTO_STYLES} value={options.photoStyle} onChange={onOptionChange} />
                        {options.photoStyle === '_custom_' && (
                        <input
                            type="text"
                            aria-label="Custom Photo Style"
                            value={options.customPhotoStyle}
                            onChange={(e) => onOptionChange('customPhotoStyle', e.target.value)}
                            placeholder="e.g., Neo-noir with neon highlights"
                            className="mt-2 w-full bg-base-100 border border-gray-600 rounded-lg p-2 text-text-secondary focus:ring-2 focus:ring-brand-secondary focus:outline-none transition"
                        />
                        )}
                    </div>

                    {/* User Keywords */}
                     <div className="mt-2">
                        <label htmlFor="photoshoot-user-keywords" className="block text-sm font-medium text-text-secondary mb-1">Your Keywords (Optional)</label>
                        <textarea 
                            id="photoshoot-user-keywords" 
                            rows={2} 
                            className="w-full bg-base-100 border border-gray-600 rounded-lg p-2 text-text-secondary focus:ring-2 focus:ring-brand-secondary focus:outline-none transition" 
                            value={options.userKeywords} 
                            onChange={(e) => onOptionChange('userKeywords', e.target.value)} 
                            placeholder="e.g., on a wet stone surface, with autumn leaves..."
                        />
                    </div>
                </div>
            </div>
            
            <button
              onClick={onGenerate}
              disabled={isGenerating}
              className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-bold py-3 px-6 rounded-lg text-lg hover:opacity-90 transition-opacity duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 mt-4"
            >
              {isGenerating ? <><Spinner /> Generating...</> : 'Generate Photoshoot'}
            </button>
            {error && <p className="text-red-400 text-center bg-red-900/50 p-3 rounded-lg">{error}</p>}
        </div>
    );
};