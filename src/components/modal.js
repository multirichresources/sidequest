import { h } from './dom.js';
import { t } from '../i18n/index.js';
import { icon } from './icons.js';

// Accessible confirm dialog (focus moves in, Esc cancels, focus returns). Resolves true/false.
export function confirmDialog({ title, message, confirmLabel = t('common.confirm'), danger = false, requireText = null }) {
  return new Promise((resolve) => {
    const previous = document.activeElement;
    const done = (v) => { overlay.remove(); document.removeEventListener('keydown', onKey); previous?.focus?.(); resolve(v); };
    const cancel = h('button', { type: 'button', class: 'btn', onClick: () => done(false) }, t('common.cancel'));
    const ok = h('button', { type: 'button', class: `btn ${danger ? 'btn--danger' : 'btn--primary'}`, onClick: () => done(true) }, confirmLabel);
    // Optional typed confirmation for irreversible actions (confirm stays disabled until the word matches).
    const typed = requireText ? h('input', { type: 'text', id: 'modal-type', autocomplete: 'off', 'aria-label': t('modal.typeToConfirm', { word: requireText }) }) : null;
    if (typed) { ok.disabled = true; typed.addEventListener('input', () => { ok.disabled = typed.value.trim() !== requireText; }); }
    const overlay = h('div', { class: 'modal-overlay' },
      h('div', { class: 'modal', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': 'modal-title', 'aria-describedby': 'modal-msg' },
        h('h2', { id: 'modal-title' }, title), h('p', { id: 'modal-msg' }, message), typed ? h('p', null, h('label', { for: 'modal-type' }, t('modal.typeToConfirm', { word: requireText })), typed) : null,
        h('div', { class: 'modal__actions' }, cancel, ok)));
    const onKey = (e) => {
      if (e.key === 'Escape') done(false);
      if (e.key === 'Tab') {
        const f = [typed, cancel, ok].filter((x) => x && !x.disabled); const i = f.indexOf(document.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.append(overlay);
    (typed ?? cancel).focus();
  });
}

// One-off celebration (e.g. first client). Esc / Tutup closes; focus returns. Never auto-repeats (callers decide when).
export function celebrateDialog({ title, message, steps = [], link = null }) {
  const previous = document.activeElement;
  const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); previous?.focus?.(); };
  const closeBtn = h('button', { type: 'button', class: 'btn', onClick: close }, t('common.close'));
  const go = link ? h('a', { class: 'btn btn--accent', href: link.href, onClick: close }, link.label) : null;
  const overlay = h('div', { class: 'modal-overlay' },
    h('div', { class: 'modal modal--celebrate', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'cel-title', 'aria-describedby': 'cel-msg' },
      h('div', { class: 'celebrate__burst', 'aria-hidden': 'true' }, icon('check', 36)),
      h('h2', { id: 'cel-title' }, title), h('p', { id: 'cel-msg' }, message),
      steps.length ? h('ol', { class: 'celebrate__steps' }, steps.map((x) => h('li', null, x))) : null,
      h('div', { class: 'modal__actions' }, closeBtn, go)));
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { const f = [closeBtn, go].filter(Boolean); const i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
  };
  document.addEventListener('keydown', onKey);
  document.body.append(overlay);
  (go ?? closeBtn).focus();
}
