---
name: pro-website-builder
description: Plan, design, and build a client-ready marketing website.
version: 1.0.0
author: web-studio
license: MIT
platforms: [linux, macos]
metadata:
  hermes:
    tags: [web, website, landing-page, design, frontend, vite, gsap, threejs]
    category: web-studio
    related_skills: [cinematic-scroll-hero, threejs-3d-website, website-launch-qa, claude-design, popular-web-designs]
---

# Pro Website Builder Skill

Takes a business brief to a finished, deployable marketing site: art direction, real copy, a
production Vite project with scroll motion, and a 3D or cinematic hero. It does not cover web apps
with logins, databases, or e-commerce checkout — it builds the public site that sells the thing.
Always reply to the user in the language they write in; the site's language is whatever they ask for.

## When to Use

- "Build me a website / landing page / portfolio / site for my business."
- The user shares a video or reference of a premium, animated or 3D site and wants one like it.
- A site exists but looks generic and needs a redesign with motion.

Do not use it for a single static mockup with no build step (use `claude-design`) or for copying a
known brand's look exactly (pair with `popular-web-designs` for the vocabulary, never clone a site).

## Prerequisites

- Node.js 20+ and npm on the machine that runs `terminal` (`node --version`). If missing, tell the
  user and install it the way their OS expects (Debian/Ubuntu: NodeSource or `nvm`; macOS: `brew install node`).
- Python 3.9+ for the helper scripts (stdlib only).
- Optional `web-studio` plugin tools: `web_studio_scaffold`, `web_studio_extract_frames`,
  `web_studio_audit`. Every tool has a script equivalent, so the skill works without the plugin.
- Optional image and video generation: `image_generate` / `video_generate`, or the Higgsfield MCP
  server (`hermes mcp add higgsfield --url https://mcp.higgsfield.ai/mcp --auth oauth`).

## How to Run

Scaffold the project with the plugin tool:

    web_studio_scaffold(project_dir="~/sites/acme", name="Acme", tagline="…", hero="three", accent="#ff5a36")

or, without the plugin, through `terminal`:

    python3 ${HERMES_SKILL_DIR}/scripts/scaffold.py --dir ~/sites/acme --name "Acme" --tagline "…" --hero three

Then `npm install`, `npm run dev` (background process), and iterate.

When this skill comes from the `web-studio` plugin, load its siblings by their full names:
`web-studio:cinematic-scroll-hero`, `web-studio:threejs-3d-website`, `web-studio:website-launch-qa`.

## Quick Reference

| Need | Where |
|---|---|
| Hero mode | `data-hero` on `.hero` in `index.html`: `three`, `scrub`, or `static` |
| Brand colours and type | `src/styles/tokens.css` (`--bg`, `--fg`, `--accent`, fonts, scale) |
| Sections and copy | `index.html` (semantic HTML, one `<h1>`) |
| Section styling | `src/styles/sections.css` |
| Reveal on scroll | add `data-reveal` to any element |
| Count-up number | `<span data-count="98">0</span>` |
| Parallax drift | add `data-parallax` |
| Smooth scroll, nav behaviour | `src/motion.js` |
| Design rules | `references/design-principles.md` |
| Section recipes | `references/section-patterns.md` |
| Copywriting | `references/copy-framework.md` |

## Procedure

1. **Brief.** Ask only what you cannot infer, in one `clarify` round (max five questions): what the
   business sells and to whom; the single action the page must drive; existing brand assets (logo,
   colours, fonts, photos); two or three sites they like and why; language and must-have sections.
   If the user said "just build it", pick sensible answers and state them.
2. **Research.** Use `web_search` / `web_extract` on their current site and competitors to collect real
   facts: services, proof points, tone. Never invent testimonials, client logos, prices, or statistics —
   use what the user gave you, or mark the slot clearly as a placeholder for them to fill.
3. **Art direction.** Read `references/design-principles.md`, then write `DESIGN.md` in the project:
   palette (bg / fg / one accent, as hex), type pairing, hero concept, motion rules, and the one
   visual idea that makes this brand's site different from a template. Decide the hero mode:
   `scrub` for photoreal product or cinematic footage, `three` for interactive or abstract 3D,
   `static` when speed and clarity matter more than spectacle.
4. **Copy.** Read `references/copy-framework.md`. Write the message hierarchy and every section's
   real copy before touching layout. Headline first: specific, benefit-led, under ten words.
5. **Scaffold** (see How to Run). Pass the palette and hero mode. Use `lang` for the site language.
6. **Build sections.** With `read_file` and `patch`, replace every placeholder block in `index.html`
   with the approved copy; add, remove, and reorder sections per `references/section-patterns.md`.
   Restyle in `sections.css` — the template is a starting structure, not the final design.
7. **Imagery.** Replace the gradient placeholders in the work cards with real images: user-provided
   first, otherwise generated (`image_generate` or Higgsfield). Export WebP, at most 1600 px wide,
   under 300 KB each, and set `width`, `height`, `alt`, and `loading="lazy"` on every `<img>`.
8. **Hero.** Load `cinematic-scroll-hero` (pre-rendered frames) or `threejs-3d-website` (real-time).
9. **Look at it.** Run `npm run dev` in the background, open it with `browser_exec`, capture
   screenshots at 1440 px and 390 px wide and on a phone held sideways (844×390), and inspect
   them with `vision_analyze`. Fix overlap, cramped text, weak contrast, and anything that reads
   as a template. Repeat until it holds up.
10. **Launch QA.** Load `website-launch-qa` and clear every error before calling it done.
11. **Hand over.** `npm run build` produces `dist/`. Report where it is, what is still placeholder,
    and the deployment options. Deploy or publish only when the user explicitly asks.

## Pitfalls

- **Template smell.** Shipping the scaffold's copy, section order, or orange accent unchanged. Every
  project needs its own palette, type, and at least one section layout designed for its content.
- **Invented proof.** Fake logos, quotes, and numbers damage the client. Use real ones or placeholders.
- **Motion without purpose.** Animate to direct attention or explain; one hero moment, quiet elsewhere.
- **Text on busy imagery.** Keep the plate behind the hero copy (`.hero__beat::before`) and the
  shade; the picture changes with scroll, so check contrast mid-scroll too, not only at the top.
  The nav links count: nothing bright may sit under them before the page scrolls.
- **A pinned hero that cuts off its own text.** A pinned stage cannot be scrolled. The template
  only pins it when every beat fits and otherwise shows the hero as plain content with every beat
  visible (sideways phones, zoom, reduced motion, no JavaScript). Keep that: no fixed heights,
  and no rule that hides a beat outside the live block in `sections.css`.
- **Heavy pages.** One 4 MB PNG undoes all other tuning. Compress, lazy-load, respect the budgets.
- **Forgetting mobile.** Most visitors arrive on a phone; review at 390 px before desktop polish.
- **Generation costs.** Image and video generations spend the user's credits. Say how many you plan
  to run and get a yes before starting a batch.

## Verification

- `npm run build` exits 0 with no warnings about missing files.
- `web_studio_audit(site_dir=".../dist")` (or `python3 <website-launch-qa>/scripts/audit_site.py dist`)
  reports `passed: true`; remaining warnings are listed to the user.
- Screenshots at 1440 px and 390 px show no overlap, no horizontal scroll, and readable text.
- At 844×390, with reduced motion and with JavaScript disabled, every hero beat and both buttons
  can be read and reached by scrolling. At 360×640 the nav and the headline are clear of the picture.
- The browser console has no errors.
- No placeholder copy (`example.com`, sample client names) remains unless the user was told.
