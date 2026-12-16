#!/usr/bin/env python3
"""Turn a video into a scroll-scrub frame sequence + manifest.json.

Stdlib only; needs ``ffmpeg`` and ``ffprobe`` on PATH.

    python3 extract_frames.py hero.mp4 --out ./site/public/frames --frames 120

Output layout (read by src/hero/scrub-hero.js in the web-studio template):

    frames/manifest.json
    frames/desktop/f_0001.webp ...
    frames/mobile/f_0001.webp  ...   (omit with --mobile-width 0)
"""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import sys
from pathlib import Path

PREFIX = "f_"
PAD = 4
# A hero sequence heavier than this hurts load time more than it helps.
BUDGET_BYTES = {"desktop": 12 * 1024 * 1024, "mobile": 5 * 1024 * 1024}


class FrameError(RuntimeError):
    pass


def _run(cmd: list[str]) -> subprocess.CompletedProcess:
    try:
        return subprocess.run(cmd, capture_output=True, text=True, check=False)
    except FileNotFoundError as exc:
        raise FrameError(f"{cmd[0]} not found on PATH — install ffmpeg first") from exc


def probe(video: Path) -> dict:
    out = _run([
        "ffprobe", "-v", "error", "-select_streams", "v:0",
        "-show_entries", "stream=width,height,r_frame_rate:format=duration",
        "-of", "json", str(video),
    ])
    if out.returncode != 0:
        raise FrameError(f"ffprobe failed: {out.stderr.strip()[:400]}")
    data = json.loads(out.stdout or "{}")
    streams = data.get("streams") or []
    if not streams:
        raise FrameError("no video stream found")
    duration = float((data.get("format") or {}).get("duration") or 0)
    if duration <= 0:
        raise FrameError("could not read video duration")
    return {"width": int(streams[0]["width"]), "height": int(streams[0]["height"]), "duration": duration}


def _has_encoder(name: str) -> bool:
    out = _run(["ffmpeg", "-hide_banner", "-encoders"])
    return name in out.stdout


def _extract_variant(video: Path, out_dir: Path, frames: int, width: int, fmt: str, quality: int,
                     start: float, span: float) -> dict:
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True)
    # Sample exactly `frames` stills evenly across the chosen span; never upscale.
    vf = f"fps={frames}/{span:.6f},scale='min({width},iw)':-2:flags=lanczos"
    codec = ["-c:v", "libwebp", "-quality", str(quality), "-compression_level", "5"] if fmt == "webp" \
        else ["-q:v", str(max(2, round((100 - quality) / 100 * 29 + 2)))]
    cmd = ["ffmpeg", "-v", "error", "-y", "-ss", f"{start:.3f}", "-t", f"{span:.3f}", "-i", str(video),
           "-an", "-vf", vf, "-frames:v", str(frames), *codec, str(out_dir / f"{PREFIX}%0{PAD}d.{fmt}")]
    out = _run(cmd)
    if out.returncode != 0:
        raise FrameError(f"ffmpeg failed: {out.stderr.strip()[:600]}")
    files = sorted(out_dir.glob(f"{PREFIX}*.{fmt}"))
    if not files:
        raise FrameError("ffmpeg produced no frames")
    dims = _run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height",
                 "-of", "csv=p=0:s=x", str(files[0])]).stdout.strip().split("x")
    w, h = (int(dims[0]), int(dims[1])) if len(dims) == 2 and dims[0].isdigit() else (width, 0)
    return {"dir": out_dir.name, "width": w, "height": h, "count": len(files),
            "bytes": sum(f.stat().st_size for f in files)}


def extract_frames(video: str, out_dir: str, frames: int = 120, width: int = 1920, mobile_width: int = 960,
                   fmt: str = "webp", quality: int = 80, start: float = 0.0, end: float | None = None) -> dict:
    """Extract desktop (+ optional mobile) frame sequences and write manifest.json."""
    src = Path(video).expanduser().resolve()
    if not src.is_file():
        raise FrameError(f"video not found: {src}")
    if not 8 <= frames <= 600:
        raise FrameError("frames must be between 8 and 600 (90–150 suits most heroes)")
    if fmt not in ("webp", "jpg"):
        raise FrameError("fmt must be webp or jpg")
    if not 30 <= quality <= 95:
        raise FrameError("quality must be between 30 and 95")
    info = probe(src)
    end = info["duration"] if end is None else min(end, info["duration"])
    span = end - start
    if span <= 0.2:
        raise FrameError("start/end leave less than 0.2s of video")
    warnings = []
    if fmt == "webp" and not _has_encoder("libwebp"):
        fmt = "jpg"
        warnings.append("ffmpeg has no libwebp encoder; wrote JPEG frames instead")

    out = Path(out_dir).expanduser().resolve()
    out.mkdir(parents=True, exist_ok=True)
    variants = {"desktop": _extract_variant(src, out / "desktop", frames, width, fmt, quality, start, span)}
    if mobile_width and mobile_width > 0:
        variants["mobile"] = _extract_variant(src, out / "mobile", frames, mobile_width, fmt,
                                              max(30, quality - 8), start, span)
    count = min(v["count"] for v in variants.values())
    for name, v in variants.items():
        if v["bytes"] > BUDGET_BYTES[name]:
            warnings.append(
                f"{name} sequence is {v['bytes'] / 1048576:.1f} MB (budget {BUDGET_BYTES[name] // 1048576} MB): "
                "lower --frames, --width or --quality")
    if info["width"] < width:
        warnings.append(f"source is only {info['width']}px wide; frames were not upscaled")

    manifest = {
        "count": count, "prefix": PREFIX, "pad": PAD, "ext": fmt,
        "variants": {k: {"dir": v["dir"], "width": v["width"], "height": v["height"]} for k, v in variants.items()},
    }
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return {"success": True, "out_dir": str(out), "manifest": manifest,
            "bytes": {k: v["bytes"] for k, v in variants.items()},
            "source": {"path": str(src), **info}, "warnings": warnings}


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("--out", required=True, dest="out_dir")
    ap.add_argument("--frames", type=int, default=120)
    ap.add_argument("--width", type=int, default=1920)
    ap.add_argument("--mobile-width", type=int, default=960, help="0 disables the mobile variant")
    ap.add_argument("--format", dest="fmt", choices=("webp", "jpg"), default="webp")
    ap.add_argument("--quality", type=int, default=80)
    ap.add_argument("--start", type=float, default=0.0)
    ap.add_argument("--end", type=float, default=None)
    args = ap.parse_args(argv)
    try:
        result = extract_frames(**vars(args))
    except FrameError as exc:
        print(json.dumps({"success": False, "error": str(exc)}))
        return 1
    print(json.dumps(result, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
