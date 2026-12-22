//! A game session: the programs closed for it and reopened after, the game followed through its processes, and
//! the launcher's window closed while it runs, so a game gets the memory the interface was using.
//!
//! Programs are asked to close (`WM_CLOSE`) and never forced: one that refuses, to save its work, stays open. The
//! game itself is forced only when the user asks Rustart to quit it and it hasn't closed within a few seconds.
//!
//! Rustart never reads or writes a game's memory and never injects into it: it only sees which processes run from
//! the game's folder, and ends them when the user presses Quit the game.

use std::{
    collections::{BTreeSet, HashSet},
    os::windows::process::CommandExt,
    path::{Path, PathBuf},
    process::Command,
    sync::{Mutex, MutexGuard},
    thread,
    time::{Duration, Instant},
};

use serde::{Deserialize, Serialize};
use tauri::{
    AppHandle, Emitter, Manager, WebviewWindowBuilder,
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
};
use windows_sys::Win32::{
    Foundation::CloseHandle,
    System::Threading::{DETACHED_PROCESS, OpenProcess, PROCESS_TERMINATE, TerminateProcess},
};

use crate::{
    games::Found,
    processes::{Process, ask_to_close, display_name, open, processes, wait_gone, windows_of_all},
    store,
};

const GRACE: Duration = Duration::from_secs(5); // a program asked to close gets this long
const QUIT_GRACE: Duration = Duration::from_secs(8); // the game, when the user quits it from Rustart
const START_TIMEOUT: Duration = Duration::from_secs(300); // a store may update or ask to sign in first
const POLL: Duration = Duration::from_millis(1500);
const HANDOVER: Duration = Duration::from_secs(4); // the game's window takes the screen before ours goes
const TRAY: &str = "session";
/// The settings list the biggest programs only: past these, a list nobody would scroll.
const PROGRAMS_SHOWN: usize = 16;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Program {
    pub path: String,
    pub name: String,
    pub memory: u64,
    pub close: bool,
}

/// The programs worth closing before a game: those with a window, outside Windows' own folder, biggest first.
pub fn programs(close: &BTreeSet<String>) -> Vec<Program> {
    let all = processes();
    let with_window = windows_of_all(&all);
    let own = std::env::current_exe().ok().map(|path| key(&path));
    let windows_dir = std::env::var("SystemRoot")
        .unwrap_or_else(|_| r"C:\Windows".into())
        .to_lowercase();
    let mut grouped: Vec<(String, PathBuf, u64)> = Vec::new();
    for process in &all {
        let path_key = key(&process.path);
        if !with_window.contains(&process.pid)
            || path_key.starts_with(&windows_dir)
            || Some(&path_key) == own.as_ref()
            || path_key.contains("msedgewebview2")
        {
            continue;
        }
        match grouped.iter_mut().find(|(k, ..)| *k == path_key) {
            Some(entry) => entry.2 += process.memory,
            None => grouped.push((path_key, process.path.clone(), process.memory)),
        }
    }
    // The memory of a program counts all its processes, its helpers without a window included.
    for (path_key, _, memory) in &mut grouped {
        *memory = all
            .iter()
            .filter(|process| key(&process.path) == *path_key)
            .map(|process| process.memory)
            .sum();
    }
    grouped.sort_by_key(|entry| std::cmp::Reverse(entry.2));
    grouped
        .into_iter()
        .take(PROGRAMS_SHOWN)
        .map(|(path_key, path, memory)| Program {
            close: close.contains(&path_key),
            name: display_name(&path),
            path: path_key,
            memory,
        })
        .collect()
}

/// A path in the form settings keep it: lower case, so `C:\Program` and `c:\program` are the same program.
pub fn key(path: &Path) -> String {
    path.to_string_lossy().to_lowercase()
}

/// What a session leaves on disk until it ends: the programs to reopen, even if Rustart is closed meanwhile.
#[derive(Serialize, Deserialize, Default)]
struct Pending {
    reopen: Vec<PathBuf>,
}

/// How the last session ended, for the window that comes back.
#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Ended {
    pub game: String,
    pub started: bool,
    pub minutes: u64,
    pub reopened: Vec<String>,
}

struct Session {
    game: Found,
    java_before: HashSet<u32>,
    reopen: Vec<PathBuf>,
    cancelled: bool,
}

static SESSION: Mutex<Option<Session>> = Mutex::new(None);
static LAST: Mutex<Option<Ended>> = Mutex::new(None);

fn session() -> MutexGuard<'static, Option<Session>> {
    SESSION
        .lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
}

pub fn active() -> bool {
    session().is_some()
}

/// How the last session ended, once.
pub fn take_ended() -> Option<Ended> {
    LAST.lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
        .take()
}

fn pending_file(app: &AppHandle) -> Result<PathBuf, String> {
    store::path(app, "session.json")
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Closing {
    pub refused: Vec<String>,
}

/// Closes the chosen programs, launches the game through its store and follows it until it closes.
pub fn start(app: &AppHandle, game: Found, close: &BTreeSet<String>) -> Result<Closing, String> {
    if active() {
        return Err("already-playing".into());
    }
    let before = processes();
    let java_before = before
        .iter()
        .filter(|process| is_java(&process.path))
        .map(|process| process.pid)
        .collect();
    let targets: Vec<&Process> = before
        .iter()
        .filter(|process| close.contains(&key(&process.path)))
        .collect();
    let mut paths: Vec<PathBuf> = targets.iter().map(|process| process.path.clone()).collect();
    paths.sort();
    paths.dedup();
    // Written before anything closes: if Rustart stops halfway, its next start reopens them.
    let pending = pending_file(app)?;
    store::write(
        &pending,
        &Pending {
            reopen: paths.clone(),
        },
    )?;
    let pids: HashSet<u32> = targets.iter().map(|process| process.pid).collect();
    ask_to_close(&pids);
    let left = wait_gone(&pids, GRACE);
    let refused: Vec<PathBuf> = paths
        .iter()
        .filter(|path| {
            targets
                .iter()
                .any(|process| process.path == **path && left.contains(&process.pid))
        })
        .cloned()
        .collect();
    let closed: Vec<PathBuf> = paths
        .into_iter()
        .filter(|path| !refused.contains(path))
        .collect();
    store::write(
        &pending,
        &Pending {
            reopen: closed.clone(),
        },
    )?;

    let (program, args) = &game.launch;
    Command::new(program)
        .raw_arg(args)
        .spawn()
        .map_err(|error| error.to_string())?;
    *session() = Some(Session {
        game,
        java_before,
        reopen: closed,
        cancelled: false,
    });
    let watcher = app.clone();
    thread::spawn(move || watch(&watcher));
    Ok(Closing {
        refused: refused.iter().map(|path| display_name(path)).collect(),
    })
}

fn is_java(path: &Path) -> bool {
    path.file_name()
        .and_then(|name| name.to_str())
        .is_some_and(|name| {
            name.eq_ignore_ascii_case("javaw.exe") || name.eq_ignore_ascii_case("java.exe")
        })
}

/// The game's processes among these: those running from its folder, and the Java processes started since its launch
/// (Minecraft runs in a Java installed elsewhere).
fn of_game(all: impl IntoIterator<Item = Process>) -> HashSet<u32> {
    let guard = session();
    let Some(session) = guard.as_ref() else {
        return HashSet::new();
    };
    let folder = session.game.folder.as_deref().map(|folder| {
        let mut prefix = key(folder);
        if !prefix.ends_with('\\') {
            prefix.push('\\');
        }
        prefix
    });
    all.into_iter()
        .filter(|process| {
            folder
                .as_ref()
                .is_some_and(|prefix| key(&process.path).starts_with(prefix))
                || (is_java(&process.path) && !session.java_before.contains(&process.pid))
        })
        .map(|process| process.pid)
        .collect()
}

/// The game's processes, looked for among all those of the PC.
fn game_pids() -> HashSet<u32> {
    of_game(processes())
}

/// Follows the game: waits for it to start, closes the launcher's window once it runs, and when its last
/// process ends, reopens the programs and brings the window back.
fn watch(app: &AppHandle) {
    let launched = Instant::now();
    let mut started = None;
    let mut empty_polls = 0;
    let mut pids = HashSet::new();
    loop {
        thread::sleep(POLL);
        let cancelled = session().as_ref().is_none_or(|session| session.cancelled);
        // While one of the game's known processes runs, only those are looked at: opening every process of the PC takes
        // the processor from the game.
        pids = of_game(pids.into_iter().filter_map(open));
        if pids.is_empty() {
            pids = game_pids();
        }
        let running = !pids.is_empty();
        match (started, running) {
            (None, true) => {
                started = Some(Instant::now());
                hand_over(app);
            }
            (None, false) if cancelled || launched.elapsed() > START_TIMEOUT => break,
            (Some(_), false) => {
                empty_polls += 1;
                // Two empty looks in a row: a game that restarts itself through its launcher isn't over.
                if empty_polls >= 2 {
                    break;
                }
            }
            _ => empty_polls = 0,
        }
    }
    finish(app, started);
}

/// The game has the screen: Rustart's window goes, and a tray icon keeps its menu.
fn hand_over(app: &AppHandle) {
    let name = session()
        .as_ref()
        .map(|session| session.game.name.clone())
        .unwrap_or_default();
    let french = crate::settings::load(app).french();
    let (quit_label, show_label) = if french {
        (format!("Quitter {name}"), "Ouvrir Rustart")
    } else {
        (format!("Quit {name}"), "Open Rustart")
    };
    let tray = app.clone();
    let _ = app.run_on_main_thread(move || {
        let quit = MenuItem::with_id(&tray, "quit", quit_label, true, None::<&str>);
        let show = MenuItem::with_id(&tray, "show", show_label, true, None::<&str>);
        let menu = match (quit, show) {
            (Ok(quit), Ok(show)) => Menu::with_items(&tray, &[&quit, &show]).ok(),
            _ => None,
        };
        let mut builder = TrayIconBuilder::with_id(TRAY)
            .tooltip(format!("Rustart · {name}"))
            .on_menu_event(|app, event| match event.id.as_ref() {
                "quit" => quit_game(),
                "show" => show_window(app),
                _ => {}
            });
        if let Some(icon) = tray.default_window_icon().cloned() {
            builder = builder.icon(icon);
        }
        if let Some(menu) = menu {
            builder = builder.menu(&menu);
        }
        let _ = builder.build(&tray);
    });
    thread::sleep(HANDOVER);
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.destroy();
    }
}

fn show_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.set_focus();
        return;
    }
    if let Some(config) = app.config().app.windows.first() {
        let _ = WebviewWindowBuilder::from_config(app, config).and_then(|builder| builder.build());
    }
}

fn finish(app: &AppHandle, started: Option<Instant>) {
    let Some(session) = session().take() else {
        return;
    };
    let mut reopened = Vec::new();
    for path in &session.reopen {
        // Detached, so the program outlives Rustart and opens no console.
        if Command::new(path)
            .creation_flags(DETACHED_PROCESS)
            .spawn()
            .is_ok()
        {
            reopened.push(display_name(path));
        }
    }
    if let Ok(file) = pending_file(app) {
        let _ = std::fs::remove_file(file);
    }
    if let Some(at) = started {
        crate::history::add(app, &session.game.id, at.elapsed().as_secs() / 60);
    }
    let ended = Ended {
        game: session.game.name.clone(),
        started: started.is_some(),
        minutes: started.map_or(0, |at| at.elapsed().as_secs() / 60),
        reopened,
    };
    *LAST.lock().unwrap_or_else(|poisoned| poisoned.into_inner()) = Some(ended.clone());
    let main = app.clone();
    let _ = app.run_on_main_thread(move || {
        let _ = main.remove_tray_by_id(TRAY);
        if let Some(window) = main.get_webview_window("main") {
            // The window was kept (the game never started): tell it, it stays as it is.
            let _ = window.emit("session-ended", ended);
        } else {
            show_window(&main);
        }
    });
}

/// Quits the game for the user: asks it to close, then ends it if it's still there a few seconds later.
/// Before the game has started, it gives up waiting for it.
pub fn quit_game() {
    let pids = game_pids();
    if pids.is_empty() {
        if let Some(session) = session().as_mut() {
            session.cancelled = true;
        }
        return;
    }
    thread::spawn(move || {
        ask_to_close(&pids);
        for pid in wait_gone(&pids, QUIT_GRACE) {
            // SAFETY: the handle is checked for null and closed once; terminating a process that already ended fails
            // harmlessly.
            let handle = unsafe { OpenProcess(PROCESS_TERMINATE, 0, pid) };
            if !handle.is_null() {
                unsafe {
                    TerminateProcess(handle, 0);
                    CloseHandle(handle);
                }
            }
        }
    });
}

/// After a crash or a forced close of Rustart during a game: reopens what that session had closed.
pub fn recover(app: &AppHandle) {
    let Ok(file) = pending_file(app) else {
        return;
    };
    if !file.exists() {
        return;
    }
    let pending: Pending = store::load(&file);
    for path in pending.reopen {
        let _ = Command::new(path).creation_flags(DETACHED_PROCESS).spawn();
    }
    let _ = std::fs::remove_file(file);
}

#[cfg(test)]
mod tests {
    use super::*;
    use windows_sys::Win32::System::Threading::CREATE_NO_WINDOW;

    fn fake_game(folder: PathBuf) -> Found {
        Found {
            id: "test".into(),
            name: "Test".into(),
            store: "Test",
            installed: true,
            folder: Some(folder),
            ..Default::default()
        }
    }

    #[test]
    fn follows_a_game_by_its_folder() {
        let folder = std::env::temp_dir().join("rustart-test-game");
        std::fs::create_dir_all(&folder).unwrap();
        let exe = folder.join("game.exe");
        std::fs::copy(r"C:\Windows\System32\PING.EXE", &exe).unwrap();
        *session() = Some(Session {
            game: fake_game(folder),
            java_before: HashSet::new(),
            reopen: vec![],
            cancelled: false,
        });
        let mut child = Command::new(&exe)
            .args(["-n", "30", "127.0.0.1"])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .unwrap();
        thread::sleep(Duration::from_millis(500));
        assert!(game_pids().contains(&child.id()));
        assert!(of_game(open(child.id())).contains(&child.id()));
        child.kill().unwrap();
        child.wait().unwrap();
        assert!(of_game(open(child.id())).is_empty());
        assert!(game_pids().is_empty());
        *session() = None;
    }
}
