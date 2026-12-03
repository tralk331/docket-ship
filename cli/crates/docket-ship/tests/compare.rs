//! The port is done when both tools agree byte for byte (D-0019): this runs
//! the Python tool and the Rust binary on the same projects and compares
//! every command's exit code and output, and every file the writing
//! commands leave behind. Only `tool_version` and line endings may differ.
//! Skipped, with a note, when no Python 3 is installed.

mod common;

use std::path::{Path, PathBuf};
use std::sync::OnceLock;

use common::{BIN, Run, TempDir, run, tree};

fn python() -> Option<&'static Vec<String>> {
    static FOUND: OnceLock<Option<Vec<String>>> = OnceLock::new();
    FOUND
        .get_or_init(|| {
            let script = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../docket_ship.py");
            if !script.exists() {
                return None;
            }
            for candidate in [&["python3"][..], &["python"], &["py", "-3"]] {
                let ok =
                    std::process::Command::new(candidate[0]).args(&candidate[1..]).arg("--version").output().is_ok_and(
                        |o| {
                            o.status.success()
                                && String::from_utf8_lossy(&[o.stdout, o.stderr].concat()).contains("Python 3")
                        },
                    );
                if ok {
                    let mut cmd: Vec<String> = candidate.iter().map(|s| s.to_string()).collect();
                    cmd.push(script.to_string_lossy().into_owned());
                    return Some(cmd);
                }
            }
            None
        })
        .as_ref()
}

macro_rules! need_python {
    () => {
        match python() {
            Some(py) => py,
            None => {
                eprintln!("skipped: no Python 3 or no docket_ship.py to compare with");
                return;
            }
        }
    };
}

fn without_version(text: &str) -> String {
    text.lines()
        .map(|l| if l.trim_start().starts_with("\"tool_version\":") { "  \"tool_version\": \"*\"," } else { l })
        .collect::<Vec<_>>()
        .join("\n")
}

fn both(py: &[String], root: &Path, args: &[&str]) -> (Run, Run) {
    let root = root.to_str().unwrap();
    let mut full = vec!["--root", root];
    full.extend_from_slice(args);
    let py: Vec<&str> = py.iter().map(String::as_str).collect();
    (run(&py, &full, None), run(&[BIN], &full, None))
}

#[track_caller]
fn assert_same(label: &str, py: &Run, rs: &Run) {
    assert_eq!(
        py.code, rs.code,
        "{label}: exit codes differ\npython: {}{}\nrust: {}{}",
        py.stdout, py.stderr, rs.stdout, rs.stderr
    );
    assert_eq!(without_version(&py.stdout), without_version(&rs.stdout), "{label}: stdout differs");
    if py.code != 2 {
        // argparse and clap word usage errors differently; everything else must match.
        assert_eq!(py.stderr, rs.stderr, "{label}: stderr differs");
    }
}

/// Runs a read-only command on `root` with both tools.
fn compare(py: &[String], root: &Path, args: &[&str]) {
    let (a, b) = both(py, root, args);
    assert_same(&args.join(" "), &a, &b);
}

/// Runs a writing command on two copies of `fixture` and compares the output
/// and every file afterwards.
fn compare_writes(py: &[String], fixture: &TempDir, args: &[&str]) {
    let (left, right) = (fixture.copy("py"), fixture.copy("rs"));
    let pyc: Vec<&str> = py.iter().map(String::as_str).collect();
    let mut full = vec!["--root", left.path().to_str().unwrap()];
    full.extend_from_slice(args);
    let a = run(&pyc, &full, None);
    full[1] = right.path().to_str().unwrap();
    let b = run(&[BIN], &full, None);
    let label = args.join(" ");
    assert_same(&label, &a, &b);
    let (ta, tb) = (tree(left.path()), tree(right.path()));
    assert_eq!(ta.keys().collect::<Vec<_>>(), tb.keys().collect::<Vec<_>>(), "{label}: different files");
    for (path, text) in &ta {
        assert_eq!(text, &tb[path], "{label}: {path} differs");
    }
}

fn bundled_conventions() -> Vec<u8> {
    std::fs::read(Path::new(env!("CARGO_MANIFEST_DIR")).join("../../CONVENTIONS.md")).unwrap()
}

/// A project that trips every rule, written to be awkward: CRLF lines, a
/// BOM, Unicode, quoted and commented values, links of every kind, code to
/// look names up in, near-duplicate labels and broken relations.
fn kitchen_sink() -> TempDir {
    let d = TempDir::new("sink");
    d.write(
        "docket-ship.cfg",
        "# config\ndocs: docs\ncode: [src, lib]   # roots\nsymbols: true\npeople: [anna, Bob]\n\
         extensions: [ts, .py]\ncolour: blue\nhistory_phrases: [not yet, TODO, For Now]\n",
    );
    d.write("src/app.ts", "export function governOrder() {}\nconst pending_review = 1\nclass GigForm {}\n");
    d.write("src/bad.ts", b"export const sel\xffler_tier = 1\n");
    d.write("src/.hidden/skip.ts", "const hiddenThing = 1\n");
    d.write("src/node_modules/x.ts", "const moduleThing = 1\n");
    d.write("src/notes.txt", "const textThing = 1\n");
    d.write("lib/util.py", "def make_thing():\n    pass\n");
    d.write("docs/CONVENTIONS.md", bundled_conventions());
    d.write("docs/spec/assets/my file.txt", "x");

    let orders = [
        "---",
        "id: orders",
        "type: spec",
        "title: \"Orders: the core\"",
        "status: active",
        "summary: Orders flow. # a comment",
        "---",
        "",
        "# Orders",
        "",
        "Orders are governed by `governOrder` and `make_thing()`. [D-0001]",
        "The card shows `sellerTier`, `seller_tier`, `hiddenThing`, `moduleThing` and `textThing`.",
        "See `src/app.ts`, `app.ts`, `src/gone.ts`, `lib/util.py` and `x/../src/app.ts`.",
        "Links: [ok](./payments.md), [broken](./nope.md \"title\"), [web](https://x.y), [anchor](#top).",
        "More: [space](./assets/my%20file.txt), [query](./payments.md?x=1#y), [up](../../src/app.ts), [img](![a](b.png)).",
        "Status: not yet built.",
        "For now this is fine. <!-- docket-ship:ignore -->",
        "We do this for now.",
        "Cites the proposed D-0003.",
        "Cites the ticket T-0001.",
        "Cites rejected D-0004.",
        "Cites superseded D-0002.",
        "Cites missing D-0099.",
        "Example `D-0098` in backticks, and `Some.dotted.nameHere()`.",
        "```text",
        "fenced not yet D-0097 `missingInFence`",
        "```",
        "~~~",
        "also fenced D-0096",
        "~~~",
        "Ünïcode line with Ṫitle-case ﬁ and `ünïcodeName`.",
        "",
    ];
    d.write("docs/spec/orders.md", orders.join("\r\n"));
    d.write(
        "docs/spec/payments.md",
        "---\nid: payments\ntype: spec\ntitle: Payments\nstatus: retired\nsummary: S.\nunknown_key: x\n---\nPayments cite [D-0002] and link [orders](orders.md).\n",
    );
    d.write("docs/spec/wrongname.md", "---\nid: wrong-id\ntype: spec\ntitle: W\nstatus: draft\nsummary: S.\n---\n");
    d.write("docs/spec/broken-header.md", "---\nid: broken-header\ntitle: x\n");
    d.write("docs/spec/noheader.md", "# just text\n");
    d.write("docs/spec/empty.md", "---\n---\nbody cites D-0001\n");
    d.write(
        "docs/spec/types.md",
        "---\nid: types\ntype: decision\ntitle: T\nstatus: weird\nsummary: S.\naffects: orders\nid: types\n'quoted': x\nkey:value\n---\n",
    );

    let decision = |file: &str, id: &str, status: &str, extra: &str| {
        d.write(
            &format!("docs/decisions/{file}"),
            format!("---\nid: {id}\ntype: decision\ntitle: Decision {id}\nstatus: {status}\ndate: 2026-11-12\nsummary: S.\n{extra}---\n\n## Context\n"),
        );
    };
    decision("D-0001-first.md", "D-0001", "accepted", "affects: [orders, payments]\nsupersedes: []\nsuperseded_by:\n");
    decision("D-0002-second.md", "D-0002", "superseded", "affects: [orders]\nsuperseded_by: D-0005\n");
    decision("D-0003-third.md", "D-0003", "proposed", "affects: [orders]\n");
    decision("D-0004-fourth.md", "D-0004", "rejected", "");
    decision("D-0005-fifth.md", "D-0005", "accepted", "affects: [orders, nowhere]\nsupersedes: [D-0006]\n");
    decision("D-0006-sixth.md", "D-0006", "accepted", "tickets: [T-0099]\nsuperseded_by: D-0001\n");
    decision("D-0007-x.md", "D-0008", "accepted", "");
    decision("D-1.md", "D-1", "accepted", "");
    d.write(
        "docs/decisions/D-0010-baddate.md",
        "---\nid: D-0010\ntype: decision\ntitle: Bad date\nstatus: accepted\ndate: 2026/12/01\nsummary: S.\n---\n",
    );
    d.write(
        "docs/decisions/T-0050-misplaced.md",
        "---\nid: T-0050\ntype: ticket\ntitle: Misplaced\nstatus: open\nsummary: S.\n---\n",
    );

    let ticket = |file: &str, id: &str, status: &str, extra: &str| {
        d.write(
            &format!("docs/work/{file}"),
            format!("---\nid: {id}\ntype: ticket\ntitle: Ticket {id}\nstatus: {status}\nsummary: S.\n{extra}---\n\n## Done when\n"),
        );
    };
    ticket(
        "T-0001-a.md",
        "T-0001",
        "open",
        "specs: [payments]\nlabels: [code-review, ui]\nassignee: anna\npriority: high\n",
    );
    ticket(
        "T-0002-b.md",
        "T-0002",
        "doing",
        "specs: [orders]\nlabels: [codereviews]\npriority: urgent\nblocked_by: [T-0001, T-0404]\n",
    );
    ticket("T-0003-c.md", "T-0003", "done", "labels: [code-review]\n");
    ticket("T-0004-d.md", "T-0004", "open", "assignee: bob\npriority: p9\nlabels: [UI, ok-ay, ui]\n");
    ticket("T-0005-e.md", "T-0005", "open", "assignee: [anna]\npriority: [high]\nspecs: orders\n");
    ticket("T-0006-dup.md", "T-0001", "open", "");
    ticket("T-0007-low.md", "T-0007", "open", "priority: low\ndecisions: [D-0001, D-0404]\n");
    d.write("docs/work/T-0008-bom.md", "\u{feff}---\nid: T-0008\n---\n");
    d.write(
        "docs/work/T-0009-crlf.md",
        "---\r\nid: T-0009\r\ntype: ticket\r\ntitle: CRLF ticket\r\nstatus: dropped\r\nsummary: S.\r\n---\r\nBody.\r\n",
    );
    d
}

#[test]
fn read_commands_match_on_the_kitchen_sink() {
    let py = need_python!();
    let d = kitchen_sink();
    for args in [
        &["check"][..],
        &["check", "--strict"],
        &["export", "--json"],
        &["list"],
        &["list", "decisions"],
        &["list", "tickets", "--open"],
        &["list", "--status", "open"],
        &["list", "--priority", "high"],
        &["list", "tickets", "--priority", "normal"],
        &["list", "--assignee", "anna"],
        &["list", "--label", "ui"],
        &["refs", "D-0001"],
        &["refs", "orders"],
        &["refs", "payments"],
        &["refs", "T-0001"],
        &["refs", "D-0404"],
    ] {
        compare(py, d.path(), args);
    }
}

#[test]
fn indexed_kitchen_sink_matches() {
    let py = need_python!();
    let d = kitchen_sink();
    compare_writes(py, &d, &["index"]);
    compare_writes(py, &d, &["check", "--fix"]);
    // Both tools must accept the other's index.
    let rust_indexed = d.copy("idx");
    common::rust(&["--root", rust_indexed.path().to_str().unwrap(), "index"]);
    compare(py, rust_indexed.path(), &["check"]);
    compare(py, rust_indexed.path(), &["export", "--json"]);
}

#[test]
fn writing_commands_match() {
    let py = need_python!();
    let d = kitchen_sink();
    common::rust(&["--root", d.path().to_str().unwrap(), "index"]);
    for args in [
        &["supersede", "D-0001", "D-0005"][..],
        &["supersede", "D-0003", "D-0001"],
        &["supersede", "D-0001", "T-0001"],
        &["new", "decision", "Use the new Thing: v2!", "--affects", "orders, payments", "--supersedes", "D-0001"],
        &["new", "decision", "A very long title that goes on and on well past the fifty character cut"],
        &[
            "new",
            "ticket",
            "Page the queue",
            "--assignee",
            "anna",
            "--priority",
            "high",
            "--labels",
            "ui,export",
            "--specs",
            "orders",
        ],
        &["new", "ticket", "Nobody", "--assignee", "zoe"],
        &["new", "ticket", "Bad labels", "--labels", "UI,ok"],
        &["new", "spec", "my-spec", "My Spec"],
        &["new", "spec", "orders"],
        &["new", "spec", "Bad_Slug"],
        &["new", "decision", "Fields", "--labels", "x"],
        &["init", "--update"],
    ] {
        compare_writes(py, &d, args);
    }
}

#[test]
fn init_matches_in_an_empty_project() {
    let py = need_python!();
    let d = TempDir::new("init");
    d.write("src/a.ts", "x");
    d.write("lib/b.py", "x");
    d.write("README.md", "x");
    compare_writes(py, &d, &["init"]);
}

#[test]
fn this_repo_matches() {
    let py = need_python!();
    let repo: PathBuf = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../..");
    let repo = std::path::absolute(repo).unwrap();
    for args in [&["check"][..], &["export", "--json"], &["list"], &["refs", "D-0011"], &["refs", "dashboard"]] {
        compare(py, &repo, args);
    }
}
