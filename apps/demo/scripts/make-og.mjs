// Render the social sharing image (1200x630) from the real 3D scene and save it where the
// Next.js file convention picks it up: src/app/opengraph-image.png.
// Usage: node scripts/make-og.mjs   (run `npm run build` first, then build again to ship it)
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { startPreviewServer } from './preview-server.mjs';

const port = 4175;
const target = fileURLToPath(new URL('../src/app/opengraph-image.png', import.meta.url));
const server = await startPreviewServer(port);

try {
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(`http://127.0.0.1:${port}/`);
  await page.waitForSelector('[data-story][data-ready="true"]', { timeout: 45_000 });
  // A share card is not a page: drop the navigation chrome and the calls to action.
  // Done through the DOM because the site's CSP (rightly) refuses injected <style> elements.
  await page.evaluate(() => {
    for (const element of document.querySelectorAll('.site-header, .story-rail, .story-hint, .story-actions')) {
      element.style.display = 'none';
    }
  });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: target });
  await browser.close();
  console.log(`Wrote ${target}`);
} finally {
  server.kill();
}
