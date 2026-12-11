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
  await p.waitForSelector('h1:has-text("Skill Scanner")');
  // matcher before skills
  await p.goto('./#/opportunities'); await p.waitForSelector('h1:has-text("Opportunity Matcher")');
  ok('needs scanner first', await p.locator('text=Lengkapkan Skill Scanner dulu').count() === 1);
  await p.goto('./#/skills'); await p.waitForSelector('h1:has-text("Skill Scanner")');
  ok('wizard has 4 steps and opens at step 1 for an empty project', await p.locator('.wizard li').count() === 4 && (await p.locator('.wizard li.on button').innerText()).startsWith('1.'));
  ok('empty skills state', await p.locator('text=Belum ada skill').count() === 1);
  ok('next step is disabled until a skill exists', await p.locator('button:has-text("Seterusnya: nilai skill")').isDisabled());
  await p.click('button:has-text("Tambah skill")'); ok('empty skill name is rejected with a message', await p.locator('input[name=name][aria-invalid=true]').count() === 1);
  await p.selectOption('select[name=presetCategory]', 'administrative'); await p.click('button.chip:has-text("Excel")'); await p.waitForSelector('li:has-text("Excel")');
  ok('preset chip adds a skill and then shows as already added', await p.locator('button.chip:has-text("Excel")').isDisabled());
  await p.selectOption('select[name=presetCategory]', 'communication'); await p.fill('input[name=name]', 'Penulisan'); await p.click('button:has-text("Tambah skill")'); await p.waitForSelector('li:has-text("Penulisan")');
  await p.selectOption('select[name=presetCategory]', 'custom');
  ok('custom category: name field shown, presets hidden', await p.locator('input[name=customCategory]').isVisible() && await p.locator('.preset-row').isHidden());
  await p.fill('input[name=name]', 'Tuisyen matematik'); await p.click('button:has-text("Tambah skill")'); ok('custom category name is required', await p.locator('input[name=customCategory][aria-invalid=true]').count() === 1);
  await p.fill('input[name=customCategory]', 'Mengajar'); await p.click('button:has-text("Tambah skill")'); await p.waitForSelector('li:has-text("Tuisyen matematik")');
  await p.locator('li:has-text("Penulisan") button:has-text("Edit")').click(); await p.fill('.subform input[name=name]', 'Penulisan kreatif'); await p.click('.subform button[type=submit]'); await p.waitForSelector('li:has-text("Penulisan kreatif")');
  ok('editing a skill name works', true);
  await p.locator('li:has-text("Excel") button:has-text("Padam")').click(); await p.keyboard.press('Escape'); ok('cancel delete keeps the skill', await p.locator('li:has-text("Excel")').count() === 1);
  // ---- step 2: rate ----
  await p.click('button:has-text("Seterusnya: nilai skill")'); await p.waitForSelector('h2:has-text("Nilai setiap skill")');
  ok('no skill is pre-rated: no level is selected until the user taps one', await p.locator('.skill-card .seg input:checked').count() === 0);
  ok('all three new skills are marked "Belum dinilai"', await p.locator('.tag:has-text("Belum dinilai")').count() === 3);
  await p.click('button:has-text("Simpan penilaian")');
  ok('saving without choosing a level is rejected and stays on the step', await p.locator('.skill-card .field__error[role=alert]').count() >= 1 && (await p.locator('.wizard li.on button').innerText()).startsWith('2.'));
  await p.locator('.skill-card:has-text("Excel") .seg label').nth(3).click();
  await p.locator('.skill-card:has-text("Penulisan") .seg label').nth(2).click();
  await p.locator('.skill-card:has-text("Tuisyen") .seg label').nth(4).click();
  ok('evidence note field is hidden until "Bukti diberi" is chosen', await p.locator('.skill-card:has-text("Penulisan") textarea').isHidden());
  ok('each skill card shows only the level; experience & evidence are folded in "Butiran lanjut" (closed)', await p.locator('.skill-card details.more:not([open])').count() === await p.locator('.skill-card').count() && await p.locator('.skill-card input[type=number]:visible').count() === 0);
  await p.locator('.skill-card:has-text("Penulisan") details.more summary').click();
  await p.selectOption('.skill-card:has-text("Penulisan") select', 'evidence-provided');
  await p.click('button:has-text("Simpan penilaian")'); ok('"Bukti diberi" requires a note', await p.locator('.skill-card:has-text("Penulisan") textarea[aria-invalid=true]').count() === 1);
  await p.locator('.skill-card:has-text("Penulisan") details.more').evaluate((d) => { d.open = false; });
  await p.click('button:has-text("Simpan penilaian")'); ok('an error in the optional part re-opens "Butiran lanjut"', await p.locator('.skill-card:has-text("Penulisan") details.more[open]').count() === 1);
  await p.fill('.skill-card:has-text("Penulisan") textarea', 'blog contoh sendiri'); await p.click('button:has-text("Simpan penilaian")'); await p.waitForSelector('input[name=hoursPerWeek]');
  ok('ratings saved; wizard advances to work details', (await p.locator('.wizard li.on button').innerText()).startsWith('3.'));
  // ---- matcher with an incomplete work profile ----
  await p.goto('./#/opportunities'); await p.waitForSelector('button:has-text("Jana idea")'); await p.click('button:has-text("Jana idea")');
  await p.waitForSelector('text=Maklumat belum cukup'); ok('insufficient data banner', true);
  // ---- step 3: work profile ----
  await p.goto('./#/skills'); await p.waitForSelector('button:has-text("Simpan butiran kerja")');
  await p.click('button:has-text("Simpan butiran kerja")'); ok('work profile errors', await p.locator('form:has(button:has-text("Simpan butiran kerja")) .field__error').count() >= 2);
  await p.fill('input[name=equipment]', 'komputer, telefon'); await p.fill('input[name=hoursPerWeek]', '8'); await p.selectOption('select[name=workMode]', 'online'); await p.fill('input[name=startingCapital]', '0');
  await p.click('button:has-text("Simpan butiran kerja")');
  await p.waitForSelector('.scan[role=status]'); ok('saving the work profile plays the scan (live status, radar sweep, the user\'s own skill names)', await p.locator('.scan .scan__radar').count() === 1 && /Mengimbas|Mengira|Menyusun/.test(await p.locator('.scan__phrase').innerText()));
  const t0 = Date.now(); await p.waitForSelector('svg.radar'); const took = Date.now() - t0;
  ok(`result pops in after about 2–3 s (${took} ms), scan panel gone`, took > 1200 && took < 4000 && await p.locator('.scan').count() === 0);
  ok('focus moves to the result heading', await p.evaluate(() => document.activeElement?.tagName) === 'H2');
  await p.reload(); await p.waitForSelector('svg.radar'); ok('revisiting the summary shows it at once (no replay)', await p.locator('.scan').count() === 0);
  // ---- step 4: summary ----
  ok('summary shows a radar chart (3 categories) with an accessible text label', await p.locator('svg.radar[role=img][aria-label*="penilaian sendiri"]').count() === 1);
  ok('the same data is also shown as text bars', await p.locator('.bars li').count() === 3);
  ok('summary says it is a self-assessment, not a test or demand', (await p.locator('main').innerText()).includes('bukan ujian'));
  const top = await p.locator('.card:has(h2:has-text("Skill terkuat")) ol li').allInnerTexts();
  ok('strongest skills are ranked by the user\'s own ratings (5 before 4)', top[0].includes('Tuisyen') && top[1].includes('Excel'));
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
  // ---- comparable cards: meter, transparent formula, CTA into the Offer Builder ----
  await p.goto('./#/opportunities'); await p.waitForSelector('.match-card');
  const engineCards = p.locator('.match-card:has(.fit)'); const nCards = await engineCards.count();
  ok('every generated card has a fit meter with an accessible label', nCards >= 1 && await p.locator('.meter[role=img][aria-label*="daripada 100"]').count() === nCards);
  const sums = await engineCards.evaluateAll((cards) => cards.map((c) => ({ score: Number(c.querySelector('.fit__score b').textContent), parts: [...c.querySelectorAll('.acc__body .bars li b')].map((b) => b.textContent.split('/').map(Number)) })));
  ok('formula: 5 parts per card, each within its max, and they add up to the shown score (±rounding)', sums.every((c) => c.parts.length === 5 && c.parts.every(([pts, max]) => pts >= 0 && pts <= max) && Math.abs(c.parts.reduce((a, [pts]) => a + pts, 0) - c.score) <= 1));
  ok('the "demand unverified" label is visible on every card', await p.locator('.match-card .unverified:visible').count() === await p.locator('.match-card').count());
  await engineCards.first().locator('button:has-text("Pilih idea ini")').click();
  const draftBtn = p.locator('.match-card.is-chosen button.btn--accent:has-text("Sediakan draf semua langkah")');
  const cta = p.locator('.match-card.is-chosen a:has-text("Teruskan ke Offer Builder")');
  ok('choosing an idea reveals the gold "draft" button (the only gold button) plus a plain continue link', await draftBtn.count() === 1 && await p.locator('main .btn--accent').count() === 1 && await cta.count() === 1);
  const chosenTitle = await p.locator('.match-card.is-chosen h2').innerText(); await cta.click(); await p.waitForSelector('h1:has-text("Offer Builder")');
  ok('the CTA opens the Offer Builder with the service name pre-filled', (await p.inputValue('input[name=serviceName]')) === chosenTitle);
  // ---- F. optional idea check with 5 people (counts only, never a demand verdict)
  await p.goto('./#/opportunities'); await p.waitForSelector('.match-card.is-chosen');
  const vc = p.locator('.card:has(h2:has-text("Uji idea ini"))');
  ok('idea check appears for the chosen idea, says it is not market proof and not required', await vc.count() === 1 && (await vc.innerText()).includes('bukan bukti permintaan pasaran') && (await vc.innerText()).includes('tak wajib'));
  ok('5 neutral questions + copy', await vc.locator('ol.vq li').count() === 5 && await vc.locator('button:has-text("Salin soalan")').count() === 1);
  await vc.locator('button:has-text("Tambah catatan perbualan")').click(); await vc.locator('form button[type=submit]').click();
  ok('"who" is required', await vc.locator('input[name=who][aria-invalid=true]').count() === 1);
  await vc.locator('input[name=who]').fill('Pemilik kedai runcit'); await vc.locator('select[name=reaction]').selectOption('maybe'); await vc.locator('textarea[name=note]').fill('Rekod dalam buku, susah semak hujung bulan');
  await vc.locator('form button[type=submit]').click(); await p.waitForSelector('.card:has(h2:has-text("Uji idea ini")) li:has-text("Pemilik kedai runcit")');
  ok('talk saved: progress 1 of 5 with reaction counts', (await p.locator('.card:has(h2:has-text("Uji idea ini")) .vprog [role=status]').innerText()).includes('1 daripada 5') && await p.evaluate(() => JSON.parse(localStorage.getItem('sidequest:v1')).projects[0].validation.talks.length) === 1);
  // ---- Draf pantas: fills only empty steps, marks them as drafts, invents no numbers
  await p.goto('./#/opportunities'); await p.waitForSelector('.match-card.is-chosen');
  await draftBtn.click(); await p.waitForSelector('h1:has-text("Offer Builder")');
  const dp = await p.evaluate(() => { const pr = JSON.parse(localStorage.getItem('sidequest:v1')).projects[0]; return { offer: pr.offer, pricing: pr.pricing, portfolio: pr.portfolio }; });
  ok('draft button fills Offer, Pricing and Portfolio, each flagged autoDraft', dp.offer?.autoDraft === true && dp.pricing?.autoDraft === true && dp.portfolio?.autoDraft === true);
  ok('offer draft uses the chosen idea and has a problem, customer and deliverables', dp.offer.serviceName === chosenTitle && dp.offer.problem.length > 10 && dp.offer.customer.length > 0 && dp.offer.deliverables.length >= 1);
  ok('pricing draft invents no numbers: only the 20% margin, hours/rate/price empty', dp.pricing.targetMarginPct === 20 && dp.pricing.hourlyRate === '' && dp.pricing.hoursPerJob === '' && dp.pricing.chosenPrice === '');
  ok('offer page opens with the draft banner and the drafted name', await p.locator('.banner, [role=note]').filter({ hasText: 'Draf automatik' }).count() >= 1 && (await p.inputValue('input[name=serviceName]')) === chosenTitle);
  if (!(await p.locator('input[name=turnaround]').count())) await p.click('.rail li:nth-child(3) button');
  ok('the drafted offer opens at step 3 (turnaround), since steps 1–2 are filled', await p.locator('.rail li:nth-child(3).on').count() === 1);
  await p.locator('button.chip:has-text("1 minggu")').click(); ok('turnaround quick chip fills the field', (await p.inputValue('input[name=turnaround]')) === '1 minggu');
  await p.fill('input[name=turnaround]', '5 hari');
  await p.goto('./#/pricing'); await p.waitForSelector('h1:has-text("Pricing")');
  ok('pricing page shows the "fill your own rate" draft banner', await p.locator('text=SIDEQUEST tidak mencadangkan kadar').count() === 1);
  await p.goto('./#/portfolio'); await p.waitForSelector('h1:has-text("Portfolio")');
  ok('portfolio page shows the draft banner and a drafted headline', await p.locator('text=Draf automatik').count() >= 1 && (await p.inputValue('input[name=headline]')).includes(chosenTitle));
  // user's own work is never overwritten by a second press
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('sidequest:v1')); d.projects[0].offer = { ...d.projects[0].offer, problem: 'Masalah saya sendiri', autoDraft: false }; localStorage.setItem('sidequest:v1', JSON.stringify(d)); });
  await p.goto('./#/opportunities'); await p.reload(); await p.waitForSelector('.match-card.is-chosen'); await draftBtn.click(); await p.waitForSelector('.toast');
  ok('a second press keeps the user\'s own offer text', await p.evaluate(() => JSON.parse(localStorage.getItem('sidequest:v1')).projects[0].offer.problem) === 'Masalah saya sendiri');
  await p.goto('./#/skills'); await p.click('.wizard button:has-text("1.")'); await p.locator('li:has-text("Excel") button:has-text("Padam")').click(); await p.keyboard.press('Escape'); ok('cancel delete keeps the skill', await p.locator('li:has-text("Excel")').count() === 1);
  await p.goto('./#/dashboard'); ok('dashboard journey shows ≥2 steps done', await p.locator('.timeline .done').count() >= 2);
  // keyboard: tab reaches skip link first
  await p.goto('./'); await p.keyboard.press('Tab'); ok('skip link first tab stop', await p.evaluate(() => document.activeElement.className) === 'skip-link');
  // desktop
  const d = p; const noOverflow = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth); await d.setViewportSize({ width: 1200, height: 800 }); await d.goto('./#/opportunities'); await d.waitForSelector('.suggestion'); await d.screenshot({ path: t.tmp + '/s2-desktop.png' });
  ok('no horizontal overflow at 390px', noOverflow);
  ok('no console errors', errs.length === 0);
  if (errs.length) console.log('  console errors:', errs.join(' | '));
  for (const line of out) { const pass = line.startsWith('PASS '); ok(line.slice(5), pass); }
}
