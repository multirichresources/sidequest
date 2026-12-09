import { h } from './dom.js';
import { t } from '../i18n/index.js';

// Same links render as a bottom bar on mobile and a sidebar on desktop (CSS only).
export function navigation(items, current) {
  return h('nav', { class: 'nav', 'aria-label': t('nav.main') },
    h('ul', null, items.map((it) => h('li', null,
      h('a', { href: `#/${it.key}`, 'aria-current': it.key === current ? 'page' : null, class: it.ready ? '' : 'nav__soon' },
        h('span', { class: 'nav__label' }, t('nav.' + it.key)), it.ready ? null : h('span', { class: 'sr-only' }, t('nav.soon')))))));
}
