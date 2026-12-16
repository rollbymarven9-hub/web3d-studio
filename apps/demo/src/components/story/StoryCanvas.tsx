'use client';

import { PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import { sceneStats } from '@/lib/progress-store';
import { Orrery } from './Orrery';

interface StoryCanvasProps {
  /** Render frames only while the hero is on screen. */
  running: boolean;
  onReady: () => void;
  /** The canvas is being removed: whatever `onReady` announced is no longer true. */
  onGone: () => void;
  /** The GPU context was lost and the scene cannot continue. */
  onLost: () => void;
}

const MAX_DPR = 2;

/**
 * The WebGL canvas. Loaded with `next/dynamic` after the page is idle, so three.js never
 * competes with the first paint. Default export so it can be the target of a dynamic import.
 */
export default function StoryCanvas({ running, onReady, onGone, onLost }: StoryCanvasProps) {
  // Start below the device maximum; PerformanceMonitor raises or lowers it from real frame times.
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio || 1, 1.5));
  // Frames start only once the shaders are compiled, so the first frame is not a long task.
  const [compiled, setCompiled] = useState(false);

  // False once the canvas is being removed. React Three Fiber releases the GPU context of a
  // canvas it unmounts, and the browser reports that as a lost context like any other.
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    sceneStats.frames = 0;
    sceneStats.ready = false;
    window.__orbe = sceneStats;
    return () => {
      mounted.current = false;
      sceneStats.ready = false;
      onGone();
    };
  }, [onGone]);

  return (
    <Canvas
      className="story-canvas"
      // The canvas is a backdrop: it fills the stage and never intercepts input.
      style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
      dpr={dpr}
      frameloop={running && compiled ? 'always' : 'never'}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 34, near: 0.1, far: 60, position: [0.2, 0.9, 7.4] }}
      onCreated={({ gl, scene, camera }) => {
        // Compile every shader before the first frame is due. With KHR_parallel_shader_compile
        // (most Chromium and Firefox builds) that happens off the main thread; without it
        // (Safari, software rendering) it happens here, once. Checking first avoids the console
        // warning three.js prints when the extension is requested but missing.
        const start = () => setCompiled(true);
        if (gl.extensions.has('KHR_parallel_shader_compile')) {
          gl.compileAsync(scene, camera).then(start, start);
        } else {
          gl.compile(scene, camera);
          start();
        }
        gl.domElement.addEventListener(
          'webglcontextlost',
          (event) => {
            // Losing the context because the story turned still (a phone turned on its side,
            // reduced motion switched on) is not a failure: the scene may be wanted again.
            if (!mounted.current) return;
            event.preventDefault();
            onLost();
          },
          { once: true },
        );
      }}
    >
      <PerformanceMonitor
        flipflops={3}
        onIncline={() => setDpr(Math.min(window.devicePixelRatio || 1, MAX_DPR))}
        onDecline={() => setDpr(1)}
        onFallback={() => setDpr(1)}
      />
      <Orrery onReady={onReady} />
    </Canvas>
  );
}
