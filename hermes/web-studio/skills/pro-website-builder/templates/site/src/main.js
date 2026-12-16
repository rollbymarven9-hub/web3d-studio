import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/instrument-sans';
import './styles/tokens.css';
import './styles/base.css';
import './styles/sections.css';
import { initMotion, initNav } from './motion.js';
import { LIVE_QUERY } from './hero/shared.js';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const heroLoaders = {
  three: () => import('./hero/three-hero.js'),
  scrub: () => import('./hero/scrub-hero.js'),
  static: () => import('./hero/static-hero.js'),
};

async function boot() {
  const motion = initMotion({ reduced });
  initNav(motion);

  const hero = document.querySelector('[data-hero]');
  if (!hero) return;
  const stage = hero.querySelector('[data-hero-stage]');
  const nav = document.querySelector('[data-nav]');
  const beats = [...hero.querySelectorAll('[data-beat]')];
  const liveQuery = window.matchMedia(LIVE_QUERY);
  let kind = hero.dataset.hero in heroLoaders ? hero.dataset.hero : 'static';

  let controller = null;

  // Live (pinned stage, one beat at a time) only where the CSS allows it, every beat fits the
  // stage below the nav and the picture has room beside or above the copy. Text that a pinned
  // stage cuts off cannot be scrolled to, and a pinned stage with nothing to show is a long
  // scroll for nothing: either sends the hero to its still layout, [data-still], with every
  // beat visible.
  const fitsLive = () => {
    if (kind === 'static' || !liveQuery.matches) return false;
    hero.removeAttribute('data-still'); // measured in the live layout; nothing is painted in between
    const room = stage.clientHeight - (nav?.offsetHeight ?? 0);
    const fits = beats.every((beat) => beat.offsetHeight - parseFloat(getComputedStyle(beat).paddingTop) <= room);
    return fits && (controller?.hasRoom?.() ?? true);
  };

  let live = fitsLive();
  hero.toggleAttribute('data-still', !live);

  // A rotated phone, a resized window, zoom or late fonts can change the answer.
  const update = () => {
    const next = fitsLive();
    hero.toggleAttribute('data-still', !next);
    if (next === live) return;
    live = next;
    controller?.setLive(live);
    motion.ScrollTrigger.refresh();
  };

  try {
    const mod = await heroLoaders[kind]();
    controller = await mod.mount(hero, { live, reduced, ...motion });
    update(); // the controller has a say now: it knows whether the picture has room
  } catch (err) {
    // Never leave a blank hero: drop to the CSS-only version.
    console.warn('[hero] falling back to static:', err);
    kind = 'static';
    live = false;
    hero.dataset.hero = 'static';
    hero.setAttribute('data-still', '');
  }
  motion.ScrollTrigger.refresh();

  let frame = 0;
  const schedule = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(update);
  };
  window.addEventListener('resize', schedule);
  liveQuery.addEventListener('change', schedule);
  document.fonts?.ready.then(schedule);
}

boot().catch((err) => {
  // Without the script nothing can drive the pinned stage: show the hero as plain content.
  console.error(err);
  document.documentElement.setAttribute('data-hero-still', '');
});
