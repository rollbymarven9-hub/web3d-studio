---
name: website-launch-qa
description: Audit a built website before launch and fix findings.
version: 1.0.0
author: web-studio
license: MIT
platforms: [linux, macos]
metadata:
  hermes:
    tags: [web, qa, accessibility, seo, performance, audit, deployment, launch]
    category: web-studio
    related_skills: [pro-website-builder, cinematic-scroll-hero, threejs-3d-website]
---

# Website Launch QA Skill

Runs the checks that separate a demo from a deliverable: metadata, accessibility basics, broken
anchors, leftover placeholders, page weight, responsive layout, console errors, and motion
fallbacks — then prepares the site for hosting. It finds and fixes problems in a static build; it
does not replace user testing or a legal review of privacy and cookie obligations.

## When to Use

- A site built with `pro-website-builder` (or any static site) is about to be shown or deployed.
- The user asks "is it ready?", "check my site", or reports a layout or speed problem.
- After any substantial change to a live site, before redeploying.

## Prerequisites

- A build output folder containing `index.html` (for the template: `npm run build` → `dist/`).
- Python 3.9+ for the audit script (stdlib only, no network).
- `browser_exec` for visual and console checks. Without a browser tool, say so in the report —
  do not claim visual checks you did not run.

## How to Run

    web_studio_audit(site_dir="~/sites/acme/dist")

or through `terminal`:

    python3 ${HERMES_SKILL_DIR}/scripts/audit_site.py ~/sites/acme/dist          # readable report
    python3 ${HERMES_SKILL_DIR}/scripts/audit_site.py ~/sites/acme/dist --json   # for parsing

Exit code 0 means no errors; warnings still need a decision.

## Quick Reference

| Code | Meaning | Usual fix |
|---|---|---|
| `lang`, `title`, `meta-description`, `viewport` | missing document basics | add them in `index.html` `<head>` |
| `h1`, `heading-order` | zero or several `<h1>`, skipped levels | one `<h1>`, then `<h2>` per section |
| `img-alt`, `img-dimensions` | missing `alt` or `width`/`height` | describe the image; set intrinsic size |
| `link-name`, `link-anchor`, `link-empty` | unnamed, dead, or `#` links | add text or `aria-label`; fix the target |
| `placeholder-text`, `placeholder-contact` | template leftovers | replace with real content |
| `open-graph`, `og-image-missing` | no share preview | add tags and a 1200×630 `og.jpg` in `public/` |
| `reduced-motion` | motion with no opt-out | restore the `prefers-reduced-motion` paths |
| `image-weight`, `video-weight`, `frames-weight`, `js-weight` | over budget | compress, resize, lazy-load, or trim frames |

Budgets: 500 KB per image, 8 MB per video, 12 MB per frame sequence, 900 KB of uncompressed JS.

## Procedure

1. **Build fresh.** `npm run build` through `terminal`; stop if it fails.
2. **Static audit.** Run the audit (see How to Run). Fix every `error`; for each `warning` either
   fix it or record why it stands (for example a deliberately large hero sequence).
3. **Responsive review.** Serve the build (`npm run preview`, background) and with `browser_exec`
   capture full-page screenshots at 390, 768, and 1440 px wide, plus a phone held sideways
   (844×390). Inspect with `vision_analyze` for overlap, clipped text, horizontal scroll, and tap
   targets under 44 px. Scroll the hero to its middle and end: text over the picture must stay
   readable there too, the nav links included.
4. **Console and network.** Reload with the console open: zero errors, zero failed requests.
5. **Interaction.** Tab through the page: the skip link appears first, focus is always visible,
   every link and button is reachable, FAQ items open with Enter or Space.
6. **Motion fallbacks.** Emulate `prefers-reduced-motion: reduce` and confirm content is visible
   without scrolling animations and the hero shows a still with every text beat on the page.
   Repeat with JavaScript disabled: nothing of the hero may be missing or unreachable.
7. **Content truth.** Read every number, name, quote, price, and contact detail against what the
   user provided. Anything you could not confirm goes in the report as unverified.
8. **Share preview.** Confirm `og:image` exists in the build, is about 1200×630, and under 300 KB.
   Once the final domain is known, make `og:image` and the canonical URL absolute.
9. **Speed check (optional).** If Chrome is available:
   `npx -y lighthouse http://localhost:4173 --only-categories=performance,accessibility,seo,best-practices --chrome-flags="--headless=new" --output=json --output-path=./lighthouse.json`
   Report the four scores and the largest contentful paint; investigate anything under 90.
10. **Report.** Give the user: what passed, what was fixed, what remains and why, and the build path.
11. **Deploy only on request.** Hosting is the user's decision and may cost money or publish
    content. When asked, use the route they choose: upload `dist/` to their host's file manager
    or over SFTP/rsync for a VPS or shared hosting, or a platform CLI (`npx vercel deploy`,
    `npx netlify deploy`) they are already signed in to. Never store credentials in the project.

## Pitfalls

- **Auditing the source instead of the build.** Point the audit at `dist/`, not the project root.
- **Treating warnings as noise.** A missing share image or a placeholder email is exactly what a
  client notices first.
- **Claiming checks that were not run.** No browser tool means no visual verification — say so.
- **Fixing weight by lowering quality everywhere.** Find the three largest files first
  (`weight.largest_files` in the JSON report); they are usually the whole problem.
- **Relative share URLs.** Social crawlers need absolute `https://` URLs for `og:image`.
- **Deploying without approval.** Publishing is outward-facing; confirm the target and domain first.

## Verification

- The audit prints `PASS` (JSON: `"passed": true`) on the final build.
- Screenshots exist for 390, 768, and 1440 px and were reviewed after the last change.
- The console is clean on a hard reload.
- The report to the user lists remaining warnings and every unverified piece of content.
