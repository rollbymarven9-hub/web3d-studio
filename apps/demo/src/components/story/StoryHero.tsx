'use client';

import dynamic from 'next/dynamic';
import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { FINISHES } from '@/lib/finishes';
import { ScrollTrigger, useGSAP } from '@/lib/gsap';
import { storyProgress } from '@/lib/progress-store';
import { scrollToY } from '@/lib/scroll';
import { site } from '@/lib/site';
import { CHAPTERS, chapterAnchor, chapterAt } from '@/lib/story';
import { useCanRender3D, usePrefersReducedMotion, useSmallStage } from '@/lib/use-capabilities';
import { Poster } from './Poster';

// three.js, React Three Fiber and the scene live in their own chunk, fetched after first paint.
const StoryCanvas = dynamic(() => import('./StoryCanvas'), { ssr: false });

/** If anything in the 3D tree throws, drop to the still image instead of breaking the page. */
class CanvasBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * Scroll-driven product story.
 *
 * Scroll mode: a tall track with a sticky stage. Scrolling moves the 3D camera and swaps the
 * chapter that is on screen. Still mode (reduced motion, a screen too small for the stage, no
 * WebGL, Save-Data, or a runtime failure): the same four chapters as ordinary stacked content
 * next to a static image. All text is server-rendered either way.
 */
export function StoryHero() {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState(false);
  const [wanted, setWanted] = useState(false);
  const [ready, setReady] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const [finish, setFinish] = useState(0);

  const reducedMotion = usePrefersReducedMotion();
  const smallStage = useSmallStage();
  const capable = useCanRender3D();
  const still = reducedMotion || smallStage || !capable || failed;

  // Scroll position -> shared progress (read by the scene) and the active chapter (React state,
  // changed only when the chapter actually changes: four updates per full scroll, not thousands).
  useGSAP(
    () => {
      if (still || !track.current) {
        storyProgress.target = 0;
        return;
      }
      ScrollTrigger.create({
        trigger: track.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          storyProgress.target = self.progress;
          const next = chapterAt(self.progress);
          if (next !== activeRef.current) {
            activeRef.current = next;
            setActive(next);
          }
        },
      });
    },
    // `still` settles after hydration (and flips if the WebGL context is lost, or when the
    // screen is turned or resized across the small-stage limits). Without revertOnUpdate,
    // useGSAP keeps the trigger of the previous mode alive until unmount.
    { dependencies: [still], revertOnUpdate: true },
  );

  // Tell the scene how much room the copy leaves: it frames the object in what is left
  // (`stageFrame` in lib/story). Measured again whenever the stage or a chapter changes size.
  useEffect(() => {
    const node = stage.current;
    const column = node?.querySelector<HTMLElement>('.story-chapters');
    if (still || !node || !column) return;
    const chapters = Array.from(column.querySelectorAll<HTMLElement>('.story-chapter'));
    const mark = node.querySelector<HTMLElement>('.story-rail button');
    const header = document.querySelector<HTMLElement>('[data-site-header]');
    const measure = () => {
      const box = node.getBoundingClientRect();
      if (box.width === 0 || box.height === 0) return;
      const copy = column.getBoundingClientRect();
      const rail = mark?.getBoundingClientRect();
      storyProgress.room = {
        copyRight: (copy.right - box.left) / box.width,
        railLeft: rail ? (rail.left + rail.width / 2 - box.left) / box.width : 1,
        // offsetTop is the laid-out position: it ignores the slide of the chapter transition.
        copyTops: chapters.map((chapter) => (copy.top - box.top + chapter.offsetTop) / box.height),
        headerBottom: (header?.offsetHeight ?? 0) / box.height,
      };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    for (const chapter of chapters) observer.observe(chapter);
    return () => observer.disconnect();
  }, [still]);

  // Ask for the 3D chunk once the browser is idle.
  useEffect(() => {
    if (still) return;
    const start = () => setWanted(true);
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(start, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(start, 250);
    return () => window.clearTimeout(id);
  }, [still]);

  // Stop rendering frames while the hero is scrolled out of view.
  useEffect(() => {
    const node = track.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Subtle camera parallax, only for devices with a real pointer.
  useEffect(() => {
    if (still || !window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (event: PointerEvent) => {
      storyProgress.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
      storyProgress.pointerY = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      storyProgress.pointerX = 0;
      storyProgress.pointerY = 0;
    };
  }, [still]);

  const goToChapter = useCallback((index: number, immediate = false) => {
    const node = track.current;
    if (!node) return;
    const top = node.getBoundingClientRect().top + window.scrollY;
    const span = node.offsetHeight - window.innerHeight;
    scrollToY(top + chapterAnchor(index) * span, { immediate });
  }, []);

  const pickFinish = useCallback((index: number) => {
    storyProgress.finish = index;
    setFinish(index);
  }, []);

  const handleReady = useCallback(() => setReady(true), []);
  // The canvas leaves whenever the story turns still (a phone turned on its side, for one) and
  // comes back as a new scene: the poster has to cover for it again until that one is ready.
  const handleGone = useCallback(() => setReady(false), []);
  const handleFailure = useCallback(() => {
    setFailed(true);
    setReady(false);
  }, []);

  const show3d = wanted && !still;

  return (
    <section
      id="historia"
      className="story"
      aria-label={`${site.product}: presentación`}
      data-story
      data-mode={still ? 'still' : 'scroll'}
      data-ready={show3d && ready}
      data-active-chapter={active}
      style={{ '--finish': FINISHES[finish].color } as CSSProperties}
    >
      <div ref={track} className="story-track">
        <div ref={stage} className="story-stage">
          <div className="story-visual" aria-hidden="true">
            <div className="story-backdrop" />
            <Poster className="story-poster" />
            {show3d && (
              <CanvasBoundary onError={handleFailure}>
                <StoryCanvas running={onScreen} onReady={handleReady} onGone={handleGone} onLost={handleFailure} />
              </CanvasBoundary>
            )}
          </div>

          <div className="story-copy">
            <div className="story-chapters">
              {CHAPTERS.map((chapter, index) => {
                const Heading = index === 0 ? 'h1' : 'h2';
                const last = index === CHAPTERS.length - 1;
                return (
                  <article
                    key={chapter.id}
                    className="story-chapter"
                    data-chapter={chapter.id}
                    data-active={still || index === active}
                    // Keyboard users can tab into a chapter that is not on screen yet:
                    // bring it into view so focus is never on something invisible.
                    onFocusCapture={() => {
                      if (!still && index !== activeRef.current) goToChapter(index, true);
                    }}
                  >
                    <p className="story-eyebrow">{chapter.eyebrow}</p>
                    <Heading className={index === 0 ? 'story-title story-title-lead' : 'story-title'}>
                      {chapter.title}
                    </Heading>
                    <p className="story-body">{chapter.body}</p>

                    {index === 0 && (
                      <div className="story-actions">
                        <a className="button button-solid" href="#encargo">
                          Reservar la mía
                        </a>
                        <a className="button button-quiet" href="#ficha">
                          Ver ficha técnica
                        </a>
                      </div>
                    )}

                    {last && (
                      <fieldset className="finish-picker">
                        <legend>Acabado</legend>
                        <div className="finish-options">
                          {FINISHES.map((option, optionIndex) => (
                            <label key={option.id} className="finish-option">
                              <input
                                type="radio"
                                name="acabado"
                                value={option.id}
                                checked={finish === optionIndex}
                                onChange={() => pickFinish(optionIndex)}
                              />
                              <span
                                className="finish-swatch"
                                style={{ '--swatch': option.color } as CSSProperties}
                                aria-hidden="true"
                              />
                              <span>{option.label}</span>
                            </label>
                          ))}
                        </div>
                        <p className="finish-note" aria-live="polite">
                          {FINISHES[finish].note}
                        </p>
                      </fieldset>
                    )}
                  </article>
                );
              })}
            </div>
          </div>

          <nav className="story-rail" aria-label="Capítulos de la presentación">
            <ol>
              {CHAPTERS.map((chapter, index) => (
                <li key={chapter.id}>
                  <button
                    type="button"
                    aria-current={index === active ? 'step' : undefined}
                    aria-label={`Capítulo ${index + 1} de ${CHAPTERS.length}: ${chapter.title}`}
                    onClick={() => goToChapter(index)}
                  />
                </li>
              ))}
            </ol>
          </nav>

          <p className="story-hint" aria-hidden="true" data-visible={active === 0}>
            Desplázate
          </p>
        </div>
      </div>
    </section>
  );
}
