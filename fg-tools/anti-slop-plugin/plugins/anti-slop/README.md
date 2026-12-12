# anti-slop

A Claude Code plugin that turns vibe-coded UI into a professional design system, project by project.

## What it does
- **Suggests itself.** A UserPromptSubmit hook spots UI/UX prompts (landing page, dashboard, redesign, Tailwind, "make it look better"…) and adds one line suggesting `/anti-slop`. It is offline, takes about 60 ms, suggests once per session, and never blocks a prompt. In a project that already has a DESIGN.md it quietly reminds Claude to follow it instead.
- **`/anti-slop [screen]`**: the full pass in five steps:
  1. **Read** PRODUCT.md (who it is for, the one action), asking a few numbered questions if it is missing.
  2. **Lock** a DESIGN.md for this project: you pick the stack from a list (what is installed comes first), then fonts, one accent, spacing, radius, components and voice are proposed and locked, and written into the stack's theme.
  3. **Spot** the slop with a lint (purple gradients, emoji icons, glow, stock copy, fake numbers, low-contrast gray, too many accents…).
  4. **Build** the screen against DESIGN.md with real copy and visible TODOs instead of invented proof.
  5. **Check** with real Playwright screenshots at 375 px and 1440 px, plus in-page checks (contrast, overflow, tap targets, CTAs above the fold, 3-card grids), scored on a 12-point card.
- **`/anti-slop:audit [url]`**: lint, screenshots and scorecard without changing code.
- **`/anti-slop:design [update]`**: just create or update PRODUCT.md and DESIGN.md.

## Setup it needs
- Node 18+ (for the hook and scripts).
- Playwright for screenshots. The skill asks before installing it, and installs into the plugin's own data folder, not your project.

## Turning the hook off
- For one project: create an empty file `.anti-slop/off`.
- Everywhere: set `ANTI_SLOP_HOOK=off`, or disable the plugin with `/plugin`.

## Files it writes in your project
`PRODUCT.md`, `DESIGN.md`, theme/token files for your stack, and `.anti-slop/` (lint reports, screenshots, audits).
