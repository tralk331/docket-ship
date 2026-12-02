---
id: distribution
type: spec
title: How docket-ship is packaged and installed
status: active
summary: A monorepo whose cli/ folder holds the single Python file, CONVENTIONS.md and the plugin; projects keep a copy of the conventions and a docket-ship.cfg.
---

# Packaging and installation

## The repo [D-0012]

| Path | Holds |
| ---- | ----- |
| `cli/` | The tool, its conventions, tests and the Claude Code plugin |
| `dashboard/` | The team dashboard (see [dashboard](./dashboard.md)) |
| `site/` | The public site |
| `docs/` | These docs, for the whole repo |

## The tool [D-0003] [D-0006]

`cli/docket_ship.py` and `cli/CONVENTIONS.md` sit side by side. The script reads
the conventions from its own folder, so the two always travel together. Run it
as `python docket_ship.py`, `python3` or `py -3`.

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
