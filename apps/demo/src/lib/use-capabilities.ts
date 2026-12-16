'use client';

import { useSyncExternalStore } from 'react';
import { appStarted } from './boot';
import { SMALL_STAGE } from './story';
import { isWebGLAvailable } from './webgl';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** A media query as an external store. Built once per query: React resubscribes if `subscribe` changes. */
function mediaQueryStore(query: string) {
  return {
    subscribe(onChange: () => void): () => void {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    read: (): boolean => window.matchMedia(query).matches,
  };
}

const reducedMotion = mediaQueryStore(REDUCED_MOTION);
const smallStage = mediaQueryStore(SMALL_STAGE);
const notOnServer = () => false;

/**
 * Whether the visitor asked the system for reduced motion. `false` on the server and during
 * hydration, then the real value — and it updates live if the setting changes.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(reducedMotion.subscribe, reducedMotion.read, notOnServer);
}

/**
 * Whether the screen is too small for the scroll-driven stage (see SMALL_STAGE). `false` on the
 * server and during hydration, then the real value; it follows rotation, resizing and zoom.
 */
export function useSmallStage(): boolean {
  return useSyncExternalStore(smallStage.subscribe, smallStage.read, notOnServer);
}

const subscribeNever = () => () => {};

function canRender3D(): boolean {
  // The boot guard gave up before the app started: the page is already laid out as still
  // content and stays that way.
  if (!appStarted()) return false;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  // Save-Data: the visitor asked for less data, so skip the 3D bundle and keep the still image.
  return connection?.saveData !== true && isWebGLAvailable();
}

/** Whether the real-time scene should be attempted at all. Optimistic on the server. */
export function useCanRender3D(): boolean {
  return useSyncExternalStore(subscribeNever, canRender3D, () => true);
}
