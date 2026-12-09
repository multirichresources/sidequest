// Browser test runner:  npm run e2e   (builds, serves dist/, runs every flow in Chromium).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, serveDist } from './lib.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
if (!fs.existsSync(path.join(dist, 'index.html'))) { console.error('dist/ missing — run `npm run build` first (or use `npm run e2e`).'); process.exit(2); }

const only = process.argv[2]; // optional: run a single flow, e.g. `node e2e/run.mjs a11y`
const flows = ['skills-matcher', 'service', 'customer', 'navigation', 'a11y', 'resilience', 'subpath'].filter((f) => !only || f === only);
const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sidequest-e2e-'));
let passed = 0; const failed = [];

for (const name of flows) {
  const prefix = name === 'subpath' ? '/sidequest/' : '/';
  const { server, url } = await serveDist(dist, prefix);
  console.log(`\n== ${name}  (${url})`);
  const ok = (label, cond) => { if (cond) { passed++; console.log('  PASS', label); } else { failed.push(`${name}: ${label}`); console.log('  FAIL', label); } };
  try { await (await import(`./flows/${name}.mjs`)).default({ browser, url, base: url + '#/', ok, tmp, dist, serveDist }); }
  catch (e) { failed.push(`${name}: crashed — ${e.message.split('\n').slice(0, 3).join(' ')}`); console.log('  CRASH', e.message.split('\n').slice(0, 3).join(' ')); }
  server.close();
}
await browser.close();
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${passed} passed, ${failed.length} failed`);
if (failed.length) { console.log(failed.map((f) => ' - ' + f).join('\n')); process.exit(1); }
