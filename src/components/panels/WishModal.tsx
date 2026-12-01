import React, { useState } from 'react';
import { Sparkles, Star, Trash2 } from 'lucide-react';
import { useWorld } from '../../store/worldStore';
import { PanelShell } from './PanelShell';

export const WishModal: React.FC = () => {
  const { wishStars, selectedWishId, setSelectedWishId, addWishStar, deleteWishStar } = useWorld();
  const [draft, setDraft] = useState('');
  const [justReleased, setJustReleased] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addWishStar(draft);
    setDraft('');
    setJustReleased(true);
    window.setTimeout(() => setJustReleased(false), 2400);
  };

  return (
    <PanelShell
      title="Make a Wish ✨"
      subtitle="Every wish becomes a quiet glowing star in your winter sky"
    >
      <div className="space-y-6">
        <form
          onSubmit={handleSubmit}
          className="p-4 rounded-2xl border border-[#ffd384]/30 bg-[#0d1629]/80 space-y-3"
        >
          <textarea
            rows={3}
            maxLength={220}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a quiet Christmas wish..."
            className="w-full bg-transparent text-sm text-[#f5efe6] placeholder-[#f5efe6]/35 resize-none focus:outline-none leading-relaxed"
          />
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-[#f5efe6]/45">{draft.length}/220</span>
            <button
              type="submit"
              disabled={!draft.trim()}
              className="px-4 py-2 rounded-full border border-[#ffd384]/55 bg-[#ffd384]/18 text-xs tracking-[0.14em] uppercase text-[#ffd384] hover:bg-[#ffd384]/28 disabled:opacity-40 transition flex items-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Release into the Sky
            </button>
          </div>
          {justReleased && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[#ffd384]/40 bg-[#ffd384]/12 text-xs italic font-display text-[#ffd384] animate-gentle-in">
              <Sparkles className="w-3.5 h-3.5 shrink-0 animate-pulse" />
              <span>Your wish now shines among the stars above the pines.</span>
            </div>
          )}
        </form>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.2em] text-[#f5efe6]/60">
              Your Personal Sky ({wishStars.length})
            </span>
          </div>

          {wishStars.length === 0 ? (
            <p className="text-center py-6 font-display italic text-base text-[#f5efe6]/45">
              Look up when a shooting star passes—or write a wish above whenever the night feels right.
            </p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {wishStars.map((w) => {
                const isSelected = w.id === selectedWishId;
                return (
                  <div
                    key={w.id}
                    onClick={() => setSelectedWishId(w.id)}
                    className={`p-3.5 rounded-xl border transition flex items-start justify-between gap-3 cursor-pointer ${
                      isSelected
                        ? 'border-[#ffd384]/60 bg-[#ffd384]/12'
                        : 'border-[#f5efe6]/10 bg-[#f5efe6]/[0.03] hover:border-[#f5efe6]/25'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 flex-1 min-w-0">
                      <Star
                        className="w-4 h-4 mt-0.5 shrink-0"
                        style={{ color: w.tint, fill: w.tint }}
                      />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm text-[#f5efe6]/90 leading-relaxed break-words">
                          {w.text}
                        </p>
                        <span className="text-[10px] text-[#f5efe6]/40 mt-1 block">
                          {new Date(w.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteWishStar(w.id);
                      }}
                      className="p-1.5 rounded-lg text-[#f5efe6]/40 hover:text-red-300 hover:bg-red-500/10 transition"
                      aria-label="Delete wish"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </PanelShell>
  );
};
