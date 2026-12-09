import { describe, it, expect } from 'vitest';
import { validateOffer, validatePortfolio, validateRealWork } from '../src/core/validation.js';
import { generateOfferDescription, missingOfferFields, splitLines } from '../src/engines/offer.js';
import { renderPortfolioHtml, renderPortfolioText, esc, missingPortfolioFields } from '../src/engines/portfolio.js';
import { t } from '../src/i18n/index.js';
import ms from '../src/i18n/ms.js';

const offer = { serviceName: 'Hamparan untuk kedai', customer: 'peniaga kecil', problem: 'Rekod bersepah', scope: 'Susun data jualan', deliverables: 'Fail Excel\nPanduan ringkas', turnaround: '3 hari', exclusions: 'Perakaunan', requirements: 'Data mentah' };

describe('offer builder', () => {
  it('validates required fields and requires >=1 deliverable', () => {
    const r = validateOffer({});
    expect(Object.keys(r.errors)).toEqual(expect.arrayContaining(['serviceName', 'customer', 'problem', 'scope', 'turnaround', 'deliverables']));
    expect(validateOffer(offer).ok).toBe(true);
  });
  it('splits multi-line lists, trimming and de-duplicating', () => expect(splitLines(' a \n\nb\na')).toEqual(['a', 'b']));
  it('enforces length limits', () => {
    expect(validateOffer({ ...offer, scope: 'x'.repeat(801) }).errors.scope).toBe('tooLong');
    expect(validateOffer({ ...offer, deliverables: 'x'.repeat(201) }).errors.deliverables).toBe('tooLong');
  });
  it('reports missing fields for a saved offer', () => {
    expect(missingOfferFields(null)).toHaveLength(6);
    expect(missingOfferFields(validateOffer(offer).value)).toEqual([]);
  });
  it('generates an editable description containing every user field, no invented claims', () => {
    const d = generateOfferDescription(validateOffer(offer).value, t);
    for (const s of ['Hamparan untuk kedai', 'peniaga kecil', 'Rekod bersepah', 'Susun data jualan', 'Fail Excel', 'Panduan ringkas', '3 hari', 'Perakaunan', 'Data mentah']) expect(d).toContain(s);
    expect(d).not.toMatch(/jamin|guarantee|terbaik|RM\s?\d/i);
  });
  it('omits empty optional sections', () => {
    const d = generateOfferDescription(validateOffer({ ...offer, exclusions: '', requirements: '' }).value, t);
    expect(d).not.toContain(ms['offerdesc.exclusions']); expect(d).not.toContain(ms['offerdesc.requirements']);
  });
});

describe('portfolio', () => {
  const base = { displayName: 'Aisyah', headline: 'Penyedia hamparan' };
  it('validates basics and requires a brief when a sample title is given', () => {
    expect(validatePortfolio({}).errors).toMatchObject({ displayName: 'required', headline: 'required' });
    expect(validatePortfolio({ ...base, sample: { title: 'Contoh' } }).errors.sampleBrief).toBe('required');
    expect(validatePortfolio(base).ok).toBe(true);
    expect(missingPortfolioFields({})).toEqual(['displayName', 'headline']);
  });
  it('real client work requires title, description AND consent confirmation', () => {
    expect(validateRealWork({ title: 'A', description: 'B' }).errors.consent).toBe('required');
    expect(validateRealWork({ title: 'A', description: 'B', consent: 'yes' }).ok).toBe(false);
    expect(validateRealWork({ title: 'A', description: 'B', consent: true }).ok).toBe(true);
  });
  const data = { displayName: 'Aisyah', headline: 'Penyedia hamparan', summary: 'Ringkas', contact: 'emel@contoh.my',
    skills: [{ name: 'Excel', proficiency: 4, evidenceStatus: 'self-reported' }], offer: { serviceName: 'Hamparan', description: 'Penerangan' },
    sample: { title: 'Kedai rekaan', brief: 'Senario rekaan', approach: 'Cara' }, realWork: [{ title: 'Kerja A', description: 'Butiran' }] };
  it('always labels sample work as illustrative and real work as self-reported', () => {
    const html = renderPortfolioHtml(data, t);
    expect(html).toContain(ms['portfolio.sampleLabel']); expect(html).toContain(ms['portfolio.realLabel']);
    const txt = renderPortfolioText(data, t);
    expect(txt).toContain(ms['portfolio.sampleLabel']); expect(txt).toContain(ms['portfolio.realLabel']);
  });
  it('shows no real-work section and no verified wording when there is none', () => {
    const html = renderPortfolioHtml({ ...data, realWork: [] }, t);
    expect(html).not.toContain(ms['portfolio.secReal']); expect(html).not.toContain(ms['portfolio.realLabel']);
  });
  it('shows evidence status per skill (self-reported is not presented as verified)', () => {
    expect(renderPortfolioHtml(data, t)).toContain(ms['scanner.evidence.self-reported']);
  });
  it('escapes user content (no HTML/script injection) in export', () => {
    const evil = '<script>alert(1)</script><img src=x onerror=alert(1)> "q" & \'s\'';
    const html = renderPortfolioHtml({ ...data, displayName: evil, headline: evil, summary: evil, contact: evil, sample: { title: evil, brief: evil }, realWork: [{ title: evil, description: evil }], skills: [{ name: evil, proficiency: 3, evidenceStatus: 'self-reported' }], offer: { serviceName: evil, description: evil } }, t);
    expect(html).not.toMatch(/<script>|<img /);
    expect(esc(evil)).toContain('&lt;script&gt;');
  });
  it('contains the no-guarantee footer', () => expect(renderPortfolioHtml(data, t)).toContain('Tiada jaminan'));
});
