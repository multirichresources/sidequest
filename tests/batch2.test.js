import { describe, it, expect } from 'vitest';
import { hourlyFromSalary } from '../src/engines/pricing.js';
import { summarizeTalks, validateTalk } from '../src/engines/validation.js';
import { VALIDATION_QUESTIONS } from '../src/data/validation.js';
import { buildIcs, leadReminders } from '../src/engines/calendar.js';
import { isClosed } from '../src/engines/leads.js';
import { sanitizeProject } from '../src/core/sanitize.js';

describe('E. hourly value from salary', () => {
  it('salary ÷ hours, rounded to sen', () => { expect(hourlyFromSalary(3520, 176)).toBe(20); expect(hourlyFromSalary('4000', '160')).toBe(25); expect(hourlyFromSalary(3000, 176)).toBe(17.05); });
  it('missing or invalid inputs give null (nothing is guessed)', () => {
    for (const [a, b] of [['', 176], [3000, ''], [0, 176], [3000, 0], [-1, 10], ['abc', 10], [3000, 800]]) expect(hourlyFromSalary(a, b)).toBeNull();
  });
});

describe('F. idea check', () => {
  it('questions ask about the past/present, never claim demand', () => {
    expect(VALIDATION_QUESTIONS).toHaveLength(5);
    expect(VALIDATION_QUESTIONS.join(' ').toLowerCase()).not.toMatch(/permintaan tinggi|pasti|untung|rm\s?\d/);
  });
  it('counts per idea only; done at 5; no verdict', () => {
    const talks = [...Array(5)].map((_, i) => ({ id: 't' + i, ideaId: 'a', who: 'x', reaction: i < 2 ? 'yes' : 'no' })).concat([{ id: 'z', ideaId: 'b', who: 'y', reaction: 'maybe' }]);
    expect(summarizeTalks(talks, 'a')).toEqual({ total: 5, target: 5, done: true, yes: 2, maybe: 0, no: 3 });
    expect(summarizeTalks(talks, 'b').done).toBe(false);
  });
  it('who is required; reaction optional', () => {
    expect(validateTalk({ who: '' }).errors.who).toBe('required');
    expect(validateTalk({ who: 'Pak Ali', reaction: 'weird' }).value.reaction).toBe('');
  });
  it('sanitizer keeps valid talks and drops junk', () => {
    const r = sanitizeProject({ id: 'p', profileId: 'f', name: 'P', validation: { talks: [{ id: 'a', ideaId: 'i', who: 'Pak Ali', reaction: 'yes', note: 'n' }, { id: 'b', who: 'no idea id' }, 'x'] } });
    expect(r.value.validation.talks).toHaveLength(1); expect(r.value.validation.talks[0].who).toBe('Pak Ali');
  });
});

describe('G. calendar (.ics)', () => {
  const leads = [
    { id: 'l1', name: 'Kedai Ali, Shah Alam', status: 'contacted', nextAction: 'Hantar susulan; tanya tarikh', nextActionDate: '2026-12-20', contact: '+60123456789' },
    { id: 'l2', name: 'Butik', status: 'won', nextActionDate: '2026-12-21' },
    { id: 'l3', name: 'Lama', status: 'new', nextActionDate: '2026-01-01' },
    { id: 'l4', name: 'Tiada tarikh', status: 'new', nextActionDate: '' },
  ];
  it('reminders: open leads with a date (from today on); closed leads skipped', () => {
    expect(leadReminders(leads, { isClosed, from: '2026-12-11' }).map((x) => x.uid)).toEqual(['lead-l1-2026-12-20']);
    expect(leadReminders(leads, { isClosed })).toHaveLength(2);
  });
  it('valid VCALENDAR: CRLF, all-day date, 9 a.m. alarm, escaped text, no contact details', () => {
    const ics = buildIcs(leadReminders(leads, { isClosed, from: '2026-12-11' }), { now: new Date('2026-12-11T10:00:00Z') });
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true); expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART;VALUE=DATE:20261220'); expect(ics).toContain('DTEND;VALUE=DATE:20261221');
    expect(ics).toContain('TRIGGER;RELATED=START:PT9H'); expect(ics).toContain('DTSTAMP:20261211T100000Z');
    expect(ics.replace(/\r\n /g, '')).toContain('SUMMARY:SIDEQUEST: Hantar susulan\; tanya tarikh — Kedai Ali\\, Shah Alam');
    expect(ics).not.toContain('60123456789');
    expect(ics.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
  });
  it('month/year roll-over for DTEND and bad dates are skipped', () => {
    const ics = buildIcs([{ uid: 'a', date: '2026-12-31', title: 'x' }, { uid: 'b', date: '31/12/2026', title: 'y' }]);
    expect(ics).toContain('DTEND;VALUE=DATE:20270101'); expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
  });
});
