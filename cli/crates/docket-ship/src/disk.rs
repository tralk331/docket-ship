//! The file interface over the real file system, rooted at the project.

use std::fs;
use std::io;
use std::path::PathBuf;

use docket_ship_core::{Entry, Files};

pub struct DiskFiles {
    root: PathBuf,
}

impl DiskFiles {
    pub fn new(root: PathBuf) -> Self {
        DiskFiles { root }
    }

    /// The project path on disk. `..` is left to the OS and an absolute
    /// path replaces the root, as the Python tool's `pathlib` joins did.
    fn full(&self, path: &str) -> PathBuf {
        if path.is_empty() { self.root.clone() } else { self.root.join(path) }
    }
}

impl Files for DiskFiles {
    fn read(&self, path: &str) -> Option<Vec<u8>> {
        fs::read(self.full(path)).ok()
    }

    fn list(&self, path: &str) -> Vec<Entry> {
        let Ok(dir) = fs::read_dir(self.full(path)) else { return Vec::new() };
        dir.filter_map(Result::ok)
            .map(|entry| {
                // Follows links, like Path.is_dir() and stat() did.
                let meta = fs::metadata(entry.path()).ok();
                Entry {
                    name: entry.file_name().to_string_lossy().into_owned(),
                    is_dir: meta.as_ref().is_some_and(|m| m.is_dir()),
                    is_file: meta.as_ref().is_some_and(|m| m.is_file()),
                    size: meta.map_or(0, |m| m.len()),
                }
            })
            .collect()
    }

    fn exists(&self, path: &str) -> bool {
        self.full(path).exists()
    }

    fn is_dir(&self, path: &str) -> bool {
        self.full(path).is_dir()
    }

    fn write(&self, path: &str, data: &[u8]) -> io::Result<()> {
        let full = self.full(path);
        if let Some(parent) = full.parent() {
            fs::create_dir_all(parent)?;
        }
        fs::write(full, data)
    }

    fn make_dir(&self, path: &str) -> io::Result<()> {
        fs::create_dir_all(self.full(path))
    }
}
