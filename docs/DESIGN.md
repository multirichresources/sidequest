# Design system (Sprint 6 redesign)

Direction: **flat, friendly, trustworthy** — teal for structure and actions, one orange accent for the single "next step" call to action. System fonts only (no external requests, nothing to leak; fast on Malaysian mobile data).

## Tokens (`src/styles/variables.css`)
| Token | Value | Use |
|---|---|---|
| `--c-bg` / `--c-surface` / `--c-surface-2` | #f0fdfa / #fff / #e6f7f3 | page, cards, tinted areas |
| `--c-text` / `--c-muted` | #134e4a / #475569 | body / secondary text |
| `--c-primary` / `-strong` | #0f766e / #115e59 | primary buttons, links, hero, active nav |
| `--c-header` | #134e4a | top bar |
| `--c-accent` / `-strong` / `-soft` | #c2410c / #9a3412 / #fff1e6 | next-step CTA, "demand unverified" label, price highlight |
| `--c-danger`, `--c-success` | #b91c1c, #047857 | errors/destructive, done |
| `--c-border-strong` | #5b8a84 | input borders (≥3:1) |
| `--c-focus` | #1d4ed8 | focus ring (white on dark surfaces) |

Brighter brand teal/orange (#0d9488, #ea580c) fail 4.5:1 for text, so text/buttons use the darker steps. Every pair is verified in `tests/contrast.test.js` (text ≥ 4.5:1, UI ≥ 3:1) and by axe-core in the browser suite.

Type: `ui-sans-serif, system-ui, …`; base 16px, line-height 1.55; h1 26/30px 800, h2 18px 700. Spacing scale 4/8/16/24/40; radius 12/16px; touch targets ≥ 44px; no shadows (flat).

## Identity
Logo mark (`src/components/logo.js`): orange rounded square with a white winding path from a start dot to a flag — the journey from existing skills to a first customer. Used in the header and as the favicon (inline SVG).

## Navigation
- **Mobile**: bottom bar with 4 tabs — Home, Plan (Skills/Ideas/Offer/Pricing/Portfolio), Clients (Finder/Tracker), Data — plus a scrollable **journey stepper** (7 numbered steps with done ticks) on journey pages.
- **Desktop (≥48rem)**: sidebar with the same 9 pages grouped as Journey / More; tabs and stepper hidden.
- **Dashboard**: hero with greeting, project, progress bar (x of 7) and one orange next-step button; journey list; profile/project management collapsed once a project exists.

## Decluttering rules
Dense pages use native `<details>` accordions (`components/cards.js → accordion`): Client Finder (rules open; prospects, channels, templates, AI prompts), Matcher cards (details closed), Pricing formulas (open). **Required labels are never hidden**: "demand unverified", sample/real-work labels, pricing disclaimer and warnings stay visible or in an open section.

## Copy rules (Malay)
Short, friendly sentences; "anda". Module and menu names are the English names from the spec (Dashboard, Skill Scanner, …); everyday product terms stay English where Malaysians use them (skill, lead, backup, export, edit, job); statuses are the spec's English names (New Lead … Lost). `tests/i18n.test.js` and the e2e navigation flow reject the old awkward terms.
