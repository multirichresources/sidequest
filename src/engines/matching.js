// Explainable rules-based matcher. Pure: no DOM, no storage, no i18n. Messages are returned as
// { key, params } so the UI can translate them. Uses ONLY user input + the catalogue — it never
// invents demand, prices or earnings.
import { SERVICE_CATALOGUE } from '../data/service-catalogue.js';

export const MAX_SUGGESTIONS = 3;
export const MIN_SCORE = 45;
export const WEIGHTS = { skill: 50, hours: 15, mode: 10, equipment: 15, capital: 10 };
const W = WEIGHTS;

export const norm = (v) => String(v ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

// How well one skill matches a service, 0..1 (keyword in the skill name is the strongest signal).
export function keywordHit(skill, service) {
  const name = norm(skill.name);
  return Boolean(name) && service.keywords.some((k) => { const nk = norm(k); return name.includes(nk) || (name.length >= 3 && nk.includes(name)); });
}

export function skillMatch(skill, service) {
  const kw = keywordHit(skill, service);
  const cat = skill.categoryId !== 'custom' && service.categories.includes(skill.categoryId);
  const base = (kw ? 0.65 : 0) + (cat ? 0.35 : 0);
  if (base === 0) return 0;
  const level = Math.min(5, Math.max(1, Number(skill.proficiency) || 1));
  return base * (0.4 + 0.6 * (level / 5));
}

export function missingProfileData(p) {
  const missing = [];
  if (!p || !Array.isArray(p.skills) || p.skills.length === 0) missing.push('skills');
  if (!p || !(Number(p.hoursPerWeek) > 0)) missing.push('hoursPerWeek');
  if (!p || !p.workMode) missing.push('workMode');
  return missing;
}

export function scoreService(profile, service) {
  const reasons = []; const assumptions = ['demandUnverified'];
  // Skills (best match plus a small bonus for corroborating skills)
  // A suggestion needs at least one skill whose name matches the service keywords; a shared
  // category alone only adds score (it is too weak a signal to suggest a service on its own).
  const scored = profile.skills.map((sk) => ({ sk, m: skillMatch(sk, service), kw: keywordHit(sk, service) })).filter((x) => x.m > 0).sort((a, b) => b.m - a.m);
  if (!scored.some((x) => x.kw)) return null;
  if (scored.length === 0) return null;
  const skillPart = Math.min(1, scored[0].m + (scored.length > 1 ? 0.1 : 0));
  scored.slice(0, 2).forEach(({ sk }) => reasons.push({ key: 'reason.skill', params: { skill: sk.name, level: sk.proficiency } }));
  if (scored.some(({ sk }) => sk.evidenceStatus === 'self-reported')) assumptions.push('selfReported');
  if (scored.some(({ sk }) => sk.rated === false)) assumptions.push('skillUnrated');

  const hours = Number(profile.hoursPerWeek) || 0;
  const hoursPart = Math.min(1, hours / service.minHours);
  if (hoursPart >= 1) reasons.push({ key: 'reason.hoursOk', params: { hours, min: service.minHours } });
  else { reasons.push({ key: 'reason.hoursLow', params: { hours, min: service.minHours } }); assumptions.push('hoursTight'); }

  const modeOk = profile.workMode === 'either' || service.modes.includes('either') || service.modes.includes(profile.workMode);
  const modePart = modeOk ? 1 : 0.2;
  reasons.push({ key: modeOk ? 'reason.modeOk' : 'reason.modeMismatch', params: {} });

  const owned = (profile.equipment || []).map(norm);
  const missingEq = service.equipment.filter((e) => !owned.some((o) => o.includes(norm(e)) || norm(e).includes(o)));
  const eqPart = service.equipment.length === 0 ? 1 : (service.equipment.length - missingEq.length) / service.equipment.length;
  if (service.equipment.length === 0 || missingEq.length === 0) reasons.push({ key: 'reason.equipmentOk', params: {} });
  else { reasons.push({ key: 'reason.equipmentMissing', params: { items: missingEq.join(', ') } }); assumptions.push('equipmentMissing'); }

  const capital = Number(profile.startingCapital) || 0;
  const capitalPart = service.capitalNeed === 'none' ? 1 : capital > 0 ? 1 : 0.4;
  if (service.capitalNeed === 'none') reasons.push({ key: 'reason.capitalNone', params: {} });
  else if (capital > 0) reasons.push({ key: 'reason.capitalSome', params: { capital } });
  else { reasons.push({ key: 'reason.capitalNone0', params: {} }); assumptions.push('capitalTight'); }

  // Transparent score: each part is its share of the weight; the total is their sum, rounded.
  const parts = { skill: W.skill * skillPart, hours: W.hours * hoursPart, mode: W.mode * modePart, equipment: W.equipment * eqPart, capital: W.capital * capitalPart };
  const score = Math.round(Object.values(parts).reduce((a, b) => a + b, 0));
  const breakdown = Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, { points: Math.round(v * 10) / 10, max: W[k] }]));
  const confidence = score >= 75 ? 'high' : score >= 60 ? 'medium' : 'low';
  return { serviceId: service.id, score, confidence, reasons, assumptions, breakdown };
}

/**
 * Returns { insufficient, missing, results[] }.
 * - Missing core data  → insufficient:true, no results (ask the user for more info).
 * - Fewer than three good matches → fewer results (never padded with weak ideas).
 */
export function matchServices(profile, catalogue = SERVICE_CATALOGUE) {
  const missing = missingProfileData(profile);
  if (missing.length) return { insufficient: true, missing, results: [] };
  const results = catalogue
    .map((svc) => scoreService(profile, svc))
    .filter((r) => r && r.score >= MIN_SCORE)
    .sort((a, b) => b.score - a.score || a.serviceId.localeCompare(b.serviceId))
    .slice(0, MAX_SUGGESTIONS);
  return { insufficient: false, missing: [], results };
}
