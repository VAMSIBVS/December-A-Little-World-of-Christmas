import React, { useEffect, useRef, useState } from 'react';
import {
  Flame,
  Trees,
  Calendar,
  BookOpen,
  Timer,
  Radio,
  Clock,
  Settings,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  RotateCcw,
  DoorOpen,
  Gift,
  Sparkles,
} from 'lucide-react';
import { useWorld } from '../store/worldStore';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const HUD: React.FC = () => {
  const {
    entered,
    enteringTransition,
    sceneMode,
    cabinTransition,
    requestSceneTransition,
    seatedMode,
    setSeatedMode,
    activePanel,
    setActivePanel,
    cozyFireplaceMode,
    setCozyFireplaceMode,
    isMuted,
    toggleMute,
    isCinematic,
    justStayHere,
    enterJustStayHere,
    activeDiscovery,
    closeDiscovery,
    settings,
    activeGifts,
    discoveredGifts,
    resetGifts,
    focusState,
    triggerResetCamera,
    activeVisualEffect,
    setActiveVisualEffect,
    welcomeLetterState,
  } = useWorld();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [idleHintFade, setIdleHintFade] = useState(false);
  const [giftResetPrompt, setGiftResetPrompt] = useState(false);
  const idleRef = useRef(false);

  // Stand up with Escape when seated and no panel is open (or close an open discovery)
  useEffect(() => {
    if (seatedMode === 'none' && !activeDiscovery) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeDiscovery) {
          closeDiscovery();
        } else if (seatedMode !== 'none' && !activePanel) {
          setSeatedMode('none');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [seatedMode, activePanel, setSeatedMode, activeDiscovery, closeDiscovery]);

  useEffect(() => {
    if (discoveredGifts.length < activeGifts.length) {
      setGiftResetPrompt(false);
    }
  }, [discoveredGifts.length, activeGifts.length]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Softly dim bottom dock after inactivity without calling setState on every mouse move
  useEffect(() => {
    if (!entered) return;
    const goIdle = () => {
      idleRef.current = true;
      setIdleHintFade(true);
    };
    let timer = window.setTimeout(goIdle, 8000);
    const wake = () => {
      if (idleRef.current) {
        idleRef.current = false;
        setIdleHintFade(false);
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(goIdle, 8000);
    };
    window.addEventListener('pointermove', wake, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointermove', wake);
    };
  }, [entered]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.();
    } else {
      void document.exitFullscreen?.();
    }
  };

  if (
    !entered ||
    enteringTransition ||
    isCinematic ||
    justStayHere ||
    activeDiscovery !== null ||
    welcomeLetterState === 'reading'
  ) {
    return null;
  }

  if (cozyFireplaceMode) {
    return (
      <div className="fixed bottom-6 right-6 z-20 animate-gentle-in">
        <button
          onClick={() => setCozyFireplaceMode(false)}
          className="px-4 py-2 rounded-full bg-[#080f1d]/85 border border-[#ffd384]/25 text-[11px] tracking-[0.2em] uppercase text-[#f5efe6]/75 hover:text-[#f5efe6] hover:border-[#ffd384]/55 transition"
        >
          Exit Cozy Mode
        </button>
      </div>
    );
  }

  if (seatedMode !== 'none' && !activePanel) {
    const seatHint =
      seatedMode === 'firepit'
        ? 'Warming by the firepit · Drag to look around · Esc to stand'
        : 'Drag gently to look across the lake & sky · Esc to stand';
    return (
      <div className="fixed bottom-6 inset-x-0 z-20 flex items-center justify-between px-6 pointer-events-none animate-gentle-in">
        <div
          className="px-3.5 py-1.5 rounded-full bg-[#080f1d]/82 border border-[#f5efe6]/14 text-[11px] tracking-wider text-[#f5efe6]/70"
          style={{
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          {seatHint}
        </div>
        <button
          onClick={() => setSeatedMode('none')}
          className="pointer-events-auto px-4 py-2 rounded-full bg-[#080f1d]/88 border border-[#ffd384]/35 text-[11px] tracking-[0.2em] uppercase text-[#ffd384] hover:bg-[#121e36]/95 hover:border-[#ffd384]/65 transition"
          style={{
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          Stand Up
        </button>
      </div>
    );
  }

  const allGiftsFound = activeGifts.length > 0 && discoveredGifts.length >= activeGifts.length;

  const dockItems = [
    { id: 'fireplace' as const, label: 'Fireplace', icon: Flame },
    { id: 'tree' as const, label: 'Tree', icon: Trees },
    { id: 'advent' as const, label: 'Advent', icon: Calendar },
    { id: 'countdown' as const, label: 'Countdown', icon: Clock },
    { id: 'notes' as const, label: 'Notes', icon: BookOpen },
    { id: 'focus' as const, label: 'Focus', icon: Timer },
    { id: 'radio' as const, label: 'Radio', icon: Radio },
  ];

  return (
    <>
      {/* Top-Left Brand + Cabin Entry + Reset View */}
      <div className="fixed top-5 left-5 z-20 flex flex-wrap items-center gap-2.5">
        <button
          onClick={triggerResetCamera}
          className="px-4 py-2 rounded-full bg-[#070e1c]/86 border border-[#f5efe6]/14 flex items-center gap-2.5 hover:border-[#ffd384]/40 transition"
          title="Return to home view"
        >
          <span className="font-display text-base tracking-[0.25em] text-[#f5efe6]">DECEMBER</span>
        </button>

        <button
          disabled={cabinTransition !== 'idle'}
          onClick={() => requestSceneTransition(sceneMode === 'exterior' ? 'interior' : 'exterior')}
          className="px-3.5 py-2 rounded-full bg-[#070e1c]/86 border border-[#ffd384]/30 text-[11px] tracking-[0.16em] uppercase text-[#ffd384] hover:bg-[#121e36]/95 disabled:opacity-50 transition flex items-center gap-2"
        >
          <DoorOpen className="w-3.5 h-3.5" />
          {cabinTransition === 'entering'
            ? 'Entering...'
            : cabinTransition === 'exiting'
              ? 'Stepping Out...'
              : sceneMode === 'exterior'
                ? 'Enter Cabin'
                : 'Step Outside'}
        </button>

        <button
          disabled={cabinTransition !== 'idle'}
          onClick={enterJustStayHere}
          className="px-3.5 py-2 rounded-full bg-[#070e1c]/82 border border-[#f5efe6]/16 text-[11px] tracking-[0.14em] uppercase text-[#f5efe6]/85 hover:text-[#ffd384] hover:border-[#ffd384]/40 disabled:opacity-50 transition flex items-center gap-1.5"
          style={{
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
          title="Hide interface and rest in the winter world"
        >
          <Sparkles className="w-3 h-3 text-[#ffd384]/85" />
          Just Stay Here
        </button>

        {activePanel && (
          <button
            onClick={triggerResetCamera}
            className="px-3 py-2 rounded-full bg-[#070e1c]/86 border border-[#f5efe6]/15 text-[11px] tracking-[0.14em] uppercase text-[#f5efe6]/80 hover:text-[#f5efe6] transition flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset View
          </button>
        )}
      </div>

      {/* Top-Right Ambient Controls, Focus Indicator, Gifts, Settings */}
      <div className="fixed top-5 right-5 z-20 flex items-center gap-2">
        {focusState.isRunning && activePanel !== 'focus' && (
          <button
            onClick={() => setActivePanel('focus')}
            className="px-3.5 py-2 rounded-full bg-[#070e1c]/88 border border-[#ffd384]/35 text-xs text-[#ffd384] flex items-center gap-2"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#ffd384] animate-pulse" />
            <span className="font-mono">{formatClock(focusState.remainingSeconds)}</span>
          </button>
        )}

        {activeVisualEffect && (
          <button
            onClick={() => setActiveVisualEffect(null)}
            className="px-3 py-2 rounded-full bg-[#070e1c]/88 border border-[#ffd384]/30 text-[11px] text-[#ffd384] flex items-center gap-1.5 hover:bg-[#13203b]/95 transition"
            title="Clear special sky/snow effect"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline capitalize">{activeVisualEffect}</span>
          </button>
        )}

        <div className="relative">
          <button
            onClick={() => {
              if (allGiftsFound) setGiftResetPrompt((v) => !v);
            }}
            className={`px-3 py-2 rounded-full bg-[#070e1c]/86 border text-[11px] flex items-center gap-1.5 transition ${allGiftsFound
              ? 'border-[#ffd384]/45 text-[#ffd384] hover:bg-[#121e36]/95 cursor-pointer'
              : 'border-[#f5efe6]/14 text-[#f5efe6]/80 cursor-default'
              }`}
            title={
              allGiftsFound
                ? 'All gifts found — click to hide a fresh set'
                : 'Hidden Mystery Gifts found in the world'
            }
          >
            <Gift className="w-3.5 h-3.5 text-[#ffd384]" />
            <span>
              {discoveredGifts.length}/{activeGifts.length}
            </span>
          </button>

          {allGiftsFound && giftResetPrompt && (
            <div className="absolute right-0 mt-2 w-60 p-3.5 rounded-2xl bg-[#080f1e]/95 border border-[#ffd384]/30 shadow-[0_14px_40px_rgba(0,0,0,0.65)] text-left space-y-2.5 animate-gentle-in">
              <p className="text-xs text-[#f5efe6]/90 leading-relaxed">
                All {activeGifts.length} gifts discovered. Hide a fresh set of gifts across December?
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => setGiftResetPrompt(false)}
                  className="px-2.5 py-1 rounded-full text-[11px] text-[#f5efe6]/60 hover:text-[#f5efe6] transition"
                >
                  Keep
                </button>
                <button
                  onClick={() => {
                    resetGifts();
                    setGiftResetPrompt(false);
                  }}
                  className="px-3 py-1 rounded-full border border-[#ffd384]/50 bg-[#ffd384]/18 text-[11px] text-[#ffd384] hover:bg-[#ffd384]/28 transition"
                >
                  Reset Gifts
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={toggleMute}
          className="p-2.5 rounded-full bg-[#070e1c]/86 border border-[#f5efe6]/14 text-[#f5efe6]/80 hover:text-[#ffd384] hover:border-[#ffd384]/35 transition"
          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          title={isMuted ? 'Unmute audio' : 'Mute audio'}
        >
          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          onClick={() => setActivePanel(activePanel === 'settings' ? null : 'settings')}
          className={`p-2.5 rounded-full bg-[#070e1c]/86 border transition ${activePanel === 'settings'
            ? 'border-[#ffd384]/60 text-[#ffd384]'
            : 'border-[#f5efe6]/14 text-[#f5efe6]/80 hover:text-[#ffd384] hover:border-[#ffd384]/35'
            }`}
          aria-label="Settings"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>

        <button
          onClick={toggleFullscreen}
          className="hidden sm:flex p-2.5 rounded-full bg-[#070e1c]/86 border border-[#f5efe6]/14 text-[#f5efe6]/80 hover:text-[#ffd384] hover:border-[#ffd384]/35 transition"
          aria-label="Toggle fullscreen"
          title="Toggle fullscreen"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Subtle Bottom Quick-Access Dock */}
      <div
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-20 transition-opacity duration-500 ${idleHintFade && !activePanel ? 'opacity-82 hover:opacity-100' : 'opacity-100'
          }`}
      >
        <div
          id="december-bottom-dock"
          className="px-2.5 py-1.5 rounded-full bg-[#060c1a]/84 border border-[#ffd384]/24 shadow-[0_14px_42px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,235,196,0.09)] flex items-center gap-1"
          style={{
            backdropFilter: 'blur(14px) saturate(130%)',
            WebkitBackdropFilter: 'blur(14px) saturate(130%)',
          }}
        >
          {dockItems.map(({ id, label, icon: Icon }) => {
            const active = activePanel === id;
            const showMusicPulse = id === 'radio' && settings.musicEnabled && !isMuted;
            return (
              <button
                key={id}
                onClick={() => setActivePanel(active ? null : id)}
                className={`px-3 py-1.5 rounded-full text-[11px] tracking-wider font-medium flex items-center gap-1.5 transition ${active
                  ? 'bg-[#ffd384]/22 text-[#ffd384] border border-[#ffd384]/50'
                  : 'text-[#f5efe6]/90 hover:text-[#ffffff] hover:bg-[#f5efe6]/8 border border-transparent'
                  }`}
                title={label}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{label}</span>
                {showMusicPulse && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ffd384] animate-pulse" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
