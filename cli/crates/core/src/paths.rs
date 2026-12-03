//! Project paths: `/`-separated strings relative to the project root, as the
//! Python tool printed them. Joining follows `pathlib`: `.` and empty parts
//! go, `..` stays (the file interface resolves it), and an absolute part
//! replaces what came before.

/// True for `/x`, `\x` and `C:...` paths.
pub fn is_absolute(p: &str) -> bool {
    let b = p.as_bytes();
    p.starts_with('/') || p.starts_with('\\') || (b.len() >= 2 && b[1] == b':' && b[0].is_ascii_alphabetic())
}

/// Drops `.` and empty parts, keeping `..` and a leading `/`.
pub fn clean(p: &str) -> String {
    let parts: Vec<&str> = p.split('/').filter(|s| !s.is_empty() && *s != ".").collect();
    let body = parts.join("/");
    if p.starts_with('/') { format!("/{body}") } else { body }
}

/// `base / rel` as `pathlib` joins them.
pub fn join(base: &str, rel: &str) -> String {
    if is_absolute(rel) || base.is_empty() { clean(rel) } else { clean(&format!("{base}/{rel}")) }
}

pub fn parent(p: &str) -> &str {
    match p.rfind('/') {
        Some(0) => "/",
        Some(i) => &p[..i],
        None => "",
    }
}

pub fn name(p: &str) -> &str {
    &p[p.rfind('/').map_or(0, |i| i + 1)..]
}

/// `path` relative to `base`, when it lies below it.
pub fn relative_to<'a>(path: &'a str, base: &str) -> &'a str {
    if base.is_empty() {
        return path;
    }
    path.strip_prefix(base).and_then(|rest| rest.strip_prefix('/')).unwrap_or(path)
}

/// Resolves `..` against the parts before it. None when the path is
/// absolute or climbs above the root: it names nothing inside the project.
pub fn inside_root(p: &str) -> Option<String> {
    if is_absolute(p) {
        return None;
    }
    let mut parts: Vec<&str> = Vec::new();
    for part in p.split(['/', '\\']) {
        match part {
            "" | "." => {}
            ".." => {
                parts.pop()?;
            }
            _ => parts.push(part),
        }
    }
    Some(parts.join("/"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn joins_like_pathlib() {
        assert_eq!(join("", "docs"), "docs");
        assert_eq!(join("docs", "./spec/"), "docs/spec");
        assert_eq!(join("docs/spec", "../../src/x.ts"), "docs/spec/../../src/x.ts");
        assert_eq!(join("docs", "/abs"), "/abs");
        assert_eq!(join("", "."), "");
    }

    #[test]
    fn resolves_inside_the_root_only() {
        assert_eq!(inside_root("docs/spec/../../src/x.ts").as_deref(), Some("src/x.ts"));
        assert_eq!(inside_root("../x"), None);
        assert_eq!(inside_root("/etc/hosts"), None);
        assert_eq!(inside_root("C:/x"), None);
    }
}
