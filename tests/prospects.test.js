import { describe, it, expect } from 'vitest';
import { filterProspects, prospectToLead, distinct } from '../src/engines/prospects.js';
import { validateProspect, validatePackage, validateOutreach } from '../src/core/validation.js';
import { sanitizeProject } from '../src/core/sanitize.js';
import { createStore } from '../src/core/state.js';
import { createStorage } from '../src/core/storage.js';
import { memoryBackend } from './helpers.js';

const pr = (name, o = {}) => ({ id: name, name, category: 'Kedai', source: 'Rangkaian', notes: '', createdAt: '2026-12-01T00:00:00Z', moved: false, ...o });

describe('prospects', () => {
  it('validates name (required), lengths and trims', () => {
    expect(validateProspect({}).errors.name).toBe('required');
    expect(validateProspect({ name: ' Ali ', category: 'K' }).value.name).toBe('Ali');
    expect(validateProspect({ name: 'x'.repeat(81) }).errors.name).toBe('tooLong'); expect(validateProspect({ name: 'a', notes: 'x'.repeat(501) }).errors.notes).toBe('tooLong');
  });
  it('filters by text (name or notes, accent/case-insensitive), category, source; hides moved by default', () => {
    const list = [pr('Kedai Ali', { notes: 'Jual Kuih' }), pr('Butik Aira', { category: 'Butik', source: 'Komuniti' }), pr('Lama', { moved: true })];
    expect(filterProspects(list).map((p) => p.name).sort()).toEqual(['Butik Aira', 'Kedai Ali']);
    expect(filterProspects(list, { q: 'KUIH' }).map((p) => p.name)).toEqual(['Kedai Ali']);
    expect(filterProspects(list, { category: 'Butik' }).map((p) => p.name)).toEqual(['Butik Aira']);
    expect(filterProspects(list, { source: 'Komuniti' }).map((p) => p.name)).toEqual(['Butik Aira']);
    expect(filterProspects(list, { showMoved: true })).toHaveLength(3); expect(filterProspects(undefined)).toEqual([]);
  });
  it('newest first, then by name', () => {
    expect(filterProspects([pr('B', { createdAt: '2026-12-01' }), pr('A', { createdAt: '2026-12-02' })]).map((p) => p.name)).toEqual(['A', 'B']);
  });
  it('moving to the Tracker creates a New Lead with the same facts', () => {
    const lead = prospectToLead(pr('Kedai Ali', { notes: 'nota', source: 'WhatsApp' }), 'lead1', '2026-12-09T00:00:00Z');
    expect(lead).toMatchObject({ id: 'lead1', name: 'Kedai Ali', channel: 'WhatsApp', notes: 'nota', status: 'new', closedAt: null }); expect(lead.history).toEqual([{ status: 'new', at: '2026-12-09T00:00:00Z' }]);
  });
  it('distinct returns sorted unique non-empty values', () => expect(distinct([pr('a', { category: 'B' }), pr('b', { category: 'A' }), pr('c', { category: '' }), pr('d', { category: 'B' })], 'category')).toEqual(['A', 'B']));
  it('new projects start with an empty prospect list; setModule accepts the key', () => {
    const s = createStore(createStorage(memoryBackend())); s.init(); const a = s.createProfile({ name: 'A' }).profile; const p = s.createProject(a.id, { name: 'P' }).project;
    expect(p.prospects).toEqual([]); expect(s.setModule(p.id, 'prospects', [pr('X')]).ok).toBe(true);
  });
  it('sanitizer keeps valid prospects, drops malformed ones (counted) and tolerates missing key', () => {
    const base = { id: 'p', profileId: 'f', name: 'P' };
    const r = sanitizeProject({ ...base, prospects: [pr('Ok', { moved: true }), { id: 1 }, null, { id: 'x', name: '' }] });
    expect(r.value.prospects).toHaveLength(1); expect(r.value.prospects[0].moved).toBe(true); expect(r.dropped).toBe(3);
    expect(sanitizeProject(base).value.prospects).toEqual([]);
  });
});

describe('portfolio packages & outreach checklist', () => {
  it('package: name required, price optional but must be a sane number', () => {
    expect(validatePackage({}).errors.name).toBe('required');
    expect(validatePackage({ name: 'Asas', price: '' }).value.price).toBe(''); expect(validatePackage({ name: 'Asas', price: '120.5' }).value.price).toBe(120.5);
    expect(validatePackage({ name: 'Asas', price: '-1' }).errors.price).toBe('range'); expect(validatePackage({ name: 'Asas', price: 'abc' }).errors.price).toBe('range');
  });
  it('sanitizer keeps up to 5 valid packages and the checklist ticks', () => {
    const pk = (i) => ({ id: 'k' + i, name: 'P' + i, description: '', price: '' });
    const r = sanitizeProject({ id: 'p', profileId: 'f', name: 'P', portfolio: { displayName: 'A', headline: 'H', packages: [...[1, 2, 3, 4, 5, 6].map(pk), { id: 'bad' }] }, outreach: { vars: {}, templates: [], checks: { a: true, b: false, c: 'yes' } } }).value;
    expect(r.portfolio.packages).toHaveLength(5); expect(r.outreach.checks).toEqual({ a: true });
  });
  it('validateOutreach carries checklist ticks through', () => expect(validateOutreach({ templates: [], checks: { a: true, b: false } }).value.checks).toEqual({ a: true }));
});
