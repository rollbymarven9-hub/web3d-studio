// HTTP security headers for the exported site, with a strict Content-Security-Policy.
//
// A static export cannot use per-request nonces, and Next.js puts its page data in inline
// <script> tags. Instead of allowing every inline script ('unsafe-inline'), this reads the
// HTML that was just built and allows exactly those scripts, by SHA-256 hash. Anything
// injected later does not match a hash and is refused by the browser.
//
// Usage (after `next build`):
//   node scripts/security-headers.mjs                 write out/_headers (Netlify, Cloudflare Pages)
//   node scripts/security-headers.mjs --format=nginx  print `add_header` lines
//   node scripts/security-headers.mjs --format=json   print a JSON object (Vercel, custom servers)
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi;

async function htmlFiles(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...(await htmlFiles(path)));
    else if (entry.name.endsWith('.html')) found.push(path);
  }
  return found;
}

/** SHA-256 hashes (CSP source expressions) of every inline script in the exported HTML. */
export async function inlineScriptHashes(outDir) {
  const hashes = new Set();
  for (const file of await htmlFiles(outDir)) {
    const html = await readFile(file, 'utf8');
    for (const [, body] of html.matchAll(INLINE_SCRIPT)) {
      if (body) hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
    }
  }
  return [...hashes].sort();
}

export async function securityHeaders(outDir) {
  const hashes = await inlineScriptHashes(outDir);
  const csp = [
    "default-src 'self'",
    `script-src 'self' ${hashes.join(' ')}`.trim(),
    // No inline <style> elements; `style` attributes are allowed because the server-rendered
    // markup carries a few (custom properties and reserved widths).
    "style-src 'self'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

  return {
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
  };
}

/** Long-lived caching is safe for hashed build assets and nothing else. */
export const ASSET_CACHE = 'public, max-age=31536000, immutable';
export const PAGE_CACHE = 'public, max-age=0, must-revalidate';

function netlifyFormat(headers) {
  const lines = ['/*', ...Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`)];
  lines.push(`  Cache-Control: ${PAGE_CACHE}`, '', '/_next/static/*', `  Cache-Control: ${ASSET_CACHE}`, '');
  return lines.join('\n');
}

function nginxFormat(headers) {
  return Object.entries(headers)
    .map(([name, value]) => `add_header ${name} "${value}" always;`)
    .join('\n');
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const outDir = resolve(fileURLToPath(new URL('../out', import.meta.url)));
  const format = process.argv.find((arg) => arg.startsWith('--format='))?.split('=')[1];
  const headers = await securityHeaders(outDir);
  if (format === 'nginx') console.log(nginxFormat(headers));
  else if (format === 'json') console.log(JSON.stringify(headers, null, 2));
  else {
    await writeFile(join(outDir, '_headers'), netlifyFormat(headers));
    const count = (headers['Content-Security-Policy'].match(/'sha256-/g) ?? []).length;
    console.log(`Wrote out/_headers (CSP allows ${count} inline script hashes, no 'unsafe-inline' for scripts)`);
  }
}
