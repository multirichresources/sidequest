# Deployment (GitHub Pages)

**Nothing is deployed automatically.** `pages.yml` runs only when the owner starts it (`workflow_dispatch`). The CI workflow (`ci.yml`) runs tests and a build on pull requests and never deploys.

## One-time setup (owner)
1. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. (Optional) Settings → Environments → `github-pages` → add yourself as a required reviewer so every deploy needs a click.

## Deploy
1. Merge the release PR to `main` (owner approval).
2. **Actions → Deploy to GitHub Pages → Run workflow** on `main`. It runs `npm ci`, `npm test`, `npm run build` and publishes `dist/`.
3. Site URL: `https://<owner>.github.io/sidequest/` (shown in the workflow summary).
4. Smoke-check on the live URL (≈5 min): create a profile → add a skill → open every nav item → export a backup → reload (data persists) → open `#/pricing` directly.

## Why it works under a sub-path
`vite.config.js` uses `base: './'` (all assets are relative) and the router uses the URL hash (`#/pricing`), so no server rewrites or `404.html` tricks are needed. This is verified automatically: `npm run e2e` serves `dist/` from `/sidequest/` and checks boot, routing, deep-link reload and persistence (`e2e/flows/subpath.mjs`). It has **not** been run on the real GitHub Pages site (that needs owner approval).

## Roll back
Re-run the workflow on an earlier commit/tag (Actions → Run workflow → choose the ref). Users' data is local to their browser and unaffected by deploys. A schema change must ship with a migration in `src/core/storage.js` (`schemaVersion`).

## Limits to know
- The app must be served over http(s); opening `dist/index.html` from disk (`file://`) is blocked by browsers for ES modules.
- Data is per browser **and per origin**: moving to a custom domain starts with empty storage — users must export/import a backup.
- Hosting is static; there is no server, database, analytics or API key.
