import { h } from '../../components/dom.js';
import { card, banner } from '../../components/cards.js';
import { confirmDialog } from '../../components/modal.js';
import { notify } from '../../components/notifications.js';
import { t } from '../../i18n/index.js';
import { parseBackup, downloadBackup, summarizeSnapshot } from '../../core/export.js';

const MAX_BYTES = 5 * 1024 * 1024;

export function dataModule({ store }) {
  return {
    render(rerender) {
      const data = store.get();
      const counts = summarizeSnapshot(data);
      const root = h('div', null, h('h1', null, t('data.title')), h('p', { class: 'lead' }, t('data.intro')));
      if (!store.isPersistent()) root.append(banner(t('storage.volatile'), 'error'));

      const loadErr = store.getLoadError();
      if (loadErr) {
        root.append(banner(`${t('storage.err.' + (loadErr.code || 'unreadable'))} ${t('data.corrupt')}`, 'error'));
        if (loadErr.corruptRaw) root.append(h('p', null, h('button', { class: 'btn', type: 'button', onClick: () => {
          const url = URL.createObjectURL(new Blob([loadErr.corruptRaw], { type: 'text/plain' }));
          const a = h('a', { href: url, download: 'sidequest-data-mentah.txt' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); } }, t('data.downloadRaw'))));
      }

      // ---- real counts + backup freshness (no made-up numbers) ----
      const stat = (label, n) => h('div', { class: 'stat' }, h('span', null, label), h('strong', null, String(n)));
      const days = data.lastBackupAt ? Math.floor((Date.now() - new Date(data.lastBackupAt).getTime()) / 86400000) : null;
      root.append(h('div', { class: 'stat-grid' }, stat(t('data.statProfiles'), counts.profiles), stat(t('data.statProjects'), counts.projects), stat(t('data.statLeads'), counts.leads), stat(t('data.statProspects'), counts.prospects)));

      // ---- export ----
      const last = data.lastBackupAt ? new Date(data.lastBackupAt).toLocaleString('ms-MY') : null;
      const exportCard = card(t('data.backup'),
        last ? h('p', { class: 'muted' }, t('data.lastBackup', { when: last }), days != null ? ` (${days <= 0 ? t('data.today') : t('data.daysAgo', { n: days })})` : '') : banner(t('data.neverBackup'), 'info'),
        days != null && days > 14 ? banner(t('data.staleBackup', { n: days }), 'info') : null,
        h('button', { class: 'btn btn--primary', type: 'button', onClick: () => {
          if (counts.profiles === 0) return notify(t('data.nothing'), 'error');
          store.markBackup(); downloadBackup(store.get()); notify(t('data.exported'), 'success'); rerender(); } }, t('data.export')));

      // ---- import ----
      const input = h('input', { type: 'file', id: 'import_file', accept: 'application/json,.json' });
      const importCard = card(t('data.import'), h('p', { class: 'muted' }, t('data.importHint')),
        h('div', { class: 'field' }, h('label', { for: 'import_file' }, t('data.importFile')), input),
        h('button', { class: 'btn', type: 'button', onClick: async () => {
          const file = input.files?.[0];
          if (!file) return notify(t('data.noFile'), 'error');
          if (file.size > MAX_BYTES) return notify(t('data.tooBig'), 'error');
          const parsed = parseBackup(await file.text());
          if (!parsed.ok) return notify(t('data.importFail', { reason: t('data.err.' + parsed.code) }), 'error');
          if (!(await confirmDialog({ title: t('data.importTitle'), message: t('data.importMsg', summarizeSnapshot(parsed.data)) + (parsed.dropped ? t('data.importDropped', { n: parsed.dropped }) : ''), confirmLabel: t('data.importBtn'), danger: true }))) return;
          const r = store.replace(parsed.data);
          if (!r.ok) return notify(t('common.saveFailed'), 'error');
          notify(t('data.imported'), 'success'); rerender(); } }, t('data.import')));

      // ---- reset ----
      const resetCard = card(t('data.reset'), h('p', null, t('data.resetText')),
        h('button', { class: 'btn btn--danger', type: 'button', onClick: async () => {
          if (await confirmDialog({ title: t('data.resetTitle'), message: t('data.resetMsg'), confirmLabel: t('data.resetBtn'), danger: true, requireText: t('data.resetWord') })) {
            store.reset(); notify(t('data.resetDone'), 'success'); rerender(); } } }, t('data.reset')));
      root.append(h('div', { class: 'cards-grid' }, exportCard, importCard, resetCard));
      return root;
    },
  };
}
