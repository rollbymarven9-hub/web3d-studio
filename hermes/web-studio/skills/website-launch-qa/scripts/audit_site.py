#!/usr/bin/env python3
"""Static pre-launch audit of a built website folder (e.g. ``dist/``).

Stdlib only, no network. Checks the things that are cheap to verify from files:
document metadata, heading and image hygiene, link targets, motion
accessibility, and page weight. It does not replace looking at the page.

    python3 audit_site.py ./dist            # human-readable
    python3 audit_site.py ./dist --json     # machine-readable

Exit code: 0 = no errors, 1 = at least one error, 2 = could not run.
"""
from __future__ import annotations

import argparse
import json
import sys
from html.parser import HTMLParser
from pathlib import Path

IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".svg"}
VIDEO_EXT = {".mp4", ".webm", ".mov"}
KB = 1024
MB = 1024 * 1024

LIMITS = {
    "image_bytes": 500 * KB,        # single non-sequence image
    "video_bytes": 8 * MB,
    "js_total_bytes": 900 * KB,     # uncompressed; ~250-300 KB gzipped
    "css_total_bytes": 150 * KB,
    "frames_bytes": 12 * MB,        # whole scroll sequence, largest variant
    "site_bytes": 30 * MB,
}


class _Page(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.lang = None
        self.title = ""
        self._in_title = False
        self.metas: dict[str, str] = {}
        self.h1 = 0
        self.headings: list[int] = []
        self.imgs: list[dict] = []
        self.links: list[dict] = []
        self.ids: set[str] = set()
        self.icons = 0
        self.has_main = False
        self.has_skip = False
        self.inline_reduced_motion = False
        self._a: dict | None = None
        self._in_style = False

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "html":
            self.lang = a.get("lang")
        elif tag == "title":
            self._in_title = True
        elif tag == "meta":
            key = a.get("name") or a.get("property")
            if key:
                self.metas[key.lower()] = a.get("content", "")
        elif tag == "link" and "icon" in a.get("rel", "").lower():
            self.icons += 1
        elif tag == "main":
            self.has_main = True
        elif tag in ("h1", "h2", "h3", "h4", "h5", "h6"):
            level = int(tag[1])
            self.headings.append(level)
            if level == 1:
                self.h1 += 1
        elif tag == "img":
            self.imgs.append(a)
        elif tag == "a":
            self._a = {"href": a.get("href"), "text": "", "label": a.get("aria-label", ""), "has_media": False,
                       "target": a.get("target", ""), "rel": a.get("rel", "")}
        elif tag == "style":
            self._in_style = True
        if self._a is not None and tag in ("img", "svg", "picture", "video"):
            self._a["has_media"] = True
            if tag == "img" and a.get("alt"):
                self._a["text"] += a["alt"]

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        elif tag == "style":
            self._in_style = False
        elif tag == "a" and self._a is not None:
            self.links.append(self._a)
            self._a = None

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._a is not None:
            self._a["text"] += data
        if self._in_style and "prefers-reduced-motion" in data:
            self.inline_reduced_motion = True


def _issue(issues, severity, code, message, where=""):
    issues.append({"severity": severity, "code": code, "message": message, "where": where})


def _audit_page(path: Path, root: Path, issues: list) -> None:
    rel = str(path.relative_to(root))
    page = _Page()
    try:
        page.feed(path.read_text(encoding="utf-8", errors="replace"))
    except Exception as exc:  # malformed HTML should not kill the audit
        _issue(issues, "error", "html-parse", f"could not parse HTML: {exc}", rel)
        return

    if not page.lang:
        _issue(issues, "error", "lang", "<html> has no lang attribute", rel)
    title = page.title.strip()
    if not title:
        _issue(issues, "error", "title", "missing <title>", rel)
    elif not 10 <= len(title) <= 65:
        _issue(issues, "warning", "title-length", f"title is {len(title)} chars (aim for 10-65)", rel)
    desc = page.metas.get("description", "").strip()
    if not desc:
        _issue(issues, "error", "meta-description", "missing meta description", rel)
    elif not 50 <= len(desc) <= 165:
        _issue(issues, "warning", "meta-description-length", f"description is {len(desc)} chars (aim for 50-165)", rel)
    if "width=device-width" not in page.metas.get("viewport", ""):
        _issue(issues, "error", "viewport", "missing responsive viewport meta", rel)
    for prop in ("og:title", "og:description", "og:image"):
        if not page.metas.get(prop):
            _issue(issues, "warning", "open-graph", f"missing {prop} (link previews will look bare)", rel)
    og_image = page.metas.get("og:image", "")
    if og_image and not og_image.startswith(("http://", "https://")):
        local = (path.parent / og_image).resolve()
        if not local.is_file():
            _issue(issues, "warning", "og-image-missing", f"og:image points to {og_image}, which is not in the build", rel)
        else:
            _issue(issues, "info", "og-image-relative",
                   "og:image is a relative URL; social crawlers need an absolute https:// URL once the domain is known", rel)
    if not page.icons:
        _issue(issues, "warning", "favicon", "no favicon link", rel)
    if page.h1 != 1:
        _issue(issues, "error" if page.h1 == 0 else "warning", "h1", f"page has {page.h1} <h1> elements (want exactly 1)", rel)
    prev = 0
    for level in page.headings:
        if prev and level > prev + 1:
            _issue(issues, "warning", "heading-order", f"heading jumps from h{prev} to h{level}", rel)
            break
        prev = level
    if not page.has_main:
        _issue(issues, "warning", "landmark", "no <main> landmark", rel)

    for img in page.imgs:
        src = img.get("src", "")
        if "alt" not in img:
            _issue(issues, "error", "img-alt", f"image without alt attribute: {src[:80]}", rel)
        if not (img.get("width") and img.get("height")):
            _issue(issues, "warning", "img-dimensions", f"image without width/height (causes layout shift): {src[:80]}", rel)

    for link in page.links:
        href = link["href"]
        text = (link["text"] or "").strip() or link["label"].strip()
        if not text:
            _issue(issues, "error", "link-name", f"link with no accessible name (href={href!r})", rel)
        if href is None or href.strip() in ("", "#"):
            _issue(issues, "warning", "link-empty", f"placeholder link: {text[:50]!r}", rel)
        elif href.startswith("#") and href[1:] not in page.ids:
            _issue(issues, "error", "link-anchor", f"anchor {href} has no matching id", rel)
        elif "example.com" in href:
            _issue(issues, "warning", "placeholder-contact", f"placeholder address still in the page: {href}", rel)
        if link["target"] == "_blank" and "noopener" not in link["rel"]:
            _issue(issues, "warning", "link-noopener", f"target=_blank without rel=noopener: {href}", rel)

    body = path.read_text(encoding="utf-8", errors="replace")
    for marker in ("lorem ipsum", "__BRAND__", "__TAGLINE__", "TODO"):
        if marker.lower() in body.lower():
            _issue(issues, "error", "placeholder-text", f"placeholder text left in page: {marker}", rel)


def audit(site_dir: str) -> dict:
    """Audit a built static site directory. Returns a JSON-serialisable report."""
    root = Path(site_dir).expanduser().resolve()
    if not root.is_dir():
        raise FileNotFoundError(f"not a directory: {root}")
    pages = sorted(p for p in root.rglob("*.html") if "node_modules" not in p.parts)
    if not pages:
        raise FileNotFoundError(f"no .html files under {root} — point this at the build output (e.g. dist/)")

    issues: list[dict] = []
    for page in pages:
        _audit_page(page, root, issues)

    files = [p for p in root.rglob("*") if p.is_file() and "node_modules" not in p.parts]
    sizes = {p: p.stat().st_size for p in files}
    total = sum(sizes.values())

    def in_frames(p: Path) -> bool:
        return "frames" in p.relative_to(root).parts

    js_total = sum(s for p, s in sizes.items() if p.suffix == ".js")
    css_total = sum(s for p, s in sizes.items() if p.suffix == ".css")
    frame_variants: dict[str, int] = {}
    for p, s in sizes.items():
        if in_frames(p) and p.suffix.lower() in IMAGE_EXT:
            frame_variants[p.parent.name] = frame_variants.get(p.parent.name, 0) + s

    for p, s in sizes.items():
        ext = p.suffix.lower()
        rel = str(p.relative_to(root))
        if ext in IMAGE_EXT and not in_frames(p) and s > LIMITS["image_bytes"]:
            _issue(issues, "warning", "image-weight", f"image is {s / KB:.0f} KB (budget {LIMITS['image_bytes'] // KB} KB): compress or resize", rel)
        if ext in VIDEO_EXT and s > LIMITS["video_bytes"]:
            _issue(issues, "warning", "video-weight", f"video is {s / MB:.1f} MB (budget {LIMITS['video_bytes'] // MB} MB)", rel)
    if js_total > LIMITS["js_total_bytes"]:
        _issue(issues, "warning", "js-weight", f"JavaScript totals {js_total / KB:.0f} KB uncompressed (budget {LIMITS['js_total_bytes'] // KB} KB)")
    if css_total > LIMITS["css_total_bytes"]:
        _issue(issues, "warning", "css-weight", f"CSS totals {css_total / KB:.0f} KB (budget {LIMITS['css_total_bytes'] // KB} KB)")
    for name, s in frame_variants.items():
        if s > LIMITS["frames_bytes"]:
            _issue(issues, "warning", "frames-weight", f"frame sequence '{name}' is {s / MB:.1f} MB (budget {LIMITS['frames_bytes'] // MB} MB)")
    if total > LIMITS["site_bytes"]:
        _issue(issues, "warning", "site-weight", f"site totals {total / MB:.1f} MB (budget {LIMITS['site_bytes'] // MB} MB)")

    # Motion accessibility: any animated site must honour prefers-reduced-motion somewhere.
    motion_ok = False
    for p in files:
        if p.suffix in (".css", ".js", ".html"):
            try:
                if "prefers-reduced-motion" in p.read_text(encoding="utf-8", errors="ignore"):
                    motion_ok = True
                    break
            except OSError:
                continue
    if not motion_ok:
        _issue(issues, "error", "reduced-motion", "no prefers-reduced-motion handling found in CSS/JS")

    if not (root / "robots.txt").is_file():
        _issue(issues, "info", "robots", "no robots.txt (optional, but add one with the sitemap URL for public sites)")

    counts = {sev: sum(1 for i in issues if i["severity"] == sev) for sev in ("error", "warning", "info")}
    largest = sorted(sizes.items(), key=lambda kv: kv[1], reverse=True)[:8]
    return {
        "success": True,
        "site_dir": str(root),
        "pages": [str(p.relative_to(root)) for p in pages],
        "passed": counts["error"] == 0,
        "counts": counts,
        "weight": {
            "total_bytes": total, "js_bytes": js_total, "css_bytes": css_total,
            "frames_bytes": frame_variants,
            "largest_files": [{"path": str(p.relative_to(root)), "bytes": s} for p, s in largest],
        },
        "issues": issues,
    }


def _print_report(report: dict) -> None:
    c = report["counts"]
    print(f"Audit of {report['site_dir']} — {len(report['pages'])} page(s)")
    print(f"  {c['error']} error(s), {c['warning']} warning(s), {c['info']} note(s); "
          f"total weight {report['weight']['total_bytes'] / MB:.2f} MB")
    for sev in ("error", "warning", "info"):
        for i in (x for x in report["issues"] if x["severity"] == sev):
            where = f" [{i['where']}]" if i["where"] else ""
            print(f"  {sev.upper():7} {i['code']}: {i['message']}{where}")
    print("PASS" if report["passed"] else "FAIL")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("site_dir")
    ap.add_argument("--json", action="store_true")
    args = ap.parse_args(argv)
    try:
        report = audit(args.site_dir)
    except (OSError, ValueError) as exc:
        print(json.dumps({"success": False, "error": str(exc)}))
        return 2
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        _print_report(report)
    return 0 if report["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
