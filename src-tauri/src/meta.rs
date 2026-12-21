//! Each game's genres and studio, for the library's categories and, later, the yearly recap. GOG, Epic and Modrinth
//! give them on disk; Steam and the Microsoft Store are asked once on their public catalogues, then kept in
//! `meta.json` in the app's cache.

use std::{collections::HashMap, path::Path, thread};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::{art::fetch_json, games::Found, store};

#[derive(Serialize, Deserialize, Clone, Default, PartialEq, Debug)]
pub struct Meta {
    /// Genre keys shared by every store (`action`, `rpg`…), which the interface translates.
    pub genres: Vec<String>,
    pub developer: Option<String>,
}

/// Where a game's genres and studio can be asked for, when its store doesn't keep them on disk.
#[derive(Clone)]
pub enum Catalog {
    Steam(String),
    Microsoft(String),
}

/// The genre keys a store's genre name stands for. Names nobody maps stay as they are, in lower case.
pub fn genre_keys(name: &str) -> Vec<String> {
    let name = name.trim().to_lowercase();
    let keys: &[&str] = match name.as_str() {
        "action & adventure" => &["action", "adventure"],
        "action" => &["action"],
        "adventure" => &["adventure"],
        "rpg" | "role-playing (rpg)" | "role playing" | "role-playing" => &["rpg"],
        "strategy" | "real time strategy (rts)" | "turn-based strategy" => &["strategy"],
        "simulation" | "simulator" => &["simulation"],
        "sports" => &["sports"],
        "racing" | "driving/racing" => &["racing"],
        "indie" => &["indie"],
        "casual" | "family & kids" => &["casual"],
        "puzzle" | "puzzle & trivia" => &["puzzle"],
        "platform" | "platformer" => &["platformer"],
        "shooter" | "first-person shooter" => &["shooter"],
        "sandbox" => &["sandbox"],
        "horror" => &["horror"],
        "fighting" => &["fighting"],
        "massively multiplayer" | "multiplayer online battle arena" => &["multiplayer"],
        _ => return vec![name],
    };
    keys.iter().map(|key| key.to_string()).collect()
}

/// Genre names from a store, as unique keys in their first order.
pub fn genres<'a>(names: impl IntoIterator<Item = &'a str>) -> Vec<String> {
    let mut keys: Vec<String> = Vec::new();
    for key in names.into_iter().flat_map(genre_keys) {
        if !keys.contains(&key) {
            keys.push(key);
        }
    }
    keys
}

fn steam(appid: &str) -> Option<Meta> {
    let url = format!(
        "https://store.steampowered.com/api/appdetails?appids={appid}&l=english&filters=basic,genres"
    );
    let json = fetch_json(&url)?;
    let data = &json[appid]["data"];
    if json[appid]["success"] != true {
        return Some(Meta::default()); // the store has no page for it any more: nothing to ask again
    }
    Some(Meta {
        genres: genres(
            data["genres"]
                .as_array()
                .into_iter()
                .flatten()
                .filter_map(|genre| genre["description"].as_str()),
        ),
        developer: data["developers"][0].as_str().map(String::from),
    })
}

fn microsoft(id: &str) -> Option<Meta> {
    let url = format!(
        "https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds={id}&market=US&languages=en-us"
    );
    let json = fetch_json(&url)?;
    let product = &json["Products"][0];
    let categories = product["Properties"]["Categories"].as_array();
    Some(Meta {
        genres: genres(categories.into_iter().flatten().filter_map(Value::as_str)),
        developer: product["LocalizedProperties"][0]["DeveloperName"]
            .as_str()
            .map(String::from),
    })
}

/// The games' genres and studio: what their store keeps on disk, then the cache, then the catalogues, asked
/// a few at a time for the games still missing when `ask`. A catalogue that doesn't answer is asked again next time.
pub fn all(cache: &Path, games: &[Found], ask: bool) -> HashMap<String, Meta> {
    let file = cache.join("meta.json");
    let mut known: HashMap<String, Meta> = store::load(&file);
    let missing: Vec<(&String, &Catalog)> = games
        .iter()
        .filter(|game| ask && game.meta == Meta::default() && !known.contains_key(&game.id))
        .filter_map(|game| Some((&game.id, game.catalog.as_ref()?)))
        .collect();
    for chunk in missing.chunks(4) {
        let fetched: Vec<_> = thread::scope(|scope| {
            let workers: Vec<_> = chunk
                .iter()
                .map(|(id, catalog)| {
                    scope.spawn(move || {
                        let meta = match catalog {
                            Catalog::Steam(appid) => steam(appid),
                            Catalog::Microsoft(id) => microsoft(id),
                        };
                        meta.map(|meta| ((*id).clone(), meta))
                    })
                })
                .collect();
            workers
                .into_iter()
                .filter_map(|worker| worker.join().ok().flatten())
                .collect()
        });
        known.extend(fetched);
    }
    if !missing.is_empty() {
        let _ = store::write(&file, &known);
    }
    games
        .iter()
        .map(|game| {
            let meta = if game.meta == Meta::default() {
                known.get(&game.id).cloned().unwrap_or_default()
            } else {
                game.meta.clone()
            };
            (game.id.clone(), meta)
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn maps_every_store_to_shared_keys() {
        assert_eq!(
            genres(["Action", "RPG", "Indie"]),
            ["action", "rpg", "indie"]
        );
        assert_eq!(
            genres(["Role-playing (RPG)", "Shooter", "Adventure"]),
            ["rpg", "shooter", "adventure"]
        );
        assert_eq!(
            genres(["Action & adventure", "Family & kids", "Action"]),
            ["action", "adventure", "casual"]
        );
        assert_eq!(genres(["Visual Novel"]), ["visual novel"]);
    }
}
