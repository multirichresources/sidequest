# Handoff — SIDEQUEST MVP (for owner review)

Status (9 Dec 2026): **all nine MVP modules implemented, redesigned and live** at `https://multirichresources.github.io/sidequest/` (deployed by the owner from `main` @ `44ebd9a`). Design direction, logo and every rollout batch were approved by the owner in Issue #17. Further deploys need owner approval and are run by the owner (the developer's token cannot trigger workflows).

## Acceptance criteria (Issue #1) — evidence
| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | Working Vite project, documented local setup + production build | Done | README, `npm run build`, CI workflow |
| 2 | Responsive navigation + dashboard (mobile & desktop) | Done | 4-tab mobile bar + journey stepper, desktop sidebar; action-led dashboard from real data; 0 axe violations and no horizontal overflow at 320/390/1200px |
| 3 | Create/edit/delete profiles and projects safely | Done | Confirm dialogs, store tests, honest error when saving fails |
| 4 | Skill Scanner: all categories + custom categories/skills | Done | 9 categories incl. custom; validation tests |
| 5 | Matcher: three explainable suggestions + manual edits | Done, per owner decision | ≤3 comparable cards with fit meter and the **score formula shown** (5 parts summing to the score); **fewer than 3 (or "insufficient data") rather than weak padding**; edit/choose/custom idea; CTA into the Offer Builder |
| 6 | Offer Builder saves a complete editable offer | Done | 4-step workspace with live preview; draft saved on every step; complete only when all required fields exist |
| 7 | Pricing correct, transparent, tested | Done | Integer-sen engine, live result, 9 formula steps, cost-composition bar that adds up to the price (tested to the sen) |
| 8 | Portfolio distinguishes sample from verified client work | Done | Samples always labelled "SAMPLE PROJECT — contoh ilustrasi…"; real work needs consent and is labelled self-reported (the app never claims verification); live preview = export |
| 9 | Client Finder: editable guidance + templates, no scraping/sending | Done | Manual prospect records (search/filter, move to Tracker), persisted outreach checklist, templates and copy-paste prompts; tests reject scraping/bulk/urgency wording |
| 10 | Tracker supports all 7 statuses and persists | Done | Pipeline board (7 columns) + list view; engine + e2e tests |
| 11 | Data survives refresh; export/import backup | Done | Round-trip, reload and sanitising tests |
| 12 | Reset requires confirmation | Done | Typed confirmation (`PADAM`) |
| 13 | Empty / loading / success / error states | Done; **loading N/A** | Everything is synchronous and local, so there is no loading state to show |
| 14 | Keyboard navigation, labels, readable contrast | Done (automated) | axe-core WCAG 2.x A/AA + best-practice on 9 pages × 3 widths; contrast unit tests; keyboard/focus/dialog/touch-target/200%-text e2e checks. **Not covered:** manual screen-reader testing |
| 15 | Automated tests for matching, pricing, validation, storage | Done | `npm test` |
| 16 | Build completes without errors | Done | `npm run build` |
| 17 | Pages deployment path + instructions documented | Done; **live** | docs/DEPLOYMENT.md; owner runs the workflow; sub-path build also verified locally |
| 18 | No critical/high known defects at handoff | Met | Defects found during QA were fixed (see below); remaining items are listed as limitations |

## Owner feedback and redesign history
1. First deploy (teal/orange, Sprint 6a): owner found it poor and the Malay unnatural. Copy was rewritten (module names in English per the spec, natural Malay), but the visual direction did not follow the brief that Konah and the owner had posted in Issue #17 — the developer had not read that issue (acknowledged there).
2. Corrected direction (Issue #17): dark/premium with violet accent, approved logo rebuilt as SVG from the owner-approved artwork, prototype (Dashboard + Skill Scanner) approved, then three rollout batches (Matcher + Tracker; Pricing + Offer; Portfolio + Finder + Data), each reviewed with screenshots before merge.
3. Live-site follow-up: skill radar now falls back to per-skill axes when all skills sit in one or two categories.

## Verification summary
Run `npm test` (unit/integration) and `npm run e2e` (browser; needs Playwright, see README). At handoff: **199 unit tests and 193 browser checks pass**, `npm audit` reports 0 vulnerabilities, CI (tests + build) is green on `main`.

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
- **Browsers/devices:** automated tests run in Chromium only. Firefox, Safari/iOS and real phones have not been tested by the developer — the owner's own phone check is the first real-device test.
- **Screen readers:** not manually tested (NVDA/JAWS/VoiceOver/TalkBack). Automated checks cannot find every problem.
- **Data:** local to one browser/origin; no sync. Clearing browser data deletes it unless a backup was exported (the Data page nudges after 14 days). Another tab's change refreshes the view, which discards an unsaved form in the stale tab.
- **Matching:** keyword + rules over a 22-service catalogue; unfamiliar free-text skills may give "no match" (users can add their own idea). A skill entered as a list (e.g. "Online marketing, fb ads, …") matches less precisely than separate skills. Score weights are design choices, not market data.
- **Content:** all Malay copy — especially ethics guidance, the employer-contract reminder, templates and catalogue texts — was written by the developer and still needs Konah/owner review. It is not legal advice.
- **Portfolio:** printable HTML / copy text only; no PDF generator. Package prices are the user's own numbers. Real-client entries rely on the user's own consent confirmation.
- **Finder/Tracker:** prospects are entered one by one (no CSV import, by MVP scope); moving a prospect to the Tracker cannot be undone automatically; no drag-and-drop on the board (status menu instead, by design for keyboard/touch).
- **Logo files:** the SVG wordmark uses live text (Plus Jakarta Sans); on machines without that font the exported SVG files render in a fallback font. The app itself bundles the font.
- **Tooling:** Playwright is not a package dependency; the browser suite runs on demand, not in CI. The developer cannot trigger the deploy workflow (403); the owner runs it.

## Owner decisions still needed
1. Real-phone check of the live site and Konah's review of the Malay copy.
2. Commercial items outside the code: RM49 price, payment/distribution of the one-time product, terms/privacy page, domain.
3. Whether to close Issue #17 and the remaining child issues (#11, #12) as done.
