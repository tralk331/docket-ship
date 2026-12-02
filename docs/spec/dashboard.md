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

- The dashboard is configured with a list of git repos (URL, branch, and
  credentials when the repo is private).
- For each repo it clones or pulls, runs `docket_ship.py export --json` on the
  checkout, and stores the latest result.
- It never writes to a repo and has no ticket storage of its own. Every change
  to a doc happens in the repo.

## Views

| View | Shows |
| ---- | ----- |
| Projects | One row per repo: open and doing ticket counts, check errors and warnings, last pull time |
| Tickets | Every open ticket across projects, filterable by project, status, spec, assignee, priority and label, sorted by priority, with `blocked_by` chains [D-0014] |
| Decisions | Recent decisions across projects, newest first, with what they supersede |
| Project | One repo's index: specs with their open tickets, decisions, tickets |

## Running it [D-0013]

The dashboard ships as a self-hosted package that a team runs on its own
machine or server. It has no accounts; access control is left to whoever
hosts it.
