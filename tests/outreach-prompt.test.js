import { describe, it, expect } from 'vitest';
import { buildPrompt, fillTemplate, PROMPT_KINDS } from '../src/engines/prompt.js';
import { DEFAULT_TEMPLATES, TEMPLATE_KINDS, CHANNELS, GENERIC_PROSPECT_TYPES } from '../src/data/outreach.js';
import { prospectTypes } from '../src/modules/client-finder/index.js';
import { t } from '../src/i18n/index.js';
import ms from '../src/i18n/ms.js';

const ctx = { skills: [{ name: 'Excel', proficiency: 4 }], offer: { serviceName: 'Hamparan', customer: 'peniaga kecil', problem: 'Rekod bersepah', scope: 'Susun data', deliverables: ['Fail Excel'], description: 'Penerangan' } };

describe('templates', () => {
  it('fills placeholders and leaves visible [placeholders] for blanks', () => {
    expect(fillTemplate('Salam {nama}, saya {pengirim}', { nama: 'Ali', pengirim: ' ' })).toBe('Salam Ali, saya [pengirim]');
  });
  it('has a default for every kind, each with a polite opt-out / no pressure', () => {
    for (const k of TEMPLATE_KINDS) expect(DEFAULT_TEMPLATES[k].length).toBeGreaterThan(40);
    expect(DEFAULT_TEMPLATES.initial).toMatch(/tak apa|tiada masalah/i);
  });
  it('contains no false urgency, guarantees or income claims', () => {
    const all = Object.values(DEFAULT_TEMPLATES).join(' ');
    expect(all).not.toMatch(/segera|terhad|hari ini sahaja|jamin|guarantee|dijamin|pendapatan|RM\s?\d/i);
  });
});

describe('channels & guidance (ethics)', () => {
  it('every channel has how + caution and none recommends scraping/bulk/automation', () => {
    for (const c of CHANNELS) { expect(c.how && c.caution).toBeTruthy(); expect(`${c.how} ${c.name}`).not.toMatch(/scrap|pukal|automasi|beli senarai/i); }
  });
  it('rules warn against scraping and bulk messaging, and the employer check is present', () => {
    expect(ms['finder.rule2']).toMatch(/jangan/i); expect(ms['finder.employer']).toMatch(/kontrak kerja/i);
  });
  it('prospect types come from the user offer/idea, falling back to generic ones', () => {
    expect(prospectTypes({ offer: { customer: 'peniaga kecil' } })).toContain('peniaga kecil');
    expect(prospectTypes({})).toEqual(GENERIC_PROSPECT_TYPES);
    const withIdea = prospectTypes({ opportunities: { suggestions: [{ selected: true, serviceId: 'tutoring' }] } });
    expect(withIdea).toContain('pelajar');
  });
});

describe('prompt workflow', () => {
  it('builds each prompt kind from user data and always includes the anti-invention rules', () => {
    for (const k of PROMPT_KINDS) {
      const p = buildPrompt(k, ctx, t);
      expect(p).toContain(ms['prompt.rules']); expect(p).toMatch(/jangan reka/i);
    }
    const p = buildPrompt('offer-improve', ctx, t);
    for (const s of ['Excel', 'Hamparan', 'peniaga kecil', 'Rekod bersepah', 'Fail Excel', 'Penerangan']) expect(p).toContain(s);
  });
  it('works with an empty project (placeholders, no crash)', () => {
    for (const k of PROMPT_KINDS) expect(() => buildPrompt(k, {}, t)).not.toThrow();
  });
  it('rejects unknown kinds; mentions no API key or integration', () => {
    expect(() => buildPrompt('x', ctx, t)).toThrow();
    expect(PROMPT_KINDS.map((k) => buildPrompt(k, ctx, t)).join(' ')).not.toMatch(/api[ _-]?key|sk-[a-z0-9]/i);
  });
});

import { suggestionTitle } from '../src/modules/opportunity-matcher/index.js';
describe('suggestion titles', () => {
  it('shows the current catalogue name for unedited generated ideas, but never overrides user edits', () => {
    const base = { source: 'engine', serviceId: 'spreadsheet-reports', title: 'Penyediaan hamparan & laporan', edited: false };
    expect(suggestionTitle(base)).toBe('Spreadsheet & laporan');
    expect(suggestionTitle({ ...base, edited: true, title: 'Tajuk saya' })).toBe('Tajuk saya');
    expect(suggestionTitle({ source: 'custom', serviceId: null, title: 'Idea sendiri', edited: false })).toBe('Idea sendiri');
    expect(suggestionTitle({ ...base, serviceId: 'hilang' })).toBe('Penyediaan hamparan & laporan');
  });
});
