let cached: boolean | undefined;

/** True when the browser can create a WebGL context. Probed once, then cached. */
export function isWebGLAvailable(): boolean {
  if (typeof document === 'undefined') return false;
  if (cached === undefined) {
    try {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
      cached = Boolean(context);
      // Release the probe context right away: browsers cap the number of live contexts.
      context?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      cached = false;
    }
  }
  return cached;
}
