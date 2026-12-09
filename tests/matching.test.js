import { describe, it, expect } from 'vitest';
import { matchServices, scoreService, skillMatch, missingProfileData, MAX_SUGGESTIONS } from '../src/engines/matching.js';
import { SERVICE_CATALOGUE } from '../src/data/service-catalogue.js';
import { SKILL_CATEGORIES } from '../src/data/skill-categories.js';
import ms from '../src/i18n/ms.js';

const skill = (name, categoryId, proficiency = 4, evidenceStatus = 'self-reported') => ({ id: name, name, categoryId, proficiency, evidenceStatus });
const base = { hoursPerWeek: 8, workMode: 'online', startingCapital: 0, equipment: ['komputer', 'telefon'] };

describe('matching engine', () => {
  it('asks for more data instead of guessing when core data is missing', () => {
    expect(missingProfileData(null)).toEqual(['skills', 'hoursPerWeek', 'workMode']);
    const r = matchServices({ skills: [], hoursPerWeek: 0, workMode: null });
    expect(r.insufficient).toBe(true); expect(r.results).toEqual([]);
    expect(matchServices({ ...base, skills: [skill('Excel', 'administrative')], workMode: null }).missing).toEqual(['workMode']);
  });
  it('returns at most three, ranked best-first, each explained', () => {
    const r = matchServices({ ...base, skills: [skill('Excel', 'administrative', 5), skill('Penulisan', 'communication', 4), skill('Canva', 'creative', 4), skill('Media sosial', 'digital', 3)] });
    expect(r.insufficient).toBe(false);
    expect(r.results.length).toBeGreaterThan(0); expect(r.results.length).toBeLessThanOrEqual(MAX_SUGGESTIONS);
    const scores = r.results.map((x) => x.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    for (const x of r.results) {
      expect(x.reasons.length).toBeGreaterThan(0);
      expect(x.reasons.some((q) => q.key === 'reason.skill')).toBe(true);
      expect(x.assumptions).toContain('demandUnverified');
    }
  });
  it('does not pad with weak ideas: a niche profile can yield fewer than three', () => {
    const r = matchServices({ ...base, skills: [skill('Menjahit', 'practical', 4)], workMode: 'offline', equipment: ['mesin jahit'], startingCapital: 100 });
    expect(r.results.length).toBeLessThan(3);
    expect(r.results[0].serviceId).toBe('sewing');
  });
  it('matches free-text and custom-category skills by keyword only', () => {
    expect(skillMatch(skill('Tuisyen matematik', 'custom'), SERVICE_CATALOGUE.find((s) => s.id === 'tutoring'))).toBeGreaterThan(0);
    expect(skillMatch(skill('Penternakan lembu', 'custom'), SERVICE_CATALOGUE.find((s) => s.id === 'tutoring'))).toBe(0);
  });
  it('is not tied to digital skills — practical/education skills match too', () => {
    const r = matchServices({ ...base, workMode: 'either', equipment: ['dapur'], skills: [skill('Baking kek', 'practical', 4)] });
    expect(r.results[0].serviceId).toBe('food-orders');
  });
  it('higher proficiency scores higher, same everything else', () => {
    const svc = SERVICE_CATALOGUE.find((s) => s.id === 'spreadsheet-reports');
    const lo = scoreService({ ...base, skills: [skill('Excel', 'administrative', 1)] }, svc).score;
    const hi = scoreService({ ...base, skills: [skill('Excel', 'administrative', 5)] }, svc).score;
    expect(hi).toBeGreaterThan(lo);
  });
  it('flags tight hours, missing equipment, zero capital and self-reported evidence as assumptions', () => {
    const svc = SERVICE_CATALOGUE.find((s) => s.id === 'photography');
    const r = scoreService({ skills: [skill('Fotografi', 'creative', 4)], hoursPerWeek: 1, workMode: 'offline', equipment: [], startingCapital: 0 }, svc);
    expect(r.assumptions).toEqual(expect.arrayContaining(['hoursTight', 'equipmentMissing', 'capitalTight', 'selfReported']));
    const withEvidence = scoreService({ skills: [skill('Fotografi', 'creative', 4, 'evidence-provided')], hoursPerWeek: 8, workMode: 'offline', equipment: ['kamera'], startingCapital: 50 }, svc);
    expect(withEvidence.assumptions).not.toContain('selfReported');
  });
  it('does not suggest a service from a shared category alone (needs a keyword match)', () => {
    const r = matchServices({ ...base, skills: [skill('Penternakan lembu', 'practical', 5)], workMode: 'either', equipment: ['dapur', 'alatan', 'kenderaan', 'mesin jahit'], startingCapital: 500 });
    expect(r.insufficient).toBe(false); expect(r.results).toEqual([]);
  });
  it('is deterministic', () => {
    const p = { ...base, skills: [skill('Excel', 'administrative'), skill('Canva', 'creative')] };
    expect(matchServices(p)).toEqual(matchServices(p));
  });
  it('mismatched work mode lowers the score', () => {
    const svc = SERVICE_CATALOGUE.find((s) => s.id === 'repairs');
    const s = [skill('Pembaikan', 'practical')];
    const ok = scoreService({ ...base, skills: s, workMode: 'offline', equipment: ['alatan', 'kenderaan'], startingCapital: 50 }, svc).score;
    const bad = scoreService({ ...base, skills: s, workMode: 'online', equipment: ['alatan', 'kenderaan'], startingCapital: 50 }, svc).score;
    expect(ok).toBeGreaterThan(bad);
  });
});

describe('service catalogue (product rules)', () => {
  it('has unique ids and valid categories, covering non-digital skills', () => {
    const ids = SERVICE_CATALOGUE.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SERVICE_CATALOGUE) s.categories.forEach((c) => expect(SKILL_CATEGORIES).toContain(c));
    for (const c of SKILL_CATEGORIES.filter((x) => x !== 'custom')) expect(SERVICE_CATALOGUE.some((s) => s.categories.includes(c))).toBe(true);
  });
  it('contains no prices, demand, income or rate fields or claims', () => {
    const banned = /(price|harga|rate|kadar|income|pendapatan|gaji|demand|permintaan tinggi|rm\s?\d|\$\d)/i;
    for (const s of SERVICE_CATALOGUE) {
      expect(Object.keys(s).some((k) => banned.test(k))).toBe(false);
      expect(banned.test(JSON.stringify([s.name, s.tasks, s.customers]))).toBe(false);
    }
  });
  it('every i18n key the engine/catalogue can emit exists', () => {
    SKILL_CATEGORIES.forEach((c) => expect(ms['cat.' + c]).toBeTruthy());
    ['demandUnverified', 'selfReported', 'hoursTight', 'equipmentMissing', 'capitalTight'].forEach((a) => expect(ms['assume.' + a]).toBeTruthy());
    ['skill', 'hoursOk', 'hoursLow', 'modeOk', 'modeMismatch', 'equipmentOk', 'equipmentMissing', 'capitalNone', 'capitalSome', 'capitalNone0'].forEach((r) => expect(ms['reason.' + r]).toBeTruthy());
  });
});

import { WEIGHTS } from '../src/engines/matching.js';
describe('transparent score breakdown', () => {
  const skills = [{ id: 'e', name: 'Excel', categoryId: 'administrative', proficiency: 4, evidenceStatus: 'self-reported' }];
  const prof = { skills, hoursPerWeek: 8, workMode: 'online', startingCapital: 0, equipment: ['komputer'] };
  it('every result has five parts that never exceed their weight and sum (rounded) to the score', () => {
    const { results } = matchServices(prof);
    expect(results.length).toBeGreaterThan(0);
    for (const r of results) {
      expect(Object.keys(r.breakdown)).toEqual(['skill', 'hours', 'mode', 'equipment', 'capital']);
      for (const [k, v] of Object.entries(r.breakdown)) { expect(v.max).toBe(WEIGHTS[k]); expect(v.points).toBeGreaterThanOrEqual(0); expect(v.points).toBeLessThanOrEqual(v.max); }
      const sum = Object.values(r.breakdown).reduce((a, v) => a + v.points, 0);
      expect(Math.abs(sum - r.score)).toBeLessThanOrEqual(0.5 + 0.05 * 5);
    }
  });
  it('weights add up to 100 so the score is a true out-of-100', () => expect(Object.values(WEIGHTS).reduce((a, b) => a + b, 0)).toBe(100));
});
