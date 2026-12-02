---
name: docket-ship
description: The team dashboard as a drawing register; each project a sheet with a title block, revision table and change notices.
colors:
  film: "#fbfcfd"
  sheet: "#ffffff"
  graphite: "#2a2f36"
  graphite-soft: "#565f6b"
  graphite-faint: "#7d8691"
  rule: "#9aa3ae"
  titleblock: "#e4e8ee"
  register: "#2b5fa8"
  register-tint: "#dbe6f5"
  revision: "#c0352b"
typography:
  headline:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.333
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-0.01em"
  wordmark:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
    letterSpacing: "-0.01em"
  value-count:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.556
    fontFeature: "\"tnum\""
  value-status:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.5
  nav:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  summary:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.625
  body:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
  meta:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.333
  label:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 600
    letterSpacing: "0.08em"
    fontVariation: "\"wdth\" 75"
  id:
    fontFamily: "JetBrains Mono Variable, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
rounded:
  none: "0px"
  focus: "1px"
  tab: "3px"
spacing:
  hair: "1px"
  cell-y: "6px"
  note-y: "8px"
  note-x: "10px"
  cell-x: "12px"
  section-top: "12px"
  page-x: "20px"
  heading-gap: "20px"
  sheet-gap: "24px"
  page-x-md: "32px"
components:
  tab:
    backgroundColor: "transparent"
    textColor: "{colors.graphite}"
    typography: "{typography.nav}"
    rounded: "{rounded.tab}"
    padding: "6px 12px"
  tab-hover:
    backgroundColor: "{colors.titleblock}"
    textColor: "{colors.graphite}"
  tab-active:
    backgroundColor: "{colors.register}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.tab}"
  filter-select:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.graphite}"
    typography: "{typography.nav}"
    rounded: "{rounded.none}"
    height: "32px"
    padding: "0 6px"
  filter-select-active:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.graphite}"
  label-tag:
    backgroundColor: "transparent"
    textColor: "{colors.graphite-soft}"
    rounded: "{rounded.none}"
    padding: "0 4px"
  sheet:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.none}"
  titleblock-cell:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.graphite}"
    padding: "6px 12px"
  table-head:
    backgroundColor: "{colors.titleblock}"
    textColor: "{colors.graphite-soft}"
    typography: "{typography.label}"
    padding: "4px 12px"
  register-row:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.graphite}"
    typography: "{typography.body}"
    padding: "6px 12px"
  note-trouble:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.revision}"
    typography: "{typography.meta}"
    rounded: "{rounded.none}"
    padding: "8px 10px"
  note-warning:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.graphite-soft}"
    typography: "{typography.meta}"
    rounded: "{rounded.none}"
    padding: "8px 10px"
---

# Design System: docket-ship

## Overview

**Creative North Star: "The Drawing Register"**

The dashboard reads like an engineering drawing set laid out on a light table. Each project is a sheet: a framed rectangle with a name row, a title block of labelled cells, a revision table of decisions, and a list of change notices for open tickets. Graphite ink on drawing film carries everything; register blue marks what you can follow (navigation, ids, the current view); revision red is the drafter's markup pen and appears only where something changed or is in trouble. The other views are the same drawing set seen another way: Tickets and Decisions are single long registers drawn on one sheet, Projects is a register of sheets, and each project and each document gets its own title block.

Density is that of a working document, not a marketing page: 13px rows, 11px condensed caps labels, cells divided by hairline rules, no decoration beyond the frame. Structure comes from rules and cell grids, never from cards, shadows or tinted panels. The system refuses the tracker dashboard of KPI tiles, rounded cards and status pills.

The design hook and detector run on this project, so every new surface is checked against these rules as it is written.

**Key Characteristics:**
- Framed sheets (1.5px graphite) on a near-white film ground; square corners everywhere but the 3px tabs.
- Title blocks as `<dl>` cell grids divided by 1px rules, never as stat cards.
- Condensed uppercase labels from Archivo's own width axis; JetBrains Mono for ids and paths.
- Revision red reserved for markup: clouds, delta triangles, held-by, trouble values and notes, always with words.
- Flat. No shadows, no gradients except the scallops of the revision cloud.

## Colors

A cool, nearly colourless drafting palette: graphite greys on film, one blue for the register and one red for markup.

### Primary
- **Register Blue** (`register`): navigation and identity. The active tab's fill, every decision, ticket and spec id, inline action links (breadcrumb trail, "Clear filters", "View file"), the active filter's border, the `doing` status word and the focus ring. It means "this is a reference you can follow" or "you are here".
- **Register Tint** (`register-tint`): text selection only.

### Secondary
- **Revision Red** (`revision`): the markup pen. Revision clouds, numbered delta triangles, `held by` chains (the ids in them included), the word `held`, `urgent` priority and the Urgent band head, trouble values in the title block (blocked > 0, check errors, failed read, urgent priority), trouble notes and "changed" counts. Nothing decorative is ever red.

### Neutral
- **Drawing Film** (`film`): the page ground behind the sheets, and the inset ground of code blocks inside a sheet.
- **Sheet White** (`sheet`): the sheet face, title-block cells and the masthead.
- **Graphite** (`graphite`): body text, sheet frames, the masthead's 2px bottom rule, `high` priority, quiet links (project names, assignees).
- **Graphite Soft** (`graphite-soft`): labels, dates, branch and commit, meta lines, context lines, secondary notes, warning notes, label tags, ids not in the repository, and the titles of superseded or rejected decisions and closed tickets.
- **Graphite Faint** (`graphite-faint`): defined for inert, unbuilt navigation; no surface uses it now that every view is built. Not for readable content.
- **Rule** (`rule`): the 1px dividers between title-block cells, table-head and group-head rules, idle filter-select and label-tag borders, the underline of quiet links, dashed warning-note borders, the scrollbar thumb.
- **Title-block Grey** (`titleblock`): column-head bands, row dividers inside lists, tab hover.

### Named Rules
**The Markup Pen Rule.** Revision red marks change or trouble and nothing else. If an element is red, the visitor must be able to say what changed or what is wrong, in words on the page.

**The Never Colour Alone Rule.** Every red or blue state carries a word: "held by T-0011", "urgent", "doing", "1 error", "failed 19:42". A delta triangle carries a number and a screen-reader phrase "(changed since your last visit)". Colour reinforces the word; it never replaces it, and it sits on the trouble word alone: in "open · held" only "held" is red, and in a hold chain the blocking ticket's title stays graphite soft.

**The One Blue Rule.** Register blue means a followable reference or the current location. Don't use it for emphasis, headings or decoration.

## Typography

**Body Font:** Archivo Variable (with system-ui, sans-serif), self-hosted via @fontsource-variable with the `wdth` axis.
**Label Font:** Archivo at condensed width (`font-stretch: condensed`), uppercase, tracked.
**Mono Font:** JetBrains Mono Variable (with ui-monospace, monospace), self-hosted.

**Character:** A sturdy grotesque that can narrow itself for title-block labels the way a drafting stencil does, paired with a mono for anything that is an identifier. Tabular numerals are on at the root, so counts, dates and times align.

### Hierarchy
- **Headline** (600, 1.5rem, -0.01em): the page heading ("Register", "Tickets", a project's name, a document's title, "Not found"). One per page.
- **Title** (700, 1.25rem, -0.01em): a sheet's project name. The setup and no-repositories notes use 700 at 1.125rem; a row of the Projects table uses 700 at 0.9375rem.
- **Wordmark** (700, 1.0625rem, -0.01em): `docket-ship` in the masthead, lowercase as the brand requires.
- **Value: count** (700, 1.125rem): numeric title-block values (Open, Doing, Blocked).
- **Value: status** (500, 0.9375rem): word values in the title block (Check, Read).
- **Nav** (400, 0.875rem; 600 when current): masthead tabs, the page heading's context line and breadcrumb trail, filter selects, "Clear filters".
- **Summary** (400, 0.9375rem, 1.625, max 68ch): a document's summary under its title block.
- **Body** (400, 0.8125rem, 1.5): register rows (revisions, change notices, tickets, decisions, specs, relations), empty-state lines.
- **Meta** (400, 0.75rem): dates, row meta lines (supersedes, for, held by), notes, branch and commit, the read-only meta line, decision summaries in the Decisions register (max 72ch).
- **Label** (600, 0.6875rem, 0.08em, uppercase, condensed): title-block cell labels, column heads, section, band and month heads, filter names, relation names. Priority words use the same treatment at 0.75rem and 0.06em.
- **Id** (JetBrains Mono 500, 0.75rem, register blue): decision, ticket and spec ids. Paths use mono at 0.6875rem in notes and 0.75rem in a document's File relation; ids inside a title block use 0.8125rem.

### Named Rules
**The Stencil Label Rule.** Every field name is a condensed uppercase label set from Archivo's own width axis. Don't load a separate narrow family, and don't use the label style above a heading as a decorative tag: a label names a field, a column or a sheet section.

**The Mono Means Identifier Rule.** Mono is for ids, paths, branches, commits and config text. Prose and titles never go mono.

## Layout

The page is a register: a masthead, a heading line, then sheets in an auto-fill grid (`minmax(min(24rem, 100%), 1fr)`, 24px gap, top-aligned). At 1440px that gives three columns; on a phone a single column. Page padding is 20px, rising to 32px from 768px. The page heading line holds the headline, the date and the change group (delta triangle and count), separated by a "·" from 640px; below that the separator is hidden and the change group wraps under the date. The masthead's read-only meta line ("Read-only · N repositories · read every N min") sits at its right from 1024px and prints under the page heading below that.

Inside a sheet, everything hangs from a 12px horizontal inset: the name row (10px vertical), title-block cells (6px by 12px), section heads (12px top, 4px bottom), register rows (6px by 12px). Notes sit 12px in from the sheet edges with 12px above. Register rows are fixed-column grids: a 5.25rem id column for revisions (with a date column on the right) and 4.75rem for change notices, so ids align down a sheet. Ids (with any delta triangle) are top-aligned to the first text line, so a wrapped title never pulls its id down. A sheet stretches to its content; a flexible spacer keeps its bottom margin consistent.

The title block is a grid with a 1px gap over a rule-coloured ground, which draws the cell dividers; it is bounded above and below by 1.5px graphite rules. It has three columns on an overview sheet, four on the Tickets, Decisions and document pages (two below 640px), and eight on a project page (four below 1024px, two below 640px).

The other views draw on one sheet each, capped at 72rem (the document page at 56rem): a page heading, then a frame holding, top to bottom, the filter bar, the title block, a column head and the register rows, with group heads (priority bands on Tickets, months on Decisions) between runs of rows. Every register uses the same 5.25rem id column, so ids align across views; the overview's change notices keep 4.75rem. Extra columns (Project, Assignee, Date; the Projects table's Open, Doing, Blocked, Check, Read, Latest rev) appear from 768px; below that they fold into the row's meta line, and the column head drops their labels. The project page sets its Specs and Decisions frames over its Open tickets frame in a two-column grid from 1024px, 24px apart; the document page stacks its header frame and Links frame 24px apart.

## Elevation & Depth

Completely flat. There are no shadows anywhere. Depth is drawn, not lit: the 1.5px graphite sheet frame, the 2px graphite masthead rule, 1px rule dividers and the title-block grey band are the only layering devices, and the film ground being a hair darker than the sheet face is what lifts a sheet off the page.

### Named Rules
**The Drawn Not Lit Rule.** Separate things with rules and frames. If a surface seems to need a shadow, it needs a frame or a divider instead.

## Shapes

Square. Sheets, cells, notes, table heads, filter selects, label tags and code blocks have 0 radius. Tabs take 3px, the system's maximum; the focus ring takes 1px. Line weights carry the hierarchy: 2px for the masthead base, 1.5px for sheet frames and title-block bounds, 1px for dividers and note borders. Notes use dashed borders (red for trouble, rule grey for warnings), the drafter's convention for an annotation rather than part of the drawing.

The two recurring silhouettes are markup marks: the scalloped revision cloud and the numbered delta triangle.

## Components

### Navigation (masthead tabs)
Plain and flat, on the sheet-white masthead with a 2px graphite base rule.
- **Shape:** 3px corners, 6px by 12px padding, 4px between tabs.
- **Default:** graphite text, no fill. **Hover:** title-block grey fill, 150ms colour transition (the system's only motion).
- **Current:** register blue fill, white semibold text, `aria-current="page"`. Project and document pages mark Projects as current.
- **Mobile:** the tab row scrolls horizontally; the masthead wraps.

### Page heading
The headline, then a context line in nav size, graphite soft, on the same baseline ("20 open tickets across 2 projects, by priority"; a project's branch and commit in mono; a document's type and mono id in graphite). The change group (delta triangle and "N changed since your last visit") joins it after a "·". Project and document pages put a breadcrumb trail above in nav size: register-blue underlined links separated by " / ". Below 1024px the read-only meta line prints under the heading in meta size.

### Sheet (signature container)
The unit of the register: one per project, never a card.
- **Frame:** 1.5px graphite, 0 radius, sheet white, no shadow.
- **Name row:** project name (Title, linking to its project page, underlined on hover) left; branch and commit in mono meta right, truncating.
- **Title block:** a `<dl>` of six labelled cells in three columns: Open, Doing, Blocked (count values), Check, Read, Latest rev (status values). A value is red only when it is trouble (blocked > 0, check errors, failed read). Before the first read, values show an en dash.
- **Sections:** "Revisions", "Change notices", "Closed since your last visit", each with a Label-style `h3` head and an ordered list labelled by it.
- **Empty states:** one plain sentence in graphite soft at body size ("No open tickets.").

### Revision table
- **Head:** title-block grey band, 1px rule above and below, Label-style column names (Rev, Decision, Date). Visual only; the list itself is the accessible structure.
- **Rows:** body text, 1px title-block-grey dividers, mono register-blue id top-aligned to the first line, date in meta. Non-accepted status follows the title in parentheses; supersedes appears beneath in meta.
- **Hidden changes:** when decisions the table does not list have changed, a line under the table reads "+N older decision(s) changed" in meta size, revision red.

### Change notices
- **Rows:** mono register-blue id top-aligned to the first line, title, then one meta line: priority word (`urgent` red, `high` graphite, `low` graphite soft; `normal` is never shown), `doing` in semibold register blue, `@assignee`, `held by T-xxxx` in red.
- **Overflow:** "+N more open" in meta, graphite soft, with "· K of them changed" in red when unlisted tickets changed. The list always includes every held ticket and the open ticket holding it, so the blocked count and every `held by` line trace to visible rows.
- **Closed since last visit:** the same row in graphite soft, ids not blue, every row clouded.

### Filter bar (inputs)
The only inputs in the system, at the top of the Tickets and Decisions sheets above a 1.5px graphite rule (10px by 12px padding, 12px between fields).
- **Field:** a condensed Label over a native select, 2px apart.
- **Select:** square, 32px high, 7rem to 12rem wide, sheet white, nav-size graphite text, 1px rule border. The first option names "any" in words ("Any", "Anyone", "Open or doing").
- **Active:** a register-blue border and medium-weight value, so set filters are visible at a glance. Focus is the system ring.
- **Clear:** when any filter is set, a register-blue underlined "Clear filter(s)" link closes the row.
- **Behaviour:** filters live in the URL and apply on change, with no submit button; an empty result says so in one sentence and repeats the clear link.

### Register rows (Tickets, Decisions, project and document pages)
- **Column head:** the revision-table head reused: title-block grey band, 1px rule above and below, Label column names, `aria-hidden` (the lists carry the structure).
- **Group heads:** a Label with the group's count beside it in meta graphite soft, 12px above, 1px rule below. Priority bands run Urgent, High priority, Normal priority, Low priority; only the Urgent label is revision red. Decisions group by month, newest first.
- **Ticket row:** id column, then the title and a meta line: `doing`, priority word (narrow variant only; the Tickets view groups by priority instead), project and `@assignee` (in columns from 768px on the wide variant, "unassigned" in graphite soft), "for" and the spec ids it implements, and label tags. Each hold is its own red line beneath: "held by T-0011 Build the dashboard, itself held by T-0009", ids red, the title graphite soft.
- **Decision row:** id column, title with any non-accepted status after it in parentheses, meta-size summary, then "superseded by", "supersedes" and "affects" with linked ids. Superseded and rejected titles go graphite soft. Date column from 768px.
- **Projects row:** the project name as a bold link, branch and commit in mono, spec and decision counts, a red "N changed" when it applies; from 768px the title-block values follow as right-aligned columns, below that as one meta line ("3 open · 0 doing · 1 blocked · check passes · latest D-0014") with only the trouble words red.
- **Closed tickets** on a project page fold into a `<details>` under the open list ("4 closed tickets"), rows in graphite soft with the status word on the right.

### Doc link and label tag
- **Doc link:** an id in mono register blue, underlined on hover. An id the repository does not hold drops the link and the blue (mono graphite soft) and adds a screen-reader "(not in this repository)". Runs of ids are comma-separated.
- **Label tag:** a ticket label as a 1px rule-bordered square tag, 0.6875rem graphite soft, 0 by 4px padding, linking to the Tickets view filtered by that label. Hover darkens border and text to graphite. It is a link with a plain word, never a coloured pill.

### Document page
A title block chosen by type (Status for all; Priority and Assignee for tickets, Date and Superseded by for decisions, Open tickets and Decisions counts for specs; Project last). Status reads "open · held" when held, with only "held" red; urgent priority is a red value. A summary in the Summary style sits under a 1.5px graphite rule inside the same frame. A second frame headed "Links" holds the relations as a `<dl>`: a 9rem Label column and items (id, title, status word in meta graphite soft; non-current items graphite soft), stacked below 640px. The File relation shows the mono path and, when the repository has a web URL, a register-blue "View file" link that opens in a new tab and says so to screen readers.

### Not-found and no-repositories notes
A sheet-framed paragraph (max 42rem, 20px padding) in nav size, naming what is missing in mono, with a register-blue link onward. The no-repositories note adds a bold heading and points to the overview's setup instructions.

### Notes
- **Trouble note** (failed read, check errors): 1px dashed revision-red border, red meta text, semibold heading line, issues listed with mono paths. `role="note"`.
- **Warning note** (check warnings): 1px dashed rule border, graphite-soft text, graphite semibold heading.
- On an overview sheet both show at most three issues, then "+N more"; a project page lists every issue.

### Revision cloud
The scalloped outline a drafter draws around a changed entry. It is an overlay (absolutely positioned pseudo-element, no pointer events), so it never moves layout when it appears after hydration. Scallops are 12px pitch, 6px deep, drawn as 1.25px revision-red arcs (ring between 4.25px and 5.5px radius); the overlay is inset 0 vertically and 2px horizontally, so the cloud is drawn inside the row's padding, clear of the sheet frame, the table's head rule and the text. Paired with a delta triangle and a screen-reader "(changed since your last visit)".

### Delta triangle
A solid revision-red equilateral triangle (about 1.15rem) with the change number in white Archivo 700, shrinking the numeral above 9. Sits before the id on changed rows and beside the change count in the page heading. Always decorative (`aria-hidden`); the words beside it carry the meaning.

### Setup note
For a missing or empty config: a sheet-framed block (max 42rem, 20px padding) with a bold heading, plain instructions and a film-ground mono code block with a 1px rule border.

### State vocabulary (for Tickets, Decisions and Project views)
| State | Treatment |
| --- | --- |
| open | default graphite row, no marker |
| doing | the word `doing`, semibold register blue |
| held / blocked | rows say `held by <ids>` in revision red; the count is labelled "Blocked" and is red when > 0; a document's status reads "open · held" with only "held" red |
| urgent | condensed caps `urgent` in revision red |
| high | condensed caps `high` in graphite |
| low | condensed caps `low` in graphite soft |
| normal | nothing shown |
| error | count word in red; dashed red trouble note |
| warning | count word in graphite; dashed rule-grey note |
| failed read | `failed <time>` in red; trouble note explaining which read is shown |
| changed | revision cloud + delta number + screen-reader phrase |
| proposed / superseded / rejected decision | status in parentheses after the title; superseded and rejected titles graphite soft |
| closed ticket | graphite soft row, status word on the right |

### Base surfaces
Focus is a 2px register-blue outline, 2px offset, 1px radius, on every focusable element. Selection is register tint on graphite. The scrollbar is rule on film. Links underline with a 0.2em offset: action and trail links in register blue; quiet links (a project name or assignee in a row or title block) in their text colour with a rule-grey underline. Ids and project names set as titles underline on hover only.

## Do's and Don'ts

### Do:
- **Do** frame every project-level container as a sheet: 1.5px graphite, square, sheet white, no shadow.
- **Do** present summary numbers as labelled title-block cells in a ruled `<dl>` grid.
- **Do** set every field, column and section name as a condensed uppercase label (600, 0.6875rem, 0.08em).
- **Do** set every decision and ticket id in JetBrains Mono, register blue, and keep ids in a fixed-width first column.
- **Do** mark changes with a revision cloud and a delta triangle together, plus words for screen readers.
- **Do** attach a word to every coloured state, as in the state vocabulary table.
- **Do** draw every view on a sheet: filter bar, title block, ruled column head, then rows on the shared 5.25rem id column.
- **Do** colour only the trouble word itself ("open · held": only "held" is red), and set non-accepted decision status in parentheses after the title.
- **Do** keep filters in the URL and apply them on change; mark an active filter with a register-blue border.

### Don't:
- **Don't** use KPI tiles, rounded cards or coloured status pills; states are words in a row, not badges.
- **Don't** add shadows, gradients or tinted panels to separate content; use rules and frames.
- **Don't** round anything beyond 3px, and keep 3px for tabs; selects and label tags are square.
- **Don't** use revision red for anything that is not a change or a problem, and never let colour alone carry a state.
- **Don't** use register blue for emphasis or headings; it is for references and the current location.
- **Don't** add motion beyond the 150ms colour change on tab hover until a motion rule is recorded here.
