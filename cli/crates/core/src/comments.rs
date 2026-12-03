//! Comments in code files, for the references to docs that `check` follows
//! from code (T-0006). Only comments are read: string literals in tests and
//! fixtures hold made-up ids and paths that are data, not references.
//!
//! The scan is by markers per file extension, not a parser: a marker counts
//! only at the start of a line or after a space or a bracket, so `https://`
//! inside a string does not start a comment, while one in a string after a
//! space does. That is close enough for comments people write.

/// How a family of languages writes comments.
struct Syntax {
    /// Markers that comment out the rest of the line.
    line: &'static [&'static str],
    /// Markers that open and close a comment that may span lines.
    blocks: &'static [(&'static str, &'static str)],
}

const C_LIKE: Syntax = Syntax { line: &["//"], blocks: &[("/*", "*/")] };
const HASH: Syntax = Syntax { line: &["#"], blocks: &[] };
const MARKUP: Syntax = Syntax { line: &["//"], blocks: &[("/*", "*/"), ("<!--", "-->")] };
const DASHES: Syntax = Syntax { line: &["--"], blocks: &[("/*", "*/")] };

/// The comment syntax for a file extension (without the dot), or None for
/// files without comments, such as JSON.
fn syntax_of(extension: &str) -> Option<&'static Syntax> {
    match extension.to_ascii_lowercase().as_str() {
        "ts" | "tsx" | "mts" | "cts" | "js" | "jsx" | "mjs" | "cjs" | "rs" | "go" | "java" | "kt" | "kts" | "swift"
        | "c" | "h" | "cc" | "cpp" | "hpp" | "cs" | "php" | "scala" | "dart" | "css" | "scss" | "less" | "zig" => {
            Some(&C_LIKE)
        }
        "py" | "rb" | "sh" | "bash" | "zsh" | "yml" | "yaml" | "toml" | "gd" | "r" | "pl" | "ex" | "exs" | "cfg"
        | "ini" | "nix" | "tf" => Some(&HASH),
        "html" | "htm" | "vue" | "svelte" | "astro" | "xml" => Some(&MARKUP),
        "sql" | "lua" | "hs" => Some(&DASHES),
        _ => None,
    }
}

/// Whether a marker at byte `at` of `line` can start a comment: at the
/// start, or after whitespace or a bracket or separator.
fn at_boundary(line: &str, at: usize) -> bool {
    line[..at].chars().next_back().is_none_or(|c| c.is_whitespace() || "([{;,>".contains(c))
}

/// The earliest marker in `line` from byte `from` that sits at a boundary:
/// (byte offset, marker, closing marker for a block).
fn next_marker<'s>(line: &str, from: usize, syntax: &'s Syntax) -> Option<(usize, &'s str, Option<&'s str>)> {
    let starts =
        syntax.line.iter().map(|m| (*m, None)).chain(syntax.blocks.iter().map(|(open, close)| (*open, Some(*close))));
    starts
        .filter_map(|(marker, close)| {
            let mut search = from;
            while let Some(found) = line[search..].find(marker) {
                let at = search + found;
                if at_boundary(line, at) {
                    return Some((at, marker, close));
                }
                search = at + marker.len();
            }
            None
        })
        // At one offset the longer marker wins: `/*` over a `/` in `//`, `<!--` over `--`.
        .min_by_key(|(at, marker, _)| (*at, std::cmp::Reverse(marker.len())))
}

/// The comment text of a code file, line by line, numbered from 1; lines
/// without a comment are left out. Empty for an extension with no comments.
pub fn comments(text: &str, extension: &str) -> Vec<(usize, String)> {
    let Some(syntax) = syntax_of(extension) else { return Vec::new() };
    let mut out = Vec::new();
    // Inside a block comment: the marker that closes it.
    let mut open: Option<&str> = None;
    for (i, raw) in text.split('\n').enumerate() {
        let line = raw.strip_suffix('\r').unwrap_or(raw);
        let mut comment = String::new();
        let mut at = 0;
        loop {
            if let Some(close) = open {
                match line[at..].find(close) {
                    Some(end) => {
                        comment.push_str(&line[at..at + end]);
                        comment.push(' ');
                        at += end + close.len();
                        open = None;
                    }
                    None => {
                        comment.push_str(&line[at..]);
                        break;
                    }
                }
            } else {
                match next_marker(line, at, syntax) {
                    Some((start, marker, None)) => {
                        comment.push_str(&line[start + marker.len()..]);
                        break;
                    }
                    Some((start, marker, Some(close))) => {
                        at = start + marker.len();
                        open = Some(close);
                    }
                    None => break,
                }
            }
        }
        if !comment.trim().is_empty() {
            out.push((i + 1, comment));
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::comments;

    fn texts(text: &str, ext: &str) -> Vec<(usize, String)> {
        comments(text, ext).into_iter().map(|(n, c)| (n, c.trim().to_string())).collect()
    }

    #[test]
    fn line_and_block_comments() {
        let code = "let a = 1; // see note one\n/* one\n * two */ let b = \"x\";\nconst u = 'https://x/note two';\n";
        assert_eq!(texts(code, "ts"), vec![(1, "see note one".into()), (2, "one".into()), (3, "* two".into())]);
    }

    #[test]
    fn hash_markup_and_unknown() {
        assert_eq!(
            texts("x = 1  # note three\n#[derive]\n", "py"),
            vec![(1, "note three".into()), (2, "[derive]".into())]
        );
        assert_eq!(texts("<p>a</p> <!-- note four -->\n", "vue"), vec![(1, "note four".into())]);
        assert!(texts("{\"a\": \"// note five\"}", "json").is_empty());
    }
}
