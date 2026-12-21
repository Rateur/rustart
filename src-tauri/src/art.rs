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
use windows_sys::Win32::System::Threading::CREATE_NO_WINDOW;

use crate::games::{Art, Remote};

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
    /// The light behind a screen: the art's dark base, then three of its vivid colours, all dark enough for white text.
    pub mesh: [String; 4],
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
            mesh: ["#0b1220", "#2a3550", "#1b2744", "#33405f"].map(hex),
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
    let mesh = mesh(&pixels);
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
        mesh,
    })
}

/// The art's colours grouped in OKLab, where distances match what the eye sees: a dark base, then the vivid and
/// plentiful ones, distinct from each other. Lightness is capped so white text stays readable on every one of them.
fn mesh(pixels: &[[f32; 3]]) -> [String; 4] {
    let lab: Vec<[f32; 3]> = pixels.iter().map(|&pixel| oklab(pixel)).collect();
    let clusters = clusters(&lab, 6, 8);
    let share = |count: usize| count as f32 / lab.len().max(1) as f32;
    let chroma = |[_, a, b]: [f32; 3]| a.hypot(b);
    // The base: the darkest colour that covers a real part of the art.
    let base = clusters
        .iter()
        .filter(|(_, count)| share(*count) >= 0.05)
        .min_by(|x, y| x.0[0].total_cmp(&y.0[0]))
        .or(clusters.first())
        .map_or([0.12, 0.0, 0.0], |(center, _)| *center);
    let mut glows: Vec<([f32; 3], usize)> = clusters
        .into_iter()
        .filter(|(center, _)| *center != base)
        .collect();
    glows.sort_by(|x, y| {
        (chroma(y.0) * share(y.1).sqrt()).total_cmp(&(chroma(x.0) * share(x.1).sqrt()))
    });
    let mut picked: Vec<[f32; 3]> = Vec::new();
    for (center, _) in &glows {
        let apart = picked.iter().all(|other| distance(*other, *center) > 0.08);
        if picked.len() < 3 && apart {
            picked.push(*center);
        }
    }
    // An art with fewer distinct colours repeats its most vivid ones.
    for i in 0.. {
        if picked.len() >= 3 {
            break;
        }
        picked.push(glows.get(i).map_or(base, |(center, _)| *center));
    }
    let [l, a, b] = base;
    let glow = |[l, a, b]: [f32; 3]| hex(fit([l.clamp(0.28, 0.5), a * 1.1, b * 1.1]));
    [
        hex(fit([l.min(0.16), a, b])),
        glow(picked[0]),
        glow(picked[1]),
        glow(picked[2]),
    ]
}

/// k-means, started from the most vivid colour, then each time from the colour furthest from those already chosen:
/// the same art always gives the same groups.
fn clusters(points: &[[f32; 3]], k: usize, rounds: usize) -> Vec<([f32; 3], usize)> {
    let Some(first) = points
        .iter()
        .max_by(|x, y| x[1].hypot(x[2]).total_cmp(&y[1].hypot(y[2])))
    else {
        return Vec::new();
    };
    let mut centers = vec![*first];
    while centers.len() < k.min(points.len()) {
        let far = points.iter().max_by(|x, y| {
            let near = |p: &[f32; 3]| {
                centers
                    .iter()
                    .map(|c| distance(*c, *p))
                    .fold(f32::MAX, f32::min)
            };
            near(x).total_cmp(&near(y))
        });
        match far {
            Some(point) if !centers.contains(point) => centers.push(*point),
            _ => break,
        }
    }
    let mut counts = vec![0; centers.len()];
    for _ in 0..rounds {
        let mut sums = vec![[0.0f32; 3]; centers.len()];
        counts = vec![0; centers.len()];
        for point in points {
            let nearest = (0..centers.len())
                .min_by(|&i, &j| {
                    distance(centers[i], *point).total_cmp(&distance(centers[j], *point))
                })
                .unwrap_or(0);
            (0..3).for_each(|c| sums[nearest][c] += point[c]);
            counts[nearest] += 1;
        }
        for (i, sum) in sums.iter().enumerate() {
            if counts[i] > 0 {
                centers[i] = sum.map(|v| v / counts[i] as f32);
            }
        }
    }
    centers
        .into_iter()
        .zip(counts)
        .filter(|(_, count)| *count > 0)
        .collect()
}

fn distance(x: [f32; 3], y: [f32; 3]) -> f32 {
    ((x[0] - y[0]).powi(2) + (x[1] - y[1]).powi(2) + (x[2] - y[2]).powi(2)).sqrt()
}

/// sRGB (0–255) to OKLab (Björn Ottosson's).
fn oklab(rgb: [f32; 3]) -> [f32; 3] {
    let [r, g, b] = rgb.map(|channel| {
        let c = channel / 255.0;
        if c <= 0.04045 {
            c / 12.92
        } else {
            ((c + 0.055) / 1.055).powf(2.4)
        }
    });
    let l = (0.412_221_46 * r + 0.536_332_55 * g + 0.051_445_995 * b).cbrt();
    let m = (0.211_903_5 * r + 0.680_699_5 * g + 0.107_396_96 * b).cbrt();
    let s = (0.088_302_46 * r + 0.281_718_85 * g + 0.629_978_7 * b).cbrt();
    [
        0.210_454_26 * l + 0.793_617_8 * m - 0.004_072_047 * s,
        1.977_998_5 * l - 2.428_592_2 * m + 0.450_593_7 * s,
        0.025_904_037 * l + 0.782_771_77 * m - 0.808_675_77 * s,
    ]
}

/// OKLab to linear sRGB, which may fall outside 0–1.
fn linear_rgb([l, a, b]: [f32; 3]) -> [f32; 3] {
    let l_ = (l + 0.396_337_78 * a + 0.215_803_76 * b).powi(3);
    let m_ = (l - 0.105_561_346 * a - 0.063_854_17 * b).powi(3);
    let s_ = (l - 0.089_484_18 * a - 1.291_485_5 * b).powi(3);
    [
        4.076_741_7 * l_ - 3.307_711_6 * m_ + 0.230_969_94 * s_,
        -1.268_438 * l_ + 2.609_757_4 * m_ - 0.341_319_38 * s_,
        -0.004_196_086_3 * l_ - 0.703_418_6 * m_ + 1.707_614_7 * s_,
    ]
}

/// Brings a colour inside what a screen shows by lowering its chroma, keeping its lightness and hue.
fn fit([l, a, b]: [f32; 3]) -> [f32; 3] {
    let inside = |scale: f32| {
        linear_rgb([l, a * scale, b * scale])
            .iter()
            .all(|c| (-0.001..=1.001).contains(c))
    };
    let (mut low, mut high) = (0.0, 1.0);
    if inside(1.0) {
        return [l, a, b];
    }
    for _ in 0..12 {
        let mid = (low + high) / 2.0;
        if inside(mid) { low = mid } else { high = mid }
    }
    [l, a * low, b * low]
}

fn hex(lab: [f32; 3]) -> String {
    let [r, g, b] = linear_rgb(lab).map(|c| {
        let c = c.clamp(0.0, 1.0);
        let c = if c <= 0.003_130_8 {
            12.92 * c
        } else {
            1.055 * c.powf(1.0 / 2.4) - 0.055
        };
        (c * 255.0).round() as u8
    });
    format!("#{r:02x}{g:02x}{b:02x}")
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
    fn lights_a_screen_with_the_arts_vivid_colours() {
        // Mostly dark, with a red and a blue patch.
        let art = RgbImage::from_fn(40, 40, |x, y| match (x < 20, y < 10) {
            (true, true) => Rgb([220, 30, 40]),
            (false, true) => Rgb([30, 80, 230]),
            _ => Rgb([12, 14, 18]),
        });
        let mesh = palette(&art).unwrap().mesh;
        let lab = mesh.clone().map(|hex| oklab(parse(&hex)));
        assert!(lab[0][0] <= 0.17, "a dark base: {}", mesh[0]);
        for glow in &lab[1..] {
            assert!(glow[0] <= 0.51, "white text stays readable: {mesh:?}");
        }
        let hue = |[_, a, b]: [f32; 3]| b.atan2(a).to_degrees();
        assert!(
            lab[1..].iter().any(|g| hue(*g).abs() < 45.0),
            "the red: {mesh:?}"
        );
        assert!(
            lab[1..].iter().any(|g| (hue(*g) + 90.0).abs() < 45.0),
            "the blue: {mesh:?}"
        );
        assert_eq!(hex(oklab([200.0, 120.0, 40.0])), "#c87828");
    }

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
