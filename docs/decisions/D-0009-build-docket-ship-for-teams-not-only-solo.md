---
id: D-0009
type: decision
title: Build docket-ship for teams, not only solo developers
status: accepted
date: 2026-11-19
summary: Small teams sharing repos are the target user; a solo developer is a team of one and keeps working with the CLI alone.
affects: [dashboard]
supersedes: []
superseded_by:
tickets: [T-0011, T-0013, T-0014]
---

## Context

D-0002 accepted "no board view or notifications" because the user was one
developer. A team needs to see the state of every project in one place, and a
paid hosted version only makes sense for teams.

## Decision

docket-ship targets small teams whose projects live in shared git repos. Solo
use stays fully supported: the CLI and plugin work with no dashboard.

## Consequences

- A team dashboard becomes part of the product (see the `dashboard` spec).
- The ticket format may need team fields such as an assignee (T-0013).
- Decisions about the CLI keep the no-dependency, offline-first design: a team
  member without the dashboard loses nothing.
