// The slop lint must flag the example "before" page and pass the "after" page.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const lint = path.join(here, '..', 'scripts', 'slop-lint.mjs');
const ex = path.join(here, '..', '..', '..', 'example', 'billbuddy');
const score = (d) => JSON.parse(spawnSync('node', [lint, path.join(ex, d), '--json'], { encoding: 'utf8' }).stdout).slopScore;
const before = score('before'), after = score('after');
const ok = before >= 20 && after === 0;
console.log(`${ok ? 'PASS' : 'FAIL'}  slop score before ${before}, after ${after}`);
process.exit(ok ? 0 : 1);
