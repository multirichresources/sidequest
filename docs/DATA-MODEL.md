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
