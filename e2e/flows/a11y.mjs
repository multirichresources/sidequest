// Accessibility & layout: axe-core (WCAG 2.0/2.1/2.2 A+AA + best practices), keyboard, focus, targets, reflow.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { RICH, LONG, PAGES } from '../seed.mjs';

export default async function (t) {
  const { ok } = t;
  const axeSrc = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
  const seed = (ctx) => ctx.addInitScript((s) => { if (!localStorage.getItem('sidequest:v1')) localStorage.setItem('sidequest:v1', JSON.stringify(s)); }, RICH);
  const axe = (p) => p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map((v) => `${v.id}[${v.impact}] ${v.nodes[0].html.slice(0, 80)}`));

  // --- canary: prove the checker can fail ---
  {
    const ctx = await t.browser.newContext(); const p = await ctx.newPage(); await p.goto(t.base + 'dashboard'); await p.waitForSelector('h1'); await p.addScriptTag({ content: axeSrc });
    await p.evaluate(() => document.querySelector('main').insertAdjacentHTML('beforeend', '<img src="x.png"><p style="color:#ccc;background:#fff">Ini ialah teks ujian dengan kontras rendah yang sengaja salah.</p>'));
    const v = await axe(p); ok('axe canary detects missing alt + low contrast (harness works)', v.some((x) => x.startsWith('image-alt')) && v.some((x) => x.startsWith('color-contrast')));
    await ctx.close();
  }

  // --- axe on every page, 3 viewports ---
  for (const width of [320, 390, 1200]) {
    const ctx = await t.browser.newContext({ viewport: { width, height: 800 } }); await seed(ctx); const p = await ctx.newPage();
    const bad = []; const overflow = []; const titles = new Set();
    for (const r of PAGES) {
      await p.goto(t.base + r); await p.waitForSelector('h1'); await p.addScriptTag({ content: axeSrc });
      const v = await axe(p); if (v.length) bad.push(`${r}: ${v.join('; ')}`);
      if (!(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))) overflow.push(r);
      titles.add(await p.title());
      const h1s = await p.locator('h1').count(); const mains = await p.locator('main').count();
      if (h1s !== 1 || mains !== 1) bad.push(`${r}: h1=${h1s} main=${mains}`);
    }
    ok(`axe: 0 violations on all ${PAGES.length} pages @${width}px${bad.length ? ' — ' + bad.join(' | ') : ''}`, bad.length === 0);
    ok(`no horizontal overflow on any page @${width}px (reflow)${overflow.length ? ' — ' + overflow : ''}`, overflow.length === 0);
    if (width === 390) ok('each page has a distinct document title', titles.size === PAGES.length);
    await ctx.close();
  }

  // --- keyboard & focus ---
  {
    const ctx = await t.browser.newContext({ viewport: { width: 1200, height: 800 } }); await seed(ctx); const p = await ctx.newPage();
    await p.goto(t.base + 'dashboard'); await p.waitForSelector('h1');
    await p.keyboard.press('Tab'); ok('first Tab stop is the skip link', await p.evaluate(() => document.activeElement.className) === 'skip-link');
    await p.keyboard.press('Enter'); ok('skip link moves focus to <main>', await p.evaluate(() => document.activeElement.id) === 'main');
    // nav is operable by keyboard and moves focus to new page content
    // focus + Enter on the live element (avoids a race with a re-render)
    await p.locator('.sidebar a[href="#/pricing"]').press('Enter'); await p.waitForSelector('h1:has-text("Pricing Calculator")');
    ok('keyboard navigation changes page and focuses main', await p.evaluate(() => document.activeElement.id) === 'main' && (await p.title()).startsWith('Pricing'));
    ok('current page is exposed with aria-current', await (await p.locator('.sidebar a[aria-current="page"]').innerText()).startsWith('Pricing'));
    // every focusable control shows a visible focus indicator
    await p.goto(t.base + 'tracker'); await p.waitForSelector('h1');
    const noRing = await p.evaluate(async () => {
      const els = [...document.querySelectorAll('a[href],button,input,select,textarea,summary')].filter((e) => e.offsetParent !== null && !e.disabled); const miss = [];
      for (const e of els) { e.focus({ focusVisible: true }); const cs = getComputedStyle(e); if (!(parseFloat(cs.outlineWidth) >= 2 && cs.outlineStyle !== 'none')) miss.push(e.tagName + '.' + e.className); }
      return miss;
    });
    ok(`all focusable controls have a ≥2px focus outline${noRing.length ? ' — ' + noRing.slice(0, 3) : ''}`, noRing.length === 0);
    // dialog: focus trap, Esc, focus return
    await p.locator('li:has-text("Ali") button:has-text("Padam")').focus(); await p.keyboard.press('Enter'); await p.waitForSelector('.modal');
    ok('dialog is an alertdialog with accessible name', await p.locator('.modal[role=alertdialog][aria-labelledby]').count() === 1);
    for (let i = 0; i < 5; i++) await p.keyboard.press('Tab');
    ok('Tab stays trapped inside the dialog', await p.evaluate(() => !!document.activeElement.closest('.modal')));
    await p.keyboard.press('Escape'); await p.waitForSelector('.modal', { state: 'detached' });
    ok('Esc closes dialog and returns focus to the trigger', await p.evaluate(() => document.activeElement.textContent) === 'Padam');
    // form errors are announced and tied to the field
    await p.goto(t.base + 'pricing'); await p.waitForSelector('h1'); await p.fill('input[name=hoursPerJob]', ''); await p.click('button:has-text("Simpan nombor")');
    ok('invalid field has aria-invalid, an alert message and receives focus', await p.evaluate(() => { const a = document.activeElement; return a.getAttribute('aria-invalid') === 'true' && !!document.getElementById(a.getAttribute('aria-describedby'))?.getAttribute('role'); }));
    await ctx.close();
  }

  // --- touch target size (44px) on a phone ---
  {
    const ctx = await t.browser.newContext({ viewport: { width: 390, height: 844 } }); await seed(ctx); const p = await ctx.newPage(); const small = [];
    for (const r of PAGES) {
      await p.goto(t.base + r); await p.waitForSelector('h1');
      small.push(...await p.evaluate((route) => [...document.querySelectorAll('button,.nav a,input:not([type=checkbox]):not([type=file]),select,textarea')].filter((e) => e.offsetParent !== null && !e.closest('.sr-only')).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => `${route}:${e.tagName}.${e.className || e.name}`), r));
    }
    ok(`buttons, nav links and fields are ≥44px tall${small.length ? ' — ' + [...new Set(small)].slice(0, 5) : ''}`, small.length === 0);
    await ctx.close();
  }

  // --- zoom: 200% text size still usable (no clipped horizontal scroll) ---
  {
    const ctx = await t.browser.newContext({ viewport: { width: 390, height: 844 } }); await seed(ctx); const p = await ctx.newPage(); let bad = 0;
    for (const r of ['dashboard', 'pricing', 'tracker']) { await p.goto(t.base + r); await p.waitForSelector('h1'); await p.addStyleTag({ content: 'html{font-size:200% !important}' }); if (!(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))) bad++; }
    ok('200% text size does not cause horizontal scrolling', bad === 0);
    await ctx.close();
  }

  // --- long unbroken user text (URLs, names) must not break the layout ---
  {
    const ctx = await t.browser.newContext({ viewport: { width: 320, height: 700 } });
    await ctx.addInitScript((s) => { if (!localStorage.getItem('sidequest:v1')) localStorage.setItem('sidequest:v1', JSON.stringify(s)); }, LONG); const p = await ctx.newPage(); const over = [];
    for (const r of PAGES) { await p.goto(t.base + r); await p.waitForSelector('h1'); if (!(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))) over.push(r); }
    ok(`unbroken 70-char user text wraps on every page @320px${over.length ? ' — overflow on ' + over : ''}`, over.length === 0);
    await ctx.close();
  }
}
