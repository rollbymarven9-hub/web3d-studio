#!/usr/bin/env node
// Starts one of the project's local MCP servers with settings that fit the machine it runs on.
//
//   node scripts/mcp/launch.mjs <playwright|chrome-devtools>           start the server (stdio)
//   node scripts/mcp/launch.mjs <playwright|chrome-devtools> --print   show the command, start nothing
//
// Why a launcher instead of a fixed command in .mcp.json: the same repository is opened in cloud
// containers (root user, no system Chrome, no GPU) and on desktops (normal user, system Chrome).
// Disabling the browser sandbox is only acceptable in the first case, so it is decided here, and
// stated to both servers explicitly: left alone, Playwright runs its own Chromium without a
// sandbox on every Linux machine, root or not.
//
// Environment variables:
//   WEB3D_BROWSER_PATH   browser executable to use instead of the detected one
//   WEB3D_HEADED=1       show the browser window (default: headless)
//   SOFTWARE_GL=1        allow WebGL on the software rasteriser (machines without a GPU)
//
// Nothing is written to stdout here: stdout belongs to the MCP protocol.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [name, ...flags] = process.argv.slice(2);
const pinned = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).devDependencies;

const isRoot = process.platform === 'linux' && process.getuid?.() === 0;
const headed = process.env.WEB3D_HEADED === '1';
const softwareGl = process.env.SOFTWARE_GL === '1' || (isRoot && !process.env.DISPLAY);

/** The Chromium that Playwright manages, when one is installed. Null means "let the server pick". */
function browserPath() {
  if (process.env.WEB3D_BROWSER_PATH) return process.env.WEB3D_BROWSER_PATH;
  for (const base of [join(root, 'apps/demo'), root]) {
    try {
      const { chromium } = createRequire(join(base, 'package.json'))('playwright-core');
      const path = chromium.executablePath();
      if (path && existsSync(path)) return path;
    } catch {
      // playwright-core is not installed there; try the next place.
    }
  }
  return null;
}

const SERVERS = {
  playwright: {
    package: '@playwright/mcp',
    args: (browser) => [
      ...(headed ? [] : ['--headless']),
      '--isolated',
      '--output-dir',
      join(root, '.playwright-mcp'),
      ...(browser ? ['--browser', 'chromium', '--executable-path', browser] : []),
      isRoot ? '--no-sandbox' : '--sandbox', // Chrome refuses to start as root with its sandbox
    ],
  },
  'chrome-devtools': {
    package: 'chrome-devtools-mcp',
    env: { CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS: '1' },
    args: (browser) => [
      ...(headed ? [] : ['--headless']),
      '--isolated',
      '--no-usage-statistics', // usage statistics are on by default upstream
      '--no-performance-crux', // do not send traced URLs to the CrUX API
      ...(browser ? ['--executablePath', browser] : []),
      ...(isRoot ? ['--chromeArg=--no-sandbox'] : []), // Chrome refuses to start as root otherwise
      ...(softwareGl ? ['--chromeArg=--enable-unsafe-swiftshader'] : []),
    ],
  },
};

const server = SERVERS[name];
if (!server) {
  console.error(`Usage: launch.mjs <${Object.keys(SERVERS).join('|')}> [--print]`);
  process.exit(2);
}

const version = pinned[server.package];
const args = server.args(browserPath());

/** Prefer the copy installed by `npm ci` at the repository root: no network, lockfile-pinned. */
function command() {
  const manifestPath = join(root, 'node_modules', server.package, 'package.json');
  if (existsSync(manifestPath)) {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const bin = typeof manifest.bin === 'string' ? manifest.bin : Object.values(manifest.bin)[0];
    return { file: process.execPath, args: [join(dirname(manifestPath), bin), ...args], shell: false };
  }
  console.error(`[mcp] ${server.package} is not installed locally; falling back to npx ${server.package}@${version}`);
  return {
    file: 'npx',
    args: ['-y', `${server.package}@${version}`, ...args],
    shell: process.platform === 'win32',
  };
}

const cmd = command();
if (flags.includes('--print')) {
  console.error([cmd.file, ...cmd.args].join(' '));
  process.exit(0);
}

const child = spawn(cmd.file, cmd.args, {
  stdio: 'inherit',
  shell: cmd.shell,
  env: { ...process.env, ...server.env },
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('error', (error) => {
  console.error(`[mcp] could not start ${server.package}: ${error.message}`);
  process.exit(1);
});
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
