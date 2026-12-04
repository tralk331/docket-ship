---
id: T-0014
type: ticket
title: Build the public site
status: done
summary: A site in site/ that presents the CLI, the plugin and the self-hosted dashboard to teams.
specs: [site]
decisions: [D-0009, D-0013, D-0024]
blocked_by: [T-0011]
---

## Done when

- The site explains the doc model (specs, decisions, tickets), the plugin
  install and the self-hosted dashboard, aimed at teams.
- It shows the dashboard running on a real project.
- It is deployed and linked from the README.
- It is a workspace in the root `package.json` and takes its tokens, fonts
  and generic parts from `@docket-ship/ui`, adding shared parts there rather
  than in `site/`.

## Outcome

The site is deployed at docketship.app and linked from the README: a home page with the hero drawing, the plan-chest motion and a dashboard screenshot, and 11 docs pages from `site/content/docs/`.
