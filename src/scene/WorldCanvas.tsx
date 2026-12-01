import React, { Component, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { QUALITY_PRESETS } from '../utils/quality';
import { useWorld } from '../store/worldStore';
import { SkyAndAtmosphere } from './SkyAndAtmosphere';
import { SkyEvents } from './SkyEvents';
import { Lighting } from './Lighting';
import { TerrainAndLake } from './TerrainAndLake';
import { Forest } from './Forest';
import { Cabin } from './Cabin';
import { ChristmasTree } from './ChristmasTree';
import { CountdownSign } from './CountdownSign';
import { MysteryGifts } from './MysteryGifts';
import { SnowSystem } from './SnowSystem';
import { AmbientLife } from './AmbientLife';
import { ForestDiscoveries } from './ForestDiscoveries';
import { CabinInterior } from './CabinInterior';
import { CameraRig } from './CameraRig';
import { PostProcessing } from './PostProcessing';
import { PerfProbe } from './PerfProbe';

interface ErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#050a14] text-[#f5efe6] p-8 text-center">
          <h1 className="font-display text-4xl tracking-widest mb-3">DECEMBER</h1>
          <p className="text-sm text-[#f5efe6]/70 max-w-md mb-6">
            Your browser encountered a WebGL rendering issue while building the 3D winter world.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2 rounded-full border border-amberwarm/40 bg-amberwarm/10 text-xs tracking-widest uppercase hover:bg-amberwarm/20 transition"
          >
            Reload World
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

/**
 * Bakes shadows once after scene mount/switch so static geometry incurs 0 shadow passes per frame.
 */
const ShadowBaker: React.FC<{
  enabled: boolean;
  sceneMode: string;
  quality: string;
  giftRound: number;
}> = ({
  enabled,
  sceneMode,
  quality,
  giftRound,
}) => {
  const { gl } = useThree();
  const countdownRef = useRef(0);

  useEffect(() => {
    gl.shadowMap.autoUpdate = false;
    countdownRef.current = 3;
  }, [gl, enabled, sceneMode, quality, giftRound]);

  useFrame(() => {
    if (!enabled) return;
    if (countdownRef.current > 0) {
      countdownRef.current -= 1;
      if (countdownRef.current === 0) {
        gl.shadowMap.needsUpdate = true;
      }
    }
  });

  return null;
};

export const WorldCanvas: React.FC = () => {
  const { settings, sceneMode, isTabHidden, entered, giftRound } = useWorld();
  const preset = QUALITY_PRESETS[settings.quality];
  const shadowsOn = settings.shadowsEnabled && preset.enableShadows;
  const [runtimeDisableBloom, setRuntimeDisableBloom] = useState(false);
  const [blurCleared, setBlurCleared] = useState(false);

  // Smoothly clear the lightweight homepage blur after entering, then remove filter completely for zero GPU cost
  useEffect(() => {
    if (!entered) {
      setBlurCleared(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setBlurCleared(true);
    }, 1020);
    return () => window.clearTimeout(timer);
  }, [entered]);

  // Reset runtime bloom fallback when user explicitly toggles quality or bloom
  useEffect(() => {
    setRuntimeDisableBloom(false);
  }, [settings.quality, settings.bloomEnabled]);

  const handleAutoDisableBloom = useCallback(() => {
    setRuntimeDisableBloom(true);
  }, []);

  const bloomActive = settings.bloomEnabled && settings.quality !== 'LOW' && !runtimeDisableBloom;

  const blurWrapperStyle: React.CSSProperties = blurCleared
    ? {}
    : {
        filter: entered ? 'blur(0px)' : 'blur(8px)',
        transform: entered ? 'scale(1)' : 'scale(1.045)',
        transition: 'filter 950ms ease-out, transform 950ms ease-out',
        willChange: 'filter, transform',
      };

  return (
    <SceneErrorBoundary>
      <div
        id="december-canvas-wrapper"
        data-blur-cleared={blurCleared ? 'true' : 'false'}
        className="fixed inset-0 w-full h-full"
        style={blurWrapperStyle}
      >
        <Canvas
          shadows={shadowsOn}
          dpr={preset.dpr}
          frameloop={isTabHidden ? 'never' : 'always'}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.06,
          }}
          camera={{ fov: 40, near: 0.25, far: 175, position: [-3.6, 3.2, 19.2] }}
        >
          <Suspense fallback={null}>
            <PerfProbe
              maxDpr={preset.dpr[1]}
              quality={settings.quality}
              bloomActive={bloomActive}
              onAutoDisableBloom={handleAutoDisableBloom}
            />
            <ShadowBaker
              enabled={shadowsOn}
              sceneMode={sceneMode}
              quality={settings.quality}
              giftRound={giftRound}
            />
            <Lighting />
            <CameraRig />

            {sceneMode === 'exterior' ? (
              <>
                <SkyAndAtmosphere />
                <SkyEvents />
                <TerrainAndLake />
                <Forest />
                <Cabin />
                <ChristmasTree />
                <CountdownSign />
                <MysteryGifts location="exterior" />
                <ForestDiscoveries />
                <AmbientLife />
                <SnowSystem />
              </>
            ) : (
              <CabinInterior />
            )}

            <PostProcessing runtimeDisableBloom={runtimeDisableBloom} />
          </Suspense>
        </Canvas>
      </div>
    </SceneErrorBoundary>
  );
};
