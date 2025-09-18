import React, { useState, useRef } from 'react';

interface ImageUploaderProps {
  label: string;
  id: string;
  onImageUpload: (file: File, base64: string) => void;
  onImageClear?: () => void;
}

const UploadIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
    </svg>
);

const ClearIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
  </svg>
);

export const ImageUploader: React.FC<ImageUploaderProps> = ({ label, id, onImageUpload, onImageClear }) => {
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = (reader.result as string).split(',')[1];
        setPreview(reader.result as string);
        onImageUpload(file, base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClear = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation(); // Prevent triggering the outer div's onClick
    setPreview(null);
    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
    if (onImageClear) {
        onImageClear();
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-text-secondary mb-2">
        {label}
      </label>
      <div
        onClick={handleClick}
        className="mt-1 flex justify-center items-center px-6 pt-5 pb-6 border-2 border-gray-600 border-dashed rounded-md cursor-pointer hover:border-brand-primary transition-colors"
      >
        {preview ? (
          <div className="relative">
            <img src={preview} alt="Preview" className="max-h-40 rounded-lg object-contain" />
            {onImageClear && (
               <button 
                onClick={handleClear}
                aria-label="Remove image"
                className="absolute -top-2 -right-2 bg-base-300 rounded-full p-1 text-text-secondary hover:bg-red-500 hover:text-white transition-colors"
               >
                 <ClearIcon />
               </button>
            )}
          </div>
        ) : (
          <div className="space-y-1 text-center">
            <UploadIcon />
            <div className="flex text-sm text-gray-400">
              <p className="pl-1">Click to upload</p>
            </div>
            <p className="text-xs text-gray-500">PNG, JPG, WEBP up to 10MB</p>
          </div>
        )}
      </div>
      <input
        id={id}
        name={id}
        type="file"
        className="sr-only"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/png, image/jpeg, image/webp"
      />
    </div>
  );
};