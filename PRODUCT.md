# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Small teams (D-0009) whose projects live in shared git repos. A solo developer counts as a team of one and keeps working with the CLI and plugin, with no dashboard.

The dashboard is for two kinds of reader, equally:

- **Engineers on the team.** They use the CLI and the Claude Code plugin and know how specs, decisions and tickets fit together. Each checkout shows them only one project, so they come to the dashboard for the view across repos.
- **Leads and PMs who don't work in the repo.** For them the dashboard is the only way to see what is open, in progress, blocked and recently decided, without git or a terminal.

The main scene is one person at a desk on a laptop or desktop monitor, checking status before picking up work or deciding what comes next. Being shared on screen in a meeting or read on a phone are not primary scenes.

## Product Purpose

docket-ship keeps a project's docs consistent across projects and over time. Docs split into **specs** (the current design), **decisions** (frozen records, replaced rather than edited) and **tickets** (all unfinished work). They are linked by ids that a checker verifies.

The product has four parts:

- `docket-ship`: one Rust binary that creates, checks, indexes and exports docs, built from a core library that also compiles to WebAssembly for the dashboard.
- A Claude Code plugin: the `/decide`, `/ticket`, `/docs-audit` and `/docs-migrate` skills, plus a hook that runs `check` after every doc edit.
- The **team dashboard** (spec `docs/spec/dashboard.md`; packaging in T-0012): a self-hosted, read-only web view of every project's specs, decisions and tickets. It answers four questions across all of a team's projects: what is open, what is in progress, what is blocked, and what was decided recently.
- A **public site** (spec `docs/spec/site.md`, T-0014): presents the doc model, the plugin install and the self-hosted dashboard to teams, with docs and a getting started guide. It links to the demo dashboard at `https://dashboard.docketship.app`.

The dashboard succeeds when someone who never opens the repo knows the state of every project, and when an engineer can see blocked chains and recent decisions across repos without cloning each one.

## Positioning

The repo is the tracker. Tickets, specs and decisions are markdown files in each project's own git repo. Agents read them, the CLI checks them, and a decision lands in the same commit as the code it caused, so `git log` is the audit trail (D-0010).

Teams mostly use Jira, Linear or GitHub Issues instead. Those trackers keep work in a separate database that drifts away from the code and the docs. docket-ship replaces them for teams who want docs and work in one place.

**Why it exists:** its author worked on many projects and ran into the same problems each time, tracking progress and keeping track of what was decided and why. docket-ship is the fix for that. The public site tells this story in the author's own voice instead of citing a pilot project.

The dashboard only reads the repos. It has no database of its own, no two-way sync and no write path, so it cannot disagree with them.

## Operating Context

- **Data flow (D-0010, D-0011, D-0021):** a self-hosted dashboard is configured with a list of local checkouts in `dashboard.config.json`. Every `refreshMinutes` it exports each one as it is on disk, through the core's WebAssembly build (D-0017, D-0020), and keeps the result in memory. It never clones, fetches or pulls: keeping checkouts current is the host's job. Its data is as fresh as its last read.
- **The demo (D-0015):** `https://dashboard.docketship.app` runs on Vercel with no repo list of its own. Visitors sign in with GitHub and pick repos the docket-ship GitHub App can read (read-only Contents); the dashboard reads each at its branch's commit. Signed-out visitors see the sign-in step. Tokens live in an encrypted cookie; there are still no accounts.
- **Dashboard views (spec `docs/spec/dashboard.md`):**
  - **Projects:** one row per repo, with open and doing ticket counts, check errors and warnings, branch, commit and the last read time.
  - **Tickets:** every open ticket across projects, filterable by project, status, spec, assignee, priority and label, sorted by priority, with `blocked_by` chains.
  - **Decisions:** recent decisions across projects, newest first, with what they supersede.
  - **Project:** one repo's index, showing specs with their open tickets, decisions and tickets.
- **Hosting (D-0013):** a team runs the dashboard on its own machine or server. It has no accounts, and access control is the host's job. A paid hosted version may come later, once self-hosted teams show demand. Its git-provider app, accounts and billing are not designed yet.
- **Expected scale:** 2–6 repos per team, tens of open tickets, and a handful of new decisions each week. It should still hold up if a team grows beyond that.

## Capabilities and Constraints

- **Vocabulary, used exactly:**
  - Spec status: `draft`, `active`, `retired`.
  - Decision status: `proposed`, `accepted`, `rejected`, `superseded`.
  - Ticket status: `open`, `doing`, `done`, `dropped`.
  - Ids: `D-0001` for decisions, `T-0001` for tickets, and a kebab-case slug for specs.
- **Optional ticket fields (D-0014):**
  - `assignee`: one name from `people` in `docket-ship.cfg`.
  - `priority`: `urgent`, `high`, `normal` or `low`. A missing priority means `normal`.
  - `labels`: free lowercase labels.
  - Open tickets sort by status (`doing` first), then priority, then id.
- **Export contract (spec `docs/spec/export.md`):** the dashboard's only input. It holds a `format` version, the conventions version, the tool version, `docs` (each with its header keys, `path` and `cites`), `issues` from the checker (`path`, `line`, `level`, `message`), and `people`.
- **Read-only:** there is no editing in the dashboard. If editing is ever added, it must produce a commit or pull request, never a database row (D-0010).
- **CLI:** offline-first, one binary with no runtime dependencies, released for macOS, Linux and Windows (current release v0.5.0). The Claude Code plugin downloads its pinned version and verifies it against committed SHA-256 sums; the dashboard runs the export through the core's WebAssembly build (D-0020).
- **Web stack:** Solid 2.0 with `@solidjs/vite-plugin` (streaming SSR, file routing, server functions, valibot env) and Tailwind CSS v4. The repo root is an npm workspace: the dashboard in `docket-ship-dashboard/`, the site in `site/`, and `packages/ui` (`@docket-ship/ui`), which holds the shared tokens, fonts, base styles and generic parts as source (D-0024). Both apps take their look from it.

## Brand Commitments

- **Name:** `docket-ship`, always lowercase and hyphenated (D-0006).
- **Voice:** follows the README and CONVENTIONS: plain, short sentences that state facts. No marketing adjectives. Commands and ids appear in code formatting, and docs cite decision ids for their claims.
- **Visual identity:** "The Drawing Register" in `DESIGN.md`, implemented in `packages/ui` and shared by the dashboard and the site. There is no logo; the wordmark is the name set in Archivo.
- **Site copy:** no em dashes; first person only for the author's own story.

## Evidence on Hand

- **This repo's own docs (`docs/`):** 7 specs, 24 decisions and 20 tickets, all real data in the export format. They are a ready dataset for the dashboard and for the site's "dashboard running on a real project" requirement (T-0014).
- **The taskwyre-web pilot (T-0002):**
  - Seven existing docs became 9 specs, 29 decisions and 13 tickets, with `check` passing.
  - An agent's entry point dropped from about 90k characters of docs to an 8.5k index plus the specs it needs.
  - This is a real result, but the public site does not cite it or name the project; it tells the author's story instead (see Positioning).
- **Missing:** there are no customer testimonials, team adopters, usage numbers, pricing or hosted-version commitments. Future work must not invent them.

## Product Principles

1. **The repo is the source of truth.** The dashboard shows what git says, as of its last read, and never suggests it can change or override the repo.
2. **Both readers, one view.** Pages must make sense to a lead who has never opened the repo, while staying exact enough for an engineer who knows every id.
3. **Answer the four questions first.** Open, in progress, blocked and recently decided, across projects, come before anything else.
4. **Freshness and health are visible.** The last read time, the commit read and check errors or warnings are part of the truth and are not hidden.
5. **Nothing extra to run or sign into.** Self-hosted, no accounts, no dependencies added to the CLI. A team member without the dashboard loses nothing.

## Accessibility & Inclusion

WCAG 2.2 AA for the dashboard and the public site: full keyboard navigation, sufficient contrast, and markup that screen readers can follow. Status, priority and check level are never shown by color alone.
