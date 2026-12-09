import { describe, it, expect } from 'vitest';
import { t, hasKey } from '../src/i18n/index.js';
import { errText } from '../src/components/errors.js';

describe('i18n', () => {
  it('interpolates params and falls back to the key when missing', () => {
    expect(t('dash.deleteProjectMsg', { name: 'A' })).toContain('"A"');
    expect(t('does.not.exist')).toBe('does.not.exist');
    expect(hasKey('common.cancel')).toBe(true);
  });
  it('maps validation codes to text', () => {
    expect(errText('required')).toBe(t('err.required'));
    expect(errText('err.profileNameRequired')).toBe(t('err.profileNameRequired'));
    expect(errText(undefined)).toBe('');
  });
});

import ms from '../src/i18n/ms.js';
import { SERVICE_CATALOGUE } from '../src/data/service-catalogue.js';
import { DEFAULT_TEMPLATES, CHANNELS } from '../src/data/outreach.js';

describe('Malay copy quality (owner feedback: natural terms)', () => {
  const all = [...Object.values(ms), ...SERVICE_CATALOGUE.flatMap((s) => [s.name, ...s.tasks, ...s.customers]), ...Object.values(DEFAULT_TEMPLATES), ...CHANNELS.flatMap((c) => [c.name, c.how, c.caution])].join('\n');
  it('does not use the old awkward terms', () => {
    expect(all).not.toMatch(/Penjejak|Papan Pemuka|Pemadan|Pencari Pelanggan|Pengimbas|Pembina |Kalkulator|Sunting|Sandaran|Eksport|Prospek Baharu/);
  });
  it('uses the spec module names and the seven English status names', () => {
    expect([ms['nav.dashboard'], ms['skills.title'] ?? ms['scanner.title'], ms['match.title'], ms['offer.title'], ms['pricing.title'], ms['portfolio.title'], ms['finder.title'], ms['tracker.title']])
      .toEqual(['Dashboard', 'Skill Scanner', 'Opportunity Matcher', 'Offer Builder', 'Pricing Calculator', 'Portfolio Builder', 'Client Finder', 'Client Tracker']);
    expect(['new', 'contacted', 'replied', 'interested', 'negotiation', 'won', 'lost'].map((s) => ms['status.' + s])).toEqual(['New Lead', 'Contacted', 'Replied', 'Interested', 'Negotiation', 'Won', 'Lost']);
  });
  it('has well-formed strings: no double spaces, no empty values, balanced {placeholders}', () => {
    for (const [k, v] of Object.entries(ms)) {
      expect(v.trim().length, k).toBeGreaterThan(0);
      expect(v.replace(/^ /, ''), k).not.toMatch(/  /);
      expect((v.match(/\{/g) || []).length, k).toBe((v.match(/\}/g) || []).length);
    }
  });
});
