import React, { useState } from 'react';
import { GenerationResult } from '../types';

interface Props {
  result: GenerationResult;
  characterName: string;
  onReset: () => void;
}

const StitchedPreview: React.FC<Props> = ({ result, characterName, onReset }) => {
  const [zoom, setZoom] = useState(false);

  const downloadImage = () => {
    const link = document.createElement('a');
    link.download = `${characterName || '角色'}-ultra-hd-sheet.png`;
    link.href = result.stitchedImageUrl;
    link.click();
  };

  return (
    <div className="flex flex-col h-full overflow-hidden animate-in fade-in zoom-in duration-700">
      {/* Top Bar - Frosted Glass HUD */}
      <div className="flex justify-between items-center px-8 py-5 border-b border-black/5 dark:border-white/5 bg-black/[0.02] dark:bg-white/[0.02] backdrop-blur-xl z-10">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-bold text-black dark:text-white tracking-tight">超高分辨率输出</h2>
          <div className="flex items-center gap-2">
             <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
             <p className="text-[10px] text-emerald-400/80 font-bold uppercase tracking-[0.2em]">渲染完成</p>
          </div>
        </div>
        
        <div className="flex gap-3">
          <button 
            onClick={() => setZoom(!zoom)}
            className={`
              px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all duration-300 border
              ${zoom 
                ? 'bg-black/10 dark:bg-white/10 border-black/20 dark:border-white/20 text-black dark:text-white shadow-lg shadow-white/5' 
                : 'bg-transparent border-black/5 dark:border-white/5 text-black/40 dark:text-white/40 hover:bg-black/5 dark:bg-white/5 hover:text-black dark:text-white'
              }
            `}
          >
            {zoom ? '适应视图' : '1:1 原图'}
          </button>
          
          <button 
            onClick={downloadImage}
            className="px-6 py-2 rounded-xl bg-black dark:bg-white text-white dark:text-black font-bold text-xs tracking-wide shadow-[0_0_20px_rgba(255,255,255,0.3)] hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            导出 4K
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto p-8 custom-scrollbar relative">
        <div className="max-w-5xl mx-auto space-y-12">
          
          {/* Image Canvas Container */}
          <div className={`
            relative rounded-[24px] overflow-hidden transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]
            border border-black/10 dark:border-white/10 bg-[#050505] shadow-2xl
            group
            ${zoom ? 'w-fit' : 'w-full'}
          `}>
             {/* Subtle Grid Pattern Overlay */}
            <div className="absolute inset-0 opacity-[0.05] pointer-events-none z-10" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
            
            <img 
              src={result.stitchedImageUrl} 
              alt="Stitched Sheet" 
              className={`block relative z-0 ${zoom ? 'max-w-none' : 'w-full h-auto'}`} 
            />
            
            <div className="absolute bottom-4 left-4 z-20 px-4 py-2 bg-white/60 dark:bg-black/60 backdrop-blur-md border border-black/10 dark:border-white/10 rounded-full flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-500">
               <span className="text-[10px] text-black/70 dark:text-white/70 font-mono">ID: {Math.random().toString(36).substr(2, 6).toUpperCase()}</span>
            </div>
          </div>

          {/* AI Analysis Card */}
          {result.isReviewEnabled !== false && (
            <div className="relative animate-in slide-in-from-bottom-8 duration-700 delay-200">
              <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 blur-xl opacity-50"></div>
              <div className="relative p-8 rounded-[32px] bg-black/[0.02] dark:bg-white/[0.02] border border-black/10 dark:border-white/10 backdrop-blur-md overflow-hidden">
                
                <div className="flex items-center gap-4 mb-6">
                <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                  <svg className="w-5 h-5 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-black dark:text-white font-bold text-lg tracking-tight">一致性审计日志</h3>
                
                {!result.analysisPoints && !result.analysis && (
                  <div className="ml-auto px-3 py-1 rounded-full bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse"></span>
                    <span className="text-[10px] text-black/50 dark:text-white/50 uppercase tracking-widest font-bold">AI 评估中...</span>
                  </div>
                )}
                {result.analysisRisk && (
                    <div className={`ml-auto px-4 py-1.5 rounded-full border flex items-center gap-2
                      ${result.analysisRisk === 'HIGH' ? 'bg-red-500/10 border-red-500/30' : 
                        result.analysisRisk === 'MEDIUM' ? 'bg-yellow-500/10 border-yellow-500/30' : 
                        'bg-emerald-500/10 border-emerald-500/30'}
                    `}>
                        <span className={`w-2 h-2 rounded-full ${
                             result.analysisRisk === 'HIGH' ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]' : 
                             result.analysisRisk === 'MEDIUM' ? 'bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.8)]' : 
                             'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.8)]'
                        }`}></span>
                        <span className={`text-[10px] uppercase font-bold tracking-widest ${
                             result.analysisRisk === 'HIGH' ? 'text-red-400' : 
                             result.analysisRisk === 'MEDIUM' ? 'text-yellow-400' : 
                             'text-emerald-400'
                        }`}>
                            {result.analysisRisk === 'HIGH' ? '高风险' : result.analysisRisk === 'MEDIUM' ? '中风险' : '低风险 (合规)'}
                        </span>
                    </div>
                )}
              </div>

              <div className="prose prose-invert max-w-none">
                {result.analysisPoints && result.analysisPoints.length > 0 ? (
                    <ul className="space-y-3">
                        {result.analysisPoints.map((point, i) => (
                            <li key={i} className="flex items-start gap-3 text-black/70 dark:text-white/70 text-sm font-light">
                                <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                                     result.analysisRisk === 'HIGH' ? 'bg-red-400' : 
                                     result.analysisRisk === 'MEDIUM' ? 'bg-yellow-400' : 
                                     'bg-emerald-400'
                                }`}></span>
                                <span className="leading-relaxed">{point}</span>
                            </li>
                        ))}
                    </ul>
                ) : result.analysisPoints && result.analysisPoints.length === 0 && result.analysisRisk === 'LOW' ? (
                     <div className="flex items-center gap-3 text-emerald-400/80 text-sm font-light">
                        <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span>未检测到任何风险点。内容可安全使用。</span>
                     </div>
                ) : result.analysis ? (
                  <p className="text-black/70 dark:text-white/70 leading-relaxed font-light text-sm tracking-wide flex-wrap whitespace-pre-wrap">
                    {result.analysis}
                  </p>
                ) : (
                  <div className="space-y-4">
                    <div className="h-4 bg-black/5 dark:bg-white/5 rounded-full w-full animate-pulse"></div>
                    <div className="h-4 bg-black/5 dark:bg-white/5 rounded-full w-[90%] animate-pulse"></div>
                    <div className="h-4 bg-black/5 dark:bg-white/5 rounded-full w-[95%] animate-pulse"></div>
                    <div className="h-4 bg-black/5 dark:bg-white/5 rounded-full w-[80%] animate-pulse"></div>
                  </div>
                )}
              </div>
              
              <div className="mt-8 flex justify-end">
                <button 
                  onClick={onReset}
                  className="text-[10px] text-black/30 dark:text-white/30 hover:text-black dark:text-white uppercase tracking-[0.2em] font-bold transition-colors"
                >
                  重置流程
                </button>
              </div>
            </div>
          </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StitchedPreview;