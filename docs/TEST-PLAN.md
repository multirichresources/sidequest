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

## Sprint 4 additions
Automated: lead status engine (7 statuses, history, closed/reopen, immutability, overdue, summary, sort), lead/date/outreach validation, templates (placeholder fill, no pressure/guarantee/income wording), channel guidance (no scraping/bulk), prospect types, prompt builder (rules always present, no API wording, empty-project safe), backup export→import round trip, persisted import survives reload, rejection of malformed/foreign/dangling/newer-schema files, normalisation, reset, setModule key allow-list.
Browser (scripted, 390px/320px): templates fill/copy/save/reset/empty-rejected, prompt switch/copy, lead add/validate/overdue/status change/filter/edit history/cancel-delete/persist, export file contents, reset typed confirmation (wrong case blocked, Esc cancels), bad-file rejection, import with counts, restored after reload, corrupt-storage banner and no overwrite, no horizontal overflow, 0 console errors.

## Sprint 5 — QA & hardening
Automated (Vitest): WCAG contrast of every colour pair used (text ≥ 4.5:1, UI ≥ 3:1) computed from the real CSS; payload sanitiser (malformed/hand-edited data repaired, dropped items counted, idempotent on valid data); storage fallback when localStorage is blocked; error codes translated (no English leaks into the Malay UI).
Browser (`npm run e2e`, Chromium): all earlier flows consolidated in the repo; **a11y** — axe-core (WCAG 2.0/2.1/2.2 A+AA + best practices) on 9 pages × 320/390/1200px with a canary proving the checker can fail, one h1 and one main per page, distinct titles, skip link, nav keyboard operation + focus to main, `aria-current`, ≥2px focus outline on every control, dialog role/trap/Esc/focus return, accessible form errors, ≥44px targets, 200% text, long unbroken text; **resilience** — blocked storage, full storage, malformed data, second tab, oversized import, unknown route/empty state; **subpath** — served from `/sidequest/` (Pages-style) incl. deep-link reload and persistence.
Mutation check performed once: temporarily breaking the wrapping CSS, narrow-table rule and muted-text colour made the suite fail (axe contrast, long-text, 200% text, unit contrast tests) and restoring them made it pass again.
Not covered: browsers other than Chromium, real devices, manual screen-reader testing, the real GitHub Pages site.
