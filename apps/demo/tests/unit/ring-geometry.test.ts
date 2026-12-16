import { describe, expect, it } from 'vitest';
import { buildRing } from '@/lib/ring-geometry';

const options = { radius: 1.4, halfWidth: 0.085, halfHeight: 0.022, chamfer: 0.008, segments: 96 };

describe('buildRing', () => {
  const ring = buildRing(options);
  const vertexCount = ring.positions.length / 3;

  it('produces the expected amount of geometry', () => {
    expect(vertexCount).toBe(8 * (options.segments + 1) * 2);
    expect(ring.triangleCount).toBe(8 * options.segments * 2);
    expect(ring.normals.length).toBe(ring.positions.length);
    expect(Math.max(...ring.indices)).toBeLessThan(vertexCount);
  });

  it('stays inside the band it describes', () => {
    for (let i = 0; i < vertexCount; i++) {
      const x = ring.positions[i * 3];
      const y = ring.positions[i * 3 + 1];
      const z = ring.positions[i * 3 + 2];
      const radial = Math.hypot(x, z);
      expect(radial).toBeGreaterThan(options.radius - options.halfWidth - 1e-5);
      expect(radial).toBeLessThan(options.radius + options.halfWidth + 1e-5);
      expect(Math.abs(y)).toBeLessThan(options.halfHeight + 1e-5);
    }
  });

  it('has unit normals', () => {
    for (let i = 0; i < vertexCount; i++) {
      const length = Math.hypot(ring.normals[i * 3], ring.normals[i * 3 + 1], ring.normals[i * 3 + 2]);
      expect(length).toBeCloseTo(1, 5);
    }
  });

  it('winds every triangle to face along its vertex normals (no inside-out faces)', () => {
    const p = ring.positions;
    for (let t = 0; t < ring.indices.length; t += 3) {
      const [i0, i1, i2] = [ring.indices[t], ring.indices[t + 1], ring.indices[t + 2]];
      const ux = p[i1 * 3] - p[i0 * 3];
      const uy = p[i1 * 3 + 1] - p[i0 * 3 + 1];
      const uz = p[i1 * 3 + 2] - p[i0 * 3 + 2];
      const vx = p[i2 * 3] - p[i0 * 3];
      const vy = p[i2 * 3 + 1] - p[i0 * 3 + 1];
      const vz = p[i2 * 3 + 2] - p[i0 * 3 + 2];
      const fx = uy * vz - uz * vy;
      const fy = uz * vx - ux * vz;
      const fz = ux * vy - uy * vx;
      const dot = fx * ring.normals[i0 * 3] + fy * ring.normals[i0 * 3 + 1] + fz * ring.normals[i0 * 3 + 2];
      expect(dot).toBeGreaterThan(0);
    }
  });

  it('keeps the flat faces exactly flat', () => {
    // The first profile face is the underside: every normal must point straight down.
    for (let i = 0; i < (options.segments + 1) * 2; i++) {
      expect(ring.normals[i * 3]).toBeCloseTo(0, 6);
      expect(ring.normals[i * 3 + 1]).toBeCloseTo(-1, 6);
      expect(ring.normals[i * 3 + 2]).toBeCloseTo(0, 6);
    }
  });

  it('refuses a mesh that would overflow 16-bit indices', () => {
    expect(() => buildRing({ radius: 1, segments: 5000 })).toThrow(RangeError);
  });
});
