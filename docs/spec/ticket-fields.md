---
id: ticket-fields
type: spec
title: Ticket fields for teams
status: draft
summary: Optional assignee, priority and labels on tickets; assignees come from the people list in docket-ship.cfg, labels are free and listed in the index.
---

# Ticket fields for teams

Three optional ticket header keys [D-0014]. A ticket with none of them is
valid, and a project that never uses them sees no difference.

```yaml
assignee: anna            # one name from people in docket-ship.cfg
priority: high            # urgent | high | normal | low
labels: [export, ui]      # free, lowercase
```

| Key | Values | Missing means |
| --- | ------ | ------------- |
| `assignee` | One name listed in `people` in `docket-ship.cfg` | Unassigned |
| `priority` | `urgent`, `high`, `normal` or `low` | `normal` |
| `labels` | A list of lowercase letters, digits and hyphens, like a spec id | No labels |

## People [D-0014]

`people: [anna, ben]` in `docket-ship.cfg` is the only list of assignees.
Names follow the same pattern as labels. The list is empty by default, so any
`assignee` is an error until someone is added.

## Labels [D-0014]

Labels are not declared anywhere. The index has a `## Labels` section, present
only when a ticket has labels, that lists every label on any ticket with its
count of open tickets, most used first: `export (3) · ui (2) · docs (0)`.

Two labels are near-duplicates when they are equal after removing hyphens and
one trailing `s` (`code-review`, `codereview`, `code-reviews`).

## In the index and commands [D-0014]

- An open ticket's index line adds, when set: the priority unless `normal`,
  `@assignee`, and `#label` for each label.
- Open tickets sort by status (`doing` first), then priority (`urgent` to
  `low`), then id.
- `new ticket` takes `--assignee`, `--priority` and `--labels a,b`, and
  refuses an assignee missing from `people` or a malformed label, writing
  nothing.
- `list tickets` shows the same fields as the index and filters with
  `--assignee`, `--priority` and `--label`; `--priority normal` includes
  tickets with no priority.
- `init` writes a commented-out `people` line into a new `docket-ship.cfg`.
- The code is `check_ticket_fields` in
  [check.rs](../../cli/crates/core/src/check.rs), and `ticket_fields` and
  `priority_rank` in [index.rs](../../cli/crates/core/src/index.rs).

What `check` enforces is in the `checks` spec; the export and the plugin
specs say how the fields reach other tools and agents.
