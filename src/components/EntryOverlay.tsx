import React, { useEffect } from 'react';
import { useWorld } from '../store/worldStore';

export const EntryOverlay: React.FC = () => {
  const { entered, enteringTransition, enterWorld, skipIntroTransition } = useWorld();

  useEffect(() => {
    if (!enteringTransition) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        skipIntroTransition();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enteringTransition, skipIntroTransition]);

  if (entered && !enteringTransition) {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 z-30 flex flex-col items-center justify-center transition-opacity duration-1000 ${
        entered ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      style={{
        background: entered
          ? 'transparent'
          : 'radial-gradient(circle at 50% 45%, rgba(5,10,20,0.08) 0%, rgba(4,8,18,0.40) 100%)',
      }}
    >
      {!entered && (
        <div className="flex flex-col items-center text-center px-6 animate-gentle-in">
          <div className="w-8 h-[1px] bg-amberwarm/50 mb-6" />
          <h1 className="font-display text-6xl sm:text-7xl md:text-8xl font-normal tracking-[0.28em] text-[#f5efe6] drop-shadow-[0_4px_24px_rgba(0,0,0,0.7)] pl-[0.28em]">
            DECEMBER
          </h1>
          <p className="mt-4 text-xs sm:text-sm tracking-[0.38em] uppercase text-[#f5efe6]/75 font-light">
            A little world of Christmas
          </p>

          <button
            onClick={enterWorld}
            className="mt-12 px-8 py-3.5 rounded-full border border-[#ffd384]/45 bg-[#0a1324]/85 text-[11px] tracking-[0.32em] uppercase text-[#f5efe6] hover:border-[#ffd384]/85 hover:bg-[#13203b]/95 hover:shadow-[0_0_28px_rgba(255,211,132,0.22)] transition-all duration-300"
          >
            Enter the World
          </button>

          <p className="mt-5 text-[11px] text-[#f5efe6]/45 tracking-wider">
            Drag to look around · Scroll to zoom · Click objects to interact
          </p>
        </div>
      )}

      {enteringTransition && (
        <button
          onClick={skipIntroTransition}
          className="pointer-events-auto fixed bottom-8 right-8 px-4 py-1.5 rounded-full border border-[#f5efe6]/20 bg-[#081020]/85 text-[10px] tracking-[0.24em] uppercase text-[#f5efe6]/70 hover:text-[#f5efe6] transition"
        >
          Skip
        </button>
      )}
    </div>
  );
};
