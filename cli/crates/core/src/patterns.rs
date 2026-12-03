//! The Python tool's regular expressions. Python's `\s` also matches
//! \x1c-\x1f, so `[\s\x1c-\x1f]` stands in for it.

use regex::Regex;
use std::sync::LazyLock;

macro_rules! pattern {
    ($name:ident, $pattern:expr) => {
        pub static $name: LazyLock<Regex> = LazyLock::new(|| Regex::new($pattern).expect("valid pattern"));
    };
}

pattern!(CONVENTIONS_MARK, r"<!--[\s\x1c-\x1f]*docket-ship-conventions[\s\x1c-\x1f]+(v\d+)[\s\x1c-\x1f]*-->");
pattern!(SPEC_ID, r"^[a-z0-9][a-z0-9-]*$");
pattern!(DECISION_ID, r"^D-\d{4}$");
pattern!(TICKET_ID, r"^T-\d{4}$");
// Labels and people names: lowercase, like a spec id, so case variants can't split them.
pattern!(NAME, r"^[a-z0-9][a-z0-9-]*$");
pattern!(CITE, r"\b([DT]-\d{4})\b");
// A day; `recorded` and, when known that precisely, `date` (D-0022).
pattern!(DATE, r"^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$");
// A decision's `date`: a day, a month or a year (D-0022).
pattern!(PARTIAL_DATE, r"^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$");
pattern!(HEADER_LINE, r"^([a-z_]+):(?:[\s\x1c-\x1f]+(.*))?$");
pattern!(COMMENT, r"[\s\x1c-\x1f]+#");
pattern!(LINK, r#"!?\[[^\]]*\]\(([^)\s\x1c-\x1f]+)(?:[\s\x1c-\x1f]+"[^"]*")?\)"#);
pattern!(INLINE_CODE, r"`([^`\n]+)`");
pattern!(PATH_LIKE, r"^[\w.@/\[\]()\-]+\.[A-Za-z0-9]{1,6}$");
pattern!(DOTTED, r"^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*(?:\(\))?$");
pattern!(IDENT, r"[A-Za-z_$][\w$]*");
pattern!(SCHEME, r"^[a-zA-Z][a-zA-Z0-9+.-]*:");
pattern!(CAMEL, r"[a-z][A-Z]");
pattern!(PASCAL_WORDS, r"^[A-Z][a-z]+[A-Z]");
pattern!(NOT_SLUG, r"[^a-z0-9]+");
pattern!(DECISION_FILE, r"^D-(\d{4})");
pattern!(TICKET_FILE, r"^T-(\d{4})");

/// Every id CITE finds in `line`.
pub fn cited(line: &str) -> impl Iterator<Item = &str> {
    CITE.captures_iter(line).map(|c| c.get(1).expect("group").as_str())
}
