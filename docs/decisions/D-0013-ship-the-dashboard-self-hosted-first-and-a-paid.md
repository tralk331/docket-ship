---
id: D-0013
type: decision
title: Ship the dashboard self-hosted first and a paid hosted version later
status: accepted
date: 2026-11-19
summary: The dashboard is released as something a team runs itself; a paid hosted version is built only once self-hosted use proves demand.
affects: [dashboard]
supersedes: []
superseded_by:
tickets: [T-0012, T-0014]
---

## Context

Teams that keep docs in their own repos (D-0010) may not want to give a third
party access to them. Running a hosted service costs money and support time
before anyone has asked for it.

## Decision

- The dashboard ships as a self-hosted package that a team points at its repos.
- A paid hosted version is a later product, built on the same dashboard, once
  self-hosted teams show demand.
- A public site presents the CLI, plugin and self-hosted dashboard.

## Consequences

- The dashboard needs no accounts or billing at first; access control is the
  host's job.
- The hosted version will need repo access through a git provider app, plus
  accounts and billing. None of that is designed yet.
