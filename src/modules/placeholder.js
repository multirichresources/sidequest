import { h } from '../components/dom.js';
import { card, emptyState } from '../components/cards.js';

export function placeholderModule(title, sprint, description) {
  return {
    render: () => h('div', null, h('h1', null, title),
      card(null, emptyState(`${title} — planned for ${sprint}`, description))),
  };
}
