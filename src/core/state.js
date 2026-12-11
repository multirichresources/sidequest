// In-memory store with profile/project CRUD. Persists through an injected storage.
import { emptySnapshot } from './storage.js';
import { validateProfile, validateProject } from './validation.js';

import { uid } from './id.js';
const MODULE_KEYS = ['skills', 'opportunities', 'offer', 'pricing', 'portfolio', 'leads', 'outreach', 'prospects', 'milestones', 'validation'];
const now = () => new Date().toISOString();

export function createStore(storage) {
  let data = emptySnapshot();
  let loadError = null;
  let repaired = 0;
  const listeners = new Set();

  const persist = () => {
    const r = storage.save(data);
    listeners.forEach((fn) => fn(data));
    return r;
  };

  const api = {
    init() {
      const r = storage.load();
      data = r.data;
      loadError = r.ok ? null : { code: r.code, message: r.error, corruptRaw: r.corruptRaw };
      repaired = r.repaired ?? 0;
      return r;
    },
    get: () => data,
    getLoadError: () => loadError,
    getRepaired: () => repaired,
    isPersistent: () => storage.persistent !== false,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    markBackup() { data.lastBackupAt = now(); return { ok: persist().ok }; },
    replace(snapshot) { data = snapshot; loadError = null; return persist(); },
    reset() { data = emptySnapshot(); loadError = null; storage.clear(); listeners.forEach((fn) => fn(data)); },

    activeProfile: () => data.profiles.find((p) => p.id === data.activeProfileId) || null,
    activeProject: () => data.projects.find((p) => p.id === data.activeProjectId) || null,
    projectsOf: (profileId) => data.projects.filter((p) => p.profileId === profileId),

    createProfile(input) {
      const v = validateProfile(input);
      if (!v.ok) return { ok: false, errors: v.errors };
      const profile = { id: uid('prof'), name: v.value.name, createdAt: now(), updatedAt: now() };
      data.profiles.push(profile);
      data.activeProfileId = profile.id;
      data.activeProjectId = null;
      const r = persist();
      return { ok: r.ok, profile, saveError: r.error };
    },
    updateProfile(id, input) {
      const p = data.profiles.find((x) => x.id === id);
      if (!p) return { ok: false, errors: { name: 'err.notFound' } };
      const v = validateProfile(input);
      if (!v.ok) return { ok: false, errors: v.errors };
      p.name = v.value.name; p.updatedAt = now();
      const r = persist();
      return { ok: r.ok, profile: p, saveError: r.error };
    },
    // Deleting a profile also deletes its projects (callers must confirm first).
    deleteProfile(id) {
      if (!data.profiles.some((p) => p.id === id)) return { ok: false };
      data.profiles = data.profiles.filter((p) => p.id !== id);
      data.projects = data.projects.filter((p) => p.profileId !== id);
      if (data.activeProfileId === id) { data.activeProfileId = data.profiles[0]?.id ?? null; data.activeProjectId = null; }
      const r = persist();
      return { ok: r.ok, saveError: r.error };
    },
    switchProfile(id) {
      if (!data.profiles.some((p) => p.id === id)) return { ok: false };
      data.activeProfileId = id;
      data.activeProjectId = data.projects.find((p) => p.profileId === id)?.id ?? null;
      return { ok: persist().ok };
    },

    createProject(profileId, input) {
      if (!data.profiles.some((p) => p.id === profileId)) return { ok: false, errors: { name: 'err.needProfile' } };
      const v = validateProject(input);
      if (!v.ok) return { ok: false, errors: v.errors };
      const project = {
        id: uid('proj'), profileId, name: v.value.name, notes: v.value.notes,
        createdAt: now(), updatedAt: now(),
        // Module payloads are filled in by later sprints; null = not started.
        skills: null, opportunities: null, offer: null, pricing: null, portfolio: null, outreach: null, prospects: [], leads: [], milestones: null, validation: null,
      };
      data.projects.push(project);
      data.activeProjectId = project.id;
      const r = persist();
      return { ok: r.ok, project, saveError: r.error };
    },
    updateProject(id, input) {
      const p = data.projects.find((x) => x.id === id);
      if (!p) return { ok: false, errors: { name: 'err.notFound' } };
      const v = validateProject(input);
      if (!v.ok) return { ok: false, errors: v.errors };
      p.name = v.value.name; p.notes = v.value.notes; p.updatedAt = now();
      const r = persist();
      return { ok: r.ok, project: p, saveError: r.error };
    },
    deleteProject(id) {
      if (!data.projects.some((p) => p.id === id)) return { ok: false };
      data.projects = data.projects.filter((p) => p.id !== id);
      if (data.activeProjectId === id) data.activeProjectId = data.projects.find((p) => p.profileId === data.activeProfileId)?.id ?? null;
      const r = persist();
      return { ok: r.ok, saveError: r.error };
    },
    // Replace one module payload of a project (skills, opportunities, ...).
    setModule(projectId, key, value) {
      const p = data.projects.find((x) => x.id === projectId);
      if (!p || !MODULE_KEYS.includes(key)) return { ok: false };
      p[key] = value; p.updatedAt = now();
      const r = persist();
      return { ok: r.ok, saveError: r.error };
    },
    switchProject(id) {
      const p = data.projects.find((x) => x.id === id);
      if (!p) return { ok: false };
      data.activeProjectId = id; data.activeProfileId = p.profileId;
      return { ok: persist().ok };
    },
  };
  return api;
}
