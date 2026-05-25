import React, { useState, useRef, useEffect, useCallback } from 'react';
import { CharacterImage } from '../types';

interface Props {
  image: CharacterImage;
  isProcessing?: boolean;
  onClose: () => void;
  onRemove: () => void;
  onCutout: (description: string) => void;
  onAutoShield: () => void;
  onUpdate: (newUrl: string, newFile: File) => void;
}

const ImagePreviewModal: React.FC<Props> = ({ image, isProcessing, onClose, onRemove, onCutout, onAutoShield, onUpdate }) => {
  const [showCutoutPanel, setShowCutoutPanel] = useState(false);
  const [showShieldMode, setShowShieldMode] = useState(false);
  const [targetDesc, setTargetDesc] = useState('');
  const [brushSize, setBrushSize] = useState(40);
  const [isPickMode, setIsPickMode] = useState(false);
  const [currentColor, setCurrentColor] = useState<string>('#FFFFFF');
  const [transform, setTransform] = useState({ zoom: 1, x: 0, y: 0 });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isInside, setIsInside] = useState(false);
  
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const lastPanPos = useRef({ x: 0, y: 0 });
  
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [showConfirmClose, setShowConfirmClose] = useState(false);

  const handleClose = () => {
    if (showShieldMode && historyIndex > 0) {
      setShowConfirmClose(true);
    } else {
      onClose();
    }
  };

  useEffect(() => {
    if (showShieldMode && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const img = new Image();
      img.src = image.url;
      img.crossOrigin = "anonymous";
      img.onload = () => {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
        
        try {
          const initialData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          setHistory([initialData]);
          setHistoryIndex(0);
        } catch (e) {
          console.error("Context could not getImageData for history (CORS issue?)", e);
        }
      };
    }
  }, [showShieldMode, image.url]);

  const getCoordinates = useCallback((e: React.MouseEvent | React.TouchEvent | MouseEvent) => {
    if (!canvasRef.current) return { x: 0, y: 0, visualX: 0, visualY: 0 };
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as MouseEvent).clientX;
      clientY = (e as MouseEvent).clientY;
    }

    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    return {
      x: localX * scaleX,
      y: localY * scaleY,
      visualX: clientX,
      visualY: clientY
    };
  }, []);

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (showShieldMode) {
        e.preventDefault();
        
        if (e.altKey) {
          const dx = e.deltaX !== 0 ? e.deltaX : e.deltaY;
          setTransform(prev => ({
            ...prev,
            x: prev.x - dx
          }));
          return;
        }
        
        let zoomFactor = 1;
        if (e.ctrlKey) {
          zoomFactor = Math.exp(-e.deltaY * 0.01);
        } else {
          zoomFactor = Math.exp(-e.deltaY * 0.002);
        }
        
        setTransform(prev => {
          const newZoom = Math.min(Math.max(prev.zoom * zoomFactor, 0.1), 30);
          if (newZoom === prev.zoom) return prev;
          
          const scaleChange = newZoom / prev.zoom;
          let cursorX = 0;
          let cursorY = 0;
          
          if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            // Origin is the top-left of the container
            cursorX = e.clientX - rect.left;
            cursorY = e.clientY - rect.top;
          }
          
          return {
            zoom: newZoom,
            x: cursorX - (cursorX - prev.x) * scaleChange,
            y: cursorY - (cursorY - prev.y) * scaleChange,
          };
        });
      }
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('wheel', handleWheel, { passive: false });
    }
    return () => container?.removeEventListener('wheel', handleWheel);
  }, [showShieldMode]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!showShieldMode || !canvasRef.current) return;
    
    if ('button' in e && e.button !== 0) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e as any);

    if (isPickMode) {
      const pixel = ctx.getImageData(x, y, 1, 1).data;
      const hex = '#' + [pixel[0], pixel[1], pixel[2]].map(x => {
        const h = x.toString(16);
        return h.length === 1 ? '0' + h : h;
      }).join('').toUpperCase();
      setCurrentColor(hex);
      setIsPickMode(false);
      return;
    }

    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.1, y + 0.1);
    ctx.strokeStyle = currentColor;
    ctx.lineWidth = brushSize; 
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || isPickMode || !showShieldMode || !canvasRef.current) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoordinates(e as any);
    ctx.lineTo(x, y);
    ctx.strokeStyle = currentColor;
    ctx.lineWidth = brushSize; 
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        if (ctx) {
            ctx.beginPath();
            try {
                const currentData = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);
                setHistory(prev => {
                    let newHistory = prev;
                    if (historyIndex < prev.length - 1) {
                         newHistory = prev.slice(0, historyIndex + 1);
                    }
                    newHistory = [...newHistory, currentData];
                    
                    if (newHistory.length > 30) {
                        newHistory.shift();
                        setHistoryIndex(29);
                        return newHistory;
                    }
                    
                    setHistoryIndex(newHistory.length - 1);
                    return newHistory;
                });
            } catch (e) {
                console.error("Context could not getImageData for history", e);
            }
        }
    }
  };

  const handleUndo = () => {
      if (historyIndex > 0 && canvasRef.current) {
          const newIndex = historyIndex - 1;
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
              ctx.putImageData(history[newIndex], 0, 0);
              setHistoryIndex(newIndex);
          }
      }
  };

  const handleRedo = () => {
      if (historyIndex < history.length - 1 && canvasRef.current) {
          const newIndex = historyIndex + 1;
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
              ctx.putImageData(history[newIndex], 0, 0);
              setHistoryIndex(newIndex);
          }
      }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
      if (showShieldMode && (e.button === 1 || e.button === 2)) {
          setIsPanning(true);
          lastPanPos.current = { x: e.clientX, y: e.clientY };
      }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
      setMousePos({ x: e.clientX, y: e.clientY });

      if (isPanning) {
          const dx = e.clientX - lastPanPos.current.x;
          const dy = e.clientY - lastPanPos.current.y;
          setTransform(prev => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
          lastPanPos.current = { x: e.clientX, y: e.clientY };
      }
  };

  const handlePointerUpOrLeave = () => {
      setIsPanning(false);
  };

  const savePatch = () => {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const file = new File([blob], `shielded-${image.label}.png`, { type: 'image/png' });
        onUpdate(url, file);
        setShowShieldMode(false);
        setTransform({ zoom: 1, x: 0, y: 0 });
        setHistory([]);
        setHistoryIndex(-1);
      }
    }, 'image/png', 1.0);
  };

  const downloadCurrentImage = () => {
    const link = document.createElement('a');
    link.href = image.url;
    link.download = `processed-${image.label || 'image'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (targetDesc.trim()) {
      onCutout(targetDesc);
      setShowCutoutPanel(false);
    }
  };

  const visualBrushSize = canvasRef.current 
    ? brushSize * (canvasRef.current.getBoundingClientRect().width / canvasRef.current.width)
    : brushSize;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6 animate-in fade-in duration-500">
      {showConfirmClose && (
        <div className="absolute inset-0 z-[300] bg-white/80 dark:bg-black/80 backdrop-blur-sm flex items-center justify-center">
          <div className="bg-white dark:bg-[#121212] border border-black/10 dark:border-white/10 rounded-3xl p-6 max-w-sm w-full mx-4 shadow-2xl animate-in zoom-in-95 duration-200 pointer-events-auto">
            <h3 className="text-black dark:text-white text-lg font-bold mb-2">放弃更改?</h3>
            <p className="text-black/60 dark:text-white/60 text-sm mb-6">您在手动修补模式中有未保存的更改。确定要放弃这些更改吗？</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowConfirmClose(false)}
                className="flex-1 py-3 px-4 bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:bg-white/10 text-black dark:text-white rounded-xl transition-colors text-sm font-medium active:scale-95"
              >
                取消
              </button>
              <button 
                onClick={() => {
                  setShowConfirmClose(false);
                  onClose();
                }}
                className="flex-1 py-3 px-4 bg-red-500/20 hover:bg-red-500/40 text-red-400 rounded-xl transition-colors text-sm font-medium active:scale-95"
              >
                确定放弃
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deep Blur Background */}
      <div 
        className="absolute inset-0 bg-white/80 dark:bg-black/80 backdrop-blur-[100px]"
        onClick={handleClose}
      ></div>

      <div className="relative w-full h-full max-w-[90vw] max-h-[90vh] flex flex-col items-center pointer-events-none">
        
        {/* Top Floating Toolbar */}
        <div className="w-full flex items-center justify-between mb-8 pointer-events-auto animate-in slide-in-from-top duration-700">
          <div className="flex flex-col">
            <span className="text-[10px] text-black/40 dark:text-white/40 font-bold uppercase tracking-[0.4em]">资产预览</span>
            <h2 className="text-3xl text-black dark:text-white font-black tracking-tight drop-shadow-lg max-w-md truncate">{image.label}</h2>
          </div>

          <div className="flex items-center gap-3 bg-black/10 dark:bg-white/10 backdrop-blur-xl border border-black/10 dark:border-white/10 p-2 rounded-full shadow-2xl">
             <button 
                onClick={onAutoShield}
                disabled={isProcessing}
                className="group px-6 py-3 rounded-full bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500 hover:text-black dark:text-white border border-emerald-500/20 hover:border-emerald-500/50 transition-all duration-300 active:scale-95 disabled:opacity-30 disabled:active:scale-100"
             >
                <div className="flex items-center gap-2 text-xs font-bold tracking-wide">
                   <svg className={`w-4 h-4 ${isProcessing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                   </svg>
                   AI 审计
                </div>
             </button>

             <div className="w-px h-6 bg-black/10 dark:bg-white/10"></div>

             <button 
                onClick={() => { setShowShieldMode(!showShieldMode); setShowCutoutPanel(false); if (!showShieldMode) { setTransform({ zoom: 1, x: 0, y: 0 }); setHistory([]); setHistoryIndex(-1); } }}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 active:scale-90 ${showShieldMode ? 'bg-black dark:bg-white text-white dark:text-black shadow-[0_0_15px_rgba(255,255,255,0.4)]' : 'text-black/60 dark:text-white/60 hover:text-black dark:text-white hover:bg-black/10 dark:bg-white/10'}`}
             >
               <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
               </svg>
             </button>

             <button 
                onClick={() => { setShowCutoutPanel(!showCutoutPanel); setShowShieldMode(false); }}
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 active:scale-90 ${showCutoutPanel ? 'bg-indigo-500 text-black dark:text-white shadow-[0_0_15px_rgba(99,102,241,0.4)]' : 'text-black/60 dark:text-white/60 hover:text-black dark:text-white hover:bg-black/10 dark:bg-white/10'}`}
             >
               <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z" />
               </svg>
             </button>

             <div className="w-px h-6 bg-black/10 dark:bg-white/10"></div>

             <button onClick={downloadCurrentImage} className="w-10 h-10 rounded-full flex items-center justify-center text-black/60 dark:text-white/60 hover:text-black dark:text-white hover:bg-black/10 dark:bg-white/10 transition-all active:scale-90">
               <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
               </svg>
             </button>

             <button onClick={handleClose} className="w-10 h-10 rounded-full flex items-center justify-center text-black/60 dark:text-white/60 hover:text-red-400 hover:bg-red-500/10 transition-all active:scale-90">
               <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
               </svg>
             </button>
          </div>
        </div>

        {/* Main Canvas & Side Panels */}
        <div className="flex-1 w-full flex gap-6 overflow-hidden pointer-events-auto">
          {/* Canvas Wrapper */}
          <div 
            ref={containerRef}
            className="relative flex-1 bg-white/40 dark:bg-black/40 border border-black/10 dark:border-white/10 rounded-[32px] overflow-hidden shadow-2xl flex items-center justify-center select-none"
            onMouseEnter={() => setIsInside(true)}
            onMouseLeave={() => { setIsInside(false); setIsDrawing(false); handlePointerUpOrLeave(); }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrLeave}
            onContextMenu={e => e.preventDefault()}
          >
            {/* Checkerboard for Transparency */}
            <div className="absolute inset-0 z-0 opacity-20" style={{ backgroundImage: 'linear-gradient(45deg, #1a1a1a 25%, transparent 25%), linear-gradient(-45deg, #1a1a1a 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1a1a1a 75%), linear-gradient(-45deg, transparent 75%, #1a1a1a 75%)', backgroundSize: '20px 20px', backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px' }}></div>
            
            <div className="relative z-10 w-full h-full overflow-hidden rounded-[32px]">
              {showShieldMode ? (
                  <div 
                    className="absolute inset-0 origin-top-left transform-gpu"
                    style={{ transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.zoom})` }}
                  >
                    <div className="w-full h-full flex items-center justify-center p-4 md:p-8">
                        <canvas 
                          ref={canvasRef}
                          onMouseDown={startDrawing}
                          onMouseMove={draw}
                          onMouseUp={stopDrawing}
                          onTouchStart={startDrawing}
                          onTouchMove={draw}
                          onTouchEnd={stopDrawing}
                          className="max-w-full max-h-full cursor-none drop-shadow-2xl"
                        />
                    </div>
                  </div>
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 md:p-8">
                      <img 
                        src={image.url} 
                        alt={image.label} 
                        className={`max-w-full max-h-full object-contain transition-all duration-700 ${isProcessing ? 'blur-2xl scale-95 opacity-50' : 'drop-shadow-2xl'}`}
                      />
                  </div>
                )}
            </div>

            {/* Custom Brush Cursor */}
            {showShieldMode && isInside && !isPanning && (
              <div 
                className="fixed pointer-events-none z-[200] rounded-full"
                style={{ 
                  left: mousePos.x, 
                  top: mousePos.y, 
                  width: `${visualBrushSize}px`, 
                  height: `${visualBrushSize}px`,
                  transform: 'translate(-50%, -50%)',
                  boxShadow: '0 0 0 1px white, inset 0 0 0 1px black',
                  backgroundColor: 'rgba(255, 255, 255, 0.1)',
                }}
              >
                  {isPickMode && (
                      <div className="absolute inset-0 m-auto w-1 h-1 bg-white rounded-full shadow-[0_0_0_1px_black]"></div>
                  )}
              </div>
            )}

            {isProcessing && (
              <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/60 dark:bg-black/60 backdrop-blur-sm">
                <div className="w-16 h-16 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mb-4"></div>
                <p className="text-black dark:text-white font-bold tracking-[0.2em] animate-pulse">处理中</p>
              </div>
            )}
          </div>

          {/* Floating Panels */}
          {(showShieldMode || showCutoutPanel) && (
            <div className="w-80 shrink-0 flex flex-col gap-4 animate-in slide-in-from-right duration-500">
               {showShieldMode && (
                 <div className="bg-white/60 dark:bg-black/60 backdrop-blur-xl border border-black/10 dark:border-white/10 rounded-[32px] p-6 flex flex-col h-full shadow-2xl">
                    <div className="mb-6">
                      <h4 className="text-black dark:text-white font-bold text-sm uppercase tracking-wide">手动修补</h4>
                      <p className="text-black/30 dark:text-white/30 text-[10px] mt-1">精确像素修改 • 鼠标中/右键平移画面</p>
                    </div>
                    
                    <div className="flex gap-2 mb-6">
                        <button 
                            onClick={handleUndo} 
                            disabled={historyIndex <= 0}
                            className={`flex-1 py-2 rounded-xl text-xs font-medium flex items-center justify-center gap-1 transition-all ${historyIndex <= 0 ? 'bg-black/5 dark:bg-white/5 text-black/20 dark:text-white/20 cursor-not-allowed' : 'bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:bg-white/20 text-black dark:text-white'}`}
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
                            撤销
                        </button>
                        <button 
                            onClick={handleRedo}
                            disabled={historyIndex >= history.length - 1} 
                            className={`flex-1 py-2 rounded-xl text-xs font-medium flex items-center justify-center gap-1 transition-all ${historyIndex >= history.length - 1 ? 'bg-black/5 dark:bg-white/5 text-black/20 dark:text-white/20 cursor-not-allowed' : 'bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:bg-white/20 text-black dark:text-white'}`}
                        >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 10h-10a8 8 0 00-8 8v2M21 10l-6 6m6-6l-6-6" /></svg>
                            重做
                        </button>
                    </div>

                    <div className="space-y-8">
                       <div className="space-y-3">
                          <label className="text-[10px] text-black/50 dark:text-white/50 font-bold uppercase">墨水颜色</label>
                          <div className="flex gap-2">
                             <button onClick={() => {setCurrentColor('#FFFFFF'); setIsPickMode(false);}} className={`flex-1 h-12 rounded-xl bg-black dark:bg-white border-2 transition-transform active:scale-95 ${currentColor === '#FFFFFF' && !isPickMode ? 'border-emerald-500 scale-105' : 'border-transparent'}`}></button>
                             <button onClick={() => {setCurrentColor('#000000'); setIsPickMode(false);}} className={`flex-1 h-12 rounded-xl bg-white dark:bg-black border-2 border-black/10 dark:border-white/10 transition-transform active:scale-95 ${currentColor === '#000000' && !isPickMode ? 'border-emerald-500 scale-105' : ''}`}></button>
                             <button onClick={() => setIsPickMode(!isPickMode)} className={`flex-1 h-12 rounded-xl bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 flex flex-col items-center justify-center transition-all active:scale-95 relative ${isPickMode ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'text-black/40 dark:text-white/40'} ${currentColor !== '#FFFFFF' && currentColor !== '#000000' && !isPickMode ? 'border-emerald-500' : ''}`}>
                               {!isPickMode && currentColor !== '#FFFFFF' && currentColor !== '#000000' ? (
                                  <>
                                    <div className="w-5 h-5 rounded-full border border-black/20 dark:border-white/20 mb-1" style={{ backgroundColor: currentColor }}></div>
                                    <span className="text-[8px] font-mono text-black/70 dark:text-white/70 absolute bottom-1">{currentColor}</span>
                                  </>
                               ) : (
                                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                                  </svg>
                               )}
                             </button>
                          </div>
                          {(currentColor !== '#FFFFFF' && currentColor !== '#000000' && !isPickMode) && (
                             <div className="flex items-center justify-between px-3 py-2 bg-black/5 dark:bg-white/5 rounded-xl border border-black/10 dark:border-white/10">
                                <span className="text-[10px] text-black/50 dark:text-white/50 uppercase">当前拾取颜色</span>
                                <span className="text-xs text-black dark:text-white font-mono">{currentColor}</span>
                             </div>
                          )}
                       </div>

                       <div className="space-y-3">
                          <div className="flex justify-between">
                            <label className="text-[10px] text-black/50 dark:text-white/50 font-bold uppercase">笔刷半径</label>
                            <span className="text-[10px] text-black dark:text-white font-mono">{brushSize}px</span>
                          </div>
                          <input 
                            type="range" 
                            min="5" 
                            max="200" 
                            value={brushSize} 
                            onChange={(e) => setBrushSize(parseInt(e.target.value))}
                            className="w-full h-2 bg-black/10 dark:bg-white/10 rounded-full appearance-none cursor-pointer accent-white"
                          />
                       </div>
                    </div>

                    <div className="mt-auto pt-6 space-y-3">
                       <button onClick={savePatch} className="w-full py-4 bg-black dark:bg-white text-white dark:text-black font-bold rounded-2xl shadow-lg hover:scale-[1.02] active:scale-95 transition-all text-xs tracking-wide">应用更改</button>
                       <button onClick={() => { setShowShieldMode(false); setIsPickMode(false); setTransform({ zoom: 1, x: 0, y: 0 }); setHistory([]); setHistoryIndex(-1); }} className="w-full py-4 bg-transparent border border-black/10 dark:border-white/10 text-black/50 dark:text-white/50 font-bold rounded-2xl hover:bg-black/5 dark:bg-white/5 active:scale-95 transition-all text-xs tracking-wide">放弃</button>
                    </div>
                 </div>
               )}

               {showCutoutPanel && (
                 <div className="bg-white/60 dark:bg-black/60 backdrop-blur-xl border border-black/10 dark:border-white/10 rounded-[32px] p-6 flex flex-col h-full shadow-2xl">
                    <div className="mb-6">
                      <h4 className="text-black dark:text-white font-bold text-sm uppercase tracking-wide">智能隔离</h4>
                      <p className="text-black/30 dark:text-white/30 text-[10px] mt-1">语义提取引擎</p>
                    </div>
                    
                    <form onSubmit={handleSubmit} className="flex flex-col flex-1">
                      <textarea 
                        autoFocus
                        placeholder="描述要提取的主体..."
                        value={targetDesc}
                        onChange={(e) => setTargetDesc(e.target.value)}
                        className="w-full h-40 bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-2xl p-4 text-black dark:text-white text-sm focus:outline-none focus:bg-black/10 dark:bg-white/10 focus:border-indigo-500/50 transition-all resize-none mb-4 placeholder-black/20 dark:placeholder-white/20"
                      />
                      <div className="mt-auto space-y-3">
                        <button type="submit" className="w-full py-4 bg-indigo-600 text-black dark:text-white font-bold rounded-2xl shadow-lg shadow-indigo-900/40 hover:bg-indigo-500 active:scale-95 transition-all text-xs tracking-wide">执行提取</button>
                        <button type="button" onClick={() => setShowCutoutPanel(false)} className="w-full py-4 bg-transparent border border-black/10 dark:border-white/10 text-black/50 dark:text-white/50 font-bold rounded-2xl hover:bg-black/5 dark:bg-white/5 active:scale-95 transition-all text-xs tracking-wide">取消</button>
                      </div>
                    </form>
                 </div>
               )}
            </div>
          )}
        </div>
      </div>
      <style>{`
        input[type=range]::-webkit-slider-thumb {
          -webkit-appearance: none;
          height: 18px;
          width: 18px;
          border-radius: 50%;
          background: white;
          cursor: pointer;
          box-shadow: 0 0 10px rgba(0,0,0,0.5);
          margin-top: -8px; /* Correct thumb alignment */
        }
        input[type=range]::-webkit-slider-runnable-track {
           height: 2px;
           background: rgba(255,255,255,0.2);
        }
      `}</style>
    </div>
  );
};

export default ImagePreviewModal;