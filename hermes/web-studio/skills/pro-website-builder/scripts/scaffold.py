#!/usr/bin/env python3
"""Scaffold a production website project from the bundled Vite template.

Stdlib only. Usable as a CLI or imported (``scaffold(...)`` returns a dict).

    python3 scaffold.py --dir ./acme-site --name "Acme" \
        --tagline "Robots that tidy up" --hero three --accent "#ff5a36"
"""
from __future__ import annotations

import argparse
import datetime as _dt
import html
import json
import re
import shutil
import sys
from pathlib import Path

TEMPLATE_DIR = Path(__file__).resolve().parent.parent / "templates" / "site"
HERO_MODES = ("three", "scrub", "static")
TEXT_SUFFIXES = {".html", ".css", ".js", ".json", ".svg", ".md", ".txt"}
HEX_RE = re.compile(r"^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$")

DEFAULTS = {
    "tagline": "Websites people remember.",
    "description": "We design and build cinematic, fast websites that turn attention into customers.",
    "eyebrow": "Design & engineering studio",
    "hero": "three",
    "accent": "#ff5a36",
    "bg": "#0b0b0d",
    "fg": "#f4f1ea",
    "lang": "en",
}


def slugify(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
    return slug or "site"


def _check_hex(label: str, value: str) -> str:
    if not HEX_RE.match(value or ""):
        raise ValueError(f"{label} must be a hex colour like #ff5a36, got {value!r}")
    return value.lower()


def scaffold(
    project_dir: str,
    name: str,
    tagline: str | None = None,
    description: str | None = None,
    eyebrow: str | None = None,
    hero: str | None = None,
    accent: str | None = None,
    bg: str | None = None,
    fg: str | None = None,
    lang: str | None = None,
    force: bool = False,
) -> dict:
    """Copy the template into ``project_dir`` and fill in the brand placeholders."""
    if not name or not name.strip():
        raise ValueError("name is required")
    hero = hero or DEFAULTS["hero"]
    if hero not in HERO_MODES:
        raise ValueError(f"hero must be one of {', '.join(HERO_MODES)}, got {hero!r}")
    lang = (lang or DEFAULTS["lang"]).strip()
    if not re.match(r"^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})*$", lang):
        raise ValueError(f"lang must be a BCP 47 tag like en or es-MX, got {lang!r}")
    colours = {
        "__ACCENT__": _check_hex("accent", accent or DEFAULTS["accent"]),
        "__BG__": _check_hex("bg", bg or DEFAULTS["bg"]),
        "__FG__": _check_hex("fg", fg or DEFAULTS["fg"]),
    }

    target = Path(project_dir).expanduser().resolve()
    if target.exists() and any(target.iterdir()) and not force:
        raise FileExistsError(f"{target} exists and is not empty (pass force to overwrite template files)")
    if not TEMPLATE_DIR.is_dir():
        raise FileNotFoundError(f"template missing at {TEMPLATE_DIR}")

    shutil.copytree(TEMPLATE_DIR, target, dirs_exist_ok=True,
                    ignore=shutil.ignore_patterns("node_modules", "dist", ".DS_Store"))

    esc = lambda s: html.escape(s.strip(), quote=True)  # noqa: E731
    replacements = {
        "__BRAND__": esc(name),
        "__TAGLINE__": esc(tagline or DEFAULTS["tagline"]),
        "__DESCRIPTION__": esc(description or DEFAULTS["description"]),
        "__EYEBROW__": esc(eyebrow or DEFAULTS["eyebrow"]),
        "__HERO_MODE__": hero,
        "__LANG__": lang,
        "__SLUG__": slugify(name),
        "__YEAR__": str(_dt.date.today().year),
        **colours,
    }

    written = []
    for path in sorted(target.rglob("*")):
        if not path.is_file() or path.suffix not in TEXT_SUFFIXES:
            continue
        if "node_modules" in path.parts or "dist" in path.parts:
            continue
        text = path.read_text(encoding="utf-8")
        new = text
        for token, value in replacements.items():
            new = new.replace(token, value)
        if new != text:
            path.write_text(new, encoding="utf-8")
        written.append(str(path.relative_to(target)))

    return {
        "success": True,
        "project_dir": str(target),
        "hero": hero,
        "files": written,
        "next_steps": [
            f"cd {target} && npm install",
            "npm run dev   # local preview with hot reload",
            "Rewrite every placeholder section in index.html with the client's real copy",
            "npm run build # static site in dist/, deployable to any host",
        ],
    }


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dir", required=True, dest="project_dir", help="Target project directory")
    ap.add_argument("--name", required=True, help="Brand / site name")
    ap.add_argument("--tagline")
    ap.add_argument("--description")
    ap.add_argument("--eyebrow")
    ap.add_argument("--hero", choices=HERO_MODES, default=DEFAULTS["hero"])
    ap.add_argument("--accent")
    ap.add_argument("--bg")
    ap.add_argument("--fg")
    ap.add_argument("--lang")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args(argv)
    try:
        result = scaffold(**vars(args))
    except (ValueError, OSError) as exc:
        print(json.dumps({"success": False, "error": str(exc)}))
        return 1
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
