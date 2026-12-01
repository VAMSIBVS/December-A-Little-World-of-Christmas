import React, { memo, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { getTerrainHeight } from '../three/terrain';
import { getSoftGlowTexture, getWoodTextures } from '../three/textures';
import { useSetHoverTarget, useWorld } from '../store/worldStore';
import type { DiscoveryMemory } from '../types/world';

const DISCOVERY_MEMORIES: Record<'mailbox' | 'lantern' | 'bench', DiscoveryMemory> = {
  mailbox: {
    id: 'mailbox',
    title: 'Winter Post · No. 12',
    subtitle: 'Found inside the frosted mailbox',
    body: 'Tucked under a dusting of frost sits a single unsealed postcard written in steady ink: "I hope this December gives you permission to slow down, breathe the crisp night air, and keep whatever matters close."',
    signature: '— Left before the first snow',
  },
  lantern: {
    id: 'lantern',
    title: 'A Lantern in the Pines',
    subtitle: 'Still warm along the forest edge',
    body: 'Someone hung an oil lantern here where the path meets the deeper spruce trees. Even on the quietest nights of winter, a little light left behind reminds travelers they are not alone.',
    signature: '— Forest Keeper’s Note',
  },
  bench: {
    id: 'bench',
    title: 'The Forgotten Bench',
    subtitle: 'Carved softly into old timber',
    body: 'Brush away a corner of fresh snow and you can still read four faint words etched into the armrest: "Pause here. Watch snow." The pines keep every quiet hour spent listening to the wind.',
    signature: '— December Woods',
  },
};

export const ForestDiscoveries: React.FC = memo(() => {
  const { openDiscovery, settings } = useWorld();
  const setHoverTarget = useSetHoverTarget();

  const woodTex = useMemo(() => getWoodTextures(), []);
  const softGlowTex = useMemo(() => getSoftGlowTexture(), []);

  const mailboxMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const lanternGlassMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const benchWoodMatRef = useRef<THREE.MeshLambertMaterial>(null);

  const mailboxPos = useMemo(
    () => [6.4, getTerrainHeight(6.4, 5.1), 5.1] as [number, number, number],
    [],
  );
  const lanternPos = useMemo(
    () => [8.2, getTerrainHeight(8.2, -3.4), -3.4] as [number, number, number],
    [],
  );
  const benchPos = useMemo(
    () => [-7.8, getTerrainHeight(-7.8, -5.2), -5.2] as [number, number, number],
    [],
  );

  useFrame(({ clock }) => {
    if (lanternGlassMatRef.current && settings.motionEnabled) {
      const t = clock.getElapsedTime();
      lanternGlassMatRef.current.emissiveIntensity =
        1.45 + Math.sin(t * 4.3) * 0.14 + Math.cos(t * 7.1) * 0.08;
    }
  });

  return (
    <group>
      {/* 1. Mysterious Frosted Winter Mailbox */}
      <group position={mailboxPos} rotation={[0, 0.58, 0]}>
        <mesh
          position={[0, 0.72, 0]}
          visible={false}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            if (mailboxMatRef.current) {
              mailboxMatRef.current.emissive.set('#ffcf78');
              mailboxMatRef.current.emissiveIntensity = 0.28;
            }
            document.body.style.cursor = 'pointer';
            setHoverTarget({
              id: 'forest-mailbox',
              title: 'WINTER MAILBOX',
              subtitle: 'Open postcard',
            });
          }}
          onPointerOut={() => {
            if (mailboxMatRef.current) mailboxMatRef.current.emissiveIntensity = 0;
            document.body.style.cursor = 'auto';
            setHoverTarget(null);
          }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            openDiscovery(DISCOVERY_MEMORIES.mailbox);
          }}
        >
          <boxGeometry args={[0.75, 1.55, 0.75]} />
          <meshBasicMaterial />
        </mesh>

        {/* Wooden post */}
        <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.12, 0.96, 0.12]} />
          <meshLambertMaterial map={woodTex.map} color="#5b3b24" />
        </mesh>
        {/* Mailbox body */}
        <mesh position={[0, 0.98, 0.05]} castShadow>
          <boxGeometry args={[0.28, 0.24, 0.44]} />
          <meshLambertMaterial ref={mailboxMatRef} color="#244935" />
        </mesh>
        {/* Rounded roof & snow cap */}
        <mesh position={[0, 1.1, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.44, 8, 1, false, 0, Math.PI]} />
          <meshLambertMaterial color="#e6f0fc" />
        </mesh>
        {/* Small red brass flag */}
        <mesh position={[0.155, 1.02, -0.05]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.02, 0.16, 0.08]} />
          <meshLambertMaterial color="#b43034" />
        </mesh>
      </group>

      {/* 2. Solitary Glowing Forest Lantern */}
      <group position={lanternPos} rotation={[0, -0.7, 0]}>
        <mesh
          position={[0, 0.9, 0.1]}
          visible={false}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            if (lanternGlassMatRef.current) {
              lanternGlassMatRef.current.emissiveIntensity = 2.4;
            }
            document.body.style.cursor = 'pointer';
            setHoverTarget({
              id: 'forest-lantern',
              title: 'FOREST LANTERN',
              subtitle: 'Read the quiet note',
            });
          }}
          onPointerOut={() => {
            if (lanternGlassMatRef.current) lanternGlassMatRef.current.emissiveIntensity = 1.45;
            document.body.style.cursor = 'auto';
            setHoverTarget(null);
          }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            openDiscovery(DISCOVERY_MEMORIES.lantern);
          }}
        >
          <boxGeometry args={[0.9, 1.9, 0.9]} />
          <meshBasicMaterial />
        </mesh>

        {/* Crooked timber post */}
        <mesh position={[0, 0.86, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.075, 1.72, 6]} />
          <meshLambertMaterial map={woodTex.map} color="#4d321d" />
        </mesh>
        <mesh position={[0, 1.62, 0.18]} rotation={[0.2, 0, 0]}>
          <boxGeometry args={[0.08, 0.08, 0.44]} />
          <meshLambertMaterial color="#4d321d" />
        </mesh>
        {/* Hanging brass/iron lantern */}
        <group position={[0, 1.42, 0.36]}>
          <mesh position={[0, 0.13, 0]}>
            <coneGeometry args={[0.13, 0.09, 6]} />
            <meshLambertMaterial color="#252c36" />
          </mesh>
          <mesh>
            <boxGeometry args={[0.14, 0.2, 0.14]} />
            <meshStandardMaterial
              ref={lanternGlassMatRef}
              color="#ffd688"
              emissive="#ffaa42"
              emissiveIntensity={1.45}
              toneMapped={false}
            />
          </mesh>
          <sprite position={[0, 0, 0]} scale={[1.25, 1.25, 1]}>
            <spriteMaterial
              map={softGlowTex}
              color="#ffb85c"
              transparent
              opacity={0.34}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </sprite>
        </group>
      </group>

      {/* 3. Forgotten Snow-Covered Bench */}
      <group position={benchPos} rotation={[0, 0.72, 0]}>
        <mesh
          position={[0, 0.42, 0]}
          visible={false}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            if (benchWoodMatRef.current) {
              benchWoodMatRef.current.emissive.set('#ffc777');
              benchWoodMatRef.current.emissiveIntensity = 0.24;
            }
            document.body.style.cursor = 'pointer';
            setHoverTarget({
              id: 'forest-bench',
              title: 'SNOW-COVERED BENCH',
              subtitle: 'Inspect carved armrest',
            });
          }}
          onPointerOut={() => {
            if (benchWoodMatRef.current) benchWoodMatRef.current.emissiveIntensity = 0;
            document.body.style.cursor = 'auto';
            setHoverTarget(null);
          }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            openDiscovery(DISCOVERY_MEMORIES.bench);
          }}
        >
          <boxGeometry args={[1.6, 1.0, 0.95]} />
          <meshBasicMaterial />
        </mesh>

        {/* Bench legs */}
        <mesh position={[-0.55, 0.21, 0]} castShadow>
          <boxGeometry args={[0.12, 0.42, 0.44]} />
          <meshLambertMaterial color="#3c2618" />
        </mesh>
        <mesh position={[0.55, 0.21, 0]} castShadow>
          <boxGeometry args={[0.12, 0.42, 0.44]} />
          <meshLambertMaterial color="#3c2618" />
        </mesh>
        {/* Bench seat & backrest */}
        <mesh position={[0, 0.43, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.38, 0.08, 0.48]} />
          <meshLambertMaterial ref={benchWoodMatRef} map={woodTex.map} color="#583a24" />
        </mesh>
        <mesh position={[0, 0.68, -0.2]} rotation={[-0.14, 0, 0]} castShadow>
          <boxGeometry args={[1.38, 0.34, 0.07]} />
          <meshLambertMaterial map={woodTex.map} color="#583a24" />
        </mesh>
        {/* Soft snow drift over the wooden planks */}
        <mesh position={[0.06, 0.485, 0.02]}>
          <boxGeometry args={[1.28, 0.05, 0.4]} />
          <meshLambertMaterial color="#e5eef9" />
        </mesh>
      </group>
    </group>
  );
});
