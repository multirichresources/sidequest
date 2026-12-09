# Technical spec
- Vite + vanilla JS (ES modules), CSS split into variables/layout/components. Hash router (`#/dashboard`) — no server rewrites needed on Pages.
- Layers: `components` (DOM helpers; text via `textContent`, no `innerHTML`), `modules` (screens), `core` (state/storage/validation/export/router), `engines` (pure functions), `data` (catalogues).
- `createStore(storage)` is dependency-injected for testing; every mutation validates, persists, notifies subscribers and returns `{ok, errors|saveError}`.
- Storage: single JSON snapshot at `sidequest:v1`, `schemaVersion` with migration hook. Corrupt data → app starts empty, shows an error banner, raw data is kept in memory (not overwritten until the user acts).
- Accessibility: skip link, landmarks, labelled fields, `aria-invalid`/alert errors, focus-visible, alertdialog with focus trap + Esc, 44px targets, reduced-motion.
- Responsive: bottom tab bar < 48rem, sidebar ≥ 48rem.
