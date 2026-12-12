# Reel skill tips for Claude Code

Suggests skills from your saved Instagram reels while you work. On every prompt a
UserPromptSubmit hook matches your words against `catalog.json` and adds up to 3
tips. Nothing matches, nothing shows. No network or model call (about 30 ms).

```
you type a prompt
      │
reel_tips.py (UserPromptSubmit hook)
      │
keywords ─► ~/.claude/reels/catalog.json
      │
up to 3 "Reel tip" lines in Claude's context
      │
you say yes ─► approve (if needed) ─► reel_install.py ─► ~/.claude/skills/<name>
```

## Install (one step, on the Mac)

```
cd ~/Downloads && unzip -o reels-hook.zip && REELS_SSD_DIR="/Volumes/<your SSD>/claude/reels" bash reels-hook/install.sh
```

It copies the scripts to `~/.claude/reels`, builds the catalog, then shows the exact
hook entry and the CLAUDE.md note and asks y/n for each. It backs up
`settings.json` and `CLAUDE.md` before changing them. Tips start in the next session.

Uninstall: `bash reels-hook/uninstall.sh` (asks before each removal; skills you
installed stay).

## How skills get in

| Safety review verdict | Catalog status | What the tip says |
|---|---|---|
| keep | approved | "Say yes to install it." |
| limit, or not reviewed yet | pending | "needs your OK … Say yes to approve and install it." |
| remove | left out | never suggested |

A skill already in `~/.claude/skills` isn't suggested again, and a tip isn't
repeated within the same session.

## Commands

```
C="python3 -I $HOME/.claude/reels/reel_catalog.py"
$C list                      # or: list pending / list approved
$C verdict <name> keep       # keep | limit | remove | "not reviewed"
$C verdicts results.tsv      # many at once: name<TAB>verdict per line
$C approve <name>            # you said yes to a pending skill
$C build ~/.claude/reels/seed/*.tsv    # add or update from lists, keeps your approvals
python3 -I ~/.claude/reels/reel_install.py <name> --dry-run   # list files only
python3 -I ~/.claude/reels/reel_install.py <name>             # install an approved skill
bash ~/.claude/reels/sync_ssd.sh       # full backup to the SSD
```

The installer fetches only the skill's own folder (sparse, shallow git clone), lists
every file, skips symlinks, copies files without run permission, and never applies
the skill's own settings or hooks. Every catalog change is copied to the SSD folder
if the SSD is mounted.

Settings in `catalog.json` → `settings`: `max_tips` (3), `min_score` (2),
`show_pending` (true), `repeat_in_session` (false), `enabled` (true).
Turn tips off for one session with `REELS_TIPS_OFF=1 claude`.

## Adding your Adopt (14) and Suggest (55) skills

Fill `seed/adopt_suggest.tsv` (same columns as `seed/shortlist.tsv`, tab separated),
then run the `build` command. Keywords: comma separated; a `!` in front makes a
strong keyword that triggers a tip by itself. Two plain keywords are needed otherwise.

## Files

- `scripts/reel_tips.py` the hook
- `scripts/reel_catalog.py` catalog tool (build, verdicts, approve, list)
- `scripts/reel_install.py` install helper
- `install.sh`, `uninstall.sh`, `sync_ssd.sh`
- `CLAUDE-snippet.md` the note for your global CLAUDE.md
- `seed/shortlist.tsv` the 22 shortlisted skills (all not reviewed yet)
- `seed/adopt_suggest.tsv` empty, for the Adopt and Suggest lists
- `tests/run_tests.sh` full test in a throwaway home folder (30 checks)
