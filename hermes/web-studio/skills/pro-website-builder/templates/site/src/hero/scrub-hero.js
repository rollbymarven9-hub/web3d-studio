import { bindHeroScroll, cssVar, onVisibility } from './shared.js';

/**
 * Scroll-scrubbed frame-sequence hero ("pre-rendered 3D").
 *
 * A video (AI-generated or rendered) is exported to still frames; scroll
 * position picks the frame and it is painted to a canvas. This is far more
 * reliable than seeking a <video> and works on every static host.
 *
 * Frames: public/frames/manifest.json + desktop/ and mobile/ folders, produced
 * by extract_frames.py. With no manifest a procedural placeholder is drawn so
 * the page is usable before the real assets exist.
 *
 * `live` is the pinned, scroll-driven layout. Without it (small screen, reduced motion) one
 * frame is shown behind the first beat; main.js switches with setLive().
 */
const STILL_PROGRESS = 0.35; // the frame shown when scroll does not drive the sequence

export async function mount(hero, { live, ScrollTrigger }) {
  const canvas = hero.querySelector('[data-hero-canvas]');
  const ctx = canvas.getContext('2d', { alpha: false });
  const base = new URL(hero.dataset.frames || 'frames/', document.baseURI);

  const state = { target: live ? 0 : STILL_PROGRESS, current: live ? 0 : STILL_PROGRESS, drawn: -1, dirty: true };

  let manifest = null;
  try {
    const res = await fetch(new URL('manifest.json', base));
    if (res.ok) manifest = await res.json();
  } catch { /* no manifest: placeholder mode */ }

  let frames = [];
  let count = 0;
  let loadAll = () => {};
  if (manifest && manifest.count > 0) {
    const variants = manifest.variants || {};
    const small = window.innerWidth < 768 && variants.mobile;
    const variant = small ? variants.mobile : variants.desktop || Object.values(variants)[0];
    count = manifest.count;
    frames = new Array(count).fill(null);
    const pad = manifest.pad || 4;
    const urlFor = (i) => new URL(`${variant.dir}/${manifest.prefix || 'f_'}${String(i + 1).padStart(pad, '0')}.${manifest.ext || 'webp'}`, base).href;

    const load = (i) => new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { frames[i] = img; state.dirty = true; resolve(); };
      img.onerror = () => resolve();
      img.src = urlFor(i);
    });

    // First paint fast: the frame for the current position, then coarse-to-fine
    // so scrubbing is usable long before every frame has arrived.
    await load(Math.round(state.target * (count - 1)));
    const order = [];
    const seen = new Set();
    for (let stride = 16; stride >= 1; stride = Math.floor(stride / 2)) {
      for (let i = 0; i < count; i += stride) if (!seen.has(i)) { seen.add(i); order.push(i); }
    }
    // The rest of the sequence is only needed once scroll drives it.
    let started = false;
    loadAll = () => {
      if (started) return;
      started = true;
      let next = 0;
      const worker = async () => { while (next < order.length) await load(order[next++]); };
      Array.from({ length: 6 }, worker);
    };
  } else {
    console.info('[scrub-hero] No frames/manifest.json found — drawing a placeholder. Run extract_frames.py to add real frames.');
  }

  function nearestLoaded(i) {
    if (frames[i]) return frames[i];
    for (let d = 1; d < count; d++) {
      if (frames[i - d]) return frames[i - d];
      if (frames[i + d]) return frames[i + d];
    }
    return null;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    state.dirty = true;
  }

  function drawCover(img) {
    const cw = canvas.width, ch = canvas.height;
    const scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    const fx = Number(hero.dataset.focusX ?? 0.5), fy = Number(hero.dataset.focusY ?? 0.5);
    ctx.drawImage(img, (cw - w) * fx, (ch - h) * fy, w, h);
  }

  function drawPlaceholder(p) {
    const cw = canvas.width, ch = canvas.height;
    ctx.fillStyle = cssVar('--bg', '#0b0b0d');
    ctx.fillRect(0, 0, cw, ch);
    const cx = cw * (cw > ch ? 0.68 : 0.5), cy = ch * (cw > ch ? 0.48 : 0.36);
    const R = Math.min(cw, ch) * 0.3;
    ctx.lineWidth = Math.max(1.5, cw / 900);
    for (let k = 0; k < 14; k++) {
      const a = p * Math.PI * 2 + (k / 14) * Math.PI;
      ctx.strokeStyle = cssVar('--accent', '#ff5a36');
      ctx.globalAlpha = 0.18 + 0.6 * Math.abs(Math.sin(a));
      ctx.beginPath();
      ctx.ellipse(cx, cy, R * (0.45 + p * 0.55), R * Math.abs(Math.cos(a)) * (0.45 + p * 0.55) + 1, a * 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function paint() {
    const before = state.current;
    state.current += (state.target - state.current) * (live ? 0.18 : 1);
    if (Math.abs(state.target - state.current) < 0.0004) state.current = state.target;
    if (!count) {
      if (state.dirty || state.current !== before) drawPlaceholder(state.current);
      state.dirty = false;
      return;
    }
    const i = Math.round(state.current * (count - 1));
    if (i === state.drawn && !state.dirty) return;
    const img = nearestLoaded(i);
    if (!img) return;
    drawCover(img);
    state.drawn = i;
    state.dirty = false;
  }

  resize();
  paint();
  const ro = new ResizeObserver(() => { resize(); paint(); });
  ro.observe(canvas);

  // Paint only while the picture is on screen; a frame is redrawn only when it changes.
  let raf = 0;
  const loop = () => { paint(); raf = requestAnimationFrame(loop); };
  const stopWatching = onVisibility(canvas, (visible) => {
    cancelAnimationFrame(raf);
    if (visible) raf = requestAnimationFrame(loop);
  });

  // Scroll drives the sequence only in the live layout.
  let trigger = null;
  function setLive(next) {
    live = next;
    trigger?.kill();
    trigger = null;
    if (live) {
      loadAll();
      trigger = bindHeroScroll(hero, { ScrollTrigger, onProgress: (v) => { state.target = v; } });
    } else {
      state.target = STILL_PROGRESS;
    }
    state.dirty = true;
  }
  setLive(live);

  return {
    setLive,
    destroy() { cancelAnimationFrame(raf); stopWatching(); ro.disconnect(); trigger?.kill(); },
  };
}
