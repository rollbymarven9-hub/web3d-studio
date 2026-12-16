#!/usr/bin/env node
// Create a new site from the reference implementation.
//
//   node scripts/new-site.mjs <name>     lowercase letters, digits and hyphens
//
// Copies apps/demo to apps/<name> without build output or dependencies, renames the package and
// starts the project's docs/ folder. Never overwrites an existing folder.
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const name = process.argv[2];

if (!name || !/^[a-z][a-z0-9-]{1,48}[a-z0-9]$/.test(name) || name === 'demo') {
  console.error('Usage: node scripts/new-site.mjs <name>   (3-50 characters: lowercase letters, digits, hyphens)');
  process.exit(2);
}

const source = join(root, 'apps/demo');
const target = join(root, 'apps', name);
if (existsSync(target)) {
  console.error(`apps/${name} already exists; nothing was changed.`);
  process.exit(1);
}

// Dependencies, build output and reports are recreated by npm ci / npm run build.
const SKIP = new Set(['node_modules', '.next', 'out', 'test-results', 'playwright-report', 'tsconfig.tsbuildinfo', 'next-env.d.ts']);
cpSync(source, target, {
  recursive: true,
  filter: (path) => path === source || !path.slice(source.length + 1).split(sep).some((part) => SKIP.has(part)),
});

const manifestPath = join(target, 'package.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest.name = name;
manifest.version = '0.1.0';
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

// The lockfile repeats the package name in two places.
const lockPath = join(target, 'package-lock.json');
if (existsSync(lockPath)) {
  const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
  lock.name = name;
  lock.version = manifest.version;
  if (lock.packages?.['']) {
    lock.packages[''].name = name;
    lock.packages[''].version = manifest.version;
  }
  writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
}

const docs = join(target, 'docs');
mkdirSync(docs, { recursive: true });
const brief = readFileSync(join(root, '.claude/skills/protocolo-proyecto/templates/brief.md'), 'utf8');
writeFileSync(join(docs, 'brief.md'), brief.replace('<nombre del sitio>', name));

console.log(`Created apps/${basename(target)} from apps/demo.

Next:
  cd apps/${name} && npm ci
  npm run typecheck && npm run build && npm run test:unit

It is still the demo under a new name. Fill in docs/brief.md first, then replace brand,
content, story and scene (see the nuevo-sitio-3d skill).`);
