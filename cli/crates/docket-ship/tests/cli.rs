//! The command line itself: finding the project root, exit codes, arguments.

mod common;

use common::{TempDir, rust};

fn project() -> TempDir {
    let dir = TempDir::new("cli");
    dir.write("src/orders.ts", "export const governOrder = () => 'pending_review'\n");
    let init = rust(&["--root", dir.path().to_str().unwrap(), "init"]);
    assert_eq!(init.code, 0, "{}", init.stderr);
    dir
}

#[test]
fn from_finds_the_project_and_fix_rewrites_the_index() {
    let dir = project();
    dir.write(
        "docs/spec/orders.md",
        "---\nid: orders\ntype: spec\ntitle: Orders\nstatus: active\nsummary: Orders.\n---\n\nText.\n",
    );
    let file = dir.path().join("docs/spec/orders.md");
    let run = rust(&["--from", file.to_str().unwrap(), "check", "--fix"]);
    assert_eq!(run.code, 0, "{}", run.stdout);
    assert!(run.stdout.contains("0 errors"));
}

#[test]
fn outside_a_project_exits_3() {
    let empty = TempDir::new("empty");
    let run = rust(&["--from", empty.path().to_str().unwrap(), "check"]);
    assert_eq!(run.code, 3);
    assert!(run.stderr.contains("no docket-ship.cfg"));
}

#[test]
fn export_requires_the_json_flag() {
    let dir = project();
    let run = rust(&["--root", dir.path().to_str().unwrap(), "export"]);
    assert_eq!(run.code, 2);
}

#[test]
fn version_is_the_workspace_version() {
    let run = rust(&["--version"]);
    assert_eq!(run.stdout.trim(), format!("docket-ship {}", env!("CARGO_PKG_VERSION")));
}

#[test]
fn init_writes_the_bundled_conventions() {
    let dir = project();
    let local = std::fs::read_to_string(dir.path().join("docs/CONVENTIONS.md")).unwrap();
    assert!(local.contains("docket-ship-conventions"));
    let check = rust(&["--root", dir.path().to_str().unwrap(), "check"]);
    assert_eq!(check.code, 0, "{}", check.stdout);
}
