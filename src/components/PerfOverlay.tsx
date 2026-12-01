import React, { useEffect, useState } from 'react';
import { getLatestPerfSnapshot, subscribePerfStats, type PerfSnapshot } from '../scene/PerfProbe';
import { useWorld } from '../store/worldStore';

export const PerfOverlay: React.FC = () => {
  const { settings, updateSettings } = useWorld();
  const [snap, setSnap] = useState<PerfSnapshot>(() => getLatestPerfSnapshot());

  // Toggleable developer overlay via Shift+P
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.shiftKey && e.key.toLowerCase() === 'p') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        e.preventDefault();
        updateSettings({ showPerfOverlay: !settings.showPerfOverlay });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settings.showPerfOverlay, updateSettings]);

  useEffect(() => {
    if (!settings.showPerfOverlay) return;
    return subscribePerfStats(setSnap);
  }, [settings.showPerfOverlay]);

  if (!settings.showPerfOverlay) return null;

  return (
    <div className="pointer-events-none fixed top-20 left-5 z-40 px-3.5 py-2.5 rounded-xl bg-[#060b16]/90 border border-[#ffd384]/25 font-mono text-[11px] leading-relaxed text-[#e8effa] shadow-lg">
      <div className="flex items-center justify-between gap-4 border-b border-[#f5efe6]/10 pb-1 mb-1 text-[10px] tracking-widest uppercase text-[#ffd384]">
        <span>Perf Monitor</span>
        <span>Shift+P</span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
        <span className="text-[#f5efe6]/55">FPS</span>
        <span className={snap.fps >= 55 ? 'text-emerald-300' : snap.fps >= 38 ? 'text-amber-300' : 'text-red-300'}>
          {snap.fps} ({snap.frameMs} ms)
        </span>
        <span className="text-[#f5efe6]/55">Draw Calls</span>
        <span>{snap.calls}</span>
        <span className="text-[#f5efe6]/55">Triangles</span>
        <span>{snap.triangles.toLocaleString()}</span>
        <span className="text-[#f5efe6]/55">Quality / DPR</span>
        <span>
          {snap.quality} · {snap.dpr.toFixed(2)}x
        </span>
        <span className="text-[#f5efe6]/55">Geo / Tex</span>
        <span>
          {snap.geometries} / {snap.textures}
        </span>
        <span className="text-[#f5efe6]/55">Bloom</span>
        <span>{snap.bloomActive ? 'On' : 'Off'}</span>
        {snap.heapMb !== null && (
          <>
            <span className="text-[#f5efe6]/55">JS Heap</span>
            <span>{snap.heapMb} MB</span>
          </>
        )}
        <span className="text-[#f5efe6]/55">Renderer</span>
        <span className="truncate max-w-[165px]" title={snap.renderer}>
          {snap.renderer}
        </span>
      </div>
    </div>
  );
};
