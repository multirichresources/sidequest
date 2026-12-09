import { describe, it, expect } from 'vitest';
import { sanitizeProject } from '../src/core/sanitize.js';
import { parseBackup } from '../src/core/export.js';
import { createStorage, resolveBackend, STORAGE_KEY } from '../src/core/storage.js';
import { createStore } from '../src/core/state.js';
import { memoryBackend } from './helpers.js';

const bad = { id: 'pj', profileId: 'pf', name: 'P', notes: 5, skills: { skills: 'oops', hoursPerWeek: 'abc', workMode: 'zzz' }, opportunities: { suggestions: [{ id: 1 }, { id: 'o', title: 'T', reasons: 'x', assumptions: [1, 'a'] }] },
  offer: 5, pricing: { expenses: 'x', hoursPerJob: 'q' }, portfolio: { skillIds: 'x', realWork: [{ id: 'r', title: 'T', description: 'D', consent: false }, 'nope'] },
  outreach: { templates: [{ kind: 'initial', body: 'ok' }, { kind: 'bogus', body: 'x' }, { kind: 'followup1', body: '  ' }] },
  leads: [{ id: 'l', name: 'A', status: 'weird', nextActionDate: '2026-02-30' }, null, 7, { id: 'm' }] };

describe('sanitizeProject', () => {
  const { value: v, dropped } = sanitizeProject(bad);
  it('never throws and returns the shapes the UI expects', () => {
    expect(Array.isArray(v.skills.skills)).toBe(true); expect(v.skills.hoursPerWeek).toBeNull(); expect(v.skills.workMode).toBeNull();
    expect(v.offer).toBeNull(); expect(Array.isArray(v.pricing.expenses)).toBe(true); expect(v.pricing.hoursPerJob).toBe('');
    expect(v.portfolio.skillIds).toEqual([]); expect(Array.isArray(v.portfolio.realWork)).toBe(true); expect(Array.isArray(v.outreach.templates)).toBe(true); expect(v.notes).toBe('5'); // numbers are coerced to text, never left as non-strings
  });
  it('keeps salvageable items, repairs fields and drops the rest (counted)', () => {
    expect(v.opportunities.suggestions).toHaveLength(1); expect(v.opportunities.suggestions[0].assumptions).toEqual(['a']); expect(v.opportunities.suggestions[0].reasons).toEqual([]);
    expect(v.leads).toHaveLength(1); expect(v.leads[0].status).toBe('new'); expect(v.leads[0].nextActionDate).toBe('');
    expect(v.outreach.templates).toEqual([{ kind: 'initial', body: 'ok', edited: false }]);
    expect(v.portfolio.realWork).toHaveLength(0); // consent false → not a valid real-work entry
    expect(dropped).toBeGreaterThanOrEqual(6);
  });
  it('leaves valid data untouched (idempotent) and null payloads null', () => {
    const good = { id: 'p', profileId: 'f', name: 'P', skills: null, opportunities: null, offer: null, pricing: null, portfolio: null, outreach: null, leads: [] };
    const once = sanitizeProject(good); expect(once.dropped).toBe(0); expect(sanitizeProject(once.value).value).toEqual(once.value);
    const lead = { id: 'l', name: 'Ali', contact: '', channel: '', status: 'won', notes: 'n', nextAction: '', nextActionDate: '2026-12-01', createdAt: 'a', updatedAt: 'b', closedAt: 'c', history: [{ status: 'won', at: 'c' }] };
    expect(sanitizeProject({ ...good, leads: [lead] }).value.leads[0]).toEqual(lead);
  });
  it('drops user-visible markup nowhere: strings stay strings (no HTML interpretation)', () => {
    expect(sanitizeProject({ ...good(), leads: [{ id: 'l', name: '<img src=x onerror=1>' }] }).value.leads[0].name).toBe('<img src=x onerror=1>');
  });
});
const good = () => ({ id: 'p', profileId: 'f', name: 'P' });

describe('import/load use the sanitizer', () => {
  it('parseBackup reports how many items were dropped', () => {
    const r = parseBackup(JSON.stringify({ app: 'sidequest', data: { schemaVersion: 1, profiles: [{ id: 'pf', name: 'A' }], projects: [bad] } }));
    expect(r.ok).toBe(true); expect(r.dropped).toBeGreaterThan(0);
  });
  it('loading a parsable but malformed snapshot repairs it instead of crashing the UI later', () => {
    const b = memoryBackend({ [STORAGE_KEY]: JSON.stringify({ schemaVersion: 1, profiles: [{ id: 'pf', name: 'A' }], projects: [bad] }) });
    const s = createStore(createStorage(b)); s.init();
    expect(s.getLoadError()).toBeNull(); expect(s.getRepaired()).toBeGreaterThan(0); expect(Array.isArray(s.get().projects[0].skills.skills)).toBe(true);
  });
});

describe('storage backend fallback', () => {
  it('uses an in-memory store (non-persistent) when localStorage throws on access', () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new DOMException('denied', 'SecurityError'); } });
    try {
      const r = resolveBackend(); expect(r.persistent).toBe(false);
      const st = createStorage(); expect(st.persistent).toBe(false);
      const store = createStore(st); store.init(); expect(store.isPersistent()).toBe(false);
      expect(store.createProfile({ name: 'A' }).ok).toBe(true); expect(store.get().profiles).toHaveLength(1);
    } finally { if (original) Object.defineProperty(globalThis, 'localStorage', original); }
  });
  it('is persistent with a working localStorage', () => { expect(resolveBackend().persistent).toBe(true); expect(createStore(createStorage()).isPersistent()).toBe(true); });
});

describe('error codes (UI translates; no English leaks into the BM interface)', () => {
  it('storage load errors carry a code', () => {
    expect(createStorage(memoryBackend({ [STORAGE_KEY]: '{x' })).load().code).toBe('unreadable');
    expect(createStorage(memoryBackend({ [STORAGE_KEY]: JSON.stringify({ schemaVersion: 1, profiles: 5, projects: [] }) })).load().code).toBe('corrupted');
    expect(createStorage({ getItem() { throw new Error('x'); } }).load().code).toBe('unavailable');
    expect(createStorage({ setItem() { throw new Error('x'); } }).save({}).code).toBe('saveFailed');
  });
  it('parseBackup errors carry a code that has a BM translation', async () => {
    const { default: ms } = await import('../src/i18n/ms.js');
    const cases = [parseBackup('{'), parseBackup('{"a":1}'), parseBackup(JSON.stringify({ app: 'sidequest', data: { schemaVersion: 99, profiles: [], projects: [] } })), parseBackup(JSON.stringify({ app: 'sidequest', data: { schemaVersion: 1, profiles: 'x', projects: [] } }))];
    expect(cases.map((c) => c.code)).toEqual(['notJson', 'notSidequest', 'newerSchema', 'invalidStructure']);
    for (const c of cases) expect(ms['data.err.' + c.code]).toBeTruthy();
    for (const c of ['unavailable', 'corrupted', 'unreadable']) expect(ms['storage.err.' + c]).toBeTruthy();
  });
});
