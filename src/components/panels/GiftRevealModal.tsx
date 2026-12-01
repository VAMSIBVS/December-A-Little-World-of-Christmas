import React, { useState } from 'react';
import { Gift, RotateCcw, Sparkles } from 'lucide-react';
import { useWorld } from '../../store/worldStore';
import { PanelShell } from './PanelShell';

export const GiftRevealModal: React.FC = () => {
  const {
    activeGifts,
    activeGiftId,
    discoveredGifts,
    activeVisualEffect,
    setActiveVisualEffect,
    resetGifts,
  } = useWorld();
  const [confirmReset, setConfirmReset] = useState(false);

  const gift = activeGifts.find((g) => g.id === activeGiftId);
  if (!gift) return null;

  const isEffectActive = gift.effect && activeVisualEffect === gift.effect;
  const allFound = activeGifts.length > 0 && discoveredGifts.length >= activeGifts.length;

  return (
    <PanelShell
      title={allFound ? `The Fifth Gift · ${gift.title}` : gift.title}
      subtitle={`${gift.subtitle} · ${discoveredGifts.length} of ${activeGifts.length} gifts found`}
    >
      <div className="space-y-5 text-center">
        <div
          className={`w-14 h-14 mx-auto rounded-full border flex items-center justify-center ${
            allFound
              ? 'border-[#ffd384]/75 bg-[#ffd384]/24 shadow-[0_0_24px_rgba(255,211,132,0.35)]'
              : 'border-[#ffd384]/40 bg-[#ffd384]/12'
          }`}
        >
          <Gift className="w-6 h-6 text-[#ffd384]" />
        </div>

        {allFound && (
          <div className="px-3.5 py-1.5 rounded-full border border-[#ffd384]/45 bg-[#ffd384]/12 text-[10px] tracking-[0.24em] uppercase text-[#ffd384] inline-block">
            A Christmas Blessing · All Five Gifts Found
          </div>
        )}

        <p className="text-sm text-[#f5efe6]/85 leading-relaxed">{gift.message}</p>

        <blockquote className="font-display italic text-xl text-[#ffd384]/90 py-2">
          {gift.quote}
        </blockquote>

        {gift.effect && (
          <button
            onClick={() => setActiveVisualEffect(isEffectActive ? null : gift.effect!)}
            className="px-5 py-2.5 rounded-full border border-[#ffd384]/55 bg-[#ffd384]/18 text-xs tracking-[0.16em] uppercase text-[#ffd384] hover:bg-[#ffd384]/28 transition inline-flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            {isEffectActive ? `Disable ${gift.effectName}` : `Activate ${gift.effectName}`}
          </button>
        )}

        {allFound && (
          <div className="pt-4 mt-2 border-t border-[#f5efe6]/10 space-y-2.5">
            {!confirmReset ? (
              <div className="flex flex-col items-center gap-2">
                <p className="text-xs text-[#ffd384]/80">
                  You found every hidden gift in December.
                </p>
                <button
                  onClick={() => setConfirmReset(true)}
                  className="px-4 py-1.5 rounded-full border border-[#f5efe6]/20 bg-[#f5efe6]/[0.04] text-[11px] tracking-[0.16em] uppercase text-[#f5efe6]/80 hover:border-[#ffd384]/45 hover:text-[#ffd384] transition inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Gifts
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl border border-[#ffd384]/25 bg-[#0b1323]/80 space-y-2.5 animate-gentle-in">
                <p className="text-xs text-[#f5efe6]/85">
                  Hide 5 new gifts in fresh locations with new messages?
                </p>
                <div className="flex items-center justify-center gap-2">
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 py-1.5 rounded-full text-[11px] text-[#f5efe6]/60 hover:text-[#f5efe6] transition"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      resetGifts();
                      setConfirmReset(false);
                    }}
                    className="px-4 py-1.5 rounded-full border border-[#ffd384]/55 bg-[#ffd384]/20 text-[11px] tracking-[0.14em] uppercase text-[#ffd384] hover:bg-[#ffd384]/30 transition"
                  >
                    Hide Fresh Gifts
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </PanelShell>
  );
};
