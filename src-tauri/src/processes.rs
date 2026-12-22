//! The processes running on this PC and their windows, read through Win32: what the session looks at to follow a
//! game and to choose the programs to close for it. A process of another user or of the system doesn't open and is
//! left out.

use std::{
    collections::HashSet,
    ffi::{OsString, c_void},
    os::windows::ffi::OsStringExt,
    path::{Path, PathBuf},
    thread,
    time::{Duration, Instant},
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
        Threading::{OpenProcess, PROCESS_QUERY_LIMITED_INFORMATION, QueryFullProcessImageNameW},
    },
    UI::WindowsAndMessaging::{EnumWindows, GetWindowThreadProcessId, PostMessageW, WM_CLOSE},
};

use crate::system::wide;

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

/// This process, unless it ended or doesn't open.
pub fn open(pid: u32) -> Option<Process> {
    // SAFETY: the handle is checked for null and closed once below; the buffers are as long as they are said to be.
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
        // SAFETY: `pid` is a live u32 for Windows to write.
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
    // SAFETY: `each` only reads `search`, which outlives the call.
    unsafe { EnumWindows(Some(each), &mut search as *mut Search as LPARAM) };
    search.found
}

/// Asks these processes to close, as the window's close button would.
pub fn ask_to_close(pids: &HashSet<u32>) {
    for window in windows(pids) {
        // SAFETY: posting a message to a window that may be gone is harmless: Windows ignores it.
        unsafe { PostMessageW(window, WM_CLOSE, 0, 0) };
    }
}

fn alive(pids: &HashSet<u32>) -> HashSet<u32> {
    pids.iter()
        .copied()
        .filter(|pid| open(*pid).is_some())
        .collect()
}

/// Waits until these processes are gone, at most `limit`. Returns those still running.
pub fn wait_gone(pids: &HashSet<u32>, limit: Duration) -> HashSet<u32> {
    let end = Instant::now() + limit;
    loop {
        let left = alive(pids);
        if left.is_empty() || Instant::now() >= end {
            return left;
        }
        thread::sleep(Duration::from_millis(250));
    }
}

/// The name a program gives itself in its file's details ("Wallpaper Engine"), else its file name.
pub fn display_name(path: &Path) -> String {
    let fallback = || {
        path.file_stem()
            .map(|stem| stem.to_string_lossy().into_owned())
            .unwrap_or_default()
    };
    let file = wide(&path.to_string_lossy());
    // SAFETY: `file` is a NUL-terminated wide string that outlives these calls, and `block` is as long as Windows asked.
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
        // SAFETY: `block` holds the version data read above; `key` is a NUL-terminated wide string; the out-pointers are live.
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

/// The ids of those among `all` that own a window.
pub fn windows_of_all(all: &[Process]) -> HashSet<u32> {
    let pids: HashSet<u32> = all.iter().map(|process| process.pid).collect();
    windows(&pids)
        .into_iter()
        .map(|window| {
            let mut pid = 0;
            // SAFETY: `pid` is a live u32 for Windows to write.
            unsafe { GetWindowThreadProcessId(window, &mut pid) };
            pid
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::process::Command;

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
        assert!(wait_gone(&pids, Duration::from_secs(5)).is_empty());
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
