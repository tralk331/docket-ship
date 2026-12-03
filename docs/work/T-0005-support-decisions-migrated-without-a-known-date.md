---
id: T-0005
type: ticket
title: Support decisions migrated without a known date
status: done
summary: Migrated decisions all got the migration date, which hides when they were really made.
specs: [checks]
decisions: [D-0022]
blocked_by: []
---

## Done when

- A decision can record that its date is the date it was written down, not when
  it was made. One option is an optional `recorded:` field, with `date:`
  allowed to be just a month (`2026-09`) or left empty.
- `check` and the index handle it.

Seen in the taskwyre-web pilot: all 29 decisions are dated 2026-11-12, though
most were made between September and November.

## Outcome

`date` takes a day, a month, a year or nothing, and an optional `recorded`
holds the day a decision was written down (D-0022); `check`, the index, the
export, the dashboard and the migrate and decide skills handle both. The
conventions are v3: projects, this one included, need `docket-ship init
--update` once a release carries them.
