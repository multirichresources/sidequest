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
  const U = './#/'; const googleHits = []; const waHits = []; p.on('request', (r) => { if (/google\./.test(r.url())) googleHits.push(r.url()); if (/wa\.me|whatsapp/.test(r.url())) waHits.push(r.url()); });
  await p.goto(U + 'dashboard'); await p.fill('input[name=name]', 'Aisyah'); await p.click('button:has-text("Cipta profil")');
  await p.waitForSelector('h1:has-text("Skill Scanner")');
  ok('mobile bottom bar has exactly 4 tabs', await p.locator('.tabs a').count() === 4);
  // ---- Finder
  await p.goto(U + 'finder'); await p.waitForSelector('h1:has-text("Client Finder")');
  ok('ethics rules + employer notice shown', await p.locator('text=kontrak kerja').count() >= 1 && await p.locator('li:has-text("Jangan beli atau kumpul")').count() === 1);
  ok('6 channels', await p.locator('.channel').count() === 6);
  ok('prospect workspace says nothing is scraped or invented, and starts empty', (await p.locator('main').innerText()).includes('tidak mencari, mengumpul atau mengesahkan prospek') && await p.locator('text=Belum ada prospek').count() === 1);
  await p.click('button:has-text("Tambah prospek")'); await p.click('.subform button[type=submit]'); ok('prospect name is required', await p.locator('.subform input[name=name][aria-invalid=true]').count() === 1);
  ok('category suggestions come from the generic types / user offer (datalist)', await p.locator('datalist option').count() >= 4);
  await p.fill('.subform input[name=name]', 'Kedai Runcit Pak Ali'); await p.fill('.subform input[name=category]', 'Kedai runcit'); await p.selectOption('.subform select[name=source]', { index: 1 }); await p.fill('.subform textarea[name=notes]', 'jual kuih, rekod bersepah'); await p.click('.subform button[type=submit]'); await p.waitForSelector('.prospects li:has-text("Kedai Runcit Pak Ali")');
  await p.click('button:has-text("Tambah prospek") >> nth=-1'); await p.fill('.subform input[name=name]', 'Butik Aira'); await p.fill('.subform input[name=category]', 'Butik'); await p.click('.subform button[type=submit]'); await p.waitForSelector('.prospects li:has-text("Butik Aira")');
  ok('count line reflects the list', (await p.locator('[role=status]:has-text("daripada")').innerText()).includes('2 daripada 2'));
  await p.fill('input[name=prospectSearch]', 'KUIH'); ok('search matches notes, case-insensitively', await p.locator('.prospects li').count() === 1 && (await p.locator('.prospects li').innerText()).includes('Pak Ali'));
  await p.fill('input[name=prospectSearch]', ''); await p.selectOption('select[name=prospectFilterCategory]', 'Butik'); ok('category filter works', await p.locator('.prospects li').count() === 1 && (await p.locator('.prospects li').innerText()).includes('Butik Aira'));
  await p.selectOption('select[name=prospectFilterCategory]', ''); await p.locator('.prospects li:has-text("Butik Aira") button:has-text("Pindah ke Tracker")').click(); await p.waitForSelector('.toast--success');
  ok('moving to the Tracker hides the prospect from the active list and marks it', await p.locator('.prospects li:has-text("Butik Aira")').count() === 0);
  await p.check('#show_moved'); ok('moved prospects can be shown again, labelled "Sudah dalam Tracker"', await p.locator('.prospects li:has-text("Butik Aira") .tag--ok').count() === 1);
  const inTracker = await p.evaluate(() => JSON.parse(localStorage.getItem('sidequest:v1')).projects[0].leads.map((l) => `${l.name}|${l.status}`));
  ok('the Tracker received a New Lead with the same name', inTracker.includes('Butik Aira|new'));
  // ---- Google / Maps search links + quick add (the app never fetches or stores results)
  ok('search card: no link until a customer type is given', await (async () => { await p.fill('input[name=searchType]', ''); return await p.locator('a:has-text("Buka di Google Maps")').count() === 0; })());
  await p.locator('button.chip:has-text("butik")').first().click(); ok('place chips fill the type with a Maps-friendly word', (await p.inputValue('input[name=searchType]')) === 'butik');
  await p.fill('input[name=searchType]', 'Kedai runcit'); await p.fill('input[name=searchArea]', 'Shah Alam'); await p.locator('input[name=searchArea]').blur();
  const maps = p.locator('a:has-text("Buka di Google Maps")'); const web = p.locator('a:has-text("Buka di Google"):not(:has-text("Maps"))');
  ok('Maps link = official search URL with type + area, opens in a new tab safely', (await maps.getAttribute('href')) === 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Kedai runcit Shah Alam') && (await maps.getAttribute('target')) === '_blank' && (await maps.getAttribute('rel')).includes('noopener'));
  ok('Google link = web search URL, new tab, noreferrer', (await web.getAttribute('href')).startsWith('https://www.google.com/search?q=') && (await web.getAttribute('rel')).includes('noreferrer'));
  ok('the area is remembered on the device', await p.evaluate(() => JSON.parse(localStorage.getItem('sidequest:v1')).projects[0].outreach.area) === 'Shah Alam');
  await p.click('.quick-add button[type=submit]'); ok('quick add needs a name', await p.locator('.quick-add input[name=quickName][aria-invalid=true]').count() === 1);
  await p.fill('.quick-add input[name=quickName]', 'Kedai Maju Jaya'); await p.click('.quick-add button[type=submit]'); await p.waitForSelector('.prospects li:has-text("Kedai Maju Jaya")');
  const qa = await p.evaluate(() => JSON.parse(localStorage.getItem('sidequest:v1')).projects[0].prospects.find((x) => x.name === 'Kedai Maju Jaya'));
  ok('quick add saves category = type, source = Google Maps, notes = area', qa.category === 'Kedai runcit' && qa.source === 'Google Maps' && qa.notes === 'Shah Alam');
  ok('no request to Google is ever made by the app', !googleHits.length);
  // ---- Tulis mesej → Salin / Buka WhatsApp → "Saya dah hantar" (nothing is ever sent by the app)
  await p.locator('.prospects li:has-text("Kedai Maju Jaya") button:has-text("Tulis mesej")').click(); await p.waitForSelector('textarea[name=msgText]');
  const msg = await p.inputValue('textarea[name=msgText]');
  ok('message is filled from known data only: prospect name + profile name', msg.includes('Salam Kedai Maju Jaya') && msg.includes('Saya Aisyah'));
  ok('unknown parts stay as [placeholders] with a warning (no Offer yet → nothing guessed)', msg.includes('[perkhidmatan]') && await p.locator('.msg .banner:has-text("[perkhidmatan]")').count() === 1 && !/RM\s?\d/.test(msg));
  const wa = p.locator('.msg a:has-text("Buka WhatsApp")');
  ok('WhatsApp link: wa.me with the text, new tab, noopener', (await wa.getAttribute('href')) === 'https://wa.me/?text=' + encodeURIComponent(msg) && (await wa.getAttribute('target')) === '_blank' && (await wa.getAttribute('rel')).includes('noopener'));
  await p.fill('textarea[name=msgText]', 'Salam Kedai Maju Jaya, mesej saya sendiri.');
  ok('editing the message updates the WhatsApp link and clears the warning', (await wa.getAttribute('href')).endsWith(encodeURIComponent('mesej saya sendiri.')) && await p.locator('.msg .banner').count() === 0);
  await p.click('.msg button:has-text("Salin mesej")'); await p.waitForTimeout(200); ok('copy message', (await p.evaluate(() => navigator.clipboard.readText())).includes('mesej saya sendiri'));
  await p.selectOption('select[name=msgKind]', 'followup1'); ok('switching message type refills from that template', (await p.inputValue('textarea[name=msgText]')).includes('susul'));
  await p.click('.msg button:has-text("Saya dah hantar")'); await p.waitForSelector('.toast:has-text("Contacted")');
  const sent = await p.evaluate(() => { const pr = JSON.parse(localStorage.getItem('sidequest:v1')).projects[0]; return { lead: pr.leads.find((l) => l.name === 'Kedai Maju Jaya'), moved: pr.prospects.find((x) => x.name === 'Kedai Maju Jaya').moved }; });
  ok('"Saya dah hantar" moves the prospect to the Tracker as Contacted (user\'s own tap)', sent.lead?.status === 'contacted' && sent.moved === true && JSON.stringify(sent.lead.history.map((x) => x.status)) === '["new","contacted"]');
  // optional phone → wa.me/<number>
  await p.click('button:has-text("Tambah prospek") >> nth=-1'); await p.fill('.subform input[name=name]', 'Klinik Sihat'); await p.fill('.subform input[name=phone]', '12'); await p.click('.subform button[type=submit]');
  ok('a phone that cannot be a number is rejected with a message', await p.locator('.subform input[name=phone][aria-invalid=true]').count() === 1);
  await p.fill('.subform input[name=phone]', '012-345 6789'); await p.click('.subform button[type=submit]'); await p.waitForSelector('.prospects li:has-text("Klinik Sihat")');
  await p.locator('.prospects li:has-text("Klinik Sihat") button:has-text("Tulis mesej")').click(); await p.waitForSelector('textarea[name=msgText]');
  ok('with a phone, WhatsApp opens that number (60…)', (await p.locator('.msg a:has-text("Buka WhatsApp")').getAttribute('href')).startsWith('https://wa.me/60123456789?text='));
  ok('still no request to WhatsApp or Google from the app', !googleHits.length && !waHits.length);
  // keep the Tracker section below starting from its usual state
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('sidequest:v1')); d.projects[0].leads = d.projects[0].leads.filter((l) => l.name !== 'Kedai Maju Jaya'); localStorage.setItem('sidequest:v1', JSON.stringify(d)); }); await p.reload(); await p.waitForSelector('h1');
  await p.locator('#chk_1').check(); await p.locator('#chk_3').check(); await p.reload(); await p.waitForSelector('#chk_1');
  ok('outreach checklist ticks persist (and nothing is sent)', await p.locator('#chk_1').isChecked() && await p.locator('#chk_3').isChecked() && !(await p.locator('#chk_2').isChecked()));
  ok('templates accordion is closed by default (messages come from "Tulis mesej")', await p.locator('textarea[name=tpl_initial]').isHidden());
  const openTpl = async () => { if (!(await p.locator('textarea[name=tpl_initial]').isVisible())) await p.click('summary:has-text("Templat mesej")'); };
  await openTpl(); await p.fill('input[name=nama]', ''); 
  await p.fill('input[name=nama]', 'Encik Ali'); await p.fill('input[name=perkhidmatan]', 'hamparan Excel');
  await p.click('button:has-text("Salin: Mesej pertama")'); await p.waitForTimeout(200);
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  ok('copied message fills known vars and keeps [blank] placeholders', clip.includes('Encik Ali') && clip.includes('hamparan Excel') && clip.includes('[masalah]'));
  await p.fill('textarea[name=tpl_initial]', 'Salam {nama}, versi saya.'); await p.click('button:has-text("Simpan templat")'); await p.waitForTimeout(300);
  await p.reload(); await p.waitForSelector('h1'); await openTpl(); ok('edited template persists', (await p.inputValue('textarea[name=tpl_initial]')) === 'Salam {nama}, versi saya.');
  await p.click('button:has-text("Pulihkan asal") >> nth=0'); await p.waitForSelector('.modal'); await p.click('.modal .btn--primary'); await openTpl(); ok('reset template restores default after confirm', (await p.inputValue('textarea[name=tpl_initial]')).includes('Saya {pengirim}'));
  await openTpl(); await p.fill('textarea[name=tpl_followup1]', ''); await p.click('button:has-text("Simpan templat")'); ok('empty template rejected', await p.locator('textarea[name=tpl_followup1][aria-invalid=true]').count() === 1);
  await p.reload(); await p.click('summary:has-text("Prompt AI")'); await p.waitForSelector('textarea[name=promptOut]');
  const pr = await p.inputValue('textarea[name=promptOut]'); ok('prompt has rules; no API-key input anywhere', pr.includes('Jangan reka') && (await p.locator('input[type=password], input[name*="key" i]').count()) === 0 && !/sk-[a-z0-9]{8}/i.test(pr));
  await p.selectOption('select[name=promptKind]', 'outreach-draft'); ok('prompt switches kind', (await p.inputValue('textarea[name=promptOut]')).includes('tiga versi mesej'));
  await p.click('button:has-text("Salin prompt")'); await p.waitForTimeout(200); ok('prompt copied', (await p.evaluate(() => navigator.clipboard.readText())).includes('tiga versi'));
  // ---- Tracker
  await p.goto(U + 'tracker'); await p.waitForSelector('.board');
  ok('the prospect moved from the Finder is already a New Lead on the pipeline board', await p.locator('.col:has(h2:has-text("New Lead")) li:has-text("Butik Aira")').count() === 1);
  await p.locator('li:has-text("Butik Aira") button:has-text("Padam")').click(); await p.click('.modal .btn--danger'); await p.waitForSelector('text=Belum ada lead');
  await p.click('button:has-text("Tambah lead")'); await p.click('.subform button[type=submit]'); ok('lead name required', await p.locator('.subform input[name=name][aria-invalid=true]').count() === 1);
  await p.fill('.subform input[name=name]', 'Kedai Ali'); await p.fill('.subform input[name=nextActionDate]', '2020-01-01'); await p.fill('.subform input[name=nextAction]', 'Hantar mesej'); await p.click('.subform button[type=submit]'); await p.waitForSelector('li:has-text("Kedai Ali")');
  ok('overdue flagged', await p.locator('.tag--warn:has-text("Tindakan lewat")').count() === 1);
  // ---- G. calendar reminders (.ics): per lead and for all upcoming; no contact details inside
  await p.click('button:has-text("Tambah lead")'); await p.fill('.subform input[name=name]', 'Klinik Ceria'); await p.fill('.subform input[name=contact]', '012-999 8888'); await p.fill('.subform input[name=nextActionDate]', '2099-01-15'); await p.fill('.subform input[name=nextAction]', 'Hantar susulan'); await p.click('.subform button[type=submit]'); await p.waitForSelector('li:has-text("Klinik Ceria")');
  const [dl1] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("susulan ke kalendar")')]);
  const ics = fs.readFileSync(await dl1.path(), 'utf8');
  ok('"all upcoming" .ics holds only future open follow-ups (not the overdue 2020 one)', dl1.suggestedFilename() === 'sidequest-susulan.ics' && ics.includes('DTSTART;VALUE=DATE:20990115') && !ics.includes('20200101') && ics.includes('Klinik Ceria'));
  ok('.ics has no phone/contact details', !ics.includes('999') && !ics.includes('8888'));
  const [dl2] = await Promise.all([p.waitForEvent('download'), p.locator('li:has-text("Klinik Ceria") button:has-text("Tambah ke kalendar")').first().click()]);
  ok('per-lead calendar file', dl2.suggestedFilename() === 'sidequest-susulan-2099-01-15.ics');
  await p.locator('li:has-text("Klinik Ceria") button:has-text("Padam")').first().click(); await p.click('.modal .btn--danger'); await p.waitForTimeout(300);
  await p.click('button:has-text("Tambah lead")'); await p.fill('.subform input[name=name]', 'Puan Siti'); await p.selectOption('.subform select[name=status]', 'interested'); await p.click('.subform button[type=submit]'); await p.waitForSelector('li:has-text("Puan Siti")');
  // ---- Tulis mesej from the Tracker: template follows the lead's stage; "Saya dah hantar" only for New leads
  await p.locator('li:has-text("Puan Siti") button:has-text("Tulis mesej")').first().click(); await p.waitForSelector('.msg textarea[name=msgText]');
  ok('Tracker: an Interested lead opens with the "Bila prospek balas" template and her name', (await p.inputValue('.msg select[name=msgKind]')) === 'replied' && (await p.inputValue('.msg textarea[name=msgText]')).includes('Puan Siti') && await p.locator('.msg button:has-text("Saya dah hantar")').count() === 0);
  await p.click('.msg button:has-text("Tutup")');
  await p.locator('li:has-text("Kedai Ali") button:has-text("Tulis mesej")').first().click(); await p.waitForSelector('.msg textarea[name=msgText]');
  ok('Tracker: a New lead opens with "Mesej pertama"', (await p.inputValue('.msg select[name=msgKind]')) === 'initial');
  await p.click('.msg button:has-text("Saya dah hantar")'); await p.waitForTimeout(300);
  ok('"Saya dah hantar" in the Tracker moves the lead to Contacted', await p.evaluate(() => JSON.parse(localStorage.getItem('sidequest:v1')).projects[0].leads.find((l) => l.name === 'Kedai Ali').status) === 'contacted');
  await p.locator('li:has-text("Kedai Ali") select').selectOption('won'); await p.waitForSelector('.modal--celebrate');
  ok('first lead → Won shows "Klien pertama" once, with honest next steps', (await p.locator('.modal--celebrate h2').innerText()).includes('klien pertama') && await p.locator('.modal--celebrate li').count() === 3);
  ok('the first-client milestone is saved', Boolean(await p.evaluate(() => JSON.parse(localStorage.getItem('sidequest:v1')).projects[0].milestones?.firstClientAt)));
  await p.keyboard.press('Escape'); ok('Esc closes the celebration', await p.locator('.modal--celebrate').count() === 0);
  await p.reload(); await p.waitForSelector('.board'); ok('reopening the Tracker does not repeat it', await p.locator('.modal--celebrate').count() === 0);
  await p.goto(U + 'dashboard'); await p.waitForSelector('h1'); ok('dashboard shows a quiet "Klien pertama ✓" badge (no dialog)', await p.locator('.badge-first:has-text("Klien pertama")').count() === 1 && await p.locator('.modal--celebrate').count() === 0);
  await p.goto(U + 'tracker'); await p.waitForSelector('.board');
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
