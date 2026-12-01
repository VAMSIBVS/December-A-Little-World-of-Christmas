import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  Volume2,
  VolumeX,
  Flame,
  Wind,
  Snowflake,
  Radio,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Disc3,
} from 'lucide-react';
import { useWorld } from '../../store/worldStore';
import { PanelShell } from './PanelShell';
import { soundEngine } from '../../audio/soundEngine';
import { getStationTracks, getTrackById, RADIO_STATIONS } from '../../audio/radioCatalog';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const RadioPanel: React.FC = () => {
  const {
    settings,
    updateSettings,
    isMuted,
    toggleMute,
    fireIntensity,
    radioStationId,
    radioTrackId,
    radioRepeat,
    selectRadioStation,
    selectRadioTrack,
    nextRadioTrack,
    prevRadioTrack,
    toggleRadioPlay,
    setRadioRepeat,
    seekRadioTrack,
  } = useWorld();

  const [progress, setProgress] = useState(() => soundEngine.getTrackProgress());
  const [showMixer, setShowMixer] = useState(false);

  const station = RADIO_STATIONS.find((s) => s.id === radioStationId) ?? RADIO_STATIONS[0];
  const tracks = getStationTracks(station.id);
  const currentTrack = getTrackById(radioTrackId);
  const isPlaying = settings.musicEnabled && !isMuted;

  useEffect(() => {
    setProgress(soundEngine.getTrackProgress());
    const id = window.setInterval(() => {
      setProgress(soundEngine.getTrackProgress());
    }, 400);
    return () => window.clearInterval(id);
  }, [radioTrackId, settings.musicEnabled]);

  const ensureAudio = () => {
    soundEngine.unlockAndStart(settings, fireIntensity);
  };

  const progressPct =
    progress.durationSec > 0 ? Math.min(100, (progress.elapsedSec / progress.durationSec) * 100) : 0;

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (progress.durationSec <= 0) return;
    ensureAudio();
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seekRadioTrack(ratio * progress.durationSec);
    setProgress(soundEngine.getTrackProgress());
  };

  const ambientChannels = [
    {
      label: 'Fireplace Hearth',
      icon: Flame,
      enabled: settings.ambientEnabled,
      volume: settings.fireplaceVolume,
      onToggle: () => {
        ensureAudio();
        updateSettings({ ambientEnabled: !settings.ambientEnabled });
      },
      onVolume: (v: number) => {
        ensureAudio();
        updateSettings({ fireplaceVolume: v });
      },
    },
    {
      label: 'Winter Wind',
      icon: Wind,
      enabled: settings.ambientEnabled,
      volume: settings.windVolume,
      onToggle: () => {
        ensureAudio();
        updateSettings({ ambientEnabled: !settings.ambientEnabled });
      },
      onVolume: (v: number) => {
        ensureAudio();
        updateSettings({ windVolume: v });
      },
    },
    {
      label: 'Snowfall Shimmer',
      icon: Snowflake,
      enabled: settings.ambientEnabled && settings.snowEnabled,
      volume: settings.snowVolume,
      onToggle: () => {
        ensureAudio();
        updateSettings({ ambientEnabled: !settings.ambientEnabled });
      },
      onVolume: (v: number) => {
        ensureAudio();
        updateSettings({ snowVolume: v });
      },
    },
  ];

  return (
    <PanelShell
      title="Cabin Radio"
      subtitle="Keep it soft — the snow's sleeping"
      variant="drawer-right"
      theme="vintage-radio"
    >
      <div className="space-y-4">
        {/* Vintage Walnut & Brass Turntable Deck */}
        <div
          className="p-3.5 rounded-xl border border-[#c89f5d]/40 space-y-3 relative overflow-hidden shadow-[inset_0_1px_0_rgba(239,216,174,0.12)]"
          style={{
            background: `linear-gradient(155deg, ${station.gradientFrom}, ${station.gradientTo})`,
          }}
        >
          {/* Subtle brass corner pins */}
          <span className="absolute top-2 left-2 w-1 h-1 rounded-full bg-[#c89f5d]/55" />
          <span className="absolute top-2 right-2 w-1 h-1 rounded-full bg-[#c89f5d]/55" />

          <div className="flex items-center gap-3.5 pt-0.5">
            {/* Tactile Spinning Vinyl Record */}
            <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
              <div
                className="w-14 h-14 rounded-full border border-[#c89f5d]/45 shadow-[0_6px_14px_rgba(0,0,0,0.55)] flex items-center justify-center"
                style={{
                  background:
                    'repeating-radial-gradient(circle at center, #181210 0px, #181210 2px, #29201c 3px, #1b1411 4px)',
                  animation: 'spin 11s linear infinite',
                  animationPlayState: isPlaying ? 'running' : 'paused',
                }}
              >
                {/* Aged paper center vinyl label */}
                <div className="w-6 h-6 rounded-full bg-[#efe3c8] border border-[#8e6734]/60 flex items-center justify-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#61212a] flex items-center justify-center">
                    <div className="w-1 h-1 rounded-full bg-[#c89f5d]" />
                  </div>
                </div>
              </div>
              {/* Subtle brass tonearm resting gently at edge */}
              <div
                className={`absolute -top-0.5 -right-0.5 w-5 h-[2px] origin-right rounded-full bg-[#c89f5d]/85 transition-transform duration-500 ${
                  isPlaying ? '-rotate-[28deg]' : '-rotate-[6deg]'
                }`}
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[#d6b172]">
                <Radio className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {isPlaying ? 'Playing by the fire' : 'Paused on the mantle'}
                </span>
              </div>
              <div className="font-display text-lg leading-tight font-semibold text-[#efe3c8] truncate mt-0.5">
                {currentTrack.title}
              </div>
              <div className="text-[11px] text-[#e6d6b8]/75 truncate">
                {currentTrack.artist} · {station.name}
              </div>
            </div>
          </div>

          {/* Interactive Scrubber */}
          <div className="space-y-1.5 pt-0.5">
            <div
              onClick={handleSeek}
              role="slider"
              aria-label="Track progress"
              aria-valuemin={0}
              aria-valuemax={progress.durationSec}
              aria-valuenow={progress.elapsedSec}
              tabIndex={0}
              className="h-2 w-full rounded-full bg-[#120b08]/80 border border-[#c89f5d]/25 overflow-hidden cursor-pointer flex items-center"
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progressPct}%`,
                  background: 'linear-gradient(90deg, #b8843f 0%, #e5be7a 100%)',
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] text-[#e6d6b8]/70 font-mono">
              <span>{formatTime(progress.elapsedSec)}</span>
              <span className="text-[#d6b172] font-sans tracking-wide">
                {currentTrack.moodTag}
              </span>
              <span>{formatTime(progress.durationSec)}</span>
            </div>
          </div>

          {/* Vintage Brass Controls + Volume */}
          <div className="flex items-center justify-between pt-0.5">
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  ensureAudio();
                  prevRadioTrack();
                }}
                className="p-1.5 rounded-full text-[#efe3c8]/80 hover:text-[#efe3c8] hover:bg-[#c89f5d]/20 transition"
                aria-label="Previous track"
                title="Previous record"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={toggleRadioPlay}
                className="w-9 h-9 rounded-full border border-[#d9b272]/70 bg-[#c89f5d]/25 text-[#efe3c8] hover:bg-[#c89f5d]/40 transition flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
                aria-label={settings.musicEnabled ? 'Pause music' : 'Play music'}
                title={settings.musicEnabled ? 'Pause music' : 'Play music'}
              >
                {settings.musicEnabled ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" />
                )}
              </button>

              <button
                onClick={() => {
                  ensureAudio();
                  nextRadioTrack();
                }}
                className="p-1.5 rounded-full text-[#efe3c8]/80 hover:text-[#efe3c8] hover:bg-[#c89f5d]/20 transition"
                aria-label="Next track"
                title="Next record"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setRadioRepeat(!radioRepeat)}
                className={`p-1.5 rounded-full transition ${
                  radioRepeat
                    ? 'text-[#e5be7a] bg-[#c89f5d]/20'
                    : 'text-[#e6d6b8]/55 hover:text-[#efe3c8]'
                }`}
                aria-label="Toggle repeat"
                title={radioRepeat ? 'Replay record: On' : 'Replay record: Off'}
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  ensureAudio();
                  toggleMute();
                }}
                className={`p-1.5 rounded-full border transition ${
                  isMuted
                    ? 'border-[#b94a48]/65 bg-[#5c1f28]/65 text-[#f7d8d6]'
                    : 'border-[#c89f5d]/30 text-[#efe3c8]/85 hover:text-[#e5be7a]'
                }`}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                title={isMuted ? 'Unmute audio' : 'Silence all sound'}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <input
                type="range"
                aria-label="Music volume"
                min={0}
                max={1}
                step={0.02}
                value={settings.musicVolume}
                onChange={(e) => {
                  ensureAudio();
                  updateSettings({ musicVolume: parseFloat(e.target.value) });
                }}
                className="december-slider w-20"
              />
            </div>
          </div>
        </div>

        {/* Illuminated Vintage Analog FM Tuning Scale */}
        <div
          className="rounded-xl border border-[#c89f5d]/40 bg-[#180e0a]/90 px-3 py-2.5 shadow-[inset_0_2px_10px_rgba(255,190,98,0.12)] space-y-1.5"
          aria-label="Analog radio tuning dial"
        >
          <div className="flex items-center justify-between text-[10px] tracking-[0.18em] uppercase text-[#d6b172]/85">
            <span>FM Band</span>
            <span className="font-mono text-[#ffd894]">{station.frequency}</span>
          </div>
          <div className="relative h-7 rounded-md border border-[#c89f5d]/25 bg-gradient-to-b from-[#2c1910]/90 to-[#140b07]/95 overflow-hidden px-2 flex items-center">
            {/* Subtle backlit glow */}
            <div
              className="absolute inset-y-0 w-16 -translate-x-1/2 pointer-events-none transition-all duration-500"
              style={{
                left: `${station.dialPercent}%`,
                background:
                  'radial-gradient(circle, rgba(255,204,116,0.28) 0%, rgba(255,204,116,0) 75%)',
              }}
            />
            {/* Tick marks across analog band */}
            <div className="w-full flex items-end justify-between opacity-55">
              {Array.from({ length: 21 }).map((_, idx) => (
                <span
                  key={`tick-${idx}`}
                  className={`w-[1px] bg-[#e6c48a] ${idx % 4 === 0 ? 'h-3' : 'h-1.5 opacity-60'}`}
                />
              ))}
            </div>
            {/* Moving amber needle */}
            <div
              className="absolute inset-y-0.5 w-[2px] -translate-x-1/2 bg-[#ffcf78] shadow-[0_0_8px_rgba(255,207,120,0.95)] transition-all duration-500 ease-out"
              style={{ left: `${station.dialPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[9px] font-mono text-[#e6d6b8]/55 px-0.5">
            <span>88</span>
            <span>94</span>
            <span>100</span>
            <span>104</span>
            <span>108 MHz</span>
          </div>
        </div>

        {/* Dial Stations */}
        <div className="space-y-1.5">
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#d6b172]/85">
            Stations on the Dial
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {RADIO_STATIONS.map((st) => {
              const active = st.id === station.id;
              return (
                <button
                  key={st.id}
                  onClick={() => selectRadioStation(st.id)}
                  className={`px-3 py-2 rounded-xl border text-left transition flex items-center gap-2.5 ${
                    active
                      ? 'border-[#c89f5d]/70 bg-[#42181f]/60 text-[#efe3c8] shadow-[inset_0_1px_0_rgba(239,216,174,0.14)]'
                      : 'border-[#c89f5d]/20 bg-[#241610]/75 text-[#e6d6b8]/85 hover:border-[#c89f5d]/45'
                  }`}
                >
                  <span className="text-base leading-none">{st.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium truncate">{st.name}</span>
                      <span className="text-[10px] font-mono text-[#d6b172]/75 shrink-0">
                        {st.frequency}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#e6d6b8]/60 truncate">{st.tagline}</div>
                  </div>
                  {active && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#e5be7a] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Records in Station */}
        <div className="space-y-1.5">
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#d6b172]/85">
            Records · {station.name}
          </div>
          <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
            {tracks.map((tr) => {
              const selected = tr.id === currentTrack.id;
              return (
                <button
                  key={tr.id}
                  onClick={() => selectRadioTrack(tr.id)}
                  className={`w-full px-3 py-2 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                    selected
                      ? 'border-[#c89f5d]/65 bg-[#182a21]/85 text-[#efe3c8]'
                      : 'border-[#c89f5d]/16 bg-[#21130e]/70 text-[#e6d6b8]/85 hover:border-[#c89f5d]/38'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <Disc3
                      className={`w-3.5 h-3.5 shrink-0 ${
                        selected ? 'text-[#e5be7a]' : 'text-[#c89f5d]/55'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{tr.title}</div>
                      <div className="text-[10px] text-[#e6d6b8]/60 truncate">{tr.artist}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full border border-[#c89f5d]/25 bg-[#160d09]/65 text-[#e6d6b8]/80 shrink-0">
                    {formatTime(tr.durationSec)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Collapsible Hearth & Winter Ambience Mixer */}
        <div className="rounded-xl border border-[#c89f5d]/22 bg-[#21130e]/75 overflow-hidden">
          <button
            onClick={() => setShowMixer((v) => !v)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs text-[#efe3c8]/90 hover:text-[#efe3c8] transition"
          >
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#c89f5d]" />
              Hearth & Night Mixer
            </span>
            {showMixer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {showMixer && (
            <div className="px-3.5 pb-3.5 pt-1 space-y-2.5 border-t border-[#c89f5d]/15">
              <div className="flex items-center gap-2.5">
                <span className="text-[10px] uppercase tracking-wider text-[#e6d6b8]/70 w-14">
                  Master
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={settings.masterVolume}
                  onChange={(e) => {
                    ensureAudio();
                    updateSettings({ masterVolume: parseFloat(e.target.value) });
                  }}
                  className="december-slider flex-1"
                />
              </div>

              {ambientChannels.map((ch) => {
                const Icon = ch.icon;
                return (
                  <div key={ch.label} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1.5 text-[#efe3c8]/90">
                        <Icon className={`w-3 h-3 ${ch.enabled ? 'text-[#c89f5d]' : 'text-[#e6d6b8]/35'}`} />
                        {ch.label}
                      </span>
                      <button
                        onClick={ch.onToggle}
                        className={`px-2 py-0.5 rounded-full text-[10px] border ${
                          ch.enabled
                            ? 'border-[#c89f5d]/55 text-[#e5be7a]'
                            : 'border-[#e6d6b8]/18 text-[#e6d6b8]/50'
                        }`}
                      >
                        {ch.enabled ? 'On' : 'Off'}
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={ch.volume}
                      onChange={(e) => ch.onVolume(parseFloat(e.target.value))}
                      className="december-slider w-full"
                    />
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
