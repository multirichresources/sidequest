import { describe, it, expect, beforeEach } from 'vitest';
import { createStorage } from '../src/core/storage.js';
import { createStore } from '../src/core/state.js';
import { memoryBackend } from './helpers.js';

let backend, store;
beforeEach(() => { backend = memoryBackend(); store = createStore(createStorage(backend)); store.init(); });

describe('profile & project model', () => {
  it('rejects invalid profile and project input', () => {
    expect(store.createProfile({ name: ' ' }).ok).toBe(false);
    expect(store.createProject('missing', { name: 'x' }).ok).toBe(false);
  });
  it('creates, edits and persists a profile and project', () => {
    const { profile } = store.createProfile({ name: 'Aisyah' });
    const { project } = store.createProject(profile.id, { name: 'Bookkeeping' });
    store.updateProject(project.id, { name: 'Bookkeeping v2', notes: 'n' });
    const reloaded = createStore(createStorage(backend)); reloaded.init();
    expect(reloaded.activeProject().name).toBe('Bookkeeping v2');
    expect(reloaded.activeProfile().name).toBe('Aisyah');
  });
  it('deleting a profile removes its projects and fixes active pointers', () => {
    const a = store.createProfile({ name: 'A' }).profile;
    store.createProject(a.id, { name: 'P1' });
    const b = store.createProfile({ name: 'B' }).profile;
    store.deleteProfile(b.id);
    expect(store.get().activeProfileId).toBe(a.id);
    store.deleteProfile(a.id);
    expect(store.get().projects).toHaveLength(0);
    expect(store.activeProfile()).toBeNull();
  });
  it('deleting the active project selects another of the same profile', () => {
    const a = store.createProfile({ name: 'A' }).profile;
    const p1 = store.createProject(a.id, { name: 'P1' }).project;
    const p2 = store.createProject(a.id, { name: 'P2' }).project;
    store.deleteProject(p2.id);
    expect(store.activeProject().id).toBe(p1.id);
  });
  it('switching project switches its profile; unknown ids are ignored', () => {
    const a = store.createProfile({ name: 'A' }).profile;
    const p1 = store.createProject(a.id, { name: 'P1' }).project;
    store.createProfile({ name: 'B' });
    store.switchProject(p1.id);
    expect(store.get().activeProfileId).toBe(a.id);
    expect(store.switchProject('zzz').ok).toBe(false);
  });
  it('reset clears everything including storage', () => {
    store.createProfile({ name: 'A' });
    store.reset();
    expect(store.get().profiles).toEqual([]);
    expect(backend.getItem('sidequest:v1')).toBeNull();
  });
  it('surfaces a load error for corrupted data and starts empty', () => {
    const b = memoryBackend({ 'sidequest:v1': '{bad' });
    const s = createStore(createStorage(b)); s.init();
    expect(s.getLoadError().message).toMatch(/could not be read/);
    expect(s.get().profiles).toEqual([]);
  });
  it('reports (not hides) a save failure', () => {
    const b = memoryBackend(); b.setItem = () => { throw new Error('quota'); };
    const s = createStore(createStorage(b)); s.init();
    expect(s.createProfile({ name: 'A' }).ok).toBe(false);
  });
});
