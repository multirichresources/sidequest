# Test plan
Automated (Vitest + jsdom, `npm test`): validation, storage (round-trip, corruption, quota failure, newer schema), backup export/import, store CRUD & pointer integrity, reset.
Sprint 2+: matching engine (explainability, three results, edits); Sprint 3: pricing formulas (edge cases, zero/negative inputs).
Manual/browser (Playwright smoke, Sprint 1): empty state, validation error, create+persist across reload, routing, delete confirm/cancel, mobile/desktop nav layout, zero console errors.
Sprint 5: keyboard-only pass, contrast check, 320px width, screen-reader labels.

## Sprint 2 additions
Automated: skill/work-profile validation (custom category, evidence note rule, bounds), matching engine (insufficient data, <=3 ranked results, no padding, keyword-required, free-text/custom skills, non-digital skills, proficiency/mode effects, assumptions, determinism), catalogue product-rule checks (no price/demand fields or claims; all categories covered), i18n keys and error mapping.
Browser (Playwright, scripted, not yet in repo): full flow at 390px — empty states, validation, evidence rule, custom category, insufficient data, generate, manual edit, choose, custom idea, regenerate keeps custom ideas, persistence after reload, progress on dashboard, cancel-delete, skip link first tab stop, no horizontal overflow, 0 console errors.

## Sprint 3 additions
Automated: pricing formulas (time-only, per-job + monthly costs, zero margin/rate, float drift, chosen price, loss warnings, single job/month, steps consistency), pricing/expense validation bounds, money formatting, offer validation/generation, portfolio validation, consent rule, sample/real-work labelling, HTML escaping (XSS), no-guarantee footer.
Browser (scripted, 390px): offer prefill/validation/generate/confirm/persist; pricing validation, RM75.00 and RM81.25 worked examples, 9 visible formula steps, loss warning, negative input rejected; portfolio blocked until basics saved, sample brief rule, consent rule, text preview labels, HTML download escaping, progress on dashboard, no horizontal overflow, 0 console errors.
