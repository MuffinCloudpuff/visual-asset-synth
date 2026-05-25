import React, { useState, useEffect } from 'react';
import { CharacterImage, GenerationResult, LayoutType } from './types';
import GlassContainer from './components/GlassContainer';
import ImageUploader from './components/ImageUploader';
import ImageGrid from './components/ImageGrid';
import StitchedPreview from './components/StitchedPreview';
import ImagePreviewModal from './components/ImagePreviewModal';
import { fileToBase64, makeBackgroundTransparent, createStitchedImage } from './utils/imageUtils';
import { processAutoShieldImage, processImageCutoutAi, generateSheetAnalysis } from './services/aiService';

const App: React.FC = () => {
  const [images, setImages] = useState<CharacterImage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [layout, setLayout] = useState<LayoutType>(LayoutType.GRID);
  const [characterName, setCharacterName] = useState('');
  const [previewImage, setPreviewImage] = useState<CharacterImage | null>(null);
  const [isAiReviewEnabled, setIsAiReviewEnabled] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(true);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const handleImagesUploaded = (newImages: CharacterImage[]) => {
    setImages(prev => [...prev, ...newImages]);
  };

  const removeImage = (id: string) => {
    setImages(prev => prev.filter(img => img.id !== id));
    if (previewImage?.id === id) setPreviewImage(null);
  };

  const updateImage = (id: string, newUrl: string, newFile: File) => {
    setImages(prev => prev.map(img => img.id === id ? { ...img, url: newUrl, file: newFile } : img));
    if (previewImage?.id === id) {
      setPreviewImage(prev => prev ? { ...prev, url: newUrl, file: newFile } : null);
    }
  };

  const processAutoShield = async (id: string) => {
    const targetImg = images.find(img => img.id === id);
    if (!targetImg) return;

    setIsProcessing(id);
    try {
      const base64 = await fileToBase64(targetImg.file);
      const dataOnly = base64.split(',')[1];
      
      const rawResultBase64 = await processAutoShieldImage(dataOnly, targetImg.file.type);

      if (rawResultBase64) {
        const res = await fetch(rawResultBase64);
        const blob = await res.blob();
        const newFile = new File([blob], `precisionshield-${targetImg.label}.png`, { type: 'image/png' });
        updateImage(id, rawResultBase64, newFile);
      }
    } catch (error: any) {
      console.error("AI 避障失败:", error);
      alert(error.message || "AI 处理失败。");
    } finally {
      setIsProcessing(null);
    }
  };

  const processImageCutout = async (id: string, description: string) => {
    const targetImg = images.find(img => img.id === id);
    if (!targetImg) return;

    setIsProcessing(id);
    try {
      const base64 = await fileToBase64(targetImg.file);
      const dataOnly = base64.split(',')[1];
      
      const rawResultBase64 = await processImageCutoutAi(dataOnly, targetImg.file.type, description);

      if (rawResultBase64) {
        const transparentBase64 = await makeBackgroundTransparent(rawResultBase64);
        const res = await fetch(transparentBase64);
        const blob = await res.blob();
        const newFile = new File([blob], `compliant-cutout-${targetImg.label}.png`, { type: 'image/png' });
        updateImage(id, transparentBase64, newFile);
      }
    } catch (error: any) {
      console.error("智能抠图失败:", error);
      alert(error.message || "智能抠图提取失败。");
    } finally {
      setIsProcessing(null);
    }
  };

  const generateSheet = async () => {
    if (images.length === 0) return;
    setIsGenerating(true);

    try {
      const stitchedUrl = await createStitchedImage(images, layout);
      
      setResult({
        stitchedImageUrl: stitchedUrl,
        analysis: isAiReviewEnabled ? "" : null,
        isReviewEnabled: isAiReviewEnabled
      });

      window.scrollTo({ top: 0, behavior: 'smooth' });
      setIsGenerating(false);

      if (isAiReviewEnabled) {
        // Fetch AI analysis asynchronously
        try {
          const res = await fetch(stitchedUrl);
          const blob = await res.blob();
          const base64 = await fileToBase64(new File([blob], 'stitched.png', { type: 'image/png' }));
          
          const analysisResult = await generateSheetAnalysis(base64.split(',')[1], 'image/png');

          setResult(prev => {
            if (prev && prev.stitchedImageUrl === stitchedUrl) {
              return { 
                  ...prev, 
                  analysisRisk: analysisResult.riskLevel,
                  analysisPoints: analysisResult.points
              };
            }
            return prev;
          });
        } catch (err) {
          console.error("生成评价出错:", err);
          setResult(prev => {
            if (prev && prev.stitchedImageUrl === stitchedUrl) {
              return { 
                  ...prev, 
                  analysis: "未提取到 AI 评价，可能是网络中断或超时。",
                  analysisRisk: "LOW",
                  analysisPoints: []
              };
            }
            return prev;
          });
        }
      }

    } catch (error) {
      console.error("生成出错:", error);
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col p-4 md:p-8 gap-8 overflow-x-hidden selection:bg-indigo-500/30">
      
      {/* Floating Header */}
      <header className="sticky top-4 z-40 flex flex-col md:flex-row justify-between items-center gap-4 px-6 py-4 rounded-[24px] bg-black/[0.03] dark:bg-white/[0.03] backdrop-blur-xl border border-black dark:border-white/[0.08] shadow-lg animate-in fade-in slide-in-from-top duration-700">
        <div className="flex items-center gap-5 w-full md:w-auto">
          <div className="relative group">
            <div className="absolute inset-0 bg-indigo-500 blur-xl opacity-20 group-hover:opacity-40 transition-opacity duration-500"></div>
            <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-600/20 border border-black/10 dark:border-white/10 flex items-center justify-center backdrop-blur-md">
               <svg className="w-6 h-6 text-indigo-300 drop-shadow-[0_0_8px_rgba(165,180,252,0.5)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
               </svg>
            </div>
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-black dark:text-white tracking-tight drop-shadow-sm">角色织锦 <span className="text-black/20 dark:text-white/20 font-light">AI</span></h1>
            <p className="text-black/30 dark:text-white/30 text-[10px] font-medium tracking-[0.2em] uppercase">视觉资产合成</p>
          </div>
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="md:hidden w-10 h-10 rounded-full bg-white/10 dark:bg-white/5 border border-black/10 dark:border-white/10 flex items-center justify-center text-black/60 dark:text-white/60 hover:text-black hover:dark:text-white hover:bg-black/5 hover:dark:bg-white/10 transition-all active:scale-90 shadow-sm"
          >
            {isDarkMode ? (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>
        </div>
        <div className="flex gap-4 w-full md:w-auto items-center">
          <div className="relative group flex-1 md:w-80">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg className="w-4 h-4 text-black/30 dark:text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input 
              type="text" 
              placeholder="命名您的角色实体..."
              value={characterName}
              onChange={(e) => setCharacterName(e.target.value)}
              className="w-full bg-white/20 dark:bg-black/20 border border-black/10 dark:border-white/10 rounded-full py-3 pl-10 pr-6 text-sm text-black dark:text-white placeholder-black/20 dark:placeholder-white/20 focus:outline-none focus:bg-black/5 dark:bg-white/5 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20 transition-all shadow-inner"
            />
          </div>
          <button 
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="hidden md:flex w-12 h-12 rounded-full bg-white/10 dark:bg-white/5 border border-black/10 dark:border-white/10 items-center justify-center text-black/60 dark:text-white/60 hover:text-black hover:dark:text-white hover:bg-black/5 hover:dark:bg-white/10 transition-all active:scale-90 shadow-sm shrink-0"
            title={isDarkMode ? "切换到浅色模式" : "切换到深色模式"}
          >
            {isDarkMode ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            )}
          </button>
        </div>
      </header>

      <main className="flex flex-col lg:flex-row gap-6 shrink-0 min-h-[650px] max-w-[1920px] mx-auto w-full">
        {/* Left Panel: Input */}
        <div className="w-full lg:w-[400px] xl:w-[450px] flex flex-col gap-6 animate-in slide-in-from-left duration-700 delay-100">
          <GlassContainer className="p-8 flex flex-col gap-8 h-full">
            <div className="flex items-center justify-between border-b border-black/5 dark:border-white/5 pb-4">
              <h2 className="text-lg font-semibold text-black/90 dark:text-white/90 tracking-wide">输入源</h2>
              <div className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[9px] font-bold uppercase tracking-widest rounded-lg shadow-[0_0_10px_rgba(16,185,129,0.1)]">
                活跃
              </div>
            </div>
            
            <ImageUploader onUpload={handleImagesUploaded} />
            
            <div className="space-y-4">
              <label className="text-[10px] font-bold text-black/30 dark:text-white/30 uppercase tracking-[0.2em] ml-1">布局算法</label>
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setLayout(LayoutType.GRID)}
                  className={`group relative py-3 rounded-2xl text-xs font-semibold transition-all duration-300 ease-out border overflow-hidden active:scale-95 ${layout === LayoutType.GRID ? 'bg-black/10 dark:bg-white/10 border-black/20 dark:border-white/20 text-black dark:text-white shadow-lg' : 'bg-transparent border-black/5 dark:border-white/5 text-black/30 dark:text-white/30 hover:bg-black/5 dark:bg-white/5 hover:text-black/60 dark:text-white/60'}`}
                >
                  <div className={`absolute inset-0 bg-gradient-to-tr from-indigo-500/20 to-transparent opacity-0 transition-opacity ${layout === LayoutType.GRID ? 'opacity-100' : ''}`}></div>
                  <span className="relative z-10">智能网格</span>
                </button>
                <button 
                  onClick={() => setLayout(LayoutType.HORIZONTAL)}
                  className={`group relative py-3 rounded-2xl text-xs font-semibold transition-all duration-300 ease-out border overflow-hidden active:scale-95 ${layout === LayoutType.HORIZONTAL ? 'bg-black/10 dark:bg-white/10 border-black/20 dark:border-white/20 text-black dark:text-white shadow-lg' : 'bg-transparent border-black/5 dark:border-white/5 text-black/30 dark:text-white/30 hover:bg-black/5 dark:bg-white/5 hover:text-black/60 dark:text-white/60'}`}
                >
                  <div className={`absolute inset-0 bg-gradient-to-tr from-purple-500/20 to-transparent opacity-0 transition-opacity ${layout === LayoutType.HORIZONTAL ? 'opacity-100' : ''}`}></div>
                  <span className="relative z-10">流式排列</span>
                </button>
              </div>

              <div className="mt-4">
                <label className="text-[10px] font-bold text-black/30 dark:text-white/30 uppercase tracking-[0.2em] ml-1">扩展选项</label>
                <label className="cursor-pointer group relative flex items-center gap-3 p-4 mt-2 rounded-[20px] bg-white/20 dark:bg-black/20 border border-black/5 dark:border-white/5 hover:bg-black/5 dark:bg-white/5 hover:border-black/10 dark:border-white/10 transition-all duration-300">
                  <div className="relative flex items-center justify-center">
                    <input 
                      type="checkbox" 
                      className="peer sr-only"
                      checked={isAiReviewEnabled}
                      onChange={(e) => setIsAiReviewEnabled(e.target.checked)}
                    />
                    <div className="w-5 h-5 rounded border border-black/20 dark:border-white/20 bg-white/50 dark:bg-black/50 peer-checked:bg-indigo-500 peer-checked:border-indigo-400 transition-all flex items-center justify-center">
                      <svg className="w-3.5 h-3.5 text-black dark:text-white opacity-0 peer-checked:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  </div>
                  <div>
                    <span className="text-sm font-semibold text-black/80 dark:text-white/80 group-hover:text-black dark:text-white transition-colors">进行 AI 安全与合规评估</span>
                  </div>
                </label>
              </div>
            </div>
            
            <div className="mt-auto">
              <button 
                onClick={generateSheet}
                disabled={images.length === 0 || isGenerating}
                className="group relative w-full py-5 rounded-[20px] overflow-hidden transition-all duration-300 active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed shadow-2xl shadow-indigo-900/30"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 bg-[length:200%_auto] animate-[gradient_3s_linear_infinite]"></div>
                <div className="absolute inset-[1px] bg-white/20 dark:bg-black/20 rounded-[19px] backdrop-blur-sm group-hover:bg-transparent transition-colors duration-300"></div>
                <div className="relative flex items-center justify-center gap-3 text-black dark:text-white font-bold tracking-wider text-sm group-hover:scale-105 transition-transform">
                  {isGenerating ? (
                    <>
                      <svg className="animate-spin h-4 w-4 text-black dark:text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>处理中...</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <span>开始编织</span>
                    </>
                  )}
                </div>
              </button>
            </div>
          </GlassContainer>
        </div>

        {/* Right Panel: Preview */}
        <div className="flex-1 animate-in slide-in-from-right duration-700 delay-200">
          <GlassContainer className="h-full relative flex flex-col min-h-[600px] bg-white/20 dark:bg-black/20">
            {!result ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-12">
                <div className="relative w-32 h-32 mb-8">
                  <div className="absolute inset-0 bg-indigo-500/20 blur-2xl rounded-full animate-pulse"></div>
                  <div className="relative w-full h-full bg-black/5 dark:bg-white/5 rounded-full border border-black/5 dark:border-white/5 flex items-center justify-center backdrop-blur-md">
                    <svg className="w-12 h-12 text-black/20 dark:text-white/20" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                </div>
                <h3 className="text-2xl font-light text-black dark:text-white tracking-tight mb-2">画布空白</h3>
                <p className="text-black/30 dark:text-white/30 text-xs tracking-wider uppercase font-medium">等待视觉数据输入</p>
              </div>
            ) : (
              <StitchedPreview result={result} characterName={characterName} onReset={() => setResult(null)} />
            )}
          </GlassContainer>
        </div>
      </main>

      {/* Bottom Panel: Gallery */}
      <section className="animate-in slide-in-from-bottom duration-1000 delay-300 max-w-[1920px] mx-auto w-full pb-8">
        <GlassContainer className="p-8">
          <div className="flex items-center gap-4 mb-8">
            <div className="h-8 w-1 bg-gradient-to-b from-indigo-500 to-purple-500 rounded-full"></div>
            <div>
              <h3 className="text-xl font-bold text-black dark:text-white tracking-wide">资产库</h3>
              <p className="text-black/20 dark:text-white/20 text-[10px] uppercase tracking-[0.3em] font-bold mt-1">已管理实体</p>
            </div>
          </div>
          <ImageGrid images={images} onRemove={removeImage} onPreview={(img) => setPreviewImage(img)} />
        </GlassContainer>
      </section>

      {previewImage && (
        <ImagePreviewModal 
          image={previewImage} 
          isProcessing={isProcessing === previewImage.id}
          onClose={() => setPreviewImage(null)} 
          onRemove={() => removeImage(previewImage.id)}
          onCutout={(desc) => processImageCutout(previewImage.id, desc)}
          onAutoShield={() => processAutoShield(previewImage.id)}
          onUpdate={(url, file) => updateImage(previewImage.id, url, file)}
        />
      )}
    </div>
  );
};

export default App;