---
id: D-0023
type: decision
title: Project-wide coding rules stay in the agent file, not in docs
status: accepted
date: 2026-12-03
summary: Rules such as "no any" stay in CLAUDE.md / AGENTS.md; docket-ship adds no rules kind and does not generate the agent file.
affects: [distribution, plugin]
supersedes: []
tickets: [T-0007]
superseded_by:
---

## Context

Projects have coding rules that apply everywhere ("no `any`", "forms use
TanStack Form"). They are neither the design of one area (a spec) nor one
choice with a date (a decision). The taskwyre-web pilot's `CLAUDE.md` holds
about a dozen, each with its rationale, and they were left there. The options
were to leave them there, to add a `rules` kind of doc, or to write each rule
as a decision without `affects` and generate the agent file from them.

## Decision

Project-wide coding rules stay in `CLAUDE.md` / `AGENTS.md`. docket-ship adds
no kind of doc for them and does not write the agent file, apart from the
short section `init` prints. A rule whose reasoning is worth keeping may also
get a decision, which the rule's line in the agent file cites by id.

## Consequences

- Agents already load the agent file on every session, so the rules are read
  without docket-ship's help, and nothing new has to be kept in sync.
- `check` does not verify the rules or see when they change.
- `docs-migrate` leaves coding rules in the agent file instead of turning them
  into specs or decisions.
