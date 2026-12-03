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

/// Runs git in `dir`; false when git is missing or fails.
fn git(dir: &TempDir, args: &[&str]) -> bool {
    std::process::Command::new("git")
        .arg("-C")
        .arg(dir.path())
        .args(["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "core.autocrlf=false"])
        .args(args)
        .output()
        .is_ok_and(|o| o.status.success())
}

#[test]
fn check_warns_when_a_committed_accepted_decision_changes() {
    let dir = project();
    let root = dir.path().to_str().unwrap().to_string();
    let decision = "docs/decisions/D-0001-orders-take-no-payment.md";
    let text = "---\nid: D-0001\ntype: decision\ntitle: Orders take no payment\nstatus: accepted\ndate: 2026-12-03\n\
                summary: S.\naffects: [orders]\nsupersedes: []\nsuperseded_by:\n---\n\n## Context\n\nWhy.\n";
    dir.write(decision, text);
    dir.write(
        "docs/spec/orders.md",
        "---\nid: orders\ntype: spec\ntitle: Orders\nstatus: active\nsummary: Orders.\n---\n\nNo payment. [D-0001]\n",
    );
    assert_eq!(rust(&["--root", &root, "index"]).code, 0);

    // Not a git repository yet: the rule is skipped without a word.
    let check = rust(&["--root", &root, "check"]);
    assert_eq!(check.code, 0, "{}{}", check.stdout, check.stderr);
    assert!(check.stderr.is_empty(), "{}", check.stderr);

    if !git(&dir, &["init", "-q"]) {
        eprintln!("git is not available; skipping the rest");
        return;
    }
    // No commit yet: still skipped.
    assert!(!rust(&["--root", &root, "check"]).stdout.contains("last commit"));
    assert!(git(&dir, &["add", "-A"]) && git(&dir, &["commit", "-q", "-m", "docs"]));

    // Changing the status is allowed.
    dir.write(decision, text.replace("status: accepted", "status: superseded"));
    let check = rust(&["--root", &root, "check"]);
    assert!(!check.stdout.contains("last commit"), "{}", check.stdout);

    // Changing the body is not, staged or not.
    dir.write(decision, text.replace("Why.", "Why, rewritten."));
    let check = rust(&["--root", &root, "check"]);
    assert!(
        check.stdout.contains(&format!("{decision}:15: warning: D-0001 was accepted at the last commit")),
        "{}",
        check.stdout
    );
    assert!(git(&dir, &["add", "-A"]));
    assert!(rust(&["--root", &root, "check"]).stdout.contains("D-0001 was accepted at the last commit"));

    // The export reports the same rules wherever it runs, so it leaves this out.
    let export = rust(&["--root", &root, "export", "--json"]);
    assert!(!export.stdout.contains("last commit"), "{}", export.stdout);
}

#[test]
fn init_writes_the_bundled_conventions() {
    let dir = project();
    let local = std::fs::read_to_string(dir.path().join("docs/CONVENTIONS.md")).unwrap();
    assert!(local.contains("docket-ship-conventions"));
    let check = rust(&["--root", dir.path().to_str().unwrap(), "check"]);
    assert_eq!(check.code, 0, "{}", check.stdout);
}
