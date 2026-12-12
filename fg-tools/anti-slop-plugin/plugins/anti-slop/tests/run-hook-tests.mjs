// Runs the suggestion hook against sample prompts, in a frontend and a non-frontend folder,
// through the real stdin/stdout path, and checks it is silent, fast and never blocks.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const hook = path.join(here, '..', 'scripts', 'suggest.mjs');
const cases = JSON.parse(fs.readFileSync(path.join(here, 'hook-cases.json'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'antislop-'));
const fe = path.join(tmp, 'fe'); const be = path.join(tmp, 'be'); const withDesign = path.join(tmp, 'designed');
for (const d of [fe, be, withDesign]) fs.mkdirSync(d);
fs.writeFileSync(path.join(fe, 'package.json'), JSON.stringify({ dependencies: { react: '^19' } }));
fs.writeFileSync(path.join(withDesign, 'package.json'), JSON.stringify({ dependencies: { react: '^19' } }));
fs.writeFileSync(path.join(withDesign, 'DESIGN.md'), 'stack: tailwind\n');
fs.writeFileSync(path.join(be, 'requirements.txt'), 'fastapi\n');

const run = (input, env = {}) => {
  const t = Date.now();
  const r = spawnSync('node', [hook], { input: JSON.stringify(input), env: { ...process.env, CLAUDE_PLUGIN_DATA: path.join(tmp, 'data'), ...env }, encoding: 'utf8' });
  return { code: r.status, out: r.stdout, err: r.stderr, ms: Date.now() - t };
};

let pass = 0, fail = 0, maxMs = 0; let n = 0;
for (const c of cases) {
  const cwd = c.frontend === false ? be : c.frontend ? fe : be;
  const r = run({ prompt: c.prompt, cwd, session_id: `s${n++}` }); // fresh session each case
  maxMs = Math.max(maxMs, r.ms);
  const fired = r.out.trim().length > 0;
  const ok = fired === c.expect && r.code === 0 && !r.err;
  ok ? pass++ : fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${fired ? 'suggest' : 'silent '}  ${r.ms}ms  [${c.frontend === true ? 'fe' : 'be'}] ${c.prompt}`);
}

// once per session when there is no DESIGN.md
const a = run({ prompt: 'build a landing page', cwd: fe, session_id: 'repeat' });
const b = run({ prompt: 'now redesign the footer', cwd: fe, session_id: 'repeat' });
const once = a.out.includes('systemMessage') && b.out === '';
console.log(`${once ? 'PASS' : 'FAIL'}  suggests once per session`); once ? pass++ : fail++;

// project with DESIGN.md gets the reminder each UI prompt, no user-facing message
const d1 = run({ prompt: 'redesign the footer', cwd: withDesign, session_id: 'd' });
const d2 = run({ prompt: 'fix the hero spacing', cwd: withDesign, session_id: 'd' });
const remind = d1.out.includes('DESIGN.md') && d2.out.includes('DESIGN.md') && !d1.out.includes('systemMessage');
console.log(`${remind ? 'PASS' : 'FAIL'}  DESIGN.md projects get a quiet reminder every UI prompt`); remind ? pass++ : fail++;

// opt-outs and bad input
const off = run({ prompt: 'build a landing page', cwd: fe, session_id: 'o' }, { ANTI_SLOP_HOOK: 'off' });
const bad = spawnSync('node', [hook], { input: 'not json', encoding: 'utf8' });
const empty = spawnSync('node', [hook], { input: '', encoding: 'utf8' });
const safe = off.out === '' && bad.status === 0 && bad.stdout === '' && empty.status === 0;
console.log(`${safe ? 'PASS' : 'FAIL'}  opt-out works; bad or empty input exits 0 silently`); safe ? pass++ : fail++;

// output shape
const shape = JSON.parse(a.out);
const shapeOk = shape.hookSpecificOutput?.hookEventName === 'UserPromptSubmit' && typeof shape.hookSpecificOutput.additionalContext === 'string';
console.log(`${shapeOk ? 'PASS' : 'FAIL'}  output is valid UserPromptSubmit JSON`); shapeOk ? pass++ : fail++;

console.log(`\n${pass} passed, ${fail} failed, slowest run ${maxMs}ms`);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(fail ? 1 : 0);
