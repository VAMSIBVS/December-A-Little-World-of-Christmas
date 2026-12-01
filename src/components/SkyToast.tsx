import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ambientEventManager, type SkyEventSnapshot } from '../events/ambientEventManager';
import { useWorld } from '../store/worldStore';

export const SkyToast: React.FC = () => {
  const { entered, sceneMode, activePanel, cozyFireplaceMode, setActivePanel, setSelectedWishId } =
    useWorld();
  const [snap, setSnap] = useState<SkyEventSnapshot>(() => ambientEventManager.getSnapshot());

  useEffect(() => {
    return ambientEventManager.subscribe(setSnap);
  }, []);

  if (
    !entered ||
    sceneMode !== 'exterior' ||
    cozyFireplaceMode ||
    activePanel === 'wish' ||
    snap.activeEvent !== 'shootingStar'
  ) {
    return null;
  }

  return (
    <div className="fixed top-20 left-1/2 -translate-x-1/2 z-20 animate-gentle-in">
      <button
        onClick={() => {
          setSelectedWishId(null);
          setActivePanel('wish');
        }}
        className="px-4 py-2 rounded-full bg-[#070e1c]/88 border border-[#ffd384]/40 text-xs text-[#f5efe6] shadow-[0_8px_28px_rgba(0,0,0,0.55)] hover:border-[#ffd384]/75 hover:bg-[#111d36]/95 transition flex items-center gap-2.5"
      >
        <Sparkles className="w-3.5 h-3.5 text-[#ffd384]" />
        <span className="tracking-wide">A shooting star is passing...</span>
        <span className="font-display italic text-sm text-[#ffd384]">Make a wish</span>
      </button>
    </div>
  );
};
