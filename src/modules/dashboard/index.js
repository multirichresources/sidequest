import { h } from '../../components/dom.js';
import { card, emptyState, banner } from '../../components/cards.js';
import { field } from '../../components/forms.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';

export function dashboardModule({ store, modules }) {
  function profileForm({ initial, onDone, submitLabel }) {
    const name = field({ label: 'Profile name', name: 'name', value: initial?.name ?? '', required: true, hint: 'Your name or a nickname. No sensitive details needed.' });
    const form = h('form', { novalidate: true, onSubmit: (e) => { e.preventDefault(); onDone(name.control.value, (msg) => {
      const m = name.el.querySelector('.field__hint,.field__error'); m.textContent = msg || ''; m.className = 'field__error'; m.setAttribute('role', 'alert');
      name.control.setAttribute('aria-invalid', 'true'); name.control.focus(); }); } },
      name.el, h('button', { class: 'btn btn--primary', type: 'submit' }, submitLabel));
    return form;
  }

  function projectForm({ initial, onDone, submitLabel }) {
    const name = field({ label: 'Project name', name: 'name', value: initial?.name ?? '', required: true, hint: 'e.g. "Freelance bookkeeping test".' });
    const notes = field({ label: 'Notes (optional)', name: 'notes', value: initial?.notes ?? '', multiline: true });
    return h('form', { novalidate: true, onSubmit: (e) => { e.preventDefault(); onDone({ name: name.control.value, notes: notes.control.value }, (errs) => {
      for (const [f, key] of [[name, 'name'], [notes, 'notes']]) {
        const m = f.el.querySelector('.field__hint,.field__error'); m.textContent = errs[key] || ''; m.className = errs[key] ? 'field__error' : 'field__hint';
        errs[key] ? f.control.setAttribute('aria-invalid', 'true') : f.control.removeAttribute('aria-invalid'); }
      (errs.name ? name : notes).control.focus(); }); } },
      name.el, notes.el, h('button', { class: 'btn btn--primary', type: 'submit' }, submitLabel));
  }

  return {
    render(rerender) {
      const data = store.get();
      const root = h('div', null, h('h1', null, 'Dashboard'));
      const loadErr = store.getLoadError();
      if (loadErr) root.append(banner(loadErr.message + ' Your previous data was not loaded.', 'error'));
      root.append(banner('Your data is stored only in this browser. Clearing browser data will delete it, so export a backup regularly (backup tools arrive in Sprint 4). SIDEQUEST gives you a structured workflow; it cannot promise customers or income.', 'info'));

      const profile = store.activeProfile();
      if (!profile) {
        root.append(card('Welcome to SIDEQUEST', emptyState('Create your profile', 'Start with a profile, then add a project for the service you want to test.',
          profileForm({ submitLabel: 'Create profile', onDone: (value, showErr) => {
            const r = store.createProfile({ name: value });
            if (!r.ok) return showErr(r.errors.name);
            notify('Profile created.', 'success'); rerender(); } }))));
        return root;
      }

      const projects = store.projectsOf(profile.id);
      const head = h('div', { class: 'row' }, h('p', null, 'Profile: ', h('strong', null, profile.name)),
        data.profiles.length > 1 ? (() => { const s = h('select', { 'aria-label': 'Switch profile', onChange: (e) => { store.switchProfile(e.target.value); rerender(); } },
          data.profiles.map((p) => h('option', { value: p.id, selected: p.id === profile.id }, p.name))); return s; })() : null,
        h('button', { class: 'btn', type: 'button', onClick: () => { const f = profileForm({ initial: profile, submitLabel: 'Save name', onDone: (v, showErr) => {
          const r = store.updateProfile(profile.id, { name: v }); if (!r.ok) return showErr(r.errors.name); notify('Profile renamed.', 'success'); rerender(); } });
          holder.replaceChildren(f); f.querySelector('input').focus(); } }, 'Rename'),
        h('button', { class: 'btn', type: 'button', onClick: () => { const f = profileForm({ submitLabel: 'Add profile', onDone: (v, showErr) => {
          const r = store.createProfile({ name: v }); if (!r.ok) return showErr(r.errors.name); notify('Profile created.', 'success'); rerender(); } });
          holder.replaceChildren(f); f.querySelector('input').focus(); } }, 'New profile'),
        h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
          const n = projects.length;
          if (await confirmDialog({ title: 'Delete profile?', message: `This permanently deletes "${profile.name}" and its ${n} project${n === 1 ? '' : 's'}. This cannot be undone.`, confirmLabel: 'Delete profile', danger: true })) {
            store.deleteProfile(profile.id); notify('Profile deleted.', 'success'); rerender(); } } }, 'Delete'));
      const holder = h('div');
      root.append(card(null, head, holder));

      const active = store.activeProject();
      const list = projects.length === 0
        ? emptyState('No projects yet', 'A project holds one service idea from skills to first outreach.')
        : h('ul', { class: 'list' }, projects.map((p) => h('li', { class: 'list__item' },
            h('div', null, h('strong', null, p.name), p.id === active?.id ? h('span', { class: 'tag' }, 'Active') : null, p.notes ? h('p', { class: 'muted' }, p.notes) : null),
            h('div', { class: 'row' },
              p.id === active?.id ? null : h('button', { class: 'btn', type: 'button', onClick: () => { store.switchProject(p.id); rerender(); } }, 'Open'),
              h('button', { class: 'btn', type: 'button', onClick: () => { const f = projectForm({ initial: p, submitLabel: 'Save changes', onDone: (v, showErr) => {
                const r = store.updateProject(p.id, v); if (!r.ok) return showErr(r.errors); notify('Project updated.', 'success'); rerender(); } });
                pholder.replaceChildren(f); f.querySelector('input').focus(); } }, 'Edit'),
              h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
                if (await confirmDialog({ title: 'Delete project?', message: `Permanently delete "${p.name}" and all its data? This cannot be undone.`, confirmLabel: 'Delete project', danger: true })) {
                  store.deleteProject(p.id); notify('Project deleted.', 'success'); rerender(); } } }, 'Delete')))));
      const pholder = h('div');
      root.append(card('Projects', list, pholder,
        h('details', { class: 'add' }, h('summary', null, 'Add a project'),
          projectForm({ submitLabel: 'Create project', onDone: (v, showErr) => {
            const r = store.createProject(profile.id, v); if (!r.ok) return showErr(r.errors); notify('Project created.', 'success'); rerender(); } }))));

      if (active) {
        root.append(card('Progress', h('ul', { class: 'list' }, modules.filter((m) => m.progress).map((m) => h('li', { class: 'list__item' },
          h('a', { href: `#/${m.key}` }, m.label), h('span', { class: 'tag tag--muted' }, m.progress(active) ? 'Started' : 'Not started'))))));
      }
      return root;
    },
  };
}
