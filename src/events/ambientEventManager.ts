import type { SkyEventType, WildlifeEventType } from '../types/world';

interface EventConfig {
  duration: number;
  fadeIn: number;
  fadeOut: number;
  cooldown: number;
  weight: number;
}

const EVENT_CONFIGS: Record<SkyEventType, EventConfig> = {
  aurora: { duration: 32, fadeIn: 6, fadeOut: 6, cooldown: 95, weight: 0.28 },
  shootingStar: { duration: 5.8, fadeIn: 0.45, fadeOut: 1.15, cooldown: 62, weight: 0.38 },
  moonlight: { duration: 26, fadeIn: 5, fadeOut: 5, cooldown: 85, weight: 0.24 },
  sleigh: { duration: 16, fadeIn: 2.2, fadeOut: 2.4, cooldown: 86400, weight: 0.1 },
};

const WILDLIFE_CONFIGS: Record<WildlifeEventType, EventConfig> = {
  snowFox: { duration: 22, fadeIn: 2.5, fadeOut: 2.5, cooldown: 120, weight: 0.38 },
  winterBirds: { duration: 16, fadeIn: 2, fadeOut: 2.2, cooldown: 105, weight: 0.34 },
  distantDeer: { duration: 24, fadeIn: 3, fadeOut: 3, cooldown: 145, weight: 0.28 },
};

const SANTA_DAILY_STORAGE_KEY = 'december_santa_last_date';

function getLocalDateKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface SkyEventSnapshot {
  activeEvent: SkyEventType | null;
  manualAurora: boolean;
  eventSeed: number;
  activeWildlife: WildlifeEventType | null;
  wildlifeSeed: number;
}

type SkyEventListener = (snap: SkyEventSnapshot) => void;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

class AmbientEventManager {
  private activeEvent: SkyEventType | null = null;
  private elapsed = 0;
  private sessionElapsed = 0;
  private santaEarliestSec = 55 + Math.random() * 95;
  private santaTriggeredThisSession = false;
  private eventSeed = 1;
  private manualAurora = false;
  private nextScheduledIn = 18 + Math.random() * 24; // Random delay after entering
  private cooldowns: Record<SkyEventType, number> = {
    aurora: 0,
    shootingStar: 0,
    moonlight: 0,
    sleigh: 0,
  };

  private activeWildlife: WildlifeEventType | null = null;
  private wildlifeElapsed = 0;
  private wildlifeSeed = 1;
  private nextWildlifeIn = 26 + Math.random() * 28;
  private wildlifeCooldowns: Record<WildlifeEventType, number> = {
    snowFox: 0,
    winterBirds: 0,
    distantDeer: 0,
  };

  private enabled = true;
  private paused = true;
  private reducedMotion = false;
  private listeners = new Set<SkyEventListener>();

  public hasSeenSantaToday(): boolean {
    if (this.santaTriggeredThisSession) return true;
    try {
      return localStorage.getItem(SANTA_DAILY_STORAGE_KEY) === getLocalDateKey();
    } catch {
      return false;
    }
  }

  public markSantaSeenToday(): void {
    this.santaTriggeredThisSession = true;
    try {
      localStorage.setItem(SANTA_DAILY_STORAGE_KEY, getLocalDateKey());
    } catch {
      // ignore storage restrictions
    }
  }

  public resetSantaDaily(): void {
    this.santaTriggeredThisSession = false;
    this.cooldowns.sleigh = 0;
    try {
      localStorage.removeItem(SANTA_DAILY_STORAGE_KEY);
    } catch {
      // ignore storage restrictions
    }
  }

  public getSantaDailyStatus() {
    return {
      seenToday: this.hasSeenSantaToday(),
      todayKey: getLocalDateKey(),
      sessionElapsed: Math.round(this.sessionElapsed),
      earliestSec: Math.round(this.santaEarliestSec),
    };
  }

  public configure(opts: { enabled: boolean; paused: boolean; reducedMotion: boolean }): void {
    const wasEnabled = this.enabled;
    this.enabled = opts.enabled;
    this.paused = opts.paused;
    this.reducedMotion = opts.reducedMotion;

    if (!this.enabled && wasEnabled) {
      this.activeEvent = null;
      this.manualAurora = false;
      this.activeWildlife = null;
      this.emit();
    }
  }

  public subscribe(cb: SkyEventListener): () => void {
    this.listeners.add(cb);
    cb(this.getSnapshot());
    return () => this.listeners.delete(cb);
  }

  public getSnapshot(): SkyEventSnapshot {
    return {
      activeEvent: this.activeEvent,
      manualAurora: this.manualAurora,
      eventSeed: this.eventSeed,
      activeWildlife: this.activeWildlife,
      wildlifeSeed: this.wildlifeSeed,
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => cb(snap));
  }

  public tick(dt: number): void {
    if (this.paused || !this.enabled || dt <= 0) return;

    this.sessionElapsed += dt;

    // Decrement cooldowns
    (Object.keys(this.cooldowns) as SkyEventType[]).forEach((k) => {
      if (this.cooldowns[k] > 0) {
        this.cooldowns[k] = Math.max(0, this.cooldowns[k] - dt);
      }
    });

    // Decrement wildlife cooldowns & advance active wildlife independently
    (Object.keys(this.wildlifeCooldowns) as WildlifeEventType[]).forEach((k) => {
      if (this.wildlifeCooldowns[k] > 0) {
        this.wildlifeCooldowns[k] = Math.max(0, this.wildlifeCooldowns[k] - dt);
      }
    });

    if (this.activeWildlife) {
      this.wildlifeElapsed += dt;
      const wcfg = WILDLIFE_CONFIGS[this.activeWildlife];
      if (this.wildlifeElapsed >= wcfg.duration) {
        this.wildlifeCooldowns[this.activeWildlife] = wcfg.cooldown;
        this.activeWildlife = null;
        this.wildlifeElapsed = 0;
        this.nextWildlifeIn = 46 + Math.random() * 54;
        this.emit();
      }
    } else if (!this.reducedMotion) {
      this.nextWildlifeIn -= dt;
      if (this.nextWildlifeIn <= 0) {
        this.scheduleRandomWildlife();
      }
    }

    if (this.activeEvent) {
      this.elapsed += dt;
      const cfg = EVENT_CONFIGS[this.activeEvent];
      if (this.elapsed >= cfg.duration) {
        this.cooldowns[this.activeEvent] = cfg.cooldown;
        this.activeEvent = null;
        this.elapsed = 0;
        this.nextScheduledIn = 32 + Math.random() * 38;
        this.emit();
      }
      return;
    }

    if (this.reducedMotion) return;

    this.nextScheduledIn -= dt;
    if (this.nextScheduledIn <= 0) {
      this.scheduleRandomEvent();
    }
  }

  private scheduleRandomEvent(): void {
    const candidates = (Object.keys(EVENT_CONFIGS) as SkyEventType[]).filter((type) => {
      if (this.cooldowns[type] > 0) return false;
      if (type === 'aurora' && this.manualAurora) return false;
      if (type === 'sleigh') {
        // Rare once-per-day event: never immediately upon entry, at most once per calendar day
        if (this.hasSeenSantaToday() || this.sessionElapsed < this.santaEarliestSec) {
          return false;
        }
      }
      return true;
    });

    if (candidates.length === 0) {
      this.nextScheduledIn = 18;
      return;
    }

    const totalWeight = candidates.reduce((sum, t) => sum + EVENT_CONFIGS[t].weight, 0);
    let r = Math.random() * totalWeight;
    let chosen: SkyEventType = candidates[0];
    for (const c of candidates) {
      r -= EVENT_CONFIGS[c].weight;
      if (r <= 0) {
        chosen = c;
        break;
      }
    }

    if (chosen === 'sleigh') {
      this.markSantaSeenToday();
    }
    this.triggerEvent(chosen);
  }

  private scheduleRandomWildlife(): void {
    const candidates = (Object.keys(WILDLIFE_CONFIGS) as WildlifeEventType[]).filter(
      (type) => this.wildlifeCooldowns[type] <= 0,
    );
    if (candidates.length === 0) {
      this.nextWildlifeIn = 24;
      return;
    }
    const totalWeight = candidates.reduce((sum, t) => sum + WILDLIFE_CONFIGS[t].weight, 0);
    let r = Math.random() * totalWeight;
    let chosen: WildlifeEventType = candidates[0];
    for (const c of candidates) {
      r -= WILDLIFE_CONFIGS[c].weight;
      if (r <= 0) {
        chosen = c;
        break;
      }
    }
    this.triggerWildlife(chosen);
  }

  public triggerWildlife(type: WildlifeEventType): void {
    if (!this.enabled || this.reducedMotion) return;
    this.activeWildlife = type;
    this.wildlifeElapsed = 0;
    this.wildlifeSeed += 1;
    this.emit();
  }

  public getWildlifeStrength(type: WildlifeEventType): number {
    if (this.activeWildlife !== type) return 0;
    const cfg = WILDLIFE_CONFIGS[type];
    const inFactor = smoothstep(0, cfg.fadeIn, this.wildlifeElapsed);
    const outFactor = 1 - smoothstep(cfg.duration - cfg.fadeOut, cfg.duration, this.wildlifeElapsed);
    return Math.max(0, Math.min(1, inFactor * outFactor));
  }

  public getWildlifeProgress(type: WildlifeEventType): number {
    if (this.activeWildlife !== type) return 0;
    const cfg = WILDLIFE_CONFIGS[type];
    return Math.max(0, Math.min(1, this.wildlifeElapsed / cfg.duration));
  }

  public triggerEvent(type: SkyEventType): void {
    if (!this.enabled) return;
    if (this.reducedMotion && (type === 'shootingStar' || type === 'sleigh')) {
      return;
    }
    this.activeEvent = type;
    this.elapsed = 0;
    this.eventSeed += 1;
    this.emit();
  }

  public toggleManualAurora(): boolean {
    this.manualAurora = !this.manualAurora;
    this.emit();
    return this.manualAurora;
  }

  public setManualAurora(on: boolean): void {
    if (this.manualAurora === on) return;
    this.manualAurora = on;
    this.emit();
  }

  public getEventStrength(type: SkyEventType): number {
    let strength = 0;
    if (this.activeEvent === type) {
      const cfg = EVENT_CONFIGS[type];
      const inFactor = smoothstep(0, cfg.fadeIn, this.elapsed);
      const outFactor = 1 - smoothstep(cfg.duration - cfg.fadeOut, cfg.duration, this.elapsed);
      strength = Math.max(0, Math.min(1, inFactor * outFactor));
    }
    if (type === 'aurora' && this.manualAurora) {
      strength = Math.max(strength, 0.9);
    }
    return strength;
  }

  public getEventProgress(type: SkyEventType): number {
    if (this.activeEvent !== type) return 0;
    const cfg = EVENT_CONFIGS[type];
    return Math.max(0, Math.min(1, this.elapsed / cfg.duration));
  }
}

export const ambientEventManager = new AmbientEventManager();

if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).__DECEMBER_EVENTS__ = {
    trigger: (type: SkyEventType) => ambientEventManager.triggerEvent(type),
    triggerWildlife: (type: WildlifeEventType) => ambientEventManager.triggerWildlife(type),
    getState: () => ambientEventManager.getSnapshot(),
    toggleAurora: () => ambientEventManager.toggleManualAurora(),
    getSantaDailyStatus: () => ambientEventManager.getSantaDailyStatus(),
    resetSantaDaily: () => ambientEventManager.resetSantaDaily(),
    tryScheduleRandomForTest: () => {
      // Exposed strictly for verifying daily lock blocks repeated natural Santa spawns
      ambientEventManager.tick(0.016);
      return ambientEventManager.getSantaDailyStatus();
    },
  };
}
