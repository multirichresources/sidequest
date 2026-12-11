import { splitLines } from '../engines/offer.js';
import { LEAD_STATUSES } from '../engines/leads.js';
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
    value: { name, categoryId, customCategory: categoryId === 'custom' ? customCategory : '', proficiency, experienceYears: years, evidenceStatus, evidenceNote, rated: input.rated !== false },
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

// ---------- Offer Builder ----------

const text = (v) => String(v ?? '').trim();
function checkText(errors, key, value, { required = false, max }) {
  if (required && !value) errors[key] = 'required'; else if (value.length > max) errors[key] = 'tooLong';
}

export function validateOffer(input = {}) {
  const errors = {};
  const v = {
    serviceName: text(input.serviceName), customer: text(input.customer), problem: text(input.problem), scope: text(input.scope),
    turnaround: text(input.turnaround), description: text(input.description),
    deliverables: Array.isArray(input.deliverables) ? input.deliverables : splitLines(input.deliverables),
    exclusions: Array.isArray(input.exclusions) ? input.exclusions : splitLines(input.exclusions),
    requirements: Array.isArray(input.requirements) ? input.requirements : splitLines(input.requirements),
  };
  checkText(errors, 'serviceName', v.serviceName, { required: true, max: 120 });
  checkText(errors, 'customer', v.customer, { required: true, max: 300 });
  checkText(errors, 'problem', v.problem, { required: true, max: 500 });
  checkText(errors, 'scope', v.scope, { required: true, max: 800 });
  checkText(errors, 'turnaround', v.turnaround, { required: true, max: 120 });
  checkText(errors, 'description', v.description, { max: 3000 });
  if (v.deliverables.length === 0) errors.deliverables = 'required';
  for (const k of ['deliverables', 'exclusions', 'requirements']) if (v[k].some((x) => x.length > 200)) errors[k] = 'tooLong';
  return { ok: Object.keys(errors).length === 0, errors, value: v };
}

// ---------- Pricing ----------
export function validateExpense(input = {}) {
  const errors = {};
  const name = text(input.name);
  checkText(errors, 'name', name, { required: true, max: 80 });
  const amount = Number(input.amount);
  if (input.amount === '' || input.amount == null) errors.amount = 'required';
  else if (!Number.isFinite(amount) || amount < 0 || amount > 10000000) errors.amount = 'range';
  if (!['per-job', 'monthly'].includes(input.kind)) errors.kind = 'required';
  const category = input.category == null || input.category === '' ? 'other' : input.category;
  if (!['material', 'travel', 'equipment', 'software', 'other'].includes(category)) errors.category = 'required';
  return { ok: Object.keys(errors).length === 0, errors, value: { name, amount, kind: input.kind, category } };
}

export function validatePricingInput(input = {}) {
  const errors = {};
  const num = (key, { min, max, required = true, gt = false }) => {
    const raw = input[key];
    if (raw === '' || raw == null) { if (required) errors[key] = 'required'; return null; }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < min || n > max || (gt && n <= min)) { errors[key] = 'range'; return null; }
    return n;
  };
  const hoursPerJob = num('hoursPerJob', { min: 0, max: 500, gt: true });
  const hourlyRate = num('hourlyRate', { min: 0, max: 100000 });
  const jobsPerMonth = num('jobsPerMonth', { min: 1, max: 1000 });
  const targetMarginPct = num('targetMarginPct', { min: 0, max: 90 });
  const chosenPrice = num('chosenPrice', { min: 0, max: 100000000, required: false });
  const expenses = Array.isArray(input.expenses) ? input.expenses : [];
  return { ok: Object.keys(errors).length === 0, errors, value: { hoursPerJob, hourlyRate, jobsPerMonth, targetMarginPct, chosenPrice: chosenPrice ?? '', expenses } };
}

// ---------- Portfolio ----------
export function validatePortfolio(input = {}) {
  const errors = {};
  const v = {
    displayName: text(input.displayName), headline: text(input.headline), summary: text(input.summary), contact: text(input.contact),
    skillIds: Array.isArray(input.skillIds) ? input.skillIds : [], includeOffer: Boolean(input.includeOffer),
    sample: { title: text(input.sample?.title), brief: text(input.sample?.brief), approach: text(input.sample?.approach) },
  };
  checkText(errors, 'displayName', v.displayName, { required: true, max: 80 });
  checkText(errors, 'headline', v.headline, { required: true, max: 120 });
  checkText(errors, 'summary', v.summary, { max: 800 });
  checkText(errors, 'contact', v.contact, { max: 200 });
  checkText(errors, 'sampleTitle', v.sample.title, { max: 120 });
  checkText(errors, 'sampleBrief', v.sample.brief, { max: 800 });
  checkText(errors, 'sampleApproach', v.sample.approach, { max: 800 });
  if (v.sample.title && !v.sample.brief) errors.sampleBrief = 'required';
  return { ok: Object.keys(errors).length === 0, errors, value: v };
}

// A real-client entry needs the user's confirmation that the client agreed to be mentioned.
export function validateRealWork(input = {}) {
  const errors = {};
  const title = text(input.title), description = text(input.description);
  checkText(errors, 'title', title, { required: true, max: 120 });
  checkText(errors, 'description', description, { required: true, max: 600 });
  if (input.consent !== true) errors.consent = 'required';
  return { ok: Object.keys(errors).length === 0, errors, value: { title, description, consent: input.consent === true } };
}

// ---------- Client Tracker ----------
// YYYY-MM-DD that is a real calendar date (rejects 2026-02-30).
export function isRealDate(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export function validateLead(input = {}) {
  const errors = {};
  const v = { name: text(input.name), contact: text(input.contact), channel: text(input.channel), status: input.status || 'new',
    notes: text(input.notes), nextAction: text(input.nextAction), nextActionDate: text(input.nextActionDate) };
  checkText(errors, 'name', v.name, { required: true, max: 80 });
  checkText(errors, 'contact', v.contact, { max: 120 });
  checkText(errors, 'channel', v.channel, { max: 60 });
  checkText(errors, 'notes', v.notes, { max: 1000 });
  checkText(errors, 'nextAction', v.nextAction, { max: 200 });
  if (!LEAD_STATUSES.includes(v.status)) errors.status = 'required';
  if (v.nextActionDate && !isRealDate(v.nextActionDate)) errors.nextActionDate = 'range';
  return { ok: Object.keys(errors).length === 0, errors, value: v };
}

// ---------- Outreach ----------
export function validateOutreach(input = {}) {
  const errors = {};
  const vars = {};
  for (const k of ['nama', 'pengirim', 'perkhidmatan', 'pelanggan', 'masalah']) { vars[k] = text(input.vars?.[k]); checkText(errors, k, vars[k], { max: 300 }); }
  const templates = (input.templates ?? []).map((tpl) => ({ kind: tpl.kind, body: String(tpl.body ?? '').trim(), edited: Boolean(tpl.edited) }));
  templates.forEach((tpl, i) => { if (!tpl.body) errors['tpl' + i] = 'required'; else if (tpl.body.length > 2000) errors['tpl' + i] = 'tooLong'; });
  const checks = input.checks && typeof input.checks === 'object' ? Object.fromEntries(Object.entries(input.checks).filter(([, v]) => v === true)) : {};
  return { ok: Object.keys(errors).length === 0, errors, value: { vars, templates, checks } };
}

// ---------- Portfolio packages (user-defined; the price is the user's own number, optional) ----------
export function validatePackage(input = {}) {
  const errors = {};
  const name = text(input.name), description = text(input.description);
  checkText(errors, 'name', name, { required: true, max: 80 });
  checkText(errors, 'description', description, { max: 300 });
  let price = '';
  if (input.price !== '' && input.price != null) { const n = Number(input.price); if (!Number.isFinite(n) || n < 0 || n > 10000000) errors.price = 'range'; else price = n; }
  return { ok: Object.keys(errors).length === 0, errors, value: { name, description, price } };
}

// Phone for a WhatsApp link: digits only, Malaysian local 0xx… → 60xx…; '' when it cannot be a phone number.
export function normalizePhone(raw) {
  let d = String(raw ?? '').replace(/[^0-9]/g, '');
  if (d.startsWith('0')) d = '6' + d;
  return d.length >= 9 && d.length <= 15 ? d : '';
}

// ---------- Client Finder: manually recorded prospects (never scraped, never invented) ----------
export function validateProspect(input = {}) {
  const errors = {};
  const v = { name: text(input.name), category: text(input.category), source: text(input.source), notes: text(input.notes), phone: '' };
  if (text(input.phone)) { v.phone = normalizePhone(input.phone); if (!v.phone) errors.phone = 'err.phone'; }
  checkText(errors, 'name', v.name, { required: true, max: 80 });
  checkText(errors, 'category', v.category, { max: 60 });
  checkText(errors, 'source', v.source, { max: 60 });
  checkText(errors, 'notes', v.notes, { max: 500 });
  return { ok: Object.keys(errors).length === 0, errors, value: v };
}
