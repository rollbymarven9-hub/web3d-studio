import { describe, expect, it } from 'vitest';
import { RING_HALF_WIDTH } from '@/lib/ring-geometry';
import {
  CHAPTERS,
  DEFAULT_ROOM,
  RING_COUNT,
  alignAmount,
  cameraAt,
  chapterAnchor,
  chapterAt,
  copyTopAt,
  coreGlow,
  objectBounds,
  ringPose,
  ringRadius,
  stackAmount,
  stageFrame,
  stageLayout,
  type CameraShot,
  type StageRoom,
} from '@/lib/story';

const samples = (n = 400) => Array.from({ length: n + 1 }, (_, i) => i / n);
const distance = (a: readonly number[], b: readonly number[]) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe('chapters', () => {
  it('cover the whole scroll range with no gaps or overlaps', () => {
    expect(CHAPTERS[0].range[0]).toBe(0);
    expect(CHAPTERS[CHAPTERS.length - 1].range[1]).toBe(1);
    for (let i = 1; i < CHAPTERS.length; i++) {
      expect(CHAPTERS[i].range[0]).toBe(CHAPTERS[i - 1].range[1]);
    }
    expect(new Set(CHAPTERS.map((c) => c.id)).size).toBe(CHAPTERS.length);
  });

  it('chapterAt never goes backwards as progress increases', () => {
    let previous = 0;
    for (const p of samples()) {
      const index = chapterAt(p);
      expect(index).toBeGreaterThanOrEqual(previous);
      expect(index).toBeLessThan(CHAPTERS.length);
      previous = index;
    }
    expect(chapterAt(-1)).toBe(0);
    expect(chapterAt(2)).toBe(CHAPTERS.length - 1);
  });

  it('every chapter anchor lands inside its own chapter', () => {
    CHAPTERS.forEach((_, i) => expect(chapterAt(chapterAnchor(i))).toBe(i));
  });
});

describe('ring choreography', () => {
  it('rings are distinct, ordered and never intersect when nested', () => {
    const radii = Array.from({ length: RING_COUNT }, (_, i) => ringRadius(i));
    for (let i = 1; i < radii.length; i++) expect(radii[i] - radii[i - 1]).toBeGreaterThan(0.15);
  });

  it('is fully aligned (no rotation) while the disc is shown', () => {
    expect(alignAmount(0.4)).toBe(1);
    for (let i = 0; i < RING_COUNT; i++) {
      const pose = ringPose(i, 0.4, 12.3);
      // Signed zero is fine here (0 * negative tilt is -0), so compare magnitudes.
      for (const angle of pose.rotation) expect(Math.abs(angle)).toBe(0);
      expect(pose.lift).toBeCloseTo(0, 10);
    }
  });

  it('stacks symmetrically around the centre at the macro shot', () => {
    expect(stackAmount(0.65)).toBe(1);
    const lifts = Array.from({ length: RING_COUNT }, (_, i) => ringPose(i, 0.65, 0).lift);
    expect(lifts.reduce((a, b) => a + b, 0)).toBeCloseTo(0, 10);
    for (let i = 1; i < lifts.length; i++) expect(lifts[i]).toBeGreaterThan(lifts[i - 1]);
  });

  it('is free at the start and the end, so the finale mirrors the opening', () => {
    expect(alignAmount(0)).toBe(0);
    expect(alignAmount(1)).toBe(0);
    expect(stackAmount(0)).toBe(0);
    expect(stackAmount(1)).toBe(0);
    const tilted = ringPose(2, 0, 0).rotation.some((r) => Math.abs(r) > 0.05);
    expect(tilted).toBe(true);
  });

  it('keeps spinning while aligned, inner rings faster than outer ones', () => {
    const inner = ringPose(0, 0.4, 10).spin - ringPose(0, 0.4, 0).spin;
    const outer = ringPose(RING_COUNT - 1, 0.4, 10).spin - ringPose(RING_COUNT - 1, 0.4, 0).spin;
    expect(inner).toBeGreaterThan(outer);
    expect(outer).toBeGreaterThan(0);
  });

  it('never jumps: poses change continuously with scroll', () => {
    const ps = samples(1000);
    for (let i = 0; i < RING_COUNT; i++) {
      for (let k = 1; k < ps.length; k++) {
        const a = ringPose(i, ps[k - 1], 5);
        const b = ringPose(i, ps[k], 5);
        expect(distance(a.rotation, b.rotation)).toBeLessThan(0.08);
        expect(Math.abs(a.lift - b.lift)).toBeLessThan(0.02);
      }
    }
  });

  it('core glow stays positive and peaks at the finale', () => {
    for (const p of samples(100)) expect(coreGlow(p)).toBeGreaterThanOrEqual(1);
    expect(coreGlow(1)).toBeGreaterThan(coreGlow(0.5));
  });
});

describe('camera path', () => {
  it('is continuous and keeps a safe distance from the object', () => {
    const ps = samples(1000);
    for (let k = 0; k < ps.length; k++) {
      const shot = cameraAt(ps[k]);
      expect(shot.position.every(Number.isFinite)).toBe(true);
      // Outermost ring radius is ~2.05: the camera must stay outside the rings' sweep near the axis.
      expect(distance(shot.position, [0, 0, 0])).toBeGreaterThan(2.6);
      if (k > 0) expect(distance(shot.position, cameraAt(ps[k - 1]).position)).toBeLessThan(0.06);
    }
  });

  it('clamps out-of-range progress to the first and last shots', () => {
    expect(cameraAt(-5)).toEqual(cameraAt(0));
    expect(cameraAt(5)).toEqual(cameraAt(1));
  });
});

describe('stage layout', () => {
  it('moves the object beside the copy on wide screens and above it on tall ones', () => {
    const wide = stageLayout(16 / 9);
    const tall = stageLayout(390 / 844);
    expect(wide.shiftX).toBeGreaterThan(0.1);
    expect(wide.shiftY).toBe(0);
    expect(tall.shiftX).toBe(0);
    expect(tall.shiftY).toBeGreaterThan(wide.shiftY);
    expect(tall.scale).toBeLessThan(wide.scale);
    expect(tall.fov).toBeGreaterThan(wide.fov);
  });

  it('keeps every shift inside the viewport', () => {
    for (const aspect of [0.4, 0.46, 0.75, 0.8, 1, 1.15, 1.6, 2.4]) {
      const layout = stageLayout(aspect);
      expect(Math.abs(layout.shiftX)).toBeLessThan(0.5);
      expect(Math.abs(layout.shiftY)).toBeLessThan(0.5);
      expect(layout.scale).toBeGreaterThan(0);
    }
  });
});

/** A vector turned by an Euler rotation in XYZ order, as three.js does it: about Z, then Y, then X. */
function turn([x, y, z]: readonly number[], [ax, ay, az]: readonly number[]): [number, number, number] {
  const x1 = x * Math.cos(az) - y * Math.sin(az);
  const y1 = x * Math.sin(az) + y * Math.cos(az);
  const x2 = x1 * Math.cos(ay) + z * Math.sin(ay);
  const z2 = -x1 * Math.sin(ay) + z * Math.cos(ay);
  return [x2, y1 * Math.cos(ax) - z2 * Math.sin(ax), y1 * Math.sin(ax) + z2 * Math.cos(ax)];
}

/** Where a point of the world lands on screen, in viewport heights from the centre of the projection. */
function project(point: readonly number[], shot: CameraShot, fov: number): [number, number] {
  const forward = [0, 1, 2].map((i) => shot.target[i] - shot.position[i]);
  const length = Math.hypot(...forward);
  const [fx, fy, fz] = forward.map((value) => value / length);
  const flat = Math.hypot(fx, fz);
  const [rx, rz] = [-fz / flat, fx / flat];
  const up = [-rz * fy, rz * fx - rx * fz, rx * fy];
  const v = [0, 1, 2].map((i) => point[i] - shot.position[i]);
  const depth = v[0] * fx + v[1] * fy + v[2] * fz;
  const unit = 2 * Math.tan((fov * Math.PI) / 360);
  return [(v[0] * rx + v[2] * rz) / depth / unit, (v[0] * up[0] + v[1] * up[1] + v[2] * up[2]) / depth / unit];
}

/** Points on the outer edge of ring `index` as the scene poses it, in world units. */
function ringEdge(index: number, progress: number, time: number, scale: number): number[][] {
  const pose = ringPose(index, progress, time);
  const radius = pose.radius + RING_HALF_WIDTH;
  return Array.from({ length: 48 }, (_, k) => {
    const angle = (k / 48) * Math.PI * 2;
    const [x, y, z] = turn([radius * Math.cos(angle), 0, radius * Math.sin(angle)], pose.rotation);
    return [x * scale, (y + pose.lift) * scale, z * scale];
  });
}

describe('object bounds', () => {
  it('is symmetric and matches the silhouette of a sphere when the camera faces the object', () => {
    const bounds = objectBounds({ position: [0, 0, 7], target: [0, 0, 0] }, 0, 1, 34);
    const radius = ringRadius(RING_COUNT - 1) + RING_HALF_WIDTH;
    const expected = radius / Math.sqrt(49 - radius * radius) / (2 * Math.tan((17 * Math.PI) / 180));
    expect(bounds.right).toBeCloseTo(expected, 10);
    expect(bounds.left).toBeCloseTo(-expected, 10);
    expect(bounds.top).toBeCloseTo(expected, 10);
    expect(bounds.bottom).toBeCloseTo(-expected, 10);
  });

  it('contains every ring at every moment of the story', () => {
    for (const [scale, fov] of [
      [0.8, 34],
      [0.66, 50],
    ]) {
      for (const progress of samples(50)) {
        const shot = cameraAt(progress);
        const bounds = objectBounds(shot, progress, scale, fov);
        for (const time of [0, 3.7, 11, 29.3]) {
          const points = Array.from({ length: RING_COUNT }, (_, index) => ringEdge(index, progress, time, scale))
            .flat()
            .map((point) => project(point, shot, fov));
          const xs = points.map(([x]) => x);
          const ys = points.map(([, y]) => y);
          expect(Math.min(...xs)).toBeGreaterThanOrEqual(bounds.left - 1e-9);
          expect(Math.max(...xs)).toBeLessThanOrEqual(bounds.right + 1e-9);
          expect(Math.min(...ys)).toBeGreaterThanOrEqual(bounds.bottom - 1e-9);
          expect(Math.max(...ys)).toBeLessThanOrEqual(bounds.top + 1e-9);
        }
      }
    }
  });

  it('is tight where it matters: the flat disc nearly fills it from side to side', () => {
    const shot = cameraAt(0.37);
    const bounds = objectBounds(shot, 0.37, 0.8, 34);
    const reach = Math.max(...ringEdge(RING_COUNT - 1, 0.37, 0, 0.8).map((point) => project(point, shot, 34)[0]));
    expect(reach / bounds.right).toBeGreaterThan(0.95);
  });
});

describe('copy edge across chapters', () => {
  const tops = [0.5, 0.62, 0.55, 0.3];

  it('is the top of the chapter on screen away from the chapter changes', () => {
    CHAPTERS.forEach((chapter, index) => {
      const middle = (chapter.range[0] + chapter.range[1]) / 2;
      expect(copyTopAt(middle, tops)).toBeCloseTo(tops[index], 10);
    });
  });

  it('has already made room when a taller chapter arrives, and keeps it until it has left', () => {
    for (let index = 1; index < CHAPTERS.length; index++) {
      const edge = CHAPTERS[index].range[0];
      expect(copyTopAt(edge, tops)).toBeCloseTo(Math.min(tops[index - 1], tops[index]), 10);
    }
  });

  it('never jumps', () => {
    const ps = samples(1000);
    for (let k = 1; k < ps.length; k++) {
      expect(Math.abs(copyTopAt(ps[k], tops) - copyTopAt(ps[k - 1], tops))).toBeLessThan(0.01);
    }
  });
});

describe('stage frame', () => {
  const GAP = 0.03;
  const room = (changes: Partial<StageRoom>): StageRoom => ({ ...DEFAULT_ROOM, ...changes });
  const frameAt = (aspect: number, where: StageRoom, progress: number) =>
    stageFrame(aspect, where, progress, cameraAt(progress));

  it('wide screens: the object never runs under the copy column, at any point of the story', () => {
    for (const aspect of [1.15, 1.25, 4 / 3, 1.44, 1.6, 16 / 9, 2.2]) {
      for (const copyRight of [0.32, 0.4, 0.475, 0.52]) {
        const where = room({ copyRight });
        for (const progress of samples(200)) {
          const frame = frameAt(aspect, where, progress);
          expect(frame.left).toBeGreaterThanOrEqual(copyRight + GAP - 1e-9);
          expect(frame.scale).toBeGreaterThan(0);
          expect(frame.scale).toBeLessThanOrEqual(stageLayout(aspect).scale);
          expect(Math.abs(frame.shiftX)).toBeLessThan(0.5);
          expect(frame.shiftY).toBe(0);
        }
      }
    }
  });

  it('wide screens: framed whole, the object rests between the copy and the rail', () => {
    for (const aspect of [1.25, 4 / 3, 1.44, 1.6, 16 / 9]) {
      const where = room({ copyRight: 0.475, railLeft: 0.955 });
      for (const progress of [0, 0.2, 0.37, 0.44, 1]) {
        const frame = frameAt(aspect, where, progress);
        expect(frame.left).toBeGreaterThanOrEqual(where.copyRight + GAP - 1e-9);
        expect(frame.right).toBeLessThanOrEqual(where.railLeft + 1e-9);
      }
    }
  });

  it('wide screens with room to spare keep the layout as designed', () => {
    // A 1920 x 1080 window: the copy column ends at about a third of the width.
    const where = room({ copyRight: 0.354, railLeft: 0.968 });
    for (const progress of [0, 0.2, 0.37, 0.44, 1]) {
      const frame = frameAt(16 / 9, where, progress);
      expect(frame.scale).toBe(0.8);
      expect(frame.shiftX).toBeCloseTo(0.2, 10);
    }
  });

  it('a narrower window draws the object smaller instead of letting it overlap', () => {
    const where = room({ copyRight: 0.475 });
    const scales = [16 / 9, 1.6, 1.44, 4 / 3, 1.2].map((aspect) => frameAt(aspect, where, 0.37).scale);
    for (let i = 1; i < scales.length; i++) expect(scales[i]).toBeLessThan(scales[i - 1]);
  });

  it('wide screens: when the camera moves in, the object leaves by the far side', () => {
    const where = room({ copyRight: 0.475 });
    const rest = frameAt(4 / 3, where, 0.37);
    const close = frameAt(4 / 3, where, 0.63);
    expect(close.shiftX).toBeGreaterThan(rest.shiftX);
    expect(close.right).toBeGreaterThan(1);
    expect(close.left).toBeGreaterThanOrEqual(where.copyRight + GAP - 1e-9);
  });

  it('stacked screens: the object stays above the copy of the chapter on screen', () => {
    const rooms = [
      room({ copyTops: [0.5, 0.6, 0.52, 0.32], headerBottom: 0.1 }), // a phone with the browser bars showing
      room({ copyTops: [0.59, 0.76, 0.69, 0.55], headerBottom: 0.07 }), // a tall phone
      room({ copyTops: [0.62, 0.77, 0.73, 0.6], headerBottom: 0.078 }), // an upright tablet
    ];
    for (const aspect of [0.45, 0.5625, 0.6, 0.75, 0.9, 1.1]) {
      for (const where of rooms) {
        for (const progress of samples(200)) {
          const frame = frameAt(aspect, where, progress);
          expect(frame.bottom).toBeLessThanOrEqual(copyTopAt(progress, where.copyTops) - GAP + 1e-9);
          expect(frame.scale).toBeGreaterThan(0);
          expect(frame.scale).toBeLessThanOrEqual(stageLayout(aspect).scale);
          expect(Math.abs(frame.shiftY)).toBeLessThan(0.5);
          expect(frame.shiftX).toBe(0);
        }
      }
    }
  });

  it('stacked screens: before the page scrolls, the object also clears the header', () => {
    for (const aspect of [0.45, 0.5625, 0.75]) {
      const where = room({ copyTops: [0.5, 0.6, 0.52, 0.32], headerBottom: 0.1 });
      const frame = frameAt(aspect, where, 0);
      expect(frame.top).toBeGreaterThanOrEqual(where.headerBottom - 1e-9);
      expect(frame.bottom).toBeLessThanOrEqual(where.copyTops[0] - GAP + 1e-9);
    }
  });

  it('stacked screens: a taller chapter gets a smaller object, a shorter one the full size', () => {
    const where = room({ copyTops: [0.5, 0.6, 0.52, 0.32], headerBottom: 0.1 });
    const short = frameAt(0.5625, where, 0.37);
    const tall = frameAt(0.5625, where, 1);
    expect(short.scale).toBe(stageLayout(0.5625).scale);
    expect(tall.scale).toBeLessThan(short.scale);
  });

  it('never jumps: the framing changes continuously with scroll', () => {
    const cases: Array<[number, StageRoom]> = [
      [4 / 3, room({ copyRight: 0.475 })],
      [1.6, room({ copyRight: 0.454 })],
      [0.5625, room({ copyTops: [0.5, 0.6, 0.52, 0.32], headerBottom: 0.1 })],
      [0.9, room({ copyTops: [0.62, 0.77, 0.73, 0.6], headerBottom: 0.078 })],
    ];
    const ps = samples(1000);
    for (const [aspect, where] of cases) {
      for (let k = 1; k < ps.length; k++) {
        const a = frameAt(aspect, where, ps[k - 1]);
        const b = frameAt(aspect, where, ps[k]);
        expect(Math.abs(a.shiftX - b.shiftX)).toBeLessThan(0.01);
        expect(Math.abs(a.shiftY - b.shiftY)).toBeLessThan(0.01);
        expect(Math.abs(a.scale - b.scale)).toBeLessThan(0.01);
      }
    }
  });

  it('follows the pointer parallax too: the bound is taken from the shot actually filmed', () => {
    const where = room({ copyRight: 0.475 });
    for (const progress of samples(50)) {
      const path = cameraAt(progress);
      for (const [dx, dy] of [
        [-0.32, -0.18],
        [0.32, 0.18],
      ]) {
        const shot = { position: [path.position[0] + dx, path.position[1] + dy, path.position[2]] as const, target: path.target };
        expect(stageFrame(4 / 3, where, progress, shot).left).toBeGreaterThanOrEqual(where.copyRight + GAP - 1e-9);
      }
    }
  });
});
