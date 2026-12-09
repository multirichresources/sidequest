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
  return { ok: true, data };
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
