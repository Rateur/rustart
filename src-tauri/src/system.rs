//! What Rustart asks of Windows itself: starting with the PC, and the drives' space.

use std::{
    cmp::Reverse,
    path::{Component, Path, PathBuf, Prefix},
};

use serde::Serialize;
use windows::ApplicationModel::{StartupTask, StartupTaskState};
use windows_sys::Win32::{
    Foundation::APPMODEL_ERROR_NO_PACKAGE,
    Storage::{
        FileSystem::{GetDiskFreeSpaceExW, GetDriveTypeW, GetLogicalDrives, GetVolumeInformationW},
        Packaging::Appx::GetCurrentPackageFullName,
    },
};
use winreg::{RegKey, enums::HKEY_CURRENT_USER};

const RUN: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
const DRIVE_FIXED: u32 = 3;
const DRIVE_REMOTE: u32 = 4;

/// Whether the Microsoft Store installed this Rustart: the same exe inside a package (src-tauri/store). The Store then
/// updates it, and a startup task starts it with Windows: a package's writes to the registry stay in the package, so
/// the Run key would do nothing.
pub fn packaged() -> bool {
    let mut length = 0;
    // SAFETY: with a length of 0 and no buffer, Windows only writes the length it would need.
    let answer = unsafe { GetCurrentPackageFullName(&mut length, std::ptr::null_mut()) };
    answer != APPMODEL_ERROR_NO_PACKAGE
}

/// The package's startup task, by its `TaskId` in src-tauri/store/AppxManifest.xml.
fn startup_task() -> windows::core::Result<StartupTask> {
    StartupTask::GetAsync(&"Rustart".into())?.join()
}

fn starts(state: StartupTaskState) -> bool {
    state == StartupTaskState::Enabled || state == StartupTaskState::EnabledByPolicy
}

fn set_startup_task(on: bool) -> Result<(), String> {
    let set = || {
        let task = startup_task()?;
        if on {
            task.RequestEnableAsync()?.join()
        } else {
            task.Disable()?;
            task.State()
        }
    };
    let state = set().map_err(|error: windows::core::Error| error.to_string())?;
    // Turned off in Task Manager, only the user can turn it on again, there.
    if on && !starts(state) {
        return Err("startup-off".into());
    }
    Ok(())
}

/// What the account's Run key starts: this Rustart, quoted.
fn this_exe() -> Result<String, String> {
    let exe = std::env::current_exe().map_err(|error| error.to_string())?;
    Ok(format!("\"{}\"", exe.display()))
}

/// Whether this Rustart opens when the user signs in to Windows: its line in the account's Run key, named after the
/// app's identifier, no admin needed. The uninstaller removes it (src-tauri/windows/hooks.nsh).
pub fn autostart(name: &str) -> bool {
    if packaged() {
        return startup_task()
            .and_then(|task| task.State())
            .is_ok_and(starts);
    }
    let line = RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey(RUN)
        .and_then(|run| run.get_value::<String, _>(name));
    matches!((line, this_exe()), (Ok(line), Ok(exe)) if line == exe)
}

pub fn set_autostart(name: &str, on: bool) -> Result<(), String> {
    if packaged() {
        return set_startup_task(on);
    }
    let (run, _) = RegKey::predef(HKEY_CURRENT_USER)
        .create_subkey(RUN)
        .map_err(|error| error.to_string())?;
    if on {
        run.set_value(name, &this_exe()?)
    } else {
        run.delete_value(name).or_else(|error| {
            if error.kind() == std::io::ErrorKind::NotFound {
                Ok(())
            } else {
                Err(error)
            }
        })
    }
    .map_err(|error| error.to_string())
}

#[derive(Serialize)]
pub struct Drive {
    /// `C:`, `D:`…
    pub letter: String,
    pub label: String,
    pub free: u64,
    pub total: u64,
}

/// A string as the NUL-terminated UTF-16 Windows reads.
pub(crate) fn wide(text: &str) -> Vec<u16> {
    text.encode_utf16().chain(Some(0)).collect()
}

/// The PC's fixed drives with their space; removable and network drives are left out.
pub fn drives() -> Vec<Drive> {
    // SAFETY: takes nothing and returns a bit mask.
    let mask = unsafe { GetLogicalDrives() };
    (0..26)
        .filter(|bit| mask & (1 << bit) != 0)
        .filter_map(|bit| {
            let letter = format!("{}:", (b'A' + bit as u8) as char);
            let root = wide(&format!("{letter}\\"));
            // SAFETY: `root` is a NUL-terminated wide string that outlives each call below.
            if unsafe { GetDriveTypeW(root.as_ptr()) } != DRIVE_FIXED {
                return None;
            }
            let (mut free, mut total) = (0u64, 0u64);
            // SAFETY: the two out-pointers are live u64s; the caller's quota is not asked for (null).
            let ok = unsafe {
                GetDiskFreeSpaceExW(root.as_ptr(), std::ptr::null_mut(), &mut total, &mut free)
            };
            if ok == 0 {
                return None;
            }
            let mut name = [0u16; 261];
            // SAFETY: `name` holds the 261 units it is said to (MAX_PATH + 1); the other out-pointers are null.
            let named = unsafe {
                GetVolumeInformationW(
                    root.as_ptr(),
                    name.as_mut_ptr(),
                    name.len() as u32,
                    std::ptr::null_mut(),
                    std::ptr::null_mut(),
                    std::ptr::null_mut(),
                    std::ptr::null_mut(),
                    0,
                )
            };
            let length = name.iter().position(|&unit| unit == 0).unwrap_or(0);
            Some(Drive {
                label: if named != 0 {
                    String::from_utf16_lossy(&name[..length])
                } else {
                    String::new()
                },
                letter,
                free,
                total,
            })
        })
        .collect()
}

/// Whether a drive is a network one: with its server away, just looking for a folder there takes 20 seconds.
pub fn is_network(letter: char) -> bool {
    let root = wide(&format!("{letter}:\\"));
    // SAFETY: `root` is a NUL-terminated wide string that outlives the call, which asks the drive for nothing.
    unsafe { GetDriveTypeW(root.as_ptr()) == DRIVE_REMOTE }
}

/// The drive a folder is on, as `drives` names it: `D:` for `D:\Games` and for `\\?\D:\Games`.
pub fn drive_of(folder: &Path) -> Option<String> {
    match folder.components().next()? {
        Component::Prefix(prefix) => match prefix.kind() {
            Prefix::Disk(letter) | Prefix::VerbatimDisk(letter) => {
                Some(format!("{}:", letter.to_ascii_uppercase() as char))
            }
            _ => None,
        },
        _ => None,
    }
}

/// A game as the storage settings show it.
#[derive(Serialize, Clone)]
pub struct Stored {
    pub id: String,
    pub name: String,
    pub size: Option<u64>,
}

#[derive(Serialize)]
pub struct DriveUse {
    #[serde(flatten)]
    pub drive: Drive,
    pub games: Vec<Stored>,
}

/// Each drive with the games whose folder is on it, biggest first.
pub fn by_drive(drives: Vec<Drive>, games: &[(Stored, PathBuf)]) -> Vec<DriveUse> {
    drives
        .into_iter()
        .map(|drive| {
            let mut on: Vec<Stored> = games
                .iter()
                .filter(|(_, folder)| drive_of(folder).as_deref() == Some(drive.letter.as_str()))
                .map(|(game, _)| game.clone())
                .collect();
            on.sort_by_key(|game| Reverse(game.size.unwrap_or(0)));
            DriveUse { drive, games: on }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_test_runs_from_no_package() {
        assert!(!packaged());
    }

    #[test]
    fn reads_the_system_drive() {
        let system = drives().into_iter().find(|drive| drive.letter == "C:");
        assert!(system.is_some_and(|drive| drive.total > drive.free && drive.free > 0));
    }

    #[test]
    fn puts_each_game_on_its_drive_biggest_first() {
        let drive = |letter: &str| Drive {
            letter: letter.into(),
            label: String::new(),
            free: 0,
            total: 1,
        };
        let game = |id: &str, size| Stored {
            id: id.into(),
            name: id.into(),
            size,
        };
        let used = by_drive(
            vec![drive("C:"), drive("D:")],
            &[
                (game("small", Some(1)), PathBuf::from(r"d:\Games\Small")),
                (game("big", Some(9)), PathBuf::from(r"\\?\D:\Games\Big")),
                (
                    game("system", None),
                    PathBuf::from(r"C:\Program Files\Game"),
                ),
                (
                    game("shared", Some(5)),
                    PathBuf::from(r"\\server\games\Shared"),
                ),
            ],
        );
        let ids = |at: usize| -> Vec<&str> {
            used[at].games.iter().map(|game| game.id.as_str()).collect()
        };
        assert_eq!(ids(0), ["system"]);
        assert_eq!(ids(1), ["big", "small"]);
    }
}
