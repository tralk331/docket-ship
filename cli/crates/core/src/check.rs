//! `docket-ship check`: every rule in the `checks` spec.

use std::collections::{HashMap, HashSet};

use regex::Regex;

use crate::files::History;
use crate::header::Value;
use crate::index::render_index;
use crate::paths;
use crate::patterns::{
    CAMEL, DATE, DOTTED, INLINE_CODE, LINK, NAME, PARTIAL_DATE, PASCAL_WORDS, PATH_LIKE, SCHEME, cited,
};
use crate::project::{
    BUNDLED_CONVENTIONS, CONFIG, CONVENTIONS, Doc, INDEX, Kind, LIST_KEYS, OPEN_TICKET, PRIORITIES, Project, Target,
};
use crate::text::{decode_text, strip};

pub const IGNORE_MARK: &str = "docket-ship:ignore";

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Issue {
    /// Relative to the project root.
    pub path: String,
    pub line: usize,
    /// "error" or "warning".
    pub level: &'static str,
    pub message: String,
}

struct Issues(Vec<Issue>);

impl Issues {
    fn add(&mut self, path: &str, line: usize, level: &'static str, message: String) {
        self.0.push(Issue { path: path.to_string(), line, level, message });
    }
    fn error(&mut self, path: &str, line: usize, message: String) {
        self.add(path, line, "error", message);
    }
    fn warning(&mut self, path: &str, line: usize, message: String) {
        self.add(path, line, "warning", message);
    }
}

/// Every finding, sorted by path and line.
pub fn check(p: &Project) -> Vec<Issue> {
    let mut issues = Issues(Vec::new());
    for problem in &p.config_problems {
        issues.error(CONFIG, 1, problem.clone());
    }

    let mut seen: HashMap<String, usize> = HashMap::new();
    for (i, doc) in p.docs.iter().enumerate() {
        for (line, message) in &doc.header_problems {
            issues.error(&doc.path, *line, message.clone());
        }
        if !doc.header_problems.is_empty() && doc.meta.is_empty() {
            continue;
        }
        check_header(p, i, &mut seen, &mut issues);
    }

    check_relations(p, &mut issues);
    check_ticket_fields(p, &mut issues);
    let phrases: Vec<(String, Regex)> = p
        .config
        .list("history_phrases")
        .iter()
        .map(|phrase| {
            let lower = phrase.to_lowercase();
            let re = Regex::new(&format!(r"\b{}\b", regex::escape(&lower))).expect("escaped phrase");
            (lower, re)
        })
        .collect();
    for doc in &p.docs {
        if !doc.meta.is_empty() {
            check_body(p, doc, &phrases, &mut issues);
        }
    }

    check_code_refs(p, &mut issues);
    check_index(p, &mut issues);
    check_conventions(p, &mut issues);
    if let Some(history) = p.history {
        check_frozen(p, history, &mut issues);
    }
    let mut issues = issues.0;
    issues.sort_by(|a, b| (a.path.as_str(), a.line).cmp(&(b.path.as_str(), b.line)));
    issues
}

/// Doc ids and docs paths named in code comments must exist, and a
/// decision cited there should still stand (T-0006).
fn check_code_refs(p: &Project, issues: &mut Issues) {
    if p.code_roots.is_empty() {
        return;
    }
    for r in &p.code_index().refs {
        match &r.target {
            Target::Id(id) => match p.get(id) {
                None => issues.error(&r.file, r.line, format!("names {id}, which does not exist")),
                Some(target) if matches!(target.status(), "superseded" | "rejected") => {
                    let successor = target.text("superseded_by");
                    let by = if successor.is_empty() { String::new() } else { format!(" (superseded by {successor})") };
                    issues.warning(&r.file, r.line, format!("cites {} {id}{by}", target.status()));
                }
                Some(_) => {}
            },
            Target::Path(path) => {
                // Root-relative, or relative to the code file when it climbs with ../
                let here = paths::join(paths::parent(&r.file), path);
                if !inside_exists(p, path) && !inside_exists(p, &here) {
                    issues.error(&r.file, r.line, format!("names {path}, which does not exist"));
                }
            }
        }
    }
}

/// Header keys a frozen decision may still change: `supersede` sets them.
const UNFROZEN_KEYS: [&str; 2] = ["status", "superseded_by"];

/// Statuses at the last commit after which a decision is frozen.
const FROZEN_STATUSES: [&str; 2] = ["accepted", "superseded"];

/// A decision's lines that must not change once it is accepted, numbered from
/// 1: everything but the header keys in [`UNFROZEN_KEYS`].
fn frozen_lines(text: &str) -> Vec<(usize, &str)> {
    let mut in_header = false;
    let mut lines = Vec::new();
    for (i, line) in text.split('\n').enumerate() {
        let line = line.strip_suffix('\r').unwrap_or(line);
        if line == "---" && (i == 0 || in_header) {
            in_header = i == 0;
        } else if in_header {
            let key = line.split(':').next().unwrap_or("").trim();
            if UNFROZEN_KEYS.contains(&key) {
                continue;
            }
        }
        lines.push((i + 1, line));
    }
    lines
}

/// The `status` in a decision's header, or "".
fn header_status(text: &str) -> &str {
    let mut lines = text.lines();
    if lines.next().map(str::trim_end) != Some("---") {
        return "";
    }
    lines
        .take_while(|l| l.trim_end() != "---")
        .find_map(|l| l.strip_prefix("status:"))
        .map_or("", |v| v.split('#').next().unwrap_or("").trim())
}

/// Warns when a decision that was accepted at the last commit has changed
/// since, other than its status and `superseded_by` (D-0001).
fn check_frozen(p: &Project, history: &dyn History, issues: &mut Issues) {
    for doc in p.of(Kind::Decision) {
        let Some(before) = history.changed_since_head(&doc.path) else { continue };
        let before = decode_text(&before);
        if !FROZEN_STATUSES.contains(&header_status(&before)) {
            continue;
        }
        let Some(now) = p.files.read(&doc.path).map(|b| decode_text(&b)) else { continue };
        let (old, new) = (frozen_lines(&before), frozen_lines(&now));
        let differs = old.iter().zip(&new).find(|(a, b)| a.1 != b.1).map(|(_, b)| b.0);
        let line = match differs {
            Some(line) => line,
            None if old.len() == new.len() => continue,
            None => new.get(old.len()).or(new.last()).map_or(1, |l| l.0),
        };
        issues.warning(
            &doc.path,
            line,
            format!(
                "{} was {} at the last commit and has changed since; decisions are frozen once accepted, so write a new decision that supersedes it",
                doc.id,
                header_status(&before)
            ),
        );
    }
}

fn check_header(p: &Project, index: usize, seen: &mut HashMap<String, usize>, issues: &mut Issues) {
    let doc = &p.docs[index];
    let (kind, meta) = (doc.kind, &doc.meta);
    for key in kind.required() {
        // A decision's date is required but may be empty when unknown (D-0022).
        let may_be_empty = kind == Kind::Decision && *key == "date";
        if meta.get(key).is_none_or(|v| !may_be_empty && !v.is_truthy()) {
            issues.error(&doc.path, 1, format!("missing required header '{key}'"));
        }
    }
    if let Some(declared) = meta.get("type")
        && declared.is_truthy()
        && *declared != Value::Str(kind.name().to_string())
    {
        issues.error(
            &doc.path,
            1,
            format!(
                "type is '{}' but the file is in the {} folder ({})",
                declared.display(),
                kind.name(),
                kind.folder()
            ),
        );
    }
    for (key, value) in meta.iter() {
        if !kind.knows(key) {
            issues.warning(&doc.path, 1, format!("unknown header '{key}' for a {}", kind.name()));
        }
        if LIST_KEYS.contains(&key) && !value.is_empty_str() && !matches!(value, Value::List(_)) {
            issues.error(&doc.path, 1, format!("'{key}' must be a list like [a, b]"));
        }
    }

    if let Some(Value::Str(doc_id)) = meta.get("id")
        && !doc_id.is_empty()
    {
        if !kind.id_pattern().is_match(doc_id) {
            issues.error(&doc.path, 1, format!("id '{doc_id}' is not a valid {} id", kind.name()));
        }
        let stem = crate::text::stem(paths::name(&doc.path));
        if kind == Kind::Spec && stem != doc_id {
            issues.error(&doc.path, 1, format!("spec id '{doc_id}' must equal its filename '{stem}'"));
        }
        if kind != Kind::Spec && !(stem == doc_id || stem.starts_with(&format!("{doc_id}-"))) {
            issues.error(&doc.path, 1, format!("filename must start with its id '{doc_id}'"));
        }
        match seen.get(doc_id) {
            Some(&other) => {
                issues.error(&doc.path, 1, format!("duplicate id '{doc_id}' (also {})", p.docs[other].path));
            }
            None => {
                seen.insert(doc_id.clone(), index);
            }
        }
    }

    let status = doc.status();
    if !status.is_empty() && !kind.statuses().contains(&status) {
        issues.error(&doc.path, 1, format!("status '{status}' is not one of {}", kind.statuses().join(", ")));
    }
    if kind == Kind::Decision {
        check_dates(doc, issues);
    }
}

/// A decision's `date` is when it was made, as precise as known, and its
/// optional `recorded` the day it was written down (D-0022).
fn check_dates(doc: &Doc, issues: &mut Issues) {
    let date = doc.text("date");
    let recorded = doc.text("recorded");
    let date_ok = date.is_empty() || PARTIAL_DATE.is_match(date);
    if !date_ok {
        issues.error(&doc.path, 1, "date must be YYYY-MM-DD, YYYY-MM or YYYY, or empty when unknown".to_string());
    }
    if recorded.is_empty() {
        return;
    }
    if !DATE.is_match(recorded) {
        issues.error(&doc.path, 1, "recorded must be YYYY-MM-DD".to_string());
    } else if date_ok && date > &recorded[..date.len()] {
        // Compared at the date's own precision: 2026-11 is not after 2026-11-12.
        issues.error(&doc.path, 1, format!("date {date} is after recorded {recorded}"));
    }
}

fn check_relations(p: &Project, issues: &mut Issues) {
    let expect = |issues: &mut Issues, doc: &Doc, key: &str, kind: Kind| {
        for reference in doc.list(key) {
            if p.get(reference).is_none_or(|t| t.kind != kind) {
                issues.error(&doc.path, 1, format!("'{key}' lists {reference}, which is not a known {}", kind.name()));
            }
        }
    };

    for d in p.of(Kind::Decision) {
        expect(issues, d, "affects", Kind::Spec);
        expect(issues, d, "supersedes", Kind::Decision);
        expect(issues, d, "tickets", Kind::Ticket);
        let successor = d.text("superseded_by");
        if d.status() == "superseded" {
            if successor.is_empty() {
                issues.error(&d.path, 1, "status is superseded but superseded_by is empty".to_string());
            } else {
                match p.get(successor) {
                    Some(next) if next.kind == Kind::Decision => {
                        if !next.list("supersedes").contains(&d.id) {
                            issues.error(
                                &d.path,
                                1,
                                format!(
                                    "superseded_by {successor}, but {successor} does not list {} in supersedes",
                                    d.id
                                ),
                            );
                        }
                    }
                    _ => issues.error(&d.path, 1, format!("superseded_by {successor} is not a known decision")),
                }
            }
        } else if !successor.is_empty() {
            issues.error(&d.path, 1, format!("superseded_by is set but status is '{}'", d.status()));
        }
        if d.status() == "accepted" {
            for old_id in d.list("supersedes") {
                if let Some(old) = p.get(old_id)
                    && old.kind == Kind::Decision
                    && (old.status() != "superseded" || old.text("superseded_by") != d.id)
                {
                    issues.error(
                        &d.path,
                        1,
                        format!(
                            "supersedes {old_id}, but {old_id} is not marked superseded by {id} \
                             (run: docket-ship supersede {old_id} {id})",
                            id = d.id
                        ),
                    );
                }
            }
        }
    }

    for t in p.of(Kind::Ticket) {
        expect(issues, t, "specs", Kind::Spec);
        expect(issues, t, "decisions", Kind::Decision);
        expect(issues, t, "blocked_by", Kind::Ticket);
    }

    for s in p.of(Kind::Spec) {
        if s.status() == "retired" {
            for ticket_id in p.open_tickets_for(&s.id) {
                let ticket = p.get(ticket_id).expect("listed ticket");
                issues.warning(&ticket.path, 1, format!("open ticket implements retired spec '{}'", s.id));
            }
        }
    }

    // An accepted decision should be visible where it applies.
    for d in p.of(Kind::Decision) {
        if d.status() != "accepted" {
            continue;
        }
        for spec_id in d.list("affects") {
            if let Some(spec) = p.get(spec_id)
                && spec.kind == Kind::Spec
                && !spec.body().iter().any(|(_, line)| cited(line).any(|c| c == d.id))
            {
                issues.warning(&spec.path, 1, format!("{} affects this spec but is not cited in it", d.id));
            }
        }
    }
}

/// Labels with the same key are near-duplicates: code-review, codereview, code-reviews.
pub fn label_key(label: &str) -> String {
    let key = label.replace('-', "");
    if key.chars().count() > 1 && key.ends_with('s') { key[..key.len() - 1].to_string() } else { key }
}

/// How many tickets carry each label.
pub fn label_counts(p: &Project, open_only: bool) -> HashMap<String, usize> {
    let mut counts = HashMap::new();
    for t in p.of(Kind::Ticket) {
        if open_only && !OPEN_TICKET.contains(&t.status()) {
            continue;
        }
        let labels: HashSet<&String> = t.list("labels").iter().collect();
        for label in labels {
            *counts.entry(label.clone()).or_insert(0) += 1;
        }
    }
    counts
}

/// The optional assignee, priority and labels (D-0014).
fn check_ticket_fields(p: &Project, issues: &mut Issues) {
    let people = p.people();
    for name in &people {
        if !NAME.is_match(name) {
            issues.error(CONFIG, 1, format!("people: '{name}' must be lowercase letters, digits and hyphens"));
        }
    }

    // The most used label of each near-duplicate group is the one to keep.
    let usage = label_counts(p, false);
    let mut ranked: Vec<&String> = usage.keys().collect();
    ranked.sort_by(|a, b| usage[*b].cmp(&usage[*a]).then_with(|| a.cmp(b)));
    let mut preferred: HashMap<String, &String> = HashMap::new();
    for label in ranked {
        if NAME.is_match(label) {
            preferred.entry(label_key(label)).or_insert(label);
        }
    }

    for t in p.of(Kind::Ticket) {
        for key in ["assignee", "priority"] {
            if matches!(t.meta.get(key), Some(Value::List(_))) {
                issues.error(&t.path, 1, format!("'{key}' takes one value, not a list"));
            }
        }
        let assignee = t.text("assignee");
        if !assignee.is_empty() && !people.iter().any(|p| p == assignee) {
            issues.error(
                &t.path,
                1,
                format!("assignee '{assignee}' is not in people in {CONFIG}; add them there first"),
            );
        }
        let priority = t.text("priority");
        if !priority.is_empty() && !PRIORITIES.contains(&priority) {
            issues.error(&t.path, 1, format!("priority '{priority}' is not one of {}", PRIORITIES.join(", ")));
        }
        for label in t.list("labels") {
            if !NAME.is_match(label) {
                issues.error(&t.path, 1, format!("label '{label}' must be lowercase letters, digits and hyphens"));
                continue;
            }
            // Closed tickets are history; only open ones are worth relabelling.
            let other = preferred[&label_key(label)];
            if other != label && OPEN_TICKET.contains(&t.status()) {
                let n = usage[other];
                issues.warning(
                    &t.path,
                    1,
                    format!(
                        "label '{label}' looks like '{other}' (on {n} ticket{}); use that one",
                        if n == 1 { "" } else { "s" }
                    ),
                );
            }
        }
    }
}

fn check_body(p: &Project, doc: &Doc, phrases: &[(String, Regex)], issues: &mut Issues) {
    let is_spec = doc.kind == Kind::Spec;
    let symbols_on = p.config.text("symbols").to_lowercase() == "true" && !p.code_roots.is_empty();
    let planned = if is_spec && !p.open_tickets_for(&doc.id).is_empty() {
        " (this spec has open tickets, so it may describe planned work)"
    } else {
        ""
    };
    let dir = paths::parent(&doc.path);

    for (number, line) in doc.body() {
        let ignored = line.contains(IGNORE_MARK);
        // An id in backticks is an example (`D-0014` in another project), not a citation.
        let without_code = INLINE_CODE.replace_all(line, "");
        let mut ids: Vec<&str> = Vec::new();
        for id in cited(&without_code) {
            if !ids.contains(&id) {
                ids.push(id);
            }
        }
        for id in ids {
            match p.get(id) {
                None => issues.error(&doc.path, number, format!("cites {id}, which does not exist")),
                Some(target) if is_spec && target.kind == Kind::Ticket => issues.warning(
                    &doc.path,
                    number,
                    format!("specs should not cite tickets ({id}); tickets point at specs instead"),
                ),
                Some(target) if is_spec && matches!(target.status(), "superseded" | "rejected") => {
                    let successor = target.text("superseded_by");
                    let by = if successor.is_empty() { String::new() } else { format!(" (superseded by {successor})") };
                    issues.error(
                        &doc.path,
                        number,
                        format!("cites {} {id}{by} - update this paragraph", target.status()),
                    );
                }
                Some(target) if is_spec && target.status() == "proposed" => {
                    issues.warning(&doc.path, number, format!("cites {id}, which is still proposed"));
                }
                Some(_) => {}
            }
        }

        for caps in LINK.captures_iter(line) {
            let target = &caps[1];
            if SCHEME.is_match(target) || target.starts_with('#') {
                continue;
            }
            let local = target.split('#').next().unwrap_or("").split('?').next().unwrap_or("").replace("%20", " ");
            if !local.is_empty() && !inside_exists(p, &paths::join(dir, &local)) {
                issues.error(&doc.path, number, format!("broken link: {target}"));
            }
        }

        if !is_spec || ignored {
            continue;
        }
        let lowered = line.to_lowercase();
        for (phrase, re) in phrases {
            if re.is_match(&lowered) {
                issues.warning(
                    &doc.path,
                    number,
                    format!(
                        "'{phrase}' reads as status or history; move it to a ticket or decision, or mark the line {IGNORE_MARK}"
                    ),
                );
                break;
            }
        }
        for caps in INLINE_CODE.captures_iter(line) {
            check_code_ref(p, doc, number, strip(&caps[1]), symbols_on, planned, issues);
        }
    }
}

/// Whether a path a doc names exists in the project. A path outside the
/// project root counts as missing, and the file interface is never asked
/// about it.
fn inside_exists(p: &Project, path: &str) -> bool {
    paths::inside_root(path).is_some_and(|inside| p.files.exists(&inside))
}

fn check_code_ref(
    p: &Project,
    doc: &Doc,
    number: usize,
    code: &str,
    symbols_on: bool,
    planned: &str,
    issues: &mut Issues,
) {
    if PATH_LIKE.is_match(code) && code.contains('/') {
        if inside_exists(p, code) || inside_exists(p, &paths::join(paths::parent(&doc.path), code)) {
            return;
        }
        let suffix = format!("/{code}");
        if !p.code_index().files.iter().any(|f| f == code || f.ends_with(&suffix)) {
            issues.warning(&doc.path, number, format!("names path {code}, which does not exist{planned}"));
        }
        return;
    }
    if !symbols_on || !DOTTED.is_match(code) {
        return;
    }
    let identifiers = &p.code_index().identifiers;
    for part in code.trim_end_matches(['(', ')']).split('.') {
        if is_distinctive(part) && !identifiers.contains(part) {
            issues.warning(&doc.path, number, format!("names {part}, which is not found in the code{planned}"));
        }
    }
}

/// Only names that look like code (camelCase, PascalCase words, snake_case)
/// are checked; plain words such as `draft` would match prose and code alike.
pub fn is_distinctive(name: &str) -> bool {
    if name.chars().count() < 4 {
        return false;
    }
    name.trim_matches('_').contains('_') || CAMEL.is_match(name) || PASCAL_WORDS.is_match(name)
}

pub fn normalize(text: &str) -> String {
    strip(&text.replace("\r\n", "\n")).to_string()
}

fn check_index(p: &Project, issues: &mut Issues) {
    let path = p.path_in_docs(INDEX);
    if !p.files.exists(&path) {
        issues.error(&path, 1, "missing; run: docket-ship index".to_string());
    } else {
        let current = p.files.read(&path).map(|b| decode_text(&b)).unwrap_or_default();
        if normalize(&current) != normalize(&render_index(p)) {
            issues.error(&path, 1, "out of date; run: docket-ship index".to_string());
        }
    }
}

fn check_conventions(p: &Project, issues: &mut Issues) {
    let local = p.path_in_docs(CONVENTIONS);
    if !p.files.exists(&local) {
        issues.warning(&local, 1, "missing; run: docket-ship init --update".to_string());
    } else {
        let text = p.files.read(&local).map(|b| decode_text(&b)).unwrap_or_default();
        if normalize(&text) != normalize(&decode_text(BUNDLED_CONVENTIONS)) {
            issues.warning(
                &local,
                1,
                "differs from this docket-ship's version; run: docket-ship init --update".to_string(),
            );
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn distinctive_names() {
        for name in ["sellerTier", "GigForm", "SELLER_TRANSITIONS", "pending_review"] {
            assert!(is_distinctive(name), "{name}");
        }
        for name in ["draft", "Gig", "id", "JSON"] {
            assert!(!is_distinctive(name), "{name}");
        }
    }

    #[test]
    fn label_keys() {
        assert_eq!(label_key("code-reviews"), "codereview");
        assert_eq!(label_key("s"), "s");
    }
}
