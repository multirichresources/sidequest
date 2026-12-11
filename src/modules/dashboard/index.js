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
import { stepFact, pipelineCounts } from '../../engines/dashboard.js';
import { skillSummary } from '../../engines/skill-profile.js';
import { radarChart, progressRing } from '../../components/charts.js';
import { STATUS_COLORS } from '../../components/status.js';
import { firstClientDate } from '../../engines/leads.js';
import { isEmptyOffer } from '../../engines/quick-draft.js';
import { applyQuickDrafts } from '../shared.js';
import { suggestionTitle } from '../opportunity-matcher/index.js';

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

      // A new profile gets its first project at once, so nobody has to learn "profile vs project" before starting.
      const newProfile = (name) => { const r = store.createProfile({ name }); if (r.ok && r.profile) store.createProject(r.profile.id, { name: t('dash.firstProjectName') }); return r; };
      const profile = store.activeProfile();
      if (!profile) {
        root.append(...notices,
          h('section', { class: 'next' }, h('div', { class: 'row' }, logoMark(44), h('p', { class: 'eyebrow' }, t('dash.welcome'))), h('h1', null, t('dash.createProfileTitle')), h('p', { class: 'lead' }, t('dash.createProfileText'))),
          card(null, profileForm({ submitLabel: t('dash.createProfile'), onDone: (value, showErr) => { const r = newProfile(value); finish(r, 'dash.profileCreated', (e) => showErr(e.name)); if (r.ok) location.hash = '#/skills'; } })));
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
          finish(newProfile(v), 'dash.profileCreated', (e) => showErr(e.name)) })) }, t('dash.newProfile')),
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

      // ---- header ----
      const firstWin = active ? firstClientDate(active) : null;
      const firstBadge = firstWin == null ? null : h('p', null, h('span', { class: 'badge-first' }, icon('check', 16), firstWin ? t('first.badgeOn', { date: new Date(firstWin).toLocaleDateString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric' }) }) : t('first.badge')));
      root.append(...notices, h('p', { class: 'eyebrow' }, active ? t('dash.project', { project: active.name }) : t('dash.noProjects')), h('h1', null, t('dash.hello', { name: profile.name })), firstBadge ?? '');

      const ideaTitle = (() => { const pick = active?.opportunities?.suggestions?.find((x) => x.selected); return pick ? suggestionTitle(pick) : undefined; })();
      // ---- left column: next step + journey (facts come only from saved data) ----
      const left = h('div');
      const ring = h('div', { class: 'ring', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': JOURNEY.length, 'aria-valuenow': done, 'aria-label': t('dash.progress', { done, total: JOURNEY.length }) },
        progressRing(done, JOURNEY.length), h('div', { class: 'ring__label' }, h('span', null, `${done}/${JOURNEY.length}`, h('small', null, t('dash.ringDone')))));
      if (active) {
        left.append(h('section', { class: 'next', 'aria-label': t('dash.nextLabel') }, h('div', { class: 'next__body' }, ring,
          h('div', { class: 'next__text' }, nextKey
            ? [h('p', { class: 'eyebrow' }, t('dash.nextLabel')), h('h2', null, t('nav.' + nextKey)), h('p', null, t('step.' + nextKey)),
               (nextKey === 'offer' && ideaTitle && isEmptyOffer(active.offer))
                 ? h('div', { class: 'row' }, h('button', { class: 'btn btn--accent', type: 'button', onClick: () => applyQuickDrafts(store, active, { profileName: profile.name, ideaTitle }) }, icon('plus', 18), t('draft.button')), h('a', { class: 'btn', href: '#/offer' }, t('dash.continue', { step: t('nav.offer') })))
                 : h('a', { class: 'btn btn--accent', href: `#/${nextKey}` }, t('dash.continue', { step: t('nav.' + nextKey) }), icon('chevronRight', 18))]
            : [h('h2', null, t('dash.progress', { done, total: JOURNEY.length })), h('p', null, t('dash.allDone'))]))));
      } else {
        left.append(h('section', { class: 'next' }, h('h2', null, t('dash.noProjects')), h('p', null, t('dash.noProjectsText')),
          h('div', { class: 'row' }, h('button', { class: 'btn btn--accent', type: 'button', onClick: () => finish(store.createProject(profile.id, { name: t('dash.firstProjectName') }), 'dash.projectCreated') }, icon('chevronRight', 18), t('dash.startNow')),
          h('button', { class: 'btn', type: 'button', onClick: () => {
            manage.open = true; const add = manage.querySelector('details.add'); if (add) add.open = true;
            manage.scrollIntoView({ block: 'start' }); manage.querySelector('details.add input[name=name]')?.focus(); } }, icon('plus', 18), t('dash.createNamed')))));
      }
      left.append(h('h2', null, t('dash.journey')), h('ol', { class: 'timeline' }, JOURNEY.map((key, i) => {
        const isDone = stepDone(key); const isNext = key === nextKey && active; const fact = stepFact(key, active, { ideaTitle });
        return h('li', { class: isDone ? 'done' : isNext ? 'current' : '' },
          h('span', { class: 'node', 'aria-hidden': 'true' }, isDone ? icon('check', 16) : String(i + 1)),
          h('a', { href: `#/${key}` }, h('span', { class: 'txt' }, h('strong', null, t('nav.' + key)), h('span', null, t('step.' + key)), fact ? h('span', { class: 'fact' }, t(fact.key, fact.params)) : null,
            isDone ? h('span', { class: 'sr-only' }, ` (${t('common.done')})`) : null), isNext ? h('span', { class: 'tag tag--accent' }, t('dash.stateNext')) : null, h('span', { class: 'go' }, icon('chevronRight', 20))));
      })));

      // ---- right column: real-data panels only ----
      const right = h('aside', { 'aria-label': t('dash.profilePanel') });
      const sum = skillSummary(active?.skills);
      const profilePanel = h('section', { class: 'panel' }, h('h2', null, t('dash.profilePanel')));
      if (sum.rated > 0) {
        if (sum.radarMode === 'category') profilePanel.append(radarChart(sum.categories.slice(0, 6).map((c) => ({ label: c.label || t('cat.' + c.id), value: c.avg })), { label: t('scanner.summary.radarLabel') }));
        else if (sum.radarMode === 'skill') profilePanel.append(radarChart(sum.skillAxes.slice(0, 6), { label: t('scanner.summary.radarSkillLabel') }));
        profilePanel.append(h('ul', { class: 'bars' }, sum.categories.slice(0, 5).map((c) => h('li', null, h('span', null, c.label || t('cat.' + c.id)), h('span', { class: 'bar' }, h('span', { style: `width:${(c.avg / 5) * 100}%` })), h('b', null, String(c.avg))))));
      } else profilePanel.append(h('p', { class: 'muted' }, t('dash.profileEmpty')));
      profilePanel.append(h('p', null, h('a', { href: '#/skills' }, t('dash.profileGo'))));
      const counts = pipelineCounts(active?.leads);
      const PCOL = STATUS_COLORS;
      const pipePanel = h('section', { class: 'panel' }, h('h2', null, t('dash.pipelinePanel')));
      if (counts.length) {
        const total = counts.reduce((n, c) => n + c.count, 0);
        pipePanel.append(h('div', { class: 'pipeline', role: 'img', 'aria-label': counts.map((c) => `${t('status.' + c.status)}: ${c.count}`).join(', ') }, counts.map((c) => h('span', { style: `width:${(c.count / total) * 100}%;background:${PCOL[c.status]}` }))),
          h('ul', { class: 'legend' }, counts.map((c) => h('li', null, h('i', { style: `background:${PCOL[c.status]}` }), t('status.' + c.status), h('b', null, String(c.count))))));
      } else pipePanel.append(h('p', { class: 'muted' }, t('dash.pipelineEmpty')));
      pipePanel.append(h('p', null, h('a', { href: '#/tracker' }, t('dash.pipelineGo'))));
      right.append(profilePanel, pipePanel);
      root.append(h('div', { class: 'dash-grid' }, left, right));

      root.append(h('p', { class: 'note-line' }, h('span', null, t('dash.dataNote')),
        data.lastBackupAt ? null : h('span', null, t('dash.neverBackup')), h('a', { href: '#/data' }, t('dash.backupLink'))));

      root.append(manage);
      return root;
    },
  };
}
