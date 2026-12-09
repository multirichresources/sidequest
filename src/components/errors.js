import { t, hasKey } from '../i18n/index.js';
// Turn a validation code (i18n key or short code like "required") into text.
export const errText = (code) => (!code ? '' : hasKey(code) ? t(code) : t('err.' + code));
