---
id: D-0019
type: decision
title: The Rust core uses four dependencies, a synchronous file interface and the Python tool's exact output
status: accepted
date: 2026-12-03
summary: Dependencies are regex, serde, serde_json, plus clap in the binary and wasm-bindgen in the WebAssembly crate; files go through a synchronous trait; the port matches the Python tool byte for byte; versions start at 0.4.0 and move with plugin.json.
affects: [distribution]
supersedes: []
superseded_by:
tickets: [T-0018]
---

## Context

D-0016 replaced the stdlib-only Python file, and with it D-0003's rule of no
dependencies. The core runs in a binary and in WebAssembly (D-0017), so its
dependencies set the size of both. The core reaches files through an
interface whose shape decides who walks a repo: the core or each caller.
The plugin pins the binary to its own version (D-0018), but the Python tool
says 0.2.0 while `plugin.json` says 0.3.0.

## Decision

- `docket-ship-core` depends only on `regex`, `serde` and `serde_json` (with
  `preserve_order`, so header keys keep their file order). `clap` is used by
  the binary only, `wasm-bindgen` by the WebAssembly crate only.
- The file interface is a synchronous trait: read a file, list a folder,
  ask whether a path exists or is a folder, write a file. The binary
  implements it over the disk; the WebAssembly crate over functions the
  JavaScript caller passes in. The core decides what to walk and skip.
- The port is done when, on shared fixture projects, `export --json` is
  byte-identical to the Python tool's and `check` prints the same lines with
  the same exit codes. A test runs both tools and compares them until the
  Python tool is removed.
- The first Rust release is 0.4.0. The crates, the binary's `--version` and
  `plugin.json` carry the same version from then on.

## Consequences

- A small WebAssembly build and few crates to audit; adding a dependency
  needs a new decision.
- Callers implement four or five small functions instead of mirroring the
  core's walking and skipping rules.
- Byte-identical output means Python's quirks are ported deliberately, and
  the dashboard and existing projects see no change.
- The comparison test needs Python during the port.
