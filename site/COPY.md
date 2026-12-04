# Site copy (draft for T-0014)

The copy for the public site, page by page, in the order of the
[site spec](../docs/spec/site.md). Lines starting with `Layout:` describe
placement and are not shown. Command output is real output of v0.5.0.

---

## Home

### Masthead

Wordmark `docket-ship` · Docs · Dashboard · GitHub

### Hero

Layout: text on the left, the drawing on the right from `xl` up; above it below that.

# Your repo is the tracker.

docket-ship keeps your specs, decisions and tickets as markdown files in the
project's git repo, and checks that they agree with each other and with the
code. Claude reads them before it writes code. Your team sees every project
on one dashboard.

[Get started](/docs/getting-started) (button) · [See the dashboard](https://dashboard.docketship.app)

Layout: a drawing of one doc set. The `orders` spec sheet, decision
`D-0014` "Orders take no payment in v1" and ticket `T-0031` "Build order
flow v1", joined by leaders with balloons 1 and 2. A check sheet under the
spec holds the real output for this set:

```
$ docket-ship check
docket-ship: 0 errors, 0 warnings in 3 docs
```

Caption: The checker runs after every doc edit in Claude Code, and in CI.

Notes: 1 The spec cites the decision. 2 The ticket names its spec.

### Why I made it

Label: WHY IT EXISTS

I've worked on a lot of projects, and the same problems kept coming up on
every one. It was hard to tell what was in progress and what was left.
Decisions got made and then lost, and later nobody could say why things
were the way they were.

The tracker was part of the problem. It keeps work in a database next to the
code, the design lives somewhere else again, and over time they stop
matching. So I made docket-ship to keep all of it in the repo. A decision
lands in the same commit as the code it caused, `git log` is the history,
and a branch carries its own tickets.

### The doc model

Label: THREE KINDS OF DOC

Docs go stale when one file has to hold the design, its history and the
to-do list. docket-ship gives each of those its own kind of doc.

Layout: a three-cell title block.

| Spec | Decision | Ticket |
| ---- | -------- | ------ |
| How the system works today. Edited in place, so it is always current. | One choice: the context, what was chosen, and what follows. Frozen once accepted. To change course, write a new one that supersedes it. | Work that isn't done yet: features, bugs, missing tests, open questions. Closed with one line on what shipped. |
| `docs/spec/orders.md` | `D-0014` | `T-0031` |

They link by id. A spec cites the decision behind each choice, like
`Orders take no payment. [D-0014]`, and a ticket lists the specs it builds.
`docs/INDEX.md` lists every doc in one line, so an agent reads the index and
opens only what it needs.

[How the doc model works](/docs/doc-model)

### The checker

Label: WHAT CHECK CATCHES

`docket-ship check` reads every doc and prints one line per problem, with the
file and line. It exits 1 on errors, so it can fail a build.

Layout: beside the register rows, a drawing of `T-0031` blocked by a
missing `T-0029`, with the real output:

```
$ docket-ship check
docs/work/T-0031-build-order-flow-v1.md:1: error: 'blocked_by' lists T-0029, which is not a known ticket
docket-ship: 1 error, 0 warnings in 3 docs
```

Then register rows.

- A ticket blocked by a ticket that doesn't exist.
- A spec that still cites a superseded decision.
- An accepted decision that was edited instead of replaced.
- A decision that shapes a spec the spec never cites.
- A code comment that names `D-0042` when there is no `D-0042`.
- A spec that names a file or function the code no longer has.
- A spec that talks about status or history ("not built yet", "previously").

[Every rule check applies](/docs/checks)

### Claude Code

Label: BUILT FOR CLAUDE CODE

One command installs the plugin:

```
/plugin install docket-ship --marketplace tralk331/docket-ship
```

It adds four skills and a hook. The hook runs the checker after every doc
edit and only speaks up when something is wrong, so Claude fixes it in the
same turn.

Layout: register rows, the skill name in mono.

| Skill | Does |
| ----- | ---- |
| `/decide` | Records a decision and updates every spec it affects in the same change. |
| `/ticket` | Opens, starts, assigns, closes and drops tickets. Before closing, it checks the "Done when" list against the code. |
| `/docs-audit` | Reads the specs against the code and reports what the checker can't see, such as a route that behaves differently from its spec. |
| `/docs-migrate` | Turns an existing docs folder, ADRs or a long README into specs, decisions and tickets. |

You can also just say what happened. "We decided orders take no payment in
v1" is enough for Claude to record it.

[Using the plugin](/docs/plugin)

### The dashboard

Label: THE DASHBOARD

A checkout shows one project. The dashboard reads all of your team's repos
and answers four questions across them: what is open, what is in progress,
what is blocked, and what was decided recently. Leads and PMs see the state
of every project without git or a terminal.

Layout: three facts as a title block, then the screenshot.

| Read-only | Self-hosted | No accounts |
| --------- | ----------- | ----------- |
| It never writes to a repo, so it can't disagree with one. | Run it on your own machine or server. | Nothing to sign into, and no database of its own. |

Screenshot: the Overview on docket-ship's own docs.
Caption: The overview of docket-ship's own docs, read from this repo.

[Open the demo dashboard](https://dashboard.docketship.app) · [Host your own](/docs/dashboard)

The demo shows your own repos. Sign in with GitHub and pick the ones to
show. It only asks for read access.

### Install

Label: INSTALL

Layout: two columns.

**In Claude Code**

```
/plugin install docket-ship --marketplace tralk331/docket-ship
```

The plugin downloads the binary it needs and checks it against published
SHA-256 sums.

**Anywhere else**

One binary with no dependencies, for macOS, Linux and Windows. Download it
from the [latest release](https://github.com/tralk331/docket-ship/releases/latest),
or build it with `cargo install docket-ship`.

Then, in a project:

```
docket-ship init
docket-ship new decision "Use Postgres" --affects storage
docket-ship check
```

[Read the getting started guide](/docs/getting-started)

### Footer

`docket-ship` v0.5.0 · Docs · Dashboard · GitHub · Releases · MIT license

---

## Docs: Getting started

Route: `/docs/getting-started`

# Getting started

This guide sets up docket-ship in a project and walks through a first spec,
decision and ticket. With the plugin you rarely type these commands, because
the skills run them. They are shown here so you can see what each step does.

## 1. Install

**In Claude Code**, run:

```
/plugin install docket-ship --marketplace tralk331/docket-ship
```

Answer `y` to add the marketplace, then pick a scope. User scope makes the
plugin available in every project. When Claude Code starts, the plugin
downloads the `docket-ship` binary of its own version from GitHub and checks
it against the SHA-256 sums it ships with.

**Without Claude Code**, download the binary for your platform from the
[latest release](https://github.com/tralk331/docket-ship/releases/latest):

| Platform | File |
| -------- | ---- |
| Linux x64 | `docket-ship-linux-x64` |
| Linux arm64 | `docket-ship-linux-arm64` |
| macOS Apple silicon | `docket-ship-macos-arm64` |
| macOS Intel | `docket-ship-macos-x64` |
| Windows x64 | `docket-ship-windows-x64.exe` |

Rename it to `docket-ship` (`docket-ship.exe` on Windows) and put it on your
`PATH`. On macOS and Linux, make it executable with `chmod +x docket-ship`.
If you have Rust, `cargo install docket-ship` does the same.

Check that it runs:

```
$ docket-ship --version
docket-ship 0.5.0
```

## 2. Set up the project

From the root of your repo:

```
$ docket-ship init
created docket-ship.cfg
wrote docs/CONVENTIONS.md
wrote docs/INDEX.md
```

| File | What it is |
| ---- | ---------- |
| `docket-ship.cfg` | Settings: where the docs are, and which folders hold code |
| `docs/CONVENTIONS.md` | The rules, for people and agents. Don't edit it; `docket-ship init --update` refreshes it |
| `docs/INDEX.md` | One line per doc. Generated, never edited by hand |

`init` also prints a short section for your `CLAUDE.md` or `AGENTS.md`. Add
it, so agents know where to start:

```
## Docs

Docs follow `docs/CONVENTIONS.md` (docket-ship): specs hold the current design,
decisions are frozen records, tickets hold all unfinished work. Start at
`docs/INDEX.md`. After changing docs, run `docket-ship check`.
```

Then tell the checker where your code is, so it can catch specs that name
files or functions that no longer exist. In `docket-ship.cfg`:

```
code: [src]
```

## 3. Write a spec

A spec describes one area of the system as it works now.

```
$ docket-ship new spec orders "Orders"
created docs/spec/orders.md (orders); index updated
```

Open `docs/spec/orders.md`, give it a one-line `summary`, and describe the
design below the header. Keep it to the current state: no "previously", no
"not built yet". History goes in decisions and unfinished work in tickets.

## 4. Record a decision

```
$ docket-ship new decision "Orders take no payment in v1" --affects orders
created docs/decisions/D-0001-orders-take-no-payment-in-v1.md (D-0001); index updated
```

Fill in its three sections: Context (what forces the choice), Decision (what
you do) and Consequences (what follows). Once the choice is made, set
`status: accepted`. The index shows each doc's status, so regenerate it
after editing a header by hand:

```
$ docket-ship index
wrote docs/INDEX.md
```

Now run the checker:

```
$ docket-ship check
docs/spec/orders.md:1: warning: D-0001 affects this spec but is not cited in it
docket-ship: 0 errors, 1 warning in 2 docs
```

The decision says it shapes the orders spec, but the spec doesn't mention it
yet. Add the citation where the spec describes that choice:

```
Orders take no payment. [D-0001]
```

From now on, D-0001 doesn't change. If you change your mind, write a new
decision with `--supersedes D-0001`, then run
`docket-ship supersede D-0001 D-0002`. It lists every spec paragraph that
cites the old one, so you can update them in the same commit.

In Claude Code you can skip the commands and say "we decided orders take no
payment in v1". The `/decide` skill writes the decision and updates the spec.

## 5. Open a ticket

```
$ docket-ship new ticket "Build the order form" --specs orders --decisions D-0001
created docs/work/T-0001-build-the-order-form.md (T-0001); index updated
```

Under `## Done when`, list what has to be true for the work to count as done,
as items someone could check. When it ships, set `status: done` and add one
line under `## Outcome` saying what shipped.

## 6. Check and commit

```
$ docket-ship check
docket-ship: 0 errors, 0 warnings in 3 docs
```

`check` exits 1 when there are errors, and with `--strict` on warnings too.
If it says `docs/INDEX.md` is out of date, run `docket-ship index`. In Claude
Code the plugin's hook does that for you.

Commit the docs with the code they describe. The decision, the spec it
changed and the code that follows from it go in one commit.

## Next

- Already have docs, ADRs or a long README? [Move them over](/docs/migrate).
- Working with others? [Assignees, priorities and labels](/docs/teams).
- Fail the build when docs break: [checking docs in CI](/docs/ci).
- See every project in one place: [hosting the dashboard](/docs/dashboard).

---

## Docs: the other pages

Each page below has its opening paragraph written and its sections listed.
The reference pages are generated (see the spec), so only their intros are
written here.

### The doc model (`/docs/doc-model`)

docket-ship has three kinds of doc, each holding one sort of information. A
spec says how the system works now. A decision says why one choice was made.
A ticket says what is left to do. Because each fact has one home, a change
touches a known set of files, and the checker can tell when they disagree.

Sections:
- Specs: one area each, edited in place, current state only, cite decisions inline.
- Decisions: Context, Decision, Consequences; frozen once accepted; superseding one.
- Tickets: Done when, Outcome, `blocked_by`; specs don't list tickets, the index does.
- Ids and links: `D-0001`, `T-0001`, spec slugs; ids in backticks are examples.
- The index: one line per doc, generated; why agents start there.
- Five rules that keep docs current: the numbered rules from the conventions.

### The Claude Code plugin (`/docs/plugin`)

The plugin gives Claude the docket-ship workflow. It adds four skills and a
hook that runs the checker after every edit to a doc. You don't need to
install anything else: it downloads the binary of its own version and checks
it before use.

Sections:
- Installing, and choosing a scope.
- Each skill: when Claude uses it, what it changes, what it reports.
- The hook: what runs, what Claude sees, and that a clean check stays silent.
- How the binary is downloaded and verified; using a `docket-ship` on `PATH` offline.
- Updating the plugin, and `docket-ship init --update` for the conventions copy.

### Moving existing docs (`/docs/migrate`)

If your project already has design docs, ADRs or a long README, the
`/docs-migrate` skill sorts them into specs, decisions and tickets. It shows
you the plan before it writes anything, and it fixes the references to the
old files when it's done.

Sections:
- What goes where: current design, reasons, unfinished work, history.
- Dating old decisions: `date` as precise as known, `recorded` for today.
- Coding rules stay in `CLAUDE.md` or `AGENTS.md`.
- Fixing references in code comments, which the checker then keeps valid.

### Working as a team (`/docs/teams`)

Tickets have three optional fields for teams: who does the work, how urgent
it is, and free labels for grouping. A solo project leaves them out.

Sections:
- `people` in `docket-ship.cfg`, and `assignee`.
- `priority`: `urgent`, `high`, `normal`, `low`, and how open tickets sort.
- `labels`, and the warning for near-duplicate labels.
- Filtering: `docket-ship list tickets --assignee anna --open`.
- Branches and reviews: docs change in the same pull request as the code.

### Checking docs in CI (`/docs/ci`)

`docket-ship check` exits 1 when the docs have errors, so a CI job can fail a
pull request that breaks them. Pin the version you use, so a new release
doesn't change the rules under you.

Sections:
- A GitHub Actions step (the snippet from the README, at the current version).
- `--strict`: when to fail on warnings too.
- Other CI systems: download the binary, run `check`.

### Hosting the dashboard (`/docs/dashboard`)

The dashboard is a web app your team runs on its own machine or server. It
reads a list of local checkouts and shows their specs, decisions and tickets
in one place. It never writes to a repo and has no accounts, so access is
whatever your hosting allows.

Sections:
- What it shows: the four views and the four questions.
- Requirements and setup: Node, Rust with the wasm target, `npm install` at the repo root.
- `dashboard.config.json`: repos, paths, `refreshMinutes`, file links.
- Keeping checkouts current: it never pulls, so schedule a `git pull`.
- Running in production: `npm run build`, `npm start`, putting it behind your own access control.
- The demo mode with a GitHub App, for a public instance.

### Doc headers (`/docs/headers`), generated

Intro: Every doc starts with a header in a small subset of YAML. These are
the keys each kind of doc takes.

### Commands (`/docs/commands`), generated

Intro: `docket-ship` is one binary. These are all of its commands.

### Configuration (`/docs/configuration`)

Intro: `docket-ship.cfg` sits at the root of the project and uses the same
syntax as doc headers. Every key is optional.

Sections: `docs`, `code`, `extensions`, `symbols`, `history_phrases`,
`people`, each with its default and an example.

### What check verifies (`/docs/checks`), generated

Intro: Every rule `docket-ship check` applies, with its level. Errors fail
the run; warnings fail it only with `--strict`.
