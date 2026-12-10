import { describe, it, expect } from 'vitest';
import { buildDrafts, suggestJobsPerMonth, isEmptyOffer, isEmptyPortfolio } from '../src/engines/quick-draft.js';
import { searchLinks } from '../src/engines/prospects.js';
import { SERVICE_CATALOGUE } from '../src/data/service-catalogue.js';
import { sanitizeProject } from '../src/core/sanitize.js';

const sk = (id, name, p) => ({ id, name, categoryId: 'administrative', customCategory: '', proficiency: p, experienceYears: 1, evidenceStatus: 'self-reported', evidenceNote: '', rated: true });
const project = (o = {}) => ({ id: 'p', profileId: 'f', name: 'P', skills: { skills: [sk('a', 'Excel', 5), sk('b', 'Laporan', 4), sk('c', 'Data entry', 3), sk('d', 'Emel', 2)], hoursPerWeek: 8, workMode: 'online', startingCapital: 0, equipment: [] },
  opportunities: { suggestions: [{ id: 'o1', source: 'engine', serviceId: 'spreadsheet-reports', title: 'Spreadsheet & laporan', selected: true }] }, offer: null, pricing: null, portfolio: null, leads: [], prospects: [], ...o });

describe('quick drafts', () => {
  it('needs a chosen idea', () => {
    expect(buildDrafts(project({ opportunities: { suggestions: [{ id: 'x', title: 'X', selected: false }] } })).ok).toBe(false);
  });
  it('drafts Offer from the chosen idea and the catalogue; turnaround is left for the user', () => {
    const r = buildDrafts(project(), { profileName: 'Aisyah', ideaTitle: 'Spreadsheet & laporan' });
    const svc = SERVICE_CATALOGUE.find((s) => s.id === 'spreadsheet-reports');
    expect(r.drafted).toEqual(['offer', 'pricing', 'portfolio']);
    expect(r.offer).toMatchObject({ serviceName: 'Spreadsheet & laporan', customer: svc.customers.join(' dan '), problem: svc.problem, deliverables: svc.tasks, turnaround: '', autoDraft: true });
  });
  it('pricing draft only sets a 20% margin — no hours, no rate, no price invented', () => {
    expect(buildDrafts(project()).pricing).toEqual({ hoursPerJob: '', hourlyRate: '', jobsPerMonth: '', targetMarginPct: 20, chosenPrice: '', expenses: [], autoDraft: true });
  });
  it('portfolio draft: profile name, headline, top 3 rated skills, labelled-sample text, package without a price when pricing is unknown', () => {
    const p = buildDrafts(project(), { profileName: 'Aisyah', ideaTitle: 'Spreadsheet & laporan' }).portfolio;
    expect(p.displayName).toBe('Aisyah'); expect(p.headline).toContain('Spreadsheet & laporan untuk'); expect(p.skillIds).toEqual(['a', 'b', 'c']);
    expect(p.sample.title).toMatch(/^Contoh:/); expect(p.sample.brief).toMatch(/^Senario rekaan:/);
    expect(p.packages).toHaveLength(1); expect(p.packages[0].price).toBe(''); expect(p.autoDraft).toBe(true); expect(p.realWork).toEqual([]);
  });
  it("package price comes from the user's own pricing when it is complete", () => {
    const pricing = { hoursPerJob: 2, hourlyRate: 30, jobsPerMonth: 10, targetMarginPct: 20, chosenPrice: '', expenses: [] };
    expect(buildDrafts(project({ pricing })).portfolio.packages[0].price).toBe(75);
  });
  it("never overwrites the user's own work", () => {
    const r = buildDrafts(project({ offer: { serviceName: 'Mine' }, pricing: { hoursPerJob: '', expenses: [] }, portfolio: { headline: 'Saya' } }));
    expect(r.drafted).toEqual([]); expect(r.skipped).toEqual(['offer', 'pricing', 'portfolio']); expect(r.offer).toBeUndefined();
  });
  it('empty-detection helpers', () => {
    expect(isEmptyOffer(null)).toBe(true); expect(isEmptyOffer({ serviceName: ' ' })).toBe(true); expect(isEmptyOffer({ deliverables: ['x'] })).toBe(false);
    expect(isEmptyPortfolio({ displayName: 'A' })).toBe(true); expect(isEmptyPortfolio({ packages: [{}] })).toBe(false);
  });
  it('custom idea: uses its own title/description, no catalogue facts', () => {
    const r = buildDrafts(project({ opportunities: { suggestions: [{ id: 'c', source: 'custom', serviceId: null, title: 'Kek hari jadi', description: 'Pelanggan mahu kek tema', selected: true }] } }));
    expect(r.offer).toMatchObject({ serviceName: 'Kek hari jadi', customer: '', problem: 'Pelanggan mahu kek tema', deliverables: [] });
  });
  it('drafts survive the sanitizer with their autoDraft flags', () => {
    const r = buildDrafts(project(), { profileName: 'A', ideaTitle: 'S' });
    const v = sanitizeProject({ ...project(), offer: r.offer, pricing: r.pricing, portfolio: r.portfolio }).value;
    expect(v.offer.autoDraft).toBe(true); expect(v.pricing.autoDraft).toBe(true); expect(v.portfolio.autoDraft).toBe(true); expect(v.portfolio.packages).toHaveLength(1);
  });
  it('jobs a month from free time (4 weeks), or empty when unknown', () => {
    expect(suggestJobsPerMonth(8, 2)).toBe(16); expect(suggestJobsPerMonth(3, 10)).toBe(1); expect(suggestJobsPerMonth(8, '')).toBe(''); expect(suggestJobsPerMonth(0, 2)).toBe('');
  });
  it('every catalogue service has a problem sentence without demand/price/income claims', () => {
    for (const s of SERVICE_CATALOGUE) { expect(s.problem.length).toBeGreaterThan(10); expect(s.problem).not.toMatch(/harga|kadar|pendapatan|gaji|permintaan tinggi|ramai|RM\s?\d|jamin/i); }
  });
});

describe('Google / Maps search links (user opens them; nothing is fetched)', () => {
  it('builds documented Google URLs with the encoded query', () => {
    const l = searchLinks(' kedai runcit ', 'Shah Alam');
    expect(l.query).toBe('kedai runcit Shah Alam');
    expect(l.maps).toBe('https://www.google.com/maps/search/?api=1&query=kedai%20runcit%20Shah%20Alam');
    expect(l.web).toBe('https://www.google.com/search?q=kedai%20runcit%20Shah%20Alam');
  });
  it('encodes special characters and needs a customer type', () => {
    expect(searchLinks('kafe & bakeri', '').web).toBe('https://www.google.com/search?q=kafe%20%26%20bakeri');
    expect(searchLinks('', 'Shah Alam')).toBeNull();
  });
});
