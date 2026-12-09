import { h } from '../components/dom.js';
import { card, emptyState } from '../components/cards.js';
import { notify } from '../components/notifications.js';
import { t } from '../i18n/index.js';

export const noProjectCard = () => card(null, emptyState(t('dash.needProject'), '', h('a', { class: 'btn', href: '#/dashboard' }, t('nav.dashboard'))));

// Persist a module payload and report success/failure to the user.
export function saveModule(store, project, key, value, { rerender, msgKey } = {}) {
  const r = store.setModule(project.id, key, value);
  if (!r.ok) { notify(r.saveError || t('common.saveFailed'), 'error'); return false; }
  if (msgKey) notify(t(msgKey), 'success');
  rerender?.();
  return true;
}
