import { h } from '../../components/dom.js';
import { card, emptyState, banner, accordion } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { errText } from '../../components/errors.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { icon } from '../../components/icons.js';
import { logoMark } from '../../components/logo.js';
import { JOURNEY } from '../../components/navigation.js';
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
      const root = h('div');
      const loadErr = store.getLoadError();
      const notices = [];
      if (loadErr) notices.push(banner(`${t('storage.err.' + (loadErr.code || 'unreadable'))} ${t('dash.loadError')}`, 'error'));
      if (!store.isPersistent()) notices.push(banner(t('storage.volatile'), 'error'));
      if (store.getRepaired() > 0) notices.push(banner(t('storage.repaired', { n: store.getRepaired() }), 'info'));

      const profile = store.activeProfile();
      if (!profile) {
        root.append(...notices,
          h('section', { class: 'hero' }, h('div', { class: 'row' }, logoMark(40), h('p', { class: 'hero__meta' }, t('dash.welcome'))), h('h1', null, t('dash.createProfileTitle')), h('p', null, t('dash.createProfileText'))),
          card(null, profileForm({ submitLabel: t('dash.createProfile'), onDone: (value, showErr) => finish(store.createProfile({ name: value }), 'dash.profileCreated', (e) => showErr(e.name)) })));
        return root;
      }

      const projects = store.projectsOf(profile.id);
      const active = store.activeProject();
      const stepDone = (key) => Boolean(active && modules.find((m) => m.key === key)?.progress?.(active));
      const done = JOURNEY.filter(stepDone).length;
      const nextKey = JOURNEY.find((k) => !stepDone(k));

      // ---- profiles & projects (collapsed once a project exists) ----
      const holder = h('div');
      const openForm = (form) => { holder.replaceChildren(form); form.querySelector('input,textarea')?.focus(); };
      const head = h('div', { class: 'row' }, h('p', null, t('dash.profile'), ' ', h('strong', null, profile.name)),
        data.profiles.length > 1 ? h('select', { 'aria-label': t('dash.switchProfile'), onChange: (e) => { store.switchProfile(e.target.value); rerender(); } },
          data.profiles.map((p) => h('option', { value: p.id, selected: p.id === profile.id }, p.name))) : null,
        h('button', { class: 'btn', type: 'button', onClick: () => openForm(profileForm({ initial: profile, submitLabel: t('dash.saveName'), onDone: (v, showErr) =>
          finish(store.updateProfile(profile.id, { name: v }), 'dash.profileRenamed', (e) => showErr(e.name)) })) }, t('common.rename')),
        h('button', { class: 'btn', type: 'button', onClick: () => openForm(profileForm({ submitLabel: t('dash.addProfile'), onDone: (v, showErr) =>
          finish(store.createProfile({ name: v }), 'dash.profileCreated', (e) => showErr(e.name)) })) }, t('dash.newProfile')),
        h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
          if (await confirmDialog({ title: t('dash.deleteProfileTitle'), message: t('dash.deleteProfileMsg', { name: profile.name, n: projects.length }), confirmLabel: t('dash.deleteProfileBtn'), danger: true }))
            finish(store.deleteProfile(profile.id), 'dash.profileDeleted'); } }, t('common.delete')));

      const pholder = h('div');
      const list = projects.length === 0
        ? emptyState(t('dash.noProjects'), t('dash.noProjectsText'))
        : h('ul', { class: 'list' }, projects.map((p) => h('li', { class: 'list__item' },
            h('div', null, h('strong', null, p.name), p.id === active?.id ? h('span', { class: 'tag' }, t('common.active')) : null, p.notes ? h('p', { class: 'muted' }, p.notes) : null),
            h('div', { class: 'row' },
              p.id === active?.id ? null : h('button', { class: 'btn', type: 'button', onClick: () => { store.switchProject(p.id); rerender(); } }, t('common.open')),
              h('button', { class: 'btn', type: 'button', onClick: () => { const f = projectForm({ initial: p, submitLabel: t('dash.saveChanges'), onDone: (v, showErr) =>
                finish(store.updateProject(p.id, v), 'dash.projectUpdated', showErr) });
                pholder.replaceChildren(f); f.querySelector('input').focus(); } }, t('common.edit')),
              h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
                if (await confirmDialog({ title: t('dash.deleteProjectTitle'), message: t('dash.deleteProjectMsg', { name: p.name }), confirmLabel: t('dash.deleteProjectBtn'), danger: true }))
                  finish(store.deleteProject(p.id), 'dash.projectDeleted'); } }, t('common.delete'))))));
      const manage = accordion(t('dash.manage'), [head, holder, h('h3', null, t('dash.projects')), list, pholder,
        h('details', { class: 'add', open: projects.length === 0 }, h('summary', null, t('dash.addProject')),
          projectForm({ submitLabel: t('dash.createProject'), onDone: (v, showErr) => finish(store.createProject(profile.id, v), 'dash.projectCreated', showErr) }))],
        { open: !active, iconName: 'home' });

      // ---- hero: greeting, progress, one clear next step ----
      const hero = h('section', { class: 'hero', 'aria-labelledby': 'hero-title' },
        h('h1', { id: 'hero-title' }, t('dash.hello', { name: profile.name })),
        active ? h('p', { class: 'hero__meta' }, t('dash.project', { project: active.name })) : h('p', { class: 'hero__meta' }, t('dash.noProjects')));
      if (active) {
        hero.append(h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': JOURNEY.length, 'aria-valuenow': done, 'aria-label': t('dash.progress', { done, total: JOURNEY.length }) }, h('span', { style: `width:${Math.round((done / JOURNEY.length) * 100)}%` })),
          h('p', null, t('dash.progress', { done, total: JOURNEY.length })),
          nextKey ? h('a', { class: 'btn btn--accent', href: `#/${nextKey}` }, t('dash.continue', { step: t('nav.' + nextKey) }), icon('chevronRight', 18)) : h('p', null, t('dash.allDone')));
      } else {
        hero.append(h('p', null, t('dash.noProjectsText')), h('button', { class: 'btn btn--accent', type: 'button', onClick: () => {
          manage.open = true; const add = manage.querySelector('details.add'); if (add) add.open = true;
          manage.scrollIntoView({ block: 'start' }); manage.querySelector('details.add input[name=name]')?.focus(); } }, icon('plus', 18), t('dash.createProject')));
      }
      root.append(...notices, hero);

      // ---- journey ----
      root.append(h('h2', null, t('dash.journey')), h('ol', { class: 'journey' }, JOURNEY.map((key, i) => h('li', null,
        h('a', { href: `#/${key}`, class: stepDone(key) ? 'done' : '' },
          h('span', { class: 'num', 'aria-hidden': 'true' }, stepDone(key) ? icon('check', 18) : String(i + 1)),
          h('span', { class: 'txt' }, h('strong', null, t('nav.' + key)), h('span', null, t('step.' + key)), stepDone(key) ? h('span', { class: 'sr-only' }, ` (${t('common.done')})`) : null),
          h('span', { class: 'go' }, icon('chevronRight', 20)))))));

      root.append(h('p', { class: 'note-line' }, h('span', null, t('dash.dataNote')),
        data.lastBackupAt ? null : h('span', null, t('dash.neverBackup')), h('a', { href: '#/data' }, t('dash.backupLink'))));

      root.append(manage);
      return root;
    },
  };
}
