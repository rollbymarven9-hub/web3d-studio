#!/usr/bin/env node
// Third-party reference material under .claude/references/ is pinned in skills.lock.json:
// repository, commit, licence and a SHA-256 for every file. What was reviewed is what is installed.
//
//   node scripts/vendor-skills.mjs verify          files on disk match the lock, and nothing else is
//                                                  in the folder (no network)
//   node scripts/vendor-skills.mjs sync            download each file at its pinned commit; content whose
//                                                  hash differs from the lock is refused
//   node scripts/vendor-skills.mjs sync --update   after changing a commit in the lock: download, record
//                                                  the new hashes and list what changed, for review
//
// Files are fetched from raw.githubusercontent.com by commit id, so a moved branch or tag cannot
// change what arrives.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lockPath = join(root, 'skills.lock.json');
const referencesDir = join(root, '.claude/references');
/** Written by this project, not vendored. */
const OWN_FILES = new Set(['.claude/references/README.md']);
const [mode = 'verify', ...flags] = process.argv.slice(2);
const update = flags.includes('--update');

// Node's fetch ignores HTTPS_PROXY unless told otherwise.
if (mode === 'sync' && (process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const rerun = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, NODE_USE_ENV_PROXY: '1', NODE_NO_WARNINGS: '1' },
  });
  process.exit(rerun.status ?? 1);
}

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const lock = JSON.parse(readFileSync(lockPath, 'utf8'));
const problems = [];
let checked = 0;

function verify() {
  const listed = new Set();
  for (const source of lock.sources) {
    for (const file of source.files) {
      const target = join(root, file.to);
      listed.add(file.to);
      checked++;
      if (!existsSync(target)) problems.push(`missing    ${file.to}`);
      else if (sha256(readFileSync(target)) !== file.sha256) problems.push(`modified   ${file.to}`);
    }
  }
  // A file nobody reviewed must not sit next to the ones that were.
  if (!existsSync(referencesDir)) return;
  for (const entry of readdirSync(referencesDir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = relative(root, join(entry.parentPath, entry.name)).split(sep).join('/');
    if (!listed.has(path) && !OWN_FILES.has(path)) problems.push(`unlisted   ${path}`);
  }
}

async function sync() {
  const changed = [];
  for (const source of lock.sources) {
    const slug = new URL(source.repository).pathname.replace(/^\/|\.git$/g, '');
    for (const file of source.files) {
      checked++;
      const url = `https://raw.githubusercontent.com/${slug}/${source.commit}/${file.from}`;
      const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (!response.ok) {
        problems.push(`HTTP ${response.status}   ${url}`);
        continue;
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      const hash = sha256(bytes);
      if (hash !== file.sha256) {
        if (!update) {
          problems.push(`hash differs from the lock, not written   ${file.to}`);
          continue;
        }
        changed.push(file.to);
        file.sha256 = hash;
      }
      const target = join(root, file.to);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, bytes);
    }
  }
  if (update && problems.length === 0) {
    writeFileSync(lockPath, `${JSON.stringify(lock, null, 2)}\n`);
    console.log(changed.length > 0 ? `Recorded new hashes for:\n  ${changed.join('\n  ')}\nReview these files before committing.` : 'Nothing changed.');
  }
}

if (mode === 'verify') verify();
else if (mode === 'sync') await sync();
else {
  console.error('Usage: vendor-skills.mjs <verify|sync> [--update]');
  process.exit(2);
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s) in ${checked} files.`);
  process.exit(1);
}
console.log(`${checked} files from ${lock.sources.length} sources ${mode === 'verify' ? 'match the lock' : 'are in place'}.`);
