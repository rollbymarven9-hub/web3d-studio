import * as THREE from 'three';
import { WIDE_QUERY, bindHeroScroll, cssVar, onVisibility, smoothstep } from './shared.js';

/**
 * Real-time 3D hero.
 *
 * Scroll drives three things at once: the camera travels along a spline,
 * the object "explodes" into its parts and reassembles, and the text beats
 * change. Swap the procedural object for a real product model by adding
 * data-model="./models/product.glb" to the .hero element.
 *
 * `live` is the pinned, scroll-driven layout. Without it (small screen, reduced motion) the
 * canvas shows one composed view behind the first beat; main.js switches with setLive().
 * Either way the object is framed in the room the copy leaves, measured from the page. With
 * little room above the copy it rises from behind it instead, and with none ([data-no-room])
 * it is not drawn at all.
 */
const STILL_PROGRESS = 0.12; // the view shown when scroll does not drive the scene
const OBJECT_RADIUS = 1.4;
const MIN_ROOM = 0.22; // shorter side of the smallest room the object is shown whole in, in view heights
const MIN_PEEK = 0.12; // with less height than this above the copy there is nothing worth showing

export async function mount(hero, { live, reduced, ScrollTrigger }) {
  const canvas = hero.querySelector('[data-hero-canvas]');
  const nav = document.querySelector('[data-nav]');
  const beats = [...hero.querySelectorAll('[data-beat]')];
  const wide = window.matchMedia(WIDE_QUERY);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const accent = new THREE.Color(cssVar('--accent', '#ff5a36'));
  const bg = new THREE.Color(cssVar('--bg', '#0b0b0d'));
  const fg = new THREE.Color(cssVar('--fg', '#f4f1ea'));

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(bg, 7, 16);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.25, 6.4),
    new THREE.Vector3(2.6, 1.2, 4.6),
    new THREE.Vector3(3.4, -0.4, 1.4),
    new THREE.Vector3(0.6, 0.5, 4.2),
  ]);

  // Lights: a soft sky fill, a white key and an accent rim.
  scene.add(new THREE.HemisphereLight(fg, bg, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(3, 4, 5);
  const rim = new THREE.DirectionalLight(accent, 4.5);
  rim.position.set(-4, -1, -3);
  scene.add(key, rim);

  const rig = new THREE.Group(); // pointer parallax + layout offset
  const object = new THREE.Group(); // idle spin
  rig.add(object);
  scene.add(rig);

  // --- The object: an icosahedron split into 20 shards around a glowing core.
  const shards = [];
  const shardMaterial = new THREE.MeshPhysicalMaterial({
    color: fg.clone().lerp(bg, 0.72),
    metalness: 0.55,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const ico = new THREE.IcosahedronGeometry(1.35, 0); // polyhedron geometries are already non-indexed
  const pos = ico.getAttribute('position');
  for (let f = 0; f < pos.count; f += 3) {
    const a = new THREE.Vector3().fromBufferAttribute(pos, f);
    const b = new THREE.Vector3().fromBufferAttribute(pos, f + 1);
    const c = new THREE.Vector3().fromBufferAttribute(pos, f + 2);
    const centroid = new THREE.Vector3().add(a).add(b).add(c).divideScalar(3);
    const inner = centroid.clone().multiplyScalar(0.42);
    const shrink = (v) => v.clone().lerp(centroid, 0.045).sub(centroid); // hairline gaps between shards
    const [la, lb, lc, li] = [shrink(a), shrink(b), shrink(c), inner.clone().sub(centroid)];
    const geo = new THREE.BufferGeometry().setFromPoints([la, lb, lc, la, li, lb, lb, li, lc, lc, li, la]);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, shardMaterial);
    mesh.position.copy(centroid);
    mesh.userData = {
      home: centroid.clone(),
      dir: centroid.clone().normalize(),
      spin: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(2.4),
    };
    shards.push(mesh);
    object.add(mesh);
  }
  ico.dispose();

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.5, 3),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 1.35, roughness: 0.35 }),
  );
  const coreLight = new THREE.PointLight(accent, 6, 8, 1.6);
  object.add(core, coreLight);

  const orbit = new THREE.Mesh(
    new THREE.TorusGeometry(2.25, 0.008, 8, 160),
    new THREE.MeshBasicMaterial({ color: fg, transparent: true, opacity: 0.35 }),
  );
  orbit.rotation.x = Math.PI / 2.35;
  const orbit2 = orbit.clone();
  orbit2.scale.setScalar(1.28);
  orbit2.rotation.set(Math.PI / 1.7, 0.5, 0);
  rig.add(orbit, orbit2);

  // --- Dust: cheap depth cue that makes camera travel readable.
  const COUNT = window.innerWidth < 768 ? 700 : 1600;
  const dust = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const r = 3 + Math.random() * 8;
    const t = Math.random() * Math.PI * 2;
    const p = Math.acos(2 * Math.random() - 1);
    dust.set([r * Math.sin(p) * Math.cos(t), r * Math.cos(p) * 0.7, r * Math.sin(p) * Math.sin(t)], i * 3);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  const sctx = sprite.getContext('2d');
  const glow = sctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  sctx.fillStyle = glow;
  sctx.fillRect(0, 0, 32, 32);
  const dustMap = new THREE.CanvasTexture(sprite);
  const points = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ color: fg, map: dustMap, size: 0.05, transparent: true, opacity: 0.6, sizeAttenuation: true, depthWrite: false }),
  );
  scene.add(points);

  // --- Optional real model (GLB/GLTF) replaces the procedural shards.
  let model = null;
  if (hero.dataset.model) {
    try {
      const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/libs/meshopt_decoder.module.js'),
      ]);
      // Meshopt-compressed GLBs (gltf-transform optimize --compress meshopt) decode with no extra files to host.
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
      const gltf = await loader.loadAsync(new URL(hero.dataset.model, document.baseURI).href);
      model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3()).length() || 1;
      model.position.sub(box.getCenter(new THREE.Vector3()));
      const holder = new THREE.Group();
      holder.add(model);
      holder.scale.setScalar(3.2 / size);
      shards.forEach((s) => (s.visible = false));
      core.visible = false;
      object.add(holder);
    } catch (err) {
      console.warn('[three-hero] model failed to load, keeping procedural object:', err);
      model = null;
    }
  }

  // --- State driven by scroll + pointer, eased every frame.
  const state = { progress: live ? 0 : STILL_PROGRESS, eased: live ? 0 : STILL_PROGRESS, px: 0, py: 0 };
  const look = new THREE.Vector3();
  const lookBase = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  let pathScaleX = 1;

  /**
   * The part of the picture the copy and the nav leave free, in fractions of the canvas. Beside
   * the column the object may run a little off the right edge; above the copy it stops short
   * of the dense part of the plate (sections.css, --plate-rise).
   */
  function freeRoom(w, h) {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const room = { left: 0, right: 1, top: (nav?.offsetHeight ?? 0) / h, bottom: 1 };
    for (const beat of beats) {
      if (beat.offsetTop >= h) continue; // below the picture: the still layout stacks the beats
      if (wide.matches) room.left = Math.max(room.left, (beat.offsetLeft + beat.offsetWidth) / w + 0.01);
      else room.bottom = Math.min(room.bottom, (beat.offsetTop + beat.firstElementChild.offsetTop - 2.25 * rem) / h);
    }
    if (wide.matches) room.right = 1.06;
    return room;
  }

  /** Shorter side of a room, in view heights: what the object is sized to. */
  const roomSide = (room, aspect) => Math.min(room.bottom - room.top, (room.right - room.left) * aspect);

  /**
   * The room the object is framed in, in the layout the page is in right now, or null when
   * there is nowhere to put it (a phone on its side, long copy on a small screen): under the
   * nav and behind the text it would only be clutter.
   *
   * Above the copy, a room too short to hold the object whole is stretched down behind the
   * copy to twice its height: the object's centre lands on the edge of the plate and its upper
   * half rises over the copy, still clear of the nav.
   */
  function objectRoom(w, h) {
    const room = freeRoom(w, h);
    if (!wide.matches) {
      const above = room.bottom - room.top;
      if (above < MIN_PEEK) return null;
      if (above < MIN_ROOM) room.bottom = room.top + 2 * above;
    }
    return roomSide(room, w / h) >= MIN_ROOM ? room : null;
  }

  /** main.js asks before it pins the hero: a pinned stage with no picture is a long scroll for nothing. */
  function hasRoom() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    return Boolean(w && h) && objectRoom(w, h) !== null;
  }

  let shown = true;

  function layout() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 52 : 38; // widen on portrait so the object is not cropped
    camera.updateProjectionMatrix();

    // Copy sits in a column on the left on wide screens and below the object otherwise.
    rig.position.set(wide.matches ? 2.05 : 0, wide.matches ? 0.2 : 0.55, 0);
    pathScaleX = wide.matches ? 1 : 0.45;

    // Frame the object in the free room as seen from where the camera rests: aim the camera so
    // that the object lands in the middle of the room, and size the object to the room.
    const room = objectRoom(w, h);
    shown = room !== null;
    hero.toggleAttribute('data-no-room', !shown); // sections.css fades the canvas out and drops the plate
    if (!shown) return;
    const side = roomSide(room, camera.aspect);
    path.getPoint(live ? 0 : STILL_PROGRESS, tmp);
    tmp.x *= pathScaleX;
    const reach = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * tmp.distanceTo(rig.position); // half the view height at the object
    rig.scale.setScalar(THREE.MathUtils.clamp((0.94 * side * reach) / OBJECT_RADIUS, 0.4, 1.15));
    lookBase.set(
      rig.position.x - (room.left + room.right - 1) * reach * camera.aspect,
      rig.position.y - (1 - room.top - room.bottom) * reach,
      0,
    );
  }

  function render(timeMs) {
    const t = timeMs / 1000;
    state.eased += (state.progress - state.eased) * 0.085;
    const p = state.eased;

    const explode = smoothstep(0.22, 0.5, p) * (1 - smoothstep(0.72, 0.95, p));

    path.getPoint(p, camera.position);
    camera.position.x *= pathScaleX;
    // Drift the aim toward the object during the close-up so the exploded parts stay in frame.
    look.copy(lookBase).lerp(rig.position, explode * 0.55);
    camera.lookAt(look);
    for (const s of shards) {
      const { home, dir, spin } = s.userData;
      s.position.copy(home).add(tmp.copy(dir).multiplyScalar(explode * 1.15));
      s.rotation.set(spin.x * explode, spin.y * explode, spin.z * explode);
    }
    core.scale.setScalar(1 + explode * 0.55 + Math.sin(t * 2) * 0.03);
    coreLight.intensity = 6 + explode * 18;

    object.rotation.y = t * 0.16 + p * Math.PI * 1.5;
    object.rotation.x = Math.sin(t * 0.3) * 0.12;
    rig.rotation.y += (state.px * 0.28 - rig.rotation.y) * 0.05;
    rig.rotation.x += (-state.py * 0.18 - rig.rotation.x) * 0.05;
    orbit.rotation.z = t * 0.12;
    orbit2.rotation.z = -t * 0.08;
    points.rotation.y = t * 0.012 + p * 0.6;

    renderer.render(scene, camera);
  }

  // The canvas changes size with the window; the beats, with the window and with late fonts.
  layout();
  const ro = new ResizeObserver(() => { layout(); if (reduced && shown) render(0); });
  ro.observe(canvas);
  beats.forEach((beat) => ro.observe(beat));

  // Scroll drives the scene only in the live layout.
  let trigger = null;
  function setLive(next) {
    live = next;
    trigger?.kill();
    trigger = live ? bindHeroScroll(hero, { ScrollTrigger, onProgress: (v) => { state.progress = v; } }) : null;
    if (!live) state.progress = STILL_PROGRESS;
    layout();
    if (reduced && shown) { state.eased = state.progress; render(0); }
  }
  setLive(live);

  if (reduced) {
    return { setLive, hasRoom, destroy() { trigger?.kill(); ro.disconnect(); renderer.dispose(); } };
  }

  // Render only while the picture is on screen and has somewhere to go.
  let raf = 0;
  const loop = (time) => { if (shown) render(time); raf = requestAnimationFrame(loop); };
  const stopWatching = onVisibility(canvas, (visible) => {
    cancelAnimationFrame(raf);
    if (visible) raf = requestAnimationFrame(loop);
  });

  const onPointer = (e) => {
    state.px = (e.clientX / window.innerWidth) * 2 - 1;
    state.py = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener('pointermove', onPointer, { passive: true });

  return {
    setLive,
    hasRoom,
    destroy() {
      cancelAnimationFrame(raf);
      stopWatching();
      ro.disconnect();
      trigger?.kill();
      window.removeEventListener('pointermove', onPointer);
      renderer.dispose();
    },
  };
}
