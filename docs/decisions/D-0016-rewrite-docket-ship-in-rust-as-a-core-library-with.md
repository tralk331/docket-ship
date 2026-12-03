---
id: D-0016
type: decision
title: Rewrite docket-ship in Rust as a core library with a command-line binary
status: accepted
date: 2026-12-03
summary: The tool becomes a Rust core library (parsing, checks, index, export) that reads files through an interface, plus a binary; it replaces the stdlib-only Python file.
affects: [distribution, plugin]
supersedes: [D-0003]
superseded_by:
tickets: [T-0018, T-0019]
---

## Context

D-0003 chose one stdlib-only Python file so the tool runs wherever Python
does. The demo dashboard will run on Vercel, where a function cannot start
Python (D-0017), and the later paid hosted version is planned as a Rust
backend. Keeping Python would mean three languages in the repo; a Rust core
can serve the command line, the dashboard and that backend alike.

## Decision

- `cli/` becomes a Cargo workspace: `docket-ship-core`, a library with the
  header parser, checks, index and export; `docket-ship`, the command-line
  binary with the same commands and exit codes; and `docket-ship-wasm`, the
  core built for JavaScript.
- The core reads and writes project files only through a file interface
  rooted at the project, never the file system directly.
- `CONVENTIONS.md` is compiled into the binary instead of read from its folder.
- The binary is released for macOS, Linux and Windows on GitHub releases and
  through `cargo install`; the plugin's skills and hook run it.
- The export's shape and `format` stay the same (D-0011).

## Consequences

- No runtime to install: one file per platform, and a faster start for the
  hook that checks after every edit (D-0008).
- Releases need a build per platform in CI, and the plugin must get the
  right binary onto the machine, which a Python file never needed.
- The Python file and its tests stay until the Rust tool matches them.
- The repo uses Rust and TypeScript.
