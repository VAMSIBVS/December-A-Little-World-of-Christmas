import React, { useEffect, useRef, useState } from 'react';
import { useWorld } from '../store/worldStore';

export const JustStayHereOverlay: React.FC = () => {
  const { entered, justStayHere, exitJustStayHere } = useWorld();
  const [openingVisible, setOpeningVisible] = useState(false);
  const [exitVisible, setExitVisible] = useState(false);
  const exitTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!entered || !justStayHere) {
      setOpeningVisible(false);
      setExitVisible(false);
      return;
    }

    setOpeningVisible(true);
    setExitVisible(true);

    const introTimer = window.setTimeout(() => {
      setOpeningVisible(false);
    }, 4200);

    if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    exitTimerRef.current = window.setTimeout(() => {
      setExitVisible(false);
    }, 3200);

    const revealExit = () => {
      setExitVisible(true);
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = window.setTimeout(() => {
        setExitVisible(false);
      }, 3200);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        exitJustStayHere();
      }
    };

    window.addEventListener('pointermove', revealExit, { passive: true });
    window.addEventListener('touchstart', revealExit, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(introTimer);
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      window.removeEventListener('pointermove', revealExit);
      window.removeEventListener('touchstart', revealExit);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [entered, justStayHere, exitJustStayHere]);

  if (!entered || !justStayHere) return null;

  return (
    <div id="just-stay-here-overlay" className="pointer-events-none fixed inset-0 z-20">
      {/* Gentle opening whisper that dissolves completely into winter silence */}
      <div
        className={`fixed inset-x-0 bottom-16 flex justify-center transition-opacity duration-1000 ${
          openingVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <p className="font-display italic text-lg sm:text-xl tracking-wide text-[#f5efe6]/78 drop-shadow-[0_2px_16px_rgba(0,0,0,0.85)]">
          Just stay here for a while…
        </p>
      </div>

      {/* Subtle Esc pill that appears softly on pointer movement and fades back out */}
      <div
        className={`fixed bottom-6 right-6 transition-opacity duration-700 ${
          exitVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <button
          id="just-stay-here-exit"
          onClick={exitJustStayHere}
          className="px-4 py-1.5 rounded-full bg-[#070e1c]/78 border border-[#f5efe6]/18 text-[10px] tracking-[0.22em] uppercase text-[#f5efe6]/72 hover:text-[#ffd384] hover:border-[#ffd384]/45 transition"
          style={{
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          Exit · Esc
        </button>
      </div>
    </div>
  );
};
