//! The Python tool's test suite, ported: each test builds a project in
//! memory, runs commands on it and checks what they print and write.

use docket_ship_core::commands::{
    ListArgs, NewArgs, check_command, export_command, index_command, init_command, list_command, new_command,
    refs_command, supersede_command,
};
use docket_ship_core::{Files, Kind, MemoryFiles, Project};
use serde_json::Value;

struct Case {
    fs: MemoryFiles,
}

type Command<'a> = dyn Fn(&Project, &mut Vec<u8>, &mut Vec<u8>) -> i32 + 'a;

impl Case {
    /// A fresh project with one code file, set up by `init`.
    fn new() -> Case {
        let fs = MemoryFiles::new();
        fs.write("src/orders.ts", b"export const governOrder = () => 'pending_review'\n").unwrap();
        init_command(&fs, false, &mut Vec::new(), &mut Vec::new());
        Case { fs }
    }

    fn write(&self, rel: &str, text: &str) {
        self.fs.write(&format!("docs/{rel}"), text.as_bytes()).unwrap();
    }

    fn read(&self, path: &str) -> String {
        String::from_utf8(self.fs.read(path).unwrap()).unwrap()
    }

    fn spec(&self, body: &str) {
        self.spec_with(body, "active", "orders");
    }

    fn spec_with(&self, body: &str, status: &str, slug: &str) {
        self.write(
            &format!("spec/{slug}.md"),
            &format!("---\nid: {slug}\ntype: spec\ntitle: Orders\nstatus: {status}\nsummary: Orders.\n---\n\n{body}\n"),
        );
    }

    fn decision(&self, n: u32) {
        self.decision_with(n, "accepted", "[orders]", "[]", "");
    }

    fn decision_with(&self, n: u32, status: &str, affects: &str, supersedes: &str, by: &str) {
        self.write(
            &format!("decisions/D-{n:04}-d.md"),
            &format!(
                "---\nid: D-{n:04}\ntype: decision\ntitle: Decision {n}\nstatus: {status}\ndate: 2026-11-12\n\
                 summary: S.\naffects: {affects}\nsupersedes: {supersedes}\nsuperseded_by: {by}\n---\n\n## Context\n"
            ),
        );
    }

    fn ticket(&self, n: u32) {
        self.ticket_with(n, "open", "[orders]");
    }

    fn ticket_with(&self, n: u32, status: &str, specs: &str) {
        self.write(
            &format!("work/T-{n:04}-t.md"),
            &format!("---\nid: T-{n:04}\ntype: ticket\ntitle: Ticket {n}\nstatus: {status}\nsummary: S.\nspecs: {specs}\n---\n"),
        );
    }

    fn team_ticket(&self, n: u32, fields: &[&str], status: &str) {
        let fields: String = fields.iter().map(|f| format!("{f}\n")).collect();
        self.write(
            &format!("work/T-{n:04}-t.md"),
            &format!(
                "---\nid: T-{n:04}\ntype: ticket\ntitle: Ticket {n}\nstatus: {status}\nsummary: S.\nspecs: [orders]\n{fields}---\n"
            ),
        );
    }

    fn people(&self, value: &str) {
        let mut cfg = self.read("docket-ship.cfg");
        cfg.push_str(&format!("people: {value}\n"));
        self.fs.write("docket-ship.cfg", cfg.as_bytes()).unwrap();
    }

    /// Runs a command on a freshly loaded project: (exit code, stdout + stderr).
    fn run(&self, command: &Command) -> (i32, String) {
        let project = Project::load(&self.fs);
        let (mut out, mut err) = (Vec::new(), Vec::new());
        let code = command(&project, &mut out, &mut err);
        out.extend(err);
        (code, String::from_utf8(out).unwrap())
    }

    fn index(&self) -> String {
        self.run(&|p, o, e| index_command(p, o, e));
        self.read("docs/INDEX.md")
    }

    fn check(&self) -> (i32, String) {
        self.index();
        self.check_only()
    }

    fn check_only(&self) -> (i32, String) {
        self.run(&|p, o, e| check_command(p, false, false, o, e))
    }

    fn export(&self) -> (i32, Value) {
        self.index();
        let (code, out) = self.run(&|p, o, _| export_command(p, o));
        (code, serde_json::from_str(&out).unwrap())
    }

    fn new_doc(&self, kind: Kind, name: &str, setup: impl Fn(&mut NewArgs)) -> (i32, String) {
        let mut args = NewArgs {
            kind,
            name: name.into(),
            title: None,
            affects: None,
            supersedes: None,
            specs: None,
            decisions: None,
            assignee: None,
            priority: None,
            labels: None,
        };
        setup(&mut args);
        self.run(&|p, o, e| new_command(p, &args, "2026-12-03", o, e))
    }

    fn list(&self, args: ListArgs) -> String {
        self.run(&|p, o, _| list_command(p, &args, o)).1
    }

    fn files_in(&self, folder: &str) -> Vec<String> {
        let mut names: Vec<String> = self.fs.list(folder).into_iter().filter(|e| e.is_file).map(|e| e.name).collect();
        names.sort();
        names
    }
}

fn ids(out: &str) -> Vec<&str> {
    out.lines().map(|l| l.split_whitespace().next().unwrap()).collect()
}

// ── ProjectTest ─────────────────────────────────────────────────────────────

#[test]
fn init_produces_a_clean_project() {
    let c = Case::new();
    let (code, out) = c.check_only();
    assert_eq!(code, 0, "{out}");
    assert!(out.contains("0 errors, 0 warnings"));
    assert!(c.read("docket-ship.cfg").contains("code: [src]"));
}

#[test]
fn consistent_docs_pass() {
    let c = Case::new();
    c.spec("Orders are governed by `governOrder`. [D-0001]");
    c.decision(1);
    c.ticket(1);
    let (code, out) = c.check();
    assert_eq!(code, 0, "{out}");
    assert!(out.contains("0 errors, 0 warnings"));
}

#[test]
fn header_problems_are_errors() {
    let c = Case::new();
    c.write("spec/orders.md", "---\nid: orders\ntype: spec\nthis is not a header\n---\n");
    let (code, out) = c.check();
    assert_eq!(code, 1);
    assert!(out.contains("cannot parse header line"));
    assert!(out.contains("missing required header 'title'"));
}

#[test]
fn spec_citing_superseded_decision_is_an_error() {
    let c = Case::new();
    c.spec("Payments are taken up front. [D-0001]");
    c.decision_with(1, "superseded", "[orders]", "[]", "D-0002");
    c.decision_with(2, "accepted", "[orders]", "[D-0001]", "");
    let (code, out) = c.check();
    assert_eq!(code, 1);
    assert!(out.contains("cites superseded D-0001 (superseded by D-0002)"));
    assert!(out.contains("D-0002 affects this spec but is not cited in it"));
}

#[test]
fn supersede_command_links_both_sides_and_lists_stale_paragraphs() {
    let c = Case::new();
    c.spec("Payments are taken up front. [D-0001]");
    c.decision(1);
    c.decision(2);
    c.index();
    let (code, out) = c.run(&|p, o, e| supersede_command(p, "D-0001", "D-0002", o, e));
    assert_eq!(code, 0, "{out}");
    assert!(out.contains("docs/spec/orders.md:9: Payments are taken up front. [D-0001]"));
    let old = c.read("docs/decisions/D-0001-d.md");
    let new = c.read("docs/decisions/D-0002-d.md");
    assert!(old.contains("status: superseded"));
    assert!(old.contains("superseded_by: D-0002"));
    assert!(new.contains("supersedes: [D-0001]"));
    let (_, out) = c.check_only();
    assert!(out.contains("cites superseded D-0001"), "the spec still needs its update");
}

#[test]
fn accepted_decision_with_unmarked_predecessor() {
    let c = Case::new();
    c.spec("[D-0002]");
    c.decision_with(1, "accepted", "[]", "[]", "");
    c.decision_with(2, "accepted", "[orders]", "[D-0001]", "");
    let (_, out) = c.check();
    assert!(out.contains("run: docket-ship supersede D-0001 D-0002"));
}

#[test]
fn missing_symbol_is_flagged() {
    // The taskwyre case: a spec naming a field that no longer exists.
    let c = Case::new();
    c.spec("The card shows `sellerTier`, set by `governOrder`. [D-0001]");
    c.decision(1);
    let (code, out) = c.check();
    assert_eq!(code, 0, "warnings only: {out}");
    assert!(out.contains("names sellerTier, which is not found in the code"));
    assert!(!out.contains("governOrder"));
}

#[test]
fn missing_symbol_mentions_open_tickets() {
    let c = Case::new();
    c.spec("Refunds use `refundOrder`. [D-0001]");
    c.decision(1);
    c.ticket(1);
    assert!(c.check().1.contains("may describe planned work"));
}

#[test]
fn missing_path_is_flagged() {
    let c = Case::new();
    c.spec("See `src/orders.ts` and `src/gone.ts`. [D-0001]");
    c.decision(1);
    let (_, out) = c.check();
    assert!(out.contains("names path src/gone.ts"));
    assert!(!out.contains("src/orders.ts,"));
}

#[test]
fn history_phrases_warn_unless_ignored() {
    let c = Case::new();
    c.spec("Orders are not built yet. [D-0001]\nRefunds are not built yet. <!-- docket-ship:ignore -->");
    c.decision(1);
    assert_eq!(c.check().1.matches("reads as status or history").count(), 1);
}

#[test]
fn fenced_code_is_skipped() {
    let c = Case::new();
    c.spec("[D-0001]\n\n```\nnot yet D-9999 `missingThing`\n```");
    c.decision(1);
    let (code, out) = c.check();
    assert_eq!(code, 0, "{out}");
    assert!(out.contains("0 warnings"));
}

#[test]
fn dangling_references() {
    let c = Case::new();
    c.spec("See [missing](./nope.md) and D-0042.");
    c.ticket_with(1, "open", "[payments]");
    let (_, out) = c.check();
    assert!(out.contains("broken link: ./nope.md"));
    assert!(out.contains("cites D-0042, which does not exist"));
    assert!(out.contains("'specs' lists payments, which is not a known spec"));
}

#[test]
fn backticked_ids_are_examples_not_citations() {
    let c = Case::new();
    c.spec("[D-0001] In another project this would be `D-0042`.");
    c.decision(1);
    let (code, out) = c.check();
    assert_eq!(code, 0, "{out}");
}

#[test]
fn fix_rewrites_the_index() {
    let c = Case::new();
    c.spec("Text."); // the index is now stale
    let (code, out) = c.run(&|p, o, e| check_command(p, false, true, o, e));
    assert_eq!(code, 0, "{out}");
    assert!(out.contains("0 errors"));
}

#[test]
fn stale_index_is_an_error() {
    let c = Case::new();
    c.spec("Text.");
    let (code, out) = c.check_only();
    assert_eq!(code, 1);
    assert!(out.contains("INDEX.md:1: error: out of date"));
}

#[test]
fn conventions_drift_warns() {
    let c = Case::new();
    c.write("CONVENTIONS.md", "edited");
    assert!(c.check_only().1.contains("differs from this docket-ship's version"));
}

#[test]
fn new_assigns_sequential_ids() {
    let c = Case::new();
    c.new_doc(Kind::Decision, "First choice", |_| {});
    c.new_doc(Kind::Decision, "Second choice", |a| a.affects = Some("orders".into()));
    assert_eq!(c.files_in("docs/decisions"), ["D-0001-first-choice.md", "D-0002-second-choice.md"]);
    let text = c.read("docs/decisions/D-0002-second-choice.md");
    assert!(text.contains("affects: [orders]"));
    assert!(text.contains("status: proposed"));
    assert!(text.contains("date: 2026-12-03"));
}

#[test]
fn index_lists_open_tickets_per_spec() {
    let c = Case::new();
    c.spec("[D-0001]");
    c.decision(1);
    c.ticket(1);
    c.ticket_with(2, "done", "[orders]");
    let index = c.index();
    assert!(index.contains("· open: T-0001"));
    assert!(!index.contains("T-0002-t.md"));
    assert!(index.contains("1 closed"));
}

#[test]
fn refs_finds_header_and_body_references() {
    let c = Case::new();
    c.spec("Uses [D-0001].");
    c.decision(1);
    c.ticket(1);
    c.write(
        "work/T-0002-x.md",
        "---\nid: T-0002\ntype: ticket\ntitle: X\nstatus: open\nsummary: S.\ndecisions: [D-0001]\n---\n",
    );
    let (_, out) = c.run(&|p, o, _| refs_command(p, "D-0001", o));
    assert!(out.contains("docs/spec/orders.md:9: Uses [D-0001]."));
    assert!(out.contains("docs/work/T-0002-x.md:1: decisions: D-0001"));
}

#[test]
fn export_clean_project() {
    let c = Case::new();
    c.spec("Orders are governed by `governOrder`. [D-0001] See `D-0099`.");
    c.decision(1);
    c.ticket(1);
    let (code, data) = c.export();
    assert_eq!(code, 0);
    assert_eq!(data["format"], 1);
    assert_eq!(data["conventions"], "v3");
    assert_eq!(data["tool_version"], docket_ship_core::VERSION);
    assert_eq!(data["issues"], serde_json::json!([]));
    let docs = data["docs"].as_array().unwrap();
    let mut doc_ids: Vec<&str> = docs.iter().map(|d| d["id"].as_str().unwrap()).collect();
    doc_ids.sort();
    assert_eq!(doc_ids, ["D-0001", "T-0001", "orders"]);
    let spec = docs.iter().find(|d| d["id"] == "orders").unwrap().as_object().unwrap();
    assert_eq!(spec.keys().take(5).collect::<Vec<_>>(), ["id", "type", "title", "status", "summary"]);
    assert_eq!(spec["path"], "docs/spec/orders.md");
    assert_eq!(spec["cites"], serde_json::json!(["D-0001"]), "the backticked id is an example");
}

#[test]
fn export_list_and_empty_values() {
    let c = Case::new();
    c.spec("[D-0001]");
    c.decision(1);
    let (_, data) = c.export();
    let decision = data["docs"].as_array().unwrap().iter().find(|d| d["id"] == "D-0001").unwrap();
    assert_eq!(decision["affects"], serde_json::json!(["orders"]));
    assert_eq!(decision["supersedes"], serde_json::json!([]));
    assert!(decision["superseded_by"].is_null());
}

#[test]
fn export_includes_errors_and_still_exits_0() {
    let c = Case::new();
    c.spec("Uses [D-0042].");
    let (code, data) = c.export();
    assert_eq!(code, 0);
    let expected = serde_json::json!({ "path": "docs/spec/orders.md", "line": 9, "level": "error",
                                       "message": "cites D-0042, which does not exist" });
    assert!(data["issues"].as_array().unwrap().contains(&expected));
}

// ── TicketFieldsTest ────────────────────────────────────────────────────────

fn team_case() -> Case {
    let c = Case::new();
    c.spec("[D-0001]");
    c.decision(1);
    c
}

#[test]
fn fields_are_optional_and_change_nothing_when_unused() {
    let c = team_case();
    c.ticket(2);
    c.ticket(1);
    let (code, out) = c.check();
    assert_eq!(code, 0, "{out}");
    assert!(out.contains("0 errors, 0 warnings"));
    let index = c.index();
    assert!(!index.contains("## Labels"));
    assert!(index.contains("· open · Ticket 1 · specs: orders\n"));
    assert!(index.find("T-0001-t.md") < index.find("T-0002-t.md"));
}

#[test]
fn valid_fields_pass() {
    let c = team_case();
    c.people("[anna, ben-k]");
    c.team_ticket(1, &["assignee: ben-k", "priority: urgent", "labels: [export, ui]"], "open");
    let (code, out) = c.check();
    assert_eq!(code, 0, "{out}");
    assert!(out.contains("0 errors, 0 warnings"));
}

#[test]
fn assignee_must_be_in_people() {
    let c = team_case();
    c.team_ticket(1, &["assignee: anna"], "open");
    let (code, out) = c.check();
    assert_eq!(code, 1);
    assert!(out.contains("assignee 'anna' is not in people in docket-ship.cfg; add them there first"));
    c.people("[anna]");
    let (code, out) = c.check();
    assert_eq!(code, 0, "{out}");
}

#[test]
fn bad_values_are_errors() {
    let c = team_case();
    c.people("[anna, Ben]");
    c.team_ticket(1, &["assignee: [anna]", "priority: p1", "labels: [UI, ok]"], "open");
    let (code, out) = c.check();
    assert_eq!(code, 1);
    assert!(out.contains("people: 'Ben' must be lowercase"));
    assert!(out.contains("'assignee' takes one value, not a list"));
    assert!(out.contains("priority 'p1' is not one of urgent, high, normal, low"));
    assert!(out.contains("label 'UI' must be lowercase"));
    assert!(!out.contains("unknown"));
}

#[test]
fn near_duplicate_label_warns_on_open_tickets_only() {
    let c = team_case();
    c.team_ticket(1, &["labels: [code-review]"], "open");
    c.team_ticket(2, &["labels: [code-review]"], "open");
    c.team_ticket(3, &["labels: [codereviews]"], "open");
    c.team_ticket(4, &["labels: [codereview]"], "done");
    let (code, out) = c.check();
    assert_eq!(code, 0, "warnings only: {out}");
    assert!(
        out.contains(
            "T-0003-t.md:1: warning: label 'codereviews' looks like 'code-review' (on 2 tickets); use that one"
        )
    );
    assert!(!out.contains("T-0004"));
    assert!(out.contains("1 warning"));
}

#[test]
fn index_shows_fields_sorts_by_priority_and_lists_labels() {
    let c = team_case();
    c.people("[anna]");
    c.team_ticket(1, &["priority: low", "labels: [ui]"], "open");
    c.team_ticket(2, &["priority: urgent", "assignee: anna", "labels: [export, ui]"], "open");
    c.team_ticket(3, &["priority: normal"], "open");
    c.team_ticket(4, &["labels: [docs]"], "done");
    let index = c.index();
    assert!(index.contains("· open · Ticket 2 · urgent · @anna · #export #ui · specs: orders"));
    assert!(index.contains("· open · Ticket 3 · specs: orders"), "normal is not shown");
    let order: Vec<usize> = [2, 3, 1].iter().map(|n| index.find(&format!("T-{n:04}-t.md")).unwrap()).collect();
    assert!(order.windows(2).all(|w| w[0] < w[1]));
    assert!(index.contains("## Labels\n\nui (2) · export (1) · docs (0)\n"));
}

#[test]
fn new_ticket_takes_fields() {
    let c = team_case();
    c.people("[anna]");
    let (code, out) = c.new_doc(Kind::Ticket, "Page the queue", |a| {
        a.assignee = Some("anna".into());
        a.priority = Some("high".into());
        a.labels = Some("ui,export".into());
    });
    assert_eq!(code, 0, "{out}");
    let text = c.read("docs/work/T-0001-page-the-queue.md");
    assert!(text.contains("blocked_by: []\nassignee: anna\npriority: high\nlabels: [ui, export]\n---"));
    let (code, out) = c.check_only();
    assert_eq!(code, 0, "{out}");
}

#[test]
fn new_ticket_refuses_an_unknown_assignee() {
    let c = team_case();
    let (code, out) = c.new_doc(Kind::Ticket, "Page the queue", |a| a.assignee = Some("zoe".into()));
    assert_eq!(code, 2);
    assert!(out.contains("'zoe' is not in people in docket-ship.cfg"));
    assert!(c.files_in("docs/work").is_empty());
    let (code, _) = c.new_doc(Kind::Decision, "Use X", |a| a.priority = Some("high".into()));
    assert_eq!(code, 2);
}

#[test]
fn list_filters_by_field() {
    let c = team_case();
    c.people("[anna]");
    c.team_ticket(1, &["assignee: anna", "labels: [ui]"], "open");
    c.team_ticket(2, &["priority: high"], "open");
    c.team_ticket(3, &[], "open");
    let out = c.list(ListArgs { assignee: Some("anna".into()), ..Default::default() });
    assert!(out.contains("T-0001"));
    assert!(out.contains("@anna  #ui  [orders]"));
    assert!(!out.contains("T-0002"));
    let out = c.list(ListArgs { kind: Some(Kind::Ticket), priority: Some("normal".into()), ..Default::default() });
    assert_eq!(ids(&out), ["T-0001", "T-0003"]);
    let out = c.list(ListArgs { kind: Some(Kind::Ticket), label: Some("ui".into()), ..Default::default() });
    assert_eq!(ids(&out), ["T-0001"]);
}

#[test]
fn export_has_people_and_fields_only_when_set() {
    let c = team_case();
    c.people("[anna]");
    c.team_ticket(1, &["assignee: anna", "priority: high", "labels: [ui]"], "open");
    c.ticket(2);
    let (_, data) = c.export();
    assert_eq!(data["people"], serde_json::json!(["anna"]));
    let docs = data["docs"].as_array().unwrap();
    let t1 = docs.iter().find(|d| d["id"] == "T-0001").unwrap();
    let t2 = docs.iter().find(|d| d["id"] == "T-0002").unwrap();
    assert_eq!(t1["assignee"], "anna");
    assert_eq!(t1["labels"], serde_json::json!(["ui"]));
    assert!(t2.get("priority").is_none());
}

#[test]
fn export_people_defaults_to_empty() {
    let c = team_case();
    assert_eq!(c.export().1["people"], serde_json::json!([]));
}

// ── Beyond the Python suite ─────────────────────────────────────────────────

#[test]
fn paths_outside_the_root_name_nothing_in_memory() {
    let c = Case::new();
    c.spec("See [up](../../../../etc/hosts) and `../../outside/x.ts`. [D-0001]");
    c.decision(1);
    let (_, out) = c.check();
    assert!(out.contains("broken link: ../../../../etc/hosts"));
}

#[test]
fn retired_spec_with_open_ticket_warns() {
    let c = Case::new();
    c.spec_with("[D-0001]", "retired", "orders");
    c.decision(1);
    c.ticket(1);
    assert!(c.check().1.contains("T-0001-t.md:1: warning: open ticket implements retired spec 'orders'"));
}

// ── Paths outside the project root (T-0017) ─────────────────────────────────

/// The project's files, recording every path the core asks about.
struct Watched<'a> {
    inner: &'a MemoryFiles,
    asked: std::cell::RefCell<Vec<String>>,
}

impl Watched<'_> {
    fn ask(&self, path: &str) {
        self.asked.borrow_mut().push(path.to_string());
    }

    /// The paths asked about that are absolute or climb above the root.
    fn outside(&self) -> Vec<String> {
        let leaves = |p: &str| {
            let b = p.as_bytes();
            let absolute = p.starts_with('/') || p.starts_with('\\') || (b.len() >= 2 && b[1] == b':');
            let mut depth = 0i32;
            absolute
                || p.split(['/', '\\']).any(|part| {
                    match part {
                        "" | "." => {}
                        ".." => depth -= 1,
                        _ => depth += 1,
                    }
                    depth < 0
                })
        };
        self.asked.borrow().iter().filter(|p| leaves(p)).cloned().collect()
    }
}

impl Files for Watched<'_> {
    fn read(&self, path: &str) -> Option<Vec<u8>> {
        self.ask(path);
        self.inner.read(path)
    }
    fn list(&self, path: &str) -> Vec<docket_ship_core::Entry> {
        self.ask(path);
        self.inner.list(path)
    }
    fn exists(&self, path: &str) -> bool {
        self.ask(path);
        self.inner.exists(path)
    }
    fn is_dir(&self, path: &str) -> bool {
        self.ask(path);
        self.inner.is_dir(path)
    }
    fn write(&self, path: &str, data: &[u8]) -> std::io::Result<()> {
        self.ask(path);
        self.inner.write(path, data)
    }
    fn make_dir(&self, path: &str) -> std::io::Result<()> {
        self.ask(path);
        self.inner.make_dir(path)
    }
}

impl Case {
    fn config(&self, from: &str, to: &str) {
        let cfg = self.read("docket-ship.cfg");
        assert!(cfg.contains(from), "docket-ship.cfg has no {from:?}");
        self.fs.write("docket-ship.cfg", cfg.replacen(from, to, 1).as_bytes()).unwrap();
    }

    /// Checks the project through a [`Watched`] file interface:
    /// (exit code, output, paths asked about outside the root).
    fn check_watched(&self) -> (i32, String, Vec<String>) {
        self.index();
        let files = Watched { inner: &self.fs, asked: Default::default() };
        let project = Project::load(&files);
        let (mut out, mut err) = (Vec::new(), Vec::new());
        let code = check_command(&project, false, false, &mut out, &mut err);
        out.extend(err);
        (code, String::from_utf8(out).unwrap(), files.outside())
    }
}

#[test]
fn docs_outside_the_root_is_a_config_error_and_not_read() {
    for docs in ["../shared-docs", "docs/../../shared-docs", "/etc", "C:/docs"] {
        let c = Case::new();
        c.spec("Orders.");
        c.config("docs: docs", &format!("docs: {docs}"));
        let (code, out, outside) = c.check_watched();
        assert_eq!(code, 1, "{docs}: {out}");
        assert!(
            out.contains(&format!("docket-ship.cfg:1: error: docket-ship.cfg: docs '{docs}' is outside the project root; using 'docs' instead")),
            "{docs}: {out}"
        );
        assert!(outside.is_empty(), "{docs}: asked about {outside:?}");
        // The default folder is read instead, so the spec is still checked.
        assert!(out.contains("in 1 docs"), "{docs}: {out}");
    }
}

#[test]
fn docs_inside_the_root_resolves_dot_dot() {
    let c = Case::new();
    c.spec("Orders.");
    c.config("docs: docs", "docs: src/../docs");
    let (code, out, outside) = c.check_watched();
    assert_eq!((code, outside.len()), (0, 0), "{out}");
}

#[test]
fn code_root_outside_the_root_is_a_config_error_and_not_read() {
    let c = Case::new();
    c.config("code: [src]", "code: [src, ../other, /usr/src]");
    c.spec("Calls `governOrder`.");
    let (code, out, outside) = c.check_watched();
    assert_eq!(code, 1, "{out}");
    assert!(out.contains("code '../other' is outside the project root and is not read"), "{out}");
    assert!(out.contains("code '/usr/src' is outside the project root and is not read"), "{out}");
    // The root inside the project is still read.
    assert!(!out.contains("governOrder"), "{out}");
    assert!(outside.is_empty(), "asked about {outside:?}");
}

#[test]
fn paths_in_doc_bodies_outside_the_root_are_missing_and_never_asked() {
    let c = Case::new();
    c.fs.write("outside-but-real.md", b"# Up one\n").unwrap();
    c.spec(
        "[inside](../../outside-but-real.md) [up](../../../secret.md) [abs](/etc/passwd.md)\n\n\
         `src/orders.ts` `../secret/key.ts` `/etc/hosts.conf`",
    );
    let (code, out, outside) = c.check_watched();
    assert_eq!(code, 1, "{out}");
    assert!(!out.contains("broken link: ../../outside-but-real.md"), "{out}");
    assert!(out.contains("broken link: ../../../secret.md"), "{out}");
    assert!(out.contains("broken link: /etc/passwd.md"), "{out}");
    assert!(out.contains("names path ../secret/key.ts, which does not exist"), "{out}");
    assert!(out.contains("names path /etc/hosts.conf, which does not exist"), "{out}");
    assert!(!out.contains("src/orders.ts,"), "{out}");
    assert!(outside.is_empty(), "asked about {outside:?}");
}

// ── Frozen decisions (T-0003) ───────────────────────────────────────────────

/// A last commit held in memory: each path's committed text.
#[derive(Default)]
struct Head(std::collections::HashMap<String, Vec<u8>>);

impl docket_ship_core::History for Head {
    fn changed_since_head(&self, path: &str) -> Option<Vec<u8>> {
        self.0.get(path).cloned()
    }
}

const DECISION_PATH: &str = "docs/decisions/D-0001-d.md";

impl Case {
    /// Remembers a file's current text as the last commit's.
    fn commit(&self, head: &mut Head, path: &str) {
        head.0.insert(path.to_string(), self.fs.read(path).unwrap());
    }

    /// Checks with `head` as the last commit; Head lists only changed files.
    fn check_with(&self, head: &Head) -> (i32, String) {
        self.index();
        let changed = Head(
            head.0
                .iter()
                .filter(|(p, text)| self.fs.read(p).as_ref() != Some(*text))
                .map(|(p, t)| (p.clone(), t.clone()))
                .collect(),
        );
        let project = Project::load(&self.fs).with_history(&changed);
        let (mut out, mut err) = (Vec::new(), Vec::new());
        let code = check_command(&project, false, false, &mut out, &mut err);
        out.extend(err);
        (code, String::from_utf8(out).unwrap())
    }

    fn edit(&self, path: &str, from: &str, to: &str) {
        let text = self.read(path);
        assert!(text.contains(from), "{path} has no {from:?}");
        self.fs.write(path, text.replacen(from, to, 1).as_bytes()).unwrap();
    }
}

fn frozen_case() -> (Case, Head) {
    let c = Case::new();
    c.spec("Orders. [D-0001] [D-0002]");
    c.decision(1);
    c.decision_with(2, "proposed", "[orders]", "[]", "");
    let mut head = Head::default();
    c.commit(&mut head, DECISION_PATH);
    c.commit(&mut head, "docs/decisions/D-0002-d.md");
    (c, head)
}

#[test]
fn editing_an_accepted_decision_warns_at_the_changed_line() {
    let (c, head) = frozen_case();
    c.edit(DECISION_PATH, "## Context\n", "## Context\n\nA second thought.\n");
    let (code, out) = c.check_with(&head);
    assert_eq!(code, 0, "{out}");
    assert!(
        out.contains("D-0001-d.md:15: warning: D-0001 was accepted at the last commit and has changed since"),
        "{out}"
    );
}

#[test]
fn editing_a_frozen_header_key_warns() {
    let (c, head) = frozen_case();
    c.edit(DECISION_PATH, "summary: S.", "summary: Something else.");
    let out = c.check_with(&head).1;
    assert!(out.contains("D-0001-d.md:7: warning: D-0001 was accepted"), "{out}");
}

#[test]
fn superseding_changes_only_what_is_allowed() {
    let (c, head) = frozen_case();
    c.decision_with(3, "accepted", "[orders]", "[D-0001]", "");
    c.spec("Orders. [D-0002] [D-0003]");
    let (code, out) = c.run(&|p, o, e| supersede_command(p, "D-0001", "D-0003", o, e));
    assert_eq!(code, 0, "{out}");
    let out = c.check_with(&head).1;
    assert!(!out.contains("at the last commit"), "{out}");
    assert!(c.read(DECISION_PATH).contains("superseded_by: D-0003"));
}

#[test]
fn a_superseded_decision_stays_frozen() {
    let (c, mut head) = frozen_case();
    c.edit(DECISION_PATH, "status: accepted", "status: superseded");
    c.edit(DECISION_PATH, "superseded_by: ", "superseded_by: D-0003");
    c.decision_with(3, "accepted", "[orders]", "[D-0001]", "");
    c.spec("Orders. [D-0002] [D-0003]");
    c.commit(&mut head, DECISION_PATH);
    c.edit(DECISION_PATH, "## Context\n", "## Context\n\nRewritten.\n");
    let out = c.check_with(&head).1;
    assert!(out.contains("D-0001 was superseded at the last commit and has changed since"), "{out}");
}

#[test]
fn proposed_new_and_line_ending_changes_do_not_warn() {
    let (c, head) = frozen_case();
    // Proposed at the last commit: still being written.
    c.edit("docs/decisions/D-0002-d.md", "## Context\n", "## Context\n\nMore.\n");
    // Not in the last commit at all.
    c.decision(4);
    // Only line endings differ.
    let crlf = c.read(DECISION_PATH).replace('\n', "\r\n");
    c.fs.write(DECISION_PATH, crlf.as_bytes()).unwrap();
    c.spec("Orders. [D-0001] [D-0002] [D-0004]");
    let out = c.check_with(&head).1;
    assert!(!out.contains("at the last commit"), "{out}");
}

#[test]
fn without_history_the_rule_is_skipped() {
    let (c, _) = frozen_case();
    c.edit(DECISION_PATH, "## Context\n", "## Context\n\nA second thought.\n");
    let out = c.check().1;
    assert!(!out.contains("at the last commit"), "{out}");
}

// ── Decision dates (T-0005) ─────────────────────────────────────────────────

/// A project whose one decision has the given `date`, plus `recorded` when set.
fn dated(date: &str, recorded: Option<&str>) -> Case {
    let c = Case::new();
    c.spec("Orders. [D-0001]");
    c.decision(1);
    c.edit(DECISION_PATH, "date: 2026-11-12", format!("date: {date}").trim_end());
    if let Some(recorded) = recorded {
        c.edit(DECISION_PATH, "superseded_by:", &format!("recorded: {recorded}\nsuperseded_by:"));
    }
    c
}

#[test]
fn date_may_be_a_day_a_month_a_year_or_empty() {
    for date in ["2026-09-15", "2026-09", "2026", ""] {
        let (code, out) = dated(date, Some("2026-11-12")).check();
        assert_eq!(code, 0, "date {date:?}: {out}");
        assert!(!out.contains("warning:"), "date {date:?}: {out}");
    }
}

#[test]
fn malformed_dates_are_errors() {
    for date in ["2026-9", "2026-13", "2026-09-32", "Sept 2026", "26-09-15"] {
        let out = dated(date, None).check().1;
        assert!(
            out.contains("error: date must be YYYY-MM-DD, YYYY-MM or YYYY, or empty when unknown"),
            "{date}: {out}"
        );
    }
    for recorded in ["2026-11", "2026", "12/11/2026"] {
        let out = dated("2026-09", Some(recorded)).check().1;
        assert!(out.contains("error: recorded must be YYYY-MM-DD"), "{recorded}: {out}");
    }
}

#[test]
fn date_cannot_fall_after_recorded() {
    let out = dated("2026-12-01", Some("2026-11-12")).check().1;
    assert!(out.contains("error: date 2026-12-01 is after recorded 2026-11-12"), "{out}");
    let out = dated("2026-12", Some("2026-11-12")).check().1;
    assert!(out.contains("error: date 2026-12 is after recorded 2026-11-12"), "{out}");
    // The same month or year as recorded is not after it.
    for date in ["2026-11", "2026", "2026-11-12"] {
        assert_eq!(dated(date, Some("2026-11-12")).check().0, 0, "{date}");
    }
}

#[test]
fn index_shows_partial_and_missing_dates() {
    let c = dated("2026-09", Some("2026-11-12"));
    assert!(c.index().contains("· accepted · 2026-09 — Decision 1"));
    let c = dated("", Some("2026-11-12"));
    assert!(c.index().contains("· accepted · undated — Decision 1"));
}

#[test]
fn export_passes_recorded_through() {
    let (_, data) = dated("2026-09", Some("2026-11-12")).export();
    let decision = data["docs"].as_array().unwrap().iter().find(|d| d["id"] == "D-0001").unwrap();
    assert_eq!(decision["date"], "2026-09");
    assert_eq!(decision["recorded"], "2026-11-12");
    let (_, data) = dated("", None).export();
    let decision = data["docs"].as_array().unwrap().iter().find(|d| d["id"] == "D-0001").unwrap();
    assert!(decision["date"].is_null());
}

// ── References from code (T-0006) ───────────────────────────────────────────

/// A project with an accepted D-0001, a spec citing it, and `code` written to
/// src/billing.ts. Comment markers are written `%%` (line) and `%*` (block)
/// and swapped in here, so this file's own comments name no made-up ids when
/// docket-ship checks this repo.
fn with_code(code: &str) -> Case {
    let c = Case::new();
    c.spec("Orders. [D-0001]");
    c.decision(1);
    let code = code.replace("%%", "//").replace("%*", "/*");
    c.fs.write("src/billing.ts", code.as_bytes()).unwrap();
    c
}

#[test]
fn ids_and_doc_paths_in_code_comments_must_exist() {
    let c = with_code(
        "%% Orders follow D-0001 and docs/spec/orders.md.\n\
         export const bill = () => 0; %% D-0042 and T-0007 are gone\n\
         %* See docs/spec/payments.md\n   and ../docs/spec/orders.md */\n",
    );
    let (code, out) = c.check();
    assert_eq!(code, 1, "{out}");
    assert!(out.contains("src/billing.ts:2: error: names D-0042, which does not exist"), "{out}");
    assert!(out.contains("src/billing.ts:2: error: names T-0007, which does not exist"), "{out}");
    assert!(out.contains("src/billing.ts:3: error: names docs/spec/payments.md, which does not exist"), "{out}");
    assert!(!out.contains("D-0001,"), "{out}");
    assert!(!out.contains("orders.md, which"), "{out}");
}

#[test]
fn citing_a_superseded_decision_in_code_warns() {
    let c = with_code("%% Billing waits for D-0001.\n");
    c.decision_with(2, "accepted", "[orders]", "[D-0001]", "");
    c.spec("Orders. [D-0002]");
    c.run(&|p, o, e| supersede_command(p, "D-0001", "D-0002", o, e));
    let (code, out) = c.check();
    assert_eq!(code, 0, "{out}");
    assert!(out.contains("src/billing.ts:1: warning: cites superseded D-0001 (superseded by D-0002)"), "{out}");
}

#[test]
fn strings_examples_and_ignored_lines_name_nothing() {
    let c = with_code(
        "export const fixture = 'D-0099 docs/spec/none.md';\n\
         %% An id in backticks is an example: `D-0098`, `docs/spec/none.md`.\n\
         %% D-0097 was renamed docket-ship:ignore\n\
         const url = \"https://example.com/D-0096\";\n",
    );
    let (code, out) = c.check();
    assert_eq!(code, 0, "{out}");
}

#[test]
fn files_without_comment_syntax_are_not_scanned() {
    // json is a default extension, for symbols in message catalogs.
    let c = with_code("export const bill = () => 0;\n");
    c.fs.write("src/messages.json", b"{\"a\": \"// see D-0098\"}").unwrap();
    let (code, out) = c.check();
    assert_eq!(code, 0, "{out}");
}

#[test]
fn without_code_roots_code_is_not_scanned() {
    let c = with_code("%% D-0099\n");
    c.config("code: [src]", "code: []");
    let (code, out) = c.check();
    assert_eq!(code, 0, "{out}");
}
