//! Les jeux installés, launcher par launcher. Chaque lecteur rend `None` si son launcher est absent.

use std::{
    env, fs,
    path::{Path, PathBuf},
};

use base64::prelude::*;
use percent_encoding::{AsciiSet, CONTROLS, utf8_percent_encode};
use rusqlite::{Connection, OpenFlags};
use serde_json::Value;
use winreg::{RegKey, enums::*};

/// Une image : la version la plus nette à télécharger, puis la copie locale du launcher.
#[derive(Clone)]
pub struct Art {
    pub local: Option<PathBuf>,
    pub remote: Remote,
}

#[derive(Clone)]
pub enum Remote {
    /// Adresses essayées dans l'ordre.
    Urls(Vec<String>),
    /// Identifiant Microsoft Store : l'adresse se demande au catalogue, seulement si l'image manque.
    Store { id: String, hero: bool },
}

#[derive(Clone)]
pub struct Found {
    pub id: String,
    pub name: String,
    pub store: &'static str,
    pub installed: bool,
    pub last_played: i64,
    pub hero: Art,
    pub card: Art,
    /// Programme et arguments bruts : toujours le launcher, jamais l'exécutable du jeu.
    pub launch: (String, String),
    /// Le dossier d'où tournent les processus du jeu, pour savoir quand il est ouvert ou fermé.
    pub folder: Option<PathBuf>,
}

/// Installés par un launcher, mais pas des jeux.
const NOT_GAMES: [&str; 3] = [
    "steam-228980",                 // Steamworks Common Redistributables
    "steam-431960",                 // Wallpaper Engine
    "xbox-Microsoft.4297127D64EC6", // Minecraft Launcher
];

const STEAM_CDN: &str = "https://shared.steamstatic.com/store_item_assets/steam/apps";
const MINECRAFT_JAVA: &str = "9PJ8266BHFWN";
/// Le Store n'a pas de grand visuel pour Java Edition, seulement des captures légendées : on prend celui du Minecraft Launcher, qui le lance.
const MINECRAFT_LAUNCHER: &str = "9PGW18NPBZV5";

pub fn all() -> Vec<Found> {
    let mut games: Vec<Found> = [steam(), epic(), gog(), xbox(), modrinth()]
        .into_iter()
        .flatten()
        .flatten()
        .filter(|game| !NOT_GAMES.contains(&game.id.as_str()))
        .collect();
    games.sort_by(|a, b| {
        b.last_played
            .cmp(&a.last_played)
            .then_with(|| a.name.cmp(&b.name))
    });
    games
}

fn steam() -> Option<Vec<Found>> {
    let root = PathBuf::from(registry(
        HKEY_CURRENT_USER,
        r"Software\Valve\Steam",
        "SteamPath",
    )?);
    let cache = root.join(r"appcache\librarycache");
    let folders = fs::read_to_string(root.join(r"steamapps\libraryfolders.vdf")).ok()?;
    let manifests = values(&folders, "path")
        .flat_map(|library| {
            fs::read_dir(Path::new(&library).join("steamapps"))
                .into_iter()
                .flatten()
                .flatten()
        })
        .map(|entry| entry.path())
        .filter(|path| {
            path.file_name()
                .and_then(|name| name.to_str())
                .is_some_and(|name| name.starts_with("appmanifest_") && name.ends_with(".acf"))
        });
    Some(
        manifests
            .filter_map(|path| steam_game(&fs::read_to_string(&path).ok()?, &cache, path.parent()?))
            .collect(),
    )
}

fn steam_game(acf: &str, cache: &Path, steamapps: &Path) -> Option<Found> {
    let field = |key| values(acf, key).next();
    let appid = field("appid")?;
    let dir = cache.join(&appid);
    // Le cache range parfois l'image dans un sous-dossier nommé comme sur le CDN : la version double s'y trouve aussi.
    let art = |names: &[&str]| {
        let local = find(&dir, names);
        let urls = match &local {
            Some(file) => vec![format!(
                "{STEAM_CDN}/{appid}/{}",
                file.strip_prefix(&dir)
                    .ok()?
                    .to_string_lossy()
                    .replace('\\', "/")
                    .replace(".jpg", "_2x.jpg")
            )],
            None => names
                .iter()
                .flat_map(|name| [name.replace(".jpg", "_2x.jpg"), name.to_string()])
                .map(|name| format!("{STEAM_CDN}/{appid}/{name}"))
                .collect(),
        };
        Some(Art {
            local,
            remote: Remote::Urls(urls),
        })
    };
    Some(Found {
        id: format!("steam-{appid}"),
        name: field("name")?,
        store: "Steam",
        installed: field("StateFlags")?.parse::<u32>().ok()? & 4 != 0,
        last_played: field("LastPlayed")
            .and_then(|time| time.parse().ok())
            .unwrap_or(0),
        hero: art(&["library_hero.jpg"])?,
        card: art(&["library_600x900.jpg", "library_capsule.jpg"])?,
        launch: explorer(format!("steam://rungameid/{appid}")),
        folder: field("installdir").map(|dir| steamapps.join("common").join(dir)),
    })
}

fn epic() -> Option<Vec<Found>> {
    let data = Path::new(&env::var("ProgramData").ok()?).join(r"Epic\EpicGamesLauncher\Data");
    let catalog = BASE64_STANDARD
        .decode(
            fs::read(data.join(r"Catalog\catcache.bin"))
                .ok()?
                .trim_ascii(),
        )
        .ok()?;
    let catalog: Vec<Value> = serde_json::from_slice(&catalog).ok()?;
    let manifests = fs::read_dir(data.join("Manifests"))
        .ok()?
        .flatten()
        .map(|entry| entry.path());
    let games = manifests.filter(|path| path.extension().is_some_and(|ext| ext == "item")).filter_map(|path| {
        let item: Value = serde_json::from_slice(&fs::read(path).ok()?).ok()?;
        let (namespace, catalog_id, app) = (item["CatalogNamespace"].as_str()?, item["CatalogItemId"].as_str()?, item["AppName"].as_str()?);
        let main = item["MainGameAppName"].as_str().unwrap_or("");
        if !item["AppCategories"].as_array()?.iter().any(|category| category == "games") || !(main.is_empty() || main == app) {
            return None;
        }
        let images = catalog.iter().find(|entry| entry["id"] == catalog_id).and_then(|entry| entry["keyImages"].as_array());
        let art = |kind: &str| Art {
            local: None,
            remote: Remote::Urls(
                images.into_iter().flatten().filter(|image| image["type"] == kind).filter_map(|image| Some(image["url"].as_str()?.to_string())).collect(),
            ),
        };
        Some(Found {
            id: format!("epic-{app}"),
            name: item["DisplayName"].as_str()?.to_string(),
            store: "Epic",
            installed: item["bIsIncompleteInstall"] != true,
            last_played: 0,
            hero: art("DieselGameBox"),
            card: art("DieselGameBoxTall"),
            // L'adresse qu'Epic écrit lui-même dans ses raccourcis.
            launch: explorer(format!("com.epicgames.launcher://apps/{namespace}%3A{catalog_id}%3A{app}?action=launch&silent=true")),
            folder: item["InstallLocation"].as_str().map(PathBuf::from),
        })
    });
    Some(games.collect())
}

fn gog() -> Option<Vec<Found>> {
    let galaxy = Path::new(&env::var("ProgramData").ok()?).join(r"GOG.com\Galaxy");
    let client = Path::new(&registry(
        HKEY_LOCAL_MACHINE,
        r"SOFTWARE\WOW6432Node\GOG.com\GalaxyClient\paths",
        "client",
    )?)
    .join("GalaxyClient.exe");
    let db = sqlite_copy(&galaxy.join(r"storage\galaxy-2.0.db"))?;
    let piece = |kind: &str| {
        format!(
            "(SELECT value FROM GamePieces p JOIN GamePieceTypes t ON t.id = p.gamePieceTypeId \
             WHERE p.releaseKey = 'gog_' || b.productId AND t.type = '{kind}' LIMIT 1)"
        )
    };
    let sql = format!(
        "SELECT b.productId, b.installationPath, {}, {}, \
         (SELECT MAX(CAST(strftime('%s', lastPlayedDate) AS INTEGER)) FROM LastPlayedDates WHERE gameReleaseKey = 'gog_' || b.productId) \
         FROM InstalledBaseProducts b",
        piece("title"),
        piece("originalImages")
    );
    let mut query = db.prepare(&sql).ok()?;
    let rows = query
        .query_map([], |row| {
            Ok((
                row.get::<_, i64>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, Option<String>>(2)?,
                row.get::<_, Option<String>>(3)?,
                row.get::<_, Option<i64>>(4)?,
            ))
        })
        .ok()?;
    let games = rows
        .flatten()
        .filter_map(|(id, path, title, images, last)| {
            let title: Value = serde_json::from_str(&title?).ok()?;
            let images: Value =
                serde_json::from_str(&images.unwrap_or_default()).unwrap_or_default();
            let art = |key: &str, sharp: bool| {
                let url = images[key].as_str().unwrap_or_default();
                let file = url
                    .rsplit('/')
                    .next()
                    .unwrap_or_default()
                    .split('?')
                    .next()
                    .unwrap_or_default();
                let local = fs::read_dir(galaxy.join("webcache"))
                    .into_iter()
                    .flatten()
                    .flatten()
                    .map(|user| user.path().join("gog").join(id.to_string()).join(file))
                    .find(|path| path.is_file());
                // Sans formateur dans l'adresse, GOG sert l'original. Il n'est plus grand que pour le grand visuel.
                let original = format!(
                    "https://images.gog.com/{}.jpg",
                    file.split('_').next().unwrap_or_default()
                );
                let urls = match (sharp, &local) {
                    (true, _) => vec![original, url.to_string()],
                    (false, None) if !url.is_empty() => vec![url.to_string()],
                    _ => vec![],
                };
                Art {
                    local,
                    remote: Remote::Urls(urls),
                }
            };
            Some(Found {
                id: format!("gog-{id}"),
                name: title["title"].as_str()?.to_string(),
                store: "GOG",
                installed: true,
                last_played: last.unwrap_or(0),
                hero: art("background", true),
                card: art("verticalCover", false),
                launch: (
                    client.to_string_lossy().into_owned(),
                    format!("/command=runGame /gameId={id} /path=\"{path}\""),
                ),
                folder: Some(PathBuf::from(&path)),
            })
        });
    Some(games.collect())
}

fn xbox() -> Option<Vec<Found>> {
    let families: Vec<String> =
        fs::read_dir(Path::new(&env::var("LOCALAPPDATA").ok()?).join("Packages"))
            .ok()?
            .flatten()
            .filter_map(|entry| entry.file_name().into_string().ok())
            .collect();
    let folders = ('C'..='Z').flat_map(|drive| {
        fs::read_dir(format!(r"{drive}:\XboxGames"))
            .into_iter()
            .flatten()
            .flatten()
    });
    let games = folders.filter_map(|folder| {
        let content = folder.path().join("Content");
        let config = fs::read_to_string(content.join("MicrosoftGame.config")).ok()?;
        let manifest = fs::read_to_string(content.join("appxmanifest.xml")).ok()?;
        let name = attribute(&config, "<Identity", "Name")?;
        // Le dossier de données du paquet porte le nom de famille complet : <nom>_<éditeur sur 13 caractères>.
        let family = families.iter().find(|family| {
            family
                .strip_prefix(name)
                .and_then(|rest| rest.strip_prefix('_'))
                .is_some_and(|publisher| publisher.len() == 13)
        })?;
        let store_id = config
            .split_once("<StoreId>")?
            .1
            .split_once("</StoreId>")?
            .0
            .trim();
        let art = |hero| {
            let id = if hero && store_id == MINECRAFT_JAVA {
                MINECRAFT_LAUNCHER
            } else {
                store_id
            };
            Art {
                local: None,
                remote: Remote::Store {
                    id: id.to_string(),
                    hero,
                },
            }
        };
        Some(Found {
            id: format!("xbox-{name}"),
            name: attribute(&config, "<ShellVisuals", "DefaultDisplayName")?.to_string(),
            store: "Xbox",
            installed: true,
            last_played: 0,
            hero: art(true),
            card: art(false),
            launch: explorer(format!(
                r"shell:AppsFolder\{family}!{}",
                attribute(&manifest, "<Application ", "Id")?
            )),
            folder: Some(folder.path()),
        })
    });
    Some(games.collect())
}

fn modrinth() -> Option<Vec<Found>> {
    // Seulement la table des profils : la base contient aussi les comptes, à ne pas lire.
    let db = sqlite_copy(&Path::new(&env::var("APPDATA").ok()?).join(r"ModrinthApp\app.db"))?;
    let mut query = db.prepare("SELECT id, name, icon_path, last_played FROM instances WHERE install_stage = 'installed'").ok()?;
    let rows = query
        .query_map([], |row| {
            Ok((
                row.get::<_, String>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, Option<String>>(2)?,
                row.get::<_, Option<i64>>(3)?,
            ))
        })
        .ok()?;
    // Comme les raccourcis que crée Modrinth : l'identifiant est un segment d'adresse.
    const SEGMENT: &AsciiSet = &CONTROLS
        .add(b' ')
        .add(b'"')
        .add(b'#')
        .add(b'<')
        .add(b'>')
        .add(b'?')
        .add(b'`')
        .add(b'{')
        .add(b'}')
        .add(b'/')
        .add(b'%');
    let games = rows.flatten().map(|(id, name, icon, last)| {
        let java = |hero| Art {
            local: None,
            remote: Remote::Store {
                id: if hero {
                    MINECRAFT_LAUNCHER
                } else {
                    MINECRAFT_JAVA
                }
                .to_string(),
                hero,
            },
        };
        Found {
            id: format!("modrinth-{id}"),
            name,
            store: "Modrinth",
            installed: true,
            last_played: last.unwrap_or(0),
            // Un profil Modrinth est un Minecraft: Java Edition : son grand visuel, et l'icône du profil en jaquette.
            hero: java(true),
            card: match icon.map(PathBuf::from).filter(|icon| icon.is_file()) {
                Some(icon) => Art {
                    local: Some(icon),
                    remote: Remote::Urls(vec![]),
                },
                None => java(false),
            },
            launch: explorer(format!(
                "modrinth://launch/instance/{}",
                utf8_percent_encode(&id, SEGMENT)
            )),
            // Minecraft runs in Java, from the Java of the profile: followed by the Java processes it starts.
            folder: None,
        }
    });
    Some(games.collect())
}

/// L'Explorateur ouvre les adresses `steam://`, `shell:AppsFolder\…` comme un double-clic, sans console.
fn explorer(target: String) -> (String, String) {
    ("explorer.exe".into(), target)
}

fn registry(root: winreg::HKEY, path: &str, name: &str) -> Option<String> {
    RegKey::predef(root)
        .open_subkey(path)
        .ok()?
        .get_value(name)
        .ok()
}

/// Les valeurs d'une clé dans un fichier VDF de Steam (`"clé"  "valeur"`), dans l'ordre du fichier.
fn values<'a>(vdf: &'a str, key: &'a str) -> impl Iterator<Item = String> + 'a {
    vdf.lines()
        .filter_map(move |line| match quoted(line).as_slice() {
            [name, value] if name.eq_ignore_ascii_case(key) => Some(value.clone()),
            _ => None,
        })
}

fn quoted(line: &str) -> Vec<String> {
    let (mut out, mut current, mut chars) = (vec![], None::<String>, line.chars());
    while let Some(c) = chars.next() {
        match (c, current.as_mut()) {
            ('"', None) => current = Some(String::new()),
            ('"', Some(_)) => out.extend(current.take()),
            ('\\', Some(text)) => text.extend(chars.next()),
            (c, Some(text)) => text.push(c),
            _ => {}
        }
    }
    out
}

/// La valeur d'un attribut dans la première balise qui commence par `tag`.
fn attribute<'a>(xml: &'a str, tag: &str, name: &str) -> Option<&'a str> {
    let element = xml.split_once(tag)?.1.split_once('>')?.0;
    let pattern = format!("{name}=\"");
    let (start, _) = element
        .match_indices(&pattern)
        .find(|(at, _)| *at == 0 || element[..*at].ends_with(char::is_whitespace))?;
    Some(element[start + pattern.len()..].split_once('"')?.0)
}

/// Le fichier le plus récent parmi ces noms, à toute profondeur.
fn find(dir: &Path, names: &[&str]) -> Option<PathBuf> {
    files(dir)
        .into_iter()
        .filter(|path| {
            path.file_name()
                .and_then(|name| name.to_str())
                .is_some_and(|name| names.contains(&name))
        })
        .max_by_key(|path| fs::metadata(path).and_then(|meta| meta.modified()).ok())
}

fn files(dir: &Path) -> Vec<PathBuf> {
    fs::read_dir(dir)
        .into_iter()
        .flatten()
        .flatten()
        .flat_map(|entry| {
            if entry.path().is_dir() {
                files(&entry.path())
            } else {
                vec![entry.path()]
            }
        })
        .collect()
}

/// Ouvre une copie de la base, avec son journal : le launcher la garde ouverte et l'écrit pendant qu'on la lit.
fn sqlite_copy(db: &Path) -> Option<Connection> {
    let dir = env::temp_dir().join("launcher-jeux").join(db.file_stem()?);
    fs::create_dir_all(&dir).ok()?;
    let name = db.file_name()?.to_str()?;
    for suffix in ["", "-wal", "-shm"] {
        let (from, to) = (
            db.with_file_name(format!("{name}{suffix}")),
            dir.join(format!("{name}{suffix}")),
        );
        let _ = fs::remove_file(&to);
        if from.is_file() {
            fs::copy(from, to).ok()?;
        }
    }
    Connection::open_with_flags(dir.join(name), OpenFlags::SQLITE_OPEN_READ_ONLY).ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_steam_manifests() {
        let acf = "\"AppState\"\n{\n\t\"appid\"\t\t\"629820\"\n\t\"name\"\t\t\"Maneater \\\"Truth Quest\\\"\"\n\t\"StateFlags\"\t\t\"6\"\n\t\"UserConfig\"\n\t{\n\t\t\"name\"\t\t\"autre\"\n\t}\n}";
        assert_eq!(values(acf, "appid").collect::<Vec<_>>(), ["629820"]);
        assert_eq!(
            values(acf, "name").next().unwrap(),
            "Maneater \"Truth Quest\""
        );
        let folders = "\t\t\"path\"\t\t\"D:\\\\SteamLibrary\"";
        assert_eq!(
            values(folders, "path").collect::<Vec<_>>(),
            ["D:\\SteamLibrary"]
        );
    }

    #[test]
    fn reads_xml_attributes() {
        let xml = "<!-- Name=\"commentaire\" -->\n<Identity Name=\"Microsoft.MinecraftUWP\"\n  Publisher=\"x\"/>\n<ShellVisuals DefaultDisplayName=\"Minecraft for Windows\"\n  PublisherDisplayName=\"Microsoft\"/>";
        assert_eq!(
            attribute(xml, "<Identity", "Name"),
            Some("Microsoft.MinecraftUWP")
        );
        assert_eq!(
            attribute(xml, "<ShellVisuals", "DefaultDisplayName"),
            Some("Minecraft for Windows")
        );
        assert_eq!(
            attribute(
                "<Applications><Application Id=\"Game\" Executable=\"x\">",
                "<Application ",
                "Id"
            ),
            Some("Game")
        );
    }
}
