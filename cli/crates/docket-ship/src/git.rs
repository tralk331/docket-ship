//! The project's last commit, read with git, for the rule that accepted
//! decisions are frozen (D-0001). Any failure — no git, not a repository, no
//! commit yet — means no history, and the rule is skipped.

use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::process::Command;

use docket_ship_core::History;

pub struct GitHistory {
    root: PathBuf,
    /// Paths under the docs folder, relative to the project root, that differ
    /// from the last commit (staged or not).
    changed: HashSet<String>,
}

fn git(root: &Path, args: &[&str]) -> Option<Vec<u8>> {
    let output = Command::new("git").arg("-C").arg(root).args(args).output().ok()?;
    output.status.success().then_some(output.stdout)
}

impl GitHistory {
    /// The changes under `docs_dir` since the last commit, or None when git
    /// cannot tell.
    pub fn new(root: &Path, docs_dir: &str) -> Option<GitHistory> {
        let docs = if docs_dir.is_empty() { "." } else { docs_dir };
        // One call lists what changed; HEAD's copy is read only for those.
        let names = git(root, &["diff", "HEAD", "--name-only", "--relative", "--no-renames", "-z", "--", docs])?;
        let changed = names
            .split(|&b| b == 0)
            .filter(|name| !name.is_empty())
            .map(|name| String::from_utf8_lossy(name).into_owned())
            .collect();
        Some(GitHistory { root: root.to_path_buf(), changed })
    }
}

impl History for GitHistory {
    fn changed_since_head(&self, path: &str) -> Option<Vec<u8>> {
        if !self.changed.contains(path) {
            return None;
        }
        // `HEAD:./path` is relative to the folder git runs in: the project root.
        git(&self.root, &["show", &format!("HEAD:./{path}")])
    }
}
