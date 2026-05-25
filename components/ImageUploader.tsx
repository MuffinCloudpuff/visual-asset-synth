import React, { useRef, useState } from 'react';
import { CharacterImage } from '../types';

interface Props {
  onUpload: (images: CharacterImage[]) => void;
}

const ImageUploader: React.FC<Props> = ({ onUpload }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const processFiles = (files: File[]) => {
    const newImages: CharacterImage[] = files
      .filter(file => file.type.startsWith('image/'))
      .map(file => ({
        id: Math.random().toString(36).substr(2, 9),
        url: URL.createObjectURL(file),
        label: file.name,
        file: file
      }));
    
    if (newImages.length > 0) {
      onUpload(newImages);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    processFiles(Array.from(e.target.files));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  return (
    <div 
      onClick={() => fileInputRef.current?.click()}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        group relative cursor-pointer 
        border border-dashed rounded-[24px] 
        p-8 text-center transition-all duration-500 ease-out 
        flex flex-col items-center justify-center overflow-hidden
        min-h-[200px]
        ${isDragging 
          ? 'bg-indigo-500/10 border-indigo-500/50 shadow-[0_0_30px_rgba(99,102,241,0.2)] scale-[0.98]' 
          : 'bg-black/[0.02] dark:bg-white/[0.02] border-black/10 dark:border-white/10 hover:bg-black/[0.05] dark:bg-white/[0.05] hover:border-black/20 dark:border-white/20'
        }
      `}
    >
      <input 
        type="file" 
        multiple 
        accept="image/*" 
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />
      
      {/* Background Pulse Effect */}
      <div className={`absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 transition-opacity duration-500 ${isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}></div>

      {/* Icon Container */}
      <div className={`
        relative z-10 w-16 h-16 rounded-full flex items-center justify-center mb-6 transition-all duration-500
        border border-black/5 dark:border-white/5
        ${isDragging 
          ? 'bg-indigo-500 text-black dark:text-white scale-110 shadow-lg shadow-indigo-500/40 rotate-12' 
          : 'bg-black/5 dark:bg-white/5 text-black/40 dark:text-white/40 group-hover:scale-105 group-hover:bg-black/10 dark:bg-white/10 group-hover:text-black dark:text-white'
        }
      `}>
        {isDragging ? (
          <svg className="w-8 h-8 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
          </svg>
        ) : (
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        )}
      </div>

      <div className="relative z-10 space-y-2">
        <p className={`font-medium text-base tracking-wide transition-colors duration-300 ${isDragging ? 'text-indigo-300' : 'text-black/70 dark:text-white/70'}`}>
          {isDragging ? '松开以导入' : '添加角色视角'}
        </p>
        <p className="text-black/30 dark:text-white/30 text-[10px] uppercase tracking-[0.2em] font-bold">
          拖放或点击上传
        </p>
      </div>
    </div>
  );
};

export default ImageUploader;