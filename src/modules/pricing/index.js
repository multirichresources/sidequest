import { h } from '../../components/dom.js';
import { card, emptyState, banner, accordion } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { stackedBar } from '../../components/charts.js';
import { t } from '../../i18n/index.js';
import { uid } from '../../core/id.js';
import { validatePricingInput, validateExpense } from '../../core/validation.js';
import { calculatePricing, EXPENSE_CATEGORIES, hourlyFromSalary } from '../../engines/pricing.js';
import { suggestJobsPerMonth } from '../../engines/quick-draft.js';
import { noProjectCard, saveModule } from '../shared.js';

export const rmFmt = (n) => {
  const v = Number(n);
  return `${v < 0 ? '-' : ''}RM${Math.abs(v).toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
const COMP_COLORS = { timeValue: '#8b5cf6', material: '#60a5fa', travel: '#22d3ee', equipment: '#f472b6', software: '#fb923c', other: '#94a3b8', overhead: '#6b7590', profit: '#34d399' };
const compLabel = (key) => (EXPENSE_CATEGORIES.includes(key) ? t('pricing.cat.' + key) : t('pricing.comp.' + key));

export function pricingModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const root = h('div', null, h('h1', null, t('pricing.title')));
      if (!project) return (root.append(noProjectCard()), root);
      const p = project.pricing ?? { hoursPerJob: '', hourlyRate: '', jobsPerMonth: '', targetMarginPct: '', chosenPrice: '', expenses: [] };
      root.append(h('p', { class: 'lead' }, t('pricing.intro')), banner(t('pricing.currencyNote'), 'info'));
      if (project.pricing?.autoDraft) root.append(banner(t('draft.bannerPricing'), 'info'));

      const f = {
        hoursPerJob: field({ label: t('pricing.hours'), name: 'hoursPerJob', type: 'number', value: p.hoursPerJob, required: true, attrs: { min: 0, step: 'any', inputmode: 'decimal' } }),
        hourlyRate: field({ label: t('pricing.rate'), name: 'hourlyRate', type: 'number', value: p.hourlyRate, required: true, hint: t('pricing.rateHint'), attrs: { min: 0, step: 'any', inputmode: 'decimal' } }),
        jobsPerMonth: field({ label: t('pricing.jobs'), name: 'jobsPerMonth', type: 'number', value: p.jobsPerMonth, required: true, attrs: { min: 1, step: 1, inputmode: 'numeric' } }),
        targetMarginPct: field({ label: t('pricing.margin'), name: 'targetMarginPct', type: 'number', value: p.targetMarginPct, required: true, hint: t('pricing.marginHint'), attrs: { min: 0, max: 90, step: 'any', inputmode: 'decimal' } }),
        chosenPrice: field({ label: t('pricing.chosen'), name: 'chosenPrice', type: 'number', value: p.chosenPrice, hint: t('pricing.chosenHint'), attrs: { min: 0, step: 'any', inputmode: 'decimal' } }),
      };
      const read = () => ({ ...Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.control.value])), expenses: p.expenses });

      // ---- live result panel (recalculates while typing; nothing is saved until "Simpan nombor") ----
      const result = h('div'); const live = h('p', { class: 'sr-only', 'aria-live': 'polite' });
      const liveBar = h('div', { class: 'live-bar', 'aria-hidden': 'true' }, h('span', null, t('pricing.proposed')), h('strong', null, '—'));
      let timer;
      const draw = () => {
        const v = validatePricingInput(read());
        if (!v.ok) { result.replaceChildren(h('p', { class: 'muted' }, t('pricing.emptyResult'))); liveBar.lastChild.textContent = '—'; return; }
        const r = calculatePricing(v.value);
        liveBar.firstChild.textContent = r.usingChosenPrice ? t('pricing.finalPrice') : t('pricing.proposed'); liveBar.lastChild.textContent = rmFmt(r.finalPrice);
        const stat = (label, val) => h('div', { class: 'stat' }, h('span', null, label), h('strong', null, rmFmt(val)));
        const warnings = r.warnings.map((w) => { const b = banner(t('pricing.warn.' + w), 'error'); b.removeAttribute('role'); return b; });
        if (r.shortfall > 0) { const b = banner(t('pricing.shortfall', { n: r.shortfall.toFixed(2) }), 'error'); b.removeAttribute('role'); warnings.push(b); }
        const segs = r.composition.map((x) => ({ key: x.key, label: compLabel(x.key), value: x.value, color: COMP_COLORS[x.key] }));
        result.replaceChildren(...warnings,
          h('div', { class: 'price-hero' }, h('span', null, r.usingChosenPrice ? t('pricing.finalPrice') : t('pricing.proposed')), h('div', { class: 'big' }, rmFmt(r.finalPrice)),
            r.usingChosenPrice ? h('span', { class: 'muted' }, `${t('pricing.proposed')}: ${rmFmt(r.proposedPrice)}`) : null),
          h('h3', null, t('pricing.compTitle')), stackedBar(segs, { label: t('pricing.compLabel', { items: segs.map((x) => `${x.label} ${rmFmt(x.value)}`).join(', ') }), format: rmFmt }),
          h('div', { class: 'stat-grid' }, stat(t('pricing.net'), r.netReturnPerJob), stat(t('pricing.effective'), r.effectiveHourly), stat(t('pricing.monthly'), r.monthlyNet), stat(t('pricing.breakEven'), r.breakEvenPrice)),
          banner(t('pricing.disclaimer'), 'info'),
          accordion(t('pricing.formulas'), h('ol', null, r.steps.map((s) => h('li', null, `${t('pricing.step.' + s.key, s.params)} = ${rmFmt(s.value)}`))), { open: true, iconName: 'pricing' }));
        clearTimeout(timer); timer = setTimeout(() => { live.textContent = t('pricing.liveSummary', { price: rmFmt(r.finalPrice) }); }, 700);
      };
      Object.values(f).forEach((x) => x.control.addEventListener('input', draw));
      // Suggest jobs a month from the free time already given in the Skill Scanner (the user can change it).
      const hw = project.skills?.hoursPerWeek;
      if (hw) f.jobsPerMonth.el.append(h('button', { type: 'button', class: 'btn chip', onClick: () => {
        const n = suggestJobsPerMonth(hw, f.hoursPerJob.control.value);
        if (n === '') { f.hoursPerJob.setError(t('pricing.needHours')); f.hoursPerJob.control.focus(); return; }
        f.hoursPerJob.setError(''); f.jobsPerMonth.control.value = n; draw(); } }, t('pricing.jobsFromHours', { h: hw })));

      // Value of an hour from the user's own salary (salary is NOT saved; the user decides whether to use the result).
      {
        const sal = field({ label: t('pricing.salary'), name: 'salary', type: 'number', attrs: { min: 0, step: 'any', inputmode: 'decimal', autocomplete: 'off' } });
        const hrs = field({ label: t('pricing.salaryHours'), name: 'salaryHours', type: 'number', hint: t('pricing.salaryHoursHint'), attrs: { min: 1, max: 744, step: 'any', inputmode: 'decimal' } });
        const outEl = h('p', { class: 'muted', 'aria-live': 'polite' }, t('pricing.salaryEmpty'));
        const use = h('button', { type: 'button', class: 'btn', disabled: true }, t('pricing.salaryUse'));
        const calc = () => {
          const v = hourlyFromSalary(sal.control.value, hrs.control.value);
          use.disabled = v == null; use.dataset.value = v ?? '';
          outEl.replaceChildren(v == null ? t('pricing.salaryEmpty') : h('span', null, t('pricing.salaryFormula', { s: rmFmt(Number(sal.control.value)), h: Number(hrs.control.value) }), ' = ', h('strong', null, `${rmFmt(v)} ${t('pricing.perHour')}`)));
          if (v != null) use.textContent = t('pricing.salaryUseN', { v: rmFmt(v) });
        };
        [sal, hrs].forEach((x) => x.control.addEventListener('input', calc));
        use.addEventListener('click', () => { f.hourlyRate.control.value = use.dataset.value; f.hourlyRate.setError(''); draw(); f.hourlyRate.control.focus(); });
        f.hourlyRate.el.append(h('details', { class: 'more salary' }, h('summary', null, t('pricing.salaryTitle')),
          h('p', { class: 'muted' }, t('pricing.salaryNote')), h('div', { class: 'field-grid field-grid--2' }, sal.el, hrs.el), outEl, use));
      }

      const inputsForm = h('form', { novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const r = validatePricingInput(read());
        Object.entries(f).forEach(([k, x]) => x.setError(errText(r.errors[k])));
        if (!r.ok) return f[Object.keys(r.errors)[0]].control.focus();
        saveModule(store, project, 'pricing', r.value, { rerender, msgKey: 'pricing.saved' }); } },
        liveBar, h('p', { class: 'muted' }, t('pricing.live')),
        h('div', { class: 'field-grid field-grid--2' }, ...Object.values(f).map((x) => x.el)), h('button', { class: 'btn btn--primary', type: 'submit' }, t('pricing.calculate')));

      // ---- expenses (saved straight to the project) ----
      const setExpenses = (expenses, msg) => saveModule(store, project, 'pricing', { ...p, expenses }, { rerender, msgKey: msg });
      const ef = {
        name: field({ label: t('pricing.expName'), name: 'expName', required: true }),
        amount: field({ label: t('pricing.expAmount'), name: 'expAmount', type: 'number', required: true, attrs: { min: 0, step: 'any', inputmode: 'decimal' } }),
        category: field({ label: t('pricing.expCategory'), name: 'expCategory', value: 'material', options: EXPENSE_CATEGORIES.map((k) => ({ value: k, label: t('pricing.cat.' + k) })) }),
        kind: field({ label: t('pricing.expKind'), name: 'expKind', value: 'per-job', options: ['per-job', 'monthly'].map((k) => ({ value: k, label: t('pricing.kind.' + k) })) }),
      };
      const list = p.expenses.length === 0 ? emptyState(t('pricing.noExpenses'), t('pricing.noExpensesText'))
        : h('ul', { class: 'list' }, p.expenses.map((x) => h('li', { class: 'list__item' }, h('div', null, h('strong', null, x.name), h('span', { class: 'tag tag--muted' }, t('pricing.cat.' + (x.category || 'other'))), h('p', { class: 'muted' }, `${rmFmt(x.amount)} · ${t('pricing.kind.' + x.kind)}`)),
            h('button', { class: 'btn btn--danger', type: 'button', onClick: () => setExpenses(p.expenses.filter((y) => y.id !== x.id), 'pricing.expenseRemoved') }, t('common.delete')))));
      const expForm = h('form', { class: 'subform', novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const r = validateExpense({ name: ef.name.control.value, amount: ef.amount.control.value, kind: ef.kind.control.value, category: ef.category.control.value });
        Object.entries(ef).forEach(([k, x]) => x.setError(errText(r.errors[k])));
        if (!r.ok) return ef[Object.keys(r.errors)[0]].control.focus();
        setExpenses([...p.expenses, { id: uid('exp'), ...r.value }], 'pricing.expenseSaved'); } },
        h('div', { class: 'field-grid field-grid--2' }, ef.name.el, ef.amount.el, ef.category.el, ef.kind.el), h('button', { class: 'btn', type: 'submit' }, t('pricing.addExpense')));

      root.append(h('div', { class: 'workspace' },
        h('div', { class: 'workspace__main' }, card(t('pricing.sectionTime'), inputsForm), card(t('pricing.expenses'), list, expForm)),
        h('aside', { class: 'workspace__side', 'aria-label': t('pricing.result') }, h('div', { class: 'card card--raised result-panel' }, h('h2', { class: 'card__title' }, t('pricing.result')), live, result))));
      draw();
      return root;
    },
  };
}
