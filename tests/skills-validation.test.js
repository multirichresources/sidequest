import { describe, it, expect } from 'vitest';
import { validateSkill, validateWorkProfile, parseEquipment } from '../src/core/validation.js';

const good = { name: 'Excel', categoryId: 'administrative', proficiency: 4, experienceYears: 3, evidenceStatus: 'self-reported' };

describe('validateSkill', () => {
  it('accepts a valid skill and trims', () => {
    const r = validateSkill({ ...good, name: '  Excel  ' });
    expect(r.ok).toBe(true); expect(r.value.name).toBe('Excel');
  });
  it('requires name, category and proficiency 1-5', () => {
    expect(validateSkill({ ...good, name: ' ' }).errors.name).toBe('required');
    expect(validateSkill({ ...good, categoryId: 'nope' }).errors.categoryId).toBeTruthy();
    expect(validateSkill({ ...good, proficiency: 6 }).errors.proficiency).toBeTruthy();
    expect(validateSkill({ ...good, proficiency: 0 }).ok).toBe(false);
  });
  it('requires a custom category name only for the custom category', () => {
    expect(validateSkill({ ...good, categoryId: 'custom' }).errors.customCategory).toBe('required');
    const r = validateSkill({ ...good, categoryId: 'custom', customCategory: 'Penternakan' });
    expect(r.ok).toBe(true); expect(r.value.customCategory).toBe('Penternakan');
    expect(validateSkill({ ...good, customCategory: 'x' }).value.customCategory).toBe('');
  });
  it('requires an evidence note when evidence is "provided" (never auto-verified)', () => {
    expect(validateSkill({ ...good, evidenceStatus: 'evidence-provided' }).errors.evidenceNote).toBe('required');
    expect(validateSkill({ ...good, evidenceStatus: 'evidence-provided', evidenceNote: 'portfolio.example/x' }).ok).toBe(true);
    expect(validateSkill({ ...good, evidenceStatus: 'verified' }).ok).toBe(false);
  });
  it('bounds experience years', () => {
    expect(validateSkill({ ...good, experienceYears: -1 }).ok).toBe(false);
    expect(validateSkill({ ...good, experienceYears: 61 }).ok).toBe(false);
    expect(validateSkill({ ...good, experienceYears: '' }).value.experienceYears).toBe(0);
  });
});

describe('validateWorkProfile / parseEquipment', () => {
  const wp = { hoursPerWeek: 8, workMode: 'online', startingCapital: 0, equipment: 'komputer, telefon' };
  it('accepts valid input including zero capital', () => expect(validateWorkProfile(wp).ok).toBe(true));
  it('rejects bad hours, mode and capital', () => {
    expect(validateWorkProfile({ ...wp, hoursPerWeek: 0 }).errors.hoursPerWeek).toBe('range');
    expect(validateWorkProfile({ ...wp, hoursPerWeek: '' }).errors.hoursPerWeek).toBe('required');
    expect(validateWorkProfile({ ...wp, workMode: 'x' }).errors.workMode).toBeTruthy();
    expect(validateWorkProfile({ ...wp, startingCapital: -5 }).errors.startingCapital).toBe('range');
  });
  it('parses equipment lists, de-duplicating', () => expect(parseEquipment('a, b;\n a ,,c')).toEqual(['a', 'b', 'c']));
});
