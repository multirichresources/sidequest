import { h } from '../../components/dom.js';
import { card, emptyState, banner } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { icon } from '../../components/icons.js';
import { t } from '../../i18n/index.js';
import { uid } from '../../core/id.js';
import { validatePortfolio, validateRealWork, validatePackage } from '../../core/validation.js';
import { missingOfferFields } from '../../engines/offer.js';
import { renderPortfolioHtml, renderPortfolioText, missingPortfolioFields } from '../../engines/portfolio.js';
import { noProjectCard, saveModule } from '../shared.js';

const MAX_PACKAGES = 5;
const rm = (n) => `RM${Number(n).toFixed(2)}`;

// Data the export engine (and the preview) needs: current form values + saved lists + the offer, when complete.
export function buildData(project, profileName, form = {}) {
  const p = { ...(project.portfolio ?? {}), ...form };
  const skills = (project.skills?.skills ?? []).filter((s) => (p.skillIds ?? []).includes(s.id));
  const offerOk = p.includeOffer && project.offer && missingOfferFields(project.offer).length === 0;
  return { displayName: p.displayName || profileName, headline: p.headline, summary: p.summary, contact: p.contact, skills,
    offer: offerOk ? { serviceName: project.offer.serviceName, description: project.offer.description || project.offer.scope, deliverables: project.offer.deliverables ?? [], turnaround: project.offer.turnaround } : null,
    packages: project.portfolio?.packages ?? [], sample: p.sample?.title ? p.sample : null, realWork: project.portfolio?.realWork ?? [] };
}
export const exportData = buildData;

// In-app preview that mirrors the exported profile (same data, same labels).
function previewNode(d) {
  if (!d.displayName?.trim() || !d.headline?.trim()) return h('p', { class: 'muted' }, t('portfolio.previewEmpty'));
  const sec = (title, ...kids) => h('section', { class: 'pf__sec' }, h('h3', null, title), ...kids);
  return h('article', { class: 'pf' },
    h('h2', { class: 'pf__name' }, d.displayName), h('p', { class: 'pf__headline' }, d.headline), d.summary ? h('p', null, d.summary) : null,
    d.skills?.length ? sec(t('portfolio.secSkills'), h('ul', null, d.skills.map((s) => h('li', null, `${s.name} — ${t('scanner.level.' + s.proficiency)} `, h('small', { class: 'muted' }, `(${t('scanner.evidence.' + s.evidenceStatus)})`))))) : null,
    d.offer ? sec(t('portfolio.secOffer'), h('strong', null, d.offer.serviceName), d.offer.deliverables?.length ? h('ul', null, d.offer.deliverables.map((x) => h('li', null, x))) : null, d.offer.turnaround ? h('p', { class: 'muted' }, d.offer.turnaround) : null) : null,
    d.packages?.length ? sec(t('portfolio.secPackages'), h('div', { class: 'pf__pkgs' }, d.packages.map((k) => h('div', { class: 'pf__pkg' }, h('strong', null, k.name), k.description ? h('p', null, k.description) : null, k.price !== '' && k.price != null ? h('p', { class: 'pf__price' }, rm(k.price)) : null)))) : null,
    d.sample ? sec(t('portfolio.secSample'), h('div', { class: 'pf__sample' }, h('p', { class: 'pf__label' }, t('portfolio.sampleLabel')), h('strong', null, d.sample.title), d.sample.brief ? h('p', null, d.sample.brief) : null, d.sample.approach ? h('p', null, d.sample.approach) : null)) : null,
    d.realWork?.length ? sec(t('portfolio.secReal'), d.realWork.map((w) => h('div', { class: 'pf__real' }, h('strong', null, w.title), h('p', null, w.description), h('p', { class: 'pf__label' }, t('portfolio.realLabel'))))) : null,
    d.contact ? sec(t('portfolio.secContact'), h('p', null, d.contact)) : null);
}

// Empty "add" forms stay folded behind one button until the user wants them (keeps the page short on a phone).
function reveal(label, form) {
  const host = h('div');
  host.append(h('button', { class: 'btn', type: 'button', onClick: () => { host.replaceChildren(form); form.querySelector('input, textarea')?.focus(); } }, icon('plus', 16), label));
  return host;
}

export function portfolioModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const root = h('div', null, h('h1', null, t('portfolio.title')));
      if (!project) return (root.append(noProjectCard()), root);
      const p = project.portfolio ?? { realWork: [], packages: [], skillIds: [], includeOffer: true, sample: {} };
      const profile = store.activeProfile();
      root.append(h('p', { class: 'lead' }, t('portfolio.intro')));
      if (project.portfolio?.autoDraft) root.append(banner(t('draft.banner'), 'info'));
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
      const formValues = () => ({ displayName: f.displayName.control.value.trim(), headline: f.headline.control.value.trim(), summary: f.summary.control.value.trim(), contact: f.contact.control.value.trim(),
        skillIds: checks.filter((c) => c.cb.checked).map((c) => c.cb.value), includeOffer: offerCb.checked,
        sample: { title: f.sampleTitle.control.value.trim(), brief: f.sampleBrief.control.value.trim(), approach: f.sampleApproach.control.value.trim() } });

      // ---- live preview + export (works from the current form values; saving is not required to export) ----
      const previewHost = h('div'); const exportRow = h('div', { class: 'row' });
      const drawPreview = () => {
        const d = buildData(project, profile?.name, formValues());
        previewHost.replaceChildren(previewNode(d));
        const ok = missingPortfolioFields({ displayName: d.displayName, headline: d.headline }).length === 0;
        exportRow.replaceChildren(ok ? h('button', { class: 'btn btn--primary', type: 'button', onClick: () => {
            const blob = new Blob([renderPortfolioHtml(buildData(project, profile?.name, formValues()), t)], { type: 'text/html' }); const url = URL.createObjectURL(blob);
            const a = h('a', { href: url, download: 'sidequest-portfolio.html' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); } }, t('portfolio.downloadHtml'))
          : null, ok ? h('button', { class: 'btn', type: 'button', onClick: async () => { try { await navigator.clipboard.writeText(renderPortfolioText(buildData(project, profile?.name, formValues()), t)); notify(t('portfolio.copied'), 'success'); } catch { notify(t('portfolio.copyFail'), 'error'); } } }, t('portfolio.copyText'))
          : h('p', { class: 'muted' }, t('portfolio.exportNeed')));
      };
      [...Object.values(f).map((x) => x.control), offerCb, ...checks.map((c) => c.cb)].forEach((el) => el.addEventListener('input', drawPreview));

      const main = h('form', { novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const r = validatePortfolio(formValues());
        Object.entries(f).forEach(([k, x]) => x.setError(errText(r.errors[k])));
        if (!r.ok) return f[Object.keys(r.errors)[0]].control.focus();
        saveModule(store, project, 'portfolio', { ...r.value, packages: p.packages ?? [], realWork: p.realWork ?? [], updatedAt: new Date().toISOString() }, { rerender, msgKey: 'portfolio.saved' }); } },
        card(t('portfolio.sectionAbout'), f.displayName.el, f.headline.el, f.summary.el, f.contact.el),
        card(t('portfolio.sectionService'), skills.length ? h('fieldset', null, h('legend', null, t('portfolio.skills')), ...checks.map((c) => c.el)) : h('p', { class: 'muted' }, t('portfolio.noSkills')),
          h('div', { class: 'check' }, offerCb, h('label', { for: 'inc_offer' }, t('portfolio.includeOffer'))), offerOk ? null : h('p', { class: 'muted' }, t('portfolio.noOffer'))),
        card(t('portfolio.sample'), banner(t('portfolio.sampleNotice'), 'info'), f.sampleTitle.el, f.sampleBrief.el, f.sampleApproach.el),
        h('button', { class: 'btn btn--primary', type: 'submit' }, t('portfolio.save')));

      // ---- packages (saved straight to the project) ----
      const setPortfolio = (patch, msg) => saveModule(store, project, 'portfolio', { ...p, ...patch }, { rerender, msgKey: msg });
      const pf = { name: field({ label: t('portfolio.pkgName'), name: 'pkgName', required: true }), description: field({ label: t('portfolio.pkgDesc'), name: 'pkgDesc', type: 'textarea' }),
        price: field({ label: t('portfolio.pkgPrice'), name: 'pkgPrice', type: 'number', attrs: { min: 0, step: 'any', inputmode: 'decimal' } }) };
      const pkgs = p.packages ?? [];
      const pkgList = pkgs.length === 0 ? h('p', { class: 'muted' }, t('portfolio.noPackages'))
        : h('ul', { class: 'list' }, pkgs.map((k) => h('li', { class: 'list__item' }, h('div', null, h('strong', null, k.name), k.price !== '' && k.price != null ? h('span', { class: 'tag tag--muted' }, rm(k.price)) : null, k.description ? h('p', { class: 'muted' }, k.description) : null),
          h('button', { class: 'btn btn--danger', type: 'button', onClick: () => setPortfolio({ packages: pkgs.filter((x) => x.id !== k.id) }, 'portfolio.pkgRemoved') }, t('common.delete')))));
      const pkgForm = pkgs.length >= MAX_PACKAGES ? h('p', { class: 'muted' }, t('portfolio.pkgMax')) : h('form', { class: 'subform', novalidate: true, onSubmit: (e) => {
        e.preventDefault(); const r = validatePackage({ name: pf.name.control.value, description: pf.description.control.value, price: pf.price.control.value });
        Object.entries(pf).forEach(([k, x]) => x.setError(errText(r.errors[k]))); if (!r.ok) return pf[Object.keys(r.errors)[0]].control.focus();
        setPortfolio({ packages: [...pkgs, { id: uid('pkg'), ...r.value }] }, 'portfolio.pkgSaved'); } }, pf.name.el, pf.description.el, pf.price.el, h('button', { class: 'btn', type: 'submit' }, icon('plus', 16), t('portfolio.addPackage')));
      const packagesCard = card(t('portfolio.sectionPackages'), h('p', { class: 'muted' }, t('portfolio.packagesHint')), pkgList, pkgs.length >= MAX_PACKAGES ? pkgForm : reveal(t('portfolio.addPackage'), pkgForm));

      // ---- real client work (self-reported, consent required) ----
      const rf = { title: field({ label: t('portfolio.realTitle'), name: 'realTitle', required: true }), description: field({ label: t('portfolio.realDesc'), name: 'realDesc', type: 'textarea', required: true }) };
      const consent = h('input', { type: 'checkbox', id: 'real_consent' }); const consentMsg = h('div', { class: 'field__hint' });
      const realList = (p.realWork ?? []).length === 0 ? emptyState('', t('portfolio.noReal'))
        : h('ul', { class: 'list' }, p.realWork.map((w) => h('li', { class: 'list__item' }, h('div', null, h('strong', null, w.title), h('p', { class: 'muted' }, w.description), h('p', { class: 'muted' }, t('portfolio.realLabel'))),
            h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => { if (await confirmDialog({ title: t('match.removeConfirmTitle'), message: t('match.removeConfirmMsg', { title: w.title }), confirmLabel: t('match.removeIdea'), danger: true })) setPortfolio({ realWork: p.realWork.filter((x) => x.id !== w.id) }, 'portfolio.realRemoved'); } }, t('common.delete')))));
      const realForm = h('form', { class: 'subform', novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const r = validateRealWork({ title: rf.title.control.value, description: rf.description.control.value, consent: consent.checked });
        Object.entries(rf).forEach(([k, x]) => x.setError(errText(r.errors[k === 'title' ? 'title' : 'description'])));
        consentMsg.textContent = errText(r.errors.consent); consentMsg.className = r.errors.consent ? 'field__error' : 'field__hint';
        if (!r.ok) return (r.errors.title ? rf.title.control : r.errors.description ? rf.description.control : consent).focus();
        setPortfolio({ realWork: [...(p.realWork ?? []), { id: uid('real'), ...r.value }] }, 'portfolio.realSaved'); } },
        rf.title.el, rf.description.el, h('div', { class: 'check' }, consent, h('label', { for: 'real_consent' }, t('portfolio.realConsent'))), consentMsg, h('button', { class: 'btn', type: 'submit' }, t('portfolio.addReal')));
      const realCard = card(t('portfolio.real'), banner(t('portfolio.realNotice'), 'info'), realList, reveal(t('portfolio.addReal'), realForm));

      root.append(h('div', { class: 'workspace' },
        h('div', { class: 'workspace__main' }, main, packagesCard, realCard),
        h('aside', { class: 'workspace__side', 'aria-label': t('portfolio.previewTitle') }, h('div', { class: 'card card--raised' }, h('h2', { class: 'card__title' }, t('portfolio.previewTitle')), h('p', { class: 'muted' }, t('portfolio.previewNote')), previewHost, h('h3', null, t('portfolio.export')), exportRow))));
      drawPreview();
      return root;
    },
  };
}
