---
id: D-0017
type: decision
title: The dashboard runs the export as the Rust core compiled to WebAssembly
status: accepted
date: 2026-12-03
summary: The dashboard calls the core's WebAssembly build in-process for every repo and source; no Python, subprocess or temporary folder, so it runs on Vercel.
affects: [dashboard, export]
supersedes: []
superseded_by:
tickets: [T-0020]
---

## Context

The dashboard runs `docket_ship.py export --json` as a subprocess, so the
server needs Python (a consequence of D-0011) and, on the demo site, a
writable temporary folder (D-0015). The demo will be hosted on Vercel, whose
functions offer neither. A separate export service was considered: it would
be a second server to host and secure, and would need the visitor's token or
a stand-in for it.

## Decision

- The dashboard loads `docket-ship-wasm` (D-0016) and calls its export
  in-process, in every source: config-file checkouts and the demo alike.
- It hands the core each repo's files through the core's file interface:
  a downloaded repo as the unpacked tarball held in memory, a local checkout
  as reads below the checkout's root that refuse any path outside it.
- The result is the same export object, with the same `format` (D-0011).

## Consequences

- The dashboard needs no Python and starts no process to export, so it runs
  on Vercel and its self-hosted image drops Python.
- A repo's own `docket-ship.cfg` cannot make the export read the server's
  files: the core sees only what the dashboard hands it.
- D-0011's consequence that the dashboard needs Python 3.8+ no longer holds;
  the export stays the only interface.
- The dashboard's export waits on the Rust core (T-0018).
- Large repos are held in memory while they are exported.
