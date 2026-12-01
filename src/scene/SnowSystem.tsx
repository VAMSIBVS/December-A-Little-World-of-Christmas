import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { createSnowParticleMaterial } from '../three/shaders';
import { getTerrainHeight } from '../three/terrain';
import { QUALITY_PRESETS, SNOW_BASE_COUNTS } from '../utils/quality';
import { mulberry32, range } from '../utils/seededRandom';
import { useWorld } from '../store/worldStore';
import type { WindMode } from '../types/world';

interface SnowSystemProps {
  boxSize?: [number, number, number];
  position?: [number, number, number];
  maxCountOverride?: number;
  localSpace?: boolean;
}

function getWindTarget(mode: WindMode, t: number): [number, number] {
  switch (mode) {
    case 'none':
      return [0, 0];
    case 'breeze-left':
      return [-2.4, 0.25];
    case 'strong-left':
      return [-6.8 + Math.sin(t * 1.1) * 0.85, 0.5];
    case 'breeze-right':
      return [2.4, -0.25];
    case 'strong-right':
      return [6.8 + Math.sin(t * 1.1) * 0.85, -0.5];
    case 'changing':
      return [
        Math.sin(t * 0.22) * 4.8 + Math.sin(t * 0.085 + 1.2) * 1.8,
        Math.cos(t * 0.14) * 0.65,
      ];
  }
}

export const SnowSystem: React.FC<SnowSystemProps> = memo(({
  boxSize = [60, 22, 56] as [number, number, number],
  position = [0, 0, 2] as [number, number, number],
  maxCountOverride,
  localSpace = false,
}) => {
  const { settings, activeVisualEffect } = useWorld();
  const preset = QUALITY_PRESETS[settings.quality];

  const baseCount = SNOW_BASE_COUNTS[settings.snowIntensity];
  const rawCount = Math.floor(baseCount * preset.snowMultiplier);
  const particleCount = maxCountOverride ? Math.min(rawCount, maxCountOverride) : rawCount;
  const snowActive = settings.snowEnabled && settings.snowIntensity !== 'off' && particleCount > 0;

  const material = useMemo(() => createSnowParticleMaterial(), []);
  const pointsRef = useRef<THREE.Points>(null);

  // Smooth wind state refs (0 React re-renders per frame)
  const windXRef = useRef(0);
  const windZRef = useRef(0);

  // Pre-allocated typed-array particle pool
  const pool = useMemo(() => {
    const count = Math.max(1, particleCount);
    const rng = mulberry32(99123);
    const halfX = boxSize[0] * 0.5;
    const heightSpan = boxSize[1];
    const halfZ = boxSize[2] * 0.5;

    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    const alphas = new Float32Array(count);
    const baseSpeeds = new Float32Array(count);
    const windScales = new Float32Array(count);
    const groundYs = new Float32Array(count);
    const settleTimers = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const px = range(rng, -halfX, halfX);
      const pz = range(rng, -halfZ, halfZ);
      const gY = localSpace ? -heightSpan * 0.5 : getTerrainHeight(px + position[0], pz + position[2]);
      const py = gY + 0.05 + range(rng, 0, heightSpan);

      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = pz;

      sizes[i] = range(rng, 0.85, 2.35);
      phases[i] = range(rng, 0, Math.PI * 2);
      baseSpeeds[i] = range(rng, 1.15, 2.45);
      windScales[i] = range(rng, 0.78, 1.24);
      groundYs[i] = gY;
      settleTimers[i] = 0;

      // Smooth fade-in over top 2.4m
      const ceiling = gY + heightSpan;
      const topDist = Math.max(0, ceiling - py);
      alphas[i] = Math.min(1, topDist / 2.4) * 0.86;
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    const alphaAttr = new THREE.BufferAttribute(alphas, 1);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);

    geo.setAttribute('position', posAttr);
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aAlpha', alphaAttr);

    return {
      count,
      halfX,
      heightSpan,
      halfZ,
      geo,
      posAttr,
      alphaAttr,
      positions,
      phases,
      alphas,
      baseSpeeds,
      windScales,
      groundYs,
      settleTimers,
    };
  }, [particleCount, boxSize[0], boxSize[1], boxSize[2], position[0], position[2], localSpace]);

  useEffect(() => {
    return () => {
      pool.geo.dispose();
    };
  }, [pool]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  // Clear debug metrics cleanly when exterior snow is toggled off
  useEffect(() => {
    if (localSpace || typeof window === 'undefined') return;
    if (!snowActive) {
      (window as unknown as Record<string, unknown>).__DECEMBER_SNOW_DEBUG__ = {
        active: false,
        particleCount: 0,
        snowType: settings.snowType,
        windMode: settings.windMode,
        currentWindX: 0,
        currentWindZ: 0,
      };
    }
  }, [localSpace, snowActive, settings.snowType, settings.windMode]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    const targetSnowType = settings.snowType === 'snowballs' ? 1.0 : 0.0;
    material.uniforms.uSnowType.value = targetSnowType;

    const targetGold = activeVisualEffect === 'goldSnow' ? 1.0 : 0.0;
    const goldAlpha = 1 - Math.exp(-2.5 * dt);
    material.uniforms.uGoldTint.value = THREE.MathUtils.lerp(
      material.uniforms.uGoldTint.value,
      targetGold,
      goldAlpha,
    );

    if (!snowActive || !settings.motionEnabled) return;
    material.uniforms.uTime.value = t;

    const [targetWX, targetWZ] = getWindTarget(settings.windMode, t);
    const windLerp = 1 - Math.exp(-3.0 * dt);
    windXRef.current = THREE.MathUtils.lerp(windXRef.current, targetWX, windLerp);
    windZRef.current = THREE.MathUtils.lerp(windZRef.current, targetWZ, windLerp);

    const wx = windXRef.current;
    const wz = windZRef.current;
    const isSnowball = settings.snowType === 'snowballs';
    const fallMul = isSnowball ? 1.62 : 1.0;
    const windMul = isSnowball ? 0.82 : 1.18;
    const swayAmp = isSnowball ? 0.14 : settings.windMode === 'none' ? 0.22 : 0.42;

    const {
      count,
      halfX,
      heightSpan,
      halfZ,
      positions,
      phases,
      alphas,
      baseSpeeds,
      windScales,
      groundYs,
      settleTimers,
      posAttr,
      alphaAttr,
    } = pool;

    let minY = Infinity;
    let maxY = -Infinity;
    let nearGroundCount = 0;
    let settlingCount = 0;

    const boxSpanX = halfX * 2;
    const boxSpanZ = halfZ * 2;
    const settleDuration = isSnowball ? 0.45 : 0.65;

    for (let i = 0; i < count; i++) {
      const idx3 = i * 3;

      if (settleTimers[i] > 0) {
        settlingCount++;
        const nextSettle = settleTimers[i] + dt;
        if (nextSettle >= settleDuration) {
          // Respawn cleanly near top of world sky column with deterministic phase shift
          const nx = ((positions[idx3] + halfX * 0.63 + i * 0.37) % boxSpanX) - halfX;
          const nz = ((positions[idx3 + 2] + halfZ * 0.41 + i * 0.53) % boxSpanZ) - halfZ;
          const newGY = localSpace ? -heightSpan * 0.5 : getTerrainHeight(nx + position[0], nz + position[2]);
          groundYs[i] = newGY;
          positions[idx3] = nx;
          positions[idx3 + 2] = nz;
          positions[idx3 + 1] = newGY + heightSpan * (0.86 + (i % 7) * 0.025);
          settleTimers[i] = 0;
          alphas[i] = 0.02;
        } else {
          settleTimers[i] = nextSettle;
          alphas[i] = Math.max(0, 1 - nextSettle / settleDuration) * 0.82;
        }
      } else {
        const ph = phases[i];
        let x = positions[idx3] + (wx * windMul * windScales[i] + Math.sin(t * 1.55 + ph) * swayAmp) * dt;
        let z = positions[idx3 + 2] + (wz * windMul * windScales[i] + Math.cos(t * 1.2 + ph * 1.3) * swayAmp * 0.7) * dt;
        let y = positions[idx3 + 1] - baseSpeeds[i] * fallMul * dt;

        let wrapped = false;
        if (x > halfX) {
          x -= boxSpanX;
          wrapped = true;
        } else if (x < -halfX) {
          x += boxSpanX;
          wrapped = true;
        }
        if (z > halfZ) {
          z -= boxSpanZ;
          wrapped = true;
        } else if (z < -halfZ) {
          z += boxSpanZ;
          wrapped = true;
        }

        // Refresh ground elevation when wrapping or smoothly every ~10 frames
        if (wrapped || (i + Math.floor(t * 60)) % 14 === 0) {
          groundYs[i] = localSpace ? -heightSpan * 0.5 : getTerrainHeight(x + position[0], z + position[2]);
        }

        const targetFloor = groundYs[i] + 0.04;
        if (y <= targetFloor) {
          y = targetFloor;
          settleTimers[i] = 0.001;
          alphas[i] = 0.82;
        } else {
          const ceiling = groundYs[i] + heightSpan;
          const distFromTop = Math.max(0, ceiling - y);
          const fadeIn = Math.min(1, distFromTop / 2.4);
          alphas[i] = fadeIn * 0.86;
        }

        positions[idx3] = x;
        positions[idx3 + 1] = y;
        positions[idx3 + 2] = z;
      }

      const curY = positions[idx3 + 1];
      if (curY < minY) minY = curY;
      if (curY > maxY) maxY = curY;
      if (curY - groundYs[i] < 0.75) nearGroundCount++;
    }

    posAttr.needsUpdate = true;
    alphaAttr.needsUpdate = true;

    if (!localSpace && typeof window !== 'undefined') {
      (window as unknown as Record<string, unknown>).__DECEMBER_SNOW_DEBUG__ = {
        active: true,
        particleCount: count,
        snowType: settings.snowType,
        windMode: settings.windMode,
        currentWindX: Number(wx.toFixed(2)),
        currentWindZ: Number(wz.toFixed(2)),
        minY: Number(minY.toFixed(2)),
        maxY: Number(maxY.toFixed(2)),
        nearGroundCount,
        settlingCount,
      };
    }
  });

  if (!snowActive) {
    return null;
  }

  return <points ref={pointsRef} position={position} geometry={pool.geo} material={material} frustumCulled={false} />;
});
