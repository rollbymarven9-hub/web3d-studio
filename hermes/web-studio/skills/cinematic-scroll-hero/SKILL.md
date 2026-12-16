---
name: cinematic-scroll-hero
description: Turn an AI video into a scroll-scrubbed 3D-style hero.
version: 1.0.0
author: web-studio
license: MIT
platforms: [linux, macos]
metadata:
  hermes:
    tags: [web, hero, scroll, animation, video, frames, higgsfield, gsap, canvas]
    category: web-studio
    related_skills: [pro-website-builder, threejs-3d-website, website-launch-qa]
---

# Cinematic Scroll Hero Skill

Builds the "3D animation in the header" seen on premium product sites: a short video of an object
or scene (usually AI-generated from a still) is exported to frames, and the visitor's scroll plays
it forward and backward on a canvas. It looks like real-time 3D but is pre-rendered, so it can be
photoreal and runs on any device. It does not create interactive 3D — use `threejs-3d-website`
when the visitor must rotate, configure, or otherwise control the object.

## When to Use

- The user wants a product, vehicle, building, or dish that rotates, assembles, or "explodes"
  into parts as the page scrolls.
- A reference site or tutorial shows scroll-controlled video in the hero.
- Photoreal quality matters more than interactivity.

## Prerequisites

- A project scaffolded by `pro-website-builder` with `hero="scrub"` (or any page that includes
  the template's `src/hero/scrub-hero.js`).
- `ffmpeg` and `ffprobe` on PATH (`ffmpeg -version`). Debian/Ubuntu: `apt-get install -y ffmpeg`;
  macOS: `brew install ffmpeg`.
- A source video. Three ways to get one, in order of preference:
  1. The user supplies footage or a 3D render.
  2. Higgsfield MCP, if connected (`hermes mcp add higgsfield --url https://mcp.higgsfield.ai/mcp --auth oauth`;
     sign-in happens in the browser, no API key). Its tools appear as `mcp__higgsfield__*`.
  3. Hermes' own `image_generate` and `video_generate` tools with whatever backend is configured.
- Generation spends the user's credits. State how many images and videos you plan to generate
  and wait for a yes before starting.

## How to Run

Extract frames into the site with the plugin tool:

    web_studio_extract_frames(video="~/sites/acme/source/hero.mp4", out_dir="~/sites/acme/public/frames", frames=120)

or through `terminal`:

    python3 ${HERMES_SKILL_DIR}/scripts/extract_frames.py ~/sites/acme/source/hero.mp4 --out ~/sites/acme/public/frames --frames 120

Both write `manifest.json` plus `desktop/` and `mobile/` WebP sequences that `scrub-hero.js` reads.

## Quick Reference

| Setting | Where | Default | Guidance |
|---|---|---|---|
| Frame count | `frames` | 120 | 90–150; more is smoother but heavier |
| Desktop width | `width` | 1920 | never upscale the source |
| Mobile width | `mobile_width` | 960 | `0` to skip the mobile variant |
| Quality | `quality` | 80 | drop to 70 when over budget |
| Trim | `start`, `end` (seconds) | whole clip | cut slow starts and tail artefacts |
| Scroll length | `.hero` height in `sections.css` | 320vh | 250–450vh |
| Crop focus | `data-focus-x`, `data-focus-y` on `.hero` | 0.5 | 0–1; where the subject sits when cropping |
| Frames folder | `data-frames` on `.hero` | `frames/` | relative to the page |
| Weight budget | desktop / mobile sequence | 12 MB / 5 MB | the script warns when exceeded |

Prompt formulas for the still and the video are in `references/prompts.md`.

## Procedure

1. **Pick one move.** A scroll hero is a single continuous shot, 5–8 seconds, no cuts: slow orbit,
   push-in, exploded view, assembly, or a reveal. Write it in one sentence and confirm with the user.
2. **Match the background.** Read `--bg` from `src/styles/tokens.css`. The video's backdrop must be
   that colour (or fade to it at the edges) so the canvas blends into the page.
3. **Make the start frame.** Generate a 16:9 still of the subject using the "start frame" formula
   in `references/prompts.md`. Inspect it with `vision_analyze`: subject fully in frame, clean
   edges, no text or watermark, background matches. Regenerate rather than accept a flawed still —
   every flaw is multiplied across the whole sequence.
4. **Make the end frame (optional but stronger).** For exploded views or transformations, create
   the end state from the start frame with an image edit so the object stays identical.
5. **Generate the video.** Image-to-video with the start frame (and end frame when the model
   supports it), 16:9, 1080p, 5–8 s, no audio, using a motion formula from the reference. Save the
   file under `source/` in the project (not in `public/`).
6. **Review the clip** with `video_analyze` or by extracting a contact sheet: reject morphing
   geometry, flicker, a drifting background colour, or a camera cut.
7. **Extract frames** (see How to Run). Read the returned `warnings`; if a sequence is over
   budget, lower `frames` to 90, then `quality` to 70, then `width` to 1600.
8. **Wire the page.** Ensure `.hero` has `data-hero="scrub"`. Write the three text beats so each
   one describes what the visitor sees at that moment. Tune the track height for pacing.
9. **Check the crop on mobile.** The canvas uses cover-fit; set `data-focus-x` / `data-focus-y`
   so the subject stays visible in portrait, or generate a second, portrait-friendly clip.
10. **Verify** in the browser (below), then continue with `pro-website-builder`.

## Pitfalls

- **Scrubbing a `<video>` element.** Seeking is jerky and breaks on hosts without byte-range
  support; frames on a canvas are reliable everywhere. Use the frame sequence.
- **Baked-in text or logos.** Generated lettering is usually wrong and cannot be translated. Keep
  text in HTML over the canvas.
- **Camera cuts or speed ramps.** Scroll plays in both directions; anything that is not one smooth
  move looks broken when reversed.
- **Background mismatch.** A slightly different black shows as a visible rectangle. Match `--bg`
  exactly, or keep the template's shade gradient over the edges.
- **Too heavy.** 300 frames at 4K is tens of megabytes. Stay inside the budgets; mobile matters most.
- **Subject cropped in portrait.** A wide product disappears on phones unless the focus is set.
- **Motion sickness and accessibility.** Under `prefers-reduced-motion`, on a phone held
  sideways and without JavaScript the template shows one frame and every text beat as plain
  content; do not remove that path.
- **Text over a bright frame.** The copy has a plate behind it (`.hero__beat::before`) and the
  nav a dense band (`--nav-band` on `.hero__shade`); keep both, and
  check the brightest frames of the sequence, not only the first. With a light `--bg` the band
  is light: check that the nav links still read on it.
- **Rights.** Use only assets the user owns or has generated; no third-party footage or watermarks.

## Verification

- `public/frames/manifest.json` exists and its `count` matches the files in `desktop/`.
- With `browser_exec`, load the dev server, scroll to 0%, 50%, and 100% of the hero, and capture
  each: the three screenshots show clearly different frames and the matching text beat.
- No console errors; no request under `frames/` returns 404.
- At 390 px wide the subject is still in view and the mobile variant is the one requested.
- `web_studio_audit` on the build reports no `frames-weight` warning.
