# Scene recipes for the Three.js hero

Snippets assume the variables in `src/hero/three-hero.js` (`scene`, `camera`, `object`, `rig`,
`accent`, `bg`, `fg`, `state`).

## Camera choreography

The camera follows `path.getPoint(p)` where `p` is eased scroll progress (0 → 1).

```js
const path = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0.25, 6.4),   // 0.00  establishing: whole object, room for the headline
  new THREE.Vector3(2.6, 1.2, 4.6),  // 0.33  rising orbit: reveals a second face
  new THREE.Vector3(3.6, -0.3, 2.4), // 0.66  close-up: the detail worth seeing
  new THREE.Vector3(0.6, 0.5, 4.2),  // 1.00  resolve: calm final composition
]);
```

Guidelines:
- Keep consecutive points within about 40° of orbit of each other; larger jumps make the spline swing wide.
- Close-ups: no nearer than 1.6× the object's radius or the near plane will clip it.
- Move the *look target* less than the camera — a steady target reads as confident.
- Narrow screens: scale the path's x (`pathScaleX`) so the object does not leave the frame.

## Lighting setups

**Studio product (default)** — soft fill, white key, accent rim:
```js
scene.add(new THREE.HemisphereLight(fg, bg, 0.9));
const key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(3, 4, 5);
const rim = new THREE.DirectionalLight(accent, 4.5);   rim.position.set(-4, -1, -3);
```

**Reflections without downloading an HDRI** — for metals and glass:
```js
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.8;
```

**Dramatic / luxury** — drop the hemisphere to 0.25, one narrow key from the side, strong rim.
Dark scenes need a visible edge light or the object disappears into the background.

## Materials

| Look | Material settings |
|---|---|
| Satin metal | `MeshPhysicalMaterial({ metalness: 1, roughness: 0.3 })` + environment |
| Painted / ceramic | `metalness: 0, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.15` |
| Matte clay | `MeshStandardMaterial({ roughness: 0.9 })` with strong key/rim contrast |
| Glass | `transmission: 1, thickness: 0.6, roughness: 0.05, ior: 1.45` — costly; one object at most |
| Glow | `emissive: accent, emissiveIntensity: 1.2–2` plus a `PointLight` of the same colour |
| Faceted | `flatShading: true` on low-poly geometry |

Transmission and clearcoat add render passes: test on a phone before committing to them.

## Scroll-driven effects

**Exploded view** (in the template): each part moves along its own direction by
`explode`, a 0→1→0 window over the scroll. For a GLB with named parts:

```js
model.traverse((o) => {
  if (!o.isMesh) return;
  o.userData.home = o.position.clone();
  o.userData.dir = o.position.clone().normalize();          // or a hand-authored vector per part
});
// in render():
model.traverse((o) => {
  if (o.userData.home) o.position.copy(o.userData.home).addScaledVector(o.userData.dir, explode * 0.6);
});
```

**Colour or finish change by scroll** — lerp a material colour between beats:
```js
material.color.lerpColors(colourA, colourB, smoothstep(0.4, 0.6, p));
```

**Playing a model's own animation by scroll** (GLB with clips):
```js
const mixer = new THREE.AnimationMixer(model);
const action = mixer.clipAction(gltf.animations[0]); action.play(); action.paused = true;
// in render():
action.time = p * action.getClip().duration; mixer.update(0);
```

## Performance budgets

| Item | Budget for a hero |
|---|---|
| Device pixel ratio | cap at 2 (1.5 if the scene is heavy) |
| Triangles on screen | under 300k desktop, under 150k mobile |
| Draw calls | under 100 |
| Textures | at most 2048 px, WebP or KTX2; mip-mapped |
| Model file | under 2 MB after `gltf-transform optimize` |
| JavaScript for 3D | lazy-loaded chunk, not in the main bundle |
| Frame time | 16 ms on a mid-range laptop; 33 ms acceptable on old phones |

Inspect at runtime:
```js
console.table(renderer.info.render);   // calls, triangles
console.table(renderer.info.memory);   // geometries, textures
```

Cheap wins, in order: lower DPR → fewer particles → merge static meshes → smaller textures →
remove transmission/clearcoat → simpler geometry.

## React projects

When the site is React or Next.js, port the same scene with `@react-three/fiber`: the scene
becomes components inside `<Canvas dpr={[1, 2]}>`, the render loop becomes `useFrame`, and scroll
progress is kept in a ref updated by GSAP ScrollTrigger (never in React state — it would re-render
every frame). Load the canvas with `dynamic(() => import('./Scene'), { ssr: false })` so the
page's HTML and headline render before WebGL starts.
