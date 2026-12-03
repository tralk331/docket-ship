---
id: T-0020
type: ticket
title: Run the dashboard's export through the core's WebAssembly build
status: doing
summary: Replace the dashboard's docket-ship subprocess with the core's WebAssembly build, for config checkouts and the demo alike.
specs: [dashboard, export]
decisions: [D-0017, D-0020]
blocked_by: [T-0018]
---

## Done when

- The dashboard exports every repo by calling `docket-ship-wasm` in-process;
  no subprocess or `DOCKET_SHIP_BIN` setting remains.
- Downloaded repos are unpacked in memory and handed to the core; nothing is
  written to a temporary folder.
- Local checkouts are read through a file interface that refuses paths
  outside the checkout's root.
- `npm run dev`, `build` and `test` build the module from `cli/` first, and
  stop with a message when `wasm-bindgen` differs from `cli/Cargo.lock`
  [D-0020].
- The demo runs on Vercel, signed in with the GitHub App, on a private and a
  public repo.

## Notes

- Built: `scripts/build-wasm.mjs` and the `build:wasm` npm script,
  `src/server/export-core.ts` (disk and in-memory file sources, tested in
  `export-core.test.ts`), in-memory `unpackTarGz`; `DOCKET_SHIP_BIN` is gone.
  This repo's GitHub tarball, unpacked in memory, exports byte-identical to
  the binary's export of the same commit.
- Left: a Vercel adapter for the build (`dist/server/node.js` exports
  `listener`), and the deploy with the GitHub App on a private and a public
  repo.
