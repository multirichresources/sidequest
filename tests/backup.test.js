import { describe, it, expect } from 'vitest';
import { serializeBackup, parseBackup, normalizeSnapshot, summarizeSnapshot } from '../src/core/export.js';
import { createStorage, emptySnapshot } from '../src/core/storage.js';
import { createStore } from '../src/core/state.js';
import { memoryBackend } from './helpers.js';

const make = () => {
  const store = createStore(createStorage(memoryBackend())); store.init();
  const a = store.createProfile({ name: 'A' }).profile;
  const p = store.createProject(a.id, { name: 'P' }).project;
  store.setModule(p.id, 'leads', [{ id: 'l1', name: 'Ali', status: 'new' }]);
  store.setModule(p.id, 'offer', { serviceName: 'X' });
  return store;
};

describe('backup round trip', () => {
  it('export → import restores profiles, projects, module payloads and leads', () => {
    const s = make(); s.markBackup();
    const r = parseBackup(serializeBackup(s.get()));
    expect(r.ok).toBe(true);
    expect(r.data.profiles).toHaveLength(1); expect(r.data.projects[0].offer.serviceName).toBe('X'); expect(r.data.projects[0].leads[0].name).toBe('Ali');
    expect(summarizeSnapshot(r.data)).toEqual({ profiles: 1, projects: 1, leads: 1, prospects: 0 });
  });
  it('import into a fresh store persists and survives a reload', () => {
    const src = make(); const b = memoryBackend(); const dst = createStore(createStorage(b)); dst.init();
    expect(dst.replace(parseBackup(serializeBackup(src.get())).data).ok).toBe(true);
    const again = createStore(createStorage(b)); again.init();
    expect(again.activeProject().name).toBe('P'); expect(again.activeProject().leads).toHaveLength(1);
  });
  it('sets lastBackupAt on markBackup and on import (from the file date)', () => {
    const s = make(); expect(s.get().lastBackupAt).toBeNull(); s.markBackup(); expect(s.get().lastBackupAt).toBeTruthy();
    expect(parseBackup(serializeBackup(s.get())).data.lastBackupAt).toBeTruthy();
  });
  it('rejects malformed, foreign and dangling-reference files without touching data', () => {
    expect(parseBackup('{').ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: 'other', data: {} })).ok).toBe(false);
    const bad = { app: 'sidequest', data: { schemaVersion: 1, profiles: [], projects: [{ id: 'p', name: 'x', profileId: 'ghost' }] } };
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false);
    expect(parseBackup(JSON.stringify({ app: 'sidequest', data: { schemaVersion: 99, profiles: [], projects: [] } })).ok).toBe(false);
  });
  it('normalises active pointers and defaults for hand-edited files', () => {
    const { data: n } = normalizeSnapshot({ schemaVersion: 1, activeProfileId: 'nope', activeProjectId: 'nope', profiles: [{ id: 'a', name: 'A', evil: 'drop' }], projects: [{ id: 'p', profileId: 'a', name: 'P' }] });
    expect(n.activeProfileId).toBe('a'); expect(n.activeProjectId).toBe('p'); expect(n.projects[0].leads).toEqual([]); expect(n.profiles[0].evil).toBeUndefined();
  });
  it('empty snapshot has no active ids', () => { const { data: n } = normalizeSnapshot({ ...emptySnapshot() }); expect(n.activeProfileId).toBeNull(); });
});

describe('reset', () => {
  it('clears memory and storage, and a reload starts fresh', () => {
    const b = memoryBackend(); const s = createStore(createStorage(b)); s.init(); s.createProfile({ name: 'A' });
    s.reset(); const again = createStore(createStorage(b)); again.init();
    expect(again.get().profiles).toEqual([]); expect(again.getLoadError()).toBeNull();
  });
  it('setModule rejects unknown keys and projects', () => {
    const s = make(); const id = s.activeProject().id;
    expect(s.setModule(id, 'evil', 1).ok).toBe(false); expect(s.setModule('nope', 'offer', {}).ok).toBe(false);
    expect(s.setModule(id, 'outreach', { vars: {}, templates: [] }).ok).toBe(true);
  });
});
