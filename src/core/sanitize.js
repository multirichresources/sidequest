// Defensive repair of project payloads loaded from storage or an imported file. Anything that is not
// the expected shape is coerced or dropped (and counted) so a hand-edited or old file cannot crash the UI.
import { validateTalk } from '../engines/validation.js';
import { MAX_TALKS } from '../data/validation.js';
import { validateSkill, validateExpense, validateRealWork, validatePackage, validateProspect, normalizePhone, isRealDate } from './validation.js';
import { LEAD_STATUSES } from '../engines/leads.js';
import { TEMPLATE_KINDS } from '../data/outreach.js';
import { WORK_MODES } from '../data/skill-categories.js';

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v, max = 5000) => (typeof v === 'string' ? v.slice(0, max) : typeof v === 'number' && Number.isFinite(v) ? String(v) : '');
const strArr = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 50) : []);
const numOrNull = (v) => (v === '' || v == null || !Number.isFinite(Number(v)) ? null : Number(v));
const arr = (v) => (Array.isArray(v) ? v : []);

const BREAKDOWN_KEYS = ['skill', 'hours', 'mode', 'equipment', 'capital'];
function cleanBreakdown(b) {
  if (!isObj(b)) return null;
  const out = {};
  for (const k of BREAKDOWN_KEYS) { if (!isObj(b[k]) || !Number.isFinite(Number(b[k].points)) || !Number.isFinite(Number(b[k].max))) return null; out[k] = { points: Number(b[k].points), max: Number(b[k].max) }; }
  return out;
}

export function sanitizeProject(p) {
  let dropped = 0;
  const keep = (list, fn) => { const out = []; for (const x of arr(list)) { const r = fn(x); if (r) out.push(r); else dropped++; } return out; };
  const out = { ...p, notes: str(p.notes, 1000) };

  out.skills = !isObj(p.skills) ? null : {
    skills: keep(p.skills.skills, (s) => { if (!isObj(s) || typeof s.id !== 'string') return null; const r = validateSkill(s); return r.ok ? { id: s.id, ...r.value } : null; }),
    equipment: strArr(p.skills.equipment),
    hoursPerWeek: numOrNull(p.skills.hoursPerWeek),
    workMode: WORK_MODES.includes(p.skills.workMode) ? p.skills.workMode : null,
    startingCapital: numOrNull(p.skills.startingCapital),
  };

  out.opportunities = !isObj(p.opportunities) ? null : {
    generatedAt: str(p.opportunities.generatedAt, 40) || null, insufficient: Boolean(p.opportunities.insufficient), missing: strArr(p.opportunities.missing),
    suggestions: keep(p.opportunities.suggestions, (s) => (isObj(s) && typeof s.id === 'string' && typeof s.title === 'string' ? {
      id: s.id, source: s.source === 'custom' ? 'custom' : 'engine', serviceId: typeof s.serviceId === 'string' ? s.serviceId : null, title: str(s.title, 120), description: str(s.description, 1000),
      reasons: arr(s.reasons).filter((r) => isObj(r) && typeof r.key === 'string').map((r) => ({ key: r.key, params: isObj(r.params) ? r.params : {} })), assumptions: strArr(s.assumptions),
      confidence: ['high', 'medium', 'low'].includes(s.confidence) ? s.confidence : null, score: numOrNull(s.score), breakdown: cleanBreakdown(s.breakdown), notes: str(s.notes, 1000), edited: Boolean(s.edited), selected: Boolean(s.selected) } : null)),
  };

  out.offer = !isObj(p.offer) ? null : {
    serviceName: str(p.offer.serviceName, 120), customer: str(p.offer.customer, 300), problem: str(p.offer.problem, 500), scope: str(p.offer.scope, 800), turnaround: str(p.offer.turnaround, 120),
    description: str(p.offer.description, 3000), deliverables: strArr(p.offer.deliverables), exclusions: strArr(p.offer.exclusions), requirements: strArr(p.offer.requirements), updatedAt: str(p.offer.updatedAt, 40), ...(p.offer.autoDraft === true ? { autoDraft: true } : {}),
  };

  out.pricing = !isObj(p.pricing) ? null : {
    hoursPerJob: numOrNull(p.pricing.hoursPerJob) ?? '', hourlyRate: numOrNull(p.pricing.hourlyRate) ?? '', jobsPerMonth: numOrNull(p.pricing.jobsPerMonth) ?? '',
    targetMarginPct: numOrNull(p.pricing.targetMarginPct) ?? '', chosenPrice: numOrNull(p.pricing.chosenPrice) ?? '',
    ...(p.pricing.autoDraft === true ? { autoDraft: true } : {}),
    expenses: keep(p.pricing.expenses, (e) => { if (!isObj(e) || typeof e.id !== 'string') return null; const r = validateExpense(e); return r.ok ? { id: e.id, ...r.value } : null; }),
  };

  out.portfolio = !isObj(p.portfolio) ? null : {
    displayName: str(p.portfolio.displayName, 80), headline: str(p.portfolio.headline, 120), summary: str(p.portfolio.summary, 800), contact: str(p.portfolio.contact, 200),
    skillIds: strArr(p.portfolio.skillIds), includeOffer: p.portfolio.includeOffer !== false,
    sample: isObj(p.portfolio.sample) ? { title: str(p.portfolio.sample.title, 120), brief: str(p.portfolio.sample.brief, 800), approach: str(p.portfolio.sample.approach, 800) } : {},
    ...(p.portfolio.autoDraft === true ? { autoDraft: true } : {}),
    packages: keep(p.portfolio.packages, (k) => { if (!isObj(k) || typeof k.id !== 'string') return null; const r = validatePackage(k); return r.ok ? { id: k.id, ...r.value } : null; }).slice(0, 5),
    realWork: keep(p.portfolio.realWork, (w) => { if (!isObj(w) || typeof w.id !== 'string') return null; const r = validateRealWork(w); return r.ok ? { id: w.id, ...r.value } : null; }), updatedAt: str(p.portfolio.updatedAt, 40),
  };

  out.outreach = !isObj(p.outreach) ? null : {
    vars: isObj(p.outreach.vars) ? Object.fromEntries(['nama', 'pengirim', 'perkhidmatan', 'pelanggan', 'masalah'].map((k) => [k, str(p.outreach.vars[k], 300)])) : {},
    area: str(p.outreach.area, 60),
    checks: isObj(p.outreach.checks) ? Object.fromEntries(Object.entries(p.outreach.checks).filter(([, v]) => v === true).slice(0, 20)) : {},
    templates: keep(p.outreach.templates, (t) => (isObj(t) && TEMPLATE_KINDS.includes(t.kind) && typeof t.body === 'string' && t.body.trim() ? { kind: t.kind, body: t.body.slice(0, 2000), edited: Boolean(t.edited) } : null)),
  };

  out.milestones = isObj(p.milestones) && str(p.milestones.firstClientAt, 40) ? { firstClientAt: str(p.milestones.firstClientAt, 40) } : null;

  out.validation = !isObj(p.validation) ? null : { talks: keep(p.validation.talks, (x) => { if (!isObj(x) || typeof x.id !== 'string' || typeof x.ideaId !== 'string') return null; const r = validateTalk(x); return r.ok ? { id: x.id, ideaId: x.ideaId, ...r.value, at: str(x.at, 40) } : null; }).slice(0, MAX_TALKS) };

  out.prospects = keep(p.prospects, (x) => { if (!isObj(x) || typeof x.id !== 'string') return null; const r = validateProspect({ ...x, phone: normalizePhone(x.phone) ? x.phone : '' }); return r.ok ? { id: x.id, ...r.value, createdAt: str(x.createdAt, 40), moved: x.moved === true } : null; }); // a bad phone is dropped, not the prospect

  out.leads = keep(p.leads, (l) => (isObj(l) && typeof l.id === 'string' && typeof l.name === 'string' && l.name.trim() ? {
    id: l.id, name: str(l.name, 80), contact: str(l.contact, 120), channel: str(l.channel, 60), status: LEAD_STATUSES.includes(l.status) ? l.status : 'new', notes: str(l.notes, 1000),
    nextAction: str(l.nextAction, 200), nextActionDate: isRealDate(str(l.nextActionDate, 10)) ? l.nextActionDate : '', createdAt: str(l.createdAt, 40), updatedAt: str(l.updatedAt, 40), closedAt: typeof l.closedAt === 'string' ? l.closedAt : null,
    history: arr(l.history).filter((h) => isObj(h) && LEAD_STATUSES.includes(h.status)).map((h) => ({ status: h.status, at: str(h.at, 40) })) } : null));
  return { value: out, dropped };
}
