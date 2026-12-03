---
id: T-0012
type: ticket
title: Package the dashboard for self-hosting
status: open
summary: A one-step way for a team to run the dashboard on its own server, with keeping its checkouts current documented.
specs: [dashboard]
decisions: [D-0013, D-0020, D-0021]
blocked_by: [T-0011]
---

## Done when

- A team can start the dashboard with one command (for example a container
  image) and a config file; the package builds the core to WebAssembly or
  ships it built [D-0020].
- The docs say how to keep the checkouts current, for example a scheduled
  `git pull` with the host's own credentials for private repos, since the
  dashboard never pulls [D-0021].
- The docs say how often it re-reads checkouts and how to put it behind the
  team's own access control.
