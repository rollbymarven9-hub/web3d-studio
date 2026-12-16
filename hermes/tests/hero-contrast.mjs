// Measure the contrast of the hero text of a built site against what is actually drawn behind
// it: stage, WebGL scene or frame, shade and plate, per screen size and per scroll stop. An
// automated checker cannot do this: with a canvas behind the text it has no colour to compare.
//
// A development tool for the template, not part of the plugin: `install.sh` does not copy it.
// It needs a built site and a browser:
//
//   python3 web-studio/skills/pro-website-builder/scripts/scaffold.py --dir /tmp/site --name Acme --hero three
//   (cd /tmp/site && npm install && npm run build)
//   (cd ../apps/demo && npm ci)            # playwright-core is taken from there
//   SITE=/tmp/site node tests/hero-contrast.mjs --sizes 1440x900,390x664 --stops 0,0.5,1 --out /tmp/contrast
//
// Environment:
//   SITE=<dir>       the built site (required); served with its own `vite preview`
//   REDUCED=1        emulate prefers-reduced-motion: the hero stays in its still layout
//   SETTLE=<ms>      wait after each scroll before measuring (default 4500: the camera eases)
//   EXTRA_CSS=<css>  injected after load. Worst case, whatever the scene draws:
//                    '.hero__canvas { background: #fff !important; filter: brightness(0) invert(1) !important; }'
// Options: --sizes, --stops (0 to 1 along the hero), --out, --port, --shots (keep screenshots).
//
// Exit code 1 when a line of text falls below its WCAG 2.2 AA ratio (1.4.3: 4.5:1, or 3:1 for
// large text) or could not be measured.
//
// How a stop is measured: every visible line of text of the hero beats, the scroll hint and the
// nav is located (box, colour, size, weight, inherited opacity); text that has scrolled under
// the fixed nav is left out. The text is then made transparent, the page is photographed, and
// each line's box is cut into 6 px tiles. The text colour is blended over the average colour of
// each tile and the worst tile is the line's contrast. Two photographs per stop, because the
// object keeps turning. Each row reports the worst line of the stop and, in `parts`, the worst
// line of each zone (chapter, hint, header).
//
// It always draws with the software rasteriser, so the pixels are the same on every machine; a
// real GPU antialiases slightly differently. Not covered: contrast of things that are not text
// (1.4.11) and anything outside the hero and the nav.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const require = createRequire(new URL('../../apps/demo/package.json', import.meta.url));
const { chromium } = require('playwright-core');
const SITE = process.env.SITE;
if (!SITE) {
  console.error('Set SITE to the folder of a built site (see the comment at the top of this file).');
  process.exit(2);
}

const { values: options } = parseArgs({
  options: {
    sizes: { type: 'string', default: '1440x900,1280x800,1024x768,1180x820,900x1000,820x1180,768x1024,412x915,390x664,360x640' },
    stops: { type: 'string', default: '0,0.12,0.23,0.37,0.49,0.63,0.75,0.88,1' },
    out: { type: 'string', default: 'hero-contrast' },
    port: { type: 'string', default: '4177' },
    shots: { type: 'boolean', default: false },
  },
});

const sizes = options.sizes.split(',').map((size) => size.trim().split('x').map(Number));
const stops = options.stops.split(',').map(Number);
const port = Number(options.port);
const outDir = resolve(options.out);
if (sizes.some(([width, height]) => !(width > 0 && height > 0)) || stops.some((stop) => !(stop >= 0 && stop <= 1))) {
  console.error('Usage: SITE=<built site> node tests/hero-contrast.mjs [--sizes 1024x768,390x664] [--stops 0,0.5,1] [--shots] [--out dir]');
  process.exit(2);
}

const TILE_PX = 6;
const NORMAL_RATIO = 4.5;
const LARGE_RATIO = 3;
const origin = `http://127.0.0.1:${port}`;

/** Runs in the page: every visible line of text of the hero and the header. */
function collectLines() {
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  probe.canvas.width = 1;
  probe.canvas.height = 1;
  // Any CSS colour (oklab(), color-mix(), named…) to 8-bit sRGB, by letting the browser paint it.
  const toRgba = (css) => {
    const plain = css.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)$/);
    if (plain) return { r: Number(plain[1]), g: Number(plain[2]), b: Number(plain[3]), a: plain[4] === undefined ? 1 : Number(plain[4]) };
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = css;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    return { r, g, b, a: a / 255 };
  };

  // Every beat, not only the active one: in the still layout they are all plain content, and
  // in the live one the visibility and opacity checks below leave only the active beat.
  const roots = [
    ...[...document.querySelectorAll('.hero__beat')].map((beat) => ['chapter', beat]),
    ['hint', document.querySelector('.hero__scroll')],
    ['header', document.querySelector('.nav')],
  ];
  // The nav is fixed and above everything: text that has scrolled under it is not there to be
  // read, and comparing it with the nav's own button would be a false alarm.
  const navBottom = Math.max(0, document.querySelector('.nav')?.getBoundingClientRect().bottom ?? 0);
  const lines = [];
  for (const [where, root] of roots) {
    if (!root) continue;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue;
      const element = node.parentElement;
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      let opacity = 1;
      for (let e = element; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
      if (opacity < 0.05) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        const box = { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width, height: rect.height };
        if (where !== 'header' && box.top < navBottom) {
          box.top = navBottom;
          box.height = box.bottom - box.top;
        }
        if (box.width < 3 || box.height < 3) continue;
        if (box.bottom <= 0 || box.top >= innerHeight || box.right <= 0 || box.left >= innerWidth) continue;
        lines.push({
          where,
          text: node.textContent.trim().replace(/\s+/g, ' ').slice(0, 40),
          x: box.left,
          y: box.top,
          width: box.width,
          height: box.height,
          colour: toRgba(style.color),
          opacity,
          fontPx: parseFloat(style.fontSize),
          weight: Number(style.fontWeight) || 400,
        });
      }
    }
  }
  return lines;
}

/** Runs in the page: hide or restore the glyphs, leaving pills, buttons and the scrim in place. */
function setTextHidden(hidden) {
  const roots = [...document.querySelectorAll('.hero__beat'), document.querySelector('.hero__scroll'), document.querySelector('.nav')];
  const elements = roots.filter(Boolean).flatMap((root) => [root, ...root.querySelectorAll('*')]);
  if (hidden) {
    for (const element of elements) {
      element.dataset.legibilityTransition = element.style.transition;
      element.dataset.legibilityColor = element.style.color;
      element.style.transition = 'none';
      element.style.color = 'transparent';
      element.style.setProperty('-webkit-text-fill-color', 'transparent');
    }
    return;
  }
  // Colour back first, with transitions still off, so that restoring does not start a fade.
  for (const element of elements) {
    element.style.color = element.dataset.legibilityColor ?? '';
    element.style.removeProperty('-webkit-text-fill-color');
  }
  void document.body.offsetWidth;
  for (const element of elements) {
    element.style.transition = element.dataset.legibilityTransition ?? '';
    delete element.dataset.legibilityTransition;
    delete element.dataset.legibilityColor;
  }
}

/** Runs in a blank helper page: decode the photograph and score every line against it. */
async function score({ png, lines, tile }) {
  const image = new Image();
  image.src = `data:image/png;base64,${png}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);

  const linear = (channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  const luminance = (r, g, b) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

  return lines.map((line) => {
    const x0 = Math.max(0, Math.floor(line.x));
    const y0 = Math.max(0, Math.floor(line.y));
    const x1 = Math.min(image.width, Math.ceil(line.x + line.width));
    const y1 = Math.min(image.height, Math.ceil(line.y + line.height));
    const width = x1 - x0;
    const height = y1 - y0;
    if (width < 2 || height < 2) return { ...line, contrast: null };

    const pixels = context.getImageData(x0, y0, width, height).data;
    const alpha = line.colour.a * line.opacity;
    let worst = Infinity;
    let worstX = x0;
    for (let tileY = 0; tileY < height; tileY += tile) {
      for (let tileX = 0; tileX < width; tileX += tile) {
        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;
        for (let y = tileY; y < Math.min(height, tileY + tile); y++) {
          for (let x = tileX; x < Math.min(width, tileX + tile); x++) {
            const index = (y * width + x) * 4;
            r += pixels[index];
            g += pixels[index + 1];
            b += pixels[index + 2];
            count++;
          }
        }
        r /= count;
        g /= count;
        b /= count;
        const text = luminance(alpha * line.colour.r + (1 - alpha) * r, alpha * line.colour.g + (1 - alpha) * g, alpha * line.colour.b + (1 - alpha) * b);
        const behind = luminance(r, g, b);
        const ratio = (Math.max(text, behind) + 0.05) / (Math.min(text, behind) + 0.05);
        if (ratio < worst) {
          worst = ratio;
          worstX = x0 + tileX;
        }
      }
    }
    return { ...line, contrast: Math.round(worst * 100) / 100, worstX };
  });
}

const rows = [];
let unmeasured = 0;
const server = spawn(`${SITE}/node_modules/.bin/vite`, ['preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: SITE, stdio: 'ignore' });
for (let i = 0; i < 100; i++) { try { await fetch(`${origin}/`, { signal: AbortSignal.timeout(500) }); break; } catch { await new Promise((r) => setTimeout(r, 100)); } }
let browser;

try {
  await mkdir(outDir, { recursive: true });
  browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });

  for (const [width, height] of sizes) {
    const size = `${width}x${height}`;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: process.env.REDUCED === '1' ? 'reduce' : 'no-preference' });
    const page = await context.newPage();
    const helper = await context.newPage();
    await helper.goto('about:blank');
    await page.bringToFront();

    await page.goto(`${origin}/`);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(3000);
    // Worst case on request: e.g. a canvas painted pure white, whatever the scene draws.
    if (process.env.EXTRA_CSS) await page.addStyleTag({ content: process.env.EXTRA_CSS });

    for (const stop of stops) {
      await page.evaluate((value) => {
        const track = document.querySelector('.hero');
        const top = track.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: Math.round(top + (track.offsetHeight - window.innerHeight) * value), behavior: 'instant' });
      }, stop);
      // A fixed wait: the template publishes no state to wait for. It covers the easing of the
      // camera and the cross-fade of the beats.
      await page.waitForTimeout(Number(process.env.SETTLE ?? 4500));

      const chapter = await page.evaluate(() => document.querySelector('.hero__beat.is-active')?.getAttribute('data-beat') ?? (document.querySelector('.hero')?.hasAttribute('data-still') ? 'still' : null));
      const name = `${size}-p${String(Math.round(stop * 100)).padStart(3, '0')}`;
      // The picture meant to be looked at is taken before the text is touched.
      if (options.shots) await page.screenshot({ path: `${outDir}/${name}.png` });

      let worst = null;
      const parts = {};
      for (let sample = 0; sample < 2; sample++) {
        if (sample > 0) await page.waitForTimeout(700);
        const lines = await page.evaluate(collectLines);
        await page.evaluate(setTextHidden, true);
        const photograph = await page.screenshot({ type: 'png' });
        await page.evaluate(setTextHidden, false);
        const scored = await helper.evaluate(score, { png: photograph.toString('base64'), lines, tile: TILE_PX });
        for (const line of scored) {
          if (line.contrast === null) {
            unmeasured++;
            continue;
          }
          const large = line.fontPx >= 24 || (line.fontPx >= 18.66 && line.weight >= 700);
          const need = large ? LARGE_RATIO : NORMAL_RATIO;
          const margin = line.contrast / need;
          if (!worst || margin < worst.margin) worst = { ...line, need, margin };
          if (!parts[line.where] || margin < parts[line.where].margin) parts[line.where] = { contrast: line.contrast, need, margin, text: line.text };
        }
      }

      if (!worst) throw new Error(`${size} at ${stop}: no text found to measure`);
      const ok = worst.margin >= 1;
      if (!ok && !options.shots) await page.screenshot({ path: `${outDir}/${name}.png` });
      const row = {
        size,
        stop,
        chapter,
        contrast: worst.contrast,
        need: worst.need,
        ok,
        text: worst.text,
        where: worst.where,
        at: `${Math.round(worst.worstX)},${Math.round(worst.y)}`,
        fontPx: Math.round(worst.fontPx * 10) / 10,
        parts: Object.fromEntries(Object.entries(parts).map(([where, part]) => [where, `${part.contrast} (${part.need}) ${part.text.slice(0, 18)}`])),
      };
      rows.push(row);
      console.log(JSON.stringify(row));
    }
    await context.close();
  }
} finally {
  await browser?.close();
  server.kill();
}

await writeFile(`${outDir}/report.json`, `${JSON.stringify({ site: SITE, reduced: process.env.REDUCED === '1', extraCss: process.env.EXTRA_CSS ?? null, tilePx: TILE_PX, unmeasured, rows }, null, 2)}\n`);

const perSize = sizes
  .map(([width, height]) => `${width}x${height}`)
  .map((size) => {
    const own = rows.filter((row) => row.size === size);
    const worst = own.reduce((least, row) => (row.contrast / row.need < least.contrast / least.need ? row : least));
    return { size, stops: own.length, below: own.filter((row) => !row.ok).length, worst: `${worst.contrast}:1 (needs ${worst.need})`, where: `${worst.text} @ ${worst.stop}` };
  });
console.table(perSize);

const below = rows.filter((row) => !row.ok).length;
console.log(`${rows.length} measurements, ${below} below the WCAG ratio`);
if (unmeasured > 0) console.log(`${unmeasured} line(s) of text could not be measured`);
console.log(`Report: ${outDir}/report.json`);
process.exitCode = below > 0 || unmeasured > 0 ? 1 : 0;
