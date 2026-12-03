---
name: ticket
description: Open, start, assign, close, drop or list tickets in a docket-ship project. Use when the user asks to track work, says something is done or abandoned, asks what is left, says who will do something or what matters most, or when unfinished work, a known bug or a missing test turns up and belongs in a ticket rather than a spec.
---

# Manage tickets

**Running docket-ship:** the launcher is `bin/docket-ship` in the folder two
above this skill's base directory (`bin\docket-ship.cmd` from PowerShell or
cmd). Run it from the project root. Below, `ds` means that command. If it
exits with code 4, the binary is not ready yet: tell the user what it printed
and stop, without editing docs by hand instead. If the project has no
`docket-ship.cfg`, offer `ds init` and stop until the user agrees.

Work out the action from the arguments: `open`, `start`, `assign`, `close`,
`drop`, or nothing (list).

**List.** Run `ds list tickets --open` and show it. Point out any ticket that is
`doing`, blocked or `urgent`. Filter with `--assignee`, `--priority` or
`--label` when the user asks about one person, priority or label.

**Open.**
1. Check it isn't already a ticket: `ds list tickets --open`.
2. Run `ds new ticket "<title>" --specs <spec,spec> [--decisions D-NNNN]`. The
   title says the outcome ("Page the review queue"), not the activity. Add
   `--assignee`, `--priority` or `--labels` only when the user gives them or
   the project already uses them (see the fields below).
3. Under `## Done when`, write concrete, checkable bullets.
4. Set `blocked_by:` if another ticket must land first.

Specs don't mention the ticket; the index links them.

**Start.** Set `status: doing`.

**Assign.** Set `assignee:` to a name from `people` in `docket-ship.cfg`.

**Close.** Before setting `status: done`:
1. Check each "Done when" bullet against the code. If one isn't met, say which
   and keep the ticket open.
2. Compare the implementation with the specs in `specs:`. If the code
   deliberately differs from the spec, that is a decision: hand it to the
   `decide` skill. If the spec was just incomplete, fix the spec.
3. Add one line under `## Outcome`: what shipped, and anything deferred (which
   becomes a new ticket).

**Drop.** Set `status: dropped` and give the reason under `## Outcome`.

## Team fields

All three are optional. A solo project leaves them out; don't add them unasked.

- **`assignee`**: one name from `people: [...]` in `docket-ship.cfg`, in its
  lowercase-hyphenated form ("Anna Kovacs" → `anna-kovacs`). Whenever the user
  names someone who should do or own work, compare the name with `people`:
  - It is there: use it.
  - It is close to one (`ana`, `Anna K`): ask which they mean.
  - It is new: say so and offer to add it to `people`. Assign only after they
    agree, then edit the config before the ticket.
- **`priority`**: `urgent`, `high`, `normal` or `low`. Leave it out for
  `normal`. Map the user's words: "drop everything", "blocking a release" →
  `urgent`; "next", "important" → `high`; "someday", "nice to have" → `low`.
- **`labels`**: read `## Labels` in `docs/INDEX.md` first and reuse a label
  that fits. Add a new one only when none does, and mention it. If `check`
  warns that a label looks like another, switch to the one it names.

After any change, run `ds check` until it reports 0 errors, then report the
ticket id and its new status.
