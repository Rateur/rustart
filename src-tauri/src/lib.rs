mod art;
mod games;
mod hidden;
mod history;
mod launchers;
mod meta;
mod session;
mod settings;
mod store;
mod system;
mod updates;

use std::{
    collections::{BTreeSet, HashMap},
    fs,
    path::PathBuf,
    sync::{LazyLock, Mutex},
    thread,
};

use serde::{Deserialize, Serialize};
use tauri::{
    AppHandle, Manager, RunEvent,
    http::{Response, header},
};

use games::Found;

/// The games of the last read: Play and the images only serve those.
static GAMES: LazyLock<Mutex<HashMap<String, Found>>> = LazyLock::new(Default::default);
/// The same, ready for the interface: hidden ones only leave with the password.
static LIST: Mutex<Vec<Game>> = Mutex::new(Vec::new());

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct Game {
    id: String,
    name: String,
    store: &'static str,
    installed: bool,
    last_played: i64,
    favorite: bool,
    /// Minutes played: what the store counted, plus what Rustart did.
    playtime: u64,
    genres: Vec<String>,
    developer: Option<String>,
    size: Option<u64>,
    has_folder: bool,
    #[serde(flatten)]
    palette: art::Palette,
}

fn hidden_file(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app
        .path()
        .app_data_dir()
        .map_err(|error| error.to_string())?
        .join("hidden.json"))
}

/// The ids of the hidden games.
fn hidden_ids(app: &AppHandle) -> BTreeSet<String> {
    hidden_file(app)
        .map(|file| hidden::load(&file).games)
        .unwrap_or_default()
}

fn cache(app: &AppHandle) -> Option<PathBuf> {
    let dir = app.path().app_cache_dir().ok()?.join("art");
    fs::create_dir_all(&dir).ok()?;
    Some(dir)
}

#[tauri::command(async)]
fn games(app: AppHandle) -> Vec<Game> {
    let found = games::all();
    let cache = cache(&app);
    // Colours come from the local image when there is one: nothing to download to show the list.
    let palettes: Vec<_> = thread::scope(|scope| {
        let workers: Vec<_> = found
            .iter()
            .map(|game| {
                let cache = cache.as_deref();
                scope.spawn(move || {
                    let file =
                        game.hero.local.clone().or_else(|| {
                            art::file(cache?, &format!("{}-hero", game.id), &game.hero)
                        })?;
                    // Read from a 64 px copy kept in the cache: the full art is decoded once, not at each read.
                    let small = match cache {
                        Some(cache) => art::sized(cache, file, 64),
                        None => file,
                    };
                    art::palette_of(&small)
                })
            })
            .collect();
        workers
            .into_iter()
            .map(|worker| worker.join().ok().flatten().unwrap_or_default())
            .collect()
    });
    let settings = settings::load(&app);
    let played = history::minutes(&app);
    // Only what's on disk or already cached: the catalogues are asked by `meta`, after the library shows.
    let metas = cache
        .as_deref()
        .map(|cache| meta::all(cache, &found, false))
        .unwrap_or_default();
    let list: Vec<Game> = found
        .iter()
        .zip(palettes)
        .map(|(game, palette)| {
            let meta = metas.get(&game.id).cloned().unwrap_or_default();
            Game {
                id: game.id.clone(),
                name: game.name.clone(),
                store: game.store,
                installed: game.installed,
                last_played: game.last_played,
                favorite: settings.favorites.contains(&game.id),
                playtime: game.playtime + played.get(&game.id).copied().unwrap_or(0),
                genres: meta.genres,
                developer: meta.developer,
                size: game.size,
                has_folder: game.folder.as_ref().is_some_and(|folder| folder.is_dir()),
                palette,
            }
        })
        .collect();
    *GAMES.lock().unwrap() = found
        .into_iter()
        .map(|game| (game.id.clone(), game))
        .collect();
    *LIST.lock().unwrap() = list.clone();
    let hidden = hidden_ids(&app);
    list.into_iter()
        .filter(|game| !hidden.contains(&game.id))
        .collect()
}

#[tauri::command(async)]
fn has_password(app: AppHandle) -> bool {
    hidden_file(&app).is_ok_and(|file| hidden::load(&file).has_password())
}

/// The hidden games, against the password. The first one given becomes the password.
#[tauri::command(async)]
fn unlock(app: AppHandle, password: String) -> Result<Vec<Game>, String> {
    let ids = hidden::update(&hidden_file(&app)?, |hidden| {
        hidden.check(&password).map(|_| hidden.games.clone())
    })?;
    Ok(LIST
        .lock()
        .unwrap()
        .iter()
        .filter(|game| ids.contains(&game.id))
        .cloned()
        .collect())
}

#[tauri::command(async)]
fn set_hidden(app: AppHandle, id: String, hidden: bool) -> Result<(), String> {
    hidden::update(&hidden_file(&app)?, |list| {
        if hidden {
            list.games.insert(id)
        } else {
            list.games.remove(&id)
        };
        Ok(())
    })
}

/// Closes the programs chosen in the settings, then launches the game through its store and follows it.
#[tauri::command(async)]
fn play(app: AppHandle, id: String) -> Result<session::Closing, String> {
    let game = GAMES
        .lock()
        .unwrap()
        .get(&id)
        .cloned()
        .ok_or("unknown-game")?;
    session::start(&app, game, &settings::load(&app).close)
}

#[tauri::command(async)]
fn quit_game() {
    session::quit_game();
}

/// How the last game session ended, once: the window that comes back after a game says so.
#[tauri::command]
fn last_session() -> Option<session::Ended> {
    session::take_ended()
}

/// The programs running now, biggest first, and whether each is closed during games.
#[tauri::command(async)]
fn programs(app: AppHandle) -> Vec<session::Program> {
    session::programs(&settings::load(&app).close)
}

/// Genres and studios, asking the stores' catalogues for those not on disk yet.
#[tauri::command(async)]
fn meta(app: AppHandle) -> HashMap<String, meta::Meta> {
    let found: Vec<Found> = GAMES.lock().unwrap().values().cloned().collect();
    cache(&app)
        .map(|cache| meta::all(&cache, &found, true))
        .unwrap_or_default()
}

#[tauri::command(async)]
fn set_favorite(app: AppHandle, id: String, favorite: bool) -> Result<(), String> {
    settings::update(&app, |settings| {
        if favorite {
            settings.favorites.insert(id);
        } else {
            settings.favorites.remove(&id);
        }
    })
}

#[tauri::command(async)]
fn open_folder(id: String) -> Result<(), String> {
    let folder = GAMES
        .lock()
        .unwrap()
        .get(&id)
        .and_then(|game| game.folder.clone())
        .ok_or("unknown-game")?;
    games::open(&folder.to_string_lossy())
}

#[tauri::command(async)]
fn launchers() -> Vec<launchers::Launcher> {
    launchers::installed()
}

#[tauri::command(async)]
fn open_launcher(id: String) -> Result<(), String> {
    games::open(&launchers::link(&id).ok_or("unknown-launcher")?)
}

#[tauri::command(async)]
fn change_password(app: AppHandle, current: String, next: String) -> Result<(), String> {
    hidden::update(&hidden_file(&app)?, |hidden| hidden.change(&current, &next))
}

#[tauri::command(async)]
fn set_language(app: AppHandle, language: Option<String>) -> Result<(), String> {
    settings::update(&app, |settings| settings.language = language)
}

#[tauri::command(async)]
fn set_glass(app: AppHandle, glass: bool) -> Result<(), String> {
    settings::update(&app, |settings| settings.glass = glass)
}

#[tauri::command(async)]
fn set_auto_update(app: AppHandle, on: bool) -> Result<(), String> {
    settings::update(&app, |settings| settings.auto_update = on)
}

#[tauri::command(async)]
fn autostart(app: AppHandle) -> bool {
    system::autostart(&app.config().identifier)
}

#[tauri::command(async)]
fn set_autostart(app: AppHandle, on: bool) -> Result<(), String> {
    system::set_autostart(&app.config().identifier, on)
}

/// The fixed drives with their space and the games on each, biggest first; hidden games stay out of it.
#[tauri::command(async)]
fn storage(app: AppHandle) -> Vec<system::DriveUse> {
    let hidden = hidden_ids(&app);
    let games: Vec<(system::Stored, PathBuf)> = GAMES
        .lock()
        .unwrap()
        .values()
        .filter(|game| !hidden.contains(&game.id))
        .filter_map(|game| {
            let stored = system::Stored {
                id: game.id.clone(),
                name: game.name.clone(),
                size: game.size,
            };
            Some((stored, game.folder.clone()?))
        })
        .collect();
    system::by_drive(system::drives(), &games)
}

#[tauri::command(async)]
fn quit(app: AppHandle) {
    app.exit(0);
}

/// Rustart's own pages.
#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum Link {
    Site,
    Code,
    Releases,
}

#[tauri::command(async)]
fn open_link(which: Link) -> Result<(), String> {
    games::open(match which {
        Link::Site => "https://rustart.rateur.fr",
        Link::Code => "https://github.com/Rateur/rustart",
        Link::Releases => "https://github.com/Rateur/rustart/releases",
    })
}

#[tauri::command(async)]
fn settings(app: AppHandle) -> settings::Settings {
    settings::load(&app)
}

#[tauri::command(async)]
fn set_close(app: AppHandle, path: String, close: bool) -> Result<(), String> {
    settings::update(&app, |settings| {
        let path = path.to_lowercase();
        if close {
            settings.close.insert(path);
        } else {
            settings.close.remove(&path);
        }
    })
}

/// `art://<id>/hero` (fullscreen), `art://<id>/thumb` (the same as a thumbnail) or `art://<id>/card` (cover).
fn image(app: &AppHandle, path: &str) -> Option<(Vec<u8>, &'static str)> {
    let path = percent_encoding::percent_decode_str(path.trim_start_matches('/'))
        .decode_utf8()
        .ok()?;
    let (id, kind) = path.rsplit_once('/')?;
    // `art://launcher-steam/icon`: a store's icon, drawn once by Windows and kept.
    if let Some(launcher) = id.strip_prefix("launcher-") {
        let file = cache(app)?.join(format!("{id}.png"));
        let bytes = match fs::read(&file) {
            Ok(bytes) => bytes,
            Err(_) => {
                let png = launchers::icon(launcher)?;
                let _ = fs::write(&file, &png);
                png
            }
        };
        return Some((bytes, "image/png"));
    }
    // Widths served: twice the largest size shown, to stay sharp on a 200 % screen.
    let (source, width) = match kind {
        "hero" => ("hero", None),
        "thumb" => ("hero", Some(1280)),
        "card" => ("card", Some(600)),
        _ => return None,
    };
    let art = GAMES.lock().ok()?.get(id).map(|game| {
        if source == "hero" {
            game.hero.clone()
        } else {
            game.card.clone()
        }
    })?;
    let cache = cache(app)?;
    let file = art::file(&cache, &format!("{id}-{source}"), &art)?;
    let file = match width {
        Some(width) => art::sized(&cache, file, width),
        None => file,
    };
    let bytes = fs::read(file).ok()?;
    let mime = image::guess_format(&bytes).ok()?.to_mime_type();
    Some((bytes, mime))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_updater::Builder::new().build())
        .register_asynchronous_uri_scheme_protocol("art", |ctx, request, responder| {
            let (app, path) = (ctx.app_handle().clone(), request.uri().path().to_string());
            thread::spawn(move || {
                let response = match image(&app, &path) {
                    // The glass reads the image's pixels: it comes from another origin, so it needs the CORS header.
                    Some((bytes, mime)) => Response::builder()
                        .header(header::CONTENT_TYPE, mime)
                        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, "*")
                        .body(bytes),
                    None => Response::builder().status(404).body(Vec::new()),
                };
                responder.respond(response.unwrap());
            });
        })
        .invoke_handler(tauri::generate_handler![
            games,
            play,
            has_password,
            unlock,
            set_hidden,
            quit_game,
            last_session,
            programs,
            settings,
            set_close,
            meta,
            set_favorite,
            open_folder,
            launchers,
            open_launcher,
            change_password,
            set_language,
            set_glass,
            set_auto_update,
            autostart,
            set_autostart,
            storage,
            quit,
            open_link,
            updates::update_check,
            updates::update_install
        ])
        .setup(|app| {
            session::recover(app.handle());
            updates::at_launch(app.handle());
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|_, event| {
            // During a game the window closes to free its memory: Rustart keeps running in the tray.
            if let RunEvent::ExitRequested {
                code: None, api, ..
            } = event
                && session::active()
            {
                api.prevent_exit();
            }
        });
}

#[cfg(test)]
mod tests {
    /// On a real PC: `cargo test -- --ignored --nocapture` lists each game with the size of its images.
    #[test]
    #[ignore]
    fn every_game_has_its_images() {
        let cache = std::env::temp_dir().join("rustart").join("art-test");
        std::fs::create_dir_all(&cache).unwrap();
        let games = crate::games::all();
        assert!(!games.is_empty());
        for game in &games {
            let size = |kind: &str, art| {
                let file = crate::art::file(&cache, &format!("{}-{kind}", game.id), art)
                    .unwrap_or_else(|| panic!("{} : pas de {kind}", game.name));
                let (width, height) = image::image_dimensions(&file)
                    .or_else(|_| {
                        image::ImageReader::open(&file)?
                            .with_guessed_format()?
                            .into_dimensions()
                    })
                    .unwrap();
                format!("{width}×{height} {}", file.display())
            };
            println!(
                "{:<9} {:<45} grand visuel {:>10}  jaquette {:>9}  {} {}",
                game.store,
                game.name,
                size("hero", &game.hero),
                size("card", &game.card),
                game.launch.0,
                game.launch.1
            );
        }
    }
}
