import { describe, expect, it } from 'vitest';
import { clamp, damp, lerp, lerpVec3, pulse, smoothstep } from '@/lib/math';

describe('math helpers', () => {
  it('clamps to the unit interval by default', () => {
    expect(clamp(-2)).toBe(0);
    expect(clamp(0.4)).toBe(0.4);
    expect(clamp(9)).toBe(1);
    expect(clamp(5, 2, 3)).toBe(3);
  });

  it('interpolates scalars and vectors', () => {
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(lerpVec3([0, 0, 0], [2, 4, 8], 0.5)).toEqual([1, 2, 4]);
  });

  it('smoothstep is monotonic, bounded and flat at the edges', () => {
    expect(smoothstep(0.2, 0.8, 0)).toBe(0);
    expect(smoothstep(0.2, 0.8, 1)).toBe(1);
    expect(smoothstep(0.2, 0.8, 0.5)).toBeCloseTo(0.5, 10);
    let previous = 0;
    for (let v = 0; v <= 1.0001; v += 0.01) {
      const s = smoothstep(0.2, 0.8, v);
      expect(s).toBeGreaterThanOrEqual(previous);
      previous = s;
    }
    expect(smoothstep(0.5, 0.5, 0.4)).toBe(0);
    expect(smoothstep(0.5, 0.5, 0.6)).toBe(1);
  });

  it('pulse rises, holds at 1 and falls back to 0', () => {
    expect(pulse(0.0, 0.1, 0.3, 0.6, 0.8)).toBe(0);
    expect(pulse(0.45, 0.1, 0.3, 0.6, 0.8)).toBe(1);
    expect(pulse(0.95, 0.1, 0.3, 0.6, 0.8)).toBe(0);
  });

  it('damp converges on the target and is frame-rate independent', () => {
    let a = 0;
    for (let i = 0; i < 60; i++) a = damp(a, 1, 6, 1 / 60);
    let b = 0;
    for (let i = 0; i < 30; i++) b = damp(b, 1, 6, 1 / 30);
    expect(a).toBeCloseTo(b, 6); // one second either way
    expect(a).toBeGreaterThan(0.99);
    expect(damp(0.3, 0.3, 6, 0.016)).toBe(0.3);
  });
});
