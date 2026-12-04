# docket-ship

Keeps a project's docs consistent across projects and over time. Docs are split
into **specs** (the current design), **decisions** (frozen records, replaced
instead of edited) and **tickets** (all unfinished work), linked by ids that a
checker verifies.

**Website and docs:** [docketship.app](https://docketship.app)

| Folder | Holds |
| ------ | ----- |
| [cli/](cli/) | The `docket-ship` tool (a Rust workspace), its conventions and the Claude Code plugin |
| [docs/](docs/INDEX.md) | This repo's own specs, decisions and tickets |
| [site/](site/) | The public site at [docketship.app](https://docketship.app) |
| [docket-ship-dashboard/](docket-ship-dashboard/) | The self-hosted dashboard |
| [packages/ui/](packages/ui/) | Tokens, fonts and parts the site and the dashboard share |

- **The format and rules:** [CONVENTIONS.md](cli/crates/core/CONVENTIONS.md). This is the
  file agents read, and `init` copies it into each project.
- **This tool's own docs**, written in that format: [docs/INDEX.md](docs/INDEX.md)

## Install in Claude Code

```
/plugin install docket-ship --marketplace tralk331/docket-ship
```

Answer `y` to add the marketplace, then pick a scope (user scope makes it
available in every project). This adds four skills (`/decide`, `/ticket`,
`/docs-audit`, `/docs-migrate`) and a hook that runs `check` after every edit to
a doc, telling Claude only when something is wrong. See
[docs/spec/plugin.md](docs/spec/plugin.md).

The plugin needs nothing else installed: when Claude Code starts, it downloads
the `docket-ship` binary of its own version from this repo's GitHub release,
checks it against the SHA-256 sums committed in the plugin, and caches it. Until
that download has finished (or where GitHub can't be reached), it uses a
`docket-ship` on `PATH` of the same version.

## Install outside Claude Code

`docket-ship` is one binary with no runtime dependencies. Either:

- download it for your platform from the
  [latest release](https://github.com/tralk331/docket-ship/releases/latest):
  `docket-ship-linux-x64`, `docket-ship-linux-arm64`, `docket-ship-macos-arm64`,
  `docket-ship-macos-x64` or `docket-ship-windows-x64.exe`. Rename it to
  `docket-ship` (`docket-ship.exe` on Windows), put it on your `PATH`, and on
  macOS or Linux make it executable with `chmod +x`. `checksums.sha256` in the
  release lists every binary's SHA-256;
- or build it with Rust: `cargo install docket-ship`.

## Use

```sh
docket-ship init                                 # in a project: creates docket-ship.cfg and docs/
docket-ship new decision "Use Postgres" --affects storage
docket-ship check                                # exit 1 on errors; --strict fails on warnings too
```

Every command is listed in [CONVENTIONS.md](cli/crates/core/CONVENTIONS.md#commands).

## Run it in CI

`docket-ship check` exits 1 when the docs have errors, so it can fail a build.
In GitHub Actions, pin the version you use:

```yaml
- name: Check the docs
  run: |
    curl -fsSL -o docket-ship \
      https://github.com/tralk331/docket-ship/releases/download/v0.5.0/docket-ship-linux-x64
    chmod +x docket-ship
    ./docket-ship check            # add --strict to fail on warnings too
```

## Develop

```sh
cd cli
cargo test --workspace                         # the core, the binary and its commands
cargo run -q -p docket-ship -- --root .. check # docket-ship's own docs
claude plugin validate .                       # the plugin manifest and hook (from cli/)
claude plugin test .                           # the hook's tests
claude plugin validate ..                      # the marketplace
```

Pushing a tag `v<version>` releases: the version in `cli/Cargo.toml` and
`cli/.claude-plugin/plugin.json` must match it. The workflow builds every
binary, publishes the GitHub release, commits `cli/bin/checksums.sha256` to
`main` for the plugin, and publishes the crates when a `CARGO_REGISTRY_TOKEN`
secret is set.
