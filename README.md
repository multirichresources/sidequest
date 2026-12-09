# SIDEQUEST

**From Existing Skills to Your First Paying Customer.** A mobile-first, local-only web toolkit that helps salaried workers turn existing skills into a defined service offer and run a structured first-customer outreach test (initial market: Malaysia).

SIDEQUEST is a workflow. It does **not** promise customers, sales or any income.

> Status: **Sprint 1 (Foundation)** — shell, navigation, state/storage, profile & project model. Other modules are placeholders. Specification and progress: Issue #1.

## Setup
Requires Node.js 20+.
```bash
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest (jsdom)
npm run build    # outputs dist/
npm run preview  # serve dist/ locally
```

## Data & privacy
All data stays in your browser (`localStorage`, key `sidequest:v1`). No backend, accounts, analytics or API keys. Clearing browser data deletes it — export/import backup arrives in Sprint 4 (core functions already exist in `src/core/export.js`).

## Deploying to GitHub Pages
`vite.config.js` uses `base: './'`, so the build works at any Pages path. Deployment is **manual and requires owner approval**:
1. Repo Settings → Pages → Source: *GitHub Actions*.
2. Actions → *Deploy to GitHub Pages* → *Run workflow* (runs tests, builds, deploys).

## Structure
`src/core` (router, state, storage, validation, export) · `src/modules/*` (UI per module) · `src/engines` (pure domain logic, Sprint 2+) · `src/data` (catalogues, Sprint 2+) · `src/components` · `src/styles` · `tests/` · `docs/`.
UI never touches `localStorage` directly; only `core/storage.js` does.
