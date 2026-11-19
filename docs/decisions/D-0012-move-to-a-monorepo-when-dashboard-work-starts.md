---
id: D-0012
type: decision
title: Move to a monorepo when dashboard work starts
status: accepted
date: 2026-11-19
summary: The CLI and plugin move under cli/, the dashboard and site get their own folders, and the marketplace stays at the repo root.
affects: [plugin, distribution]
supersedes: [D-0007]
superseded_by:
tickets: [T-0010]
---

## Context

The CLI, the dashboard and the public site share the doc format, the export
contract and these docs. D-0007 made the repo root the plugin itself, which
leaves no room for other packages.

## Decision

| Path | Holds |
| ---- | ----- |
| `cli/` | `docket_ship.py`, `CONVENTIONS.md`, `skills/`, `hooks/`, `tests/`, `.claude-plugin/plugin.json` |
| `dashboard/` | The team dashboard |
| `site/` | The public site |
| `.claude-plugin/marketplace.json` | One entry, `source: "./cli"` |
| `docs/` | One docs tree for the whole repo |

The move happens as the first step of dashboard work, not before.

## Consequences

- The install command stays `/plugin install docket-ship --marketplace tralk331/docket-ship`.
- Skills still find the script two folders above their own base directory.
- Every commit to `main` still releases the plugin; `plugin.json`'s version
  moves with the script's `VERSION`.
- The README's paths and the CI commands change with the move.
