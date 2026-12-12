<!-- reel-tips:start -->
## Reel skill tips
A hook may add "Reel tip" lines to my context when a prompt matches a skill from my saved Instagram reels.
- Do my request first, then offer the tips at the end of the reply, one line each.
- Install a skill only after I say yes in this session: `python3 -I ~/.claude/reels/reel_install.py <name>`.
- A tip marked "needs your OK" hasn't passed the safety review. On my yes, run `python3 -I ~/.claude/reels/reel_catalog.py approve <name>` first, then install.
- Never install, approve or remove a skill on your own. Turn tips off for a session with `REELS_TIPS_OFF=1`.
<!-- reel-tips:end -->
