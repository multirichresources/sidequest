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

const c = Object.fromEntries(['text', 'muted', 'bg', 'surface', 'surface-2', 'primary', 'primary-strong', 'primary-text', 'header', 'header-text', 'accent', 'accent-strong', 'accent-text', 'accent-soft', 'border-strong',
  'danger', 'danger-soft', 'danger-text', 'success', 'success-soft', 'info-bg', 'focus'].map((k) => [k, v('c-' + k)]));
const W = '#ffffff';

const TEXT_PAIRS = [
  ['body text on page', c.text, c.bg], ['body text on card', c.text, c.surface], ['body text on tinted surface', c.text, c['surface-2']], ['body text on info banner', c.text, c['info-bg']],
  ['muted/hint text on page', c.muted, c.bg], ['muted/hint text on card', c.muted, c.surface], ['muted text on tinted surface/stat', c.muted, c['surface-2']],
  ['header text on header', c['header-text'], c.header], ['hero/white text on primary', W, c.primary], ['white text on primary hover', W, c['primary-strong']],
  ['outline buttons/links (primary-strong) on card', c['primary-strong'], c.surface], ['primary links on page', c.primary, c.bg], ['outline button hover text on tinted surface', c['primary-strong'], c['surface-2']],
  ['accent CTA text on accent', c['accent-text'], c.accent], ['accent CTA text on accent hover', c['accent-text'], c['accent-strong']],
  ['accent-strong label on card (unverified)', c['accent-strong'], c.surface], ['accent-strong on accent-soft (price, tag)', c['accent-strong'], c['accent-soft']],
  ['danger text/buttons on card', c.danger, c.surface], ['danger text on danger-soft (error banner, tag)', c['danger-text'], c['danger-soft']], ['danger outline hover text on danger-soft', c.danger, c['danger-soft']],
  ['white on danger (toast, confirm)', W, c.danger], ['white on success (toast, done badge)', W, c.success], ['white on dark toast', W, c.text],
  ['ok tag text on success-soft', '#065f46', c['success-soft']], ['muted tag text on tinted surface', c.text, c['surface-2']],
  ['exported portfolio: body', '#14232b', W], ['exported portfolio: subtitle/footer', '#4a5b64', W], ['exported portfolio: sample label', '#b45309', W],
];
const UI_PAIRS = [['input border on white', c['border-strong'], W], ['step-pill border on card', c['border-strong'], c.surface], ['focus ring on card', c.focus, c.surface], ['focus ring on page', c.focus, c.bg],
  ['focus ring (white) on header', W, c.header], ['focus ring (white) on primary hero', W, c.primary], ['progress fill on track', '#fdba74', c['primary-strong']],
  ['done check (success) on card', c.success, c.surface], ['active tab/primary indicator on card', c.primary, c.surface]];

describe('WCAG AA colour contrast', () => {
  it.each(TEXT_PAIRS)('text: %s ≥ 4.5:1', (_, fg, back) => expect(ratio(fg, back)).toBeGreaterThanOrEqual(4.5));
  it.each(UI_PAIRS)('UI component: %s ≥ 3:1', (_, fg, back) => expect(ratio(fg, back)).toBeGreaterThanOrEqual(3));
  it('ratio helper sanity (black/white = 21, same colour = 1)', () => { expect(ratio('#000000', '#ffffff')).toBeCloseTo(21, 0); expect(ratio('#777777', '#777777')).toBe(1); });
});
