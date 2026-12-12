#!/usr/bin/env node
// Prints the UI stack choices for a project as JSON, with what is already installed first.
// Usage: node detect-stack.mjs [projectDir]
import fs from 'node:fs';
import path from 'node:path';

const dir = path.resolve(process.argv[2] || process.cwd());

const STACKS = [
  { id: 'shadcn-tailwind', label: 'shadcn/ui + Tailwind', web: true, detect: (d, f) => f.has('components.json') || (d['tailwindcss'] && (d['@radix-ui/react-slot'] || d['class-variance-authority'])) },
  { id: 'tailwind', label: 'Tailwind CSS only', web: true, detect: (d) => !!d['tailwindcss'] },
  { id: 'mantine', label: 'Mantine', web: true, detect: (d) => !!d['@mantine/core'] },
  { id: 'chakra', label: 'Chakra UI', web: true, detect: (d) => !!d['@chakra-ui/react'] },
  { id: 'mui', label: 'MUI (Material UI)', web: true, detect: (d) => !!d['@mui/material'] },
  { id: 'antd', label: 'Ant Design', web: true, detect: (d) => !!d['antd'] },
  { id: 'radix-themes', label: 'Radix Themes', web: true, detect: (d) => !!d['@radix-ui/themes'] },
  { id: 'nuxt-ui', label: 'Nuxt UI (Vue)', web: true, detect: (d) => !!d['@nuxt/ui'] },
  { id: 'vuetify', label: 'Vuetify (Vue)', web: true, detect: (d) => !!d['vuetify'] },
  { id: 'shadcn-svelte', label: 'shadcn-svelte + Tailwind', web: true, detect: (d) => !!d['bits-ui'] },
  { id: 'css-vars', label: 'Plain CSS / CSS Modules with CSS variables', web: true, detect: () => false },
  { id: 'nativewind', label: 'React Native / Expo + NativeWind', web: false, detect: (d) => !!d['nativewind'] },
  { id: 'tamagui', label: 'React Native / Expo + Tamagui', web: false, detect: (d) => !!d['tamagui'] || !!d['@tamagui/core'] },
  { id: 'flutter-m3', label: 'Flutter (Material 3 theme)', web: false, detect: (d, f) => f.has('pubspec.yaml') },
];

let deps = {};
let framework = null;
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
} catch {}
const files = new Set(fs.existsSync(dir) ? fs.readdirSync(dir) : []);
if (deps['next']) framework = 'Next.js';
else if (deps['nuxt']) framework = 'Nuxt';
else if (deps['@sveltejs/kit']) framework = 'SvelteKit';
else if (deps['astro']) framework = 'Astro';
else if (deps['expo'] || deps['react-native']) framework = 'React Native';
else if (deps['vite'] && deps['react']) framework = 'Vite + React';
else if (deps['vite'] && deps['vue']) framework = 'Vite + Vue';
else if (files.has('pubspec.yaml')) framework = 'Flutter';

const mobile = framework === 'React Native' || framework === 'Flutter';
const detected = STACKS.filter((s) => s.detect(deps, files)).map((s) => s.id);
// shadcn implies tailwind; keep only the most specific
if (detected.includes('shadcn-tailwind')) detected.splice(detected.indexOf('tailwind'), detected.includes('tailwind') ? 1 : 0);

const ordered = [
  ...STACKS.filter((s) => detected.includes(s.id)),
  ...STACKS.filter((s) => !detected.includes(s.id) && s.web === !mobile),
  ...STACKS.filter((s) => !detected.includes(s.id) && s.web === mobile),
].map((s) => ({ id: s.id, label: s.label, installed: detected.includes(s.id) }));

let designStack = null;
for (const f of ['DESIGN.md', 'docs/DESIGN.md', '.anti-slop/DESIGN.md']) {
  try {
    const m = fs.readFileSync(path.join(dir, f), 'utf8').match(/^stack:\s*(.+)$/im);
    if (m) { designStack = m[1].trim(); break; }
  } catch {}
}

process.stdout.write(JSON.stringify({ dir, framework, chosenInDesignMd: designStack, choices: ordered }, null, 2) + '\n');
