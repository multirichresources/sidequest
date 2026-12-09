import { h } from '../../components/dom.js';
import { card, emptyState, banner } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { icon } from '../../components/icons.js';
import { t } from '../../i18n/index.js';
import { uid } from '../../core/id.js';
import { validateSkill, validateWorkProfile, parseEquipment } from '../../core/validation.js';
import { SKILL_CATEGORIES, PROFICIENCY_LEVELS, WORK_MODES, EVIDENCE_STATUSES } from '../../data/skill-categories.js';

export const emptyScanner = () => ({ skills: [], equipment: [], hoursPerWeek: null, workMode: null, startingCapital: null });

export function skillScannerModule({ store }) {
  return {
    render(rerender) {
      const project = store.activeProject();
      const root = h('div', null, h('h1', null, t('scanner.title')));
      if (!project) return (root.append(card(null, emptyState(t('dash.needProject'), '', h('a', { class: 'btn', href: '#/dashboard' }, t('nav.dashboard'))))), root);
      const data = project.skills ?? emptyScanner();
      const save = (next, msgKey) => {
        const r = store.setModule(project.id, 'skills', next);
        if (!r.ok) { notify(t('common.saveFailed'), 'error'); return false; }
        notify(t(msgKey), 'success'); rerender(); return true;
      };
      root.append(h('p', { class: 'lead' }, t('scanner.intro')), banner(t('scanner.evidenceNotice'), 'info'));

      // ---- skills list ----
      const formHolder = h('div');
      const openSkillForm = (skill) => formHolder.replaceChildren(skillForm(skill));
      const list = data.skills.length === 0
        ? emptyState(t('scanner.noSkills'), t('scanner.noSkillsText'))
        : h('ul', { class: 'list' }, data.skills.map((s) => h('li', { class: 'list__item' },
            h('div', null, h('strong', null, s.name), h('span', { class: 'tag tag--muted' }, s.categoryId === 'custom' ? s.customCategory : t('cat.' + s.categoryId)),
              h('p', { class: 'muted' }, `${t('scanner.proficiency')}: ${t('scanner.level.' + s.proficiency)} · ${t('scanner.yearsShort', { n: s.experienceYears })}`),
              h('p', { class: 'muted' }, `${t('scanner.evidenceStatus')}: ${t('scanner.evidence.' + s.evidenceStatus)}${s.evidenceNote ? ' — ' + s.evidenceNote : ''}`)),
            h('div', { class: 'row' },
              h('button', { class: 'btn', type: 'button', onClick: () => openSkillForm(s) }, t('common.edit')),
              h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
                if (await confirmDialog({ title: t('scanner.deleteSkillTitle'), message: t('scanner.deleteSkillMsg', { name: s.name }), confirmLabel: t('common.delete'), danger: true }))
                  save({ ...data, skills: data.skills.filter((x) => x.id !== s.id) }, 'scanner.skillDeleted'); } }, t('common.delete'))))));
      root.append(card(t('scanner.skills'), list, formHolder,
        h('button', { class: 'btn btn--primary', type: 'button', onClick: () => openSkillForm(null) }, t('scanner.addSkill'))));

      function skillForm(existing) {
        const v = existing ?? { name: '', categoryId: 'digital', customCategory: '', proficiency: 3, experienceYears: 0, evidenceStatus: 'self-reported', evidenceNote: '' };
        const f = {
          name: field({ label: t('scanner.skillName'), name: 'name', value: v.name, required: true, hint: t('scanner.skillNameHint') }),
          categoryId: field({ label: t('scanner.category'), name: 'categoryId', value: v.categoryId, required: true, options: SKILL_CATEGORIES.map((c) => ({ value: c, label: t('cat.' + c) })) }),
          customCategory: field({ label: t('scanner.customCategory'), name: 'customCategory', value: v.customCategory }),
          proficiency: field({ label: t('scanner.proficiency'), name: 'proficiency', value: v.proficiency, required: true, options: PROFICIENCY_LEVELS.map((l) => ({ value: l, label: t('scanner.level.' + l) })) }),
          experienceYears: field({ label: t('scanner.years'), name: 'experienceYears', type: 'number', value: v.experienceYears, attrs: { min: 0, max: 60, step: 0.5, inputmode: 'decimal' } }),
          evidenceStatus: field({ label: t('scanner.evidenceStatus'), name: 'evidenceStatus', value: v.evidenceStatus, required: true, options: EVIDENCE_STATUSES.map((e) => ({ value: e, label: t('scanner.evidence.' + e) })) }),
          evidenceNote: field({ label: t('scanner.evidenceNote'), name: 'evidenceNote', type: 'textarea', value: v.evidenceNote, hint: t('scanner.evidenceHint') }),
        };
        const syncCustom = () => { f.customCategory.el.hidden = f.categoryId.control.value !== 'custom'; };
        f.categoryId.control.addEventListener('change', syncCustom); syncCustom();
        return h('form', { class: 'subform', novalidate: true, 'aria-label': existing ? t('scanner.editSkill') : t('scanner.addSkill'), onSubmit: (e) => {
          e.preventDefault();
          const input = Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.control.value]));
          const r = validateSkill(input);
          Object.entries(f).forEach(([k, x]) => x.setError(errText(r.errors[k])));
          if (!r.ok) { f[Object.keys(r.errors)[0]].control.focus(); return; }
          const skill = { id: existing?.id ?? uid('skill'), ...r.value };
          const skills = existing ? data.skills.map((x) => (x.id === existing.id ? skill : x)) : [...data.skills, skill];
          save({ ...data, skills }, 'scanner.skillSaved'); } },
          h('h3', null, existing ? t('scanner.editSkill') : t('scanner.addSkill')), ...Object.values(f).map((x) => x.el),
          h('div', { class: 'row' }, h('button', { class: 'btn btn--primary', type: 'submit' }, t('common.save')),
            h('button', { class: 'btn', type: 'button', onClick: () => formHolder.replaceChildren() }, t('common.cancel'))));
      }

      // ---- work profile ----
      const w = {
        equipment: field({ label: t('scanner.equipment'), name: 'equipment', value: data.equipment.join(', '), hint: t('scanner.equipmentHint') }),
        hoursPerWeek: field({ label: t('scanner.hours'), name: 'hoursPerWeek', type: 'number', value: data.hoursPerWeek ?? '', required: true, attrs: { min: 1, max: 100, inputmode: 'numeric' } }),
        workMode: field({ label: t('scanner.mode'), name: 'workMode', value: data.workMode ?? '', required: true, options: [{ value: '', label: '—' }, ...WORK_MODES.map((m) => ({ value: m, label: t('mode.' + m) }))] }),
        startingCapital: field({ label: t('scanner.capital'), name: 'startingCapital', type: 'number', value: data.startingCapital ?? '', required: true, hint: t('scanner.capitalHint'), attrs: { min: 0, inputmode: 'decimal' } }),
      };
      root.append(card(t('scanner.work'), h('form', { novalidate: true, onSubmit: (e) => {
        e.preventDefault();
        const r = validateWorkProfile({ hoursPerWeek: w.hoursPerWeek.control.value, workMode: w.workMode.control.value, startingCapital: w.startingCapital.control.value, equipment: parseEquipment(w.equipment.control.value) });
        Object.entries(w).forEach(([k, x]) => x.setError(errText(r.errors[k])));
        if (!r.ok) { w[Object.keys(r.errors)[0]].control.focus(); return; }
        save({ ...data, ...r.value }, 'scanner.workSaved'); } },
        ...Object.values(w).map((x) => x.el), h('button', { class: 'btn btn--primary', type: 'submit' }, t('scanner.saveWork')))));
      root.append(h('p', null, h('a', { class: 'btn btn--accent', href: '#/opportunities' }, t('scanner.next'), icon('chevronRight', 18))));
      return root;
    },
  };
}
