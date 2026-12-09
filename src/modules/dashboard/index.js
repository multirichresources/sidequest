import { h } from '../../components/dom.js';
import { card, emptyState, banner } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { t } from '../../i18n/index.js';

export function dashboardModule({ store, modules }) {
  function profileForm({ initial, onDone, submitLabel }) {
    const name = field({ label: t('field.profileName'), name: 'name', value: initial?.name ?? '', required: true, hint: t('field.profileNameHint') });
    return h('form', { novalidate: true, onSubmit: (e) => { e.preventDefault(); onDone(name.control.value, (code) => { name.setError(errText(code)); name.control.focus(); }); } },
      name.el, h('button', { class: 'btn btn--primary', type: 'submit' }, submitLabel));
  }

  function projectForm({ initial, onDone, submitLabel }) {
    const name = field({ label: t('field.projectName'), name: 'name', value: initial?.name ?? '', required: true, hint: t('field.projectNameHint') });
    const notes = field({ label: `${t('field.notes')} ${t('common.optional')}`, name: 'notes', value: initial?.notes ?? '', type: 'textarea' });
    return h('form', { novalidate: true, onSubmit: (e) => { e.preventDefault(); onDone({ name: name.control.value, notes: notes.control.value }, (errs) => {
      name.setError(errText(errs.name)); notes.setError(errText(errs.notes)); (errs.name ? name : notes).control.focus(); }); } },
      name.el, notes.el, h('button', { class: 'btn btn--primary', type: 'submit' }, submitLabel));
  }

  return {
    render(rerender) {
      const data = store.get();
      // Validation errors → show on the form; save failures → say so honestly (never "success"); then redraw.
      const finish = (r, msgKey, onInvalid) => {
        if (r.errors) return onInvalid?.(r.errors);
        if (!r.ok) notify(t('common.saveFailed'), 'error'); else notify(t(msgKey), 'success');
        rerender();
      };
      const root = h('div', null, h('h1', null, t('dash.title')));
      const loadErr = store.getLoadError();
      if (loadErr) root.append(banner(`${t('storage.err.' + (loadErr.code || 'unreadable'))} ${t('dash.loadError')}`, 'error'));
      if (!store.isPersistent()) root.append(banner(t('storage.volatile'), 'error'));
      if (store.getRepaired() > 0) root.append(banner(t('storage.repaired', { n: store.getRepaired() }), 'info'));
      root.append(banner(t('dash.warn'), 'info'));

      const profile = store.activeProfile();
      if (!profile) {
        root.append(card(t('dash.welcome'), emptyState(t('dash.createProfileTitle'), t('dash.createProfileText'),
          profileForm({ submitLabel: t('dash.createProfile'), onDone: (value, showErr) => {
            finish(store.createProfile({ name: value }), 'dash.profileCreated', (e) => showErr(e.name)); } }))));
        return root;
      }

      const projects = store.projectsOf(profile.id);
      const holder = h('div');
      const openForm = (form) => { holder.replaceChildren(form); form.querySelector('input,textarea')?.focus(); };
      const head = h('div', { class: 'row' }, h('p', null, t('dash.profile'), ' ', h('strong', null, profile.name)),
        data.profiles.length > 1 ? h('select', { 'aria-label': t('dash.switchProfile'), onChange: (e) => { store.switchProfile(e.target.value); rerender(); } },
          data.profiles.map((p) => h('option', { value: p.id, selected: p.id === profile.id }, p.name))) : null,
        h('button', { class: 'btn', type: 'button', onClick: () => openForm(profileForm({ initial: profile, submitLabel: t('dash.saveName'), onDone: (v, showErr) => {
          finish(store.updateProfile(profile.id, { name: v }), 'dash.profileRenamed', (e) => showErr(e.name)); } })) }, t('common.rename')),
        h('button', { class: 'btn', type: 'button', onClick: () => openForm(profileForm({ submitLabel: t('dash.addProfile'), onDone: (v, showErr) => {
          finish(store.createProfile({ name: v }), 'dash.profileCreated', (e) => showErr(e.name)); } })) }, t('dash.newProfile')),
        h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
          if (await confirmDialog({ title: t('dash.deleteProfileTitle'), message: t('dash.deleteProfileMsg', { name: profile.name, n: projects.length }), confirmLabel: t('dash.deleteProfileBtn'), danger: true })) {
            finish(store.deleteProfile(profile.id), 'dash.profileDeleted'); } } }, t('common.delete')));
      root.append(card(null, head, holder));

      const active = store.activeProject();
      const pholder = h('div');
      const list = projects.length === 0
        ? emptyState(t('dash.noProjects'), t('dash.noProjectsText'))
        : h('ul', { class: 'list' }, projects.map((p) => h('li', { class: 'list__item' },
            h('div', null, h('strong', null, p.name), p.id === active?.id ? h('span', { class: 'tag' }, t('common.active')) : null, p.notes ? h('p', { class: 'muted' }, p.notes) : null),
            h('div', { class: 'row' },
              p.id === active?.id ? null : h('button', { class: 'btn', type: 'button', onClick: () => { store.switchProject(p.id); rerender(); } }, t('common.open')),
              h('button', { class: 'btn', type: 'button', onClick: () => { const f = projectForm({ initial: p, submitLabel: t('dash.saveChanges'), onDone: (v, showErr) => {
                finish(store.updateProject(p.id, v), 'dash.projectUpdated', showErr); } });
                pholder.replaceChildren(f); f.querySelector('input').focus(); } }, t('common.edit')),
              h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
                if (await confirmDialog({ title: t('dash.deleteProjectTitle'), message: t('dash.deleteProjectMsg', { name: p.name }), confirmLabel: t('dash.deleteProjectBtn'), danger: true })) {
                  finish(store.deleteProject(p.id), 'dash.projectDeleted'); } } }, t('common.delete'))))));
      root.append(card(t('dash.projects'), list, pholder,
        h('details', { class: 'add' }, h('summary', null, t('dash.addProject')),
          projectForm({ submitLabel: t('dash.createProject'), onDone: (v, showErr) => {
            finish(store.createProject(profile.id, v), 'dash.projectCreated', showErr); } }))));

      if (active) {
        root.append(card(t('dash.progress'), h('ul', { class: 'list' }, modules.filter((m) => m.progress).map((m) => h('li', { class: 'list__item' },
          h('a', { href: `#/${m.key}` }, t('nav.' + m.key)), h('span', { class: 'tag tag--muted' }, m.progress(active) ? t('common.started') : t('common.notStarted')))))));
      }
      return root;
    },
  };
}
