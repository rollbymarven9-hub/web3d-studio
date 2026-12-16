/** Small, dependency-free math helpers shared by the scene and its tests. */

export type Vec3 = readonly [number, number, number];

export const clamp = (value: number, min = 0, max = 1): number => Math.min(max, Math.max(min, value));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const lerpVec3 = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** Hermite smoothstep: 0 below `edge0`, 1 above `edge1`, eased in between. */
export const smoothstep = (edge0: number, edge1: number, value: number): number => {
  if (edge0 === edge1) return value < edge0 ? 0 : 1;
  const t = clamp((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};

/**
 * Frame-rate independent exponential smoothing.
 * `lambda` is the responsiveness (higher = snappier); `dt` is seconds since the last frame.
 */
export const damp = (current: number, target: number, lambda: number, dt: number): number =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

/** A window that rises over [inStart, inEnd], holds, then falls over [outStart, outEnd]. */
export const pulse = (
  value: number,
  inStart: number,
  inEnd: number,
  outStart: number,
  outEnd: number,
): number => smoothstep(inStart, inEnd, value) * (1 - smoothstep(outStart, outEnd, value));
