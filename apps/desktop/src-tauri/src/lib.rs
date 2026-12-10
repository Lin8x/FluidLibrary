//! FluidLibrary native shell (Windows, macOS, Linux, Android).
//!
//! The whole app (UI + Rust core compiled to WebAssembly) runs in the system webview.
//! This crate only adds what a browser can't do: private file storage, network calls
//! without CORS limits, and signed in-app updates. There is no background service,
//! no tray icon, and closing the window quits the app.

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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut b = tauri::Builder::default().plugin(tauri_plugin_opener::init()).plugin(tauri_plugin_process::init()).plugin(flnative::init());
    #[cfg(desktop)]
    {
        b = b.plugin(tauri_plugin_updater::Builder::new().build());
    }
    b.setup(|app| {
        update::finish_pending(app.handle());
        Ok(())
    })
    .invoke_handler(tauri::generate_handler![
        load_file,
        save_file,
        save_file_b64,
        load_file_b64,
        delete_file,
        http_request,
        update::install_info,
        update::update_check,
        update::update_download,
        update::update_install,
        update::self_verify,
    ])
    .run(tauri::generate_context!())
    .expect("error while running FluidLibrary");
}
