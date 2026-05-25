import React from 'react';

interface Props {
  children: React.ReactNode;
  className?: string;
}

const GlassContainer: React.FC<Props> = ({ children, className = '' }) => {
  return (
    <div className={`
      relative backdrop-blur-[60px] saturate-150 
      bg-white/[0.03] 
      border border-white/[0.08] 
      rounded-[32px] 
      shadow-2xl shadow-black/50 
      overflow-hidden
      before:absolute before:inset-0 before:bg-gradient-to-b before:from-white/[0.02] before:to-transparent before:pointer-events-none
      ${className}
    `}>
      {children}
    </div>
  );
};

export default GlassContainer;