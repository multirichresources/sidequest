// "Scanning…" moment before a result: a radar sweep + the user's own items flashing by for ~2.4s, then the result pops in.
// Pure presentation: the result is already computed; nothing is fetched or guessed. Reduced motion → near-instant, no sweep.
import { h } from './dom.js';
import { t } from '../i18n/index.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); kids.forEach((k) => e.append(k)); return e; };

export function scanReveal(result, { items = [], phrases = [], duration = 2400, onDone } = {}) {
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const total = reduce ? 300 : duration;
  const host = h('div', { class: 'scan-host' });
  const radar = s('svg', { viewBox: '0 0 120 120', class: 'scan__radar', 'aria-hidden': 'true' },
    ...[54, 38, 22].map((r) => s('circle', { cx: 60, cy: 60, r, class: 'scan__ring' })),
    s('line', { x1: 60, y1: 6, x2: 60, y2: 114, class: 'scan__ring' }), s('line', { x1: 6, y1: 60, x2: 114, y2: 60, class: 'scan__ring' }),
    s('g', { class: 'scan__sweep' }, s('path', { d: 'M60 60 L60 6 A54 54 0 0 1 106.8 33 Z', class: 'scan__beam' }), s('line', { x1: 60, y1: 60, x2: 60, y2: 6, class: 'scan__arm' })),
    ...[[84, 30], [34, 44], [76, 86], [42, 80]].map(([cx, cy], i) => s('circle', { cx, cy, r: 3, class: 'scan__blip', style: `animation-delay:${0.3 + i * 0.45}s` })));
  const item = h('p', { class: 'scan__item', 'aria-hidden': 'true' }, items[0] ?? '');
  const phrase = h('p', { class: 'scan__phrase' }, phrases[0] ?? t('scan.working'));
  const bar = h('span', { class: 'scan__fill', style: `animation-duration:${total}ms` });
  const panel = h('div', { class: 'card scan', role: 'status', 'aria-live': 'polite' }, radar, phrase, item, h('span', { class: 'scan__bar', 'aria-hidden': 'true' }, bar),
    h('button', { type: 'button', class: 'btn btn--ghost scan__skip', onClick: () => finish() }, t('scan.skip')));
  host.append(panel);
  const timers = [];
  if (!reduce) {
    items.forEach((x, i) => timers.push(setTimeout(() => { item.textContent = x; }, (i * total * 0.8) / Math.max(1, items.length))));
    phrases.forEach((x, i) => timers.push(setTimeout(() => { phrase.textContent = x; }, (i * total) / Math.max(1, phrases.length))));
  }
  let done = false;
  function finish() {
    if (done) return; done = true; timers.forEach(clearTimeout);
    host.replaceChildren(h('div', { class: reduce ? '' : 'scan-pop' }, ...[].concat(result)));
    const head = host.querySelector('h2'); if (head && host.isConnected) { head.setAttribute('tabindex', '-1'); head.focus({ preventScroll: false }); }
    onDone?.();
  }
  timers.push(setTimeout(finish, total));
  return host;
}
