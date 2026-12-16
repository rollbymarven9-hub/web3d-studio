import { DEFAULT_ROOM } from './story';

/**
 * State shared between the DOM and the WebGL scene.
 *
 * GSAP ScrollTrigger and the pointer handler write here; the render loop reads it every frame.
 * It is deliberately not React state: updating state on every scroll event would re-render the
 * tree 60 times a second.
 */
export const storyProgress = {
  /** Raw scroll progress through the story track, 0..1. */
  target: 0,
  /** Normalised pointer position, -1..1 on both axes. */
  pointerX: 0,
  pointerY: 0,
  /** Index into FINISHES of the finish the visitor picked. */
  finish: 0,
  /** Room the copy leaves on the stage, measured by the hero whenever the layout changes. */
  room: DEFAULT_ROOM,
};

export interface SceneStats {
  /** Frames rendered since the canvas mounted. */
  frames: number;
  drawCalls: number;
  triangles: number;
  /** Smoothed scroll progress the scene is currently showing. */
  progress: number;
  /** Id of the finish currently applied to the rings. */
  finish: string;
  /** Device pixel ratio the renderer is using right now. */
  dpr: number;
  /** Scale the object is drawn at, after fitting it to the room the copy leaves. */
  scale: number;
  /** Box the object can reach on screen, as fractions of the stage from its top-left corner. */
  left: number;
  top: number;
  right: number;
  bottom: number;
  ready: boolean;
}

/** Live renderer counters, exposed on `window.__orbe` for QA and end-to-end tests. */
export const sceneStats: SceneStats = {
  frames: 0,
  drawCalls: 0,
  triangles: 0,
  progress: 0,
  finish: '',
  dpr: 1,
  scale: 0,
  left: 0,
  top: 0,
  right: 0,
  bottom: 0,
  ready: false,
};

declare global {
  interface Window {
    __orbe?: SceneStats;
  }
}
