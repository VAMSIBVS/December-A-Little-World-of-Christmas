import React, { useEffect, useState } from 'react';
import { Film, Maximize2, Sparkles, Star } from 'lucide-react';
import { useWorld } from '../../store/worldStore';
import { PanelShell } from './PanelShell';
import { QUALITY_PRESETS } from '../../utils/quality';
import { ambientEventManager } from '../../events/ambientEventManager';
import type { QualityLevel, SnowIntensity, SnowType, WindMode } from '../../types/world';

export const SettingsPanel: React.FC = () => {
  const { settings, updateSettings, wishStars, setActivePanel, setSelectedWishId, startCinematic } =
    useWorld();
  const [manualAurora, setManualAurora] = useState(
    () => ambientEventManager.getSnapshot().manualAurora,
  );

  useEffect(() => {
    return ambientEventManager.subscribe((snap) => setManualAurora(snap.manualAurora));
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  const snowLevels: { id: SnowIntensity; label: string }[] = [
    { id: 'off', label: 'Off' },
    { id: 'light', label: 'Light' },
    { id: 'normal', label: 'Normal' },
    { id: 'heavy', label: 'Heavy' },
  ];

  const snowTypes: { id: SnowType; label: string }[] = [
    { id: 'flakes', label: '❄️ Flakes' },
    { id: 'snowballs', label: '⚪ Snow Balls' },
  ];

  const windOptions: { id: WindMode; label: string }[] = [
    { id: 'none', label: 'No wind' },
    { id: 'changing', label: 'Changing wind' },
    { id: 'breeze-left', label: 'Breeze to the left' },
    { id: 'breeze-right', label: 'Breeze to the right' },
    { id: 'strong-left', label: 'Strong wind to the left' },
    { id: 'strong-right', label: 'Strong wind to the right' },
  ];

  const qualities: QualityLevel[] = ['LOW', 'MEDIUM', 'HIGH'];

  return (
    <PanelShell
      title="World Settings"
      subtitle="Tune atmosphere, performance, and motion"
      variant="drawer-right"
    >
      <div className="space-y-5">
        {/* Snowfall */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] uppercase tracking-[0.18em] text-[#f5efe6]/80 font-medium">
              Snowfall
            </label>
            <button
              onClick={() => updateSettings({ snowEnabled: !settings.snowEnabled })}
              className={`px-2.5 py-0.5 rounded-full text-[11px] border transition ${settings.snowEnabled
                  ? 'border-[#ffd384]/55 bg-[#ffd384]/18 text-[#ffd384]'
                  : 'border-[#f5efe6]/20 bg-[#0b1426]/65 text-[#f5efe6]/70'
                }`}
            >
              {settings.snowEnabled ? 'On' : 'Off'}
            </button>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {snowLevels.map((lvl) => (
              <button
                key={lvl.id}
                onClick={() =>
                  updateSettings({
                    snowIntensity: lvl.id,
                    snowEnabled: lvl.id !== 'off',
                  })
                }
                className={`py-1.5 rounded-lg text-[11px] border transition ${settings.snowIntensity === lvl.id
                    ? 'border-[#ffd384]/60 bg-[#ffd384]/18 text-[#ffd384] font-medium'
                    : 'border-[#f5efe6]/15 bg-[#0b1426]/65 text-[#f5efe6]/85 hover:border-[#f5efe6]/30'
                  }`}
              >
                {lvl.label}
              </button>
            ))}
          </div>

          {/* Snow Type */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[10px] uppercase tracking-[0.16em] text-[#f5efe6]/65 block">
              Snow type
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {snowTypes.map((st) => (
                <button
                  key={st.id}
                  onClick={() => updateSettings({ snowType: st.id })}
                  className={`py-1.5 px-2 rounded-lg text-[11px] border transition ${settings.snowType === st.id
                      ? 'border-[#ffd384]/60 bg-[#ffd384]/18 text-[#ffd384] font-medium'
                      : 'border-[#f5efe6]/15 bg-[#0b1426]/65 text-[#f5efe6]/85 hover:border-[#f5efe6]/30'
                    }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Wind */}
        <div className="space-y-2">
          <label className="text-[11px] uppercase tracking-[0.18em] text-[#f5efe6]/80 font-medium block">
            Wind
          </label>
          <div className="grid grid-cols-2 gap-1.5">
            {windOptions.map((w) => (
              <button
                key={w.id}
                onClick={() => updateSettings({ windMode: w.id })}
                className={`py-1.5 px-2 rounded-lg text-[11px] border text-left transition ${settings.windMode === w.id
                    ? 'border-[#ffd384]/60 bg-[#ffd384]/18 text-[#ffd384] font-medium'
                    : 'border-[#f5efe6]/15 bg-[#0b1426]/65 text-[#f5efe6]/85 hover:border-[#f5efe6]/30'
                  }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        {/* Audio */}
        <div className="p-3.5 rounded-xl border border-[#f5efe6]/15 bg-[#0c162b]/72 space-y-3">
          <label className="text-[11px] uppercase tracking-[0.18em] text-[#f5efe6]/80 font-medium block">
            Audio
          </label>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#f5efe6]/90">Winter Music</span>
            <input
              type="checkbox"
              checked={settings.musicEnabled}
              onChange={(e) => updateSettings({ musicEnabled: e.target.checked })}
              className="accent-[#ffd384]"
            />
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#f5efe6]/90">Nature & Fire Ambience</span>
            <input
              type="checkbox"
              checked={settings.ambientEnabled}
              onChange={(e) => updateSettings({ ambientEnabled: e.target.checked })}
              className="accent-[#ffd384]"
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-[#f5efe6]/75 w-14">Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={settings.masterVolume}
              onChange={(e) => updateSettings({ masterVolume: parseFloat(e.target.value) })}
              className="december-slider flex-1"
            />
          </div>
        </div>

        {/* Graphics Quality */}
        <div className="space-y-2.5">
          <label className="text-[11px] uppercase tracking-[0.18em] text-[#f5efe6]/80 font-medium block">
            Graphics Quality
          </label>
          <div className="grid grid-cols-3 gap-1.5">
            {qualities.map((q) => (
              <button
                key={q}
                onClick={() =>
                  updateSettings({
                    quality: q,
                    bloomEnabled: QUALITY_PRESETS[q].enableBloom,
                    shadowsEnabled: QUALITY_PRESETS[q].enableShadows,
                  })
                }
                className={`py-1.5 rounded-lg text-[11px] border transition ${settings.quality === q
                    ? 'border-[#ffd384]/60 bg-[#ffd384]/18 text-[#ffd384] font-medium'
                    : 'border-[#f5efe6]/15 bg-[#0b1426]/65 text-[#f5efe6]/85 hover:border-[#f5efe6]/30'
                  }`}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Visual toggles */}
        <div className="p-3.5 rounded-xl border border-[#f5efe6]/15 bg-[#0c162b]/72 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#f5efe6]/90 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#ffd384]" /> Soft Light Bloom
            </span>
            <input
              type="checkbox"
              checked={settings.bloomEnabled}
              onChange={(e) => updateSettings({ bloomEnabled: e.target.checked })}
              className="accent-[#ffd384]"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#f5efe6]/90">Moonlight Shadows</span>
            <input
              type="checkbox"
              checked={settings.shadowsEnabled}
              onChange={(e) => updateSettings({ shadowsEnabled: e.target.checked })}
              className="accent-[#ffd384]"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#f5efe6]/90">Motion Effects</span>
            <input
              type="checkbox"
              checked={settings.motionEnabled}
              onChange={(e) => updateSettings({ motionEnabled: e.target.checked })}
              className="accent-[#ffd384]"
            />
          </div>
          <div className="flex items-center justify-between pt-1.5 border-t border-[#f5efe6]/12">
            <span className="text-[#f5efe6]/80">Perf Monitor (Shift+P)</span>
            <input
              type="checkbox"
              checked={Boolean(settings.showPerfOverlay)}
              onChange={(e) => updateSettings({ showPerfOverlay: e.target.checked })}
              className="accent-[#ffd384]"
            />
          </div>
        </div>

        {/* Night Sky Events, AFK Cinematic & Wish Stars */}
        <div className="p-3.5 rounded-xl border border-[#f5efe6]/15 bg-[#0c162b]/72 space-y-2.5 text-xs">
          <label className="text-[11px] uppercase tracking-[0.18em] text-[#f5efe6]/80 font-medium block">
            Atmosphere & Sky
          </label>
          <div className="flex items-center justify-between">
            <span className="text-[#f5efe6]/90">Ambient Sky Events</span>
            <input
              type="checkbox"
              checked={settings.skyEventsEnabled !== false}
              onChange={(e) => updateSettings({ skyEventsEnabled: e.target.checked })}
              className="accent-[#ffd384]"
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[#f5efe6]/90 block">AFK Cinematic</span>
              <span className="text-[10px] text-[#f5efe6]/55">Starts quietly after ~48s idle</span>
            </div>
            <input
              type="checkbox"
              aria-label="AFK Cinematic"
              checked={settings.afkCinematicEnabled !== false}
              onChange={(e) => updateSettings({ afkCinematicEnabled: e.target.checked })}
              className="accent-[#ffd384]"
            />
          </div>
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              onClick={() => ambientEventManager.toggleManualAurora()}
              className={`py-1.5 px-2 rounded-lg text-[11px] border transition flex items-center justify-center gap-1.5 ${manualAurora
                  ? 'border-emerald-400/55 bg-emerald-400/18 text-emerald-200'
                  : 'border-[#f5efe6]/16 bg-[#0b1426]/65 text-[#f5efe6]/85 hover:border-[#ffd384]/45'
                }`}
            >
              <Sparkles className="w-3 h-3" />
              {manualAurora ? 'Fade Aurora' : 'Summon Aurora'}
            </button>
            <button
              onClick={() => {
                setSelectedWishId(null);
                setActivePanel('wish');
              }}
              className="py-1.5 px-2 rounded-lg text-[11px] border border-[#f5efe6]/16 bg-[#0b1426]/65 text-[#f5efe6]/85 hover:border-[#ffd384]/45 transition flex items-center justify-center gap-1.5"
            >
              <Star className="w-3 h-3 text-[#ffd384]" />
              Wishes ({wishStars.length})
            </button>
          </div>
          <button
            onClick={() => startCinematic('manual')}
            className="w-full py-1.5 px-2.5 rounded-lg text-[11px] border border-[#ffd384]/35 bg-[#ffd384]/12 text-[#ffd384] hover:bg-[#ffd384]/22 transition flex items-center justify-center gap-1.5"
          >
            <Film className="w-3.5 h-3.5" />
            Preview Cinematic
          </button>
        </div>

        {/* Camera sensitivity */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[#f5efe6]/80 uppercase tracking-wider">
            <span>Camera Sensitivity</span>
            <span>{settings.cameraSensitivity.toFixed(1)}x</span>
          </div>
          <input
            type="range"
            min={0.3}
            max={1.6}
            step={0.1}
            value={settings.cameraSensitivity}
            onChange={(e) => updateSettings({ cameraSensitivity: parseFloat(e.target.value) })}
            className="december-slider w-full"
          />
        </div>

        <button
          onClick={toggleFullscreen}
          className="w-full py-2.5 rounded-xl border border-[#f5efe6]/18 bg-[#0c162b]/75 text-xs text-[#f5efe6]/90 hover:border-[#ffd384]/45 transition flex items-center justify-center gap-2"
        >
          <Maximize2 className="w-3.5 h-3.5 text-[#ffd384]" />
          Toggle Fullscreen
        </button>
      </div>
    </PanelShell>
  );
};
