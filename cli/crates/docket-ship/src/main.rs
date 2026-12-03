//! docket-ship - keeps a project's specs, decisions and tickets consistent.
//!
//! The command line over the core (D-0016): parses arguments, finds the
//! project root and runs the core's commands on the real file system.

mod disk;
mod git;
mod today;

use std::io::{self, BufWriter, Write};
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use clap::{Parser, Subcommand};
use docket_ship_core::commands::{
    ListArgs, NewArgs, check_command, export_command, index_command, init_command, list_command, new_command,
    refs_command, supersede_command,
};
use docket_ship_core::{CONFIG, Kind, Project};

use crate::disk::DiskFiles;
use crate::git::GitHistory;

/// Exit code for "not a docket-ship project", so callers such as the
/// plugin's hook can stay silent instead of reporting an error.
const NOT_A_PROJECT: u8 = 3;

const PRIORITIES: [&str; 4] = ["urgent", "high", "normal", "low"];

#[derive(Parser)]
#[command(
    name = "docket-ship",
    version,
    about = "docket-ship - keeps a project's specs, decisions and tickets consistent."
)]
struct Cli {
    /// Project root (default: nearest folder with docket-ship.cfg)
    #[arg(long, global = true)]
    root: Option<PathBuf>,
    /// Find the project root from this file or folder instead of the cwd
    #[arg(long = "from", value_name = "PATH", global = true)]
    start: Option<PathBuf>,
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// Validate docs
    Check {
        /// Fail on warnings too
        #[arg(long)]
        strict: bool,
        /// Regenerate docs/INDEX.md first
        #[arg(long)]
        fix: bool,
    },
    /// Regenerate docs/INDEX.md
    Index,
    /// Print every doc and check result for other tools
    Export {
        /// Print JSON (the only format). Required, so a later format never
        /// changes what plain `export` means.
        #[arg(long, required = true)]
        json: bool,
    },
    /// Create a decision, ticket or spec
    New {
        #[arg(value_parser = ["decision", "ticket", "spec"])]
        kind: String,
        /// Title (decision, ticket) or slug (spec)
        name: String,
        /// Spec title
        title: Option<String>,
        #[arg(long)]
        affects: Option<String>,
        #[arg(long)]
        supersedes: Option<String>,
        #[arg(long)]
        specs: Option<String>,
        #[arg(long)]
        decisions: Option<String>,
        /// Ticket: one name from people in docket-ship.cfg
        #[arg(long)]
        assignee: Option<String>,
        /// Ticket: default normal
        #[arg(long, value_parser = PRIORITIES)]
        priority: Option<String>,
        /// Ticket: comma-separated
        #[arg(long)]
        labels: Option<String>,
    },
    /// One line per doc
    List {
        #[arg(value_parser = ["specs", "decisions", "tickets"])]
        kind: Option<String>,
        #[arg(long)]
        status: Option<String>,
        /// Leave out closed and retired docs
        #[arg(long)]
        open: bool,
        /// Tickets assigned to this name
        #[arg(long)]
        assignee: Option<String>,
        /// Tickets with this priority
        #[arg(long, value_parser = PRIORITIES)]
        priority: Option<String>,
        /// Tickets with this label
        #[arg(long)]
        label: Option<String>,
    },
    /// Every place an id is referenced
    Refs { id: String },
    /// Mark OLD superseded by NEW
    Supersede { old: String, new: String },
    /// Set up docket-ship in a project
    Init {
        /// Refresh docs/CONVENTIONS.md
        #[arg(long)]
        update: bool,
    },
}

/// The nearest folder at or above `start` that holds docket-ship.cfg.
fn find_root(start: &Path) -> Option<PathBuf> {
    start.ancestors().find(|dir| dir.join(CONFIG).exists()).map(Path::to_path_buf)
}

fn absolute(path: &Path) -> PathBuf {
    std::path::absolute(path).unwrap_or_else(|_| path.to_path_buf())
}

fn project_root(cli: &Cli) -> Option<PathBuf> {
    if let Some(root) = &cli.root {
        return Some(absolute(root));
    }
    let start = match &cli.start {
        Some(path) => absolute(path),
        None => std::env::current_dir().ok()?,
    };
    let start = if start.is_dir() { start } else { start.parent()?.to_path_buf() };
    find_root(&start)
}

fn run(cli: Cli, out: &mut dyn Write, err: &mut dyn Write) -> i32 {
    if let Command::Init { update } = cli.command {
        let root = absolute(cli.root.as_deref().unwrap_or(Path::new(".")));
        return init_command(&DiskFiles::new(root), update, out, err);
    }
    let Some(root) = project_root(&cli).filter(|r| r.join(CONFIG).exists()) else {
        let _ = writeln!(err, "docket-ship: no {CONFIG} found here or above; run: docket-ship init");
        return NOT_A_PROJECT.into();
    };
    let files = DiskFiles::new(root.clone());
    let project = Project::load(&files);
    match cli.command {
        Command::Check { strict, fix } => {
            // Only `check` compares with the last commit; the export reports
            // the same rules wherever it runs, with or without git (D-0001).
            let history = GitHistory::new(&root, &project.docs_dir);
            let project = match &history {
                Some(h) => project.with_history(h),
                None => project,
            };
            check_command(&project, strict, fix, out, err)
        }
        Command::Index => index_command(&project, out, err),
        Command::Export { .. } => export_command(&project, out),
        Command::New { kind, name, title, affects, supersedes, specs, decisions, assignee, priority, labels } => {
            let kind = Kind::from_name(&kind).expect("clap checked the kind");
            let args = NewArgs { kind, name, title, affects, supersedes, specs, decisions, assignee, priority, labels };
            new_command(&project, &args, &today::today(), out, err)
        }
        Command::List { kind, status, open, assignee, priority, label } => {
            let kind = kind.and_then(|k| Kind::from_name(k.trim_end_matches('s')));
            list_command(&project, &ListArgs { kind, status, open, assignee, priority, label }, out)
        }
        Command::Refs { id } => refs_command(&project, &id, out),
        Command::Supersede { old, new } => supersede_command(&project, &old, &new, out, err),
        Command::Init { .. } => unreachable!("handled above"),
    }
}

fn main() -> ExitCode {
    let cli = Cli::parse();
    let stdout = io::stdout();
    let mut out = BufWriter::new(stdout.lock());
    let mut err = io::stderr();
    let code = run(cli, &mut out, &mut err);
    let _ = out.flush();
    ExitCode::from(u8::try_from(code).unwrap_or(1))
}
