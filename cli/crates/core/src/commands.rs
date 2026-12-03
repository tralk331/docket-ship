//! The commands, over the file interface. They print to `out` and `err` and
//! return the exit code; the binary only parses arguments and finds the root.

use std::collections::BTreeSet;
use std::io::Write;

use crate::check::check;
use crate::export::export_json;
use crate::files::Files;
use crate::header::{format_list, set_header_value};
use crate::index::{ticket_fields, write_index};
use crate::paths;
use crate::patterns::{DECISION_FILE, LINK, NAME, NOT_SLUG, SPEC_ID, TICKET_FILE, cited};
use crate::project::{BUNDLED_CONVENTIONS, CONFIG, CONVENTIONS, DEFAULT_PRIORITY, INDEX, Kind, LIST_KEYS, Project};
use crate::text::{decode_text, strip};

/// Exit code for a refused command.
pub const FAILED: i32 = 2;

pub fn fail(err: &mut dyn Write, message: &str) -> i32 {
    let _ = writeln!(err, "docket-ship: {message}");
    FAILED
}

fn given(value: &Option<String>) -> Option<&str> {
    value.as_deref().filter(|v| !v.is_empty())
}

fn split_ids(value: &Option<String>) -> Vec<String> {
    value.as_deref().unwrap_or("").split(',').map(strip).filter(|v| !v.is_empty()).map(String::from).collect()
}

// ── check, index, export ────────────────────────────────────────────────────

pub fn check_command(p: &Project, strict: bool, fix: bool, out: &mut dyn Write, err: &mut dyn Write) -> i32 {
    if fix && let Err(e) = write_index(p) {
        return fail(err, &format!("cannot write the index: {e}"));
    }
    let issues = check(p);
    for issue in &issues {
        let _ = writeln!(out, "{}:{}: {}: {}", issue.path, issue.line, issue.level, issue.message);
    }
    let errors = issues.iter().filter(|i| i.level == "error").count();
    let warnings = issues.len() - errors;
    let s = |n: usize| if n == 1 { "" } else { "s" };
    let _ = writeln!(
        out,
        "docket-ship: {errors} error{}, {warnings} warning{} in {} docs",
        s(errors),
        s(warnings),
        p.docs.len()
    );
    if errors > 0 || (strict && warnings > 0) { 1 } else { 0 }
}

pub fn index_command(p: &Project, out: &mut dyn Write, err: &mut dyn Write) -> i32 {
    match write_index(p) {
        Ok(path) => {
            let _ = writeln!(out, "wrote {path}");
            0
        }
        Err(e) => fail(err, &format!("cannot write the index: {e}")),
    }
}

/// Exits 0 even when the check finds errors: they are part of the output.
pub fn export_command(p: &Project, out: &mut dyn Write) -> i32 {
    let _ = writeln!(out, "{}", export_json(p));
    0
}

// ── new ─────────────────────────────────────────────────────────────────────

pub struct NewArgs {
    pub kind: Kind,
    /// Title for a decision or ticket, slug for a spec.
    pub name: String,
    /// A spec's title.
    pub title: Option<String>,
    pub affects: Option<String>,
    pub supersedes: Option<String>,
    pub specs: Option<String>,
    pub decisions: Option<String>,
    pub assignee: Option<String>,
    pub priority: Option<String>,
    pub labels: Option<String>,
}

pub fn slugify(title: &str) -> String {
    let lower = title.to_lowercase();
    let replaced = NOT_SLUG.replace_all(&lower, "-");
    let mut slug = replaced.trim_matches('-');
    if slug.len() > 50 {
        // Cut at a word boundary so the filename stays readable.
        let head = &slug[..51];
        slug = match head.rsplit_once('-') {
            Some((before, _)) => before,
            None => &slug[..50],
        };
    }
    if slug.is_empty() { "untitled".into() } else { slug.to_string() }
}

fn next_id(p: &Project, kind: Kind) -> String {
    let pattern = if kind == Kind::Decision { &DECISION_FILE } else { &TICKET_FILE };
    let folder = p.path_in_docs(kind.folder());
    let highest = p
        .files
        .list(&folder)
        .iter()
        .filter(|e| e.name.ends_with(".md"))
        .filter_map(|e| pattern.captures(&e.name).and_then(|c| c[1].parse::<u32>().ok()))
        .max()
        .unwrap_or(0);
    format!("{}-{:04}", kind.prefix(), highest + 1)
}

/// The optional header lines for `new ticket`.
fn new_ticket_fields(p: &Project, args: &NewArgs) -> Result<String, String> {
    let labels = split_ids(&args.labels);
    let mut lines = Vec::new();
    if let Some(assignee) = given(&args.assignee) {
        if !p.people().iter().any(|n| n == assignee) {
            return Err(format!("'{assignee}' is not in people in {CONFIG}; add them there first"));
        }
        lines.push(format!("assignee: {assignee}"));
    }
    if let Some(priority) = given(&args.priority) {
        lines.push(format!("priority: {priority}"));
    }
    if !labels.is_empty() {
        let bad: Vec<&str> = labels.iter().filter(|l| !NAME.is_match(l)).map(String::as_str).collect();
        if !bad.is_empty() {
            return Err(format!("labels must be lowercase letters, digits and hyphens: {}", bad.join(", ")));
        }
        lines.push(format!("labels: {}", format_list(&labels)));
    }
    Ok(lines.iter().map(|l| format!("{l}\n")).collect())
}

fn template(kind: Kind, id: &str, title: &str, today: &str, args: &NewArgs, fields: &str) -> String {
    match kind {
        Kind::Decision => format!(
            "---\nid: {id}\ntype: decision\ntitle: {title}\nstatus: proposed\ndate: {today}\nsummary: {title}.\n\
             affects: {}\nsupersedes: {}\nsuperseded_by:\n---\n\n## Context\n\n\
             What forces this choice, in a few lines.\n\n## Decision\n\nWhat we do.\n\n## Consequences\n\n\
             What follows, good and bad. Which specs change.\n",
            format_list(&split_ids(&args.affects)),
            format_list(&split_ids(&args.supersedes)),
        ),
        Kind::Ticket => format!(
            "---\nid: {id}\ntype: ticket\ntitle: {title}\nstatus: open\nsummary: {title}.\nspecs: {}\n\
             decisions: {}\nblocked_by: []\n{fields}---\n\n## Done when\n\n-\n",
            format_list(&split_ids(&args.specs)),
            format_list(&split_ids(&args.decisions)),
        ),
        Kind::Spec => {
            format!("---\nid: {id}\ntype: spec\ntitle: {title}\nstatus: draft\nsummary: {title}.\n---\n\n# {title}\n\n")
        }
    }
}

/// `today` is the local date as YYYY-MM-DD, for a decision's `date`.
pub fn new_command(p: &Project, args: &NewArgs, today: &str, out: &mut dyn Write, err: &mut dyn Write) -> i32 {
    let kind = args.kind;
    let mut fields = String::new();
    if kind == Kind::Ticket {
        match new_ticket_fields(p, args) {
            Ok(f) => fields = f,
            Err(message) => return fail(err, &message),
        }
    } else if given(&args.assignee).is_some() || given(&args.priority).is_some() || given(&args.labels).is_some() {
        return fail(err, "--assignee, --priority and --labels are for tickets");
    }
    let folder = p.path_in_docs(kind.folder());
    if let Err(e) = p.files.make_dir(&folder) {
        return fail(err, &format!("cannot create {folder}: {e}"));
    }
    let (id, title, filename) = if kind == Kind::Spec {
        if !SPEC_ID.is_match(&args.name) {
            return fail(err, "spec slug must be lowercase letters, digits and hyphens");
        }
        let title = given(&args.title).unwrap_or(&args.name).to_string();
        (args.name.clone(), title, format!("{}.md", args.name))
    } else {
        let id = next_id(p, kind);
        let filename = format!("{id}-{}.md", slugify(&args.name));
        (id, args.name.clone(), filename)
    };
    let path = paths::join(&folder, &filename);
    if p.files.exists(&path) {
        return fail(err, &format!("{path} already exists"));
    }
    let text = template(kind, &id, &title, today, args, &fields);
    if let Err(e) = p.files.write(&path, text.as_bytes()) {
        return fail(err, &format!("cannot write {path}: {e}"));
    }
    if let Err(e) = write_index(&Project::load(p.files)) {
        return fail(err, &format!("cannot write the index: {e}"));
    }
    let _ = writeln!(out, "created {path} ({id}); index updated");
    0
}

// ── list, refs ──────────────────────────────────────────────────────────────

#[derive(Default)]
pub struct ListArgs {
    pub kind: Option<Kind>,
    pub status: Option<String>,
    /// Leave out closed and retired docs.
    pub open: bool,
    pub assignee: Option<String>,
    pub priority: Option<String>,
    pub label: Option<String>,
}

pub fn list_command(p: &Project, args: &ListArgs, out: &mut dyn Write) -> i32 {
    let by_field = given(&args.assignee).is_some() || given(&args.priority).is_some() || given(&args.label).is_some();
    // A ticket-field filter only makes sense for tickets.
    let wanted: Vec<Kind> =
        if by_field { vec![Kind::Ticket] } else { args.kind.map_or_else(|| Kind::ALL.to_vec(), |k| vec![k]) };
    for kind in wanted {
        for doc in p.of(kind) {
            if given(&args.status).is_some_and(|s| doc.status() != s) {
                continue;
            }
            if args.open && matches!(doc.status(), "retired" | "rejected" | "superseded" | "done" | "dropped") {
                continue;
            }
            if given(&args.assignee).is_some_and(|a| doc.text("assignee") != a) {
                continue;
            }
            let priority = if doc.text("priority").is_empty() { DEFAULT_PRIORITY } else { doc.text("priority") };
            if given(&args.priority).is_some_and(|wanted| priority != wanted) {
                continue;
            }
            if given(&args.label).is_some_and(|l| !doc.list("labels").iter().any(|x| x == l)) {
                continue;
            }
            let mut extra = String::new();
            if kind == Kind::Ticket {
                extra = ticket_fields(doc).iter().map(|s| format!("  {s}")).collect();
                if !doc.list("specs").is_empty() {
                    extra.push_str(&format!("  [{}]", doc.list("specs").join(", ")));
                }
            }
            if kind == Kind::Decision && !doc.list("affects").is_empty() {
                extra = format!("  [{}]", doc.list("affects").join(", "));
            }
            let _ = writeln!(out, "{:<12} {:<10} {}{}", doc.id, doc.status(), doc.text("title"), extra);
        }
    }
    0
}

pub fn refs_command(p: &Project, target: &str, out: &mut dyn Write) -> i32 {
    let target_index = p.index_of(target);
    let target_doc = target_index.map(|i| &p.docs[i]);
    let mut keys: Vec<&str> = LIST_KEYS.to_vec();
    keys.push("superseded_by");
    keys.sort();
    let mut found = 0;
    for (i, doc) in p.docs.iter().enumerate() {
        for key in &keys {
            if doc.list(key).iter().any(|v| v == target) || doc.text(key) == target {
                let _ = writeln!(out, "{}:1: {key}: {target}", doc.path);
                found += 1;
            }
        }
        if Some(i) == target_index {
            continue;
        }
        for (number, line) in doc.body() {
            let mut hit = cited(line).any(|c| c == target);
            if !hit && let Some(t) = target_doc.filter(|t| t.kind == Kind::Spec) {
                let wanted = paths::name(&t.path);
                hit = LINK.captures_iter(line).any(|c| {
                    let link = c[1].split('#').next().unwrap_or("");
                    paths::name(&paths::clean(link)) == wanted
                });
            }
            if hit {
                let _ = writeln!(out, "{}:{number}: {}", doc.path, strip(line));
                found += 1;
            }
        }
    }
    if found == 0 {
        let _ = writeln!(out, "no references to {target}");
    }
    0
}

// ── supersede ───────────────────────────────────────────────────────────────

fn set_header(files: &dyn Files, path: &str, key: &str, value: &str) -> Result<(), String> {
    let text = files.read(path).map(|b| decode_text(&b)).unwrap_or_default();
    let updated = set_header_value(&text, key, value).ok_or_else(|| format!("{path} has no closed header"))?;
    files.write(path, updated.as_bytes()).map_err(|e| format!("cannot write {path}: {e}"))
}

pub fn supersede_command(p: &Project, old_id: &str, new_id: &str, out: &mut dyn Write, err: &mut dyn Write) -> i32 {
    let (old, new) = (p.get(old_id), p.get(new_id));
    for (given, doc) in [(old_id, old), (new_id, new)] {
        if doc.is_none_or(|d| d.kind != Kind::Decision) {
            return fail(err, &format!("{given} is not a known decision"));
        }
    }
    let (old, new) = (old.expect("checked"), new.expect("checked"));
    let mut steps = vec![
        (old.path.as_str(), "status", "superseded".to_string()),
        (old.path.as_str(), "superseded_by", new.id.clone()),
    ];
    if !new.list("supersedes").contains(&old.id) {
        let mut list = new.list("supersedes").to_vec();
        list.push(old.id.clone());
        steps.push((new.path.as_str(), "supersedes", format_list(&list)));
    }
    for (path, key, value) in steps {
        if let Err(message) = set_header(p.files, path, key, &value) {
            return fail(err, &message);
        }
    }
    let refreshed = Project::load(p.files);
    if let Err(e) = write_index(&refreshed) {
        return fail(err, &format!("cannot write the index: {e}"));
    }
    let _ = writeln!(out, "{} is now superseded by {}; index updated", old.id, new.id);
    if new.status() != "accepted" {
        let _ = writeln!(out, "note: {} is still '{}' - set it to accepted once agreed", new.id, new.status());
    }
    let stale: Vec<(&str, usize, &str)> = refreshed
        .of(Kind::Spec)
        .flat_map(|s| {
            s.body()
                .into_iter()
                .filter(|(_, line)| cited(line).any(|c| c == old.id))
                .map(move |(n, line)| (s.path.as_str(), n, line))
        })
        .collect();
    let affected: BTreeSet<&String> = old.list("affects").iter().chain(new.list("affects")).collect();
    if !stale.is_empty() {
        let _ = writeln!(out, "\nSpec paragraphs that cite {} and need updating:", old.id);
        for (path, n, line) in stale {
            let _ = writeln!(out, "  {path}:{n}: {}", strip(line));
        }
    }
    if !affected.is_empty() {
        let names: Vec<&str> = affected.iter().map(|s| s.as_str()).collect();
        let _ = writeln!(out, "\nSpecs either decision affects: {}", names.join(", "));
    }
    0
}

// ── init ────────────────────────────────────────────────────────────────────

const AGENTS_SNIPPET: &str = "## Docs

Docs follow `docs/CONVENTIONS.md` (docket-ship): specs hold the current design,
decisions are frozen records, tickets hold all unfinished work. Start at
`docs/INDEX.md`. After changing docs, run `docket-ship check`.";

pub fn init_command(files: &dyn Files, update: bool, out: &mut dyn Write, err: &mut dyn Write) -> i32 {
    if !files.exists(CONFIG) {
        let code: Vec<String> = ["src", "app", "lib", "scripts", "addons"]
            .iter()
            .filter(|d| files.is_dir(d))
            .map(|d| d.to_string())
            .collect();
        let text = format!(
            "# docket-ship configuration - see docs/CONVENTIONS.md\n\
             docs: docs\n\
             code: {}              # folders to look in for named paths and symbols\n\
             symbols: true\n\
             # people: [anna, ben]    # who can be assigned tickets; leave out if you work alone\n",
            format_list(&code)
        );
        if let Err(e) = files.write(CONFIG, text.as_bytes()) {
            return fail(err, &format!("cannot write {CONFIG}: {e}"));
        }
        let _ = writeln!(out, "created {CONFIG}");
    }
    let project = Project::load(files);
    for kind in Kind::ALL {
        if let Err(e) = files.make_dir(&project.path_in_docs(kind.folder())) {
            return fail(err, &format!("cannot create the docs folders: {e}"));
        }
    }
    let local = project.path_in_docs(CONVENTIONS);
    if !files.exists(&local) || update {
        if let Err(e) = files.write(&local, BUNDLED_CONVENTIONS) {
            return fail(err, &format!("cannot write {local}: {e}"));
        }
        let _ = writeln!(out, "wrote {local}");
    }
    if let Err(e) = write_index(&Project::load(files)) {
        return fail(err, &format!("cannot write the index: {e}"));
    }
    let _ = writeln!(out, "wrote {}", project.path_in_docs(INDEX));
    if !update {
        let _ = writeln!(out, "\nAdd this to the project's AGENTS.md or CLAUDE.md:\n\n{AGENTS_SNIPPET}");
    }
    0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slugify_breaks_at_words() {
        assert_eq!(
            slugify("Specs describe the accepted design; build status lives in tickets"),
            "specs-describe-the-accepted-design-build-status"
        );
        assert_eq!(slugify("!!!"), "untitled");
    }
}
