# Handoff — SIDEQUEST MVP (for owner review)

Status: all nine MVP modules implemented and tested. First deploy done by the owner; **Sprint 6 is a redesign prototype awaiting owner approval (see docs/DESIGN.md; the earlier teal/orange design in PR #18 was superseded by owner/Konah feedback)** after owner feedback on the live site. Further deploys need owner approval.

## Acceptance criteria (Issue #1) — evidence
| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | Working Vite project, documented local setup + production build | Done | README, `npm run build`, CI workflow |
| 2 | Responsive navigation + dashboard (mobile & desktop) | Done | e2e a11y flow: 0 axe violations and no horizontal overflow on all pages at 320/390/1200px |
| 3 | Create/edit/delete profiles and projects safely | Done | Confirm dialogs, store tests, honest error when saving fails |
| 4 | Skill Scanner: all categories + custom categories/skills | Done | 9 categories incl. custom; validation tests |
| 5 | Matcher: three explainable suggestions + manual edits | Done, per owner decision | ≤3 ranked results with reasons/assumptions; **fewer than 3 (or "insufficient data") rather than weak padding**; edit/choose/custom idea |
| 6 | Offer Builder saves a complete editable offer | Done | e2e service flow, validation tests |
| 7 | Pricing correct, transparent, tested | Done | Integer-sen engine, formulas shown step by step, worked examples in tests |
| 8 | Portfolio distinguishes sample from verified client work | Done | Samples always labelled "CONTOH ILUSTRASI"; real work needs consent and is labelled self-reported (the app never claims verification) |
| 9 | Client Finder: editable guidance + templates, no scraping/sending | Done | Tests reject scraping/bulk/urgency wording; copy-paste only |
| 10 | Tracker supports all 7 statuses and persists | Done | Engine + e2e tests |
| 11 | Data survives refresh; export/import backup | Done | Round-trip, reload and sanitising tests |
| 12 | Reset requires confirmation | Done | Typed confirmation (`PADAM`) |
| 13 | Empty / loading / success / error states | Done; **loading N/A** | Everything is synchronous and local, so there is no loading state to show |
| 14 | Keyboard navigation, labels, readable contrast | Done (automated) | axe-core WCAG 2.x A/AA + best-practice on 9 pages × 3 widths; contrast unit tests; keyboard/focus/dialog/touch-target/200%-text e2e checks. **Not covered:** manual screen-reader testing |
| 15 | Automated tests for matching, pricing, validation, storage | Done | `npm test` |
| 16 | Build completes without errors | Done | `npm run build` |
| 17 | Pages deployment path + instructions documented | Documented; **not deployed** | docs/DEPLOYMENT.md; sub-path build verified locally |
| 18 | No critical/high known defects at handoff | Met | Defects found during QA were fixed (see below); remaining items are listed as limitations |

## Owner feedback after the first deploy (Sprint 6)
The live site looked poor and the Malay felt unnatural (e.g. "Penjejak", "Papan Pemuka"). Response: new design system and logo (docs/DESIGN.md), 4-tab mobile navigation with a journey stepper, a dashboard that shows progress and one next step, decluttered dense pages, and rewritten copy using module names from the spec and everyday English terms. The owner's decision #6 (Malay as the main language) is unchanged; its wording was refined.

## Verification summary
Run `npm test` (unit/integration) and `npm run e2e` (browser; needs Playwright, see README). Final numbers are in the PR / Issue report.

## Defects found and fixed during QA (Sprint 5)
1. Blank page when browser storage is blocked (private mode/sandboxed iframe) → in-memory fallback + visible warning.
2. Valid-looking but malformed saved/imported data crashed individual modules → payloads sanitised on load/import (dropped items counted and reported) + error boundary.
3. Save failure (quota) crashed the Dashboard and deletes reported success → honest error toast.
4. Storage/import error messages leaked English into the Malay UI → error codes translated in the UI.
5. Layout: Pricing table and tags overflowed at 200% text; long unbroken user text could force horizontal scroll → wrapping rules.
6. A second tab could overwrite newer data with stale state → tab refreshes from storage on change.
7. Chips below 44px target → 44px.
8. Earlier sprints: skip link focus, category-only matches, status history on edit, field focus, and similar (see Issue reports).

## Known limitations (none critical/high)
- **Browsers:** tested in Chromium only (headless). Firefox, Safari/iOS and real devices are untested.
- **Screen readers:** not manually tested (NVDA/JAWS/VoiceOver/TalkBack). Automated checks cannot find every problem.
- **Data:** local to one browser/origin; no sync. Clearing browser data deletes it unless a backup was exported. Another tab's change refreshes the view, which discards an unsaved form in the stale tab.
- **Matching:** keyword + rules over a 22-service catalogue; unfamiliar free-text skills may give "no match" (users can add their own idea). Score weights are design choices, not market data.
- **Content:** all Malay copy — especially ethics guidance, the employer-contract reminder and templates — was written by the developer and should be reviewed by the product owner. It is not legal advice.
- **Portfolio:** printable HTML / copy text only; no PDF generator. Real-client entries rely on the user's own consent confirmation.
- **Tooling:** Playwright is not a package dependency (large browser download); the browser suite is run on demand, not in CI.
- **Deploy:** the workflow has not been run on GitHub; Pages must be enabled by the owner.

## Owner decisions still needed
1. Review the Malay copy (see above) and confirm tone.
2. Approve merging the release PR, enabling Pages and running the deploy workflow.
3. Commercial items outside the code: RM49 price, payment/distribution of the one-time product, terms/privacy page, domain.
