---
id: D-0015
type: decision
title: The demo dashboard reads repos through a GitHub App with the token kept in the visitor's browser
status: accepted
date: 2026-12-03
summary: A public demo lets visitors sign in with a GitHub App and view their own repos; the token lives in an HttpOnly cookie and is never stored on the server, so there are no accounts.
affects: [dashboard]
supersedes: []
superseded_by:
tickets: [T-0016]
---

## Context

A public demo should let anyone point the dashboard at their own repos without
registering an account with us. The server must read the repos to run the
export (D-0011), so it needs a token from each visitor. A pasted personal
access token is simplest, but covers one owner per token, needs org approval
and is a poor first impression. An OAuth App's `repo` scope grants write access
to every private repo.

## Decision

- Repo access comes from a GitHub App with read-only Contents and Metadata
  permissions, from the first release of the demo. Visitors sign in with
  GitHub (web flow with `state` and PKCE) and get a user-to-server token.
- An org admin installs the app once on the repos it may read; each team
  member then signs in on their own. The token reaches only repos that both
  the user and the installation can read.
- The access token, refresh token and the visitor's chosen repos are kept in
  an `HttpOnly; Secure; SameSite=Lax` cookie. The server exchanges and
  refreshes tokens with the app's secret but never stores or logs them.
- Per request, the server asks GitHub for the branch's commit with the
  visitor's token, which also proves access, then serves the export cached
  for that sha or fetches the tarball at that sha, runs the export and caches
  it. A cached export is never served without that check.

## Consequences

- No accounts and no token storage; signing out clears the cookie.
- Visitors must trust the demo server with a read-only, short-lived token.
- API calls count against each visitor's own rate limit.
- We register and run a GitHub App, holding its client secret as a server
  environment variable.
- Self-hosted dashboards keep reading the repos listed in their config file;
  only the demo uses the app.
- Other git hosts are not supported in the demo.
