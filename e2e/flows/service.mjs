// Sprint 3: Offer, Pricing, Portfolio
import fs from 'node:fs';
export default async function (t) {
  const { ok } = t; const out = [];
  const b = { newContext: (o) => t.browser.newContext({ baseURL: t.url, ...o }), newPage: async (o) => { const c = await t.browser.newContext({ baseURL: t.url, ...o }); return c.newPage(); } };
  const errs = [];
  const require = (m) => (m === 'fs' ? fs : null);
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true }); const p = await ctx.newPage();
  p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(String(e)));
  const U = './#/';
  await p.goto(U + 'dashboard'); await p.fill('input[name=name]', 'Aisyah'); await p.click('button:has-text("Cipta profil")');
  await p.click('summary'); await p.fill('details input[name=name]', 'Ujian'); await p.click('button:has-text("Cipta projek")');
  // seed skills + choose an idea via UI quickly
  await p.goto(U + 'skills'); await p.click('button:has-text("Tambah kemahiran")'); await p.fill('.subform input[name=name]', 'Excel'); await p.selectOption('.subform select[name=categoryId]', 'administrative'); await p.click('form.subform button[type=submit]'); await p.waitForSelector('li:has-text("Excel")');
  await p.fill('input[name=equipment]', 'komputer'); await p.fill('input[name=hoursPerWeek]', '8'); await p.selectOption('select[name=workMode]', 'online'); await p.fill('input[name=startingCapital]', '0'); await p.click('button:has-text("Simpan butiran kerja")'); await p.waitForTimeout(300);
  await p.goto(U + 'opportunities'); await p.click('main p button.btn--primary'); await p.waitForSelector('.suggestion'); await p.locator('.suggestion').first().locator('button:has-text("Pilih idea ini")').click(); await p.waitForTimeout(200);
  const chosen = await p.locator('.suggestion:has(.tag:has-text("Dipilih")) h2').innerText();
  // ---- Offer
  await p.goto(U + 'offer'); await p.waitForSelector('h1:has-text("Pembina Tawaran")');
  ok('offer prefilled from chosen idea', (await p.inputValue('input[name=serviceName]')) === chosen);
  await p.click('button:has-text("Simpan tawaran")'); ok('offer validation errors', await p.locator('main .field__error').count() >= 4);
  await p.fill('input[name=customer]', 'peniaga kecil'); await p.fill('textarea[name=problem]', 'Rekod bersepah'); await p.fill('textarea[name=scope]', 'Susun data'); await p.fill('textarea[name=deliverables]', 'Fail Excel\nPanduan'); await p.fill('input[name=turnaround]', '3 hari');
  await p.click('button:has-text("Jana penerangan")'); ok('description generated', (await p.inputValue('textarea[name=description]')).includes('peniaga kecil'));
  await p.fill('textarea[name=description]', 'Penerangan saya sendiri'); await p.click('button:has-text("Jana penerangan")'); await p.waitForSelector('.modal'); await p.keyboard.press('Escape');
  ok('regenerate asks confirmation, cancel keeps edit', (await p.inputValue('textarea[name=description]')) === 'Penerangan saya sendiri');
  await p.click('button:has-text("Simpan tawaran")'); await p.waitForSelector('text=Tawaran lengkap'); await p.reload(); await p.waitForSelector('input[name=customer]');
  ok('offer persists after reload', (await p.inputValue('input[name=customer]')) === 'peniaga kecil' && (await p.inputValue('textarea[name=description]')) === 'Penerangan saya sendiri');
  // ---- Pricing
  await p.goto(U + 'pricing'); await p.waitForSelector('h1:has-text("Kalkulator Harga")');
  await p.click('button:has-text("Kira dan simpan")'); ok('pricing validation', await p.locator('main .field__error').count() >= 4);
  await p.fill('input[name=hoursPerJob]', '2'); await p.fill('input[name=hourlyRate]', '30'); await p.fill('input[name=jobsPerMonth]', '10'); await p.fill('input[name=targetMarginPct]', '20');
  await p.click('button:has-text("Kira dan simpan")'); await p.waitForSelector('text=Keputusan anggaran');
  ok('proposed price RM75.00', (await p.locator('main').innerText()).includes('RM75.00'));
  ok('formulas shown', await p.locator('ol li').count() === 9);
  await p.fill('input[name=expName]', 'Canva'); await p.fill('input[name=expAmount]', '50'); await p.selectOption('select[name=expKind]', 'monthly'); await p.click('button:has-text("Tambah perbelanjaan")'); await p.waitForSelector('li:has-text("Canva")');
  ok('overhead included: RM80.00 proposed → (60+5)/0.8 = RM81.25', (await p.locator('main').innerText()).includes('RM81.25'));
  await p.fill('input[name=chosenPrice]', '4'); await p.click('button:has-text("Kira dan simpan")'); await p.waitForSelector('.banner--error');
  ok('loss warning at RM4', (await p.locator('.banner--error').innerText()).includes('tidak menampung'));
  await p.fill('input[name=hoursPerJob]', '-1'); await p.click('button:has-text("Kira dan simpan")'); ok('negative hours rejected', await p.locator('input[name=hoursPerJob][aria-invalid=true]').count() === 1);
  // ---- Portfolio
  await p.goto(U + 'portfolio'); await p.waitForSelector('h1:has-text("Pembina Portfolio")');
  ok('export blocked until saved', await p.locator('text=Isi nama paparan').count() === 1);
  await p.fill('input[name=headline]', 'Penyedia <b>hamparan</b>'); await p.fill('input[name=sampleTitle]', 'Kedai rekaan');
  await p.click('button:has-text("Simpan portfolio")'); ok('sample brief required', await p.locator('textarea[name=sampleBrief][aria-invalid=true]').count() === 1);
  await p.fill('textarea[name=sampleBrief]', 'Senario rekaan'); await p.locator('.check:has-text("Excel") input').check(); await p.click('button:has-text("Simpan portfolio")'); await p.waitForSelector('button:has-text("Muat turun HTML")');
  // real work requires consent
  await p.fill('input[name=realTitle]', 'Kerja A'); await p.fill('textarea[name=realDesc]', 'Butiran'); await p.click('button:has-text("Tambah kerja sebenar")');
  ok('real work needs consent', await p.locator('.subform .field__error').count() >= 1 && await p.locator('li:has-text("Kerja A")').count() === 0);
  await p.check('#real_consent'); await p.click('button:has-text("Tambah kerja sebenar")'); await p.waitForSelector('li:has-text("Kerja A")');
  const txt = await p.inputValue('textarea[readonly]');
  ok('text preview labels sample + real work', txt.includes('CONTOH ILUSTRASI') && txt.includes('Dilaporkan sendiri'));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('button:has-text("Muat turun HTML")')]);
  const path = await dl.path(); const html = require('fs').readFileSync(path, 'utf8');
  ok('HTML export escapes user markup', html.includes('&lt;b&gt;hamparan&lt;/b&gt;') && !html.includes('<b>hamparan</b>'));
  ok('HTML export labels sample', html.includes('CONTOH ILUSTRASI'));
  // dashboard progress
  await p.goto(U + 'dashboard'); ok('progress: 5 modules started', await p.locator('.tag:has-text("Dimulakan")').count() >= 5);
  const ov = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth); ok('no overflow dashboard', ov);
  await p.goto(U + 'pricing'); await p.waitForSelector('h1'); ok('no overflow pricing', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.screenshot({ path: t.tmp + '/s3-pricing.png', fullPage: true });
  ok('no console errors', errs.length === 0);
  if (errs.length) console.log('  console errors:', errs.join(' | '));
  for (const line of out) { const pass = line.startsWith('PASS '); ok(line.slice(5), pass); }
}
