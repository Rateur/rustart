//! The installed games, store by store. Each reader returns `None` when its store isn't installed.

use std::{
    env, fs,
    os::windows::process::CommandExt,
    path::{Path, PathBuf},
    sync::{Mutex, PoisonError},
};

use base64::prelude::*;
use percent_encoding::{AsciiSet, CONTROLS, utf8_percent_encode};
use rusqlite::{Connection, OpenFlags};
use serde_json::Value;
use winreg::{RegKey, enums::*};

use crate::meta::{Catalog, Meta, genres};

/// An image: the sharpest version to download, then the store's local copy.
#[derive(Clone)]
pub struct Art {
    pub local: Option<PathBuf>,
    pub remote: Remote,
}

#[derive(Clone)]
pub enum Remote {
    /// Addresses tried in order.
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
    /// Program and raw arguments: always the store, never the game's executable.
    pub launch: (String, String),
    /// The folder the game's processes run from, to know when it's open or closed.
    pub folder: Option<PathBuf>,
    /// Genres and studio, when the store keeps them on disk.
    pub meta: Meta,
    /// Where to ask for them otherwise.
    pub catalog: Option<Catalog>,
    /// Bytes on disk, when the store writes it down.
    pub size: Option<u64>,
    /// Minutes the store itself counted, before Rustart did.
    pub playtime: u64,
}

/// Installed by a store, but not games.
const NOT_GAMES: [&str; 3] = [
    "steam-228980",                 // Steamworks Common Redistributables
    "steam-431960",                 // Wallpaper Engine
    "xbox-Microsoft.4297127D64EC6", // Minecraft Launcher
];

const STEAM_CDN: &str = "https://shared.steamstatic.com/store_item_assets/steam/apps";
const MINECRAFT_JAVA: &str = "9PJ8266BHFWN";
/// The Store has no hero art for Java Edition, only captioned screenshots: we take the Minecraft Launcher's, which launches it.
const MINECRAFT_LAUNCHER: &str = "9PGW18NPBZV5";

/// One read at a time: two would copy the stores' databases over each other.
static READING: Mutex<()> = Mutex::new(());

pub fn all() -> Vec<Found> {
    let _reading = READING.lock().unwrap_or_else(PoisonError::into_inner);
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
    // The cache sometimes keeps the image in a subfolder named as on the CDN: the double-size version is there too.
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
        size: field("SizeOnDisk").and_then(|size| size.parse().ok()),
        catalog: Some(Catalog::Steam(appid)),
        meta: Meta::default(),
        playtime: 0,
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
            // The address Epic itself writes in its shortcuts.
            launch: explorer(format!("com.epicgames.launcher://apps/{namespace}%3A{catalog_id}%3A{app}?action=launch&silent=true")),
            folder: item["InstallLocation"].as_str().map(PathBuf::from),
            size: item["InstallSize"].as_u64(),
            // Epic's catalogue cache has the studio but no genres.
            meta: Meta {
                genres: vec![],
                developer: catalog
                    .iter()
                    .find(|entry| entry["id"] == catalog_id)
                    .and_then(|entry| entry["developer"].as_str())
                    .map(String::from),
            },
            catalog: None,
            playtime: 0,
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
    let copy = sqlite_copy(&galaxy.join(r"storage\galaxy-2.0.db"))?;
    let piece = |kind: &str| {
        format!(
            "(SELECT value FROM GamePieces p JOIN GamePieceTypes t ON t.id = p.gamePieceTypeId \
             WHERE p.releaseKey = 'gog_' || b.productId AND t.type = '{kind}' LIMIT 1)"
        )
    };
    let sql = format!(
        "SELECT b.productId, b.installationPath, {}, {}, \
         (SELECT MAX(CAST(strftime('%s', lastPlayedDate) AS INTEGER)) FROM LastPlayedDates WHERE gameReleaseKey = 'gog_' || b.productId), \
         {}, (SELECT MAX(minutesInGame) FROM GameTimes WHERE releaseKey = 'gog_' || b.productId) \
         FROM InstalledBaseProducts b",
        piece("title"),
        piece("originalImages"),
        piece("meta")
    );
    let mut query = copy.db.prepare(&sql).ok()?;
    let rows = query
        .query_map([], |row| {
            Ok((
                row.get::<_, i64>(0)?,
                row.get::<_, String>(1)?,
                row.get::<_, Option<String>>(2)?,
                row.get::<_, Option<String>>(3)?,
                row.get::<_, Option<i64>>(4)?,
                row.get::<_, Option<String>>(5)?,
                row.get::<_, Option<i64>>(6)?,
            ))
        })
        .ok()?;
    let games = rows
        .flatten()
        .filter_map(|(id, path, title, images, last, meta, minutes)| {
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
                // Without a formatter in the address, GOG serves the original. It's only bigger for the hero art.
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
                meta: {
                    let meta: Value =
                        serde_json::from_str(&meta.unwrap_or_default()).unwrap_or_default();
                    Meta {
                        genres: genres(
                            meta["genres"]
                                .as_array()
                                .into_iter()
                                .flatten()
                                .filter_map(Value::as_str),
                        ),
                        developer: meta["developers"][0].as_str().map(String::from),
                    }
                },
                catalog: None,
                size: None,
                playtime: minutes.unwrap_or(0).max(0) as u64,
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
        // The package's data folder carries the full family name: <name>_<13-character publisher id>.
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
            catalog: Some(Catalog::Microsoft(store_id.to_string())),
            meta: Meta::default(),
            size: None,
            playtime: 0,
        })
    });
    Some(games.collect())
}

fn modrinth() -> Option<Vec<Found>> {
    // Only the profiles table: the database also holds the accounts, which are never read.
    let copy = sqlite_copy(&Path::new(&env::var("APPDATA").ok()?).join(r"ModrinthApp\app.db"))?;
    let mut query = copy.db.prepare("SELECT id, name, icon_path, last_played FROM instances WHERE install_stage = 'installed'").ok()?;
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
    // As the shortcuts Modrinth creates: the id is one segment of the address.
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
            // A Modrinth profile is Minecraft: Java Edition: its hero art, and the profile's icon as the cover.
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
            meta: Meta {
                genres: vec!["sandbox".into()],
                developer: Some("Mojang Studios".into()),
            },
            catalog: None,
            size: None,
            playtime: 0,
        }
    });
    Some(games.collect())
}

/// Explorer opens `steam://` and `shell:AppsFolder\…` addresses like a double-click, without a console.
fn explorer(target: String) -> (String, String) {
    ("explorer.exe".into(), target)
}

/// Opens a folder or a store's link as a double-click would.
pub fn open(target: &str) -> Result<(), String> {
    let (program, args) = explorer(target.to_string());
    std::process::Command::new(program)
        .raw_arg(args)
        .spawn()
        .map(drop)
        .map_err(|error| error.to_string())
}

fn registry(root: winreg::HKEY, path: &str, name: &str) -> Option<String> {
    RegKey::predef(root)
        .open_subkey(path)
        .ok()?
        .get_value(name)
        .ok()
}

/// The values of a key in a Steam VDF file (`"key"  "value"`), in file order.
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

/// The value of an attribute in the first tag that starts with `tag`.
fn attribute<'a>(xml: &'a str, tag: &str, name: &str) -> Option<&'a str> {
    let element = xml.split_once(tag)?.1.split_once('>')?.0;
    let pattern = format!("{name}=\"");
    let (start, _) = element
        .match_indices(&pattern)
        .find(|(at, _)| *at == 0 || element[..*at].ends_with(char::is_whitespace))?;
    Some(element[start + pattern.len()..].split_once('"')?.0)
}

/// The most recent file among these names, at any depth.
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

/// A folder deleted when dropped.
struct TempDir(PathBuf);

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

/// A read-only copy of a store's database: the store keeps the original open and writes it while we read. The copy
/// holds more than games (Modrinth keeps its accounts in it), so it is deleted once read: the connection closes
/// first, as fields drop in order, since Windows won't delete an open file.
struct DbCopy {
    db: Connection,
    _dir: TempDir,
}

/// Copies the database with its journal, then opens the copy.
fn sqlite_copy(db: &Path) -> Option<DbCopy> {
    let dir = TempDir(env::temp_dir().join("rustart").join(db.file_stem()?));
    fs::create_dir_all(&dir.0).ok()?;
    let name = db.file_name()?.to_str()?;
    for suffix in ["", "-wal", "-shm"] {
        let from = db.with_file_name(format!("{name}{suffix}"));
        if from.is_file() {
            fs::copy(from, dir.0.join(format!("{name}{suffix}"))).ok()?;
        }
    }
    let copy = Connection::open_with_flags(dir.0.join(name), OpenFlags::SQLITE_OPEN_READ_ONLY);
    Some(DbCopy {
        db: copy.ok()?,
        _dir: dir,
    })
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
