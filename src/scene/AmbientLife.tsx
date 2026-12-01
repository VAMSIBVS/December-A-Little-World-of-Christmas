import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ambientEventManager } from '../events/ambientEventManager';
import { useWorld } from '../store/worldStore';
import { getTerrainHeight } from '../three/terrain';
import { mulberry32, range } from '../utils/seededRandom';
import { getSoftGlowTexture } from '../three/textures';

export const AmbientLife: React.FC = memo(() => {
  const { settings } = useWorld();
  const foxGroupRef = useRef<THREE.Group>(null);
  const foxTailRef = useRef<THREE.Mesh>(null);
  const foxHeadRef = useRef<THREE.Group>(null);

  const birdsGroupRef = useRef<THREE.Group>(null);
  const birdRefs = useRef<(THREE.Group | null)[]>([]);

  const deerGroupRef = useRef<THREE.Group>(null);
  const deerHeadRef = useRef<THREE.Group>(null);

  const motesRef = useRef<THREE.Points>(null);
  const softGlowTex = useMemo(() => getSoftGlowTexture(), []);

  // Ultra-light winter air motes floating softly through moonlight
  const { motesGeo, motesMat } = useMemo(() => {
    const count = settings.quality === 'LOW' ? 28 : 48;
    const rng = mulberry32(4291);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = range(rng, -15, 15);
      pos[i * 3 + 1] = range(rng, 0.8, 7.5);
      pos[i * 3 + 2] = range(rng, -12, 13);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      map: softGlowTex,
      color: '#dcecff',
      size: 0.24,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { motesGeo: geo, motesMat: mat };
  }, [settings.quality, softGlowTex]);

  useEffect(() => {
    return () => {
      motesGeo.dispose();
      motesMat.dispose();
    };
  }, [motesGeo, motesMat]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const eventsEnabled = settings.skyEventsEnabled !== false && settings.motionEnabled;
    const snap = ambientEventManager.getSnapshot();

    // Gentle drift of moonlit winter air motes
    if (motesRef.current && settings.motionEnabled) {
      motesRef.current.rotation.y = t * 0.015;
      motesRef.current.position.y = Math.sin(t * 0.3) * 0.14;
    }

    // 1. Rare Snow Fox softly crossing the outer forest snow edge
    const foxStrength = eventsEnabled ? ambientEventManager.getWildlifeStrength('snowFox') : 0;
    if (foxGroupRef.current) {
      foxGroupRef.current.visible = foxStrength > 0.015;
      if (foxGroupRef.current.visible) {
        const p = ambientEventManager.getWildlifeProgress('snowFox');
        const dir = snap.wildlifeSeed % 2 === 0 ? 1 : -1;
        const u = dir > 0 ? p : 1 - p;
        const x = THREE.MathUtils.lerp(-11.2, -5.6, u) + Math.sin(u * Math.PI) * 1.4;
        const z = THREE.MathUtils.lerp(4.6, -7.8, u);
        const y = getTerrainHeight(x, z) + 0.04 + Math.abs(Math.sin(t * 7.2)) * 0.03;

        const nextU = Math.min(1, u + 0.02 * dir);
        const nx = THREE.MathUtils.lerp(-11.2, -5.6, nextU) + Math.sin(nextU * Math.PI) * 1.4;
        const nz = THREE.MathUtils.lerp(4.6, -7.8, nextU);
        const yaw = Math.atan2(nx - x, nz - z);

        foxGroupRef.current.position.set(x, y, z);
        foxGroupRef.current.rotation.y = yaw;
        foxGroupRef.current.scale.setScalar(0.5 + foxStrength * 0.5);

        if (foxTailRef.current) {
          foxTailRef.current.rotation.y = Math.sin(t * 5.2) * 0.25;
        }
        if (foxHeadRef.current) {
          foxHeadRef.current.rotation.y = Math.sin(t * 1.8) * 0.16;
        }
      }
    }

    // 2. Quiet flock of 4 winter birds gliding across twilight pines
    const birdsStrength = eventsEnabled ? ambientEventManager.getWildlifeStrength('winterBirds') : 0;
    if (birdsGroupRef.current) {
      birdsGroupRef.current.visible = birdsStrength > 0.015;
      if (birdsGroupRef.current.visible) {
        const p = ambientEventManager.getWildlifeProgress('winterBirds');
        const dir = snap.wildlifeSeed % 2 === 0 ? 1 : -1;
        const x = THREE.MathUtils.lerp(-18 * dir, 18 * dir, p);
        const y = 10.6 + Math.sin(p * Math.PI) * 1.6;
        const z = -9.5 + Math.cos(p * Math.PI) * 3.0;
        birdsGroupRef.current.position.set(x, y, z);
        birdsGroupRef.current.rotation.y = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        birdsGroupRef.current.scale.setScalar(0.65 + birdsStrength * 0.35);

        birdRefs.current.forEach((b, idx) => {
          if (!b) return;
          const flap = Math.sin(t * 9.5 + idx * 1.1) * 0.38;
          b.rotation.z = flap * 0.45;
          b.position.y = Math.sin(t * 2.4 + idx) * 0.12;
        });
      }
    }

    // 3. Distant Deer silhouette emerging quietly among snowy evergreens
    const deerStrength = eventsEnabled ? ambientEventManager.getWildlifeStrength('distantDeer') : 0;
    if (deerGroupRef.current) {
      deerGroupRef.current.visible = deerStrength > 0.015;
      if (deerGroupRef.current.visible) {
        const p = ambientEventManager.getWildlifeProgress('distantDeer');
        const onRight = snap.wildlifeSeed % 2 === 0;
        const walkPhase = Math.max(0, (p - 0.55) / 0.45);
        const x = (onRight ? 12.6 : -13.2) + (onRight ? walkPhase * 2.2 : -walkPhase * 2.2);
        const z = -10.8 - walkPhase * 2.0;
        const y = getTerrainHeight(x, z) + Math.abs(Math.sin(walkPhase * 14)) * 0.02;

        deerGroupRef.current.position.set(x, y, z);
        deerGroupRef.current.rotation.y = onRight ? -0.65 : 0.72;
        deerGroupRef.current.scale.setScalar(0.55 + deerStrength * 0.45);

        if (deerHeadRef.current) {
          deerHeadRef.current.rotation.x = Math.sin(t * 1.1) * 0.12;
          deerHeadRef.current.rotation.y = Math.sin(t * 0.65) * 0.28;
        }
      }
    }
  });

  return (
    <group>
      {/* Subtle drifting winter motes */}
      <points ref={motesRef} geometry={motesGeo} material={motesMat} frustumCulled={false} />

      {/* 1. Arctic Snow Fox */}
      <group ref={foxGroupRef} visible={false}>
        <mesh position={[0, 0.24, 0]} castShadow>
          <boxGeometry args={[0.24, 0.22, 0.54]} />
          <meshLambertMaterial color="#e8eef7" />
        </mesh>
        <group ref={foxHeadRef} position={[0, 0.36, 0.29]}>
          <mesh>
            <boxGeometry args={[0.17, 0.16, 0.2]} />
            <meshLambertMaterial color="#eff4fc" />
          </mesh>
          <mesh position={[0, -0.02, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.055, 0.14, 5]} />
            <meshLambertMaterial color="#dce6f4" />
          </mesh>
          <mesh position={[-0.055, 0.11, -0.02]}>
            <coneGeometry args={[0.035, 0.09, 4]} />
            <meshLambertMaterial color="#cbd8eb" />
          </mesh>
          <mesh position={[0.055, 0.11, -0.02]}>
            <coneGeometry args={[0.035, 0.09, 4]} />
            <meshLambertMaterial color="#cbd8eb" />
          </mesh>
        </group>
        <mesh ref={foxTailRef} position={[0, 0.26, -0.34]} rotation={[-0.4, 0, 0]}>
          <coneGeometry args={[0.075, 0.38, 6]} />
          <meshLambertMaterial color="#eef3fa" />
        </mesh>
      </group>

      {/* 2. Winter Birds Flock */}
      <group ref={birdsGroupRef} visible={false}>
        {[
          [0, 0, 0],
          [-0.85, 0.18, -0.65],
          [-1.55, -0.1, -1.2],
          [-0.95, 0.12, 0.72],
        ].map((offset, idx) => (
          <group
            key={`bird-${idx}`}
            ref={(el) => {
              birdRefs.current[idx] = el;
            }}
            position={offset as [number, number, number]}
          >
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <coneGeometry args={[0.045, 0.22, 5]} />
              <meshBasicMaterial color="#182235" />
            </mesh>
            <mesh position={[0, 0.01, 0.14]} rotation={[0.15, 0, 0]}>
              <boxGeometry args={[0.07, 0.012, 0.26]} />
              <meshBasicMaterial color="#1f2d45" />
            </mesh>
            <mesh position={[0, 0.01, -0.14]} rotation={[-0.15, 0, 0]}>
              <boxGeometry args={[0.07, 0.012, 0.26]} />
              <meshBasicMaterial color="#1f2d45" />
            </mesh>
          </group>
        ))}
      </group>

      {/* 3. Distant Deer Silhouette */}
      <group ref={deerGroupRef} visible={false}>
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[0.36, 0.36, 0.92]} />
          <meshLambertMaterial color="#2b384e" />
        </mesh>
        {[
          [-0.11, 0.32, 0.3],
          [0.11, 0.32, 0.3],
          [-0.11, 0.32, -0.32],
          [0.11, 0.32, -0.32],
        ].map((leg, idx) => (
          <mesh key={`leg-${idx}`} position={leg as [number, number, number]}>
            <cylinderGeometry args={[0.035, 0.03, 0.64, 5]} />
            <meshLambertMaterial color="#243044" />
          </mesh>
        ))}
        <group ref={deerHeadRef} position={[0, 1.02, 0.44]}>
          <mesh position={[0, -0.05, -0.04]} rotation={[0.35, 0, 0]}>
            <cylinderGeometry args={[0.08, 0.11, 0.42, 6]} />
            <meshLambertMaterial color="#2b384e" />
          </mesh>
          <mesh position={[0, 0.14, 0.06]}>
            <boxGeometry args={[0.16, 0.15, 0.26]} />
            <meshLambertMaterial color="#313f57" />
          </mesh>
          {/* Minimal silhouette antlers */}
          <mesh position={[-0.08, 0.32, -0.02]} rotation={[0, 0, 0.35]}>
            <cylinderGeometry args={[0.014, 0.018, 0.34, 4]} />
            <meshLambertMaterial color="#404f66" />
          </mesh>
          <mesh position={[0.08, 0.32, -0.02]} rotation={[0, 0, -0.35]}>
            <cylinderGeometry args={[0.014, 0.018, 0.34, 4]} />
            <meshLambertMaterial color="#404f66" />
          </mesh>
        </group>
      </group>
    </group>
  );
});
