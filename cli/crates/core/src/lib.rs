//! docket-ship's core: the header parser, checks, index and export, reading
//! and writing a project only through [`Files`] (D-0016, D-0019). The
//! command-line binary runs it over the disk; the WebAssembly build over
//! files its JavaScript caller provides (D-0017).

pub mod check;
pub mod commands;
mod comments;
pub mod export;
pub mod files;
pub mod header;
pub mod index;
pub mod paths;
mod patterns;
pub mod project;
mod text;

pub use check::{Issue, check};
pub use export::{export, export_json};
pub use files::{Entry, Files, History, MemoryFiles};
pub use index::{render_index, write_index};
pub use project::{CONFIG, Doc, Kind, Project};

/// The tool's version: the crates, `--version` and the plugin share it (D-0019).
pub const VERSION: &str = env!("CARGO_PKG_VERSION");

/// The shape `export --json` prints. Bump only when a key is removed or
/// changes meaning; adding a key is not a new format (D-0011).
pub const EXPORT_FORMAT: u32 = 1;
