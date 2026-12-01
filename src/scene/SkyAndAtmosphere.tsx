import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import {
  createAuroraCurtainMaterial,
  createMoonDiscMaterial,
  createMoonHaloMaterial,
  createNightSkyMaterial,
} from '../three/shaders';
import { getMoonTexture } from '../three/textures';
import { mulberry32, range } from '../utils/seededRandom';
import { QUALITY_PRESETS } from '../utils/quality';
import { ambientEventManager } from '../events/ambientEventManager';
import { useWorld } from '../store/worldStore';

export const MOON_POSITION: [number, number, number] = [-26, 24, -58];
export const MOON_RADIUS = 4.6;

export const SkyAndAtmosphere: React.FC = memo(() => {
  const { entered, isTabHidden, settings, activeVisualEffect } = useWorld();
  const skyMat = useMemo(() => createNightSkyMaterial(), []);
  const auroraMat = useMemo(() => createAuroraCurtainMaterial(), []);
  const moonTex = useMemo(() => getMoonTexture(), []);
  const moonDiscMat = useMemo(() => createMoonDiscMaterial(moonTex), [moonTex]);
  const moonHaloMat = useMemo(() => createMoonHaloMaterial(), []);

  const skyRef = useRef<THREE.Mesh>(null);
  const auroraRef = useRef<THREE.Mesh>(null);
  const moonGroupRef = useRef<THREE.Group>(null);

  const preset = QUALITY_PRESETS[settings.quality];
  const starCount = activeVisualEffect === 'starburst' ? preset.starCount * 1.5 : preset.starCount;

  // Curved open-arc ribbon high above the northern mountain ridge for flowing Aurora Borealis curtains
  const auroraGeo = useMemo(() => {
    const geo = new THREE.CylinderGeometry(64, 68, 28, 44, 6, true, Math.PI * 0.72, Math.PI * 0.86);
    geo.scale(-1, 1, 1); // Face inward toward the cabin clearing
    return geo;
  }, []);

  const mountainGeo = useMemo(() => {
    const rng = mulberry32(8421);
    const radialSegments = 72;
    const rings = 4;
    const geo = new THREE.PlaneGeometry(2, 2, radialSegments, rings);
    const pos = geo.attributes.position;
    const colors: number[] = [];

    for (let i = 0; i < pos.count; i++) {
      const ix = i % (radialSegments + 1);
      const iz = Math.floor(i / (radialSegments + 1));

      const angle = (ix / radialSegments) * Math.PI * 2;
      const baseRadius = 56 + iz * 11;
      const radiusJitter = iz === 0 ? 0 : Math.sin(angle * 7 + iz) * 3.5;
      const r = baseRadius + radiusJitter;

      let y = -1.5;
      if (iz === 1) {
        y = 3.5 + Math.abs(Math.sin(angle * 5.0 + 0.8)) * 5.5 + range(rng, -1, 1.5);
      } else if (iz === 2) {
        y = 7.0 + Math.abs(Math.cos(angle * 4.0 - 0.5)) * 10.5 + Math.sin(angle * 11.0) * 2.8;
      } else if (iz === 3) {
        y = 4.5 + Math.abs(Math.sin(angle * 6.0 + 1.2)) * 6.0;
      } else if (iz === 4) {
        y = -2.0;
      }

      pos.setXYZ(i, Math.cos(angle) * r, y, Math.sin(angle) * r);

      const snowMix = THREE.MathUtils.smoothstep(y, 6.2, 13.5);
      const col = new THREE.Color().lerpColors(
        new THREE.Color('#132138'),
        new THREE.Color('#8eaad0'),
        snowMix * 0.72,
      );
      colors.push(col.r, col.g, col.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      skyMat.dispose();
      auroraMat.dispose();
      moonDiscMat.dispose();
      moonHaloMat.dispose();
      auroraGeo.dispose();
      mountainGeo.dispose();
    };
  }, [skyMat, auroraMat, moonDiscMat, moonHaloMat, auroraGeo, mountainGeo]);

  useFrame(({ clock, camera }, delta) => {
    const dt = Math.min(delta, 0.1);
    if (entered && !isTabHidden) {
      ambientEventManager.tick(dt);
    }

    const qLevel = settings.quality === 'LOW' ? 0.0 : settings.quality === 'MEDIUM' ? 1.0 : 2.0;
    skyMat.uniforms.uQuality.value = qLevel;
    auroraMat.uniforms.uQuality.value = qLevel;

    const eventAurora = ambientEventManager.getEventStrength('aurora');
    const giftAurora = activeVisualEffect === 'aurora' ? 0.92 : 0.0;
    const targetAurora = Math.max(eventAurora, giftAurora);
    const targetMoon = ambientEventManager.getEventStrength('moonlight');
    const targetSleigh = ambientEventManager.getEventStrength('sleigh');

    const alpha = 1 - Math.exp(-2.2 * dt);
    skyMat.uniforms.uAuroraStrength.value = THREE.MathUtils.lerp(
      skyMat.uniforms.uAuroraStrength.value,
      targetAurora,
      alpha,
    );
    skyMat.uniforms.uMoonBoost.value = THREE.MathUtils.lerp(
      skyMat.uniforms.uMoonBoost.value,
      Math.max(targetMoon, targetSleigh * 0.65),
      alpha,
    );

    if (settings.motionEnabled) {
      const t = clock.getElapsedTime();
      skyMat.uniforms.uTime.value = t;
      auroraMat.uniforms.uTime.value = t;
    }

    const curAurora = skyMat.uniforms.uAuroraStrength.value;
    auroraMat.uniforms.uStrength.value = curAurora;

    if (auroraRef.current) {
      auroraRef.current.visible = curAurora > 0.015 && settings.quality !== 'LOW';
    }

    // Billboard detailed lunar disc toward active camera & drive soft atmospheric glow
    if (moonGroupRef.current) {
      moonGroupRef.current.lookAt(camera.position);
      const m = skyMat.uniforms.uMoonBoost.value;
      moonDiscMat.uniforms.uMoonBoost.value = m;
      moonDiscMat.uniforms.uSleighGlow.value = targetSleigh;
      moonHaloMat.uniforms.uMoonBoost.value = m;
      moonHaloMat.uniforms.uSleighGlow.value = targetSleigh;
    }
  });

  return (
    <group>
      <mesh ref={skyRef} material={skyMat} renderOrder={-10}>
        <sphereGeometry args={[125, 24, 18]} />
      </mesh>

      {/* Flowing Aurora Borealis light curtain (visible only while active, 1 draw call) */}
      <mesh
        ref={auroraRef}
        position={[0, 31, 0]}
        geometry={auroraGeo}
        material={auroraMat}
        visible={false}
        renderOrder={-5}
      />

      {/* Atmospheric distance fog: keeps clearing rich & foreground dark while softly misting far tree layers */}
      <fog attach="fog" args={['#09172e', 20, 78]} />

      <Stars
        radius={88}
        depth={30}
        count={Math.floor(starCount)}
        factor={activeVisualEffect === 'starburst' ? 4.4 : 3.0}
        saturation={0.25}
        fade
        speed={settings.motionEnabled ? 0.35 : 0}
      />

      <group ref={moonGroupRef} position={MOON_POSITION}>
        <mesh material={moonHaloMat} renderOrder={-6}>
          <planeGeometry args={[MOON_RADIUS * 5.6, MOON_RADIUS * 5.6]} />
        </mesh>
        <mesh position={[0, 0, 0.12]} material={moonDiscMat} renderOrder={-4}>
          <planeGeometry args={[MOON_RADIUS * 2.08, MOON_RADIUS * 2.08]} />
        </mesh>
      </group>

      <mesh geometry={mountainGeo} receiveShadow={false}>
        <meshLambertMaterial vertexColors flatShading />
      </mesh>
    </group>
  );
});
