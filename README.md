# SIDEQUEST

**Daripada Kemahiran Sedia Ada kepada Pelanggan Pertama Anda** (*From Existing Skills to Your First Paying Customer*).

A mobile-first, local-only web toolkit that helps salaried workers turn skills they already have into a defined service offer and run a structured first-customer outreach test. Initial market: Malaysia. UI language: Bahasa Melayu with the everyday English terms Malaysians use (Dashboard, Skill Scanner, Lead, Backup…).

SIDEQUEST is a **workflow**. It does not promise customers, sales or any income, it invents no market demand or prices, and every estimate shows its formula and depends on the user's own inputs.

> Status: all nine MVP modules implemented and redesigned (dark/premium, approved logo) and **live** at https://multirichresources.github.io/sidequest/ — deployed by the owner. See `docs/HANDOFF.md` and `docs/DESIGN.md`. Specification and decisions: Issue #1 and Issue #17.

## Modules
Dashboard (profiles & projects) · Skill Scanner · Opportunity Matcher (rules-based, explainable) · Offer Builder · Pricing Calculator · Portfolio Builder (printable HTML / text) · Client Finder (ethical guidance, editable templates, copy-paste AI prompts) · Client Tracker (7 statuses) · Data (export / import / reset).

## Setup
Requires Node.js 20+ (`.nvmrc` pins 22).
```bash
npm install
npm run dev       # http://localhost:5173
npm test          # unit/integration tests (Vitest + jsdom)
npm run build     # production build → dist/
npm run preview   # serve dist/ locally
npm run verify    # npm test && npm run build
npm run e2e       # build + browser tests (see below)
```

### Browser tests (`npm run e2e`)
Real-browser checks: user flows for every module, axe-core accessibility (WCAG 2.x A/AA + best practices) on all pages at 320/390/1200px, keyboard/focus/dialog behaviour, touch targets, 200% text, long-text wrapping, failure modes (blocked/full storage, malformed data, second tab, oversized import) and a GitHub-Pages-style `/sidequest/` sub-path run.
Playwright is intentionally **not** in `package.json` (large browser download). Provide it once:
```bash
npm i -D playwright && npx playwright install chromium   # or make a global install visible via NODE_PATH
npm run e2e                 # all flows
node e2e/run.mjs a11y       # one flow (after `npm run build`)
```

## Data & privacy
All data stays in the browser (`localStorage`, key `sidequest:v1`). No backend, accounts, analytics, tracking or API keys. SIDEQUEST never sends messages, scrapes anything or calls an AI service; outreach templates and AI prompts are copy-paste only.
- Clearing browser data deletes everything → use **Data → Export backup (JSON)** regularly. A reminder shows the last backup date.
- Import validates and repairs the file, shows what it contains and replaces current data only after confirmation. Reset requires typing `PADAM`.
- If storage is blocked (private mode), the app runs in memory and warns that data will be lost. If saved data is unreadable it is never overwritten on load and the raw text can be downloaded.

## Deploying to GitHub Pages
Manual and owner-approved only — see **`docs/DEPLOYMENT.md`** (one-time Pages setup, run the workflow, smoke-check, roll back). The build uses relative asset paths and hash routing, so it works at `https://<owner>.github.io/sidequest/`.

## Structure
```
src/core/        router, state (store), storage, validation, sanitize, export/import, id
src/modules/     one UI module per screen (dashboard, skill-scanner, opportunity-matcher, offer-builder,
                 pricing, portfolio, client-finder, client-tracker, data)
src/engines/     pure domain logic: matching, pricing, offer, portfolio export, leads, prompt
src/data/        skill categories, service catalogue (no prices/demand), outreach guidance & templates
src/i18n/        Malay texts (add en.js to support English)
src/components/  dom helper, icons, logo, navigation (tabs/stepper/sidebar), modal, forms, cards/accordion, notifications
src/styles/      variables, layout, components
tests/           Vitest unit/integration tests      e2e/   Playwright browser suite
docs/            PRD, TECHNICAL-SPEC, DATA-MODEL, DESIGN, TEST-PLAN, DEVELOPMENT-ROADMAP, DEPLOYMENT, HANDOFF
```
UI modules never touch `localStorage`; only `core/storage.js` does. User text is always inserted with `textContent` (no `innerHTML`), and exports HTML-escape everything.

## Contributing notes
- Visual/UX rules and tokens: `docs/DESIGN.md`.
- Product rules live in Issue #1. Keep the catalogue free of prices/demand claims (a test enforces it).
- Colour changes must keep the contrast tests (`tests/contrast.test.js`) and the e2e axe checks green.
- Schema changes: bump `schemaVersion` and add a migration in `src/core/storage.js`.
