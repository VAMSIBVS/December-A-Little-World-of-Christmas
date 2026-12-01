import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { QUALITY_PRESETS } from '../utils/quality';
import { ambientEventManager } from '../events/ambientEventManager';
import { useWorld } from '../store/worldStore';

const BASE_MOON_COLOR = new THREE.Color('#9ec4f5');
const BOOST_MOON_COLOR = new THREE.Color('#cbe2ff');
const BASE_HEMI_SKY = new THREE.Color('#4870ad');
const BOOST_HEMI_SKY = new THREE.Color('#6ea4ec');
const FIRE_COLOR_COOL = new THREE.Color('#ff7224');
const FIRE_COLOR_WARM = new THREE.Color('#ff9d4a');

export const Lighting: React.FC = () => {
  const { sceneMode, seatedMode, cabinCandleMode, settings, fireIntensity, fireFuel, restockTrigger } =
    useWorld();
  const preset = QUALITY_PRESETS[settings.quality];

  const exteriorFireRef = useRef<THREE.PointLight>(null);
  const interiorFireRef = useRef<THREE.PointLight>(null);
  const moonDirRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const flareRef = useRef(0);
  const prevRestockRef = useRef(restockTrigger);
  const moonMixRef = useRef(0);

  useEffect(() => {
    if (restockTrigger !== prevRestockRef.current) {
      prevRestockRef.current = restockTrigger;
      flareRef.current = 0.65;
    }
  }, [restockTrigger]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.08);
    if (flareRef.current > 0) {
      flareRef.current = Math.max(0, flareRef.current - dt * 0.18);
    }

    const t = clock.getElapsedTime();
    const flicker = settings.motionEnabled
      ? Math.sin(t * 7.3) * 0.12 + Math.sin(t * 13.7) * 0.07 + Math.cos(t * 4.1) * 0.08
      : 0;
    const scale =
      (fireIntensity === 'roaring' ? 1.32 : fireIntensity === 'cozy' ? 1.0 : 0.58) *
      (0.68 + fireFuel * 0.52 + flareRef.current);

    if (exteriorFireRef.current) {
      const seatWarmth = seatedMode === 'firepit' ? 1.24 : 1.0;
      exteriorFireRef.current.intensity = (2.8 + flicker * 1.4) * scale * seatWarmth;
    }
    if (interiorFireRef.current) {
      const slowWave = settings.motionEnabled ? Math.sin(t * 1.8) * 0.5 + 0.5 : 0.5;
      const candleBoost = cabinCandleMode ? 1.18 : 1.0;
      interiorFireRef.current.intensity = (7.2 + flicker * 2.6) * scale * candleBoost;
      interiorFireRef.current.color.lerpColors(FIRE_COLOR_COOL, FIRE_COLOR_WARM, slowWave);
      if (settings.motionEnabled) {
        interiorFireRef.current.position.set(
          Math.sin(t * 5.2) * 0.032,
          1.08 + Math.cos(t * 4.7) * 0.028,
          -2.62 + Math.sin(t * 3.9) * 0.024,
        );
      }
    }

    // Smoothly modulate existing moonlight & hemisphere for Moonlight Glow ambient event
    if (sceneMode === 'exterior') {
      const targetMoon = ambientEventManager.getEventStrength('moonlight');
      const alpha = 1 - Math.exp(-2.0 * dt);
      moonMixRef.current = THREE.MathUtils.lerp(moonMixRef.current, targetMoon, alpha);
      const m = moonMixRef.current;

      if (moonDirRef.current) {
        moonDirRef.current.intensity = 1.24 + m * 0.52;
        moonDirRef.current.color.lerpColors(BASE_MOON_COLOR, BOOST_MOON_COLOR, m);
      }
      if (hemiRef.current) {
        hemiRef.current.intensity = 0.78 + m * 0.24;
        hemiRef.current.color.lerpColors(BASE_HEMI_SKY, BOOST_HEMI_SKY, m);
      }
    }
  });

  if (sceneMode === 'interior') {
    return (
      <>
        <color attach="background" args={['#09070a']} />
        <hemisphereLight args={['#ffd9a8', '#2a1810', 0.68]} />

        <pointLight
          ref={interiorFireRef}
          position={[0, 1.15, -2.55]}
          color="#ff8a36"
          intensity={8.5}
          distance={14}
          decay={1.6}
          castShadow={settings.shadowsEnabled}
          shadow-mapSize-width={preset.shadowMapSize}
          shadow-mapSize-height={preset.shadowMapSize}
          shadow-bias={-0.0005}
        />

        <pointLight
          position={[0, 3.35, 0.2]}
          color="#ffd296"
          intensity={cabinCandleMode ? 1.15 : 3.2}
          distance={12}
          decay={1.8}
        />
        <directionalLight
          position={[-8, 3.5, 0]}
          color="#76a8eb"
          intensity={cabinCandleMode ? 1.45 : 0.95}
        />
      </>
    );
  }

  return (
    <>
      <color attach="background" args={['#050a14']} />
      <hemisphereLight ref={hemiRef} args={['#4870ad', '#121e33', 0.78]} />

      <directionalLight
        ref={moonDirRef}
        position={[-24, 24, -44]}
        color="#9ec4f5"
        intensity={1.24}
        castShadow={settings.shadowsEnabled}
        shadow-mapSize-width={preset.shadowMapSize}
        shadow-mapSize-height={preset.shadowMapSize}
        shadow-camera-near={4}
        shadow-camera-far={55}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0004}
      />

      <pointLight position={[0, 2.35, 2.6]} color="#ffa64d" intensity={5.8} distance={13.5} decay={1.65} />

      <pointLight
        ref={exteriorFireRef}
        position={[2.5, 0.72, 6.0]}
        color="#ff7b28"
        intensity={3.1}
        distance={10.0}
        decay={1.7}
      />
    </>
  );
};
