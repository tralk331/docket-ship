---
id: T-0011
type: ticket
title: Build the read-only team dashboard
status: done
summary: A web app in docket-ship-dashboard/ that reads a list of local checkouts, runs the export on each and shows the views in the dashboard spec.
specs: [dashboard]
decisions: [D-0009, D-0010, D-0011, D-0014, D-0021]
blocked_by: [T-0010]
---

## Done when

- Given a config listing local checkouts, it re-reads each one as it is and
  runs the export; it does not pull [D-0021].
- It shows the Projects, Tickets, Decisions and Project views from the
  `dashboard` spec.
- It reads nothing from the repos except the export output and each
  checkout's branch and commit.
- It is tried on this repo and at least one other real project.

## Outcome

Shipped in `docket-ship-dashboard/`: the four views over local checkouts listed in
`dashboard.config.json`, tried on this repo and taskwyre-web; pulling was
dropped (D-0021); documenting how to keep checkouts current is part of T-0012.
