// New shell: bottom tabs + journey stepper (mobile), sidebar (desktop), dashboard hero/CTA, natural terminology.
import { RICH, PAGES } from '../seed.mjs';

const MODULE_NAMES = { skills: 'Skill Scanner', opportunities: 'Opportunity Matcher', offer: 'Offer Builder', pricing: 'Pricing Calculator', portfolio: 'Portfolio Builder', finder: 'Client Finder', tracker: 'Client Tracker', data: 'Data', dashboard: 'Dashboard' };
const OLD_TERMS = /Penjejak|Papan Pemuka|Pemadan|Pencari Pelanggan|Pengimbas|Pembina |Kalkulator|Sunting|Sandaran|Eksport|Dimulakan|Rundingan|Prospek Baharu/;

export default async function (t) {
  const { ok } = t;
  // ---- mobile, fresh user: welcome → profile → project via hero CTA → next-step CTA ----
  { const ctx = await t.browser.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    await p.goto(t.base + 'dashboard'); await p.waitForSelector('h1');
    ok('brand logo is decorative and the brand link has an accessible name', await p.locator('.topbar .brand svg[aria-hidden="true"]').count() === 1 && (await p.locator('.topbar .brand').getAttribute('aria-label')).includes('SIDEQUEST') && (await p.locator('.topbar .brand__quest').innerText()) === 'QUEST');
    ok('bottom bar has 4 tabs (≤5) and no stepper on the dashboard', await p.locator('.tabs a').count() === 4 && await p.locator('.steps').count() === 0);
    ok('welcome asks for one thing only (a name)', await p.locator('main input:visible, main select:visible, main textarea:visible').count() === 1);
    await p.fill('input[name=name]', 'Aisyah'); await p.click('button:has-text("Cipta profil")'); await p.waitForSelector('h1:has-text("Skill Scanner")');
    ok('one form → first project created automatically and the user lands on the Skill Scanner', p.url().endsWith('#/skills') && await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('sidequest:v1')); return d.projects.length === 1 && d.projects[0].name === 'Sidequest pertama saya' && d.activeProjectId === d.projects[0].id; }));
    await p.goto(t.base + 'dashboard'); await p.waitForSelector('h1:has-text("Hai, Aisyah")');
    ok('dashboard shows the auto project; it can still be renamed', await p.locator('text=Projek: Sidequest pertama saya').count() === 1);
    await p.click('summary:has-text("Profil & projek")'); await p.locator('.list__item:has-text("Sidequest pertama saya") button:has-text("Edit")').click(); await p.locator(':focus').fill('Servis Excel'); await p.click('button:has-text("Simpan perubahan")'); await p.waitForSelector('text=Projek: Servis Excel');
    ok('renaming the auto project works', true);
    // an older profile with no project: one button starts, nothing is created silently on load
    { const c2 = await t.browser.newContext(); await c2.addInitScript(() => { if (!localStorage.getItem('sidequest:v1')) localStorage.setItem('sidequest:v1', JSON.stringify({ schemaVersion: 1, activeProfileId: 'f1', activeProjectId: null, profiles: [{ id: 'f1', name: 'Lama', createdAt: 'x', updatedAt: 'x' }], projects: [] })); });
      const q = await c2.newPage(); await q.goto(t.base + 'dashboard'); await q.waitForSelector('h1:has-text("Hai, Lama")');
      ok('old profile without a project: nothing auto-created on load; "Mula sekarang" shown', await q.evaluate(() => JSON.parse(localStorage.getItem('sidequest:v1')).projects.length) === 0 && await q.locator('.next button:has-text("Mula sekarang")').count() === 1);
      await q.click('.next button:has-text("Mula sekarang")'); await q.waitForSelector('text=Projek: Sidequest pertama saya'); ok('"Mula sekarang" creates the project in one tap', true); await c2.close(); }
    ok('progress ring shows 0 of 7 steps and exposes a progressbar', (await p.locator('[role=progressbar]').getAttribute('aria-valuenow')) === '0' && await p.locator('[role=progressbar]').getAttribute('aria-valuemax') === '7');
    await p.click('.next a:has-text("Sambung: Skills")'); await p.waitForSelector('h1:has-text("Skill Scanner")');
    ok('next-step CTA opens the first incomplete step', p.url().endsWith('#/skills'));
    ok('journey stepper shows 7 steps with the current one marked', await p.locator('.steps li').count() === 7 && (await p.locator('.steps a[aria-current="step"]').innerText()).includes('Skills'));
    await p.click('.steps a[href="#/pricing"]'); await p.waitForSelector('h1:has-text("Pricing Calculator")');
    ok('stepper link navigates and Plan tab stays active', await p.locator('.tabs a[aria-current="page"]').innerText() === 'Plan');
    await p.click('.tabs a:has-text("Clients")'); await p.waitForSelector('h1:has-text("Client Finder")');
    ok('Clients tab opens Finder; stepper keeps all 7 steps', p.url().endsWith('#/finder') && await p.locator('.steps li').count() === 7);
    await p.click('.tabs a:has-text("Data")'); await p.waitForSelector('h1:has-text("Data")');
    ok('no stepper on the Data page', await p.locator('.steps').count() === 0);
    ok('no uncaught errors', errs.length === 0); await ctx.close(); }

  // ---- desktop: sidebar replaces tabs/stepper ----
  { const ctx = await t.browser.newContext({ viewport: { width: 1200, height: 800 } }); await ctx.addInitScript((s) => { if (!localStorage.getItem('sidequest:v1')) localStorage.setItem('sidequest:v1', JSON.stringify(s)); }, RICH); const p = await ctx.newPage();
    await p.goto(t.base + 'pricing'); await p.waitForSelector('h1');
    ok('desktop: sidebar visible with 9 links; tabs and stepper hidden', await p.locator('.sidebar li a').count() === 9 && !(await p.locator('.tabs').isVisible()) && !(await p.locator('.steps').isVisible()));
    ok('desktop: sidebar names are the English module names', JSON.stringify(await p.locator('.sidebar li a > span:first-of-type').allInnerTexts()) === JSON.stringify(['Dashboard', 'Skills', 'Ideas', 'Offer', 'Pricing', 'Portfolio', 'Finder', 'Tracker', 'Data']));
    ok('desktop: done steps are ticked for assistive tech too', await p.locator('.sidebar a:has-text("Skills") .sr-only').count() === 1);
    await ctx.close(); }

  // ---- terminology: every page uses the natural terms and none of the old awkward ones ----
  { const ctx = await t.browser.newContext({ viewport: { width: 1200, height: 900 } }); await ctx.addInitScript((s) => { if (!localStorage.getItem('sidequest:v1')) localStorage.setItem('sidequest:v1', JSON.stringify(s)); }, RICH); const p = await ctx.newPage();
    const wrongH1 = []; const oldTerms = [];
    for (const r of PAGES) { await p.goto(t.base + r); await p.waitForSelector('h1'); const h1 = r === 'dashboard' ? null : await p.locator('h1').innerText(); if (h1 && h1 !== MODULE_NAMES[r]) wrongH1.push(`${r}:${h1}`);
      const txt = await p.evaluate(() => document.body.textContent); const m = txt.match(OLD_TERMS); if (m) oldTerms.push(`${r}:${m[0]}`); }
    ok(`page headings use the spec module names${wrongH1.length ? ' — ' + wrongH1 : ''}`, wrongH1.length === 0);
    ok(`no old awkward terms appear on any page${oldTerms.length ? ' — ' + oldTerms : ''}`, oldTerms.length === 0);
    await ctx.close(); }

  // ---- all skills in ONE category (owner's real case): the summary still gets a radar, by individual skill ----
  { const one = JSON.parse(JSON.stringify(RICH)); const sk = (id, name, p) => ({ id, name, categoryId: 'digital', customCategory: '', proficiency: p, experienceYears: 1, evidenceStatus: 'self-reported', evidenceNote: '', rated: true });
    one.projects[0].skills = { skills: [sk('a', 'Social media', 5), sk('b', 'Content writing', 4), sk('c', 'Online marketing', 4)], equipment: ['laptop'], hoursPerWeek: 10, workMode: 'online', startingCapital: 500 };
    const ctx = await t.browser.newContext({ viewport: { width: 1200, height: 900 } }); await ctx.addInitScript((s) => { if (!localStorage.getItem('sidequest:v1')) localStorage.setItem('sidequest:v1', JSON.stringify(s)); }, one); const p = await ctx.newPage();
    await p.goto(t.base + 'skills'); await p.waitForSelector('svg.radar');
    ok('single-category skills: summary shows a radar by skill with an accessible label', await p.locator('svg.radar[aria-label*="setiap skill"]').count() === 1);
    ok('single-category skills: the note explains why and per-skill bars list every skill', (await p.locator('main').innerText()).includes('1 kategori sahaja') && await p.locator('.card:has(h2:has-text("Profil skill anda")) .bars').first().locator('li').count() === 3);
    await p.goto(t.base + 'dashboard'); await p.waitForSelector('h1'); ok('dashboard skill panel shows the per-skill radar too', await p.locator('.panel svg.radar[aria-label*="setiap skill"]').count() === 1);
    await ctx.close(); }
}
