'use client';

import { useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import {
  BackSide,
  Color,
  CubeCamera,
  DoubleSide,
  HalfFloatType,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  Scene,
  SphereGeometry,
  WebGLCubeRenderTarget,
  type BufferGeometry,
} from 'three';

interface StudioLight {
  readonly form: 'rect' | 'ring';
  readonly color: string;
  /** Multiplies the colour; values above 1 are kept thanks to the half-float target. */
  readonly intensity: number;
  readonly position: readonly [number, number, number];
  readonly scale: readonly [number, number];
}

/** A photo studio around the lamp: every panel faces the origin. */
const LIGHTS: readonly StudioLight[] = [
  { form: 'rect', color: '#fff1d8', intensity: 4.2, position: [0, 7, 1], scale: [10, 10] }, // overhead softbox
  { form: 'rect', color: '#ffd6a0', intensity: 2.6, position: [-7, 1.5, 2], scale: [9, 2.4] }, // warm key strip
  { form: 'rect', color: '#c4d6ff', intensity: 1.8, position: [7, 0.5, -2], scale: [9, 1.3] }, // cool rim strip
  { form: 'ring', color: '#ffb56a', intensity: 3.2, position: [0, 1, -8], scale: [5, 5] }, // signature ring highlight
  { form: 'rect', color: '#ffe6c4', intensity: 0.7, position: [0, -6, 0], scale: [11, 11] }, // floor bounce
];

/** Dim warm dome, so faces that look away from every light read as deep bronze, not black. */
const DOME_COLOR = '#1c140b';
const RESOLUTION = 256;

/**
 * Image-based lighting without an image.
 *
 * Polished metal shows nothing but reflections, so it needs an environment map. Instead of
 * downloading an HDR file, a handful of emissive panels are rendered once into a cube map when
 * the canvas mounts; three.js then prefilters it for rough reflections. Cost: six small renders
 * at start-up, no network request, no texture decode, and no loader code in the bundle.
 */
export function StudioEnvironment() {
  const gl = useThree((state) => state.gl);
  const target = useMemo(() => new WebGLCubeRenderTarget(RESOLUTION, { type: HalfFloatType }), []);

  useLayoutEffect(() => {
    const studio = new Scene();
    const geometries: BufferGeometry[] = [];
    const materials: MeshBasicMaterial[] = [];

    const add = (geometry: BufferGeometry, material: MeshBasicMaterial) => {
      geometries.push(geometry);
      materials.push(material);
      const mesh = new Mesh(geometry, material);
      studio.add(mesh);
      return mesh;
    };

    add(new SphereGeometry(40, 32, 16), new MeshBasicMaterial({ color: DOME_COLOR, side: BackSide }));
    for (const light of LIGHTS) {
      const geometry = light.form === 'ring' ? new RingGeometry(0.5, 1, 64) : new PlaneGeometry(1, 1);
      const material = new MeshBasicMaterial({ side: DoubleSide, toneMapped: false });
      material.color.copy(new Color(light.color)).multiplyScalar(light.intensity);
      const panel = add(geometry, material);
      panel.position.set(light.position[0], light.position[1], light.position[2]);
      panel.scale.set(light.scale[0], light.scale[1], 1);
      panel.lookAt(0, 0, 0);
    }

    new CubeCamera(0.1, 100, target).update(gl, studio);
    // The panels were only needed for that one render: free them, keep the cube map.
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
  }, [gl, target]);

  // R3F never disposes a <primitive>, so the GPU memory of the cube map is released here.
  useEffect(() => () => target.dispose(), [target]);

  // Attached declaratively to the parent scene: R3F sets and restores `scene.environment`.
  return <primitive object={target.texture} attach="environment" />;
}
