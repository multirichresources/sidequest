import { describe, it, expect } from 'vitest';
import { normalizePhone, validateProspect } from '../src/core/validation.js';
import { prospectMessage, whatsappLink, prospectToLead } from '../src/engines/prospects.js';
import { isFirstWin, everWon, firstClientDate, applyStatus } from '../src/engines/leads.js';
import { sanitizeProject } from '../src/core/sanitize.js';
import { DEFAULT_TEMPLATES } from '../src/data/outreach.js';
import { scannerProgress } from '../src/engines/skill-profile.js';
import { matchServices } from '../src/engines/matching.js';

describe('phone for WhatsApp', () => {
  it('normalizes Malaysian numbers and rejects junk', () => {
    expect(normalizePhone('012-345 6789')).toBe('60123456789');
    expect(normalizePhone('+60 12 345 6789')).toBe('60123456789');
    expect(normalizePhone('abc')).toBe('');
    expect(normalizePhone('123')).toBe('');
  });
  it('prospect phone is optional; a bad one is an error in the form', () => {
    expect(validateProspect({ name: 'A' }).value.phone).toBe('');
    expect(validateProspect({ name: 'A', phone: '12' }).errors.phone).toBe('err.phone');
  });
  it('sanitizer drops a bad phone but keeps the prospect', () => {
    const r = sanitizeProject({ id: 'p', profileId: 'f', name: 'P', prospects: [{ id: 'x', name: 'Kedai', phone: 'zz' }, { id: 'y', name: 'Butik', phone: '0123456789' }] });
    expect(r.value.prospects.map((x) => x.phone)).toEqual(['', '60123456789']);
  });
});

describe('Tulis mesej', () => {
  const offer = { serviceName: 'Spreadsheet & laporan', customer: 'kedai kecil', problem: '' };
  it('fills only known data; unknown parts stay as [placeholders] and are listed', () => {
    const m = prospectMessage({ template: DEFAULT_TEMPLATES.initial, prospect: { name: 'Kedai Ali' }, profileName: 'Aisyah', offer });
    expect(m.text).toContain('Salam Kedai Ali'); expect(m.text).toContain('Saya Aisyah'); expect(m.text).toContain('Spreadsheet & laporan');
    expect(m.text).toContain('[masalah]'); expect(m.missing).toEqual(['masalah']);
    expect(m.text).not.toMatch(/RM\s?\d/);
  });
  it('the user\'s saved variables fill gaps, Offer wins when both exist', () => {
    const m = prospectMessage({ template: '{masalah} {perkhidmatan}', prospect: { name: 'A' }, offer, vars: { masalah: 'Rekod bersepah', perkhidmatan: 'lama' } });
    expect(m.text).toBe('Rekod bersepah Spreadsheet & laporan'); expect(m.missing).toEqual([]);
  });
  it('WhatsApp links: with and without a number, text encoded', () => {
    expect(whatsappLink('Salam & hi', '60123456789')).toBe('https://wa.me/60123456789?text=Salam%20%26%20hi');
    expect(whatsappLink('x')).toBe('https://wa.me/?text=x');
  });
  it('"I\'ve sent it" makes a Contacted lead with full history and the phone as contact', () => {
    const l = prospectToLead({ name: 'A', source: 'Google Maps', notes: 'n', phone: '60123456789' }, 'l1', 'T', 'contacted');
    expect(l.status).toBe('contacted'); expect(l.history.map((x) => x.status)).toEqual(['new', 'contacted']); expect(l.contact).toBe('+60123456789');
    expect(prospectToLead({ name: 'B' }, 'l2', 'T').history).toHaveLength(1);
  });
});

describe('first client', () => {
  const lead = (status, history = [{ status, at: '2026-01-01' }]) => ({ id: 'a', name: 'A', status, history });
  it('only a move to Won with no earlier Won counts', () => {
    const before = [lead('interested')]; const after = [applyStatus(before[0], 'won', '2026-12-11T00:00:00Z')];
    expect(isFirstWin(before, after)).toBe(true);
    expect(isFirstWin(after, after)).toBe(false);
    const wonThenLost = [applyStatus(after[0], 'lost')];
    expect(isFirstWin(wonThenLost, [applyStatus(wonThenLost[0], 'won')])).toBe(false);
    expect(everWon([])).toBe(false);
  });
  it('date: stored milestone first, else the earliest Won in history, else null', () => {
    expect(firstClientDate({ milestones: { firstClientAt: '2026-12-01' }, leads: [] })).toBe('2026-12-01');
    expect(firstClientDate({ leads: [lead('won', [{ status: 'won', at: '2026-05-02' }]), lead('won', [{ status: 'won', at: '2026-03-01' }])] })).toBe('2026-03-01');
    expect(firstClientDate({ leads: [lead('new')] })).toBeNull();
  });
  it('sanitizer keeps a valid milestone and drops junk', () => {
    expect(sanitizeProject({ id: 'p', profileId: 'f', name: 'P', milestones: { firstClientAt: '2026-12-11T00:00:00Z', x: 1 } }).value.milestones).toEqual({ firstClientAt: '2026-12-11T00:00:00Z' });
    expect(sanitizeProject({ id: 'p', profileId: 'f', name: 'P', milestones: 'x' }).value.milestones).toBeNull();
  });
});

describe('Skill Scanner: optional details never block ideas', () => {
  it('level only (years/evidence left default) completes the scanner and the matcher returns ideas', () => {
    const data = { skills: [{ id: 'a', name: 'Excel', categoryId: 'administrative', customCategory: '', proficiency: 4, rated: true }], hoursPerWeek: 8, workMode: 'online', startingCapital: 0, equipment: [] };
    expect(scannerProgress(data).s4).toBe(true);
    const m = matchServices(data); expect(m.insufficient).toBe(false); expect(m.results.length).toBeGreaterThan(0);
  });
  it('a skill without a level is not counted as rated (no default level)', () => {
    expect(scannerProgress({ skills: [{ id: 'a', name: 'X', rated: false, proficiency: 3 }], hoursPerWeek: 8, workMode: 'online', startingCapital: 0 }).s2).toBe(false);
  });
});
