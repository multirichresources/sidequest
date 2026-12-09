// Backup export/import (JSON). Import validates fully before anything is replaced.
import { validateSnapshot } from './validation.js';
import { migrate } from './storage.js';
import { sanitizeProject } from './sanitize.js';

export function serializeBackup(data) {
  return JSON.stringify({ app: 'sidequest', exportedAt: new Date().toISOString(), data }, null, 2);
}

export function parseBackup(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch { return { ok: false, error: 'File is not valid JSON.', code: 'notJson' }; }
  if (!parsed || parsed.app !== 'sidequest' || !parsed.data) return { ok: false, error: 'This is not a SIDEQUEST backup file.', code: 'notSidequest' };
  let data;
  try { data = migrate(parsed.data); } catch (e) { return { ok: false, error: e.message, code: /newer/i.test(e.message) ? 'newerSchema' : 'invalidStructure' }; }
  const v = validateSnapshot(data);
  if (!v.ok) return { ok: false, error: v.errors[0], code: 'invalidStructure' };
  const n = normalizeSnapshot(data, parsed.exportedAt);
  return { ok: true, data: n.data, dropped: n.dropped };
}

export function downloadBackup(data, doc = document) {
  const blob = new Blob([serializeBackup(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = doc.createElement('a');
  a.href = url;
  a.download = `sidequest-backup-${new Date().toISOString().slice(0, 10)}.json`;
  doc.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Make an imported/loaded snapshot safe to use: valid active pointers, repaired payloads, only known fields.
// Returns the snapshot plus how many malformed items were dropped.
export function normalizeSnapshot(d, exportedAt = null) {
  const profiles = d.profiles.map((p) => ({ id: p.id, name: p.name, createdAt: p.createdAt ?? null, updatedAt: p.updatedAt ?? null }));
  let dropped = 0;
  const projects = d.projects.map((p) => { const r = sanitizeProject(p); dropped += r.dropped; return r.value; });
  const activeProfileId = profiles.some((p) => p.id === d.activeProfileId) ? d.activeProfileId : profiles[0]?.id ?? null;
  const activeProject = projects.find((p) => p.id === d.activeProjectId && p.profileId === activeProfileId)
    ?? projects.find((p) => p.profileId === activeProfileId);
  return { data: { schemaVersion: d.schemaVersion, activeProfileId, activeProjectId: activeProject?.id ?? null, lastBackupAt: exportedAt ?? d.lastBackupAt ?? null, profiles, projects }, dropped };
}

export function summarizeSnapshot(d) {
  return { profiles: d.profiles.length, projects: d.projects.length, leads: d.projects.reduce((n, p) => n + (p.leads?.length ?? 0), 0), prospects: d.projects.reduce((n, p) => n + (p.prospects?.length ?? 0), 0) };
}
