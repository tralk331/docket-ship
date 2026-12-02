---
version: 1
slug: "docket-ship-dashboard-src-routes-index-tsx"
primary_target: "docket-ship-dashboard/src/routes/index.tsx"
related_targets: ["docket-ship-dashboard/src/App.tsx","docket-ship-dashboard/src/App.css"]
---

# Surface: dashboard overview (`/`)

## Scope and mode

Operate. The cross-project overview is the landing view of the team dashboard (T-0011); Tickets, Decisions and Project views inherit this world.

## Audience, job, constraints

- Engineers and leads/PMs read it equally, alone at a desk. It answers: what is open, in progress, blocked, and recently decided, across 2–6 repos.
- Must not look like Jira/Linear, and must not read as a dev tool that leads cannot follow.
- Trouble (failed pull, check errors, blocked chains) is visible where it occurs and counted, never alarming: no banners, no red floods.
- Read-only: no edit affordances anywhere.

## Chosen direction

Drawing Register (picked on the decision page; sketch `.impeccable/mocks/decision/model-pick.html`). Memorable moment: the revision cloud around what changed.

## Direction contract

THESIS: The team's work as a drawing register: each project a sheet with a title block, decisions as its revision table, open tickets as change notices. It refuses the tracker dashboard of KPI tiles, rounded cards and status pills.

OWN-WORLD: Drawing-film white ground (#fbfcfd), graphite ink (#2a2f36) for text and 1.5px sheet frames, title-block grey (#e4e8ee) for table heads, register blue (#2b5fa8) for navigation, ids and the active tab, revision red (#c8392f) only for markup: revision clouds, delta triangles, held-by and trouble text (always with a word, never colour alone). Archivo for UI, Archivo Narrow caps for title-block labels, JetBrains Mono for ids. Square corners (3px max), no shadows, cell grids instead of cards.

STORY: The visitor scans each sheet's title block (open, doing, blocked, checked, pulled, latest rev), sees what changed inside clouds, sees what is held and why, and opens a project, ticket or decision for detail.

FIRST VIEWPORT: Top bar: wordmark, tabs (Overview, Tickets, Decisions, Projects), right-aligned "read-only · N repositories · pull interval". Heading "Register" with date and the delta count of revisions since the last visit. Then one sheet per project in a three-column grid at 1440px: title block (name, branch; six labelled cells), a trouble note when the pull or check failed, the revision table (latest three decisions, supersedes noted), and change notices (open tickets, priority-sorted, held-by lines). Signature move: the revision cloud and numbered delta triangle around entries changed since the last visit.

FORM: Drawing Register, position 1 of the ordered list, taken as Impeccable's pick over the rolled assignment (position 7, The Docket); seed:b334d13b1048d122

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- "Since the last visit" needs per-browser state (local storage; no accounts per D-0013). Fallback when absent: changes in the last 7 days.
- Sheets past three projects: wrap to a second row, or narrow to two columns below 1200px; decide at build.
- Overflow of change notices per sheet: show the top five, then "+N more" linking to the project.
