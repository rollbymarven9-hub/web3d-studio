'use client';

import { Sparkles } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { memo, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  Color,
  PerspectiveCamera,
  SRGBColorSpace,
  type Group,
  type MeshStandardMaterial,
  type PointLight,
  type Sprite,
} from 'three';
import { FINISHES } from '@/lib/finishes';
import { damp } from '@/lib/math';
import { sceneStats, storyProgress } from '@/lib/progress-store';
import { buildRing } from '@/lib/ring-geometry';
import { RING_COUNT, cameraAt, coreGlow, ringPose, ringRadius, stageFrame } from '@/lib/story';
import { StudioEnvironment } from './StudioEnvironment';

/** Ring meshes are static data: build them once per page load, not per render. */
const RING_MESHES = Array.from({ length: RING_COUNT }, (_, index) => buildRing({ radius: ringRadius(index) }));
const FINISH_COLORS = FINISHES.map((finish) => new Color(finish.color));

/** Soft radial sprite that fakes the bloom of the core without a post-processing pass. */
function createGlowCanvas(): HTMLCanvasElement {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) {
    const half = size / 2;
    const gradient = context.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, 'rgba(255, 226, 170, 1)');
    gradient.addColorStop(0.18, 'rgba(255, 190, 110, 0.5)');
    gradient.addColorStop(0.5, 'rgba(255, 150, 70, 0.12)');
    gradient.addColorStop(1, 'rgba(255, 140, 60, 0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }
  return canvas;
}

interface OrreryProps {
  /** Called once, after the first frames have actually been drawn. */
  onReady: () => void;
}

/**
 * The lamp: seven brass rings around a glowing core, plus the camera that films it.
 * Every frame it reads the scroll progress from the shared store and poses the rings and the
 * camera with the pure functions in `lib/story` — no React state changes while scrolling.
 */
export const Orrery = memo(function Orrery({ onReady }: OrreryProps) {
  const rig = useRef<Group>(null);
  const tilts = useRef<Array<Group | null>>([]);
  const spins = useRef<Array<Group | null>>([]);
  const metals = useRef<Array<MeshStandardMaterial | null>>([]);
  const light = useRef<PointLight>(null);
  const halo = useRef<Sprite>(null);
  const live = useRef({
    time: 0,
    progress: storyProgress.target,
    pointerX: 0,
    pointerY: 0,
    // Framing currently applied to the camera: the projection is only rebuilt when it changes.
    width: 0,
    height: 0,
    shiftX: 0,
    shiftY: 0,
    fov: 0,
    announced: false,
  });
  const glowCanvas = useMemo(createGlowCanvas, []);

  useFrame(({ camera, size, gl }, delta) => {
    const s = live.current;
    // Clamp the step so a background tab coming back does not make everything jump.
    const dt = Math.min(delta, 0.1);
    s.time += dt;
    s.progress = damp(s.progress, storyProgress.target, 5.5, dt);
    s.pointerX = damp(s.pointerX, storyProgress.pointerX, 3, dt);
    s.pointerY = damp(s.pointerY, storyProgress.pointerY, 3, dt);

    for (let index = 0; index < RING_COUNT; index++) {
      const pose = ringPose(index, s.progress, s.time);
      const tilt = tilts.current[index];
      const spin = spins.current[index];
      if (tilt) {
        tilt.rotation.set(pose.rotation[0], pose.rotation[1], pose.rotation[2]);
        tilt.position.y = pose.lift;
      }
      if (spin) spin.rotation.y = pose.spin;
    }

    const path = cameraAt(s.progress);
    // The shot actually filmed: the authored one plus the pointer parallax.
    const shot = {
      position: [
        path.position[0] + s.pointerX * 0.32,
        path.position[1] + s.pointerY * 0.18,
        path.position[2],
      ] as const,
      target: path.target,
    };
    camera.position.set(shot.position[0], shot.position[1], shot.position[2]);
    camera.lookAt(shot.target[0], shot.target[1], shot.target[2]);

    // Where the object lands on screen, and how large: fitted to the room the copy leaves.
    const frame = stageFrame(size.width / size.height, storyProgress.room, s.progress, shot);
    rig.current?.scale.setScalar(frame.scale);
    if (
      camera instanceof PerspectiveCamera &&
      (frame.shiftX !== s.shiftX ||
        frame.shiftY !== s.shiftY ||
        frame.fov !== s.fov ||
        size.width !== s.width ||
        size.height !== s.height)
    ) {
      s.shiftX = frame.shiftX;
      s.shiftY = frame.shiftY;
      s.fov = frame.fov;
      s.width = size.width;
      s.height = size.height;
      camera.fov = frame.fov;
      // Shift the projection instead of the object: the lamp stays at the origin, the camera
      // path stays the same on every screen, and only where it lands on screen changes.
      camera.setViewOffset(
        size.width,
        size.height,
        -frame.shiftX * size.width,
        frame.shiftY * size.height,
        size.width,
        size.height,
      );
    }

    const finishIndex = storyProgress.finish in FINISHES ? storyProgress.finish : 0;
    const finish = FINISHES[finishIndex];
    const blend = 1 - Math.exp(-5 * dt);
    for (const metal of metals.current) {
      if (!metal) continue;
      metal.color.lerp(FINISH_COLORS[finishIndex], blend);
      metal.roughness = damp(metal.roughness, finish.roughness, 5, dt);
    }

    const glow = coreGlow(s.progress);
    if (light.current) light.current.intensity = 9 * glow;
    if (halo.current) halo.current.scale.setScalar(2.5 * Math.sqrt(glow) * (1 + 0.04 * Math.sin(s.time * 1.7)));

    sceneStats.frames += 1;
    sceneStats.progress = s.progress;
    sceneStats.finish = finish.id;
    sceneStats.scale = frame.scale;
    sceneStats.left = frame.left;
    sceneStats.top = frame.top;
    sceneStats.right = frame.right;
    sceneStats.bottom = frame.bottom;
    if (sceneStats.frames % 15 === 0) {
      sceneStats.drawCalls = gl.info.render.calls;
      sceneStats.triangles = gl.info.render.triangles;
      sceneStats.dpr = gl.getPixelRatio();
    }
    if (!s.announced && sceneStats.frames >= 3) {
      s.announced = true;
      sceneStats.ready = true;
      onReady();
    }
  });

  return (
    <>
      <StudioEnvironment />

      <group ref={rig}>
        <mesh>
          <sphereGeometry args={[0.23, 32, 24]} />
          <meshBasicMaterial color="#ffdcae" toneMapped={false} />
        </mesh>
        <sprite ref={halo} scale={2.5}>
          <spriteMaterial blending={AdditiveBlending} depthWrite={false} transparent toneMapped={false}>
            <canvasTexture attach="map" args={[glowCanvas]} colorSpace={SRGBColorSpace} />
          </spriteMaterial>
        </sprite>
        <pointLight ref={light} color="#ffb565" intensity={9} distance={7} decay={2} />

        {RING_MESHES.map((mesh, index) => (
          <group
            key={index}
            ref={(node) => {
              tilts.current[index] = node;
            }}
          >
            <group
              ref={(node) => {
                spins.current[index] = node;
              }}
            >
              <mesh>
                <bufferGeometry>
                  <bufferAttribute attach="attributes-position" args={[mesh.positions, 3]} />
                  <bufferAttribute attach="attributes-normal" args={[mesh.normals, 3]} />
                  <bufferAttribute attach="index" args={[mesh.indices, 1]} />
                </bufferGeometry>
                <meshStandardMaterial
                  ref={(node) => {
                    metals.current[index] = node;
                  }}
                  color={FINISHES[0].color}
                  metalness={1}
                  roughness={FINISHES[0].roughness}
                  envMapIntensity={1.15}
                />
              </mesh>
              {/* One small light riding each ring, like a planet on its orbit. */}
              <mesh position={[ringRadius(index), 0, 0]}>
                <sphereGeometry args={[0.052, 16, 12]} />
                <meshBasicMaterial color="#ffd9a0" toneMapped={false} />
              </mesh>
            </group>
          </group>
        ))}
      </group>

      <Sparkles count={70} scale={[9, 6, 6]} size={2.2} speed={0.22} opacity={0.5} color="#f3d594" noise={1.2} />
    </>
  );
});
