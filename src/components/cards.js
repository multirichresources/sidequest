import { h } from './dom.js';

export const card = (title, ...body) => h('section', { class: 'card' }, title ? h('h2', { class: 'card__title' }, title) : null, ...body);
export const emptyState = (title, text, action) =>
  h('div', { class: 'empty' }, h('h3', null, title), h('p', null, text), action || null);
export const banner = (text, type = 'info') => h('div', { class: `banner banner--${type}`, role: type === 'error' ? 'alert' : 'note' }, text);
