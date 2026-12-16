/**
 * Shared hero plumbing: the two media queries the hero's CSS and JavaScript must agree on,
 * the mapping from scroll through the hero track to a 0..1 progress value, and the switch
 * between the text "beats" that sit on top of the canvas.
 */

/**
 * The pinned, scroll-driven hero is only used where this matches; everywhere else the hero is
 * ordinary content with every beat visible. Identical to the @media guard in sections.css.
 */
export const LIVE_QUERY = '(scripting: enabled) and (prefers-reduced-motion: no-preference) and (min-height: 36rem)';

/** Copy in a column on the left with the object beside it; otherwise copy below the object. Identical to sections.css. */
export const WIDE_QUERY = '(min-width: 55rem) and (min-aspect-ratio: 1/1)';

export function bindHeroScroll(hero, { ScrollTrigger, onProgress }) {
  const beats = [...hero.querySelectorAll('[data-beat]')];
  let active = -1;

  const setBeat = (progress) => {
    const i = Math.min(beats.length - 1, Math.floor(progress * beats.length * 0.999));
    if (i === active) return;
    active = i;
    beats.forEach((beat, k) => beat.classList.toggle('is-active', k === i));
  };

  setBeat(0);
  return ScrollTrigger.create({
    trigger: hero,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      onProgress(self.progress);
      setBeat(self.progress);
    },
  });
}

/** Read a CSS custom property from :root as a trimmed string. */
export function cssVar(name, fallback = '') {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

/** Run `fn(visible)` whenever the element enters or leaves the viewport. */
export function onVisibility(el, fn) {
  const io = new IntersectionObserver(([entry]) => fn(entry.isIntersecting), { rootMargin: '10%' });
  io.observe(el);
  return () => io.disconnect();
}

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const smoothstep = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
