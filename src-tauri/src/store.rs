//! The JSON files Rustart keeps (settings, hidden games, history, a game session, the genres cache), each read and
//! rewritten in one piece.

use std::{
    fs,
    path::{Path, PathBuf},
    sync::Mutex,
};

use serde::{Serialize, de::DeserializeOwned};
use tauri::{AppHandle, Manager};

/// A file in the app's data folder.
pub fn path(app: &AppHandle, name: &str) -> Result<PathBuf, String> {
    Ok(app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?
        .join(name))
}

/// The file's content, or the default when it is missing or unreadable.
pub fn load<S: DeserializeOwned + Default>(file: &Path) -> S {
    fs::read(file)
        .ok()
        .and_then(|bytes| serde_json::from_slice(&bytes).ok())
        .unwrap_or_default()
}

/// Reads, changes and rewrites the file under one lock, so two changes never overwrite each other, through a
/// temporary file, so a crash while writing leaves the old one whole.
pub fn update<S: Serialize + DeserializeOwned + Default, T>(
    file: &Path,
    change: impl FnOnce(&mut S) -> Result<T, String>,
) -> Result<T, String> {
    static LOCK: Mutex<()> = Mutex::new(());
    let _guard = LOCK.lock().map_err(|error| error.to_string())?;
    let mut content = load(file);
    let out = change(&mut content)?;
    write(file, &content)?;
    Ok(out)
}

pub fn write<S: Serialize>(file: &Path, content: &S) -> Result<(), String> {
    let part = file.with_extension("json.part");
    fs::create_dir_all(file.parent().ok_or("No folder for this file")?)
        .map_err(|error| error.to_string())?;
    fs::write(
        &part,
        serde_json::to_vec_pretty(content).map_err(|error| error.to_string())?,
    )
    .map_err(|error| error.to_string())?;
    fs::rename(&part, file).map_err(|error| error.to_string())
}
