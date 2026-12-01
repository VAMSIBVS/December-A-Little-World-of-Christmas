import React from 'react';
import { useHoverTarget, useWorld } from '../store/worldStore';

export const HoverLabel: React.FC = () => {
  const { entered, cozyFireplaceMode, isCinematic, justStayHere, activeDiscovery } = useWorld();
  const hoverTarget = useHoverTarget();

  if (!entered || !hoverTarget || cozyFireplaceMode || isCinematic || justStayHere || activeDiscovery !== null) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed bottom-24 left-1/2 -translate-x-1/2 z-20 animate-gentle-in">
      <div className="px-5 py-2 rounded-full bg-[#070e1c]/90 border border-[#ffd384]/35 shadow-[0_8px_32px_rgba(0,0,0,0.55)] flex items-center gap-3">
        <span className="w-1.5 h-1.5 rounded-full bg-[#ffd384] shadow-[0_0_8px_#ffd384]" />
        <span className="text-[11px] tracking-[0.22em] uppercase text-[#f5efe6] font-medium">
          {hoverTarget.title}
        </span>
        <span className="text-xs italic font-display text-[#ffd384]/90">
          {hoverTarget.subtitle}
        </span>
      </div>
    </div>
  );
};
