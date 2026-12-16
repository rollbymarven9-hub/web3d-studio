// Check how the hero of a built site behaves where it has gone wrong before: a phone turned on
// its side and back, a window squeezed and restored, reduced motion, no JavaScript, no WebGL,
// and a script that never arrives. In every one of those the three text beats have to be
// readable; the pinned, scroll-driven stage is the exception, not the rule.
//
// A development tool for the template, not part of the plugin: `install.sh` does not copy it.
// It needs a built site and a browser:
//
//   python3 web-studio/skills/pro-website-builder/scripts/scaffold.py --dir /tmp/site --name Acme --hero three
//   (cd /tmp/site && npm install && npm run build)
//   (cd ../apps/demo && npm ci)            # playwright-core is taken from there
//   SITE=/tmp/site node tests/hero-behaviour.mjs
//
// Environment:
//   SITE=<dir>   the built site (required); served with its own `vite preview`
// Options: --port (default 4195).
//
// The kind of hero (three, scrub or static) is read from the built page and decides which
// checks run. Exit code 1 when a check fails; every check prints the state it saw.
//
// It draws with the software rasteriser, like tests/hero-contrast.mjs, and ignores the one
// console message that rasteriser adds ("GPU stall due to ReadPixels"). Any other console
// error or warning fails the "console clean" checks.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
const require = createRequire(new URL('../../apps/demo/package.json', import.meta.url));
const { chromium } = require('playwright-core');

const { values: options } = parseArgs({ options: { port: { type: 'string', default: '4195' } } });
if (!process.env.SITE) {
  console.error('Set SITE to the folder of a built site (see the comment at the top of this file).');
  process.exit(2);
}
const SITE = resolve(process.env.SITE);
const port = Number(options.port);
const origin = `http://127.0.0.1:${port}`;
const KIND = readFileSync(`${SITE}/dist/index.html`, 'utf8').match(/data-hero="(three|scrub|static)"/)?.[1];
if (!KIND) {
  console.error(`No data-hero="three|scrub|static" in ${SITE}/dist/index.html. Build the site first.`);
  process.exit(2);
}

const SOFTWARE_GL = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const NO_GL = ['--disable-gpu', '--disable-webgl', '--disable-webgl2', '--disable-3d-apis'];
const SOFTWARE_GL_NOISE = /GPU stall due to ReadPixels/;

async function startServer() {
  const server = spawn(`${SITE}/node_modules/.bin/vite`, ['preview', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: SITE, stdio: 'ignore' });
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      await fetch(`${origin}/`, { signal: AbortSignal.timeout(500) });
      return server;
    } catch {
      await new Promise((done) => setTimeout(done, 100));
    }
  }
  server.kill();
  throw new Error(`The site did not come up on ${origin}. Is ${SITE} installed and built?`);
}

let failures = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failures++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
};

/** Runs in the page: what the hero looks like right now. */
function readHero() {
  const hero = document.querySelector('.hero');
  const canvas = hero.querySelector('.hero__canvas');
  const beats = [...hero.querySelectorAll('.hero__beat')];
  const shown = (beat) => {
    const style = getComputedStyle(beat);
    return style.visibility !== 'hidden' && Number(style.opacity) > 0.5;
  };
  return {
    kind: hero.dataset.hero,
    still: hero.hasAttribute('data-still'),
    noRoom: hero.hasAttribute('data-no-room'),
    rootStill: document.documentElement.hasAttribute('data-hero-still'),
    heroHeight: hero.offsetHeight,
    stagePosition: getComputedStyle(hero.querySelector('.hero__stage')).position,
    canvas: { display: getComputedStyle(canvas).display, opacity: getComputedStyle(canvas).opacity },
    beats: beats.map(shown),
    active: beats.findIndex((beat) => beat.classList.contains('is-active')),
    overflowX: document.documentElement.scrollWidth - innerWidth,
  };
}

/** Runs in the page: the hero has finished starting, one way or another. */
function heroStarted() {
  const hero = document.querySelector('.hero');
  if (document.documentElement.hasAttribute('data-hero-still')) return true; // the site's script never ran
  if (hero.dataset.hero === 'static') return hero.hasAttribute('data-still');
  return hero.querySelector('.hero__canvas').width !== 300; // a canvas is 300 px wide until something sizes it
}

/** Wait for a state. When it never comes, the check that follows reports what there is instead. */
async function until(page, predicate, argument) {
  try {
    await page.waitForFunction(predicate, argument, { timeout: 8000 });
  } catch {
    // Reported by the caller's check.
  }
}

const isStill = () => document.querySelector('.hero').hasAttribute('data-still');
const isLive = () => {
  const hero = document.querySelector('.hero');
  return !hero.hasAttribute('data-still') && getComputedStyle(hero.querySelector('.hero__stage')).position === 'sticky';
};
const canvasOpacityIs = (value) => getComputedStyle(document.querySelector('.hero__canvas')).opacity === value;
const beatIsShown = (index) => {
  const beat = document.querySelectorAll('.hero__beat')[index];
  return beat.classList.contains('is-active') && Number(getComputedStyle(beat).opacity) > 0.5;
};
const othersAreHidden = (index) => [...document.querySelectorAll('.hero__beat')].every((beat, i) => i === index || Number(getComputedStyle(beat).opacity) <= 0.5);

async function open(browser, { width, height, block, reduced = false, js = true }) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    javaScriptEnabled: js,
  });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type()) && !SOFTWARE_GL_NOISE.test(message.text())) problems.push(`${message.type()}: ${message.text().slice(0, 140)}`);
  });
  page.on('pageerror', (error) => problems.push(`pageerror: ${String(error).slice(0, 140)}`));
  if (block) await page.route(block, (route) => route.abort());
  await page.goto(`${origin}/`);
  await page.waitForLoadState('networkidle');
  if (js) await until(page, heroStarted);
  return { context, page, problems };
}

const scrollHeroTo = (page, fraction) =>
  page.evaluate((value) => {
    const hero = document.querySelector('.hero');
    const top = hero.getBoundingClientRect().top + scrollY;
    scrollTo({ top: Math.round(top + (hero.offsetHeight - innerHeight) * value), behavior: 'instant' });
  }, fraction);

const everyBeat = (state) => state.beats.every(Boolean);
/** Pinned: the beats are stacked, so exactly one is readable, the active one. */
const oneBeat = (state) => state.beats.filter(Boolean).length === 1 && state.beats[state.active] === true;

async function checkThree(browser) {
  // A phone turned on its side and back.
  {
    const { context, page, problems } = await open(browser, { width: 390, height: 664 });
    await until(page, isLive);
    await until(page, othersAreHidden, 0);
    let state = await page.evaluate(readHero);
    check('upright phone: pinned, one beat at a time, object shown', !state.still && !state.noRoom && state.stagePosition === 'sticky' && oneBeat(state) && state.canvas.opacity === '1', JSON.stringify(state));

    await page.setViewportSize({ width: 664, height: 390 });
    await until(page, isStill);
    await until(page, canvasOpacityIs, '0');
    state = await page.evaluate(readHero);
    check(
      'on its side: still, every beat visible, object dropped',
      state.still && state.noRoom && everyBeat(state) && state.stagePosition !== 'sticky' && state.canvas.opacity === '0' && state.overflowX <= 0,
      JSON.stringify(state),
    );

    await page.setViewportSize({ width: 390, height: 664 });
    await until(page, isLive);
    await until(page, canvasOpacityIs, '1');
    await until(page, othersAreHidden, 0);
    state = await page.evaluate(readHero);
    check('upright again: pinned again, one beat at a time, object back', !state.still && !state.noRoom && state.stagePosition === 'sticky' && oneBeat(state) && state.canvas.opacity === '1', JSON.stringify(state));

    await scrollHeroTo(page, 0.5);
    await until(page, beatIsShown, 1);
    await until(page, othersAreHidden, 1);
    state = await page.evaluate(readHero);
    check('scroll drives the beats after the turn', state.active === 1 && state.beats[1] && !state.beats[0], JSON.stringify({ active: state.active, beats: state.beats }));
    check('console clean through the turn', problems.length === 0, problems.join(' | '));
    await context.close();
  }

  // A desktop window squeezed and restored.
  {
    const { context, page, problems } = await open(browser, { width: 1440, height: 900 });
    await until(page, isLive);
    await until(page, othersAreHidden, 0);
    let state = await page.evaluate(readHero);
    check('desktop: pinned, one beat at a time', !state.still && !state.noRoom && state.stagePosition === 'sticky' && oneBeat(state), JSON.stringify(state));

    await page.setViewportSize({ width: 1440, height: 500 });
    await until(page, isStill);
    state = await page.evaluate(readHero);
    check('desktop squeezed to 500 px tall: still, object beside the copy', state.still && !state.noRoom && everyBeat(state) && state.canvas.opacity === '1', JSON.stringify(state));

    await page.setViewportSize({ width: 1440, height: 900 });
    await until(page, isLive);
    await until(page, othersAreHidden, 0);
    state = await page.evaluate(readHero);
    check('desktop restored: pinned, one beat at a time', !state.still && !state.noRoom && state.stagePosition === 'sticky' && oneBeat(state), JSON.stringify(state));
    check('console clean', problems.length === 0, problems.join(' | '));
    await context.close();
  }

  // The site's own script does not load. The browser logs the failed request: expected.
  {
    const { context, page, problems } = await open(browser, { width: 1440, height: 900, block: '**/assets/index-*.js' });
    const state = await page.evaluate(readHero);
    check(
      'main script blocked: <html data-hero-still>, every beat visible, nothing pinned',
      state.rootStill && everyBeat(state) && state.stagePosition !== 'sticky' && state.heroHeight < 2.2 * 900,
      JSON.stringify(state),
    );
    console.log(`     (console, expected: ${problems.join(' | ')})`);
    await context.close();
  }

  // The 3D chunk does not load. The site warns that it falls back: expected.
  {
    const { context, page, problems } = await open(browser, { width: 1440, height: 900, block: '**/assets/three-hero-*.js' });
    await until(page, () => document.querySelector('.hero').dataset.hero === 'static');
    const state = await page.evaluate(readHero);
    check('3D chunk blocked: falls back to the static hero, every beat visible', state.kind === 'static' && state.still && everyBeat(state) && state.canvas.display === 'none', JSON.stringify(state));
    console.log(`     (console, expected: ${problems.join(' | ')})`);
    await context.close();
  }

  // Reduced motion.
  {
    const { context, page, problems } = await open(browser, { width: 1440, height: 900, reduced: true });
    await until(page, isStill);
    const state = await page.evaluate(readHero);
    check('reduced motion: still, every beat visible, object shown', state.still && everyBeat(state) && !state.noRoom && state.stagePosition !== 'sticky', JSON.stringify(state));
    check('console clean (reduced motion)', problems.length === 0, problems.join(' | '));
    await context.close();
  }

  // No JavaScript: nothing runs in the page, so there is no state to wait for.
  {
    const { context, page } = await open(browser, { width: 390, height: 664, js: false });
    const state = await page.locator('.hero').evaluate((hero) => {
      const beats = [...hero.querySelectorAll('.hero__beat')].map((beat) => {
        const style = getComputedStyle(beat);
        return style.visibility !== 'hidden' && Number(style.opacity) > 0.5;
      });
      return { heroHeight: hero.offsetHeight, beats, stagePosition: getComputedStyle(hero.querySelector('.hero__stage')).position };
    });
    check('no JavaScript: every beat visible, nothing pinned, no long empty track', state.beats.every(Boolean) && state.stagePosition !== 'sticky' && state.heroHeight < 2.2 * 664, JSON.stringify(state));
    await context.close();
  }
}

async function checkThreeWithoutWebGL(browser) {
  const { context, page, problems } = await open(browser, { width: 1440, height: 900 });
  await until(page, () => document.querySelector('.hero').dataset.hero === 'static');
  const state = await page.evaluate(readHero);
  check('no WebGL: falls back to the static hero, every beat visible', state.kind === 'static' && state.still && everyBeat(state), JSON.stringify(state));
  console.log(`     (console, expected: ${problems.map((problem) => problem.split('\n')[0]).join(' | ')})`);
  await context.close();
}

async function checkScrub(browser) {
  const { context, page, problems } = await open(browser, { width: 1440, height: 900 });
  await until(page, isLive);
  await until(page, othersAreHidden, 0);
  let state = await page.evaluate(readHero);
  check('scrub hero on desktop: pinned, one beat at a time', state.kind === 'scrub' && !state.still && state.stagePosition === 'sticky' && oneBeat(state), JSON.stringify(state));

  const painted = await page.evaluate(() => {
    const canvas = document.querySelector('.hero__canvas');
    const pixels = canvas.getContext('2d').getImageData(Math.floor(canvas.width * 0.75), Math.floor(canvas.height * 0.4), 8, 8).data;
    let sum = 0;
    for (let i = 0; i < pixels.length; i += 4) sum += pixels[i] + pixels[i + 1] + pixels[i + 2];
    return { width: canvas.width, height: canvas.height, sum };
  });
  check('scrub hero paints a frame or its placeholder', painted.width > 0 && painted.sum > 0, JSON.stringify(painted));

  await scrollHeroTo(page, 0.5);
  await until(page, beatIsShown, 1);
  await until(page, othersAreHidden, 1);
  state = await page.evaluate(readHero);
  check('scrub hero: scroll drives the beats', state.active === 1 && state.beats[1] && !state.beats[0], JSON.stringify({ active: state.active, beats: state.beats }));

  await page.setViewportSize({ width: 844, height: 390 });
  await until(page, isStill);
  state = await page.evaluate(readHero);
  check('scrub hero on a phone on its side: still, every beat visible', state.still && everyBeat(state) && state.stagePosition !== 'sticky' && state.overflowX <= 0, JSON.stringify(state));
  check('scrub hero: console clean', problems.length === 0, problems.join(' | '));
  await context.close();
}

async function checkStatic(browser) {
  for (const [width, height] of [[1440, 900], [390, 664], [844, 390]]) {
    const { context, page, problems } = await open(browser, { width, height });
    const state = await page.evaluate(readHero);
    check(
      `static hero ${width}x${height}: every beat visible, no canvas, nothing pinned`,
      state.kind === 'static' && everyBeat(state) && state.canvas.display === 'none' && state.stagePosition !== 'sticky' && state.overflowX <= 0,
      JSON.stringify(state),
    );
    check(`static hero ${width}x${height}: console clean`, problems.length === 0, problems.join(' | '));
    await context.close();
  }
}

const server = await startServer();
try {
  const browser = await chromium.launch({ args: SOFTWARE_GL });
  try {
    if (KIND === 'three') await checkThree(browser);
    if (KIND === 'scrub') await checkScrub(browser);
    if (KIND === 'static') await checkStatic(browser);
  } finally {
    await browser.close();
  }
  if (KIND === 'three') {
    const plain = await chromium.launch({ args: NO_GL });
    try {
      await checkThreeWithoutWebGL(plain);
    } finally {
      await plain.close();
    }
  }
} finally {
  server.kill();
}
console.log(failures ? `${failures} check(s) FAILED` : `all checks passed (${KIND} hero)`);
process.exit(failures ? 1 : 0);
