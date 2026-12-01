import React from 'react';
import { Lock, Sparkles, Gift } from 'lucide-react';
import { ADVENT_SURPRISES } from '../../data/adventContent';
import { useWorld } from '../../store/worldStore';
import { PanelShell } from './PanelShell';
import { soundEngine } from '../../audio/soundEngine';

export const AdventModal: React.FC = () => {
  const {
    openedAdventDays,
    selectedAdventDay,
    openAdventDay,
    adventPreviewMode,
    setAdventPreviewMode,
    setActiveVisualEffect,
  } = useWorld();

  const now = new Date();
  const isDecember = now.getMonth() === 11;
  const maxUnlockedDay = adventPreviewMode ? 12 : isDecember ? Math.min(24, now.getDate()) : 0;

  const activeSurprise =
    selectedAdventDay !== null
      ? ADVENT_SURPRISES.find((s) => s.day === selectedAdventDay) ?? null
      : null;

  const handleSelectDay = (day: number) => {
    if (day > maxUnlockedDay) return;
    openAdventDay(day);
  };

  const triggerEffect = (effect?: 'aurora' | 'goldSnow' | 'starburst' | 'chime') => {
    if (!effect) return;
    if (effect === 'chime') {
      soundEngine.playChime();
      return;
    }
    setActiveVisualEffect(effect);
  };

  return (
    <PanelShell
      title="Advent Calendar"
      subtitle={
        isDecember
          ? `December ${now.getDate()} · Doors 1–${maxUnlockedDay} unlocked`
          : adventPreviewMode
            ? 'Previewing December 12 · Doors 1–12 unlocked'
            : 'Doors unlock naturally each day of December'
      }
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {!isDecember && (
          <div className="px-4 py-2.5 rounded-xl border border-[#ffd384]/25 bg-[#ffd384]/10 flex items-center justify-between gap-3">
            <span className="text-xs text-[#f5efe6]/80">
              {adventPreviewMode
                ? 'Holiday Preview active (simulating December 12).'
                : 'It is not December yet—want to preview days 1–12?'}
            </span>
            <button
              onClick={() => setAdventPreviewMode(!adventPreviewMode)}
              className="px-3 py-1 rounded-full border border-[#ffd384]/50 text-[11px] text-[#ffd384] hover:bg-[#ffd384]/15 transition shrink-0"
            >
              {adventPreviewMode ? 'Exit Preview' : 'Preview Dec 12'}
            </button>
          </div>
        )}

        {/* Active Surprise Card */}
        {activeSurprise && (
          <div className="p-5 rounded-2xl border border-[#ffd384]/40 bg-gradient-to-br from-[#172136]/90 to-[#0c1322]/90 space-y-3 animate-gentle-in">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.22em] text-[#ffd384]">
                December {activeSurprise.day} · {activeSurprise.type}
              </span>
              <Gift className="w-4 h-4 text-[#ffd384]" />
            </div>
            <h3 className="font-display text-2xl text-[#f5efe6]">{activeSurprise.title}</h3>
            <p className="text-xs sm:text-sm text-[#f5efe6]/80 leading-relaxed">
              {activeSurprise.body}
            </p>
            {activeSurprise.effect && (
              <button
                onClick={() => triggerEffect(activeSurprise.effect)}
                className="mt-1 px-4 py-2 rounded-full border border-[#ffd384]/50 bg-[#ffd384]/15 text-xs text-[#ffd384] hover:bg-[#ffd384]/25 transition inline-flex items-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {activeSurprise.effectLabel ?? 'Trigger Surprise'}
              </button>
            )}
          </div>
        )}

        {/* 24-Door Grid */}
        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
          {ADVENT_SURPRISES.map((item) => {
            const unlocked = item.day <= maxUnlockedDay;
            const opened = openedAdventDays.includes(item.day);
            const selected = selectedAdventDay === item.day;

            return (
              <button
                key={item.day}
                disabled={!unlocked}
                onClick={() => handleSelectDay(item.day)}
                className={`relative h-16 rounded-xl border flex flex-col items-center justify-center transition ${
                  selected
                    ? 'border-[#ffd384] bg-[#ffd384]/22 text-[#ffd384]'
                    : opened
                      ? 'border-[#ffd384]/45 bg-[#203329]/65 text-[#f5efe6]'
                      : unlocked
                        ? 'border-[#ffd384]/30 bg-[#5c1e22]/55 text-[#f5efe6] hover:border-[#ffd384]/70'
                        : 'border-[#f5efe6]/10 bg-[#f5efe6]/[0.02] text-[#f5efe6]/30 cursor-not-allowed'
                }`}
              >
                <span className="font-display text-xl">{item.day}</span>
                {!unlocked ? (
                  <Lock className="w-3 h-3 mt-0.5 opacity-50" />
                ) : opened ? (
                  <span className="text-[9px] uppercase tracking-widest text-[#ffd384]/80">Opened</span>
                ) : (
                  <span className="text-[9px] uppercase tracking-widest text-[#ffd384]">Ready</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </PanelShell>
  );
};
