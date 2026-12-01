import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type {
  ActivePanel,
  CabinTransitionState,
  DiscoveryMemory,
  FireIntensity,
  FocusState,
  HoverTarget,
  NoteEntry,
  OrnamentFinish,
  RadioStationId,
  SceneMode,
  SeatedMode,
  TreeConfig,
  TreeEditMode,
  VisualEffectType,
  WelcomeLetterState,
  WishStar,
  WorldSettings,
} from '../types/world';
import { loadStorage, saveStorage } from '../utils/storage';
import { detectDefaultQuality, prefersReducedMotion, QUALITY_PRESETS } from '../utils/quality';
import { soundEngine } from '../audio/soundEngine';
import { getStationTracks, getTrackById, RADIO_STATIONS } from '../audio/radioCatalog';
import { ambientEventManager } from '../events/ambientEventManager';
import { generateBalancedOrnaments, MAX_ORNAMENTS } from '../three/ornamentPlacement';
import {
  DEFAULT_INITIAL_GIFTS,
  generateNextGiftSet,
  type MysteryGiftDef,
} from '../data/mysteryGifts';

const DETECTED_QUALITY = detectDefaultQuality();

const DEFAULT_SETTINGS: WorldSettings = {
  snowEnabled: true,
  snowIntensity: 'normal',
  snowType: 'flakes',
  windMode: 'none',
  musicEnabled: true,
  ambientEnabled: true,
  masterVolume: 0.72,
  fireplaceVolume: 0.7,
  windVolume: 0.45,
  snowVolume: 0.4,
  musicVolume: 0.58,
  quality: DETECTED_QUALITY,
  bloomEnabled: QUALITY_PRESETS[DETECTED_QUALITY].enableBloom,
  shadowsEnabled: QUALITY_PRESETS[DETECTED_QUALITY].enableShadows,
  motionEnabled: !prefersReducedMotion(),
  cameraSensitivity: 0.8,
  showPerfOverlay: false,
  skyEventsEnabled: true,
  afkCinematicEnabled: true,
};

const DEFAULT_TREE_CONFIG: TreeConfig = {
  ornaments: generateBalancedOrnaments(18, 202612),
  lightsEnabled: true,
  lightTheme: 'warmGold',
  ribbonEnabled: true,
  ribbonColor: '#d9a441',
  topperStyle: 'star',
};

const DEFAULT_NOTES: NoteEntry[] = [
  {
    id: 'starter-wish',
    category: 'wishes',
    title: 'A Peaceful December',
    content: 'Slow evenings by the fire, crisp snowfall outside the glass, and warm moments with everyone we hold dear.',
    updatedAt: Date.now() - 86400000,
  },
  {
    id: 'starter-wishlist',
    category: 'wishlist',
    title: 'Wool Blanket & Spiced Tea',
    content: 'A heavy knit throw for reading by the window and cinnamon-orange winter tea.',
    checked: false,
    updatedAt: Date.now() - 3600000,
  },
];

const DEFAULT_FOCUS: FocusState = {
  mode: 'focus',
  isRunning: false,
  remainingSeconds: 25 * 60,
  focusDuration: 25 * 60,
  breakDuration: 5 * 60,
  completedSessions: 0,
};

interface WorldContextValue {
  entered: boolean;
  enteringTransition: boolean;
  enterWorld: () => void;
  skipIntroTransition: () => void;
  sceneMode: SceneMode;
  setSceneMode: (mode: SceneMode) => void;
  cabinTransition: CabinTransitionState;
  transitionFade: number;
  requestSceneTransition: (target: SceneMode) => void;
  seatedMode: SeatedMode;
  setSeatedMode: (mode: SeatedMode) => void;
  activePanel: ActivePanel;
  setActivePanel: (panel: ActivePanel) => void;
  cozyFireplaceMode: boolean;
  setCozyFireplaceMode: (v: boolean) => void;
  fireIntensity: FireIntensity;
  setFireIntensity: (v: FireIntensity) => void;
  fireFuel: number;
  restockTrigger: number;
  restockFire: () => void;
  settings: WorldSettings;
  updateSettings: (patch: Partial<WorldSettings>) => void;
  isMuted: boolean;
  toggleMute: () => void;
  treeConfig: TreeConfig;
  updateTreeConfig: (patch: Partial<TreeConfig>) => void;
  addOrnament: (pos: [number, number, number], color: string, finish: OrnamentFinish, size?: number) => void;
  removeOrnament: (id: string) => void;
  randomizeTree: () => void;
  clearOrnaments: () => void;
  treeEditMode: TreeEditMode;
  setTreeEditMode: (m: TreeEditMode) => void;
  selectedOrnamentColor: string;
  setSelectedOrnamentColor: (c: string) => void;
  selectedOrnamentFinish: OrnamentFinish;
  setSelectedOrnamentFinish: (f: OrnamentFinish) => void;
  notes: NoteEntry[];
  addNote: (entry: Omit<NoteEntry, 'id' | 'updatedAt'>) => void;
  updateNote: (id: string, patch: Partial<NoteEntry>) => void;
  deleteNote: (id: string) => void;
  focusState: FocusState;
  startFocus: () => void;
  pauseFocus: () => void;
  resetFocus: () => void;
  switchFocusMode: (mode: 'focus' | 'break') => void;
  setFocusDurations: (focusMins: number, breakMins: number) => void;
  openedAdventDays: number[];
  selectedAdventDay: number | null;
  setSelectedAdventDay: (d: number | null) => void;
  openAdventDay: (day: number) => void;
  adventPreviewMode: boolean;
  setAdventPreviewMode: (v: boolean) => void;
  activeGifts: MysteryGiftDef[];
  giftRound: number;
  discoveredGifts: string[];
  activeGiftId: string | null;
  setActiveGiftId: (id: string | null) => void;
  discoverGift: (id: string) => void;
  resetGifts: () => void;
  activeVisualEffect: VisualEffectType;
  setActiveVisualEffect: (e: VisualEffectType) => void;
  wishStars: WishStar[];
  selectedWishId: string | null;
  setSelectedWishId: (id: string | null) => void;
  addWishStar: (text: string) => void;
  deleteWishStar: (id: string) => void;
  resetCameraTrigger: number;
  triggerResetCamera: () => void;
  isTabHidden: boolean;
  isCinematic: boolean;
  startCinematic: (source?: 'afk' | 'manual') => void;
  stopCinematic: () => void;
  justStayHere: boolean;
  enterJustStayHere: () => void;
  exitJustStayHere: () => void;
  activeDiscovery: DiscoveryMemory | null;
  openDiscovery: (discovery: DiscoveryMemory) => void;
  closeDiscovery: () => void;
  cabinCandleMode: boolean;
  toggleCabinCandleMode: () => void;
  radioStationId: RadioStationId;
  radioTrackId: string;
  radioRepeat: boolean;
  selectRadioStation: (stationId: RadioStationId) => void;
  selectRadioTrack: (trackId: string) => void;
  nextRadioTrack: () => void;
  prevRadioTrack: () => void;
  toggleRadioPlay: () => void;
  setRadioRepeat: (repeat: boolean) => void;
  seekRadioTrack: (seconds: number) => void;
  welcomeLetterState: WelcomeLetterState;
  dismissWelcomeLetter: () => void;
}

const WorldContext = createContext<WorldContextValue | null>(null);
const HoverValueContext = createContext<HoverTarget | null>(null);
const HoverSetterContext = createContext<(target: HoverTarget | null) => void>(() => {});

export const WorldProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [entered, setEntered] = useState(false);
  const [enteringTransition, setEnteringTransition] = useState(false);
  const [sceneMode, setSceneModeState] = useState<SceneMode>('exterior');
  const [cabinTransition, setCabinTransition] = useState<CabinTransitionState>('idle');
  const [transitionFade, setTransitionFade] = useState(0);
  const transitionLockRef = useRef(false);
  const transitionTimersRef = useRef<number[]>([]);

  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [seatedMode, setSeatedModeState] = useState<SeatedMode>('none');
  const [hoverTarget, setHoverTarget] = useState<HoverTarget | null>(null);
  const [cozyFireplaceMode, setCozyFireplaceMode] = useState(false);
  const [fireIntensity, setFireIntensityState] = useState<FireIntensity>('cozy');
  const [fireFuel, setFireFuel] = useState<number>(0.78);
  const [restockTrigger, setRestockTrigger] = useState(0);

  const [isMuted, setIsMuted] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [resetCameraTrigger, setResetCameraTrigger] = useState(0);
  const [isCinematic, setIsCinematic] = useState(false);
  const [justStayHere, setJustStayHere] = useState(false);
  const [activeDiscovery, setActiveDiscovery] = useState<DiscoveryMemory | null>(null);
  const [cabinCandleMode, setCabinCandleMode] = useState(false);
  const lastActivityRef = useRef<number>(Date.now());
  const cinematicStartedAtRef = useRef<number>(0);
  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);

  const [radioStationId, setRadioStationId] = useState<RadioStationId>(() => {
    try {
      const saved = sessionStorage.getItem('december_radio_station') as RadioStationId | null;
      if (saved && RADIO_STATIONS.some((s) => s.id === saved)) return saved;
    } catch {
      // ignore sessionStorage blocks
    }
    return 'winter-dreams';
  });
  const [radioTrackId, setRadioTrackId] = useState<string>(() => {
    try {
      const savedStation = sessionStorage.getItem('december_radio_station') as RadioStationId | null;
      const savedTrack = sessionStorage.getItem('december_radio_track');
      if (savedTrack) {
        const found = getTrackById(savedTrack);
        if (!savedStation || found.stationId === savedStation) return found.id;
      }
      if (savedStation && RADIO_STATIONS.some((s) => s.id === savedStation)) {
        return getStationTracks(savedStation)[0]?.id ?? 'wd-snowman';
      }
    } catch {
      // ignore sessionStorage blocks
    }
    return 'wd-snowman';
  });
  const [radioRepeat, setRadioRepeatState] = useState(false);
  const [welcomeLetterState, setWelcomeLetterState] = useState<WelcomeLetterState>('hidden');
  const welcomeLetterTimerRef = useRef<number | null>(null);

  const [settings, setSettings] = useState<WorldSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadStorage<Partial<WorldSettings>>('settings_v3', {}),
  }));

  const [treeConfig, setTreeConfig] = useState<TreeConfig>(() => {
    const saved = loadStorage<Partial<TreeConfig>>('tree', {});
    const isLegacyStarter =
      Array.isArray(saved.ornaments) &&
      saved.ornaments.length === 18 &&
      saved.ornaments.every((o) => o.id.startsWith('starter-') && !o.id.startsWith('starter-202612'));
    const ornaments = isLegacyStarter || !Array.isArray(saved.ornaments)
      ? DEFAULT_TREE_CONFIG.ornaments
      : saved.ornaments.slice(0, MAX_ORNAMENTS);
    return {
      ...DEFAULT_TREE_CONFIG,
      ...saved,
      ornaments,
    };
  });

  const [treeEditMode, setTreeEditMode] = useState<TreeEditMode>('add');
  const [selectedOrnamentColor, setSelectedOrnamentColor] = useState('#b8292f');
  const [selectedOrnamentFinish, setSelectedOrnamentFinish] = useState<OrnamentFinish>('gloss');

  const [notes, setNotes] = useState<NoteEntry[]>(() =>
    loadStorage<NoteEntry[]>('notes', DEFAULT_NOTES),
  );

  const [focusState, setFocusState] = useState<FocusState>(() => ({
    ...DEFAULT_FOCUS,
    ...loadStorage<Partial<FocusState>>('focus', {}),
    isRunning: false,
  }));

  const [openedAdventDays, setOpenedAdventDays] = useState<number[]>(() =>
    loadStorage<number[]>('advent_opened', []),
  );
  const [selectedAdventDay, setSelectedAdventDay] = useState<number | null>(null);
  const [adventPreviewMode, setAdventPreviewMode] = useState(false);

  const [giftRound, setGiftRound] = useState<number>(() =>
    loadStorage<number>('gifts_round_v2', 1),
  );
  const [activeGifts, setActiveGifts] = useState<MysteryGiftDef[]>(() => {
    const saved = loadStorage<MysteryGiftDef[] | null>('gifts_active_v2', null);
    return Array.isArray(saved) && saved.length === 5 ? saved : DEFAULT_INITIAL_GIFTS;
  });
  const [discoveredGifts, setDiscoveredGifts] = useState<string[]>(() => {
    const savedGifts = loadStorage<MysteryGiftDef[] | null>('gifts_active_v2', null);
    const activeIds = new Set(
      (Array.isArray(savedGifts) && savedGifts.length === 5 ? savedGifts : DEFAULT_INITIAL_GIFTS).map(
        (g) => g.id,
      ),
    );
    return loadStorage<string[]>('gifts_discovered', []).filter((id) => activeIds.has(id));
  });
  const [activeGiftId, setActiveGiftId] = useState<string | null>(null);
  const [activeVisualEffect, setActiveVisualEffect] = useState<VisualEffectType>(null);
  const [wishStars, setWishStars] = useState<WishStar[]>(() =>
    loadStorage<WishStar[]>('wish_stars', []),
  );
  const [selectedWishId, setSelectedWishId] = useState<string | null>(null);

  useEffect(() => {
    saveStorage('settings_v3', settings);
    if (entered) {
      soundEngine.applySettings(settings, fireIntensity);
    }
  }, [settings, fireIntensity, entered]);

  useEffect(() => {
    if (!entered) return;
    if (sceneMode === 'interior') {
      soundEngine.setAmbienceProfile('default');
    } else if (seatedMode === 'lakeside') {
      soundEngine.setAmbienceProfile('lakeside');
    } else if (seatedMode === 'firepit') {
      soundEngine.setAmbienceProfile('firepit');
    } else {
      soundEngine.setAmbienceProfile('default');
    }
  }, [entered, sceneMode, seatedMode]);

  useEffect(() => {
    saveStorage('tree', treeConfig);
  }, [treeConfig]);

  useEffect(() => {
    saveStorage('notes', notes);
  }, [notes]);

  useEffect(() => {
    saveStorage('advent_opened', openedAdventDays);
  }, [openedAdventDays]);

  useEffect(() => {
    saveStorage('gifts_discovered', discoveredGifts);
  }, [discoveredGifts]);

  useEffect(() => {
    saveStorage('gifts_active_v2', activeGifts);
    saveStorage('gifts_round_v2', giftRound);
  }, [activeGifts, giftRound]);

  useEffect(() => {
    saveStorage('wish_stars', wishStars);
  }, [wishStars]);

  useEffect(() => {
    ambientEventManager.configure({
      enabled: settings.skyEventsEnabled !== false,
      paused: !entered || isTabHidden,
      reducedMotion: !settings.motionEnabled,
    });
  }, [settings.skyEventsEnabled, settings.motionEnabled, entered, isTabHidden]);

  useEffect(() => {
    saveStorage('focus', {
      ...focusState,
      isRunning: false,
    });
  }, [focusState.completedSessions, focusState.focusDuration, focusState.breakDuration, focusState.mode]);

  useEffect(() => {
    const onVis = () => {
      const hidden = document.visibilityState === 'hidden';
      setIsTabHidden(hidden);
      soundEngine.setTabPaused(hidden);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  // Gentle cozy fuel decay while active (never drops below 0.22 so the fire stays alive)
  useEffect(() => {
    if (!entered || isTabHidden) return;
    const id = window.setInterval(() => {
      setFireFuel((prev) => Math.max(0.22, prev - 0.006));
    }, 2000);
    return () => window.clearInterval(id);
  }, [entered, isTabHidden]);

  // Clear transition timers on unmount
  useEffect(() => {
    return () => {
      transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
      if (welcomeLetterTimerRef.current !== null) {
        window.clearTimeout(welcomeLetterTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!focusState.isRunning) return;
    let lastTick = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const elapsedSec = Math.floor((now - lastTick) / 1000);
      if (elapsedSec < 1) return;
      lastTick = now;

      setFocusState((prev) => {
        if (!prev.isRunning) return prev;
        const nextRemaining = prev.remainingSeconds - elapsedSec;
        if (nextRemaining <= 0) {
          soundEngine.playChime();
          const nextMode = prev.mode === 'focus' ? 'break' : 'focus';
          const nextDur = nextMode === 'focus' ? prev.focusDuration : prev.breakDuration;
          return {
            ...prev,
            isRunning: false,
            mode: nextMode,
            remainingSeconds: nextDur,
            completedSessions: prev.mode === 'focus' ? prev.completedSessions + 1 : prev.completedSessions,
          };
        }
        return { ...prev, remainingSeconds: nextRemaining };
      });
    }, 500);
    return () => window.clearInterval(interval);
  }, [focusState.isRunning]);

  // Synchronize radio state, session persistence, playback arbitration, and auto-advance
  useEffect(() => {
    try {
      sessionStorage.setItem('december_radio_station', radioStationId);
      sessionStorage.setItem('december_radio_track', radioTrackId);
    } catch {
      // ignore sessionStorage blocks
    }
    const track = getTrackById(radioTrackId);
    soundEngine.setRadioTrack(track.id, false);
    soundEngine.setExternalEmbedActive(false);
  }, [radioStationId, radioTrackId]);

  useEffect(() => {
    soundEngine.setRepeatMode(radioRepeat);
  }, [radioRepeat]);

  const selectRadioTrack = useCallback(
    (trackId: string) => {
      const track = getTrackById(trackId);
      setRadioStationId(track.stationId);
      setRadioTrackId(track.id);
      soundEngine.unlockAndStart(settings, fireIntensity);
      soundEngine.setRadioTrack(track.id, true);
      soundEngine.setExternalEmbedActive(false);
      soundEngine.setRadioPlaying(true);
      if (!settings.musicEnabled) {
        setSettings((prev) => ({ ...prev, musicEnabled: true }));
      }
    },
    [settings, fireIntensity],
  );

  const selectRadioStation = useCallback(
    (stationId: RadioStationId) => {
      const tracks = getStationTracks(stationId);
      const firstTrack = tracks[0];
      if (stationId !== radioStationId) {
        soundEngine.unlockAndStart(settings, fireIntensity);
        soundEngine.playTuningStatic();
      }
      setRadioStationId(stationId);
      if (firstTrack) {
        setRadioTrackId(firstTrack.id);
        soundEngine.unlockAndStart(settings, fireIntensity);
        soundEngine.setRadioTrack(firstTrack.id, true);
        soundEngine.setExternalEmbedActive(false);
      }
    },
    [settings, fireIntensity, radioStationId],
  );

  const stepRadioTrack = useCallback(
    (delta: 1 | -1) => {
      const tracks = getStationTracks(radioStationId);
      if (tracks.length === 0) return;
      const idx = tracks.findIndex((t) => t.id === radioTrackId);
      const curIdx = idx >= 0 ? idx : 0;
      const nextIdx = (curIdx + delta + tracks.length) % tracks.length;
      const target = tracks[nextIdx];
      setRadioTrackId(target.id);
      soundEngine.unlockAndStart(settings, fireIntensity);
      soundEngine.setRadioTrack(target.id, true);
      soundEngine.setExternalEmbedActive(false);
    },
    [radioStationId, radioTrackId, settings, fireIntensity],
  );

  const nextRadioTrack = useCallback(() => stepRadioTrack(1), [stepRadioTrack]);
  const prevRadioTrack = useCallback(() => stepRadioTrack(-1), [stepRadioTrack]);

  const seekRadioTrack = useCallback((seconds: number) => {
    soundEngine.seekTrack(seconds);
  }, []);

  const toggleRadioPlay = useCallback(() => {
    soundEngine.unlockAndStart(settings, fireIntensity);
    setSettings((prev) => {
      const nextEnabled = !prev.musicEnabled;
      soundEngine.setRadioPlaying(nextEnabled);
      return { ...prev, musicEnabled: nextEnabled };
    });
  }, [settings, fireIntensity]);

  const setRadioRepeat = useCallback((repeat: boolean) => {
    setRadioRepeatState(repeat);
    soundEngine.setRepeatMode(repeat);
  }, []);

  useEffect(() => {
    soundEngine.setRadioPlaying(settings.musicEnabled);
  }, [settings.musicEnabled]);

  useEffect(() => {
    soundEngine.onTrackEnded(() => {
      stepRadioTrack(1);
    });
    return () => soundEngine.onTrackEnded(null);
  }, [stepRadioTrack]);

  const enterWorld = useCallback(() => {
    soundEngine.unlockAndStart(settings, fireIntensity);
    setEnteringTransition(true);
    setEntered(true);
    const hasSeenLetter = loadStorage<boolean>('welcome_letter_seen', false);
    if (!hasSeenLetter) {
      setWelcomeLetterState('reading');
    }
    window.setTimeout(() => {
      setEnteringTransition(false);
    }, 1800);
  }, [settings, fireIntensity]);

  const dismissWelcomeLetter = useCallback(() => {
    if (welcomeLetterState !== 'reading') return;
    saveStorage('welcome_letter_seen', true);
    setWelcomeLetterState('floating');
    lastActivityRef.current = Date.now();
    if (welcomeLetterTimerRef.current !== null) {
      window.clearTimeout(welcomeLetterTimerRef.current);
    }
    welcomeLetterTimerRef.current = window.setTimeout(() => {
      setWelcomeLetterState('hidden');
      welcomeLetterTimerRef.current = null;
    }, 2600);
  }, [welcomeLetterState]);

  const skipIntroTransition = useCallback(() => {
    setEnteringTransition(false);
  }, []);

  const setSeatedMode = useCallback((mode: SeatedMode) => {
    setSeatedModeState(mode);
    if (mode !== 'none') {
      setIsCinematic(false);
      setJustStayHere(false);
      setActivePanel(null);
      setActiveDiscovery(null);
      setHoverTarget(null);
      setCozyFireplaceMode(false);
    }
  }, []);

  const setSceneMode = useCallback((mode: SceneMode) => {
    setSceneModeState(mode);
    setSeatedModeState('none');
    setHoverTarget(null);
    setActivePanel(null);
    setCozyFireplaceMode(false);
  }, []);

  /**
   * Cinematic cabin entry/exit sequence:
   * 1. Locks OrbitControls and glides camera smoothly to doorway.
   * 2. Applies brief 280ms dark doorway veil at the threshold (no abrupt teleport).
   * 3. Switches scene behind veil, fades back in, and finishes smooth glide inside/outside.
   */
  const requestSceneTransition = useCallback(
    (target: SceneMode) => {
      if (transitionLockRef.current || target === sceneMode) return;
      transitionLockRef.current = true;
      transitionTimersRef.current.forEach((id) => window.clearTimeout(id));
      transitionTimersRef.current = [];

      setSeatedModeState('none');
      setActivePanel(null);
      setHoverTarget(null);
      setCozyFireplaceMode(false);
      setEnteringTransition(false);
      document.body.style.cursor = 'auto';

      setCabinTransition(target === 'interior' ? 'entering' : 'exiting');

      const t1 = window.setTimeout(() => {
        setTransitionFade(1);
      }, 780);

      const t2 = window.setTimeout(() => {
        setSceneModeState(target);
      }, 1090);

      const t3 = window.setTimeout(() => {
        setTransitionFade(0);
      }, 1180);

      const t4 = window.setTimeout(() => {
        setCabinTransition('idle');
        transitionLockRef.current = false;
      }, 1780);

      transitionTimersRef.current = [t1, t2, t3, t4];
    },
    [sceneMode],
  );

  const setFireIntensity = useCallback((intensity: FireIntensity) => {
    setFireIntensityState(intensity);
    setFireFuel(intensity === 'roaring' ? 1.0 : intensity === 'cozy' ? 0.78 : 0.35);
  }, []);

  const restockFire = useCallback(() => {
    setFireFuel((prev) => Math.min(1.0, prev + 0.36));
    setFireIntensityState((prev) => (prev === 'embers' ? 'cozy' : prev === 'cozy' ? 'roaring' : prev));
    setRestockTrigger((n) => n + 1);
    soundEngine.playWoodAdd();
  }, []);

  const updateSettings = useCallback((patch: Partial<WorldSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const updateTreeConfig = useCallback((patch: Partial<TreeConfig>) => {
    setTreeConfig((prev) => ({ ...prev, ...patch }));
  }, []);

  const addOrnament = useCallback(
    (position: [number, number, number], color: string, finish: OrnamentFinish, size = 0.092) => {
      setTreeConfig((prev) => {
        if (prev.ornaments.length >= MAX_ORNAMENTS) return prev;
        return {
          ...prev,
          ornaments: [
            ...prev.ornaments,
            {
              id: `orn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              position,
              color,
              size,
              finish,
            },
          ],
        };
      });
    },
    [],
  );

  const removeOrnament = useCallback((id: string) => {
    setTreeConfig((prev) => ({
      ...prev,
      ornaments: prev.ornaments.filter((o) => o.id !== id),
    }));
  }, []);

  const randomizeTree = useCallback(() => {
    const items = generateBalancedOrnaments(24);
    setTreeConfig((prev) => ({ ...prev, ornaments: items }));
  }, []);

  const clearOrnaments = useCallback(() => {
    setTreeConfig((prev) => ({ ...prev, ornaments: [] }));
  }, []);

  const addNote = useCallback((entry: Omit<NoteEntry, 'id' | 'updatedAt'>) => {
    setNotes((prev) => [
      {
        ...entry,
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        updatedAt: Date.now(),
      },
      ...prev,
    ]);
  }, []);

  const updateNote = useCallback((id: string, patch: Partial<NoteEntry>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
    );
  }, []);

  const deleteNote = useCallback((id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const startFocus = useCallback(() => {
    soundEngine.unlockAndStart(settings, fireIntensity);
    setFocusState((prev) => ({ ...prev, isRunning: true }));
  }, [settings, fireIntensity]);

  const pauseFocus = useCallback(() => {
    setFocusState((prev) => ({ ...prev, isRunning: false }));
  }, []);

  const resetFocus = useCallback(() => {
    setFocusState((prev) => ({
      ...prev,
      isRunning: false,
      remainingSeconds: prev.mode === 'focus' ? prev.focusDuration : prev.breakDuration,
    }));
  }, []);

  const switchFocusMode = useCallback((mode: 'focus' | 'break') => {
    setFocusState((prev) => ({
      ...prev,
      mode,
      isRunning: false,
      remainingSeconds: mode === 'focus' ? prev.focusDuration : prev.breakDuration,
    }));
  }, []);

  const setFocusDurations = useCallback((focusMins: number, breakMins: number) => {
    setFocusState((prev) => {
      const fSec = Math.max(1, focusMins) * 60;
      const bSec = Math.max(1, breakMins) * 60;
      return {
        ...prev,
        isRunning: false,
        focusDuration: fSec,
        breakDuration: bSec,
        remainingSeconds: prev.mode === 'focus' ? fSec : bSec,
      };
    });
  }, []);

  const openAdventDay = useCallback((day: number) => {
    setSelectedAdventDay(day);
    setOpenedAdventDays((prev) => (prev.includes(day) ? prev : [...prev, day]));
    soundEngine.playChime();
  }, []);

  const discoverGift = useCallback((id: string) => {
    setDiscoveredGifts((prev) => {
      const next = prev.includes(id) ? prev : [...prev, id];
      if (!prev.includes(id) && next.length === 5) {
        soundEngine.playGrandChime();
      } else {
        soundEngine.playChime();
      }
      return next;
    });
    setActiveGiftId(id);
    setActivePanel('gift');
  }, []);

  const resetGifts = useCallback(() => {
    setActiveGifts((prev) =>
      generateNextGiftSet(
        prev.map((g) => g.slotId),
        prev.map((g) => g.title),
        giftRound + 1,
      ),
    );
    setGiftRound((r) => r + 1);
    setDiscoveredGifts([]);
    setActiveGiftId(null);
    setActivePanel((cur) => (cur === 'gift' ? null : cur));
    soundEngine.playChime();
  }, [giftRound]);

  const triggerResetCamera = useCallback(() => {
    if (transitionLockRef.current) return;
    setIsCinematic(false);
    setJustStayHere(false);
    setSeatedModeState('none');
    setActivePanel(null);
    setActiveDiscovery(null);
    setCozyFireplaceMode(false);
    setResetCameraTrigger((n) => n + 1);
  }, []);

  const startCinematic = useCallback((source: 'afk' | 'manual' = 'manual') => {
    if (!entered || cabinTransition !== 'idle') return;
    cinematicStartedAtRef.current = source === 'manual' ? Date.now() + 650 : Date.now();
    setActivePanel(null);
    setHoverTarget(null);
    setCozyFireplaceMode(false);
    setIsCinematic(true);
  }, [entered, cabinTransition]);

  const stopCinematic = useCallback(() => {
    lastActivityRef.current = Date.now();
    setIsCinematic(false);
  }, []);

  const enterJustStayHere = useCallback(() => {
    if (!entered || cabinTransition !== 'idle') return;
    lastActivityRef.current = Date.now();
    setIsCinematic(false);
    setSeatedModeState('none');
    setActivePanel(null);
    setActiveDiscovery(null);
    setHoverTarget(null);
    setCozyFireplaceMode(false);
    setJustStayHere(true);
  }, [entered, cabinTransition]);

  const exitJustStayHere = useCallback(() => {
    lastActivityRef.current = Date.now();
    setJustStayHere(false);
  }, []);

  const openDiscovery = useCallback((discovery: DiscoveryMemory) => {
    lastActivityRef.current = Date.now();
    setIsCinematic(false);
    setJustStayHere(false);
    setActivePanel(null);
    setHoverTarget(null);
    setActiveDiscovery(discovery);
    soundEngine.playChime();
  }, []);

  const closeDiscovery = useCallback(() => {
    lastActivityRef.current = Date.now();
    setActiveDiscovery(null);
  }, []);

  const toggleCabinCandleMode = useCallback(() => {
    soundEngine.unlockAndStart(settings, fireIntensity);
    soundEngine.playWoodAdd();
    setCabinCandleMode((v) => !v);
  }, [settings, fireIntensity]);

  // Cancel cinematic immediately if any modal/panel or cabin transition opens
  useEffect(() => {
    if (activePanel !== null || activeDiscovery !== null || cabinTransition !== 'idle' || cozyFireplaceMode) {
      lastActivityRef.current = Date.now();
      if (isCinematic) {
        setIsCinematic(false);
      }
      if (justStayHere) {
        setJustStayHere(false);
      }
    }
  }, [activePanel, activeDiscovery, cabinTransition, cozyFireplaceMode, isCinematic, justStayHere]);

  // Disable AFK cinematic immediately if user turns setting off
  useEffect(() => {
    if (settings.afkCinematicEnabled === false && isCinematic) {
      setIsCinematic(false);
    }
  }, [settings.afkCinematicEnabled, isCinematic]);

  // Genuine AFK inactivity tracking (triggers after ~48s idle when world is free & uninterrupted interruption on activity)
  useEffect(() => {
    if (!entered) return;

    const recordActivity = (e?: Event) => {
      const now = Date.now();
      lastActivityRef.current = now;

      if (isCinematic) {
        if (now < cinematicStartedAtRef.current) return;
        if (e && e.type === 'pointermove') {
          const pe = e as PointerEvent;
          const prev = lastPointerRef.current;
          lastPointerRef.current = { x: pe.clientX, y: pe.clientY };
          if (prev && Math.hypot(pe.clientX - prev.x, pe.clientY - prev.y) < 5) {
            return;
          }
        }
        setIsCinematic(false);
      } else if (e && e.type === 'pointermove') {
        const pe = e as PointerEvent;
        lastPointerRef.current = { x: pe.clientX, y: pe.clientY };
      }
    };

    const opts: AddEventListenerOptions = { passive: true, capture: true };
    window.addEventListener('pointermove', recordActivity, opts);
    window.addEventListener('pointerdown', recordActivity, opts);
    window.addEventListener('wheel', recordActivity, opts);
    window.addEventListener('keydown', recordActivity, opts);
    window.addEventListener('touchstart', recordActivity, opts);

    const idleCheck = window.setInterval(() => {
      if (
        isCinematic ||
        justStayHere ||
        enteringTransition ||
        welcomeLetterState !== 'hidden' ||
        isTabHidden ||
        settings.afkCinematicEnabled === false ||
        cabinTransition !== 'idle' ||
        activePanel !== null ||
        activeDiscovery !== null ||
        seatedMode !== 'none' ||
        focusState.isRunning ||
        cozyFireplaceMode
      ) {
        if (
          justStayHere ||
          activePanel !== null ||
          activeDiscovery !== null ||
          seatedMode !== 'none' ||
          focusState.isRunning ||
          cozyFireplaceMode ||
          welcomeLetterState !== 'hidden'
        ) {
          lastActivityRef.current = Date.now();
        }
        return;
      }
      if (Date.now() - lastActivityRef.current >= 48_000) {
        cinematicStartedAtRef.current = Date.now();
        setHoverTarget(null);
        setIsCinematic(true);
      }
    }, 1000);

    return () => {
      window.removeEventListener('pointermove', recordActivity, opts);
      window.removeEventListener('pointerdown', recordActivity, opts);
      window.removeEventListener('wheel', recordActivity, opts);
      window.removeEventListener('keydown', recordActivity, opts);
      window.removeEventListener('touchstart', recordActivity, opts);
      window.clearInterval(idleCheck);
    };
  }, [
    entered,
    enteringTransition,
    welcomeLetterState,
    isTabHidden,
    isCinematic,
    justStayHere,
    settings.afkCinematicEnabled,
    cabinTransition,
    activePanel,
    activeDiscovery,
    seatedMode,
    focusState.isRunning,
    cozyFireplaceMode,
  ]);

  const addWishStar = useCallback((rawText: string) => {
    const text = rawText.trim();
    if (!text) return;
    const tints = ['#fff4d2', '#ffe4a8', '#e8f2ff', '#ffd79a'];
    // Place gently across the upper northern sky hemisphere so it's visible above the pines
    const azimuth = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
    const elevation = 0.36 + Math.random() * 0.62;
    const r = 74;
    const x = Math.cos(elevation) * Math.cos(azimuth) * r;
    const y = Math.sin(elevation) * r;
    const z = Math.cos(elevation) * Math.sin(azimuth) * r;
    const star: WishStar = {
      id: `wish-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text,
      createdAt: Date.now(),
      position: [x, y, z],
      tint: tints[Math.floor(Math.random() * tints.length)],
    };
    setWishStars((prev) => [star, ...prev]);
    setSelectedWishId(star.id);
    soundEngine.playChime();
  }, []);

  const deleteWishStar = useCallback((id: string) => {
    setWishStars((prev) => prev.filter((w) => w.id !== id));
    setSelectedWishId((prev) => (prev === id ? null : prev));
  }, []);

  const value = useMemo<WorldContextValue>(
    () => ({
      entered,
      enteringTransition,
      enterWorld,
      skipIntroTransition,
      sceneMode,
      setSceneMode,
      cabinTransition,
      transitionFade,
      requestSceneTransition,
      seatedMode,
      setSeatedMode,
      activePanel,
      setActivePanel,
      cozyFireplaceMode,
      setCozyFireplaceMode,
      fireIntensity,
      setFireIntensity,
      fireFuel,
      restockTrigger,
      restockFire,
      settings,
      updateSettings,
      isMuted,
      toggleMute,
      treeConfig,
      updateTreeConfig,
      addOrnament,
      removeOrnament,
      randomizeTree,
      clearOrnaments,
      treeEditMode,
      setTreeEditMode,
      selectedOrnamentColor,
      setSelectedOrnamentColor,
      selectedOrnamentFinish,
      setSelectedOrnamentFinish,
      notes,
      addNote,
      updateNote,
      deleteNote,
      focusState,
      startFocus,
      pauseFocus,
      resetFocus,
      switchFocusMode,
      setFocusDurations,
      openedAdventDays,
      selectedAdventDay,
      setSelectedAdventDay,
      openAdventDay,
      adventPreviewMode,
      setAdventPreviewMode,
      activeGifts,
      giftRound,
      discoveredGifts,
      activeGiftId,
      setActiveGiftId,
      discoverGift,
      resetGifts,
      activeVisualEffect,
      setActiveVisualEffect,
      wishStars,
      selectedWishId,
      setSelectedWishId,
      addWishStar,
      deleteWishStar,
      resetCameraTrigger,
      triggerResetCamera,
      isTabHidden,
      isCinematic,
      startCinematic,
      stopCinematic,
      justStayHere,
      enterJustStayHere,
      exitJustStayHere,
      activeDiscovery,
      openDiscovery,
      closeDiscovery,
      cabinCandleMode,
      toggleCabinCandleMode,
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
      welcomeLetterState,
      dismissWelcomeLetter,
    }),
    [
      entered,
      enteringTransition,
      enterWorld,
      skipIntroTransition,
      sceneMode,
      setSceneMode,
      cabinTransition,
      transitionFade,
      requestSceneTransition,
      seatedMode,
      setSeatedMode,
      activePanel,
      cozyFireplaceMode,
      fireIntensity,
      setFireIntensity,
      fireFuel,
      restockTrigger,
      restockFire,
      settings,
      updateSettings,
      isMuted,
      toggleMute,
      treeConfig,
      updateTreeConfig,
      addOrnament,
      removeOrnament,
      randomizeTree,
      clearOrnaments,
      treeEditMode,
      selectedOrnamentColor,
      selectedOrnamentFinish,
      notes,
      addNote,
      updateNote,
      deleteNote,
      focusState,
      startFocus,
      pauseFocus,
      resetFocus,
      switchFocusMode,
      setFocusDurations,
      openedAdventDays,
      selectedAdventDay,
      openAdventDay,
      adventPreviewMode,
      activeGifts,
      giftRound,
      discoveredGifts,
      activeGiftId,
      discoverGift,
      resetGifts,
      activeVisualEffect,
      wishStars,
      selectedWishId,
      addWishStar,
      deleteWishStar,
      resetCameraTrigger,
      triggerResetCamera,
      isTabHidden,
      isCinematic,
      startCinematic,
      stopCinematic,
      justStayHere,
      enterJustStayHere,
      exitJustStayHere,
      activeDiscovery,
      openDiscovery,
      closeDiscovery,
      cabinCandleMode,
      toggleCabinCandleMode,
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
      welcomeLetterState,
      dismissWelcomeLetter,
    ],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    (window as unknown as Record<string, unknown>).__DECEMBER_WORLD__ = {
      getState: () => ({
        entered,
        sceneMode,
        seatedMode,
        justStayHere,
        isCinematic,
        afkCinematicEnabled: settings.afkCinematicEnabled !== false,
        radioStationId,
        radioTrackId,
        radioRepeat,
        musicEnabled: settings.musicEnabled,
        isMuted,
        snowEnabled: settings.snowEnabled,
        snowIntensity: settings.snowIntensity,
        snowType: settings.snowType,
        windMode: settings.windMode,
        welcomeLetterState,
        welcomeLetterSeen: loadStorage<boolean>('welcome_letter_seen', false),
        audioDebug: soundEngine.getAudioDebugState(),
        externalEmbedActive: soundEngine.isExternalEmbedActive(),
        ambienceProfile: soundEngine.getAmbienceProfile(),
        activePanel,
        activeDiscoveryId: activeDiscovery?.id ?? null,
        cabinCandleMode,
        activeGifts: activeGifts.map((g) => ({
          id: g.id,
          slotId: g.slotId,
          location: g.location,
          position: g.position,
          title: g.title,
        })),
        discoveredGifts,
        giftRound,
        ornamentCount: treeConfig.ornaments.length,
      }),
      sitLakeside: () => setSeatedMode('lakeside'),
      sitFirepit: () => setSeatedMode('firepit'),
      standUp: () => setSeatedMode('none'),
      setSeatedMode,
      enterJustStayHere,
      exitJustStayHere,
      setSceneMode,
      requestSceneTransition,
      setActivePanel,
      openLockedDoor: () => setActivePanel('lockedDoor'),
      startCinematic,
      stopCinematic,
      discoverGift,
      discoverGiftById: discoverGift,
      resetGifts,
      selectRadioStation,
      toggleCabinCandleMode,
      openDiscovery,
      closeDiscovery,
    };
  }, [
    entered,
    sceneMode,
    seatedMode,
    justStayHere,
    isCinematic,
    settings.afkCinematicEnabled,
    settings.musicEnabled,
    settings.snowEnabled,
    settings.snowIntensity,
    settings.snowType,
    settings.windMode,
    isMuted,
    radioStationId,
    radioTrackId,
    radioRepeat,
    welcomeLetterState,
    activePanel,
    activeDiscovery,
    cabinCandleMode,
    activeGifts,
    discoveredGifts,
    giftRound,
    treeConfig.ornaments.length,
    setSeatedMode,
    enterJustStayHere,
    exitJustStayHere,
    setSceneMode,
    requestSceneTransition,
    startCinematic,
    stopCinematic,
    discoverGift,
    resetGifts,
    selectRadioStation,
    toggleCabinCandleMode,
    openDiscovery,
    closeDiscovery,
  ]);

  return (
    <WorldContext.Provider value={value}>
      <HoverSetterContext.Provider value={setHoverTarget}>
        <HoverValueContext.Provider value={hoverTarget}>{children}</HoverValueContext.Provider>
      </HoverSetterContext.Provider>
    </WorldContext.Provider>
  );
};

export function useWorld(): WorldContextValue {
  const ctx = useContext(WorldContext);
  if (!ctx) {
    throw new Error('useWorld must be used inside WorldProvider');
  }
  return ctx;
}

export function useHoverTarget(): HoverTarget | null {
  return useContext(HoverValueContext);
}

export function useSetHoverTarget(): (target: HoverTarget | null) => void {
  return useContext(HoverSetterContext);
}
