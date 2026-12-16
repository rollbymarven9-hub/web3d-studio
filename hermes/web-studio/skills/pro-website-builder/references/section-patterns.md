# Section patterns

The scaffold ships these sections. Keep, cut, reorder, and redesign them for the brief — a
five-section page that answers the visitor's questions beats a twelve-section page that pads.

## Recommended orders

| Site type | Order |
|---|---|
| Service business / agency | Hero → proof strip → work → capabilities → process → testimonial → FAQ → CTA |
| Product launch | Hero (product) → what it is → three benefits → how it works → specs → social proof → pricing → CTA |
| Personal portfolio | Hero (name + one line) → selected work → about → services → contact |
| Local business | Hero → services → why us → reviews → location and hours → contact |
| SaaS landing | Hero → logos → problem → solution with product shots → features → testimonials → pricing → FAQ → CTA |

## The sections in the template

### Hero (`.hero`)
`data-hero="three|scrub|static"`. Three text "beats" (`data-beat="0..2"`). Beat 0 holds the
`<h1>`, the lede, and the primary and secondary buttons.

The same markup has two layouts. **Live**: a pinned stage where the beats switch as the visitor
scrolls through the hero track. Track length is the `.hero` height inside the live block of
`sections.css` (320vh by default: longer = slower, more cinematic; shorter = snappier).
**Still**: plain content, every beat visible one after another, one composed picture behind the
first. Still is the default; live is used only when scripts run, the visitor accepts motion,
the screen is at least 36rem tall and every beat fits the stage below the nav (`main.js` checks
on load, on resize and when fonts arrive). `static` is always still, without the picture.

Behind the copy sits a plate (`.hero__beat::before`): a soft panel of the page colour that
follows the copy, so the text stays readable whatever the canvas draws. On wide screens the copy
keeps to a column on the left (62%) and the object is framed in the room beside it; otherwise
the object is framed in the room above the copy, below the nav. Long copy leaves less room for
the object, and the hero adapts in three steps:

- little height above the copy: the object rises from behind it, its upper half showing;
- none, on a screen at least 30rem tall: the hero goes still and the picture keeps a band at
  the top of the first screen (30svh), with the copy below it and on past the fold;
- none, on a shorter screen (a phone on its side): the object is not drawn (`data-no-room` on
  the hero) and the first screen is the copy on the gradient stage.

The nav has no background until the page scrolls. The 3D object is kept out from under it, but
the rest of the stage is not (a bright frame, dust drifting behind a link), so the band there is
dense for the whole height of the nav in every hero (`.hero__shade`, `--nav-band`).

### Proof strip (`.proof`)
Client or press names set in the display face. Use real logos (SVG, monochrome) when the user
provides them; remove the section when there is no real proof yet.

### Work (`.work`)
One wide card and two regular cards. Replace `.work__media` gradients with images:

```html
<div class="work__media"><img src="./work/atlas.webp" alt="Atlas Mobility launch site on a laptop"
  width="1600" height="900" loading="lazy" style="width:100%;height:100%;object-fit:cover"></div>
```

Each card needs an outcome, not just a name: "+212% qualified leads", "launched in 5 weeks".

### Capabilities (`.bento`)
A six-column bento grid: one large cell, two regular, two stat cells with count-up numbers.
Change the spans in `sections.css` to fit the content; three or five cells both work.

### Process (`.steps`)
Numbered rows. Good for anything sequential: onboarding, how it works, shipping.

### Testimonial (`.quote`)
One strong quote, large. Attribute it with a real name and role.

### FAQ (`.faq`)
Native `<details>` elements: accessible and no JavaScript. Answer real objections (price, time,
risk), not filler.

### CTA (`.cta`) and footer
Repeat the primary action with a concrete promise ("We reply within one business day"). The
footer needs contact details, legal links where required, and social links if they exist.

## Patterns to add when the brief needs them

- **Pricing**: two or three plans in a grid, one highlighted with the accent border; list what is
  included, not internal feature names.
- **Feature deep-dive**: alternate image-left / image-right rows; one idea per row.
- **Horizontal gallery**: pin a section and translate a row with a scrubbed ScrollTrigger — only
  on wide screens; stack vertically on mobile.
- **Contact form**: plain HTML form posting to the user's form backend; label every field; never
  wire a form to an endpoint the user has not provided.
- **Map / hours** for local businesses; use a static image linking to the map rather than a heavy embed.

## Adding a section

1. Add semantic HTML inside `<main>` with a unique `id` and an `<h2>`.
2. Add `data-reveal` to the blocks that should fade up.
3. Style it under a new comment block in `sections.css` using tokens only (no raw hex values).
4. Add a nav link if it is a primary destination.
