import { h } from '../../components/dom.js';
import { card, emptyState, banner } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { notify } from '../../components/notifications.js';
import { t } from '../../i18n/index.js';
import { uid } from '../../core/id.js';
import { validatePricingInput, validateExpense } from '../../core/validation.js';
import { calculatePricing } from '../../engines/pricing.js';
import { noProjectCard, saveModule } from '../shared.js';

export const rmFmt = (n) => {
  const v = Number(n);
  return `${v < 0 ? '-' : ''}RM${Math.abs(v).toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export function pricingModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const root = h('div', null, h('h1', null, t('pricing.title')));
      if (!project) return (root.append(noProjectCard()), root);
      const p = project.pricing ?? { hoursPerJob: '', hourlyRate: '', jobsPerMonth: '', targetMarginPct: '', chosenPrice: '', expenses: [] };
      root.append(h('p', null, t('pricing.intro')), banner(t('pricing.currencyNote'), 'info'));

      const f = {
        hoursPerJob: field({ label: t('pricing.hours'), name: 'hoursPerJob', type: 'number', value: p.hoursPerJob, required: true, attrs: { min: 0, step: 'any', inputmode: 'decimal' } }),
        hourlyRate: field({ label: t('pricing.rate'), name: 'hourlyRate', type: 'number', value: p.hourlyRate, required: true, hint: t('pricing.rateHint'), attrs: { min: 0, step: 'any', inputmode: 'decimal' } }),
        jobsPerMonth: field({ label: t('pricing.jobs'), name: 'jobsPerMonth', type: 'number', value: p.jobsPerMonth, required: true, attrs: { min: 1, step: 1, inputmode: 'numeric' } }),
        targetMarginPct: field({ label: t('pricing.margin'), name: 'targetMarginPct', type: 'number', value: p.targetMarginPct, required: true, hint: t('pricing.marginHint'), attrs: { min: 0, max: 90, step: 'any', inputmode: 'decimal' } }),
        chosenPrice: field({ label: t('pricing.chosen'), name: 'chosenPrice', type: 'number', value: p.chosenPrice, hint: t('pricing.chosenHint'), attrs: { min: 0, step: 'any', inputmode: 'decimal' } }),
      };
      const inputsForm = h('form', { novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const r = validatePricingInput({ ...Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.control.value])), expenses: p.expenses });
        Object.entries(f).forEach(([k, x]) => x.setError(errText(r.errors[k])));
        if (!r.ok) return f[Object.keys(r.errors)[0]].control.focus();
        saveModule(store, project, 'pricing', r.value, { rerender, msgKey: 'pricing.saved' }); } },
        ...Object.values(f).map((x) => x.el), h('button', { class: 'btn btn--primary', type: 'submit' }, t('pricing.calculate')));
      root.append(card(t('pricing.inputs'), inputsForm));

      // expenses (saved straight to the project; recalculated on render)
      const setExpenses = (expenses, msg) => saveModule(store, project, 'pricing', { ...p, expenses }, { rerender, msgKey: msg });
      const ef = {
        name: field({ label: t('pricing.expName'), name: 'expName', required: true }),
        amount: field({ label: t('pricing.expAmount'), name: 'expAmount', type: 'number', required: true, attrs: { min: 0, step: 'any', inputmode: 'decimal' } }),
        kind: field({ label: t('pricing.expKind'), name: 'expKind', value: 'per-job', options: ['per-job', 'monthly'].map((k) => ({ value: k, label: t('pricing.kind.' + k) })) }),
      };
      const list = p.expenses.length === 0 ? emptyState(t('pricing.noExpenses'), t('pricing.noExpensesText'))
        : h('ul', { class: 'list' }, p.expenses.map((x) => h('li', { class: 'list__item' }, h('span', null, `${x.name} — ${rmFmt(x.amount)} (${t('pricing.kind.' + x.kind)})`),
            h('button', { class: 'btn btn--danger', type: 'button', onClick: () => setExpenses(p.expenses.filter((y) => y.id !== x.id), 'pricing.expenseRemoved') }, t('common.delete')))));
      const expForm = h('form', { class: 'subform', novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const r = validateExpense({ name: ef.name.control.value, amount: ef.amount.control.value, kind: ef.kind.control.value });
        Object.entries(ef).forEach(([k, x]) => x.setError(errText(r.errors[k])));
        if (!r.ok) return ef[Object.keys(r.errors)[0]].control.focus();
        setExpenses([...p.expenses, { id: uid('exp'), ...r.value }], 'pricing.expenseSaved'); } },
        ...Object.values(ef).map((x) => x.el), h('button', { class: 'btn', type: 'submit' }, t('pricing.addExpense')));
      root.append(card(t('pricing.expenses'), list, expForm));

      // result
      const v = validatePricingInput(p);
      if (project.pricing && v.ok) {
        const r = calculatePricing(v.value);
        const row = (label, val, strong) => h('tr', null, h('th', { scope: 'row' }, label), h('td', null, strong ? h('strong', null, rmFmt(val)) : rmFmt(val)));
        root.append(card(t('pricing.result'),
          ...r.warnings.map((w) => banner(t('pricing.warn.' + w), 'error')),
          h('table', { class: 'table' }, h('tbody', null,
            row(t('pricing.proposed'), r.proposedPrice, !r.usingChosenPrice),
            r.usingChosenPrice ? row(t('pricing.finalPrice'), r.finalPrice, true) : null,
            row(t('pricing.net'), r.netReturnPerJob), row(t('pricing.effective'), r.effectiveHourly), row(t('pricing.monthly'), r.monthlyNet), row(t('pricing.breakEven'), r.breakEvenPrice))),
          h('h3', null, t('pricing.formulas')),
          h('ol', null, r.steps.map((s) => h('li', null, `${t('pricing.step.' + s.key, s.params)} = ${rmFmt(s.value)}`))),
          banner(t('pricing.disclaimer'), 'info')));
      }
      return root;
    },
  };
}
