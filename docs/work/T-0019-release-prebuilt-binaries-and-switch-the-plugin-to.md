---
id: T-0019
type: ticket
title: Release prebuilt binaries and switch the plugin to them
status: doing
summary: Build the binary for macOS, Linux and Windows in CI, publish it on GitHub releases and crates.io, and have the plugin download, verify and run its pinned version.
specs: [distribution, plugin]
decisions: [D-0016, D-0018]
blocked_by: [T-0018]
---

## Done when

- Tagging `v<version>` builds `docket-ship` for macOS (arm64, x64), Linux
  (x64, arm64) and Windows (x64) and attaches the binaries to the GitHub
  release; `cargo install docket-ship` works.
- The release commits `cli/bin/checksums.sha256` for those binaries, and the
  tag's `plugin.json` version matches it.
- `register.ts` downloads the binary in the background when the plugin
  loads, verifies it against the checksums, and caches it as the `plugin`
  spec says; a mismatch is deleted and never run.
- The launchers run the cached binary, else a matching `docket-ship` on
  `PATH`, else exit 4 with a message; the skills call them and handle exit 4.
- Tried on a fresh machine for each OS, offline (falls back to `PATH`), and
  with a tampered download (refused).
- The README explains installing the binary outside Claude Code and running
  it in CI (this replaces T-0004).
- In the same change, `plugin.json` says 0.4.0, the conventions' "Run it as"
  line names `docket-ship`, and `docket_ship.py`, its tests and the
  Python-comparison test (`cli/crates/docket-ship/tests/compare.rs`) are
  removed.

## Notes

- Built: the release workflow, the launchers, the hook's download and
  verification (tested in `cli/hooks/register.test.ts`), the skills, the
  README and the removal of the Python tool.
- Released: `v0.4.0` has the five binaries and `checksums.sha256`, the
  checksums are committed to `main`, and both crates are on crates.io. The
  Windows asset matches its checksum and reports `docket-ship 0.4.0`.
- Left: try the plugin on a fresh machine per OS, offline, and with a
  tampered download.
- The hook runs the binary directly instead of through a launcher, so a file
  path never passes through `cmd`'s quoting; it chooses the binary by the
  launchers' rule.
