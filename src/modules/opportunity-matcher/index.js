import { h } from '../../components/dom.js';
import { card, emptyState, banner, accordion } from '../../components/cards.js';
import { icon } from '../../components/icons.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { t } from '../../i18n/index.js';
import { uid } from '../../core/id.js';
import { matchServices, missingProfileData } from '../../engines/matching.js';
import { SERVICE_CATALOGUE } from '../../data/service-catalogue.js';

const svc = (id) => SERVICE_CATALOGUE.find((x) => x.id === id);

// Generated ideas that the user has not edited always show the current catalogue name (so wording fixes reach
// data saved earlier); anything the user typed or edited is shown exactly as they wrote it.
export const suggestionTitle = (s) => (s.source === 'engine' && !s.edited && svc(s.serviceId)?.name) || s.title;

// Convert engine results into storable suggestions (user can edit title/description/notes).
export function toSuggestions(results) {
  return results.map((r) => ({
    id: uid('opp'), source: 'engine', serviceId: r.serviceId, title: svc(r.serviceId).name, description: '',
    reasons: r.reasons, assumptions: r.assumptions, confidence: r.confidence, score: r.score, notes: '', edited: false, selected: false,
  }));
}

export function opportunityMatcherModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const root = h('div', null, h('h1', null, t('match.title')));
      if (!project) return (root.append(card(null, emptyState(t('dash.needProject'), '', h('a', { class: 'btn', href: '#/dashboard' }, t('nav.dashboard'))))), root);
      root.append(h('p', { class: 'lead' }, t('match.intro')));
      const profile = project.skills;
      const save = (opps, msgKey) => {
        const r = store.setModule(project.id, 'opportunities', opps);
        if (!r.ok) { notify(t('common.saveFailed'), 'error'); return false; }
        if (msgKey) notify(t(msgKey), 'success'); rerender(); return true;
      };
      const opps = project.opportunities ?? { generatedAt: null, insufficient: false, missing: [], suggestions: [] };

      if (!profile || missingProfileData(profile).length === 3) {
        root.append(card(null, emptyState(t('match.needSkills'), t('match.needSkillsText'), h('a', { class: 'btn btn--primary', href: '#/skills' }, t('match.goScanner')))));
        return root;
      }

      const generate = async () => {
        const hasPrev = opps.suggestions.some((s) => s.source === 'engine');
        if (hasPrev && !(await confirmDialog({ title: t('match.regenConfirmTitle'), message: t('match.regenConfirmMsg'), confirmLabel: t('match.regenerate') }))) return;
        const m = matchServices(profile);
        save({ generatedAt: new Date().toISOString(), insufficient: m.insufficient, missing: m.missing,
          suggestions: [...toSuggestions(m.results), ...opps.suggestions.filter((s) => s.source === 'custom')] }, m.insufficient ? null : 'match.generated');
      };
      root.append(h('p', null, h('button', { class: 'btn btn--primary', type: 'button', onClick: generate }, opps.generatedAt ? t('match.regenerate') : t('match.generate'))));

      if (opps.insufficient) {
        root.append(banner(`${t('match.insufficientTitle')}. ${t('match.insufficientText', { items: opps.missing.map((k) => t('match.missing.' + k)).join(', ') })}`, 'error'),
          h('p', null, h('a', { class: 'btn', href: '#/skills' }, t('match.goScanner'))));
      }
      const engineOnes = opps.suggestions.filter((s) => s.source === 'engine');
      if (opps.generatedAt && !opps.insufficient) {
        if (engineOnes.length === 0) root.append(card(null, emptyState(t('match.noneTitle'), t('match.noneText'))));
        else if (engineOnes.length < 3) root.append(banner(t('match.partial', { n: engineOnes.length }), 'info'));
      }
      const update = (id, patch, msg) => save({ ...opps, suggestions: opps.suggestions.map((s) => (s.id === id ? { ...s, ...patch } : s)) }, msg);

      opps.suggestions.forEach((s) => root.append(suggestionCard(s)));
      function suggestionCard(s) {
        const def = s.serviceId ? svc(s.serviceId) : null;
        const body = h('div', { class: 'suggestion' });
        const editHolder = h('div');
        body.append(h('div', { class: 'suggestion__head' }, h('h2', null, suggestionTitle(s)),
          s.selected ? h('span', { class: 'tag' }, icon('check', 12), t('match.chosen')) : null,
          s.source === 'custom' ? h('span', { class: 'tag tag--accent' }, t('match.custom')) : null, s.edited ? h('span', { class: 'tag tag--muted' }, t('match.edited')) : null));
        if (s.description) body.append(h('p', null, s.description));
        // The "demand not verified" label is always visible (product rule); the long explanation sits in the details.
        body.append(h('p', { class: 'unverified' }, icon('alert', 16), t('match.unverified')));
        if (s.source === 'engine') body.append(h('p', { class: 'muted score' }, t('match.confidence', { level: t('match.conf.' + s.confidence), score: s.score })));
        const more = [];
        if (s.source === 'engine') {
          more.push(h('h3', null, t('match.why')), h('ul', null, s.reasons.map((r) => h('li', null, t(r.key, r.params)))),
            h('h3', null, t('match.assumptions')), h('ul', null, s.assumptions.map((a) => h('li', null, t('assume.' + a)))));
          if (def) more.push(h('h3', null, t('match.tasks')), h('ul', null, def.tasks.map((x) => h('li', null, x))), h('h3', null, t('match.customers')), h('p', null, def.customers.join(', ')));
        }
        more.push(banner(t('match.validation'), 'info'));
        body.append(accordion(t('common.details'), more));
        if (s.notes) body.append(h('p', null, h('strong', null, t('match.myNotes') + ': '), s.notes));
        body.append(editHolder, h('div', { class: 'row' },
          h('button', { class: s.selected ? 'btn' : 'btn btn--primary', type: 'button', onClick: () => save({ ...opps, suggestions: opps.suggestions.map((x) => ({ ...x, selected: x.id === s.id && !s.selected })) }) }, s.selected ? t('match.unchoose') : t('match.choose')),
          h('button', { class: 'btn', type: 'button', onClick: () => editHolder.replaceChildren(editForm(s)) }, t('common.edit')),
          h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
            if (await confirmDialog({ title: t('match.removeConfirmTitle'), message: t('match.removeConfirmMsg', { title: s.title }), confirmLabel: t('match.removeIdea'), danger: true }))
              save({ ...opps, suggestions: opps.suggestions.filter((x) => x.id !== s.id) }, 'match.removed'); } }, t('match.removeIdea'))));
        return card(null, body);
      }

      function editForm(s) {
        const f = {
          title: field({ label: t('match.ideaTitle'), name: 'title', value: s.title, required: true }),
          description: field({ label: t('match.ideaDesc'), name: 'description', type: 'textarea', value: s.description }),
          notes: field({ label: t('match.myNotes'), name: 'notes', type: 'textarea', value: s.notes }),
        };
        return h('form', { class: 'subform', novalidate: true, onSubmit: (e) => {
          e.preventDefault();
          const title = f.title.control.value.trim();
          if (!title || title.length > 120) { f.title.setError(errText(title ? 'tooLong' : 'required')); f.title.control.focus(); return; }
          update(s.id, { title, description: f.description.control.value.trim().slice(0, 1000), notes: f.notes.control.value.trim().slice(0, 1000), edited: true }, 'match.saved'); } },
          ...Object.values(f).map((x) => x.el),
          h('button', { class: 'btn btn--primary', type: 'submit' }, t('common.save')));
      }

      // Add a user-defined idea (works even when the engine finds nothing).
      const customHolder = h('div');
      root.append(card(null, customHolder, h('button', { class: 'btn', type: 'button', onClick: () => customHolder.replaceChildren(addForm()) }, t('match.addCustom'))));
      function addForm() {
        const f = { title: field({ label: t('match.ideaTitle'), name: 'title', required: true }), description: field({ label: t('match.ideaDesc'), name: 'description', type: 'textarea' }) };
        return h('form', { class: 'subform', novalidate: true, onSubmit: (e) => {
          e.preventDefault();
          const title = f.title.control.value.trim();
          if (!title || title.length > 120) { f.title.setError(errText(title ? 'tooLong' : 'required')); f.title.control.focus(); return; }
          save({ ...opps, suggestions: [...opps.suggestions, { id: uid('opp'), source: 'custom', serviceId: null, title, description: f.description.control.value.trim().slice(0, 1000), reasons: [], assumptions: [], confidence: null, score: null, notes: '', edited: false, selected: false }] }, 'match.saved'); } },
          f.title.el, f.description.el, h('button', { class: 'btn btn--primary', type: 'submit' }, t('common.save')));
      }
      return root;
    },
  };
}
