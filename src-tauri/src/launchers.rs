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

const STORES: [(&str, &str, Find); 13] = [
    ("steam", "Steam", Find::Link("steam", "steam://open/main")),
    (
        "epic",
        "Epic Games",
        Find::Link("com.epicgames.launcher", "com.epicgames.launcher://store"),
    ),
    ("gog", "GOG Galaxy", Find::Link("goggalaxy", "goggalaxy://")),
    (
        "xbox",
        "Xbox",
        Find::App("Microsoft.GamingApp_8wekyb3d8bbwe!Microsoft.Xbox.App"),
    ),
    (
        "store",
        "Microsoft Store",
        Find::App("Microsoft.WindowsStore_8wekyb3d8bbwe!App"),
    ),
    ("ea", "EA app", Find::Link("origin2", "origin2://")),
    (
        "ubisoft",
        "Ubisoft Connect",
        Find::Link("uplay", "uplay://"),
    ),
    (
        "battlenet",
        "Battle.net",
        Find::Link("battlenet", "battlenet://"),
    ),
    (
        "rockstar",
        "Rockstar Games",
        Find::Link("rockstar", "rockstar://"),
    ),
    (
        "modrinth",
        "Modrinth",
        Find::Link("modrinth", "modrinth://"),
    ),
    (
        "minecraft",
        "Minecraft Launcher",
        Find::App("Microsoft.4297127D64EC6_8wekyb3d8bbwe!Minecraft"),
    ),
    ("hoyoplay", "HoYoPlay", Find::Program(hoyoplay)),
    ("gryphlink", "GRYPHLINK", Find::Program(gryphlink)),
];

#[derive(Serialize)]
pub struct Launcher {
    pub id: &'static str,
    pub name: &'static str,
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
        .filter(|(.., find)| locate(find).is_some())
        .map(|&(id, name, _)| Launcher { id, name })
        .collect()
}

fn find(id: &str) -> Option<Located> {
    STORES
        .iter()
        .find(|(store, ..)| *store == id)
        .and_then(|(.., find)| locate(find))
}

/// What to open for this store: its link, its app or its program.
pub fn link(id: &str) -> Option<String> {
    find(id).map(|located| located.open)
}

/// The store's icon as a 256 px PNG with its transparency, as Explorer draws it.
pub fn icon(id: &str) -> Option<Vec<u8>> {
    let source = find(id)?.icon;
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
        for pixel in pixels.chunks_exact_mut(4) {
            let alpha = pixel[3] as u32;
            let straight = |channel: u8| {
                if alpha == 0 {
                    0
                } else {
                    (channel as u32 * 255 / alpha).min(255) as u8
                }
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
