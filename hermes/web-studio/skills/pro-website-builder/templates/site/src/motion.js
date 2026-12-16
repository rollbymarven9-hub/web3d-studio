import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

/**
 * Smooth scroll + scroll-triggered reveals, counters and parallax.
 * With reduced motion nothing is hidden or animated: content is simply there.
 */
export function initMotion({ reduced }) {
  let lenis = null;
  if (reduced) return { gsap, ScrollTrigger, lenis };

  document.documentElement.classList.add('motion');

  lenis = new Lenis({ lerp: 0.11, anchors: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) =>
      gsap.to(els, { opacity: 1, y: 0, duration: 0.95, ease: 'power3.out', stagger: 0.09, overwrite: true }),
  });

  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count) || 0;
    const state = { v: 0 };
    gsap.to(state, {
      v: end,
      duration: 1.6,
      ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      onUpdate: () => { el.textContent = Math.round(state.v); },
    });
  });

  document.querySelectorAll('[data-parallax]').forEach((el) => {
    gsap.fromTo(el, { '--py': '-36px' }, {
      '--py': '36px',
      ease: 'none',
      scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  return { gsap, ScrollTrigger, lenis };
}

/** Nav: glass background once scrolled, hides on scroll down, returns on scroll up. */
export function initNav({ ScrollTrigger }) {
  const nav = document.querySelector('[data-nav]');
  if (!nav) return;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => {
      const y = self.scroll();
      nav.classList.toggle('is-stuck', y > 24);
      nav.classList.toggle('is-hidden', self.direction === 1 && y > window.innerHeight * 0.9);
    },
  });
}
