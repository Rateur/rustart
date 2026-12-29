//! Rustart's updates, through Tauri's updater. GitHub's latest release says its version in `latest.json`, and an
//! update's installer is checked against the public key built into Rustart (tauri.conf.json) before it runs. Asked
//! once as Rustart starts, while the settings' automatic updates are on, and whenever the user asks from the settings.
//! GitHub sees the address the request comes from and Rustart's version. Installing runs the installer quietly and
//! the installer starts Rustart again; never during a game, and never from a development build. The Microsoft
//! Store's Rustart asks GitHub nothing: the Store updates it.

use std::{thread, time::Duration};

use tauri::{AppHandle, Emitter};
use tauri_plugin_updater::{Update, UpdaterExt};

use crate::{session, settings, system};

/// A GitHub that doesn't answer by then is no answer.
const TIMEOUT: Duration = Duration::from_secs(15);
/// Time for the window to say why Rustart is about to close.
const NOTICE: Duration = Duration::from_secs(2);

/// The latest release, when it is newer than this Rustart.
async fn latest(app: &AppHandle) -> Result<Option<Update>, String> {
    if system::packaged() {
        return Ok(None);
    }
    let updater = app
        .updater_builder()
        .timeout(TIMEOUT)
        .build()
        .map_err(|error| error.to_string())?;
    match updater.check().await {
        // No release published yet: nothing newer.
        Err(tauri_plugin_updater::Error::ReleaseNotFound) => Ok(None),
        checked => checked.map_err(|error| error.to_string()),
    }
}

/// Downloads the update, then says so to the window and runs its installer, which quits Rustart and starts it again.
/// Errors are codes the interface translates, or the updater's own words.
async fn install(app: &AppHandle, update: Update) -> Result<(), String> {
    if cfg!(debug_assertions) {
        return Err("dev-build".into());
    }
    let bytes = update
        .download(|_, _| {}, || {})
        .await
        .map_err(|error| error.to_string())?;
    // A game may have started during the download: quitting now would lose its session.
    if session::active() {
        return Err("already-playing".into());
    }
    let _ = app.emit("update-installing", &update.version);
    tauri::async_runtime::spawn_blocking(move || {
        thread::sleep(NOTICE);
        update.install(bytes).map_err(|error| error.to_string())
    })
    .await
    .map_err(|error| error.to_string())?
}

/// As Rustart starts: a newer version installs on its own while the settings allow it. A failure says nothing; the
/// next start asks again.
pub fn at_launch(app: &AppHandle) {
    if cfg!(debug_assertions) || !settings::load(app).auto_update {
        return;
    }
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if let Ok(Some(update)) = latest(&app).await {
            let _ = install(&app, update).await;
        }
    });
}

/// From the settings: the newer version, none when Rustart is up to date, or why GitHub couldn't say.
#[tauri::command]
pub async fn update_check(app: AppHandle) -> Result<Option<String>, String> {
    Ok(latest(&app).await?.map(|update| update.version))
}

/// From the settings, once a newer version was found.
#[tauri::command]
pub async fn update_install(app: AppHandle) -> Result<(), String> {
    let update = latest(&app).await?.ok_or("up-to-date")?;
    install(&app, update).await
}
