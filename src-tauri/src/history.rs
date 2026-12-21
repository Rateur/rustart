//! Every game session Rustart followed, kept on this PC only, in `history.json`: the playtime it adds to each
//! game and, one day, a yearly recap of what you played.

use std::{
    collections::HashMap,
    path::PathBuf,
    time::{SystemTime, UNIX_EPOCH},
};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::store;

#[derive(Serialize, Deserialize, Clone)]
pub struct Played {
    /// The game's id, such as `steam-629820`.
    pub game: String,
    /// When it started, in seconds since 1970: kept for the yearly recap (issue #14), read by nothing yet.
    pub start: u64,
    pub minutes: u64,
}

fn file(app: &AppHandle) -> Option<PathBuf> {
    Some(app.path().app_data_dir().ok()?.join("history.json"))
}

pub fn add(app: &AppHandle, game: &str, minutes: u64) {
    let Some(file) = file(app) else { return };
    let now = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |since| since.as_secs());
    let played = Played {
        game: game.to_string(),
        start: now.saturating_sub(minutes * 60),
        minutes,
    };
    let _ = store::update(&file, |list: &mut Vec<Played>| {
        list.push(played);
        Ok(())
    });
}

/// Minutes played per game, as Rustart counted them.
pub fn minutes(app: &AppHandle) -> HashMap<String, u64> {
    let list: Vec<Played> = file(app).map(|file| store::load(&file)).unwrap_or_default();
    let mut totals = HashMap::new();
    for played in list {
        *totals.entry(played.game).or_insert(0) += played.minutes;
    }
    totals
}
