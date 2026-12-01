import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ThreeEvent } from '@react-three/fiber';
import { createCountdownCanvas, getSoftGlowTexture, getWoodTextures } from '../three/textures';
import { getTerrainHeight } from '../three/terrain';
import { useSetHoverTarget, useWorld } from '../store/worldStore';

export function getCountdownTime(): {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isChristmas: boolean;
} {
  const now = new Date();
  const year = now.getFullYear();
  if (now.getMonth() === 11 && now.getDate() === 25) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isChristmas: true };
  }
  const targetYear = now.getMonth() === 11 && now.getDate() > 25 ? year + 1 : year;
  const target = new Date(targetYear, 11, 25, 0, 0, 0, 0);
  const diff = Math.max(0, target.getTime() - now.getTime());

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds, isChristmas: false };
}

export const CountdownSign: React.FC = memo(() => {
  const { setActivePanel } = useWorld();
  const setHoverTarget = useSetHoverTarget();
  const frameMatRef = useRef<THREE.MeshLambertMaterial>(null);

  const woodTex = useMemo(() => getWoodTextures(), []);
  const softGlowTex = useMemo(() => getSoftGlowTexture(), []);
  const plaque = useMemo(() => createCountdownCanvas(), []);

  useEffect(() => {
    const update = () => {
      const t = getCountdownTime();
      plaque.draw(t.days, t.hours, t.minutes, t.seconds, t.isChristmas);
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => {
      window.clearInterval(id);
      plaque.texture.dispose();
    };
  }, [plaque]);

  const signX = -3.15;
  const signZ = 5.4;
  const signY = getTerrainHeight(signX, signZ);

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (frameMatRef.current) {
      frameMatRef.current.emissive.set('#ffbe66');
      frameMatRef.current.emissiveIntensity = 0.22;
    }
    document.body.style.cursor = 'pointer';
    setHoverTarget({
      id: 'countdown',
      title: 'CHRISTMAS COUNTDOWN',
      subtitle: 'Days until December 25',
    });
  };

  const handleOut = () => {
    if (frameMatRef.current) {
      frameMatRef.current.emissiveIntensity = 0;
    }
    document.body.style.cursor = 'auto';
    setHoverTarget(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    setActivePanel('countdown');
  };

  return (
    <group position={[signX, signY, signZ]} rotation={[0, 0.34, 0]}>
      {/* Single invisible collider */}
      <mesh
        position={[0, 1.05, 0]}
        visible={false}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={handleClick}
      >
        <boxGeometry args={[1.68, 1.85, 0.4]} />
        <meshBasicMaterial />
      </mesh>

      {/* Support posts */}
      <mesh position={[-0.66, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.07, 1.78, 8]} />
        <meshLambertMaterial map={woodTex.map} />
      </mesh>
      <mesh position={[0.66, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.07, 1.78, 8]} />
        <meshLambertMaterial map={woodTex.map} />
      </mesh>

      {/* Wooden board frame (512:420 aspect-matched so text fits cleanly inside bounds) */}
      <mesh position={[0, 1.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.44, 1.2, 0.1]} />
        <meshLambertMaterial ref={frameMatRef} map={woodTex.map} />
      </mesh>

      {/* Live CanvasTexture plaque */}
      <mesh position={[0, 1.16, 0.055]}>
        <planeGeometry args={[1.30, 1.066]} />
        <meshBasicMaterial map={plaque.texture} />
      </mesh>

      {/* Snow cap atop signboard */}
      <mesh position={[0, 1.8, 0]} castShadow>
        <boxGeometry args={[1.56, 0.1, 0.24]} />
        <meshLambertMaterial color="#e8f1fc" />
      </mesh>

      {/* Hanging warm lantern with soft additive halo */}
      <group position={[0.84, 1.38, 0.04]}>
        <mesh position={[-0.1, 0.22, 0]}>
          <boxGeometry args={[0.24, 0.04, 0.04]} />
          <meshLambertMaterial color="#2a1d15" />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.065, 0.05, 0.17, 6]} />
          <meshBasicMaterial color="#ffd482" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.95, 0.95]} />
          <meshBasicMaterial
            map={softGlowTex}
            color="#ffaa45"
            transparent
            opacity={0.35}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>
    </group>
  );
});
