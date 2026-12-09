import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { isRated, categoryScores, topSkills, skillSummary, scannerProgress } from '../src/engines/skill-profile.js';
import { stepFact, pipelineCounts } from '../src/engines/dashboard.js';
import { matchServices } from '../src/engines/matching.js';
import { symbolParts, symbolSvg, fullSvg, BRAND } from '../src/brand/logo-parts.js';
import { validateSkill } from '../src/core/validation.js';
import { sanitizeProject } from '../src/core/sanitize.js';

const sk = (name, categoryId, proficiency, o = {}) => ({ id: name, name, categoryId, customCategory: '', proficiency, experienceYears: 0, evidenceStatus: 'self-reported', evidenceNote: '', ...o });

describe('skill profile (derived only from the user’s own ratings)', () => {
  it('treats skills saved before the wizard (no flag) as rated, and rated:false as unrated', () => {
    expect(isRated(sk('a', 'digital', 3))).toBe(true); expect(isRated(sk('a', 'digital', 3, { rated: false }))).toBe(false);
  });
  it('averages per category, ignores unrated skills, groups custom categories by name', () => {
    const c = categoryScores([sk('Excel', 'administrative', 5), sk('Laporan', 'administrative', 4), sk('Canva', 'creative', 3), sk('X', 'creative', 1, { rated: false }),
      sk('Tuisyen', 'custom', 4, { customCategory: 'Mengajar' }), sk('Mengaji', 'custom', 2, { customCategory: ' mengajar ' })]);
    expect(c.find((x) => x.id === 'administrative')).toMatchObject({ avg: 4.5, count: 2 });
    expect(c.find((x) => x.id === 'creative')).toMatchObject({ avg: 3, count: 1 });
    expect(c.filter((x) => x.id === 'custom')).toHaveLength(1); expect(c.find((x) => x.id === 'custom')).toMatchObject({ avg: 3, count: 2 });
    expect(c.map((x) => x.avg)).toEqual([...c.map((x) => x.avg)].sort((a, b) => b - a));
  });
  it('ranks top skills by level then experience then name, only rated ones', () => {
    const t = topSkills([sk('B', 'digital', 4, { experienceYears: 1 }), sk('A', 'digital', 4, { experienceYears: 1 }), sk('C', 'digital', 4, { experienceYears: 5 }), sk('Z', 'digital', 5, { rated: false })]);
    expect(t.map((s) => s.name)).toEqual(['C', 'A', 'B']);
  });
  it('radar needs 3+ categories; summary counts evidence honestly', () => {
    const two = skillSummary({ skills: [sk('a', 'digital', 3), sk('b', 'creative', 4)] }); expect(two.radarReady).toBe(false);
    const three = skillSummary({ skills: [sk('a', 'digital', 3), sk('b', 'creative', 4), sk('c', 'technical', 2, { evidenceStatus: 'evidence-provided', evidenceNote: 'x' }), sk('d', 'technical', 1, { rated: false })] });
    expect(three).toMatchObject({ total: 4, rated: 3, unrated: 1, radarReady: true, evidence: { self: 2, provided: 1 } });
    expect(skillSummary(null)).toMatchObject({ total: 0, rated: 0, radarReady: false });
  });
  it('wizard progress: opens the first incomplete step', () => {
    expect(scannerProgress(null).firstOpen).toBe(1);
    expect(scannerProgress({ skills: [sk('a', 'digital', 3, { rated: false })] }).firstOpen).toBe(2);
    expect(scannerProgress({ skills: [sk('a', 'digital', 3)], hoursPerWeek: null }).firstOpen).toBe(3);
    expect(scannerProgress({ skills: [sk('a', 'digital', 3)], hoursPerWeek: 8, workMode: 'online', startingCapital: 0 })).toMatchObject({ s4: true, firstOpen: 4 });
  });
  it('validateSkill carries the rated flag (default true, explicit false kept)', () => {
    const base = { name: 'A', categoryId: 'digital', proficiency: 3 };
    expect(validateSkill(base).value.rated).toBe(true); expect(validateSkill({ ...base, rated: false }).value.rated).toBe(false);
  });
  it('sanitizer keeps the rated flag through load/import', () => {
    const p = { id: 'p', profileId: 'f', name: 'P', skills: { skills: [{ ...sk('A', 'digital', 3), rated: false }], equipment: [], hoursPerWeek: 8, workMode: 'online', startingCapital: 0 } };
    expect(sanitizeProject(p).value.skills.skills[0].rated).toBe(false);
  });
  it('matching adds an honest assumption when the matched skill was never rated', () => {
    const base = { hoursPerWeek: 8, workMode: 'online', startingCapital: 0, equipment: ['komputer'] };
    const r = matchServices({ ...base, skills: [sk('Excel', 'administrative', 3, { rated: false })] });
    expect(r.results[0].assumptions).toContain('skillUnrated');
    expect(matchServices({ ...base, skills: [sk('Excel', 'administrative', 3)] }).results[0].assumptions).not.toContain('skillUnrated');
  });
});

describe('dashboard facts (no data → no fact, never a made-up number)', () => {
  it('returns null for every step on an empty project', () => {
    for (const k of ['skills', 'opportunities', 'offer', 'pricing', 'portfolio', 'finder', 'tracker']) expect(stepFact(k, { skills: null, opportunities: null, offer: null, pricing: null, portfolio: null, outreach: null, leads: [] })).toBeNull();
    expect(stepFact('skills', null)).toBeNull();
  });
  it('derives facts from saved data only', () => {
    expect(stepFact('skills', { skills: { skills: [sk('a', 'digital', 3), sk('b', 'digital', 3, { rated: false })] } })).toEqual({ key: 'fact.skills', params: { n: 2, rated: 1 } });
    expect(stepFact('opportunities', { opportunities: { suggestions: [{ selected: true, title: 'T' }] } }, { ideaTitle: 'Nama semasa' }).params.title).toBe('Nama semasa');
    expect(stepFact('offer', { offer: { serviceName: 'X' } }).key).toBe('fact.offerDraft');
    expect(stepFact('offer', { offer: { serviceName: 'X', customer: 'c', problem: 'p', scope: 's', deliverables: ['d'], turnaround: '1' } }).key).toBe('fact.offer');
    expect(stepFact('pricing', { pricing: { hoursPerJob: 2, hourlyRate: 30, jobsPerMonth: 10, targetMarginPct: 20, chosenPrice: '', expenses: [] } }).params.price).toBe('75.00');
    expect(stepFact('pricing', { pricing: { hoursPerJob: '', expenses: [] } })).toBeNull();
    expect(stepFact('tracker', { leads: [{ status: 'new' }, { status: 'won' }] }).params).toEqual({ open: 1, total: 2 });
  });
  it('pipeline counts follow the 7-status order and omit empty statuses', () => {
    expect(pipelineCounts([{ status: 'won' }, { status: 'new' }, { status: 'new' }])).toEqual([{ status: 'new', count: 2 }, { status: 'won', count: 1 }]);
    expect(pipelineCounts(undefined)).toEqual([]);
  });
});

describe('brand assets (approved logo: S + arrow, SIDE white + QUEST gold on navy)', () => {
  it('uses the approved palette and keeps gradient ids unique per instance', () => {
    const a = symbolParts('color', 'a'); const b = symbolParts('color', 'b');
    expect(a.defs[0].attrs.id).not.toBe(b.defs[0].attrs.id);
    const svg = symbolSvg(); for (const c of [BRAND.navy, BRAND.blue, BRAND.violet, BRAND.gold]) expect(svg.toLowerCase()).toContain(c.toLowerCase());
    expect(fullSvg()).toMatch(/SIDE.*QUEST/);
  });
  it('mono variants use only currentColor (no brand colours)', () => {
    for (const svg of [symbolSvg({ variant: 'mono', tile: false }), fullSvg({ variant: 'mono' })]) { expect(svg).toContain('currentColor'); for (const c of [BRAND.blue, BRAND.violet, BRAND.gold, BRAND.navy]) expect(svg.toLowerCase()).not.toContain(c.toLowerCase()); }
  });
  it('committed files in public/brand are up to date (run `node scripts/build-brand.mjs`)', () => {
    const read = (n) => readFileSync(`public/brand/${n}`, 'utf8').trim();
    expect(read('logo-full.svg')).toBe(fullSvg({ variant: 'color' }));
    expect(read('logo-full-tagline.svg')).toBe(fullSvg({ variant: 'color', tagline: true }));
    expect(read('logo-symbol.svg')).toBe(symbolSvg({ variant: 'color', tile: true }));
    expect(read('logo-mono.svg')).toBe(symbolSvg({ variant: 'mono', tile: false }));
    expect(read('favicon.svg')).toBe(symbolSvg({ variant: 'color', tile: true, size: 32 }));
  });
  it('navy in the logo equals the navy design token', () => {
    expect(readFileSync('src/styles/variables.css', 'utf8').toLowerCase()).toContain(`--c-navy: ${BRAND.navy.toLowerCase()}`);
  });
  it('the tagline is only in the large logo, never the symbol/favicon', () => {
    expect(fullSvg({ tagline: true })).toContain('Ubah Kemahiran Anda Jadi Pendapatan'); expect(symbolSvg()).not.toContain('Ubah'); expect(readFileSync('public/brand/favicon.svg', 'utf8')).not.toContain('Ubah');
  });
});

describe('radar fallback when skills are in fewer than 3 categories', () => {
  const sk2 = (name, p, cat = 'digital') => ({ id: name, name, categoryId: cat, customCategory: '', proficiency: p, experienceYears: 0, evidenceStatus: 'self-reported', evidenceNote: '' });
  it('all skills in one category (3+ rated) → radar by individual skill, strongest first', () => {
    const s = skillSummary({ skills: [sk2('Social media', 5), sk2('Content writing', 4), sk2('Online marketing', 4), sk2('SEO', 2)] });
    expect(s.radarMode).toBe('skill'); expect(s.skillAxes.map((x) => x.label)).toEqual(['Social media', 'Content writing', 'Online marketing', 'SEO']); expect(s.skillAxes[0].value).toBe(5);
  });
  it('3+ categories → radar by category; fewer than 3 rated skills → no radar', () => {
    expect(skillSummary({ skills: [sk2('a', 3), sk2('b', 3, 'creative'), sk2('c', 3, 'technical')] }).radarMode).toBe('category');
    expect(skillSummary({ skills: [sk2('a', 3), sk2('b', 3)] }).radarMode).toBeNull();
    expect(skillSummary({ skills: [sk2('a', 3), sk2('b', 3), { ...sk2('c', 3), rated: false }] }).radarMode).toBeNull();
  });
  it('skill axes are capped at 8', () => expect(skillSummary({ skills: Array.from({ length: 10 }, (_, i) => sk2('s' + i, 3)) }).skillAxes).toHaveLength(8));
});
