---
id: T-0011
type: ticket
title: Build the read-only team dashboard
status: open
summary: A web app in dashboard/ that pulls a list of repos, runs the export on each and shows the views in the dashboard spec.
specs: [dashboard]
decisions: [D-0009, D-0010, D-0011, D-0014]
blocked_by: [T-0010]
---

## Done when

- Given a config listing repos, it pulls each one and runs the export.
- It shows the Projects, Tickets, Decisions and Project views from the
  `dashboard` spec.
- It reads nothing from the repos except the export output.
- It is tried on this repo and at least one other real project.
