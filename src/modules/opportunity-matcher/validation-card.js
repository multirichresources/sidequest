// "Uji idea ini dengan 5 orang" — an optional small check after choosing an idea. Counts only; never a demand verdict.
import { h } from '../../components/dom.js';
import { card, banner } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { icon } from '../../components/icons.js';
import { t } from '../../i18n/index.js';
import { uid } from '../../core/id.js';
import { VALIDATION_QUESTIONS, REACTIONS, MAX_TALKS } from '../../data/validation.js';
import { summarizeTalks, validateTalk } from '../../engines/validation.js';
import { saveModule } from '../shared.js';

export function validationCard({ store, project, idea, ideaTitle, rerender }) {
  const talks = project.validation?.talks ?? [];
  const mine = talks.filter((x) => x.ideaId === idea.id);
  const sum = summarizeTalks(talks, idea.id);
  const save = (next, msgKey) => saveModule(store, project, 'validation', { talks: next }, { rerender, msgKey });
  const formHost = h('div');

  const questions = h('ol', { class: 'vq' }, VALIDATION_QUESTIONS.map((q) => h('li', null, q)));
  const copyQs = h('button', { class: 'btn', type: 'button', onClick: async () => {
    try { await navigator.clipboard.writeText(VALIDATION_QUESTIONS.map((q, i) => `${i + 1}. ${q}`).join('\n')); notify(t('val.copied'), 'success'); }
    catch { notify(t('finder.copyFail'), 'error'); } } }, t('val.copyQs'));

  const openForm = (existing) => {
    const f = {
      who: field({ label: t('val.who'), name: 'who', value: existing?.who ?? '', required: true, hint: t('val.whoHint') }),
      reaction: field({ label: t('val.reaction'), name: 'reaction', value: existing?.reaction ?? '', options: [{ value: '', label: '—' }, ...REACTIONS.map((r) => ({ value: r, label: t('val.r.' + r) }))] }),
      note: field({ label: t('val.note'), name: 'note', type: 'textarea', value: existing?.note ?? '', hint: t('val.noteHint') }),
    };
    formHost.replaceChildren(h('form', { class: 'subform', novalidate: true, 'aria-label': t('val.add'), onSubmit: (e) => {
      e.preventDefault();
      const r = validateTalk(Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.control.value])));
      Object.entries(f).forEach(([k, x]) => x.setError(errText(r.errors[k]))); if (!r.ok) return f[Object.keys(r.errors)[0]].control.focus();
      if (existing) save(talks.map((x) => (x.id === existing.id ? { ...x, ...r.value } : x)), 'val.saved');
      else save([...talks, { id: uid('talk'), ideaId: idea.id, ...r.value, at: new Date().toISOString() }].slice(-MAX_TALKS), 'val.saved'); } },
      h('h3', null, existing ? t('common.edit') : t('val.add')), h('div', { class: 'field-grid field-grid--2' }, f.who.el, f.reaction.el), f.note.el,
      h('div', { class: 'row' }, h('button', { class: 'btn btn--primary', type: 'submit' }, t('common.save')), h('button', { class: 'btn', type: 'button', onClick: () => formHost.replaceChildren() }, t('common.cancel')))));
    formHost.querySelector('input')?.focus();
  };

  const pct = Math.min(100, Math.round((sum.total / sum.target) * 100));
  const progress = h('div', { class: 'vprog' },
    h('p', { role: 'status' }, h('strong', null, t('val.progress', { n: sum.total, target: sum.target })),
      sum.total ? ` · ${REACTIONS.map((r) => `${t('val.r.' + r)} ${sum[r]}`).join(' · ')}` : ''),
    h('span', { class: 'meter', role: 'img', 'aria-label': t('val.progress', { n: sum.total, target: sum.target }) }, h('span', { style: `width:${pct}%` })));
  const list = mine.length ? h('ul', { class: 'list' }, mine.map((x) => h('li', { class: 'list__item' },
    h('div', null, h('strong', null, x.who), x.reaction ? h('span', { class: `tag ${x.reaction === 'yes' ? 'tag--ok' : 'tag--muted'}` }, t('val.r.' + x.reaction)) : null, x.note ? h('p', { class: 'muted' }, x.note) : null),
    h('div', { class: 'row' }, h('button', { class: 'btn', type: 'button', onClick: () => openForm(x) }, t('common.edit')),
      h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => { if (await confirmDialog({ title: t('val.deleteTitle'), message: t('tracker.deleteMsg', { name: x.who }), confirmLabel: t('common.delete'), danger: true })) save(talks.filter((y) => y.id !== x.id), 'val.deleted'); } }, t('common.delete'))))))
    : h('p', { class: 'muted' }, t('val.none'));

  return card(t('val.title', { idea: ideaTitle }),
    banner(t('val.note1'), 'info'),
    h('h3', null, t('val.qTitle')), questions, h('div', { class: 'row' }, copyQs),
    h('h3', null, t('val.logTitle')), progress, sum.done ? h('p', { class: 'muted' }, t('val.doneNote')) : null, list, formHost,
    mine.length < MAX_TALKS ? h('button', { class: 'btn btn--primary', type: 'button', onClick: () => openForm(null) }, icon('plus', 16), t('val.add')) : null);
}
