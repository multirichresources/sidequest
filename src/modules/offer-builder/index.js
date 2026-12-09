import { h } from '../../components/dom.js';
import { card, banner } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { t } from '../../i18n/index.js';
import { validateOffer } from '../../core/validation.js';
import { generateOfferDescription, missingOfferFields } from '../../engines/offer.js';
import { noProjectCard, saveModule } from '../shared.js';
import { suggestionTitle } from '../opportunity-matcher/index.js';

export function offerBuilderModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const root = h('div', null, h('h1', null, t('offer.title')));
      if (!project) return (root.append(noProjectCard()), root);
      const o = project.offer ?? {};
      const chosen = project.opportunities?.suggestions?.find((s) => s.selected);
      root.append(h('p', { class: 'lead' }, t('offer.intro')));
      if (!project.offer && chosen) root.append(banner(t('offer.prefill'), 'info'));

      const lines = (a) => (a || []).join('\n');
      const f = {
        serviceName: field({ label: t('offer.serviceName'), name: 'serviceName', value: o.serviceName ?? (chosen ? suggestionTitle(chosen) : ''), required: true }),
        customer: field({ label: t('offer.customer'), name: 'customer', value: o.customer ?? '', required: true, hint: t('offer.customerHint') }),
        problem: field({ label: t('offer.problem'), name: 'problem', type: 'textarea', value: o.problem ?? '', required: true }),
        scope: field({ label: t('offer.scope'), name: 'scope', type: 'textarea', value: o.scope ?? '', required: true }),
        deliverables: field({ label: t('offer.deliverables'), name: 'deliverables', type: 'textarea', value: lines(o.deliverables), required: true }),
        turnaround: field({ label: t('offer.turnaround'), name: 'turnaround', value: o.turnaround ?? '', required: true, hint: t('offer.turnaroundHint') }),
        exclusions: field({ label: t('offer.exclusions'), name: 'exclusions', type: 'textarea', value: lines(o.exclusions), hint: t('offer.exclusionsHint') }),
        requirements: field({ label: t('offer.requirements'), name: 'requirements', type: 'textarea', value: lines(o.requirements) }),
        description: field({ label: t('offer.description'), name: 'description', type: 'textarea', value: o.description ?? '', hint: t('offer.descriptionHint'), attrs: { rows: 10 } }),
      };
      f.description.control.rows = 10;
      const read = () => Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.control.value]));
      const showErrors = (errors) => Object.entries(f).forEach(([k, x]) => x.setError(errText(errors[k])));

      const generate = async () => {
        const r = validateOffer({ ...read(), description: '' });
        const core = ['serviceName', 'customer', 'problem', 'scope', 'deliverables', 'turnaround'];
        const errs = Object.fromEntries(Object.entries(r.errors).filter(([k]) => core.includes(k)));
        showErrors(errs);
        if (Object.keys(errs).length) return f[Object.keys(errs)[0]].control.focus();
        if (f.description.control.value.trim() && !(await confirmDialog({ title: t('offer.regenConfirmTitle'), message: t('offer.regenConfirmMsg'), confirmLabel: t('offer.generate') }))) return;
        f.description.control.value = generateOfferDescription(r.value, t);
        f.description.control.focus();
      };

      const form = h('form', { novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const r = validateOffer(read()); showErrors(r.errors);
        if (!r.ok) return f[Object.keys(r.errors)[0]].control.focus();
        saveModule(store, project, 'offer', { ...r.value, updatedAt: new Date().toISOString() }, { rerender, msgKey: 'offer.saved' }); } },
        card(t('offer.sectionWho'), f.serviceName.el, f.customer.el, f.problem.el),
        card(t('offer.sectionWhat'), f.scope.el, f.deliverables.el),
        card(t('offer.sectionTerms'), f.turnaround.el, f.exclusions.el, f.requirements.el),
        card(t('offer.sectionText'), h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onClick: generate }, t('offer.generate'))), f.description.el,
          h('button', { class: 'btn btn--primary', type: 'submit' }, t('offer.save'))));
      root.append(form);

      const missing = missingOfferFields(project.offer);
      root.append(banner(missing.length ? t('offer.incomplete', { items: missing.map((k) => t('offer.f.' + k)).join(', ') }) : t('offer.complete'), 'info'));
      return root;
    },
  };
}
