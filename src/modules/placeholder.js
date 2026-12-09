import { h } from '../components/dom.js';
import { card, emptyState } from '../components/cards.js';
import { t } from '../i18n/index.js';

export function placeholderModule(navKey, sprint, descKey) {
  return { render: () => h('div', null, h('h1', null, t('nav.' + navKey)), card(null, emptyState(t('soon.title', { module: t('nav.' + navKey), sprint }), t(descKey)))) };
}
