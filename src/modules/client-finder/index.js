import { h } from '../../components/dom.js';
import { banner, accordion } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { t } from '../../i18n/index.js';
import { validateOutreach } from '../../core/validation.js';
import { CHANNELS, DEFAULT_TEMPLATES, TEMPLATE_KINDS, GENERIC_PROSPECT_TYPES } from '../../data/outreach.js';
import { SERVICE_CATALOGUE } from '../../data/service-catalogue.js';
import { fillTemplate, buildPrompt, PROMPT_KINDS } from '../../engines/prompt.js';
import { noProjectCard, saveModule } from '../shared.js';

// Prospect types come only from the user's own offer/idea plus the catalogue's typical customer types.
export function prospectTypes(project) {
  const out = [];
  if (project.offer?.customer) out.push(project.offer.customer);
  const chosen = project.opportunities?.suggestions?.find((s) => s.selected && s.serviceId);
  const svc = chosen && SERVICE_CATALOGUE.find((x) => x.id === chosen.serviceId);
  if (svc) out.push(...svc.customers);
  return [...new Set(out.length ? out : GENERIC_PROSPECT_TYPES)];
}

async function copy(text, okKey, failKey, area) {
  try { await navigator.clipboard.writeText(text); notify(t(okKey), 'success'); }
  catch { area?.select(); notify(t(failKey), 'error'); }
}

export function clientFinderModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const profile = store.activeProfile();
      const root = h('div', null, h('h1', null, t('finder.title')));
      if (!project) return (root.append(noProjectCard()), root);
      root.append(h('p', { class: 'lead' }, t('finder.intro')), banner(t('finder.employer'), 'info'),
        accordion(t('finder.rulesTitle'), h('ul', null, [1, 2, 3, 4, 5].map((i) => h('li', null, t('finder.rule' + i)))), { open: true, iconName: 'alert' }),
        accordion(t('finder.prospects'), [h('p', { class: 'muted' }, t('finder.prospectsHint')), h('ul', null, prospectTypes(project).map((x) => h('li', null, x)))], { iconName: 'ideas' }),
        accordion(t('finder.channels'), CHANNELS.map((c) => h('div', { class: 'channel' }, h('h3', null, c.name),
          h('p', null, h('strong', null, t('finder.how') + ': '), c.how), h('p', null, h('strong', null, t('finder.caution') + ': '), c.caution))), { iconName: 'finder' }));

      // ---- templates ----
      const o = project.offer ?? {};
      const saved = project.outreach ?? { vars: {}, templates: [] };
      const vars = { nama: '', pengirim: profile?.name ?? '', perkhidmatan: o.serviceName ?? '', pelanggan: o.customer ?? '', masalah: o.problem ?? '', ...saved.vars };
      const vf = Object.fromEntries(Object.keys(vars).map((k) => [k, field({ label: t('finder.var.' + k), name: k, value: vars[k] })]));
      const tplState = TEMPLATE_KINDS.map((kind) => saved.templates.find((x) => x.kind === kind) ?? { kind, body: DEFAULT_TEMPLATES[kind], edited: false });
      const tf = tplState.map((tpl) => ({ tpl, f: field({ label: t('finder.tpl.' + tpl.kind), name: 'tpl_' + tpl.kind, type: 'textarea', value: tpl.body }) }));
      tf.forEach(({ f }) => { f.control.rows = 9; });
      const readVars = () => Object.fromEntries(Object.entries(vf).map(([k, x]) => [k, x.control.value]));
      const readTemplates = () => tf.map(({ tpl, f }) => ({ kind: tpl.kind, body: f.control.value, edited: f.control.value.trim() !== DEFAULT_TEMPLATES[tpl.kind].trim() }));

      const form = h('form', { novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const r = validateOutreach({ vars: readVars(), templates: readTemplates() });
        Object.entries(vf).forEach(([k, x]) => x.setError(errText(r.errors[k])));
        tf.forEach(({ f }, i) => f.setError(errText(r.errors['tpl' + i])));
        if (!r.ok) return;
        saveModule(store, project, 'outreach', r.value, { rerender, msgKey: 'finder.saved' }); } },
        h('p', null, t('finder.templatesIntro')), ...Object.values(vf).map((x) => x.el),
        ...tf.map(({ tpl, f }) => h('div', { class: 'tpl' }, f.el, h('div', { class: 'row' },
          h('button', { class: 'btn', type: 'button', onClick: () => copy(fillTemplate(f.control.value, readVars()), 'finder.copied', 'finder.copyFail', f.control) }, `${t('finder.copy')}: ${t('finder.tpl.' + tpl.kind)}`),
          h('button', { class: 'btn', type: 'button', onClick: async () => {
            if (f.control.value.trim() !== DEFAULT_TEMPLATES[tpl.kind].trim() && !(await confirmDialog({ title: t('finder.resetConfirmTitle'), message: t('finder.resetConfirmMsg'), confirmLabel: t('finder.resetTpl') }))) return;
            f.control.value = DEFAULT_TEMPLATES[tpl.kind]; } }, t('finder.resetTpl'))))),
        h('p', { class: 'muted' }, t('finder.followHint')), h('button', { class: 'btn btn--primary', type: 'submit' }, t('finder.save')));
      root.append(accordion(t('finder.templates'), form, { open: true, iconName: 'offer' }));

      // ---- prompt workflow (copy/paste only) ----
      const kindSel = field({ label: t('prompt.kind'), name: 'promptKind', value: 'offer-improve', options: PROMPT_KINDS.map((k) => ({ value: k, label: t('prompt.kind.' + k) })) });
      const out = field({ label: t('prompt.out'), name: 'promptOut', type: 'textarea' }); out.control.rows = 12;
      const ctx = () => ({ skills: project.skills?.skills ?? [], offer: project.offer });
      const refresh = () => { out.control.value = buildPrompt(kindSel.control.value, ctx(), t); };
      kindSel.control.addEventListener('change', refresh); refresh();
      root.append(accordion(t('prompt.title'), [h('p', null, t('prompt.intro')), banner(t('prompt.privacy'), 'info'),
        project.offer ? null : h('p', { class: 'muted' }, t('prompt.needOffer')), kindSel.el, out.el,
        h('button', { class: 'btn btn--primary', type: 'button', onClick: () => copy(out.control.value, 'prompt.copied', 'finder.copyFail', out.control) }, t('prompt.copy'))], { iconName: 'ideas' }));
      return root;
    },
  };
}
