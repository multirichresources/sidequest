import { describe, it, expect } from 'vitest';
import { LEAD_STATUSES, applyStatus, isOverdue, summarize, sortLeads, todayStr, isClosed } from '../src/engines/leads.js';
import { validateLead, isRealDate, validateOutreach } from '../src/core/validation.js';

const lead = (o = {}) => ({ id: 'l', name: 'A', status: 'new', updatedAt: '2026-12-01T00:00:00.000Z', history: [{ status: 'new', at: 'x' }], ...o });

describe('lead statuses', () => {
  it('has exactly the seven required statuses in order', () => expect(LEAD_STATUSES).toEqual(['new', 'contacted', 'replied', 'interested', 'negotiation', 'won', 'lost']));
  it('applyStatus records history, closes on won/lost and reopens', () => {
    const a = applyStatus(lead(), 'contacted', '2026-12-02T00:00:00.000Z');
    expect(a.status).toBe('contacted'); expect(a.history).toHaveLength(2); expect(a.closedAt).toBeNull();
    const w = applyStatus(a, 'won', '2026-12-03T00:00:00.000Z');
    expect(w.closedAt).toBe('2026-12-03T00:00:00.000Z'); expect(isClosed(w.status)).toBe(true);
    expect(applyStatus(w, 'negotiation').closedAt).toBeNull();
  });
  it('is a no-op for the same status and rejects unknown ones', () => {
    const l = lead(); expect(applyStatus(l, 'new')).toBe(l);
    expect(() => applyStatus(l, 'banana')).toThrow();
  });
  it('does not mutate the input lead', () => { const l = lead(); applyStatus(l, 'replied'); expect(l.status).toBe('new'); expect(l.history).toHaveLength(1); });
});

describe('overdue, summary and sort', () => {
  const today = '2026-12-09';
  it('overdue only when dated before today and still open', () => {
    expect(isOverdue(lead({ nextActionDate: '2026-12-08' }), today)).toBe(true);
    expect(isOverdue(lead({ nextActionDate: '2026-12-09' }), today)).toBe(false);
    expect(isOverdue(lead({ nextActionDate: '2026-12-01', status: 'won' }), today)).toBe(false);
    expect(isOverdue(lead(), today)).toBe(false);
  });
  it('summarises counts per status, open and closed', () => {
    const s = summarize([lead(), lead({ status: 'won' }), lead({ status: 'lost' }), lead({ status: 'replied' })]);
    expect(s).toMatchObject({ total: 4, open: 2, closed: 2 }); expect(s.byStatus.won).toBe(1);
    expect(summarize([]).total).toBe(0);
  });
  it('sorts overdue first, then dated, then undated, closed last', () => {
    const ls = [lead({ id: 'closed', status: 'won' }), lead({ id: 'undated' }), lead({ id: 'soon', nextActionDate: '2026-12-20' }), lead({ id: 'late', nextActionDate: '2026-12-01' })];
    expect(sortLeads(ls, today).map((l) => l.id)).toEqual(['late', 'soon', 'undated', 'closed']);
  });
  it('todayStr formats local dates', () => expect(todayStr(new Date(2026, 0, 5))).toBe('2026-01-05'));
});

describe('lead validation', () => {
  it('requires a name and a valid status; trims', () => {
    expect(validateLead({}).errors.name).toBe('required');
    expect(validateLead({ name: 'A', status: 'bogus' }).errors.status).toBe('required');
    expect(validateLead({ name: '  Ali ' }).value).toMatchObject({ name: 'Ali', status: 'new' });
  });
  it('validates calendar dates', () => {
    expect(isRealDate('2026-02-30')).toBe(false); expect(isRealDate('2028-02-29')).toBe(true); expect(isRealDate('09/12/2026')).toBe(false);
    expect(validateLead({ name: 'A', nextActionDate: '2026-13-01' }).errors.nextActionDate).toBe('range');
    expect(validateLead({ name: 'A', nextActionDate: '' }).ok).toBe(true);
  });
  it('enforces length limits', () => {
    expect(validateLead({ name: 'x'.repeat(81) }).errors.name).toBe('tooLong');
    expect(validateLead({ name: 'A', notes: 'x'.repeat(1001) }).errors.notes).toBe('tooLong');
  });
});

describe('outreach validation', () => {
  it('requires non-empty templates within limits', () => {
    expect(validateOutreach({ templates: [{ kind: 'initial', body: ' ' }] }).errors.tpl0).toBe('required');
    expect(validateOutreach({ templates: [{ kind: 'initial', body: 'x'.repeat(2001) }] }).errors.tpl0).toBe('tooLong');
    expect(validateOutreach({ vars: { nama: 'x'.repeat(301) }, templates: [] }).errors.nama).toBe('tooLong');
    expect(validateOutreach({ vars: { nama: 'Ali' }, templates: [{ kind: 'initial', body: 'Hai' }] }).ok).toBe(true);
  });
});
