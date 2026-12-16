"""Tests for the web-studio plugin. Stdlib + pytest only, no network.

Run from the hermes/ folder:  python3 -m pytest tests -q
"""
from __future__ import annotations

import importlib.util
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent / "web-studio"
SKILLS = ROOT / "skills"
SKILL_NAMES = ["cinematic-scroll-hero", "pro-website-builder", "threejs-3d-website", "website-launch-qa"]
REQUIRED_SECTIONS = ["## When to Use", "## Prerequisites", "## How to Run", "## Quick Reference",
                     "## Procedure", "## Pitfalls", "## Verification"]


def _load(path: Path, name: str):
    spec = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.fixture(scope="module")
def scaffold_mod():
    return _load(SKILLS / "pro-website-builder" / "scripts" / "scaffold.py", "ws_scaffold")


@pytest.fixture(scope="module")
def frames_mod():
    return _load(SKILLS / "cinematic-scroll-hero" / "scripts" / "extract_frames.py", "ws_frames")


@pytest.fixture(scope="module")
def audit_mod():
    return _load(SKILLS / "website-launch-qa" / "scripts" / "audit_site.py", "ws_audit")


@pytest.fixture(scope="module")
def plugin():
    """Import the plugin as a package, the way Hermes does."""
    spec = importlib.util.spec_from_file_location(
        "web_studio_plugin", ROOT / "__init__.py", submodule_search_locations=[str(ROOT)])
    module = importlib.util.module_from_spec(spec)
    sys.modules["web_studio_plugin"] = module
    spec.loader.exec_module(module)
    return module


# --------------------------------------------------------------------------- skills

def _frontmatter(text: str) -> dict:
    assert text.startswith("---\n"), "frontmatter must start on the first line"
    block = text.split("---\n", 2)[1]
    out = {}
    for line in block.splitlines():
        m = re.match(r"^([a-z_]+):\s*(.*)$", line)
        if m:
            out[m.group(1)] = m.group(2).strip()
    return out


@pytest.mark.parametrize("name", SKILL_NAMES)
def test_skill_meets_hermes_authoring_standards(name):
    text = (SKILLS / name / "SKILL.md").read_text(encoding="utf-8")
    fm = _frontmatter(text)
    assert fm["name"] == name
    desc = fm["description"]
    assert len(desc) <= 60, f"description is {len(desc)} chars"
    assert desc.endswith(".") and ". " not in desc, "one sentence ending with a period"
    assert not re.search(r"powerful|comprehensive|seamless|advanced", desc, re.I)
    for field in ("version", "author", "license", "platforms"):
        assert fm.get(field), f"missing {field}"
    positions = [text.find(section) for section in REQUIRED_SECTIONS]
    assert all(p > 0 for p in positions), "missing a required section"
    assert positions == sorted(positions), "sections out of order"
    assert len(text.splitlines()) <= 220


def test_skill_file_references_exist():
    """Every references/, scripts/ or templates/ path a SKILL.md mentions must ship."""
    for name in SKILL_NAMES:
        text = (SKILLS / name / "SKILL.md").read_text(encoding="utf-8")
        for rel in set(re.findall(r"`((?:references|scripts|templates)/[\w./-]+)`", text)):
            assert (SKILLS / name / rel).exists(), f"{name}: {rel} is referenced but missing"
        for rel in set(re.findall(r"\$\{HERMES_SKILL_DIR\}/([\w./-]+)", text)):
            assert (SKILLS / name / rel).exists(), f"{name}: {rel} is referenced but missing"


# --------------------------------------------------------------------------- scaffold

def test_scaffold_fills_every_placeholder(scaffold_mod, tmp_path):
    result = scaffold_mod.scaffold(str(tmp_path / "site"), "Café & Co", tagline='Pan "recién" hecho',
                                   hero="scrub", accent="#E8C15A", lang="es-MX")
    assert result["success"] and result["hero"] == "scrub"
    site = tmp_path / "site"
    index = (site / "index.html").read_text(encoding="utf-8")
    assert 'data-hero="scrub"' in index and '<html lang="es-MX">' in index
    assert "Café &amp; Co" in index and "&quot;recién&quot;" in index, "brand text must be HTML-escaped"
    assert json.loads((site / "package.json").read_text())["name"] == "caf-co"
    assert "--accent: #e8c15a;" in (site / "src/styles/tokens.css").read_text()
    leftovers = [str(p) for p in site.rglob("*") if p.is_file() and p.suffix in scaffold_mod.TEXT_SUFFIXES
                 and re.search(r"__[A-Z_]+__", p.read_text(encoding="utf-8"))]
    assert not leftovers, f"unreplaced placeholders in {leftovers}"


def test_scaffold_rejects_bad_input(scaffold_mod, tmp_path):
    with pytest.raises(ValueError):
        scaffold_mod.scaffold(str(tmp_path / "a"), "X", accent="red")
    with pytest.raises(ValueError):
        scaffold_mod.scaffold(str(tmp_path / "b"), "X", hero="video")
    with pytest.raises(ValueError):
        scaffold_mod.scaffold(str(tmp_path / "c"), "  ")
    with pytest.raises(ValueError):
        scaffold_mod.scaffold(str(tmp_path / "d"), "X", lang="<script>")


def test_scaffold_will_not_overwrite_without_force(scaffold_mod, tmp_path):
    target = tmp_path / "site"
    target.mkdir()
    (target / "keep.txt").write_text("mine")
    with pytest.raises(FileExistsError):
        scaffold_mod.scaffold(str(target), "X")
    scaffold_mod.scaffold(str(target), "X", force=True)
    assert (target / "keep.txt").read_text() == "mine" and (target / "index.html").exists()


def test_template_has_motion_and_fallback_paths():
    src = SKILLS / "pro-website-builder" / "templates" / "site" / "src"
    assert "prefers-reduced-motion" in (src / "main.js").read_text()
    assert "prefers-reduced-motion" in (src / "styles" / "base.css").read_text()
    assert "falling back to static" in (src / "main.js").read_text()
    for hero in ("three-hero.js", "scrub-hero.js", "static-hero.js"):
        assert "export" in (src / "hero" / hero).read_text()


def _media_blocks(css: str, query: str) -> list[str]:
    """Bodies of every `@media <query> { ... }` block in a stylesheet (brace matched)."""
    blocks = []
    marker = f"@media {query} {{"
    start = css.find(marker)
    while start != -1:
        depth, i = 1, start + len(marker)
        while depth and i < len(css):
            depth += {"{": 1, "}": -1}.get(css[i], 0)
            i += 1
        blocks.append(css[start + len(marker):i - 1])
        start = css.find(marker, i)
    return blocks


def test_template_hero_css_and_js_share_their_media_queries():
    """The hero's layout (CSS) and its driver (JS) decide with the same two queries."""
    src = SKILLS / "pro-website-builder" / "templates" / "site" / "src"
    shared = (src / "hero" / "shared.js").read_text()
    css = (src / "styles" / "sections.css").read_text()
    for name in ("LIVE_QUERY", "WIDE_QUERY"):
        query = re.search(rf"export const {name} = '([^']+)';", shared)
        assert query, f"{name} is missing from shared.js"
        assert _media_blocks(css, query.group(1)), f"sections.css has no @media block for {name}"
    live = re.search(r"export const LIVE_QUERY = '([^']+)';", shared).group(1)
    assert "scripting: enabled" in live and "prefers-reduced-motion: no-preference" in live
    assert "LIVE_QUERY" in (src / "main.js").read_text()
    assert "WIDE_QUERY" in (src / "hero" / "three-hero.js").read_text()


def test_template_hero_hides_beats_only_in_the_live_layout():
    """Without JavaScript, with reduced motion or on a small screen every beat must be readable."""
    src = SKILLS / "pro-website-builder" / "templates" / "site" / "src"
    shared = (src / "hero" / "shared.js").read_text()
    css = (src / "styles" / "sections.css").read_text()
    live = re.search(r"export const LIVE_QUERY = '([^']+)';", shared).group(1)
    blocks = _media_blocks(css, live)
    assert len(blocks) == 1
    for needed in ("visibility: hidden", "opacity: 0", "position: sticky", "height: 320vh"):
        assert needed in blocks[0], f"the live layout no longer sets `{needed}`"
    outside = css.replace(blocks[0], "")
    rules = re.findall(r"([^{}]*\.hero[^{}]*)\{([^{}]*)\}", outside)
    assert len(rules) > 8
    for selector, body in rules:
        for hiding in ("visibility: hidden", "position: sticky", "height: 320vh"):
            assert hiding not in body, f"`{hiding}` leaked out of the live layout ({selector.strip()})"
        if ".hero__beat" in selector:
            assert "opacity: 0" not in body, f"a beat is hidden outside the live layout ({selector.strip()})"
    assert ":not([data-still])" in blocks[0] and ":root:not([data-hero-still])" in blocks[0]
    # The page's own script failing to load must leave the hero as plain content.
    index = (src.parent / "index.html").read_text()
    assert "data-hero-still" in index and index.index("data-hero-still") < index.index('src="/src/main.js"')
    assert "data-still" in (src / "main.js").read_text()


def test_template_hero_gives_the_object_room_or_drops_it():
    """The 3D object never ends up under the nav and behind the copy for want of room."""
    src = SKILLS / "pro-website-builder" / "templates" / "site" / "src"
    shared = (src / "hero" / "shared.js").read_text()
    css = (src / "styles" / "sections.css").read_text()
    three = (src / "hero" / "three-hero.js").read_text()
    wide = re.search(r"export const WIDE_QUERY = '([^']+)';", shared).group(1)
    # Where the copy sits below the object, the object keeps a band of the first screen. Only
    # with JavaScript and while the script is alive: without them there is no picture to show.
    band = _media_blocks(css, f"(scripting: enabled) and (min-height: 30rem) and (not ({wide}))")
    assert len(band) == 1, "the band for the picture must apply exactly where the layout is not wide"
    assert ":root:not([data-hero-still])" in band[0] and "--beat-top" in band[0] and "30svh" in band[0]
    assert css.index("(min-height: 30rem)") < css.index(f"@media {wide} {{") < css.index("height: 320vh"), \
        "order matters: band, then wide, then live (the live layout overrides the band)"
    # No room at all: the object is dropped, the plate with it, and the hero is not pinned.
    assert "toggleAttribute('data-no-room'" in three and "hasRoom" in three
    assert re.search(r"\.hero\[data-no-room\] \.hero__canvas \{ opacity: 0; \}", css)
    assert re.search(r"\.hero\[data-no-room\] \.hero__beat::before \{ display: none; \}", css)
    assert "hasRoom" in (src / "main.js").read_text()
    # The stage runs under the nav (a bright frame, dust drifting behind a link): the band there
    # is dense for the whole height of the nav, and no kind of hero gets a lighter one.
    bands = re.findall(r"--nav-band:\s*([^;]+);", css)
    assert len(bands) == 1, "one nav band for every kind of hero"
    assert re.search(r"var\(--bg\) 9[0-9]%, transparent\) var\(--nav-h\)", bands[0]), bands[0]
    shade = re.search(r"^\.hero__shade \{([^}]*)\}", css, re.M).group(1)
    assert "var(--nav-band)," in shade, "the band is the top layer of the shade"
    # Once the page scrolls the nav carries its own background, and the stage of a hero that is
    # not pinned (or a bright photograph) passes under it: just as dense.
    stuck = re.search(r"^\.nav\.is-stuck \{([^}]*)\}", css, re.M).group(1)
    assert re.search(r"background: color-mix\(in oklab, var\(--bg\) 9[0-9]%, transparent\)", stuck), stuck


# --------------------------------------------------------------------------- audit

GOOD_PAGE = """<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Acme — robots that tidy up</title>
<meta name="description" content="Acme builds small household robots that tidy rooms while you are out of the house.">
<meta property="og:title" content="Acme"><meta property="og:description" content="Robots that tidy up.">
<meta property="og:image" content="https://acme.test/og.jpg"><link rel="icon" href="favicon.svg">
<style>@media (prefers-reduced-motion: reduce){*{animation:none}}</style></head>
<body><main><h1>Robots that tidy up</h1><h2 id="how">How it works</h2>
<img src="a.webp" alt="Robot on a shelf" width="800" height="600"><a href="#how">How it works</a></main></body></html>"""


def test_audit_passes_a_clean_page(audit_mod, tmp_path):
    (tmp_path / "index.html").write_text(GOOD_PAGE, encoding="utf-8")
    (tmp_path / "robots.txt").write_text("User-agent: *\n")
    report = audit_mod.audit(str(tmp_path))
    assert report["passed"] and report["counts"] == {"error": 0, "warning": 0, "info": 0}, report["issues"]


def test_audit_catches_real_problems(audit_mod, tmp_path):
    bad = """<html><head><title>Hi</title></head><body><h1>A</h1><h1>B</h1><h3>skip</h3>
    <img src="x.png"><a href="#nowhere">go</a><a href="#"></a><a href="mailto:hello@example.com">mail</a>
    <a href="https://x.test" target="_blank">x</a><p>Lorem ipsum dolor</p></body></html>"""
    (tmp_path / "index.html").write_text(bad, encoding="utf-8")
    (tmp_path / "big.png").write_bytes(b"0" * (600 * 1024))
    report = audit_mod.audit(str(tmp_path))
    codes = {i["code"] for i in report["issues"]}
    assert not report["passed"]
    assert {"lang", "meta-description", "viewport", "h1", "heading-order", "img-alt", "img-dimensions",
            "link-anchor", "link-name", "link-empty", "placeholder-contact", "link-noopener",
            "placeholder-text", "reduced-motion", "image-weight", "title-length", "favicon"} <= codes


def test_audit_needs_html(audit_mod, tmp_path):
    with pytest.raises(FileNotFoundError):
        audit_mod.audit(str(tmp_path))


def test_audit_cli_exit_codes(tmp_path):
    script = SKILLS / "website-launch-qa" / "scripts" / "audit_site.py"
    (tmp_path / "index.html").write_text(GOOD_PAGE, encoding="utf-8")
    ok = subprocess.run([sys.executable, str(script), str(tmp_path), "--json"], capture_output=True, text=True)
    assert ok.returncode == 0 and json.loads(ok.stdout)["passed"] is True
    missing = subprocess.run([sys.executable, str(script), str(tmp_path / "nope")], capture_output=True, text=True)
    assert missing.returncode == 2


# --------------------------------------------------------------------------- frames

needs_ffmpeg = pytest.mark.skipif(not (shutil.which("ffmpeg") and shutil.which("ffprobe")), reason="ffmpeg not installed")


@pytest.fixture(scope="module")
def sample_video(tmp_path_factory):
    path = tmp_path_factory.mktemp("video") / "clip.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=size=640x360:rate=24",
                    "-t", "2", "-pix_fmt", "yuv420p", str(path)], check=True)
    return path


@needs_ffmpeg
def test_extract_frames_writes_sequence_and_manifest(frames_mod, sample_video, tmp_path):
    out = tmp_path / "frames"
    result = frames_mod.extract_frames(str(sample_video), str(out), frames=24, width=1920, mobile_width=320)
    manifest = json.loads((out / "manifest.json").read_text())
    assert result["success"] and manifest["count"] == 24
    assert manifest["variants"]["desktop"]["width"] == 640, "must not upscale beyond the source"
    assert manifest["variants"]["mobile"]["width"] == 320
    ext = manifest["ext"]
    assert len(list((out / "desktop").glob(f"f_*.{ext}"))) == 24
    assert (out / "mobile" / f"f_0024.{ext}").exists()
    assert any("not upscaled" in w for w in result["warnings"])


@needs_ffmpeg
def test_extract_frames_trim_and_no_mobile(frames_mod, sample_video, tmp_path):
    out = tmp_path / "frames"
    frames_mod.extract_frames(str(sample_video), str(out), frames=10, mobile_width=0, start=0.5, end=1.5, fmt="jpg")
    manifest = json.loads((out / "manifest.json").read_text())
    assert manifest["count"] == 10 and manifest["ext"] == "jpg" and "mobile" not in manifest["variants"]


def test_extract_frames_validates_input(frames_mod, tmp_path):
    with pytest.raises(frames_mod.FrameError):
        frames_mod.extract_frames(str(tmp_path / "missing.mp4"), str(tmp_path / "o"))
    fake = tmp_path / "fake.mp4"
    fake.write_bytes(b"not a video")
    with pytest.raises(frames_mod.FrameError):
        frames_mod.extract_frames(str(fake), str(tmp_path / "o"), frames=2)


# --------------------------------------------------------------------------- plugin

class FakeCtx:
    def __init__(self):
        self.tools, self.skills, self.commands = {}, {}, {}

    def register_tool(self, name, toolset, schema, handler, **kwargs):
        self.tools[name] = {"toolset": toolset, "schema": schema, "handler": handler}

    def register_skill(self, name, path, description="", **kwargs):
        self.skills[name] = {"path": Path(path), "description": description}

    def register_command(self, name, handler, description="", **kwargs):
        self.commands[name] = handler


def _manifest_tools() -> list:
    lines = (ROOT / "plugin.yaml").read_text().splitlines()
    start = lines.index("provides_tools:")
    return [line.strip()[2:] for line in lines[start + 1:] if line.startswith("  - ")]


def test_plugin_registers_what_the_manifest_declares(plugin):
    ctx = FakeCtx()
    plugin.register(ctx)
    assert sorted(ctx.tools) == sorted(_manifest_tools())
    assert sorted(ctx.skills) == SKILL_NAMES
    for name, entry in ctx.tools.items():
        schema = entry["schema"]
        assert schema["name"] == name and schema["description"]
        assert set(schema["parameters"]["required"]) <= set(schema["parameters"]["properties"])
    for entry in ctx.skills.values():
        assert entry["path"].is_file() and entry["description"].endswith(".")
    assert "web_studio_scaffold" in ctx.commands["webstudio"]("")


def test_plugin_handlers_return_json_and_never_raise(plugin, tmp_path):
    ctx = FakeCtx()
    plugin.register(ctx)
    call = lambda tool, args: json.loads(ctx.tools[tool]["handler"](args, session_id="s", task_id="t"))  # noqa: E731

    assert call("web_studio_scaffold", {})["success"] is False
    assert call("web_studio_scaffold", {"project_dir": str(tmp_path / "x"), "name": "X", "accent": "nope"})["success"] is False
    made = call("web_studio_scaffold", {"project_dir": str(tmp_path / "site"), "name": "Acme", "hero": "static"})
    assert made["success"] and (tmp_path / "site" / "index.html").exists()

    assert call("web_studio_extract_frames", {"video": str(tmp_path / "none.mp4"), "out_dir": str(tmp_path / "f")})["success"] is False
    assert call("web_studio_audit", {"site_dir": str(tmp_path / "missing")})["success"] is False

    # The scaffolded source is not a build, but it is valid HTML the audit can read.
    report = call("web_studio_audit", {"site_dir": str(tmp_path / "site")})
    assert report["success"] and "issues" in report and report["counts"]["error"] == 0
