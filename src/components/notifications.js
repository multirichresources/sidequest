import { h } from './dom.js';

let host;
export function notify(message, type = 'info', ms = 4000) {
  if (!host) {
    host = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
    document.body.append(host);
  }
  const t = h('div', { class: `toast toast--${type}` }, message);
  host.append(t);
  setTimeout(() => t.remove(), ms);
  return t;
}
