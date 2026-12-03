---
id: D-0024
type: decision
title: The apps share one source-only UI package in an npm workspace
status: accepted
date: 2026-12-03
summary: The dashboard and the public site are npm workspaces that import design tokens and components from packages/ui, as TSX and CSS source with no build step.
affects: [dashboard, distribution]
supersedes: []
tickets: [T-0014]
superseded_by:
---

## Context

The public site (T-0014) uses Solid 2 and Tailwind like the dashboard, and
both must look the same without copying the theme or components. Solid
compiles JSX differently for client, server-rendered and hydrated output, so
a shared component library shipped as compiled JavaScript fixes one of those
and breaks the others; Solid's Vite plugin expects source under a `solid`
export condition, which each app then compiles with its own settings.

## Decision

The repo root is an npm workspace holding `packages/ui`,
`docket-ship-dashboard` and `site`, with one lockfile. `@docket-ship/ui` is a
private package with no build step:

- `theme.css` holds the design tokens as a Tailwind `@theme` block, the font
  imports and the base styles. Each app's stylesheet imports it and adds
  `@source` for the package's folder, since Tailwind does not scan packages.
- Components are TSX exported under the `solid` condition. `solid-js` and
  `@solidjs/web` are peer dependencies, so the workspace has one copy.

Alternatives rejected: a built and published package (two outputs and a build
step, needed only for users outside this repo); a token pipeline such as
Style Dictionary (pays off only when something besides Tailwind apps reads the
tokens); copying the theme into each app.

## Consequences

- A token or component changes once and both apps pick it up in dev.
- Installs run from the repo root; the Vercel project keeps its root
  directory and still needs files outside it.
- What is generic goes in the package; what knows about docs, repos or access
  stays in the app.
