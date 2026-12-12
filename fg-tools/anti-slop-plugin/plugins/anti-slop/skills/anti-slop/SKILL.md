---
name: anti-slop
description: Full anti-slop design pass for UI/UX work in any project. Reads or writes PRODUCT.md, locks a per-project DESIGN.md (the user picks the stack), lints the code for AI-look tells, rebuilds the UI, then checks it with real Playwright screenshots at 375px and desktop. Use when the user runs /anti-slop, says yes to the anti-slop suggestion, or asks to make a UI look professional or less AI-generated.
argument-hint: "[page, route or component to work on]"
---

# Anti-slop design pass

Goal: turn vibe-coded UI into a deliberate design system that fits THIS project. Every project gets its own look. The shared part is the slop rules, not the style.

Work in five steps. Tell the user which step you are on in one short line. Ask questions as one numbered list the user can answer by number (use the AskUserQuestion tool when it is available).

Scope: `$ARGUMENTS` if given (a page, route or component), otherwise ask which screen to start with. One screen per pass. Never restyle the whole app in one go.

Files this skill uses (all inside the project being worked on):
- `PRODUCT.md` – who it is for and what it must do (project root)
- `DESIGN.md` – the locked design system (project root)
- `.anti-slop/` – lint reports, screenshots and audits. Add `.anti-slop/` to `.gitignore` and say so.

Plugin files:
- Rules: `${CLAUDE_PLUGIN_ROOT}/skills/anti-slop/references/slop-rules.md`
- Stacks: `${CLAUDE_PLUGIN_ROOT}/skills/anti-slop/references/stacks.md`
- Critique scorecard: `${CLAUDE_PLUGIN_ROOT}/skills/anti-slop/references/critique.md`
- Templates: `${CLAUDE_PLUGIN_ROOT}/skills/anti-slop/templates/PRODUCT.md` and `DESIGN.md`
- Scripts: `${CLAUDE_PLUGIN_ROOT}/scripts/detect-stack.mjs`, `slop-lint.mjs`, `shot.mjs`

Read slop-rules.md before step 3.

---

## 1. Read – PRODUCT.md

If `PRODUCT.md` exists, read it and move on.

If not, first look for answers yourself (README, package.json description, existing copy on the screen, landing text). Then ask only what is still missing, as one numbered list, at most 6:

1. Who is this screen for? (one sentence, a real kind of person)
2. What is the one job of this screen?
3. What is the one action you want them to take?
4. Three words for how it should feel (for example: calm, fast, trustworthy).
5. What real material do you have? Logo, photos, real numbers, real customer quotes, brand colour.
6. A site or app you like the look of, and one you do not.

Write `PRODUCT.md` from the template. Put unknowns as `TODO:` lines. Never invent numbers, quotes, logos or customer names.

## 2. Lock – DESIGN.md

If `DESIGN.md` exists: read it, follow it, and only change it when the user asks. If it has no `stack:` line, run the stack picker below and add it.

If not, build one for this project:

**a. Pick the stack.** Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/detect-stack.mjs" .` and show the user the `choices` list as a numbered list, installed ones first and marked "(already in project)". Ask them to pick one. Do not pick for them. If they pick a library that is not installed, ask before installing it (installing is their call).

**b. Propose the system.** From PRODUCT.md (the feeling words, the audience) propose, in a compact block the user can read on a phone:
- Type: one or two named families (a display face and a text face, or one face in two weights), with a type scale (for example 14/16/20/28/40).
- Colour: one accent with its hex and where it is allowed (primary action, focus, key data), a neutral ramp, and semantic colours for success, warning and error. The accent must pass 4.5:1 on its background for text.
- Space: a 4 or 8 px base scale, page max width, section spacing.
- Shape: one radius value, one shadow level (or none), border style.
- Motion: durations and when motion is allowed.
- Components: the list this screen needs, mapped to the chosen stack's components.
- Imagery and icons: one icon set (for example lucide), photo rules, and "no emoji as icons".
- Voice: how copy sounds, with two example lines in that voice.

Avoid the defaults listed in slop-rules.md (purple/indigo accent, Inter everywhere, rounded-2xl plus shadow-xl on everything) unless PRODUCT.md gives a reason.

Ask: "Lock this design system?" Change it until they say yes.

**c. Write it.** Write `DESIGN.md` from the template, then put the tokens into code the way the stack expects (see stacks.md): Tailwind theme or CSS variables, Mantine/Chakra/MUI theme object, RN theme, Flutter ThemeData. Components must read tokens, never raw hex.

## 3. Spot – find the slop

1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/slop-lint.mjs" <src dir>` and save the output to `.anti-slop/lint-before.txt`.
2. If the app can run, take the "before" screenshots (see Screenshots below) with `--label before`.
3. Look at the screen yourself against slop-rules.md: layout tells (3 identical cards, cards in cards, everything centred), copy tells, accessibility.
4. Show the user the top findings, grouped as Look, Copy, Access, at most 10 lines, each with file:line. Ask: "Fix all of these, or pick by number?"

## 4. Build – rebuild the screen

Rules while building:
- Follow DESIGN.md exactly. If something is missing from it, add it to DESIGN.md first, then use it.
- Use the chosen stack's components. No one-off styles when a token exists.
- One clear primary action per screen. Secondary actions look secondary.
- Real copy from PRODUCT.md. Where real content is missing, write a plain `TODO` placeholder the user can see and list it at the end. Never invent testimonials, logos, stats or names.
- Layout from the content, not from a template: vary section structure, use asymmetry where it helps, do not default to hero + 3 cards + testimonials + CTA.
- Icons from the one icon set. No emoji as icons.
- Mobile first: design at 375px, then widen.
- Work one section at a time and keep each change small enough to review.

## 5. Check – real screenshots and critique

1. Make sure the dev server is running (start it in the background if needed, for example `npm run dev`, and read the local URL from its output).
2. Run the after screenshots: `--label after`.
3. Open each PNG with the Read tool and look at it. Also read `report.json`.
4. Score the screen with critique.md. Every item is pass or fail with one line of evidence.
5. Fix every fail that is in scope, then shoot again. At most 2 fix rounds, then report what is left.
6. Run the lint again and save `.anti-slop/lint-after.txt`.

Final report to the user (short):
- Before and after screenshot paths for 375 and desktop.
- Scorecard: passes, fails left.
- Lint score before → after.
- TODOs only they can fill (real photos, numbers, quotes).

---

## Screenshots

Command, run from the project root:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/shot.mjs" --url <local url> --label <before|after> --widths 375,1440 --out .anti-slop/shots --pw-dir "${CLAUDE_PLUGIN_DATA}/playwright"
```

Add `--path /route` for a sub page. It writes full-page PNGs and a `report.json` with contrast, overflow, tap target, emoji, gradient, CTA and 3-card checks.

Playwright is looked for in the project first, then in the plugin's own data folder, so projects stay clean.

- Exit 3 (Playwright missing): ask the user once: "Screenshots need Playwright. Install it into the plugin's own folder (not your project)?" On yes run:
  `npm install --prefix "${CLAUDE_PLUGIN_DATA}/playwright" playwright && npx --prefix "${CLAUDE_PLUGIN_DATA}/playwright" playwright install chromium`
- Exit 4 (browser missing): ask, then run the `playwright install chromium` part only.
- Exit 5 (page did not load): start or fix the dev server, then retry once.

If the user declines, do the Check step from code only and say the screenshots were skipped.

Only ever screenshot the project's own local dev server or a URL the user gave.
