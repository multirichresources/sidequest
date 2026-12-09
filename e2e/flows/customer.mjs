// Sprint 4: Finder, Tracker, Data
import fs from 'node:fs';
export default async function (t) {
  const { ok } = t; const out = [];
  fs.writeFileSync(t.tmp + '/bad.json', JSON.stringify({ app: 'sidequest', data: { schemaVersion: 1, profiles: 'x', projects: [] } }));
  const b = { newContext: (o) => t.browser.newContext({ baseURL: t.url, ...o }), newPage: async (o) => { const c = await t.browser.newContext({ baseURL: t.url, ...o }); return c.newPage(); } };
  const errs = [];
  const require = (m) => (m === 'fs' ? fs : null);
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }); const p = await ctx.newPage();
  p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(String(e)));
  const U = './#/';
  await p.goto(U + 'dashboard'); await p.fill('input[name=name]', 'Aisyah'); await p.click('button:has-text("Cipta profil")');
  await p.fill('details.add input[name=name]', 'Ujian'); await p.click('details.add button[type=submit]');
  ok('mobile bottom bar has exactly 4 tabs', await p.locator('.tabs a').count() === 4);
  // ---- Finder
  await p.goto(U + 'finder'); await p.waitForSelector('h1:has-text("Client Finder")');
  ok('ethics rules + employer notice shown', await p.locator('text=kontrak kerja').count() >= 1 && await p.locator('li:has-text("Jangan beli atau kumpul")').count() === 1);
  ok('6 channels', await p.locator('.channel').count() === 6);
  ok('generic prospect types fallback', await p.locator('li:has-text("Perniagaan kecil setempat")').count() === 1);
  await p.fill('input[name=nama]', 'Encik Ali'); await p.fill('input[name=perkhidmatan]', 'hamparan Excel');
  await p.click('button:has-text("Salin: Mesej pertama")'); await p.waitForTimeout(200);
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  ok('copied message fills known vars and keeps [blank] placeholders', clip.includes('Encik Ali') && clip.includes('hamparan Excel') && clip.includes('[masalah]'));
  await p.fill('textarea[name=tpl_initial]', 'Salam {nama}, versi saya.'); await p.click('button:has-text("Simpan templat")'); await p.waitForTimeout(300);
  await p.reload(); await p.waitForSelector('textarea[name=tpl_initial]'); ok('edited template persists', (await p.inputValue('textarea[name=tpl_initial]')) === 'Salam {nama}, versi saya.');
  await p.click('button:has-text("Pulihkan asal") >> nth=0'); await p.waitForSelector('.modal'); await p.click('.modal .btn--primary'); ok('reset template restores default after confirm', (await p.inputValue('textarea[name=tpl_initial]')).includes('Saya {pengirim}'));
  await p.fill('textarea[name=tpl_followup1]', ''); await p.click('button:has-text("Simpan templat")'); ok('empty template rejected', await p.locator('textarea[name=tpl_followup1][aria-invalid=true]').count() === 1);
  await p.reload(); await p.click('summary:has-text("Prompt AI")'); await p.waitForSelector('textarea[name=promptOut]');
  const pr = await p.inputValue('textarea[name=promptOut]'); ok('prompt has rules; no API-key input anywhere', pr.includes('Jangan reka') && (await p.locator('input[type=password], input[name*="key" i]').count()) === 0 && !/sk-[a-z0-9]{8}/i.test(pr));
  await p.selectOption('select[name=promptKind]', 'outreach-draft'); ok('prompt switches kind', (await p.inputValue('textarea[name=promptOut]')).includes('tiga versi mesej'));
  await p.click('button:has-text("Salin prompt")'); await p.waitForTimeout(200); ok('prompt copied', (await p.evaluate(() => navigator.clipboard.readText())).includes('tiga versi'));
  // ---- Tracker
  await p.goto(U + 'tracker'); await p.waitForSelector('text=Belum ada lead');
  await p.click('button:has-text("Tambah lead")'); await p.click('.subform button[type=submit]'); ok('lead name required', await p.locator('.subform input[name=name][aria-invalid=true]').count() === 1);
  await p.fill('.subform input[name=name]', 'Kedai Ali'); await p.fill('.subform input[name=nextActionDate]', '2020-01-01'); await p.fill('.subform input[name=nextAction]', 'Hantar mesej'); await p.click('.subform button[type=submit]'); await p.waitForSelector('li:has-text("Kedai Ali")');
  ok('overdue flagged', await p.locator('.tag--warn:has-text("Tindakan lewat")').count() === 1);
  await p.click('button:has-text("Tambah lead")'); await p.fill('.subform input[name=name]', 'Puan Siti'); await p.selectOption('.subform select[name=status]', 'interested'); await p.click('.subform button[type=submit]'); await p.waitForSelector('li:has-text("Puan Siti")');
  await p.locator('li:has-text("Kedai Ali") select').selectOption('won'); await p.waitForTimeout(300);
  // ---- pipeline board (default view) ----
  ok('board shows one column per official status (7), in order', JSON.stringify(await p.locator('.col .col__head span').allInnerTexts()) === JSON.stringify(['New Lead', 'Contacted', 'Replied', 'Interested', 'Negotiation', 'Won', 'Lost']));
  ok('moving a lead to Won puts its card in the Won column and updates counts', await p.locator('.col:has(h2:has-text("Won")) li:has-text("Kedai Ali")').count() === 1 && (await p.locator('.col:has(h2:has-text("Interested")) .col__count').innerText()) === '1');
  ok('empty columns say so', await p.locator('.col:has(h2:has-text("Lost")) .col__empty').count() === 1);
  ok('the scrollable board is keyboard-focusable and labelled', await p.locator('.board[tabindex="0"][role=region][aria-label]').count() === 1);
  await p.click('button.chip:has-text("Senarai")');
  const order = await p.locator('li.list__item strong').allInnerTexts(); ok('list view: closed lead sorted last', order[order.length - 1] === 'Kedai Ali');
  ok('no overdue flag once won', await p.locator('.tag--warn').count() === 0);
  ok('all 7 statuses available', await p.locator('li:has-text("Puan Siti") select option').count() === 7);
  await p.click('button.chip:has-text("Won")'); ok('filter by status', await p.locator('li.list__item').count() === 1 && await p.locator('[aria-label="Tapis ikut status"] button.chip[aria-pressed=true]').innerText() === 'Won (1)');
  await p.click('button.chip:has-text("Negotiation")'); ok('empty filter message', await p.locator('text=Tiada lead dengan status ini').count() === 1);
  await p.click('button.chip:has-text("Semua")');
  await p.locator('li:has-text("Puan Siti") button:has-text("Edit")').click(); await p.selectOption('.subform select[name=status]', 'negotiation'); await p.fill('.subform textarea[name=notes]', 'nota rundingan'); await p.click('.subform button[type=submit]'); await p.waitForSelector('text=nota rundingan');
  const hist = await p.evaluate(() => JSON.parse(localStorage.getItem('sidequest:v1')).projects[0].leads.find(l => l.name === 'Puan Siti').history.map(h => h.status));
  ok('status change via edit form is logged in history', JSON.stringify(hist) === JSON.stringify(['interested', 'negotiation']));
  await p.locator('li:has-text("Puan Siti") button:has-text("Padam")').click(); await p.keyboard.press('Escape'); ok('cancel delete keeps lead', await p.locator('li:has-text("Puan Siti")').count() === 1);
  await p.reload(); ok('leads persist after reload', await p.locator('li:has-text("Kedai Ali")').count() === 1);
  // ---- Data
  await p.goto(U + 'data'); await p.waitForSelector('h1:has-text("Data")');
  ok('never-backed-up notice', await p.locator('text=belum pernah export backup').count() === 1);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Export backup")')]);
  const file = await dl.path(); const json = JSON.parse(fs.readFileSync(file, 'utf8'));
  ok('export file valid (app, 1 profile, 2 leads, lastBackupAt)', json.app === 'sidequest' && json.data.profiles.length === 1 && json.data.projects[0].leads.length === 2 && !!json.data.lastBackupAt);
  ok('last backup shown', await p.locator('text=Backup terakhir').count() === 1);
  fs.copyFileSync(file, t.tmp + '/backup.json');
  // reset requires typing
  await p.click('button.btn--danger:has-text("Padam semua data")'); await p.waitForSelector('.modal');
  ok('reset confirm disabled until word typed', await p.locator('.modal .btn--danger').isDisabled());
  await p.fill('.modal input[type=text]', 'padam'); ok('wrong case keeps it disabled', await p.locator('.modal .btn--danger').isDisabled());
  await p.keyboard.press('Escape'); ok('Esc cancels reset, data intact', (await p.evaluate(() => JSON.parse(localStorage.getItem('sidequest:v1')).profiles.length)) === 1);
  await p.click('button.btn--danger:has-text("Padam semua data")'); await p.fill('.modal input[type=text]', 'PADAM'); await p.click('.modal .btn--danger'); await p.waitForTimeout(300);
  ok('reset clears storage', (await p.evaluate(() => localStorage.getItem('sidequest:v1'))) === null);
  await p.goto(U + 'dashboard'); ok('back to welcome after reset', await p.locator('text=Mula dengan profil anda').count() === 1);
  // import
  await p.goto(U + 'data'); await p.setInputFiles('#import_file', t.tmp + '/bad.json'); await p.click('button:has-text("Import backup") >> nth=-1'); await p.waitForSelector('.toast--error'); ok('bad file rejected with error', (await p.locator('.toast--error').first().innerText()).includes('Import gagal'));
  await p.setInputFiles('#import_file', t.tmp + '/backup.json'); await p.click('button:has-text("Import backup") >> nth=-1'); await p.waitForSelector('.modal');
  ok('import confirm shows counts', (await p.locator('.modal').innerText()).includes('1 profil') && (await p.locator('.modal').innerText()).includes('2 lead'));
  await p.click('.modal .btn--danger'); await p.waitForTimeout(300);
  await p.goto(U + 'tracker'); ok('imported data restored incl. leads', await p.locator('li:has-text("Kedai Ali")').count() === 1 && await p.locator('li:has-text("Puan Siti")').count() === 1);
  await p.reload(); ok('imported data survives reload', await p.locator('li:has-text("Kedai Ali")').count() === 1);
  // corrupt storage
  await p.evaluate(() => localStorage.setItem('sidequest:v1', '{corrupt')); await p.goto(U + 'data'); await p.reload(); await p.waitForSelector('.banner--error');
  ok('corrupt data banner + raw download offered', await p.locator('button:has-text("Muat turun data mentah")').count() === 1);
  ok('corrupt data not overwritten on load', (await p.evaluate(() => localStorage.getItem('sidequest:v1'))) === '{corrupt');
  ok('no overflow at 390px', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.setViewportSize({ width: 320, height: 700 }); await p.goto(U + 'finder'); await p.waitForSelector('h1'); ok('no overflow finder at 320px', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.goto(U + 'tracker'); ok('no overflow tracker at 320px', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  ok('no console errors', errs.length === 0);
  if (errs.length) console.log('  console errors:', errs.join(' | '));
  for (const line of out) { const pass = line.startsWith('PASS '); ok(line.slice(5), pass); }
}
