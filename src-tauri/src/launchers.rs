//! The stores installed on this PC, for the Launchers tab: Rustart opens them, you install a game there, and it
//! shows up in the library on its own. Each comes with its own icon, as Windows draws it in Explorer.

use std::{env, ffi::c_void, path::PathBuf};

use serde::Serialize;
use windows::{
    Win32::{
        Foundation::SIZE,
        Graphics::Gdi::{
            BI_RGB, BITMAP, BITMAPINFO, BITMAPINFOHEADER, CreateCompatibleDC, DIB_RGB_COLORS,
            DeleteDC, DeleteObject, GetDIBits, GetObjectW,
        },
        System::Com::{COINIT_APARTMENTTHREADED, CoInitializeEx},
        UI::Shell::{
            IShellItemImageFactory, SHCreateItemFromParsingName, SIIGBF_BIGGERSIZEOK,
            SIIGBF_ICONONLY, SIIGBF_RESIZETOFIT,
        },
    },
    core::HSTRING,
};
use winreg::{
    RegKey,
    enums::{HKEY_CLASSES_ROOT, HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE},
};

/// How a store is found and opened.
enum Find {
    /// Windows knows its link (`steam://`…): opened by that link, its icon from the program behind it.
    Link(&'static str, &'static str),
    /// A Microsoft Store app, by its app id.
    App(&'static str),
    /// A program found by a function: opened and drawn from its own file.
    Program(fn() -> Option<PathBuf>),
}

/// A store Rustart knows how to find.
struct Store {
    id: &'static str,
    name: &'static str,
    /// The name its games carry in the library, for the stores that have games Rustart reads.
    store: Option<&'static str>,
    find: Find,
}

const STORES: &[Store] = &[
    Store {
        id: "steam",
        name: "Steam",
        store: Some("Steam"),
        find: Find::Link("steam", "steam://open/main"),
    },
    Store {
        id: "epic",
        name: "Epic Games",
        store: Some("Epic"),
        find: Find::Link("com.epicgames.launcher", "com.epicgames.launcher://store"),
    },
    Store {
        id: "gog",
        name: "GOG Galaxy",
        store: Some("GOG"),
        find: Find::Link("goggalaxy", "goggalaxy://"),
    },
    Store {
        id: "xbox",
        name: "Xbox",
        store: Some("Xbox"),
        find: Find::App("Microsoft.GamingApp_8wekyb3d8bbwe!Microsoft.Xbox.App"),
    },
    Store {
        id: "store",
        name: "Microsoft Store",
        store: None,
        find: Find::App("Microsoft.WindowsStore_8wekyb3d8bbwe!App"),
    },
    Store {
        id: "ea",
        name: "EA app",
        store: None,
        find: Find::Link("origin2", "origin2://"),
    },
    Store {
        id: "ubisoft",
        name: "Ubisoft Connect",
        store: None,
        find: Find::Link("uplay", "uplay://"),
    },
    Store {
        id: "battlenet",
        name: "Battle.net",
        store: None,
        find: Find::Link("battlenet", "battlenet://"),
    },
    Store {
        id: "rockstar",
        name: "Rockstar Games",
        store: None,
        find: Find::Link("rockstar", "rockstar://"),
    },
    Store {
        id: "modrinth",
        name: "Modrinth",
        store: Some("Modrinth"),
        find: Find::Link("modrinth", "modrinth://"),
    },
    Store {
        id: "minecraft",
        name: "Minecraft Launcher",
        store: None,
        find: Find::App("Microsoft.4297127D64EC6_8wekyb3d8bbwe!Minecraft"),
    },
    Store {
        id: "hoyoplay",
        name: "HoYoPlay",
        store: None,
        find: Find::Program(hoyoplay),
    },
    Store {
        id: "gryphlink",
        name: "GRYPHLINK",
        store: None,
        find: Find::Program(gryphlink),
    },
];

#[derive(Serialize)]
pub struct Launcher {
    pub id: &'static str,
    pub name: &'static str,
    /// The `store` of the games it installed, to count them in the library.
    pub store: Option<&'static str>,
}

/// What opens a store, and the file or app its icon is drawn from.
struct Located {
    open: String,
    icon: String,
}

fn locate(find: &Find) -> Option<Located> {
    match find {
        Find::Link(scheme, link) => {
            let command: String = RegKey::predef(HKEY_CLASSES_ROOT)
                .open_subkey(format!(r"{scheme}\shell\open\command"))
                .ok()?
                .get_value("")
                .ok()?;
            Some(Located {
                open: link.to_string(),
                icon: program_in(&command)?,
            })
        }
        Find::App(id) => {
            let family = id.split('!').next()?;
            let packages = PathBuf::from(env::var("LOCALAPPDATA").ok()?).join("Packages");
            packages.join(family).is_dir().then(|| Located {
                open: format!(r"shell:AppsFolder\{id}"),
                icon: format!(r"shell:AppsFolder\{id}"),
            })
        }
        Find::Program(find) => {
            let exe = find()?.to_string_lossy().into_owned();
            Some(Located {
                open: exe.clone(),
                icon: exe,
            })
        }
    }
}

/// The program at the start of a command line: `"C:\…\steam.exe" -- "%1"` gives `C:\…\steam.exe`.
fn program_in(command: &str) -> Option<String> {
    let command = command.trim();
    let program = match command.strip_prefix('"') {
        Some(rest) => rest.split('"').next()?,
        None => &command[..command.to_lowercase().find(".exe")? + 4],
    };
    Some(program.to_string())
}

/// HoYoPlay registers itself in the installed apps list, under a key that changes with its region.
fn hoyoplay() -> Option<PathBuf> {
    let uninstall = RegKey::predef(HKEY_LOCAL_MACHINE)
        .open_subkey(r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall")
        .ok()?;
    uninstall
        .enum_keys()
        .flatten()
        .filter(|name| name.starts_with("HYP_"))
        .filter_map(|name| {
            uninstall
                .open_subkey(name)
                .ok()?
                .get_value::<String, _>("DisplayIcon")
                .ok()
        })
        .map(PathBuf::from)
        .find(|exe| exe.is_file())
}

/// GRYPHLINK keeps its folder under a key named by a hash.
fn gryphlink() -> Option<PathBuf> {
    let root = RegKey::predef(HKEY_CURRENT_USER)
        .open_subkey(r"Software\GRYPHLINK\Launcher")
        .ok()?;
    root.enum_keys()
        .flatten()
        .filter_map(|name| {
            root.open_subkey(name)
                .ok()?
                .get_value::<String, _>("install_path")
                .ok()
        })
        .map(|folder| PathBuf::from(folder).join("Launcher.exe"))
        .find(|exe| exe.is_file())
}

pub fn installed() -> Vec<Launcher> {
    STORES
        .iter()
        .filter(|store| locate(&store.find).is_some())
        .map(|store| Launcher {
            id: store.id,
            name: store.name,
            store: store.store,
        })
        .collect()
}

/// Where the store with this id is on this PC, if it is installed.
fn located(id: &str) -> Option<Located> {
    STORES
        .iter()
        .find(|store| store.id == id)
        .and_then(|store| locate(&store.find))
}

/// What to open for this store: its link, its app or its program.
pub fn link(id: &str) -> Option<String> {
    located(id).map(|located| located.open)
}

/// The store's icon as a 256 px PNG with its transparency, as Explorer draws it.
pub fn icon(id: &str) -> Option<Vec<u8>> {
    let source = located(id)?.icon;
    // SAFETY: COM is started on this thread before the shell is asked; every handle made here is freed here, and
    // the pixel buffer is exactly `width × height × 4` bytes, the 32-bit top-down bitmap GetDIBits is told to write.
    unsafe {
        let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
        let factory: IShellItemImageFactory =
            SHCreateItemFromParsingName(&HSTRING::from(source), None).ok()?;
        let bitmap = factory
            .GetImage(
                SIZE { cx: 256, cy: 256 },
                SIIGBF_RESIZETOFIT | SIIGBF_BIGGERSIZEOK | SIIGBF_ICONONLY,
            )
            .ok()?;
        let mut info = BITMAP::default();
        GetObjectW(
            bitmap.into(),
            size_of::<BITMAP>() as i32,
            Some(&mut info as *mut BITMAP as *mut c_void),
        );
        let (width, height) = (info.bmWidth, info.bmHeight);
        let mut header = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: width,
                biHeight: -height, // top-down rows
                biPlanes: 1,
                biBitCount: 32,
                biCompression: BI_RGB.0,
                ..Default::default()
            },
            ..Default::default()
        };
        let mut pixels = vec![0u8; (width * height * 4).max(0) as usize];
        let dc = CreateCompatibleDC(None);
        let rows = GetDIBits(
            dc,
            bitmap,
            0,
            height as u32,
            Some(pixels.as_mut_ptr() as *mut c_void),
            &mut header,
            DIB_RGB_COLORS,
        );
        let _ = DeleteDC(dc);
        let _ = DeleteObject(bitmap.into());
        if rows == 0 {
            return None;
        }
        // Windows gives blue-green-red with the alpha premultiplied; PNG wants red-green-blue, straight.
        for pixel in pixels.as_chunks_mut::<4>().0 {
            let alpha = pixel[3] as u32;
            let straight = |channel: u8| {
                (channel as u32 * 255)
                    .checked_div(alpha)
                    .map_or(0, |value| value.min(255) as u8)
            };
            let (blue, green, red) = (pixel[0], pixel[1], pixel[2]);
            pixel[0] = straight(red);
            pixel[1] = straight(green);
            pixel[2] = straight(blue);
        }
        let image = image::RgbaImage::from_raw(width as u32, height as u32, pixels)?;
        let mut png = Vec::new();
        image::DynamicImage::ImageRgba8(image)
            .write_with_encoder(image::codecs::png::PngEncoder::new(&mut png))
            .ok()?;
        Some(png)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_program_of_a_link() {
        assert_eq!(
            program_in(r#""C:\Program Files (x86)\Steam\steam.exe" -- "%1""#).as_deref(),
            Some(r"C:\Program Files (x86)\Steam\steam.exe")
        );
        assert_eq!(
            program_in(r#"C:\EA\EALauncher.exe "%1""#).as_deref(),
            Some(r"C:\EA\EALauncher.exe")
        );
    }

    /// Draws the Steam icon: `cargo test -- --ignored` on a PC with Steam.
    #[test]
    #[ignore]
    fn draws_an_icon() {
        for launcher in installed() {
            let png = icon(launcher.id).unwrap_or_else(|| panic!("no icon for {}", launcher.id));
            let image = image::load_from_memory(&png).unwrap();
            assert!(image.width() >= 32, "{}", launcher.id);
            std::fs::write(
                std::env::temp_dir().join(format!("rustart-icon-{}.png", launcher.id)),
                png,
            )
            .unwrap();
        }
    }
}
