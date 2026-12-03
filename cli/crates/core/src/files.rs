//! The file interface (D-0019). The core reads and writes a project only
//! through it, so the same code runs over a disk, over files held in memory,
//! or over functions a JavaScript caller passes in (D-0017).
//!
//! Paths are relative to the project root, `/`-separated, and may still hold
//! `..` or be absolute when a project names such a path; each implementation
//! decides what those reach.

use std::cell::RefCell;
use std::collections::{BTreeMap, BTreeSet};
use std::io;

use crate::paths::inside_root;

/// One entry of a folder listing.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Entry {
    pub name: String,
    pub is_dir: bool,
    pub is_file: bool,
    /// The file's size in bytes; 0 for folders.
    pub size: u64,
}

pub trait Files {
    /// The file's bytes, or None when it is missing or unreadable.
    fn read(&self, path: &str) -> Option<Vec<u8>>;
    /// The folder's entries in any order; empty when it is not a folder.
    fn list(&self, path: &str) -> Vec<Entry>;
    fn exists(&self, path: &str) -> bool;
    fn is_dir(&self, path: &str) -> bool;
    /// Writes the file, creating its folders.
    fn write(&self, path: &str, data: &[u8]) -> io::Result<()>;
    /// Creates the folder and its parents.
    fn make_dir(&self, path: &str) -> io::Result<()>;
}

/// The project's last commit, for the rule that accepted decisions are
/// frozen (D-0001). Only the command line has one, through git; without it
/// that rule is skipped.
pub trait History {
    /// The file as the last commit holds it, when the working copy differs
    /// from it; None when it is unchanged, new, or history is unavailable.
    fn changed_since_head(&self, path: &str) -> Option<Vec<u8>>;
}

/// A project held in memory. Paths outside the root name nothing.
#[derive(Default)]
pub struct MemoryFiles {
    files: RefCell<BTreeMap<String, Vec<u8>>>,
    dirs: RefCell<BTreeSet<String>>,
}

impl MemoryFiles {
    pub fn new() -> Self {
        Self::default()
    }

    /// Every file, by path.
    pub fn snapshot(&self) -> BTreeMap<String, Vec<u8>> {
        self.files.borrow().clone()
    }

    fn has_dir(&self, p: &str) -> bool {
        if p.is_empty() || self.dirs.borrow().contains(p) {
            return true;
        }
        let prefix = format!("{p}/");
        self.files.borrow().keys().any(|k| k.starts_with(&prefix))
    }
}

impl Files for MemoryFiles {
    fn read(&self, path: &str) -> Option<Vec<u8>> {
        self.files.borrow().get(&inside_root(path)?).cloned()
    }

    fn list(&self, path: &str) -> Vec<Entry> {
        let Some(p) = inside_root(path) else { return Vec::new() };
        if !self.has_dir(&p) {
            return Vec::new();
        }
        let prefix = if p.is_empty() { String::new() } else { format!("{p}/") };
        let mut entries: BTreeMap<String, Entry> = BTreeMap::new();
        for (key, data) in self.files.borrow().iter() {
            let Some(rest) = key.strip_prefix(&prefix) else { continue };
            match rest.split_once('/') {
                Some((dir, _)) => {
                    let name = dir.to_string();
                    entries.entry(name.clone()).or_insert(Entry { name, is_dir: true, is_file: false, size: 0 });
                }
                None => {
                    let name = rest.to_string();
                    entries.insert(name.clone(), Entry { name, is_dir: false, is_file: true, size: data.len() as u64 });
                }
            }
        }
        for dir in self.dirs.borrow().iter() {
            let Some(rest) = dir.strip_prefix(&prefix) else { continue };
            let name = rest.split('/').next().unwrap_or_default().to_string();
            if !name.is_empty() {
                entries.entry(name.clone()).or_insert(Entry { name, is_dir: true, is_file: false, size: 0 });
            }
        }
        entries.into_values().collect()
    }

    fn exists(&self, path: &str) -> bool {
        inside_root(path).is_some_and(|p| self.files.borrow().contains_key(&p) || self.has_dir(&p))
    }

    fn is_dir(&self, path: &str) -> bool {
        inside_root(path).is_some_and(|p| self.has_dir(&p))
    }

    fn write(&self, path: &str, data: &[u8]) -> io::Result<()> {
        let p = inside_root(path).ok_or_else(|| io::Error::other(format!("{path} is outside the project")))?;
        self.files.borrow_mut().insert(p, data.to_vec());
        Ok(())
    }

    fn make_dir(&self, path: &str) -> io::Result<()> {
        let p = inside_root(path).ok_or_else(|| io::Error::other(format!("{path} is outside the project")))?;
        if !p.is_empty() {
            self.dirs.borrow_mut().insert(p);
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lists_files_and_folders() {
        let fs = MemoryFiles::new();
        fs.write("docs/spec/a.md", b"x").unwrap();
        fs.make_dir("docs/work").unwrap();
        let names: Vec<_> = fs.list("docs").into_iter().map(|e| (e.name, e.is_dir)).collect();
        assert_eq!(names, [("spec".into(), true), ("work".into(), true)]);
        assert!(fs.exists("docs/spec/../spec/a.md"));
        assert!(!fs.exists("../docs/spec/a.md"));
        assert_eq!(fs.list("docs/spec")[0].size, 1);
    }
}
