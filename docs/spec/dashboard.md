---
id: dashboard
type: spec
title: The team dashboard
status: draft
summary: A self-hosted, read-only web view of every project's specs, decisions and tickets, built from the CLI's JSON export of each repo.
---

# The team dashboard

## Who it is for [D-0009]

A small team with several projects in shared git repos. It answers: what is
open, what is in progress, what is blocked, and what was decided recently,
across all of the team's projects.

## Where the data comes from [D-0010] [D-0011]

- The self-hosted dashboard is configured with a list of local checkouts
  (`dashboard.config.json`: name, path, and optional links to the repo's web
  host). Every `refreshMinutes` it exports each checkout as it is on disk,
  with its branch and commit, and keeps the latest result. It never clones,
  fetches or pulls; keeping checkouts current is the host's job [D-0021].
- It exports by calling the Rust core's WebAssembly build in-process, handing
  it the repo's files through the core's file interface: reads below a local
  checkout's root that refuse any path outside it, or a downloaded repo held
  in memory. The export needs no Python and starts no process, so it runs on
  serverless hosts such as Vercel [D-0017].
- Its build compiles that module from `cli/` with `cargo` and `wasm-bindgen`,
  whose version must match `cli/Cargo.lock`, into a git-ignored folder; on
  Vercel the build first installs Rust and that `wasm-bindgen` [D-0020].
- It never writes to a repo and has no ticket storage of its own. Every change
  to a doc happens in the repo.

## Views

| View | Shows |
| ---- | ----- |
| Projects | One row per repo: open and doing ticket counts, check errors and warnings, branch, commit and last read time [D-0021] |
| Tickets | Every open ticket across projects, filterable by project, status, spec, assignee, priority and label, sorted by priority, with `blocked_by` chains [D-0014] |
| Decisions | Recent decisions across projects, newest first, with what they supersede |
| Project | One repo's index: specs with their open tickets, decisions, tickets |

Its design tokens, fonts, base styles and generic parts (title blocks, labels,
frames, page heads, the masthead bar and its tabs) come from `@docket-ship/ui` in
`packages/ui`, which the public site shares [D-0024].

## Running it [D-0013]

The dashboard ships as a self-hosted package that a team runs on its own
machine or server. It has no accounts; access control is left to whoever
hosts it.

## The demo site [D-0015]

The public demo has no repo list of its own. Each visitor brings theirs:

- Repo access comes from a GitHub App with read-only Contents and Metadata
  permissions. An org admin installs it on the repos it may read; each team
  member signs in with GitHub separately and picks repos from the app's
  installations.
- The access token, refresh token and chosen repos live in an
  `HttpOnly; Secure; SameSite=Lax` cookie. The server exchanges and refreshes
  tokens with the app's secret and never stores or logs them. There are still
  no accounts; signing out clears the cookie.
- On each request the server asks GitHub for the branch's commit with the
  visitor's token, which proves access, then serves the export cached for that
  sha, or fetches the tarball at that sha, unpacks it in memory, exports it
  and caches the result [D-0017]. A cached export is never served without
  that check.
- It runs on Vercel: `docket-ship-dashboard/scripts/vercel-output.mjs` turns the build into
  Vercel's Build Output API layout, with the server bundled into one Node
  function that needs no `node_modules` [D-0017].
