import { h } from '../components/dom.js';
import { card, emptyState } from '../components/cards.js';
import { notify } from '../components/notifications.js';
import { t } from '../i18n/index.js';
import { buildDrafts } from '../engines/quick-draft.js';

export const noProjectCard = () => card(null, emptyState(t('dash.needProject'), '', h('a', { class: 'btn', href: '#/dashboard' }, t('nav.dashboard'))));

// Persist a module payload and report success/failure to the user.
export function saveModule(store, project, key, value, { rerender, msgKey } = {}) {
  const r = store.setModule(project.id, key, value);
  if (!r.ok) { notify(t('common.saveFailed'), 'error'); return false; }
  if (msgKey) notify(t(msgKey), 'success');
  rerender?.();
  return true;
}

// Apply the quick drafts to the project (only empty parts), tell the user what happened, and go to the Offer Builder.
export function applyQuickDrafts(store, project, { profileName, ideaTitle }) {
  const r = buildDrafts(project, { profileName, ideaTitle });
  if (!r.ok) { notify(t('draft.needIdea'), 'error'); return r; }
  let failed = false;
  for (const key of r.drafted) if (!store.setModule(project.id, key, r[key]).ok) failed = true;
  if (failed) notify(t('common.saveFailed'), 'error');
  else if (r.drafted.length) notify(t('draft.done', { items: r.drafted.map((k) => t('nav.' + k)).join(', ') }), 'success');
  else notify(t('draft.nothing'), 'info');
  location.hash = '#/offer';
  return r;
}
