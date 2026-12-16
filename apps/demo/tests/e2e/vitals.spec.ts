import { expect, test } from './fixtures';
import { scrollStoryTo, waitForScene } from './helpers';

/**
 * Lab measurements taken in the test browser. They are regression guards, not field data:
 * the page is served from localhost, and WebGL runs on a software rasteriser here, so the
 * frame rate says nothing about a real GPU.
 */
test('métricas de laboratorio: LCP, CLS y bucle de render', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    const vitals = { lcp: 0, cls: 0 };
    (window as unknown as { __vitals: typeof vitals }).__vitals = vitals;
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      vitals.lcp = entries[entries.length - 1].startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) {
        if (!entry.hadRecentInput) vitals.cls += entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });

  await page.goto('/');
  await waitForScene(page);

  const start = await page.evaluate(() => ({ frames: window.__orbe!.frames, time: performance.now() }));
  await page.waitForTimeout(2000);
  const end = await page.evaluate(() => ({ frames: window.__orbe!.frames, time: performance.now() }));
  const fps = ((end.frames - start.frames) * 1000) / (end.time - start.time);

  // Walk the whole page so late layout shifts are counted too.
  for (const progress of [0.3, 0.6, 0.95]) {
    await scrollStoryTo(page, progress);
    await page.waitForTimeout(400);
  }
  for (const id of ['manifiesto', 'ficha', 'proceso', 'encargo']) {
    await page.evaluate((target) => document.getElementById(target)?.scrollIntoView(), id);
    await page.waitForTimeout(500);
  }

  const vitals = await page.evaluate(() => (window as unknown as { __vitals: { lcp: number; cls: number } }).__vitals);
  const stats = await page.evaluate(() => ({ ...window.__orbe! }));
  const report = {
    project: testInfo.project.name,
    lcpMs: Math.round(vitals.lcp),
    cls: Number(vitals.cls.toFixed(4)),
    softwareFps: Number(fps.toFixed(1)),
    drawCalls: stats.drawCalls,
    triangles: stats.triangles,
    dpr: stats.dpr,
  };
  await testInfo.attach('vitals.json', { body: JSON.stringify(report, null, 2), contentType: 'application/json' });
  console.log(`[vitals] ${JSON.stringify(report)}`);

  expect(report.lcpMs, 'LCP (lab, localhost)').toBeLessThan(2500);
  expect(report.cls, 'CLS across the whole page').toBeLessThan(0.1);
  expect(report.softwareFps, 'the render loop is alive').toBeGreaterThan(1);
});
