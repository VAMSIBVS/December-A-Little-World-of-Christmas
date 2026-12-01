import * as THREE from 'three';
import { getTerrainHeight } from '../three/terrain';

export interface CinematicShotDef {
  id: string;
  duration: number;
  startPos: [number, number, number];
  endPos: [number, number, number];
  startTarget: [number, number, number];
  endTarget: [number, number, number];
}

interface SplineChapter {
  id: string;
  duration: number;
  pos: [number, number, number];
  target: [number, number, number];
}

// 10-chapter closed journey around the entire midnight Christmas world (~108s seamless loop)
const EXTERIOR_CHAPTERS: SplineChapter[] = [
  {
    id: 'forest-entrance',
    duration: 10,
    pos: [6.8, 2.35, 27.2],
    target: [1.6, 2.0, 9.5],
  },
  {
    id: 'forest-path',
    duration: 10,
    pos: [3.2, 2.0, 19.6],
    target: [0.2, 2.1, 2.8],
  },
  {
    id: 'cabin-windows',
    duration: 11,
    pos: [-1.8, 2.15, 11.4],
    target: [0.0, 2.05, 1.5],
  },
  {
    id: 'christmas-tree',
    duration: 11,
    pos: [2.1, 2.4, 6.7],
    target: [5.0, 2.2, 2.2],
  },
  {
    id: 'tree-orbit',
    duration: 10,
    pos: [8.4, 2.45, 2.0],
    target: [4.8, 2.0, 2.4],
  },
  {
    id: 'fireplace',
    duration: 10,
    pos: [4.4, 1.65, 8.8],
    target: [2.2, 0.85, 5.8],
  },
  {
    id: 'lake-raft',
    duration: 12,
    pos: [-3.9, 1.85, 10.4],
    target: [-6.8, 0.35, 6.6],
  },
  {
    id: 'forest-silhouettes',
    duration: 10,
    pos: [-12.2, 2.25, 9.2],
    target: [-16.0, 3.0, 1.2],
  },
  {
    id: 'moon-night-sky',
    duration: 11,
    pos: [-10.8, 3.1, 11.8],
    target: [-24.0, 20.5, -52.0],
  },
  {
    id: 'wide-aerial',
    duration: 12,
    pos: [0.4, 11.8, 21.6],
    target: [-0.8, 2.0, 1.8],
  },
  {
    id: 'aerial-return',
    duration: 11,
    pos: [8.6, 7.6, 25.4],
    target: [3.6, 2.1, 13.5],
  },
];

// Ensure every chapter waypoint comfortably clears local terrain elevation
const exteriorPosPoints = EXTERIOR_CHAPTERS.map((c) => {
  const minY = getTerrainHeight(c.pos[0], c.pos[2]) + 1.35;
  return new THREE.Vector3(c.pos[0], Math.max(c.pos[1], minY), c.pos[2]);
});
const exteriorTargetPoints = EXTERIOR_CHAPTERS.map(
  (c) => new THREE.Vector3(c.target[0], c.target[1], c.target[2]),
);

const EXTERIOR_POS_CURVE = new THREE.CatmullRomCurve3(
  exteriorPosPoints,
  true,
  'centripetal',
  0.5,
);
const EXTERIOR_TARGET_CURVE = new THREE.CatmullRomCurve3(
  exteriorTargetPoints,
  true,
  'centripetal',
  0.5,
);

export const EXTERIOR_TOTAL_DURATION = EXTERIOR_CHAPTERS.reduce(
  (acc, ch) => acc + ch.duration,
  0,
);

// Build linear shot descriptors so legacy consumers & UI helpers remain compatible
export const EXTERIOR_CINEMATIC_SHOTS: CinematicShotDef[] = EXTERIOR_CHAPTERS.map((ch, idx) => {
  const next = EXTERIOR_CHAPTERS[(idx + 1) % EXTERIOR_CHAPTERS.length];
  return {
    id: ch.id,
    duration: ch.duration,
    startPos: ch.pos,
    endPos: next.pos,
    startTarget: ch.target,
    endTarget: next.target,
  };
});

// Pre-sampled low-altitude cinematic corridor points for fast tree collision-avoidance checks
const LOW_ALTITUDE_CORRIDOR_POINTS: { x: number; z: number }[] = (() => {
  const pts: { x: number; z: number }[] = [];
  const tmp = new THREE.Vector3();
  const samples = 180;
  for (let i = 0; i < samples; i++) {
    EXTERIOR_POS_CURVE.getPointAt(i / samples, tmp);
    if (tmp.y < 7.5) {
      pts.push({ x: tmp.x, z: tmp.z });
    }
  }
  return pts;
})();

/**
 * Returns true when (x, z) lies inside the protected low-altitude exterior cinematic flight corridor.
 */
export function isNearExteriorCinematicPath(x: number, z: number, minClearance = 3.0): boolean {
  const minSq = minClearance * minClearance;
  for (let i = 0; i < LOW_ALTITUDE_CORRIDOR_POINTS.length; i++) {
    const p = LOW_ALTITUDE_CORRIDOR_POINTS[i];
    const dx = x - p.x;
    const dz = z - p.z;
    if (dx * dx + dz * dz < minSq) return true;
  }
  return false;
}

export const INTERIOR_CINEMATIC_SHOTS: CinematicShotDef[] = [
  {
    id: 'hearth',
    duration: 11,
    startPos: [0.55, 1.15, -0.5],
    endPos: [-0.6, 1.25, -0.45],
    startTarget: [0.0, 0.72, -3.28],
    endTarget: [0.0, 0.82, -3.25],
  },
  {
    id: 'tree-window',
    duration: 12,
    startPos: [1.5, 1.68, 1.4],
    endPos: [0.2, 1.62, 1.1],
    startTarget: [-2.9, 1.5, -2.1],
    endTarget: [-4.4, 2.15, -0.2],
  },
  {
    id: 'cabin-room',
    duration: 12,
    startPos: [2.4, 2.05, 2.4],
    endPos: [-1.8, 1.95, 2.3],
    startTarget: [-0.2, 1.25, -2.0],
    endTarget: [0.2, 1.2, -1.8],
  },
];

function easeInOutSine(x: number): number {
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

const _pStart = new THREE.Vector3();
const _pEnd = new THREE.Vector3();
const _tStart = new THREE.Vector3();
const _tEnd = new THREE.Vector3();

/**
 * Evaluates a looping cinematic sequence into caller-provided Vector3 instances (0 allocations).
 * Uses continuous closed Catmull-Rom spline curves for exterior exploration.
 */
export function evaluateCinematicSequence(
  shots: CinematicShotDef[],
  elapsedSeconds: number,
  outPos: THREE.Vector3,
  outTarget: THREE.Vector3,
): { shotIndex: number; shotId: string; localProgress: number } {
  if (shots === EXTERIOR_CINEMATIC_SHOTS) {
    const total = EXTERIOR_TOTAL_DURATION;
    const t = ((elapsedSeconds % total) + total) % total;

    // Evaluate raw Catmull-Rom parameter `(idx + localFrac) / N` so camera pos[i] & target[i] stay 100% locked per chapter
    let rem = t;
    let chapterIdx = 0;
    let localP = 0;
    for (let i = 0; i < EXTERIOR_CHAPTERS.length; i++) {
      const ch = EXTERIOR_CHAPTERS[i];
      if (rem <= ch.duration || i === EXTERIOR_CHAPTERS.length - 1) {
        chapterIdx = i;
        localP = Math.min(1, Math.max(0, rem / ch.duration));
        break;
      }
      rem -= ch.duration;
    }

    const u = Math.min(
      0.999999,
      Math.max(0, (chapterIdx + localP) / EXTERIOR_CHAPTERS.length),
    );
    EXTERIOR_POS_CURVE.getPoint(u, outPos);
    EXTERIOR_TARGET_CURVE.getPoint(u, outTarget);

    // Subtle organic handheld breathing sway during close winter glides
    outPos.y += Math.sin(elapsedSeconds * 0.42) * 0.04;

    return {
      shotIndex: chapterIdx,
      shotId: EXTERIOR_CHAPTERS[chapterIdx].id,
      localProgress: localP,
    };
  }

  const totalDuration = shots.reduce((acc, s) => acc + s.duration, 0);
  let t = ((elapsedSeconds % totalDuration) + totalDuration) % totalDuration;

  for (let i = 0; i < shots.length; i++) {
    const s = shots[i];
    if (t <= s.duration || i === shots.length - 1) {
      const p = Math.min(1, Math.max(0, t / s.duration));
      const eased = easeInOutSine(p);

      _pStart.set(s.startPos[0], s.startPos[1], s.startPos[2]);
      _pEnd.set(s.endPos[0], s.endPos[1], s.endPos[2]);
      _tStart.set(s.startTarget[0], s.startTarget[1], s.startTarget[2]);
      _tEnd.set(s.endTarget[0], s.endTarget[1], s.endTarget[2]);

      outPos.lerpVectors(_pStart, _pEnd, eased);
      outTarget.lerpVectors(_tStart, _tEnd, eased);
      return { shotIndex: i, shotId: s.id, localProgress: p };
    }
    t -= s.duration;
  }

  const last = shots[shots.length - 1];
  outPos.set(last.endPos[0], last.endPos[1], last.endPos[2]);
  outTarget.set(last.endTarget[0], last.endTarget[1], last.endTarget[2]);
  return { shotIndex: shots.length - 1, shotId: last.id, localProgress: 1 };
}
