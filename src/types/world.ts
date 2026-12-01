export type QualityLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type SnowIntensity = 'off' | 'light' | 'normal' | 'heavy';

export type SnowType = 'flakes' | 'snowballs';

export type WindMode =
  | 'none'
  | 'breeze-left'
  | 'strong-left'
  | 'breeze-right'
  | 'strong-right'
  | 'changing';

export type SceneMode = 'exterior' | 'interior';

export type CabinTransitionState = 'idle' | 'entering' | 'exiting';

export type SeatedMode = 'none' | 'lakeside' | 'firepit';

export type AmbienceProfile = 'default' | 'lakeside' | 'firepit';

export interface DiscoveryMemory {
  id: string;
  title: string;
  subtitle: string;
  body: string;
  signature?: string;
}

export type ActivePanel =
  | null
  | 'fireplace'
  | 'tree'
  | 'countdown'
  | 'notes'
  | 'focus'
  | 'radio'
  | 'advent'
  | 'gift'
  | 'settings'
  | 'wish'
  | 'lockedDoor';

export type SkyEventType = 'aurora' | 'shootingStar' | 'sleigh' | 'moonlight';

export type WildlifeEventType = 'snowFox' | 'winterBirds' | 'distantDeer';

export interface WishStar {
  id: string;
  text: string;
  createdAt: number;
  position: [number, number, number];
  tint: string;
}

export type FireIntensity = 'embers' | 'cozy' | 'roaring';

export type OrnamentFinish = 'gloss' | 'matte' | 'gold';

export interface OrnamentItem {
  id: string;
  position: [number, number, number];
  color: string;
  size: number;
  finish: OrnamentFinish;
}

export type LightTheme = 'warmGold' | 'winterIce' | 'classicMulti' | 'candleAmber' | 'emeraldRose';

export type TopperStyle = 'star' | 'snowflake' | 'halo' | 'none';

export interface TreeConfig {
  ornaments: OrnamentItem[];
  lightsEnabled: boolean;
  lightTheme: LightTheme;
  ribbonEnabled: boolean;
  ribbonColor: string;
  topperStyle: TopperStyle;
}

export type NoteCategory = 'wishes' | 'wishlist' | 'notes';

export interface NoteEntry {
  id: string;
  category: NoteCategory;
  title: string;
  content: string;
  checked?: boolean;
  updatedAt: number;
}

export interface WorldSettings {
  snowEnabled: boolean;
  snowIntensity: SnowIntensity;
  snowType: SnowType;
  windMode: WindMode;
  musicEnabled: boolean;
  ambientEnabled: boolean;
  masterVolume: number;
  fireplaceVolume: number;
  windVolume: number;
  snowVolume: number;
  musicVolume: number;
  quality: QualityLevel;
  bloomEnabled: boolean;
  shadowsEnabled: boolean;
  motionEnabled: boolean;
  cameraSensitivity: number;
  showPerfOverlay?: boolean;
  skyEventsEnabled?: boolean;
  afkCinematicEnabled?: boolean;
}

export interface HoverTarget {
  id: string;
  title: string;
  subtitle: string;
}

export interface FocusState {
  mode: 'focus' | 'break';
  isRunning: boolean;
  remainingSeconds: number;
  focusDuration: number;
  breakDuration: number;
  completedSessions: number;
}

export type VisualEffectType = null | 'aurora' | 'goldSnow' | 'starburst';

export type TreeEditMode = 'add' | 'remove' | 'inspect';

export type WelcomeLetterState = 'hidden' | 'reading' | 'floating';

export type RadioStationId =
  | 'winter-dreams'
  | 'classic-christmas'
  | 'cinematic-christmas'
  | 'cozy-cabin'
  | 'christmas-lofi';
