/**
 * Geometry for one orrery ring: a flat band (washer) with chamfered edges, revolved around Y.
 *
 * Built by hand instead of with `LatheGeometry` because a lathe averages normals across the
 * profile, which makes flat metal faces shade as if they were curved. Here every face of the
 * profile gets its own vertices and its exact normal, so the flats stay flat and the chamfers
 * catch a crisp highlight. Pure data in, typed arrays out: it runs (and is tested) without WebGL.
 */

export interface RingOptions {
  /** Distance from the axis to the centre of the band. */
  readonly radius: number;
  /** Half of the band's radial width. */
  readonly halfWidth?: number;
  /** Half of the band's thickness along the axis. */
  readonly halfHeight?: number;
  /** Size of the 45° chamfer on the four edges. */
  readonly chamfer?: number;
  /** Number of segments around the ring. */
  readonly segments?: number;
}

export interface RingMesh {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly indices: Uint16Array;
  readonly triangleCount: number;
}

/** Half of the band's radial width unless a ring asks for another: the framing in story.ts needs it too. */
export const RING_HALF_WIDTH = 0.085;

export function buildRing({
  radius,
  halfWidth = RING_HALF_WIDTH,
  halfHeight = 0.022,
  chamfer = 0.008,
  segments = 128,
}: RingOptions): RingMesh {
  const a = halfWidth;
  const b = halfHeight;
  const c = Math.min(chamfer, a * 0.5, b * 0.5);

  // Closed cross-section in the (radial, axial) plane, counter-clockwise.
  const profile: ReadonlyArray<readonly [number, number]> = [
    [-a + c, -b],
    [a - c, -b],
    [a, -b + c],
    [a, b - c],
    [a - c, b],
    [-a + c, b],
    [-a, b - c],
    [-a, -b + c],
  ];

  const faces = profile.length;
  const columns = segments + 1;
  const vertexCount = faces * columns * 2;
  if (vertexCount > 65535) throw new RangeError('Too many segments for 16-bit indices');

  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const indices = new Uint16Array(faces * segments * 6);

  let v = 0;
  let n = 0;
  let k = 0;

  for (let face = 0; face < faces; face++) {
    const [r0, y0] = profile[face];
    const [r1, y1] = profile[(face + 1) % faces];
    const dr = r1 - r0;
    const dy = y1 - y0;
    const length = Math.hypot(dr, dy);
    // Outward normal of a counter-clockwise edge.
    const nr = dy / length;
    const ny = -dr / length;
    const base = face * columns * 2;

    for (let column = 0; column < columns; column++) {
      const theta = (column / segments) * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      positions[v++] = (radius + r0) * cos;
      positions[v++] = y0;
      positions[v++] = (radius + r0) * sin;
      positions[v++] = (radius + r1) * cos;
      positions[v++] = y1;
      positions[v++] = (radius + r1) * sin;

      for (let twice = 0; twice < 2; twice++) {
        normals[n++] = nr * cos;
        normals[n++] = ny;
        normals[n++] = nr * sin;
      }

      if (column < segments) {
        const i0 = base + column * 2; // (r0, theta)
        const i1 = i0 + 1; // (r1, theta)
        const i2 = i0 + 2; // (r0, theta + step)
        const i3 = i0 + 3; // (r1, theta + step)
        indices[k++] = i0;
        indices[k++] = i1;
        indices[k++] = i2;
        indices[k++] = i1;
        indices[k++] = i3;
        indices[k++] = i2;
      }
    }
  }

  return { positions, normals, indices, triangleCount: indices.length / 3 };
}
