# Design principles — how to avoid the generic "AI website" look

Premium sites are not premium because of effects. They look expensive because every choice is
deliberate and consistent. Use these rules when writing `DESIGN.md` and when reviewing screenshots.

## 1. One idea per site

Before choosing colours, write one sentence: "This site feels like ______ because ______."
Examples: "a watchmaker's bench — macro detail, slow motion, brass on near-black", "a field
notebook — off-white paper, monospace labels, hand-drawn rules". Every later decision is tested
against that sentence. If a section does not serve the idea, redesign or cut it.

## 2. Palette: three roles, not ten colours

- `--bg`: never pure black or pure white. Tint it (warm `#0b0b0d`, cool `#0a0d12`, paper `#f4f1ea`).
- `--fg`: off-white on dark, near-black on light. Check body text contrast is at least 4.5:1.
- `--accent`: exactly one saturated colour, used for the primary button, one keyword, small labels.
  If everything is accented, nothing is.
- Derived surfaces come from mixing `bg` and `fg` (the template does this with `color-mix`).
- Avoid the default purple-to-blue gradient on white: it is the single strongest "AI-made" signal.

## 3. Typography carries the brand

- Two families at most: a display face with character for headlines and a calm text face.
- Go big and tight on headlines: fluid `clamp()` sizes, line-height 0.95–1.05, negative tracking.
- Body copy: 16–19 px, line-height 1.5–1.6, measure 45–70 characters.
- Small uppercase labels (eyebrows) with wide tracking give structure without adding weight.
- Self-host fonts (`@fontsource*` packages) — no layout shift, no third-party requests.
- Swap the template's pairing when the brand calls for it: a serif display for luxury or
  editorial, a mono accent for technical products, a grotesque for modern consumer brands.

## 4. Layout: rhythm and asymmetry

- Use a consistent spacing scale and generous vertical rhythm; cramped sections read as cheap.
- Break the centred-everything habit: left-aligned headlines, offset media, bento grids with
  one dominant cell, full-bleed moments between contained sections.
- Vary section density: after a loud hero, a quiet proof strip; after a dense grid, one big quote.
- Align to a grid, then break it on purpose once or twice.

## 5. Motion: choreography, not decoration

- One signature moment (the hero) and restrained support: reveals 0.6–1.0 s, ease-out, 20–30 px.
- Scroll-linked motion must be scrubbed, not triggered, when it represents progress.
- Stagger siblings by 60–100 ms; never animate everything at once.
- Hover states respond in under 300 ms; nothing should bounce unless the brand is playful.
- Always honour `prefers-reduced-motion`: content appears immediately, 3D becomes a still.
- Nothing may be readable only through an animation: with reduced motion, without JavaScript
  and on a screen too small for the pinned hero, every line of the hero is still on the page.

## 6. Imagery and 3D

- One consistent treatment: same lighting direction, same colour grade, same background tone.
- A product on a background that matches `--bg` exactly looks integrated; a mismatched rectangle
  looks pasted in. Generate or grade assets against the site background colour.
- Real photos of real work beat any generated image for proof sections.
- 3D must explain something (how it is built, what is inside, how it moves) or set a mood tied
  to the idea in rule 1. A spinning blob that could be on any site is decoration.

## 7. Details that read as quality

- Consistent radii, one border colour, one shadow style (or none).
- Real favicon, social preview image, and 404 page.
- Buttons at least 44 px tall; clear focus rings; visible hover states.
- Numbers in tabular figures; quotes with real typographic marks; no orphaned single words in
  headlines (`text-wrap: balance`).
- Loading states for anything heavy — the hero should never flash blank.

## Review checklist for screenshots

1. Could this hero belong to any other company? If yes, it is not done.
2. Is there exactly one obvious next action above the fold?
3. Does any text, the nav links included, sit on a busy part of an image without a shade?
   Check mid-scroll as well.
4. Is the type scale clearly stepped (big, medium, small) or muddy?
5. Are there more than three colours fighting for attention?
6. On a 390 px screen: any horizontal scroll, overlap, or text under 14 px?
7. On a phone held sideways (844×390): can every line and button of the hero be reached?
