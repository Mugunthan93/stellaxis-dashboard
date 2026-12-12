#!/usr/bin/env python3
"""Claude Code UserPromptSubmit hook: suggest reel skills that fit the prompt.

Reads the hook JSON on stdin, matches the prompt against trigger keywords in
~/.claude/reels/catalog.json and adds up to 3 tips to Claude's context.
No network, no model call. Prints nothing when nothing matches.
It never blocks a prompt: every error ends in a silent exit 0.
Works on the macOS system python3 (3.9+).
"""
import json
import os
import re
import sys

REELS_DIR = os.path.join(os.path.expanduser("~"), ".claude", "reels")
CATALOG = os.path.join(REELS_DIR, "catalog.json")
SKILLS_DIR = os.path.join(os.path.expanduser("~"), ".claude", "skills")
STATE_DIR = os.path.join(REELS_DIR, "state")


def keyword_regex(kw):
    # Whole-word / whole-phrase match, case-insensitive. Spaces match any run of spaces or dashes.
    parts = [re.escape(p) for p in re.split(r"[\s\-]+", kw.strip()) if p]
    if not parts:
        return None
    return re.compile(r"(?<![\w])" + r"[\s\-]+".join(parts) + r"(?![\w])", re.I)


def score_skill(prompt, skill):
    score = 0
    hits = []
    for kw in skill.get("keywords", []):
        strong = kw.startswith("!")
        word = kw[1:] if strong else kw
        rx = keyword_regex(word)
        if rx and rx.search(prompt):
            score += 2 if strong else 1
            hits.append(word)
    return score, hits


def load_seen(session_id):
    if not session_id:
        return set(), None
    safe = re.sub(r"[^A-Za-z0-9_\-]", "", session_id)[:80]
    path = os.path.join(STATE_DIR, safe + ".json")
    try:
        with open(path) as f:
            return set(json.load(f)), path
    except Exception:
        return set(), path


def save_seen(path, seen):
    if not path:
        return
    try:
        os.makedirs(STATE_DIR, exist_ok=True)
        with open(path, "w") as f:
            json.dump(sorted(seen), f)
    except Exception:
        pass


def main():
    if os.environ.get("REELS_TIPS_OFF") == "1":
        return
    data = json.loads(sys.stdin.read() or "{}")
    prompt = data.get("prompt") or ""
    if not prompt.strip():
        return
    # Don't suggest on the user's own reply to a tip ("yes", "approve x"), only on real asks.
    if len(prompt.strip()) < 12:
        return
    with open(CATALOG) as f:
        catalog = json.load(f)
    settings = catalog.get("settings", {})
    if not settings.get("enabled", True):
        return
    max_tips = int(settings.get("max_tips", 3))
    min_score = int(settings.get("min_score", 2))
    show_pending = bool(settings.get("show_pending", True))
    repeat = bool(settings.get("repeat_in_session", False))

    seen, seen_path = (set(), None) if repeat else load_seen(data.get("session_id"))

    ranked = []
    for s in catalog.get("skills", []):
        status = s.get("status")
        if status not in ("approved", "pending"):
            continue
        if status == "pending" and not show_pending:
            continue
        name = s.get("name", "")
        if not name or name in seen:
            continue
        if os.path.isdir(os.path.join(SKILLS_DIR, name)):
            continue  # already installed
        score, hits = score_skill(prompt, s)
        if score >= min_score:
            # approved skills win ties over pending ones
            ranked.append((score, 1 if status == "approved" else 0, s, hits))
    if not ranked:
        return
    ranked.sort(key=lambda r: (r[0], r[1]), reverse=True)
    picks = ranked[:max_tips]

    tools = REELS_DIR
    lines = []
    for _, _, s, _ in picks:
        if s["status"] == "approved":
            lines.append(
                "Reel tip: %s may help with this (%s). Say yes to install it."
                % (s["name"], s.get("purpose", ""))
            )
        else:
            lines.append(
                "Reel tip (needs your OK): %s may help with this (%s). It hasn't passed the "
                "safety review yet. Say yes to approve and install it."
                % (s["name"], s.get("purpose", ""))
            )
    context = (
        "Skills from the user's saved reels that match this prompt. Do the user's request first, "
        "then offer these tips at the end of your reply, one line each, in these words:\n"
        + "\n".join(lines)
        + "\nInstall only after the user says yes in this session. For an approved skill run: "
        "python3 -I %s/reel_install.py <name>. For a tip that needs their OK, first run: "
        "python3 -I %s/reel_catalog.py approve <name>, then the install command. "
        "Never install on your own, and never install a skill the user didn't say yes to."
        % (tools, tools)
    )
    out = {"hookSpecificOutput": {"hookEventName": "UserPromptSubmit", "additionalContext": context}}
    sys.stdout.write(json.dumps(out))
    if seen_path:
        save_seen(seen_path, seen | {p[2]["name"] for p in picks})


if __name__ == "__main__":
    try:
        main()
    except Exception:
        pass
    sys.exit(0)
