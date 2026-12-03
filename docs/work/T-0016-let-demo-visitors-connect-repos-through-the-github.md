---
id: T-0016
type: ticket
title: Let demo visitors connect repos through the GitHub App
status: done
summary: Register the GitHub App and add sign-in, repo picking and per-visitor repo reading to the dashboard for the demo site.
specs: [dashboard]
decisions: [D-0015]
blocked_by: [T-0011]
---

## Done when

- A GitHub App with read-only Contents and Metadata is registered, and its
  client id and secret come from environment variables.
- A visitor can sign in with GitHub, pick repos from the app's installations,
  and see them in every view, with nothing stored on the server.
- Tokens are refreshed when they expire, and signing out clears the cookie.
- Each request checks access with the visitor's token before serving a
  cached export, and tokens never appear in logs.
- Tried with a private repo in an org and a public repo of a second user.

## Outcome

The demo signs visitors in with the GitHub App, lists the repos its
installations can read on `/connect`, and reads them per visitor; tried on the
Vercel deployment. `GH_APP_SLUG` is required, so the install link always
works.
