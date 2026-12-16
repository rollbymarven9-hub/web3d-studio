import { expect, problemsOf, test } from './fixtures';
import {
  expectNoProblems,
  expectNoSceneDownload,
  expectStillStory,
  expectStoryIgnoresScroll,
  isAppChunk,
  watchForProblems,
  watchScripts,
} from './helpers';

test.describe('modos alternativos', () => {
  test('movimiento reducido: historia estática, sin WebGL ni scroll suave', async ({ page }) => {
    const requested = watchScripts(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('[data-story]')).toHaveAttribute('data-mode', 'still');
    await expectStillStory(page);
    await expectNoSceneDownload(page, requested);
    expect(await page.evaluate(() => document.documentElement.classList.contains('lenis'))).toBe(false);
    await expectStoryIgnoresScroll(page);

    // Below-the-fold content is simply there: nothing waits for an animation.
    await page.evaluate(() => document.getElementById('ficha')?.scrollIntoView());
    await expect(page.locator('#ficha h2')).toHaveCSS('opacity', '1');
    await expect(page.locator('[data-count="2700"]')).toHaveText('2700');
  });

  test('sin WebGL: se muestra la imagen fija y todo el contenido', async ({ page }) => {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl') return null;
        return (original as (...args: unknown[]) => unknown).call(this, type, ...rest);
      } as typeof HTMLCanvasElement.prototype.getContext;
    });
    const requested = watchScripts(page);
    await page.goto('/');
    await expect(page.locator('[data-story]')).toHaveAttribute('data-mode', 'still');
    await expectStillStory(page);
    await expectNoSceneDownload(page, requested);
    await expectStoryIgnoresScroll(page);
  });

  test('ahorro de datos: no se descarga la escena 3D', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'connection', {
        configurable: true,
        get: () => ({ saveData: true }),
      });
    });
    const requested = watchScripts(page);
    await page.goto('/');
    await expect(page.locator('[data-story]')).toHaveAttribute('data-mode', 'still');
    await expectStillStory(page);
    await expectNoSceneDownload(page, requested);
    await expectStoryIgnoresScroll(page);
  });

  test('sin JavaScript: el contenido completo sigue siendo legible', async ({ browser }, testInfo) => {
    const context = await browser.newContext({
      javaScriptEnabled: false,
      viewport: testInfo.project.use.viewport ?? undefined,
      baseURL: testInfo.project.use.baseURL,
    });
    const page = await context.newPage();
    // This page is not the `page` fixture, so it is watched by hand.
    const problems = watchForProblems(page);
    await page.goto('/');
    await expectStillStory(page);
    for (const id of ['manifiesto', 'ficha', 'proceso', 'encargo']) {
      await expect(page.locator(`#${id} h2`).first()).toBeVisible();
    }
    await expect(page.locator('[data-count="62"]')).toHaveText('62');

    // With scripting off, Chromium still starts fetching <link rel="preload" as="script"> and then
    // refuses it, reporting the reason as "csp". It is not this site's policy: the same file
    // loads in every other test. Those preloads are the only failures allowed here.
    const preloads = await page
      .locator('link[rel="preload"][as="script"]')
      .evaluateAll((links) => links.map((link) => (link as HTMLLinkElement).href));
    expect([...problems.failedRequests].sort()).toEqual(preloads.map((url) => `${url} — csp`).sort());
    problems.failedRequests.length = 0;
    expectNoProblems(problems);
    await context.close();
  });
});

/**
 * JavaScript is enabled but the app never takes over. The server HTML lays the story out as a
 * stage whose chapters only JavaScript can bring on, so the boot guard (src/lib/boot.ts) has to
 * notice and hand the page back to the still layout.
 */
test.describe('la aplicación no arranca', () => {
  test('un script propio no carga: la historia se muestra completa enseguida', async ({ page }) => {
    await page.route(isAppChunk, (route) => route.abort());
    await page.goto('/');
    // The guard did run (so the attribute was there) and has already withdrawn it.
    expect(await page.evaluate(() => typeof window.__appStarted)).toBe('function');
    await expect(page.locator('html')).not.toHaveAttribute('data-js');
    await expectStillStory(page);
    for (const id of ['manifiesto', 'ficha', 'proceso', 'encargo']) {
      await expect(page.locator(`#${id} h2`).first()).toBeVisible();
    }

    // The aborted chunks, and the console line the browser writes for each, are the only
    // problems allowed. They are removed so that anything else still fails the test.
    const problems = problemsOf(page);
    expect(problems.failedRequests.length).toBeGreaterThan(0);
    for (const failure of problems.failedRequests) {
      expect(failure).toMatch(/\/_next\/static\/chunks\/[^/]+\.js — net::ERR_FAILED$/);
    }
    expect(problems.console.length).toBeGreaterThan(0);
    expect(new Set(problems.console)).toEqual(new Set(['error: Failed to load resource: net::ERR_FAILED']));
    problems.failedRequests.length = 0;
    problems.console.length = 0;
  });

  test('los scripts cargan pero nada se ejecuta: modo estático 3 s después de la carga', async ({ page }) => {
    await page.clock.install();
    await page.route(isAppChunk, (route) => route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: '' }));
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-js', 'loading');
    // What a visitor is left with while the page waits for an app that is not coming.
    await expect(page.locator('[data-chapter="eje"]')).toHaveCSS('opacity', '0');

    await page.clock.fastForward(3000);
    await expect(html).not.toHaveAttribute('data-js');
    await expectStillStory(page);
  });

  test('los scripts tardan más de 10 s: modo estático, y se queda en él aunque lleguen', async ({ page }) => {
    await page.clock.install();
    let release = () => {};
    const released = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(isAppChunk, async (route) => {
      await released;
      await route.continue();
    });
    const requested = watchScripts(page);
    // Scripts that have not arrived hold back the load event: do not wait for it.
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-js', 'loading');

    await page.clock.fastForward(10_000);
    await expect(html).not.toHaveAttribute('data-js');
    await expectStillStory(page);

    // The app starts late. The visitor may be half way down the page by now: nothing moves.
    release();
    await expect(page.locator('[data-story]')).toHaveAttribute('data-mode', 'still');
    await expect(html).not.toHaveAttribute('data-js');
    await expectStillStory(page);
    await expectNoSceneDownload(page, requested);
  });
});
