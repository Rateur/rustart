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
    ffi::{OsString, c_void},
    os::windows::{
        ffi::{OsStrExt, OsStringExt},
        process::CommandExt,
    },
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
    Foundation::{CloseHandle, HWND, INVALID_HANDLE_VALUE, LPARAM, TRUE},
    Storage::FileSystem::{GetFileVersionInfoSizeW, GetFileVersionInfoW, VerQueryValueW},
    System::{
        Diagnostics::ToolHelp::{
            CreateToolhelp32Snapshot, PROCESSENTRY32W, Process32FirstW, Process32NextW,
            TH32CS_SNAPPROCESS,
        },
        ProcessStatus::{GetProcessMemoryInfo, PROCESS_MEMORY_COUNTERS},
        Threading::{
            DETACHED_PROCESS, OpenProcess, PROCESS_QUERY_LIMITED_INFORMATION, PROCESS_TERMINATE,
            QueryFullProcessImageNameW, TerminateProcess,
        },
    },
    UI::WindowsAndMessaging::{EnumWindows, GetWindowThreadProcessId, PostMessageW, WM_CLOSE},
};

use crate::{games::Found, store};

const GRACE: Duration = Duration::from_secs(5); // a program asked to close gets this long
const QUIT_GRACE: Duration = Duration::from_secs(8); // the game, when the user quits it from Rustart
const START_TIMEOUT: Duration = Duration::from_secs(300); // a store may update or ask to sign in first
const POLL: Duration = Duration::from_millis(1500);
const HANDOVER: Duration = Duration::from_secs(4); // the game's window takes the screen before ours goes
const TRAY: &str = "session";

/// A running process and the memory it uses.
pub struct Process {
    pub pid: u32,
    pub path: PathBuf,
    pub memory: u64,
}

/// Every process Rustart may look at: those of other users or of the system don't open and are left out.
pub fn processes() -> Vec<Process> {
    let mut list = Vec::new();
    // SAFETY: the snapshot handle is checked, closed once, and the entry's size is set before the first call.
    unsafe {
        let snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snapshot == INVALID_HANDLE_VALUE {
            return list;
        }
        let mut entry: PROCESSENTRY32W = std::mem::zeroed();
        entry.dwSize = size_of::<PROCESSENTRY32W>() as u32;
        let mut more = Process32FirstW(snapshot, &mut entry);
        while more != 0 {
            list.extend(open(entry.th32ProcessID));
            more = Process32NextW(snapshot, &mut entry);
        }
        CloseHandle(snapshot);
    }
    list
}

fn open(pid: u32) -> Option<Process> {
    let handle = unsafe { OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, 0, pid) };
    if handle.is_null() {
        return None;
    }
    let mut buffer = [0u16; 1024];
    let mut length = buffer.len() as u32;
    let named = unsafe { QueryFullProcessImageNameW(handle, 0, buffer.as_mut_ptr(), &mut length) };
    let mut counters: PROCESS_MEMORY_COUNTERS = unsafe { std::mem::zeroed() };
    let sized = unsafe {
        GetProcessMemoryInfo(
            handle,
            &mut counters,
            size_of::<PROCESS_MEMORY_COUNTERS>() as u32,
        )
    };
    unsafe { CloseHandle(handle) };
    (named != 0).then(|| Process {
        pid,
        path: PathBuf::from(OsString::from_wide(&buffer[..length as usize])),
        memory: if sized != 0 {
            counters.WorkingSetSize as u64
        } else {
            0
        },
    })
}

/// The top-level windows of these processes, hidden ones included: a program in the tray listens on those.
fn windows(pids: &HashSet<u32>) -> Vec<HWND> {
    struct Search<'a> {
        pids: &'a HashSet<u32>,
        found: Vec<HWND>,
    }
    unsafe extern "system" fn each(window: HWND, data: LPARAM) -> i32 {
        // SAFETY: `data` is the `&mut Search` passed to `EnumWindows` below, alive for the whole call.
        let search = unsafe { &mut *(data as *mut Search) };
        let mut pid = 0;
        unsafe { GetWindowThreadProcessId(window, &mut pid) };
        if search.pids.contains(&pid) {
            search.found.push(window);
        }
        TRUE
    }
    let mut search = Search {
        pids,
        found: Vec::new(),
    };
    unsafe { EnumWindows(Some(each), &mut search as *mut Search as LPARAM) };
    search.found
}

/// Asks these processes to close, as the window's close button would.
fn ask_to_close(pids: &HashSet<u32>) {
    for window in windows(pids) {
        unsafe { PostMessageW(window, WM_CLOSE, 0, 0) };
    }
}

fn alive(pids: &HashSet<u32>) -> HashSet<u32> {
    processes()
        .into_iter()
        .map(|process| process.pid)
        .filter(|pid| pids.contains(pid))
        .collect()
}

/// Waits until these processes are gone, at most `limit`. Returns those still running.
fn wait_gone(pids: &HashSet<u32>, limit: Duration) -> HashSet<u32> {
    let end = Instant::now() + limit;
    loop {
        let left = alive(pids);
        if left.is_empty() || Instant::now() >= end {
            return left;
        }
        thread::sleep(Duration::from_millis(250));
    }
}

fn wide(text: &str) -> Vec<u16> {
    std::ffi::OsStr::new(text)
        .encode_wide()
        .chain(Some(0))
        .collect()
}

/// The name a program gives itself in its file's details ("Wallpaper Engine"), else its file name.
fn display_name(path: &Path) -> String {
    let fallback = || {
        path.file_stem()
            .map(|stem| stem.to_string_lossy().into_owned())
            .unwrap_or_default()
    };
    let file = wide(&path.to_string_lossy());
    let size = unsafe { GetFileVersionInfoSizeW(file.as_ptr(), std::ptr::null_mut()) };
    if size == 0 {
        return fallback();
    }
    let mut block = vec![0u8; size as usize];
    if unsafe { GetFileVersionInfoW(file.as_ptr(), 0, size, block.as_mut_ptr().cast()) } == 0 {
        return fallback();
    }
    let query = |key: &str| -> Option<(*const u8, u32)> {
        let mut value: *mut c_void = std::ptr::null_mut();
        let mut length = 0u32;
        let ok = unsafe {
            VerQueryValueW(
                block.as_ptr().cast(),
                wide(key).as_ptr(),
                &mut value,
                &mut length,
            )
        };
        (ok != 0 && !value.is_null() && length > 0).then_some((value as *const u8, length))
    };
    let Some((translation, length)) = query(r"\VarFileInfo\Translation") else {
        return fallback();
    };
    if length < 4 {
        return fallback();
    }
    // SAFETY: Windows returned `length` ≥ 4 readable bytes inside `block`: a language and a code page, two u16 each.
    let (language, codepage) = unsafe {
        let pair = translation as *const u16;
        (pair.read_unaligned(), pair.add(1).read_unaligned())
    };
    let key = format!(r"\StringFileInfo\{language:04x}{codepage:04x}\FileDescription");
    match query(&key) {
        Some((text, length)) => {
            // SAFETY: Windows returned `length` UTF-16 units of the description inside `block`, which outlives this read.
            let units = unsafe { std::slice::from_raw_parts(text as *const u16, length as usize) };
            let name = String::from_utf16_lossy(units)
                .trim_end_matches('\0')
                .trim()
                .to_string();
            if name.is_empty() { fallback() } else { name }
        }
        None => fallback(),
    }
}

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
        .take(16)
        .map(|(path_key, path, memory)| Program {
            close: close.contains(&path_key),
            name: display_name(&path),
            path: path_key,
            memory,
        })
        .collect()
}

fn windows_of_all(all: &[Process]) -> HashSet<u32> {
    let pids: HashSet<u32> = all.iter().map(|process| process.pid).collect();
    windows(&pids)
        .into_iter()
        .map(|window| {
            let mut pid = 0;
            unsafe { GetWindowThreadProcessId(window, &mut pid) };
            pid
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

fn pending_file(app: &AppHandle) -> Option<PathBuf> {
    Some(app.path().app_data_dir().ok()?.join("session.json"))
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Closing {
    pub closed: Vec<String>,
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
    let pending = pending_file(app).ok_or("No data folder")?;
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
        reopen: closed.clone(),
        cancelled: false,
    });
    let watcher = app.clone();
    thread::spawn(move || watch(&watcher));
    Ok(Closing {
        closed: closed.iter().map(|path| display_name(path)).collect(),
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

/// The game's processes: those running from its folder, and the Java processes started since its launch
/// (Minecraft runs in a Java installed elsewhere).
fn game_pids() -> HashSet<u32> {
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
    processes()
        .into_iter()
        .filter(|process| {
            folder
                .as_ref()
                .is_some_and(|prefix| key(&process.path).starts_with(prefix))
                || (is_java(&process.path) && !session.java_before.contains(&process.pid))
        })
        .map(|process| process.pid)
        .collect()
}

/// Follows the game: waits for it to start, closes the launcher's window once it runs, and when its last
/// process ends, reopens the programs and brings the window back.
fn watch(app: &AppHandle) {
    let launched = Instant::now();
    let mut started = None;
    let mut empty_polls = 0;
    loop {
        thread::sleep(POLL);
        let cancelled = session().as_ref().is_none_or(|session| session.cancelled);
        let running = !game_pids().is_empty();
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
    if let Some(file) = pending_file(app) {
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
    let Some(file) = pending_file(app) else {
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
    use crate::games::{Art, Remote};

    fn fake_game(folder: PathBuf) -> Found {
        let art = Art {
            local: None,
            remote: Remote::Urls(vec![]),
        };
        Found {
            id: "test".into(),
            name: "Test".into(),
            store: "Test",
            installed: true,
            last_played: 0,
            hero: art.clone(),
            card: art,
            launch: (String::new(), String::new()),
            folder: Some(folder),
            meta: Default::default(),
            catalog: None,
            size: None,
            playtime: 0,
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
            .creation_flags(0x0800_0000) // CREATE_NO_WINDOW
            .spawn()
            .unwrap();
        thread::sleep(Duration::from_millis(500));
        assert!(game_pids().contains(&child.id()));
        child.kill().unwrap();
        child.wait().unwrap();
        assert!(game_pids().is_empty());
        *session() = None;
    }

    /// Opens Character Map on screen and asks it to close: `cargo test -- --ignored`.
    #[test]
    #[ignore]
    fn asks_a_program_to_close() {
        let mut child = Command::new(r"C:\Windows\System32\charmap.exe")
            .spawn()
            .unwrap();
        thread::sleep(Duration::from_millis(1500));
        let pids = HashSet::from([child.id()]);
        ask_to_close(&pids);
        assert!(wait_gone(&pids, GRACE).is_empty());
        child.wait().unwrap();
    }

    #[test]
    fn sees_its_own_process_with_a_name() {
        let me = std::process::id();
        let mine = processes().into_iter().find(|process| process.pid == me);
        assert!(mine.is_some_and(|process| process.memory > 0 && process.path.exists()));
        let notepad = Path::new(r"C:\Windows\System32\notepad.exe");
        if notepad.exists() {
            assert!(!display_name(notepad).is_empty());
        }
    }
}
