import { h } from '../../components/dom.js';
import { card, emptyState, banner } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { icon } from '../../components/icons.js';
import { radarChart } from '../../components/charts.js';
import { scanReveal } from '../../components/scan-reveal.js';
import { t } from '../../i18n/index.js';
import { uid } from '../../core/id.js';
import { validateSkill, validateWorkProfile, parseEquipment } from '../../core/validation.js';
import { SKILL_CATEGORIES, PROFICIENCY_LEVELS, WORK_MODES, EVIDENCE_STATUSES } from '../../data/skill-categories.js';
import { SKILL_PRESETS } from '../../data/skill-presets.js';
import { skillSummary, scannerProgress, isRated } from '../../engines/skill-profile.js';
import { noProjectCard, saveModule } from '../shared.js';

export const emptyScanner = () => ({ skills: [], equipment: [], hoursPerWeek: null, workMode: null, startingCapital: null });

// UI-only wizard state: which of the 4 steps is open (reset when the project changes).
let step = null; let stepProject = null;
let scanNext = false; // play the scan animation once, right after the work profile is saved
let presetCat = 'digital'; // remembered so adding several skills in one category does not reset the picker

// Radio group styled as a segmented control; no option is pre-selected unless the user already chose one.
function segmented({ name, label, value, options }) {
  const fs = h('fieldset', { class: 'seg' }, h('legend', null, label), options.map((o) => h('label', null,
    h('input', { type: 'radio', name, value: o.value, checked: value != null && String(value) === String(o.value) }), h('span', null, String(o.value), h('small', null, o.caption)))));
  const msg = h('div', { class: 'field__hint', style: 'width:100%' });
  fs.append(msg);
  return { el: fs, get: () => fs.querySelector('input:checked')?.value ?? '', setError: (text) => { msg.textContent = text || ''; msg.className = text ? 'field__error' : 'field__hint'; text ? msg.setAttribute('role', 'alert') : msg.removeAttribute('role'); } };
}

export function skillScannerModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const root = h('div', null, h('h1', null, t('scanner.title')));
      if (!project) return (root.append(noProjectCard()), root);
      const data = project.skills ?? emptyScanner();
      const prog = scannerProgress(data);
      if (step == null || stepProject !== project.id) { step = prog.firstOpen; stepProject = project.id; }
      const go = (n) => { step = n; rerender(); };
      const persist = (next, msgKey, nextStep) => { if (nextStep) step = nextStep; return saveModule(store, project, 'skills', next, { rerender, msgKey }); };

      root.append(h('p', { class: 'lead' }, t('scanner.intro')));
      // ---- wizard progress ----
      const done = [prog.s1, prog.s2, prog.s3, prog.s4];
      root.append(h('ol', { class: 'wizard', 'aria-label': t('scanner.wizardLabel') }, [1, 2, 3, 4].map((n) => h('li', { class: `${step === n ? 'on' : ''} ${done[n - 1] ? 'ok' : ''}` },
        h('button', { type: 'button', 'aria-current': step === n ? 'step' : null, onClick: () => go(n) }, h('span', null, `${n}. ${t('scanner.step.' + n)}`),
          done[n - 1] ? h('small', null, h('span', { class: 'sr-only' }, ' '), t('scanner.stepDone')) : null)))));

      const nav = (...btns) => h('div', { class: 'row' }, ...btns);
      const back = (n) => h('button', { class: 'btn', type: 'button', onClick: () => go(n) }, t('scanner.back'));

      // =========================== STEP 1 — pick skills ===========================
      if (step === 1) {
        const catField = field({ label: t('scanner.category'), name: 'presetCategory', value: presetCat, options: SKILL_CATEGORIES.map((c) => ({ value: c, label: t('cat.' + c) })) });
        const chips = h('div', { class: 'preset-row', role: 'group', 'aria-label': t('scanner.presets') });
        const nameField = field({ label: t('scanner.skillName'), name: 'name', hint: t('scanner.skillNameHint') });
        const customField = field({ label: t('scanner.customCategory'), name: 'customCategory' });
        const has = (name) => data.skills.some((s) => s.name.trim().toLowerCase() === name.trim().toLowerCase());
        const addSkill = (input) => {
          const r = validateSkill({ proficiency: 3, experienceYears: 0, evidenceStatus: 'self-reported', evidenceNote: '', ...input, rated: false });
          if (!r.ok) return r;
          persist({ ...data, skills: [...data.skills, { id: uid('skill'), ...r.value }] }, 'scanner.skillSaved');
          return r;
        };
        const drawChips = () => {
          const cat = catField.control.value; chips.replaceChildren();
          for (const name of cat === 'custom' ? [] : SKILL_PRESETS[cat] ?? []) {
            const added = has(name);
            chips.append(h('button', { type: 'button', class: 'btn chip', 'aria-pressed': added ? 'true' : 'false', disabled: added, onClick: () => addSkill({ name, categoryId: cat }) },
              added ? icon('check', 14) : icon('plus', 14), name, added ? h('span', { class: 'sr-only' }, ` (${t('scanner.presetAdded')})`) : null));
          }
          customField.el.hidden = cat !== 'custom'; chips.hidden = cat === 'custom';
        };
        catField.control.addEventListener('change', () => { presetCat = catField.control.value; drawChips(); }); drawChips();
        const typed = h('form', { novalidate: true, onSubmit: (e) => {
          e.preventDefault();
          const r = addSkill({ name: nameField.control.value, categoryId: catField.control.value, customCategory: customField.control.value });
          nameField.setError(errText(r.errors?.name)); customField.setError(errText(r.errors?.customCategory));
          if (!r.ok) (r.errors.name ? nameField : customField).control.focus(); } },
          h('h3', null, t('scanner.orType')), nameField.el, customField.el, h('button', { class: 'btn', type: 'submit' }, icon('plus', 16), t('scanner.addSkill')));

        const holder = h('div');
        const quick = (existing) => {
          const f = { name: field({ label: t('scanner.skillName'), name: 'name', value: existing.name, required: true }),
            categoryId: field({ label: t('scanner.category'), name: 'categoryId', value: existing.categoryId, options: SKILL_CATEGORIES.map((c) => ({ value: c, label: t('cat.' + c) })) }),
            customCategory: field({ label: t('scanner.customCategory'), name: 'customCategory', value: existing.customCategory }) };
          const sync = () => { f.customCategory.el.hidden = f.categoryId.control.value !== 'custom'; }; f.categoryId.control.addEventListener('change', sync); sync();
          return h('form', { class: 'subform', novalidate: true, 'aria-label': t('scanner.editSkill'), onSubmit: (e) => {
            e.preventDefault();
            const r = validateSkill({ ...existing, name: f.name.control.value, categoryId: f.categoryId.control.value, customCategory: f.customCategory.control.value });
            Object.entries(f).forEach(([k, x]) => x.setError(errText(r.errors[k])));
            if (!r.ok) return f[Object.keys(r.errors)[0]].control.focus();
            persist({ ...data, skills: data.skills.map((x) => (x.id === existing.id ? { ...x, ...r.value, id: x.id } : x)) }, 'scanner.skillSaved'); } },
            h('h3', null, t('scanner.editSkill')), f.name.el, f.categoryId.el, f.customCategory.el,
            h('div', { class: 'row' }, h('button', { class: 'btn btn--primary', type: 'submit' }, t('common.save')), h('button', { class: 'btn', type: 'button', onClick: () => holder.replaceChildren() }, t('common.cancel'))));
        };
        const list = data.skills.length === 0 ? emptyState(t('scanner.noSkills'), t('scanner.noSkillsText'))
          : h('ul', { class: 'list' }, data.skills.map((s) => h('li', { class: 'list__item' },
              h('div', null, h('strong', null, s.name), h('span', { class: 'tag tag--muted' }, s.categoryId === 'custom' ? s.customCategory : t('cat.' + s.categoryId))),
              h('div', { class: 'row' },
                h('button', { class: 'btn', type: 'button', onClick: () => { holder.replaceChildren(quick(s)); holder.querySelector('input')?.focus(); } }, t('common.edit')),
                h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
                  if (await confirmDialog({ title: t('scanner.deleteSkillTitle'), message: t('scanner.deleteSkillMsg', { name: s.name }), confirmLabel: t('common.delete'), danger: true }))
                    persist({ ...data, skills: data.skills.filter((x) => x.id !== s.id) }, 'scanner.skillDeleted'); } }, t('common.delete'))))));
        root.append(card(t('scanner.step1.title'), h('p', { class: 'muted' }, t('scanner.step1.intro')), catField.el, chips, typed),
          card(t('scanner.skills'), h('p', { class: 'muted' }, t('scanner.addedCount', { n: data.skills.length })), list, holder),
          nav(h('button', { class: 'btn btn--primary', type: 'button', disabled: data.skills.length === 0, onClick: () => go(2) }, t('scanner.next2'), icon('chevronRight', 18))),
          data.skills.length === 0 ? h('p', { class: 'muted' }, t('scanner.need1')) : null);
      }

      // =========================== STEP 2 — rate skills ===========================
      if (step === 2) {
        if (data.skills.length === 0) { root.append(card(null, emptyState(t('scanner.noSkills'), t('scanner.noSkillsText'), h('button', { class: 'btn btn--primary', type: 'button', onClick: () => go(1) }, t('scanner.step.1'))))); return root; }
        root.append(h('h2', null, t('scanner.rateTitle')), banner(t('scanner.rateIntro'), 'info'));
        const rows = data.skills.map((s) => {
          const f = {
            proficiency: segmented({ name: `prof_${s.id}`, label: t('scanner.proficiency'), value: isRated(s) ? s.proficiency : null, options: PROFICIENCY_LEVELS.map((l) => ({ value: l, caption: t('scanner.cap.' + l) })) }),
            experienceYears: field({ label: t('scanner.years'), name: `years_${s.id}`, type: 'number', value: s.experienceYears ?? 0, attrs: { min: 0, max: 60, step: 0.5, inputmode: 'decimal' } }),
            evidenceStatus: field({ label: t('scanner.evidenceStatus'), name: `ev_${s.id}`, value: s.evidenceStatus, options: EVIDENCE_STATUSES.map((e) => ({ value: e, label: t('scanner.evidence.' + e) })) }),
            evidenceNote: field({ label: t('scanner.evidenceNote'), name: `note_${s.id}`, type: 'textarea', value: s.evidenceNote ?? '', hint: t('scanner.evidenceHint') }),
          };
          // Years + evidence are optional: folded away unless the skill already has them.
          const hasExtra = Number(s.experienceYears) > 0 || s.evidenceStatus === 'evidence-provided' || Boolean(s.evidenceNote);
          const more = h('details', { class: 'more', open: hasExtra }, h('summary', null, t('scanner.moreDetails')), h('p', { class: 'muted' }, t('scanner.evidenceNotice')), h('div', { class: 'field-grid field-grid--2' }, f.experienceYears.el, f.evidenceStatus.el), f.evidenceNote.el);
          const syncNote = () => { f.evidenceNote.el.hidden = f.evidenceStatus.control.value !== 'evidence-provided'; }; f.evidenceStatus.control.addEventListener('change', syncNote); syncNote();
          const el = h('section', { class: 'skill-card', 'aria-label': s.name }, h('h3', null, s.name,
            h('span', { class: 'tag tag--muted' }, s.categoryId === 'custom' ? s.customCategory : t('cat.' + s.categoryId)),
            h('span', { class: isRated(s) ? 'tag tag--ok' : 'tag tag--accent' }, isRated(s) ? t('scanner.rated') : t('scanner.unrated'))),
            f.proficiency.el, more);
          return { s, f, el, more };
        });
        const form = h('form', { novalidate: true, onSubmit: (e) => {
          e.preventDefault(); let firstBad = null; const updated = [];
          for (const { s, f, more } of rows) {
            const r = validateSkill({ ...s, proficiency: f.proficiency.get(), experienceYears: f.experienceYears.control.value, evidenceStatus: f.evidenceStatus.control.value, evidenceNote: f.evidenceNote.control.value, rated: true });
            f.proficiency.setError(errText(r.errors.proficiency ? 'required' : '')); f.experienceYears.setError(errText(r.errors.experienceYears)); f.evidenceNote.setError(errText(r.errors.evidenceNote));
            if (r.errors.experienceYears || r.errors.evidenceNote) more.open = true;
            if (!r.ok && !firstBad) firstBad = r.errors.proficiency ? f.proficiency.el.querySelector('input') : r.errors.experienceYears ? f.experienceYears.control : f.evidenceNote.control;
            updated.push({ ...s, ...r.value, id: s.id });
          }
          if (firstBad) return firstBad.focus();
          persist({ ...data, skills: updated }, 'scanner.ratingsSaved', 3); } },
          ...rows.map((r) => r.el), nav(back(1), h('button', { class: 'btn btn--primary', type: 'submit' }, t('scanner.saveRatings'), icon('chevronRight', 18))));
        root.append(form);
      }

      // =========================== STEP 3 — work profile ===========================
      if (step === 3) {
        const w = {
          equipment: field({ label: t('scanner.equipment'), name: 'equipment', value: data.equipment.join(', '), hint: t('scanner.equipmentHint') }),
          hoursPerWeek: field({ label: t('scanner.hours'), name: 'hoursPerWeek', type: 'number', value: data.hoursPerWeek ?? '', required: true, attrs: { min: 1, max: 100, inputmode: 'numeric' } }),
          workMode: field({ label: t('scanner.mode'), name: 'workMode', value: data.workMode ?? '', required: true, options: [{ value: '', label: '—' }, ...WORK_MODES.map((m) => ({ value: m, label: t('mode.' + m) }))] }),
          startingCapital: field({ label: t('scanner.capital'), name: 'startingCapital', type: 'number', value: data.startingCapital ?? '', required: true, hint: t('scanner.capitalHint'), attrs: { min: 0, inputmode: 'decimal' } }),
        };
        root.append(h('form', { novalidate: true, onSubmit: (e) => {
          e.preventDefault();
          const r = validateWorkProfile({ hoursPerWeek: w.hoursPerWeek.control.value, workMode: w.workMode.control.value, startingCapital: w.startingCapital.control.value, equipment: parseEquipment(w.equipment.control.value) });
          Object.entries(w).forEach(([k, x]) => x.setError(errText(r.errors[k])));
          if (!r.ok) return w[Object.keys(r.errors)[0]].control.focus();
          scanNext = true; persist({ ...data, ...r.value }, 'scanner.workSaved', 4); } },
          card(t('scanner.work'), w.equipment.el, h('div', { class: 'field-grid field-grid--2' }, w.hoursPerWeek.el, w.workMode.el), w.startingCapital.el),
          nav(back(2), h('button', { class: 'btn btn--primary', type: 'submit' }, t('scanner.saveWork'), icon('chevronRight', 18)))));
      }

      // =========================== STEP 4 — summary ===========================
      if (step === 4) {
        if (!prog.s4) {
          root.append(banner(t('scanner.summary.incomplete'), 'info'), nav(...[1, 2, 3].filter((n) => !done[n - 1]).map((n) => h('button', { class: 'btn btn--primary', type: 'button', onClick: () => go(n) }, t('scanner.step.' + n)))));
          return root;
        }
        const sum = skillSummary(data); const label = (c) => c.label || t('cat.' + c.id);
        const profile = card(t('scanner.summary.title'), h('p', { class: 'muted' }, t('scanner.summary.note')));
        const bar = (name, v) => h('li', null, h('span', null, name), h('span', { class: 'bar' }, h('span', { style: `width:${(v / 5) * 100}%` })), h('b', null, `${v}`));
        const catBars = h('ul', { class: 'bars' }, sum.categories.map((c) => bar(label(c), c.avg)));
        const skillBars = h('ul', { class: 'bars' }, sum.skillAxes.map((x) => bar(x.label, x.value)));
        let chart; let side;
        if (sum.radarMode === 'category') { chart = radarChart(sum.categories.slice(0, 8).map((c) => ({ label: label(c), value: c.avg })), { label: t('scanner.summary.radarLabel') }); side = [h('h3', null, t('scanner.summary.categories')), catBars]; }
        else if (sum.radarMode === 'skill') { chart = radarChart(sum.skillAxes, { label: t('scanner.summary.radarSkillLabel') }); side = [h('p', { class: 'muted' }, t('scanner.summary.bySkillNote', { n: sum.categories.length })), h('h3', null, t('scanner.summary.skillLevels')), skillBars, h('h3', null, t('scanner.summary.categories')), catBars]; }
        else { chart = h('p', { class: 'muted' }, t('scanner.summary.needMore')); side = [h('h3', null, t('scanner.summary.categories')), catBars]; }
        profile.append(h('div', { class: 'radar-wrap' }, chart, h('div', null, ...side)));
        const top = card(t('scanner.summary.top'), h('ol', null, sum.top.map((s) => h('li', null, h('strong', null, s.name), ` — ${t('scanner.level.' + s.proficiency)}`))),
          h('h3', null, t('scanner.summary.evidence')), h('p', { class: 'muted' }, t('scanner.summary.evCounts', { self: sum.evidence.self, prov: sum.evidence.provided })));
        const work = card(t('scanner.summary.work'), h('p', null, [t('scanner.summary.hours', { h: data.hoursPerWeek }), t('mode.' + data.workMode), t('scanner.summary.capital', { c: data.startingCapital })].join(' · ')),
          h('p', { class: 'muted' }, data.equipment.length ? t('scanner.summary.equipment', { e: data.equipment.join(', ') }) : t('scanner.summary.noEquipment')),
          h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onClick: () => go(1) }, `${t('scanner.summary.editStep')}: ${t('scanner.step.1')}`), h('button', { class: 'btn', type: 'button', onClick: () => go(2) }, `${t('scanner.summary.editStep')}: ${t('scanner.step.2')}`), h('button', { class: 'btn', type: 'button', onClick: () => go(3) }, `${t('scanner.summary.editStep')}: ${t('scanner.step.3')}`)));
        const result = [profile, h('div', { class: 'dash-grid' }, top, work), h('p', null, h('a', { class: 'btn btn--accent', href: '#/opportunities' }, t('scanner.summary.goIdeas'), icon('chevronRight', 18)))];
        if (scanNext) {
          scanNext = false;
          root.append(scanReveal(result, { items: data.skills.map((x) => x.name), phrases: [t('scan.phrase1'), t('scan.phrase2'), t('scan.phrase3')] }));
        } else root.append(...result);
      }
      return root;
    },
  };
}
