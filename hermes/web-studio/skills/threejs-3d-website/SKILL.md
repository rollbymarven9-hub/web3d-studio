---
name: threejs-3d-website
description: Build a real-time Three.js scene driven by scroll.
version: 1.0.0
author: web-studio
license: MIT
platforms: [linux, macos]
metadata:
  hermes:
    tags: [web, threejs, webgl, 3d, glb, gltf, scroll, gsap, animation, performance]
    category: web-studio
    related_skills: [pro-website-builder, cinematic-scroll-hero, website-launch-qa]
---

# Three.js 3D Website Skill

Creates and tunes a real-time WebGL hero: the visitor's scroll moves a camera along a path, takes
an object apart, and switches the text beats, while the pointer adds parallax. It covers procedural
objects and real GLB product models, plus the performance and fallback work that makes 3D safe to
ship. It does not model assets — bring a GLB, or use the procedural object in the template.

## When to Use

- The user wants an interactive or "real 3D" website, a product they can see from every angle, or
  a reference built with Three.js / WebGL.
- A GLB/GLTF model exists and should be the centrepiece of the page.
- An abstract, brand-coloured 3D object fits the brand better than footage.

Choose `cinematic-scroll-hero` instead when the look must be photoreal and no 3D model exists:
pre-rendered frames are cheaper to make convincing than real-time materials.

## Prerequisites

- A project scaffolded by `pro-website-builder` with `hero="three"` (Vite, `three`, `gsap`, `lenis`).
- Node.js 20+ and npm for `terminal` commands.
- For models: a `.glb` file the user has the rights to use. Optimise it with
  `npx -y @gltf-transform/cli optimize in.glb out.glb --compress meshopt --texture-compress webp`.
- A browser tool (`browser_exec`) to look at the result; WebGL must be judged by eye.

## How to Run

    cd <project> && npm install && npm run dev

The scene lives in `src/hero/three-hero.js`. Edit it with `read_file` and `patch`, reload, and
capture screenshots at several scroll positions.

To use a real model instead of the procedural object, put the file in `public/models/` and add
the attribute to the hero element in `index.html`:

    <section class="hero" id="top" data-hero="three" data-model="./models/product.glb">

## Quick Reference

| Change | Where in `three-hero.js` |
|---|---|
| Camera journey | `path = new THREE.CatmullRomCurve3([...])` — four or more points |
| What the camera looks at | `lookBase` (set by `layout()`), blended toward the object by `explode` |
| Where the object sits and how big | `freeRoom()`, `objectRoom()`, `layout()`; `OBJECT_RADIUS` for a new model |
| When the object is shown whole, half or not at all | `MIN_ROOM`, `MIN_PEEK`; sets `[data-no-room]` on the hero |
| The view shown without scroll | `STILL_PROGRESS` |
| Exploded-view timing | `smoothstep(0.22, 0.5, p) * (1 - smoothstep(0.72, 0.95, p))` |
| Lighting | `HemisphereLight`, `key`, `rim` (accent colour), `coreLight` |
| Material of the parts | `shardMaterial` (`MeshPhysicalMaterial`) |
| Dust particles | `COUNT`, `PointsMaterial` |
| Scroll smoothing | `state.eased += (state.progress - state.eased) * 0.085` |
| Scroll length | `.hero[data-hero='three']` height in `sections.css` |
| Colours | read from `--accent`, `--bg`, `--fg` in `tokens.css` |

Recipes for lighting, materials, camera moves, and budgets: `references/scene-recipes.md`.

## Procedure

1. **Decide what the 3D explains.** One sentence: "As you scroll, the ______ ______ to show
   ______." If nothing is explained or revealed, simplify to a slow orbit with strong lighting.
2. **Choose the subject.** A real GLB when the user has one; otherwise restyle the procedural
   object (geometry, material, colours) so it belongs to this brand. Never present a stock object
   as the client's product.
3. **Prepare the model.** Target under 2 MB and 150k triangles after optimisation, textures at
   most 2048 px. Run the `gltf-transform` command above, place the result in `public/models/`, set
   `data-model`. The template centres and scales it and applies the scroll rotation.
4. **Stage the first frame.** `layout()` measures the room the copy and the nav leave (beside
   the column on wide screens, above the copy otherwise) and frames the object there; change
   `freeRoom()` or the object's radius, not fixed offsets. With little height above the copy the
   object rises from behind it; with none (a phone on its side) it is not drawn and the hero is
   not pinned. Capture 1440 px, 390 px and 360×640 screenshots; the headline and the nav must
   stay fully readable.
5. **Choreograph the camera.** Edit the spline points for three moments that match the three text
   beats: establishing view, close-up of the most interesting detail, resolved final view. Keep
   the motion continuous — the visitor can scroll backward.
6. **Light and material.** Follow `references/scene-recipes.md`: a soft fill, one key, one accent
   rim. Matte objects need contrast in the lighting; glossy ones need something to reflect.
7. **Tune pacing.** Adjust the hero track height and the smoothing factor until one mouse-wheel
   notch feels like a deliberate, small move.
8. **Performance pass.** Check `renderer.info.render` (draw calls, triangles) from the console.
   Keep DPR capped at 2, particles lower on small screens, and the loop paused off screen (the
   template does all three — do not remove them).
9. **Fallbacks.** Confirm the still layout (reduced motion, a phone held sideways, no
   JavaScript) and the no-WebGL fallback still work after your edits (see Verification).

## Pitfalls

- **Object behind the headline.** The most common failure. Fix the framing in `layout()`, not by
  shrinking the text. Mid-scroll the close-up does pass behind the copy: that is what the plate
  (`.hero__beat::before` in `sections.css`) is for, so keep it and check contrast there.
- **Object under the nav.** The nav has no background until the page scrolls, so its links need
  a clear backdrop: `freeRoom()` starts below the nav. Do not add a "draw it anyway" fallback
  for small screens; that is how a link ends up at 3.97:1 over a bright facet. The dust does
  drift under the nav: the dense band in `.hero__shade` (`--nav-band`) is what keeps a link
  readable when a speck passes behind it (4.1:1 with the lighter band it replaced). Keep it.
- **Unoptimised models.** A 40 MB GLB straight from a modelling tool will stall phones. Always
  run the optimise step and check the file size.
- **Draco-compressed files.** They need decoder files hosted alongside the site. Prefer meshopt
  (`--compress meshopt`), which the template decodes with no extra files.
- **Environment maps from a CDN.** Network-loaded HDRIs fail offline and add a third-party
  dependency. Use lights, or `RoomEnvironment` from `three/addons` generated locally.
- **Animating in a `scroll` listener.** Set a target in the scroll callback and ease toward it in
  the render loop, as the template does; direct updates stutter.
- **Leaking GPU memory.** Dispose geometries, materials, and textures you replace; `mount()`
  returns `destroy()` for a reason. It also returns `setLive()`: the page switches between the
  pinned and the still layout without creating a second renderer.
- **Tone mapping and colour.** Keep `outputColorSpace = SRGBColorSpace`; colour textures must be
  sRGB, data textures (normal, roughness) linear, or the model looks washed out.
- **Assuming a GPU.** Low-end devices and some corporate browsers have no WebGL. The static
  fallback is part of the feature.

## Verification

- `npm run build` succeeds; the 3D code is in its own chunk (it must not block first paint).
- With `browser_exec`: screenshots at 0%, 40%, and 80% of the hero scroll show three clearly
  different views, each with its own text beat, and no console errors.
- A screenshot with reduced motion emulated shows a still frame behind the first beat and the
  other beats below it as plain content. At 844×390 the beats are plain content too and the
  object is gone (`data-no-room` on the hero); at 360×560 it sits in a band above the copy.
- Turning a 390×844 viewport to 844×390 and back leaves a working scroll-driven hero.
- With WebGL disabled (or `data-hero` pointing at a missing module) the page still shows the
  headline and buttons on the gradient stage.
- At 390 px wide the object and the headline do not collide.
- For a GLB: the browser console shows no "model failed to load" warning.
