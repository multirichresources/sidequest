// Builds docs/design-preview/styleguide.html from the REAL tokens and CSS (run `npm run build` first):  node scripts/design-preview.mjs
import fs from 'node:fs';
import path from 'node:path';
import { symbolSvg, fullSvg } from '../src/brand/logo-parts.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dist = path.join(root, 'dist'); const out = path.join(root, 'docs', 'design-preview'); const assets = path.join(out, 'assets');
fs.mkdirSync(assets, { recursive: true });
const indexHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const cssHref = indexHtml.match(/href="\.\/assets\/([^"]+\.css)"/)[1];
fs.copyFileSync(path.join(dist, 'assets', cssHref), path.join(assets, 'app.css'));
for (const f of fs.readdirSync(path.join(dist, 'assets')).filter((n) => n.endsWith('.woff2'))) fs.copyFileSync(path.join(dist, 'assets', f), path.join(assets, f));

const vars = fs.readFileSync(path.join(root, 'src/styles/variables.css'), 'utf8');
const tok = (n) => vars.match(new RegExp(`--${n}:\\s*(#[0-9a-fA-F]{6})`))[1];
const lin = (c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const lum = (h) => { const n = parseInt(h.slice(1), 16); return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return ((hi + 0.05) / (lo + 0.05)).toFixed(1); };

const swatches = [['Page background', 'c-bg', 'c-text'], ['Elevated (sidebar, bars)', 'c-bg-elev', 'c-text'], ['Card surface', 'c-surface', 'c-text'], ['Input / nested', 'c-surface-2', 'c-text'], ['Hover / raised', 'c-surface-3', 'c-text'],
  ['Primary (violet) — buttons', 'c-primary', 'c-primary-text'], ['Link on dark', 'c-link', 'c-bg'], ['Gold — brand highlight / next step', 'c-gold', 'c-on-gold'], ['Success', 'c-success', 'c-bg'], ['Danger', 'c-danger', 'c-bg'], ['Info', 'c-info', 'c-bg'], ['Muted text', 'c-muted', 'c-bg'], ['Logo navy', 'c-navy', 'c-text'], ['Focus ring', 'c-focus', 'c-bg']];
const sw = swatches.map(([name, a, b]) => `<div class="sw" style="background:${tok(a)};color:${tok(b)}"><b>${name}</b><span>${tok(a)}</span><span>${ratio(tok(a), tok(b))}:1 vs text</span></div>`).join('');

const html = `<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SIDEQUEST — style guide (generated)</title>
<link rel="stylesheet" href="assets/app.css"><style>body{padding:2rem;max-width:1100px;margin:0 auto}h2.sec{margin:2.5rem 0 1rem;font-size:1.25rem;border-bottom:1px solid var(--c-border);padding-bottom:.5rem}.g{display:grid;gap:1rem}.g3{grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}.sw{border-radius:12px;padding:.9rem 1rem;display:grid;gap:.15rem;border:1px solid var(--c-border);font-size:.85rem}.sw b{font-size:.95rem}.spec{display:grid;gap:.4rem}.logos{display:flex;flex-wrap:wrap;gap:1.25rem;align-items:center}.demo{background:var(--c-surface);border:1px solid var(--c-border);border-radius:16px;padding:1.25rem}</style></head><body>
<p class="eyebrow">Generated from src/styles/variables.css + built CSS · design preview</p><h1>SIDEQUEST style guide</h1>
<h2 class="sec">Logo (approved concept, rebuilt as SVG)</h2><div class="logos">${fullSvg({ variant: 'color', tagline: true }).replace('width="560" height="156"', 'width="420" height="117"')}${symbolSvg({ size: 72 })}${symbolSvg({ size: 40 })}${symbolSvg({ size: 24, tile: true })}<span style="background:#fff;color:#111;padding:.6rem;border-radius:10px;display:inline-block">${symbolSvg({ variant: 'mono', tile: false, size: 56 })}</span></div>
<h2 class="sec">Colour tokens (contrast vs paired text)</h2><div class="g g3">${sw}</div>
<h2 class="sec">Typography — Plus Jakarta Sans (self-hosted, no external requests)</h2><div class="spec demo"><h1 style="margin:0">Heading 1 — 30/26px, 800</h1><h2 style="margin:0">Heading 2 — 18px, 700</h2><h3 style="margin:0">Heading 3 — 16px, 700</h3><p style="margin:0">Body 16px / 1.55. Nama modul kekal English; ayat BM ringkas dan semula jadi.</p><p class="muted" style="margin:0">Muted text — secondary information and hints.</p><p class="eyebrow" style="margin:0">Eyebrow — uppercase labels</p></div>
<h2 class="sec">Buttons</h2><div class="row"><button class="btn btn--primary">Primary</button><button class="btn">Secondary</button><button class="btn btn--accent">Next step (gold)</button><button class="btn btn--danger">Destructive</button><button class="btn" disabled>Disabled</button><button class="btn chip" aria-pressed="true">Chip on</button><button class="btn chip" aria-pressed="false">Chip off</button></div>
<h2 class="sec">Inputs, selection, badges</h2><div class="g g3"><div class="field"><label>Normal field</label><input value="Excel"><div class="field__hint">Hint text</div></div><div class="field"><label>Error state</label><input aria-invalid="true" value=""><div class="field__error" role="alert">Sila isi ruang ini.</div></div>
<fieldset class="seg"><legend>Tahap (segmented)</legend>${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="x" ${n === 4 ? 'checked' : ''}><span>${n}<small>${['Baru', 'Asas', 'Sederhana', 'Mahir', 'Pakar'][n - 1]}</small></span></label>`).join('')}</fieldset></div>
<p><span class="tag">Dipilih</span> <span class="tag tag--muted">Pentadbiran</span> <span class="tag tag--ok">Sudah dinilai</span> <span class="tag tag--accent">Seterusnya</span> <span class="tag tag--warn">Tindakan lewat</span></p>
<h2 class="sec">Alerts, card, accordion, step list</h2><div class="banner"><div>Info — neutral guidance.</div></div><div class="banner banner--error" role="alert"><div>Error — needs attention.</div></div>
<div class="card card--raised"><h2 class="card__title">Card</h2><p class="muted">Layered surface, 1px border, 18px radius.</p></div>
<details class="acc" open><summary>Accordion (progressive disclosure)</summary><div class="acc__body"><p>Secondary detail lives here; required labels never do.</p></div></details>
<ol class="timeline"><li class="done"><span class="node">✓</span><a href="#"><span class="txt"><strong>Skills</strong><span>Senaraikan skill</span></span></a></li><li class="current"><span class="node">2</span><a href="#"><span class="txt"><strong>Ideas</strong><span>Dapatkan idea servis</span></span><span class="tag tag--accent">Seterusnya</span></a></li><li><span class="node">3</span><a href="#"><span class="txt"><strong>Offer</strong><span>Tentukan tawaran</span></span></a></li></ol>
<p class="muted">Rules: one gold next-step button per screen; violet only for actions/selection; no glow/gradient decoration (gradient appears only in the logo, progress bars and the radar); all text pairs ≥ 4.5:1 and UI parts ≥ 3:1 (tested in tests/contrast.test.js).</p></body></html>`;
fs.writeFileSync(path.join(out, 'styleguide.html'), html);
console.log('wrote docs/design-preview/styleguide.html');
