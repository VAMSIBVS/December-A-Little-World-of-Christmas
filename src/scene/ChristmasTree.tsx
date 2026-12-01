import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { getTerrainHeight } from '../three/terrain';
import { getSoftGlowTexture } from '../three/textures';
import { createTwinkleBulbMaterial } from '../three/shaders';
import { finalizeInstancedBounds, mergeStaticGeometries } from '../three/geometry';
import { MAX_ORNAMENTS } from '../three/ornamentPlacement';
import { useSetHoverTarget, useWorld } from '../store/worldStore';
import type { LightTheme, OrnamentFinish, OrnamentItem } from '../types/world';

const LIGHT_THEMES: Record<LightTheme, string[]> = {
  warmGold: ['#ffda88', '#ffb84d', '#ffe6b0'],
  winterIce: ['#9fd3ff', '#e4f2ff', '#7cb8f7'],
  classicMulti: ['#ff5a54', '#ffd25a', '#4cd97b', '#5aa6ff'],
  candleAmber: ['#ff9c42', '#ffd180', '#ff7b29'],
  emeraldRose: ['#4ed18b', '#e85d75', '#ffe19e'],
};

interface ChristmasTreeProps {
  position?: [number, number, number];
  scale?: number;
  interactive?: boolean;
}

function buildSculptedTier(radius: number, height: number, phase: number): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, 10, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (Math.hypot(x, z) > 0.05) {
      const a = Math.atan2(z, x);
      const wave = Math.sin(a * 5 + phase) * 0.13 + Math.cos(a * 3 - phase) * 0.06;
      const droop = y < 0 ? Math.abs(wave) * 0.22 * height : 0;
      pos.setXYZ(i, x * (1 + wave), y - droop, z * (1 + wave));
    }
  }
  geo.computeVertexNormals();
  return geo;
}

interface OrnamentBatchProps {
  items: OrnamentItem[];
  geometry: THREE.BufferGeometry;
  roughness: number;
  metalness: number;
  interactive: boolean;
  canRemove: boolean;
  onRemove: (id: string) => void;
}

const OrnamentBatch: React.FC<OrnamentBatchProps> = ({
  items,
  geometry,
  roughness,
  metalness,
  interactive,
  canRemove,
  onRemove,
}) => {
  const ref = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (!ref.current || items.length === 0) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    items.forEach((orn, i) => {
      dummy.position.set(orn.position[0], orn.position[1], orn.position[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(orn.size);
      dummy.updateMatrix();
      ref.current!.setMatrixAt(i, dummy.matrix);
      col.set(orn.color);
      ref.current!.setColorAt(i, col);
    });
    finalizeInstancedBounds(ref.current);
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [items]);

  if (items.length === 0) return null;

  return (
    <instancedMesh
      ref={ref}
      args={[geometry, undefined, items.length]}
      onClick={(e) => {
        if (interactive && canRemove && e.instanceId !== undefined) {
          e.stopPropagation();
          const target = items[e.instanceId];
          if (target) onRemove(target.id);
        }
      }}
    >
      <meshStandardMaterial roughness={roughness} metalness={metalness} />
    </instancedMesh>
  );
};

export const ChristmasTree: React.FC<ChristmasTreeProps> = memo(({
  position = [5.2, 0, 2.2],
  scale = 1,
  interactive = true,
}) => {
  const {
    treeConfig,
    activePanel,
    setActivePanel,
    treeEditMode,
    addOrnament,
    removeOrnament,
    selectedOrnamentColor,
    selectedOrnamentFinish,
    settings,
  } = useWorld();
  const setHoverTarget = useSetHoverTarget();

  const groupRef = useRef<THREE.Group>(null);
  const lobesRef = useRef<THREE.InstancedMesh>(null);
  const snowTipsRef = useRef<THREE.InstancedMesh>(null);
  const bulbsRef = useRef<THREE.InstancedMesh>(null);
  const capsRef = useRef<THREE.InstancedMesh>(null);
  const topperRef = useRef<THREE.Group>(null);
  const boughMatRef = useRef<THREE.MeshLambertMaterial>(null);

  const softGlowTex = useMemo(() => getSoftGlowTexture(), []);
  const groundY = interactive ? getTerrainHeight(position[0], position[2]) : position[1];

  const branchTiers = useMemo(() => {
    const tiers = [
      { y: 1.05, r: 1.65, h: 1.25, lobes: 9 },
      { y: 1.65, r: 1.42, h: 1.15, lobes: 8 },
      { y: 2.25, r: 1.18, h: 1.05, lobes: 8 },
      { y: 2.82, r: 0.94, h: 0.95, lobes: 7 },
      { y: 3.35, r: 0.72, h: 0.85, lobes: 6 },
      { y: 3.82, r: 0.5, h: 0.72, lobes: 6 },
      { y: 4.24, r: 0.3, h: 0.58, lobes: 5 },
    ];
    return tiers.map((t, ti) => {
      const subCones = Array.from({ length: t.lobes }, (_, li) => {
        const angle = (li / t.lobes) * Math.PI * 2 + ti * 0.42;
        const reach = t.r * 0.44;
        return {
          x: Math.cos(angle) * reach,
          z: Math.sin(angle) * reach,
          rotY: -angle,
          tiltZ: 0.28 + (li % 2) * 0.06,
          radius: t.r * 0.52,
          height: t.h * 0.72,
        };
      });
      return { ...t, subCones };
    });
  }, []);

  // Merge all 7 core tiers into 1 sculpted organic BufferGeometry (1 draw call instead of 7)
  const coreGeo = useMemo(() => {
    const parts = branchTiers.map((t, ti) => {
      const g = buildSculptedTier(t.r * 0.9, t.h, ti * 0.8);
      g.translate(0, t.y, 0);
      return g;
    });
    const merged = mergeStaticGeometries(parts);
    parts.forEach((p) => p.dispose());
    return merged;
  }, [branchTiers]);

  const totalLobes = useMemo(
    () => branchTiers.reduce((acc, t) => acc + t.subCones.length, 0),
    [branchTiers],
  );

  const { ornamentSphereGeo, ornamentCapGeo } = useMemo(
    () => ({
      ornamentSphereGeo: new THREE.SphereGeometry(1, 12, 12),
      ornamentCapGeo: new THREE.CylinderGeometry(0.25, 0.3, 0.32, 6),
    }),
    [],
  );

  const bulbCount = 64;
  const bulbGeo = useMemo(() => new THREE.SphereGeometry(0.038, 6, 6), []);
  const bulbMat = useMemo(() => createTwinkleBulbMaterial(), []);

  const lightBulbs = useMemo(() => {
    const bulbs: { pos: [number, number, number]; phase: number; colorIdx: number }[] = [];
    for (let i = 0; i < bulbCount; i++) {
      const t = i / (bulbCount - 1);
      const y = 0.75 + t * 3.55;
      const radius = (1 - t * 0.84) * 1.54;
      const angle = t * Math.PI * 11.5;
      bulbs.push({
        pos: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
        phase: i * 0.7,
        colorIdx: i,
      });
    }
    return bulbs;
  }, []);

  const ribbonGeo = useMemo(() => {
    const points: THREE.Vector3[] = [];
    const steps = 64;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = 0.72 + t * 3.55;
      const radius = (1 - t * 0.85) * 1.58;
      const angle = t * Math.PI * 8.2 + 0.5;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(points);
    return new THREE.TubeGeometry(curve, 72, 0.036, 5, false);
  }, []);

  useEffect(() => {
    return () => {
      coreGeo.dispose();
      ornamentSphereGeo.dispose();
      ornamentCapGeo.dispose();
      bulbGeo.dispose();
      bulbMat.dispose();
      ribbonGeo.dispose();
    };
  }, [coreGeo, ornamentSphereGeo, ornamentCapGeo, bulbGeo, bulbMat, ribbonGeo]);

  useEffect(() => {
    if (!lobesRef.current || !snowTipsRef.current) return;
    const parentObj = new THREE.Object3D();
    const childObj = new THREE.Object3D();
    parentObj.add(childObj);

    let idx = 0;
    branchTiers.forEach((tier) => {
      tier.subCones.forEach((sub) => {
        parentObj.position.set(sub.x, tier.y - 0.18, sub.z);
        parentObj.rotation.set(0, sub.rotY, 0);

        childObj.position.set(0, 0, 0);
        childObj.rotation.set(0, 0, -sub.tiltZ);
        childObj.scale.set(sub.radius, sub.height, sub.radius);
        parentObj.updateMatrixWorld(true);
        lobesRef.current!.setMatrixAt(idx, childObj.matrixWorld);

        childObj.position.set(0.04, 0.08, 0);
        childObj.scale.set(sub.radius * 0.92, sub.height * 0.45, sub.radius * 0.92);
        parentObj.updateMatrixWorld(true);
        snowTipsRef.current!.setMatrixAt(idx, childObj.matrixWorld);

        idx++;
      });
    });

    finalizeInstancedBounds(lobesRef.current);
    finalizeInstancedBounds(snowTipsRef.current);
  }, [branchTiers]);

  useEffect(() => {
    if (!bulbsRef.current) return;
    const dummy = new THREE.Object3D();
    const phases = new Float32Array(bulbCount);
    lightBulbs.forEach((b, i) => {
      dummy.position.set(b.pos[0], b.pos[1], b.pos[2]);
      dummy.updateMatrix();
      bulbsRef.current!.setMatrixAt(i, dummy.matrix);
      phases[i] = b.phase;
    });
    finalizeInstancedBounds(bulbsRef.current);
    bulbGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phases, 1));
  }, [lightBulbs, bulbGeo, treeConfig.lightsEnabled]);

  useEffect(() => {
    if (!bulbsRef.current) return;
    const themeColors = LIGHT_THEMES[treeConfig.lightTheme];
    const c = new THREE.Color();
    lightBulbs.forEach((b, i) => {
      c.set(themeColors[b.colorIdx % themeColors.length]);
      bulbsRef.current!.setColorAt(i, c);
    });
    if (bulbsRef.current.instanceColor) {
      bulbsRef.current.instanceColor.needsUpdate = true;
    }
  }, [treeConfig.lightTheme, treeConfig.lightsEnabled, lightBulbs]);

  // Batch ornament caps into 1 InstancedMesh
  useEffect(() => {
    if (!capsRef.current || treeConfig.ornaments.length === 0) return;
    const dummy = new THREE.Object3D();
    treeConfig.ornaments.forEach((orn, i) => {
      dummy.position.set(orn.position[0], orn.position[1] + orn.size * 0.95, orn.position[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(orn.size);
      dummy.updateMatrix();
      capsRef.current!.setMatrixAt(i, dummy.matrix);
    });
    finalizeInstancedBounds(capsRef.current);
  }, [treeConfig.ornaments]);

  const ornamentsByFinish = useMemo(() => {
    const groups: Record<OrnamentFinish, OrnamentItem[]> = { gloss: [], matte: [], gold: [] };
    treeConfig.ornaments.forEach((o) => {
      groups[o.finish].push(o);
    });
    return groups;
  }, [treeConfig.ornaments]);

  useFrame(({ clock }) => {
    bulbMat.uniforms.uMotionScale.value = settings.motionEnabled ? 1.0 : 0.0;
    if (!settings.motionEnabled) return;
    const t = clock.getElapsedTime();
    bulbMat.uniforms.uTime.value = t;
    if (topperRef.current) {
      topperRef.current.rotation.y = Math.sin(t * 0.6) * 0.25;
    }
  });

  const isTreeFull = treeConfig.ornaments.length >= MAX_ORNAMENTS;

  const handleTreeOver = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    e.stopPropagation();
    if (boughMatRef.current && activePanel !== 'tree') {
      boughMatRef.current.emissive.set('#3a6e4c');
      boughMatRef.current.emissiveIntensity = 0.22;
    }
    document.body.style.cursor =
      activePanel === 'tree' && treeEditMode === 'add' && !isTreeFull ? 'crosshair' : 'pointer';
    setHoverTarget({
      id: 'tree',
      title: 'CHRISTMAS TREE',
      subtitle:
        activePanel === 'tree'
          ? treeEditMode === 'add'
            ? isTreeFull
              ? `Tree is fully decorated (${MAX_ORNAMENTS}/${MAX_ORNAMENTS})`
              : 'Click branch to place ornament'
            : 'Click ornament to remove'
          : 'Decorate',
    });
  };

  const handleTreeOut = () => {
    if (!interactive) return;
    if (boughMatRef.current) {
      boughMatRef.current.emissiveIntensity = 0;
    }
    document.body.style.cursor = 'auto';
    setHoverTarget(null);
  };

  const handleTreeClick = (e: ThreeEvent<MouseEvent>) => {
    if (!interactive) return;
    e.stopPropagation();

    if (activePanel === 'tree') {
      if (treeEditMode === 'add' && !isTreeFull && groupRef.current) {
        const localPt = groupRef.current.worldToLocal(e.point.clone());
        const horizLen = Math.hypot(localPt.x, localPt.z);
        if (localPt.y > 0.55 && localPt.y < 4.4 && horizLen > 0.12) {
          addOrnament(
            [localPt.x * 1.02, localPt.y, localPt.z * 1.02],
            selectedOrnamentColor,
            selectedOrnamentFinish,
          );
        }
      }
      return;
    }

    setActivePanel('tree');
  };

  const canRemove = interactive && activePanel === 'tree' && treeEditMode === 'remove';

  return (
    <group ref={groupRef} position={[position[0], groundY, position[2]]} scale={scale}>
      {interactive && (
        <mesh
          position={[0, 2.55, 0]}
          visible={false}
          onPointerOver={handleTreeOver}
          onPointerOut={handleTreeOut}
          onClick={handleTreeClick}
        >
          <coneGeometry args={[1.72, 4.35, 10]} />
          <meshBasicMaterial />
        </mesh>
      )}

      {/* Velvet tree skirt */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[1.35, 1.55, 0.08, 18]} />
        <meshLambertMaterial color="#6e1d24" />
      </mesh>

      {/* Trunk */}
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.25, 1.25, 8]} />
        <meshLambertMaterial color="#3c2415" />
      </mesh>

      {/* Merged sculpted core boughs (1 draw call) */}
      <mesh geometry={coreGeo} castShadow receiveShadow>
        <meshLambertMaterial ref={boughMatRef} color="#112f20" />
      </mesh>

      {/* Instanced drooping outer lobes + frosted snow tips (2 draw calls) */}
      <instancedMesh ref={lobesRef} args={[undefined, undefined, totalLobes]}>
        <coneGeometry args={[1, 1, 7]} />
        <meshLambertMaterial color="#153927" />
      </instancedMesh>
      <instancedMesh ref={snowTipsRef} args={[undefined, undefined, totalLobes]}>
        <coneGeometry args={[1, 1, 7]} />
        <meshLambertMaterial color="#e4eefb" />
      </instancedMesh>

      {/* Draped helical ribbon */}
      {treeConfig.ribbonEnabled && (
        <mesh geometry={ribbonGeo}>
          <meshStandardMaterial color={treeConfig.ribbonColor} roughness={0.35} metalness={0.45} />
        </mesh>
      )}

      {/* GPU twinkling fairy lights */}
      {treeConfig.lightsEnabled && <instancedMesh ref={bulbsRef} args={[bulbGeo, bulbMat, bulbCount]} />}

      {/* Batched 3D ornaments by finish + caps (max 4 draw calls total!) */}
      <OrnamentBatch
        items={ornamentsByFinish.gloss}
        geometry={ornamentSphereGeo}
        roughness={0.18}
        metalness={0.45}
        interactive={interactive}
        canRemove={canRemove}
        onRemove={removeOrnament}
      />
      <OrnamentBatch
        items={ornamentsByFinish.matte}
        geometry={ornamentSphereGeo}
        roughness={0.72}
        metalness={0.08}
        interactive={interactive}
        canRemove={canRemove}
        onRemove={removeOrnament}
      />
      <OrnamentBatch
        items={ornamentsByFinish.gold}
        geometry={ornamentSphereGeo}
        roughness={0.22}
        metalness={0.85}
        interactive={interactive}
        canRemove={canRemove}
        onRemove={removeOrnament}
      />
      {treeConfig.ornaments.length > 0 && (
        <instancedMesh
          key={`caps-${treeConfig.ornaments.length}`}
          ref={capsRef}
          args={[ornamentCapGeo, undefined, treeConfig.ornaments.length]}
        >
          <meshStandardMaterial color="#d9b25f" metalness={0.8} roughness={0.25} />
        </instancedMesh>
      )}

      {/* Tree Topper + soft additive radial halo */}
      {treeConfig.topperStyle !== 'none' && (
        <group ref={topperRef} position={[0, 4.68, 0]}>
          {treeConfig.topperStyle === 'star' && (
            <>
              <mesh>
                <octahedronGeometry args={[0.24, 0]} />
                <meshBasicMaterial color="#ffe49e" toneMapped={false} />
              </mesh>
              <mesh rotation={[0, 0, Math.PI / 4]} scale={[0.85, 0.85, 0.45]}>
                <octahedronGeometry args={[0.24, 0]} />
                <meshBasicMaterial color="#ffd275" toneMapped={false} />
              </mesh>
            </>
          )}

          {treeConfig.topperStyle === 'snowflake' && (
            <group>
              {[0, Math.PI / 3, (2 * Math.PI) / 3].map((rot, idx) => (
                <mesh key={idx} rotation={[0, 0, rot]}>
                  <boxGeometry args={[0.42, 0.045, 0.045]} />
                  <meshBasicMaterial color="#b9e2ff" toneMapped={false} />
                </mesh>
              ))}
            </group>
          )}

          {treeConfig.topperStyle === 'halo' && (
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.2, 0.03, 8, 20]} />
              <meshBasicMaterial color="#ffe5a3" toneMapped={false} />
            </mesh>
          )}

          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[1.3, 1.3]} />
            <meshBasicMaterial
              map={softGlowTex}
              color={treeConfig.topperStyle === 'snowflake' ? '#9fd3ff' : '#ffd27a'}
              transparent
              opacity={0.48}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>
      )}

      {(treeConfig.lightsEnabled || treeConfig.topperStyle !== 'none') && (
        <pointLight position={[0, 2.6, 0.8]} color="#ffcf80" intensity={2.4} distance={8} decay={2} />
      )}
    </group>
  );
});
