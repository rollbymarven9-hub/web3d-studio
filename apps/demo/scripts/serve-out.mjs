// Static file server for the exported site (`out/`), close to what a real static host does:
// compression, cache headers, and the security headers from security-headers.mjs.
// No dependencies. Usage: node scripts/serve-out.mjs [port]   (default 4173)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { ASSET_CACHE, PAGE_CACHE, securityHeaders } from './security-headers.mjs';

const root = resolve(fileURLToPath(new URL('../out', import.meta.url)));
const port = Number(process.argv[2] ?? process.env.PORT ?? 4173);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml',
  '.glb': 'model/gltf-binary',
};
const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt', '.xml']);

if (!(await stat(root).catch(() => null))?.isDirectory()) {
  console.error(`Nothing to serve: ${root} does not exist. Run "npm run build" first.`);
  process.exit(1);
}

const headers = await securityHeaders(root);
const compressed = new Map();

async function resolveFile(urlPath) {
  let file;
  try {
    file = normalize(join(root, decodeURIComponent(urlPath)));
  } catch {
    return null;
  }
  if (file !== root && !file.startsWith(root + sep)) return null; // path traversal guard
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
    await stat(file);
    return file;
  } catch {
    return null;
  }
}

function encode(file, body, accept) {
  if (!COMPRESSIBLE.has(extname(file))) return { body };
  const encoding = /\bbr\b/.test(accept) ? 'br' : /\bgzip\b/.test(accept) ? 'gzip' : null;
  if (!encoding) return { body };
  const key = `${encoding}:${file}`;
  if (!compressed.has(key)) {
    compressed.set(
      key,
      encoding === 'br'
        ? brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } })
        : gzipSync(body, { level: 9 }),
    );
  }
  return { body: compressed.get(key), encoding };
}

createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  const found = await resolveFile(pathname);
  const file = found ?? (await resolveFile('/404.html'));
  if (!file) {
    response.writeHead(404, { 'content-type': TYPES['.txt'] }).end('Not found');
    return;
  }
  const raw = await readFile(file);
  const { body, encoding } = encode(file, raw, String(request.headers['accept-encoding'] ?? ''));
  response.writeHead(found ? 200 : 404, {
    ...headers,
    'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
    'cache-control': pathname.startsWith('/_next/static/') ? ASSET_CACHE : PAGE_CACHE,
    vary: 'Accept-Encoding',
    ...(encoding ? { 'content-encoding': encoding } : {}),
  });
  response.end(request.method === 'HEAD' ? undefined : body);
}).listen(port, '127.0.0.1', () => {
  console.log(`Serving ${root} at http://127.0.0.1:${port}`);
});
