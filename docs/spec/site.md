---
id: site
type: spec
title: The public site
status: active
summary: A home page that presents docket-ship to teams, docs with a getting started guide, and a link to the demo dashboard; Solid 2 in site/, sharing the dashboard's design.
---

# The public site

The site presents the doc model, the Claude Code plugin and the self-hosted
dashboard to small teams [D-0009] [D-0013]. It is a Solid 2 app in `site/`,
a workspace of the repo's npm workspace, and takes its tokens, fonts and
generic parts, the masthead included, from `@docket-ship/ui` [D-0024].

Its pages hold no per-visitor data, so they are rendered once, at build
time: the build renders every page through Solid's server renderer into
static HTML that search engines read without running scripts, and each page
hydrates in the browser. Serving the site needs no server; it is served
at `https://docketship.app`.

## Routes

| Route | Page |
| ----- | ---- |
| `/` | Home |
| `/docs` | The docs index: every page by group, with its one-line description |
| `/docs/<page>` | One docs page (below) |

The masthead on every page holds the wordmark (home), **Docs**, **Dashboard**
(the demo dashboard at `https://dashboard.docketship.app`, opening in the same
tab) and **GitHub**. The demo asks visitors to sign in with GitHub and pick
their own repos [D-0015], and the site says so next to its link.

## Home

One column of framed sheets on the film ground, at most 84rem wide. Each
section is a sheet with a Label head, in this order:

| Section | Holds |
| ------- | ----- |
| Hero | Headline, the lede, **Get started** (the filled button) and **See the dashboard**. Beside it from `xl` up, under it below: a drawing of one doc set (a spec, the decision it cites, the ticket that builds it) joined by leader lines at their ids, with the real `docket-ship check` output for that set |
| The problem | The problem teams have with tracking progress and decisions (unclear status, lost reasons, a tracker that drifts from the code) and how keeping them in the repo answers it |
| The doc model | A three-cell title block (Spec, Decision, Ticket): what each holds and how it changes, and one line on how they link by id |
| The checker | A drawing of a ticket blocked by a ticket that doesn't exist, with the real error `check` prints for it, and a register of what `check` catches, one row each, linking to the checks page |
| Claude Code | The install command, the four skills as register rows, the hook in one sentence |
| The dashboard | The four questions it answers, three facts (read-only, self-hosted, no accounts), a screenshot of it on this repo's docs, links to the demo and to the hosting guide, and a line saying the demo asks for GitHub sign-in |
| Install | Two columns: in Claude Code, and anywhere else; then three commands and a link to getting started |

The footer lists Docs, Dashboard, GitHub, Releases, the license and the
current version.

## Docs

A sidebar of pages under Label-style group heads, then the page at most 68ch
wide, and from `xl` the page's sections beside it. Below `lg` the sidebar
becomes a "Contents" disclosure under the masthead. Each page ends with previous and next links and "Edit this page on
GitHub".

| Group | Page | Route |
| ----- | ---- | ----- |
| Start | Getting started | `getting-started` |
| Start | The doc model | `doc-model` |
| Guides | The Claude Code plugin | `plugin` |
| Guides | Moving existing docs | `migrate` |
| Guides | Working as a team | `teams` |
| Guides | Checking docs in CI | `ci` |
| Guides | Hosting the dashboard | `dashboard` |
| Reference | Doc headers | `headers` |
| Reference | Commands | `commands` |
| Reference | Configuration | `configuration` |
| Reference | What check verifies | `checks` |

The reference pages are built from the files that already state those facts,
so the site cannot drift from the tool: Doc headers and Commands from the
"Frontmatter" and "Commands" sections of `cli/crates/core/CONVENTIONS.md`,
and What check verifies from `docs/spec/checks.md`, with its decision ids
linked to the repo.

## Voice

- Plain, short sentences that state facts, as in the README and the
  conventions. No marketing adjectives.
- No em dashes. Use a full stop, a colon or a comma.
- Commands, paths and ids in code formatting.
- Command output shown on the site is real output of the current release.
- No invented numbers, adopters or quotes.
- No first person. The site describes the problem and the tool, not its
  author.
