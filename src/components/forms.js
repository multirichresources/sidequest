import { h } from './dom.js';

let n = 0;
const optionEls = (options, value) => options.map((o) => h('option', { value: o.value, selected: String(o.value) === String(value) }, o.label));

// Labelled field with an associated hint/error region. type: text|number|textarea|select.
export function field({ label, name, value = '', type = 'text', options = null, required = false, error = '', hint = '', attrs = {} }) {
  const id = `f_${name}_${n++}`;
  const common = { id, name, required, 'aria-invalid': error ? 'true' : null, 'aria-describedby': `${id}_msg`, ...attrs };
  let control;
  if (options) control = h('select', common, optionEls(options, value));
  else if (type === 'textarea') { control = h('textarea', { ...common, rows: 3 }); control.value = value; }
  else control = h('input', { ...common, type, value });
  const msg = h('div', { id: `${id}_msg`, class: error ? 'field__error' : 'field__hint', role: error ? 'alert' : null }, error || hint);
  const el = h('div', { class: 'field' }, h('label', { for: id }, label, required ? h('span', { 'aria-hidden': 'true' }, ' *') : null), control, msg);
  // Update error state in place (keeps the same input element and focus).
  const setError = (text) => {
    msg.textContent = text || hint; msg.className = text ? 'field__error' : 'field__hint'; text ? msg.setAttribute('role', 'alert') : msg.removeAttribute('role');
    text ? control.setAttribute('aria-invalid', 'true') : control.removeAttribute('aria-invalid');
  };
  return { el, control, setError };
}
