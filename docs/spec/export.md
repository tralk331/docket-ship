---
id: export
type: spec
title: The JSON export
status: active
summary: docket-ship export --json prints every doc's header, links and the check results; it is the only interface for other tools.
---

# The JSON export

## Command [D-0011]

`docket-ship export --json` prints one JSON object to stdout and exits 0, even
when the check finds errors (they are part of the output). `--json` is
required, so a later format never changes what plain `export` means. The
command is `export_command` in [commands.rs](../../cli/crates/core/src/commands.rs),
and the object is built by `export` in
[export.rs](../../cli/crates/core/src/export.rs). Other tools,
including the dashboard, read this and never parse doc files themselves.

The core's WebAssembly build returns the same object from a function call,
for the files it is handed; the dashboard uses that instead of the command
[D-0017].

## Shape

| Key | Holds |
| --- | ----- |
| `format` | Integer version of this shape (`EXPORT_FORMAT`); changes only when a key is removed or changes meaning |
| `conventions` | The conventions version the project's copy declares, such as `v1` |
| `tool_version` | The script's `VERSION` |
| `docs` | One object per doc: every header key, plus `path` (relative to the project root) and `cites` (sorted ids cited in the body, other than the doc's own; backticked ids are examples and are left out, as in `check`) |
| `issues` | One object per check finding: `path`, `line`, `level`, `message` |
| `people` | The `people` list from `docket-ship.cfg`, empty when unset [D-0014] |

Header lists stay lists and empty values are `null`. Keys within a doc follow
the header order. A ticket's `assignee`, `priority` and `labels` appear only
when its header sets them; a reader treats a missing `priority` as `normal`
[D-0014].
