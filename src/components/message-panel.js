// "Tulis mesej" panel shared by the Client Finder (prospects) and the Client Tracker (leads).
// Fills a template from data the user already gave; the user copies it or opens WhatsApp and presses Send.
import { h } from './dom.js';
import { banner } from './cards.js';
import { field } from './forms.js';
import { icon } from './icons.js';
import { notify } from './notifications.js';
import { t } from '../i18n/index.js';
import { DEFAULT_TEMPLATES, TEMPLATE_KINDS } from '../data/outreach.js';
import { prospectMessage, whatsappLink } from '../engines/prospects.js';

export function messagePanel({ person, phone = '', outreach = {}, profileName = '', offer = {}, kind = 'initial', sent = null, footer = null, onClose }) {
  const tplOf = (k) => (outreach.templates ?? []).find((y) => y.kind === k)?.body || DEFAULT_TEMPLATES[k];
  const kindSel = field({ label: t('finder.msgKind'), name: 'msgKind', value: kind, options: TEMPLATE_KINDS.map((k) => ({ value: k, label: t('finder.tpl.' + k) })) });
  const box = field({ label: t('finder.msgText'), name: 'msgText', type: 'textarea' }); box.control.rows = 9;
  const warn = h('div');
  const wa = h('a', { class: 'btn btn--primary', target: '_blank', rel: 'noopener noreferrer' }, t('finder.openWa'), h('span', { class: 'sr-only' }, ` ${t('finder.newTab')}`));
  const refresh = () => {
    const blanks = [...new Set([...box.control.value.matchAll(/\[(\w+)\]/g)].map((m) => m[1]))];
    warn.replaceChildren(blanks.length ? banner(t('finder.msgBlanks', { items: blanks.map((k) => `[${k}]`).join(', ') }), 'info') : '');
    wa.href = whatsappLink(box.control.value, phone);
  };
  const fill = () => { box.control.value = prospectMessage({ template: tplOf(kindSel.control.value), prospect: person, profileName, offer, vars: outreach.vars ?? {} }).text; refresh(); };
  kindSel.control.addEventListener('change', fill); box.control.addEventListener('input', refresh);
  fill();
  const copyBtn = h('button', { class: 'btn', type: 'button', onClick: async () => {
    try { await navigator.clipboard.writeText(box.control.value); notify(t('finder.copied'), 'success'); }
    catch { box.control.select(); notify(t('finder.copyFail'), 'error'); } } }, t('finder.copyMsg'));
  const sentId = `sent_${String(person.id ?? person.name).replace(/\W/g, '')}`;
  const panel = h('section', { class: 'subform msg', 'aria-label': t('finder.writeMsg') },
    h('h3', null, t('finder.writeMsgTo', { name: person.name })), h('p', { class: 'muted' }, t(phone ? 'finder.msgNoteNumber' : 'finder.msgNote')),
    kindSel.el, box.el, warn, h('div', { class: 'row' }, copyBtn, wa),
    sent ? h('div', { class: 'msg__sent' }, h('button', { class: 'btn btn--accent', type: 'button', 'aria-describedby': sentId, onClick: sent.onClick }, icon('check', 16), sent.label), h('p', { class: 'muted', id: sentId }, sent.hint)) : null,
    footer,
    h('div', { class: 'row' }, h('button', { class: 'btn btn--ghost', type: 'button', onClick: onClose }, t('common.close'))));
  return { el: panel, focus: () => kindSel.control.focus({ preventScroll: true }) };
}
