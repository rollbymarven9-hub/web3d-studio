'use client';

import Lenis from 'lenis';
import { usePathname } from 'next/navigation';
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap';
import { scrollRuntime } from '@/lib/scroll';

/**
 * Page-level motion, set up once per page.
 *
 * Markup opts in with data attributes, so sections stay server components:
 *   data-reveal        fade and rise when scrolled into view
 *   data-count="62"    count up to the number when it appears
 *   data-words         scrub the opacity of its [data-word] children with scroll
 *   data-draw          draw an SVG stroke (the element needs pathLength="1" and a
 *                      stroke-dasharray of 1, which `.blueprint [data-draw]` gives it)
 *   data-grow-x        grow horizontally with scroll
 *   data-spotlight     track the pointer in --mx / --my
 *
 * The sections never wait for this component: their CSS hides nothing, so without JavaScript,
 * or with reduced motion, everything is simply visible. Initial hidden states are applied here,
 * and only to content below the fold.
 */
export function MotionRoot() {
  // This component lives in the root layout, which survives client-side navigation. The
  // selectors below are resolved when the effect runs, so it has to run again for each page:
  // otherwise a page reached through <Link> keeps the triggers of the one before it.
  const pathname = usePathname();

  useGSAP(() => {
    const header = document.querySelector<HTMLElement>('[data-site-header]');
    const media = gsap.matchMedia();

    // Not motion: the header gets a solid backdrop once content scrolls under it.
    if (header) {
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => {
          header.dataset.scrolled = String(self.scroll() > 24);
        },
      });
    }

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.11 });
      scrollRuntime.lenis = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      if (header) {
        ScrollTrigger.create({
          start: 0,
          end: 'max',
          onUpdate: (self) => {
            // Get out of the way while reading down, come back on the way up.
            header.dataset.hidden = String(self.direction === 1 && self.scroll() > window.innerHeight * 0.6);
          },
        });
      }

      const fold = window.innerHeight * 0.92;
      const reveals = gsap.utils
        .toArray<HTMLElement>('[data-reveal]')
        .filter((element) => element.getBoundingClientRect().top > fold);
      // A page may have nothing to reveal below the fold (the 404 page): GSAP warns in the
      // console when it is handed an empty target list, so it is not called at all then.
      if (reveals.length > 0) {
        gsap.set(reveals, { opacity: 0, y: 28 });
        ScrollTrigger.batch(reveals, {
          start: 'top 88%',
          once: true,
          onEnter: (batch) =>
            gsap.to(batch, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', stagger: 0.09, overwrite: true }),
        });
      }

      const counters = gsap.utils.toArray<HTMLElement>('[data-count]');
      counters.forEach((element) => {
        const end = Number(element.dataset.count);
        if (!Number.isFinite(end)) return;
        const counter = { value: 0 };
        element.textContent = '0';
        gsap.to(counter, {
          value: end,
          duration: 1.6,
          ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 90%', once: true },
          onUpdate: () => {
            element.textContent = String(Math.round(counter.value));
          },
        });
      });

      gsap.utils.toArray<HTMLElement>('[data-words]').forEach((block) => {
        gsap.fromTo(
          block.querySelectorAll('[data-word]'),
          // Words that are not lit yet stay at 0.42: about 3.5:1 against the background, above
          // the 3:1 that WCAG AA asks of large text, so the sentence is readable at any moment.
          { opacity: 0.42 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.1,
            scrollTrigger: { trigger: block, start: 'top 82%', end: 'bottom 55%', scrub: 0.6 },
          },
        );
      });

      gsap.utils.toArray<SVGGeometryElement>('[data-draw]').forEach((path) => {
        gsap.fromTo(
          path,
          { strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            duration: 1.8,
            ease: 'power2.inOut',
            scrollTrigger: { trigger: path, start: 'top 85%', once: true },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>('[data-grow-x]').forEach((line) => {
        gsap.fromTo(
          line,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: { trigger: line, start: 'top 85%', end: 'top 40%', scrub: 0.5 },
          },
        );
      });

      const onPointerMove = (event: PointerEvent) => {
        const card = (event.target as Element | null)?.closest<HTMLElement>('[data-spotlight]');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        card.style.setProperty('--my', `${event.clientY - rect.top}px`);
      };
      document.addEventListener('pointermove', onPointerMove, { passive: true });

      // Web fonts change text metrics: measure trigger positions again once they are in.
      let cancelled = false;
      document.fonts.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh();
      });

      return () => {
        cancelled = true;
        document.removeEventListener('pointermove', onPointerMove);
        gsap.ticker.remove(tick);
        // Back to GSAP's defaults, which lagSmoothing(0) replaced while Lenis drove the ticker.
        gsap.ticker.lagSmoothing(500, 33);
        lenis.destroy();
        scrollRuntime.lenis = null;
        if (header) delete header.dataset.hidden;
        counters.forEach((element) => {
          if (element.dataset.count) element.textContent = element.dataset.count;
        });
      };
    });
    // revertOnUpdate: with dependencies and without it, useGSAP only cleans up at unmount.
  }, { dependencies: [pathname], revertOnUpdate: true });

  return null;
}
