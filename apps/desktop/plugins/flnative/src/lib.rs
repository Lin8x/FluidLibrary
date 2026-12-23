//! Native helpers. On Android they call `NativePlugin.kt`; on desktop they're no-ops
//! (desktop installs are handled in the app crate).

use serde::{Deserialize, Serialize};
use tauri::plugin::{Builder, TauriPlugin};
use tauri::{Manager, Runtime};

#[derive(Serialize, Deserialize, Default, Debug)]
pub struct Source {
    /// Package name of the store that installed the app (Play, F-Droid, Obtainium...), or empty.
    pub installer: String,
}

#[derive(Serialize, Deserialize, Default, Debug)]
pub struct Value {
    #[serde(default)]
    pub value: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct Path {
    pub path: String,
}

pub struct Native<R: Runtime>(#[allow(dead_code)] Handle<R>);

#[cfg(target_os = "android")]
type Handle<R> = tauri::plugin::PluginHandle<R>;
#[cfg(not(target_os = "android"))]
type Handle<R> = std::marker::PhantomData<fn() -> R>;

impl<R: Runtime> Native<R> {
    #[cfg(target_os = "android")]
    fn run<A: Serialize, T: serde::de::DeserializeOwned>(&self, m: &str, a: A) -> Result<T, String> {
        self.0.run_mobile_plugin(m, a).map_err(|e| e.to_string())
    }
    #[cfg(not(target_os = "android"))]
    fn run<A: Serialize, T: serde::de::DeserializeOwned + Default>(&self, _m: &str, _a: A) -> Result<T, String> {
        Ok(T::default())
    }
    pub fn install_source(&self) -> Result<Source, String> {
        self.run("installSource", ())
    }
    pub fn install_apk(&self, path: String) -> Result<Value, String> {
        self.run("installApk", Path { path })
    }
    pub fn keystore_put(&self, value: String) -> Result<Value, String> {
        self.run("keystorePut", Value { value })
    }
    pub fn keystore_get(&self) -> Result<Value, String> {
        self.run("keystoreGet", ())
    }
    pub fn keystore_clear(&self) -> Result<Value, String> {
        self.run("keystoreClear", ())
    }
    pub fn app_cert_sha256(&self) -> Result<Value, String> {
        self.run("appCertSha256", ())
    }
    pub fn set_secure(&self, on: bool) -> Result<Value, String> {
        self.run("setSecure", serde_json::json!({ "on": on }))
    }
}

/// Read aloud on Android (the WebView has no speechSynthesis). Desktop uses the browser's voices.
#[tauri::command]
async fn tts_voices<R: Runtime>(_app: tauri::AppHandle<R>) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    return _app.native().0.run_mobile_plugin_async("ttsVoices", ()).await.map_err(|e| e.to_string());
    #[cfg(not(target_os = "android"))]
    Ok(serde_json::json!({ "ready": false, "engine": "", "voices": [] }))
}
#[tauri::command]
async fn tts_speak<R: Runtime>(
    _app: tauri::AppHandle<R>,
    text: String,
    rate: f32,
    pitch: Option<f32>,
    volume: Option<f32>,
    lang: Option<String>,
    voice: Option<String>,
) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    return _app
        .native()
        .0
        .run_mobile_plugin_async(
            "ttsSpeak",
            serde_json::json!({ "text": text, "rate": rate, "pitch": pitch.unwrap_or(1.0), "volume": volume.unwrap_or(1.0), "lang": lang, "voice": voice }),
        )
        .await
        .map_err(|e| e.to_string());
    #[cfg(not(target_os = "android"))]
    {
        let _ = (text, rate, pitch, volume, lang, voice);
        Err("no-engine".into())
    }
}
#[tauri::command]
async fn tts_stop<R: Runtime>(_app: tauri::AppHandle<R>) -> Result<(), String> {
    #[cfg(target_os = "android")]
    return _app.native().0.run_mobile_plugin_async::<serde_json::Value>("ttsStop", ()).await.map(|_| ()).map_err(|e| e.to_string());
    #[cfg(not(target_os = "android"))]
    Ok(())
}
#[tauri::command]
async fn tts_get_voices<R: Runtime>(_app: tauri::AppHandle<R>) -> Result<(), String> {
    #[cfg(target_os = "android")]
    return _app.native().0.run_mobile_plugin_async::<serde_json::Value>("ttsGetVoices", ()).await.map(|_| ()).map_err(|e| e.to_string());
    #[cfg(not(target_os = "android"))]
    Ok(())
}

#[derive(Serialize, Deserialize, Default, Debug)]
pub struct MediaArgs {
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub text: String,
    #[serde(default)]
    pub playing: bool,
    #[serde(default)]
    pub bg: bool,
    #[serde(default)]
    pub pip: bool,
}

/// Read-aloud in the background (a media notification and lock-screen controls) and
/// picture-in-picture on Android. Desktop: nothing to do (the web Media Session API covers it).
#[tauri::command]
async fn media_update<R: Runtime>(_app: tauri::AppHandle<R>, title: String, text: String, playing: bool, bg: bool, pip: bool) -> Result<(), String> {
    #[cfg(target_os = "android")]
    return _app
        .native()
        .0
        .run_mobile_plugin_async::<serde_json::Value>("mediaUpdate", MediaArgs { title, text, playing, bg, pip })
        .await
        .map(|_| ())
        .map_err(|e| e.to_string());
    #[cfg(not(target_os = "android"))]
    {
        let _ = (title, text, playing, bg, pip);
        Ok(())
    }
}
#[tauri::command]
async fn media_poll<R: Runtime>(_app: tauri::AppHandle<R>) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    return _app.native().0.run_mobile_plugin_async("mediaPoll", ()).await.map_err(|e| e.to_string());
    #[cfg(not(target_os = "android"))]
    Ok(serde_json::json!({ "action": "" }))
}
#[tauri::command]
async fn media_stop<R: Runtime>(_app: tauri::AppHandle<R>) -> Result<(), String> {
    #[cfg(target_os = "android")]
    return _app.native().0.run_mobile_plugin_async::<serde_json::Value>("mediaStop", ()).await.map(|_| ()).map_err(|e| e.to_string());
    #[cfg(not(target_os = "android"))]
    Ok(())
}

#[derive(Serialize, Deserialize, Default, Debug)]
pub struct OutFile {
    pub name: String,
    #[serde(default)]
    pub mime: String,
    /// base64
    pub data: String,
}

/// Android: save files where the reader picks (one file: a "save as" screen; several: a folder),
/// or hand them to another app with the share sheet. Desktop uses the app's own export_files.
#[tauri::command]
async fn export_files<R: Runtime>(_app: tauri::AppHandle<R>, files: Vec<OutFile>) -> Result<serde_json::Value, String> {
    #[cfg(target_os = "android")]
    return _app.native().0.run_mobile_plugin_async("exportFiles", serde_json::json!({ "files": files })).await.map_err(|e| e.to_string());
    #[cfg(not(target_os = "android"))]
    {
        let _ = files;
        Err("not on this platform".into())
    }
}
#[tauri::command]
async fn share_files<R: Runtime>(_app: tauri::AppHandle<R>, files: Vec<OutFile>) -> Result<(), String> {
    #[cfg(target_os = "android")]
    return _app
        .native()
        .0
        .run_mobile_plugin_async::<serde_json::Value>("shareFiles", serde_json::json!({ "files": files }))
        .await
        .map(|_| ())
        .map_err(|e| e.to_string());
    #[cfg(not(target_os = "android"))]
    {
        let _ = files;
        Err("not on this platform".into())
    }
}

/// Runs one of NativePlugin.kt's commands. Reading reminders: the system's alarm clock shows them, so they come with the app
/// closed. Desktop has its own (remind.rs in the app crate).
#[cfg(target_os = "android")]
async fn android<R: Runtime, T: serde::de::DeserializeOwned>(app: &tauri::AppHandle<R>, m: &str, a: serde_json::Value) -> Result<T, String> {
    app.native().0.run_mobile_plugin_async(m, a).await.map_err(|e| e.to_string())
}
#[cfg(not(target_os = "android"))]
async fn android<R: Runtime, T: serde::de::DeserializeOwned>(_app: &tauri::AppHandle<R>, _m: &str, _a: serde_json::Value) -> Result<T, String> {
    Err("not on this platform".into())
}
#[tauri::command]
async fn remind_plan<R: Runtime>(app: tauri::AppHandle<R>, plan: String, clear: bool) -> Result<(), String> {
    android::<R, serde_json::Value>(&app, "remindPlan", serde_json::json!({ "plan": plan, "clear": clear })).await.map(|_| ())
}
#[tauri::command]
async fn remind_show<R: Runtime>(app: tauri::AppHandle<R>, entry: String) -> Result<(), String> {
    android::<R, serde_json::Value>(&app, "remindShow", serde_json::json!({ "entry": entry })).await.map(|_| ())
}
#[tauri::command]
async fn remind_take<R: Runtime>(app: tauri::AppHandle<R>) -> Result<serde_json::Value, String> {
    android(&app, "remindTake", serde_json::json!({})).await
}
#[tauri::command]
async fn remind_permission<R: Runtime>(app: tauri::AppHandle<R>, ask: bool) -> Result<serde_json::Value, String> {
    android(&app, "remindPermission", serde_json::json!({ "ask": ask })).await
}
#[tauri::command]
async fn remind_settings<R: Runtime>(app: tauri::AppHandle<R>) -> Result<(), String> {
    android::<R, serde_json::Value>(&app, "remindSettings", serde_json::json!({})).await.map(|_| ())
}

/// The app icon on Android: which launcher icon is on, after switching to `id` when one is given.
/// Desktop has its own (icon.rs in the app crate).
#[tauri::command]
async fn app_icon<R: Runtime>(app: tauri::AppHandle<R>, id: Option<String>) -> Result<String, String> {
    android::<R, Value>(&app, "appIcon", serde_json::json!({ "id": id.unwrap_or_default() })).await.map(|v| v.value)
}

pub trait NativeExt<R: Runtime> {
    fn native(&self) -> &Native<R>;
}
impl<R: Runtime, T: Manager<R>> NativeExt<R> for T {
    fn native(&self) -> &Native<R> {
        self.state::<Native<R>>().inner()
    }
}

#[tauri::command]
fn install_source<R: Runtime>(app: tauri::AppHandle<R>) -> Result<Source, String> {
    app.native().install_source()
}
#[tauri::command]
fn install_apk<R: Runtime>(app: tauri::AppHandle<R>, path: String) -> Result<Value, String> {
    app.native().install_apk(path)
}
#[tauri::command]
fn keystore_put<R: Runtime>(app: tauri::AppHandle<R>, value: String) -> Result<(), String> {
    app.native().keystore_put(value).map(|_| ())
}
#[tauri::command]
fn keystore_get<R: Runtime>(app: tauri::AppHandle<R>) -> Result<String, String> {
    app.native().keystore_get().map(|v| v.value)
}
#[tauri::command]
fn keystore_clear<R: Runtime>(app: tauri::AppHandle<R>) -> Result<(), String> {
    app.native().keystore_clear().map(|_| ())
}
#[tauri::command]
fn app_cert_sha256<R: Runtime>(app: tauri::AppHandle<R>) -> Result<String, String> {
    app.native().app_cert_sha256().map(|v| v.value)
}
#[tauri::command]
fn set_secure<R: Runtime>(app: tauri::AppHandle<R>, on: bool) -> Result<(), String> {
    app.native().set_secure(on).map(|_| ())
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("flnative")
        .invoke_handler(tauri::generate_handler![
            install_source,
            install_apk,
            keystore_put,
            keystore_get,
            keystore_clear,
            app_cert_sha256,
            set_secure,
            tts_voices,
            tts_speak,
            tts_stop,
            tts_get_voices,
            media_update,
            media_poll,
            media_stop,
            export_files,
            share_files,
            remind_plan,
            remind_show,
            remind_take,
            remind_permission,
            remind_settings,
            app_icon
        ])
        .setup(|app, _api| {
            #[cfg(target_os = "android")]
            let h = _api.register_android_plugin("io.github.lin8x.fluidlibrary.flnative", "NativePlugin")?;
            #[cfg(not(target_os = "android"))]
            let h = std::marker::PhantomData;
            app.manage(Native::<R>(h));
            Ok(())
        })
        .build()
}
