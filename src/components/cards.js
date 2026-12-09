import { h } from './dom.js';
import { icon } from './icons.js';

export const card = (title, ...body) => h('section', { class: 'card' }, title ? h('h2', { class: 'card__title' }, title) : null, ...body);
export const emptyState = (title, text, action) =>
  h('div', { class: 'empty' }, title ? h('h3', null, title) : null, text ? h('p', null, text) : null, action || null);
export const banner = (text, type = 'info') =>
  h('div', { class: `banner banner--${type}`, role: type === 'error' ? 'alert' : 'note' }, icon(type === 'error' ? 'alert' : 'info', 20), h('div', null, text));

// Collapsible section (native <details>): keeps dense pages scannable without hiding required labels.
export function accordion(title, body, { open = false, iconName = null } = {}) {
  const chev = icon('chevronDown', 20); chev.setAttribute('class', 'icon chev');
  return h('details', { class: 'acc', open }, h('summary', null, iconName ? icon(iconName, 20) : null, h('span', null, title), chev),
    h('div', { class: 'acc__body' }, ...[].concat(body)));
}
