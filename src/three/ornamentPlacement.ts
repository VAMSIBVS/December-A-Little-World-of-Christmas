import type { OrnamentFinish, OrnamentItem } from '../types/world';
import { mulberry32, range } from '../utils/seededRandom';

export const MAX_ORNAMENTS = 30;

const BALANCED_PALETTE = ['#b8292f', '#e5b95c', '#f4ede2', '#2f6d52', '#4c75a8', '#d8a648'];
const BALANCED_FINISHES: OrnamentFinish[] = ['gloss', 'gold', 'matte'];

const Y_MIN = 0.85;
const Y_MAX = 4.12;

export function getTreeSurfaceRadius(y: number): number {
  const t = Math.max(0, Math.min(1, (y - Y_MIN) / (Y_MAX - Y_MIN)));
  return Math.max(0.24, (1 - t * 0.85) * 1.44);
}

function sampleConicalCandidate(rng: () => number): [number, number, number] {
  // Area-weighted height distribution on a cone: P(t <= x) = 1 - (1 - x)^2
  // => fuller lower tiers receive naturally more ornaments while upper tip avoids crowding.
  const u = rng();
  const t = 1 - Math.sqrt(1 - u * 0.92);
  const y = Math.min(Y_MAX, Math.max(Y_MIN, Y_MIN + t * (Y_MAX - Y_MIN) + range(rng, -0.04, 0.04)));
  const baseRadius = getTreeSurfaceRadius(y);
  const radius = baseRadius * range(rng, 0.93, 1.04);
  const angle = rng() * Math.PI * 2;
  return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
}

function minDistSqToExisting(pos: [number, number, number], items: OrnamentItem[]): number {
  let minSq = Infinity;
  for (let i = 0; i < items.length; i++) {
    const p = items[i].position;
    const dx = pos[0] - p[0];
    const dy = pos[1] - p[1];
    const dz = pos[2] - p[2];
    const dSq = dx * dx + dy * dy + dz * dz;
    if (dSq < minSq) minSq = dSq;
  }
  return minSq;
}

/**
 * Poisson-disc / area-weighted conical ornament sampler.
 * Eliminates artificial golden-angle spirals and prevents clustering on any height band or face.
 */
export function generateBalancedOrnaments(count: number, seed?: number): OrnamentItem[] {
  const clampedCount = Math.min(MAX_ORNAMENTS, Math.max(0, count));
  const rng = seed !== undefined ? mulberry32(seed) : Math.random;
  const items: OrnamentItem[] = [];
  const baseTag = seed !== undefined ? `starter-${seed}` : `rand-${Date.now()}`;

  // Start palette & finishes at a random offset each shuffle
  const colorStart = Math.floor(rng() * BALANCED_PALETTE.length);
  const finishStart = Math.floor(rng() * BALANCED_FINISHES.length);

  for (let i = 0; i < clampedCount; i++) {
    let chosen: [number, number, number] | null = null;

    // Try Poisson-disc rejection sampling at 0.36m then relaxed 0.28m
    for (const minDist of [0.36, 0.28]) {
      const minSq = minDist * minDist;
      for (let attempt = 0; attempt < 40; attempt++) {
        const cand = sampleConicalCandidate(rng);
        if (items.length === 0 || minDistSqToExisting(cand, items) >= minSq) {
          chosen = cand;
          break;
        }
      }
      if (chosen) break;
    }

    // Best-candidate fallback if cone is very dense
    if (!chosen) {
      let bestDistSq = -1;
      for (let attempt = 0; attempt < 24; attempt++) {
        const cand = sampleConicalCandidate(rng);
        const dSq = items.length === 0 ? 1 : minDistSqToExisting(cand, items);
        if (dSq > bestDistSq) {
          bestDistSq = dSq;
          chosen = cand;
        }
      }
    }

    if (!chosen) continue;

    // Avoid identical adjacent finish/color rhythm
    const color = BALANCED_PALETTE[(colorStart + i + (i % 2 === 0 ? 0 : 2)) % BALANCED_PALETTE.length];
    const finish = BALANCED_FINISHES[(finishStart + i) % BALANCED_FINISHES.length];

    items.push({
      id: `${baseTag}-${i}`,
      position: chosen,
      color,
      size: 0.078 + rng() * 0.028,
      finish,
    });
  }

  return items;
}

/**
 * Picks a well-spaced 3D conical slot for Quick Add using Mitchell's best-candidate algorithm.
 * Returns null if tree has reached MAX_ORNAMENTS.
 */
export function findNextBalancedPosition(existing: OrnamentItem[]): [number, number, number] | null {
  if (existing.length >= MAX_ORNAMENTS) return null;

  let bestPos: [number, number, number] = sampleConicalCandidate(Math.random);
  if (existing.length === 0) return bestPos;

  let bestMinSq = -1;
  for (let i = 0; i < 28; i++) {
    const cand = sampleConicalCandidate(Math.random);
    const minSq = minDistSqToExisting(cand, existing);
    if (minSq > bestMinSq) {
      bestMinSq = minSq;
      bestPos = cand;
    }
  }
  return bestPos;
}
