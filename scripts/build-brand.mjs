// Regenerates the static brand files in public/brand from src/brand/logo-parts.js:  node scripts/build-brand.mjs
import fs from 'node:fs';
import { symbolSvg, fullSvg } from '../src/brand/logo-parts.js';

const out = new URL('../public/brand/', import.meta.url);
fs.mkdirSync(out, { recursive: true });
const files = {
  'logo-full.svg': fullSvg({ variant: 'color' }),            // symbol + wordmark on navy
  'logo-full-tagline.svg': fullSvg({ variant: 'color', tagline: true }), // large uses only (not favicon / narrow spaces)
  'logo-symbol.svg': symbolSvg({ variant: 'color', tile: true }),
  'logo-symbol-transparent.svg': symbolSvg({ variant: 'color', tile: false }),
  'logo-mono.svg': symbolSvg({ variant: 'mono', tile: false }), // single colour (uses currentColor)
  'logo-full-mono.svg': fullSvg({ variant: 'mono' }),
  'favicon.svg': symbolSvg({ variant: 'color', tile: true, size: 32 }),
};
for (const [name, svg] of Object.entries(files)) fs.writeFileSync(new URL(name, out), svg + '\n');
console.log('wrote', Object.keys(files).join(', '));
