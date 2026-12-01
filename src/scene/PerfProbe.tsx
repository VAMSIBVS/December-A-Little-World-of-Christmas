import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { QualityLevel } from '../types/world';

export interface PerfSnapshot {
  fps: number;
  frameMs: number;
  calls: number;
  triangles: number;
  geometries: number;
  textures: number;
  dpr: number;
  quality: QualityLevel;
  bloomActive: boolean;
  heapMb: number | null;
  renderer: string;
}

type PerfListener = (snap: PerfSnapshot) => void;

const listeners = new Set<PerfListener>();
let latestSnapshot: PerfSnapshot = {
  fps: 60,
  frameMs: 16.7,
  calls: 0,
  triangles: 0,
  geometries: 0,
  textures: 0,
  dpr: 1,
  quality: 'MEDIUM',
  bloomActive: false,
  heapMb: null,
  renderer: 'WebGL',
};

export function getLatestPerfSnapshot(): PerfSnapshot {
  return latestSnapshot;
}

export function subscribePerfStats(cb: PerfListener): () => void {
  listeners.add(cb);
  cb(latestSnapshot);
  return () => listeners.delete(cb);
}

interface PerfProbeProps {
  maxDpr: number;
  quality: QualityLevel;
  bloomActive: boolean;
  onAutoDisableBloom: () => void;
}

/**
 * Measures true cumulative per-frame WebGL draw calls/triangles (before gl.info reset)
 * and runs a 2-stage dynamic performance governor (DPR -> Bloom fallback).
 */
export const PerfProbe: React.FC<PerfProbeProps> = ({
  maxDpr,
  quality,
  bloomActive,
  onAutoDisableBloom,
}) => {
  const { gl, setDpr } = useThree();
  const currentDpr = useRef(maxDpr);
  const accumTime = useRef(0);
  const frameCount = useRef(0);
  const sampleTime = useRef(0);
  const sampleFrames = useRef(0);
  const slowStreak = useRef(0);
  const rendererName = useRef('WebGL');

  useEffect(() => {
    gl.info.autoReset = false;
    try {
      const ctx = gl.getContext();
      const dbg = ctx.getExtension('WEBGL_debug_renderer_info');
      const raw = dbg
        ? (ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL) as string)
        : (ctx.getParameter(ctx.RENDERER) as string);
      if (raw) {
        rendererName.current = raw.replace(/^ANGLE \(([^)]+)\).*$/, '$1').slice(0, 34);
      }
    } catch {
      // ignore unavailable debug extension
    }
    return () => {
      gl.info.autoReset = true;
    };
  }, [gl]);

  useEffect(() => {
    currentDpr.current = maxDpr;
    setDpr(maxDpr);
    slowStreak.current = 0;
  }, [maxDpr, setDpr]);

  // Priority -100 runs at the start of the frame so gl.info holds the full previous frame's cumulative passes
  useFrame((_, delta) => {
    const calls = gl.info.render.calls;
    const triangles = gl.info.render.triangles;
    const geometries = gl.info.memory.geometries;
    const textures = gl.info.memory.textures;
    gl.info.reset();

    if (delta > 1.0) return;

    accumTime.current += delta;
    frameCount.current += 1;
    sampleTime.current += delta;
    sampleFrames.current += 1;

    // Publish UI telemetry at ~4 Hz
    if (sampleTime.current >= 0.25) {
      const avgFrameMs = (sampleTime.current / sampleFrames.current) * 1000;
      const fps = Math.round(1000 / Math.max(1, avgFrameMs));
      sampleTime.current = 0;
      sampleFrames.current = 0;

      const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
      const heapMb = mem ? Math.round(mem.usedJSHeapSize / (1024 * 1024)) : null;

      latestSnapshot = {
        fps,
        frameMs: Math.round(avgFrameMs * 10) / 10,
        calls,
        triangles,
        geometries,
        textures,
        dpr: currentDpr.current,
        quality,
        bloomActive,
        heapMb,
        renderer: rendererName.current,
      };
      (window as unknown as Record<string, unknown>).__DECEMBER_PERF__ = latestSnapshot;
      listeners.forEach((cb) => cb(latestSnapshot));
    }

    // 2-stage dynamic performance governor every 1.25s
    if (accumTime.current >= 1.25) {
      const avgMs = (accumTime.current / frameCount.current) * 1000;
      accumTime.current = 0;
      frameCount.current = 0;

      if (avgMs > 19.5) {
        if (currentDpr.current > 0.8) {
          const next = Math.max(0.8, Math.round((currentDpr.current - 0.12) * 100) / 100);
          if (next !== currentDpr.current) {
            currentDpr.current = next;
            setDpr(next);
          }
        } else if (bloomActive && avgMs > 22.0) {
          slowStreak.current += 1;
          if (slowStreak.current >= 2) {
            onAutoDisableBloom();
            slowStreak.current = 0;
          }
        }
      } else if (avgMs < 12.0 && currentDpr.current < maxDpr) {
        slowStreak.current = 0;
        const next = Math.min(maxDpr, Math.round((currentDpr.current + 0.1) * 100) / 100);
        if (next !== currentDpr.current) {
          currentDpr.current = next;
          setDpr(next);
        }
      } else {
        slowStreak.current = 0;
      }
    }
  }, -100);

  return null;
};
