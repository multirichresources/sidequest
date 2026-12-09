import { h } from '../../components/dom.js';
import { card, emptyState, banner } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { t } from '../../i18n/index.js';
import { uid } from '../../core/id.js';
import { validateLead } from '../../core/validation.js';
import { LEAD_STATUSES, applyStatus, isOverdue, sortLeads, summarize, todayStr } from '../../engines/leads.js';
import { noProjectCard, saveModule } from '../shared.js';

let filter = 'all'; // UI-only filter state

export function clientTrackerModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const root = h('div', null, h('h1', null, t('tracker.title')));
      if (!project) return (root.append(noProjectCard()), root);
      const leads = project.leads ?? [];
      const saveLeads = (next, msgKey) => saveModule(store, project, 'leads', next, { rerender, msgKey });
      root.append(h('p', { class: 'lead' }, t('tracker.intro')));

      const sum = summarize(leads);
      if (leads.length) {
        root.append(h('p', { role: 'status' }, t('tracker.summary', { open: sum.open, won: sum.byStatus.won, lost: sum.byStatus.lost, total: sum.total })));
        const chip = (key, label, n) => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': filter === key ? 'true' : 'false', onClick: () => { filter = key; rerender(); } }, `${label} (${n})`);
        root.append(h('div', { class: 'row', role: 'group', 'aria-label': t('tracker.filter') }, chip('all', t('tracker.all'), sum.total), LEAD_STATUSES.map((s) => chip(s, t('status.' + s), sum.byStatus[s]))));
      }

      const holder = h('div');
      const leadForm = (existing) => {
        const v = existing ?? { name: '', contact: '', channel: '', status: 'new', notes: '', nextAction: '', nextActionDate: '' };
        const f = {
          name: field({ label: t('tracker.name'), name: 'name', value: v.name, required: true }),
          contact: field({ label: t('tracker.contact'), name: 'contact', value: v.contact, hint: t('tracker.contactHint') }),
          channel: field({ label: t('tracker.channel'), name: 'channel', value: v.channel }),
          status: field({ label: t('tracker.status'), name: 'status', value: v.status, required: true, options: LEAD_STATUSES.map((s) => ({ value: s, label: t('status.' + s) })) }),
          nextAction: field({ label: t('tracker.nextAction'), name: 'nextAction', value: v.nextAction }),
          nextActionDate: field({ label: t('tracker.nextDate'), name: 'nextActionDate', type: 'date', value: v.nextActionDate }),
          notes: field({ label: t('tracker.notes'), name: 'notes', type: 'textarea', value: v.notes }),
        };
        return h('form', { class: 'subform', novalidate: true, 'aria-label': existing ? t('tracker.edit') : t('tracker.add'), onSubmit: (e) => {
          e.preventDefault();
          const r = validateLead(Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.control.value])));
          Object.entries(f).forEach(([k, x]) => x.setError(k === 'nextActionDate' && r.errors[k] ? t('tracker.nextDateErr') : errText(r.errors[k])));
          if (!r.ok) return f[Object.keys(r.errors)[0]].control.focus();
          const now = new Date().toISOString();
          let lead;
          if (existing) { const { status, ...fields } = r.value; lead = { ...applyStatus(existing, status, now), ...fields, updatedAt: now }; }
          else lead = { id: uid('lead'), ...r.value, createdAt: now, updatedAt: now, closedAt: null, history: [{ status: r.value.status, at: now }] };
          saveLeads(existing ? leads.map((x) => (x.id === existing.id ? lead : x)) : [...leads, lead], 'tracker.saved'); } },
          h('h3', null, existing ? t('tracker.edit') : t('tracker.add')), ...Object.values(f).map((x) => x.el),
          h('div', { class: 'row' }, h('button', { class: 'btn btn--primary', type: 'submit' }, t('common.save')), h('button', { class: 'btn', type: 'button', onClick: () => holder.replaceChildren() }, t('common.cancel'))));
      };

      const shown = sortLeads(leads).filter((l) => filter === 'all' || l.status === filter);
      let body;
      if (leads.length === 0) body = emptyState(t('tracker.empty'), t('tracker.emptyText'));
      else if (shown.length === 0) body = h('p', { class: 'muted' }, t('tracker.noMatch'));
      else body = h('ul', { class: 'list' }, shown.map((l) => {
        const late = isOverdue(l, todayStr());
        const sel = h('select', { 'aria-label': t('tracker.changeStatus', { name: l.name }), onChange: (e) => saveLeads(leads.map((x) => (x.id === l.id ? applyStatus(x, e.target.value) : x)), 'tracker.statusChanged') },
          LEAD_STATUSES.map((s) => h('option', { value: s, selected: s === l.status }, t('status.' + s))));
        return h('li', { class: 'list__item' },
          h('div', null, h('strong', null, l.name), l.channel ? h('span', { class: 'tag tag--muted' }, l.channel) : null, late ? h('span', { class: 'tag tag--warn' }, t('tracker.overdue')) : null,
            l.contact ? h('p', { class: 'muted' }, l.contact) : null,
            l.nextAction || l.nextActionDate ? h('p', { class: 'muted' }, `${t('tracker.next')}: ${l.nextAction || ''}${l.nextActionDate ? ` (${l.nextActionDate})` : ''}`) : null,
            l.notes ? h('p', null, l.notes) : null),
          h('div', { class: 'row' }, sel,
            h('button', { class: 'btn', type: 'button', onClick: () => { holder.replaceChildren(leadForm(l)); holder.querySelector('input')?.focus(); } }, t('common.edit')),
            h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
              if (await confirmDialog({ title: t('tracker.deleteTitle'), message: t('tracker.deleteMsg', { name: l.name }), confirmLabel: t('common.delete'), danger: true })) saveLeads(leads.filter((x) => x.id !== l.id), 'tracker.deleted'); } }, t('common.delete'))));
      }));
      root.append(card(null, body, holder, h('button', { class: 'btn btn--primary', type: 'button', onClick: () => { holder.replaceChildren(leadForm(null)); holder.querySelector('input')?.focus(); } }, t('tracker.add'))));
      return root;
    },
  };
}
