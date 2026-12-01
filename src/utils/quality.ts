import type { QualityLevel, SnowIntensity } from '../types/world';

export interface QualityPreset {
  dpr: [number, number];
  shadowMapSize: number;
  treeCount: number;
  snowMultiplier: number;
  enableBloom: boolean;
  enableShadows: boolean;
  starCount: number;
}

export const QUALITY_PRESETS: Record<QualityLevel, QualityPreset> = {
  LOW: {
    dpr: [1, 1],
    shadowMapSize: 512,
    treeCount: 170,
    snowMultiplier: 0.4,
    enableBloom: false,
    enableShadows: false,
    starCount: 550,
  },
  MEDIUM: {
    dpr: [1, 1.25],
    shadowMapSize: 1024,
    treeCount: 290,
    snowMultiplier: 0.65,
    enableBloom: false,
    enableShadows: true,
    starCount: 950,
  },
  HIGH: {
    dpr: [1, 1.5],
    shadowMapSize: 1024,
    treeCount: 410,
    snowMultiplier: 0.9,
    enableBloom: true,
    enableShadows: true,
    starCount: 1400,
  },
};

export const SNOW_BASE_COUNTS: Record<SnowIntensity, number> = {
  off: 0,
  light: 750,
  normal: 1550,
  heavy: 2700,
};

export function detectDefaultQuality(): QualityLevel {
  if (typeof window === 'undefined') return 'MEDIUM';
  const cores = navigator.hardwareConcurrency || 4;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  if (isMobile || cores <= 2 || reducedMotion) return 'LOW';
  return 'MEDIUM';
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}
