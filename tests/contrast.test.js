import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// WCAG 2.x contrast of the colour pairs actually used in the CSS. Text needs 4.5:1 (AA);
// UI component borders/focus indicators need 3:1 (1.4.11).
const css = readFileSync('src/styles/variables.css', 'utf8') /* vitest runs from the repo root */;
const v = (name) => css.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))[1];

const lin = (c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
export const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const blend = (fg, bg, alpha) => { const f = parseInt(fg.slice(1), 16), b = parseInt(bg.slice(1), 16); const ch = (s) => Math.round(alpha * ((f >> s) & 255) + (1 - alpha) * ((b >> s) & 255)); return '#' + [16, 8, 0].map((s) => ch(s).toString(16).padStart(2, '0')).join(''); };

const c = Object.fromEntries(['bg', 'bg-elev', 'surface', 'surface-2', 'surface-3', 'border-strong', 'text', 'muted', 'primary', 'primary-strong', 'primary-text', 'link', 'primary-soft', 'primary-soft-text',
  'gold', 'gold-strong', 'on-gold', 'gold-soft', 'gold-soft-text', 'success', 'success-soft', 'success-solid', 'danger', 'danger-soft', 'danger-solid', 'info', 'info-bg', 'focus', 'navy'].map((k) => [k, v('c-' + k)]));
const W = '#ffffff';
const SURFACES = ['bg', 'bg-elev', 'surface', 'surface-2', 'surface-3'];

const TEXT_PAIRS = [
  ...SURFACES.flatMap((k) => [[`body text on ${k}`, c.text, c[k]], [`muted text on ${k}`, c.muted, c[k]], [`link (violet-300) on ${k}`, c.link, c[k]]]),
  ['white on primary (buttons)', c['primary-text'], c.primary], ['white on primary hover', W, c['primary-strong']],
  ['dark text on gold (next-step CTA)', c['on-gold'], c.gold], ['dark text on gold hover', c['on-gold'], c['gold-strong']],
  ['violet tag text on violet tint', c['primary-soft-text'], c['primary-soft']], ['gold tag/label text on gold tint', c['gold-soft-text'], c['gold-soft']], ['gold label on card', c['gold-soft-text'], c.surface],
  ['success text on card', c.success, c.surface], ['success text on success tint', c.success, c['success-soft']], ['white on success-solid (done node, toast)', W, c['success-solid']],
  ['danger text on card', c.danger, c.surface], ['danger text on danger tint', '#fca5a5', c['danger-soft']], ['white on danger-solid (confirm, toast)', W, c['danger-solid']], ['danger text on danger tint (banner uses body text)', c.text, c['danger-soft']],
  ['body text on info banner', c.text, c['info-bg']], ['tag text on muted tag', c.text, c['surface-3']],
  ['QUEST gold wordmark on header surface', c.gold, c['bg-elev']], ['SIDE white wordmark on header surface', W, c['bg-elev']],
  ['exported portfolio: body', '#14232b', W], ['exported portfolio: subtitle/footer', '#4a5b64', W], ['exported portfolio: sample label', '#b45309', W],
];
const UI_PAIRS = [['input border on input background', c['border-strong'], c['surface-2']], ['input border on card', c['border-strong'], c.surface], ['step-pill border on card', c['border-strong'], c.surface],
  ['focus ring on page', c.focus, c.bg], ['focus ring on card', c.focus, c.surface], ['focus ring on raised surface', c.focus, c['surface-3']],
  ['active tab/violet indicator on elevated surface', '#8b5cf6', c['bg-elev']], ['done check on card', c.success, c.surface], ['radar outline on card', '#8b5cf6', c.surface],
  ['gold dot on card', c.gold, c.surface], ['logo gold arrow on navy', c.gold, c.navy], ['logo violet on navy', '#9d5cff', c.navy], ['logo blue on navy', '#38a3ff', c.navy]];

describe('WCAG AA colour contrast', () => {
  it.each(TEXT_PAIRS)('text: %s ≥ 4.5:1', (_, fg, back) => expect(ratio(fg, back)).toBeGreaterThanOrEqual(4.5));
  it.each(UI_PAIRS)('UI component: %s ≥ 3:1', (_, fg, back) => expect(ratio(fg, back)).toBeGreaterThanOrEqual(3));
  it('ratio helper sanity (black/white = 21, same colour = 1)', () => { expect(ratio('#000000', '#ffffff')).toBeCloseTo(21, 0); expect(ratio('#777777', '#777777')).toBe(1); });
});
