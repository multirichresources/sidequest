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
