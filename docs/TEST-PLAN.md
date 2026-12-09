# Test plan
Automated (Vitest + jsdom, `npm test`): validation, storage (round-trip, corruption, quota failure, newer schema), backup export/import, store CRUD & pointer integrity, reset.
Sprint 2+: matching engine (explainability, three results, edits); Sprint 3: pricing formulas (edge cases, zero/negative inputs).
Manual/browser (Playwright smoke, Sprint 1): empty state, validation error, create+persist across reload, routing, delete confirm/cancel, mobile/desktop nav layout, zero console errors.
Sprint 5: keyboard-only pass, contrast check, 320px width, screen-reader labels.
