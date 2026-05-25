import React from 'react';
import { CharacterImage } from '../types';

interface Props {
  images: CharacterImage[];
  onRemove: (id: string) => void;
  onPreview: (image: CharacterImage) => void;
}

const ImageGrid: React.FC<Props> = ({ images, onRemove, onPreview }) => {
  if (images.length === 0) {
    return (
      <div className="h-32 flex items-center justify-center border border-dashed border-black/5 dark:border-white/5 rounded-[24px] bg-black/[0.01] dark:bg-white/[0.01]">
        <p className="text-[10px] text-black/20 dark:text-white/20 font-bold uppercase tracking-[0.3em]">暂无资产可视化</p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap gap-4">
      {images.map((img) => (
        <div 
          key={img.id} 
          className="group relative w-40 h-40 rounded-[24px] overflow-hidden border border-black/10 dark:border-white/10 bg-white/40 dark:bg-black/40 cursor-pointer transition-all duration-300 ease-out hover:scale-105 hover:shadow-[0_0_20px_rgba(255,255,255,0.1)] active:scale-95"
          onClick={() => onPreview(img)}
        >
          <img 
            src={img.url} 
            alt={img.label} 
            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-500" 
          />
          
          {/* Shine effect */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>

          {/* Remove Button */}
          <button 
            onClick={(e) => {
              e.stopPropagation();
              onRemove(img.id);
            }}
            className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/60 dark:bg-black/60 backdrop-blur-md text-black/40 dark:text-white/40 border border-black/10 dark:border-white/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500 hover:text-black dark:text-white hover:border-red-400 z-10"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300">
             <p className="text-[9px] text-black/90 dark:text-white/90 truncate font-medium">{img.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ImageGrid;