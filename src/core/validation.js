// Pure validation helpers. Each returns { ok, errors: { field: message } }.
export function required(value) {
  return typeof value === 'string' ? value.trim().length > 0 : value != null;
}

export function validateName(name, { label = 'Name', max = 80 } = {}) {
  const errors = {};
  const v = typeof name === 'string' ? name.trim() : '';
  if (!v) errors.name = `${label} is required.`;
  else if (v.length > max) errors.name = `${label} must be ${max} characters or fewer.`;
  return { ok: Object.keys(errors).length === 0, errors, value: v };
}

export function validateProfile(input = {}) {
  const r = validateName(input.name, { label: 'Profile name' });
  return { ok: r.ok, errors: r.errors, value: { name: r.value } };
}

export function validateProject(input = {}) {
  const r = validateName(input.name, { label: 'Project name' });
  const errors = { ...r.errors };
  const notes = typeof input.notes === 'string' ? input.notes.trim() : '';
  if (notes.length > 1000) errors.notes = 'Notes must be 1000 characters or fewer.';
  return { ok: Object.keys(errors).length === 0, errors, value: { name: r.value, notes } };
}

export function validateNumber(value, { min = -Infinity, max = Infinity, label = 'Value' } = {}) {
  if (value === '' || value == null) return { ok: false, error: `${label} is required.` };
  const n = Number(value);
  if (!Number.isFinite(n)) return { ok: false, error: `${label} must be a number.` };
  if (n < min) return { ok: false, error: `${label} must be at least ${min}.` };
  if (n > max) return { ok: false, error: `${label} must be at most ${max}.` };
  return { ok: true, value: n };
}

// Structural check of a persisted/imported data snapshot.
export function validateSnapshot(data) {
  const errors = [];
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, errors: ['Backup is not a valid object.'] };
  if (typeof data.schemaVersion !== 'number') errors.push('Missing schemaVersion.');
  if (!Array.isArray(data.profiles)) errors.push('profiles must be an array.');
  if (!Array.isArray(data.projects)) errors.push('projects must be an array.');
  if (errors.length === 0) {
    const pids = new Set();
    for (const p of data.profiles) {
      if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') errors.push('A profile is malformed.');
      else pids.add(p.id);
    }
    for (const pr of data.projects) {
      if (!pr || typeof pr.id !== 'string' || typeof pr.name !== 'string') errors.push('A project is malformed.');
      else if (!pids.has(pr.profileId)) errors.push(`Project "${pr.name}" references a missing profile.`);
    }
  }
  return { ok: errors.length === 0, errors };
}
