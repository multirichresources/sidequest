// Failure modes: blocked storage, full storage, malformed data, other tabs, oversized import.
import { RICH, PAGES } from '../seed.mjs';

export default async function (t) {
  const { ok } = t;
  const watch = (p, errs) => { p.on('pageerror', (e) => errs.push(String(e).slice(0, 120))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 120))); };

  // 1. localStorage throws on access (privacy mode / sandboxed iframe)
  { const ctx = await t.browser.newContext(); const p = await ctx.newPage(); const errs = []; watch(p, errs);
    await p.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('denied', 'SecurityError'); } }));
    await p.goto(t.base + 'dashboard'); await p.waitForSelector('h1');
    ok('blocked storage: app still renders', await p.locator('h1').count() === 1);
    ok('blocked storage: user is warned data is not persistent', await p.locator('.banner--error:has-text("tak tersedia")').count() === 1);
    await p.fill('input[name=name]', 'Aisyah'); await p.click('button:has-text("Cipta profil")'); await p.waitForSelector('h1:has-text("Skill Scanner")');
    ok('blocked storage: app is usable in-session', true);
    await p.goto(t.base + 'data'); await p.waitForSelector('h1'); ok('blocked storage: Data page also warns', await p.locator('.banner--error:has-text("tak tersedia")').count() === 1);
    ok('blocked storage: no uncaught errors', errs.length === 0); await ctx.close(); }

  // 2. storage full: setItem throws after load
  { const ctx = await t.browser.newContext(); const p = await ctx.newPage(); const errs = []; watch(p, errs);
    await p.goto(t.base + 'dashboard'); await p.waitForSelector('h1');
    await p.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
    await p.fill('input[name=name]', 'Aisyah'); await p.click('button:has-text("Cipta profil")'); await p.waitForSelector('.toast--error');
    ok('full storage: honest error toast instead of success', (await p.locator('.toast--error').first().innerText()).includes('Tak dapat simpan') && await p.locator('.toast--success').count() === 0);
    ok('full storage: no uncaught errors', errs.filter((e) => !e.includes('Failed to load resource')).length === 0);
    await p.evaluate(() => { Storage.prototype.setItem = Storage.prototype.setItem; }); await ctx.close(); }

  // 3. structurally valid but malformed module payloads
  { const bad = { schemaVersion: 1, activeProfileId: 'pf', activeProjectId: 'pj', profiles: [{ id: 'pf', name: 'A' }], projects: [{ id: 'pj', profileId: 'pf', name: 'P', notes: 5, skills: { skills: 'oops', hoursPerWeek: 'abc' }, opportunities: { suggestions: [{ id: 1 }, { id: 'o', title: 'T', reasons: 'x' }] }, offer: 5, pricing: { expenses: 'x' }, portfolio: { skillIds: 'x', realWork: 'x' }, outreach: { templates: 'x' }, leads: [{ id: 'l', name: 'A', status: 'weird' }, null, 7] }] };
    const ctx = await t.browser.newContext(); await ctx.addInitScript((s) => { if (!localStorage.getItem('sidequest:v1')) localStorage.setItem('sidequest:v1', JSON.stringify(s)); }, bad); const p = await ctx.newPage(); const errs = []; watch(p, errs);
    let blank = 0; for (const r of PAGES) { await p.goto(t.base + r); await p.waitForSelector('main'); if (!(await p.locator('h1').count())) blank++; }
    ok('malformed payloads: every page renders (none blank)', blank === 0);
    ok('malformed payloads: no uncaught errors', errs.length === 0);
    await p.goto(t.base + 'dashboard'); ok('malformed payloads: user is told items were ignored', await p.locator('.banner:has-text("tak sah dan diabaikan")').count() === 1);
    await ctx.close(); }

  // 4. second tab changes data → first tab reloads instead of overwriting it later
  { const ctx = await t.browser.newContext(); await ctx.addInitScript((s) => { if (!localStorage.getItem('sidequest:v1')) localStorage.setItem('sidequest:v1', JSON.stringify(s)); }, RICH);
    const a = await ctx.newPage(); await a.goto(t.base + 'dashboard'); await a.waitForSelector('h1');
    const b = await ctx.newPage(); await b.goto(t.base + 'dashboard'); await b.waitForSelector('h1'); await b.click('summary:has-text("Profil & projek")'); await b.click('summary:has-text("Tambah projek")'); await b.fill('details.add input[name=name]', 'Dari tab B'); await b.click('details.add button[type=submit]'); await b.waitForSelector('text=Projek: Dari tab B');
    await a.waitForSelector('text=Projek: Dari tab B', { timeout: 5000 }); ok('other tab: change appears here without reload', true);
    ok('other tab: user is told why the view refreshed', await a.locator('.toast:has-text("tab lain")').count() >= 1);
    await ctx.close(); }

  // 5. oversized import is refused before reading it
  { const ctx = await t.browser.newContext(); const p = await ctx.newPage(); await p.goto(t.base + 'data'); await p.waitForSelector('h1');
    await p.setInputFiles('#import_file', { name: 'big.json', mimeType: 'application/json', buffer: Buffer.alloc(6 * 1024 * 1024, 32) });
    await p.click('button:has-text("Import backup") >> nth=-1'); await p.waitForSelector('.toast--error');
    ok('oversized import file is rejected', (await p.locator('.toast--error').first().innerText()).includes('terlalu besar'));
    await p.click('button:has-text("Import backup") >> nth=-1'); await ctx.close(); }

  // 6. unknown route and empty app
  { const ctx = await t.browser.newContext(); const p = await ctx.newPage(); await p.goto(t.base + 'tidak-wujud'); await p.waitForSelector('h1');
    ok('unknown route falls back to the dashboard', (await p.title()).startsWith('Dashboard'));
    for (const r of PAGES.filter((x) => x !== 'dashboard' && x !== 'data')) { await p.goto(t.base + r); await p.waitForSelector('h1'); }
    ok('module pages without a project show a helpful empty state (no crash)', await p.locator('text=Pilih atau cipta projek').count() === 1);
    await ctx.close(); }
}
