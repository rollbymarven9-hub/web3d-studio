#!/usr/bin/env node
// Real connection test for the MCP servers declared in .mcp.json.
//
//   node scripts/mcp/smoke-test.mjs [server...]   handshake + tool list for every (or the named) server
//   node scripts/mcp/smoke-test.mjs --deep        also use the tools: load the built demo through both
//                                                 browser servers and ask the documentation servers
//   --json <file>                                 write the report as JSON
//
// It speaks the protocol itself (JSON-RPC 2.0 over stdio or streamable HTTP), so a pass means the
// server answered, not that a config file looks right. Exit code 0 only if every server passed.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

// Node's fetch ignores HTTPS_PROXY unless told otherwise; some machines only reach the internet through one.
if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const rerun = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, NODE_USE_ENV_PROXY: '1' },
  });
  process.exit(rerun.status ?? 1);
}

const PROTOCOL = '2025-06-18';
const CLIENT = { name: 'mcp-smoke-test', version: '1.0.0' };
const DEMO = join(root, 'apps/demo');

const argv = process.argv.slice(2);
const deep = argv.includes('--deep');
const jsonAt = argv.indexOf('--json');
const jsonFile = jsonAt === -1 ? null : argv[jsonAt + 1];
const only = argv.filter((arg, index) => !arg.startsWith('--') && (jsonAt === -1 || index !== jsonAt + 1));

const expand = (value) =>
  value.replace(/\$\{(\w+)(?::-([^}]*))?\}/g, (_, key, fallback) =>
    key === 'CLAUDE_PROJECT_DIR' ? root : (process.env[key] ?? fallback ?? ''),
  );

/** MCP client over a child process: one JSON message per line on stdin/stdout. */
function stdioClient(definition) {
  const child = spawn(expand(definition.command), (definition.args ?? []).map(expand), {
    cwd: root,
    env: { ...process.env, ...definition.env, CLAUDE_PROJECT_DIR: root },
    stdio: ['pipe', 'pipe', 'pipe'],
    detached: true, // own process group, so close() stops exactly what this test started
  });
  const pending = new Map();
  let nextId = 1;
  let buffer = '';
  let stderr = '';
  let failure = null;

  const fail = (error) => {
    failure = error;
    for (const { reject } of pending.values()) reject(error);
    pending.clear();
  };
  child.on('error', fail);
  const exited = new Promise((done) =>
    child.on('exit', (code) => {
      fail(new Error(`server exited with code ${code}: ${stderr.trim().split('\n').slice(-3).join(' | ')}`));
      done();
    }),
  );
  child.stderr.on('data', (chunk) => {
    stderr = (stderr + chunk).slice(-4000);
  });
  child.stdout.on('data', (chunk) => {
    buffer += chunk;
    for (let end = buffer.indexOf('\n'); end !== -1; end = buffer.indexOf('\n')) {
      const line = buffer.slice(0, end).trim();
      buffer = buffer.slice(end + 1);
      if (!line.startsWith('{')) continue;
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        continue;
      }
      if (message.method === undefined) {
        pending.get(message.id)?.resolve(message);
        pending.delete(message.id);
      } else if (message.id !== undefined) {
        // A request from the server (ping, roots/list, ...): this client offers no capabilities.
        const reply = message.method === 'ping' ? { result: {} } : { error: { code: -32601, message: 'Method not found' } };
        child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: message.id, ...reply })}\n`);
      }
    }
  });

  return {
    request(method, params, timeout = 90_000) {
      if (failure) return Promise.reject(failure);
      const id = nextId++;
      return new Promise((resolveRequest, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          reject(new Error(`no answer to ${method} after ${timeout / 1000} s`));
        }, timeout);
        pending.set(id, {
          resolve: (message) => {
            clearTimeout(timer);
            resolveRequest(message);
          },
          reject: (error) => {
            clearTimeout(timer);
            reject(error);
          },
        });
        child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
      });
    },
    notify(method) {
      child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method })}\n`);
    },
    async close() {
      if (child.exitCode !== null) return;
      child.stdin.end();
      const timer = setTimeout(() => {
        try {
          process.kill(-child.pid, 'SIGTERM');
        } catch {
          // already gone
        }
      }, 8000);
      await exited;
      clearTimeout(timer);
    },
  };
}

/** MCP client over streamable HTTP: answers arrive as JSON or as a server-sent event stream. */
function httpClient(definition) {
  const url = expand(definition.url);
  let nextId = 1;
  let session = null;
  let ready = false;

  async function post(body, timeout) {
    const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
    for (const [key, value] of Object.entries(definition.headers ?? {})) headers[key.toLowerCase()] = expand(value);
    if (session) headers['mcp-session-id'] = session;
    if (ready) headers['mcp-protocol-version'] = PROTOCOL;
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    });
    session = response.headers.get('mcp-session-id') ?? session;
    const text = await response.text();
    if (body.id === undefined) return null;
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${text.slice(0, 160)}`);
    if (!(response.headers.get('content-type') ?? '').includes('text/event-stream')) return JSON.parse(text);
    for (const event of text.split(/\r?\n\r?\n/)) {
      const data = event
        .split(/\r?\n/)
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trim())
        .join('\n');
      if (!data) continue;
      const message = JSON.parse(data);
      if (message.id === body.id) return message;
    }
    throw new Error('the event stream held no answer');
  }

  return {
    request: (method, params, timeout = 60_000) => post({ jsonrpc: '2.0', id: nextId++, method, params }, timeout),
    async notify(method) {
      await post({ jsonrpc: '2.0', method }, 30_000);
      ready = true;
    },
    close: async () => {},
  };
}

const textOf = (result) =>
  (result?.content ?? [])
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('\n');

async function call(client, name, args, timeout) {
  const answer = await client.request('tools/call', { name, arguments: args }, timeout);
  if (answer.error) throw new Error(`${name}: ${answer.error.message}`);
  const text = textOf(answer.result);
  if (answer.result?.isError) throw new Error(`${name}: ${text.slice(0, 300)}`);
  return text;
}

/** Runs inside the page: waits for the 3D scene, then reports what the renderer is doing. */
const SCENE_PROBE = `async () => {
  const started = performance.now();
  // The scene publishes its renderer counters every 15 frames, so wait for a second batch.
  while (!(window.__orbe?.ready && window.__orbe.frames >= 30) && performance.now() - started < 45000) {
    await new Promise((r) => setTimeout(r, 250));
  }
  const gl = document.createElement('canvas').getContext('webgl2');
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  const s = window.__orbe ?? {};
  return {
    sceneReady: s.ready === true,
    frames: s.frames ?? 0,
    drawCalls: s.drawCalls ?? 0,
    triangles: s.triangles ?? 0,
    canvases: document.querySelectorAll('canvas').length,
    webgl2: Boolean(gl),
    renderer: gl ? String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : null,
    title: document.title,
  };
}`;

/** The first complete JSON object in a tool answer (answers wrap it in markdown and echo code after it). */
function firstJsonObject(text) {
  const start = text.indexOf('{');
  let depth = 0;
  let inString = false;
  for (let index = start; index !== -1 && index < text.length; index++) {
    const char = text[index];
    if (inString) {
      if (char === '\\') index++;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === '{') depth++;
    else if (char === '}' && --depth === 0) return text.slice(start, index + 1);
  }
  return null;
}

function sceneVerdict(text) {
  const json = firstJsonObject(text);
  const probe = json ? JSON.parse(json) : null;
  if (!probe?.sceneReady || !(probe.frames > 0) || !(probe.drawCalls > 0)) {
    throw new Error(`the 3D scene did not render: ${json ?? text.slice(0, 200)}`);
  }
  return `demo: "${probe.title}", ${probe.frames} frames, ${probe.drawCalls} draw calls, ${probe.triangles} triangles, ${probe.renderer}`;
}

const firstStringArgs = (tool, value) =>
  Object.fromEntries((tool?.inputSchema?.required ?? []).map((key) => [key, value]));

const DEEP = {
  async playwright(client, _tools, demoUrl) {
    await call(client, 'browser_navigate', { url: demoUrl }, 120_000);
    const verdict = sceneVerdict(await call(client, 'browser_evaluate', { function: SCENE_PROBE }, 90_000));
    const errors = await call(client, 'browser_console_messages', { level: 'error' }, 30_000);
    await call(client, 'browser_close', {}, 30_000);
    // The software rasteriser reports a stall as a console error; nothing else is acceptable.
    const real = errors.split('\n').filter((line) => /\[ERROR\]/i.test(line) && !/GPU stall due to ReadPixels/.test(line));
    if (real.length > 0) throw new Error(`console errors: ${real.slice(0, 2).join(' | ')}`);
    return verdict;
  },
  async 'chrome-devtools'(client, _tools, demoUrl) {
    const pages = await call(client, 'new_page', { url: demoUrl }, 120_000);
    const pageId = Number(pages.match(/^(\d+): .*\[selected\]/m)?.[1]);
    if (!pageId) throw new Error(`could not read the page id from: ${pages.slice(0, 200)}`);
    const verdict = sceneVerdict(await call(client, 'evaluate_script', { pageId, function: SCENE_PROBE }, 90_000));
    const errors = await call(client, 'list_console_messages', { pageId, types: ['error'] }, 30_000);
    await call(client, 'close_page', { pageId }, 30_000).catch(() => {});
    const real = errors.split('\n').filter((line) => /\[error\]/.test(line) && !/GPU stall due to ReadPixels/.test(line));
    if (real.length > 0) throw new Error(`console errors: ${real.slice(0, 2).join(' | ')}`);
    return verdict;
  },
  async context7(client, tools) {
    const tool = tools.find((candidate) => candidate.name === 'resolve-library-id');
    if (!tool) throw new Error('resolve-library-id is not offered any more');
    const text = await call(client, tool.name, firstStringArgs(tool, 'three.js'), 60_000);
    if (!/three/i.test(text)) throw new Error(`unexpected answer: ${text.slice(0, 200)}`);
    return `resolve-library-id("three.js") answered ${text.length} characters`;
  },
  async 'pmndrs-docs'(client) {
    const text = await call(client, 'search_docs', { query: 'useFrame', lib: 'react-three-fiber' }, 60_000);
    if (!/use-?frame/i.test(text)) throw new Error(`unexpected answer: ${text.slice(0, 200)}`);
    return `search_docs("useFrame") answered ${text.length} characters`;
  },
};

async function demoServer() {
  if (!existsSync(join(DEMO, 'out/index.html'))) return null;
  const port = await new Promise((done, reject) => {
    const probe = createServer();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port: free } = probe.address();
      probe.close(() => done(free));
    });
  });
  const child = spawn(process.execPath, [join(DEMO, 'scripts/serve-out.mjs'), String(port)], { stdio: 'ignore' });
  const url = `http://127.0.0.1:${port}/`;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      if ((await fetch(url, { signal: AbortSignal.timeout(2000) })).ok) return { url, stop: () => child.kill() };
    } catch {
      await new Promise((wait) => setTimeout(wait, 200));
    }
  }
  child.kill();
  throw new Error('the demo preview server did not start');
}

async function test(name, definition, demo) {
  const started = Date.now();
  const transport = definition.url ? 'http' : 'stdio';
  const row = { server: name, transport, ok: false };
  const client = transport === 'http' ? httpClient(definition) : stdioClient(definition);
  try {
    const init = await client.request('initialize', { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: CLIENT }, 240_000);
    if (init.error) throw new Error(init.error.message);
    row.identity = `${init.result.serverInfo?.name ?? '?'} ${init.result.serverInfo?.version ?? ''}`.trim();
    await client.notify('notifications/initialized');

    const tools = [];
    let cursor;
    do {
      const page = await client.request('tools/list', cursor ? { cursor } : {});
      if (page.error) throw new Error(page.error.message);
      tools.push(...page.result.tools);
      cursor = page.result.nextCursor;
    } while (cursor);
    row.tools = tools.length;
    row.toolNames = tools.map((tool) => tool.name);

    if (deep) {
      const browser = name === 'playwright' || name === 'chrome-devtools';
      if (browser && !demo) row.deep = 'skipped: build the demo first (npm run build in apps/demo)';
      else if (DEEP[name]) row.deep = await DEEP[name](client, tools, demo?.url);
      else row.deep = 'no tool call defined for this server';
    }
    row.ok = true;
  } catch (error) {
    row.error = error.message;
  } finally {
    await client.close();
    row.seconds = Number(((Date.now() - started) / 1000).toFixed(1));
  }
  return row;
}

const servers = JSON.parse(readFileSync(join(root, '.mcp.json'), 'utf8')).mcpServers;
const selected = Object.entries(servers).filter(([name]) => only.length === 0 || only.includes(name));
if (selected.length === 0) {
  console.error(`No server matches. Available: ${Object.keys(servers).join(', ')}`);
  process.exit(2);
}

const demo = deep ? await demoServer() : null;
const rows = [];
try {
  for (const [name, definition] of selected) {
    const row = await test(name, definition, demo);
    rows.push(row);
    const detail = row.ok ? `${row.identity}, ${row.tools} tools${row.deep ? ` — ${row.deep}` : ''}` : row.error;
    console.log(`${row.ok ? 'PASS' : 'FAIL'}  ${name} (${row.transport}, ${row.seconds} s): ${detail}`);
  }
} finally {
  demo?.stop();
}

if (jsonFile) {
  mkdirSync(dirname(resolve(jsonFile)), { recursive: true });
  writeFileSync(jsonFile, `${JSON.stringify({ date: new Date().toISOString(), deep, servers: rows }, null, 2)}\n`);
}
const failed = rows.filter((row) => !row.ok);
console.log(failed.length === 0 ? `\n${rows.length} of ${rows.length} servers passed.` : `\n${failed.length} of ${rows.length} servers FAILED.`);
process.exit(failed.length === 0 ? 0 : 1);
