---
id: D-0014
type: decision
title: Tickets get optional assignee, priority and labels
status: accepted
date: 2026-12-02
summary: Tickets gain optional assignee (from a people list in the config), priority (urgent, high, normal, low) and free labels listed in the index.
affects: [ticket-fields, checks, export, distribution, plugin, dashboard]
supersedes: []
superseded_by:
tickets: [T-0015]
---

## Context

D-0009 targets teams. A team needs to see who is on a ticket, what comes first
and which tickets belong together, and the dashboard needs fields to filter on.
A solo developer needs none of this and must not have to fill anything in.

## Decision

- Tickets get three optional header keys: `assignee`, `priority` and `labels`.
  A ticket without them is valid, exactly as before.
- `assignee` must name someone in `people: [...]` in `docket-ship.cfg`. That
  list is the only source of assignees. When a name the list doesn't have
  comes up, the plugin suggests adding it before assigning.
- `priority` is one of `urgent`, `high`, `normal`, `low`. A missing priority
  means `normal`.
- `labels` is a free list. Nothing is maintained by hand: the index lists
  every label in use with its count, and `check` warns when a label is a
  near-duplicate of one already in use.

## Consequences

- Solo projects see no change; teams opt in field by field.
- Agents see the existing labels in `INDEX.md`, which they read first, so they
  reuse labels instead of inventing variants.
- A new teammate needs a config edit before taking a ticket. That is the cost
  of a closed list, and it keeps typos out of the dashboard's filters.
- The export carries the new keys and the `people` list; the dashboard filters
  on them. Work is in T-0015 and T-0011.
