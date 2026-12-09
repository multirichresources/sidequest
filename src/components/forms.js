import { h } from './dom.js';

let n = 0;
// Labelled text field with an associated error message region.
export function field({ label, name, value = '', type = 'text', multiline = false, required = false, error = '', hint = '' }) {
  const id = `f_${name}_${n++}`;
  const control = h(multiline ? 'textarea' : 'input', {
    id, name, type: multiline ? null : type, rows: multiline ? 3 : null, required, value: multiline ? null : value,
    'aria-invalid': error ? 'true' : null, 'aria-describedby': `${id}_msg`,
  });
  if (multiline) control.value = value;
  const msg = h('div', { id: `${id}_msg`, class: error ? 'field__error' : 'field__hint', role: error ? 'alert' : null }, error || hint);
  const wrap = h('div', { class: 'field' }, h('label', { for: id }, label, required ? h('span', { 'aria-hidden': 'true' }, ' *') : null), control, msg);
  return { el: wrap, control };
}
