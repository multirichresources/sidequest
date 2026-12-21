import { h } from '../../components/dom.js';
import { card, emptyState } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { icon } from '../../components/icons.js';
import { STATUS_COLORS } from '../../components/status.js';
import { t } from '../../i18n/index.js';
import { uid } from '../../core/id.js';
import { validateLead, normalizePhone } from '../../core/validation.js';
import { LEAD_STATUSES, applyStatus, isOverdue, sortLeads, summarize, todayStr, isFirstWin, isClosed } from '../../engines/leads.js';
import { buildIcs, leadReminders, downloadIcs } from '../../engines/calendar.js';
import { celebrateDialog } from '../../components/modal.js';
import { messagePanel } from '../../components/message-panel.js';
import { noProjectCard, saveModule } from '../shared.js';

// UI-only state (not saved): which view is open and the list filter.
let view = 'board'; let filter = 'all';

export function clientTrackerModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const root = h('div', null, h('h1', null, t('tracker.title')));
      if (!project) return (root.append(noProjectCard()), root);
      const leads = project.leads ?? [];
      const saveLeads = (next, msgKey) => {
        // Only the user's own status change can make a first client; shown once, remembered in milestones.
        const first = isFirstWin(leads, next) && !project.milestones?.firstClientAt;
        if (first) store.setModule(project.id, 'milestones', { ...(project.milestones ?? {}), firstClientAt: new Date().toISOString() });
        const ok = saveModule(store, project, 'leads', next, { rerender, msgKey: first ? null : msgKey });
        if (ok && first) celebrateDialog({ title: t('first.title'), message: t('first.msg'), steps: [t('first.step1'), t('first.step2'), t('first.step3')], link: { href: '#/portfolio', label: t('first.toPortfolio') } });
        return ok;
      };
      root.append(h('p', { class: 'lead' }, t('tracker.intro')));
      const today = todayStr();

      // ---- toolbar: summary, view switch, add ----
      const sum = summarize(leads);
      const holder = h('div');
      const toolbar = h('div', { class: 'row toolbar' },
        leads.length ? h('p', { role: 'status', class: 'toolbar__sum' }, t('tracker.summary', { open: sum.open, won: sum.byStatus.won, lost: sum.byStatus.lost, total: sum.total })) : null,
        leads.length ? h('div', { class: 'row', role: 'group', 'aria-label': t('tracker.viewLabel') },
          ...['board', 'list'].map((v) => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': view === v ? 'true' : 'false', onClick: () => { view = v; rerender(); } }, t(v === 'board' ? 'tracker.viewBoard' : 'tracker.viewList'))) ) : null);
      root.append(toolbar);
      // All upcoming follow-ups as one calendar file (the user opens it in their own calendar app).
      const upcoming = leadReminders(leads, { isClosed, from: today });
      if (upcoming.length) root.append(h('div', { class: 'cal-row' }, h('button', { class: 'btn', type: 'button', onClick: () => { downloadIcs(buildIcs(upcoming), 'sidequest-susulan.ics'); notify(t('tracker.calDone'), 'success'); } }, icon('calendar', 16), t('tracker.calAll', { n: upcoming.length })),
        h('p', { class: 'muted' }, t('tracker.calNote'))));

      // ---- add / edit form ----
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
          h('h3', null, existing ? t('tracker.edit') : t('tracker.add')), h('div', { class: 'field-grid field-grid--2' }, f.name.el, f.channel.el, f.contact.el, f.status.el, f.nextAction.el, f.nextActionDate.el), f.notes.el,
          h('div', { class: 'row' }, h('button', { class: 'btn btn--primary', type: 'submit' }, t('common.save')), h('button', { class: 'btn', type: 'button', onClick: () => holder.replaceChildren() }, t('common.cancel'))));
      };
      const openForm = (l) => { holder.replaceChildren(leadForm(l)); holder.querySelector('input')?.focus(); };
      // Follow-up messages straight from the lead: template picked from the lead's stage; the user sends it themselves.
      const KIND_BY_STATUS = { new: 'initial', contacted: 'followup1', replied: 'replied', interested: 'replied', negotiation: 'replied' };
      const openMessage = (l) => {
        const m = messagePanel({ person: l, phone: normalizePhone(l.contact), outreach: project.outreach ?? {}, profileName: store.activeProfile()?.name, offer: project.offer ?? {},
          kind: KIND_BY_STATUS[l.status] ?? 'followup1', onClose: () => holder.replaceChildren(),
          sent: l.status === 'new' ? { label: t('tracker.iSent'), hint: t('tracker.iSentHint'), onClick: () => saveLeads(leads.map((x) => (x.id === l.id ? applyStatus(x, 'contacted') : x)), 'tracker.statusChanged') } : null });
        holder.replaceChildren(m.el); holder.scrollIntoView({ block: 'start' }); m.focus();
      };
      root.append(holder);

      // ---- shared lead actions: status menu (keyboard/touch friendly), edit, delete ----
      const actions = (l) => {
        const sel = h('select', { 'aria-label': t('tracker.changeStatus', { name: l.name }), onChange: (e) => saveLeads(leads.map((x) => (x.id === l.id ? applyStatus(x, e.target.value) : x)), 'tracker.statusChanged') },
          LEAD_STATUSES.map((s) => h('option', { value: s, selected: s === l.status }, t('status.' + s))));
        const rem = leadReminders([l], { isClosed });
        const msgBtn = isClosed(l.status) ? null : h('button', { class: 'btn btn--primary', type: 'button', onClick: () => openMessage(l) }, icon('finder', 16), t('finder.writeMsg'));
        return h('div', { class: 'row' }, sel, msgBtn,
          rem.length ? h('button', { class: 'btn', type: 'button', 'aria-label': t('tracker.calOneLabel', { name: l.name, date: l.nextActionDate }), onClick: () => { downloadIcs(buildIcs(rem), `sidequest-susulan-${l.nextActionDate}.ics`); notify(t('tracker.calDone'), 'success'); } }, icon('calendar', 16), t('tracker.calOne')) : null,
          h('button', { class: 'btn', type: 'button', onClick: () => openForm(l) }, t('common.edit')),
          h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
            if (await confirmDialog({ title: t('tracker.deleteTitle'), message: t('tracker.deleteMsg', { name: l.name }), confirmLabel: t('common.delete'), danger: true })) saveLeads(leads.filter((x) => x.id !== l.id), 'tracker.deleted'); } }, t('common.delete')));
      };
      const facts = (l) => [
        l.channel ? h('span', { class: 'tag tag--muted' }, l.channel) : null,
        isOverdue(l, today) ? h('span', { class: 'tag tag--warn' }, icon('alert', 12), t('tracker.overdue')) : null,
      ];

      if (leads.length === 0) {
        root.append(card(null, emptyState(t('tracker.empty'), t('tracker.emptyText'), h('button', { class: 'btn btn--primary', type: 'button', onClick: () => openForm(null) }, icon('plus', 16), t('tracker.add')))));
        return root;
      }

      if (view === 'board') {
        // ---- visual pipeline: one column per official status ----
        root.append(h('p', { class: 'muted' }, t('tracker.boardHint')));
        root.append(h('div', { class: 'board', tabindex: '0', role: 'region', 'aria-label': t('tracker.boardLabel') }, LEAD_STATUSES.map((status) => {
          const col = sortLeads(leads.filter((l) => l.status === status), today);
          return h('section', { class: 'col', 'aria-label': `${t('status.' + status)} (${col.length})` },
            h('h2', { class: 'col__head' }, h('i', { class: 'dot', style: `background:${STATUS_COLORS[status]}`, 'aria-hidden': 'true' }), h('span', null, t('status.' + status)), h('b', { class: 'col__count' }, String(col.length))),
            col.length === 0 ? h('p', { class: 'col__empty' }, t('tracker.colEmpty'))
              : h('ul', { class: 'col__list' }, col.map((l) => h('li', { class: `lead-card${isOverdue(l, today) ? ' is-overdue' : ''}`, style: `border-top-color:${STATUS_COLORS[status]}` },
                  h('strong', null, l.name), h('div', { class: 'lead-card__tags' }, ...facts(l)),
                  l.contact ? h('p', { class: 'muted' }, l.contact) : null,
                  l.nextAction || l.nextActionDate ? h('p', { class: 'lead-card__next' }, `${t('tracker.next')}: ${l.nextAction || ''}${l.nextActionDate ? ` (${l.nextActionDate})` : ''}`) : null,
                  l.notes ? h('p', { class: 'lead-card__notes' }, l.notes) : null, actions(l)))));
        })));
        root.append(h('p', null, h('button', { class: 'btn btn--primary', type: 'button', onClick: () => openForm(null) }, icon('plus', 16), t('tracker.add'))));
        return root;
      }

      // ---- list view with status filter ----
      const chip = (key, label, n) => h('button', { type: 'button', class: 'btn chip', 'aria-pressed': filter === key ? 'true' : 'false', onClick: () => { filter = key; rerender(); } }, `${label} (${n})`);
      root.append(h('div', { class: 'row', role: 'group', 'aria-label': t('tracker.filter') }, chip('all', t('tracker.all'), sum.total), LEAD_STATUSES.map((s) => chip(s, t('status.' + s), sum.byStatus[s]))));
      const shown = sortLeads(leads, today).filter((l) => filter === 'all' || l.status === filter);
      const body = shown.length === 0 ? h('p', { class: 'muted' }, t('tracker.noMatch'))
        : h('ul', { class: 'list' }, shown.map((l) => h('li', { class: 'list__item' },
            h('div', null, h('strong', null, l.name), ...facts(l), l.contact ? h('p', { class: 'muted' }, l.contact) : null,
              l.nextAction || l.nextActionDate ? h('p', { class: 'muted' }, `${t('tracker.next')}: ${l.nextAction || ''}${l.nextActionDate ? ` (${l.nextActionDate})` : ''}`) : null, l.notes ? h('p', null, l.notes) : null),
            actions(l))));
      root.append(card(null, body, h('button', { class: 'btn btn--primary', type: 'button', onClick: () => openForm(null) }, icon('plus', 16), t('tracker.add'))));
      return root;
    },
  };
}
