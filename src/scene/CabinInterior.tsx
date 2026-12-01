import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import {
  getFloorTextures,
  getMoonTexture,
  getRugTexture,
  getSantaSilhouetteTexture,
  getSoftGlowTexture,
  getStoneTextures,
  getWoodTextures,
} from '../three/textures';
import {
  createEmberBedMaterial,
  createEmberParticleMaterial,
  createFlameMaterial,
  createMoonDiscMaterial,
  createMoonHaloMaterial,
} from '../three/shaders';
import { ambientEventManager } from '../events/ambientEventManager';
import { mergeStaticGeometries } from '../three/geometry';
import { mulberry32, range } from '../utils/seededRandom';
import { useSetHoverTarget, useWorld } from '../store/worldStore';
import { soundEngine } from '../audio/soundEngine';
import type { DiscoveryMemory } from '../types/world';
import { ChristmasTree } from './ChristmasTree';
import { AdventCalendar3D } from './AdventCalendar3D';
import { MysteryGifts } from './MysteryGifts';
import { SnowSystem } from './SnowSystem';

const STOCKING_MEMORIES: DiscoveryMemory[] = [
  {
    id: 'stocking-left',
    title: 'Woolen Stocking · Fireside',
    subtitle: 'Hand-knitted for winter mornings',
    body: 'Inside sits a sprig of dried pine, a cinnamon stick, and a small brass bell tied in red twine — smelling faintly of hearthsmoke and cedar.',
    signature: '— Left on the mantle',
  },
  {
    id: 'stocking-mid',
    title: 'Evergreen Stocking',
    subtitle: 'Stitched with golden thread',
    body: 'Tucked neatly inside is an origami star folded from old sheet music: "May your nights be quiet and your fire stay warm."',
    signature: '— Fireside Keepsake',
  },
  {
    id: 'stocking-right',
    title: 'Crimson Stocking',
    subtitle: 'Warm beside the chimney stones',
    body: 'A wrapped peppermint sweet and a faded ticket stub from an old midnight train through snowy mountains.',
    signature: '— December Memory',
  },
];

const OLD_BOOK_MEMORY: DiscoveryMemory = {
  id: 'leather-christmas-book',
  title: 'Tales of Old December',
  subtitle: 'A worn leather volume beside the tea',
  body: 'Open to the ribbon bookmark: "Long before lanterns and calendars kept score, winter was simply the season when families pulled their chairs closer, shared stories over falling embers, and let the snow finish the day’s worries."',
  signature: '— Chapter IV · Hearthlight',
};

export const CabinInterior: React.FC = memo(() => {
  const {
    requestSceneTransition,
    cabinTransition,
    setActivePanel,
    fireIntensity,
    fireFuel,
    restockTrigger,
    focusState,
    settings,
    entered,
    isTabHidden,
    openDiscovery,
    cabinCandleMode,
    toggleCabinCandleMode,
  } = useWorld();
  const setHoverTarget = useSetHoverTarget();
  const flareRef = useRef(0);
  const prevRestockRef = useRef(restockTrigger);

  const lanternGlowRef = useRef<THREE.Mesh>(null);
  const fireboxMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const notesMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const radioMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const doorMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const bookMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const stockingRefs = useRef<(THREE.Mesh | null)[]>([]);
  const stockingBounceRef = useRef<[number, number, number]>([0, 0, 0]);
  const windowMoonGroupRef = useRef<THREE.Group>(null);
  const windowSantaRef = useRef<THREE.Mesh>(null);
  const windowSantaMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const woodTex = useMemo(() => getWoodTextures(), []);
  const stoneTex = useMemo(() => getStoneTextures(), []);
  const floorTex = useMemo(() => getFloorTextures(), []);
  const rugTex = useMemo(() => getRugTexture(), []);
  const softGlowTex = useMemo(() => getSoftGlowTexture(), []);
  const moonTex = useMemo(() => getMoonTexture(), []);
  const santaTex = useMemo(() => getSantaSilhouetteTexture(), []);
  const flameMatA = useMemo(() => createFlameMaterial(0.0), []);
  const flameMatB = useMemo(() => createFlameMaterial(1.7), []);
  const flameMatC = useMemo(() => createFlameMaterial(3.4), []);
  const emberBedMat = useMemo(() => createEmberBedMaterial(), []);
  const emberMat = useMemo(() => createEmberParticleMaterial(), []);
  const windowMoonDiscMat = useMemo(() => createMoonDiscMaterial(moonTex), [moonTex]);
  const windowMoonHaloMat = useMemo(() => createMoonHaloMaterial(), []);

  // Merged dark iron grate & andirons + organically stacked firewood logs (2 draw calls total)
  const { hearthIronGeo, hearthLogsGeo, sootCheeksGeo } = useMemo(() => {
    const ironParts: THREE.BufferGeometry[] = [];
    for (const bx of [-0.36, -0.18, 0.0, 0.18, 0.36]) {
      const bar = new THREE.BoxGeometry(0.036, 0.035, 0.46);
      bar.translate(bx, 0.24, 0.04);
      ironParts.push(bar);
    }
    for (const bz of [-0.12, 0.18]) {
      const cross = new THREE.BoxGeometry(0.86, 0.038, 0.042);
      cross.translate(0, 0.21, bz);
      ironParts.push(cross);
    }
    for (const ax of [-0.38, 0.38]) {
      const leg = new THREE.BoxGeometry(0.055, 0.18, 0.06);
      leg.translate(ax, 0.15, 0.24);
      ironParts.push(leg);
      const upright = new THREE.CylinderGeometry(0.025, 0.032, 0.34, 6);
      upright.translate(ax, 0.32, 0.26);
      ironParts.push(upright);
      const finial = new THREE.SphereGeometry(0.042, 7, 6);
      finial.translate(ax, 0.5, 0.26);
      ironParts.push(finial);
    }
    const ironMerged = mergeStaticGeometries(ironParts);
    ironParts.forEach((p) => p.dispose());

    const logSpecs = [
      { pos: [-0.06, 0.3, -0.05], rot: [0.06, 0.14, Math.PI / 2], r: 0.078, len: 0.84 },
      { pos: [0.05, 0.31, 0.1], rot: [-0.05, -0.22, Math.PI / 2], r: 0.072, len: 0.78 },
      { pos: [-0.14, 0.4, 0.02], rot: [0.16, 0.48, 1.32], r: 0.062, len: 0.68 },
      { pos: [0.15, 0.41, 0.0], rot: [-0.14, -0.42, 1.78], r: 0.058, len: 0.66 },
      { pos: [0.0, 0.46, -0.06], rot: [0.22, 0.08, Math.PI / 2 - 0.12], r: 0.052, len: 0.58 },
    ];
    const logParts = logSpecs.map((s) => {
      const g = new THREE.CylinderGeometry(s.r * 0.9, s.r, s.len, 7);
      g.rotateX(s.rot[0]);
      g.rotateY(s.rot[1]);
      g.rotateZ(s.rot[2]);
      g.translate(s.pos[0], s.pos[1], s.pos[2]);
      return g;
    });
    const logsMerged = mergeStaticGeometries(logParts);
    logParts.forEach((p) => p.dispose());

    // Angled side soot-brick cheeks & arched hearth hood recess
    const leftCheek = new THREE.BoxGeometry(0.14, 1.24, 0.62);
    leftCheek.rotateY(0.18);
    leftCheek.translate(-0.62, 0.76, -0.04);
    const rightCheek = new THREE.BoxGeometry(0.14, 1.24, 0.62);
    rightCheek.rotateY(-0.18);
    rightCheek.translate(0.62, 0.76, -0.04);
    const backSoot = new THREE.BoxGeometry(1.36, 1.26, 0.12);
    backSoot.translate(0, 0.78, -0.34);
    const cheeksMerged = mergeStaticGeometries([leftCheek, rightCheek, backSoot]);
    [leftCheek, rightCheek, backSoot].forEach((p) => p.dispose());

    return { hearthIronGeo: ironMerged, hearthLogsGeo: logsMerged, sootCheeksGeo: cheeksMerged };
  }, []);

  // GPU ember particles (zero CPU vertex updates)
  const emberGeo = useMemo(() => {
    const count = 42;
    const rng = mulberry32(31415);
    const pos = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = range(rng, -0.44, 0.44);
      pos[i * 3 + 1] = 0.08;
      pos[i * 3 + 2] = range(rng, -0.15, 0.18);
      phases[i] = range(rng, 0, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return g;
  }, []);

  useEffect(() => {
    return () => {
      emberGeo.dispose();
      hearthIronGeo.dispose();
      hearthLogsGeo.dispose();
      sootCheeksGeo.dispose();
      emberMat.dispose();
      emberBedMat.dispose();
      flameMatA.dispose();
      flameMatB.dispose();
      flameMatC.dispose();
      windowMoonDiscMat.dispose();
      windowMoonHaloMat.dispose();
    };
  }, [
    emberGeo,
    hearthIronGeo,
    hearthLogsGeo,
    sootCheeksGeo,
    emberMat,
    emberBedMat,
    flameMatA,
    flameMatB,
    flameMatC,
    windowMoonDiscMat,
    windowMoonHaloMat,
  ]);

  useEffect(() => {
    if (restockTrigger !== prevRestockRef.current) {
      prevRestockRef.current = restockTrigger;
      flareRef.current = 0.55;
    }
  }, [restockTrigger]);

  useFrame(({ clock, camera }, delta) => {
    const dt = Math.min(delta, 0.08);
    if (entered && !isTabHidden) {
      ambientEventManager.tick(dt);
    }
    const t = clock.getElapsedTime();
    if (flareRef.current > 0) {
      flareRef.current = Math.max(0, flareRef.current - dt * 0.16);
    }
    if (windowMoonGroupRef.current) {
      windowMoonGroupRef.current.lookAt(camera.position);
      const m = ambientEventManager.getEventStrength('moonlight');
      const s = ambientEventManager.getEventStrength('sleigh');
      windowMoonDiscMat.uniforms.uMoonBoost.value = m;
      windowMoonDiscMat.uniforms.uSleighGlow.value = s;
      windowMoonHaloMat.uniforms.uMoonBoost.value = m;
      windowMoonHaloMat.uniforms.uSleighGlow.value = s;

      if (windowSantaRef.current && windowSantaMatRef.current) {
        const snap = ambientEventManager.getSnapshot();
        if (snap.activeEvent === 'sleigh') {
          const p = ambientEventManager.getEventProgress('sleigh');
          const strength = s;
          const localX = THREE.MathUtils.lerp(-2.5, 2.5, p);
          const localY = -0.25 + p * 0.45 + Math.sin(p * Math.PI) * 0.25;
          windowSantaRef.current.position.set(localX, localY, 0.35);
          windowSantaRef.current.visible = strength > 0.02;
          windowSantaMatRef.current.opacity = Math.min(1, strength * 0.95);
        } else {
          windowSantaRef.current.visible = false;
        }
      }
    }
    if (settings.motionEnabled) {
      flameMatA.uniforms.uTime.value = t;
      flameMatB.uniforms.uTime.value = t;
      flameMatC.uniforms.uTime.value = t;
      emberBedMat.uniforms.uTime.value = t;
      emberMat.uniforms.uTime.value = t;
    }
    const fuelMul = 0.65 + fireFuel * 0.55 + flareRef.current;
    const speedMul = (fireIntensity === 'roaring' ? 1.45 : fireIntensity === 'cozy' ? 1.0 : 0.5) * fuelMul;
    const targetIntensity =
      (fireIntensity === 'roaring' ? 1.32 : fireIntensity === 'cozy' ? 1.0 : 0.54) * fuelMul;
    flameMatA.uniforms.uIntensity.value = targetIntensity;
    flameMatB.uniforms.uIntensity.value = targetIntensity * 0.92;
    flameMatC.uniforms.uIntensity.value = targetIntensity * 0.86;
    emberBedMat.uniforms.uIntensity.value = targetIntensity;
    emberMat.uniforms.uSpeed.value = settings.motionEnabled ? speedMul : 0;

    if (lanternGlowRef.current) {
      const mat = lanternGlowRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity =
        focusState.isRunning && settings.motionEnabled ? 1.9 + Math.sin(t * 2.8) * 0.45 : 1.35;
    }

    stockingRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const bounce = stockingBounceRef.current[idx] ?? 0;
      if (bounce > 0.001) {
        stockingBounceRef.current[idx] = Math.max(0, bounce - 0.018);
        mesh.rotation.z = Math.sin(t * 11 + idx) * bounce * 0.34;
      } else {
        mesh.rotation.z = THREE.MathUtils.lerp(mesh.rotation.z, 0, 0.12);
      }
    });
  });

  const makeHover = (
    id: string,
    title: string,
    subtitle: string,
    matRef?: React.RefObject<THREE.MeshLambertMaterial>,
    hoverColor = '#ffaa44',
    hoverIntensity = 0.35,
  ) => ({
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      if (matRef?.current) {
        matRef.current.emissive.set(hoverColor);
        matRef.current.emissiveIntensity = hoverIntensity;
      }
      document.body.style.cursor = 'pointer';
      setHoverTarget({ id, title, subtitle });
    },
    onPointerOut: () => {
      if (matRef?.current) {
        matRef.current.emissiveIntensity = id === 'fireplace' ? 0.2 : 0;
      }
      document.body.style.cursor = 'auto';
      setHoverTarget(null);
    },
  });

  return (
    <group>
      {/* Wooden plank floor */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[9.2, 8.2]} />
        <meshLambertMaterial map={floorTex.map} bumpMap={floorTex.bumpMap} bumpScale={0.03} />
      </mesh>

      {/* Cozy Nordic woven rug */}
      <mesh position={[0, 0.01, -0.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.4, 3.2]} />
        <meshLambertMaterial map={rugTex} />
      </mesh>

      {/* Walls */}
      <mesh position={[0, 2.2, -3.8]} receiveShadow>
        <boxGeometry args={[9.2, 4.4, 0.25]} />
        <meshLambertMaterial map={woodTex.map} />
      </mesh>
      <mesh position={[0, 2.2, 3.8]} receiveShadow>
        <boxGeometry args={[9.2, 4.4, 0.25]} />
        <meshLambertMaterial map={woodTex.map} />
      </mesh>
      <mesh position={[4.4, 2.2, 0]} receiveShadow>
        <boxGeometry args={[0.25, 4.4, 7.8]} />
        <meshLambertMaterial map={woodTex.map} />
      </mesh>

      {/* Left wall with window looking out at real falling snow */}
      <group position={[-4.4, 0, 0]}>
        <mesh position={[0, 0.72, 0]} receiveShadow>
          <boxGeometry args={[0.25, 1.44, 7.8]} />
          <meshLambertMaterial map={woodTex.map} />
        </mesh>
        <mesh position={[0, 3.55, 0]} receiveShadow>
          <boxGeometry args={[0.25, 1.7, 7.8]} />
          <meshLambertMaterial map={woodTex.map} />
        </mesh>
        <mesh position={[0, 2.1, -2.5]} receiveShadow>
          <boxGeometry args={[0.25, 1.4, 2.8]} />
          <meshLambertMaterial map={woodTex.map} />
        </mesh>
        <mesh position={[0, 2.1, 2.5]} receiveShadow>
          <boxGeometry args={[0.25, 1.4, 2.8]} />
          <meshLambertMaterial map={woodTex.map} />
        </mesh>
        <mesh position={[0.05, 2.1, 0]}>
          <boxGeometry args={[0.08, 1.3, 0.06]} />
          <meshLambertMaterial color="#382214" />
        </mesh>
        <mesh position={[0.05, 2.1, 0]}>
          <boxGeometry args={[0.08, 0.06, 2.2]} />
          <meshLambertMaterial color="#382214" />
        </mesh>
        <mesh
          position={[-0.02, 2.1, 0]}
          rotation={[0, Math.PI / 2, 0]}
          {...makeHover(
            'cabin-window',
            'CABIN WINDOW',
            cabinCandleMode ? 'Restore cabin lamp light' : 'Dim lamp & watch snowfall',
          )}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            toggleCabinCandleMode();
          }}
        >
          <planeGeometry args={[2.2, 1.3]} />
          <meshBasicMaterial color="#8bb5e6" transparent opacity={cabinCandleMode ? 0.18 : 0.12} />
        </mesh>
      </group>

      {/* Ceiling & beams */}
      <mesh position={[0, 4.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.2, 8.2]} />
        <meshLambertMaterial color="#2b1b11" />
      </mesh>
      {[-2.2, 0, 2.2].map((bz, idx) => (
        <mesh key={`beam-${idx}`} position={[0, 4.18, bz]}>
          <boxGeometry args={[8.8, 0.22, 0.24]} />
          <meshLambertMaterial color="#3a2315" />
        </mesh>
      ))}

      {/* Snowfall + starry moonlit sky & pine silhouettes visible outside cabin window */}
      <group position={[-7.5, 2.1, 0]}>
        <SnowSystem boxSize={[4.5, 5.5, 7]} position={[0, 0, 0]} maxCountOverride={450} localSpace />
      </group>
      <group position={[-24, 3.65, -0.7]}>
        <group ref={windowMoonGroupRef}>
          <mesh material={windowMoonHaloMat} renderOrder={-6}>
            <planeGeometry args={[9.2, 9.2]} />
          </mesh>
          <mesh position={[0, 0, 0.08]} material={windowMoonDiscMat} renderOrder={-4}>
            <planeGeometry args={[3.6, 3.6]} />
          </mesh>
          <mesh ref={windowSantaRef} position={[0, 0, 0.35]} visible={false} renderOrder={5}>
            <planeGeometry args={[1.7, 0.64]} />
            <meshBasicMaterial
              ref={windowSantaMatRef}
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
        {/* Dark pine silhouettes below window horizon */}
        {[-3.2, -1.4, 0.8, 2.7].map((pz, idx) => (
          <mesh
            key={`win-pine-${idx}`}
            position={[0.5, -2.55, pz]}
            rotation={[0, idx * 0.9, 0]}
          >
            <coneGeometry args={[0.85 + (idx % 2) * 0.25, 2.4 + (idx % 3) * 0.55, 6]} />
            <meshBasicMaterial color="#07111e" />
          </mesh>
        ))}
      </group>

      {/* GRAND STONE FIREPLACE (Interactive) */}
      <group position={[0, 0, -3.28]}>
        <mesh
          position={[0, 1.0, 0.1]}
          visible={false}
          {...makeHover('fireplace', 'FIREPLACE', 'Warm up', fireboxMatRef, '#ff7722', 0.65)}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            setActivePanel('fireplace');
          }}
        >
          <boxGeometry args={[2.6, 2.0, 1.2]} />
          <meshBasicMaterial />
        </mesh>

        <mesh position={[0, 0.1, 0.32]} receiveShadow castShadow>
          <boxGeometry args={[2.6, 0.2, 1.15]} />
          <meshLambertMaterial map={stoneTex.map} color="#59606b" />
        </mesh>
        <mesh position={[-0.95, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 2.0, 0.85]} />
          <meshLambertMaterial map={stoneTex.map} color="#6b727f" />
        </mesh>
        <mesh position={[0.95, 1.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 2.0, 0.85]} />
          <meshLambertMaterial map={stoneTex.map} color="#6b727f" />
        </mesh>
        <mesh position={[0, 2.9, -0.05]} castShadow receiveShadow>
          <boxGeometry args={[2.25, 2.6, 0.78]} />
          <meshLambertMaterial map={stoneTex.map} color="#636a76" />
        </mesh>
        {/* Deep recessed firebox, soot-brick cheeks, forged grate & glowing ember bed */}
        <mesh geometry={sootCheeksGeo}>
          <meshLambertMaterial ref={fireboxMatRef} color="#170d09" emissive="#2a0f04" emissiveIntensity={0.22} />
        </mesh>
        <mesh position={[0, 1.72, 0.14]} castShadow>
          <boxGeometry args={[2.65, 0.16, 0.72]} />
          <meshLambertMaterial color="#3c2212" />
        </mesh>
        <mesh position={[0, 1.82, 0.44]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.055, 2.3, 7]} />
          <meshLambertMaterial color="#1b422d" />
        </mesh>
        {[-0.65, 0, 0.65].map((sx, idx) => (
          <mesh
            key={`stocking-${idx}`}
            ref={(el) => {
              stockingRefs.current[idx] = el;
            }}
            position={[sx, 1.48, 0.48]}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              document.body.style.cursor = 'pointer';
              setHoverTarget({
                id: `stocking-${idx}`,
                title: 'MANTLE STOCKING',
                subtitle: 'Inspect holiday keepsake',
              });
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
              setHoverTarget(null);
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              stockingBounceRef.current[idx] = 1.0;
              soundEngine.playChime();
              openDiscovery(STOCKING_MEMORIES[idx] ?? STOCKING_MEMORIES[0]);
            }}
          >
            <boxGeometry args={[0.16, 0.32, 0.06]} />
            <meshLambertMaterial color={idx === 1 ? '#234c38' : '#8e2226'} />
          </mesh>
        ))}

        {/* Glowing charcoal/ember bed beneath the grate */}
        <mesh position={[0, 0.215, 0.02]} rotation={[-Math.PI / 2, 0, 0]} material={emberBedMat}>
          <planeGeometry args={[0.92, 0.54]} />
        </mesh>
        {/* Warm hearthstone glow pool */}
        <mesh position={[0, 0.205, 0.42]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.9, 1.15]} />
          <meshBasicMaterial
            map={softGlowTex}
            color="#ff8c38"
            transparent
            opacity={0.32}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* Iron grate + andirons & stacked split logs */}
        <mesh geometry={hearthIronGeo}>
          <meshStandardMaterial color="#23252a" metalness={0.75} roughness={0.45} />
        </mesh>
        <mesh geometry={hearthLogsGeo}>
          <meshLambertMaterial
            map={woodTex.map}
            color="#3e2415"
            emissive="#7a2104"
            emissiveIntensity={0.12}
          />
        </mesh>

        {/* Asymmetrically layered varied-height natural flame tongues */}
        <mesh position={[0.0, 0.72, -0.02]} material={flameMatA}>
          <planeGeometry args={[0.9, 0.94]} />
        </mesh>
        <mesh position={[-0.18, 0.66, 0.06]} rotation={[0, 0.34, 0.05]} material={flameMatB}>
          <planeGeometry args={[0.64, 0.76]} />
        </mesh>
        <mesh position={[0.19, 0.68, 0.05]} rotation={[0, -0.36, -0.04]} material={flameMatC}>
          <planeGeometry args={[0.66, 0.8]} />
        </mesh>
        <mesh position={[-0.04, 0.58, 0.1]} rotation={[0, 0.68, 0]} material={flameMatB}>
          <planeGeometry args={[0.52, 0.62]} />
        </mesh>
        <mesh position={[0.06, 0.6, -0.09]} rotation={[0, -0.62, 0]} material={flameMatC}>
          <planeGeometry args={[0.54, 0.66]} />
        </mesh>

        {/* GPU Rising Embers */}
        <points position={[0, 0.24, 0.05]} geometry={emberGeo} material={emberMat} frustumCulled={false} />
      </group>

      {/* INDOOR CHRISTMAS TREE */}
      <ChristmasTree position={[-2.9, 0, -2.5]} scale={0.72} interactive />

      {/* COZY ARMCHAIR */}
      <group position={[-1.45, 0, 0.35]} rotation={[0, 0.68, 0]}>
        <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.05, 0.32, 0.95]} />
          <meshLambertMaterial color="#6e2328" />
        </mesh>
        <mesh position={[0, 0.82, -0.38]} castShadow>
          <boxGeometry args={[1.05, 0.75, 0.22]} />
          <meshLambertMaterial color="#6e2328" />
        </mesh>
        <mesh position={[-0.46, 0.58, 0]} castShadow>
          <boxGeometry args={[0.16, 0.4, 0.9]} />
          <meshLambertMaterial color="#5c1c20" />
        </mesh>
        <mesh position={[0.46, 0.58, 0]} castShadow>
          <boxGeometry args={[0.16, 0.4, 0.9]} />
          <meshLambertMaterial color="#5c1c20" />
        </mesh>
        <mesh position={[0.15, 0.57, 0.05]} rotation={[0.1, 0.2, 0]}>
          <boxGeometry args={[0.58, 0.08, 0.65]} />
          <meshLambertMaterial color="#e6dccb" />
        </mesh>
      </group>

      {/* COFFEE TABLE + COCOA MUG + FOCUS LANTERN */}
      <group position={[0.2, 0, -0.45]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.25, 0.08, 0.76]} />
          <meshLambertMaterial map={woodTex.map} />
        </mesh>
        {[
          [-0.5, -0.28],
          [0.5, -0.28],
          [-0.5, 0.28],
          [0.5, 0.28],
        ].map(([lx, lz], idx) => (
          <mesh key={`tbl-leg-${idx}`} position={[lx, 0.2, lz]}>
            <cylinderGeometry args={[0.04, 0.035, 0.4, 6]} />
            <meshLambertMaterial color="#382113" />
          </mesh>
        ))}

        <mesh position={[-0.32, 0.53, 0.1]} castShadow>
          <cylinderGeometry args={[0.065, 0.055, 0.14, 10]} />
          <meshLambertMaterial color="#f2e8da" />
        </mesh>

        {/* Old Leather Christmas Book */}
        <group position={[-0.02, 0.48, 0.07]} rotation={[0, -0.22, 0]}>
          <mesh
            position={[0, 0.04, 0]}
            visible={false}
            {...makeHover(
              'old-christmas-book',
              'OLD CHRISTMAS BOOK',
              'Read winter story',
              bookMatRef,
              '#ffd584',
              0.3,
            )}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              openDiscovery(OLD_BOOK_MEMORY);
            }}
          >
            <boxGeometry args={[0.38, 0.18, 0.44]} />
            <meshBasicMaterial />
          </mesh>
          <mesh castShadow>
            <boxGeometry args={[0.26, 0.055, 0.33]} />
            <meshLambertMaterial ref={bookMatRef} color="#4d1e20" />
          </mesh>
          <mesh position={[0.015, 0, 0]}>
            <boxGeometry args={[0.23, 0.042, 0.3]} />
            <meshLambertMaterial color="#efe3cc" />
          </mesh>
          <mesh position={[0.04, 0.032, 0.14]}>
            <boxGeometry args={[0.025, 0.008, 0.12]} />
            <meshLambertMaterial color="#d4a64a" />
          </mesh>
        </group>

        {/* Interactive Focus Lantern */}
        <group position={[0.3, 0.59, -0.05]}>
          <mesh
            visible={false}
            {...makeHover('focus', 'COZY FOCUS', focusState.isRunning ? 'Focus session active' : 'Start focus timer')}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              setActivePanel('focus');
            }}
          >
            <boxGeometry args={[0.36, 0.4, 0.36]} />
            <meshBasicMaterial />
          </mesh>
          <mesh position={[0, -0.1, 0]}>
            <cylinderGeometry args={[0.11, 0.13, 0.04, 7]} />
            <meshLambertMaterial color="#2b211a" />
          </mesh>
          <mesh ref={lanternGlowRef}>
            <cylinderGeometry args={[0.085, 0.085, 0.2, 7]} />
            <meshStandardMaterial color="#ffe19e" emissive="#ff9933" emissiveIntensity={1.4} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <coneGeometry args={[0.11, 0.09, 7]} />
            <meshLambertMaterial color="#2b211a" />
          </mesh>
        </group>
      </group>

      {/* WRITING DESK (CHRISTMAS NOTES) */}
      <group position={[3.2, 0, -1.35]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh
          position={[0, 0.55, 0]}
          visible={false}
          {...makeHover('notes', 'CHRISTMAS NOTES', 'Write wishes & reflections', notesMatRef, '#ffcf88', 0.28)}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            setActivePanel('notes');
          }}
        >
          <boxGeometry args={[1.65, 1.0, 0.95]} />
          <meshBasicMaterial />
        </mesh>
        <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.55, 0.08, 0.82]} />
          <meshLambertMaterial map={woodTex.map} />
        </mesh>
        {[
          [-0.68, -0.32],
          [0.68, -0.32],
          [-0.68, 0.32],
          [0.68, 0.32],
        ].map(([dx, dz], idx) => (
          <mesh key={`dleg-${idx}`} position={[dx, 0.38, dz]}>
            <boxGeometry args={[0.08, 0.76, 0.08]} />
            <meshLambertMaterial color="#3c2314" />
          </mesh>
        ))}
        <mesh position={[-0.1, 0.81, 0.05]} rotation={[-Math.PI / 2, 0, 0.08]}>
          <planeGeometry args={[0.48, 0.34]} />
          <meshLambertMaterial ref={notesMatRef} color="#f5e9d4" />
        </mesh>
        <mesh position={[0.45, 0.89, -0.15]}>
          <cylinderGeometry args={[0.045, 0.05, 0.18, 8]} />
          <meshLambertMaterial color="#f5ede0" />
        </mesh>
        <mesh position={[0.45, 1.01, -0.15]}>
          <sphereGeometry args={[0.025, 6, 6]} />
          <meshBasicMaterial color="#ffe08c" toneMapped={false} />
        </mesh>
      </group>

      {/* VINTAGE CHRISTMAS RADIO */}
      <group position={[3.65, 1.05, 1.45]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh
          position={[0, -0.15, 0]}
          visible={false}
          {...makeHover('radio', 'CHRISTMAS RADIO', 'Tune winter ambience', radioMatRef, '#ffad4d', 0.25)}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            setActivePanel('radio');
          }}
        >
          <boxGeometry args={[0.95, 1.2, 0.7]} />
          <meshBasicMaterial />
        </mesh>
        <mesh position={[0, -0.52, 0]} castShadow>
          <boxGeometry args={[0.9, 1.04, 0.65]} />
          <meshLambertMaterial map={woodTex.map} />
        </mesh>
        <mesh position={[0, 0.18, 0]} castShadow>
          <boxGeometry args={[0.56, 0.36, 0.28]} />
          <meshLambertMaterial ref={radioMatRef} color="#4f2c18" />
        </mesh>
        <mesh position={[0.11, 0.18, 0.145]}>
          <planeGeometry args={[0.2, 0.12]} />
          <meshBasicMaterial color="#ffd78c" toneMapped={false} />
        </mesh>
        <mesh position={[-0.14, 0.18, 0.144]}>
          <planeGeometry args={[0.18, 0.22]} />
          <meshLambertMaterial color="#c4a678" />
        </mesh>
      </group>

      {/* WALL ADVENT CALENDAR */}
      <AdventCalendar3D position={[4.22, 2.0, -1.35]} rotation={[0, -Math.PI / 2, 0]} scale={1.15} />

      {/* INDOOR MYSTERY GIFT */}
      <MysteryGifts location="interior" />

      {/* INTERIOR CABIN DOOR (Return outside) */}
      <group position={[0, 1.25, 3.64]}>
        <mesh
          visible={false}
          {...makeHover('cabin-door', 'CABIN DOOR', 'Step outside', doorMatRef, '#8db8f0', 0.25)}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (cabinTransition !== 'idle') return;
            e.stopPropagation();
            requestSceneTransition('exterior');
          }}
        >
          <boxGeometry args={[1.25, 2.25, 0.25]} />
          <meshBasicMaterial />
        </mesh>
        <mesh>
          <boxGeometry args={[1.15, 2.2, 0.08]} />
          <meshLambertMaterial ref={doorMatRef} color="#5c351e" />
        </mesh>
        <mesh position={[0, 0.45, -0.045]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.55, 0.6]} />
          <meshBasicMaterial color="#4e79b5" />
        </mesh>
        <mesh position={[-0.38, -0.05, -0.07]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshStandardMaterial color="#e0b254" metalness={0.85} roughness={0.22} />
        </mesh>
      </group>
    </group>
  );
});
