import { h } from '../../components/dom.js';
import { card, banner } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { icon } from '../../components/icons.js';
import { t } from '../../i18n/index.js';
import { validateOffer } from '../../core/validation.js';
import { generateOfferDescription, missingOfferFields } from '../../engines/offer.js';
import { noProjectCard, saveModule } from '../shared.js';
import { suggestionTitle } from '../opportunity-matcher/index.js';

// UI-only: which of the 4 steps is open (reset when the project changes). Drafts are saved to the project on every step change.
let step = null; let stepProject = null;
const lines = (a) => (a || []).join('\n');

export function stepsDone(o) {
  const has = (k) => String(o?.[k] ?? '').trim().length > 0;
  return [has('serviceName') && has('customer') && has('problem'), has('scope') && (o?.deliverables?.length ?? 0) > 0, has('turnaround'), missingOfferFields(o).length === 0 && has('description')];
}

export function offerBuilderModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const root = h('div', null, h('h1', null, t('offer.title')));
      if (!project) return (root.append(noProjectCard()), root);
      const saved = project.offer ?? {};
      const chosen = project.opportunities?.suggestions?.find((s) => s.selected);
      const draft = { serviceName: saved.serviceName ?? (chosen ? suggestionTitle(chosen) : ''), customer: saved.customer ?? '', problem: saved.problem ?? '', scope: saved.scope ?? '', deliverables: saved.deliverables ?? [], turnaround: saved.turnaround ?? '', exclusions: saved.exclusions ?? [], requirements: saved.requirements ?? [], description: saved.description ?? '' };
      const done = stepsDone(draft);
      if (step == null || stepProject !== project.id) { step = (done.indexOf(false) + 1) || 4; stepProject = project.id; }
      root.append(h('p', { class: 'lead' }, t('offer.intro')));
      if (!project.offer && chosen) root.append(banner(t('offer.prefill'), 'info'));
      if (saved.autoDraft) root.append(banner(t('draft.banner'), 'info'));

      // ---- fields of the open step only; values of the other steps live in `draft` (saved) ----
      const F = {
        1: { serviceName: field({ label: t('offer.serviceName'), name: 'serviceName', value: draft.serviceName, required: true }),
             customer: field({ label: t('offer.customer'), name: 'customer', value: draft.customer, required: true, hint: t('offer.customerHint') }),
             problem: field({ label: t('offer.problem'), name: 'problem', type: 'textarea', value: draft.problem, required: true }) },
        2: { scope: field({ label: t('offer.scope'), name: 'scope', type: 'textarea', value: draft.scope, required: true }),
             deliverables: field({ label: t('offer.deliverables'), name: 'deliverables', type: 'textarea', value: lines(draft.deliverables), required: true }) },
        3: { turnaround: field({ label: t('offer.turnaround'), name: 'turnaround', value: draft.turnaround, required: true, hint: t('offer.turnaroundHint') }),
             exclusions: field({ label: t('offer.exclusions'), name: 'exclusions', type: 'textarea', value: lines(draft.exclusions), hint: t('offer.exclusionsHint') }),
             requirements: field({ label: t('offer.requirements'), name: 'requirements', type: 'textarea', value: lines(draft.requirements) }) },
        4: { description: field({ label: t('offer.description'), name: 'description', type: 'textarea', value: draft.description, hint: t('offer.descriptionHint') }) },
      };
      F[4].description.control.rows = 10;
      // One-tap turnaround choices (the user can still type anything).
      F[3].turnaround.el.append(h('div', { class: 'row chips-row', role: 'group', 'aria-label': t('offer.turnaroundQuick') }, ['offer.ta.3d', 'offer.ta.1w', 'offer.ta.2w'].map((k) => h('button', { type: 'button', class: 'btn chip', onClick: () => { F[3].turnaround.control.value = t(k); F[3].turnaround.control.dispatchEvent(new Event('input')); } }, t(k)))));
      const here = F[step];
      const readHere = () => Object.fromEntries(Object.entries(here).map(([k, x]) => [k, x.control.value]));
      const merged = () => validateOffer({ ...draft, ...readHere() }).value;
      const showErrors = (errors) => Object.entries(here).forEach(([k, x]) => x.setError(errText(errors[k])));

      // Save the draft (partial is fine) and move; never loses what was typed.
      const move = (n, msgKey) => { const v = merged(); step = n; return saveModule(store, project, 'offer', { ...v, ...(saved.autoDraft ? { autoDraft: true } : {}), updatedAt: new Date().toISOString() }, { rerender, msgKey }); };

      // ---- left rail ----
      const rail = h('ol', { class: 'rail', 'aria-label': t('offer.railLabel') }, [1, 2, 3, 4].map((n) => h('li', { class: `${step === n ? 'on' : ''} ${done[n - 1] ? 'ok' : ''}` },
        h('button', { type: 'button', 'aria-current': step === n ? 'step' : null, onClick: () => (n === step ? null : move(n)) },
          h('span', { class: 'rail__num', 'aria-hidden': 'true' }, done[n - 1] ? icon('check', 14) : String(n)), h('span', null, t('offer.step.' + n)), done[n - 1] ? h('span', { class: 'sr-only' }, ` (${t('common.done')})`) : null))));

      // ---- right: live preview + what is still missing ----
      const preview = h('div');
      const drawPreview = () => {
        const v = merged(); const missing = missingOfferFields(v);
        preview.replaceChildren(missing.length
          ? h('div', null, h('p', { class: 'muted' }, t('offer.previewHint')), h('h3', null, t('offer.missingTitle')), h('ul', null, missing.map((k) => h('li', null, t('offer.f.' + k)))))
          : h('pre', { class: 'offer-preview' }, v.description?.trim() || generateOfferDescription(v, t)));
      };
      Object.values(here).forEach((x) => x.control.addEventListener('input', drawPreview));

      // ---- step content ----
      const generate = async () => {
        const v = merged(); const missing = missingOfferFields(v);
        if (missing.length) { genMsg.replaceChildren(banner(`${t('offer.missingTitle')}: ${missing.map((k) => t('offer.f.' + k)).join(', ')}`, 'error')); return; }
        if (F[4].description.control.value.trim() && !(await confirmDialog({ title: t('offer.regenConfirmTitle'), message: t('offer.regenConfirmMsg'), confirmLabel: t('offer.generate') }))) return;
        F[4].description.control.value = generateOfferDescription({ ...v, description: '' }, t); F[4].description.control.focus(); drawPreview();
      };
      const genMsg = h('div');
      const nav = (...btns) => h('div', { class: 'row' }, ...btns);
      const form = h('form', { novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        if (step < 4) return move(step + 1);
        const r = validateOffer(merged()); const missing = missingOfferFields(r.value);
        if (!r.ok || missing.length) {
          showErrors(r.errors);
          const targets = [...new Set(missing.map((k) => ({ serviceName: 1, customer: 1, problem: 1, scope: 2, deliverables: 2, turnaround: 3 })[k]))];
          genMsg.replaceChildren(banner(`${t('offer.incomplete', { items: missing.map((k) => t('offer.f.' + k)).join(', ') })}`, 'error'), nav(...targets.map((n) => h('button', { class: 'btn', type: 'button', onClick: () => move(n) }, t('offer.goStep', { n })))));
          return;
        }
        saveModule(store, project, 'offer', { ...r.value, updatedAt: new Date().toISOString() }, { rerender, msgKey: 'offer.saved' }); } },
        card(t('offer.step.' + step), ...Object.values(here).map((x) => x.el), step === 4 ? h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onClick: generate }, t('offer.generate'))) : null, genMsg),
        nav(step > 1 ? h('button', { class: 'btn', type: 'button', onClick: () => move(step - 1) }, t('scanner.back')) : null,
          h('button', { class: 'btn btn--primary', type: 'submit' }, step < 4 ? t('offer.next') : t('offer.save'), step < 4 ? icon('chevronRight', 18) : null)));

      const complete = missingOfferFields(saved).length === 0 && project.offer;
      root.append(h('div', { class: 'workspace workspace--rail' },
        h('div', { class: 'workspace__rail' }, rail),
        h('div', { class: 'workspace__main' }, form, complete ? banner(t('offer.complete'), 'info') : null, complete ? h('p', null, h('a', { class: 'btn btn--accent', href: '#/pricing' }, t('offer.goPricing'), icon('chevronRight', 18))) : null),
        h('aside', { class: 'workspace__side', 'aria-label': t('offer.preview') }, h('div', { class: 'card card--raised' }, h('h2', { class: 'card__title' }, t('offer.preview')), preview))));
      drawPreview();
      return root;
    },
  };
}
