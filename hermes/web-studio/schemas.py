"""Tool schemas for the web-studio plugin (what the model sees)."""

SCAFFOLD = {
    "name": "web_studio_scaffold",
    "description": (
        "Create a production website project (Vite + GSAP + Lenis + Three.js) from the web-studio "
        "template. The site has a scroll-driven hero in one of three modes: 'three' (real-time 3D), "
        "'scrub' (pre-rendered frame sequence controlled by scroll) or 'static'. After scaffolding, "
        "run `npm install` and `npm run dev` in project_dir, then replace the placeholder copy. "
        "Load the pro-website-builder skill for the full workflow."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "project_dir": {"type": "string", "description": "Directory to create the project in (must be empty or absent unless force is true)."},
            "name": {"type": "string", "description": "Brand or site name."},
            "tagline": {"type": "string", "description": "Hero headline, under ten words."},
            "description": {"type": "string", "description": "One or two sentences used for the hero lede and the meta description."},
            "eyebrow": {"type": "string", "description": "Short label above the headline, e.g. 'Dental clinic · Miami'."},
            "hero": {"type": "string", "enum": ["three", "scrub", "static"], "description": "Hero mode. Default 'three'."},
            "accent": {"type": "string", "description": "Accent colour as hex, e.g. #ff5a36."},
            "bg": {"type": "string", "description": "Background colour as hex, e.g. #0b0b0d."},
            "fg": {"type": "string", "description": "Text colour as hex, e.g. #f4f1ea."},
            "lang": {"type": "string", "description": "Site language as a BCP 47 tag, e.g. en, es, es-MX, pt-BR."},
            "force": {"type": "boolean", "description": "Write template files into a non-empty directory. Default false."},
        },
        "required": ["project_dir", "name"],
    },
}

EXTRACT_FRAMES = {
    "name": "web_studio_extract_frames",
    "description": (
        "Convert a video into the frame sequence used by the 'scrub' hero: evenly sampled WebP frames "
        "for desktop and mobile plus manifest.json. Requires ffmpeg and ffprobe on PATH. Point out_dir "
        "at <project>/public/frames. Returns byte sizes and warnings when a sequence exceeds the weight budget."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "video": {"type": "string", "description": "Path to the source video (mp4, mov, webm)."},
            "out_dir": {"type": "string", "description": "Output folder, normally <project>/public/frames. Existing desktop/ and mobile/ subfolders are replaced."},
            "frames": {"type": "integer", "description": "Number of frames to sample, 8-600. Default 120."},
            "width": {"type": "integer", "description": "Maximum desktop frame width in px. Default 1920; the source is never upscaled."},
            "mobile_width": {"type": "integer", "description": "Maximum mobile frame width in px. Default 960; 0 skips the mobile variant."},
            "fmt": {"type": "string", "enum": ["webp", "jpg"], "description": "Frame format. Default webp."},
            "quality": {"type": "integer", "description": "Encoder quality, 30-95. Default 80."},
            "start": {"type": "number", "description": "Start time in seconds. Default 0."},
            "end": {"type": "number", "description": "End time in seconds. Default: end of the video."},
        },
        "required": ["video", "out_dir"],
    },
}

AUDIT = {
    "name": "web_studio_audit",
    "description": (
        "Static pre-launch audit of a built website folder (e.g. dist/): document metadata, headings, "
        "image alt text and dimensions, link targets, leftover placeholders, reduced-motion support, and "
        "page weight. Reads files only; no network. Returns passed, issue counts, issues with severity, "
        "and the largest files."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "site_dir": {"type": "string", "description": "Folder containing the built site's index.html, e.g. <project>/dist."},
        },
        "required": ["site_dir"],
    },
}
