//! Each game's artwork: downloaded once into the app's cache and served at the size needed.

use std::{
    collections::HashMap,
    fs,
    hash::{DefaultHasher, Hash, Hasher},
    os::windows::process::CommandExt,
    path::{Path, PathBuf},
    process::Command,
    sync::{
        Arc, LazyLock, Mutex,
        atomic::{AtomicUsize, Ordering},
    },
};

use serde_json::Value;
use windows_sys::Win32::System::Threading::CREATE_NO_WINDOW;

use crate::{
    games::{Art, Remote},
    lock,
};

/// Where the sharp version of an image is kept. The name follows the source: when a store changes its art, the new one
/// is downloaded.
fn kept(cache: &Path, name: &str, art: &Art) -> PathBuf {
    let name: String = name
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' {
                c
            } else {
                '_'
            }
        })
        .collect();
    match &art.remote {
        Remote::Urls(urls) => cache.join(format!("{name}-{:016x}", hash(urls))),
        Remote::Store { id, .. } => cache.join(format!("{name}-{id}")),
    }
}

/// The file to show, if it is on this PC already: the store's own copy, else the one downloaded before.
pub fn on_disk(cache: &Path, name: &str, art: &Art) -> Option<PathBuf> {
    art.local
        .clone()
        .or_else(|| Some(kept(cache, name, art)).filter(|file| file.is_file()))
}

/// The file to show: the sharp version already cached, else downloaded now, else the store's local copy.
pub fn file(cache: &Path, name: &str, art: &Art) -> Option<PathBuf> {
    fetch(&kept(cache, name, art), || match &art.remote {
        Remote::Urls(urls) => urls.clone(),
        Remote::Store { id, hero } => store_image(id, *hero).into_iter().collect(),
    })
    .or_else(|| art.local.clone())
}

/// The downloads under way, by file: the page and the colours want the same art together, and it comes down once.
static FETCHING: LazyLock<Mutex<HashMap<PathBuf, Arc<Mutex<()>>>>> =
    LazyLock::new(Default::default);

/// `urls` is only called when the image is missing from the cache.
fn fetch(file: &Path, urls: impl FnOnce() -> Vec<String>) -> Option<PathBuf> {
    let turn = lock(&FETCHING)
        .entry(file.to_path_buf())
        .or_default()
        .clone();
    let _turn = lock(&turn);
    if file.is_file() {
        return Some(file.to_path_buf());
    }
    // A `.none` file remembers that no address exists, so they aren't asked again at every start.
    let none = file.with_extension("none");
    if none.exists() {
        return None;
    }
    let urls = urls();
    let mut absent = !urls.is_empty();
    for url in &urls {
        match download(url, file) {
            Some(true) => return Some(file.to_path_buf()),
            Some(false) => {}
            None => absent = false,
        }
    }
    if absent {
        let _ = fs::write(none, "");
    }
    None
}

/// A copy `width` pixels wide, made once: a thumbnail needn't decode a 3840 px image,
/// nor the glass redraw it.
pub fn sized(cache: &Path, file: PathBuf, width: u32) -> PathBuf {
    let reader = || {
        image::ImageReader::open(&file)
            .ok()?
            .with_guessed_format()
            .ok()
    };
    if reader()
        .and_then(|reader| reader.into_dimensions().ok())
        .is_none_or(|(w, _)| w <= width)
    {
        return file;
    }
    let modified = fs::metadata(&file).and_then(|meta| meta.modified()).ok();
    let small = cache.join(format!("{:016x}-{width}", hash((&file, modified))));
    if small.is_file() {
        return small;
    }
    let made = (|| {
        let image = reader()?.decode().ok()?;
        let image = image.resize(width, u32::MAX, image::imageops::FilterType::Triangle);
        let mut bytes = Vec::new();
        // A transparent image (a profile icon) stays a PNG: JPEG would turn its transparency black.
        if image.color().has_alpha() {
            image
                .write_with_encoder(image::codecs::png::PngEncoder::new(&mut bytes))
                .ok()?;
        } else {
            image
                .to_rgb8()
                .write_with_encoder(image::codecs::jpeg::JpegEncoder::new_with_quality(
                    &mut bytes, 90,
                ))
                .ok()?;
        }
        let part = part(&small);
        let saved = fs::write(&part, bytes).is_ok() && fs::rename(&part, &small).is_ok();
        let _ = fs::remove_file(&part);
        saved.then_some(())
    })();
    if made.is_some() { small } else { file }
}

/// A temporary file of its own for each write: two requests may prepare the same image at once.
fn part(file: &Path) -> PathBuf {
    static PART: AtomicUsize = AtomicUsize::new(0);
    PathBuf::from(format!(
        "{}.{}.part",
        file.display(),
        PART.fetch_add(1, Ordering::Relaxed)
    ))
}

/// `Some(false)`: the image doesn't exist. `None`: no network, try again later. curl hands the image over and Rustart
/// writes it: in the Microsoft Store's package, the app's folders are the package's own, and curl, a program outside
/// it, may not see them.
fn download(url: &str, to: &Path) -> Option<bool> {
    let out = curl()
        .args(["-sL", "--max-time", "30", "-w", "%{http_code}", url])
        .output()
        .ok()?;
    // The status comes right after the image, in three digits.
    let (image, code) = out.stdout.split_last_chunk::<3>()?;
    if code == b"200" && out.status.success() {
        let part = part(to);
        let saved = fs::write(&part, image).is_ok() && fs::rename(&part, to).is_ok();
        let _ = fs::remove_file(&part);
        return saved.then_some(true);
    }
    (code[0] == b'4').then_some(false)
}

/// The curl that ships with Windows, without a console window.
fn curl() -> Command {
    let mut command = Command::new("curl.exe");
    command.creation_flags(CREATE_NO_WINDOW);
    command
}

/// A public catalogue's JSON answer (Steam's, the Microsoft Store's: no account needed), or `None` without network
/// or on an error page.
pub fn fetch_json(url: &str) -> Option<Value> {
    let out = curl()
        .args(["-sf", "--max-time", "15", url])
        .output()
        .ok()?;
    serde_json::from_slice(&out.stdout).ok()
}

/// The address of a Microsoft Store image, asked of its public catalogue.
fn store_image(id: &str, hero: bool) -> Option<String> {
    let url = format!(
        "https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds={id}&market=FR&languages=fr-fr"
    );
    let product = fetch_json(&url)?;
    let images = product["Products"][0]["LocalizedProperties"][0]["Images"].as_array()?;
    let purposes: &[&str] = if hero {
        &["SuperHeroArt", "TitledHeroArt", "Screenshot"]
    } else {
        &["Poster", "BoxArt"]
    };
    let image = purposes.iter().find_map(|purpose| {
        images
            .iter()
            .find(|image| image["ImagePurpose"] == *purpose)
    })?;
    Some(format!("https:{}", image["Uri"].as_str()?))
}

fn hash(value: impl Hash) -> u64 {
    let mut hasher = DefaultHasher::new();
    value.hash(&mut hasher);
    hasher.finish()
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::RgbImage;

    #[test]
    fn shrinks_only_large_images() {
        let dir = std::env::temp_dir().join("rustart").join("sized-test");
        fs::create_dir_all(&dir).unwrap();
        let (large, small) = (dir.join("large.png"), dir.join("small.png"));
        RgbImage::new(1000, 500).save(&large).unwrap();
        RgbImage::new(300, 450).save(&small).unwrap();
        let shrunk = image::ImageReader::open(sized(&dir, large, 600))
            .unwrap()
            .with_guessed_format()
            .unwrap();
        assert_eq!(shrunk.into_dimensions().unwrap(), (600, 300));
        assert_eq!(sized(&dir, small.clone(), 600), small);
    }
}
