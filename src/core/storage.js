// Storage concern only: read/write/validate/migrate the JSON snapshot in localStorage.
import { validateSnapshot } from './validation.js';
import { sanitizeProject } from './sanitize.js';

export const STORAGE_KEY = 'sidequest:v1';
export const SCHEMA_VERSION = 1;

export function emptySnapshot() {
  return { schemaVersion: SCHEMA_VERSION, activeProfileId: null, activeProjectId: null, lastBackupAt: null, profiles: [], projects: [] };
}

// Future schema migrations go here, keyed by the version they upgrade FROM.
const migrations = {};

export function migrate(data) {
  let d = data;
  while (d.schemaVersion < SCHEMA_VERSION) {
    const step = migrations[d.schemaVersion];
    if (!step) throw new Error(`No migration from schema ${d.schemaVersion}.`);
    d = step(d);
  }
  if (d.schemaVersion > SCHEMA_VERSION) throw new Error('Backup was made by a newer version of SIDEQUEST.');
  return d;
}

// Use localStorage when it really works; otherwise (blocked by privacy mode, sandboxed iframe, quota 0)
// fall back to an in-memory store so the app still runs — and tell the UI it is not persistent.
export function resolveBackend() {
  try {
    const ls = globalThis.localStorage;
    const probe = '__sidequest_probe__';
    ls.setItem(probe, '1'); ls.removeItem(probe);
    return { backend: ls, persistent: true };
  } catch {
    const m = new Map();
    return { backend: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }, persistent: false };
  }
}

export function createStorage(backend, persistent = true) {
  if (!backend) ({ backend, persistent } = resolveBackend());
  return {
    persistent,
    load() {
      let raw;
      try { raw = backend.getItem(STORAGE_KEY); }
      catch (e) { return { ok: false, data: emptySnapshot(), error: 'Browser storage is unavailable.', code: 'unavailable' }; }
      if (raw == null) return { ok: true, data: emptySnapshot(), fresh: true };
      try {
        const parsed = migrate(JSON.parse(raw));
        const v = validateSnapshot(parsed);
        if (!v.ok) return { ok: false, data: emptySnapshot(), error: 'Saved data is corrupted: ' + v.errors[0], code: 'corrupted', corruptRaw: raw };
        let dropped = 0;
        const projects = parsed.projects.map((p) => { const r = sanitizeProject(p); dropped += r.dropped; return r.value; });
        return { ok: true, data: { ...parsed, projects }, repaired: dropped };
      } catch (e) {
        return { ok: false, data: emptySnapshot(), error: 'Saved data could not be read: ' + e.message, code: 'unreadable', corruptRaw: raw };
      }
    },
    save(data) {
      try { backend.setItem(STORAGE_KEY, JSON.stringify(data)); return { ok: true }; }
      catch (e) { return { ok: false, error: 'Could not save (storage full or blocked).', code: 'saveFailed' }; }
    },
    clear() {
      try { backend.removeItem(STORAGE_KEY); return { ok: true }; }
      catch (e) { return { ok: false, error: 'Could not clear storage.' }; }
    },
  };
}
