import React, { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, ThreeEvent } from '@react-three/fiber';
import { createAdventDoorMaterial } from '../three/shaders';
import { useSetHoverTarget, useWorld } from '../store/worldStore';

interface AdventCalendar3DProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}

const DOOR_COLS = 6;
const DOOR_ROWS = 4;

let cachedAtlasTex: THREE.CanvasTexture | null = null;

function getAdventAtlasTexture(): THREE.CanvasTexture {
  if (cachedAtlasTex) return cachedAtlasTex;
  const cellPx = 64;
  const c = document.createElement('canvas');
  c.width = cellPx * DOOR_COLS;
  c.height = cellPx * DOOR_ROWS;
  const ctx = c.getContext('2d')!;

  for (let idx = 0; idx < 24; idx++) {
    const day = idx + 1;
    const col = idx % DOOR_COLS;
    const row = Math.floor(idx / DOOR_COLS);
    const x = col * cellPx;
    const y = row * cellPx;

    ctx.fillStyle = day % 2 === 0 ? '#691f22' : '#1f4232';
    ctx.fillRect(x, y, cellPx, cellPx);
    ctx.strokeStyle = '#d4a653';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 4, y + 4, cellPx - 8, cellPx - 8);
    ctx.fillStyle = '#fff3dc';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(day), x + cellPx * 0.5, y + cellPx * 0.53);
  }

  cachedAtlasTex = new THREE.CanvasTexture(c);
  cachedAtlasTex.colorSpace = THREE.SRGBColorSpace;
  cachedAtlasTex.needsUpdate = true;
  return cachedAtlasTex;
}

export const AdventCalendar3D: React.FC<AdventCalendar3DProps> = memo(({
  position,
  rotation = [0, 0, 0] as [number, number, number],
  scale = 1,
}) => {
  const { openedAdventDays, setActivePanel } = useWorld();
  const setHoverTarget = useSetHoverTarget();

  const frameMatRef = useRef<THREE.MeshLambertMaterial>(null);
  const cubbiesRef = useRef<THREE.InstancedMesh>(null);
  const doorsRef = useRef<THREE.InstancedMesh>(null);
  const currentAngles = useRef<Float32Array>(new Float32Array(24));
  const isAnimating = useRef(false);

  const width = 0.86;
  const height = 0.62;
  const cellW = (width - 0.1) / DOOR_COLS;
  const cellH = (height - 0.1) / DOOR_ROWS;

  const atlasTex = useMemo(() => getAdventAtlasTexture(), []);
  const doorMat = useMemo(() => createAdventDoorMaterial(atlasTex), [atlasTex]);

  const doorGeo = useMemo(() => {
    const g = new THREE.BoxGeometry(cellW * 0.82, cellH * 0.82, 0.014);
    // Shift pivot to left edge so rotating around Y swings the door open cleanly
    g.translate(cellW * 0.41, 0, 0);
    return g;
  }, [cellW, cellH]);

  useEffect(() => {
    return () => {
      doorGeo.dispose();
      doorMat.dispose();
    };
  }, [doorGeo, doorMat]);

  const cellPositions = useMemo(() => {
    return Array.from({ length: 24 }, (_, idx) => {
      const col = idx % DOOR_COLS;
      const row = Math.floor(idx / DOOR_COLS);
      const cx = -width * 0.5 + 0.05 + (col + 0.5) * cellW;
      const cy = height * 0.5 - 0.05 - (row + 0.5) * cellH;
      // Note: Canvas y=0 is top row, UV v=1 is top in Three.js -> flip row index for UV
      const uvRow = DOOR_ROWS - 1 - row;
      return { cx, cy, col, uvRow };
    });
  }, [width, height, cellW, cellH]);

  // Initialize cubbies and aCell attribute on doors
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (cubbiesRef.current) {
      cellPositions.forEach((p, idx) => {
        dummy.position.set(p.cx, p.cy, 0.042);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        cubbiesRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      cubbiesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (doorsRef.current) {
      const cells = new Float32Array(24 * 2);
      cellPositions.forEach((p, idx) => {
        cells[idx * 2] = p.col;
        cells[idx * 2 + 1] = p.uvRow;

        const angle = openedAdventDays.includes(idx + 1) ? -1.45 : 0;
        currentAngles.current[idx] = angle;
        dummy.position.set(p.cx - cellW * 0.41, p.cy, 0.047);
        dummy.rotation.set(0, angle, 0);
        dummy.updateMatrix();
        doorsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      doorGeo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 2));
      doorsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [cellPositions, doorGeo, cellW]);

  // Trigger door swing animation only when openedAdventDays changes
  useEffect(() => {
    isAnimating.current = true;
    if (cubbiesRef.current) {
      const c = new THREE.Color();
      for (let i = 0; i < 24; i++) {
        c.set(openedAdventDays.includes(i + 1) ? '#ffbd59' : '#4a2b18');
        cubbiesRef.current.setColorAt(i, c);
      }
      if (cubbiesRef.current.instanceColor) {
        cubbiesRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [openedAdventDays]);

  const dummyObj = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, delta) => {
    if (!isAnimating.current || !doorsRef.current) return;
    let stillMoving = false;
    const alpha = 1 - Math.exp(-7 * Math.min(delta, 0.08));

    for (let i = 0; i < 24; i++) {
      const target = openedAdventDays.includes(i + 1) ? -1.45 : 0;
      const cur = currentAngles.current[i];
      if (Math.abs(target - cur) > 0.002) {
        stillMoving = true;
        const next = THREE.MathUtils.lerp(cur, target, alpha);
        currentAngles.current[i] = next;
        const p = cellPositions[i];
        dummyObj.position.set(p.cx - cellW * 0.41, p.cy, 0.047);
        dummyObj.rotation.set(0, next, 0);
        dummyObj.updateMatrix();
        doorsRef.current.setMatrixAt(i, dummyObj.matrix);
      }
    }

    doorsRef.current.instanceMatrix.needsUpdate = true;
    if (!stillMoving) {
      isAnimating.current = false;
    }
  });

  const handleOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (frameMatRef.current) {
      frameMatRef.current.emissive.set('#ffb95c');
      frameMatRef.current.emissiveIntensity = 0.2;
    }
    document.body.style.cursor = 'pointer';
    setHoverTarget({
      id: 'advent',
      title: 'ADVENT CALENDAR',
      subtitle: "Open today's surprise",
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
    setActivePanel('advent');
  };

  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* Single invisible collider */}
      <mesh
        position={[0, 0.04, 0.03]}
        visible={false}
        onPointerOver={handleOver}
        onPointerOut={handleOut}
        onClick={handleClick}
      >
        <boxGeometry args={[width + 0.08, height + 0.22, 0.16]} />
        <meshBasicMaterial />
      </mesh>

      {/* Wooden cabinet backing */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.08]} />
        <meshLambertMaterial ref={frameMatRef} color="#3b2416" />
      </mesh>

      {/* Miniature pitched roof */}
      <mesh position={[-width * 0.24, height * 0.5 + 0.08, 0.01]} rotation={[0, 0, 0.42]}>
        <boxGeometry args={[width * 0.58, 0.04, 0.13]} />
        <meshLambertMaterial color="#4e301e" />
      </mesh>
      <mesh position={[width * 0.24, height * 0.5 + 0.08, 0.01]} rotation={[0, 0, -0.42]}>
        <boxGeometry args={[width * 0.58, 0.04, 0.13]} />
        <meshLambertMaterial color="#4e301e" />
      </mesh>

      {/* 24 instanced golden cubbies (1 draw call) */}
      <instancedMesh ref={cubbiesRef} args={[undefined, undefined, 24]}>
        <planeGeometry args={[cellW * 0.82, cellH * 0.82]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      {/* 24 instanced numbered swinging doors (1 draw call) */}
      <instancedMesh ref={doorsRef} args={[doorGeo, doorMat, 24]} />
    </group>
  );
});
