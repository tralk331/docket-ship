---
id: plugin
type: spec
title: The Claude Code plugin
status: active
summary: Four skills (decide, ticket, docs-audit, docs-migrate) and a hook that checks docs after every edit.
---

# The Claude Code plugin

The plugin lives in `cli/`, and the repo root holds its marketplace [D-0012]:

| Path | What |
| ---- | ---- |
| `.claude-plugin/marketplace.json` | At the repo root; one entry, `source: "./cli"` |
| `cli/.claude-plugin/plugin.json` | Manifest, name `docket-ship` |
| `cli/skills/<name>/SKILL.md` | The four skills |
| `cli/hooks/hooks.json`, `cli/hooks/register.ts` | The check-after-edit hook, which also fetches the binary |
| `cli/bin/docket-ship`, `cli/bin/docket-ship.cmd` | Launchers that run the binary [D-0018] |
| `cli/bin/checksums.sha256` | SHA-256 of each platform's binary for this version, committed by the release [D-0018] |

## Skills

Each skill runs the `docket-ship` binary [D-0016] through the launcher two
folders above its own base directory [D-0018], and offers `init` when the
project has no `docket-ship.cfg`. When the launcher reports that the binary
is not ready, the skill says so instead of editing docs by hand.

| Skill | Does |
| ----- | ---- |
| `decide` | Writes a decision, supersedes the old one if needed, and updates every affected spec in the same change, citing the new id |
| `ticket` | Opens, starts, closes, drops, assigns or lists tickets. Closing checks "Done when" against the code and the spec against the implementation. Before using a name the `people` list lacks, it offers to add the name there; it reuses labels from the index over new ones [D-0014] |
| `docs-audit` | Compares each spec's claims with the code and reports drift by kind of fix; changes no code |
| `docs-migrate` | Turns existing docs into specs, decisions and tickets, confirming the plan first, writing decisions in bulk and fixing references from code; coding rules stay in the agent file [D-0023] |

## The binary [D-0018]

The plugin runs the binary of its own `version` from `plugin.json`, built by
the GitHub release `v<version>`.

- When the plugin loads, `register.ts` checks the cache and, if the binary
  for this platform is missing, downloads it from that release in the
  background.
- It compares the download's SHA-256 with `cli/bin/checksums.sha256`. A
  mismatch is logged to the debug log and never written to the cache, so it
  can never run. Without a checksum for the platform it downloads nothing.
- It writes the binary under a temporary name and renames it into place, so
  the cache holds a whole, verified binary or none.
- The cache is `docket-ship/<version>/` in the OS cache folder:
  `XDG_CACHE_HOME` or `~/.cache` on Linux, `~/Library/Caches` on macOS,
  `%LOCALAPPDATA%` on Windows.
- The launchers run the cached binary. Without one, they run `docket-ship`
  from `PATH` when its `--version` matches; otherwise they exit with code 4
  and a message that the binary is not ready.

## Hook [D-0008]

`cli/hooks/register.ts` hooks `tool.call` for `Edit` and `Write`:

- It acts after a successful call on a `.md` file under a `docs/` folder,
  except `INDEX.md`.
- It runs `docket-ship --from <file> check --fix` with the binary the
  launchers would choose [D-0016] [D-0018], calling it directly so the
  file's path never passes through a shell.
- It adds the report to the result's `context`, and only when the check isn't
  clean. Exit code 3 (not a docket-ship project), no binary ready yet,
  or a failed run
  adds nothing; a failed run is logged to the debug log.
