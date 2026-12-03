---
id: distribution
type: spec
title: How docket-ship is packaged and installed
status: active
summary: A monorepo whose cli/ folder holds the Rust workspace (core library with the conventions, binary, WebAssembly build) and the plugin; tagged releases publish the binaries; projects keep a copy of the conventions and a docket-ship.cfg.
---

# Packaging and installation

## The repo [D-0012]

| Path | Holds |
| ---- | ----- |
| `cli/` | The tool's Cargo workspace, its conventions, tests and the Claude Code plugin [D-0016] |
| `docket-ship-dashboard/` | The team dashboard (see [dashboard](./dashboard.md)) |
| `site/` | The public site |
| `packages/ui/` | `@docket-ship/ui`: the design tokens, fonts, base styles and shared components of the dashboard and the site, as source [D-0024] |
| `docs/` | These docs, for the whole repo |

The repo root is an npm workspace of `packages/*`, `docket-ship-dashboard`
and `site`, with one lockfile; `npm install` runs there [D-0024].

## The tool [D-0016] [D-0006]

`cli/` is a Cargo workspace of three crates:

| Crate | What |
| ----- | ---- |
| `docket-ship-core` | The library: header parser, checks, index and export. It reads and writes project files only through a file interface rooted at the project |
| `docket-ship` | The command-line binary: every command, with the same flags and exit codes, over the real file system |
| `docket-ship-wasm` | The core built to WebAssembly for JavaScript, used by the dashboard [D-0017] |

The core depends only on `regex` and `serde_json`; `clap` is used by the
binary and `wasm-bindgen` by the WebAssembly crate. Its file interface is a
synchronous trait (read, list, exists, is-folder, write, make-folder) that the
binary implements over the disk. The WebAssembly crate implements it over
four functions its caller passes in (read, list, exists, is-folder) and only
reads. The crates, the binary's `--version` and the plugin's
`plugin.json` share one version [D-0019].

The conventions, `cli/crates/core/CONVENTIONS.md`, live in the core crate and
are compiled into it, so the binary and its rules always travel together and
the crate publishes on its own.

## Releases [D-0018]

Pushing the tag `v<version>` runs `.github/workflows/release.yml`. It refuses
a tag that differs from the crates' or `plugin.json`'s version, runs the
tests, and builds the binary for five platforms, each published on the
GitHub release as one file:

| Asset | Platform |
| ----- | -------- |
| `docket-ship-linux-x64`, `docket-ship-linux-arm64` | Linux, statically linked (musl) |
| `docket-ship-macos-arm64`, `docket-ship-macos-x64` | macOS |
| `docket-ship-windows-x64.exe` | Windows, also on ARM through emulation |

A binary of 4 MiB or more fails the release, since the plugin downloads
through Claude Code, which caps a response at that size. The release also
carries `checksums.sha256` (`sha256sum` output for the five files), and the
workflow commits the same file to `main` as `cli/bin/checksums.sha256` for
the plugin to verify against. With a `CARGO_REGISTRY_TOKEN` secret set, it
then publishes `docket-ship-core` and `docket-ship` to crates.io, so
`cargo install docket-ship` builds the same version; `docket-ship-wasm` is
not published, and the dashboard builds it from source [D-0020].

## In a project [D-0010] [D-0005]

Specs, decisions and tickets are markdown files in each project's own repo,
which stays their only home. `docket-ship init` sets up:

| Path | What |
| ---- | ---- |
| `docket-ship.cfg` | `docs` folder, `code` roots, `extensions`, `symbols`, `history_phrases`, and `people` who can be assigned tickets [D-0014] (same header syntax) |
| `docs/CONVENTIONS.md` | Copy of the rules, refreshed by `docket-ship init --update` |
| `docs/INDEX.md` | Generated |
| `docs/spec/`, `docs/decisions/`, `docs/work/` | The three kinds of doc |

The project's `AGENTS.md` or `CLAUDE.md` gets a short section pointing at
`docs/CONVENTIONS.md` and `docs/INDEX.md`. `init` prints that section. The
project's coding rules stay in that file, outside the docs [D-0023].

## As a Claude Code plugin [D-0012]

```
/plugin install docket-ship --marketplace tralk331/docket-ship
```

See [plugin](./plugin.md) for what it adds.
