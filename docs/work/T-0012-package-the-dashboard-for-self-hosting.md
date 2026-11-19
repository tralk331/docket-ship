---
id: T-0012
type: ticket
title: Package the dashboard for self-hosting
status: open
summary: A one-step way for a team to run the dashboard on its own server, with private repo access documented.
specs: [dashboard]
decisions: [D-0013]
blocked_by: [T-0011]
---

## Done when

- A team can start the dashboard with one command (for example a container
  image) and a config file.
- Private repos work through a deploy key or token, documented.
- The docs say how often it pulls and how to put it behind the team's own
  access control.
