#!/usr/bin/env bash
# Install the web-studio plugin into Hermes Agent (run on the machine where Hermes lives).
#
#   bash install.sh                 # installs into ~/.hermes
#   HERMES_HOME=/path bash install.sh
#
# Copies ./web-studio to $HERMES_HOME/plugins/web-studio and enables it. An existing
# copy is moved to $HERMES_HOME/plugins-backup/ first, never deleted.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HERMES_HOME="${HERMES_HOME:-$HOME/.hermes}"
SRC="$HERE/web-studio"
DEST="$HERMES_HOME/plugins/web-studio"

if [ ! -f "$SRC/plugin.yaml" ]; then
  echo "error: plugin source not found at $SRC" >&2
  exit 1
fi
if [ ! -d "$HERMES_HOME" ]; then
  echo "error: Hermes home not found at $HERMES_HOME (install Hermes first, or set HERMES_HOME)" >&2
  exit 1
fi

mkdir -p "$HERMES_HOME/plugins"
if [ -e "$DEST" ]; then
  BACKUP="$HERMES_HOME/plugins-backup/web-studio-$(date +%Y%m%d-%H%M%S)"
  mkdir -p "$HERMES_HOME/plugins-backup"
  mv "$DEST" "$BACKUP"
  echo "Previous version moved to $BACKUP"
fi

cp -R "$SRC" "$DEST"
find "$DEST" -name "__pycache__" -type d -prune -exec rm -rf {} +
echo "Installed web-studio to $DEST"

if command -v hermes >/dev/null 2>&1; then
  hermes plugins enable web-studio
  echo "Enabled. Restart Hermes (or its gateway) so the tools and skills load."
else
  echo "The 'hermes' command is not on PATH. Enable the plugin with:"
  echo "    hermes plugins enable web-studio"
fi

for bin in node npm ffmpeg ffprobe; do
  if ! command -v "$bin" >/dev/null 2>&1; then
    echo "note: '$bin' was not found. The skills need Node.js 20+ and ffmpeg (see README.md)."
  fi
done
