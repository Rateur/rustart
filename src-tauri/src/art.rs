//! Each game's artwork: downloaded once into the app's cache, served at the size needed, and its colours.

use std::{
    fs,
    hash::{DefaultHasher, Hash, Hasher},
    os::windows::process::CommandExt,
    path::{Path, PathBuf},
    process::Command,
    sync::atomic::{AtomicUsize, Ordering},
};

use image::RgbImage;
use serde::Serialize;
use serde_json::Value;

use crate::games::{Art, Remote};

const CREATE_NO_WINDOW: u32 = 0x0800_0000;

/// The file to show: the sharp version already cached, else downloaded now, else the store's local copy.
pub fn file(cache: &Path, name: &str, art: &Art) -> Option<PathBuf> {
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
    // The name follows the source: when a store changes its art, the new one is downloaded.
    let found = match &art.remote {
        Remote::Urls(urls) => fetch(&cache.join(format!("{name}-{:016x}", hash(urls))), || {
            urls.clone()
        }),
        Remote::Store { id, hero } => fetch(&cache.join(format!("{name}-{id}")), || {
            store_image(id, *hero).into_iter().collect()
        }),
    };
    found.or_else(|| art.local.clone())
}

/// `urls` is only called when the image is missing from the cache.
fn fetch(file: &Path, urls: impl FnOnce() -> Vec<String>) -> Option<PathBuf> {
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

/// `Some(false)`: the image doesn't exist. `None`: no network, try again later.
fn download(url: &str, to: &Path) -> Option<bool> {
    let part = part(to);
    let out = curl()
        .args(["-sL", "--max-time", "30", "-w", "%{http_code}", "-o"])
        .arg(&part)
        .arg(url)
        .output()
        .ok()?;
    let code = String::from_utf8_lossy(&out.stdout).into_owned();
    if code == "200" && fs::rename(&part, to).is_ok() {
        return Some(true);
    }
    let _ = fs::remove_file(&part);
    code.starts_with('4').then_some(false)
}

/// The curl that ships with Windows, without a console window.
fn curl() -> Command {
    let mut command = Command::new("curl.exe");
    command.creation_flags(CREATE_NO_WINDOW);
    command
}

/// The Microsoft Store's public catalogue, no account needed.
/// A public catalogue's JSON answer, or `None` without network or on an error page.
pub fn fetch_json(url: &str) -> Option<Value> {
    let out = curl()
        .args(["-sf", "--max-time", "15", url])
        .output()
        .ok()?;
    serde_json::from_slice(&out.stdout).ok()
}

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

/// The interface's tints, taken from the game's hero art.
#[derive(Serialize, Clone)]
pub struct Palette {
    pub deep: String,
    pub c2: String,
    pub c1: String,
    pub s2: String,
    pub light: String,
}

impl Default for Palette {
    fn default() -> Self {
        let hex = |text: &str| text.to_string();
        Palette {
            deep: hex("#0b1220"),
            c2: hex("#2a3550"),
            c1: hex("#56688f"),
            s2: hex("#a9b6d3"),
            light: hex("#e6ecf7"),
        }
    }
}

pub fn palette_of(path: &Path) -> Option<Palette> {
    let image = image::ImageReader::open(path)
        .ok()?
        .with_guessed_format()
        .ok()?
        .decode()
        .ok()?;
    palette(&image.thumbnail(64, 64).to_rgb8())
}

/// Pixels sorted from darkest to lightest, one average per band, vivid colours weighing more.
/// `deep` and `c2` are capped so white text stays readable on them.
fn palette(image: &RgbImage) -> Option<Palette> {
    let mut pixels: Vec<[f32; 3]> = image.pixels().map(|pixel| pixel.0.map(f32::from)).collect();
    if pixels.is_empty() {
        return None;
    }
    pixels.sort_by(|a, b| luma(a).total_cmp(&luma(b)));
    let band = |from: f32, to: f32, max_luma: f32| {
        let n = pixels.len() as f32;
        let start = (from * n) as usize;
        let slice = &pixels[start..((to * n) as usize).clamp(start + 1, pixels.len())];
        let (mut sum, mut total) = ([0.0; 3], 0.0);
        for pixel in slice {
            let weight = pixel.iter().copied().fold(0.0, f32::max)
                - pixel.iter().copied().fold(255.0, f32::min)
                + 8.0;
            (0..3).for_each(|i| sum[i] += pixel[i] * weight);
            total += weight;
        }
        let color = sum.map(|channel| channel / total);
        let scale = (max_luma / luma(&color).max(1.0)).min(1.0);
        let [r, g, b] = color.map(|channel| (channel * scale).round() as u8);
        format!("#{r:02x}{g:02x}{b:02x}")
    };
    Some(Palette {
        deep: band(0.0, 0.2, 28.0),
        c2: band(0.3, 0.5, 80.0),
        c1: band(0.5, 0.75, 255.0),
        s2: band(0.8, 0.95, 255.0),
        light: band(0.95, 1.0, 255.0),
    })
}

fn luma(color: &[f32; 3]) -> f32 {
    0.2126 * color[0] + 0.7152 * color[1] + 0.0722 * color[2]
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::Rgb;

    fn parse(hex: &str) -> [f32; 3] {
        [1, 3, 5].map(|i| u8::from_str_radix(&hex[i..i + 2], 16).unwrap() as f32)
    }

    #[test]
    fn keeps_white_text_readable() {
        let bright = RgbImage::from_fn(20, 10, |x, _| {
            if x < 10 {
                Rgb([230, 90, 60])
            } else {
                Rgb([250, 250, 250])
            }
        });
        let colors = palette(&bright).unwrap();
        assert!(luma(&parse(&colors.deep)) <= 28.5, "{}", colors.deep);
        assert!(luma(&parse(&colors.c2)) <= 80.5, "{}", colors.c2);
        assert_eq!(colors.light, "#fafafa");
        assert!(palette(&RgbImage::new(1, 1)).is_some());
    }

    #[test]
    fn shrinks_only_large_images() {
        let dir = std::env::temp_dir()
            .join("launcher-jeux")
            .join("sized-test");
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
