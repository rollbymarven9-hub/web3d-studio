// Capture review screenshots of the exported site at each story chapter and each section.
// Usage: node scripts/capture.mjs [outDir]   (run `npm run build` first; serves `out/` itself)
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium, devices } from 'playwright-core';
import { startPreviewServer } from './preview-server.mjs';

const port = 4174;
const outDir = resolve(process.argv[2] ?? 'test-results/shots');
const server = await startPreviewServer(port);

const VIEWS = [
  { name: 'desktop', options: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 } },
  { name: 'mobile', options: { ...devices['Pixel 7'], deviceScaleFactor: 1 } },
];
const STOPS = [0.02, 0.37, 0.63, 0.92];

try {
  await mkdir(outDir, { recursive: true });
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });

  for (const view of VIEWS) {
    const context = await browser.newContext(view.options);
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${port}/`);
    await page.waitForSelector('[data-story][data-ready="true"]', { timeout: 45_000 });

    for (const [index, stop] of STOPS.entries()) {
      await page.evaluate((value) => {
        const track = document.querySelector('.story-track');
        const top = track.getBoundingClientRect().top + window.scrollY;
        window.scrollTo(0, Math.round(top + (track.offsetHeight - window.innerHeight) * value));
      }, stop);
      // Wait for the camera to ease into place, not for a fixed time.
      await page.waitForFunction((value) => Math.abs((window.__orbe?.progress ?? -1) - value) < 0.004, stop, {
        timeout: 30_000,
      });
      await page.waitForTimeout(900);
      await page.screenshot({ path: `${outDir}/${view.name}-chapter-${index + 1}.png` });
    }

    for (const id of ['manifiesto', 'ficha', 'proceso', 'encargo']) {
      await page.evaluate((target) => document.getElementById(target)?.scrollIntoView(), id);
      await page.waitForTimeout(2200);
      await page.screenshot({ path: `${outDir}/${view.name}-${id}.png` });
    }
    await context.close();

    const still = await browser.newContext({ ...view.options, reducedMotion: 'reduce' });
    const stillPage = await still.newPage();
    await stillPage.goto(`http://127.0.0.1:${port}/`);
    await stillPage.waitForTimeout(500);
    await stillPage.screenshot({ path: `${outDir}/${view.name}-still.png`, fullPage: true });
    await still.close();
  }

  await browser.close();
  console.log(`Screenshots written to ${outDir}`);
} finally {
  server.kill();
}
