---
id: T-0017
type: ticket
title: Keep the export inside the project root for untrusted repos
status: done
summary: The core refuses docs or code paths in docket-ship.cfg that resolve outside the project root, and doc path checks treat such paths as missing.
specs: [checks, dashboard]
decisions: [D-0015, D-0016, D-0017]
blocked_by: [T-0018]
priority: normal
labels: [security]
---

## Why

A repo's own `docket-ship.cfg` decides where `docs` and `code` are, and doc
bodies name paths that `check` tests for existence. In the dashboard the core
only sees the files it is handed (D-0017), so this no longer reaches the
server; the rules below keep the command line and the dashboard giving the
same results for such a repo.

## Done when

- A `docs` or `code` path in `docket-ship.cfg` that resolves outside the
  project root is a config error and is not read.
- Path checks in doc bodies treat a path outside the root as missing,
  without asking the file interface.
- The `checks` spec states these rules, with tests.

## Outcome

The core resolves `docs` and `code` with `paths::inside_root`: a folder
outside the root is a config error and is not read (`docs` falls back to
`docs`), and links and backticked paths outside the root count as missing
without the file interface being asked; tested with a file interface that
records every path asked about.
