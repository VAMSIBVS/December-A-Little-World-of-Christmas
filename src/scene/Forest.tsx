import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { getTerrainHeight } from '../three/terrain';
import { createForestMistMaterial } from '../three/shaders';
import { mulberry32, range } from '../utils/seededRandom';
import { QUALITY_PRESETS } from '../utils/quality';
import { useWorld } from '../store/worldStore';
import { finalizeInstancedBounds, mergeStaticGeometries } from '../three/geometry';
import { isNearExteriorCinematicPath } from './cinematicShots';

interface TreePlacement {
  x: number;
  y: number;
  z: number;
  scaleY: number;
  scaleXZ: number;
  rotY: number;
  leanX: number;
  leanZ: number;
  tint: THREE.Color;
  species: 'spruce' | 'pine';
}

const NEAR_FOREST_RADIUS = 31;

/**
 * Sculpts an asymmetrical, drooping evergreen whorl tier with jagged natural bough silhouette.
 */
function buildOrganicBoughTier(
  radius: number,
  height: number,
  phase: number,
  radialSegs: number,
  heightSegs: number,
  droopStrength: number,
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, heightSegs);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const radial = Math.hypot(x, z);

    if (radial > 0.04) {
      const angle = Math.atan2(z, x);
      const rough =
        Math.sin(angle * 7 + phase) * 0.21 +
        Math.cos(angle * 4 - phase * 1.3) * 0.14 +
        Math.sin(angle * 11 + phase * 2.1) * 0.09;
      const radialScale = 1 + rough;
      const normalizedY = (y + height * 0.5) / height;
      const droop = (1 - normalizedY) * Math.max(0, rough + 0.14) * droopStrength * height;
      const twistX = Math.sin(phase) * 0.045 * normalizedY;
      const twistZ = Math.cos(phase) * 0.045 * normalizedY;

      pos.setXYZ(i, x * radialScale + twistX, y - droop, z * radialScale + twistZ);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds one organic merged evergreen geometry with baked interior shadows + soft snow-frosted upward boughs.
 */
function buildOrganicEvergreenGeo(
  variant: 'spruce' | 'pine' | 'horizon',
  snowWeight = 1.0,
): THREE.BufferGeometry {
  const specs =
    variant === 'spruce'
      ? [
          { r: 1.44, h: 1.78, y: 1.54, rot: 0.25, phase: 0.4, droop: 0.24 },
          { r: 1.24, h: 1.58, y: 2.38, rot: 1.05, phase: 1.7, droop: 0.22 },
          { r: 1.02, h: 1.44, y: 3.16, rot: 1.92, phase: 2.9, droop: 0.2 },
          { r: 0.78, h: 1.28, y: 3.90, rot: 2.74, phase: 4.1, droop: 0.18 },
          { r: 0.54, h: 1.12, y: 4.58, rot: 3.65, phase: 5.2, droop: 0.14 },
          { r: 0.34, h: 0.94, y: 5.18, rot: 4.45, phase: 6.4, droop: 0.1 },
        ]
      : variant === 'pine'
        ? [
            { r: 1.66, h: 1.68, y: 1.48, rot: 0.3, phase: 0.8, droop: 0.26 },
            { r: 1.38, h: 1.52, y: 2.24, rot: 1.25, phase: 2.1, droop: 0.23 },
            { r: 1.08, h: 1.38, y: 2.98, rot: 2.15, phase: 3.4, droop: 0.2 },
            { r: 0.78, h: 1.22, y: 3.66, rot: 3.1, phase: 4.7, droop: 0.16 },
            { r: 0.46, h: 1.04, y: 4.30, rot: 4.1, phase: 5.9, droop: 0.12 },
          ]
        : [
            { r: 1.52, h: 2.45, y: 1.72, rot: 0.4, phase: 0.6, droop: 0.2 },
            { r: 1.02, h: 2.35, y: 3.45, rot: 1.8, phase: 2.5, droop: 0.15 },
          ];

  const radialSegs = variant === 'horizon' ? 6 : 9;
  const heightSegs = variant === 'horizon' ? 1 : 2;

  const parts = specs.map((s) => {
    const g = buildOrganicBoughTier(s.r, s.h, s.phase, radialSegs, heightSegs, s.droop);
    g.rotateY(s.rot);
    g.translate(0, s.y, 0);
    return g;
  });

  if (variant === 'horizon') {
    const baseTrunk = new THREE.CylinderGeometry(0.14, 0.35, 1.35, 5);
    baseTrunk.translate(0, 0.48, 0);
    parts.push(baseTrunk);
  }

  const merged = mergeStaticGeometries(parts);
  parts.forEach((p) => p.dispose());
  merged.computeVertexNormals();

  const pos = merged.attributes.position as THREE.BufferAttribute;
  const norm = merged.attributes.normal as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const deepNeedles = new THREE.Color('#0a1b16');
  const midNeedles = new THREE.Color('#173628');
  const snowFrost = new THREE.Color('#c8daf0');
  const tipSnow = new THREE.Color('#e4effc');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ny = norm.getY(i);
    const rad = Math.hypot(vx, vz);

    const boughNoise = 0.5 + 0.5 * Math.sin(vx * 3.8 + vz * 3.3 + vy * 2.1);
    const upwardMask = THREE.MathUtils.smoothstep(ny, 0.24, 0.68);
    const outerMask = THREE.MathUtils.smoothstep(rad, 0.18, 0.96);
    const snowFactor =
      THREE.MathUtils.clamp(
        upwardMask * (0.36 + 0.64 * outerMask) * (0.55 + 0.45 * boughNoise),
        0,
        1,
      ) * snowWeight;

    const shade = THREE.MathUtils.smoothstep(ny, -0.45, 0.45);
    tmp.lerpColors(deepNeedles, midNeedles, shade);
    tmp.lerp(snowFrost, snowFactor * (variant === 'horizon' ? 0.42 : 0.82));
    if (vy > 3.6 && snowFactor > 0.55) {
      tmp.lerp(tipSnow, (snowFactor - 0.55) * 0.65);
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return merged;
}

/**
 * Builds trunk merged with a flared snow-covered root collar so trees settle naturally into snow.
 */
function buildTrunkWithSnowCollar(radialSegs: number): THREE.BufferGeometry {
  const trunk = new THREE.CylinderGeometry(0.11, 0.22, 1.55, radialSegs);
  trunk.translate(0, 0.62, 0);

  const collar = new THREE.CylinderGeometry(0.24, 0.72, 0.36, radialSegs);
  collar.translate(0, -0.02, 0);

  const merged = mergeStaticGeometries([trunk, collar]);
  trunk.dispose();
  collar.dispose();

  const pos = merged.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const barkCol = new THREE.Color('#342116');
  const snowCol = new THREE.Color('#cddbf0');
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const snowMix = 1 - THREE.MathUtils.smoothstep(y, -0.05, 0.22);
    c.lerpColors(barkCol, snowCol, snowMix);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return merged;
}

export const Forest: React.FC = memo(() => {
  const { settings } = useWorld();
  const preset = QUALITY_PRESETS[settings.quality];
  const treeCount = preset.treeCount;

  const nearTrunkRef = useRef<THREE.InstancedMesh>(null);
  const spruceRef = useRef<THREE.InstancedMesh>(null);
  const pineRef = useRef<THREE.InstancedMesh>(null);
  const horizonRef = useRef<THREE.InstancedMesh>(null);

  const mistMat = useMemo(() => createForestMistMaterial(), []);

  const { nearTrunkGeo, spruceGeo, pineGeo, horizonGeo } = useMemo(
    () => ({
      nearTrunkGeo: buildTrunkWithSnowCollar(6),
      spruceGeo: buildOrganicEvergreenGeo('spruce', 1.0),
      pineGeo: buildOrganicEvergreenGeo('pine', 0.9),
      horizonGeo: buildOrganicEvergreenGeo('horizon', 0.55),
    }),
    [],
  );

  useEffect(() => {
    return () => {
      nearTrunkGeo.dispose();
      spruceGeo.dispose();
      pineGeo.dispose();
      horizonGeo.dispose();
      mistMat.dispose();
    };
  }, [nearTrunkGeo, spruceGeo, pineGeo, horizonGeo, mistMat]);

  useFrame(({ clock }) => {
    if (settings.motionEnabled) {
      mistMat.uniforms.uTime.value = clock.getElapsedTime();
    }
  });

  const { nearPlacements, sprucePlacements, pinePlacements, horizonPlacements } = useMemo(() => {
    const rng = mulberry32(20251225);
    const all: TreePlacement[] = [];

    const makeTint = (dist: number, rVal: number, shadeBias = 0) => {
      if (dist < 16) {
        return new THREE.Color().setHSL(
          0.42 + (rVal - 0.5) * 0.05,
          0.14 + (rVal - 0.5) * 0.04,
          0.86 + (rVal - 0.5) * 0.14 + shadeBias,
        );
      }
      if (dist < NEAR_FOREST_RADIUS) {
        return new THREE.Color().setHSL(
          0.56 + (rVal - 0.5) * 0.05,
          0.24 + (rVal - 0.5) * 0.05,
          0.74 + (rVal - 0.5) * 0.14 + shadeBias,
        );
      }
      return new THREE.Color().setHSL(
        0.60 + (rVal - 0.5) * 0.04,
        0.28 + (rVal - 0.5) * 0.05,
        0.54 + (rVal - 0.5) * 0.14 + shadeBias,
      );
    };

    const isClearZone = (x: number, z: number): boolean => {
      // Preserve central cabin clearing, front walkway, & rear door landing (allow forest behind z <= -8.6)
      if (Math.abs(x) < 6.4 && z > -8.6 && z < 14.8) return false;
      // Preserve rear locked-door inspection camera safety box
      if (Math.abs(x) < 3.6 && z > -9.2 && z <= -3.0) return false;
      // Preserve Christmas tree clearing
      if (Math.hypot(x - 5.2, z - 2.2) < 4.0) return false;
      // Preserve frozen lake & lakeside dock/raft clearing
      if (Math.hypot(x + 8.5, z - 5.5) < 5.3) return false;
      // Preserve outer cabin wall clearance
      if (Math.hypot(x, z + 1.0) < 7.1) return false;
      // Preserve lakeside dock-to-Moon scenic sightline V-notch
      const dockDx = x + 5.1;
      const dockDz = z - 8.03;
      const along = dockDx * -0.34 + dockDz * -0.94;
      if (along > 3.5 && along < 28) {
        const perp = Math.abs(dockDx * -0.94 - dockDz * -0.34);
        if (perp < 2.95) return false;
      }
      // Guarantee zero collision with low-altitude exterior cinematic spline
      if (Math.hypot(x, z) <= NEAR_FOREST_RADIUS && isNearExteriorCinematicPath(x, z, 2.95)) {
        return false;
      }
      return true;
    };

    const hasMinNeighborSpacing = (x: number, z: number, minDist: number): boolean => {
      const minSq = minDist * minDist;
      for (let i = 0; i < all.length; i++) {
        const dx = x - all[i].x;
        const dz = z - all[i].z;
        if (dx * dx + dz * dz < minSq) return false;
      }
      return true;
    };

    const tryPush = (
      x: number,
      z: number,
      scaleY: number,
      scaleXZ: number,
      species?: 'spruce' | 'pine',
      minSpacing = 1.75,
    ): boolean => {
      if (all.length >= treeCount) return false;
      if (!isClearZone(x, z)) return false;
      if (!hasMinNeighborSpacing(x, z, minSpacing)) return false;
      const dist = Math.hypot(x, z);
      const y = getTerrainHeight(x, z);
      const sp = species ?? (rng() > 0.44 ? 'spruce' : 'pine');
      all.push({
        x,
        y,
        z,
        scaleY,
        scaleXZ,
        rotY: range(rng, 0, Math.PI * 2),
        leanX: range(rng, -0.055, 0.055),
        leanZ: range(rng, -0.055, 0.055),
        tint: makeTint(dist, rng()),
        species: sp,
      });
      return true;
    };

    // LAYER 1: Foreground edge framing, behind cabin/tree framing & entrance gateway
    const heroAnchors: [number, number, 'spruce' | 'pine', number, number][] = [
      // Flanking frozen pond & western shoreline
      [-15.8, 5.4, 'spruce', 1.3, 1.05],
      [-15.2, 1.4, 'pine', 1.25, 1.05],
      [-16.4, -1.8, 'spruce', 1.45, 0.95],
      [-7.8, -3.4, 'pine', 1.22, 1.0],
      [-14.6, 13.8, 'spruce', 1.5, 1.02],
      [-16.8, 11.8, 'pine', 1.35, 1.08],
      // Rising naturally behind cabin & behind Christmas tree
      [-5.6, -9.8, 'spruce', 1.55, 0.96],
      [-1.4, -11.2, 'pine', 1.62, 1.02],
      [3.8, -10.8, 'spruce', 1.52, 0.95],
      [7.8, -8.8, 'pine', 1.45, 1.05],
      [10.2, -2.4, 'spruce', 1.58, 0.96],
      [10.8, 3.6, 'pine', 1.5, 1.04],
      [9.6, 8.2, 'spruce', 1.38, 0.94],
      // Flanking southern snowy forest entrance trail
      [10.2, 24.4, 'spruce', 1.55, 0.95],
      [1.8, 25.0, 'pine', 1.42, 1.02],
      [8.0, 19.8, 'pine', 1.36, 1.0],
      [-1.0, 18.8, 'spruce', 1.48, 0.92],
      [6.4, 15.6, 'spruce', 1.34, 0.94],
      [-4.2, 14.8, 'pine', 1.38, 1.0],
    ];
    for (const [hx, hz, sp, sy, wMul] of heroAnchors) {
      tryPush(hx, hz, sy, sy * wMul, sp, 1.4);
    }

    // LAYER 2: Dense clustered midground woodland (~45% of treeCount, r = 9.5m..31m)
    const midTarget = Math.floor(treeCount * 0.5);
    const midClusters: [number, number, number][] = [
      // Behind cabin (heavy woodland backdrop)
      [0, -13.5, 5.2],
      [-7.2, -13.2, 5.0],
      [7.4, -12.8, 5.2],
      [-13.5, -10.5, 5.5],
      [14.2, -9.8, 5.4],
      // Behind Christmas tree & east side
      [13.4, -2.5, 4.8],
      [14.5, 4.8, 5.2],
      [12.8, 11.4, 4.8],
      [19.5, 1.8, 5.6],
      [20.2, -7.2, 5.6],
      [19.2, 11.0, 5.5],
      // Behind lake & west side
      [-19.2, -3.5, 5.5],
      [-20.4, 4.8, 5.5],
      [-18.8, 13.5, 5.4],
      [-12.5, 17.5, 5.2],
      // South-west & south-east perimeter around clearing
      [-6.5, 19.2, 4.8],
      [11.8, 19.8, 5.2],
      [2.8, 22.8, 5.2],
      // Outer mid ring fill (21m..29m)
      [0.5, -23.5, 6.2],
      [-12.0, -21.5, 6.0],
      [13.0, -21.0, 6.0],
      [-24.0, -11.5, 6.2],
      [-24.5, 8.5, 6.2],
      [24.5, -1.5, 6.0],
      [23.5, 13.5, 6.0],
      [-14.5, 23.0, 6.0],
      [14.0, 24.0, 6.0],
    ];

    let midAttempts = 0;
    while (all.length < midTarget && midAttempts < midTarget * 18) {
      midAttempts++;
      const cluster = midClusters[midAttempts % midClusters.length];
      // Cluster with organic falloff + occasional scattered transition trees
      const useScatter = rng() < 0.22;
      let x: number;
      let z: number;
      if (useScatter) {
        const ang = range(rng, 0, Math.PI * 2);
        const rad = range(rng, 10.5, NEAR_FOREST_RADIUS - 0.5);
        x = Math.cos(ang) * rad;
        z = Math.sin(ang) * rad;
      } else {
        const ang = range(rng, 0, Math.PI * 2);
        const rad = Math.pow(rng(), 0.72) * cluster[2];
        x = cluster[0] + Math.cos(ang) * rad;
        z = cluster[1] + Math.sin(ang) * rad;
      }
      const sy = range(rng, 0.82, 2.08);
      const sxz = sy * range(rng, 0.72, 1.24);
      tryPush(x, z, sy, sxz, undefined, 1.85);
    }

    // LAYER 3: Dense endless horizon forest ring (r = 29m..56m, clustered + irregular silhouette depth)
    const farClusters = 22;
    const farSeeds: { x: number; z: number; r: number }[] = [];
    for (let c = 0; c < farClusters; c++) {
      const ang = (c / farClusters) * Math.PI * 2 + range(rng, -0.18, 0.18);
      const dist = range(rng, 33, 50);
      farSeeds.push({ x: Math.cos(ang) * dist, z: Math.sin(ang) * dist, r: range(rng, 5.5, 9.5) });
    }

    let farAttempts = 0;
    while (all.length < treeCount && farAttempts < treeCount * 22) {
      farAttempts++;
      const seed = farSeeds[farAttempts % farSeeds.length];
      const useRing = rng() < 0.3;
      let x: number;
      let z: number;
      if (useRing) {
        const ang = range(rng, 0, Math.PI * 2);
        const dist = range(rng, NEAR_FOREST_RADIUS + 0.5, 55.5);
        x = Math.cos(ang) * dist;
        z = Math.sin(ang) * dist;
      } else {
        const ang = range(rng, 0, Math.PI * 2);
        const offset = Math.pow(rng(), 0.7) * seed.r;
        x = seed.x + Math.cos(ang) * offset;
        z = seed.z + Math.sin(ang) * offset;
      }
      if (Math.hypot(x, z) <= NEAR_FOREST_RADIUS + 0.2) continue;
      const sy = range(rng, 0.9, 2.15);
      const sxz = sy * range(rng, 0.75, 1.22);
      tryPush(x, z, sy, sxz, undefined, 2.05);
    }

    const nearAll: TreePlacement[] = [];
    const spruces: TreePlacement[] = [];
    const pines: TreePlacement[] = [];
    const horizon: TreePlacement[] = [];

    for (const p of all) {
      if (Math.hypot(p.x, p.z) <= NEAR_FOREST_RADIUS) {
        nearAll.push(p);
        if (p.species === 'spruce') spruces.push(p);
        else pines.push(p);
      } else {
        horizon.push(p);
      }
    }

    return {
      nearPlacements: nearAll,
      sprucePlacements: spruces,
      pinePlacements: pines,
      horizonPlacements: horizon,
    };
  }, [treeCount]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    const applyTransformBatch = (
      list: TreePlacement[],
      trunkMesh: THREE.InstancedMesh | null,
      foliageMesh: THREE.InstancedMesh | null,
      applyFoliageTint: boolean,
    ) => {
      list.forEach((p, i) => {
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.leanX, p.rotY, p.leanZ);
        dummy.scale.set(p.scaleXZ, p.scaleY, p.scaleXZ);
        dummy.updateMatrix();

        if (trunkMesh) trunkMesh.setMatrixAt(i, dummy.matrix);
        if (foliageMesh) {
          foliageMesh.setMatrixAt(i, dummy.matrix);
          if (applyFoliageTint) {
            foliageMesh.setColorAt(i, p.tint);
          }
        }
      });

      if (trunkMesh) finalizeInstancedBounds(trunkMesh);
      if (foliageMesh) {
        finalizeInstancedBounds(foliageMesh);
        if (foliageMesh.instanceColor) foliageMesh.instanceColor.needsUpdate = true;
      }
    };

    applyTransformBatch(nearPlacements, nearTrunkRef.current, null, false);
    applyTransformBatch(sprucePlacements, null, spruceRef.current, true);
    applyTransformBatch(pinePlacements, null, pineRef.current, true);
    applyTransformBatch(horizonPlacements, null, horizonRef.current, true);

    if (typeof window !== 'undefined') {
      const w = window as unknown as Record<string, unknown>;
      w.__DECEMBER_FOREST_BOUNDS__ = {
        nearCount: nearPlacements.length,
        farCount: horizonPlacements.length,
        totalCount: nearPlacements.length + horizonPlacements.length,
        nearSphereRadius:
          spruceRef.current?.boundingSphere?.radius ?? pineRef.current?.boundingSphere?.radius ?? 0,
        farSphereRadius: horizonRef.current?.boundingSphere?.radius ?? 0,
      };
      w.__DECEMBER_TREE_POSITIONS__ = nearPlacements
        .concat(horizonPlacements)
        .map((p) => [p.x, p.z, Number((p.scaleXZ * 1.1).toFixed(2))]);
    }
  }, [nearPlacements, sprucePlacements, pinePlacements, horizonPlacements]);

  return (
    <group>
      {/* Foreground & Midground Trunks with snow root collars */}
      {nearPlacements.length > 0 && (
        <instancedMesh
          key={`near-trunk-${nearPlacements.length}`}
          ref={nearTrunkRef}
          args={[nearTrunkGeo, undefined, nearPlacements.length]}
          frustumCulled={false}
        >
          <meshLambertMaterial vertexColors />
        </instancedMesh>
      )}

      {/* Organic Foreground/Midground Spruce Trees */}
      {sprucePlacements.length > 0 && (
        <instancedMesh
          key={`near-spruce-${sprucePlacements.length}`}
          ref={spruceRef}
          args={[spruceGeo, undefined, sprucePlacements.length]}
          frustumCulled={false}
        >
          <meshLambertMaterial vertexColors emissive="#15263d" emissiveIntensity={0.22} />
        </instancedMesh>
      )}

      {/* Organic Foreground/Midground Winter Pine Trees */}
      {pinePlacements.length > 0 && (
        <instancedMesh
          key={`near-pine-${pinePlacements.length}`}
          ref={pineRef}
          args={[pineGeo, undefined, pinePlacements.length]}
          frustumCulled={false}
        >
          <meshLambertMaterial vertexColors emissive="#15263d" emissiveIntensity={0.22} />
        </instancedMesh>
      )}

      {/* Dense Distant Twilight Horizon Forest Silhouette Ring */}
      {horizonPlacements.length > 0 && (
        <instancedMesh
          key={`horizon-fol-${horizonPlacements.length}`}
          ref={horizonRef}
          args={[horizonGeo, undefined, horizonPlacements.length]}
          frustumCulled={false}
        >
          <meshLambertMaterial vertexColors emissive="#0f1d32" emissiveIntensity={0.16} />
        </instancedMesh>
      )}

      {/* Atmospheric Twilight Ground Mist between Near, Midground & Horizon Pines */}
      <mesh position={[0, 1.8, 0]} material={mistMat} renderOrder={-2}>
        <cylinderGeometry args={[21, 23, 4.6, 42, 1, true]} />
      </mesh>
      <mesh position={[0, 2.2, 0]} rotation={[0, 1.6, 0]} material={mistMat} renderOrder={-2}>
        <cylinderGeometry args={[32, 35, 5.8, 42, 1, true]} />
      </mesh>
    </group>
  );
});
