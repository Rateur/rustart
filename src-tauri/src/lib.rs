mod art;
mod games;
mod hidden;
mod session;
mod settings;
mod store;

use std::{
    collections::HashMap,
    fs,
    path::PathBuf,
    sync::{LazyLock, Mutex},
    thread,
};

use serde::Serialize;
use tauri::{
    AppHandle, Manager, RunEvent,
    http::{Response, header},
};

use games::Found;

/// Les jeux de la dernière lecture : le bouton Jouer et les images ne servent que ceux-là.
static GAMES: LazyLock<Mutex<HashMap<String, Found>>> = LazyLock::new(Default::default);
/// Les mêmes, prêts pour l'interface : les masqués n'en sortent qu'avec le mot de passe.
static LIST: Mutex<Vec<Game>> = Mutex::new(Vec::new());

#[derive(Serialize, Clone)]
#[serde(rename_all = "camelCase")]
struct Game {
    id: String,
    name: String,
    store: &'static str,
    installed: bool,
    last_played: i64,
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

fn cache(app: &AppHandle) -> Option<PathBuf> {
    let dir = app.path().app_cache_dir().ok()?.join("art");
    fs::create_dir_all(&dir).ok()?;
    Some(dir)
}

#[tauri::command(async)]
fn games(app: AppHandle) -> Vec<Game> {
    let found = games::all();
    let cache = cache(&app);
    // Les couleurs viennent de l'image locale quand il y en a une : rien à télécharger pour afficher la liste.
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
                    art::palette_of(&file)
                })
            })
            .collect();
        workers
            .into_iter()
            .map(|worker| worker.join().ok().flatten().unwrap_or_default())
            .collect()
    });
    let list: Vec<Game> = found
        .iter()
        .zip(palettes)
        .map(|(game, palette)| Game {
            id: game.id.clone(),
            name: game.name.clone(),
            store: game.store,
            installed: game.installed,
            last_played: game.last_played,
            palette,
        })
        .collect();
    *GAMES.lock().unwrap() = found
        .into_iter()
        .map(|game| (game.id.clone(), game))
        .collect();
    *LIST.lock().unwrap() = list.clone();
    let hidden = hidden_file(&app)
        .map(|file| hidden::load(&file).games)
        .unwrap_or_default();
    list.into_iter()
        .filter(|game| !hidden.contains(&game.id))
        .collect()
}

#[tauri::command]
fn has_password(app: AppHandle) -> bool {
    hidden_file(&app).is_ok_and(|file| hidden::load(&file).has_password())
}

/// Les jeux masqués, contre le mot de passe. Le premier donné devient le mot de passe.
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

#[tauri::command]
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
        .ok_or("Unknown game")?;
    session::start(&app, game, &settings::load(&app).close)
}

#[tauri::command]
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

#[tauri::command]
fn set_close(app: AppHandle, path: String, close: bool) -> Result<(), String> {
    settings::update(&app, |settings| {
        let path = path.to_lowercase();
        if close {
            settings.close.insert(path);
        } else {
            settings.close.remove(&path);
        }
    })
    .map(drop)
}

/// `art://<id>/hero` (plein écran), `art://<id>/thumb` (le même en vignette) ou `art://<id>/card` (jaquette).
fn image(app: &AppHandle, path: &str) -> Option<(Vec<u8>, &'static str)> {
    let path = percent_encoding::percent_decode_str(path.trim_start_matches('/'))
        .decode_utf8()
        .ok()?;
    let (id, kind) = path.rsplit_once('/')?;
    // Largeurs servies : deux fois la taille affichée la plus grande, pour rester net sur un écran à 200 %.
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
        .register_asynchronous_uri_scheme_protocol("art", |ctx, request, responder| {
            let (app, path) = (ctx.app_handle().clone(), request.uri().path().to_string());
            thread::spawn(move || {
                let response = match image(&app, &path) {
                    // Le verre relit les pixels de l'image : elle vient d'une autre origine, il lui faut l'en-tête CORS.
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
            set_close
        ])
        .setup(|app| {
            session::recover(app.handle());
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
    /// Sur un vrai PC : `cargo test -- --ignored --nocapture` liste chaque jeu avec la taille de ses images.
    #[test]
    #[ignore]
    fn every_game_has_its_images() {
        let cache = std::env::temp_dir().join("launcher-jeux").join("art-test");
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
