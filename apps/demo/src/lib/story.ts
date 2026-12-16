import { clamp, lerp, lerpVec3, pulse, smoothstep, type Vec3 } from './math';
import { RING_HALF_WIDTH } from './ring-geometry';
import { site } from './site';

/**
 * The scroll story, as data and pure functions.
 *
 * Everything the 3D scene does is derived from one number — scroll progress in [0, 1] —
 * so the choreography can be unit-tested without a browser or a GPU.
 */

export interface Chapter {
  readonly id: string;
  /** Scroll range [start, end) in which this chapter is the active one. */
  readonly range: readonly [number, number];
  readonly eyebrow: string;
  readonly title: string;
  readonly body: string;
}

export const CHAPTERS: readonly Chapter[] = [
  {
    id: 'orbita',
    range: [0, 0.24],
    eyebrow: `${site.name} · ${site.product}`,
    title: 'La luz, puesta en órbita.',
    body: 'Una lámpara cinética de siete anillos de latón que giran alrededor de un núcleo cálido. Desplázate para verla moverse.',
  },
  {
    id: 'eje',
    range: [0.24, 0.5],
    eyebrow: '01 — Geometría',
    title: 'Siete anillos, un solo eje.',
    body: 'Al alinearse forman un disco perfecto: el halo que proyecta sobre la pared es parte del diseño.',
  },
  {
    id: 'laton',
    range: [0.5, 0.76],
    eyebrow: '02 — Materia',
    title: 'Latón macizo, torneado pieza a pieza.',
    body: 'Cada anillo se mecaniza por separado y se pule a mano. Ninguno toca al siguiente: flotan sobre rodamientos ocultos.',
  },
  {
    id: 'encargo',
    range: [0.76, 1],
    eyebrow: '03 — Encargo',
    title: 'Se fabrica una vez: la tuya.',
    body: 'Eliges acabado, diámetro y temperatura de luz. La entregamos numerada y firmada en ocho semanas.',
  },
];

export const RING_COUNT = 7;

/** Index of the chapter that owns `progress` (clamped to the first/last chapter). */
export function chapterAt(progress: number): number {
  const p = clamp(progress);
  for (let i = CHAPTERS.length - 1; i >= 0; i--) {
    if (p >= CHAPTERS[i].range[0]) return i;
  }
  return 0;
}

/**
 * Scroll progress a chapter rail button jumps to: the midpoint of the chapter's range, except
 * for the first and last chapters, which go to the very start and the very end of the story.
 */
export function chapterAnchor(index: number): number {
  const chapter = CHAPTERS[clamp(index, 0, CHAPTERS.length - 1)];
  if (index <= 0) return 0;
  if (index >= CHAPTERS.length - 1) return 1;
  return lerp(chapter.range[0], chapter.range[1], 0.5);
}

/** How strongly the rings are pulled into a single plane (0 = free orbit, 1 = flat disc). */
export const alignAmount = (progress: number): number => pulse(progress, 0.14, 0.34, 0.8, 0.97);

/** How far the aligned rings separate along the axis (0 = nested, 1 = fully stacked). */
export const stackAmount = (progress: number): number => pulse(progress, 0.46, 0.6, 0.7, 0.82);

/** Core brightness multiplier: glows more at the start and at the finale. */
export const coreGlow = (progress: number): number =>
  1 + 0.6 * (1 - smoothstep(0, 0.2, progress)) + 1.1 * smoothstep(0.82, 1, progress);

export interface RingPose {
  /** Euler rotation in radians (XYZ order). */
  readonly rotation: Vec3;
  /** Offset along the shared axis, in scene units. */
  readonly lift: number;
  /** Major radius of the ring, in scene units. */
  readonly radius: number;
  /** Rotation of the ring about its own axis, in radians: carries its bead around like a planet. */
  readonly spin: number;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Radius of ring `index`, from the innermost (0) outward. */
export const ringRadius = (index: number, count = RING_COUNT): number =>
  lerp(0.62, 2.05, count <= 1 ? 0 : index / (count - 1));

/** Offset of ring `index` along the shared axis: zero while nested, spread out while stacked. */
export const ringLift = (index: number, progress: number, count = RING_COUNT): number =>
  (index - (count - 1) / 2) * 0.34 * stackAmount(clamp(progress));

/**
 * Pose of one ring for a given scroll progress and time.
 * Free orbit: each ring tumbles on its own tilted axis. Aligned: all rotations collapse to
 * zero so the rings nest in a plane. Stacked: aligned rings spread along the axis.
 */
export function ringPose(index: number, progress: number, time: number, count = RING_COUNT): RingPose {
  const p = clamp(progress);
  const free = 1 - alignAmount(p);

  // Deterministic, well-spread tilt per ring (golden-angle sequence), plus slow drift.
  const phase = index * GOLDEN_ANGLE;
  const speed = 0.11 + 0.035 * ((index * 5) % count);
  const tiltX = Math.sin(phase) * 1.15 + time * speed;
  const tiltY = Math.cos(phase * 1.7) * 0.9 + time * speed * 0.6;
  const tiltZ = Math.sin(phase * 0.6) * 0.5;

  return {
    rotation: [tiltX * free, tiltY * free, tiltZ * free],
    lift: ringLift(index, p, count),
    radius: ringRadius(index, count),
    // Inner rings orbit faster than outer ones, and never stop: even the flat disc stays alive.
    spin: phase + (time * 0.42) / (1 + index * 0.35),
  };
}

export interface CameraShot {
  readonly position: Vec3;
  readonly target: Vec3;
}

interface Keyframe extends CameraShot {
  readonly at: number;
}

/** Camera keyframes for a wide (landscape) viewport, with the object at the origin. */
const KEYFRAMES: readonly Keyframe[] = [
  { at: 0.0, position: [0.2, 0.9, 7.4], target: [0, 0, 0] }, // establishing three-quarter view
  { at: 0.3, position: [0.0, 5.6, 4.4], target: [0, 0, 0] }, // rising toward the top: the disc
  { at: 0.44, position: [0.0, 6.9, 1.9], target: [0, 0, 0] }, // near top-down: the halo
  { at: 0.62, position: [3.8, 1.2, 3.2], target: [-0.45, 0.05, 0] }, // macro on the stacked edges, pushed off-centre so it clears the copy
  { at: 0.8, position: [2.2, 1.7, 5.2], target: [0, 0, 0] }, // pulling back
  { at: 1.0, position: [0.0, 0.5, 8.2], target: [0, 0, 0] }, // calm frontal finale
];

/** Camera position and aim for a scroll progress, eased between keyframes (C1-continuous). */
export function cameraAt(progress: number): CameraShot {
  const p = clamp(progress);
  let i = 0;
  while (i < KEYFRAMES.length - 2 && p > KEYFRAMES[i + 1].at) i++;
  const a = KEYFRAMES[i];
  const b = KEYFRAMES[i + 1];
  const t = smoothstep(a.at, b.at, p);
  return { position: lerpVec3(a.position, b.position, t), target: lerpVec3(a.target, b.target, t) };
}

export interface ObjectBounds {
  readonly left: number;
  readonly right: number;
  readonly bottom: number;
  readonly top: number;
}

/**
 * How far the object can reach on screen in one camera shot, in viewport heights measured from
 * the centre of the projection (x to the right, y up).
 *
 * A ring turns about its own centre, so wherever the choreography puts it, it stays inside the
 * sphere of its outer radius. The union of those seven spheres is a bound that holds for any
 * tilt at any moment: exact where the object is widest, slightly generous elsewhere.
 */
export function objectBounds(shot: CameraShot, progress: number, scale: number, fov: number): ObjectBounds {
  const [cx, cy, cz] = shot.position;
  // Camera axes, built the way `Object3D.lookAt` builds them with +Y up.
  let fx = shot.target[0] - cx;
  let fy = shot.target[1] - cy;
  let fz = shot.target[2] - cz;
  const forward = Math.hypot(fx, fy, fz) || 1;
  fx /= forward;
  fy /= forward;
  fz /= forward;
  let rx = -fz;
  let rz = fx;
  const right = Math.hypot(rx, rz) || 1;
  rx /= right;
  rz /= right;
  const ux = -rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy;

  let left = Infinity;
  let rightmost = -Infinity;
  let bottom = Infinity;
  let top = -Infinity;
  for (let index = 0; index < RING_COUNT; index++) {
    const radius = (ringRadius(index) + RING_HALF_WIDTH) * scale;
    // Centre of the ring as the camera sees it: x to its right, y up, z ahead.
    const px = -cx;
    const py = ringLift(index, progress) * scale - cy;
    const pz = -cz;
    const x = px * rx + pz * rz;
    const y = px * ux + py * uy + pz * uz;
    const z = px * fx + py * fy + pz * fz;
    // The camera is inside the sphere (never on the authored path): there is no bound to give.
    if (z <= radius) return { left: -Infinity, right: Infinity, bottom: -Infinity, top: Infinity };
    // Slopes of the planes through the eye that touch the sphere, on either side.
    const clear = z * z - radius * radius;
    const spanX = radius * Math.sqrt(x * x + clear);
    const spanY = radius * Math.sqrt(y * y + clear);
    left = Math.min(left, (x * z - spanX) / clear);
    rightmost = Math.max(rightmost, (x * z + spanX) / clear);
    bottom = Math.min(bottom, (y * z - spanY) / clear);
    top = Math.max(top, (y * z + spanY) / clear);
  }
  const unit = 2 * Math.tan((fov * Math.PI) / 360);
  return { left: left / unit, right: rightmost / unit, bottom: bottom / unit, top: top / unit };
}

/** Shots that show the object whole: the opening, the rise to the disc and the finale. */
const WHOLE_SHOTS: readonly number[] = [0, 0.1, 0.2, 0.3, 0.37, 0.44, 1];

/** Largest size, in viewport heights, the object takes on screen while it is framed whole. */
function wholeSize(scale: number, fov: number): number {
  let size = 0;
  for (const progress of WHOLE_SHOTS) {
    const bounds = objectBounds(cameraAt(progress), progress, scale, fov);
    size = Math.max(size, bounds.right - bounds.left, bounds.top - bounds.bottom);
  }
  return size;
}

export interface StageLayout {
  /** Wide: the object sits beside the copy. Stacked: above it. */
  readonly mode: 'wide' | 'stacked';
  /** Where the object rests: shift of the scene centre as a fraction of the viewport width (positive = right). */
  readonly shiftX: number;
  /** The same, vertically: fraction of the viewport height (positive = up). */
  readonly shiftY: number;
  /** Scale of the object when the copy leaves enough room for it. */
  readonly scale: number;
  /** Vertical field of view in degrees. */
  readonly fov: number;
  /** Size of the object at that scale while it is framed whole, in viewport heights. */
  readonly whole: number;
}

/** Aspect ratios at which the framing changes. The CSS in story.css uses the same thresholds. */
export const WIDE_ASPECT = 1.15;
export const TALL_ASPECT = 0.8;

/**
 * Screens whose full-screen stage cannot hold the tallest chapter, as a media query. In order:
 * too short for any layout; wide, but narrower than the copy column needs; stacked and short;
 * stacked, short and narrow. In `rem`, so the limits follow the visitor's font size. On these
 * screens the story is shown still: ordinary content that scrolls, with nothing cut off.
 *
 * The `still` variant in src/app/theme.css carries the same list, so the layout is right before
 * the app starts; tests/unit/small-stage.test.ts fails if the two drift apart. The numbers are
 * measured, not chosen: with other copy or type they have to be measured again
 * (tests/e2e/viewports.spec.ts, «cada capítulo cabe en el escenario»).
 */
export const SMALL_STAGE = [
  '(max-height: 25.99rem)',
  '(min-aspect-ratio: 23/20) and (max-width: 49.99rem)',
  '(max-aspect-ratio: 23/20) and (max-height: 33.99rem)',
  '(max-aspect-ratio: 23/20) and (max-width: 22.49rem) and (max-height: 38.49rem)',
].join(', ');

const layout = (mode: StageLayout['mode'], shiftX: number, shiftY: number, scale: number, fov: number): StageLayout => ({
  mode,
  shiftX,
  shiftY,
  scale,
  fov,
  whole: wholeSize(scale, fov),
});

const WIDE_LAYOUT = layout('wide', 0.2, 0, 0.8, 34);
const MID_LAYOUT = layout('stacked', 0, 0.16, 0.72, 42);
const TALL_LAYOUT = layout('stacked', 0, 0.2, 0.66, 50);

/**
 * Framing per viewport shape. The object always stays at the origin, so the camera path is the
 * same everywhere; the *projection* is shifted instead (see `PerspectiveCamera.setViewOffset`).
 * Wide screens: copy on the left, object on the right. Tall screens: object above the copy,
 * smaller and seen through a wider lens. This is the framing when there is room to spare;
 * `stageFrame` adapts it to the room the copy really leaves.
 */
export function stageLayout(aspect: number): StageLayout {
  if (aspect >= WIDE_ASPECT) return WIDE_LAYOUT;
  if (aspect >= TALL_ASPECT) return MID_LAYOUT;
  return TALL_LAYOUT;
}

/**
 * What the page puts on the stage besides the object, measured in the DOM by the hero and given
 * as fractions of the stage (0 = left or top edge, 1 = right or bottom edge).
 */
export interface StageRoom {
  /** Right edge of the copy column. Wide screens: the object stays to its right. */
  readonly copyRight: number;
  /** Line of the chapter rail. Wide screens: the object rests to its left. */
  readonly railLeft: number;
  /** First line of each chapter's copy. Stacked screens: the object stays above the chapter on screen. */
  readonly copyTops: readonly number[];
  /** Bottom edge of the site header, which covers the top of the stage until the page scrolls. */
  readonly headerBottom: number;
}

/** Used until the hero has measured the page (and by anything that frames without a DOM). */
export const DEFAULT_ROOM: StageRoom = {
  copyRight: 0.475,
  railLeft: 0.955,
  copyTops: [0.6, 0.7, 0.66, 0.54],
  headerBottom: 0.09,
};

/** Clear space kept between the object and the copy, as a fraction of the stage. Matches the fade of the scrim. */
const COPY_GAP = 0.03;
/** Clear space kept from the rail, the header and the top edge. */
const EDGE_GAP = 0.008;
/** The object is never drawn smaller than this fraction of its layout scale, however little room there is. */
const MIN_FIT = 0.4;
/** Scroll range over which the header slides away (it hides after 60 % of a screen of scrolling). */
const HEADER_LEAVES: readonly [number, number] = [0.12, 0.2];
/** Scroll it takes to reframe from one chapter's copy to the next, and how far from the change it happens. */
const REFRAME = 0.08;
const REFRAME_LEAD = 0.01;

/**
 * Top edge of the copy that is on screen at `progress`, blended across chapter changes so the
 * framing never jumps. The blend always happens on the side of the roomier chapter: the object
 * makes room before a taller chapter arrives and takes it back only after it has left, whichever
 * way the page is being scrolled.
 */
export function copyTopAt(progress: number, tops: readonly number[]): number {
  const p = clamp(progress);
  let top = tops[0] ?? 1;
  for (let index = 1; index < CHAPTERS.length && index < tops.length; index++) {
    const edge = CHAPTERS[index].range[0];
    const t =
      tops[index] < tops[index - 1]
        ? smoothstep(edge - REFRAME_LEAD - REFRAME, edge - REFRAME_LEAD, p)
        : smoothstep(edge + REFRAME_LEAD, edge + REFRAME_LEAD + REFRAME, p);
    top = lerp(top, tops[index], t);
  }
  return top;
}

export interface StageFrame {
  /** Shift of the projection for this frame, as fractions of the viewport (see `StageLayout`). */
  readonly shiftX: number;
  readonly shiftY: number;
  /** Uniform scale of the object for this frame. */
  readonly scale: number;
  readonly fov: number;
  /** Box the object can reach on screen, as fractions of the stage from its top-left corner. */
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * Framing for one frame: the layout of the viewport shape, fitted to the room the copy leaves.
 *
 * Two rules, the same on both axes. While the object is framed whole it has to fit between the
 * copy and the far edge, so it is drawn smaller when that window is small. When the camera
 * moves in and the object outgrows the window, the picture slides away from the copy and the
 * object leaves by the far side of the screen instead of running under the text.
 */
export function stageFrame(aspect: number, room: StageRoom, progress: number, shot: CameraShot): StageFrame {
  const base = stageLayout(aspect);
  const p = clamp(progress);
  let scale = base.scale;
  let centreX = 0.5 + base.shiftX;
  let centreY = 0.5 - base.shiftY;
  let bounds: ObjectBounds;

  if (base.mode === 'wide') {
    const nearLimit = room.copyRight + COPY_GAP;
    const farLimit = Math.max(nearLimit, room.railLeft - EDGE_GAP);
    scale *= clamp(((farLimit - nearLimit) * aspect) / base.whole, MIN_FIT, 1);
    const half = (base.whole * (scale / base.scale)) / aspect / 2;
    // Rest where the layout wants, if that is inside the window; when it cannot be, the copy wins.
    const rest = Math.max(nearLimit + half, Math.min(centreX, farLimit - half));
    bounds = objectBounds(shot, p, scale, base.fov);
    centreX = Math.max(rest, nearLimit - bounds.left / aspect);
  } else {
    const header = lerp(room.headerBottom, 0, smoothstep(HEADER_LEAVES[0], HEADER_LEAVES[1], p));
    const farLimit = header + EDGE_GAP;
    const nearLimit = Math.max(farLimit, copyTopAt(p, room.copyTops) - COPY_GAP);
    scale *= clamp((nearLimit - farLimit) / base.whole, MIN_FIT, 1);
    const half = (base.whole * (scale / base.scale)) / 2;
    const rest = Math.min(nearLimit - half, Math.max(centreY, farLimit + half));
    bounds = objectBounds(shot, p, scale, base.fov);
    centreY = Math.min(rest, nearLimit + bounds.bottom);
  }

  return {
    shiftX: centreX - 0.5,
    shiftY: 0.5 - centreY,
    scale,
    fov: base.fov,
    left: centreX + bounds.left / aspect,
    right: centreX + bounds.right / aspect,
    top: centreY - bounds.top,
    bottom: centreY - bounds.bottom,
  };
}
