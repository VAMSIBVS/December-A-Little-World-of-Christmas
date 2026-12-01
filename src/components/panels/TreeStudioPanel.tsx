import React, { useState } from 'react';
import { Sparkles, Trash2, Shuffle, Plus, Check } from 'lucide-react';
import { useWorld } from '../../store/worldStore';
import { PanelShell } from './PanelShell';
import { findNextBalancedPosition, MAX_ORNAMENTS } from '../../three/ornamentPlacement';
import type { LightTheme, OrnamentFinish, TopperStyle } from '../../types/world';

const ORNAMENT_COLORS = [
  '#b8292f',
  '#d8a648',
  '#f4ede2',
  '#2c6b4f',
  '#3e669c',
  '#9e476e',
  '#d46a3e',
];

const LIGHT_THEMES: { id: LightTheme; label: string; dot: string }[] = [
  { id: 'warmGold', label: 'Warm Gold', dot: '#ffd98e' },
  { id: 'winterIce', label: 'Winter Ice', dot: '#9fd3ff' },
  { id: 'classicMulti', label: 'Classic Festive', dot: '#ff6e5a' },
  { id: 'candleAmber', label: 'Candle Amber', dot: '#ff9c42' },
  { id: 'emeraldRose', label: 'Emerald & Rose', dot: '#4ed18b' },
];

const RIBBON_COLORS = ['#d9a441', '#9e262b', '#e8eef8', '#2a6b4e'];

export const TreeStudioPanel: React.FC = () => {
  const {
    treeConfig,
    updateTreeConfig,
    treeEditMode,
    setTreeEditMode,
    selectedOrnamentColor,
    setSelectedOrnamentColor,
    selectedOrnamentFinish,
    setSelectedOrnamentFinish,
    addOrnament,
    randomizeTree,
    clearOrnaments,
  } = useWorld();

  const [savedToast, setSavedToast] = useState(false);

  const ornamentCount = treeConfig.ornaments.length;
  const remainingOrnaments = Math.max(0, MAX_ORNAMENTS - ornamentCount);
  const isTreeFull = ornamentCount >= MAX_ORNAMENTS;

  const handleQuickAdd = () => {
    if (isTreeFull) return;
    const pos = findNextBalancedPosition(treeConfig.ornaments);
    if (!pos) return;
    addOrnament(pos, selectedOrnamentColor, selectedOrnamentFinish);
  };

  const handleSaveNotify = () => {
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  return (
    <PanelShell
      title="Tree Studio"
      subtitle="Click directly on the 3D tree branches to place ornaments"
      variant="drawer-right"
    >
      <div className="space-y-5">
        {/* Click interaction mode */}
        <div>
          <label className="text-[11px] uppercase tracking-[0.18em] text-[#f5efe6]/60 block mb-2">
            3D Click Mode
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setTreeEditMode('add')}
              className={`py-2 rounded-lg text-xs border transition ${
                treeEditMode === 'add'
                  ? 'border-[#ffd384]/60 bg-[#ffd384]/15 text-[#ffd384]'
                  : 'border-[#f5efe6]/12 text-[#f5efe6]/70'
              }`}
            >
              Place Ornament
            </button>
            <button
              onClick={() => setTreeEditMode('remove')}
              className={`py-2 rounded-lg text-xs border transition ${
                treeEditMode === 'remove'
                  ? 'border-red-400/60 bg-red-500/15 text-red-200'
                  : 'border-[#f5efe6]/12 text-[#f5efe6]/70'
              }`}
            >
              Remove Mode
            </button>
          </div>
        </div>

        {/* Ornament Color & Finish */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <label className="text-[11px] uppercase tracking-[0.18em] text-[#f5efe6]/60 block">
                Ornaments ({ornamentCount} / {MAX_ORNAMENTS})
              </label>
              <span className="text-[10px] text-[#f5efe6]/45">
                {isTreeFull ? 'Capacity full' : `${remainingOrnaments} remaining`}
              </span>
            </div>
            <button
              onClick={handleQuickAdd}
              disabled={isTreeFull}
              className={`px-2.5 py-1 rounded-full border text-[11px] flex items-center gap-1 transition ${
                isTreeFull
                  ? 'border-[#f5efe6]/12 bg-[#f5efe6]/[0.03] text-[#f5efe6]/35 cursor-not-allowed'
                  : 'bg-[#ffd384]/15 border-[#ffd384]/40 text-[#ffd384] hover:bg-[#ffd384]/25'
              }`}
            >
              <Plus className="w-3 h-3" /> Quick Add
            </button>
          </div>

          {isTreeFull && (
            <p className="text-[11px] text-[#ffd384]/85 bg-[#ffd384]/10 border border-[#ffd384]/25 rounded-lg px-2.5 py-1.5">
              Your tree is fully decorated — remove an ornament to place a new one.
            </p>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            {ORNAMENT_COLORS.map((col) => (
              <button
                key={col}
                onClick={() => setSelectedOrnamentColor(col)}
                className={`w-6 h-6 rounded-full border-2 transition ${
                  selectedOrnamentColor === col ? 'border-[#ffd384] scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: col }}
                aria-label={`Color ${col}`}
              />
            ))}
            <input
              type="color"
              value={selectedOrnamentColor}
              onChange={(e) => setSelectedOrnamentColor(e.target.value)}
              className="w-6 h-6 rounded-full bg-transparent border border-[#f5efe6]/25 cursor-pointer"
              title="Custom ornament color"
            />
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(['gloss', 'matte', 'gold'] as OrnamentFinish[]).map((fin) => (
              <button
                key={fin}
                onClick={() => setSelectedOrnamentFinish(fin)}
                className={`py-1.5 rounded-lg text-[11px] capitalize border transition ${
                  selectedOrnamentFinish === fin
                    ? 'border-[#ffd384]/55 bg-[#ffd384]/15 text-[#ffd384]'
                    : 'border-[#f5efe6]/10 text-[#f5efe6]/70'
                }`}
              >
                {fin}
              </button>
            ))}
          </div>
        </div>

        {/* Christmas Lights */}
        <div className="p-3.5 rounded-xl border border-[#f5efe6]/10 bg-[#f5efe6]/[0.03] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#f5efe6]/85">Fairy Lights</span>
            <button
              onClick={() => updateTreeConfig({ lightsEnabled: !treeConfig.lightsEnabled })}
              className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                treeConfig.lightsEnabled
                  ? 'border-[#ffd384]/55 bg-[#ffd384]/15 text-[#ffd384]'
                  : 'border-[#f5efe6]/15 text-[#f5efe6]/50'
              }`}
            >
              {treeConfig.lightsEnabled ? 'On' : 'Off'}
            </button>
          </div>
          {treeConfig.lightsEnabled && (
            <div className="grid grid-cols-2 gap-1.5">
              {LIGHT_THEMES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => updateTreeConfig({ lightTheme: t.id })}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] border flex items-center gap-2 transition ${
                    treeConfig.lightTheme === t.id
                      ? 'border-[#ffd384]/55 bg-[#ffd384]/12 text-[#f5efe6]'
                      : 'border-[#f5efe6]/10 text-[#f5efe6]/65'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.dot }} />
                  <span className="truncate">{t.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Ribbon */}
        <div className="p-3.5 rounded-xl border border-[#f5efe6]/10 bg-[#f5efe6]/[0.03] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#f5efe6]/85">Silk Garland Ribbon</span>
            <button
              onClick={() => updateTreeConfig({ ribbonEnabled: !treeConfig.ribbonEnabled })}
              className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                treeConfig.ribbonEnabled
                  ? 'border-[#ffd384]/55 bg-[#ffd384]/15 text-[#ffd384]'
                  : 'border-[#f5efe6]/15 text-[#f5efe6]/50'
              }`}
            >
              {treeConfig.ribbonEnabled ? 'On' : 'Off'}
            </button>
          </div>
          {treeConfig.ribbonEnabled && (
            <div className="flex items-center gap-2">
              {RIBBON_COLORS.map((rc) => (
                <button
                  key={rc}
                  onClick={() => updateTreeConfig({ ribbonColor: rc })}
                  className={`w-6 h-6 rounded-full border-2 transition ${
                    treeConfig.ribbonColor === rc ? 'border-[#ffd384] scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: rc }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Topper */}
        <div>
          <label className="text-[11px] uppercase tracking-[0.18em] text-[#f5efe6]/60 block mb-2">
            Tree Topper
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {(['star', 'snowflake', 'halo', 'none'] as TopperStyle[]).map((style) => (
              <button
                key={style}
                onClick={() => updateTreeConfig({ topperStyle: style })}
                className={`py-1.5 rounded-lg text-[11px] capitalize border transition ${
                  treeConfig.topperStyle === style
                    ? 'border-[#ffd384]/55 bg-[#ffd384]/15 text-[#ffd384]'
                    : 'border-[#f5efe6]/10 text-[#f5efe6]/70'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={randomizeTree}
            className="py-2 rounded-xl border border-[#f5efe6]/15 bg-[#f5efe6]/[0.04] text-xs text-[#f5efe6]/80 hover:border-[#ffd384]/40 transition flex items-center justify-center gap-1.5"
          >
            <Shuffle className="w-3.5 h-3.5" /> Randomize
          </button>
          <button
            onClick={clearOrnaments}
            className="py-2 rounded-xl border border-[#f5efe6]/15 bg-[#f5efe6]/[0.04] text-xs text-[#f5efe6]/70 hover:border-red-400/40 hover:text-red-200 transition flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Balls
          </button>
        </div>

        <button
          onClick={handleSaveNotify}
          className="w-full py-2.5 rounded-xl border border-[#ffd384]/45 bg-[#ffd384]/15 text-xs tracking-[0.16em] uppercase text-[#ffd384] hover:bg-[#ffd384]/25 transition flex items-center justify-center gap-2"
        >
          {savedToast ? (
            <>
              <Check className="w-4 h-4" /> Arrangement Saved Locally
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" /> Save Arrangement
            </>
          )}
        </button>
      </div>
    </PanelShell>
  );
};
