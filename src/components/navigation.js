import { h } from './dom.js';

// Same links render as a bottom bar on mobile and a sidebar on desktop (CSS only).
export function navigation(items, current) {
  return h('nav', { class: 'nav', 'aria-label': 'Main' },
    h('ul', null, items.map((it) => h('li', null,
      h('a', { href: `#/${it.key}`, 'aria-current': it.key === current ? 'page' : null, class: it.ready ? '' : 'nav__soon' },
        h('span', { class: 'nav__label' }, it.label), it.ready ? null : h('span', { class: 'sr-only' }, ' (coming in a later sprint)'))))));
}
