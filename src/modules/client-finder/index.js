import { h } from '../../components/dom.js';
import { card, emptyState, banner, accordion } from '../../components/cards.js';
import { icon } from '../../components/icons.js';
import { uid } from '../../core/id.js';
import { validateProspect } from '../../core/validation.js';
import { filterProspects, prospectToLead, distinct, searchLinks, prospectMessage, whatsappLink } from '../../engines/prospects.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { t } from '../../i18n/index.js';
import { validateOutreach } from '../../core/validation.js';
import { CHANNELS, DEFAULT_TEMPLATES, TEMPLATE_KINDS, GENERIC_PROSPECT_TYPES } from '../../data/outreach.js';
import { SERVICE_CATALOGUE, MAP_PLACES, GENERIC_MAP_PLACES } from '../../data/service-catalogue.js';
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

// Search words for Google Maps: kinds of places for the chosen service (catalogue), else a generic list.
export function mapPlaces(project) {
  const chosen = project.opportunities?.suggestions?.find((s) => s.selected && s.serviceId);
  return (chosen && MAP_PLACES[chosen.serviceId]) || GENERIC_MAP_PLACES;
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
      root.append(h('p', { class: 'lead' }, t('finder.intro')), banner(t('finder.employer'), 'info'));
      const rulesAcc = accordion(t('finder.rulesTitle'), h('ul', null, [1, 2, 3, 4, 5].map((i) => h('li', null, t('finder.rule' + i)))), { iconName: 'alert' });
      const channelsAcc = accordion(t('finder.channels'), CHANNELS.map((c) => h('div', { class: 'channel' }, h('h3', null, c.name),
        h('p', null, h('strong', null, t('finder.how') + ': '), c.how), h('p', null, h('strong', null, t('finder.caution') + ': '), c.caution))), { iconName: 'finder' });


      // ---- B1: build a Google / Google Maps search the user opens themselves; quick-add what they judge relevant ----
      // outreach is written from three places (area, checklist, templates): always merge into the latest stored copy
      const latestOutreach = () => store.activeProject()?.outreach ?? project.outreach ?? { vars: {}, templates: [], checks: {} };
      function searchCard() {
        const outreach = latestOutreach();
        const places = mapPlaces(project);
        const types = [...new Set([...places, ...prospectTypes(project)])];
        const listId = `stypes_${uid('d')}`;
        const type = field({ label: t('finder.searchType'), name: 'searchType', value: places[0], hint: t('finder.searchTypeHint'), attrs: { list: listId } });
        type.el.append(h('div', { class: 'row chips-row', role: 'group', 'aria-label': t('finder.searchPlaces') }, places.map((x) => h('button', { type: 'button', class: 'btn chip', onClick: () => { type.control.value = x; type.control.dispatchEvent(new Event('input')); } }, x))));
        const area = field({ label: t('finder.searchArea'), name: 'searchArea', value: outreach.area ?? '', hint: t('finder.searchAreaHint') });
        const links = h('div');
        const draw = () => {
          const l = searchLinks(type.control.value, area.control.value);
          links.replaceChildren(!l ? h('p', { class: 'muted' }, t('finder.searchNeedType')) : h('div', null, h('p', { class: 'muted' }, t('finder.searchQuery', { q: l.query })),
            h('div', { class: 'row' },
              h('a', { class: 'btn btn--primary', href: l.maps, target: '_blank', rel: 'noopener noreferrer' }, icon('finder', 16), t('finder.openMaps'), h('span', { class: 'sr-only' }, ` ${t('finder.newTab')}`)),
              h('a', { class: 'btn', href: l.web, target: '_blank', rel: 'noopener noreferrer' }, t('finder.openWeb'), h('span', { class: 'sr-only' }, ` ${t('finder.newTab')}`)))));
        };
        type.control.addEventListener('input', draw); area.control.addEventListener('input', draw);
        area.control.addEventListener('change', () => { store.setModule(project.id, 'outreach', { ...latestOutreach(), area: area.control.value.trim().slice(0, 60) }); });
        // quick add: name only; category = the searched type, source = where they found it
        const qName = field({ label: t('finder.pName'), name: 'quickName', required: true });
        const qSource = field({ label: t('finder.pSource'), name: 'quickSource', value: t('finder.srcMaps'), options: [t('finder.srcMaps'), t('finder.srcWeb')].map((x) => ({ value: x, label: x })) });
        const quick = h('form', { class: 'quick-add', novalidate: true, 'aria-label': t('finder.quickAdd'), onSubmit: (e) => {
          e.preventDefault();
          const r = validateProspect({ name: qName.control.value, category: type.control.value, source: qSource.control.value, notes: area.control.value ? area.control.value.trim() : '' });
          qName.setError(errText(r.errors.name)); if (!r.ok) return qName.control.focus();
          saveModule(store, project, 'prospects', [...(project.prospects ?? []), { id: uid('prospect'), ...r.value, createdAt: new Date().toISOString(), moved: false }], { rerender, msgKey: 'finder.prospectSaved' }); } },
          h('h3', null, t('finder.quickAdd')), h('div', { class: 'field-grid field-grid--2' }, qName.el, qSource.el), h('button', { class: 'btn', type: 'submit' }, icon('plus', 16), t('finder.quickAddBtn')));
        draw();
        return card(t('finder.searchTitle'), h('p', { class: 'muted' }, t('finder.searchIntro')), h('div', { class: 'field-grid field-grid--2' }, type.el, area.el), h('datalist', { id: listId }, types.map((x) => h('option', { value: x }))), links, quick);
      }

      function prospectWorkspace() {
        const prospects = project.prospects ?? [];
        const flt = { q: '', category: '', source: '', showMoved: false };
        const listHost = h('div'); const formHost = h('div');
        const categories = () => distinct(prospects, 'category');
        const sources = [t('finder.srcMaps'), t('finder.srcWeb'), ...CHANNELS.map((c) => c.name), t('finder.sourceOther')];
        const setProspects = (next, msgKey) => saveModule(store, project, 'prospects', next, { rerender, msgKey });
        const q = field({ label: t('finder.search'), name: 'prospectSearch' });
        const catSel = field({ label: t('finder.pCategory'), name: 'prospectFilterCategory', options: [{ value: '', label: t('finder.allCategories') }, ...categories().map((c) => ({ value: c, label: c }))] });
        const srcSel = field({ label: t('finder.pSource'), name: 'prospectFilterSource', options: [{ value: '', label: t('finder.allSources') }, ...distinct(prospects, 'source').map((c) => ({ value: c, label: c }))] });
        const movedCb = h('input', { type: 'checkbox', id: 'show_moved' });
        const draw = () => {
          flt.q = q.control.value; flt.category = catSel.control.value; flt.source = srcSel.control.value; flt.showMoved = movedCb.checked;
          const shown = filterProspects(prospects, flt);
          listHost.replaceChildren(prospects.length === 0 ? emptyState(t('finder.noProspects'), t('finder.noProspectsText'))
            : shown.length === 0 ? h('p', { class: 'muted' }, t('finder.noMatch'))
            : h('ul', { class: 'list prospects' }, shown.map((x) => h('li', { class: `list__item${x.moved ? ' is-moved' : ''}` },
                h('div', null, h('strong', null, x.name), x.category ? h('span', { class: 'tag tag--muted' }, x.category) : null, x.source ? h('span', { class: 'tag tag--muted' }, x.source) : null, x.phone ? h('span', { class: 'tag tag--muted' }, `+${x.phone}`) : null,
                  x.moved ? h('span', { class: 'tag tag--ok' }, icon('check', 12), t('finder.moved')) : null, x.notes ? h('p', { class: 'muted' }, x.notes) : null),
                h('div', { class: 'row' },
                  h('button', { class: 'btn btn--primary', type: 'button', onClick: () => openMessage(x) }, icon('finder', 16), t('finder.writeMsg')),
                  x.moved ? null : h('button', { class: 'btn', type: 'button', onClick: () => moveToTracker(x) }, t('finder.moveToTracker'), icon('chevronRight', 16)),
                  h('button', { class: 'btn', type: 'button', onClick: () => openForm(x) }, t('common.edit')),
                  h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => { if (await confirmDialog({ title: t('finder.deleteProspectTitle'), message: t('tracker.deleteMsg', { name: x.name }), confirmLabel: t('common.delete'), danger: true })) setProspects(prospects.filter((y) => y.id !== x.id), 'finder.prospectDeleted'); } }, t('common.delete')))))));
          countEl.textContent = t('finder.count', { shown: shown.length, total: prospects.length });
        };
        const countEl = h('p', { class: 'muted', role: 'status' });
        [q, catSel, srcSel].forEach((x) => x.control.addEventListener('input', draw)); movedCb.addEventListener('change', draw);

        const moveToTracker = (x, status = 'new') => {
          const now = new Date().toISOString();
          store.setModule(project.id, 'leads', [...(project.leads ?? []), prospectToLead(x, uid('lead'), now, status)]);
          const r = store.setModule(project.id, 'prospects', prospects.map((y) => (y.id === x.id ? { ...y, moved: true } : y)));
          if (!r.ok) notify(t('common.saveFailed'), 'error'); else notify(t(status === 'contacted' ? 'finder.sentMoved' : 'finder.prospectMoved', { name: x.name }), 'success');
          rerender();
        };
        // "Tulis mesej": a message filled from data the user already has; the user copies it or opens WhatsApp and presses Send.
        const openMessage = (x) => {
          const out = latestOutreach();
          const tplOf = (kind) => (out.templates ?? []).find((y) => y.kind === kind)?.body || DEFAULT_TEMPLATES[kind];
          const kindSel = field({ label: t('finder.msgKind'), name: 'msgKind', value: 'initial', options: TEMPLATE_KINDS.map((k) => ({ value: k, label: t('finder.tpl.' + k) })) });
          const box = field({ label: t('finder.msgText', { name: x.name }), name: 'msgText', type: 'textarea' }); box.control.rows = 9;
          const warn = h('div'); const wa = h('a', { class: 'btn btn--primary', target: '_blank', rel: 'noopener noreferrer' }, t('finder.openWa'), h('span', { class: 'sr-only' }, ` ${t('finder.newTab')}`));
          const refresh = () => {
            const blanks = [...new Set([...box.control.value.matchAll(/\[(\w+)\]/g)].map((m) => m[1]))];
            warn.replaceChildren(blanks.length ? banner(t('finder.msgBlanks', { items: blanks.map((k) => `[${k}]`).join(', ') }), 'info') : '');
            wa.href = whatsappLink(box.control.value, x.phone);
          };
          const fill = () => { box.control.value = prospectMessage({ template: tplOf(kindSel.control.value), prospect: x, profileName: profile?.name, offer: project.offer ?? {}, vars: out.vars ?? {} }).text; refresh(); };
          kindSel.control.addEventListener('change', fill); box.control.addEventListener('input', refresh);
          fill();
          formHost.replaceChildren(h('section', { class: 'subform msg', 'aria-label': t('finder.writeMsg') },
            h('h3', null, t('finder.writeMsgTo', { name: x.name })), h('p', { class: 'muted' }, t(x.phone ? 'finder.msgNoteNumber' : 'finder.msgNote')),
            kindSel.el, box.el, warn,
            h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onClick: () => copy(box.control.value, 'finder.copied', 'finder.copyFail', box.control) }, t('finder.copyMsg')), wa),
            x.moved ? h('p', { class: 'muted' }, t('finder.msgAlreadyTracker')) : h('div', { class: 'msg__sent' }, h('button', { class: 'btn btn--accent', type: 'button', 'aria-describedby': `sent_${x.id}`, onClick: () => moveToTracker(x, 'contacted') }, icon('check', 16), t('finder.iSent')), h('p', { class: 'muted', id: `sent_${x.id}` }, t('finder.iSentHint'))),
            h('div', { class: 'row' }, h('button', { class: 'btn btn--ghost', type: 'button', onClick: () => formHost.replaceChildren() }, t('common.close')))));
          formHost.scrollIntoView({ block: 'start' }); kindSel.control.focus({ preventScroll: true });
        };
        const openForm = (existing) => {
          const v = existing ?? { name: '', category: '', source: '', notes: '', phone: '' };
          const listId = `cats_${uid('d')}`;
          const f = { name: field({ label: t('finder.pName'), name: 'name', value: v.name, required: true }),
            category: field({ label: t('finder.pCategory'), name: 'category', value: v.category, hint: t('finder.pCategoryHint'), attrs: { list: listId } }),
            source: field({ label: t('finder.pSource'), name: 'source', value: v.source, options: [{ value: '', label: '—' }, ...sources.map((c) => ({ value: c, label: c })), ...(v.source && !sources.includes(v.source) ? [{ value: v.source, label: v.source }] : [])] }),
            phone: field({ label: t('finder.pPhone'), name: 'phone', type: 'tel', value: v.phone ?? '', hint: t('finder.pPhoneHint'), attrs: { inputmode: 'tel', autocomplete: 'off' } }),
            notes: field({ label: t('finder.pNotes'), name: 'notes', type: 'textarea', value: v.notes }) };
          const dl = h('datalist', { id: listId }, [...new Set([...prospectTypes(project), ...categories()])].map((x) => h('option', { value: x })));
          formHost.replaceChildren(h('form', { class: 'subform', novalidate: true, 'aria-label': t('finder.addProspect'), onSubmit: (e) => {
            e.preventDefault();
            const r = validateProspect(Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.control.value])));
            Object.entries(f).forEach(([k, x]) => x.setError(errText(r.errors[k]))); if (!r.ok) return f[Object.keys(r.errors)[0]].control.focus();
            setProspects(existing ? prospects.map((y) => (y.id === existing.id ? { ...y, ...r.value } : y)) : [...prospects, { id: uid('prospect'), ...r.value, createdAt: new Date().toISOString(), moved: false }], 'finder.prospectSaved'); } },
            h('h3', null, existing ? t('common.edit') : t('finder.addProspect')), h('div', { class: 'field-grid field-grid--2' }, f.name.el, f.category.el, f.source.el, f.phone.el), f.notes.el, dl,
            h('div', { class: 'row' }, h('button', { class: 'btn btn--primary', type: 'submit' }, t('common.save')), h('button', { class: 'btn', type: 'button', onClick: () => formHost.replaceChildren() }, t('common.cancel')))));
          formHost.querySelector('input')?.focus();
        };
        const body = [h('p', { class: 'muted' }, t('finder.prospectsIntro')), formHost,
          prospects.length ? h('div', { class: 'field-grid field-grid--3 filters' }, q.el, catSel.el, srcSel.el) : null,
          prospects.length ? h('div', { class: 'check' }, movedCb, h('label', { for: 'show_moved' }, t('finder.showMoved'))) : null, countEl, listHost,
          h('button', { class: 'btn btn--primary', type: 'button', onClick: () => openForm(null) }, icon('plus', 16), t('finder.addProspect'))];
        draw();
        return card(t('finder.prospectsTitle'), ...body);
      }

      function checklistCard() {
        const outreach = project.outreach ?? { vars: {}, templates: [], checks: {} };
        const current = { ...(outreach.checks ?? {}) }; // updated on every tick so two quick ticks never overwrite each other
        const items = [1, 2, 3, 4, 5].map((i) => { const id = `chk_${i}`; const cb = h('input', { type: 'checkbox', id, checked: Boolean(current[i]), onChange: () => {
          if (cb.checked) current[i] = true; else delete current[i];
          const r = store.setModule(project.id, 'outreach', { ...latestOutreach(), checks: { ...current } }); if (!r.ok) notify(t('common.saveFailed'), 'error'); } });
          return h('div', { class: 'check' }, cb, h('label', { for: id }, t('finder.check.' + i))); });
        return card(t('finder.checklistTitle'), h('p', { class: 'muted' }, t('finder.checklistHint')), ...items);
      }

      // ---- prospect records (manual; never scraped or invented) ----
      root.append(searchCard());
      root.append(prospectWorkspace());
      root.append(checklistCard());
      root.append(rulesAcc, channelsAcc);

      // ---- templates ----
      const o = project.offer ?? {};
      const saved = project.outreach ?? { vars: {}, templates: [], checks: {} };
      const vars = { nama: '', pengirim: profile?.name ?? '', perkhidmatan: o.serviceName ?? '', pelanggan: o.customer ?? '', masalah: o.problem ?? '', ...saved.vars };
      const vf = Object.fromEntries(Object.keys(vars).map((k) => [k, field({ label: t('finder.var.' + k), name: k, value: vars[k] })]));
      const tplState = TEMPLATE_KINDS.map((kind) => saved.templates.find((x) => x.kind === kind) ?? { kind, body: DEFAULT_TEMPLATES[kind], edited: false });
      const tf = tplState.map((tpl) => ({ tpl, f: field({ label: t('finder.tpl.' + tpl.kind), name: 'tpl_' + tpl.kind, type: 'textarea', value: tpl.body }) }));
      tf.forEach(({ f }) => { f.control.rows = 9; });
      const readVars = () => Object.fromEntries(Object.entries(vf).map(([k, x]) => [k, x.control.value]));
      const readTemplates = () => tf.map(({ tpl, f }) => ({ kind: tpl.kind, body: f.control.value, edited: f.control.value.trim() !== DEFAULT_TEMPLATES[tpl.kind].trim() }));

      const form = h('form', { novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const latest = latestOutreach();
        const r = validateOutreach({ vars: readVars(), templates: readTemplates(), checks: latest.checks ?? {} });
        Object.entries(vf).forEach(([k, x]) => x.setError(errText(r.errors[k])));
        tf.forEach(({ f }, i) => f.setError(errText(r.errors['tpl' + i])));
        if (!r.ok) return;
        saveModule(store, project, 'outreach', { ...r.value, ...(latest.area ? { area: latest.area } : {}) }, { rerender, msgKey: 'finder.saved' }); } },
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
