# Technical spec
- Vite + vanilla JS (ES modules), CSS split into variables/layout/components. Hash router (`#/dashboard`) — no server rewrites needed on Pages.
- Layers: `components` (DOM helpers; text via `textContent`, no `innerHTML`), `modules` (screens), `core` (state/storage/validation/export/router), `engines` (pure functions), `data` (catalogues).
- `createStore(storage)` is dependency-injected for testing; every mutation validates, persists, notifies subscribers and returns `{ok, errors|saveError}`.
- Storage: single JSON snapshot at `sidequest:v1`, `schemaVersion` with migration hook. Corrupt data → app starts empty, shows an error banner, raw data is kept in memory (not overwritten until the user acts).
- Accessibility: skip link, landmarks, labelled fields, `aria-invalid`/alert errors, focus-visible, alertdialog with focus trap + Esc, 44px targets, reduced-motion.
- Responsive: bottom tab bar < 48rem, sidebar ≥ 48rem.

## Matching engine (Sprint 2)
`src/engines/matching.js` is pure and deterministic. Score (0-100): skills 50, hours 15, work mode 10, equipment 15, capital 10. A service is only suggested if (a) at least one user skill name matches a catalogue keyword (category alone is too weak) and (b) score >= 45. Max 3 results, never padded. If skills, hours/week or work mode are missing it returns `insufficient` and asks for data. Output messages are `{key, params}` (translated in the UI) and every suggestion carries the assumption "market demand unverified". The catalogue (`src/data/service-catalogue.js`) holds service TYPES only; tests fail if prices, rates, income or demand claims appear in it. Capital need is qualitative (`none`/`low`).
Validation functions return codes (i18n keys); `components/errors.js` translates them.

## Pricing engine (Sprint 3)
`src/engines/pricing.js`, integer sen arithmetic. timeValue = hours × rate; expensesPerJob = per-job costs + monthly costs ÷ jobs/month; baseCost = timeValue + expensesPerJob; proposedPrice = baseCost × 100 ÷ (100 − margin%) (margin is a share of price, 0–90); netReturn = price − expensesPerJob; effectiveHourly = net ÷ hours; monthlyNet = net × jobs. Optional user-chosen price overrides the proposal; warnings when price < expenses (cash loss) or < base cost. The UI prints each step with the substituted numbers. RM only; no tax/SST; no market data.
## Offer / Portfolio (Sprint 3)
Offer description is generated from user fields (editable; regeneration asks to confirm). Portfolio export (`src/engines/portfolio.js`) HTML-escapes all user text, labels sample work as illustrative, and shows real-client entries only when the user confirmed client consent (labelled self-reported). Export = downloadable printable HTML + copyable text; no PDF library.
