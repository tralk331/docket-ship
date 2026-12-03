---
id: D-0022
type: decision
title: A decision's date is when it was made, as precise as known, with an optional recorded date
status: accepted
date: 2026-12-03
summary: date takes YYYY-MM-DD, YYYY-MM, YYYY or nothing; an optional recorded holds the day the decision was written down, for decisions migrated after the fact.
affects: [checks]
supersedes: []
superseded_by:
tickets: [T-0005]
---

## Context

`date` must be a full day, and migrating existing docs writes decisions down
long after they were made. In the taskwyre-web pilot all 29 decisions got the
migration day, so the dashboard marked them all as decided that week and the
real order was lost. Leaving `date` wrong, or empty with nothing else, either
misleads or says nothing about when the record appeared.

## Decision

- `date` is when the decision was made, as precisely as it is known:
  `YYYY-MM-DD`, `YYYY-MM`, `YYYY`, or empty when unknown.
- An optional `recorded: YYYY-MM-DD` is the day it was written down, set when
  that differs from `date`. `docket-ship new` still writes today's `date` and
  no `recorded`.
- `date` may not fall after `recorded`.
- The index shows `date` as written, or `undated`; the export passes both keys
  through unchanged.

## Consequences

- Migrated decisions keep their real order, and only decisions dated to a
  day in the last week count as recent in the dashboard.
- Partial dates sort before full dates in the same period, and empty dates
  sort last.
- The conventions change, so every project's copy reports drift until
  `docket-ship init --update`; the conventions version becomes v3.
- Readers of the export must accept a partial or empty `date`.
