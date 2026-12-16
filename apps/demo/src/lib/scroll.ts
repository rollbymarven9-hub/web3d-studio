import type Lenis from 'lenis';

/**
 * Handle to the smooth-scroll instance, set by <MotionRoot /> while it is active.
 * It stays `null` when the visitor prefers reduced motion, and everything falls back to
 * native scrolling.
 */
export const scrollRuntime: { lenis: Lenis | null } = { lenis: null };

/** Scroll the page to an absolute Y position, smoothly when smooth scrolling is active. */
export function scrollToY(y: number, options: { immediate?: boolean } = {}): void {
  const top = Math.max(0, Math.round(y));
  if (scrollRuntime.lenis) {
    scrollRuntime.lenis.scrollTo(top, { immediate: options.immediate, duration: 1.4 });
  } else {
    window.scrollTo({ top, behavior: 'auto' });
  }
}
