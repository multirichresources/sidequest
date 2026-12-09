# Data model (schemaVersion 1)
```
Snapshot { schemaVersion, activeProfileId, activeProjectId, profiles[], projects[] }
Profile  { id, name, createdAt, updatedAt }
Project  { id, profileId, name, notes, createdAt, updatedAt,
           skills|null, opportunities|null, offer|null, pricing|null, portfolio|null, leads[] }
```
Deleting a profile deletes its projects. Module payload shapes are defined in their sprints and added with a schema migration if they change existing data.
Decision: "profile" = a person/persona; "project" = one service idea being tested. (Assumption — see Issue #1 questions.)
