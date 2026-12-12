---
name: design
description: Create or update this project's PRODUCT.md and DESIGN.md (anti-slop design system) by asking a few questions, letting the user pick the UI stack, and writing the tokens into the project's theme. Use when the user runs /anti-slop:design or asks to set up or change a project's design system.
argument-hint: "[update]"
---

# Anti-slop design system setup

Run steps 1 (Read) and 2 (Lock) of `${CLAUDE_PLUGIN_ROOT}/skills/anti-slop/SKILL.md`, and nothing else: no screen rebuild, no screenshots.

- With no DESIGN.md: build one from scratch, including the stack pick.
- With `update` in `$ARGUMENTS`, or a DESIGN.md already there: show the current system in a compact block, ask what should change (numbered), apply only those changes, bump the `locked:` date, and update the theme tokens in code to match.

Finish by telling the user where the files are and that `/anti-slop <screen>` will now build against this system.
