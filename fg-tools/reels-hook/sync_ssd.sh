#!/usr/bin/env bash
# Copy the catalog, config and scripts from ~/.claude/reels to the SSD folder in config.json.
# The catalog tool also copies catalog.json there after every change.
set -euo pipefail
REELS="$HOME/.claude/reels"
SSD_DIR="$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1])).get("ssd_dir",""))' "$REELS/config.json" 2>/dev/null || true)"
if [ -z "$SSD_DIR" ]; then echo "No ssd_dir in $REELS/config.json"; exit 0; fi
case "$SSD_DIR" in /Volumes/*) ROOT="/Volumes/$(echo "$SSD_DIR" | cut -d/ -f3)";; *) ROOT="$(dirname "$SSD_DIR")";; esac
if [ ! -d "$ROOT" ]; then echo "SSD not mounted, skipped: $SSD_DIR"; exit 0; fi
mkdir -p "$SSD_DIR"
cp "$REELS"/catalog.json "$REELS"/config.json "$REELS"/*.py "$REELS"/sync_ssd.sh "$SSD_DIR/"
[ -d "$REELS/seed" ] && mkdir -p "$SSD_DIR/seed" && cp "$REELS"/seed/*.tsv "$SSD_DIR/seed/"
echo "Backed up to $SSD_DIR"
