// Sprint 3: Offer, Pricing, Portfolio
import fs from 'node:fs';
export default async function (t) {
  const { ok } = t; const out = [];
  const b = { newContext: (o) => t.browser.newContext({ baseURL: t.url, ...o }), newPage: async (o) => { const c = await t.browser.newContext({ baseURL: t.url, ...o }); return c.newPage(); } };
  const errs = [];
  const require = (m) => (m === 'fs' ? fs : null);
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }); const p = await ctx.newPage();
  p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(String(e)));
  const U = './#/';
  await p.goto(U + 'dashboard'); await p.fill('input[name=name]', 'Aisyah'); await p.click('button:has-text("Cipta profil")');
  await p.waitForSelector('h1:has-text("Skill Scanner")');
  // seed skills directly (the Skill Scanner wizard has its own flow), then choose an idea through the UI
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('sidequest:v1')); s.projects[0].skills = { skills: [{ id: 's1', name: 'Excel', categoryId: 'administrative', customCategory: '', proficiency: 4, experienceYears: 2, evidenceStatus: 'self-reported', evidenceNote: '', rated: true }], equipment: ['komputer'], hoursPerWeek: 8, workMode: 'online', startingCapital: 0 }; localStorage.setItem('sidequest:v1', JSON.stringify(s)); });
  await p.reload();
  await p.goto(U + 'opportunities'); await p.click('main p button.btn--primary'); await p.waitForSelector('.suggestion'); await p.locator('.suggestion').first().locator('button:has-text("Pilih idea ini")').click(); await p.waitForTimeout(200);
  const chosen = await p.locator('.suggestion:has(.tag:has-text("Dipilih")) h2').innerText();
  // ---- Offer (stepped workspace: rail + live preview, draft saved on every step change)
  await p.goto(U + 'offer'); await p.waitForSelector('h1:has-text("Offer Builder")');
  ok('offer prefilled from chosen idea', (await p.inputValue('input[name=serviceName]')) === chosen);
  ok('rail has 4 steps; step 1 is open', await p.locator('.rail li').count() === 4 && (await p.locator('.rail li.on button').innerText()).includes('Untuk siapa'));
  ok('preview lists what is still missing', (await p.locator('aside').innerText()).includes('Masih kurang') && (await p.locator('aside').innerText()).includes('pelanggan sasaran'));
  await p.click('.rail button:has-text("Penerangan")'); await p.click('button:has-text("Simpan tawaran")');
  ok('saving an incomplete offer explains what is missing and offers jump-to-step buttons', await p.locator('.banner--error:has-text("Belum lengkap")').count() === 1 && await p.locator('button:has-text("Ke langkah")').count() >= 1);
  await p.click('.rail button:has-text("Untuk siapa")'); await p.waitForSelector('input[name=customer]');
  ok('going back keeps the draft (service name saved)', (await p.inputValue('input[name=serviceName]')) === chosen);
  await p.fill('input[name=customer]', 'peniaga kecil'); await p.fill('textarea[name=problem]', 'Rekod bersepah');
  ok('live preview updates as you type (customer no longer missing)', !(await p.locator('aside').innerText()).includes('pelanggan sasaran'));
  await p.click('button:has-text("Simpan & seterusnya")'); await p.waitForSelector('textarea[name=scope]');
  await p.fill('textarea[name=scope]', 'Susun data'); await p.fill('textarea[name=deliverables]', 'Fail Excel\nPanduan'); await p.click('button:has-text("Simpan & seterusnya")'); await p.waitForSelector('input[name=turnaround]');
  await p.fill('input[name=turnaround]', '3 hari'); await p.click('button:has-text("Simpan & seterusnya")'); await p.waitForSelector('textarea[name=description]');
  ok('once required fields are filled the preview shows the offer text', (await p.locator('.offer-preview').innerText()).includes('peniaga kecil'));
  await p.click('button:has-text("Jana penerangan")'); ok('description generated', (await p.inputValue('textarea[name=description]')).includes('peniaga kecil'));
  await p.fill('textarea[name=description]', 'Penerangan saya sendiri'); await p.click('button:has-text("Jana penerangan")'); await p.waitForSelector('.modal'); await p.keyboard.press('Escape');
  ok('regenerate asks confirmation, cancel keeps edit', (await p.inputValue('textarea[name=description]')) === 'Penerangan saya sendiri');
  await p.click('button:has-text("Simpan tawaran")'); await p.waitForSelector('text=Tawaran lengkap');
  ok('complete offer shows the single gold CTA to Pricing', await p.locator('main a.btn--accent:has-text("Seterusnya: Pricing")').count() === 1);
  await p.reload(); await p.waitForSelector('textarea[name=description]');
  ok('offer persists after reload', (await p.inputValue('textarea[name=description]')) === 'Penerangan saya sendiri');
  await p.click('.rail button:has-text("Untuk siapa")'); await p.waitForSelector('input[name=customer]'); ok('earlier steps persisted too', (await p.inputValue('input[name=customer]')) === 'peniaga kecil');
  // ---- Pricing (live two-pane calculator)
  await p.goto(U + 'pricing'); await p.waitForSelector('h1:has-text("Pricing Calculator")');
  ok('empty state explains what to fill in', (await p.locator('.result-panel').innerText()).includes('Isi jam kerja'));
  await p.click('button:has-text("Simpan nombor")'); ok('pricing validation', await p.locator('main .field__error').count() >= 4);
  // ---- E. hourly value from the user's own salary (not saved, not a market rate)
  await p.click('summary:has-text("Kira daripada gaji anda")');
  ok('salary helper is disabled until both numbers are given', await p.locator('button:has-text("nilai masa sejam")').isDisabled());
  await p.fill('input[name=salary]', '3520'); await p.fill('input[name=salaryHours]', '176');
  ok('shows the formula: RM 3,520 ÷ 176 jam = RM 20 sejam', /3,?520.*÷ 176 jam = RM ?20(\.00)? sejam/.test(await p.locator('details.salary [aria-live]').innerText()));
  await p.click('button:has-text("sebagai nilai masa sejam")'); ok('"use" fills the hourly value (editable)', (await p.inputValue('input[name=hourlyRate]')) === '20');
  await p.fill('input[name=hoursPerJob]', '2'); await p.fill('input[name=hourlyRate]', '30'); await p.fill('input[name=jobsPerMonth]', '10'); await p.fill('input[name=targetMarginPct]', '20');
  await p.waitForSelector('.price-hero');
  ok('result appears live while typing, before saving', (await p.locator('.result-panel').innerText()).includes('RM75.00') && (await p.evaluate(() => localStorage.getItem('sidequest:v1')).then((x) => !JSON.parse(x).projects[0].pricing)));
  ok('on a phone a sticky bar keeps the live price in view', (await p.locator('.live-bar strong').innerText()) === 'RM75.00' && await p.locator('.live-bar').isVisible());
  await p.click('button:has-text("Simpan nombor")'); await p.waitForSelector('.toast--success');
  ok('proposed price RM75.00', (await p.locator('main').innerText()).includes('RM75.00'));
  ok('formulas shown', await p.locator('.acc__body ol li').count() === 9);
  ok('cost composition: time value + surplus, adding up to the price', (await p.locator('.stack__legend li').allInnerTexts()).join('|').includes('Nilai masa anda') && (await p.locator('.stack__bar[role=img]').getAttribute('aria-label')).includes('Lebihan'));
  await p.fill('input[name=expName]', 'Canva'); await p.fill('input[name=expAmount]', '50'); await p.selectOption('select[name=expKind]', 'monthly'); await p.click('button:has-text("Tambah perbelanjaan")'); await p.waitForSelector('li:has-text("Canva")');
  ok('overhead included: RM80.00 proposed → (60+5)/0.8 = RM81.25', (await p.locator('main').innerText()).includes('RM81.25'));
  await p.fill('input[name=expName]', 'Grab'); await p.fill('input[name=expAmount]', '12'); await p.selectOption('select[name=expCategory]', 'travel'); await p.selectOption('select[name=expKind]', 'per-job'); await p.click('button:has-text("Tambah perbelanjaan")'); await p.waitForSelector('li:has-text("Grab")');
  ok('per-job expense appears in the composition under its category', (await p.locator('.stack__legend li').allInnerTexts()).join('|').includes('Perjalanan') && (await p.locator('.stack__legend li').allInnerTexts()).join('|').includes('Kos bulanan'));
  await p.fill('input[name=chosenPrice]', '4'); await p.waitForSelector('.banner--error');
  ok('loss warning at RM4 (live)', (await p.locator('.banner--error').first().innerText()).includes('tak cukup'));
  ok('a shortfall against base cost is stated', (await p.locator('.result-panel').innerText()).includes('kurang RM'));
  await p.fill('input[name=hoursPerJob]', '-1'); await p.click('button:has-text("Simpan nombor")'); ok('negative hours rejected', await p.locator('input[name=hoursPerJob][aria-invalid=true]').count() === 1);
  // ---- Portfolio (editor + live preview + packages)
  await p.goto(U + 'portfolio'); await p.waitForSelector('h1:has-text("Portfolio Builder")');
  ok('preview asks for the basics and export is closed until they exist', (await p.locator('aside').innerText()).includes('Isi nama paparan') && await p.locator('button:has-text("Muat turun HTML")').count() === 0);
  await p.fill('input[name=displayName]', 'Aisyah'); await p.fill('input[name=headline]', 'Penyedia <b>hamparan</b>');
  ok('live preview appears as you type (no saving needed) and escapes markup', (await p.locator('.pf__name').innerText()) === 'Aisyah' && (await p.locator('.pf__headline').innerText()) === 'Penyedia <b>hamparan</b>' && await p.locator('.pf b').count() === 0);
  ok('export becomes available straight away', await p.locator('button:has-text("Muat turun HTML")').count() === 1);
  await p.fill('input[name=sampleTitle]', 'Kedai rekaan');
  await p.click('button:has-text("Simpan portfolio")'); ok('sample brief required', await p.locator('textarea[name=sampleBrief][aria-invalid=true]').count() === 1);
  await p.fill('textarea[name=sampleBrief]', 'Senario rekaan'); await p.locator('.check:has-text("Excel") input').check();
  ok('preview labels the sample as SAMPLE PROJECT', (await p.locator('.pf__sample .pf__label').innerText()).startsWith('SAMPLE PROJECT'));
  await p.click('button:has-text("Simpan portfolio")'); await p.waitForSelector('.toast--success');
  // packages
  ok('empty "add package" / "add real work" forms are folded behind a button', await p.locator('input[name=pkgName]').count() === 0 && await p.locator('input[name=realTitle]').count() === 0);
  await p.click('button:has-text("Tambah pakej")'); ok('the button opens the form and focuses it', await p.evaluate(() => document.activeElement?.name) === 'pkgName');
  await p.click('button:has-text("Tambah pakej")'); ok('package name is required', await p.locator('input[name=pkgName][aria-invalid=true]').count() === 1);
  await p.fill('input[name=pkgName]', 'Pakej Asas'); await p.fill('textarea[name=pkgDesc]', 'Susun data + 1 laporan'); await p.fill('input[name=pkgPrice]', '250'); await p.click('button:has-text("Tambah pakej")'); await p.waitForSelector('li:has-text("Pakej Asas")');
  ok('package appears in the live preview with the user\'s own price', (await p.locator('.pf__pkg').innerText()).includes('RM250.00'));
  // real work requires consent
  await p.click('button:has-text("Tambah kerja sebenar")'); await p.fill('input[name=realTitle]', 'Kerja A'); await p.fill('textarea[name=realDesc]', 'Butiran'); await p.click('button:has-text("Tambah kerja sebenar")');
  ok('real work needs consent', await p.locator('.subform .field__error').count() >= 1 && await p.locator('li:has-text("Kerja A")').count() === 0);
  await p.check('#real_consent'); await p.click('button:has-text("Tambah kerja sebenar")'); await p.waitForSelector('li:has-text("Kerja A")');
  ok('preview labels real work as self-reported', (await p.locator('.pf__real .pf__label').innerText()).includes('Dilaporkan sendiri'));
  await p.click('button:has-text("Salin teks")'); await p.waitForTimeout(200);
  const txt = await p.evaluate(() => navigator.clipboard.readText());
  ok('copied text labels sample + real work and lists the package', txt.includes('SAMPLE PROJECT') && txt.includes('Dilaporkan sendiri') && txt.includes('Pakej Asas') && txt.includes('RM250.00'));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Muat turun HTML")')]);
  const path = await dl.path(); const html = require('fs').readFileSync(path, 'utf8');
  ok('HTML export escapes user markup', html.includes('&lt;b&gt;hamparan&lt;/b&gt;') && !html.includes('<b>hamparan</b>'));
  ok('HTML export labels sample and includes packages', html.includes('SAMPLE PROJECT') && html.includes('Pakej Asas') && html.includes('RM250.00'));
  await p.reload(); await p.waitForSelector('.pf__name'); ok('portfolio, package and real work persist after reload', (await p.locator('.pf__pkg').count()) === 1 && (await p.locator('.pf__real').count()) === 1);
  // dashboard progress
  await p.goto(U + 'dashboard'); ok('dashboard journey shows ≥5 steps done', await p.locator('.timeline .done').count() >= 5);
  const ov = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth); ok('no overflow dashboard', ov);
  await p.goto(U + 'pricing'); await p.waitForSelector('h1'); ok('no overflow pricing', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.screenshot({ path: t.tmp + '/s3-pricing.png', fullPage: true });
  ok('no console errors', errs.length === 0);
  if (errs.length) console.log('  console errors:', errs.join(' | '));
  for (const line of out) { const pass = line.startsWith('PASS '); ok(line.slice(5), pass); }
}
