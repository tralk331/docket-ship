---
id: T-0018
type: ticket
title: Rewrite the CLI in Rust with file access behind an interface
status: done
summary: Port docket_ship.py to the Cargo workspace in cli/: a core library behind a file interface and a binary with the same commands, output and exit codes.
specs: [distribution, checks, export, ticket-fields]
decisions: [D-0016, D-0019]
blocked_by: []
---

## Done when

- `docket-ship-core` holds the parser, checks, index and export, and touches
  files only through its file interface; `docket-ship` implements it over the
  real file system with every command, flag and exit code of the Python tool.
- The Python tests are ported. On fixture projects, this repo and one other
  real project, `export --json` is byte-identical to the Python tool's and
  `check` prints the same lines with the same exit codes, shown by a test
  that runs both tools.
- The crates and `--version` say 0.4.0.
- `docket-ship-wasm` builds the core for JavaScript, taking the files from
  the caller.
- The specs' code references (`checks`, `export`, `ticket-fields`) point at
  the Rust code. The Python tool stays until T-0019 switches the plugin to
  the binary, so the plugin keeps working on main.
