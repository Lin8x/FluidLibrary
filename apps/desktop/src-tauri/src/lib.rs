//! FluidLibrary native shell (Windows, macOS, Linux, Android).
//!
//! The whole app (UI + Rust core compiled to WebAssembly) runs in the system webview.
//! This crate only adds what a browser can't do: private file storage, network calls
//! without CORS limits, reading reminders, and signed in-app updates. There is no background
//! service, no tray icon, and closing the window quits the app.

#[cfg(desktop)]
mod icon;
#[cfg(desktop)]
mod remind;
mod update;

use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::time::Duration;
use tauri::{AppHandle, Manager};

/// Files the webview may read and write in the app's private data folder: the library file,
/// the device key, and book files named by their SHA-256.
fn allowed(name: &str) -> bool {
    name == "library.fll"
        || name == "device.key"
        || name.strip_prefix("books/").is_some_and(|h| h.len() == 64 && h.bytes().all(|c| c.is_ascii_hexdigit() && !c.is_ascii_uppercase()))
}

fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let d = app.path().app_data_dir().map_err(|e| e.to_string())?;
    std::fs::create_dir_all(d.join("books")).map_err(|e| e.to_string())?;
    Ok(d)
}

/// Raw bytes back to the webview (no JSON number arrays, so big books load fast).
#[tauri::command]
fn load_file(app: AppHandle, name: String) -> Result<tauri::ipc::Response, String> {
    if !allowed(&name) {
        return Err("not allowed".into());
    }
    match std::fs::read(data_dir(&app)?.join(&name)) {
        Ok(b) => Ok(tauri::ipc::Response::new(b)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(tauri::ipc::Response::new(Vec::new())),
        Err(e) => Err(e.to_string()),
    }
}

fn write_atomic(app: &AppHandle, name: &str, b: &[u8]) -> Result<(), String> {
    if !allowed(name) {
        return Err("not allowed".into());
    }
    let dir = data_dir(app)?;
    let p = dir.join(name);
    let tmp = dir.join(format!("{name}.tmp"));
    {
        use std::io::Write;
        let mut f = std::fs::File::create(&tmp).map_err(|e| e.to_string())?;
        f.write_all(b).map_err(|e| e.to_string())?;
        f.sync_all().map_err(|e| e.to_string())?;
    }
    std::fs::rename(&tmp, &p).map_err(|e| e.to_string())
}

/// Atomic write (temp file + rename), so a crash mid-save never corrupts the library.
/// The bytes arrive as the raw request body; the file name is in the `x-name` header.
/// (Android's IPC can't carry raw bodies, so it uses `save_file_b64`.)
#[tauri::command]
fn save_file(app: AppHandle, request: tauri::ipc::Request<'_>) -> Result<(), String> {
    let name = request.headers().get("x-name").and_then(|v| v.to_str().ok()).unwrap_or("").to_string();
    match request.body() {
        tauri::ipc::InvokeBody::Raw(b) => write_atomic(&app, &name, b),
        tauri::ipc::InvokeBody::Json(_) => Err("expected raw bytes".into()),
    }
}

/// The same, with the bytes as base64 in a JSON argument.
#[tauri::command]
fn save_file_b64(app: AppHandle, name: String, data: String) -> Result<(), String> {
    use base64::Engine;
    let b = base64::engine::general_purpose::STANDARD.decode(data.as_bytes()).map_err(|_| "invalid base64".to_string())?;
    write_atomic(&app, &name, &b)
}

/// Reading as base64, for Android.
#[tauri::command]
fn load_file_b64(app: AppHandle, name: String) -> Result<String, String> {
    use base64::Engine;
    if !allowed(&name) {
        return Err("not allowed".into());
    }
    match std::fs::read(data_dir(&app)?.join(&name)) {
        Ok(b) => Ok(base64::engine::general_purpose::STANDARD.encode(b)),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(String::new()),
        Err(e) => Err(e.to_string()),
    }
}

// ---------- big files in pieces ----------
// A book can be hundreds of megabytes. Sending it in one IPC message (worse: as one base64
// string on Android) needs several copies of it in memory at once and crashes the webview.
// These move it in pieces instead: begin, append..., commit (atomic rename), and ranged reads.

fn part_path(app: &AppHandle, name: &str) -> Result<PathBuf, String> {
    if !allowed(name) {
        return Err("not allowed".into());
    }
    Ok(data_dir(app)?.join(format!("{name}.part")))
}

fn append_part(app: &AppHandle, name: &str, b: &[u8]) -> Result<(), String> {
    use std::io::Write;
    let mut f = std::fs::OpenOptions::new().append(true).open(part_path(app, name)?).map_err(|e| e.to_string())?;
    f.write_all(b).map_err(|e| e.to_string())
}

#[tauri::command]
fn file_begin(app: AppHandle, name: String) -> Result<(), String> {
    std::fs::File::create(part_path(&app, &name)?).map(|_| ()).map_err(|e| e.to_string())
}

/// One piece as the raw request body (desktop); the name is in the `x-name` header.
#[tauri::command]
fn file_append(app: AppHandle, request: tauri::ipc::Request<'_>) -> Result<(), String> {
    let name = request.headers().get("x-name").and_then(|v| v.to_str().ok()).unwrap_or("").to_string();
    match request.body() {
        tauri::ipc::InvokeBody::Raw(b) => append_part(&app, &name, b),
        tauri::ipc::InvokeBody::Json(_) => Err("expected raw bytes".into()),
    }
}

/// One piece as base64 (Android, whose IPC has no raw bodies).
#[tauri::command]
fn file_append_b64(app: AppHandle, name: String, data: String) -> Result<(), String> {
    use base64::Engine;
    let b = base64::engine::general_purpose::STANDARD.decode(data.as_bytes()).map_err(|_| "invalid base64".to_string())?;
    append_part(&app, &name, &b)
}

#[tauri::command]
fn file_commit(app: AppHandle, name: String) -> Result<(), String> {
    let part = part_path(&app, &name)?;
    std::fs::File::open(&part).and_then(|f| f.sync_all()).map_err(|e| e.to_string())?;
    std::fs::rename(&part, data_dir(&app)?.join(&name)).map_err(|e| e.to_string())
}

/// Size in bytes, or 0 when the file isn't there.
#[tauri::command]
fn file_size(app: AppHandle, name: String) -> Result<u64, String> {
    if !allowed(&name) {
        return Err("not allowed".into());
    }
    match std::fs::metadata(data_dir(&app)?.join(&name)) {
        Ok(m) => Ok(m.len()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(0),
        Err(e) => Err(e.to_string()),
    }
}

fn read_range(app: &AppHandle, name: &str, offset: u64, len: u64) -> Result<Vec<u8>, String> {
    use std::io::{Read, Seek, SeekFrom};
    if !allowed(name) {
        return Err("not allowed".into());
    }
    let mut f = std::fs::File::open(data_dir(app)?.join(name)).map_err(|e| e.to_string())?;
    f.seek(SeekFrom::Start(offset)).map_err(|e| e.to_string())?;
    let mut b = Vec::with_capacity(len.min(64 << 20) as usize);
    f.take(len.min(64 << 20)).read_to_end(&mut b).map_err(|e| e.to_string())?;
    Ok(b)
}

#[tauri::command]
fn file_read(app: AppHandle, name: String, offset: u64, len: u64) -> Result<tauri::ipc::Response, String> {
    read_range(&app, &name, offset, len).map(tauri::ipc::Response::new)
}

#[tauri::command]
fn file_read_b64(app: AppHandle, name: String, offset: u64, len: u64) -> Result<String, String> {
    use base64::Engine;
    read_range(&app, &name, offset, len).map(|b| base64::engine::general_purpose::STANDARD.encode(b))
}

#[tauri::command]
fn delete_file(app: AppHandle, name: String) -> Result<(), String> {
    if !allowed(&name) {
        return Err("not allowed".into());
    }
    match std::fs::remove_file(data_dir(&app)?.join(&name)) {
        Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e.to_string()),
        _ => Ok(()),
    }
}

#[derive(Deserialize)]
struct HttpReq {
    url: String,
    method: Option<String>,
    headers: Option<std::collections::HashMap<String, String>>,
    body: Option<String>,
}

#[derive(Serialize)]
struct HttpRes {
    status: u16,
    body: String,
}

pub(crate) fn client() -> reqwest::Client {
    reqwest::Client::builder()
        .user_agent(concat!("FluidLibrary/", env!("CARGO_PKG_VERSION")))
        .https_only(true)
        .timeout(Duration::from_secs(60))
        .build()
        .expect("http client")
}

/// HTTPS requests for book details (Open Library, Google Books). Only GETs of public data.
#[tauri::command]
async fn http_request(req: HttpReq) -> Result<HttpRes, String> {
    if !req.url.starts_with("https://") {
        return Err("Only https:// is allowed".into());
    }
    let method = reqwest::Method::from_bytes(req.method.as_deref().unwrap_or("GET").as_bytes()).map_err(|e| e.to_string())?;
    let mut r = client().request(method, &req.url);
    for (k, v) in req.headers.unwrap_or_default() {
        r = r.header(k, v);
    }
    if let Some(b) = req.body {
        r = r.body(b);
    }
    let res = r.send().await.map_err(|e| format!("Network error: {}", e.without_url()))?;
    Ok(HttpRes { status: res.status().as_u16(), body: res.text().await.map_err(|e| e.to_string())? })
}

#[derive(Serialize)]
struct RangeRes {
    status: u16,
    /// The whole file's size (0 if the server didn't say)
    total: u64,
    /// base64
    data: String,
}

/// Download a piece of a file (a translation language pack, which can be 30 MB): bytes `start` to
/// `start + len`. The web view can't fetch these itself (the host doesn't allow browsers), and
/// pieces keep each IPC message small and let the progress bar move.
#[tauri::command]
async fn http_get_range(url: String, start: u64, len: u64) -> Result<RangeRes, String> {
    if !url.starts_with("https://") {
        return Err("Only https:// is allowed".into());
    }
    get_range(client().get(&url), start, len).await
}

async fn get_range(req: reqwest::RequestBuilder, start: u64, len: u64) -> Result<RangeRes, String> {
    use base64::Engine;
    let len = len.clamp(1, 8 * 1024 * 1024);
    let res = req.header("range", format!("bytes={}-{}", start, start + len - 1)).send().await.map_err(|e| format!("Network error: {}", e.without_url()))?;
    let status = res.status().as_u16();
    let enc = |b: &[u8]| base64::engine::general_purpose::STANDARD.encode(b);
    if status == 416 {
        // Asked past the end: nothing more to send.
        return Ok(RangeRes { status: 200, total: start, data: String::new() });
    }
    if status == 206 {
        // "bytes 0-4194303/31561787": the whole size is after the slash.
        let total =
            res.headers().get("content-range").and_then(|v| v.to_str().ok()).and_then(|v| v.rsplit('/').next()).and_then(|v| v.parse().ok()).unwrap_or(0);
        let body = res.bytes().await.map_err(|e| e.to_string())?;
        return Ok(RangeRes { status, total, data: enc(&body) });
    }
    if status >= 400 {
        return Ok(RangeRes { status, total: 0, data: String::new() });
    }
    // A server that ignores ranges sends the whole file: hand back only the piece asked for.
    let body = res.bytes().await.map_err(|e| e.to_string())?;
    let from = (start as usize).min(body.len());
    let to = from.saturating_add(len as usize).min(body.len());
    Ok(RangeRes { status, total: body.len() as u64, data: enc(&body[from..to]) })
}

// ---------- Find online for free: catalogs, web pages and book files ----------
// The reader's own sources can be plain http:// (a Calibre server at home), so these allow http too.
// They only ever GET what the reader asked for, with the sign-in the reader gave for that source.

fn web_client() -> reqwest::Client {
    reqwest::Client::builder()
        .user_agent(concat!("FluidLibrary/", env!("CARGO_PKG_VERSION"), " (ebook reader; +https://github.com/Lin8x/FluidLibrary)"))
        .timeout(Duration::from_secs(90))
        .redirect(reqwest::redirect::Policy::limited(8))
        .build()
        .expect("http client")
}

fn web_req(url: &str, headers: Option<std::collections::HashMap<String, String>>) -> Result<reqwest::RequestBuilder, String> {
    if !(url.starts_with("https://") || url.starts_with("http://")) {
        return Err("Only web addresses (https:// or http://) can be opened".into());
    }
    let mut r = web_client().get(url);
    for (k, v) in headers.unwrap_or_default() {
        r = r.header(k, v);
    }
    Ok(r)
}

#[derive(Serialize)]
struct WebRes {
    status: u16,
    /// Where the request ended up after redirects (links on the page are relative to this)
    url: String,
    #[serde(rename = "type")]
    content_type: String,
    body: String,
}

/// A catalog or a web page, as text (at most 8 MB).
#[tauri::command]
async fn web_get(url: String, headers: Option<std::collections::HashMap<String, String>>) -> Result<WebRes, String> {
    let res = web_req(&url, headers)?.send().await.map_err(|e| format!("Network error: {}", e.without_url()))?;
    let status = res.status().as_u16();
    let final_url = res.url().to_string();
    let content_type = res.headers().get("content-type").and_then(|v| v.to_str().ok()).unwrap_or("").to_string();
    let bytes = res.bytes().await.map_err(|e| e.to_string())?;
    let body = String::from_utf8_lossy(&bytes[..bytes.len().min(8 * 1024 * 1024)]).into_owned();
    Ok(WebRes { status, url: final_url, content_type, body })
}

/// A piece of a book file, like http_get_range, for the reader's own sources.
#[tauri::command]
async fn web_get_range(url: String, start: u64, len: u64, headers: Option<std::collections::HashMap<String, String>>) -> Result<RangeRes, String> {
    get_range(web_req(&url, headers)?, start, len).await
}

#[derive(serde::Deserialize)]
struct OutFile {
    name: String,
    /// base64
    data: String,
}

/// Save files the reader exports (custom voices) where they choose: the system's save dialog for one
/// file, a folder picker for several. Returns how many were saved (0 if they cancelled). The path
/// never comes from the web view, only from the dialog. (Android: flnative's export_files.)
#[tauri::command]
async fn export_files(app: AppHandle, files: Vec<OutFile>) -> Result<u32, String> {
    #[cfg(desktop)]
    {
        use base64::Engine;
        use tauri_plugin_dialog::DialogExt;
        let dec = |s: &str| base64::engine::general_purpose::STANDARD.decode(s.as_bytes()).map_err(|_| "invalid data".to_string());
        let clean =
            |n: &str| std::path::Path::new(n).file_name().map(|s| s.to_string_lossy().to_string()).filter(|s| !s.is_empty()).unwrap_or_else(|| "export".into());
        if files.len() == 1 {
            let f = &files[0];
            let name = clean(&f.name);
            let ext = name.rsplit_once('.').map(|x| x.1.to_string()).unwrap_or_default();
            let mut d = app.dialog().file().set_file_name(&name);
            if !ext.is_empty() {
                d = d.add_filter(ext.to_uppercase(), &[ext.as_str()]);
            }
            let Some(p) = d.blocking_save_file() else { return Ok(0) };
            let path = p.into_path().map_err(|e| e.to_string())?;
            std::fs::write(path, dec(&f.data)?).map_err(|e| e.to_string())?;
            return Ok(1);
        }
        let Some(dir) = app.dialog().file().blocking_pick_folder() else { return Ok(0) };
        let dir = dir.into_path().map_err(|e| e.to_string())?;
        for f in &files {
            std::fs::write(dir.join(clean(&f.name)), dec(&f.data)?).map_err(|e| e.to_string())?;
        }
        Ok(files.len() as u32)
    }
    #[cfg(mobile)]
    {
        let _ = (app, files);
        Err("not on this platform".into())
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut b = tauri::Builder::default().plugin(tauri_plugin_opener::init()).plugin(tauri_plugin_process::init()).plugin(flnative::init());
    #[cfg(desktop)]
    {
        b = b.plugin(tauri_plugin_updater::Builder::new().build()).plugin(tauri_plugin_dialog::init());
    }
    b.setup(|app| {
        update::finish_pending(app.handle());
        #[cfg(desktop)]
        {
            remind::start(app.handle());
            icon::start(app.handle());
        }
        Ok(())
    })
    .invoke_handler(tauri::generate_handler![
        load_file,
        save_file,
        save_file_b64,
        load_file_b64,
        file_begin,
        file_append,
        file_append_b64,
        file_commit,
        file_size,
        file_read,
        file_read_b64,
        delete_file,
        http_request,
        http_get_range,
        web_get,
        web_get_range,
        export_files,
        #[cfg(desktop)]
        icon::app_icon,
        #[cfg(desktop)]
        icon::set_app_icon,
        #[cfg(desktop)]
        remind::remind_plan,
        #[cfg(desktop)]
        remind::remind_show,
        update::install_info,
        update::update_check,
        update::update_download,
        update::update_install,
        update::self_verify,
    ])
    .run(tauri::generate_context!())
    .expect("error while running FluidLibrary");
}
