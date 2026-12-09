import { h } from '../../components/dom.js';
import { card, emptyState, banner, accordion } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { t } from '../../i18n/index.js';
import { uid } from '../../core/id.js';
import { validatePortfolio, validateRealWork } from '../../core/validation.js';
import { missingOfferFields } from '../../engines/offer.js';
import { renderPortfolioHtml, renderPortfolioText, missingPortfolioFields } from '../../engines/portfolio.js';
import { noProjectCard, saveModule } from '../shared.js';

// Build the data object the export engine needs from the saved project.
export function exportData(project, profileName) {
  const p = project.portfolio ?? {};
  const skills = (project.skills?.skills ?? []).filter((s) => (p.skillIds ?? []).includes(s.id));
  const offerOk = p.includeOffer && project.offer && missingOfferFields(project.offer).length === 0;
  return { displayName: p.displayName || profileName, headline: p.headline, summary: p.summary, contact: p.contact, skills,
    offer: offerOk ? { serviceName: project.offer.serviceName, description: project.offer.description || project.offer.scope } : null,
    sample: p.sample?.title ? p.sample : null, realWork: p.realWork ?? [] };
}

export function portfolioModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const root = h('div', null, h('h1', null, t('portfolio.title')));
      if (!project) return (root.append(noProjectCard()), root);
      const p = project.portfolio ?? { realWork: [], skillIds: [], includeOffer: true, sample: {} };
      const profile = store.activeProfile();
      root.append(h('p', { class: 'lead' }, t('portfolio.intro')));
      const skills = project.skills?.skills ?? [];
      const offerOk = project.offer && missingOfferFields(project.offer).length === 0;

      const f = {
        displayName: field({ label: t('portfolio.displayName'), name: 'displayName', value: p.displayName ?? profile?.name ?? '', required: true }),
        headline: field({ label: t('portfolio.headline'), name: 'headline', value: p.headline ?? '', required: true, hint: t('portfolio.headlineHint') }),
        summary: field({ label: t('portfolio.summary'), name: 'summary', type: 'textarea', value: p.summary ?? '' }),
        contact: field({ label: t('portfolio.contact'), name: 'contact', value: p.contact ?? '', hint: t('portfolio.contactHint') }),
        sampleTitle: field({ label: t('portfolio.sampleTitle'), name: 'sampleTitle', value: p.sample?.title ?? '' }),
        sampleBrief: field({ label: t('portfolio.sampleBrief'), name: 'sampleBrief', type: 'textarea', value: p.sample?.brief ?? '' }),
        sampleApproach: field({ label: t('portfolio.sampleApproach'), name: 'sampleApproach', type: 'textarea', value: p.sample?.approach ?? '' }),
      };
      const checks = skills.map((s) => { const id = `sk_${s.id}`; const cb = h('input', { type: 'checkbox', id, value: s.id, checked: (p.skillIds ?? []).includes(s.id) });
        return { cb, el: h('div', { class: 'check' }, cb, h('label', { for: id }, `${s.name} (${t('scanner.evidence.' + s.evidenceStatus)})`)) }; });
      const offerCb = h('input', { type: 'checkbox', id: 'inc_offer', checked: p.includeOffer !== false && offerOk, disabled: !offerOk });

      const form = h('form', { novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const r = validatePortfolio({ displayName: f.displayName.control.value, headline: f.headline.control.value, summary: f.summary.control.value, contact: f.contact.control.value,
          skillIds: checks.filter((c) => c.cb.checked).map((c) => c.cb.value), includeOffer: offerCb.checked,
          sample: { title: f.sampleTitle.control.value, brief: f.sampleBrief.control.value, approach: f.sampleApproach.control.value } });
        Object.entries(f).forEach(([k, x]) => x.setError(errText(r.errors[k])));
        if (!r.ok) return f[Object.keys(r.errors)[0]].control.focus();
        saveModule(store, project, 'portfolio', { ...r.value, realWork: p.realWork ?? [], updatedAt: new Date().toISOString() }, { rerender, msgKey: 'portfolio.saved' }); } },
        card(t('portfolio.sectionAbout'), f.displayName.el, f.headline.el, f.summary.el, f.contact.el),
        card(t('portfolio.skills'), skills.length ? h('fieldset', null, h('legend', { class: 'sr-only' }, t('portfolio.skills')), ...checks.map((c) => c.el)) : h('p', { class: 'muted' }, t('portfolio.noSkills')),
          h('div', { class: 'check' }, offerCb, h('label', { for: 'inc_offer' }, t('portfolio.includeOffer'))), offerOk ? null : h('p', { class: 'muted' }, t('portfolio.noOffer'))),
        card(t('portfolio.sample'), banner(t('portfolio.sampleNotice'), 'info'), f.sampleTitle.el, f.sampleBrief.el, f.sampleApproach.el),
        h('button', { class: 'btn btn--primary', type: 'submit' }, t('portfolio.save')));
      root.append(form);

      // ---- real client work (self-reported, consent required) ----
      const rf = { title: field({ label: t('portfolio.realTitle'), name: 'realTitle', required: true }), description: field({ label: t('portfolio.realDesc'), name: 'realDesc', type: 'textarea', required: true }) };
      const consent = h('input', { type: 'checkbox', id: 'real_consent' });
      const consentMsg = h('div', { class: 'field__hint' });
      const setReal = (realWork, msg) => saveModule(store, project, 'portfolio', { ...p, realWork }, { rerender, msgKey: msg });
      const list = (p.realWork ?? []).length === 0 ? emptyState('', t('portfolio.noReal'))
        : h('ul', { class: 'list' }, p.realWork.map((w) => h('li', { class: 'list__item' }, h('div', null, h('strong', null, w.title), h('p', { class: 'muted' }, w.description), h('p', { class: 'muted' }, t('portfolio.realLabel'))),
            h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => { if (await confirmDialog({ title: t('match.removeConfirmTitle'), message: t('match.removeConfirmMsg', { title: w.title }), confirmLabel: t('match.removeIdea'), danger: true })) setReal(p.realWork.filter((x) => x.id !== w.id), 'portfolio.realRemoved'); } }, t('common.delete')))));
      const realForm = h('form', { class: 'subform', novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const r = validateRealWork({ title: rf.title.control.value, description: rf.description.control.value, consent: consent.checked });
        Object.entries(rf).forEach(([k, x]) => x.setError(errText(r.errors[k === 'title' ? 'title' : 'description'])));
        consentMsg.textContent = errText(r.errors.consent); consentMsg.className = r.errors.consent ? 'field__error' : 'field__hint';
        if (!r.ok) return (r.errors.title ? rf.title.control : r.errors.description ? rf.description.control : consent).focus();
        setReal([...(p.realWork ?? []), { id: uid('real'), ...r.value }], 'portfolio.realSaved'); } },
        rf.title.el, rf.description.el, h('div', { class: 'check' }, consent, h('label', { for: 'real_consent' }, t('portfolio.realConsent'))), consentMsg,
        h('button', { class: 'btn', type: 'submit' }, t('portfolio.addReal')));
      root.append(h('div', { class: 'spacer' }), card(t('portfolio.real'), banner(t('portfolio.realNotice'), 'info'), list, realForm));

      // ---- export ----
      const saved = project.portfolio && missingPortfolioFields(project.portfolio).length === 0;
      if (!saved) { root.append(card(t('portfolio.export'), h('p', null, t('portfolio.needBasics')))); return root; }
      const data = exportData(project, profile?.name);
      const textOut = renderPortfolioText(data, t);
      const area = h('textarea', { readonly: true, rows: 12, 'aria-label': t('portfolio.preview') }); area.value = textOut;
      root.append(card(t('portfolio.export'), h('div', { class: 'row' },
        h('button', { class: 'btn btn--primary', type: 'button', onClick: () => {
          const blob = new Blob([renderPortfolioHtml(data, t)], { type: 'text/html' }); const url = URL.createObjectURL(blob);
          const a = h('a', { href: url, download: 'sidequest-portfolio.html' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); } }, t('portfolio.downloadHtml')),
        h('button', { class: 'btn', type: 'button', onClick: async () => { try { await navigator.clipboard.writeText(textOut); notify(t('portfolio.copied'), 'success'); } catch { area.select(); notify(t('portfolio.copyFail'), 'error'); } } }, t('portfolio.copyText'))),
        h('h3', null, t('portfolio.preview')), area));
      return root;
    },
  };
}
