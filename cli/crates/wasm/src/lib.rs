//! The docket-ship core for JavaScript (D-0017): exports a project from files
//! the caller provides through four synchronous functions, so the dashboard
//! can read an unpacked tarball held in memory or a checkout on disk without
//! a subprocess. The result is the string `docket-ship export --json` prints,
//! without its final newline.

use std::cell::RefCell;
use std::io;

use docket_ship_core::{CONFIG, Entry, Files, Project};
use wasm_bindgen::prelude::*;

#[wasm_bindgen(typescript_custom_section)]
const TS_TYPES: &str = r#"
/**
 * A project's files. Paths are relative to the project root and
 * `/`-separated; "" is the root itself. They may still hold `..` or be
 * absolute when a project's docs name such a path: answer those as missing
 * unless they stay inside the root. Every function is synchronous.
 */
export interface FileSource {
  /** The file's bytes, or null when it is missing. */
  read(path: string): Uint8Array | null | undefined;
  /** The folder's entries in any order, or null when it is not a folder. */
  list(path: string): FileEntry[] | null | undefined;
  exists(path: string): boolean;
  isDir(path: string): boolean;
}

export interface FileEntry {
  name: string;
  /** True for a folder. */
  dir: boolean;
  /** The file's size in bytes; ignored for folders. */
  size: number;
}
"#;

#[wasm_bindgen]
extern "C" {
    #[wasm_bindgen(typescript_type = "FileSource")]
    pub type FileSource;

    #[wasm_bindgen(method, catch)]
    fn read(this: &FileSource, path: &str) -> Result<Option<Vec<u8>>, JsValue>;
    #[wasm_bindgen(method, catch)]
    fn list(this: &FileSource, path: &str) -> Result<Option<Vec<FileEntry>>, JsValue>;
    #[wasm_bindgen(method, catch)]
    fn exists(this: &FileSource, path: &str) -> Result<bool, JsValue>;
    #[wasm_bindgen(method, catch, js_name = isDir)]
    fn is_dir(this: &FileSource, path: &str) -> Result<bool, JsValue>;

    #[wasm_bindgen(typescript_type = "FileEntry")]
    pub type FileEntry;

    #[wasm_bindgen(method, getter)]
    fn name(this: &FileEntry) -> String;
    #[wasm_bindgen(method, getter)]
    fn dir(this: &FileEntry) -> bool;
    #[wasm_bindgen(method, getter)]
    fn size(this: &FileEntry) -> f64;
}

/// The core's file interface over a [`FileSource`]. The interface has no
/// room for errors on reads, so the first exception a function throws is
/// kept and the export fails with it rather than treating the file as
/// missing.
struct JsFiles<'a> {
    source: &'a FileSource,
    error: RefCell<Option<JsValue>>,
}

impl JsFiles<'_> {
    fn keep<T: Default>(&self, result: Result<T, JsValue>) -> T {
        result.unwrap_or_else(|e| {
            self.error.borrow_mut().get_or_insert(e);
            T::default()
        })
    }
}

impl Files for JsFiles<'_> {
    fn read(&self, path: &str) -> Option<Vec<u8>> {
        self.keep(self.source.read(path))
    }

    fn list(&self, path: &str) -> Vec<Entry> {
        let entries = self.keep(self.source.list(path)).unwrap_or_default();
        entries
            .iter()
            .map(|e| {
                let is_dir = e.dir();
                let size = e.size();
                Entry {
                    name: e.name(),
                    is_dir,
                    is_file: !is_dir,
                    size: if is_dir || !size.is_finite() || size < 0.0 { 0 } else { size as u64 },
                }
            })
            .collect()
    }

    fn exists(&self, path: &str) -> bool {
        self.keep(self.source.exists(path))
    }

    fn is_dir(&self, path: &str) -> bool {
        self.keep(self.source.is_dir(path))
    }

    fn write(&self, _: &str, _: &[u8]) -> io::Result<()> {
        Err(io::Error::new(io::ErrorKind::Unsupported, "the WebAssembly build only reads"))
    }

    fn make_dir(&self, _: &str) -> io::Result<()> {
        Err(io::Error::new(io::ErrorKind::Unsupported, "the WebAssembly build only reads"))
    }
}

/// The project's export as JSON text, the same that `docket-ship export
/// --json` prints. Throws when the root has no docket-ship.cfg, or with the
/// first exception one of `files`' functions threw.
#[wasm_bindgen(js_name = exportProject)]
pub fn export_project(files: &FileSource) -> Result<String, JsValue> {
    let files = JsFiles { source: files, error: RefCell::new(None) };
    if !files.exists(CONFIG) {
        if let Some(e) = files.error.take() {
            return Err(e);
        }
        return Err(JsError::new(&format!("no {CONFIG} at the project root")).into());
    }
    let json = docket_ship_core::export_json(&Project::load(&files));
    match files.error.take() {
        Some(e) => Err(e),
        None => Ok(json),
    }
}

/// The core's version, which `tool_version` in the export also gives.
#[wasm_bindgen]
pub fn version() -> String {
    docket_ship_core::VERSION.to_string()
}

/// The export's `format` (D-0011).
#[wasm_bindgen(js_name = exportFormat)]
pub fn export_format() -> u32 {
    docket_ship_core::EXPORT_FORMAT
}
