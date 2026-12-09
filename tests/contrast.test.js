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

const text = v('c-text'), muted = v('c-muted'), bg = v('c-bg'), surface = v('c-surface'), primary = v('c-primary'), primaryText = v('c-primary-text');
const danger = v('c-danger'), success = v('c-success'), infoBg = v('c-info-bg'), focus = v('c-focus');

const TEXT_PAIRS = [
  ['body text on page', text, bg], ['body text on card', text, surface], ['body text on info banner', text, infoBg],
  ['muted/hint text on page', muted, bg], ['muted/hint text on card', muted, surface], ['muted text on info banner', muted, infoBg], ['muted text on muted tag (#e3e9ec)', text, '#e3e9ec'],
  ['header text on primary', primaryText, primary], ['tagline (95% opacity) on primary', blend(primaryText, primary, 0.95), primary],
  ['primary buttons/links on card', primary, surface], ['primary links on page', primary, bg],
  ['danger text/buttons on card', danger, surface], ['danger text on error banner/tag (#fdecea)', danger, '#fdecea'], ['error banner text (#7a1a12) on #fdecea', '#7a1a12', '#fdecea'],
  ['white on danger (toast, confirm)', '#ffffff', danger], ['white on success (toast)', '#ffffff', success], ['white on dark toast', '#ffffff', text],
  ['exported portfolio: body', '#14232b', '#ffffff'], ['exported portfolio: subtitle/footer', '#4a5b64', '#ffffff'], ['exported portfolio: sample label', '#b45309', '#ffffff'],
];
const UI_PAIRS = [['input border on white', '#6b7c85', '#ffffff'], ['focus ring on card', focus, surface], ['focus ring on page', focus, bg], ['focus ring on primary header', '#ffffff', primary]];

describe('WCAG AA colour contrast', () => {
  it.each(TEXT_PAIRS)('text: %s ≥ 4.5:1', (_, fg, back) => expect(ratio(fg, back)).toBeGreaterThanOrEqual(4.5));
  it.each(UI_PAIRS)('UI component: %s ≥ 3:1', (_, fg, back) => expect(ratio(fg, back)).toBeGreaterThanOrEqual(3));
  it('ratio helper sanity (black/white = 21, same colour = 1)', () => { expect(ratio('#000000', '#ffffff')).toBeCloseTo(21, 0); expect(ratio('#777777', '#777777')).toBe(1); });
});
