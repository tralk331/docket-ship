---
id: T-0009
type: ticket
title: Add docket-ship export --json
status: done
summary: Add the export command the dashboard reads, with the shape in the export spec.
specs: [export]
decisions: [D-0011]
blocked_by: []
---

## Done when

- `docket-ship export --json` prints the shape described in the `export` spec.
- It exits 0 when the check finds errors, and lists them under `issues`.
- Tests cover a clean project, a project with errors, and list and empty header
  values.
- `export` is listed under Commands in `CONVENTIONS.md`.

## Outcome

`docket-ship export --json` (format 1) shipped with four tests; it is run on this repo with 32 docs exported. Nothing deferred.
