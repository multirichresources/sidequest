# Data model (schemaVersion 1)
```
Snapshot { schemaVersion, activeProfileId, activeProjectId, profiles[], projects[] }
Profile  { id, name, createdAt, updatedAt }
Project  { id, profileId, name, notes, createdAt, updatedAt,
           skills|null, opportunities|null, offer|null, pricing|null, portfolio|null, leads[] }
```
Deleting a profile deletes its projects. Module payload shapes are defined in their sprints and added with a schema migration if they change existing data.
Decision: "profile" = a person/persona; "project" = one service idea being tested. (Assumption — see Issue #1 questions.)

## Sprint 2 payloads
```
project.skills = { skills: [Skill], equipment: [string], hoursPerWeek, workMode: online|offline|either, startingCapital (RM, >= 0) }
Skill = { id, name, categoryId, customCategory, proficiency 1-5, experienceYears, evidenceStatus: self-reported|evidence-provided, evidenceNote }
project.opportunities = { generatedAt, insufficient, missing[], suggestions: [Suggestion] }
Suggestion = { id, source: engine|custom, serviceId|null, title, description, reasons[{key,params}], assumptions[], confidence: high|medium|low|null, score, notes, edited, selected }
```
`evidence-provided` only means the user states evidence exists (a note is mandatory); the app never verifies it. Both payloads are additive (null before first use), so no schema migration was needed.

## Sprint 3 payloads
```
project.offer = { serviceName, customer, problem, scope, deliverables[], turnaround, exclusions[], requirements[], description, updatedAt }
project.pricing = { hoursPerJob, hourlyRate, jobsPerMonth, targetMarginPct, chosenPrice|'', expenses: [{ id, name, amount, kind: per-job|monthly }] }   // results are derived, never stored
project.portfolio = { displayName, headline, summary, contact, skillIds[], includeOffer, sample: { title, brief, approach }, realWork: [{ id, title, description, consent: true }], updatedAt }
```
Sample work is always exported with the label "CONTOH ILUSTRASI". `realWork` needs a consent confirmation and is exported as self-reported (the app cannot verify it). All payloads are additive (null before first save); no migration.

## Sprint 4 payloads
```
Snapshot.lastBackupAt: ISO string | null            // set on export, and from the file date on import
project.leads = [Lead]
Lead = { id, name, contact, channel, status: new|contacted|replied|interested|negotiation|won|lost, notes, nextAction, nextActionDate: YYYY-MM-DD|'', createdAt, updatedAt, closedAt|null, history: [{ status, at }] }
project.outreach = { vars: { nama, pengirim, perkhidmatan, pelanggan, masalah }, templates: [{ kind: initial|followup1|followup2|replied, body, edited }] }
```
Leads hold no money amounts or invoices (out of MVP scope) and only minimal contact text. Import runs `validateSnapshot` + `normalizeSnapshot` (drops unknown profile fields, repairs active pointers, defaults `leads`). Still schemaVersion 1 (additive).

## Batch 3 additions (additive; schemaVersion still 1)
```
project.prospects = [{ id, name, category, source, notes, createdAt, moved }]       // manual records only
project.portfolio.packages = [{ id, name, description, price: number | '' }]         // max 5; price is the user's own number
project.outreach.checks = { "1": true, ... }                                         // checklist ticks
```
Moving a prospect to the Tracker appends a New Lead (same name, source → channel, notes) and sets `moved: true`; the prospect is never deleted automatically. The sanitizer validates all three on load/import.

## Quick draft + search additions (additive; schemaVersion still 1)
```
project.offer.autoDraft = true       // set by "Sediakan draf semua langkah"; dropped when the user saves the final step
project.pricing.autoDraft = true     // draft holds only targetMarginPct: 20; hours, rate, jobs, price stay '' (the user's own numbers)
project.portfolio.autoDraft = true   // package price copied only from the user's own valid pricing, else ''
project.outreach.area = 'Shah Alam'  // max 60 chars; used only to build Google / Maps search links
```
Catalogue entries (`src/data/service-catalogue.js`) carry a neutral `problem` sentence (no price, demand or income words — unit-tested). Drafts fill **only empty** modules and never overwrite user data. The app builds search URLs (`searchLinks(type, area)`) but never fetches, reads or stores search results; a quick-added prospect is a normal manual record (category = type, source = Google Maps / Carian Google, notes = area). All outreach writers (area, checklist, templates) merge into the latest stored copy so they never overwrite each other.

## Batch 1 additions (additive; schemaVersion still 1)
```
project.prospects[].phone = '60123456789'   // optional; digits only, local 0xx… → 60xx…; a bad value is dropped by the sanitizer (the prospect is kept)
project.milestones = { firstClientAt }      // set once when the user's own status change makes the first Won lead; null otherwise
```
A new profile gets its first project ("Sidequest pertama saya") at once; nothing is created silently on load for older profiles (they get a "Mula sekarang" button). "Saya dah hantar" turns a prospect into a lead with history new → contacted and `contact` = `+phone`. `isFirstWin` counts only when no lead was ever Won before, so older data and Won → other → Won never re-trigger the celebration; the dashboard badge date is the milestone, else the earliest Won in the history.

## Batch 2 additions (additive; schemaVersion still 1)
```
project.validation = { talks: [{ id, ideaId, who, reaction: 'yes'|'maybe'|'no'|'', note, at }] }   // max 20; counts only, no verdict
```
The salary helper (Pricing) is **not stored**: salary ÷ monthly hours → the user may copy the result into `pricing.hourlyRate`. Calendar reminders are generated on demand as an `.ics` download (RFC 5545, all-day event, alarm at 9 a.m.); nothing is stored and no contact details are written into the file.
