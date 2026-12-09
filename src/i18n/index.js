import ms from './ms.js';

const dictionaries = { ms };
let lang = 'ms';

export const setLanguage = (l) => { if (dictionaries[l]) lang = l; };
export const hasKey = (key) => key in dictionaries[lang];

// t('dash.deleteProfileMsg', { name, n }) — missing keys return the key itself (visible in tests).
export function t(key, params = {}) {
  const raw = dictionaries[lang][key] ?? key;
  return raw.replace(/\{(\w+)\}/g, (_, k) => (params[k] ?? `{${k}}`));
}
