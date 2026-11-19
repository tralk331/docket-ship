---
id: D-0010
type: decision
title: Keep the repo the source of truth; the dashboard only reads repos
status: accepted
date: 2026-11-19
summary: Docs stay markdown files in each project repo; the dashboard indexes them from git and never stores or edits tickets itself.
affects: [distribution, dashboard]
supersedes: [D-0002]
superseded_by:
tickets: [T-0011]
---

## Context

D-0002 kept docs as files in the repo, which made them free, offline and
readable by any agent, with git as the history. D-0009 adds a team dashboard.
If the dashboard held tickets in its own database, it would need two-way sync
with the repos, and the repo would stop being the record agents read.

## Decision

- Specs, decisions and tickets remain markdown files under `docs/` in each
  project repo.
- The dashboard reads them from git (clone or pull) and shows them. It has no
  write path to tickets.

## Consequences

- A decision and the code it caused still land in the same commit, and
  `git log` is the audit trail.
- The dashboard is only as fresh as its last pull.
- Editing a ticket from the dashboard, if ever wanted, must produce a commit or
  pull request, never a database row. It is out of scope for now.
