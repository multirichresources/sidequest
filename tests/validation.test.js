import { describe, it, expect } from 'vitest';
import { validateName, validateProfile, validateProject, validateNumber, validateSnapshot } from '../src/core/validation.js';

describe('validation', () => {
  it('rejects empty and whitespace names, trims valid ones', () => {
    expect(validateName('   ').ok).toBe(false);
    expect(validateName('  Aisyah ').value).toBe('Aisyah');
  });
  it('rejects over-long names', () => expect(validateProfile({ name: 'x'.repeat(81) }).ok).toBe(false));
  it('validates project notes length', () => {
    expect(validateProject({ name: 'A', notes: 'x'.repeat(1001) }).errors.notes).toBeTruthy();
    expect(validateProject({ name: 'A' }).ok).toBe(true);
  });
  it('validates numbers with bounds', () => {
    expect(validateNumber('', { label: 'Hours' }).ok).toBe(false);
    expect(validateNumber('abc').ok).toBe(false);
    expect(validateNumber(-1, { min: 0 }).ok).toBe(false);
    expect(validateNumber('5', { min: 0, max: 10 })).toEqual({ ok: true, value: 5 });
  });
  it('validates snapshot structure and referential integrity', () => {
    expect(validateSnapshot(null).ok).toBe(false);
    expect(validateSnapshot({ schemaVersion: 1, profiles: [], projects: [] }).ok).toBe(true);
    const bad = { schemaVersion: 1, profiles: [], projects: [{ id: 'p', name: 'x', profileId: 'nope' }] };
    expect(validateSnapshot(bad).ok).toBe(false);
  });
});
