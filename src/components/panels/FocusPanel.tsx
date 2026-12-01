import React from 'react';
import { Play, Pause, RotateCcw, Coffee, Sparkles } from 'lucide-react';
import { useWorld } from '../../store/worldStore';
import { PanelShell } from './PanelShell';

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const FocusPanel: React.FC = () => {
  const {
    focusState,
    startFocus,
    pauseFocus,
    resetFocus,
    switchFocusMode,
    setFocusDurations,
  } = useWorld();

  const total =
    focusState.mode === 'focus' ? focusState.focusDuration : focusState.breakDuration;
  const progress = Math.max(0, Math.min(1, 1 - focusState.remainingSeconds / Math.max(1, total)));
  const radius = 64;
  const circumference = 2 * Math.PI * radius;

  return (
    <PanelShell
      title="Cozy Focus"
      subtitle="Work softly beside the winter lantern"
    >
      <div className="space-y-6 text-center">
        {/* Mode switcher */}
        <div className="inline-flex p-1 rounded-full border border-[#f5efe6]/12 bg-[#f5efe6]/[0.03]">
          <button
            onClick={() => switchFocusMode('focus')}
            className={`px-4 py-1.5 rounded-full text-xs transition ${
              focusState.mode === 'focus'
                ? 'bg-[#ffd384]/20 text-[#ffd384]'
                : 'text-[#f5efe6]/65 hover:text-[#f5efe6]'
            }`}
          >
            Focus ({Math.round(focusState.focusDuration / 60)}m)
          </button>
          <button
            onClick={() => switchFocusMode('break')}
            className={`px-4 py-1.5 rounded-full text-xs transition flex items-center gap-1.5 ${
              focusState.mode === 'break'
                ? 'bg-[#ffd384]/20 text-[#ffd384]'
                : 'text-[#f5efe6]/65 hover:text-[#f5efe6]'
            }`}
          >
            <Coffee className="w-3.5 h-3.5" /> Break ({Math.round(focusState.breakDuration / 60)}m)
          </button>
        </div>

        {/* Glowing circular lantern progress ring */}
        <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160">
            <circle
              cx="80"
              cy="80"
              r={radius}
              stroke="rgba(245, 239, 230, 0.1)"
              strokeWidth="5"
              fill="none"
            />
            <circle
              cx="80"
              cy="80"
              r={radius}
              stroke="#ffd384"
              strokeWidth="5"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-display text-4xl tracking-wider text-[#f5efe6]">
              {formatTimer(focusState.remainingSeconds)}
            </span>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#ffd384]/80 mt-1">
              {focusState.isRunning
                ? focusState.mode === 'focus'
                  ? 'Lantern Lit'
                  : 'Warm Rest'
                : 'Paused'}
            </span>
          </div>
        </div>

        {/* Primary Controls */}
        <div className="flex items-center justify-center gap-3">
          {focusState.isRunning ? (
            <button
              onClick={pauseFocus}
              className="px-6 py-2.5 rounded-full border border-[#ffd384]/55 bg-[#ffd384]/18 text-xs tracking-[0.16em] uppercase text-[#ffd384] hover:bg-[#ffd384]/28 transition flex items-center gap-2"
            >
              <Pause className="w-4 h-4" /> Pause
            </button>
          ) : (
            <button
              onClick={startFocus}
              className="px-6 py-2.5 rounded-full border border-[#ffd384]/55 bg-[#ffd384]/18 text-xs tracking-[0.16em] uppercase text-[#ffd384] hover:bg-[#ffd384]/28 transition flex items-center gap-2"
            >
              <Play className="w-4 h-4" /> {focusState.remainingSeconds < total ? 'Resume' : 'Start'}
            </button>
          )}
          <button
            onClick={resetFocus}
            className="p-2.5 rounded-full border border-[#f5efe6]/15 text-[#f5efe6]/70 hover:text-[#f5efe6] hover:border-[#f5efe6]/35 transition"
            title="Reset timer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Preset lengths */}
        <div className="pt-2 border-t border-[#f5efe6]/10 flex items-center justify-between text-xs text-[#f5efe6]/60">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#ffd384]" />
            <span>Sessions completed: {focusState.completedSessions}</span>
          </div>
          <div className="flex gap-1.5">
            {[
              [25, 5],
              [45, 10],
            ].map(([f, b]) => (
              <button
                key={f}
                onClick={() => setFocusDurations(f, b)}
                className="px-2.5 py-1 rounded-full border border-[#f5efe6]/12 hover:border-[#ffd384]/40 text-[11px]"
              >
                {f}/{b}
              </button>
            ))}
          </div>
        </div>
      </div>
    </PanelShell>
  );
};
