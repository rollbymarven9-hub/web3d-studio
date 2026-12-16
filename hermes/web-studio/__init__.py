"""web-studio — Hermes plugin for building professional and 3D websites.

Registers three tools (scaffold, frame extraction, launch audit), bundles the four
web-studio skills, and adds a /webstudio help command.
"""
from __future__ import annotations

from pathlib import Path

from . import schemas, tools

_SKILLS_DIR = Path(__file__).parent / "skills"

_HELP = """web-studio — build professional and 3D websites

Skills (ask for them by name, or just describe the site you want):
  pro-website-builder    brief → design → copy → build → QA for a marketing site
  cinematic-scroll-hero  AI or rendered video → scroll-controlled "3D" hero
  threejs-3d-website     real-time Three.js hero with scroll camera and GLB models
  website-launch-qa      pre-launch audit, responsive and motion checks, deploy notes

Tools:
  web_studio_scaffold        create the Vite project (hero: three | scrub | static)
  web_studio_extract_frames  video → WebP frame sequence + manifest (needs ffmpeg)
  web_studio_audit           static audit of the built site folder

Try: "Use pro-website-builder to create a site for my bakery with a 3D hero."
"""


def _description(skill_md: Path) -> str:
    """Read the one-line ``description:`` from a SKILL.md frontmatter block."""
    try:
        for line in skill_md.read_text(encoding="utf-8").splitlines()[1:40]:
            if line.strip() == "---":
                break
            if line.startswith("description:"):
                return line.split(":", 1)[1].strip().strip("'\"")
    except OSError:
        pass
    return ""


def _help_command(raw_args: str = "", **kwargs) -> str:
    del raw_args, kwargs
    return _HELP


def register(ctx) -> None:
    for schema, handler in (
        (schemas.SCAFFOLD, tools.handle_scaffold),
        (schemas.EXTRACT_FRAMES, tools.handle_extract_frames),
        (schemas.AUDIT, tools.handle_audit),
    ):
        ctx.register_tool(name=schema["name"], toolset="web_studio", schema=schema, handler=handler)

    if _SKILLS_DIR.is_dir():
        for child in sorted(_SKILLS_DIR.iterdir()):
            skill_md = child / "SKILL.md"
            if child.is_dir() and skill_md.exists():
                ctx.register_skill(child.name, skill_md, description=_description(skill_md))

    ctx.register_command("webstudio", _help_command, "Show what the web-studio plugin can do")
