// Storage concern only: read/write/validate/migrate the JSON snapshot in localStorage.
import { validateSnapshot } from './validation.js';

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

export function createStorage(backend = globalThis.localStorage) {
  return {
    load() {
      let raw;
      try { raw = backend.getItem(STORAGE_KEY); }
      catch (e) { return { ok: false, data: emptySnapshot(), error: 'Browser storage is unavailable.' }; }
      if (raw == null) return { ok: true, data: emptySnapshot(), fresh: true };
      try {
        const parsed = migrate(JSON.parse(raw));
        const v = validateSnapshot(parsed);
        if (!v.ok) return { ok: false, data: emptySnapshot(), error: 'Saved data is corrupted: ' + v.errors[0], corruptRaw: raw };
        return { ok: true, data: parsed };
      } catch (e) {
        return { ok: false, data: emptySnapshot(), error: 'Saved data could not be read: ' + e.message, corruptRaw: raw };
      }
    },
    save(data) {
      try { backend.setItem(STORAGE_KEY, JSON.stringify(data)); return { ok: true }; }
      catch (e) { return { ok: false, error: 'Could not save (storage full or blocked).' }; }
    },
    clear() {
      try { backend.removeItem(STORAGE_KEY); return { ok: true }; }
      catch (e) { return { ok: false, error: 'Could not clear storage.' }; }
    },
  };
}
