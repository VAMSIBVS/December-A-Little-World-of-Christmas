/**
 * Deterministic multi-octave winter terrain height function.
 * - Flattens a cozy clearing around the cabin (0, -1) and front walkway (0, 2..11).
 * - Carves a shallow basin for the frozen pond around (-8.5, 5.5).
 * - Rises gently into snow-draped rolling hills toward the outer forest.
 */
export function getTerrainHeight(x: number, z: number): number {
  // Multi-frequency rolling snow drifts
  const hills =
    Math.sin(x * 0.085 + 0.4) * Math.cos(z * 0.08 - 0.3) * 1.65 +
    Math.sin(x * 0.19 - z * 0.14) * 0.42 +
    Math.cos(x * 0.36 + z * 0.31) * 0.11;

  // Distance from cabin clearing center
  const dxCabin = x - 0.3;
  const dzCabin = z - 1.2;
  const distCabin = Math.hypot(dxCabin, dzCabin);

  // Smooth clearing mask: 0 inside radius 6.5, rising smoothly to 1 by radius 16
  const clearingT = Math.min(1, Math.max(0, (distCabin - 6.5) / 9.5));
  const clearingWeight = clearingT * clearingT * (3 - 2 * clearingT);

  // Gentle amphitheater rise around perimeter
  const radialRise = Math.max(0, (distCabin - 18) * 0.095);

  let h = hills * clearingWeight + radialRise * 0.65;

  // Flatten front walkway slightly
  const walkDist = Math.abs(x + Math.sin(z * 0.25) * 0.35);
  if (z > 1.8 && z < 13 && walkDist < 2.2) {
    const walkBlend = 1 - Math.max(0, (walkDist - 0.7) / 1.5);
    h *= 1 - walkBlend * 0.8;
  }

  // Gently flatten back-of-cabin doorway landing & rear trail
  if (z < -2.2 && z > -10.0 && Math.abs(x) < 4.2) {
    const rearX = 1 - Math.max(0, (Math.abs(x) - 1.6) / 2.6);
    const rearZ = 1 - Math.max(0, (Math.abs(z + 5.2) - 2.2) / 2.6);
    h *= 1 - Math.max(0, rearX * rearZ) * 0.82;
  }

  // Frozen pond basin around (-8.5, 5.5)
  const pondDx = (x + 8.5) / 4.4;
  const pondDz = (z - 5.5) / 3.4;
  const pondDist = Math.hypot(pondDx, pondDz);
  if (pondDist < 1.35) {
    const basin = Math.max(0, 1 - pondDist / 1.35);
    const smoothBasin = basin * basin * (3 - 2 * basin);
    h = h * (1 - smoothBasin) - 0.42 * smoothBasin;
  }

  return h;
}

export const POND_CENTER: [number, number, number] = [-8.5, -0.22, 5.5];
