---
id: T-0010
type: ticket
title: Move the repo to the monorepo layout
status: done
summary: Move the script, conventions, tests and plugin under cli/ and point the marketplace at ./cli, as the first step of dashboard work.
specs: [plugin, distribution]
decisions: [D-0012]
blocked_by: [T-0009]
---

## Done when

- The layout matches the `distribution` and `plugin` specs.
- `.claude-plugin/marketplace.json` stays at the root with `source: "./cli"`.
- The plugin installs with the unchanged command and its skills and hook still
  find the script (checked live, as in T-0008).
- `python -m unittest discover -s cli/tests` passes and the README's commands
  use the new paths.
- The link to `docket_ship.py` in the `checks` spec points at its new path.

## Outcome

Shipped in 7b791c9: everything moved under cli/, the marketplace points at ./cli, and 0.2.0 was checked live as in T-0008.
