// Simulates GitHub Pages project hosting: the build is served from /sidequest/ and must work there.
export default async function (t) {
  const { ok } = t;
  const ctx = await t.browser.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage(); const bad = []; const errs = [];
  p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); }); p.on('pageerror', (e) => errs.push(String(e)));
  ok('served under a /sidequest/ sub-path', t.url.endsWith('/sidequest/'));
  await p.goto(t.url); await p.waitForSelector('h1');
  ok('app boots and loads all assets from the sub-path (no 4xx)', (await p.locator('h1').innerText()) === 'Papan Pemuka' && bad.length === 0);
  await p.fill('input[name=name]', 'Aisyah'); await p.click('button:has-text("Cipta profil")'); await p.waitForSelector('text=Profil: Aisyah');
  await p.click('.nav a[href="#/skills"]'); await p.waitForSelector('h1:has-text("Pengimbas Kemahiran")');
  ok('hash routing works under the sub-path', p.url().endsWith('/sidequest/#/skills'));
  await p.goto(t.url + '#/pricing'); await p.reload(); await p.waitForSelector('h1');
  ok('reload on a deep link works (no server rewrite needed)', (await p.locator('h1').innerText()) === 'Kalkulator Harga');
  ok('data persists across reloads on the sub-path', await (async () => { await p.goto(t.url + '#/dashboard'); await p.reload(); await p.waitForSelector('h1'); return (await p.locator('text=Profil: Aisyah').count()) === 1; })());
  ok('no uncaught errors, no failed requests', errs.length === 0 && bad.length === 0);
  await ctx.close();
}
