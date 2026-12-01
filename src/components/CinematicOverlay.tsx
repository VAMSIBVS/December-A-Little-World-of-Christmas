import React, { useEffect, useState } from 'react';
import { useWorld } from '../store/worldStore';

export const CinematicOverlay: React.FC = () => {
  const { isCinematic } = useWorld();
  const [showWhisper, setShowWhisper] = useState(false);

  useEffect(() => {
    if (!isCinematic) {
      setShowWhisper(false);
      return;
    }
    setShowWhisper(true);
    const hideTimer = window.setTimeout(() => {
      setShowWhisper(false);
    }, 5200);
    return () => window.clearTimeout(hideTimer);
  }, [isCinematic]);

  if (!isCinematic) return null;

  return (
    <div
      className={`pointer-events-none fixed bottom-8 left-1/2 -translate-x-1/2 z-20 transition-opacity duration-1000 ${
        showWhisper ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <p className="px-4 py-1.5 rounded-full bg-[#060c1a]/75 border border-[#ffd384]/20 font-display italic text-sm sm:text-base tracking-wide text-[#f5efe6]/85 shadow-[0_10px_30px_rgba(0,0,0,0.45)]">
        Taking a quiet moment in December…
      </p>
    </div>
  );
};
