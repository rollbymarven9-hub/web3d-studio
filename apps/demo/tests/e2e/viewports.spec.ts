import { WIDE_ASPECT } from '../../src/lib/story';
import { expect, test } from './fixtures';
import {
  TITLES,
  chapterFit,
  copyClearance,
  expectNoSceneDownload,
  expectStillStory,
  expectStoryIgnoresScroll,
  horizontalOverflow,
  settleStoryAt,
  waitForScene,
  watchScripts,
} from './helpers';

/**
 * The hero on screens the two projects do not cover. Each test sets its own viewport, so this
 * file runs once: the `mobile` project leaves it out (playwright.config.ts).
 *
 * The sizes are the ones where the story broke before it was framed from the room the copy
 * leaves, and the limits of SMALL_STAGE (src/lib/story.ts). With other copy or type, measure
 * again and move both.
 */

const size = (width: number, height: number) => ({ width, height });

test.describe('el héroe en otros tamaños de pantalla', () => {
  for (const [width, height, what] of [
    [1024, 768, 'tableta apaisada'],
    [1180, 820, 'tableta apaisada grande'],
    [1280, 1024, 'ventana casi cuadrada, formato ancho'],
    [900, 1000, 'ventana casi cuadrada, formato apilado'],
    [820, 1180, 'tableta vertical'],
    [390, 664, 'móvil con las barras del navegador'],
    [360, 640, 'móvil pequeño'],
  ] as const) {
    test(`${width}×${height} (${what}): el objeto 3D no queda debajo del texto`, async ({ page }) => {
      await page.setViewportSize(size(width, height));
      await page.goto('/');
      await waitForScene(page);
      for (const stop of [0, 0.23, 0.37, 0.63, 0.77, 1]) {
        await settleStoryAt(page, stop);
        const { layout, chapter, clearance } = await copyClearance(page, WIDE_ASPECT);
        expect(clearance, `${layout} layout, chapter "${chapter}", progress ${stop}`).toBeGreaterThanOrEqual(0);
      }
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
    });
  }

  // The smallest screens that keep the scroll-driven stage, on every side of SMALL_STAGE.
  for (const [width, height] of [
    [800, 416],
    [1024, 416],
    [1920, 416],
    [800, 544],
    [360, 544],
    [540, 544],
    [320, 616],
    [320, 737],
  ] as const) {
    test(`${width}×${height}: cada capítulo cabe en el escenario`, async ({ page }) => {
      await page.setViewportSize(size(width, height));
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-js', 'ready');
      const fit = await chapterFit(page);
      expect(fit.mode).toBe('scroll');
      expect(fit.top, 'no chapter starts under the site header').toBeGreaterThanOrEqual(fit.headerHeight);
      expect(fit.bottom, 'no chapter ends below the stage').toBeLessThanOrEqual(fit.stageHeight);
      expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
      // The scene is on its way: let it arrive, so the test does not end on a request in flight.
      await waitForScene(page);
    });
  }

  for (const [width, height, what] of [
    [667, 375, 'móvil pequeño en horizontal'],
    [844, 390, 'móvil en horizontal'],
    [683, 325, 'portátil ampliado al 200 %'],
    [799, 600, 'ventana ancha y estrecha'],
    [320, 454, 'móvil estrecho'],
    [360, 540, 'móvil bajo'],
  ] as const) {
    test(`${width}×${height} (${what}): historia estática y completa`, async ({ page }) => {
      const requested = watchScripts(page);
      await page.setViewportSize(size(width, height));
      await page.goto('/');
      await expect(page.locator('html')).toHaveAttribute('data-js', 'ready');
      await expect(page.locator('[data-story]')).toHaveAttribute('data-mode', 'still');
      await expectStillStory(page);
      // The first screen says what the page is about: the title starts on it.
      const title = await page.getByRole('heading', { level: 1 }).boundingBox();
      expect(title, 'layout box of the title').not.toBeNull();
      expect(title!.y, 'the title starts on the first screen').toBeLessThan(height);
      await expectNoSceneDownload(page, requested);
      await expectStoryIgnoresScroll(page);
    });
  }

  test('girar el móvil: del escenario a la historia estática y de vuelta', async ({ page }) => {
    await page.setViewportSize(size(390, 664));
    await page.goto('/');
    await waitForScene(page);
    const story = page.locator('[data-story]');
    await expect(story).toHaveAttribute('data-mode', 'scroll');

    await page.setViewportSize(size(664, 390));
    await expect(story).toHaveAttribute('data-mode', 'still');
    await expect(story).toHaveAttribute('data-ready', 'false');
    await expectStillStory(page);
    await expectStoryIgnoresScroll(page);

    await page.setViewportSize(size(390, 664));
    await expect(story).toHaveAttribute('data-mode', 'scroll');
    await expect(page.locator('canvas')).toHaveCount(1);
    // A new scene: it has to announce itself again before the poster gives way to it.
    await waitForScene(page);
    await settleStoryAt(page, 0.37);
    await expect(story).toHaveAttribute('data-active-chapter', '1');
    await expect(page.getByRole('heading', { name: TITLES[1] })).toBeVisible();
    const { clearance } = await copyClearance(page, WIDE_ASPECT);
    expect(clearance, 'the object is framed for the upright screen again').toBeGreaterThanOrEqual(0);
  });
});
