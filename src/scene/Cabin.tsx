import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { getSoftGlowTexture, getStoneTextures, getWindowGlowTexture, getWoodTextures } from '../three/textures';
import { createEmberParticleMaterial, createFlameMaterial, createSmokeMaterial } from '../three/shaders';
import { finalizeInstancedBounds, mergeStaticGeometries } from '../three/geometry';
import { getTerrainHeight } from '../three/terrain';
import { mulberry32, range } from '../utils/seededRandom';
import { useSetHoverTarget, useWorld } from '../store/worldStore';
import { AdventCalendar3D } from './AdventCalendar3D';

function buildRoofSnowGeo(width: number, length: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(width, 0.16, length, 10, 1, 14);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (y > 0) {
      const nx = x / (width * 0.5);
      const nz = z / (length * 0.5);
      const pillow = (1 - nx * nx * 0.45) * 0.065;
      const drift = Math.sin(x * 1.4 + z * 0.9) * 0.025 + Math.cos(z * 1.8) * 0.015;
      const edgeTaper = Math.max(0, 1 - Math.abs(nz) * 0.35);
      pos.setY(i, y + (pillow + drift) * edgeTaper);
    } else if (Math.abs(x) > width * 0.44) {
      const lip = Math.sin(z * 2.2) * 0.035;
      pos.setY(i, y - Math.max(0, lip));
    }
  }
  geo.computeVertexNormals();
  return geo;
}

interface WindowDef {
  pos: [number, number, number];
  rotY: number;
  w: number;
  h: number;
}

const CABIN_WINDOWS: WindowDef[] = [
  { pos: [1.72, 1.65, 2.23], rotY: 0, w: 1.05, h: 1.0 },
  { pos: [-1.72, 1.65, 2.23], rotY: 0, w: 0.72, h: 0.75 },
  { pos: [0, 3.62, 2.26], rotY: 0, w: 0.68, h: 0.68 },
  { pos: [2.83, 1.65, 0], rotY: Math.PI / 2, w: 1.2, h: 1.0 },
  { pos: [-2.83, 1.65, 0.6], rotY: -Math.PI / 2, w: 1.05, h: 0.95 },
];

export const Cabin: React.FC = memo(() => {
  const {
    requestSceneTransition,
    cabinTransition,
    seatedMode,
    setSeatedMode,
    activePanel,
    setActivePanel,
    settings,
    fireIntensity,
    fireFuel,
    restockTrigger,
    restockFire,
  } = useWorld();
  const setHoverTarget = useSetHoverTarget();

  const doorMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const lockedDoorMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const fireStoneMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const woodpileMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const benchMatRef = useRef<THREE.MeshLambertMaterial>(null);

  const cornerLogsRef = useRef<THREE.InstancedMesh>(null);
  const pillarsRef = useRef<THREE.InstancedMesh>(null);
  const railingsRef = useRef<THREE.InstancedMesh>(null);
  const shuttersRef = useRef<THREE.InstancedMesh>(null);
  const porchBulbsRef = useRef<THREE.InstancedMesh>(null);
  const iciclesRef = useRef<THREE.InstancedMesh>(null);
  const firewoodRef = useRef<THREE.InstancedMesh>(null);
  const firepitStonesRef = useRef<THREE.InstancedMesh>(null);

  // Batched window trims (frames, mullions, snow sills => 3 InstancedMeshes instead of 20 static meshes)
  const winFramesRef = useRef<THREE.InstancedMesh>(null);
  const winMullionsRef = useRef<THREE.InstancedMesh>(null);
  const winSillsRef = useRef<THREE.InstancedMesh>(null);

  // Outdoor campfire woodpile + animated flying log
  const pileLogsRef = useRef<THREE.InstancedMesh>(null);
  const pileEndsRef = useRef<THREE.InstancedMesh>(null);
  const flyingLogRef = useRef<THREE.Mesh>(null);
  const flyingProgressRef = useRef<number>(-1);
  const flareRef = useRef<number>(0);
  const fireGlowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const woodTex = useMemo(() => getWoodTextures(), []);
  const stoneTex = useMemo(() => getStoneTextures(), []);
  const winGlowTex = useMemo(() => getWindowGlowTexture(), []);
  const softGlowTex = useMemo(() => getSoftGlowTexture(), []);
  const smokeMat = useMemo(() => createSmokeMaterial(), []);
  const flameMat = useMemo(() => createFlameMaterial(), []);
  const emberMat = useMemo(() => createEmberParticleMaterial(), []);

  const windowGlassMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: winGlowTex,
        emissive: '#ffae4a',
        emissiveMap: winGlowTex,
        emissiveIntensity: 1.85,
        toneMapped: false,
      }),
    [winGlowTex],
  );

  const smokeGeo = useMemo(() => {
    const count = 22;
    const rng = mulberry32(7731);
    const positions = new Float32Array(count * 3);
    const offsets = new Float32Array(count);
    const scales = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = range(rng, -0.14, 0.14);
      positions[i * 3 + 1] = 0;
      positions[i * 3 + 2] = range(rng, -0.14, 0.14);
      offsets[i] = i / count;
      scales[i] = range(rng, 0.85, 1.45);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('aOffset', new THREE.BufferAttribute(offsets, 1));
    g.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    return g;
  }, []);

  const fireEmberGeo = useMemo(() => {
    const count = 26;
    const rng = mulberry32(6123);
    const pos = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = range(rng, -0.26, 0.26);
      pos[i * 3 + 1] = 0.08;
      pos[i * 3 + 2] = range(rng, -0.26, 0.26);
      phases[i] = range(rng, 0, 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return g;
  }, []);

  const gableGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-2.9, 0);
    shape.lineTo(2.9, 0);
    shape.lineTo(0, 2.05);
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 4.5, bevelEnabled: false });
  }, []);

  const roofSnowGeo = useMemo(() => buildRoofSnowGeo(4.26, 5.28), []);
  const porchSnowGeo = useMemo(() => buildRoofSnowGeo(5.76, 2.16), []);

  // Merged rustic hardware, timber trim, canopy overhang, and stone steps for the rear Christmas Eve door
  const { rearDoorFrameGeo, rearDoorPanelGeo, rearDoorHardwareGeo, rearCanopySnowGeo, rearStepsGeo } =
    useMemo(() => {
      const fTop = new THREE.BoxGeometry(1.24, 0.14, 0.16);
      fTop.translate(0, 0.96, 0.04);
      const fLeft = new THREE.BoxGeometry(0.13, 1.96, 0.16);
      fLeft.translate(-0.555, 0, 0.04);
      const fRight = new THREE.BoxGeometry(0.13, 1.96, 0.16);
      fRight.translate(0.555, 0, 0.04);
      const sill = new THREE.BoxGeometry(1.36, 0.1, 0.28);
      sill.translate(0, -0.96, 0.08);
      // Small pitched timber door canopy overhang + lantern bracket
      const canopy = new THREE.BoxGeometry(1.66, 0.08, 0.72);
      canopy.rotateX(0.24);
      canopy.translate(0, 1.12, 0.34);
      const bracketV = new THREE.BoxGeometry(0.06, 0.24, 0.06);
      bracketV.translate(0.8, 0.46, 0.14);
      const bracketH = new THREE.BoxGeometry(0.06, 0.06, 0.22);
      bracketH.translate(0.8, 0.56, 0.24);
      const frameMerged = mergeStaticGeometries([fTop, fLeft, fRight, sill, canopy, bracketV, bracketH]);
      [fTop, fLeft, fRight, sill, canopy, bracketV, bracketH].forEach((p) => p.dispose());

      // Recessed wood panel battens on door face
      const pTop = new THREE.BoxGeometry(0.76, 0.62, 0.03);
      pTop.translate(0, 0.42, 0.1);
      const pBot = new THREE.BoxGeometry(0.76, 0.68, 0.03);
      pBot.translate(0, -0.38, 0.1);
      const panelMerged = mergeStaticGeometries([pTop, pBot]);
      [pTop, pBot].forEach((p) => p.dispose());

      const strap1 = new THREE.BoxGeometry(0.68, 0.07, 0.03);
      strap1.translate(-0.14, 0.5, 0.125);
      const strap2 = new THREE.BoxGeometry(0.68, 0.07, 0.03);
      strap2.translate(-0.14, -0.45, 0.125);
      const lockPlate = new THREE.BoxGeometry(0.12, 0.24, 0.032);
      lockPlate.translate(0.32, -0.02, 0.128);
      const ring = new THREE.TorusGeometry(0.048, 0.013, 6, 12);
      ring.translate(0.32, -0.1, 0.15);
      const lanternCap = new THREE.ConeGeometry(0.12, 0.08, 6);
      lanternCap.translate(0.8, 0.49, 0.3);
      const lanternBase = new THREE.CylinderGeometry(0.08, 0.09, 0.04, 6);
      lanternBase.translate(0.8, 0.3, 0.3);
      const hwMerged = mergeStaticGeometries([strap1, strap2, lockPlate, ring, lanternCap, lanternBase]);
      [strap1, strap2, lockPlate, ring, lanternCap, lanternBase].forEach((p) => p.dispose());

      const canopySnow = new THREE.BoxGeometry(1.72, 0.07, 0.76);
      canopySnow.rotateX(0.24);
      canopySnow.translate(0, 1.18, 0.34);
      const canopySnowMerged = mergeStaticGeometries([canopySnow]);
      canopySnow.dispose();

      const step1 = new THREE.BoxGeometry(1.54, 0.16, 0.38);
      step1.translate(0, -1.06, 0.3);
      const step2 = new THREE.BoxGeometry(1.66, 0.16, 0.38);
      step2.translate(0, -1.23, 0.64);
      const stepsMerged = mergeStaticGeometries([step1, step2]);
      [step1, step2].forEach((p) => p.dispose());

      return {
        rearDoorFrameGeo: frameMerged,
        rearDoorPanelGeo: panelMerged,
        rearDoorHardwareGeo: hwMerged,
        rearCanopySnowGeo: canopySnowMerged,
        rearStepsGeo: stepsMerged,
      };
    }, []);

  // Natural varied woodpile beside the outdoor campfire
  const woodpileLogs = useMemo(() => {
    const rng = mulberry32(90210);
    const logs: { pos: [number, number, number]; rot: [number, number, number]; r: number; len: number }[] = [];
    // Bottom layer (5 logs), middle layer (4 logs), top layer (3 logs) with organic offsets
    const layers = [
      { count: 5, y: 0.065, spread: 0.56 },
      { count: 4, y: 0.175, spread: 0.42 },
      { count: 3, y: 0.28, spread: 0.28 },
    ];
    for (const layer of layers) {
      for (let i = 0; i < layer.count; i++) {
        const t = layer.count === 1 ? 0 : i / (layer.count - 1) - 0.5;
        const r = range(rng, 0.052, 0.072);
        const len = range(rng, 0.5, 0.72);
        logs.push({
          pos: [
            t * layer.spread + range(rng, -0.025, 0.025),
            layer.y + range(rng, -0.01, 0.012),
            range(rng, -0.04, 0.04),
          ],
          rot: [Math.PI / 2 + range(rng, -0.05, 0.05), range(rng, -0.1, 0.1), range(rng, -0.14, 0.14)],
          r,
          len,
        });
      }
    }
    return logs;
  }, []);

  useEffect(() => {
    return () => {
      smokeGeo.dispose();
      fireEmberGeo.dispose();
      gableGeo.dispose();
      roofSnowGeo.dispose();
      porchSnowGeo.dispose();
      rearDoorFrameGeo.dispose();
      rearDoorPanelGeo.dispose();
      rearDoorHardwareGeo.dispose();
      rearCanopySnowGeo.dispose();
      rearStepsGeo.dispose();
      smokeMat.dispose();
      flameMat.dispose();
      emberMat.dispose();
      windowGlassMat.dispose();
    };
  }, [
    smokeGeo,
    fireEmberGeo,
    gableGeo,
    roofSnowGeo,
    porchSnowGeo,
    rearDoorFrameGeo,
    rearDoorPanelGeo,
    rearDoorHardwareGeo,
    rearCanopySnowGeo,
    rearStepsGeo,
    smokeMat,
    flameMat,
    emberMat,
    windowGlassMat,
  ]);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (cornerLogsRef.current) {
      let idx = 0;
      const corners = [
        [-2.82, 2.22],
        [2.82, 2.22],
        [-2.82, -2.22],
        [2.82, -2.22],
      ];
      for (const [cx, cz] of corners) {
        for (let row = 0; row < 11; row++) {
          const y = 0.48 + row * 0.235;
          const xSide = cx < 0 ? -0.06 : 0.06;
          const zSide = cz < 0 ? -0.06 : 0.06;
          if (row % 2 === 0) {
            dummy.position.set(cx + xSide, y, cz);
            dummy.rotation.set(0, 0, Math.PI / 2);
          } else {
            dummy.position.set(cx, y, cz + zSide);
            dummy.rotation.set(Math.PI / 2, 0, 0);
          }
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          cornerLogsRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
      finalizeInstancedBounds(cornerLogsRef.current);
    }

    if (pillarsRef.current) {
      [-2.45, -1.05, 1.05, 2.45].forEach((px, idx) => {
        dummy.position.set(px, 1.45, 1.65);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pillarsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      finalizeInstancedBounds(pillarsRef.current);
    }

    if (railingsRef.current) {
      [-1.75, 1.75].forEach((rx, idx) => {
        dummy.position.set(rx, 0.92, 1.65);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        railingsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      finalizeInstancedBounds(railingsRef.current);
    }

    if (shuttersRef.current) {
      const shutterPos: [number, number, number, number][] = [
        [1.72 - 0.66, 1.65, 2.23, 1.0],
        [1.72 + 0.66, 1.65, 2.23, 1.0],
        [-1.72 - 0.48, 1.65, 2.23, 0.75],
        [-1.72 + 0.48, 1.65, 2.23, 0.75],
      ];
      shutterPos.forEach(([sx, sy, sz, hScale], idx) => {
        dummy.position.set(sx, sy, sz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, hScale, 1);
        dummy.updateMatrix();
        shuttersRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      finalizeInstancedBounds(shuttersRef.current);
    }

    if (porchBulbsRef.current) {
      for (let i = 0; i < 13; i++) {
        dummy.position.set(-2.35 + (i / 12) * 4.7, 2.34, 1.76);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        porchBulbsRef.current.setMatrixAt(i, dummy.matrix);
      }
      finalizeInstancedBounds(porchBulbsRef.current);
    }

    if (iciclesRef.current) {
      const rng = mulberry32(5512);
      for (let i = 0; i < 16; i++) {
        const len = range(rng, 0.14, 0.34);
        dummy.position.set(-2.6 + (i / 15) * 5.2, 2.36 - len * 0.5, 1.94);
        dummy.rotation.set(Math.PI, 0, 0);
        dummy.scale.set(1, len, 1);
        dummy.updateMatrix();
        iciclesRef.current.setMatrixAt(i, dummy.matrix);
      }
      finalizeInstancedBounds(iciclesRef.current);
    }

    if (firewoodRef.current) {
      let idx = 0;
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          dummy.position.set(1.8 + col * 0.15, 0.52 + row * 0.13, 0.55);
          dummy.rotation.set(Math.PI / 2, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          firewoodRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
      finalizeInstancedBounds(firewoodRef.current);
    }

    if (firepitStonesRef.current) {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * 0.56, 0.12, Math.sin(a) * 0.56);
        dummy.rotation.set(0, a, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        firepitStonesRef.current.setMatrixAt(i, dummy.matrix);
      }
      finalizeInstancedBounds(firepitStonesRef.current);
    }

    // Batch window frames, mullions (2 per window), and snow sills
    if (winFramesRef.current && winMullionsRef.current && winSillsRef.current) {
      const parent = new THREE.Object3D();
      const child = new THREE.Object3D();
      parent.add(child);

      CABIN_WINDOWS.forEach((win, i) => {
        parent.position.set(win.pos[0], win.pos[1], win.pos[2]);
        parent.rotation.set(0, win.rotY, 0);

        // Frame
        child.position.set(0, 0, 0);
        child.scale.set(win.w + 0.14, win.h + 0.14, 0.08);
        parent.updateMatrixWorld(true);
        winFramesRef.current!.setMatrixAt(i, child.matrixWorld);

        // Vertical mullion
        child.position.set(0, 0, 0.055);
        child.scale.set(0.045, win.h, 0.03);
        parent.updateMatrixWorld(true);
        winMullionsRef.current!.setMatrixAt(i * 2, child.matrixWorld);

        // Horizontal mullion
        child.position.set(0, 0, 0.055);
        child.scale.set(win.w, 0.045, 0.03);
        parent.updateMatrixWorld(true);
        winMullionsRef.current!.setMatrixAt(i * 2 + 1, child.matrixWorld);

        // Snow sill
        child.position.set(0, -win.h * 0.5 - 0.05, 0.09);
        child.scale.set(win.w + 0.2, 0.08, 0.16);
        parent.updateMatrixWorld(true);
        winSillsRef.current!.setMatrixAt(i, child.matrixWorld);
      });

      finalizeInstancedBounds(winFramesRef.current);
      finalizeInstancedBounds(winMullionsRef.current);
      finalizeInstancedBounds(winSillsRef.current);
    }

    // Outdoor campfire woodpile + pale cut end-grain caps
    if (pileLogsRef.current && pileEndsRef.current) {
      const parent = new THREE.Object3D();
      const endChild = new THREE.Object3D();
      parent.add(endChild);

      woodpileLogs.forEach((log, i) => {
        parent.position.set(log.pos[0], log.pos[1], log.pos[2]);
        parent.rotation.set(log.rot[0], log.rot[1], log.rot[2]);
        parent.scale.set(log.r, log.len, log.r);
        parent.updateMatrixWorld(true);
        pileLogsRef.current!.setMatrixAt(i, parent.matrixWorld);

        // Cut wood ends at +Y and -Y of the cylinder (oriented along Z in world space)
        endChild.position.set(0, 0.502, 0);
        endChild.rotation.set(0, 0, 0);
        endChild.scale.set(0.84, 0.02, 0.84);
        parent.updateMatrixWorld(true);
        pileEndsRef.current!.setMatrixAt(i * 2, endChild.matrixWorld);

        endChild.position.set(0, -0.502, 0);
        parent.updateMatrixWorld(true);
        pileEndsRef.current!.setMatrixAt(i * 2 + 1, endChild.matrixWorld);
      });

      finalizeInstancedBounds(pileLogsRef.current);
      finalizeInstancedBounds(pileEndsRef.current);
    }
  }, [woodpileLogs]);

  // Trigger flying log animation + brief ember flare when user restocks fire
  const prevRestockRef = useRef(restockTrigger);
  useEffect(() => {
    if (restockTrigger !== prevRestockRef.current) {
      prevRestockRef.current = restockTrigger;
      flyingProgressRef.current = 0;
      flareRef.current = 0.55;
    }
  }, [restockTrigger]);

  const cabinY = getTerrainHeight(0, -1);
  const firepitX = 2.5;
  const firepitZ = 6.0;
  const firepitY = getTerrainHeight(firepitX, firepitZ);

  const pileX = 1.18;
  const pileZ = 6.45;
  const pileY = getTerrainHeight(pileX, pileZ);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.08);
    const t = clock.getElapsedTime();

    if (flareRef.current > 0) {
      flareRef.current = Math.max(0, flareRef.current - dt * 0.16);
    }

    if (settings.motionEnabled) {
      smokeMat.uniforms.uTime.value = t;
      flameMat.uniforms.uTime.value = t;
      emberMat.uniforms.uTime.value = t;
      const windX =
        settings.windMode === 'breeze-left'
          ? -0.75
          : settings.windMode === 'strong-left'
            ? -1.6
            : settings.windMode === 'breeze-right'
              ? 0.75
              : settings.windMode === 'strong-right'
                ? 1.6
                : settings.windMode === 'changing'
                  ? Math.sin(t * 0.25) * 1.15
                  : 0.0;
      smokeMat.uniforms.uWindX.value = THREE.MathUtils.lerp(
        smokeMat.uniforms.uWindX.value,
        windX,
        1 - Math.exp(-2.2 * dt),
      );
      windowGlassMat.emissiveIntensity =
        1.78 + Math.sin(t * 2.2) * 0.08 + Math.sin(t * 5.9) * 0.04;
    }

    const baseIntensity =
      fireIntensity === 'roaring' ? 1.25 : fireIntensity === 'cozy' ? 0.98 : 0.56;
    const fuelMul = 0.65 + fireFuel * 0.55 + flareRef.current;
    flameMat.uniforms.uIntensity.value = baseIntensity * fuelMul;
    const seatSparkBoost = seatedMode === 'firepit' ? 0.28 : 0;
    emberMat.uniforms.uSpeed.value = settings.motionEnabled
      ? 0.75 + fireFuel * 0.5 + flareRef.current + seatSparkBoost
      : 0;

    if (fireGlowMatRef.current) {
      fireGlowMatRef.current.opacity = Math.min(0.55, 0.26 * fuelMul);
    }

    // Parabolic flying log toss from woodpile to firepit
    if (flyingLogRef.current) {
      if (flyingProgressRef.current >= 0) {
        flyingProgressRef.current += dt * 1.65;
        const p = Math.min(1, flyingProgressRef.current);
        const lx = THREE.MathUtils.lerp(pileX, firepitX, p);
        const lz = THREE.MathUtils.lerp(pileZ, firepitZ, p);
        const ly = THREE.MathUtils.lerp(pileY + 0.25, firepitY + 0.18, p) + Math.sin(p * Math.PI) * 0.72;
        flyingLogRef.current.visible = true;
        flyingLogRef.current.position.set(lx, ly, lz);
        flyingLogRef.current.rotation.set(p * 3.2, p * 2.1, Math.PI / 2);
        flyingLogRef.current.scale.setScalar(1 - p * 0.22);
        if (p >= 1) {
          flyingProgressRef.current = -1;
          flyingLogRef.current.visible = false;
        }
      } else {
        flyingLogRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      <group position={[0, cabinY, -1]}>
        {/* Stone foundation */}
        <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.9, 0.4, 4.7]} />
          <meshLambertMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.04} color="#747c8a" />
        </mesh>

        {/* Main log cabin walls */}
        <mesh position={[0, 1.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[5.6, 2.65, 4.4]} />
          <meshLambertMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.055} />
        </mesh>

        {/* Instanced protruding crossed Scandinavian corner logs */}
        <instancedMesh ref={cornerLogsRef} args={[undefined, undefined, 44]} castShadow>
          <cylinderGeometry args={[0.115, 0.115, 0.42, 8]} />
          <meshLambertMaterial color="#3c2415" />
        </instancedMesh>

        {/* Gable attic extrusion */}
        <mesh position={[0, 2.96, -2.25]} geometry={gableGeo} castShadow receiveShadow>
          <meshLambertMaterial map={woodTex.map} bumpMap={woodTex.bumpMap} bumpScale={0.04} />
        </mesh>

        {/* Pitched roof slopes + sculpted pillowed snow blanket */}
        <group position={[-1.68, 4.02, 0]} rotation={[0, 0, 0.61]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[4.15, 0.16, 5.2]} />
            <meshLambertMaterial color="#2a1a10" />
          </mesh>
          <mesh position={[0, 0.14, 0]} geometry={roofSnowGeo} receiveShadow>
            <meshLambertMaterial color="#e8f1fc" />
          </mesh>
        </group>
        <group position={[1.68, 4.02, 0]} rotation={[0, 0, -0.61]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[4.15, 0.16, 5.2]} />
            <meshLambertMaterial color="#2a1a10" />
          </mesh>
          <mesh position={[0, 0.14, 0]} geometry={roofSnowGeo} receiveShadow>
            <meshLambertMaterial color="#e8f1fc" />
          </mesh>
        </group>

        {/* Stone chimney */}
        <group position={[-2.05, 3.3, -0.6]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.78, 3.7, 0.78]} />
            <meshLambertMaterial map={stoneTex.map} bumpMap={stoneTex.bumpMap} bumpScale={0.05} color="#7e8795" />
          </mesh>
          <mesh position={[0, 1.9, 0]}>
            <boxGeometry args={[0.92, 0.14, 0.92]} />
            <meshLambertMaterial color="#3c424d" />
          </mesh>
          <mesh position={[0, 1.98, 0]}>
            <boxGeometry args={[0.88, 0.08, 0.88]} />
            <meshLambertMaterial color="#e8f1fc" />
          </mesh>
          <points position={[0, 2.05, 0]} geometry={smokeGeo} material={smokeMat} frustumCulled={false} />
        </group>

        {/* Warm window light spill pools on surrounding snow */}
        <mesh position={[2.2, 0.04, 4.1]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.4, 3.4]} />
          <meshBasicMaterial
            map={softGlowTex}
            color="#ff9e3f"
            transparent
            opacity={0.28}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[3.9, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.4, 3.8]} />
          <meshBasicMaterial
            map={softGlowTex}
            color="#ff9e3f"
            transparent
            opacity={0.24}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        {/* FRONT PORCH */}
        <group position={[0, 0, 2.2]}>
          <mesh position={[0, 0.28, 0.85]} castShadow receiveShadow>
            <boxGeometry args={[5.4, 0.16, 1.85]} />
            <meshLambertMaterial map={woodTex.map} />
          </mesh>
          <mesh position={[0, 0.17, 1.92]} receiveShadow>
            <boxGeometry args={[1.65, 0.12, 0.42]} />
            <meshLambertMaterial color="#4a301e" />
          </mesh>
          <mesh position={[0, 0.24, 1.92]}>
            <boxGeometry args={[1.6, 0.04, 0.36]} />
            <meshLambertMaterial color="#e5eef9" />
          </mesh>
          <mesh position={[0, 0.06, 2.3]} receiveShadow>
            <boxGeometry args={[1.75, 0.1, 0.42]} />
            <meshLambertMaterial color="#4a301e" />
          </mesh>

          <group position={[0, 2.66, 0.92]} rotation={[0.25, 0, 0]}>
            <mesh castShadow receiveShadow>
              <boxGeometry args={[5.7, 0.12, 2.1]} />
              <meshLambertMaterial color="#2a1a10" />
            </mesh>
            <mesh position={[0, 0.11, 0]} geometry={porchSnowGeo}>
              <meshLambertMaterial color="#e9f2fc" />
            </mesh>
          </group>

          <instancedMesh ref={pillarsRef} args={[undefined, undefined, 4]}>
            <cylinderGeometry args={[0.07, 0.085, 2.25, 7]} />
            <meshLambertMaterial color="#3c2516" />
          </instancedMesh>
          <instancedMesh ref={railingsRef} args={[undefined, undefined, 2]}>
            <boxGeometry args={[1.38, 0.08, 0.08]} />
            <meshLambertMaterial color="#472c1b" />
          </instancedMesh>

          <mesh position={[0, 2.42, 1.72]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.075, 0.075, 5.1, 7]} />
            <meshLambertMaterial color="#1b3f2b" />
          </mesh>
          <instancedMesh ref={porchBulbsRef} args={[undefined, undefined, 13]}>
            <sphereGeometry args={[0.036, 6, 6]} />
            <meshBasicMaterial color="#ffe2a6" toneMapped={false} />
          </instancedMesh>

          <instancedMesh ref={iciclesRef} args={[undefined, undefined, 16]}>
            <coneGeometry args={[0.025, 1, 5]} />
            <meshLambertMaterial color="#cfe5ff" />
          </instancedMesh>

          {[-1.08, 1.08].map((lx, idx) => (
            <group key={`lantern-${idx}`} position={[lx, 2.15, 1.7]}>
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[0.01, 0.01, 0.25, 5]} />
                <meshLambertMaterial color="#1d1d22" />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.09, 0.07, 0.22, 6]} />
                <meshBasicMaterial color="#ffd98a" toneMapped={false} />
              </mesh>
              <mesh position={[0, 0, 0.04]}>
                <planeGeometry args={[1.25, 1.25]} />
                <meshBasicMaterial
                  map={softGlowTex}
                  color="#ffac48"
                  transparent
                  opacity={0.42}
                  depthWrite={false}
                  blending={THREE.AdditiveBlending}
                />
              </mesh>
            </group>
          ))}

          <instancedMesh ref={firewoodRef} args={[undefined, undefined, 9]}>
            <cylinderGeometry args={[0.06, 0.06, 0.42, 6]} />
            <meshLambertMaterial color="#4e301d" />
          </instancedMesh>

          <AdventCalendar3D position={[-1.65, 1.55, 0.05]} scale={0.92} />
        </group>

        {/* INTERACTIVE CABIN FRONT DOOR + WREATH */}
        <group position={[0, 1.38, 2.22]}>
          <mesh
            position={[0, 0, 0.06]}
            visible={false}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              if (cabinTransition !== 'idle') return;
              e.stopPropagation();
              if (doorMatRef.current) {
                doorMatRef.current.emissive.set('#ffaa4a');
                doorMatRef.current.emissiveIntensity = 0.24;
              }
              document.body.style.cursor = 'pointer';
              setHoverTarget({ id: 'cabin-door', title: 'CABIN DOOR', subtitle: 'Enter cabin' });
            }}
            onPointerOut={() => {
              if (doorMatRef.current) doorMatRef.current.emissiveIntensity = 0;
              document.body.style.cursor = 'auto';
              setHoverTarget(null);
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              requestSceneTransition('interior');
            }}
          >
            <boxGeometry args={[1.25, 2.15, 0.35]} />
            <meshBasicMaterial />
          </mesh>

          <mesh>
            <boxGeometry args={[1.18, 2.08, 0.1]} />
            <meshLambertMaterial color="#2b190f" />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[1.0, 1.94, 0.08]} />
            <meshLambertMaterial ref={doorMatRef} color="#5c351e" />
          </mesh>
          <mesh position={[0, 0.42, 0.08]} material={windowGlassMat}>
            <planeGeometry args={[0.52, 0.56]} />
          </mesh>
          <mesh position={[0.36, -0.05, 0.1]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshStandardMaterial color="#e0b254" metalness={0.85} roughness={0.22} />
          </mesh>
          <group position={[0, 0.42, 0.11]}>
            <mesh>
              <torusGeometry args={[0.24, 0.065, 7, 16]} />
              <meshLambertMaterial color="#1b462e" />
            </mesh>
            <mesh position={[0, -0.23, 0.04]}>
              <boxGeometry args={[0.16, 0.1, 0.04]} />
              <meshLambertMaterial color="#9e2226" />
            </mesh>
          </group>
        </group>

        {/* BACK OF CABIN — PHYSICAL CHRISTMAS EVE LOCKED DOOR */}
        <group position={[0, 1.38, -2.28]} rotation={[0, Math.PI, 0]}>
          <mesh
            position={[0, 0, 0.22]}
            visible={false}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              if (lockedDoorMatRef.current) {
                lockedDoorMatRef.current.emissive.set('#ffc168');
                lockedDoorMatRef.current.emissiveIntensity = 0.26;
              }
              document.body.style.cursor = 'pointer';
              setHoverTarget({
                id: 'christmas-eve-door',
                title: 'THE CHRISTMAS EVE DOOR',
                subtitle: 'Interact',
              });
            }}
            onPointerOut={() => {
              if (lockedDoorMatRef.current) lockedDoorMatRef.current.emissiveIntensity = 0;
              document.body.style.cursor = 'auto';
              setHoverTarget(null);
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              if (activePanel !== 'lockedDoor') {
                setActivePanel('lockedDoor');
              }
            }}
          >
            <boxGeometry args={[1.65, 2.3, 0.6]} />
            <meshBasicMaterial />
          </mesh>

          <mesh geometry={rearDoorFrameGeo} castShadow receiveShadow>
            <meshLambertMaterial color="#2c1a0e" />
          </mesh>
          <mesh position={[0, 0, 0.06]} castShadow receiveShadow>
            <boxGeometry args={[1.0, 1.88, 0.08]} />
            <meshLambertMaterial ref={lockedDoorMatRef} map={woodTex.map} color="#6b3e24" />
          </mesh>
          <mesh geometry={rearDoorPanelGeo}>
            <meshLambertMaterial color="#4f2c18" />
          </mesh>
          <mesh geometry={rearDoorHardwareGeo}>
            <meshStandardMaterial color="#252830" metalness={0.78} roughness={0.35} />
          </mesh>
          <mesh geometry={rearCanopySnowGeo} receiveShadow>
            <meshLambertMaterial color="#e8f1fc" />
          </mesh>
          <mesh geometry={rearStepsGeo} receiveShadow>
            <meshLambertMaterial map={stoneTex.map} color="#666e7b" />
          </mesh>

          {/* Warm wrought-iron wall lantern beside rear door */}
          <mesh position={[0.8, 0.39, 0.3]}>
            <cylinderGeometry args={[0.065, 0.055, 0.16, 6]} />
            <meshBasicMaterial color="#ffd98a" toneMapped={false} />
          </mesh>
          <mesh position={[0.8, 0.39, 0.36]}>
            <planeGeometry args={[1.15, 1.15]} />
            <meshBasicMaterial
              map={softGlowTex}
              color="#ffac48"
              transparent
              opacity={0.44}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
          <pointLight
            position={[0.78, 0.42, 0.55]}
            color="#ffba66"
            intensity={2.8}
            distance={7.5}
            decay={1.8}
          />

          {/* Subtle mysterious warm light seeping from keyhole & bottom threshold crack */}
          <mesh position={[0.32, -0.02, 0.148]}>
            <planeGeometry args={[0.024, 0.068]} />
            <meshBasicMaterial color="#ffe49e" toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.9, 0.145]}>
            <planeGeometry args={[0.92, 0.036]} />
            <meshBasicMaterial color="#ffd585" toneMapped={false} />
          </mesh>
          <mesh position={[0, -1.28, 0.65]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[2.3, 1.6]} />
            <meshBasicMaterial
              map={softGlowTex}
              color="#ffae4a"
              transparent
              opacity={0.34}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
            />
          </mesh>
        </group>

        {/* Instanced shutters + batched window frames/mullions/sills */}
        <instancedMesh ref={shuttersRef} args={[undefined, undefined, 4]}>
          <boxGeometry args={[0.18, 1.0, 0.06]} />
          <meshLambertMaterial color="#6e2224" />
        </instancedMesh>
        <instancedMesh ref={winFramesRef} args={[undefined, undefined, CABIN_WINDOWS.length]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshLambertMaterial color="#2c1a0f" />
        </instancedMesh>
        <instancedMesh ref={winMullionsRef} args={[undefined, undefined, CABIN_WINDOWS.length * 2]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshLambertMaterial color="#2a190e" />
        </instancedMesh>
        <instancedMesh ref={winSillsRef} args={[undefined, undefined, CABIN_WINDOWS.length]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshLambertMaterial color="#e7f0fc" />
        </instancedMesh>

        {/* Window glass planes */}
        {CABIN_WINDOWS.map((win, idx) => (
          <mesh
            key={`win-glass-${idx}`}
            position={[
              win.pos[0] + Math.sin(win.rotY) * 0.045,
              win.pos[1],
              win.pos[2] + Math.cos(win.rotY) * 0.045,
            ]}
            rotation={[0, win.rotY, 0]}
            material={windowGlassMat}
          >
            <planeGeometry args={[win.w, win.h]} />
          </mesh>
        ))}
      </group>

      {/* INTERACTIVE OUTDOOR HEARTH FIREPIT */}
      <group position={[firepitX, firepitY, firepitZ]}>
        <mesh
          position={[0, 0.4, 0]}
          visible={false}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            if (fireStoneMatRef.current) {
              fireStoneMatRef.current.emissive.set('#ff8b38');
              fireStoneMatRef.current.emissiveIntensity = 0.35;
            }
            document.body.style.cursor = 'pointer';
            setHoverTarget({ id: 'fireplace', title: 'FIREPLACE', subtitle: 'Warm up' });
          }}
          onPointerOut={() => {
            if (fireStoneMatRef.current) fireStoneMatRef.current.emissiveIntensity = 0;
            document.body.style.cursor = 'auto';
            setHoverTarget(null);
          }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            setActivePanel('fireplace');
          }}
        >
          <cylinderGeometry args={[0.85, 0.85, 1.1, 8]} />
          <meshBasicMaterial />
        </mesh>

        <instancedMesh ref={firepitStonesRef} args={[undefined, undefined, 10]} castShadow>
          <dodecahedronGeometry args={[0.17, 0]} />
          <meshLambertMaterial ref={fireStoneMatRef} map={stoneTex.map} color="#5e6573" />
        </instancedMesh>

        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.45, 14]} />
          <meshBasicMaterial color="#ff5514" toneMapped={false} />
        </mesh>

        {/* Warm firepit snow glow pool */}
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.8, 3.8]} />
          <meshBasicMaterial
            ref={fireGlowMatRef}
            map={softGlowTex}
            color="#ff7e28"
            transparent
            opacity={0.34}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>

        <mesh position={[0, 0.14, 0]} rotation={[0.2, 0.5, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.07, 0.72, 7]} />
          <meshLambertMaterial map={woodTex.map} color="#4d2c19" />
        </mesh>
        <mesh position={[0, 0.15, 0]} rotation={[-0.2, -0.7, Math.PI / 2]}>
          <cylinderGeometry args={[0.055, 0.065, 0.68, 7]} />
          <meshLambertMaterial map={woodTex.map} color="#3a2011" />
        </mesh>

        {/* 3 layered animated flame planes */}
        <mesh position={[0, 0.48, 0]} material={flameMat}>
          <planeGeometry args={[0.78, 0.92]} />
        </mesh>
        <mesh position={[0, 0.48, 0]} rotation={[0, Math.PI / 3, 0]} material={flameMat}>
          <planeGeometry args={[0.75, 0.88]} />
        </mesh>
        <mesh position={[0, 0.46, 0]} rotation={[0, (2 * Math.PI) / 3, 0]} material={flameMat}>
          <planeGeometry args={[0.72, 0.84]} />
        </mesh>

        {/* Rising GPU embers above campfire */}
        <points position={[0, 0.12, 0]} geometry={fireEmberGeo} material={emberMat} frustumCulled={false} />

        {/* Cozy interactive log bench by the campfire */}
        <group position={[0.95, 0.18, 0.65]} rotation={[0, -0.75, 0]}>
          <mesh
            position={[0, 0.14, 0]}
            visible={false}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              if (benchMatRef.current) {
                benchMatRef.current.emissive.set('#ffbe6b');
                benchMatRef.current.emissiveIntensity = 0.24;
              }
              document.body.style.cursor = 'pointer';
              setHoverTarget({
                id: 'firepit-bench',
                title: 'FIREPIT BENCH',
                subtitle: seatedMode === 'firepit' ? 'Stand up' : 'Sit by the fire',
              });
            }}
            onPointerOut={() => {
              if (benchMatRef.current) benchMatRef.current.emissiveIntensity = 0;
              document.body.style.cursor = 'auto';
              setHoverTarget(null);
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              setSeatedMode(seatedMode === 'firepit' ? 'none' : 'firepit');
            }}
          >
            <boxGeometry args={[1.65, 0.72, 0.85]} />
            <meshBasicMaterial />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.16, 0.17, 1.35, 8]} />
            <meshLambertMaterial ref={benchMatRef} map={woodTex.map} />
          </mesh>
          <mesh position={[0, 0.14, 0]} scale={[1.1, 0.18, 0.6]}>
            <boxGeometry args={[1.1, 0.2, 0.4]} />
            <meshLambertMaterial color="#e6effa" />
          </mesh>
        </group>
      </group>

      {/* INTERACTIVE WOODPILE BESIDE THE CAMPFIRE */}
      <group position={[pileX, pileY, pileZ]} rotation={[0, 0.42, 0]}>
        <mesh
          position={[0, 0.22, 0]}
          visible={false}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            if (woodpileMatRef.current) {
              woodpileMatRef.current.emissive.set('#ffb860');
              woodpileMatRef.current.emissiveIntensity = 0.26;
            }
            document.body.style.cursor = 'pointer';
            setHoverTarget({ id: 'firewood', title: 'FIREWOOD', subtitle: 'Restock the fire' });
          }}
          onPointerOut={() => {
            if (woodpileMatRef.current) woodpileMatRef.current.emissiveIntensity = 0;
            document.body.style.cursor = 'auto';
            setHoverTarget(null);
          }}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            e.stopPropagation();
            restockFire();
          }}
        >
          <boxGeometry args={[0.95, 0.6, 0.9]} />
          <meshBasicMaterial />
        </mesh>

        {/* Side holding stakes */}
        <mesh position={[-0.36, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.03, 0.42, 6]} />
          <meshLambertMaterial color="#3c2314" />
        </mesh>
        <mesh position={[0.36, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.025, 0.03, 0.42, 6]} />
          <meshLambertMaterial color="#3c2314" />
        </mesh>

        {/* Instanced varied firewood logs + pale cut wood ends (2 draw calls) */}
        <instancedMesh ref={pileLogsRef} args={[undefined, undefined, woodpileLogs.length]} castShadow receiveShadow>
          <cylinderGeometry args={[1, 1, 1, 8]} />
          <meshLambertMaterial ref={woodpileMatRef} map={woodTex.map} color="#724b32" />
        </instancedMesh>
        <instancedMesh ref={pileEndsRef} args={[undefined, undefined, woodpileLogs.length * 2]}>
          <cylinderGeometry args={[1, 1, 1, 8]} />
          <meshLambertMaterial color="#cfa87a" />
        </instancedMesh>

        {/* Subtle snow dusting cap across top logs */}
        <mesh position={[0, 0.34, 0]} scale={[0.42, 0.06, 0.56]}>
          <dodecahedronGeometry args={[1, 1]} />
          <meshLambertMaterial color="#e8f1fc" />
        </mesh>
      </group>

      {/* Animated log tossed from woodpile into campfire on restock */}
      <mesh ref={flyingLogRef} visible={false}>
        <cylinderGeometry args={[0.062, 0.065, 0.56, 8]} />
        <meshLambertMaterial map={woodTex.map} color="#7b4e30" />
      </mesh>
    </group>
  );
});
