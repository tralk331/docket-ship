---
id: distribution
type: spec
title: How docket-ship is packaged and installed
status: active
summary: A monorepo whose cli/ folder holds the Rust workspace (core library, binary, WebAssembly build), CONVENTIONS.md and the plugin; projects keep a copy of the conventions and a docket-ship.cfg.
---

# Packaging and installation

## The repo [D-0012]

| Path | Holds |
| ---- | ----- |
| `cli/` | The tool's Cargo workspace, its conventions, tests and the Claude Code plugin [D-0016] |
| `dashboard/` | The team dashboard (see [dashboard](./dashboard.md)) |
| `site/` | The public site |
| `docs/` | These docs, for the whole repo |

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

`cli/CONVENTIONS.md` is compiled into the binary, so the binary and its rules
always travel together. The binary is released for macOS, Linux and Windows
on GitHub releases and through `cargo install docket-ship`.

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
`docs/CONVENTIONS.md` and `docs/INDEX.md`. `init` prints that section.

## As a Claude Code plugin [D-0012]

```
/plugin install docket-ship --marketplace tralk331/docket-ship
```

See [plugin](./plugin.md) for what it adds.
