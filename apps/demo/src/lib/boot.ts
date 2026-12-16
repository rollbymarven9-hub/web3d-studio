/**
 * Boot guard: what the page does while its own JavaScript has not started — or never does.
 *
 * The story hero is laid out as a scroll-driven stage that only JavaScript can drive, so its
 * CSS hides every chapter but the first. That is only safe once the app is known to be on its
 * way. The inline script below runs while the HTML is parsed, before the first paint:
 *
 *   <html data-js="loading">   scripts are enabled; the stage layout is used from the first paint
 *   <html data-js="ready">     the app started (set by <BootMark />)
 *   <html> (no attribute)      scripts are disabled, a chunk failed to load, or the app did not
 *                              start in time: the `still` variant in theme.css shows every chapter
 *
 * The guard gives up on the first of: one of the app's own scripts fails to load; the page has
 * finished loading and the app still has not started GRACE_AFTER_LOAD_MS later; or
 * START_DEADLINE_MS have passed. Giving up is final: if the app does start afterwards it stays
 * in still mode (see `appStarted`), so the page never changes shape under a visitor who is
 * already reading it.
 *
 * Written in ES5 on purpose: it has to run in browsers that cannot parse the app's bundles.
 * Its SHA-256 hash is added to the Content-Security-Policy by scripts/security-headers.mjs.
 */
const GRACE_AFTER_LOAD_MS = 3000;
const START_DEADLINE_MS = 10000;

export const BOOT_GUARD = `(function(w,d){var r=d.documentElement,s=0;function g(){if(s===0){s=2;r.removeAttribute('data-js')}}r.setAttribute('data-js','loading');w.__appStarted=function(){if(s===0)s=1;return s===1};w.addEventListener('error',function(e){var t=e.target;if(t&&t.tagName==='SCRIPT'&&String(t.src).indexOf('/_next/')>-1)g()},true);w.addEventListener('load',function(){setTimeout(g,${GRACE_AFTER_LOAD_MS})});setTimeout(g,${START_DEADLINE_MS})})(window,document)`;

declare global {
  interface Window {
    /** Defined by BOOT_GUARD. Claims the page for the app; `false` if the guard already gave up. */
    __appStarted?: () => boolean;
  }
}

let started: boolean | undefined;

/**
 * Whether the app started before the boot guard gave up. Browser only. The first call settles
 * it for the lifetime of the page: from then on the guard can no longer give up. `false` as well
 * when the guard is missing from the document, which keeps the page in still mode — a loud
 * failure in the end-to-end tests instead of a silent flash of hidden chapters.
 */
export function appStarted(): boolean {
  if (started === undefined) started = window.__appStarted?.() ?? false;
  return started;
}
