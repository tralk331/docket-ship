---
id: T-0015
type: ticket
title: Support assignee, priority and labels on tickets
status: done
summary: Implement the optional ticket fields in the script, conventions and ticket skill, as the ticket-fields spec describes.
specs: [ticket-fields, checks, export, distribution, plugin]
decisions: [D-0014]
blocked_by: []
---

## Done when

- `check` accepts the three keys and enforces the `checks` spec's ticket-field
  rules; `people` is a known config key.
- The index shows the fields on open tickets, sorts by priority, and has the
  `## Labels` section, as in the `ticket-fields` spec.
- `new ticket` and `list tickets` take the flags in that spec.
- `export --json` includes `people`.
- `CONVENTIONS.md` documents the three keys and `people`, with this repo's
  `docs/` copy refreshed.
- The `ticket` skill offers to add an unknown name to `people` before
  assigning, and reuses labels from the index.
- Tests cover each new rule, and a project that uses none of the fields gets
  an unchanged index and check output.

## Outcome

Shipped in 2bcaa63 as plugin 0.3.0 (script 0.2.0, conventions v2); checked live in a headless session: the ticket skill asked before adding an unknown name to people, reused a label from the index and flagged a near-duplicate.
