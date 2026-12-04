---
name: docket-ship
description: The team dashboard as a drawing register; each project a sheet with a title block, revision table and change notices. The public site draws the doc set itself at a larger scale.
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
  site-display:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  site-lead:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: "-0.005em"
  site-doc-title:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  site-body:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.625
  site-doc-body:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
  site-label:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    letterSpacing: "0.08em"
    fontVariation: "\"wdth\" 75"
rounded:
  none: "0px"
  focus: "1px"
  tab: "3px"
  mark: "50%"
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
  button-primary:
    backgroundColor: "{colors.register}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.tab}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.graphite}"
    textColor: "{colors.sheet}"
  doc-sheet-head:
    backgroundColor: "{colors.titleblock}"
    textColor: "{colors.graphite-soft}"
    typography: "{typography.label}"
    height: "36px"
    padding: "0 12px"
  site-section-head:
    backgroundColor: "{colors.titleblock}"
    textColor: "{colors.graphite-soft}"
    typography: "{typography.site-label}"
    height: "40px"
    padding: "0 32px"
  balloon:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.mark}"
    size: "22px"
  copy-command:
    backgroundColor: "{colors.film}"
    textColor: "{colors.graphite}"
    rounded: "{rounded.none}"
    padding: "12px 16px"
  docs-nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.graphite}"
    typography: "{typography.nav}"
    rounded: "{rounded.tab}"
    padding: "6px 12px"
  docs-nav-item-current:
    backgroundColor: "{colors.register}"
    textColor: "{colors.sheet}"
    rounded: "{rounded.tab}"
---

# Design System: docket-ship

## Overview

**Creative North Star: "The Drawing Register"**

The dashboard reads like an engineering drawing set laid out on a light table. Each project is a sheet: a framed rectangle with a name row, a title block of labelled cells, a revision table of decisions, and a list of change notices for open tickets. Graphite ink on drawing film carries everything; register blue marks what you can follow (navigation, ids, the current view); revision red is the drafter's markup pen and appears only where something changed or is in trouble. The other views are the same drawing set seen another way: Tickets and Decisions are single long registers drawn on one sheet, Projects is a register of sheets, and each project and each document gets its own title block.

Density is that of a working document, not a marketing page: 13px rows, 11px condensed caps labels, cells divided by hairline rules, no decoration beyond the frame. Structure comes from rules and cell grids, never from cards, shadows or tinted panels. The system refuses the tracker dashboard of KPI tiles, rounded cards and status pills.

The public site (`site/`) is the same drawing set at the scale of a drawing table. Its home page is a general arrangement drawing of a doc set: a spec, the decision it cites and the ticket that builds it, drawn as sheets and joined by leader lines at their ids, then one framed sheet per section of the page. The docs are pages of one sheet each beside a page list. Both apps take their tokens, fonts and generic parts from `packages/ui` (D-0024), so a rule here holds in both unless it names one app.

The design hook and detector run on this project, so every new surface is checked against these rules as it is written.

**Key Characteristics:**
- Framed sheets (1.5px graphite) on a near-white film ground; square corners everywhere but the 3px tabs and buttons, and the round drafting marks (balloons and leader dots).
- Leader lines (1.5px graphite, orthogonal, ending in a dot) join a reference to its target, as on a drawing. The site moves like a plan chest: its drawings slide out of drawers (see Motion).
- Title blocks as `<dl>` cell grids divided by 1px rules, never as stat cards.
- Condensed uppercase labels from Archivo's own width axis; JetBrains Mono for ids and paths.
- Revision red reserved for markup: clouds, delta triangles, held-by, trouble values and notes, always with words.
- Flat. No shadows, no gradients except the scallops of the revision cloud.

## Colors

A cool, nearly colourless drafting palette: graphite greys on film, one blue for the register and one red for markup.

### Primary
- **Register Blue** (`register`): navigation and identity. The active tab's fill, every decision, ticket and spec id, inline action links (breadcrumb trail, "Clear filters", "View file"), the active filter's border, the `doing` status word and the focus ring. On the site, also the one filled button, the current docs page in the page list, link text in docs prose, previous/next titles, a hovered or focused leader and the outline of the sheet it points at. It means "this is a reference you can follow" or "you are here".
- **Register Tint** (`register-tint`): text selection only.

### Secondary
- **Revision Red** (`revision`): the markup pen. Revision clouds, numbered delta triangles, `held by` chains (the ids in them included), the word `held`, `urgent` priority and the Urgent band head, trouble values in the title block (blocked > 0, check errors, failed read, urgent priority), trouble notes and "changed" counts. On the site, only the drawing of a mistake the checker caught: the broken leader, the dashed outline where the missing doc would be, its id, and the checker's error line. Nothing decorative is ever red.

### Neutral
- **Drawing Film** (`film`): the page ground behind the sheets, and the inset ground of code blocks inside a sheet (the site's copy-command block, command output and docs code blocks included).
- **Sheet White** (`sheet`): the sheet face, title-block cells, the masthead and the site footer.
- **Graphite** (`graphite`): body text, sheet frames, the masthead's 2px bottom rule (and the site footer's 2px top rule), leader lines, dots and balloons at rest, the filled button's hover fill, `high` priority, quiet links (project names, assignees).
- **Graphite Soft** (`graphite-soft`): labels, dates, branch and commit, meta lines, context lines, secondary notes, warning notes, label tags, ids not in the repository, and the titles of superseded or rejected decisions and closed tickets.
- **Graphite Faint** (`graphite-faint`): defined for inert, unbuilt navigation; no surface uses it now that every view is built. Not for readable content.
- **Rule** (`rule`): the 1px dividers between title-block cells, table-head and group-head rules, idle filter-select and label-tag borders, the underline of quiet links, dashed warning-note borders, the scrollbar thumb.
- **Title-block Grey** (`titleblock`): column-head bands, row dividers inside lists, tab hover; on the site also the head band of every drawn sheet and the front of every section drawer, docs table heads, the border of code blocks on film, and the hover fill of page-list items, the Copy button and previous/next links.

### Browser surfaces
The site declares `color-scheme: light` and a `theme-color` of sheet white, so the browser's own chrome stays in the drawing's colours. Its favicon is the system in 32px: a sheet-white sheet in a 2px graphite frame on film, with a register-blue leader jogging out of it to a dot.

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

### Site display ramp (public site only)
The same families and roles, set larger for reading at a distance. The dashboard ramp above stays as it is; these sizes never appear in the dashboard.
- **Site display** (700, 2.75rem; 3.5rem from 768px; 3.75rem from 1280px; 1.02, -0.03em): the hero headline, one per site. No label sits above it.
- **Site lead** (500, 1.25rem; 1.375rem from 768px; 1.5, -0.005em, 34 to 44ch): the opening paragraph of a home section.
- **Site body** (400, 1.0625rem, 1.625, max 60 to 68ch): running text on the home page and a docs page's description under its title. Lists and fact values beside it use 0.9375rem.
- **Doc title** (600, 2rem, 1.25, -0.02em): a docs page's `h1`, and the docs index heading.
- **Doc body** (400, 1rem, 1.65): docs prose, its measure set by the 42rem article (about 72ch). `h2` 700 at 1.25rem (-0.01em, 1.35), `h3` 700 at 1rem.
- **Site label** (the Label at 0.8125rem): the front of a home section drawer. Every other label on the site, drawn sheets and docs included, keeps 0.6875rem.
- **Sheet title** (600, 1.0625rem) with a 0.75rem graphite-soft subline: the title row of a drawn doc sheet. Spec lines and title-block values in a drawn sheet use 0.875rem.

### Named Rules
**The Stencil Label Rule.** Every field name is a condensed uppercase label set from Archivo's own width axis. Don't load a separate narrow family, and don't use the label style above a heading as a decorative tag: a label names a field, a column or a sheet section.

**The Mono Means Identifier Rule.** Mono is for ids, paths, branches, commits and config text. Prose and titles never go mono.

**The Same World Larger Rule.** The site scales sizes, never roles: its headline is still Archivo bold, its section names are still condensed labels, its ids are still mono. A site size never leaks into the dashboard.

## Layout

The page is a register: a masthead, a heading line, then sheets in an auto-fill grid (`minmax(min(24rem, 100%), 1fr)`, 24px gap, top-aligned). At 1440px that gives three columns; on a phone a single column. Page padding is 20px, rising to 32px from 768px. The page heading line holds the headline, the date and the change group (delta triangle and count), separated by a "·" from 640px; below that the separator is hidden and the change group wraps under the date. The masthead's read-only meta line ("Read-only · N repositories · read every N min") sits at its right from 1024px and prints under the page heading below that.

Inside a sheet, everything hangs from a 12px horizontal inset: the name row (10px vertical), title-block cells (6px by 12px), section heads (12px top, 4px bottom), register rows (6px by 12px). Notes sit 12px in from the sheet edges with 12px above. Register rows are fixed-column grids: a 5.25rem id column for revisions (with a date column on the right) and 4.75rem for change notices, so ids align down a sheet. Ids (with any delta triangle) are top-aligned to the first text line, so a wrapped title never pulls its id down. A sheet stretches to its content; a flexible spacer keeps its bottom margin consistent.

The title block is a grid with a 1px gap over a rule-coloured ground, which draws the cell dividers; it is bounded above and below by 1.5px graphite rules. It has three columns on an overview sheet, four on the Tickets, Decisions and document pages (two below 640px), and eight on a project page (four below 1024px, two below 640px).

The other views draw on one sheet each, capped at 72rem (the document page at 56rem): a page heading, then a frame holding, top to bottom, the filter bar, the title block, a column head and the register rows, with group heads (priority bands on Tickets, months on Decisions) between runs of rows. Every register uses the same 5.25rem id column, so ids align across views; the overview's change notices keep 4.75rem. Extra columns (Project, Assignee, Date; the Projects table's Open, Doing, Blocked, Check, Read, Latest rev) appear from 768px; below that they fold into the row's meta line, and the column head drops their labels. The project page sets its Specs and Decisions frames over its Open tickets frame in a two-column grid from 1024px, 24px apart; the document page stacks its header frame and Links frame 24px apart.

### The public site
Every site page sits in an 84rem column with the same 20px / 32px page padding as the dashboard, under the shared masthead and over a footer.

**Home.** The hero is a grid: from 1280px a 22rem copy column beside the drawing, 48px apart; below that the copy (max 40rem) sits above the drawing. The drawing places its sheets absolutely from 1024px (the spec 380px wide at left, a 300px column at right holding the decision and the ticket, a check strip under the spec and the notes sheet under the ticket, 28px gaps) so leaders can run across the gap between them. Below 1024px the drawing is a single 30rem column, the sheets stacked decision, spec, ticket and joined by 48px vertical leaders. Each section after the hero is a full-width section drawer, 48px apart (64px from 768px), its body padded 28px by 20px (40px by 32px from 768px). Inside, sections split into two columns from 1024px, 48px apart: a lead paragraph or drawing on one side, a list, register or picture on the other.

**Fixed rows.** A drawn doc sheet's rows have fixed heights (head 36px, title 64px, spec line 44px, title block 56px, frame 1.5px), so a leader lands on a row's middle by arithmetic, not by measuring the page. A new drawing keeps these heights or adds a row height of its own; it never lets a row grow with its text (text truncates instead).

**Docs.** From 1024px a 14rem sticky page list sits left of the page, 40px apart; below that the list folds into a Contents disclosure above the page. The article is one sheet capped at 42rem, so the frame is sized to the measure. From 1280px an "On this page" rail (12rem, sticky) sits to its right, 40px apart. The article's header and body are padded 20px horizontally (40px from 768px).

## Elevation & Depth

Completely flat. There are no shadows anywhere. Depth is drawn, not lit: the 1.5px graphite sheet frame, the 2px graphite masthead rule, 1px rule dividers and the title-block grey band are the only layering devices, and the film ground being a hair darker than the sheet face is what lifts a sheet off the page. On the site, the 2px graphite footer rule closes the page the way the masthead rule opens it, and a target sheet is singled out with a 2px register-blue outline (3px offset), drawn around it rather than lifting it.

### Named Rules
**The Drawn Not Lit Rule.** Separate things with rules and frames. If a surface seems to need a shadow, it needs a frame or a divider instead.

## Shapes

Square. Sheets, cells, notes, table heads, filter selects, label tags and code blocks have 0 radius. Tabs, the filled button and docs page-list items take 3px, the system's maximum for anything that holds content; the focus ring takes 1px. The one round form is the drafting mark: a leader's 7px dot and the 22px numbered balloon are circles, as they are on a drawing. Line weights carry the hierarchy: 2px for the masthead base and the site footer's top, 1.5px for sheet frames, title-block bounds, leaders and balloon rims, 1px for dividers and note borders. Dashed lines mean annotation or absence: notes (red for trouble, rule grey for warnings), and on the site a broken leader and the outline of a doc that does not exist, both in revision red.

The recurring silhouettes are drafting marks: the scalloped revision cloud, the numbered delta triangle, the orthogonal leader with its dot, and the numbered balloon.

## Components

### Navigation (masthead tabs)
Plain and flat, on the sheet-white masthead with a 2px graphite base rule.
- **Shape:** 3px corners, 6px by 12px padding, 4px between tabs.
- **Default:** graphite text, no fill. **Hover:** title-block grey fill, 150ms colour transition (see Motion).
- **Current:** register blue fill, white semibold text, `aria-current="page"`. Project and document pages mark Projects as current.
- **Mobile:** the tab row scrolls horizontally; the masthead wraps.
- **Site:** the same bar from `packages/ui` with Docs, Dashboard and GitHub; Docs is current on every docs page.

### Filled button
The one filled control, shared by both apps (sign-in and connect on the dashboard, Get started on the site): register-blue fill, white semibold 0.875rem, 3px corners, 8px by 16px. Hover turns the fill graphite in 150ms. The site sets it at 0.9375rem, 10px by 20px. One per view region; a second action beside it is a register-blue underlined link, never a second button.

### Motion
**The Plan Chest Rule.** The site's drawings are kept in a plan chest, and opening a drawer is its only spatial motion. **The hero pull** (once per visit, from 1280px): the drawing slides out from under the masthead's 2px rule as two drawers, the spec's column first and the right-hand column 140ms later, over 900ms on `cubic-bezier(0.16, 1, 0.3, 1)`, cut at the masthead's edge. Once the sheets have landed, each leader draws from its reference to its target (a clip-path reveal over 700ms on the same curve, starting at 720ms and 920ms). The copy column never moves. Below 1280px the sheets are still, and from 1024px only the leaders draw. **The section drawers**, quieter than the pull: a home section below the fold is shut once the page is live, its slot under the front hatched and its sheet cut away. When the section reaches the top three quarters of the window it opens once: the sheet's edge sweeps down over the hatch in 550ms on the same curve while the text moves at most 12rem. A section on screen at load, one jumped past (an anchor, End, a fast flick), and every section on a later view of the page is simply open; print shows every drawer open. **The Contents drawer:** the docs Contents menu on a phone opens by height in 350ms and shuts in 200ms. **Everything else** is a 150ms colour change: text, fill, border and underline colour, a target sheet's outline, and the Contents chevron's turn (instant under reduced motion). Under `prefers-reduced-motion` nothing moves or draws: drawers are open, leaders are drawn, and the colour changes remain. Nothing fades, loops or replays.

### Drawn doc sheet (site)
A spec, decision or ticket drawn as a sheet, so the home page shows the doc model rather than describing it. 1.5px graphite frame, sheet white, square, rows at fixed heights (see Layout):
- **Head band** (36px): title-block grey, 1px rule below, the kind of doc as a Label at left, its mono id or path (0.75rem graphite soft, since a drawn sheet's own id is not a link) at right, truncating.
- **Title row** (64px): the doc's title in 600 at 1.0625rem, a graphite-soft 0.75rem subline naming its sections.
- **Spec lines** (44px each, 1px title-block-grey rule above): a Label in a 4.25rem column, the line in 0.875rem, and at the right any citation as a mono 0.75rem register-blue link underlined at 40%.
- **Title block** (56px, 1px rule above): two or three ruled cells, Label over a 0.875rem medium value. An id or slug in a cell is mono 0.75rem graphite; only one that links (the ticket's `specs` entry) is register blue and underlined.
- **Strips:** the check strip and notes sheet reuse the head band with a plain Label, then film-ground command output or 44px note rows each led by its balloon.

### Leader lines (site)
- **Leader:** a 1.5px graphite line from a reference on one sheet to its target on another, as one orthogonal jog: out horizontally, along a vertical at the middle of the gap, then on to the target row's middle. A 7px dot marks the target end. Below 1024px, where the sheets stack, a 48px vertical leader runs down from the sheet above (its target), dot at the top.
- **Balloon:** a 22px circle, 1.5px rim in the leader's colour, sheet-white fill, the number in mono 600 at 0.6875rem, centred on the leader's vertical run; the same balloon leads the matching line in the notes sheet. Decorative (`aria-hidden`); the figure's label says what the drawing shows.
- **Pointing at a reference:** hovering or focusing an id in the drawing turns its leader, dot and balloon register blue and outlines the target sheet in 2px register blue, 3px out, both as 150ms colour changes.
- **Broken leader:** a reference to a doc the repository does not have is a dashed 1.5px revision-red leader, without a dot, running to a dashed red outline where the missing sheet would be: a head with the Label and the red mono id, and "Not in this repo." in graphite soft. The checker's real output follows on film with only the error line red.

### Section drawer (site home)
Each section of the home page is a plan-chest drawer. **The front:** a 48px title-block-grey band in a 1.5px graphite frame, holding the section's `h2` as a Site label inside a card holder (a 1px rule-grey frame on sheet white, 4px by 16px, with a 3px rule-grey rivet dot at each end). **The cavity** below it: 1.5px graphite sides and bottom, clipping its sheet, its ground a -45° hatch of 1px rule-grey lines 9px apart that shows only while the drawer is shut or opening. **The sheet** inside is sheet white, padded 28px by 20px (40px by 32px from 768px). The label in the front is the heading; nothing sits above a heading as a tag. How a drawer opens is in Motion.

### Facts row
A ruled row of short facts: a `<dl>` grid with 1px rule gaps and rules above and below, one to three columns. Each cell (16px, 20px across from 768px) is a Label over a 0.9375rem value, with an optional mono 0.75rem graphite-soft foot pinned to the bottom (an example id or path; not a link, so not blue). Facts in words, never numbers dressed as KPIs.

### Copy command
A command on the film ground in a 1px title-block-grey border: the command in mono 0.8125rem (12px by 16px, scrolling sideways), and at the right, behind a 1px title-block-grey rule, a Copy button in 0.875rem medium register blue that takes a title-block-grey fill on hover. After copying the word changes to "Copied" for two seconds, announced politely. The command is plain text, selectable without scripts.

### Docs shell (site)
- **Page list** (sidebar from 1024px): groups headed by Labels, pages as 0.875rem graphite items (6px by 12px, 3px corners) with a title-block-grey hover; the current page takes the tab's register-blue fill and white semibold text with `aria-current="page"`.
- **Contents** (below 1024px): the same list inside a sheet-framed disclosure; the summary reads "Contents" in 0.875rem semibold with a 16px graphite-soft SVG chevron that turns to point down when open. The list opens under a 1px rule.
- **Article:** one sheet capped at 42rem. A header (Doc title, then the description in Site body graphite soft) over a 1px rule; the prose; previous and next as two cells under a 1px rule (a Label "Previous" or "Next" over the page title in 0.9375rem semibold register blue, next aligned right, title-block-grey hover); then "Edit this page on GitHub" in 0.875rem graphite soft, underlined, over a 1px title-block-grey rule.
- **On this page** (from 1280px): a Label over the page's sections as 0.875rem graphite-soft links against a 1px rule at the left; hover darkens the text and that stretch of the rule to graphite.
- **Docs index:** one sheet: the header, then per group a title-block-grey band with the Label `h2` and a 0.75rem graphite-soft line on what the group covers, then rows of page title (0.9375rem semibold register blue) and description (0.875rem graphite soft), side by side from 768px, title-block-grey rules between and a film-ground hover.

### Docs prose
Markdown inside the article, in Doc body. Blocks 16px apart; `h2` 44px above, `h3` 32px above, 10px under either. Links are register blue with a 45% register-blue underline that goes solid on hover. Inline code is mono at 0.8125em. Code blocks sit on film in a 1px title-block-grey border (12px by 16px, 0.8125rem, 1.6) and scroll sideways. Lists indent 20px, square markers for bullets and decimals for steps, both graphite soft, 6px between items. **Tables are title blocks:** a title-block-grey head band of condensed Labels between 1px rules, 0.875rem rows with 1px title-block-grey rules, 8px by 12px cells, scrolling sideways on a phone.

### Footer (site)
Sheet white under a 2px graphite top rule, 64px below the page: the wordmark with the release version beside it in mono 0.75rem graphite soft, then Docs, Dashboard, GitHub, Releases and MIT license as 0.875rem graphite links that underline on hover.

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
- **Do** join a reference to its target with a 1.5px graphite orthogonal leader ending in a 7px dot, numbered by a balloon, and keep drawn sheet rows at their fixed heights so leaders land by arithmetic.
- **Do** head every site section with a sheet's title-block-grey band holding its Label `h2`.
- **Do** use the site display ramp only on the public site; the dashboard keeps its own sizes.

### Don't:
- **Don't** use KPI tiles, rounded cards or coloured status pills; states are words in a row, not badges.
- **Don't** add shadows, gradients or tinted panels to separate content; use rules and frames.
- **Don't** round anything that holds content beyond 3px, and keep 3px for tabs, the filled button and page-list items; selects and label tags are square. Circles are for drafting marks only (balloons and leader dots).
- **Don't** use revision red for anything that is not a change or a problem, and never let colour alone carry a state.
- **Don't** use register blue for emphasis or headings; it is for references and the current location.
- **Don't** add motion beyond the Plan Chest Rule: the hero pull and leader draw once per visit, each section drawer opening once, the Contents drawer, and 150ms colour changes. No fades, parallax, loops or replays, and nothing moves under reduced motion.
- **Don't** put a label above a heading as an eyebrow or kicker; a section's name is its heading, set in the sheet's head band.
