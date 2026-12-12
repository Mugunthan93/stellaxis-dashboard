#!/usr/bin/env node
// Real screenshots + in-page checks with Playwright.
// Usage:
//   node shot.mjs --url http://localhost:5173 [--out .anti-slop/shots] [--label after]
//                 [--widths 375,1440] [--pw-dir <dir with node_modules/playwright>] [--path /pricing]
// Looks for Playwright in the project first, then in --pw-dir (the plugin's data folder).
// Writes <out>/<label>/<width>.png (full page) and <out>/<label>/report.json.
// Exit codes: 0 ok, 3 Playwright missing, 4 browser missing, 5 page did not load.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf(`--${name}`); return i >= 0 ? argv[i + 1] : def; };
const url = opt('url');
const out = path.resolve(opt('out', '.anti-slop/shots'));
const label = opt('label', new Date().toISOString().replace(/[:.]/g, '-'));
const widths = opt('widths', '375,1440').split(',').map(Number).filter(Boolean);
const pwDir = opt('pw-dir', process.env.ANTI_SLOP_PW_DIR || '');
const subPath = opt('path', '');
if (!url) { console.error('Usage: node shot.mjs --url http://localhost:5173 [--label before|after]'); process.exit(2); }

async function loadPlaywright() {
  const tries = [process.cwd(), pwDir].filter(Boolean);
  for (const base of tries) {
    try {
      const req = createRequire(path.join(path.resolve(base), 'noop.js'));
      const p = req.resolve('playwright');
      return await import(pathToFileURL(p).href);
    } catch {}
  }
  return null;
}

const pw = await loadPlaywright();
if (!pw) {
  console.log(JSON.stringify({ ok: false, code: 'PLAYWRIGHT_MISSING', message: 'Playwright is not installed in this project or in the plugin data folder. Ask the user before installing it.' }));
  process.exit(3);
}
const chromium = pw.chromium || pw.default?.chromium;

let browser;
try {
  browser = await chromium.launch({ headless: true });
} catch (e) {
  console.log(JSON.stringify({ ok: false, code: 'BROWSER_MISSING', message: `Chromium did not start: ${String(e.message).split('\n')[0]}. Ask the user before running "npx playwright install chromium".` }));
  process.exit(4);
}

// Runs inside the page. Returns objective checks; the skill does the judging.
function pageChecks(viewportWidth) {
  const EMOJI = /[\p{Extended_Pictographic}]/u;
  const parse = (c) => { const m = c && c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r, g, b, a }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const hue = ({ r, g, b }) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return { h: 0, s: 0 }; let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; const l = (mx + mn) / 2; return { h, s: d / (1 - Math.abs(2 * l - 1)) }; };
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const bgOf = (el) => {
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.backgroundImage && s.backgroundImage !== 'none') return { image: true };
      const c = parse(s.backgroundColor); if (c && c.a > 0.9) return c;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  const all = [...document.querySelectorAll('body *')].filter(visible);
  const textEls = all.filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1));

  const lowContrast = []; let contrastUnknown = 0; const fonts = new Set(); let smallText = 0;
  for (const el of textEls) {
    const s = getComputedStyle(el); const fg = parse(s.color); const bg = bgOf(el);
    fonts.add(s.fontFamily.split(',')[0].replace(/["']/g, '').trim());
    const size = parseFloat(s.fontSize); const bold = Number(s.fontWeight) >= 700;
    if (size < 12) smallText++;
    if (!fg) continue;
    if (bg.image) { contrastUnknown++; continue; }
    const r = ratio(fg, bg); const need = size >= 24 || (bold && size >= 18.66) ? 3 : 4.5;
    if (r < need) lowContrast.push({ text: el.textContent.trim().slice(0, 60), ratio: Math.round(r * 100) / 100, need });
  }

  const purpleGradients = []; const accentHues = new Map();
  for (const el of all) {
    const s = getComputedStyle(el);
    if (s.backgroundImage.includes('gradient')) {
      const cols = [...s.backgroundImage.matchAll(/rgba?\([^)]+\)/g)].map((m) => parse(m[0])).filter(Boolean);
      if (cols.some((c) => { const { h, s: sat } = hue(c); return sat > 0.35 && h >= 235 && h <= 300; })) purpleGradients.push((el.className?.toString?.() || el.tagName).slice(0, 80));
    }
    if (el.matches('a, button, [role=button], input[type=submit]')) {
      for (const c of [parse(s.backgroundColor), parse(s.color)]) {
        if (!c || c.a < 0.5) continue; const { h, s: sat } = hue(c); if (sat < 0.35) continue;
        const bucket = Math.round(h / 30) * 30 % 360; accentHues.set(bucket, (accentHues.get(bucket) || 0) + 1);
      }
    }
  }

  const emojiIcons = textEls.filter((el) => EMOJI.test(el.textContent) && el.textContent.trim().length <= 40).slice(0, 10).map((el) => el.textContent.trim());
  const imgsNoAlt = [...document.images].filter((i) => !i.hasAttribute('alt')).length;
  const tapTargetsSmall = viewportWidth <= 480 ? all.filter((el) => el.matches('a, button, [role=button], input, select')).filter((el) => { const r = el.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).slice(0, 15).map((el) => (el.textContent || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 40)) : [];
  const fold = window.innerHeight;
  const ctasAboveFold = all.filter((el) => el.matches('a, button')).filter((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); const bg = parse(s.backgroundColor); return r.top < fold && bg && bg.a > 0.5 && hue(bg).s > 0.3; }).map((el) => el.textContent.trim().slice(0, 40));

  // Generic 3-card grid: a container with exactly 3 similar-sized children side by side, each with a heading.
  const threeCardGrids = viewportWidth >= 1000 ? all.filter((el) => {
    const kids = [...el.children].filter(visible); if (kids.length !== 3) return false;
    const rs = kids.map((k) => k.getBoundingClientRect()); const sameRow = rs.every((r) => Math.abs(r.top - rs[0].top) < 4);
    const sameW = rs.every((r) => Math.abs(r.width - rs[0].width) < 8);
    return sameRow && sameW && rs[0].width > 180 && kids.every((k) => k.querySelector('h2,h3,h4'));
  }).length : 0;

  const bodyText = document.body.innerText;
  const slopPhrases = (bodyText.match(/\b(revolutioni[sz]e|seamless(ly)?|unlock the (power|potential)|supercharge|game[- ]chang\w*|cutting[- ]edge|next[- ]level|effortless(ly)?|elevate your|world[- ]class|lorem ipsum|john doe|jane doe)\b/gi) || []);

  return {
    viewportWidth,
    horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    pageHeight: document.documentElement.scrollHeight,
    fonts: [...fonts], smallTextCount: smallText,
    lowContrast: lowContrast.slice(0, 15), lowContrastCount: lowContrast.length, contrastUnknown,
    purpleGradients: purpleGradients.slice(0, 5), accentHueBuckets: Object.fromEntries(accentHues),
    emojiIcons, imgsNoAlt, tapTargetsSmall, ctasAboveFold, threeCardGrids, slopPhrases: [...new Set(slopPhrases.map((s) => s.toLowerCase()))],
  };
}

const dir = path.join(out, label);
fs.mkdirSync(dir, { recursive: true });
const report = { ok: true, url: url + subPath, label, at: new Date().toISOString(), shots: [], checks: {} };
try {
  for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w <= 480 ? 812 : 900 }, deviceScaleFactor: w <= 480 ? 2 : 1, isMobile: w <= 480, hasTouch: w <= 480 });
    const page = await ctx.newPage();
    try {
      await page.goto(url + subPath, { waitUntil: 'networkidle', timeout: 30000 });
    } catch (e) {
      console.log(JSON.stringify({ ok: false, code: 'PAGE_NOT_LOADED', message: `Could not load ${url + subPath}: ${String(e.message).split('\n')[0]}. Is the dev server running?` }));
      await browser.close(); process.exit(5);
    }
    await page.waitForTimeout(500);
    const file = path.join(dir, `${w}.png`);
    await page.screenshot({ path: file, fullPage: true });
    report.shots.push(file);
    report.checks[w] = await page.evaluate(pageChecks, w);
    await ctx.close();
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(dir, 'report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ ok: true, dir, shots: report.shots, summary: Object.fromEntries(Object.entries(report.checks).map(([w, c]) => [w, { overflow: c.horizontalOverflow, lowContrast: c.lowContrastCount, purpleGradients: c.purpleGradients.length, emojiIcons: c.emojiIcons.length, smallTapTargets: c.tapTargetsSmall.length, ctasAboveFold: c.ctasAboveFold.length, threeCardGrids: c.threeCardGrids, fonts: c.fonts.length, slopPhrases: c.slopPhrases.length }])) }, null, 2));
