import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import type { MysteryGiftDef } from '../data/mysteryGifts';
import { getTerrainHeight } from '../three/terrain';
import { getSoftGlowTexture } from '../three/textures';
import { mergeStaticGeometries } from '../three/geometry';
import { useSetHoverTarget, useWorld } from '../store/worldStore';

interface GiftBoxProps {
  gift: MysteryGiftDef;
  isInterior: boolean;
  bodyRibbonsGeo: THREE.BufferGeometry;
  lidRibbonsGeo: THREE.BufferGeometry;
}

const SingleGiftBox: React.FC<GiftBoxProps> = memo(({
  gift,
  isInterior,
  bodyRibbonsGeo,
  lidRibbonsGeo,
}) => {
  const { discoveredGifts, discoverGift, settings } = useWorld();
  const setHoverTarget = useSetHoverTarget();

  const groupRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const sparkleRef = useRef<THREE.Mesh>(null);
  const boxMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const glowMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const hoveredRef = useRef(false);
  const softGlowTex = useMemo(() => getSoftGlowTexture(), []);

  const discovered = discoveredGifts.includes(gift.id);
  const yBase = isInterior ? gift.position[1] : getTerrainHeight(gift.position[0], gift.position[2]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.08);
    const alpha = 1 - Math.exp(-8 * dt);

    if (groupRef.current) {
      const targetScale = hoveredRef.current ? 1.12 : 1.0;
      const curScale = groupRef.current.scale.x;
      if (Math.abs(targetScale - curScale) > 0.002) {
        const nextScale = THREE.MathUtils.lerp(curScale, targetScale, alpha);
        groupRef.current.scale.setScalar(nextScale);
      }
    }

    if (lidRef.current) {
      const targetLidY = discovered ? 0.25 : 0.16;
      const targetLidRot = discovered ? -0.45 : 0;
      if (Math.abs(targetLidY - lidRef.current.position.y) > 0.001) {
        lidRef.current.position.y = THREE.MathUtils.lerp(lidRef.current.position.y, targetLidY, alpha);
        lidRef.current.rotation.x = THREE.MathUtils.lerp(lidRef.current.rotation.x, targetLidRot, alpha);
      }
    }

    if (sparkleRef.current && settings.motionEnabled && !discovered) {
      const t = clock.getElapsedTime();
      sparkleRef.current.position.y = 0.42 + Math.sin(t * 2.2 + gift.rotationY) * 0.06;
      sparkleRef.current.rotation.y = t * 1.1;
      if (glowMatRef.current) {
        glowMatRef.current.opacity = 0.22 + Math.sin(t * 1.8 + gift.rotationY) * 0.07;
      }
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hoveredRef.current = true;
    if (boxMatRef.current) {
      boxMatRef.current.emissive.set('#ffca78');
      boxMatRef.current.emissiveIntensity = 0.28;
    }
    document.body.style.cursor = 'pointer';
    setHoverTarget({
      id: gift.id,
      title: discovered ? gift.title : 'MYSTERY GIFT',
      subtitle: discovered ? 'View keepsake' : 'Discover',
    });
  };

  const handleOut = () => {
    hoveredRef.current = false;
    if (boxMatRef.current) {
      boxMatRef.current.emissiveIntensity = 0;
    }
    document.body.style.cursor = 'auto';
    setHoverTarget(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    discoverGift(gift.id);
  };

  return (
    <group
      ref={groupRef}
      position={[gift.position[0], yBase + 0.16, gift.position[2]]}
      rotation={[0, gift.rotationY, 0]}
    >
      <mesh
        position={[0, 0.08, 0]}
        visible={false}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={handleClick}
      >
        <boxGeometry args={[0.48, 0.52, 0.48]} />
        <meshBasicMaterial />
      </mesh>

      {/* Gift box body + merged crossing ribbons */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.36, 0.3, 0.36]} />
        <meshLambertMaterial ref={boxMatRef} color={gift.boxColor} />
      </mesh>
      <mesh geometry={bodyRibbonsGeo}>
        <meshStandardMaterial color={gift.ribbonColor} roughness={0.32} metalness={0.35} />
      </mesh>

      {/* Lid + merged lid ribbons & bow */}
      <group ref={lidRef} position={[0, 0.16, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.39, 0.07, 0.39]} />
          <meshLambertMaterial color={gift.boxColor} />
        </mesh>
        <mesh geometry={lidRibbonsGeo}>
          <meshStandardMaterial color={gift.ribbonColor} roughness={0.3} metalness={0.42} />
        </mesh>
      </group>

      {!discovered && (
        <>
          <mesh position={[0, -0.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.15, 1.15]} />
            <meshBasicMaterial
              ref={glowMatRef}
              map={softGlowTex}
              color="#ffd482"
              transparent
              opacity={0.24}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <mesh ref={sparkleRef} position={[0, 0.42, 0]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshBasicMaterial color="#ffe5a3" toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  );
});

export const MysteryGifts: React.FC<{ location: 'exterior' | 'interior' }> = memo(({ location }) => {
  const { activeGifts } = useWorld();
  const list = activeGifts.filter((g) => g.location === location);

  const { bodyRibbonsGeo, lidRibbonsGeo } = useMemo(() => {
    const br1 = new THREE.BoxGeometry(0.37, 0.305, 0.065);
    const br2 = new THREE.BoxGeometry(0.065, 0.305, 0.37);
    const bodyMerged = mergeStaticGeometries([br1, br2]);
    br1.dispose();
    br2.dispose();

    const lr1 = new THREE.BoxGeometry(0.4, 0.075, 0.07);
    lr1.translate(0, 0.005, 0);
    const lr2 = new THREE.BoxGeometry(0.07, 0.075, 0.4);
    lr2.translate(0, 0.005, 0);
    const bow1 = new THREE.TorusGeometry(0.055, 0.016, 6, 12);
    bow1.rotateZ(0.35);
    bow1.translate(-0.06, 0.07, 0);
    const bow2 = new THREE.TorusGeometry(0.055, 0.016, 6, 12);
    bow2.rotateZ(-0.35);
    bow2.translate(0.06, 0.07, 0);

    const lidMerged = mergeStaticGeometries([lr1, lr2, bow1, bow2]);
    lr1.dispose();
    lr2.dispose();
    bow1.dispose();
    bow2.dispose();

    return { bodyRibbonsGeo: bodyMerged, lidRibbonsGeo: lidMerged };
  }, []);

  useEffect(() => {
    return () => {
      bodyRibbonsGeo.dispose();
      lidRibbonsGeo.dispose();
    };
  }, [bodyRibbonsGeo, lidRibbonsGeo]);

  return (
    <group>
      {list.map((gift) => (
        <SingleGiftBox
          key={gift.id}
          gift={gift}
          isInterior={location === 'interior'}
          bodyRibbonsGeo={bodyRibbonsGeo}
          lidRibbonsGeo={lidRibbonsGeo}
        />
      ))}
    </group>
  );
});
