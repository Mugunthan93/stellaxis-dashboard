#!/usr/bin/env bash
# Remove the reel skill tips. Installed skills in ~/.claude/skills are left alone.
set -euo pipefail
REELS="$HOME/.claude/reels"
SETTINGS="$HOME/.claude/settings.json"
CLAUDE_MD="$HOME/.claude/CLAUDE.md"
ask() { local a; read -r -p "$1 [y/N] " a || true; [ "$a" = "y" ] || [ "$a" = "Y" ]; }

if [ -f "$SETTINGS" ] && grep -q 'reel_tips.py' "$SETTINGS"; then
  if ask "Remove the reel tips hook from settings.json?"; then
    BK="$SETTINGS.bak-$(date +%Y%m%d-%H%M%S)"; cp "$SETTINGS" "$BK"; echo "Backup: $BK"
    python3 -I - "$SETTINGS" <<'PYEOF'
import json, os, sys
path = sys.argv[1]
with open(path) as f:
    data = json.load(f)
groups = data.get("hooks", {}).get("UserPromptSubmit", [])
kept = []
for g in groups:
    g["hooks"] = [h for h in g.get("hooks", []) if "reel_tips.py" not in h.get("command", "")]
    if g["hooks"]:
        kept.append(g)
if kept:
    data["hooks"]["UserPromptSubmit"] = kept
else:
    data.get("hooks", {}).pop("UserPromptSubmit", None)
    if not data.get("hooks"):
        data.pop("hooks", None)
tmp = path + ".tmp"
with open(tmp, "w") as f:
    json.dump(data, f, indent=2); f.write("\n")
os.replace(tmp, path)
PYEOF
    echo "Hook removed."
  fi
fi

if [ -f "$CLAUDE_MD" ] && grep -q 'reel-tips:start' "$CLAUDE_MD"; then
  if ask "Remove the reel tips note from CLAUDE.md?"; then
    cp "$CLAUDE_MD" "$CLAUDE_MD.bak-$(date +%Y%m%d-%H%M%S)"
    python3 -I - "$CLAUDE_MD" <<'PYEOF'
import re, sys
p = sys.argv[1]
t = open(p).read()
t = re.sub(r"\n?<!-- reel-tips:start -->.*?<!-- reel-tips:end -->\n?", "\n", t, flags=re.S)
open(p, "w").write(t)
PYEOF
    echo "Note removed."
  fi
fi

if [ -d "$REELS" ] && ask "Delete $REELS (catalog and scripts; the SSD copy stays)?"; then
  rm -r -- "$HOME/.claude/reels"
  echo "Deleted."
fi
echo "Uninstall finished. Skills you installed stay in ~/.claude/skills."
