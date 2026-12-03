---
id: D-0021
type: decision
title: The self-hosted dashboard reads local checkouts as they are and never pulls
status: accepted
date: 2026-12-03
summary: The config lists local checkouts, which the dashboard re-reads as they are; it never clones, fetches or pulls, and keeping them current is the host's job.
affects: [dashboard]
supersedes: []
superseded_by:
tickets: [T-0011, T-0012]
---

## Context

D-0010 has the dashboard read repos "from git (clone or pull)". Since then the
demo reads each visitor's repos as GitHub tarballs (D-0015, D-0017), so
pulling only concerns the self-hosted dashboard. There it would need git
credentials for private repos, a writable disk, and handling of failed or
diverged pulls, while the team running it already has checkouts and its own
ways to update them.

## Decision

- The config lists local checkouts by path. The dashboard re-reads each one
  as it is on disk every `refreshMinutes`; it never clones, fetches or pulls.
- It reads the checkout's branch and commit for display.
- This replaces only D-0010's "clone or pull"; the repo stays the source of
  truth and the dashboard stays read-only.

## Consequences

- The dashboard needs no git credentials and writes nothing, not even to
  `.git`.
- A checkout is only as fresh as the host keeps it, for example with a
  scheduled `git pull`; the self-hosting docs must say so (T-0012).
- The Projects view shows when each checkout was last read and at which
  commit, not when it was last pulled.
