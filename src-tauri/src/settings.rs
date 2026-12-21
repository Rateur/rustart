//! The user's choices, in `settings.json` beside the app's data. It never holds anything read from the PC.

use std::{collections::BTreeSet, path::PathBuf};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::store;

#[derive(Serialize, Deserialize, Clone)]
#[serde(default, rename_all = "camelCase")]
pub struct Settings {
    /// The programs to close while a game runs, by their path in lower case.
    pub close: BTreeSet<String>,
    /// `fr` or `en`; none follows Windows' display language.
    pub language: Option<String>,
    /// Game ids pinned first on the home screen.
    pub favorites: BTreeSet<String>,
    /// The liquid glass, or plain frosted panels that use less memory.
    pub glass: bool,
    /// Install new versions on their own.
    pub auto_update: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Settings {
            close: BTreeSet::new(),
            language: None,
            favorites: BTreeSet::new(),
            glass: true,
            auto_update: true,
        }
    }
}

impl Settings {
    /// The language in use: the one chosen, else Windows' display language when it's French, else English.
    pub fn french(&self) -> bool {
        match self.language.as_deref() {
            Some(language) => language == "fr",
            // LANG_FRENCH is 0x0C in the low ten bits of a language id.
            None => {
                let language =
                    unsafe { windows_sys::Win32::Globalization::GetUserDefaultUILanguage() };
                language & 0x3ff == 0x0c
            }
        }
    }
}

fn file(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?
        .join("settings.json"))
}

pub fn load(app: &AppHandle) -> Settings {
    file(app).map(|file| store::load(&file)).unwrap_or_default()
}

pub fn update(app: &AppHandle, change: impl FnOnce(&mut Settings)) -> Result<(), String> {
    store::update(&file(app)?, |settings: &mut Settings| {
        change(settings);
        Ok(())
    })
}
