//! The app icon people pick in Settings › Appearance (Windows, macOS, Linux).
//!
//! The window and taskbar icon change right away and again at every start. On Linux the icon theme in
//! the user's own data folder is updated too, so the app menu follows; system files are never touched.
//! (Android switches launcher aliases instead: flnative's `app_icon`.)

use base64::Engine;
use serde::Deserialize;
use std::path::{Path, PathBuf};
use tauri::{AppHandle, Manager};

const DEFAULT: &str = "default";

#[derive(Deserialize)]
pub struct Png {
    size: u32,
    /// base64
    data: String,
}

fn valid_id(id: &str) -> bool {
    !id.is_empty() && id.len() <= 24 && id.bytes().all(|c| c.is_ascii_lowercase() || c == b'-')
}

fn dir(app: &AppHandle) -> Result<PathBuf, String> {
    Ok(app.path().app_data_dir().map_err(|e| e.to_string())?.join("app-icon"))
}

fn current(dir: &Path) -> String {
    std::fs::read_to_string(dir.join("id")).ok().filter(|s| valid_id(s)).unwrap_or_else(|| DEFAULT.into())
}

fn set_window(app: &AppHandle, png: &[u8]) -> Result<(), String> {
    let img = tauri::image::Image::from_bytes(png).map_err(|e| e.to_string())?;
    for w in app.webview_windows().values() {
        w.set_icon(img.clone()).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// The saved pictures: PNGs by size, with the SVG as size 0.
fn saved(dir: &Path) -> Vec<(u32, Vec<u8>)> {
    let Ok(rd) = std::fs::read_dir(dir) else { return Vec::new() };
    rd.flatten()
        .filter_map(|e| {
            let name = e.file_name().into_string().ok()?;
            let size = if name == "0.svg" { 0 } else { name.strip_suffix(".png")?.parse().ok()? };
            Some((size, std::fs::read(e.path()).ok()?))
        })
        .collect()
}

/// At startup: put the picked icon back. The default needs nothing.
pub fn start(app: &AppHandle) {
    let Ok(d) = dir(app) else { return };
    if current(&d) == DEFAULT {
        return;
    }
    let pngs = saved(&d);
    if let Some((_, b)) = pngs.iter().max_by_key(|p| p.0) {
        let _ = set_window(app, b);
    }
    // An update may have put the default icon back in the theme.
    #[cfg(target_os = "linux")]
    if let Some(home) = theme::data_home() {
        let _ = theme::apply(&home, &d.join("theme"), &pngs, false);
    }
}

#[tauri::command]
pub fn app_icon(app: AppHandle) -> Result<String, String> {
    Ok(current(&dir(&app)?))
}

#[tauri::command]
pub fn set_app_icon(app: AppHandle, id: String, pngs: Vec<Png>, svg: String) -> Result<(), String> {
    if !valid_id(&id) || pngs.is_empty() || pngs.len() > 16 || svg.len() > 100_000 || !(svg.is_empty() || svg.starts_with("<svg ")) {
        return Err("invalid icon".into());
    }
    let mut list = Vec::new();
    for p in pngs {
        let b = base64::engine::general_purpose::STANDARD.decode(p.data.as_bytes()).map_err(|_| "invalid icon")?;
        if !b.starts_with(b"\x89PNG\r\n\x1a\n") || b.len() > 2_000_000 || !(16..=512).contains(&p.size) {
            return Err("invalid icon".into());
        }
        list.push((p.size, b));
    }
    let largest = list.iter().max_by_key(|p| p.0).ok_or("invalid icon")?;
    set_window(&app, &largest.1)?;
    if !svg.is_empty() {
        list.push((0, svg.into_bytes()));
    }
    let d = dir(&app)?;
    std::fs::create_dir_all(&d).map_err(|e| e.to_string())?;
    #[cfg(target_os = "linux")]
    if let Some(home) = theme::data_home() {
        theme::apply(&home, &d.join("theme"), &list, id == DEFAULT)?;
    }
    for (n, b) in &list {
        std::fs::write(d.join(if *n == 0 { "0.svg".into() } else { format!("{n}.png") }), b).map_err(|e| e.to_string())?;
    }
    std::fs::write(d.join("id"), id).map_err(|e| e.to_string())
}

#[cfg(target_os = "linux")]
mod theme {
    use std::collections::BTreeSet;
    use std::path::{Path, PathBuf};

    /// Every file a size has in the icon theme; 0 is the SVG. The .deb and .rpm call the icon
    /// "fluidlibrary", everything else uses the app ID.
    fn places(size: u32) -> Vec<String> {
        let mut out = Vec::new();
        for name in ["io.github.lin8x.fluidlibrary", "fluidlibrary"] {
            match size {
                0 => out.push(format!("scalable/apps/{name}.svg")),
                n => out.push(format!("{n}x{n}/apps/{name}.png")),
            }
            if size == 256 {
                out.push(format!("256x256@2/apps/{name}.png")); // where the .deb puts it for sharp screens
            }
        }
        out
    }

    /// The user's data folder, or None in a sandbox (Flatpak, Snap), where the menu can't see it.
    pub fn data_home() -> Option<PathBuf> {
        if std::env::var_os("FLATPAK_ID").is_some() || std::env::var_os("SNAP").is_some() {
            return None;
        }
        let abs = |v: &str| std::env::var_os(v).map(PathBuf::from).filter(|p| p.is_absolute());
        abs("XDG_DATA_HOME").or_else(|| abs("HOME").map(|h| h.join(".local/share")))
    }

    /// Put the pictures in the user's icon theme. `added` is a small file that remembers which files we
    /// added, so going back to the default removes exactly those. Files that were already there
    /// (install.sh puts them in the same place) get the default picture back instead.
    pub fn apply(home: &Path, added: &Path, pics: &[(u32, Vec<u8>)], default: bool) -> Result<(), String> {
        let err = |e: std::io::Error| e.to_string();
        let hicolor = home.join("icons/hicolor");
        let mut ours: BTreeSet<String> = std::fs::read_to_string(added).unwrap_or_default().lines().map(String::from).collect();
        for (place, b) in pics.iter().flat_map(|(n, b)| places(*n).into_iter().map(move |p| (p, b))) {
            let file = hicolor.join(&place);
            if default {
                if ours.contains(&place) {
                    let _ = std::fs::remove_file(&file);
                } else if file.exists() {
                    std::fs::write(&file, b).map_err(err)?;
                }
                continue;
            }
            if std::fs::read(&file).is_ok_and(|old| old == *b) {
                continue;
            }
            if !file.exists() {
                ours.insert(place);
            }
            if let Some(dir) = file.parent() {
                std::fs::create_dir_all(dir).map_err(err)?;
            }
            std::fs::write(&file, b).map_err(err)?;
        }
        if default {
            ours.clear();
        }
        if let Some(p) = added.parent() {
            std::fs::create_dir_all(p).map_err(err)?;
        }
        std::fs::write(added, ours.iter().map(|p| format!("{p}\n")).collect::<String>()).map_err(err)?;
        // Desktops notice a changed theme by the folder's date.
        if let Ok(f) = std::fs::File::open(&hicolor) {
            let _ = f.set_modified(std::time::SystemTime::now());
        }
        Ok(())
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn switching_back_leaves_the_theme_as_it_was() {
            let tmp = std::env::temp_dir().join(format!("fl-icon-{}", std::process::id()));
            let _ = std::fs::remove_dir_all(&tmp);
            let at = |n: u32| tmp.join("icons/hicolor").join(&places(n)[0]);
            let added = tmp.join("app/theme");
            // install.sh had already put a 256 px icon here
            std::fs::create_dir_all(at(256).parent().unwrap()).unwrap();
            std::fs::write(at(256), b"default256").unwrap();
            let set = |s: &str| vec![(0, b"<svg ".to_vec()), (48, format!("{s}48").into_bytes()), (256, format!("{s}256").into_bytes())];

            apply(&tmp, &added, &set("dark"), false).unwrap();
            apply(&tmp, &added, &set("ruby"), false).unwrap();
            assert_eq!(std::fs::read(at(48)).unwrap(), b"ruby48");
            assert_eq!(std::fs::read(at(256)).unwrap(), b"ruby256");

            apply(&tmp, &added, &set("default"), true).unwrap();
            assert!(!at(48).exists() && !at(0).exists());
            assert_eq!(std::fs::read(at(256)).unwrap(), b"default256");
            std::fs::remove_dir_all(&tmp).unwrap();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::valid_id;

    #[test]
    fn icon_names_cant_be_paths() {
        assert!(valid_id("ocean"));
        for bad in ["", "../x", "a/b", "A", "x.png"] {
            assert!(!valid_id(bad), "{bad}");
        }
    }
}
