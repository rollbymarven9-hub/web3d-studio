// Run Lighthouse against the exported site and print the numbers that matter.
//
//   node scripts/lighthouse.mjs                 mobile + desktop + a control run without WebGL
//   SOFTWARE_GL=1 node scripts/lighthouse.mjs   on machines without a GPU (CI, containers)
//
// The control run disables WebGL in the browser, so the page falls back to its still image while
// everything else (smooth scroll, DOM animation) stays the same. Comparing it with the normal
// run shows how much main-thread time the 3D scene costs on the machine doing the measuring.
// Without a GPU that cost is the software rasteriser, not the page.
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { userInfo } from 'node:os';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { startPreviewServer } from './preview-server.mjs';

const LIGHTHOUSE = 'lighthouse@13.8.0';
const port = 4176;
const outDir = fileURLToPath(new URL('../test-results/lighthouse/', import.meta.url));
const softwareGl = process.env.SOFTWARE_GL === '1';

const baseFlags = ['--headless=new'];
if (userInfo().uid === 0) baseFlags.push('--no-sandbox');
if (softwareGl) {
  baseFlags.push('--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist');
}

const RUNS = [
  { name: 'mobile', args: [], flags: [] },
  { name: 'desktop', args: ['--preset=desktop'], flags: [] },
  { name: 'mobile-no-webgl', args: [], flags: ['--disable-3d-apis'] },
];

const server = await startPreviewServer(port);

try {
  await mkdir(outDir, { recursive: true });
  const summary = [];

  for (const run of RUNS) {
    const args = [
      '--yes',
      LIGHTHOUSE,
      `http://127.0.0.1:${port}/`,
      '--quiet',
      ...run.args,
      `--chrome-flags=${[...baseFlags, ...run.flags].join(' ')}`,
      '--output=json',
      '--output=html',
      `--output-path=${outDir}${run.name}`,
    ];
    const env = { ...process.env, CHROME_PATH: process.env.CHROME_PATH ?? chromium.executablePath() };
    // Lighthouse occasionally loses the trace on a busy machine and asks to be run again.
    let ok = false;
    for (let attempt = 1; attempt <= 2 && !ok; attempt++) {
      ok = spawnSync('npx', args, { stdio: 'inherit', env }).status === 0;
      if (!ok) console.log(`[${run.name}] Lighthouse attempt ${attempt} failed`);
    }
    if (!ok) {
      summary.push({ run: run.name, failed: true });
      continue;
    }

    const report = JSON.parse(await readFile(`${outDir}${run.name}.report.json`, 'utf8'));
    const score = (id) => Math.round((report.categories[id]?.score ?? 0) * 100);
    const value = (id) => report.audits[id]?.numericValue;
    summary.push({
      run: run.name,
      performance: score('performance'),
      accessibility: score('accessibility'),
      bestPractices: score('best-practices'),
      seo: score('seo'),
      fcpMs: Math.round(value('first-contentful-paint')),
      lcpMs: Math.round(value('largest-contentful-paint')),
      tbtMs: Math.round(value('total-blocking-time')),
      cls: Number(value('cumulative-layout-shift').toFixed(3)),
      transferKb: Math.round(value('total-byte-weight') / 1024),
      warnings: report.runWarnings,
    });
  }

  const meta = { lighthouse: LIGHTHOUSE, softwareGl, date: new Date().toISOString() };
  await writeFile(`${outDir}summary.json`, JSON.stringify({ meta, summary }, null, 2));
  console.table(
    summary.map((row) => Object.fromEntries(Object.entries(row).filter(([key]) => key !== 'warnings'))),
  );
  for (const row of summary) for (const warning of row.warnings ?? []) console.log(`[${row.run}] ${warning}`);
  if (softwareGl) {
    console.log('WebGL ran on the software rasteriser: blocking time and performance score are not representative.');
  }
  const failed = summary.filter((row) => row.failed).map((row) => row.run);
  if (failed.length > 0) {
    console.log(`Lighthouse could not complete: ${failed.join(', ')}`);
    process.exitCode = 1;
  }
} finally {
  server.kill();
}
