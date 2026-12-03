//! Doc headers: a strict YAML subset, `key: value` or `key: [a, b]` per line.

use crate::patterns::{COMMENT, HEADER_LINE};
use crate::text::{lstrip, repr_list, repr_str, rstrip, strip};

#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Value {
    Str(String),
    List(Vec<String>),
}

impl Value {
    /// Python's `str()` of the value, as messages print it.
    pub fn display(&self) -> String {
        match self {
            Value::Str(s) => s.clone(),
            Value::List(items) => repr_list(items),
        }
    }

    /// Python's truthiness: a non-empty string or list.
    pub fn is_truthy(&self) -> bool {
        match self {
            Value::Str(s) => !s.is_empty(),
            Value::List(items) => !items.is_empty(),
        }
    }

    pub fn is_empty_str(&self) -> bool {
        matches!(self, Value::Str(s) if s.is_empty())
    }
}

/// Header keys in file order. Setting a key again keeps its first position.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Meta(Vec<(String, Value)>);

impl Meta {
    pub fn get(&self, key: &str) -> Option<&Value> {
        self.0.iter().find(|(k, _)| k == key).map(|(_, v)| v)
    }

    pub fn contains(&self, key: &str) -> bool {
        self.get(key).is_some()
    }

    pub fn insert(&mut self, key: &str, value: Value) {
        match self.0.iter_mut().find(|(k, _)| k == key) {
            Some(slot) => slot.1 = value,
            None => self.0.push((key.to_string(), value)),
        }
    }

    pub fn iter(&self) -> impl Iterator<Item = (&str, &Value)> {
        self.0.iter().map(|(k, v)| (k.as_str(), v))
    }

    pub fn is_empty(&self) -> bool {
        self.0.is_empty()
    }
}

pub fn parse_value(raw: &str) -> Value {
    let raw = strip(raw);
    if let Some(quote) = raw.chars().next().filter(|c| *c == '\'' || *c == '"') {
        let rest = &raw[1..];
        return Value::Str(match rest.find(quote) {
            Some(end) => rest[..end].to_string(),
            None => rest.to_string(),
        });
    }
    let raw = match COMMENT.find(raw) {
        Some(m) => strip(&raw[..m.start()]),
        None => raw,
    };
    if raw.len() >= 2 && raw.starts_with('[') && raw.ends_with(']') {
        let inner = strip(&raw[1..raw.len() - 1]);
        if inner.is_empty() {
            return Value::List(Vec::new());
        }
        return Value::List(
            inner
                .split(',')
                .filter(|item| !strip(item).is_empty())
                .map(|item| strip(item).trim_matches(|c| c == '\'' || c == '"').to_string())
                .collect(),
        );
    }
    Value::Str(raw.to_string())
}

/// A parsed header: the keys (None when there is no usable header), the
/// index of the first body line, and problems as (1-based line, message).
pub struct Header {
    pub meta: Option<Meta>,
    pub body_start: usize,
    pub problems: Vec<(usize, String)>,
}

pub fn parse_header<S: AsRef<str>>(lines: &[S]) -> Header {
    let missing = |message: &str| Header { meta: None, body_start: 0, problems: vec![(1, message.to_string())] };
    if lines.first().is_none_or(|l| strip(l.as_ref()) != "---") {
        return missing("missing frontmatter: the file must start with a '---' header");
    }
    let mut meta = Meta::default();
    let mut problems = Vec::new();
    for (i, line) in lines.iter().enumerate().skip(1) {
        let line = line.as_ref();
        if strip(line) == "---" {
            return Header { meta: Some(meta), body_start: i + 1, problems };
        }
        if strip(line).is_empty() || lstrip(line).starts_with('#') {
            continue;
        }
        let Some(caps) = HEADER_LINE.captures(rstrip(line)) else {
            problems.push((
                i + 1,
                format!("cannot parse header line {} (use 'key: value' or 'key: [a, b]')", repr_str(strip(line))),
            ));
            continue;
        };
        let key = &caps[1];
        if meta.contains(key) {
            problems.push((i + 1, format!("duplicate header key '{key}'")));
        }
        meta.insert(key, parse_value(caps.get(2).map_or("", |m| m.as_str())));
    }
    missing("header is not closed with '---'")
}

/// Rewrites one header line of `text`, adding it if it is missing. None when
/// the header is not closed.
pub fn set_header_value(text: &str, key: &str, value: &str) -> Option<String> {
    let mut lines: Vec<String> = text.split('\n').map(String::from).collect();
    let end = (1..lines.len()).find(|&i| strip(&lines[i]) == "---")?;
    let new_line = rstrip(&format!("{key}: {value}")).to_string();
    let prefix = format!("{key}:");
    match (1..end).find(|&i| HEADER_LINE.is_match(rstrip(&lines[i])) && lines[i].starts_with(&prefix)) {
        Some(i) => lines[i] = new_line,
        None => lines.insert(end, new_line),
    }
    Some(lines.join("\n"))
}

pub fn format_list(items: &[String]) -> String {
    format!("[{}]", items.join(", "))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn list(items: &[&str]) -> Value {
        Value::List(items.iter().map(|s| s.to_string()).collect())
    }

    #[test]
    fn values() {
        assert_eq!(parse_value("[a, b ,c]"), list(&["a", "b", "c"]));
        assert_eq!(parse_value("[]"), list(&[]));
        assert_eq!(parse_value("draft   # comment"), Value::Str("draft".into()));
        assert_eq!(parse_value("\"a: b # c\""), Value::Str("a: b # c".into()));
        assert_eq!(parse_value("['x', \"y\"]"), list(&["x", "y"]));
        assert_eq!(parse_value(""), Value::Str(String::new()));
    }

    #[test]
    fn header_problems() {
        let h = parse_header(&["---", "id: a", "id: b", "not a line", "---", "body"]);
        let meta = h.meta.unwrap();
        assert_eq!(meta.get("id"), Some(&Value::Str("b".into())));
        assert_eq!(h.body_start, 5);
        assert_eq!(h.problems[0], (3, "duplicate header key 'id'".into()));
        assert!(h.problems[1].1.starts_with("cannot parse header line 'not a line'"));
        assert!(parse_header(&["---", "id: a"]).meta.is_none());
    }

    #[test]
    fn set_header_value_replaces_or_adds() {
        let text = "---\nid: D-0001\nstatus: accepted\n---\nbody";
        assert_eq!(
            set_header_value(text, "status", "superseded").unwrap(),
            "---\nid: D-0001\nstatus: superseded\n---\nbody"
        );
        assert_eq!(
            set_header_value(text, "superseded_by", "").unwrap(),
            "---\nid: D-0001\nstatus: accepted\nsuperseded_by:\n---\nbody"
        );
        assert!(set_header_value("---\nid: x", "a", "b").is_none());
    }
}
