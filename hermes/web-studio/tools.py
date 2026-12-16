"""Tool handlers for the web-studio plugin.

Each handler wraps a stdlib-only script that ships inside one of the bundled
skills, so the plugin tools and the skills' CLI fallbacks share one implementation.
Handlers always return a JSON string and never raise.
"""
from __future__ import annotations

import importlib.util
import json
from pathlib import Path

PLUGIN_DIR = Path(__file__).resolve().parent
SKILLS_DIR = PLUGIN_DIR / "skills"

_SCRIPTS = {
    "scaffold": SKILLS_DIR / "pro-website-builder" / "scripts" / "scaffold.py",
    "extract_frames": SKILLS_DIR / "cinematic-scroll-hero" / "scripts" / "extract_frames.py",
    "audit_site": SKILLS_DIR / "website-launch-qa" / "scripts" / "audit_site.py",
}
_cache: dict = {}


def _load(name: str):
    if name not in _cache:
        path = _SCRIPTS[name]
        spec = importlib.util.spec_from_file_location(f"web_studio_{name}", path)
        if spec is None or spec.loader is None:
            raise ImportError(f"cannot load {path}")
        module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(module)
        _cache[name] = module
    return _cache[name]


def _error(exc: Exception) -> str:
    return json.dumps({"success": False, "error": f"{type(exc).__name__}: {exc}"})


def _pick(args: dict, keys: tuple) -> dict:
    return {k: args[k] for k in keys if args.get(k) is not None}


def handle_scaffold(args: dict, **kwargs) -> str:
    del kwargs
    try:
        params = _pick(args, ("project_dir", "name", "tagline", "description", "eyebrow", "hero",
                              "accent", "bg", "fg", "lang", "force"))
        for required in ("project_dir", "name"):
            if not params.get(required):
                return json.dumps({"success": False, "error": f"{required} is required"})
        return json.dumps(_load("scaffold").scaffold(**params))
    except Exception as exc:  # noqa: BLE001 - tool handlers must not raise
        return _error(exc)


def handle_extract_frames(args: dict, **kwargs) -> str:
    del kwargs
    try:
        params = _pick(args, ("video", "out_dir", "frames", "width", "mobile_width", "fmt", "quality", "start", "end"))
        for required in ("video", "out_dir"):
            if not params.get(required):
                return json.dumps({"success": False, "error": f"{required} is required"})
        return json.dumps(_load("extract_frames").extract_frames(**params))
    except Exception as exc:  # noqa: BLE001
        return _error(exc)


def handle_audit(args: dict, **kwargs) -> str:
    del kwargs
    try:
        site_dir = args.get("site_dir")
        if not site_dir:
            return json.dumps({"success": False, "error": "site_dir is required"})
        report = _load("audit_site").audit(site_dir)
        # Keep the payload small for the model: cap the issue list, keep the totals exact.
        if len(report["issues"]) > 60:
            report["issues_truncated"] = len(report["issues"]) - 60
            report["issues"] = report["issues"][:60]
        return json.dumps(report)
    except Exception as exc:  # noqa: BLE001
        return _error(exc)
