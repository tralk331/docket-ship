---
id: D-0018
type: decision
title: The plugin downloads its pinned docket-ship binary on first use
status: accepted
date: 2026-12-03
summary: The plugin fetches the binary of its own version from the GitHub release, checks it against checksums committed in the plugin, caches it per user, and falls back to a docket-ship on PATH of the same version.
affects: [plugin]
supersedes: []
superseded_by:
tickets: [T-0019]
---

## Context

The plugin's skills and hook run the Rust binary (D-0016). Claude Code
installs a plugin by cloning its repo, so committing binaries for every
platform would grow the repo by megabytes per release. Asking users to
install the binary themselves adds a step before the plugin does anything,
and lets the binary drift from the skills that call it. npm packages with
per-platform dependencies are common, but Node is not guaranteed next to
Claude Code.

## Decision

- The plugin pins the binary to its own `version` in `plugin.json`; release
  `v<version>` carries the binaries.
- When the plugin loads, it starts downloading the binary for the machine's
  platform from that GitHub release in the background, unless the cache
  already holds it.
- A checksums file committed in the plugin lists the SHA-256 of every
  platform's binary. A download that does not match is deleted and never run.
- Binaries are cached per user and per version in the OS cache folder.
- Skills and hook run the binary through launcher scripts in the plugin,
  which use the cached binary, or else a `docket-ship` on `PATH` whose
  `--version` matches.

## Consequences

- Installing the plugin is the only step; skills and binary always match.
- Trust rests on the repo the plugin came from, as it did with the Python
  file: the release host cannot swap a binary unnoticed.
- The first run needs network access to GitHub; offline or behind a strict
  proxy, an admin-installed binary on `PATH` is the way in.
- Until the download finishes, the hook adds nothing and skills report that
  the binary is not ready.
- Each release must commit the checksums file for its binaries.
