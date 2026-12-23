const COMMANDS: &[&str] = &[
    "install_source",
    "install_apk",
    "keystore_put",
    "keystore_get",
    "keystore_clear",
    "app_cert_sha256",
    "set_secure",
    "tts_voices",
    "tts_speak",
    "tts_stop",
    "tts_get_voices",
    "media_update",
    "media_poll",
    "media_stop",
    "export_files",
    "share_files",
    "remind_plan",
    "remind_show",
    "remind_take",
    "remind_permission",
    "remind_settings",
    "app_icon",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS).android_path("android").build();
}
