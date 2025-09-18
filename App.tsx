import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ImageUploader } from './components/ImageUploader';
import { OptionSelector } from './components/OptionSelector';
import { Spinner } from './components/Spinner';
import { ResultDisplay } from './components/ResultDisplay';
import { ImageEditorModal } from './components/ImageEditorModal';
import { PhotoshootWorkspace } from './components/PhotoshootWorkspace';
import { PhotoshootResult } from './components/PhotoshootResult';
import { analyzeStyleReference, generateEditedImage, generateProductPhotoshoot, regeneratePhotoshootImage } from './services/geminiService';
import { ASPECT_RATIOS, LIGHTING_STYLES, CAMERA_PERSPECTIVES } from './constants';
import type { EditingOptions, GeneratedImageData, PhotoshootOptions, PhotoshootResultData } from './types';

const defaultEditingOptions: EditingOptions = {
  aspectRatio: '1:1',
  lightingStyle: 'Studio Light',
  cameraPerspective: 'Eye-level',
};

const defaultPhotoshootOptions: PhotoshootOptions = {
  productCategory: 'Accessories',
  customProductCategory: '',
  targetAudience: 'General',
  customTargetAudience: '',
  photoStyle: 'Clean & Minimalist',
  customPhotoStyle: '',
  userKeywords: '',
};

// --- Regenerate Modal Component ---
interface RegenerateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegenerate: (prompt: string) => void;
  imageData: PhotoshootResultData;
  isRegenerating: boolean;
}

const RegenerateModal: React.FC<RegenerateModalProps> = ({ isOpen, onClose, onRegenerate, imageData, isRegenerating }) => {
  const [prompt, setPrompt] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPrompt(''); // Reset prompt when modal opens
    }
  }, [isOpen]);

  const handleRegenerateClick = () => {
    if (prompt.trim()) {
      onRegenerate(prompt);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-base-200/80 backdrop-blur-lg z-50 flex items-center justify-center p-4 animate-fade-in" aria-modal="true" role="dialog">
      <div className="bg-base-300 rounded-2xl shadow-xl w-full max-w-2xl flex flex-col max-h-[90vh]">
        <header className="flex-shrink-0 flex items-center justify-between p-4 border-b border-gray-600">
          <h2 className="text-xl font-bold text-text-primary">Regenerate "{imageData.title}"</h2>
          <button onClick={onClose} disabled={isRegenerating} className="p-2 rounded-full hover:bg-base-100 transition-colors disabled:opacity-50" aria-label="Close">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </header>
        
        <div className="p-4 flex-grow flex flex-col md:flex-row gap-4 overflow-y-auto">
            <div className="md:w-1/2 flex items-center justify-center">
                <img src={imageData.imageUrl} alt={imageData.title} className="rounded-lg object-contain max-h-full" />
            </div>
            <div className="md:w-1/2 flex flex-col gap-4">
                <label htmlFor="regenerate-prompt" className="font-semibold text-text-primary">Describe your changes:</label>
                <textarea
                    id="regenerate-prompt"
                    rows={6}
                    className="w-full flex-grow bg-base-100 border border-gray-600 rounded-lg p-3 text-text-secondary focus:ring-2 focus:ring-brand-secondary focus:outline-none transition resize-none"
                    placeholder="e.g., make the background a sandy beach, add a soft shadow to the right..."
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    disabled={isRegenerating}
                />
            </div>
        </div>

        <footer className="flex-shrink-0 flex items-center justify-end p-4 border-t border-gray-600 gap-3">
          <button onClick={onClose} disabled={isRegenerating} className="bg-base-100 text-text-secondary font-bold py-2 px-6 rounded-lg hover:bg-opacity-80 transition-colors disabled:opacity-50">
            Cancel
          </button>
          <button onClick={handleRegenerateClick} disabled={isRegenerating || !prompt.trim()} className="bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-bold py-2 px-6 rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
            {isRegenerating ? <><Spinner/> Regenerating...</> : 'Regenerate'}
          </button>
        </footer>
      </div>
    </div>
  );
};

// --- Image Preview Modal Component ---
interface ImagePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageData: { imageUrl: string; title: string } | null;
}

const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({ isOpen, onClose, imageData }) => {
  if (!isOpen || !imageData) return null;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = imageData.imageUrl;
    const mimeType = imageData.imageUrl.split(';')[0].split(':')[1];
    const extension = mimeType.split('/')[1] || 'png';
    const safeTitle = imageData.title.replace(/ /g, '_').replace(/\//g, '-');
    link.download = `ai-studio-${safeTitle}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div 
      className="fixed inset-0 bg-base-100/90 backdrop-blur-lg z-[60] flex flex-col items-center justify-center p-4 animate-fade-in" 
      onClick={onClose} 
      aria-modal="true" 
      role="dialog"
    >
      <div className="relative w-full h-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
        <img 
          src={imageData.imageUrl} 
          alt={imageData.title} 
          className="max-w-full max-h-full object-contain rounded-lg shadow-2xl" 
        />
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 text-white px-4 py-2 rounded-lg text-lg font-bold backdrop-blur-sm pointer-events-none">
          {imageData.title}
        </div>
      </div>
      <div className="absolute top-4 right-4 flex gap-2">
        <button 
            onClick={handleDownload} 
            className="p-3 rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-white/40 transition-colors"
            title="Download Image"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
        </button>
        <button 
          onClick={onClose} 
          className="p-3 rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-white/40 transition-colors" 
          aria-label="Close"
        >
           <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>
    </div>
  );
};


export default function App() {
  // General App State
  const [mode, setMode] = useState<'editor' | 'photoshoot'>('editor');
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0); // Key to force re-render of uploaders
  const [previewData, setPreviewData] = useState<{ imageUrl: string; title: string } | null>(null);

  // == Editor Mode State ==
  const [productImage, setProductImage] = useState<{ file: File; base64: string } | null>(null);
  const [styleImage, setStyleImage] = useState<{ file: File; base64: string } | null>(null);
  const [editingOptions, setEditingOptions] = useState<EditingOptions>(defaultEditingOptions);
  const [userPrompt, setUserPrompt] = useState('');
  const [refinementPrompt, setRefinementPrompt] = useState('');
  const [styleAnalysis, setStyleAnalysis] = useState('');
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [generatedImages, setGeneratedImages] = useState<GeneratedImageData[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(-1);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const currentImage = generatedImages[currentImageIndex] || null;

  // == Photoshoot Mode State ==
  const [photoshootImage, setPhotoshootImage] = useState<{ file: File; base64: string } | null>(null);
  const [photoshootOptions, setPhotoshootOptions] = useState<PhotoshootOptions>(defaultPhotoshootOptions);
  const [photoshootResults, setPhotoshootResults] = useState<PhotoshootResultData[]>([]);
  const [isThinkingMode, setIsThinkingMode] = useState(true);
  
  // -- Photoshoot Regeneration State --
  const [isRegenerateModalOpen, setIsRegenerateModalOpen] = useState(false);
  const [imageToRegenerate, setImageToRegenerate] = useState<{ index: number; data: PhotoshootResultData } | null>(null);
  const [isSingleImageRegenerating, setIsSingleImageRegenerating] = useState(false);


  // Editor: Prompt Generation Effect
  useEffect(() => {
    if (mode !== 'editor') return;

    const updatePrompt = () => {
        // --- Core Task & Rules (unchanged) ---
        const basePromptParts = [
          `**TASK:** You are an expert AI photo editor. Your task is to replace the background of the main subject in the provided image.`,
          `**RULES:**
- **DO NOT** alter, distort, or change the main subject in any way. Only the background should be replaced.
- The new background must be photorealistic and seamlessly integrated with the subject.
- The final image must strictly adhere to the following creative and technical specifications.`
        ];
    
        // --- Creative & Technical Specifications ---
        const specParts = [
          `**SPECIFICATIONS:**
- **Aspect Ratio:** ${editingOptions.aspectRatio}. The canvas must be filled by extending the background. Do not crop or distort the subject.
- **Lighting Style:** The lighting on the subject should be adjusted to perfectly match the new background's lighting, which should have a "${editingOptions.lightingStyle}" quality.
- **Camera Perspective:** The background should be rendered from a "${editingOptions.cameraPerspective}" to match the subject.`
        ];

        // --- Output Instructions (unchanged) ---
        const outputInstructions = `**OUTPUT INSTRUCTIONS:**
- Your output must be ONLY the final edited image.
- Do NOT output any text, descriptions, or conversational chat.`;

        let backgroundInstructions: string[] = [];
        
        if (styleAnalysis) {
          backgroundInstructions.push(`**BACKGROUND STYLE INSPIRATION (based on expert analysis of reference image):**\n${styleAnalysis}`);
          if (userPrompt.trim()) {
            backgroundInstructions.push(`**ADDITIONAL USER KEYWORDS:**\nIncorporate the following specific elements into the background style: ${userPrompt.trim()}`);
          }
        } else {
          const keywordPrompt = userPrompt.trim();
          if (keywordPrompt) {
            backgroundInstructions.push(`**BACKGROUND CREATIVE DIRECTION:**\nCreate a photorealistic background based on the following description: "${keywordPrompt}".`);
          } else {
            // Default prompt if no style reference and no keywords
            backgroundInstructions.push(`**BACKGROUND CREATIVE DIRECTION:**\nCreate a clean, neutral, and minimalist studio setting. The surface should be slightly reflective, and the background should be a solid, soft gray color with a subtle gradient. The overall mood should be professional and high-end.`);
          }
        }
        
        const promptParts = [...basePromptParts, ...specParts, ...backgroundInstructions, outputInstructions];
        setGeneratedPrompt(promptParts.join('\n\n'));
    };

    updatePrompt();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingOptions, styleAnalysis, userPrompt, mode]);


  // Editor: Style Analysis Effect
  useEffect(() => {
    if (mode !== 'editor' || !styleImage) {
      setStyleAnalysis('');
      return;
    }
    const analyze = async () => {
      setIsAnalyzing(true);
      setError(null);
      try {
        const description = await analyzeStyleReference(styleImage.base64);
        setStyleAnalysis(description);
      } catch (e) {
        setError('Failed to analyze style reference image. Please try again.');
        console.error(e);
      } finally {
        setIsAnalyzing(false);
      }
    };
    analyze();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styleImage, mode]);

  // == Event Handlers ==

  const handleModeChange = (newMode: 'editor' | 'photoshoot') => {
    setMode(newMode);
    // State is now preserved when switching modes
  };

  const handleEditorReset = () => {
    setProductImage(null);
    setStyleImage(null);
    setEditingOptions(defaultEditingOptions);
    setUserPrompt('');
    setStyleAnalysis('');
    setGeneratedImages([]);
    setCurrentImageIndex(-1);
    setRefinementPrompt('');
    setIsEditorOpen(false);

    // General reset for this mode
    setError(null);
    setIsGenerating(false);
    setIsAnalyzing(false);
    setPreviewData(null);
    setUploaderKey(prev => prev + 1);
  };

  const handlePhotoshootReset = () => {
    setPhotoshootImage(null);
    setPhotoshootOptions(defaultPhotoshootOptions);
    setPhotoshootResults([]);
    setIsRegenerateModalOpen(false);
    setImageToRegenerate(null);
    setIsThinkingMode(true);

    // General reset for this mode
    setError(null);
    setIsGenerating(false);
    setIsSingleImageRegenerating(false);
    setPreviewData(null);
    setUploaderKey(prev => prev + 1);
  };

  // -- Editor Handlers --
  const handleEditingOptionsChange = (id: keyof EditingOptions, value: string) => {
    setEditingOptions(prev => ({ ...prev, [id]: value }));
  };

  const handleGenerateClick = async () => {
    if (!productImage) {
      setError('Please upload a product image first.');
      return;
    }
    setIsGenerating(true);
    setError(null);
    try {
      // The style image is NOT passed here; its analysis is already in the generatedPrompt.
      const result = await generateEditedImage(productImage.base64, productImage.file.type, generatedPrompt);
      const newHistory = generatedImages.slice(0, currentImageIndex + 1);
      const newImages = [...newHistory, result];
      setGeneratedImages(newImages);
      setCurrentImageIndex(newImages.length - 1);
      setRefinementPrompt('');
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Failed to generate image. ${errorMessage}`);
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefineClick = async (maskData: string | null, prompt: string) => {
    if (!currentImage?.imageUrl || !prompt.trim()) {
      setError('Please describe the changes you want to make in the refinement prompt.');
      return;
    }
    setIsGenerating(true);
    setError(null);
    const [header, base64Data] = currentImage.imageUrl.split(',');
    if (!base64Data) {
      setError('Invalid image data for refinement.');
      setIsGenerating(false);
      return;
    }
    const mimeType = header.match(/:(.*?);/)?.[1] || 'image/png';
    try {
      const maskBase64 = maskData ? maskData.split(',')[1] : undefined;
      
      let finalPrompt = prompt; // Default to the simple prompt for non-masking edits.
      
      if (maskBase64) {
        // **NEW: Overhauled, process-oriented prompt for masked edits.**
        finalPrompt = `You are a professional AI photo editing assistant. Your task is to perform a precise, context-aware edit on a specific region of an image.

You will be given three inputs:
1.  **[BASE IMAGE]:** The original image to be edited.
2.  **[EDIT MASK]:** A black and white mask image.
3.  **[TEXT PROMPT]:** The user's instructions for the edit: "${prompt}".

**YOUR STEP-BY-STEP PROCESS:**

**STEP 1: DEFINE WORKSPACE**
- The **WHITE** area of the [EDIT MASK] is your designated "Edit Zone". All changes must occur *exclusively* within this zone.
- The **BLACK** area of the [EDIT MASK] is a "Protected Zone". This area **MUST BE PRESERVED** and remain completely unchanged from the [BASE IMAGE].

**STEP 2: ANALYZE CONTEXT**
- Before you begin, you MUST analyze the entire [BASE IMAGE], paying close attention to the pixels immediately surrounding the "Edit Zone".
- Identify the scene's core properties: lighting (direction, softness, color), shadows, textures, color grading, and perspective.

**STEP 3: EXECUTE EDIT**
- Apply the user's [TEXT PROMPT] with precision inside the "Edit Zone".
- The new content you generate must perfectly match the contextual properties you analyzed in Step 2.

**STEP 4: SEAMLESS INTEGRATION (CRITICAL RULE)**
- The final and most important goal is to make the edit **undetectable**.
- The boundary between your edited zone and the protected zone must be perfectly seamless and photorealistic. There should be no visible edges, artifacts, or mismatches in lighting or texture.

**OUTPUT:**
- You must output ONLY the final, edited image.
- Do not include any text, explanations, or conversational filler.`;
      }

      const result = await generateEditedImage(base64Data, mimeType, finalPrompt, maskBase64);
      const newHistory = generatedImages.slice(0, currentImageIndex + 1);
      const newImages = [...newHistory, result];
      setGeneratedImages(newImages);
      setCurrentImageIndex(newImages.length - 1);
      setRefinementPrompt('');
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Failed to refine image. ${errorMessage}`);
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleNavigate = (direction: 'prev' | 'next') => {
    if (direction === 'prev' && currentImageIndex > 0) {
      setCurrentImageIndex(currentImageIndex - 1);
    } else if (direction === 'next' && currentImageIndex < generatedImages.length - 1) {
      setCurrentImageIndex(currentImageIndex + 1);
    }
  };

  // -- Photoshoot Handlers --
  const handlePhotoshootOptionsChange = (id: keyof PhotoshootOptions, value: string) => {
    setPhotoshootOptions(prev => ({ ...prev, [id]: value }));
  };

  const handleGeneratePhotoshoot = async () => {
    if (!photoshootImage) {
      setError('Please upload a product image first.');
      return;
    }
    setIsGenerating(true);
    setError(null);
    setPhotoshootResults([]);
    try {
      await generateProductPhotoshoot(
        photoshootImage.base64, 
        photoshootImage.file.type, 
        photoshootOptions,
        (newResult) => {
            setPhotoshootResults(prev => [...prev, newResult]);
        },
        isThinkingMode
      );
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Failed to generate photoshoot. ${errorMessage}`);
      console.error(e);
    } finally {
      setIsGenerating(false);
    }
  };
  
  // -- Preview Handlers --
  const handleOpenEditorPreview = (data: GeneratedImageData) => {
    if (data.imageUrl) {
        setPreviewData({ imageUrl: data.imageUrl, title: `Result ${currentImageIndex + 1}/${generatedImages.length}` });
    }
  };
  const handleOpenPhotoshootPreview = (data: PhotoshootResultData) => setPreviewData({ imageUrl: data.imageUrl, title: data.title });
  const handleClosePreview = () => setPreviewData(null);

  // -- Photoshoot Regeneration Handlers --
  const handleOpenRegenerateModal = (index: number) => {
    setImageToRegenerate({ index, data: photoshootResults[index] });
    setIsRegenerateModalOpen(true);
  };

  const handleCloseRegenerateModal = () => {
    if (isSingleImageRegenerating) return; // Prevent closing while loading
    setIsRegenerateModalOpen(false);
    setImageToRegenerate(null);
  };

  const handleRegeneratePhotoshootImage = async (refinementPrompt: string) => {
    if (!imageToRegenerate || !refinementPrompt.trim()) {
        setError("Please provide a description for the regeneration.");
        return;
    }
    setIsSingleImageRegenerating(true);
    setError(null);
    try {
        const { data } = imageToRegenerate;
        const [header, base64Data] = data.imageUrl.split(',');
        if (!base64Data) {
            throw new Error("Invalid image URL for regeneration.");
        }
        const mimeType = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
        
        const newImageUrl = await regeneratePhotoshootImage(base64Data, mimeType, refinementPrompt);

        setPhotoshootResults(prevResults => {
            const newResults = [...prevResults];
            newResults[imageToRegenerate.index] = {
                ...newResults[imageToRegenerate.index],
                imageUrl: newImageUrl,
            };
            return newResults;
        });
        handleCloseRegenerateModal();
    } catch (e) {
        const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
        setError(`Failed to regenerate image. ${errorMessage}`);
        console.error(e);
    } finally {
        setIsSingleImageRegenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-base-100 flex flex-col">
      <Header mode={mode} onModeChange={handleModeChange} />
      <main className="flex-grow p-4 md:p-8">
        {mode === 'editor' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* -- Editor Column 1: Controls -- */}
            <div className="lg:col-span-3 bg-base-200 p-6 rounded-2xl shadow-lg flex flex-col gap-6 h-fit">
              <h2 className="text-2xl font-bold text-text-primary border-b-2 border-brand-primary pb-2">1. Upload Images</h2>
              <ImageUploader key={`product-uploader-${uploaderKey}`} label="Product Photo" onImageUpload={(file, base64) => setProductImage({ file, base64 })} id="product-uploader"/>
              <ImageUploader key={`style-uploader-${uploaderKey}`} label="Style Reference (Optional)" onImageUpload={(file, base64) => setStyleImage({ file, base64 })} id="style-uploader" onImageClear={() => setStyleImage(null)}/>
            </div>

            {/* -- Editor Main Content Area (Workspace & Result) -- */}
            <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-9 gap-8">
              <div className="md:col-span-5 bg-base-200 p-6 rounded-2xl shadow-lg flex flex-col gap-6">
                <div>
                  <h2 className="text-2xl font-bold text-text-primary border-b-2 border-brand-primary pb-2 mb-4">2. Customize Style</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <OptionSelector label="Aspect Ratio" id="aspectRatio" options={ASPECT_RATIOS} value={editingOptions.aspectRatio} onChange={handleEditingOptionsChange} />
                    <OptionSelector label="Lighting" id="lightingStyle" options={LIGHTING_STYLES} value={editingOptions.lightingStyle} onChange={handleEditingOptionsChange} />
                    <OptionSelector label="Perspective" id="cameraPerspective" options={CAMERA_PERSPECTIVES} value={editingOptions.cameraPerspective} onChange={handleEditingOptionsChange} />
                  </div>
                  <div className="mt-4">
                    <label htmlFor="user-prompt" className="block text-sm font-medium text-text-secondary mb-1">Your Keywords (Optional)</label>
                    <textarea id="user-prompt" rows={2} className="w-full bg-base-300 border border-gray-600 rounded-lg p-3 text-text-secondary focus:ring-2 focus:ring-brand-secondary focus:outline-none transition" value={userPrompt} onChange={(e) => setUserPrompt(e.target.value)} placeholder="e.g., on a marble surface, with a blurred forest background..."/>
                  </div>
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-text-primary border-b-2 border-brand-primary pb-2 mb-4 flex items-center gap-3">3. AI Prompt {isAnalyzing && <Spinner />}</h2>
                  <textarea className="w-full h-48 bg-base-300 border border-gray-600 rounded-lg p-3 text-text-secondary focus:ring-2 focus:ring-brand-secondary focus:outline-none transition" value={generatedPrompt} onChange={(e) => setGeneratedPrompt(e.target.value)} placeholder="The AI-generated prompt will appear here..." aria-readonly="true" readOnly/>
                </div>
                <button onClick={handleGenerateClick} disabled={!productImage || isGenerating || isAnalyzing} className="w-full bg-gradient-to-r from-brand-primary to-brand-secondary text-white font-bold py-3 px-6 rounded-lg text-lg hover:opacity-90 transition-opacity duration-300 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3">
                  {isGenerating ? <><Spinner /> Generating...</> : 'Generate Image'}
                </button>
                {error && <p className="text-red-400 text-center bg-red-900/50 p-3 rounded-lg">{error}</p>}
              </div>
              <div className="md:col-span-4 bg-base-200 p-6 rounded-2xl shadow-lg flex flex-col">
                <h2 className="text-2xl font-bold text-text-primary border-b-2 border-brand-primary pb-2 mb-4 w-full text-center">Result</h2>
                <ResultDisplay isLoading={isGenerating} imageData={currentImage} originalImage={productImage?.base64} refinementPrompt={refinementPrompt} setRefinementPrompt={setRefinementPrompt} onRefine={handleRefineClick} onEditClick={() => setIsEditorOpen(true)} onStartOver={handleEditorReset} currentIndex={currentImageIndex} totalImages={generatedImages.length} onNavigate={handleNavigate} onImageClick={handleOpenEditorPreview} />
              </div>
            </div>
          </div>
        )}

        {mode === 'photoshoot' && (
           <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-3">
                <PhotoshootWorkspace
                  onImageUpload={(file, base64) => setPhotoshootImage({file, base64})}
                  options={photoshootOptions}
                  onOptionChange={handlePhotoshootOptionsChange}
                  onGenerate={handleGeneratePhotoshoot}
                  isGenerating={isGenerating}
                  error={error}
                  uploaderKey={uploaderKey}
                  isThinkingMode={isThinkingMode}
                  onThinkingModeChange={setIsThinkingMode}
                />
              </div>
              <div className="lg:col-span-9">
                 <PhotoshootResult
                   isGenerating={isGenerating}
                   results={photoshootResults}
                   originalImage={photoshootImage?.base64}
                   onStartOver={handlePhotoshootReset}
                   onImageClick={handleOpenPhotoshootPreview}
                   onRegenerateClick={handleOpenRegenerateModal}
                   regeneratingIndex={isSingleImageRegenerating ? imageToRegenerate?.index ?? null : null}
                 />
              </div>
           </div>
        )}
      </main>

      {currentImage?.imageUrl && (
        <ImageEditorModal isOpen={isEditorOpen} onClose={() => setIsEditorOpen(false)} onApply={(maskData, prompt) => { handleRefineClick(maskData, prompt); setIsEditorOpen(false); }} imageUrl={currentImage.imageUrl} initialPrompt={refinementPrompt} isLoading={isGenerating} />
      )}

      {isRegenerateModalOpen && imageToRegenerate && (
          <RegenerateModal
              isOpen={isRegenerateModalOpen}
              onClose={handleCloseRegenerateModal}
              onRegenerate={handleRegeneratePhotoshootImage}
              imageData={imageToRegenerate.data}
              isRegenerating={isSingleImageRegenerating}
          />
      )}

      <ImagePreviewModal
          isOpen={!!previewData}
          onClose={handleClosePreview}
          imageData={previewData}
      />
    </div>
  );
}