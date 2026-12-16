import { WIDE_ASPECT } from '../../src/lib/story';
import { expect, test } from './fixtures';
import {
  copyClearance,
  horizontalOverflow,
  onDemandScripts,
  scrollStoryTo,
  settleStoryAt,
  waitForScene,
  watchScripts,
} from './helpers';

test.describe('historia 3D', () => {
  test('carga sin errores y la escena dibuja geometría real', async ({ page }) => {
    const requested = watchScripts(page);
    await page.goto('/');

    // The headline is server-rendered: it must be there before any 3D code arrives.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('La luz, puesta en órbita.');
    await waitForScene(page);
    await expect(page.locator('html'), 'the app told the boot guard it started').toHaveAttribute('data-js', 'ready');
    // The scene is not in the HTML: it arrives as chunks fetched on demand. The still modes
    // (fallbacks.spec.ts) assert that this list is empty.
    expect((await onDemandScripts(page, requested)).length, '3D chunks fetched on demand').toBeGreaterThan(0);

    const before = await page.evaluate(() => ({ ...window.__orbe! }));
    await page.waitForTimeout(1000);
    const after = await page.evaluate(() => ({ ...window.__orbe! }));

    expect(after.frames, 'the render loop keeps running').toBeGreaterThan(before.frames);
    expect(after.triangles, 'rings, beads and core are drawn').toBeGreaterThan(10_000);
    expect(after.drawCalls).toBeGreaterThan(10);
    expect(after.drawCalls, 'draw-call budget').toBeLessThan(60);
    expect(after.dpr).toBeLessThanOrEqual(2);

    await expect(page.locator('canvas')).toHaveCount(1);
    expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  });

  test('los capítulos y la cámara siguen al scroll', async ({ page }) => {
    await page.goto('/');
    await waitForScene(page);
    const story = page.locator('[data-story]');
    const titles = [
      'La luz, puesta en órbita.',
      'Siete anillos, un solo eje.',
      'Latón macizo, torneado pieza a pieza.',
      'Se fabrica una vez: la tuya.',
    ];
    const stops = [0.05, 0.37, 0.63, 0.92];

    for (let index = 0; index < stops.length; index++) {
      await scrollStoryTo(page, stops[index]);
      await expect(story).toHaveAttribute('data-active-chapter', String(index));
      const heading = page.getByRole('heading', { name: titles[index] });
      await expect(heading).toBeVisible();
      await expect(heading.locator('xpath=ancestor::article')).toHaveCSS('opacity', '1');
      // The scene eases toward the scroll position instead of jumping to it.
      await expect
        .poll(() => page.evaluate(() => window.__orbe?.progress ?? -1), { timeout: 10_000 })
        .toBeCloseTo(stops[index], 1);
    }

    // Only one chapter is on screen at a time.
    await expect(page.getByRole('heading', { level: 1 }).locator('xpath=ancestor::article')).toHaveCSS('opacity', '0');
  });

  test('el selector de acabado cambia el material del modelo', async ({ page }) => {
    await page.goto('/');
    await waitForScene(page);
    await scrollStoryTo(page, 0.92);
    await expect(page.locator('[data-story]')).toHaveAttribute('data-active-chapter', '3');

    expect(await page.evaluate(() => window.__orbe?.finish)).toBe('pulido');
    await page.getByText('Níquel negro', { exact: true }).click();
    await expect(page.getByRole('radio', { name: 'Níquel negro' })).toBeChecked();
    await expect.poll(() => page.evaluate(() => window.__orbe?.finish)).toBe('niquel');
    await expect(page.locator('.finish-note')).toHaveText('Reflejo frío y profundo.');
  });

  test('el carril de capítulos se puede usar con teclado', async ({ page }) => {
    await page.goto('/');
    await waitForScene(page);
    const third = page.getByRole('button', { name: /Capítulo 3 de 4/ });
    await third.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-story]')).toHaveAttribute('data-active-chapter', '2');
    await expect(third).toHaveAttribute('aria-current', 'step');
  });

  test('el foco nunca cae en un capítulo que no se ve', async ({ page }) => {
    await page.goto('/');
    await waitForScene(page);
    await expect(page.locator('[data-story]')).toHaveAttribute('data-active-chapter', '0');
    // The finish picker lives in the last chapter, which is not on screen yet.
    await page.getByRole('radio', { name: 'Latón pulido' }).focus();
    await expect(page.locator('[data-story]')).toHaveAttribute('data-active-chapter', '3');
    await expect(page.locator('[data-chapter="encargo"]')).toHaveCSS('opacity', '1');
  });

  test('el objeto 3D nunca queda debajo del texto', async ({ page }) => {
    await page.goto('/');
    await waitForScene(page);
    // Either side of every chapter change, and the middle of every chapter.
    for (const stop of [0, 0.12, 0.23, 0.25, 0.37, 0.49, 0.51, 0.63, 0.75, 0.77, 0.9, 1]) {
      await settleStoryAt(page, stop);
      const { layout, chapter, clearance } = await copyClearance(page, WIDE_ASPECT);
      expect(clearance, `${layout} layout, chapter "${chapter}", progress ${stop}`).toBeGreaterThanOrEqual(0);
    }
  });

  test('el póster está donde aparece la escena', async ({ page }) => {
    await page.goto('/');
    await waitForScene(page);
    const { poster, scene } = await page.evaluate(() => {
      const stage = document.querySelector<HTMLElement>('.story-stage')!.getBoundingClientRect();
      const box = document.querySelector<SVGElement>('.story-poster')!.getBoundingClientRect();
      const orbe = window.__orbe!;
      return {
        poster: {
          x: (box.left + box.width / 2 - stage.left) / stage.width,
          y: (box.top + box.height / 2 - stage.top) / stage.height,
          // The outer ring of the drawing spans 0.78 of its box (Poster.tsx: r 308 in a box of 800).
          size: box.width * 0.78,
        },
        scene: {
          x: (orbe.left + orbe.right) / 2,
          y: (orbe.top + orbe.bottom) / 2,
          // The box is what the rings can reach; at the top of the page they fill about 0.75 of it.
          size: Math.max((orbe.right - orbe.left) * stage.width, (orbe.bottom - orbe.top) * stage.height) * 0.75,
        },
      };
    });
    // Loose on purpose: the poster is a drawing, not a render. This catches it drifting away
    // when the copy changes and the scene is reframed around the new text.
    expect(Math.abs(poster.x - scene.x), 'horizontal distance, in stage widths').toBeLessThan(0.04);
    expect(Math.abs(poster.y - scene.y), 'vertical distance, in stage heights').toBeLessThan(0.04);
    expect(poster.size / scene.size, 'size of the poster against the scene').toBeGreaterThan(0.8);
    expect(poster.size / scene.size, 'size of the poster against the scene').toBeLessThan(1.25);
  });

  test('deja de renderizar cuando la historia sale de pantalla', async ({ page }) => {
    await page.goto('/');
    await waitForScene(page);
    await page.locator('#ficha').scrollIntoViewIfNeeded();
    await page.evaluate(() => document.querySelector('#proceso')?.scrollIntoView());
    await page.waitForTimeout(800);
    const first = await page.evaluate(() => window.__orbe?.frames ?? 0);
    await page.waitForTimeout(800);
    const second = await page.evaluate(() => window.__orbe?.frames ?? 0);
    expect(second, 'no frames are drawn while the hero is off screen').toBe(first);
  });
});
