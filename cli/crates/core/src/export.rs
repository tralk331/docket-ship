//! `docket-ship export --json`: the only interface for other tools (D-0011).
//! The shape is in the `export` spec; the WebAssembly build returns the same
//! object (D-0017).

use std::collections::BTreeSet;

use serde_json::{Map, Value as Json, json};

use crate::check::check;
use crate::header::Value;
use crate::patterns::{CONVENTIONS_MARK, INLINE_CODE, cited};
use crate::project::{CONVENTIONS, Project};
use crate::text::decode_text;
use crate::{EXPORT_FORMAT, VERSION};

pub fn export(p: &Project) -> Json {
    let local = p.path_in_docs(CONVENTIONS);
    let conventions = if p.files.exists(&local) {
        let text = p.files.read(&local).map(|b| decode_text(&b)).unwrap_or_default();
        CONVENTIONS_MARK.captures(&text).map(|c| c[1].to_string())
    } else {
        None
    };

    let docs: Vec<Json> = p
        .docs
        .iter()
        .map(|doc| {
            let mut entry = Map::new();
            for (key, value) in doc.meta.iter() {
                let json = match value {
                    Value::Str(s) if s.is_empty() => Json::Null,
                    Value::Str(s) => Json::String(s.clone()),
                    Value::List(items) => json!(items),
                };
                entry.insert(key.to_string(), json);
            }
            entry.insert("path".into(), Json::String(doc.path.clone()));
            // Same rule as check: an id in backticks is an example, not a citation.
            let cites: BTreeSet<String> = doc
                .body()
                .iter()
                .flat_map(|(_, line)| {
                    let text = INLINE_CODE.replace_all(line, "");
                    cited(&text).map(String::from).collect::<Vec<_>>()
                })
                .filter(|id| *id != doc.id)
                .collect();
            entry.insert("cites".into(), json!(cites));
            Json::Object(entry)
        })
        .collect();

    let issues: Vec<Json> = check(p)
        .into_iter()
        .map(|i| json!({ "path": i.path, "line": i.line, "level": i.level, "message": i.message }))
        .collect();

    let mut out = Map::new();
    out.insert("format".into(), json!(EXPORT_FORMAT));
    out.insert("conventions".into(), json!(conventions));
    out.insert("tool_version".into(), json!(VERSION));
    out.insert("docs".into(), Json::Array(docs));
    out.insert("issues".into(), Json::Array(issues));
    out.insert("people".into(), json!(p.people()));
    Json::Object(out)
}

/// The export as the command prints it: two-space indents, like Python's
/// `json.dumps(indent=2, ensure_ascii=False)`.
pub fn export_json(p: &Project) -> String {
    serde_json::to_string_pretty(&export(p)).expect("JSON values serialize")
}
