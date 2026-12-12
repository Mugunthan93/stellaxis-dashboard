#!/usr/bin/env python3
"""Manage the reel skill catalog (~/.claude/reels/catalog.json).

  build  <list.tsv> [more.tsv ...]   add or update skills from tab-separated lists
  verdict <name> keep|limit|remove|"not reviewed"   record a safety review verdict
  verdicts <file.tsv>                 record many verdicts (name<TAB>verdict per line)
  approve <name>                      the user said yes: make a pending skill approved
  list [approved|pending]             show the catalog
  show <name>                         show one skill as JSON

Status rules:
  verdict keep            -> approved (enters directly)
  verdict limit / not reviewed -> pending (suggested, but the user approves first)
  verdict remove          -> never kept in the catalog
  approve <name>          -> approved, approved_by = user
After every change the catalog is copied to the SSD folder in config.json, if mounted.
"""
import datetime
import json
import os
import re
import shutil
import sys

REELS_DIR = os.environ.get("REELS_DIR") or os.path.join(os.path.expanduser("~"), ".claude", "reels")
CATALOG = os.path.join(REELS_DIR, "catalog.json")
CONFIG = os.path.join(REELS_DIR, "config.json")

VERDICTS = ("keep", "limit", "remove", "not reviewed")
TIERS = ("Adopt", "Suggest", "Shortlist")
NAME_RX = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._\-]{0,63}$")
REPO_RX = re.compile(r"^[A-Za-z0-9_.\-]+/[A-Za-z0-9_.\-]+$")

DEFAULT_SETTINGS = {
    "enabled": True,
    "max_tips": 3,
    "min_score": 2,
    "show_pending": True,
    "repeat_in_session": False,
}


def now():
    return datetime.datetime.now().strftime("%Y-%m-%d %H:%M")


def load():
    try:
        with open(CATALOG) as f:
            return json.load(f)
    except FileNotFoundError:
        return {"version": 1, "settings": dict(DEFAULT_SETTINGS), "skills": []}


def sync_ssd():
    try:
        with open(CONFIG) as f:
            ssd = json.load(f).get("ssd_dir", "")
    except Exception:
        return
    if not ssd:
        return
    # Only copy when the SSD is mounted: /Volumes/<name> exists (or the parent folder elsewhere).
    parts = ssd.rstrip("/").split("/")
    root = "/".join(parts[:3]) if ssd.startswith("/Volumes/") else os.path.dirname(ssd.rstrip("/"))
    if not os.path.isdir(root or "/"):
        print("SSD not mounted, skipped backup: " + ssd)
        return
    try:
        os.makedirs(ssd, exist_ok=True)
        shutil.copy2(CATALOG, os.path.join(ssd, "catalog.json"))
    except Exception as e:
        print("SSD backup failed: %s" % e)


def save(cat):
    os.makedirs(REELS_DIR, exist_ok=True)
    cat["updated"] = now()
    tmp = CATALOG + ".tmp"
    with open(tmp, "w") as f:
        json.dump(cat, f, indent=2, ensure_ascii=False)
        f.write("\n")
    os.replace(tmp, CATALOG)
    sync_ssd()


def status_for(verdict, approved_by):
    if verdict == "remove":
        return None
    if verdict == "keep" or approved_by == "user":
        return "approved"
    return "pending"


def find(cat, name):
    for s in cat["skills"]:
        if s["name"] == name:
            return s
    return None


def apply_verdict(cat, name, verdict):
    s = find(cat, name)
    if not s:
        print("Not in catalog: " + name)
        return False
    s["review"] = verdict
    st = status_for(verdict, s.get("approved_by"))
    if st is None:
        cat["skills"].remove(s)
        print("%s: removed (review verdict remove)" % name)
    else:
        s["status"] = st
        print("%s: %s -> %s" % (name, verdict, st))
    return True


def parse_tsv(path):
    rows = []
    with open(path) as f:
        for n, line in enumerate(f, 1):
            line = line.rstrip("\n")
            if not line.strip() or line.lstrip().startswith("#"):
                continue
            cols = line.split("\t")
            cols += [""] * (8 - len(cols))
            name, repo, spath, tier, verdict, purpose, kws, note = [c.strip() for c in cols[:8]]
            err = None
            if not NAME_RX.match(name):
                err = "bad name"
            elif not REPO_RX.match(repo):
                err = "bad repo"
            elif spath.startswith("/") or ".." in spath.split("/"):
                err = "bad path"
            elif tier not in TIERS:
                err = "tier must be one of %s" % (TIERS,)
            elif (verdict or "not reviewed") not in VERDICTS:
                err = "verdict must be one of %s" % (VERDICTS,)
            if err:
                print("%s line %d skipped: %s" % (path, n, err))
                continue
            rows.append({
                "name": name,
                "source": {"repo": repo, "path": spath},
                "tier": tier,
                "review": verdict or "not reviewed",
                "purpose": purpose,
                "keywords": [k.strip() for k in kws.split(",") if k.strip()],
                "note": note,
            })
    return rows


def cmd_build(paths):
    cat = load()
    cat.setdefault("settings", dict(DEFAULT_SETTINGS))
    added = updated = dropped = 0
    for p in paths:
        for row in parse_tsv(p):
            old = find(cat, row["name"])
            approved_by = old.get("approved_by") if old else None
            st = status_for(row["review"], approved_by)
            if st is None:
                if old:
                    cat["skills"].remove(old)
                dropped += 1
                continue
            row["status"] = st
            if approved_by:
                row["approved_by"] = approved_by
            if old:
                old.update(row)
                updated += 1
            else:
                row["added"] = now()
                cat["skills"].append(row)
                added += 1
    save(cat)
    print("catalog: %d added, %d updated, %d left out (remove). Total %d."
          % (added, updated, dropped, len(cat["skills"])))


def main(argv):
    if not argv:
        print(__doc__)
        return 1
    cmd, args = argv[0], argv[1:]
    if cmd == "build" and args:
        cmd_build(args)
    elif cmd == "verdict" and len(args) == 2:
        cat = load()
        if args[1] not in VERDICTS:
            print("verdict must be one of %s" % (VERDICTS,))
            return 1
        if apply_verdict(cat, args[0], args[1]):
            save(cat)
    elif cmd == "verdicts" and len(args) == 1:
        cat = load()
        with open(args[0]) as f:
            for line in f:
                if not line.strip() or line.startswith("#"):
                    continue
                name, _, verdict = line.rstrip("\n").partition("\t")
                if verdict.strip() in VERDICTS:
                    apply_verdict(cat, name.strip(), verdict.strip())
        save(cat)
    elif cmd == "approve" and len(args) == 1:
        cat = load()
        s = find(cat, args[0])
        if not s:
            print("Not in catalog: " + args[0])
            return 1
        s["approved_by"] = "user"
        s["approved_at"] = now()
        s["status"] = "approved"
        save(cat)
        print("%s approved by you." % s["name"])
    elif cmd == "list":
        cat = load()
        want = args[0] if args else None
        for s in cat["skills"]:
            if want and s["status"] != want:
                continue
            print("%-34s %-9s %-10s %-13s %s" % (s["name"], s["status"], s["tier"], s["review"], s["purpose"]))
    elif cmd == "show" and len(args) == 1:
        s = find(load(), args[0])
        print(json.dumps(s, indent=2) if s else "Not in catalog: " + args[0])
    else:
        print(__doc__)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
