import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { getTerrainHeight } from '../three/terrain';
import {
  evaluateCinematicSequence,
  EXTERIOR_CINEMATIC_SHOTS,
  EXTERIOR_TOTAL_DURATION,
  INTERIOR_CINEMATIC_SHOTS,
} from './cinematicShots';
import { useWorld } from '../store/worldStore';

interface CameraPreset {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

const INTRO_POSE: CameraPreset = {
  pos: new THREE.Vector3(-3.6, 3.2, 19.2),
  target: new THREE.Vector3(0.4, 2.1, -0.5),
};

const EXTERIOR_HOME: CameraPreset = {
  pos: new THREE.Vector3(1.2, 2.85, 13.8),
  target: new THREE.Vector3(0.4, 2.0, 0.2),
};

const LAKESIDE_SEAT_POSE: CameraPreset = {
  // Positioned on the lakeside dock bench facing out over the frozen lake and wide starry sky
  pos: new THREE.Vector3(-5.1, 1.15, 8.03),
  target: new THREE.Vector3(-5.24, 1.2, 7.82),
};

const FIREPIT_BENCH_GROUND_Y = getTerrainHeight(3.62, 6.82);
const FIREPIT_FLAME_GROUND_Y = getTerrainHeight(2.5, 6.0);
const FIREPIT_SEAT_DIR = new THREE.Vector3(
  2.42 - 3.62,
  FIREPIT_FLAME_GROUND_Y + 0.56 - (FIREPIT_BENCH_GROUND_Y + 1.24),
  5.92 - 6.82,
)
  .normalize()
  .multiplyScalar(0.24);
const FIREPIT_SEAT_POSE: CameraPreset = {
  // Seated on the outdoor log bench facing the crackling campfire, cabin, and evergreen tree
  pos: new THREE.Vector3(3.62, FIREPIT_BENCH_GROUND_Y + 1.24, 6.82),
  target: new THREE.Vector3(
    3.62 + FIREPIT_SEAT_DIR.x,
    FIREPIT_BENCH_GROUND_Y + 1.24 + FIREPIT_SEAT_DIR.y,
    6.82 + FIREPIT_SEAT_DIR.z,
  ),
};

const INTERIOR_HOME: CameraPreset = {
  pos: new THREE.Vector3(0.55, 1.72, 2.35),
  target: new THREE.Vector3(-0.15, 1.15, -2.2),
};

// Doorway approach & threshold poses for cinematic walk-in / walk-out transitions
const DOOR_OUTSIDE_APPROACH: CameraPreset = {
  pos: new THREE.Vector3(0.0, 1.74, 2.55),
  target: new THREE.Vector3(0.0, 1.55, -0.8),
};

const DOOR_INSIDE_START: CameraPreset = {
  pos: new THREE.Vector3(0.05, 1.72, 3.25),
  target: new THREE.Vector3(-0.1, 1.2, -2.4),
};

const DOOR_INSIDE_APPROACH: CameraPreset = {
  pos: new THREE.Vector3(0.0, 1.65, 3.05),
  target: new THREE.Vector3(0.0, 1.5, 3.85),
};

const DOOR_OUTSIDE_START: CameraPreset = {
  pos: new THREE.Vector3(0.25, 1.9, 4.1),
  target: new THREE.Vector3(0.4, 2.0, 0.2),
};

const FOCUS_PRESETS: Record<string, CameraPreset> = {
  tree: {
    pos: new THREE.Vector3(2.8, 2.8, 7.6),
    target: new THREE.Vector3(5.2, 2.3, 2.2),
  },
  fireplace_ext: {
    pos: new THREE.Vector3(4.8, 1.85, 8.9),
    target: new THREE.Vector3(2.5, 0.7, 6.0),
  },
  fireplace_int: {
    pos: new THREE.Vector3(0.0, 1.25, -0.35),
    target: new THREE.Vector3(0.0, 0.85, -3.25),
  },
  countdown: {
    pos: new THREE.Vector3(-1.85, 1.75, 8.2),
    target: new THREE.Vector3(-3.15, 1.22, 5.4),
  },
  advent_ext: {
    pos: new THREE.Vector3(-1.3, 2.0, 4.6),
    target: new THREE.Vector3(-1.65, 1.55, 1.25),
  },
  advent_int: {
    pos: new THREE.Vector3(2.0, 2.0, -1.35),
    target: new THREE.Vector3(4.2, 2.0, -1.35),
  },
  notes: {
    pos: new THREE.Vector3(1.5, 1.55, -1.1),
    target: new THREE.Vector3(3.2, 0.88, -1.35),
  },
  focus: {
    pos: new THREE.Vector3(1.3, 1.45, 0.9),
    target: new THREE.Vector3(0.45, 0.65, -0.45),
  },
  radio: {
    pos: new THREE.Vector3(2.0, 1.4, 1.45),
    target: new THREE.Vector3(3.65, 1.2, 1.45),
  },
  lockedDoor: {
    pos: new THREE.Vector3(0.35, 1.85, -7.4),
    target: new THREE.Vector3(0.0, 1.4, -3.28),
  },
};

export const CameraRig: React.FC = () => {
  const {
    entered,
    enteringTransition,
    skipIntroTransition,
    sceneMode,
    cabinTransition,
    seatedMode,
    isCinematic,
    justStayHere,
    activePanel,
    settings,
    resetCameraTrigger,
  } = useWorld();

  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const desiredPos = useRef(INTRO_POSE.pos.clone());
  const desiredTarget = useRef(INTRO_POSE.target.clone());
  const isGliding = useRef(false);
  const glideSpeedRef = useRef(4.2);
  const lastInteractRef = useRef<number>(Date.now());
  const prevSceneModeRef = useRef(sceneMode);

  // AFK Cinematic / Just Stay Here / Seated state & pre-transition user pose preservation (0 React re-renders)
  const prevCinematicRef = useRef(false);
  const savedUserPosRef = useRef(new THREE.Vector3());
  const savedUserTargetRef = useRef(new THREE.Vector3());
  const hasSavedUserPoseRef = useRef(false);
  const prevSeatedModeRef = useRef(seatedMode);
  const prevResetTriggerRef = useRef(resetCameraTrigger);
  const savedSeatedPosRef = useRef(new THREE.Vector3());
  const savedSeatedTargetRef = useRef(new THREE.Vector3());
  const hasSavedSeatedPoseRef = useRef(false);
  const cinematicTimeRef = useRef(0);
  const cinematicPosRef = useRef(new THREE.Vector3());
  const cinematicTargetRef = useRef(new THREE.Vector3());
  const sceneModeRef = useRef(sceneMode);
  sceneModeRef.current = sceneMode;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    (window as unknown as Record<string, unknown>).__DECEMBER_CAMERA__ = {
      projectWorld: (x: number, y: number, z: number) => {
        camera.updateMatrixWorld();
        const v = new THREE.Vector3(x, y, z).project(camera);
        return {
          x: (v.x * 0.5 + 0.5) * window.innerWidth,
          y: (-v.y * 0.5 + 0.5) * window.innerHeight,
          ndcX: v.x,
          ndcY: v.y,
          inView: v.z < 1 && Math.abs(v.x) <= 0.98 && Math.abs(v.y) <= 0.98,
        };
      },
      moveTo: (pos: [number, number, number], target: [number, number, number]) => {
        isGliding.current = false;
        camera.position.set(pos[0], pos[1], pos[2]);
        if (controlsRef.current) {
          controlsRef.current.target.set(target[0], target[1], target[2]);
          controlsRef.current.update();
        }
        camera.updateMatrixWorld();
      },
      getCameraPose: () => ({
        pos: [camera.position.x, camera.position.y, camera.position.z],
        target: controlsRef.current
          ? [
            controlsRef.current.target.x,
            controlsRef.current.target.y,
            controlsRef.current.target.z,
          ]
          : [0, 0, 0],
      }),
      jumpCinematicShot: (shotIndex: number, snap = false) => {
        const shots =
          sceneModeRef.current === 'interior'
            ? INTERIOR_CINEMATIC_SHOTS
            : EXTERIOR_CINEMATIC_SHOTS;
        const clamped = Math.max(0, Math.min(shots.length - 1, shotIndex));
        let offset = 0;
        for (let i = 0; i < clamped; i++) offset += shots[i].duration;
        cinematicTimeRef.current = offset + shots[clamped].duration * 0.45;
        if (snap) {
          evaluateCinematicSequence(
            shots,
            cinematicTimeRef.current,
            cinematicPosRef.current,
            cinematicTargetRef.current,
          );
          camera.position.copy(cinematicPosRef.current);
          if (controlsRef.current) {
            controlsRef.current.target.copy(cinematicTargetRef.current);
            controlsRef.current.update();
          }
          camera.updateMatrixWorld();
        }
      },
      getCinematicShotCount: () =>
        sceneModeRef.current === 'interior'
          ? INTERIOR_CINEMATIC_SHOTS.length
          : EXTERIOR_CINEMATIC_SHOTS.length,
      sampleExteriorCinematicPath: (samples = 200) => {
        const out: {
          u: number;
          pos: [number, number, number];
          target: [number, number, number];
          terrainY: number;
          shotId: string;
        }[] = [];
        const p = new THREE.Vector3();
        const tg = new THREE.Vector3();
        for (let i = 0; i <= samples; i++) {
          const u = i / samples;
          const info = evaluateCinematicSequence(
            EXTERIOR_CINEMATIC_SHOTS,
            u * EXTERIOR_TOTAL_DURATION,
            p,
            tg,
          );
          const groundY = getTerrainHeight(p.x, p.z);
          out.push({
            u,
            pos: [p.x, p.y, p.z],
            target: [tg.x, tg.y, tg.z],
            terrainY: groundY,
            shotId: info.shotId,
          });
        }
        return out;
      },
    };
  }, [camera]);

  const markUserInteracted = () => {
    lastInteractRef.current = Date.now();
    isGliding.current = false;
    if (enteringTransition) {
      skipIntroTransition();
    }
  };

  // Drive cinematic doorway approach when cabinTransition starts
  useEffect(() => {
    if (cabinTransition === 'entering' && sceneMode === 'exterior') {
      desiredPos.current.copy(DOOR_OUTSIDE_APPROACH.pos);
      desiredTarget.current.copy(DOOR_OUTSIDE_APPROACH.target);
      glideSpeedRef.current = 3.2;
      isGliding.current = true;
    } else if (cabinTransition === 'exiting' && sceneMode === 'interior') {
      desiredPos.current.copy(DOOR_INSIDE_APPROACH.pos);
      desiredTarget.current.copy(DOOR_INSIDE_APPROACH.target);
      glideSpeedRef.current = 3.4;
      isGliding.current = true;
    }
  }, [cabinTransition, sceneMode]);

  // Handle AFK cinematic / Just Stay Here / Seated entry & exit + focus presets
  useEffect(() => {
    const tourActive = isCinematic || justStayHere;
    if (tourActive && !prevCinematicRef.current) {
      prevCinematicRef.current = true;
      savedUserPosRef.current.copy(camera.position);
      if (controlsRef.current) {
        savedUserTargetRef.current.copy(controlsRef.current.target);
      }
      hasSavedUserPoseRef.current = true;
      hasSavedSeatedPoseRef.current = false;
      prevSeatedModeRef.current = seatedMode;
      cinematicTimeRef.current = 0;
      isGliding.current = false;
      return;
    }

    if (!tourActive && prevCinematicRef.current) {
      prevCinematicRef.current = false;
      if (hasSavedUserPoseRef.current && cabinTransition === 'idle' && !activePanel) {
        desiredPos.current.copy(savedUserPosRef.current);
        desiredTarget.current.copy(savedUserTargetRef.current);
        glideSpeedRef.current = 4.2;
        isGliding.current = true;
        hasSavedUserPoseRef.current = false;
        return;
      }
      hasSavedUserPoseRef.current = false;
    }

    if (tourActive || cabinTransition !== 'idle') return;

    if (!entered) {
      desiredPos.current.copy(INTRO_POSE.pos);
      desiredTarget.current.copy(INTRO_POSE.target);
      glideSpeedRef.current = 2.4;
      isGliding.current = true;
      return;
    }

    // Track explicit Reset View so standing up during reset goes to EXTERIOR_HOME instead of old seated pose
    const resetTriggered = resetCameraTrigger !== prevResetTriggerRef.current;
    prevResetTriggerRef.current = resetCameraTrigger;
    if (resetTriggered) {
      hasSavedSeatedPoseRef.current = false;
    }

    // Track pre-seated exploration pose so "Stand Up" / Esc returns right where the visitor stood
    if (seatedMode !== 'none' && prevSeatedModeRef.current === 'none') {
      savedSeatedPosRef.current.copy(camera.position);
      if (controlsRef.current) {
        savedSeatedTargetRef.current.copy(controlsRef.current.target);
      }
      hasSavedSeatedPoseRef.current = true;
    }
    const justStoodUp = seatedMode === 'none' && prevSeatedModeRef.current !== 'none';
    prevSeatedModeRef.current = seatedMode;

    if (seatedMode === 'lakeside' && sceneMode === 'exterior' && !activePanel) {
      desiredPos.current.copy(LAKESIDE_SEAT_POSE.pos);
      desiredTarget.current.copy(LAKESIDE_SEAT_POSE.target);
      glideSpeedRef.current = 2.6;
      isGliding.current = true;
      return;
    }

    if (seatedMode === 'firepit' && sceneMode === 'exterior' && !activePanel) {
      desiredPos.current.copy(FIREPIT_SEAT_POSE.pos);
      desiredTarget.current.copy(FIREPIT_SEAT_POSE.target);
      glideSpeedRef.current = 2.75;
      isGliding.current = true;
      return;
    }

    if (justStoodUp && hasSavedSeatedPoseRef.current && sceneMode === 'exterior' && !activePanel) {
      desiredPos.current.copy(savedSeatedPosRef.current);
      desiredTarget.current.copy(savedSeatedTargetRef.current);
      glideSpeedRef.current = 3.1;
      isGliding.current = true;
      hasSavedSeatedPoseRef.current = false;
      return;
    }
    if (justStoodUp) {
      hasSavedSeatedPoseRef.current = false;
    }

    if (activePanel === 'lockedDoor' && sceneMode === 'exterior') {
      desiredPos.current.copy(FOCUS_PRESETS.lockedDoor.pos);
      desiredTarget.current.copy(FOCUS_PRESETS.lockedDoor.target);
      glideSpeedRef.current = 4.2;
      isGliding.current = true;
      return;
    }

    if (activePanel === 'tree' && sceneMode === 'exterior') {
      desiredPos.current.copy(FOCUS_PRESETS.tree.pos);
      desiredTarget.current.copy(FOCUS_PRESETS.tree.target);
      glideSpeedRef.current = 4.4;
      isGliding.current = true;
      return;
    }
    if (activePanel === 'fireplace') {
      const p = sceneMode === 'interior' ? FOCUS_PRESETS.fireplace_int : FOCUS_PRESETS.fireplace_ext;
      desiredPos.current.copy(p.pos);
      desiredTarget.current.copy(p.target);
      glideSpeedRef.current = 4.4;
      isGliding.current = true;
      return;
    }
    if (activePanel === 'countdown' && sceneMode === 'exterior') {
      desiredPos.current.copy(FOCUS_PRESETS.countdown.pos);
      desiredTarget.current.copy(FOCUS_PRESETS.countdown.target);
      glideSpeedRef.current = 4.4;
      isGliding.current = true;
      return;
    }
    if (activePanel === 'advent') {
      const p = sceneMode === 'interior' ? FOCUS_PRESETS.advent_int : FOCUS_PRESETS.advent_ext;
      desiredPos.current.copy(p.pos);
      desiredTarget.current.copy(p.target);
      glideSpeedRef.current = 4.4;
      isGliding.current = true;
      return;
    }
    if (activePanel === 'notes' && sceneMode === 'interior') {
      desiredPos.current.copy(FOCUS_PRESETS.notes.pos);
      desiredTarget.current.copy(FOCUS_PRESETS.notes.target);
      glideSpeedRef.current = 4.4;
      isGliding.current = true;
      return;
    }
    if (activePanel === 'focus' && sceneMode === 'interior') {
      desiredPos.current.copy(FOCUS_PRESETS.focus.pos);
      desiredTarget.current.copy(FOCUS_PRESETS.focus.target);
      glideSpeedRef.current = 4.4;
      isGliding.current = true;
      return;
    }
    if (activePanel === 'radio' && sceneMode === 'interior') {
      desiredPos.current.copy(FOCUS_PRESETS.radio.pos);
      desiredTarget.current.copy(FOCUS_PRESETS.radio.target);
      glideSpeedRef.current = 4.4;
      isGliding.current = true;
      return;
    }

    if (!activePanel) {
      const home = sceneMode === 'interior' ? INTERIOR_HOME : EXTERIOR_HOME;
      desiredPos.current.copy(home.pos);
      desiredTarget.current.copy(home.target);
      glideSpeedRef.current = enteringTransition ? 2.4 : 4.2;
      isGliding.current = true;
    }
  }, [
    entered,
    enteringTransition,
    sceneMode,
    seatedMode,
    isCinematic,
    justStayHere,
    activePanel,
    resetCameraTrigger,
    cabinTransition,
    camera,
  ]);

  // Behind the doorway veil, place camera at doorway threshold and continue gliding smoothly to home
  useEffect(() => {
    if (prevSceneModeRef.current === sceneMode) return;
    prevSceneModeRef.current = sceneMode;

    const startPose = sceneMode === 'interior' ? DOOR_INSIDE_START : DOOR_OUTSIDE_START;
    const endPose = sceneMode === 'interior' ? INTERIOR_HOME : EXTERIOR_HOME;

    camera.position.copy(startPose.pos);
    if (controlsRef.current) {
      controlsRef.current.target.copy(startPose.target);
      controlsRef.current.update();
    }

    desiredPos.current.copy(endPose.pos);
    desiredTarget.current.copy(endPose.target);
    glideSpeedRef.current = 3.2;
    isGliding.current = true;
  }, [sceneMode, camera]);

  useFrame(({ clock }, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const dt = Math.min(delta, 0.08);

    if ((isCinematic || justStayHere) && cabinTransition === 'idle') {
      const shots =
        sceneMode === 'interior' ? INTERIOR_CINEMATIC_SHOTS : EXTERIOR_CINEMATIC_SHOTS;
      const baseMul = settings.quality === 'LOW' ? 0.85 : 1.0;
      const speedMul = justStayHere ? baseMul * 0.55 : baseMul;
      cinematicTimeRef.current += dt * speedMul;

      evaluateCinematicSequence(
        shots,
        cinematicTimeRef.current,
        cinematicPosRef.current,
        cinematicTargetRef.current,
      );

      const blendAlpha = 1 - Math.exp(-(justStayHere ? 1.05 : 1.55) * dt);
      camera.position.lerp(cinematicPosRef.current, blendAlpha);
      controls.target.lerp(cinematicTargetRef.current, blendAlpha);

      if (sceneMode === 'exterior') {
        const groundY = getTerrainHeight(camera.position.x, camera.position.z);
        if (camera.position.y < groundY + 1.0) {
          camera.position.y = groundY + 1.0;
        }
        // Extra safety check keeping cinematic glide clear of cabin exterior walls
        if (
          Math.abs(camera.position.x) < 3.4 &&
          camera.position.z > -3.6 &&
          camera.position.z < 2.9 &&
          camera.position.y < 4.5
        ) {
          camera.position.z = camera.position.z < -0.35 ? -3.65 : 2.95;
        }
      }

      controls.update();
      return;
    }

    if (isGliding.current) {
      // Do not clamp OrbitControls distance while gliding between viewpoints
      controls.minDistance = 0.05;
      controls.maxDistance = 45;
      const alpha = 1 - Math.exp(-glideSpeedRef.current * dt);
      camera.position.lerp(desiredPos.current, alpha);
      controls.target.lerp(desiredTarget.current, alpha);

      if (
        camera.position.distanceTo(desiredPos.current) < 0.03 &&
        controls.target.distanceTo(desiredTarget.current) < 0.03
      ) {
        camera.position.copy(desiredPos.current);
        controls.target.copy(desiredTarget.current);
        isGliding.current = false;
      }
    } else if (
      entered &&
      cabinTransition === 'idle' &&
      seatedMode === 'none' &&
      !activePanel &&
      settings.motionEnabled &&
      Date.now() - lastInteractRef.current > 6500
    ) {
      const t = clock.getElapsedTime();
      camera.position.x += Math.sin(t * 0.25) * 0.14 * dt;
    } else if (
      entered &&
      cabinTransition === 'idle' &&
      seatedMode !== 'none' &&
      !activePanel &&
      settings.motionEnabled
    ) {
      const t = clock.getElapsedTime();
      camera.position.y += Math.sin(t * 0.42) * 0.008 * dt;
      controls.target.x += Math.cos(t * 0.28) * 0.006 * dt;
    }

    // Prevent camera from clipping through terrain, cabin exterior walls, or interior walls
    if (cabinTransition === 'idle') {
      if (sceneMode === 'interior') {
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -3.6, 3.6);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -2.3, 3.1);
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.75, 3.5);
      } else if (seatedMode === 'none') {
        const groundY = getTerrainHeight(camera.position.x, camera.position.z);
        if (camera.position.y < groundY + 1.15) {
          camera.position.y = groundY + 1.15;
        }
        // Push camera cleanly to nearest outside cabin wall if orbiting inside bounds
        if (
          !activePanel &&
          Math.abs(camera.position.x) < 3.35 &&
          camera.position.z > -3.55 &&
          camera.position.z < 2.85 &&
          camera.position.y < 4.4
        ) {
          camera.position.z = camera.position.z < -0.35 ? -3.62 : 2.92;
        }
      }
    }

    if (!isGliding.current) {
      controls.minDistance = isSeated ? 0.16 : isInterior ? 1.5 : activePanel ? 3.2 : 5.8;
      controls.maxDistance = isSeated ? 0.28 : isInterior ? 3.8 : 18.5;
    }

    controls.update();
  });

  const isInterior = sceneMode === 'interior';
  const isSeated = seatedMode !== 'none' && !isInterior && !activePanel;
  const controlsEnabled = entered && cabinTransition === 'idle' && !isCinematic && !justStayHere;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.065}
      enablePan={false}
      enableZoom={!isSeated}
      enabled={controlsEnabled}
      rotateSpeed={(isSeated ? 0.34 : 0.55) * settings.cameraSensitivity}
      zoomSpeed={0.55 * settings.cameraSensitivity}
      minDistance={isSeated ? 0.16 : isInterior ? 1.5 : activePanel ? 3.2 : 5.8}
      maxDistance={isSeated ? 0.28 : isInterior ? 3.8 : 18.5}
      minPolarAngle={isSeated ? 0.52 : isInterior ? 0.55 : 0.45}
      maxPolarAngle={isSeated ? 2.05 : isInterior ? Math.PI / 2 - 0.05 : Math.PI / 2 - 0.12}
      onStart={markUserInteracted}
    />
  );
};
