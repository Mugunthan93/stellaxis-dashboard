#!/usr/bin/env node
// Static "slop lint": finds the usual AI-look tells in UI source files.
// Usage: node slop-lint.mjs [dir] [--json] [--max N]
// Reads files only. Exit code is always 0; the report says what it found.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const asJson = args.includes('--json');
const maxIdx = args.indexOf('--max');
const MAX_PER_RULE = maxIdx >= 0 ? Number(args[maxIdx + 1]) : 8;
const root = path.resolve(args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--max') || process.cwd());

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', '.svelte-kit', 'out', 'coverage', '.anti-slop', '.turbo', '.vercel', 'ios', 'android', 'vendor']);
const EXTS = new Set(['.tsx', '.jsx', '.ts', '.js', '.vue', '.svelte', '.astro', '.html', '.css', '.scss', '.mdx', '.dart']);

// Each rule: id (matches references/slop-rules.md), severity, regex (per line), message.
const RULES = [
  { id: 'S1', sev: 'high', rx: /\b(?:from|via|to)-(?:purple|violet|indigo|fuchsia)-\d{2,3}\b/, msg: 'Purple/indigo gradient stop (the default "AI look")' },
  { id: 'S1', sev: 'high', rx: /(?:linear|radial)-gradient\([^)]*(?:#(?:6366f1|8b5cf6|a855f7|7c3aed|4f46e5|9333ea|6d28d9|c026d3)|rgb\(\s*(?:99,\s*102,\s*241|139,\s*92,\s*246|168,\s*85,\s*247))/i, msg: 'Purple/indigo CSS gradient' },
  { id: 'S2', sev: 'high', rx: /[\p{Extended_Pictographic}](?![^<]*<\/(?:script|style)>)/u, msg: 'Emoji in UI source (emoji standing in for icons)', skipComments: true },
  { id: 'S3', sev: 'medium', rx: /shadow-\[0_0_|shadow-(?:purple|violet|indigo|fuchsia|blue|cyan|pink)-\d{3}|drop-shadow-\[0_0_|box-shadow:\s*0\s+0\s+\d{2,}px/, msg: 'Glow shadow (glowing buttons/cards)' },
  { id: 'S3', sev: 'medium', rx: /animate-(?:pulse|bounce|ping)\b/, msg: 'Attention animation (pulse/bounce/ping) — usually decoration, not meaning' },
  { id: 'S4', sev: 'medium', rx: /bg-clip-text[^"'`]*text-transparent|text-transparent[^"'`]*bg-clip-text|-webkit-background-clip:\s*text/, msg: 'Gradient text' },
  { id: 'S5', sev: 'low', rx: /backdrop-blur|backdrop-filter:\s*blur/, msg: 'Glass blur effect (fine once, slop when everywhere)', projectMin: 4 },
  { id: 'S6', sev: 'low', rx: /\bgrid-cols-3\b|md:grid-cols-3|lg:grid-cols-3|repeat\(3,\s*1fr\)/, msg: '3-column grid — check it is not the generic 3 feature cards' },
  { id: 'C1', sev: 'high', rx: /\b(?:revolutioni[sz]e|unlock(?:ing)? the (?:power|potential)|seamless(?:ly)?|elevate your|supercharge|game[- ]?chang(?:er|ing)|cutting[- ]edge|next[- ]level|harness the power|effortless(?:ly)?|empower(?:ing|s)? (?:you|your|teams|businesses)|in today'?s fast[- ]paced|transform (?:the way|your)|unleash|world[- ]class|best[- ]in[- ]class|all[- ]in[- ]one (?:platform|solution)|take (?:it|your \w+) to the next level|reimagine|state[- ]of[- ]the[- ]art)\b/i, msg: 'Copy that says nothing (stock AI phrase)' },
  { id: 'C2', sev: 'high', rx: /\blorem ipsum\b|\b(?:john|jane) (?:doe|smith)\b|\bacme(?: inc| corp)?\b|your company|company name|placeholder text/i, msg: 'Placeholder or made-up name' },
  { id: 'C3', sev: 'medium', rx: /\b\d{1,3}(?:,\d{3})+\+?\s+(?:happy |satisfied |active )?(?:users|customers|teams|companies|businesses|creators|developers)\b|\b10x\b|\b99\.9+%|\b\d+k\+\s+(?:users|customers)/i, msg: 'Big number — confirm it is real, or remove it' },
  { id: 'C4', sev: 'medium', rx: /["'`>]\s*(?:get started|learn more|start (?:your )?free trial|try it)(?:\s+(?:now|today|free|for free))?[^<"'`\w]{0,4}[<"'`]/i, msg: 'Generic CTA label', projectMin: 3 },
  { id: 'A1', sev: 'medium', rx: /\btext-(?:gray|slate|zinc|neutral|stone)-(?:300|400)\b/, msg: 'Light gray text — likely fails contrast on white' },
  { id: 'A2', sev: 'medium', rx: /<img(?![^>]*\balt=)[^>]*>/i, msg: 'Image without alt text' },
  { id: 'A3', sev: 'low', rx: /\btext-(?:\[(?:[0-9]|1[01])px\]|xs)\b/, msg: 'Very small text (check it is not body copy)', projectMin: 6 },
  { id: 'L1', sev: 'low', rx: /\brounded-(?:3xl|\[2rem\]|\[32px\])\b/, msg: 'Extra-large radius (bubbly default look)' },
  { id: 'L2', sev: 'low', rx: /\bshadow-(?:2xl|xl)\b/, msg: 'Heavy shadow', projectMin: 4 },
];

const NEUTRALS = new Set(['gray', 'slate', 'zinc', 'neutral', 'stone', 'white', 'black', 'transparent', 'current', 'inherit']);
const TW_COLOR = /\b(?:bg|text|border|ring|from|via|to|fill|stroke|outline|decoration|accent)-([a-z]+)-\d{2,3}\b/g;
const HEX = /#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi;
const FONT_FAMILY = /font-family:\s*([^;}{]+)|fontFamily:\s*\{([^}]*)\}|--font-[a-z-]+:\s*([^;]+)/gi;

function walk(dir, out = []) {
  let entries = [];
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    if (e.name.startsWith('.') && e.name !== '.storybook') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(p, out); }
    else if (EXTS.has(path.extname(e.name)) && !/\.(?:test|spec|d)\.[jt]sx?$/.test(e.name) && !/(?:config|\.min)\.[jt]s$/.test(e.name)) out.push(p);
  }
  return out;
}

const files = walk(root);
const hits = {}; // ruleId+msg -> [{file,line,text}]
const colorFamilies = new Map();
const hexes = new Set();
const fonts = new Set();

for (const f of files) {
  let text;
  try { text = fs.readFileSync(f, 'utf8'); } catch { continue; }
  if (text.length > 500_000) continue;
  const rel = path.relative(root, f);
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const trimmed = line.trim();
    const isComment = /^(?:\/\/|\/\*|\*|<!--|#)/.test(trimmed);
    for (const r of RULES) {
      if (r.skipComments && isComment) continue;
      if (r.rx.test(line)) {
        const key = `${r.id}|${r.msg}`;
        (hits[key] ||= []).push({ file: rel, line: i + 1, text: trimmed.slice(0, 140) });
      }
    }
    for (const m of line.matchAll(TW_COLOR)) if (!NEUTRALS.has(m[1])) colorFamilies.set(m[1], (colorFamilies.get(m[1]) || 0) + 1);
    if (/\.(?:css|scss)$/.test(f) || /style|color|theme/i.test(line)) for (const m of line.matchAll(HEX)) hexes.add(m[0].toLowerCase());
  });
  for (const m of text.matchAll(FONT_FAMILY)) {
    const v = (m[1] || m[2] || m[3] || '').split(',')[0].replace(/['"\[\]]/g, '').replace(/^[a-z]+:\s*/i, '').trim();
    if (v && !/^var\(|^inherit$|^sans-serif$|^serif$|^monospace$|^system-ui$/i.test(v)) fonts.add(v);
  }
}

const findings = [];
for (const [key, list] of Object.entries(hits)) {
  const [id, msg] = key.split('|');
  const rule = RULES.find((r) => r.id === id && r.msg === msg);
  if (rule.projectMin && list.length < rule.projectMin) continue;
  findings.push({ id, severity: rule.sev, message: msg, count: list.length, examples: list.slice(0, MAX_PER_RULE) });
}
const accents = [...colorFamilies.entries()].sort((a, b) => b[1] - a[1]);
if (accents.length > 2) findings.push({ id: 'S7', severity: 'high', message: `${accents.length} colour families used as accents (${accents.map(([c, n]) => `${c}×${n}`).join(', ')}). Pick one accent.`, count: accents.length, examples: [] });
if (hexes.size > 10) findings.push({ id: 'S8', severity: 'medium', message: `${hexes.size} different hex colours in styles. Move them into tokens.`, count: hexes.size, examples: [] });
if (fonts.size > 2) findings.push({ id: 'T1', severity: 'medium', message: `${fonts.size} font families (${[...fonts].join(', ')}). Use one or two.`, count: fonts.size, examples: [] });

const order = { high: 0, medium: 1, low: 2 };
findings.sort((a, b) => order[a.severity] - order[b.severity] || b.count - a.count);
const score = findings.reduce((s, f) => s + (f.severity === 'high' ? 3 : f.severity === 'medium' ? 2 : 1), 0);
const report = { root, filesScanned: files.length, slopScore: score, findings };

if (asJson) {
  process.stdout.write(JSON.stringify(report, null, 2) + '\n');
} else {
  console.log(`anti-slop lint: ${files.length} files, slop score ${score} (0 is clean)`);
  if (!findings.length) console.log('No tells found.');
  for (const f of findings) {
    console.log(`\n[${f.severity.toUpperCase()}] ${f.id} ${f.message} (${f.count})`);
    for (const e of f.examples) console.log(`  ${e.file}:${e.line}  ${e.text}`);
  }
}
