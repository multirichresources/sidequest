import { h } from './dom.js';
import { symbolParts, BRAND } from '../brand/logo-parts.js';

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;
function build(node) {
  const el = document.createElementNS(NS, node.tag);
  for (const [k, v] of Object.entries(node.attrs)) el.setAttribute(k, v);
  for (const c of node.children ?? []) el.append(build(c));
  return el;
}

// Symbol on a navy tile (header, mobile nav). Decorative — the visible wordmark/link text names it.
export function logoMark(size = 36, { tile = true } = {}) {
  const id = `sq${uid++}`; const p = symbolParts('color', id);
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ viewBox: '0 0 100 100', width: size, height: size, 'aria-hidden': 'true', focusable: 'false', class: 'logo-mark' })) svg.setAttribute(k, v);
  const defs = document.createElementNS(NS, 'defs'); p.defs.forEach((d) => defs.append(build(d))); svg.append(defs);
  if (tile) svg.append(build({ tag: 'rect', attrs: { width: 100, height: 100, rx: 22, fill: BRAND.navy } }));
  if (tile) { const g = document.createElementNS(NS, 'g'); g.setAttribute('transform', 'translate(14 14) scale(.72)'); p.shapes.forEach((s) => g.append(build(s))); svg.append(g); }
  else p.shapes.forEach((s) => svg.append(build(s)));
  return svg;
}

// Full logo: symbol + wordmark (SIDE white, QUEST gold). Text is real HTML so it stays crisp and selectable.
export const logo = ({ href = '#/dashboard' } = {}) => h('a', { class: 'brand', href, 'aria-label': 'SIDEQUEST — Dashboard' },
  logoMark(36), h('span', { class: 'brand__name', 'aria-hidden': 'true' }, h('span', { class: 'brand__side' }, 'SIDE'), h('span', { class: 'brand__quest' }, 'QUEST')));
