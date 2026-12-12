#!/usr/bin/env python3
"""Install one approved reel skill into ~/.claude/skills/<name>.

  reel_install.py <name>            install (run only after the user said yes)
  reel_install.py <name> --dry-run  list the files it would add, change nothing

It fetches only the skill's folder (sparse, shallow git clone), lists every
file it adds, and copies them. It never runs anything from the skill, never
copies symlinks, and never touches settings.json or wires up the skill's hooks.
Only skills whose catalog status is "approved" can be installed.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

HOME = os.path.expanduser("~")
REELS_DIR = os.environ.get("REELS_DIR") or os.path.join(HOME, ".claude", "reels")
CATALOG = os.path.join(REELS_DIR, "catalog.json")
SKILLS_DIR = os.path.join(HOME, ".claude", "skills")
GIT_BASE = os.environ.get("REELS_GIT_BASE", "https://github.com")
NAME_RX = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._\-]{0,63}$")
REPO_RX = re.compile(r"^[A-Za-z0-9_.\-]+/[A-Za-z0-9_.\-]+$")
MAX_BYTES = 50 * 1024 * 1024
RISKY = ("settings.json", "settings.local.json", "hooks.json", ".mcp.json", "plugin.json")


def run(args, cwd=None):
    env = dict(os.environ, GIT_TERMINAL_PROMPT="0")
    r = subprocess.run(args, cwd=cwd, env=env, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if r.returncode != 0:
        raise RuntimeError("%s failed: %s" % (" ".join(args[:3]), r.stderr.strip()[-400:]))
    return r.stdout


def main(argv):
    if not argv or argv[0].startswith("-"):
        print(__doc__)
        return 1
    name = argv[0]
    dry = "--dry-run" in argv
    with open(CATALOG) as f:
        cat = json.load(f)
    skill = next((s for s in cat.get("skills", []) if s.get("name") == name), None)
    if not skill:
        print("Not in the catalog: %s" % name)
        return 1
    if skill.get("status") != "approved":
        print("%s is %s, not approved. Approve it first: reel_catalog.py approve %s"
              % (name, skill.get("status"), name))
        return 1
    repo = skill["source"]["repo"]
    spath = skill["source"].get("path", "").strip("/")
    if not NAME_RX.match(name) or not REPO_RX.match(repo) or ".." in spath.split("/"):
        print("Refusing: unsafe name, repo or path in the catalog entry.")
        return 1
    dest = os.path.join(SKILLS_DIR, name)
    if os.path.exists(dest):
        print("Already installed: %s" % dest)
        return 0

    tmp = tempfile.mkdtemp(prefix="reel-skill-")
    try:
        clone = os.path.join(tmp, "repo")
        url = "%s/%s.git" % (GIT_BASE.rstrip("/"), repo)
        run(["git", "clone", "--quiet", "--depth", "1", "--filter=blob:none", "--no-checkout", url, clone])
        if spath:
            run(["git", "sparse-checkout", "set", "--no-cone", "/" + spath + "/"], cwd=clone)
        run(["git", "-c", "core.symlinks=false", "checkout", "--quiet"], cwd=clone)
        src = os.path.join(clone, spath) if spath else clone
        if not os.path.isfile(os.path.join(src, "SKILL.md")):
            print("No SKILL.md found at %s/%s. Nothing installed." % (repo, spath or "(root)"))
            return 1

        # Symlinks in the repo (git mode 120000) are never copied.
        links = set()
        for line in run(["git", "ls-files", "-s"], cwd=clone).splitlines():
            meta, _, fpath = line.partition("\t")
            if meta.startswith("120000"):
                links.add(os.path.relpath(fpath, spath) if spath else fpath)

        files, skipped, total = [], [], 0
        for root, dirs, fnames in os.walk(src):
            dirs[:] = [d for d in dirs if d != ".git"]
            for fn in fnames:
                full = os.path.join(root, fn)
                rel = os.path.relpath(full, src)
                if os.path.islink(full) or rel in links:
                    skipped.append(rel + " (symlink)")
                    continue
                total += os.path.getsize(full)
                files.append(rel)
        if total > MAX_BYTES:
            print("Refusing: the skill folder is %.1f MB (limit 50 MB)." % (total / 1048576.0))
            return 1

        print("Skill %s from %s/%s" % (name, repo, spath or "(repo root)"))
        print("Files to add in %s (%d files, %.1f KB):" % (dest, len(files), total / 1024.0))
        for rel in sorted(files):
            print("  " + rel)
        for s in skipped:
            print("  skipped " + s)
        risky = [f for f in files if os.path.basename(f) in RISKY or f.startswith("hooks/")]
        if risky:
            print("Note: these files are copied but NOT activated (no settings or hooks are changed):")
            for f in risky:
                print("  " + f)
        if dry:
            print("Dry run: nothing installed.")
            return 0

        os.makedirs(SKILLS_DIR, exist_ok=True)
        for rel in files:
            target = os.path.join(dest, rel)
            os.makedirs(os.path.dirname(target), exist_ok=True)
            shutil.copyfile(os.path.join(src, rel), target)
        print("Installed %s. It is available in new Claude Code sessions." % name)
        return 0
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except Exception as e:
        print("Install failed: %s" % e)
        sys.exit(1)
