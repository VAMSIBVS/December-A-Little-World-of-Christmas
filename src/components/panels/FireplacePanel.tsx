import React from 'react';
import { Flame, Volume2, VolumeX, Sparkles, DoorOpen, Trees } from 'lucide-react';
import { useWorld } from '../../store/worldStore';
import { PanelShell } from './PanelShell';
import type { FireIntensity } from '../../types/world';

export const FireplacePanel: React.FC = () => {
  const {
    fireIntensity,
    setFireIntensity,
    fireFuel,
    restockFire,
    settings,
    updateSettings,
    setCozyFireplaceMode,
    setActivePanel,
    sceneMode,
    cabinTransition,
    requestSceneTransition,
  } = useWorld();

  const intensities: { id: FireIntensity; label: string; desc: string }[] = [
    { id: 'embers', label: 'Soft Embers', desc: 'Quiet glowing coals' },
    { id: 'cozy', label: 'Cozy Hearth', desc: 'Gentle dancing flames' },
    { id: 'roaring', label: 'Roaring Fire', desc: 'Bright winter warmth' },
  ];

  const startCozyMode = () => {
    setActivePanel(null);
    setCozyFireplaceMode(true);
  };

  return (
    <PanelShell
      title="The Hearth"
      subtitle="Warm crackling firelight for quiet winter evenings"
      variant="drawer-right"
    >
      <div className="space-y-5">
        {/* Firewood Warmth / Fuel */}
        <div className="p-3.5 rounded-xl border border-[#f5efe6]/10 bg-[#f5efe6]/[0.03] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#f5efe6]/85">Hearth Warmth</span>
            <span className="text-[#ffd384] font-mono">{Math.round(fireFuel * 100)}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#f5efe6]/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#d65d24] to-[#ffd384] transition-all duration-500"
              style={{ width: `${Math.round(fireFuel * 100)}%` }}
            />
          </div>
          <button
            onClick={restockFire}
            className="w-full py-2 rounded-lg border border-[#ffd384]/35 bg-[#ffd384]/10 text-xs text-[#ffd384] hover:bg-[#ffd384]/20 transition flex items-center justify-center gap-2"
          >
            <Trees className="w-3.5 h-3.5" />
            Add Firewood Log
          </button>
        </div>

        {/* Fire Intensity */}
        <div>
          <label className="text-[11px] uppercase tracking-[0.2em] text-[#f5efe6]/60 block mb-2.5">
            Flame Intensity
          </label>
          <div className="space-y-2">
            {intensities.map((item) => {
              const active = fireIntensity === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setFireIntensity(item.id)}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition flex items-center justify-between ${
                    active
                      ? 'border-[#ffd384]/60 bg-[#ffd384]/15 text-[#f5efe6]'
                      : 'border-[#f5efe6]/10 bg-[#f5efe6]/[0.03] text-[#f5efe6]/75 hover:border-[#f5efe6]/25'
                  }`}
                >
                  <div>
                    <div className="text-xs font-medium">{item.label}</div>
                    <div className="text-[11px] text-[#f5efe6]/50">{item.desc}</div>
                  </div>
                  <Flame className={`w-4 h-4 ${active ? 'text-[#ffd384]' : 'text-[#f5efe6]/30'}`} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Fireplace Sound */}
        <div className="p-3.5 rounded-xl border border-[#f5efe6]/10 bg-[#f5efe6]/[0.03] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#f5efe6]/85">Fireplace Crackle</span>
            <button
              onClick={() => updateSettings({ ambientEnabled: !settings.ambientEnabled })}
              className="p-1.5 rounded-lg border border-[#f5efe6]/15 text-[#ffd384] hover:bg-[#ffd384]/10 transition"
            >
              {settings.ambientEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-[#f5efe6]/50 w-12">Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={settings.fireplaceVolume}
              onChange={(e) => updateSettings({ fireplaceVolume: parseFloat(e.target.value) })}
              className="december-slider flex-1"
            />
          </div>
        </div>

        {/* Step inside cabin if outside */}
        {sceneMode === 'exterior' && (
          <button
            disabled={cabinTransition !== 'idle'}
            onClick={() => requestSceneTransition('interior')}
            className="w-full px-4 py-2.5 rounded-xl border border-[#f5efe6]/15 bg-[#f5efe6]/[0.04] text-xs text-[#f5efe6]/85 hover:border-[#ffd384]/40 disabled:opacity-50 transition flex items-center justify-center gap-2"
          >
            <DoorOpen className="w-4 h-4 text-[#ffd384]" />
            Sit Inside by the Stone Hearth
          </button>
        )}

        {/* Cozy Ambient Mode */}
        <button
          onClick={startCozyMode}
          className="w-full px-4 py-3 rounded-xl border border-[#ffd384]/50 bg-[#ffd384]/18 text-xs tracking-[0.16em] uppercase text-[#ffd384] hover:bg-[#ffd384]/25 transition flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4" />
          Enter Cozy Ambient Mode
        </button>
        <p className="text-[11px] text-[#f5efe6]/45 text-center leading-relaxed">
          Hides all menus so you can leave the hearth glowing quietly on your screen.
        </p>
      </div>
    </PanelShell>
  );
};
