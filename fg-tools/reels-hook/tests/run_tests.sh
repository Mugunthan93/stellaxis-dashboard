#!/usr/bin/env bash
# Runs everything in a throwaway fake HOME. Touches nothing in your real ~/.claude.
set -uo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
T="$(mktemp -d)"; export HOME="$T/home"; mkdir -p "$HOME/.claude" "$T/ssd"
export REELS_SSD_DIR="$T/ssd/reels"
pass=0; fail=0
ok()  { echo "PASS  $1"; pass=$((pass+1)); }
bad() { echo "FAIL  $1"; fail=$((fail+1)); }

# Existing settings that must survive.
echo '{"model":"opus","hooks":{"PreToolUse":[{"matcher":"Bash","hooks":[{"type":"command","command":"echo hi"}]}]}}' > "$HOME/.claude/settings.json"
echo "# My notes" > "$HOME/.claude/CLAUDE.md"

echo "== install.sh (answering y, y)"
printf 'y\ny\n' | bash "$HERE/install.sh" > "$T/install.log" 2>&1 && ok "install.sh ran" || { bad "install.sh"; cat "$T/install.log"; }
python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1])); assert d["model"]=="opus"; assert d["hooks"]["PreToolUse"]; assert "reel_tips.py" in d["hooks"]["UserPromptSubmit"][0]["hooks"][0]["command"]' "$HOME/.claude/settings.json" && ok "settings.json merged, old settings kept" || bad "settings merge"
ls "$HOME/.claude/"settings.json.bak-* >/dev/null 2>&1 && ok "settings.json backed up" || bad "backup"
grep -q 'reel-tips:start' "$HOME/.claude/CLAUDE.md" && grep -q '# My notes' "$HOME/.claude/CLAUDE.md" && ok "CLAUDE.md note appended" || bad "CLAUDE.md"
[ -f "$T/ssd/reels/catalog.json" ] && ok "catalog copied to SSD folder" || bad "SSD copy"
printf 'y\ny\n' | bash "$HERE/install.sh" > /dev/null 2>&1
[ "$(grep -c reel_tips.py "$HOME/.claude/settings.json")" = 1 ] && ok "second install adds no duplicate hook" || bad "duplicate hook"

hook() { printf '%s' "{\"session_id\":\"$2\",\"prompt\":$(python3 -I -c 'import json,sys;print(json.dumps(sys.argv[1]))' "$1")}" | python3 -I "$HOME/.claude/reels/reel_tips.py"; echo " [exit $?]"; }
tips() { python3 -I -c 'import json,sys
s=sys.stdin.read().rsplit(" [exit",1)[0].strip()
if not s: print("(no tips)"); sys.exit()
for l in json.loads(s)["hookSpecificOutput"]["additionalContext"].splitlines():
    if l.startswith("Reel tip"): print("   "+l)'; }

echo "== hook on sample prompts"
for p in \
  "Trim this mp4 and add captions with ffmpeg for my reel" \
  "Run a pentest on my staging API and check for SQL injection" \
  "Add shadcn components to the Shotfox dashboard" \
  "Summarize this YouTube video for me https://youtu.be/x" \
  "Write a LinkedIn post about MeeSell's launch" \
  "What's the weather in Chennai tomorrow?" \
  "Refactor the payment service to use async/await" \
  "yes"; do
  echo "-- $p"; out="$(hook "$p" "s-$RANDOM")"; echo "$out" | tips
  echo "$out" | grep -q '\[exit 0\]' || bad "non-zero exit for: $p"
done

n="$(hook "pentest strix owasp xss ffmpeg trim video shadcn linkedin post" s1 | tips | grep -c 'Reel tip')"
[ "$n" = 3 ] && ok "at most 3 tips (many matches gave $n)" || bad "max 3 tips (got $n)"
[ -z "$(hook "What's the weather in Chennai tomorrow?" s2 | sed 's/ \[exit 0\]//')" ] && ok "unrelated prompt prints nothing" || bad "unrelated prompt"
hook "Trim this mp4 with ffmpeg please" s3 >/dev/null
[ -z "$(hook "Trim this mp4 with ffmpeg please" s3 | sed 's/ \[exit 0\]//')" ] && ok "same tip not repeated in a session" || bad "repeat in session"

echo "== hook must never fail loudly"
echo 'not json' | python3 -I "$HOME/.claude/reels/reel_tips.py"; [ $? = 0 ] && ok "bad stdin: silent exit 0" || bad "bad stdin"
mv "$HOME/.claude/reels/catalog.json" "$T/c.json"
out="$(hook "ffmpeg trim video" s4)"; [ "$out" = " [exit 0]" ] && ok "missing catalog: silent exit 0" || bad "missing catalog"
echo '{broken' > "$HOME/.claude/reels/catalog.json"
out="$(hook "ffmpeg trim video" s5)"; [ "$out" = " [exit 0]" ] && ok "broken catalog: silent exit 0" || bad "broken catalog"
mv "$T/c.json" "$HOME/.claude/reels/catalog.json"
ms() { python3 -I -c 'import time; print(int(time.time()*1000))'; }
t0=$(ms); for i in 1 2 3 4 5 6 7 8 9 10; do hook "add captions with ffmpeg $i" "t$i" >/dev/null; done
echo "   average hook time: $(( ($(ms)-t0)/10 )) ms (includes timing overhead)"

echo "== verdicts and approval"
C="python3 -I $HOME/.claude/reels/reel_catalog.py"
$C verdict ffmpeg-skill keep >/dev/null
$C show ffmpeg-skill | grep -q '"status": "approved"' && ok "verdict keep -> approved" || bad "keep"
hook "Trim this mp4 with ffmpeg" s6 | tips | grep -q 'Reel tip: ffmpeg-skill' && ok "approved skill gets the plain tip" || bad "approved tip wording"
hook "run a pentest" s7 | tips | grep -q 'needs your OK' && ok "pending skill tip asks for OK" || bad "pending wording"
$C verdict onetake remove >/dev/null
$C show onetake | grep -q 'Not in catalog' && ok "verdict remove -> taken out" || bad "remove"
$C verdict watch limit >/dev/null; $C show watch | grep -q '"status": "pending"' && ok "verdict limit -> pending" || bad "limit"
$C approve watch >/dev/null; $C show watch | grep -q '"approved_by": "user"' && ok "approve -> approved by user" || bad "approve"
$C build "$HOME/.claude/reels/seed/shortlist.tsv" >/dev/null
$C show watch | grep -q '"status": "approved"' && ok "rebuild keeps your approval" || bad "rebuild lost approval"

echo "== install helper (local test repo, no network)"
R="$T/gitsrv/testowner/testrepo"; mkdir -p "$R/skills/demo/scripts"
printf -- '---\nname: demo\ndescription: demo skill\n---\nHello\n' > "$R/skills/demo/SKILL.md"
echo 'print(1)' > "$R/skills/demo/scripts/run.py"; echo '{"hooks":{}}' > "$R/skills/demo/settings.json"
mkdir -p "$R/other"; echo secret > "$R/other/not-me.txt"; ln -s /etc/passwd "$R/skills/demo/link"
git -C "$R" init -q && git -C "$R" add -A && git -C "$R" -c user.email=t@t -c user.name=t commit -qm init
git clone -q --bare "$R" "$T/gitsrv/testowner/testrepo.git"
export REELS_GIT_BASE="file://$T/gitsrv"
printf '#\ndemo\ttestowner/testrepo\tskills/demo\tAdopt\tnot reviewed\tDemo\t!demo\t\n' > "$T/demo.tsv"
$C build "$T/demo.tsv" >/dev/null
out="$(python3 -I "$HOME/.claude/reels/reel_install.py" demo)"; echo "$out" | grep -q 'not approved' && [ ! -e "$HOME/.claude/skills/demo" ] && ok "refuses a pending skill" || bad "pending install refused"
$C approve demo >/dev/null
python3 -I "$HOME/.claude/reels/reel_install.py" demo --dry-run > "$T/dry.log"; [ ! -e "$HOME/.claude/skills/demo" ] && ok "dry run changes nothing" || bad "dry run"
python3 -I "$HOME/.claude/reels/reel_install.py" demo > "$T/inst.log"; cat "$T/inst.log" | sed 's/^/   /'
[ -f "$HOME/.claude/skills/demo/SKILL.md" ] && ok "installed SKILL.md" || bad "install"
[ ! -e "$HOME/.claude/skills/demo/link" ] && ok "symlink not copied" || bad "symlink copied"
[ ! -e "$HOME/.claude/skills/demo/not-me.txt" ] && ! ls -R "$HOME/.claude/skills" | grep -q not-me && ok "only the skill folder fetched" || bad "extra files"
[ ! -x "$HOME/.claude/skills/demo/scripts/run.py" ] && ok "copied files are not executable" || bad "exec bit"
[ "$(grep -c reel_tips.py "$HOME/.claude/settings.json")" = 1 ] && ! grep -q '"hooks": {}' "$HOME/.claude/settings.json" && ok "skill's settings.json not applied" || bad "settings touched"
[ -z "$(hook "show me the demo" s8 | sed 's/ \[exit 0\]//')" ] && ok "installed skill no longer suggested" || bad "installed still suggested"

echo "== uninstall.sh (y, y, y)"
printf 'y\ny\ny\n' | bash "$HERE/uninstall.sh" > /dev/null 2>&1
python3 -I -c 'import json,sys; d=json.load(open(sys.argv[1])); assert "UserPromptSubmit" not in d.get("hooks",{}); assert d["hooks"]["PreToolUse"] and d["model"]=="opus"' "$HOME/.claude/settings.json" && ok "hook removed, other settings kept" || bad "uninstall settings"
! grep -q reel-tips "$HOME/.claude/CLAUDE.md" && grep -q '# My notes' "$HOME/.claude/CLAUDE.md" && ok "CLAUDE.md note removed, notes kept" || bad "uninstall CLAUDE.md"
[ ! -d "$HOME/.claude/reels" ] && [ -f "$HOME/.claude/skills/demo/SKILL.md" ] && ok "reels folder gone, installed skills kept" || bad "uninstall files"

echo; echo "$pass passed, $fail failed"
rm -r -- "$T"
[ "$fail" = 0 ]
