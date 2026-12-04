---
version: 1
slug: "src-routes-index-tsx"
primary_target: "src/routes/index.tsx"
related_targets: ["src/routes/docs"]
---

# Public site: home and docs

Scope: the public site in `site/`. Home is Persuade; the docs pages are Read
and build code-led on the fixed sidebar layout in `docs/spec/site.md`.

Audience: small teams whose work lives in git, and the engineer deciding
whether to try docket-ship. Job: understand the doc model in one look,
believe the checker keeps it honest, then install. Action: Get started (the
filled button) leading to the install steps; See the dashboard as the second
path. Proof: the doc set itself, drawn: a real spec, decision and ticket
linked by their ids, plus real `docket-ship check` output. No invented
numbers, adopters or quotes. Copy: `site/COPY.md`, no em dashes.

Constraints: prerendered static HTML (search engines need full content),
WCAG 2.2 AA, the Drawing Register world from DESIGN.md via
`@docket-ship/ui`, same world at a larger scale than the dashboard.

## Direction contract

THESIS: The home page is a general arrangement drawing of a doc set: the
spec, the decision and the ticket drawn as framed sheets joined by leader
lines at their ids. It refuses the split hero of copy beside a product
screenshot; the drawing is the product, at the scale of a drawing table.

OWN-WORLD: Drawing film ground, sheet-white frames in 1.5px graphite, square
corners, title blocks as ruled `<dl>` grids, condensed uppercase labels as
section heads, ids in JetBrains Mono register blue, leader lines in graphite
ending in a dot, numbered balloon callouts. Revision red only where the
drawing shows a mistake the checker caught.

STORY: The visitor sees that a spec cites a decision and a ticket names its
spec, believes the checker keeps those links true (a broken leader drawn in
red with the real error line), and clicks Get started or See the dashboard.

FIRST VIEWPORT: Left column (about 30%): headline "Your repo is the
tracker." at about 3.75rem, the lede, Get started as the filled button and
See the dashboard as a link. Right (about 70%): the drawing on the film
ground: the orders spec sheet large at left, D-0014 sheet top right, T-0031
sheet bottom right, two leaders with balloons 1 and 2 and their notes, and
the check strip under the spec. Masthead above.

FORM: Linked sheets, position 1 of 7 on the ranked list. seed:5ee1ce0335d41385
Signature interaction: hovering or focusing an id in the drawing (the
`[D-0014]` citation, `orders` in the ticket) turns its leader and both ends
register blue and outlines the target sheet. Motion grammar: one moment,
the leaders drawing from citation to target once on load (about 700ms,
exponential ease-out), sheets visible from the start; none under
prefers-reduced-motion; otherwise only the 150ms colour change.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved

- The dashboard section needs a real capture of the dashboard on this repo's
  docs.
