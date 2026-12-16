import { expect, type Page } from '@playwright/test';

export interface Problems {
  console: string[];
  pageErrors: string[];
  failedRequests: string[];
  badResponses: string[];
}

/**
 * The only console message that is ignored. It comes from the GL driver, not from the page:
 * headless Chromium without a GPU draws WebGL with SwiftShader and has to read every frame back
 * to composite it, and the driver reports that as a performance warning. It does not appear on
 * a machine with a real GPU.
 */
const SOFTWARE_GL_NOISE = /GL Driver Message .*GPU stall due to ReadPixels/;

/**
 * Record everything that should never happen on a healthy page. Call before `page.goto`.
 * The `page` fixture in ./fixtures.ts does this for every test; call it yourself only for a
 * page the test creates by hand.
 */
export function watchForProblems(page: Page): Problems {
  const problems: Problems = { console: [], pageErrors: [], failedRequests: [], badResponses: [] };
  page.on('console', (message) => {
    if (message.type() !== 'error' && message.type() !== 'warning') return;
    const text = message.text();
    if (SOFTWARE_GL_NOISE.test(text)) return;
    problems.console.push(`${message.type()}: ${text}`);
  });
  page.on('pageerror', (error) => problems.pageErrors.push(String(error)));
  page.on('requestfailed', (request) =>
    problems.failedRequests.push(`${request.url()} — ${request.failure()?.errorText ?? 'failed'}`),
  );
  page.on('response', (response) => {
    if (response.status() >= 400) problems.badResponses.push(`${response.status()} ${response.url()}`);
  });
  return problems;
}

export function expectNoProblems(problems: Problems): void {
  expect(problems.pageErrors, 'uncaught exceptions').toEqual([]);
  expect(problems.console, 'console errors and warnings').toEqual([]);
  expect(problems.failedRequests, 'failed requests').toEqual([]);
  expect(problems.badResponses, 'HTTP error responses').toEqual([]);
}

/** Wait until the WebGL scene has drawn real frames and the poster has been swapped out. */
export async function waitForScene(page: Page): Promise<void> {
  await expect(page.locator('[data-story]')).toHaveAttribute('data-ready', 'true', { timeout: 30_000 });
  await page.waitForFunction(() => (window.__orbe?.frames ?? 0) > 5);
}

/** Scroll the story track to a progress value between 0 and 1. */
export async function scrollStoryTo(page: Page, progress: number): Promise<void> {
  await page.evaluate((value) => {
    const track = document.querySelector<HTMLElement>('.story-track');
    if (!track) throw new Error('story track not found');
    const top = track.getBoundingClientRect().top + window.scrollY;
    const span = track.offsetHeight - window.innerHeight;
    window.scrollTo(0, Math.round(top + span * value));
  }, progress);
}

/** Chunks of the app itself: what the boot guard watches and what the 3D scene is split into. */
export const isAppChunk = (url: URL): boolean =>
  url.pathname.startsWith('/_next/static/chunks/') && url.pathname.endsWith('.js');

/** Record the URL of every script the page requests. Call before `page.goto`. */
export function watchScripts(page: Page): string[] {
  const requested: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') requested.push(request.url());
  });
  return requested;
}

/**
 * Of the scripts in `requested`, the ones the HTML of the current page does not mention:
 * chunks fetched on demand. On the home page that is the 3D scene and nothing else.
 */
export async function onDemandScripts(page: Page, requested: readonly string[]): Promise<string[]> {
  const html = await (await page.request.get(page.url())).text();
  const mentioned = new Set(
    [...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map((match) => new URL(match[1], page.url()).href),
  );
  return [...new Set(requested)].filter((url) => !mentioned.has(url));
}

export async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

export const TITLES = [
  'La luz, puesta en órbita.',
  'Siete anillos, un solo eje.',
  'Latón macizo, torneado pieza a pieza.',
  'Se fabrica una vez: la tuya.',
];

/** The story as ordinary content: every chapter visible, one after another, and no 3D. */
export async function expectStillStory(page: Page): Promise<void> {
  // Every chapter is ordinary, visible content, one after another.
  let previousBottom = -Infinity;
  for (const title of TITLES) {
    const heading = page.getByRole('heading', { name: title });
    await expect(heading).toBeVisible();
    await expect(heading.locator('xpath=ancestor::article')).toHaveCSS('opacity', '1');
    const box = await heading.boundingBox();
    expect(box, `layout box of "${title}"`).not.toBeNull();
    expect(box!.y, `"${title}" comes after the previous chapter`).toBeGreaterThan(previousBottom);
    previousBottom = box!.y + box!.height;
  }
  await expect(page.locator('.story-poster')).toBeVisible();
  await expect(page.locator('.story-rail')).toBeHidden();
  await expect(page.locator('canvas')).toHaveCount(0);
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
}

/**
 * In still mode nothing is bound to scroll. The chapter marker is the witness: it only moves
 * when a ScrollTrigger from the scroll-driven mode is still alive. The page hydrates in scroll
 * mode and switches afterwards, so this catches a trigger that outlives the switch.
 */
export async function expectStoryIgnoresScroll(page: Page): Promise<void> {
  const end = await page.evaluate(() => {
    const track = document.querySelector<HTMLElement>('.story-track');
    if (!track) throw new Error('story track not found');
    return Math.round(track.getBoundingClientRect().bottom + window.scrollY);
  });
  for (let top = 0; top <= end; top += 200) {
    await page.evaluate(
      (y) =>
        new Promise<void>((resolve) => {
          window.scrollTo(0, y);
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
        }),
      top,
    );
  }
  // A surviving trigger would have reported the last chapter by now; give React time to render it.
  await page.waitForTimeout(300);
  await expect(page.locator('[data-story]')).toHaveAttribute('data-active-chapter', '0');
  await page.evaluate(() => window.scrollTo(0, 0));
}

/**
 * In still mode the 3D scene is not even downloaded. In scroll mode its chunks are requested
 * when the browser is idle, 1.5 s after hydration at the latest: wait past that, then check
 * that the page asked for no script beyond the ones its HTML lists. (story.spec.ts checks the
 * opposite in scroll mode, so this cannot pass just because the measurement sees nothing.)
 */
export async function expectNoSceneDownload(page: Page, requested: readonly string[]): Promise<void> {
  await page.waitForTimeout(2000);
  expect(await onDemandScripts(page, requested), 'scripts fetched on demand').toEqual([]);
  expect(await page.evaluate(() => window.__orbe), 'the 3D scene never starts').toBeUndefined();
}

/** Scroll the story to a progress value and wait until the scene has caught up with it. */
export async function settleStoryAt(page: Page, progress: number): Promise<void> {
  await scrollStoryTo(page, progress);
  await page.waitForFunction(
    (value) => Math.abs((window.__orbe?.progress ?? -1) - value) < 0.004,
    progress,
    { timeout: 15_000 },
  );
}

export interface CopyClearance {
  layout: 'wide' | 'stacked';
  /** Id of the chapter on screen. */
  chapter: string;
  /**
   * Gap in CSS pixels between the box the 3D object can reach (as the scene reports it) and
   * the copy of the chapter on screen: to the right of the column when the layout is wide,
   * above the first line when it is stacked. Negative means the object is under the text.
   */
  clearance: number;
}

/** Where the 3D object is drawn against where the text is. Reads state, not pixels. */
export async function copyClearance(page: Page, wideAspect: number): Promise<CopyClearance> {
  return page.evaluate((wide) => {
    const stage = document.querySelector<HTMLElement>('.story-stage')?.getBoundingClientRect();
    const column = document.querySelector<HTMLElement>('.story-chapters');
    const chapter = column?.querySelector<HTMLElement>('.story-chapter[data-active="true"]');
    const scene = window.__orbe;
    if (!stage || !column || !chapter || !scene) throw new Error('the story is not on the page');
    const copy = column.getBoundingClientRect();
    const id = chapter.dataset.chapter ?? '';
    if (stage.width / stage.height >= wide) {
      return { layout: 'wide' as const, chapter: id, clearance: scene.left * stage.width - (copy.right - stage.left) };
    }
    // offsetTop is the laid-out position: it ignores the slide of the chapter transition.
    const firstLine = copy.top - stage.top + chapter.offsetTop;
    return { layout: 'stacked' as const, chapter: id, clearance: firstLine - scene.bottom * stage.height };
  }, wideAspect);
}

export interface ChapterFit {
  mode: string | undefined;
  stageHeight: number;
  headerHeight: number;
  /** Laid-out top of the highest chapter and bottom of the lowest, from the top of the stage. */
  top: number;
  bottom: number;
}

/** Whether the chapters, as laid out, are inside the stage and below the site header. */
export async function chapterFit(page: Page): Promise<ChapterFit> {
  return page.evaluate(() => {
    const story = document.querySelector<HTMLElement>('[data-story]');
    const stage = document.querySelector<HTMLElement>('.story-stage')?.getBoundingClientRect();
    const column = document.querySelector<HTMLElement>('.story-chapters');
    if (!story || !stage || !column) throw new Error('the story is not on the page');
    const copy = column.getBoundingClientRect();
    const chapters = Array.from(column.querySelectorAll<HTMLElement>('.story-chapter'));
    const tops = chapters.map((chapter) => copy.top - stage.top + chapter.offsetTop);
    return {
      mode: story.dataset.mode,
      stageHeight: stage.height,
      headerHeight: document.querySelector<HTMLElement>('[data-site-header]')?.offsetHeight ?? 0,
      top: Math.min(...tops),
      bottom: Math.max(...tops.map((top, index) => top + chapters[index].offsetHeight)),
    };
  });
}
