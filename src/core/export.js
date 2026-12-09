// Backup export/import (JSON). Import validates fully before anything is replaced.
import { validateSnapshot } from './validation.js';
import { migrate } from './storage.js';

export function serializeBackup(data) {
  return JSON.stringify({ app: 'sidequest', exportedAt: new Date().toISOString(), data }, null, 2);
}

export function parseBackup(text) {
  let parsed;
  try { parsed = JSON.parse(text); } catch { return { ok: false, error: 'File is not valid JSON.' }; }
  if (!parsed || parsed.app !== 'sidequest' || !parsed.data) return { ok: false, error: 'This is not a SIDEQUEST backup file.' };
  let data;
  try { data = migrate(parsed.data); } catch (e) { return { ok: false, error: e.message }; }
  const v = validateSnapshot(data);
  if (!v.ok) return { ok: false, error: v.errors[0] };
  return { ok: true, data: normalizeSnapshot(data, parsed.exportedAt) };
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

// Make an imported snapshot safe to use: valid active pointers, sane defaults, only known fields.
export function normalizeSnapshot(d, exportedAt = null) {
  const profiles = d.profiles.map((p) => ({ id: p.id, name: p.name, createdAt: p.createdAt ?? null, updatedAt: p.updatedAt ?? null }));
  const projects = d.projects.map((p) => ({ ...p, notes: p.notes ?? '', leads: Array.isArray(p.leads) ? p.leads : [] }));
  const activeProfileId = profiles.some((p) => p.id === d.activeProfileId) ? d.activeProfileId : profiles[0]?.id ?? null;
  const activeProject = projects.find((p) => p.id === d.activeProjectId && p.profileId === activeProfileId)
    ?? projects.find((p) => p.profileId === activeProfileId);
  return { schemaVersion: d.schemaVersion, activeProfileId, activeProjectId: activeProject?.id ?? null, lastBackupAt: exportedAt ?? d.lastBackupAt ?? null, profiles, projects };
}

export function summarizeSnapshot(d) {
  return { profiles: d.profiles.length, projects: d.projects.length, leads: d.projects.reduce((n, p) => n + (p.leads?.length ?? 0), 0) };
}
