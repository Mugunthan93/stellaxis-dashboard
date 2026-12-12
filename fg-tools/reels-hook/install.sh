#!/usr/bin/env bash
# Install the reel skill tips: scripts + catalog in ~/.claude/reels, hook in ~/.claude/settings.json.
# Run from this folder:  bash install.sh
set -euo pipefail

# Your SSD backup folder. Change this to your SSD's real mount name.
SSD_DIR="${REELS_SSD_DIR:-/Volumes/YOUR_SSD/claude/reels}"

HERE="$(cd "$(dirname "$0")" && pwd)"
REELS="$HOME/.claude/reels"
SETTINGS="$HOME/.claude/settings.json"
CLAUDE_MD="$HOME/.claude/CLAUDE.md"
PY="$(command -v python3 || true)"
[ -n "$PY" ] || { echo "python3 is needed (install Xcode command line tools)."; exit 1; }

ask() { local a; read -r -p "$1 [y/N] " a || true; [ "$a" = "y" ] || [ "$a" = "Y" ]; }

echo "1) Copying scripts to $REELS"
mkdir -p "$REELS/seed"
cp "$HERE"/scripts/reel_tips.py "$HERE"/scripts/reel_catalog.py "$HERE"/scripts/reel_install.py "$HERE"/sync_ssd.sh "$REELS/"
cp "$HERE"/seed/*.tsv "$REELS/seed/"
"$PY" -I -c 'import json,sys; json.dump({"ssd_dir": sys.argv[2]}, open(sys.argv[1],"w"), indent=2)' "$REELS/config.json" "$SSD_DIR"

echo "2) Building the catalog (keeps any skills you already approved)"
"$PY" -I "$REELS/reel_catalog.py" build "$REELS"/seed/*.tsv

echo "3) Hook in $SETTINGS"
HOOK_CMD='python3 -I "$HOME/.claude/reels/reel_tips.py"'
if [ -f "$SETTINGS" ] && grep -q 'reel_tips.py' "$SETTINGS"; then
  echo "   Hook already present, leaving settings.json as it is."
else
  echo "   This will be added under hooks.UserPromptSubmit (other settings stay as they are):"
  echo '   {"hooks": [{"type": "command", "command": "python3 -I \"$HOME/.claude/reels/reel_tips.py\"", "timeout": 5}]}'
  if ask "   Add the hook to settings.json?"; then
    mkdir -p "$HOME/.claude"
    if [ -f "$SETTINGS" ]; then
      BK="$SETTINGS.bak-$(date +%Y%m%d-%H%M%S)"; cp "$SETTINGS" "$BK"; echo "   Backup: $BK"
    fi
    "$PY" -I - "$SETTINGS" "$HOOK_CMD" <<'PYEOF'
import json, os, sys
path, cmd = sys.argv[1], sys.argv[2]
data = {}
if os.path.exists(path) and os.path.getsize(path) > 0:
    with open(path) as f:
        data = json.load(f)
data.setdefault("hooks", {}).setdefault("UserPromptSubmit", []).append(
    {"hooks": [{"type": "command", "command": cmd, "timeout": 5}]})
tmp = path + ".tmp"
with open(tmp, "w") as f:
    json.dump(data, f, indent=2); f.write("\n")
os.replace(tmp, path)
PYEOF
    echo "   Hook added."
  else
    echo "   Skipped. The hook is not active."
  fi
fi

echo "4) Note in $CLAUDE_MD"
if [ -f "$CLAUDE_MD" ] && grep -q 'reel-tips:start' "$CLAUDE_MD"; then
  echo "   Note already present."
else
  sed 's/^/   | /' "$HERE/CLAUDE-snippet.md"
  if ask "   Append this note to your global CLAUDE.md?"; then
    [ -f "$CLAUDE_MD" ] && cp "$CLAUDE_MD" "$CLAUDE_MD.bak-$(date +%Y%m%d-%H%M%S)"
    { echo; cat "$HERE/CLAUDE-snippet.md"; } >> "$CLAUDE_MD"
    echo "   Note added."
  else
    echo "   Skipped."
  fi
fi

echo "5) SSD backup"
bash "$REELS/sync_ssd.sh" || true

echo "Done. Tips start in your next Claude Code session. Uninstall: bash uninstall.sh"
