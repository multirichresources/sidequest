import { h } from './dom.js';
import { t } from '../i18n/index.js';

// SIDEQUEST mark: a winding path from a start dot to a flag — "from your skills to your first customer".
const NS = 'http://www.w3.org/2000/svg';
export function logoMark(size = 32) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 32 32'); svg.setAttribute('width', size); svg.setAttribute('height', size); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('class', 'logo-mark');
  const add = (tag, attrs) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); svg.append(el); };
  add('rect', { width: 32, height: 32, rx: 8, fill: '#F97316' });
  add('path', { d: 'M8 24c0-7 14-4 14-12', stroke: '#fff', 'stroke-width': 2.6, 'stroke-linecap': 'round', fill: 'none' });
  add('circle', { cx: 8, cy: 24, r: 2.6, fill: '#fff' });
  add('path', { d: 'M22 12V5l6 2.5-6 2.5', fill: '#fff' });
  return svg;
}
export const logo = () => h('a', { class: 'brand', href: '#/dashboard', 'aria-label': 'SIDEQUEST — Dashboard' }, logoMark(32), h('span', { class: 'brand__name' }, 'SIDEQUEST'));
