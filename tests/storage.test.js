import { describe, it, expect } from 'vitest';
import { createStorage, STORAGE_KEY, emptySnapshot, migrate } from '../src/core/storage.js';
import { serializeBackup, parseBackup } from '../src/core/export.js';
import { memoryBackend } from './helpers.js';

describe('storage', () => {
  it('returns an empty snapshot on first run', () => {
    const r = createStorage(memoryBackend()).load();
    expect(r.ok && r.fresh).toBe(true);
    expect(r.data.profiles).toEqual([]);
  });
  it('round-trips data', () => {
    const s = createStorage(memoryBackend());
    const d = { ...emptySnapshot(), profiles: [{ id: 'a', name: 'A' }] };
    expect(s.save(d).ok).toBe(true);
    expect(s.load().data.profiles[0].name).toBe('A');
  });
  it('reports corrupted JSON without throwing and keeps raw data', () => {
    const r = createStorage(memoryBackend({ [STORAGE_KEY]: '{oops' })).load();
    expect(r.ok).toBe(false);
    expect(r.corruptRaw).toBe('{oops');
    expect(r.data.profiles).toEqual([]);
  });
  it('reports structurally invalid data', () => {
    const r = createStorage(memoryBackend({ [STORAGE_KEY]: JSON.stringify({ schemaVersion: 1, profiles: 5, projects: [] }) })).load();
    expect(r.ok).toBe(false);
  });
  it('handles a failing backend (quota/blocked)', () => {
    const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('quota'); }, removeItem() { throw new Error('x'); } };
    const s = createStorage(bad);
    expect(s.load().ok).toBe(false);
    expect(s.save(emptySnapshot()).ok).toBe(false);
    expect(s.clear().ok).toBe(false);
  });
  it('rejects data from a newer schema', () => expect(() => migrate({ schemaVersion: 99 })).toThrow());
});

describe('backup export/import', () => {
  it('round-trips through serialize/parse', () => {
    const d = { ...emptySnapshot(), profiles: [{ id: 'a', name: 'A' }] };
    const r = parseBackup(serializeBackup(d));
    expect(r.ok).toBe(true);
    expect(r.data.profiles[0].id).toBe('a');
  });
  it('rejects invalid JSON, foreign files and bad structure', () => {
    expect(parseBackup('nope').ok).toBe(false);
    expect(parseBackup('{"a":1}').ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: 'sidequest', data: { schemaVersion: 1, profiles: 'x', projects: [] } })).ok).toBe(false);
  });
});
