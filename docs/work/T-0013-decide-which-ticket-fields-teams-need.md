---
id: T-0013
type: ticket
title: Decide which ticket fields teams need
status: done
summary: Decide whether tickets gain fields such as an assignee or priority for team use, and how the checker treats them.
specs: [checks]
decisions: [D-0009]
blocked_by: []
---

## Done when

- A decision records which fields (if any) are added, such as `assignee` or
  `priority`, and whether they are optional.
- The conventions, the `checks` spec and the export shape are updated to match.

## Outcome

D-0014: optional assignee (from people in the config), priority (urgent/high/normal/low) and free labels listed in the index; specs updated. The conventions change ships with the code in T-0015.
