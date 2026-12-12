#!/usr/bin/env node
// anti-slop UserPromptSubmit hook.
// Suggests the anti-slop design pass when a prompt looks like UI/UX work.
// Rules: offline, fast, silent when it has nothing to say, never blocks a prompt
// (always exits 0, never writes to stderr on purpose).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const done = (out) => {
  if (out) process.stdout.write(JSON.stringify(out));
  process.exit(0);
};
process.on('uncaughtException', () => done());
setTimeout(() => done(), 3000).unref(); // hard stop, well under the hook timeout

// ---- keyword tables (lower-case; matched on word boundaries) ----
const STRONG = [
  'landing page', 'home ?page', 'dashboard', 'ui', 'ux', 'ui/ux', 'ui ux', 'user interface',
  're-?design', 're-?style', 'styling', 'stylesheet', 'css', 'scss', 'tailwind', 'shadcn',
  'design system', 'design tokens?', 'component library', 'hero( section)?', 'nav ?bar', 'side ?bar',
  'footer', 'pricing (page|table|section)', 'onboarding (screen|flow|page)', '(sign ?up|log ?in|checkout|settings|profile) (page|screen)',
  'layout', 'responsive', 'mobile (view|layout|screen)', 'dark mode', 'light mode', 'theme',
  'colou?r (palette|scheme)', 'typography', 'fonts?', 'spacing', 'make it look', 'look (better|nicer|professional|modern|clean)',
  'looks? (bad|ugly|generic|cheap|off|amateur|like ai)', 'ai[- ]slop', 'slop', 'vibe[- ]coded', 'polish', 'figma',
  'mock ?up', 'wireframe', 'front[- ]?end', 'web ?page', 'website', 'portfolio', 'card grid', 'modal', 'animations?',
  'framer motion', 'micro[- ]?interactions?', 'empty state', 'visual hierarchy', 'look and feel', 'aesthetic',
];
const WEAK = [
  'page', 'screen', 'button', 'form', 'cards?', 'table', 'style', 'look', 'view', 'components?', 'design',
  'icons?', 'images?', 'banner', 'menu', 'tabs?', 'header', 'visual', 'section', 'widget', 'chart', 'logo',
];
const NEGATIVE = [
  'api', 'endpoint', 'database', 'sql', 'migration', 'backend', 'back-end', 'server', 'cron', 'deploy',
  'docker', 'unit tests?', 'regex', 'stack trace', 'error:', 'traceback', 'git', 'commit', 'merge',
];
const re = (words) => new RegExp(`(?:^|[^a-z0-9])(?:${words.join('|')})(?=$|[^a-z0-9])`, 'gi');
const STRONG_RE = re(STRONG);
const WEAK_RE = re(WEAK);
const NEG_RE = re(NEGATIVE);
const count = (rx, s) => (s.match(rx) || []).length;

const FRONTEND_DEPS = /^(react|react-dom|next|vue|nuxt|svelte|@sveltejs\/kit|astro|solid-js|@angular\/core|@remix-run\/react|expo|react-native|tailwindcss|@mantine\/core|@chakra-ui\/react|@mui\/material|antd|vite)$/;

function isFrontendProject(dir) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
    if (Object.keys(deps).some((d) => FRONTEND_DEPS.test(d))) return true;
  } catch {}
  for (const f of ['pubspec.yaml', 'tailwind.config.js', 'tailwind.config.ts', 'index.html', 'src/App.tsx', 'src/App.vue', 'app/page.tsx']) {
    if (fs.existsSync(path.join(dir, f))) return true;
  }
  return false;
}

function findDesignMd(dir) {
  for (const f of ['DESIGN.md', 'docs/DESIGN.md', '.anti-slop/DESIGN.md']) {
    const p = path.join(dir, f);
    if (fs.existsSync(p)) return f;
  }
  return null;
}

export function decide(input, opts = {}) {
  const prompt = String(input.prompt || '').trim();
  const lower = prompt.toLowerCase();
  const cwd = input.cwd || process.cwd();
  if (!prompt || lower.startsWith('/')) return null; // slash commands handle themselves
  if (/anti-?slop/.test(lower)) return null; // already asking for it
  if (process.env.ANTI_SLOP_HOOK === 'off') return null;
  if (fs.existsSync(path.join(cwd, '.anti-slop', 'off'))) return null; // per-project opt-out

  const strong = count(STRONG_RE, lower);
  const weak = count(WEAK_RE, lower);
  const neg = count(NEG_RE, lower);
  const frontend = isFrontendProject(cwd);

  let score = strong * 2 + weak;
  if (!strong) score -= neg * 2; // backend words outweigh vague UI words
  const isUi = strong > 0 ? score >= 2 : (weak >= 1 && frontend && score >= 1);
  if (!isUi) return null;

  const design = findDesignMd(cwd);
  if (design) {
    // Project already has a design system: remind Claude to use it, every UI prompt, quietly.
    return {
      hookSpecificOutput: {
        hookEventName: 'UserPromptSubmit',
        additionalContext:
          `anti-slop: this project has a design system at ${design}. Read it before writing UI code and follow it ` +
          `(fonts, one accent colour, spacing, components) plus the anti-slop rules at ` +
          `${opts.pluginRoot || '${CLAUDE_PLUGIN_ROOT}'}/skills/anti-slop/references/slop-rules.md. ` +
          `When the UI change is done, offer /anti-slop:audit in one line.`,
      },
    };
  }

  // No design system yet: suggest the full pass once per session.
  if (opts.stateDir && input.session_id) {
    const flag = path.join(opts.stateDir, String(input.session_id).replace(/[^a-zA-Z0-9_-]/g, '_'));
    if (fs.existsSync(flag)) return null;
    try { fs.mkdirSync(opts.stateDir, { recursive: true }); fs.writeFileSync(flag, String(Date.now())); } catch {}
  }
  return {
    systemMessage: 'anti-slop: this looks like UI work. Run /anti-slop (or say yes) for a full design pass.',
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext:
        'anti-slop plugin: this prompt looks like UI/UX work and the project has no DESIGN.md yet. ' +
        'Before starting, offer in ONE short line: "Want a full anti-slop design pass first (PRODUCT.md, DESIGN.md, stack pick, screenshot check)? Say yes or run /anti-slop." ' +
        'If the user says yes, use the anti-slop skill. If they decline or ignore it, do the task normally and do not offer again this session.',
    },
  };
}

// ---- main ----
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('suggest.mjs')) {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (c) => { raw += c; if (raw.length > 1_000_000) done(); });
  process.stdin.on('end', () => {
    let input = {};
    try { input = JSON.parse(raw || '{}'); } catch { done(); }
    const stateDir = path.join(process.env.CLAUDE_PLUGIN_DATA || os.tmpdir(), 'anti-slop-suggested');
    done(decide(input, { stateDir, pluginRoot: process.env.CLAUDE_PLUGIN_ROOT }));
  });
}
