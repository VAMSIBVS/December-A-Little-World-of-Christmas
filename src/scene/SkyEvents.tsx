import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { ambientEventManager } from '../events/ambientEventManager';
import { createShootingStarTrailMaterial } from '../three/shaders';
import { getSantaSilhouetteTexture, getSoftGlowTexture } from '../three/textures';
import { MOON_POSITION, MOON_RADIUS } from './SkyAndAtmosphere';
import { finalizeInstancedBounds } from '../three/geometry';
import { mulberry32, range } from '../utils/seededRandom';
import { useSetHoverTarget, useWorld } from '../store/worldStore';

const PLUS_X = new THREE.Vector3(1, 0, 0);
const MOON_VEC = new THREE.Vector3(...MOON_POSITION);

export const SkyEvents: React.FC = memo(() => {
  const { wishStars, setActivePanel, setSelectedWishId, settings } = useWorld();
  const setHoverTarget = useSetHoverTarget();

  // Mount shooting-star collider meshes ONLY while shootingStar is genuinely active in the sky
  const [shootingStarActive, setShootingStarActive] = useState(
    () => ambientEventManager.getSnapshot().activeEvent === 'shootingStar',
  );
  const starVisibleRef = useRef(false);
  const hoveringStarRef = useRef(false);

  const starGroupRef = useRef<THREE.Group>(null);
  const haloMeshRef = useRef<THREE.Mesh>(null);
  const trailMat = useMemo(() => createShootingStarTrailMaterial(), []);
  const softGlowTex = useMemo(() => getSoftGlowTexture(), []);
  const haloMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const headMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const startVec = useMemo(() => new THREE.Vector3(), []);
  const endVec = useMemo(() => new THREE.Vector3(), []);
  const midVec = useMemo(() => new THREE.Vector3(), []);
  const curPos = useMemo(() => new THREE.Vector3(), []);
  const nextPos = useMemo(() => new THREE.Vector3(), []);
  const dirVec = useMemo(() => new THREE.Vector3(), []);
  const camFwd = useMemo(() => new THREE.Vector3(), []);
  const camRight = useMemo(() => new THREE.Vector3(), []);
  const camUp = useMemo(() => new THREE.Vector3(), []);
  const lastStarSeedRef = useRef(-1);

  const sleighGroupRef = useRef<THREE.Group>(null);
  const sleighMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const santaTex = useMemo(() => getSantaSilhouetteTexture(), []);
  const moonToCamVec = useMemo(() => new THREE.Vector3(), []);
  const moonRightVec = useMemo(() => new THREE.Vector3(), []);
  const moonUpVec = useMemo(() => new THREE.Vector3(), []);

  const wishMeshRef = useRef<THREE.InstancedMesh>(null);
  const wishGeo = useMemo(() => new THREE.OctahedronGeometry(0.45, 0), []);
  const dummyObj = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    return ambientEventManager.subscribe((snap) => {
      const isStar = snap.activeEvent === 'shootingStar';
      setShootingStarActive(isStar);
      if (!isStar) {
        starVisibleRef.current = false;
        if (typeof window !== 'undefined') {
          (window as unknown as Record<string, unknown>).__DECEMBER_SHOOTING_STAR_POS__ = null;
        }
        if (hoveringStarRef.current) {
          hoveringStarRef.current = false;
          document.body.style.cursor = 'auto';
          setHoverTarget(null);
        }
      }
    });
  }, [setHoverTarget]);

  useEffect(() => {
    return () => {
      if (hoveringStarRef.current) {
        document.body.style.cursor = 'auto';
        setHoverTarget(null);
      }
      if (typeof window !== 'undefined') {
        (window as unknown as Record<string, unknown>).__DECEMBER_SHOOTING_STAR_POS__ = null;
      }
      trailMat.dispose();
      wishGeo.dispose();
    };
  }, [trailMat, wishGeo, setHoverTarget]);

  useEffect(() => {
    if (!wishMeshRef.current || wishStars.length === 0) return;
    const col = new THREE.Color();
    wishStars.forEach((w, i) => {
      dummyObj.position.set(w.position[0], w.position[1], w.position[2]);
      dummyObj.rotation.set(0, i * 0.7, 0);
      dummyObj.scale.setScalar(1.0);
      dummyObj.updateMatrix();
      wishMeshRef.current!.setMatrixAt(i, dummyObj.matrix);
      col.set(w.tint);
      wishMeshRef.current!.setColorAt(i, col);
    });
    finalizeInstancedBounds(wishMeshRef.current);
    if (wishMeshRef.current.instanceColor) {
      wishMeshRef.current.instanceColor.needsUpdate = true;
    }
  }, [wishStars, dummyObj]);

  useFrame(({ clock, camera }) => {
    const snap = ambientEventManager.getSnapshot();

    // 1. Real 3D Shooting Star sweeping visibly across the user's open upper sky
    if (snap.activeEvent === 'shootingStar' && starGroupRef.current) {
      const progress = ambientEventManager.getEventProgress('shootingStar');
      const strength = ambientEventManager.getEventStrength('shootingStar');

      if (lastStarSeedRef.current !== snap.eventSeed) {
        lastStarSeedRef.current = snap.eventSeed;
        const rng = mulberry32(snap.eventSeed * 7919 + 13);
        const pCam = camera as THREE.PerspectiveCamera;
        const fovRad = THREE.MathUtils.degToRad(pCam.fov || 40);
        const dist = range(rng, 44, 49);
        const halfH = Math.tan(fovRad * 0.5) * dist;
        const halfW = halfH * (pCam.aspect || 1.6);

        camera.getWorldDirection(camFwd);
        camRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
        camUp.crossVectors(camRight, camFwd).normalize();

        const dir = rng() > 0.5 ? 1 : -1;
        const startR = -range(rng, 0.36, 0.54) * halfW * dir;
        const endR = range(rng, 0.36, 0.54) * halfW * dir;
        const startU = range(rng, 0.64, 0.78) * halfH;
        const endU = range(rng, 0.42, 0.60) * halfH;

        startVec
          .copy(camera.position)
          .addScaledVector(camFwd, dist)
          .addScaledVector(camRight, startR)
          .addScaledVector(camUp, startU);
        endVec
          .copy(camera.position)
          .addScaledVector(camFwd, dist + range(rng, -2.5, 2.5))
          .addScaledVector(camRight, endR)
          .addScaledVector(camUp, endU);

        // Always keep trajectory clearly above the cabin roof and distant pines
        startVec.y = Math.max(startVec.y, 11.4);
        endVec.y = Math.max(endVec.y, 10.6);

        midVec.addVectors(startVec, endVec).multiplyScalar(0.5);
        midVec.y += range(rng, 1.4, 2.8);
      }

      const evalArc = (p: number, out: THREE.Vector3) => {
        const t = 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 1.18);
        const inv = 1 - t;
        out.set(
          inv * inv * startVec.x + 2 * inv * t * midVec.x + t * t * endVec.x,
          inv * inv * startVec.y + 2 * inv * t * midVec.y + t * t * endVec.y,
          inv * inv * startVec.z + 2 * inv * t * midVec.z + t * t * endVec.z,
        );
      };

      evalArc(progress, curPos);
      evalArc(Math.min(1, progress + 0.015), nextPos);
      dirVec.subVectors(nextPos, curPos);
      if (dirVec.lengthSq() > 1e-6) {
        dirVec.normalize();
        starGroupRef.current.quaternion.setFromUnitVectors(PLUS_X, dirVec);
      }

      const isVisible = strength > 0.02;
      starVisibleRef.current = isVisible;
      starGroupRef.current.visible = isVisible;
      starGroupRef.current.position.copy(curPos);

      trailMat.uniforms.uOpacity.value = strength;
      if (haloMeshRef.current) haloMeshRef.current.lookAt(camera.position);
      if (haloMatRef.current) haloMatRef.current.opacity = 0.85 * strength;
      if (headMatRef.current) headMatRef.current.opacity = strength;

      if (typeof window !== 'undefined') {
        (window as unknown as Record<string, unknown>).__DECEMBER_SHOOTING_STAR_POS__ = isVisible
          ? [curPos.x, curPos.y, curPos.z]
          : null;
      }
    } else {
      starVisibleRef.current = false;
      if (starGroupRef.current) starGroupRef.current.visible = false;
    }

    // 2. Santa's Sleigh silhouette crossing directly across the face of the full Moon
    if (sleighGroupRef.current && sleighMatRef.current) {
      if (snap.activeEvent === 'sleigh') {
        const p = ambientEventManager.getEventProgress('sleigh');
        const strength = ambientEventManager.getEventStrength('sleigh');

        // Align traversal plane cleanly between MOON_POSITION and current camera
        moonToCamVec.subVectors(camera.position, MOON_VEC).normalize();
        moonRightVec.crossVectors(new THREE.Vector3(0, 1, 0), moonToCamVec).normalize();
        moonUpVec.crossVectors(moonToCamVec, moonRightVec).normalize();

        const spanX = MOON_RADIUS * 1.18;
        const u = THREE.MathUtils.lerp(-spanX, spanX, p);
        const v = -0.5 + p * 0.95 + Math.sin(p * Math.PI) * 0.52 + Math.sin(p * Math.PI * 6) * 0.04;

        sleighGroupRef.current.position
          .copy(MOON_VEC)
          .addScaledVector(moonToCamVec, 2.2)
          .addScaledVector(moonRightVec, u)
          .addScaledVector(moonUpVec, v);

        sleighGroupRef.current.lookAt(camera.position);
        sleighGroupRef.current.rotateZ(0.085);

        const edgeFade = Math.sin(Math.min(1, Math.max(0, p)) * Math.PI);
        const opacity = Math.min(1, strength * (0.65 + 0.55 * edgeFade));
        sleighGroupRef.current.visible = opacity > 0.02;
        sleighMatRef.current.opacity = opacity;

        if (typeof window !== 'undefined') {
          (window as unknown as Record<string, unknown>).__DECEMBER_SANTA_STATE__ = {
            visible: sleighGroupRef.current.visible,
            progress: p,
            opacity,
            worldPos: [
              sleighGroupRef.current.position.x,
              sleighGroupRef.current.position.y,
              sleighGroupRef.current.position.z,
            ],
          };
        }
      } else {
        sleighGroupRef.current.visible = false;
        if (typeof window !== 'undefined') {
          (window as unknown as Record<string, unknown>).__DECEMBER_SANTA_STATE__ = {
            visible: false,
            progress: 0,
            opacity: 0,
          };
        }
      }
    }

    // 3. Gentle personal wish-star twinkle (zero React state updates)
    if (wishMeshRef.current && wishStars.length > 0 && settings.motionEnabled) {
      const t = clock.getElapsedTime();
      for (let i = 0; i < wishStars.length; i++) {
        const w = wishStars[i];
        const pulse = 0.86 + 0.28 * Math.sin(t * 1.9 + i * 1.7);
        dummyObj.position.set(w.position[0], w.position[1], w.position[2]);
        dummyObj.rotation.set(0, t * 0.35 + i, 0);
        dummyObj.scale.setScalar(pulse);
        dummyObj.updateMatrix();
        wishMeshRef.current.setMatrixAt(i, dummyObj.matrix);
      }
      wishMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const handleStarOver = (e: ThreeEvent<PointerEvent>) => {
    if (!starVisibleRef.current) return;
    e.stopPropagation();
    hoveringStarRef.current = true;
    document.body.style.cursor = 'pointer';
    setHoverTarget({
      id: 'shooting-star',
      title: 'SHOOTING STAR',
      subtitle: 'Make a wish',
    });
  };

  const handleStarOut = () => {
    hoveringStarRef.current = false;
    document.body.style.cursor = 'auto';
    setHoverTarget(null);
  };

  const handleStarClick = (e: ThreeEvent<MouseEvent>) => {
    if (!starVisibleRef.current) return;
    e.stopPropagation();
    hoveringStarRef.current = false;
    document.body.style.cursor = 'auto';
    setHoverTarget(null);
    setSelectedWishId(null);
    setActivePanel('wish');
  };

  return (
    <group>
      {/* SHOOTING STAR — only mounted while shootingStar event is active */}
      {shootingStarActive && (
        <group ref={starGroupRef} renderOrder={10}>
          {/* Tight click colliders around the meteor head & visible luminous tail */}
          <mesh
            visible={false}
            onPointerOver={handleStarOver}
            onPointerOut={handleStarOut}
            onClick={handleStarClick}
          >
            <sphereGeometry args={[2.1, 8, 8]} />
            <meshBasicMaterial />
          </mesh>
          <mesh
            position={[-5.4, 0, 0]}
            visible={false}
            onPointerOver={handleStarOver}
            onPointerOut={handleStarOut}
            onClick={handleStarClick}
          >
            <boxGeometry args={[11.2, 2.0, 2.0]} />
            <meshBasicMaterial />
          </mesh>

          {/* Incandescent meteor head + radial glow halo */}
          <mesh>
            <sphereGeometry args={[0.38, 10, 10]} />
            <meshBasicMaterial
              ref={headMatRef}
              color="#fffef2"
              transparent
              opacity={1}
              toneMapped={false}
              fog={false}
            />
          </mesh>
          <mesh ref={haloMeshRef}>
            <planeGeometry args={[4.2, 4.2]} />
            <meshBasicMaterial
              ref={haloMatRef}
              map={softGlowTex}
              color="#ffe6a8"
              transparent
              opacity={0.85}
              depthWrite={false}
              toneMapped={false}
              fog={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>

          {/* Crossed luminous trails behind head (-X) */}
          <mesh position={[-6.75, 0, 0]} material={trailMat} renderOrder={10}>
            <planeGeometry args={[13.5, 0.92]} />
          </mesh>
          <mesh position={[-6.75, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={trailMat} renderOrder={10}>
            <planeGeometry args={[13.5, 0.92]} />
          </mesh>
        </group>
      )}

      {/* SANTA'S SLEIGH SILHOUETTE CROSSING THE MOON (Pure dark ink silhouette, visible only during rare sleigh event) */}
      <group ref={sleighGroupRef} visible={false} renderOrder={5}>
        <mesh renderOrder={5}>
          <planeGeometry args={[5.4, 2.02]} />
          <meshBasicMaterial
            ref={sleighMatRef}
            map={santaTex}
            transparent
            opacity={1}
            side={THREE.DoubleSide}
            depthWrite={false}
            fog={false}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* PERSONAL WISH STARS */}
      {wishStars.length > 0 && (
        <instancedMesh
          key={`wishes-${wishStars.length}`}
          ref={wishMeshRef}
          args={[wishGeo, undefined, wishStars.length]}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
            setHoverTarget({
              id: 'wish-star',
              title: 'WISH STAR',
              subtitle: 'View your wish',
            });
          }}
          onPointerOut={() => {
            document.body.style.cursor = 'auto';
            setHoverTarget(null);
          }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            if (e.instanceId !== undefined && wishStars[e.instanceId]) {
              setSelectedWishId(wishStars[e.instanceId].id);
            }
            setActivePanel('wish');
          }}
        >
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
      )}
    </group>
  );
});
