import React from 'react';

interface HeaderProps {
    mode: 'editor' | 'photoshoot';
    onModeChange: (mode: 'editor' | 'photoshoot') => void;
}

const CameraIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-brand-secondary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
);

export const Header: React.FC<HeaderProps> = ({ mode, onModeChange }) => {
    const getButtonClass = (buttonMode: 'editor' | 'photoshoot') => {
        const baseClass = "px-4 py-2 rounded-md text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-base-200 focus:ring-brand-primary";
        if (mode === buttonMode) {
            return `${baseClass} bg-brand-primary text-white`;
        }
        return `${baseClass} text-text-secondary hover:bg-base-300 hover:text-text-primary`;
    };

    return (
        <header className="bg-base-200 shadow-md p-4">
            <div className="container mx-auto flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <CameraIcon />
                    <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-brand-primary to-brand-secondary">
                        AI Photo Studio
                    </h1>
                </div>
                <div className="flex items-center gap-2 bg-base-100 p-1 rounded-lg">
                    <button onClick={() => onModeChange('editor')} className={getButtonClass('editor')}>
                        Studio Editor
                    </button>
                    <button onClick={() => onModeChange('photoshoot')} className={getButtonClass('photoshoot')}>
                        Product Photoshoot
                    </button>
                </div>
            </div>
        </header>
    );
};
