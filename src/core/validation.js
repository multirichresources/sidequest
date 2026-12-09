import { SKILL_CATEGORIES, PROFICIENCY_LEVELS, WORK_MODES, EVIDENCE_STATUSES } from '../data/skill-categories.js';
// Pure validation helpers. Each returns { ok, errors: { field: message } }.
export function required(value) {
  return typeof value === 'string' ? value.trim().length > 0 : value != null;
}

// Validation returns error CODES (i18n keys or short codes); the UI translates them.
export function validateName(name, { requiredKey = 'err.required', longKey = 'err.tooLong', max = 80 } = {}) {
  const errors = {};
  const v = typeof name === 'string' ? name.trim() : '';
  if (!v) errors.name = requiredKey;
  else if (v.length > max) errors.name = longKey;
  return { ok: Object.keys(errors).length === 0, errors, value: v };
}

export function validateProfile(input = {}) {
  const r = validateName(input.name, { requiredKey: 'err.profileNameRequired', longKey: 'err.profileNameLong' });
  return { ok: r.ok, errors: r.errors, value: { name: r.value } };
}

export function validateProject(input = {}) {
  const r = validateName(input.name, { requiredKey: 'err.projectNameRequired', longKey: 'err.projectNameLong' });
  const errors = { ...r.errors };
  const notes = typeof input.notes === 'string' ? input.notes.trim() : '';
  if (notes.length > 1000) errors.notes = 'err.notesLong';
  return { ok: Object.keys(errors).length === 0, errors, value: { name: r.value, notes } };
}

export function validateNumber(value, { min = -Infinity, max = Infinity } = {}) {
  if (value === '' || value == null) return { ok: false, error: 'err.required' };
  const n = Number(value);
  if (!Number.isFinite(n)) return { ok: false, error: 'err.number' };
  if (n < min || n > max) return { ok: false, error: 'err.range' };
  return { ok: true, value: n };
}

// Structural check of a persisted/imported data snapshot.
export function validateSnapshot(data) {
  const errors = [];
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, errors: ['Backup is not a valid object.'] };
  if (typeof data.schemaVersion !== 'number') errors.push('Missing schemaVersion.');
  if (!Array.isArray(data.profiles)) errors.push('profiles must be an array.');
  if (!Array.isArray(data.projects)) errors.push('projects must be an array.');
  if (errors.length === 0) {
    const pids = new Set();
    for (const p of data.profiles) {
      if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') errors.push('A profile is malformed.');
      else pids.add(p.id);
    }
    for (const pr of data.projects) {
      if (!pr || typeof pr.id !== 'string' || typeof pr.name !== 'string') errors.push('A project is malformed.');
      else if (!pids.has(pr.profileId)) errors.push(`Project "${pr.name}" references a missing profile.`);
    }
  }
  return { ok: errors.length === 0, errors };
}

// ---------- Skill Scanner ----------

export function validateSkill(input = {}) {
  const errors = {};
  const name = String(input.name ?? '').trim();
  if (!name) errors.name = 'required';
  else if (name.length > 80) errors.name = 'tooLong';
  const categoryId = input.categoryId;
  if (!SKILL_CATEGORIES.includes(categoryId)) errors.categoryId = 'required';
  const customCategory = String(input.customCategory ?? '').trim();
  if (categoryId === 'custom') {
    if (!customCategory) errors.customCategory = 'required';
    else if (customCategory.length > 40) errors.customCategory = 'tooLong';
  }
  const proficiency = Number(input.proficiency);
  if (!PROFICIENCY_LEVELS.includes(proficiency)) errors.proficiency = 'required';
  const years = input.experienceYears === '' || input.experienceYears == null ? 0 : Number(input.experienceYears);
  if (!Number.isFinite(years) || years < 0 || years > 60) errors.experienceYears = 'range';
  const evidenceStatus = input.evidenceStatus || 'self-reported';
  if (!EVIDENCE_STATUSES.includes(evidenceStatus)) errors.evidenceStatus = 'required';
  const evidenceNote = String(input.evidenceNote ?? '').trim();
  if (evidenceStatus === 'evidence-provided' && !evidenceNote) errors.evidenceNote = 'required';
  if (evidenceNote.length > 300) errors.evidenceNote = 'tooLong';
  return {
    ok: Object.keys(errors).length === 0, errors,
    value: { name, categoryId, customCategory: categoryId === 'custom' ? customCategory : '', proficiency, experienceYears: years, evidenceStatus, evidenceNote },
  };
}

export function parseEquipment(text) {
  return [...new Set(String(text ?? '').split(/[\n,;]/).map((x) => x.trim()).filter(Boolean))].slice(0, 30);
}

export function validateWorkProfile(input = {}) {
  const errors = {};
  const hours = Number(input.hoursPerWeek);
  if (input.hoursPerWeek === '' || input.hoursPerWeek == null) errors.hoursPerWeek = 'required';
  else if (!Number.isFinite(hours) || hours <= 0 || hours > 100) errors.hoursPerWeek = 'range';
  if (!WORK_MODES.includes(input.workMode)) errors.workMode = 'required';
  const capital = Number(input.startingCapital);
  if (input.startingCapital === '' || input.startingCapital == null) errors.startingCapital = 'required';
  else if (!Number.isFinite(capital) || capital < 0 || capital > 10000000) errors.startingCapital = 'range';
  const equipment = Array.isArray(input.equipment) ? input.equipment : parseEquipment(input.equipment);
  return { ok: Object.keys(errors).length === 0, errors, value: { hoursPerWeek: hours, workMode: input.workMode, startingCapital: capital, equipment } };
}
