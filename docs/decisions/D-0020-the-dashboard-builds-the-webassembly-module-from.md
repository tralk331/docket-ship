---
id: D-0020
type: decision
title: The dashboard builds the WebAssembly module from source in its own build
status: accepted
date: 2026-12-03
summary: The dashboard's build compiles docket-ship-wasm with cargo and wasm-bindgen; on Vercel it first installs Rust and the pinned wasm-bindgen CLI; generated files are never committed.
affects: [dashboard, distribution]
supersedes: []
superseded_by:
tickets: [T-0020]
---

## Context

D-0017 has the dashboard call `docket-ship-wasm` in-process, and the crate is
not published, but nothing says how the dashboard gets the built module.
Vercel's build image has no Rust. The `wasm-bindgen` CLI must match the
crate's version in `cli/Cargo.lock` exactly. Two other ways were weighed:

- Committing the generated module: a 1.4 MB binary in git on every core
  change, and a stale copy whenever someone forgets to rebuild.
- Attaching the module to the `v<version>` release and downloading it with a
  checksum, as the plugin does (D-0018): the dashboard could then only run
  released core versions, and core changes could not be tried in it.

## Decision

- An npm script in the dashboard builds the module: `cargo build --release
  --target wasm32-unknown-unknown -p docket-ship-wasm`, then `wasm-bindgen`
  into a git-ignored folder the server imports. `dev`, `build` and `test` run
  it first.
- The script reads the `wasm-bindgen` version from `cli/Cargo.lock` and stops
  with a message when the installed CLI differs.
- On Vercel the build first installs Rust (rustup, minimal profile) with the
  `wasm32-unknown-unknown` target and downloads the prebuilt `wasm-bindgen`
  CLI of that version from its GitHub release.
- The generated files are never committed.

## Consequences

- The dashboard always runs the core from the same commit; core changes show
  up in it without a release.
- Building the dashboard needs Rust, the wasm target and the matching
  `wasm-bindgen` locally; a Vercel deploy spends about a minute installing
  them.
- No binary lives in git and nothing can go stale.
- The module is not shrunk with `wasm-opt`; at about 1.4 MB it is loaded once
  per server instance.
