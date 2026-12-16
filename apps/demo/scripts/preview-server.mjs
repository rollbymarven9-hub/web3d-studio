// Start scripts/serve-out.mjs on a port and wait until it answers, for the scripts that need
// the exported site running (capture, make-og, lighthouse).
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SERVE = fileURLToPath(new URL('./serve-out.mjs', import.meta.url));

/** Resolves with the server process once it answers; rejects if it exits or stays silent. */
export async function startPreviewServer(port, { timeoutMs = 15_000 } = {}) {
  // stderr is inherited so that the server's own explanation (no `out/` yet) reaches the terminal.
  const server = spawn(process.execPath, [SERVE, String(port)], { stdio: ['ignore', 'ignore', 'inherit'] });
  let exitCode = null;
  server.once('exit', (code) => {
    exitCode = code ?? 1;
  });

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (exitCode !== null) throw new Error(`The preview server stopped (exit code ${exitCode}) before answering.`);
    try {
      await fetch(`http://127.0.0.1:${port}/`, { method: 'HEAD', signal: AbortSignal.timeout(1000) });
      return server;
    } catch {
      await new Promise((done) => setTimeout(done, 100));
    }
  }
  server.kill();
  throw new Error(`The preview server did not answer on port ${port} within ${timeoutMs} ms.`);
}
