// Sprint 2: Skill Scanner + Opportunity Matcher
import fs from 'node:fs';
export default async function (t) {
  const { ok } = t; const out = [];
  const b = { newContext: (o) => t.browser.newContext({ baseURL: t.url, ...o }), newPage: async (o) => { const c = await t.browser.newContext({ baseURL: t.url, ...o }); return c.newPage(); } };
  const errs = [];
  const require = (m) => (m === 'fs' ? fs : null);
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('./');
  ok('welcome screen in Malay', (await p.locator('h1').innerText()).includes('Mula dengan profil') && await p.evaluate(() => document.documentElement.lang) === 'ms');
  await p.fill('input[name=name]', 'Aisyah'); await p.click('button:has-text("Cipta profil")');
  await p.fill('details.add input[name=name]', 'Ujian hamparan'); await p.click('details.add button[type=submit]');
  // matcher before skills
  await p.goto('./#/opportunities'); await p.waitForSelector('h1:has-text("Opportunity Matcher")');
  ok('needs scanner first', await p.locator('text=Lengkapkan Skill Scanner dulu').count() === 1);
  await p.goto('./#/skills'); await p.waitForSelector('h1:has-text("Skill Scanner")');
  ok('empty skills state', await p.locator('text=Belum ada skill').count() === 1);
  // validation
  await p.click('button:has-text("Tambah skill")'); await p.click('form.subform button[type=submit]');
  ok('skill name error shown', await p.locator('.subform .field__error').count() >= 1);
  // add skill 1 (self-reported)
  await p.fill('.subform input[name=name]', 'Excel'); await p.selectOption('.subform select[name=categoryId]', 'administrative'); await p.selectOption('.subform select[name=proficiency]', '4');
  await p.click('form.subform button[type=submit]'); await p.waitForSelector('li:has-text("Excel")');
  // evidence-provided requires note
  await p.click('button:has-text("Tambah skill")'); await p.fill('.subform input[name=name]', 'Penulisan'); await p.selectOption('.subform select[name=categoryId]', 'communication');
  await p.selectOption('.subform select[name=evidenceStatus]', 'evidence-provided'); await p.click('form.subform button[type=submit]');
  ok('evidence note required', await p.locator('.subform .field__error').count() >= 1);
  await p.fill('.subform textarea[name=evidenceNote]', 'blog contoh sendiri'); await p.click('form.subform button[type=submit]'); await p.waitForSelector('li:has-text("Penulisan")');
  // custom category
  await p.click('button:has-text("Tambah skill")'); ok('custom field hidden by default', await p.locator('.subform input[name=customCategory]').isHidden());
  await p.fill('.subform input[name=name]', 'Tuisyen matematik'); await p.selectOption('.subform select[name=categoryId]', 'custom');
  ok('custom field shown', await p.locator('.subform input[name=customCategory]').isVisible());
  await p.click('form.subform button[type=submit]'); ok('custom category name required', await p.locator('.subform .field__error').count() >= 1);
  await p.fill('.subform input[name=customCategory]', 'Mengajar'); await p.click('form.subform button[type=submit]'); await p.waitForSelector('li:has-text("Tuisyen matematik")');
  // matcher with insufficient work profile
  await p.goto('./#/opportunities'); await p.waitForSelector('button:has-text("Jana idea")'); await p.click('button:has-text("Jana idea")');
  await p.waitForSelector('text=Maklumat belum cukup'); ok('insufficient data banner', true);
  // work profile
  await p.goto('./#/skills'); await p.waitForSelector('button:has-text("Simpan butiran kerja")');
  await p.click('button:has-text("Simpan butiran kerja")'); ok('work profile errors', await p.locator('form:has(button:has-text("Simpan butiran kerja")) .field__error').count() >= 2);
  await p.fill('input[name=equipment]', 'komputer, telefon'); await p.fill('input[name=hoursPerWeek]', '8'); await p.selectOption('select[name=workMode]', 'online'); await p.fill('input[name=startingCapital]', '0');
  await p.click('button:has-text("Simpan butiran kerja")'); await p.waitForTimeout(300);
  await p.goto('./#/opportunities'); await p.click('main p button.btn--primary'); await p.waitForSelector('.suggestion');
  const n = await p.locator('.suggestion').count(); ok(`suggestions 1..3 (got ${n})`, n >= 1 && n <= 3);
  ok('explanations + validation label', await p.locator('text=Kenapa sesuai').count() === n && await p.locator('text=Permintaan belum disahkan').count() >= n);
  ok('no RM/price claims in output', !/RM\s?\d{2,}|gaji \d|RM\s?\d+ sebulan/i.test(await p.locator('.suggestion').allInnerTexts().then(a => a.join(' '))));
  // edit first
  await p.locator('.suggestion').first().locator('button:has-text("Edit")').click(); await p.fill('.subform input[name=title]', 'Hamparan untuk kedai kecil'); await p.fill('.subform textarea[name=notes]', 'nota saya');
  await p.click('.subform button[type=submit]'); await p.waitForSelector('h2:has-text("Hamparan untuk kedai kecil")'); ok('manual edit saved + labelled', await p.locator('.tag:has-text("Diedit")').count() === 1);
  await p.locator('.suggestion').first().locator('button:has-text("Pilih idea ini")').click(); ok('chosen tag', await p.locator('.tag:has-text("Dipilih")').count() === 1);
  // custom idea
  await p.click('button:has-text("Tambah idea sendiri")'); await p.fill('.subform input[name=title]', 'Idea sendiri saya'); await p.click('.subform button[type=submit]'); await p.waitForSelector('h2:has-text("Idea sendiri saya")');
  // regenerate keeps custom, replaces generated, confirm dialog
  await p.click('button:has-text("Jana semula")'); await p.waitForSelector('.modal'); await p.click('.modal .btn--primary'); await p.waitForTimeout(300);
  ok('regenerate keeps custom idea', await p.locator('h2:has-text("Idea sendiri saya")').count() === 1);
  ok('regenerate replaced edited generated', await p.locator('h2:has-text("Hamparan untuk kedai kecil")').count() === 0);
  // persistence
  await p.reload(); await p.waitForSelector('h2:has-text("Idea sendiri saya")'); ok('persists after reload', true);
  await p.screenshot({ path: t.tmp + '/s2-mobile.png', fullPage: true });
  // dashboard progress + delete skill confirm
  await p.goto('./#/dashboard'); ok('dashboard journey shows ≥2 steps done', await p.locator('.journey .done').count() >= 2);
  await p.goto('./#/skills'); await p.locator('li:has-text("Excel") button:has-text("Padam")').click(); await p.keyboard.press('Escape'); ok('cancel delete keeps skill', await p.locator('li:has-text("Excel")').count() === 1);
  // keyboard: tab reaches skip link first
  await p.goto('./'); await p.keyboard.press('Tab'); ok('skip link first tab stop', await p.evaluate(() => document.activeElement.className) === 'skip-link');
  // desktop
  const d = p; const noOverflow = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth); await d.setViewportSize({ width: 1200, height: 800 }); await d.goto('./#/opportunities'); await d.waitForSelector('.suggestion'); await d.screenshot({ path: t.tmp + '/s2-desktop.png' });
  ok('no horizontal overflow at 390px', noOverflow);
  ok('no console errors', errs.length === 0);
  if (errs.length) console.log('  console errors:', errs.join(' | '));
  for (const line of out) { const pass = line.startsWith('PASS '); ok(line.slice(5), pass); }
}
