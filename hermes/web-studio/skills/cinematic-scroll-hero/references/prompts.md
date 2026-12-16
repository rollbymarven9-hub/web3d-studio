# Prompt formulas for scroll-hero assets

Adapt the bracketed parts. Keep the structure: these prompts are tuned for assets that will be
scrubbed by scroll, which is a different job from a social clip.

Replace `[BG]` with the site background as a colour name plus hex (for example
"near-black #0b0b0d"). Models follow the name more reliably than the hex alone.

## 1. Start frame (still image, 16:9)

```
[SUBJECT, precise: material, colour, key details], centered, three-quarter view,
floating on a seamless [BG] studio background, soft key light from upper left, subtle rim light
in [ACCENT COLOUR] from behind, faint contact shadow, shallow depth of field, photoreal product
photography, 85mm lens, ultra detailed, 16:9. No text, no logos, no watermark, no people,
nothing cropped by the frame edges.
```

Checklist before accepting it:
- Whole subject visible with breathing room on all sides (it will rotate or expand).
- Background is flat and matches `[BG]`; no horizon line, no floor texture.
- No lettering anywhere. Brand names belong in HTML.

## 2. End frame for an exploded view (image edit from the start frame)

```
Same object, same camera, same lighting and background. The object is separated into its
main components in an exploded view: [LIST 4–7 PARTS], floating apart along one axis with even
spacing, every part fully visible, nothing added or removed, still photoreal. No text, no labels.
```

Use the start frame as the reference image so the identity holds.

## 3. Video motion (image-to-video, 5–8 s, 16:9, no audio)

Always add: `single continuous shot, constant speed, no cuts, no camera shake, background stays
[BG] throughout, no text, no new objects appearing`.

**Slow orbit** — the safe default
```
The camera orbits slowly 90 degrees around the [SUBJECT], smooth and steady, the subject stays
centered and in sharp focus, lighting stays consistent.
```

**Push-in to detail**
```
Slow continuous dolly-in from a full view of the [SUBJECT] to a macro close-up of
[DETAIL], shallow depth of field, focus stays on [DETAIL].
```

**Exploded view** (start frame = assembled, end frame = exploded)
```
The [SUBJECT] smoothly separates into its components, parts drifting apart along the vertical
axis in a precise engineering exploded view, slight slow rotation, parts stay rigid and keep
their shape.
```

**Assembly** (reverse of the above: start = parts, end = assembled)
```
Floating components glide together and assemble into the finished [SUBJECT], precise and
mechanical, ending perfectly still.
```

**Material reveal**
```
A soft wave of light sweeps across the [SUBJECT] from left to right, revealing the texture of
[MATERIAL], the camera barely moves.
```

**Environment fly-in** (architecture, interiors, landscapes)
```
A slow forward glide from outside the [PLACE] through the [ENTRANCE] into the interior, steady
height, natural light, no people.
```

## 4. Settings that matter

| Setting | Value | Why |
|---|---|---|
| Aspect ratio | 16:9 | matches the desktop hero; mobile crops with a focus point |
| Resolution | 1080p | frames are downscaled anyway; 4K only wastes credits |
| Duration | 5–8 s | long enough for 90–150 distinct frames |
| Audio | off | unused |
| Start / end frame | both when supported | pins the first and last scroll positions |
| Seed | keep it | lets you re-run with small prompt changes |

## 5. Judging a result

Reject and regenerate when you see: geometry that warps or melts, parts that appear from
nowhere, flickering highlights, the background colour drifting, a visible cut, or text artefacts.
Accept small imperfections in the middle of the move; the first and last frames must be clean
because the visitor rests on them.

## 6. Cost discipline

Plan the batch up front and tell the user: typically 2–4 stills to get one good start frame,
1 end frame, and 2–3 video attempts. Reuse the approved start frame for every video attempt.
Draft with a cheaper or faster model, then run the final at full quality once the motion is right.
