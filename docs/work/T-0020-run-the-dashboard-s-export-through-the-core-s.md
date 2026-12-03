---
id: T-0020
type: ticket
title: Run the dashboard's export through the core's WebAssembly build
status: open
summary: Replace the dashboard's Python subprocess with the core's WebAssembly build, for config checkouts and the demo alike.
specs: [dashboard, export]
decisions: [D-0017]
blocked_by: [T-0018]
---

## Done when

- The dashboard exports every repo by calling `docket-ship-wasm` in-process;
  no Python, `DOCKET_SHIP_CLI` or `PYTHON` setting remains.
- Downloaded repos are unpacked in memory and handed to the core; nothing is
  written to a temporary folder.
- Local checkouts are read through a file interface that refuses paths
  outside the checkout's root.
- The demo runs on Vercel, signed in with the GitHub App, on a private and a
  public repo.
