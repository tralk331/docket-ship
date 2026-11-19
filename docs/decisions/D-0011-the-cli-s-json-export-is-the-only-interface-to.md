---
id: D-0011
type: decision
title: The CLI's JSON export is the only interface to other tools
status: accepted
date: 2026-11-19
summary: The dashboard and any other tool read `docket-ship export --json`; nothing else parses doc headers.
affects: [export, dashboard]
supersedes: []
superseded_by:
tickets: [T-0009, T-0011]
---

## Context

Doc headers are a strict YAML subset parsed in-house (D-0003). A dashboard
written in another language would need its own parser, and two parsers drift:
the problem the tool exists to solve.

## Decision

`docket_ship.py` gains an `export --json` command that prints every doc's
header, its links and the check results. The dashboard reads only that output.

## Consequences

- One parser, in the CLI. The dashboard can use any language or stack.
- The export's shape is a public contract and carries its own `format` version,
  alongside the conventions version.
- The dashboard needs Python 3.8+ wherever it runs the export.
