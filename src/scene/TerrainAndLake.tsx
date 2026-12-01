import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { getTerrainHeight, POND_CENTER } from '../three/terrain';
import {
  getSnowTextures,
  getSoftGlowTexture,
  getStoneTextures,
  getWeatheredPlankTextures,
  getWoodTextures,
} from '../three/textures';
import { createIceMaterial } from '../three/shaders';
import { ambientEventManager } from '../events/ambientEventManager';
import { finalizeInstancedBounds, mergeStaticGeometries } from '../three/geometry';
import { mulberry32, range } from '../utils/seededRandom';
import { useSetHoverTarget, useWorld } from '../store/worldStore';

function buildFishingDockGeometries(): {
  woodGeo: THREE.BufferGeometry;
  snowGeo: THREE.BufferGeometry;
  ropeGeo: THREE.BufferGeometry;
  ironGeo: THREE.BufferGeometry;
  rodGeo: THREE.BufferGeometry;
} {
  const woodParts: THREE.BufferGeometry[] = [];
  const snowParts: THREE.BufferGeometry[] = [];
  const ropeParts: THREE.BufferGeometry[] = [];
  const ironParts: THREE.BufferGeometry[] = [];
  const rodParts: THREE.BufferGeometry[] = [];

  // Two heavy timber stringer beams + center sleeper
  for (const bx of [-0.62, 0.0, 0.62]) {
    const beam = new THREE.BoxGeometry(0.11, 0.12, 2.75);
    beam.translate(bx, -0.055, 0.02);
    woodParts.push(beam);
  }

  // 11 weathered planks with natural edge wear, slight stagger, and height variation
  const rng = mulberry32(7731);
  for (let i = 0; i < 11; i++) {
    const z = -1.24 + i * 0.252;
    const lenVar = 1.56 + range(rng, -0.05, 0.06);
    const xShift = range(rng, -0.025, 0.025);
    const yVar = range(rng, -0.005, 0.005);
    const plank = new THREE.BoxGeometry(lenVar, 0.052, 0.215);
    plank.rotateY(range(rng, -0.015, 0.015));
    plank.translate(xShift, 0.032 + yVar, z);
    woodParts.push(plank);
  }

  // Subtle weathered wooden edge trim rails
  for (const rx of [-0.74, 0.74]) {
    const trim = new THREE.BoxGeometry(0.06, 0.05, 2.72);
    trim.translate(rx, 0.075, 0.02);
    woodParts.push(trim);
  }

  // Six hand-driven timber pilings + snow caps + coiled rope wraps
  for (const px of [-0.68, 0.68]) {
    for (const pz of [-1.14, 0.0, 1.14]) {
      const post = new THREE.CylinderGeometry(0.064, 0.078, 0.9, 8);
      post.translate(px, -0.18, pz);
      woodParts.push(post);

      const cap = new THREE.SphereGeometry(0.074, 7, 5);
      cap.scale(1.05, 0.44, 1.05);
      cap.translate(px, 0.28, pz);
      snowParts.push(cap);

      // Coiled hemp mooring wraps on front lakeside pilings
      if (pz < 0.2) {
        for (let r = 0; r < 3; r++) {
          const coil = new THREE.TorusGeometry(0.072, 0.013, 6, 12);
          coil.rotateX(Math.PI / 2);
          coil.translate(px, 0.14 + r * 0.026, pz);
          ropeParts.push(coil);
        }
      }
    }
  }

  // Rustic contoured lakeside bench on shoreward half of dock (facing -Z across lake)
  for (const sz of [0.43, 0.57, 0.71]) {
    const slat = new THREE.BoxGeometry(1.18, 0.048, 0.125);
    slat.translate(0, 0.44, sz);
    woodParts.push(slat);
  }

  for (const by of [0.64, 0.78]) {
    const backSlat = new THREE.BoxGeometry(1.18, 0.1, 0.05);
    backSlat.rotateX(-0.14);
    backSlat.translate(0, by, 0.79);
    woodParts.push(backSlat);
  }

  for (const lx of [-0.48, 0.48]) {
    const frontLeg = new THREE.BoxGeometry(0.078, 0.44, 0.078);
    frontLeg.translate(lx, 0.23, 0.45);
    woodParts.push(frontLeg);

    const backLeg = new THREE.BoxGeometry(0.078, 0.82, 0.078);
    backLeg.translate(lx, 0.44, 0.77);
    woodParts.push(backLeg);

    const arm = new THREE.BoxGeometry(0.07, 0.045, 0.38);
    arm.translate(lx, 0.62, 0.6);
    woodParts.push(arm);
  }

  // Small rod-rest fork post + weathered dock lantern post
  const rodPost = new THREE.CylinderGeometry(0.03, 0.038, 0.6, 6);
  rodPost.translate(0.56, 0.32, -0.82);
  woodParts.push(rodPost);

  const lanternPost = new THREE.CylinderGeometry(0.042, 0.052, 0.94, 7);
  lanternPost.translate(-0.62, 0.49, -0.98);
  woodParts.push(lanternPost);

  const lanternArm = new THREE.BoxGeometry(0.26, 0.048, 0.048);
  lanternArm.translate(-0.51, 0.92, -0.98);
  woodParts.push(lanternArm);

  // Wrought-iron lantern cap, bottom saucer, bail, and vertical cage wires
  const lanternCap = new THREE.ConeGeometry(0.095, 0.065, 6);
  lanternCap.translate(-0.44, 0.825, -0.98);
  ironParts.push(lanternCap);

  const lanternBase = new THREE.CylinderGeometry(0.072, 0.08, 0.03, 6);
  lanternBase.translate(-0.44, 0.635, -0.98);
  ironParts.push(lanternBase);

  const lanternHook = new THREE.CylinderGeometry(0.008, 0.008, 0.075, 5);
  lanternHook.translate(-0.44, 0.88, -0.98);
  ironParts.push(lanternHook);

  for (let c = 0; c < 4; c++) {
    const ang = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
    const wire = new THREE.CylinderGeometry(0.006, 0.006, 0.16, 4);
    wire.translate(-0.44 + Math.cos(ang) * 0.065, 0.725, -0.98 + Math.sin(ang) * 0.065);
    ironParts.push(wire);
  }

  // Smooth sculpted snow-drift ribbons along outer dock rails, bench top & shore transition
  for (const sx of [-0.67, 0.67]) {
    const ribbon = new THREE.CylinderGeometry(0.06, 0.14, 2.32, 7);
    ribbon.rotateX(Math.PI / 2);
    ribbon.scale(1.25, 0.34, 1);
    ribbon.translate(sx, 0.068, 0.04);
    snowParts.push(ribbon);
  }

  for (const bx of [-0.36, 0.36]) {
    const benchSnow = new THREE.SphereGeometry(0.11, 6, 5);
    benchSnow.scale(1.8, 0.16, 0.48);
    benchSnow.translate(bx, 0.835, 0.8);
    snowParts.push(benchSnow);
  }

  const shoreDrift = new THREE.SphereGeometry(0.66, 8, 6);
  shoreDrift.scale(1.55, 0.24, 0.92);
  shoreDrift.translate(0, -0.02, 1.45);
  snowParts.push(shoreDrift);

  // Resting fishing rod angled gently over frozen ice opening
  const rodShaft = new THREE.CylinderGeometry(0.011, 0.022, 2.05, 6);
  rodShaft.rotateX(-1.18);
  rodShaft.rotateY(0.18);
  rodShaft.translate(0.45, 0.62, -1.25);
  rodParts.push(rodShaft);

  const reel = new THREE.CylinderGeometry(0.045, 0.045, 0.04, 8);
  reel.rotateZ(Math.PI / 2);
  reel.translate(0.58, 0.36, -0.56);
  rodParts.push(reel);

  const woodGeo = mergeStaticGeometries(woodParts);
  const snowGeo = mergeStaticGeometries(snowParts);
  const ropeGeo = mergeStaticGeometries(ropeParts);
  const ironGeo = mergeStaticGeometries(ironParts);
  const rodGeo = mergeStaticGeometries(rodParts);

  woodParts.forEach((p) => p.dispose());
  snowParts.forEach((p) => p.dispose());
  ropeParts.forEach((p) => p.dispose());
  ironParts.forEach((p) => p.dispose());
  rodParts.forEach((p) => p.dispose());

  return { woodGeo, snowGeo, ropeGeo, ironGeo, rodGeo };
}

function buildFloatingRaftGeometries(): {
  woodGeo: THREE.BufferGeometry;
  ropeGeo: THREE.BufferGeometry;
  snowGeo: THREE.BufferGeometry;
} {
  const woodParts: THREE.BufferGeometry[] = [];
  const ropeParts: THREE.BufferGeometry[] = [];
  const snowParts: THREE.BufferGeometry[] = [];
  const rng = mulberry32(4419);

  // 7 hand-lashed cedar logs with organic ends & diameter variation
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.165;
    const len = 1.66 + range(rng, -0.1, 0.12);
    const rFront = 0.072 + range(rng, -0.008, 0.008);
    const rBack = 0.076 + range(rng, -0.008, 0.008);
    const log = new THREE.CylinderGeometry(rFront, rBack, len, 7);
    log.rotateX(Math.PI / 2);
    log.translate(x, 0, range(rng, -0.03, 0.03));
    woodParts.push(log);
  }

  // Two cross-deck batten boards + resting canoe paddle
  for (const bz of [-0.52, 0.52]) {
    const batten = new THREE.BoxGeometry(1.16, 0.04, 0.13);
    batten.translate(0, 0.075, bz);
    woodParts.push(batten);

    for (const lx of [-0.46, 0.46]) {
      const lashing = new THREE.TorusGeometry(0.055, 0.012, 5, 10);
      lashing.rotateY(Math.PI / 2);
      lashing.translate(lx, 0.065, bz);
      ropeParts.push(lashing);
    }
  }

  // Small wooden bollard cleat on dock-facing corner + rustic paddle resting diagonally
  const cleat = new THREE.CylinderGeometry(0.028, 0.034, 0.15, 6);
  cleat.translate(0.42, 0.12, 0.45);
  woodParts.push(cleat);

  const paddleShaft = new THREE.CylinderGeometry(0.014, 0.016, 1.28, 6);
  paddleShaft.rotateZ(Math.PI / 2);
  paddleShaft.rotateY(-0.24);
  paddleShaft.translate(-0.06, 0.108, -0.05);
  woodParts.push(paddleShaft);

  const paddleBlade = new THREE.BoxGeometry(0.32, 0.018, 0.11);
  paddleBlade.rotateY(-0.24);
  paddleBlade.translate(0.46, 0.105, -0.18);
  woodParts.push(paddleBlade);

  // Soft wind-blown snow settled along the outer raft corner
  for (const [sx, sz, rad] of [
    [-0.36, -0.34, 0.16],
    [-0.24, -0.48, 0.14],
    [-0.38, 0.28, 0.15],
  ] as [number, number, number][]) {
    const s = new THREE.SphereGeometry(rad, 7, 5);
    s.scale(1.3, 0.24, 1.35);
    s.translate(sx, 0.078, sz);
    snowParts.push(s);
  }

  const woodGeo = mergeStaticGeometries(woodParts);
  const ropeGeo = mergeStaticGeometries(ropeParts);
  const snowGeo = mergeStaticGeometries(snowParts);

  woodParts.forEach((p) => p.dispose());
  ropeParts.forEach((p) => p.dispose());
  snowParts.forEach((p) => p.dispose());

  return { woodGeo, ropeGeo, snowGeo };
}

export const TerrainAndLake: React.FC = memo(() => {
  const { settings, setSeatedMode, seatedMode } = useWorld();
  const setHoverTarget = useSetHoverTarget();
  const snowTex = useMemo(() => getSnowTextures(), []);
  const stoneTex = useMemo(() => getStoneTextures(), []);
  const woodTex = useMemo(() => getWoodTextures(), []);
  const weatheredPlankTex = useMemo(() => getWeatheredPlankTextures(), []);
  const softGlowTex = useMemo(() => getSoftGlowTexture(), []);
  const iceMat = useMemo(() => createIceMaterial(), []);
  const dockBenchMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const raftGroupRef = useRef<THREE.Group>(null);

  const pathRef = useRef<THREE.InstancedMesh>(null);
  const rockRef = useRef<THREE.InstancedMesh>(null);
  const rockSnowRef = useRef<THREE.InstancedMesh>(null);
  const fencePostRef = useRef<THREE.InstancedMesh>(null);
  const fenceRailRef = useRef<THREE.InstancedMesh>(null);

  const {
    woodGeo: dockWoodGeo,
    snowGeo: dockSnowGeo,
    ropeGeo: dockRopeGeo,
    ironGeo: dockIronGeo,
    rodGeo: dockRodGeo,
  } = useMemo(() => buildFishingDockGeometries(), []);

  const {
    woodGeo: raftWoodGeo,
    ropeGeo: raftRopeGeo,
    snowGeo: raftSnowGeo,
  } = useMemo(() => buildFloatingRaftGeometries(), []);

  const mooringRopeGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.68, 0.16, -0.96),
      new THREE.Vector3(-0.98, -0.14, -0.78),
      new THREE.Vector3(-1.12, -0.05, -0.28),
    );
    const pts = curve.getPoints(12);
    const segPts: THREE.Vector3[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      segPts.push(pts[i], pts[i + 1]);
    }
    return new THREE.BufferGeometry().setFromPoints(segPts);
  }, []);

  const fishingLineGeo = useMemo(() => {
    const pts = [new THREE.Vector3(0.28, 0.96, -2.14), new THREE.Vector3(0.28, -0.22, -2.14)];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);

  const terrainGeo = useMemo(() => {
    const size = 140;
    const segs = 56;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors: number[] = [];
    const valleyCol = new THREE.Color('#d4e0ef');
    const crestCol = new THREE.Color('#f7faff');
    const warmClearingCol = new THREE.Color('#f2ece6');
    const tmpCol = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      const crest = THREE.MathUtils.clamp((y + 0.5) / 3.5, 0, 1);
      tmpCol.lerpColors(valleyCol, crestCol, crest);

      // Subtle warm bounce inside the cabin & campfire clearing so snow doesn't feel flat blue
      const dist = Math.hypot(x - 0.5, z - 2.2);
      if (dist < 9.5) {
        const warmT = (1 - dist / 9.5) * 0.38;
        tmpCol.lerp(warmClearingCol, warmT);
      }

      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
    }

    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      iceMat.dispose();
      dockWoodGeo.dispose();
      dockSnowGeo.dispose();
      dockRopeGeo.dispose();
      dockIronGeo.dispose();
      dockRodGeo.dispose();
      raftWoodGeo.dispose();
      raftRopeGeo.dispose();
      raftSnowGeo.dispose();
      mooringRopeGeo.dispose();
      fishingLineGeo.dispose();
    };
  }, [
    terrainGeo,
    iceMat,
    dockWoodGeo,
    dockSnowGeo,
    dockRopeGeo,
    dockIronGeo,
    dockRodGeo,
    raftWoodGeo,
    raftRopeGeo,
    raftSnowGeo,
    mooringRopeGeo,
    fishingLineGeo,
  ]);

  const pathStones = useMemo(() => {
    const stones: { pos: [number, number, number]; scale: [number, number, number]; rot: number }[] = [];
    for (let i = 0; i < 11; i++) {
      const z = 2.9 + i * 0.92;
      const x = Math.sin(z * 0.35) * 0.42 + (i % 2 === 0 ? -0.18 : 0.18);
      const y = getTerrainHeight(x, z);
      stones.push({
        pos: [x, y + 0.025, z],
        scale: [0.46 + (i % 3) * 0.08, 0.08, 0.34 + (i % 2) * 0.07],
        rot: ((i * 37) % 10) * 0.25,
      });
    }
    // Natural spur of stepping stones leading from front path toward the lakeside fishing dock
    const spurCoords: [number, number][] = [
      [-1.15, 7.18],
      [-2.15, 7.45],
      [-3.18, 7.62],
      [-4.12, 7.72],
    ];
    spurCoords.forEach(([sx, sz], i) => {
      stones.push({
        pos: [sx, getTerrainHeight(sx, sz) + 0.025, sz],
        scale: [0.42 + (i % 2) * 0.07, 0.08, 0.32],
        rot: 0.3 + i * 0.55,
      });
    });
    // Quiet stepping stones curving around cabin toward the Christmas Eve rear door
    const rearTrailCoords: [number, number][] = [
      [3.7, -0.35],
      [3.85, -2.25],
      [3.0, -3.95],
      [1.55, -4.55],
      [0.05, -4.45],
    ];
    rearTrailCoords.forEach(([rx, rz], i) => {
      stones.push({
        pos: [rx, getTerrainHeight(rx, rz) + 0.025, rz],
        scale: [0.4 + (i % 2) * 0.06, 0.08, 0.3],
        rot: 0.5 + i * 0.45,
      });
    });
    return stones;
  }, []);

  const fencePosts = useMemo(() => {
    const posts: { x: number; y: number; z: number; rotY: number }[] = [];
    // Cozy split-rail wooden fence along left foreground edge for depth & scale
    for (let i = 0; i < 5; i++) {
      const x = -5.6 + i * 1.15;
      const z = 9.4 - i * 0.35;
      posts.push({ x, y: getTerrainHeight(x, z), z, rotY: -0.28 });
    }
    return posts;
  }, []);

  const rocks = useMemo(() => {
    const rng = mulberry32(4099);
    const list: { pos: [number, number, number]; scale: [number, number, number]; rot: number }[] = [];

    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + range(rng, -0.15, 0.15);
      const rx = POND_CENTER[0] + Math.cos(angle) * range(rng, 4.1, 4.9);
      const rz = POND_CENTER[2] + Math.sin(angle) * range(rng, 3.1, 3.8);
      // Keep dock shore area clear of large boulders
      if (Math.hypot(rx + 5.35, rz - 7.65) < 1.9) continue;
      const ry = getTerrainHeight(rx, rz);
      list.push({
        pos: [rx, ry + 0.06, rz],
        scale: [range(rng, 0.32, 0.65), range(rng, 0.22, 0.42), range(rng, 0.3, 0.6)],
        rot: range(rng, 0, Math.PI * 2),
      });
    }

    for (let i = 0; i < 18; i++) {
      const angle = range(rng, 0, Math.PI * 2);
      const dist = range(rng, 8.5, 22);
      const rx = Math.cos(angle) * dist;
      const rz = Math.sin(angle) * dist;
      if (Math.abs(rx) < 3.5 && rz > 0 && rz < 12) continue;
      const ry = getTerrainHeight(rx, rz);
      list.push({
        pos: [rx, ry + 0.05, rz],
        scale: [range(rng, 0.35, 0.85), range(rng, 0.25, 0.55), range(rng, 0.35, 0.8)],
        rot: range(rng, 0, Math.PI * 2),
      });
    }
    return list;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (pathRef.current) {
      pathStones.forEach((s, idx) => {
        dummy.position.set(s.pos[0], s.pos[1], s.pos[2]);
        dummy.rotation.set(0, s.rot, 0);
        dummy.scale.set(s.scale[0], s.scale[1], s.scale[2]);
        dummy.updateMatrix();
        pathRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      finalizeInstancedBounds(pathRef.current);
    }

    if (rockRef.current && rockSnowRef.current) {
      rocks.forEach((r, idx) => {
        dummy.position.set(r.pos[0], r.pos[1], r.pos[2]);
        dummy.rotation.set(0, r.rot, 0);
        dummy.scale.set(r.scale[0], r.scale[1], r.scale[2]);
        dummy.updateMatrix();
        rockRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(r.pos[0], r.pos[1] + 0.42 * r.scale[1], r.pos[2]);
        dummy.scale.set(r.scale[0] * 0.88, r.scale[1] * 0.48, r.scale[2] * 0.88);
        dummy.updateMatrix();
        rockSnowRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      finalizeInstancedBounds(rockRef.current);
      finalizeInstancedBounds(rockSnowRef.current);
    }

    if (fencePostRef.current && fenceRailRef.current) {
      fencePosts.forEach((p, idx) => {
        dummy.position.set(p.x, p.y + 0.42, p.z);
        dummy.rotation.set(0, p.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        fencePostRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      finalizeInstancedBounds(fencePostRef.current);

      let rIdx = 0;
      for (let i = 0; i < fencePosts.length - 1; i++) {
        const a = fencePosts[i];
        const b = fencePosts[i + 1];
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        const mz = (a.z + b.z) * 0.5;
        const yaw = Math.atan2(a.z - b.z, b.x - a.x);
        const len = Math.hypot(b.x - a.x, b.z - a.z);
        for (const hOff of [0.34, 0.64]) {
          dummy.position.set(mx, my + hOff, mz);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(len, 1, 1);
          dummy.updateMatrix();
          fenceRailRef.current!.setMatrixAt(rIdx++, dummy.matrix);
        }
      }
      finalizeInstancedBounds(fenceRailRef.current);
    }
  }, [pathStones, rocks, fencePosts]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    iceMat.uniforms.uMoonBoost.value = ambientEventManager.getEventStrength('moonlight');
    if (settings.motionEnabled) {
      iceMat.uniforms.uTime.value = t;
      if (raftGroupRef.current) {
        raftGroupRef.current.position.y = -0.17 + Math.sin(t * 0.65) * 0.011;
        raftGroupRef.current.rotation.z = Math.sin(t * 0.52) * 0.014;
        raftGroupRef.current.rotation.x = Math.cos(t * 0.44) * 0.011;
      }
    }
  });

  const lanternPostY = getTerrainHeight(-4.6, 5.2);

  return (
    <group>
      {/* Snow terrain */}
      <mesh geometry={terrainGeo} receiveShadow>
        <meshLambertMaterial
          map={snowTex.map}
          bumpMap={snowTex.bumpMap}
          bumpScale={0.035}
          vertexColors
        />
      </mesh>

      {/* Frozen pond */}
      <mesh
        position={POND_CENTER}
        rotation={[-Math.PI / 2, 0, 0.12]}
        scale={[4.5, 3.45, 1]}
        material={iceMat}
        receiveShadow
      >
        <circleGeometry args={[1, 40]} />
      </mesh>

      {/* Peaceful Lakeside Fishing Dock + Bench + Resting Rod */}
      <group position={[-5.35, -0.02, 7.65]} rotation={[0, 0.58, 0]}>
        {/* Click/hover collider on dock bench */}
        <mesh
          position={[0, 0.5, 0.45]}
          visible={false}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            if (seatedMode === 'lakeside') return;
            e.stopPropagation();
            if (dockBenchMatRef.current) {
              dockBenchMatRef.current.emissive.set('#ffb85c');
              dockBenchMatRef.current.emissiveIntensity = 0.18;
            }
            document.body.style.cursor = 'pointer';
            setHoverTarget({
              id: 'lakeside-dock',
              title: 'LAKESIDE DOCK',
              subtitle: 'Sit & watch the stars',
            });
          }}
          onPointerOut={() => {
            if (dockBenchMatRef.current) dockBenchMatRef.current.emissiveIntensity = 0;
            document.body.style.cursor = 'auto';
            setHoverTarget(null);
          }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            if (dockBenchMatRef.current) dockBenchMatRef.current.emissiveIntensity = 0;
            document.body.style.cursor = 'auto';
            setSeatedMode('lakeside');
          }}
        >
          <boxGeometry args={[1.6, 1.0, 2.2]} />
          <meshBasicMaterial />
        </mesh>

        <mesh geometry={dockWoodGeo} castShadow receiveShadow>
          <meshLambertMaterial
            ref={dockBenchMatRef}
            map={weatheredPlankTex.map}
            bumpMap={weatheredPlankTex.bumpMap}
            bumpScale={0.04}
            color="#bd9676"
            emissive="#1c120a"
            emissiveIntensity={0.22}
          />
        </mesh>
        <mesh geometry={dockSnowGeo} receiveShadow>
          <meshLambertMaterial color="#e3edf9" />
        </mesh>
        <mesh geometry={dockRopeGeo}>
          <meshLambertMaterial color="#9c835e" />
        </mesh>
        <mesh geometry={dockIronGeo}>
          <meshStandardMaterial color="#1f2329" metalness={0.65} roughness={0.45} />
        </mesh>
        <mesh geometry={dockRodGeo}>
          <meshLambertMaterial color="#7d583a" />
        </mesh>

        {/* Quiet Tethered Timber Raft gently resting in the cove beside the dock */}
        <group ref={raftGroupRef} position={[-1.52, -0.17, -0.62]} rotation={[0, 0.24, 0]}>
          <mesh geometry={raftWoodGeo} castShadow receiveShadow>
            <meshLambertMaterial
              map={weatheredPlankTex.map}
              bumpMap={weatheredPlankTex.bumpMap}
              bumpScale={0.04}
              color="#b58d6d"
              emissive="#1a1109"
              emissiveIntensity={0.2}
            />
          </mesh>
          <mesh geometry={raftRopeGeo}>
            <meshLambertMaterial color="#967c56" />
          </mesh>
          <mesh geometry={raftSnowGeo}>
            <meshLambertMaterial color="#dfeaf8" />
          </mesh>
          <mesh position={[0, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.62, 0.88, 18]} />
            <meshBasicMaterial color="#0b182c" transparent opacity={0.42} depthWrite={false} />
          </mesh>
        </group>

        {/* Mooring rope tying the floating raft to the dock piling */}
        <lineSegments geometry={mooringRopeGeo}>
          <lineBasicMaterial color="#8d744f" transparent opacity={0.85} />
        </lineSegments>

        {/* Fishing line + small dark ice fishing opening */}
        <lineSegments geometry={fishingLineGeo}>
          <lineBasicMaterial color="#cdddf0" transparent opacity={0.45} />
        </lineSegments>
        <mesh position={[0.28, -0.19, -2.14]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.22, 16]} />
          <meshBasicMaterial color="#091526" />
        </mesh>

        {/* Hanging dock lantern glass, halo & warm deck amber glow pool */}
        <mesh position={[-0.44, 0.725, -0.98]}>
          <cylinderGeometry args={[0.055, 0.048, 0.145, 7]} />
          <meshBasicMaterial color="#ffd585" toneMapped={false} />
        </mesh>
        <mesh position={[-0.44, 0.725, -0.98]}>
          <planeGeometry args={[1.3, 1.3]} />
          <meshBasicMaterial
            map={softGlowTex}
            color="#ffac48"
            transparent
            opacity={0.44}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[-0.42, 0.068, -0.82]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.35, 2.35]} />
          <meshBasicMaterial
            map={softGlowTex}
            color="#ff9f3c"
            transparent
            opacity={0.38}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Wooden lantern post near the frozen pond */}
      <group position={[-4.6, lanternPostY, 5.2]}>
        <mesh position={[0, 1.05, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.08, 2.1, 7]} />
          <meshLambertMaterial map={woodTex.map} />
        </mesh>
        <mesh position={[0.22, 1.98, 0]} castShadow>
          <boxGeometry args={[0.52, 0.07, 0.07]} />
          <meshLambertMaterial map={woodTex.map} />
        </mesh>
        <mesh position={[0.42, 1.78, 0]}>
          <cylinderGeometry args={[0.09, 0.07, 0.22, 6]} />
          <meshBasicMaterial color="#ffcf75" toneMapped={false} />
        </mesh>
        {/* Warm radial halo + soft snow pool */}
        <mesh position={[0.42, 1.78, 0]}>
          <planeGeometry args={[1.6, 1.6]} />
          <meshBasicMaterial
            map={softGlowTex}
            color="#ffad4a"
            transparent
            opacity={0.45}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[0.42, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.2, 3.2]} />
          <meshBasicMaterial
            map={softGlowTex}
            color="#ff9f3b"
            transparent
            opacity={0.28}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Foreground split-rail wooden fence */}
      <instancedMesh ref={fencePostRef} args={[undefined, undefined, fencePosts.length]} castShadow>
        <cylinderGeometry args={[0.055, 0.065, 0.9, 7]} />
        <meshLambertMaterial color="#3f2718" />
      </instancedMesh>
      <instancedMesh ref={fenceRailRef} args={[undefined, undefined, (fencePosts.length - 1) * 2]} castShadow>
        <boxGeometry args={[1, 0.06, 0.05]} />
        <meshLambertMaterial color="#4b2f1d" />
      </instancedMesh>

      {/* Instanced stepping stone path */}
      <instancedMesh ref={pathRef} args={[undefined, undefined, pathStones.length]} receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshLambertMaterial map={stoneTex.map} color="#58606d" />
      </instancedMesh>

      {/* Instanced snow-capped boulders */}
      <instancedMesh ref={rockRef} args={[undefined, undefined, rocks.length]} receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshLambertMaterial map={stoneTex.map} color="#4e5561" />
      </instancedMesh>
      <instancedMesh ref={rockSnowRef} args={[undefined, undefined, rocks.length]} receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshLambertMaterial color="#e6effb" />
      </instancedMesh>
    </group>
  );
});
