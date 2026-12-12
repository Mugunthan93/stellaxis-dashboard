---
name: audit
description: Anti-slop audit of a screen without changing code. Runs the slop lint, takes Playwright screenshots at 375px and desktop, and scores the screen against the project's DESIGN.md and the anti-slop rules. Use when the user runs /anti-slop:audit or asks to check a UI for AI-look problems.
argument-hint: "[url or route]"
---

# Anti-slop audit (read only)

Do not edit any project file except under `.anti-slop/`.

1. Read `DESIGN.md` and `PRODUCT.md` if they exist. If DESIGN.md is missing, say the audit uses the base rules only and suggest `/anti-slop:design` at the end.
2. Read `${CLAUDE_PLUGIN_ROOT}/skills/anti-slop/references/slop-rules.md` and `${CLAUDE_PLUGIN_ROOT}/skills/anti-slop/references/critique.md`.
3. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/slop-lint.mjs" <src dir>`.
4. Screenshots: follow the Screenshots section of `${CLAUDE_PLUGIN_ROOT}/skills/anti-slop/SKILL.md` with `--label audit`, using `$ARGUMENTS` as the URL or `--path` when given. Same rules: ask before installing Playwright.
5. Open the PNGs with Read, read report.json, and score the 12 critique checks.
6. Write `.anti-slop/audit-<YYYY-MM-DD>.md` with the scorecard, top 10 fixes (file:line where known) and screenshot paths.
7. Reply with: score N/12, the 3 biggest fixes, and the path to the audit file. Offer `/anti-slop` to fix them.
