//! The project model: the config, every doc, and the code index the checks
//! look names up in.

use std::cell::OnceCell;
use std::collections::{HashMap, HashSet};

use regex::Regex;

use crate::check::IGNORE_MARK;
use crate::comments::comments;
use crate::files::{Files, History};
use crate::header::{Meta, Value, parse_header};
use crate::paths;
use crate::patterns::{DECISION_ID, IDENT, INLINE_CODE, SPEC_ID, TICKET_ID, cited};
use crate::text::{decode_ignore, decode_text, lstrip, splitlines, stem, suffix};

pub const CONFIG: &str = "docket-ship.cfg";
pub const INDEX: &str = "INDEX.md";
pub const CONVENTIONS: &str = "CONVENTIONS.md";
/// The rules `init` copies into a project, compiled in (D-0016).
pub const BUNDLED_CONVENTIONS: &[u8] = include_bytes!("../CONVENTIONS.md");

pub const OPEN_TICKET: [&str; 2] = ["open", "doing"];
/// Optional ticket fields for teams (D-0014). A missing priority means normal.
pub const PRIORITIES: [&str; 4] = ["urgent", "high", "normal", "low"];
pub const DEFAULT_PRIORITY: &str = "normal";
pub const LIST_KEYS: [&str; 7] = ["affects", "supersedes", "tickets", "specs", "decisions", "blocked_by", "labels"];
const SKIP_DIRS: [&str; 15] = [
    "node_modules",
    ".git",
    ".next",
    "dist",
    "build",
    "out",
    "__pycache__",
    ".godot",
    ".import",
    "venv",
    ".venv",
    "target",
    "vendor",
    ".turbo",
    "coverage",
];
const MAX_CODE_FILE: u64 = 1_000_000;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash)]
pub enum Kind {
    Spec,
    Decision,
    Ticket,
}

impl Kind {
    pub const ALL: [Kind; 3] = [Kind::Spec, Kind::Decision, Kind::Ticket];

    pub fn name(self) -> &'static str {
        match self {
            Kind::Spec => "spec",
            Kind::Decision => "decision",
            Kind::Ticket => "ticket",
        }
    }

    pub fn from_name(name: &str) -> Option<Kind> {
        Kind::ALL.into_iter().find(|k| k.name() == name)
    }

    /// The folder under docs/ the kind lives in.
    pub fn folder(self) -> &'static str {
        match self {
            Kind::Spec => "spec",
            Kind::Decision => "decisions",
            Kind::Ticket => "work",
        }
    }

    pub fn statuses(self) -> &'static [&'static str] {
        match self {
            Kind::Spec => &["draft", "active", "retired"],
            Kind::Decision => &["proposed", "accepted", "rejected", "superseded"],
            Kind::Ticket => &["open", "doing", "done", "dropped"],
        }
    }

    pub fn required(self) -> &'static [&'static str] {
        match self {
            Kind::Decision => &["id", "type", "title", "status", "date", "summary"],
            _ => &["id", "type", "title", "status", "summary"],
        }
    }

    pub fn knows(self, key: &str) -> bool {
        let optional: &[&str] = match self {
            Kind::Spec => &[],
            Kind::Decision => &["affects", "supersedes", "superseded_by", "tickets", "recorded"],
            Kind::Ticket => &["specs", "decisions", "blocked_by", "assignee", "priority", "labels"],
        };
        self.required().contains(&key) || optional.contains(&key)
    }

    pub fn id_pattern(self) -> &'static Regex {
        match self {
            Kind::Spec => &SPEC_ID,
            Kind::Decision => &DECISION_ID,
            Kind::Ticket => &TICKET_ID,
        }
    }

    pub fn prefix(self) -> &'static str {
        match self {
            Kind::Spec => "",
            Kind::Decision => "D",
            Kind::Ticket => "T",
        }
    }
}

// ── Config ──────────────────────────────────────────────────────────────────

fn default_config() -> HashMap<String, Value> {
    let list = |items: &[&str]| Value::List(items.iter().map(|s| s.to_string()).collect());
    HashMap::from([
        ("docs".into(), Value::Str("docs".into())),
        ("code".into(), list(&[])),
        (
            "extensions".into(),
            list(&[
                "ts", "tsx", "js", "jsx", "mjs", "py", "gd", "cs", "go", "rs", "java", "kt", "swift", "rb", "php", "c",
                "h", "cpp", "hpp", "tscn", "json",
            ]),
        ),
        ("symbols".into(), Value::Str("true".into())),
        // "used to" alone also matches "used to add emphasis", so only the past-tense form counts.
        (
            "history_phrases".into(),
            list(&[
                "not yet",
                "not built",
                "previously",
                "used to be",
                "we decided",
                "for now",
                "todo",
                "tbd",
                "later stage",
                "first draft",
            ]),
        ),
        // Who can be assigned tickets; the only source of assignees (D-0014).
        ("people".into(), list(&[])),
    ])
}

pub struct Config(HashMap<String, Value>);

impl Config {
    pub fn get(&self, key: &str) -> &Value {
        &self.0[key]
    }

    /// The value as a list: a single string is a one-item list.
    pub fn list(&self, key: &str) -> Vec<String> {
        match self.get(key) {
            Value::List(items) => items.clone(),
            Value::Str(s) if s.is_empty() => Vec::new(),
            Value::Str(s) => vec![s.clone()],
        }
    }

    /// The value as Python's `str()` gives it.
    pub fn text(&self, key: &str) -> String {
        self.get(key).display()
    }
}

// ── Docs ────────────────────────────────────────────────────────────────────

pub struct Doc {
    /// Relative to the project root, like `docs/spec/orders.md`.
    pub path: String,
    /// From the folder it sits in.
    pub kind: Kind,
    pub id: String,
    pub lines: Vec<String>,
    pub meta: Meta,
    pub body_start: usize,
    pub header_problems: Vec<(usize, String)>,
}

impl Doc {
    fn read(files: &dyn Files, path: String, kind: Kind) -> Doc {
        let text = files.read(&path).map(|b| decode_text(&b)).unwrap_or_default();
        let lines: Vec<String> = splitlines(&text).into_iter().map(String::from).collect();
        let header = parse_header(&lines);
        let meta = header.meta.unwrap_or_default();
        let id = match meta.get("id") {
            Some(Value::Str(s)) if !s.is_empty() => s.clone(),
            _ => stem(paths::name(&path)).to_string(),
        };
        Doc { path, kind, id, lines, meta, body_start: header.body_start, header_problems: header.problems }
    }

    pub fn status(&self) -> &str {
        self.text("status")
    }

    /// A string value, or "" when missing or a list.
    pub fn text(&self, key: &str) -> &str {
        match self.meta.get(key) {
            Some(Value::Str(s)) => s,
            _ => "",
        }
    }

    /// A list value, or empty when missing or a string.
    pub fn list(&self, key: &str) -> &[String] {
        match self.meta.get(key) {
            Some(Value::List(items)) => items,
            _ => &[],
        }
    }

    /// Body lines outside fenced code blocks, as (1-based line number, text).
    pub fn body(&self) -> Vec<(usize, &str)> {
        let mut out = Vec::new();
        let mut fence: Option<&str> = None;
        for (i, line) in self.lines.iter().enumerate().skip(self.body_start) {
            let stripped = lstrip(line);
            if let Some(f) = fence {
                if stripped.starts_with(f) {
                    fence = None;
                }
                continue;
            }
            if stripped.starts_with("```") || stripped.starts_with("~~~") {
                fence = Some(&stripped[..3]);
                continue;
            }
            out.push((i + 1, line.as_str()));
        }
        out
    }
}

// ── Project ─────────────────────────────────────────────────────────────────

pub struct CodeIndex {
    /// Every identifier in the code roots.
    pub identifiers: HashSet<String>,
    /// Every code file, relative to the root.
    pub files: Vec<String>,
    /// Every doc id and docs path named in a code comment (T-0006).
    pub refs: Vec<CodeRef>,
}

/// What a code comment names: a doc id or a path under the docs folder.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Target {
    Id(String),
    Path(String),
}

/// A doc named in a code comment.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct CodeRef {
    /// The code file, relative to the root.
    pub file: String,
    pub line: usize,
    pub target: Target,
}

/// The doc ids and docs paths a code comment names. An id or path in
/// backticks is an example, as in docs, and a line marked
/// docket-ship:ignore names nothing.
fn refs_in(comment: &str, docs_path: Option<&Regex>) -> Vec<Target> {
    if comment.contains(IGNORE_MARK) {
        return Vec::new();
    }
    let text = INLINE_CODE.replace_all(comment, "");
    let mut out: Vec<Target> = cited(&text).map(|id| Target::Id(id.to_string())).collect();
    if let Some(re) = docs_path {
        out.extend(re.captures_iter(&text).map(|c| Target::Path(c[1].to_string())));
    }
    out
}

pub struct Project<'a> {
    pub files: &'a dyn Files,
    pub config: Config,
    pub config_problems: Vec<String>,
    pub docs_dir: String,
    /// The `code` folders that lie inside the project root, as root-relative paths.
    pub code_roots: Vec<String>,
    pub docs: Vec<Doc>,
    by_id: HashMap<String, usize>,
    code: OnceCell<CodeIndex>,
    /// The last commit, when the caller has one (`with_history`).
    pub history: Option<&'a dyn History>,
}

impl<'a> Project<'a> {
    pub fn load(files: &'a dyn Files) -> Project<'a> {
        let (config, mut config_problems) = read_config(files);
        // A repo's config must not make the tool read outside the project,
        // which matters when the repo is not trusted (the dashboard's demo).
        let docs = config.text("docs");
        let docs_dir = paths::inside_root(&docs).unwrap_or_else(|| {
            config_problems.push(format!("{CONFIG}: docs '{docs}' is outside the project root; using 'docs' instead"));
            "docs".to_string()
        });
        let code_roots = config
            .list("code")
            .into_iter()
            .filter_map(|root| {
                let inside = paths::inside_root(&root);
                if inside.is_none() {
                    config_problems
                        .push(format!("{CONFIG}: code '{root}' is outside the project root and is not read"));
                }
                inside
            })
            .collect();
        let mut docs = Vec::new();
        for kind in Kind::ALL {
            let dir = paths::join(&docs_dir, kind.folder());
            if !files.is_dir(&dir) {
                continue;
            }
            let mut names: Vec<String> =
                files.list(&dir).into_iter().filter(|e| !e.is_dir && e.name.ends_with(".md")).map(|e| e.name).collect();
            names.sort();
            docs.extend(names.into_iter().map(|n| Doc::read(files, paths::join(&dir, &n), kind)));
        }
        let mut by_id = HashMap::new();
        for (i, doc) in docs.iter().enumerate() {
            by_id.entry(doc.id.clone()).or_insert(i);
        }
        Project {
            files,
            config,
            config_problems,
            docs_dir,
            code_roots,
            docs,
            by_id,
            code: OnceCell::new(),
            history: None,
        }
    }

    /// Lets `check` compare decisions with the last commit (D-0001).
    pub fn with_history(mut self, history: &'a dyn History) -> Self {
        self.history = Some(history);
        self
    }

    pub fn of(&self, kind: Kind) -> impl Iterator<Item = &Doc> {
        self.docs.iter().filter(move |d| d.kind == kind)
    }

    /// The first doc with this id.
    pub fn get(&self, id: &str) -> Option<&Doc> {
        self.index_of(id).map(|i| &self.docs[i])
    }

    pub fn index_of(&self, id: &str) -> Option<usize> {
        self.by_id.get(id).copied()
    }

    pub fn open_tickets_for(&self, spec_id: &str) -> Vec<&str> {
        self.of(Kind::Ticket)
            .filter(|t| OPEN_TICKET.contains(&t.status()) && t.list("specs").iter().any(|s| s == spec_id))
            .map(|t| t.id.as_str())
            .collect()
    }

    pub fn people(&self) -> Vec<String> {
        self.config.list("people")
    }

    pub fn path_in_docs(&self, rel: &str) -> String {
        paths::join(&self.docs_dir, rel)
    }

    pub fn code_index(&self) -> &CodeIndex {
        self.code.get_or_init(|| {
            let mut index = CodeIndex { identifiers: HashSet::new(), files: Vec::new(), refs: Vec::new() };
            let extensions: HashSet<String> =
                self.config.list("extensions").iter().map(|e| format!(".{}", e.trim_start_matches('.'))).collect();
            // A path into the docs folder, root-relative or climbing from the
            // code file with ../, ending in .md.
            let docs_path = (!self.docs_dir.is_empty()).then(|| {
                let docs = regex::escape(&self.docs_dir);
                Regex::new(&format!(r"(?:^|[^\w/.-])((?:\.\.?/)*{docs}/[\w./-]*\.md)\b")).expect("valid regex")
            });
            for root in &self.code_roots {
                if self.files.is_dir(root) {
                    self.walk(root, &extensions, docs_path.as_ref(), &mut index);
                }
            }
            index
        })
    }

    fn walk(&self, dir: &str, extensions: &HashSet<String>, docs_path: Option<&Regex>, index: &mut CodeIndex) {
        for entry in self.files.list(dir) {
            let path = paths::join(dir, &entry.name);
            if entry.is_dir {
                if !SKIP_DIRS.contains(&entry.name.as_str()) && !entry.name.starts_with('.') {
                    self.walk(&path, extensions, docs_path, index);
                }
                continue;
            }
            if !entry.is_file || !extensions.contains(suffix(&entry.name)) || entry.size > MAX_CODE_FILE {
                continue;
            }
            if let Some(bytes) = self.files.read(&path) {
                let text = decode_ignore(&bytes);
                index.identifiers.extend(IDENT.find_iter(&text).map(|m| m.as_str().to_string()));
                let extension = suffix(&entry.name).trim_start_matches('.');
                for (line, comment) in comments(&text, extension) {
                    for target in refs_in(&comment, docs_path) {
                        index.refs.push(CodeRef { file: path.clone(), line, target });
                    }
                }
            }
            index.files.push(path);
        }
    }
}

fn read_config(files: &dyn Files) -> (Config, Vec<String>) {
    let mut config = default_config();
    let mut problems = Vec::new();
    if files.exists(CONFIG) {
        let text = files.read(CONFIG).map(|b| decode_text(&b)).unwrap_or_default();
        let mut lines = vec!["---"];
        lines.extend(splitlines(&text));
        lines.push("---");
        let header = parse_header(&lines);
        problems.extend(header.problems.iter().map(|(n, m)| format!("{CONFIG} line {}: {m}", n - 1)));
        for (key, value) in header.meta.unwrap_or_default().iter() {
            if !config.contains_key(key) {
                problems.push(format!("{CONFIG}: unknown key '{key}'"));
            }
            config.insert(key.to_string(), value.clone());
        }
    }
    (Config(config), problems)
}
