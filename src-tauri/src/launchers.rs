//! The stores installed on this PC, for the Launchers tab: Rustart opens them, you install a game there, and it
//! shows up in the library on its own. A store counts as installed when Windows knows its link (`steam://`…).

use serde::Serialize;
use winreg::{RegKey, enums::HKEY_CLASSES_ROOT};

/// Id, name, the link Windows opens it with, and what to open.
const STORES: [(&str, &str, &str, &str); 10] = [
    ("steam", "Steam", "steam", "steam://open/main"),
    (
        "epic",
        "Epic Games",
        "com.epicgames.launcher",
        "com.epicgames.launcher://store",
    ),
    ("gog", "GOG Galaxy", "goggalaxy", "goggalaxy://"),
    ("xbox", "Xbox", "xbox", "xbox://"),
    (
        "store",
        "Microsoft Store",
        "ms-windows-store",
        "ms-windows-store://home",
    ),
    ("ea", "EA app", "origin2", "origin2://"),
    ("ubisoft", "Ubisoft Connect", "uplay", "uplay://"),
    ("battlenet", "Battle.net", "battlenet", "battlenet://"),
    ("rockstar", "Rockstar Games", "rockstar", "rockstar://"),
    ("modrinth", "Modrinth", "modrinth", "modrinth://"),
];

#[derive(Serialize)]
pub struct Launcher {
    pub id: &'static str,
    pub name: &'static str,
}

pub fn installed() -> Vec<Launcher> {
    let classes = RegKey::predef(HKEY_CLASSES_ROOT);
    STORES
        .iter()
        .filter(|(_, _, scheme, _)| classes.open_subkey(scheme).is_ok())
        .map(|&(id, name, ..)| Launcher { id, name })
        .collect()
}

/// The link that opens this store, if it's one Rustart knows.
pub fn link(id: &str) -> Option<&'static str> {
    STORES
        .iter()
        .find(|(store, ..)| *store == id)
        .map(|(.., link)| *link)
}
