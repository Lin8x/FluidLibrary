//! Reading reminders on the desktop. The UI works out which reminders are due and when
//! (web/src/lib/reminders.ts); this keeps the clock, because a hidden webview's timers can stall,
//! and shows the system notification. It runs only while the app is open: closing the window
//! quits the app, and there's no background service.

use serde::{Deserialize, Serialize};
use std::sync::{Condvar, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager};

/// One reminder. Only what's needed to show it: the UI keeps the rest.
#[derive(Deserialize, Clone, Debug)]
pub struct Entry {
    id: String,
    /// Milliseconds since 1970
    at: u64,
    title: String,
    body: String,
    /// The book it opens, or empty
    book: String,
    /// The label of the button that opens it
    go: String,
    #[serde(default)]
    alt: Vec<serde_json::Value>,
}

/// What the reader pressed, sent to the UI.
#[derive(Serialize, Clone)]
struct Pressed {
    action: String,
    id: String,
    book: String,
}

#[derive(Default)]
pub struct Plan {
    entries: Mutex<Vec<Entry>>,
    changed: Condvar,
}

/// A reminder that comes due while the computer sleeps is still worth showing for this long.
const LATE_MS: u64 = 30 * 60 * 1000;

fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

/// Take everything due out of the plan and return the one to show: the latest, if it isn't stale.
fn take_due(entries: &mut Vec<Entry>, now: u64) -> Option<Entry> {
    let due = entries.iter().filter(|e| e.at <= now).max_by_key(|e| e.at).cloned();
    entries.retain(|e| e.at > now);
    due.filter(|e| now - e.at < LATE_MS)
}

/// How long to wait: until the next one, but at most 30 seconds, so sleep and clock changes don't matter.
fn wait_ms(entries: &[Entry], now: u64) -> u64 {
    entries.iter().map(|e| e.at.saturating_sub(now)).min().unwrap_or(u64::MAX).clamp(50, 30_000)
}

pub fn start(app: &AppHandle) {
    app.manage(Plan::default());
    let app = app.clone();
    std::thread::spawn(move || {
        let plan = app.state::<Plan>();
        let mut l = plan.entries.lock().unwrap_or_else(|e| e.into_inner());
        loop {
            if l.is_empty() {
                // Nothing planned: sleep without waking up until there is.
                l = plan.changed.wait(l).unwrap_or_else(|e| e.into_inner());
                continue;
            }
            if let Some(e) = take_due(&mut l, now_ms()) {
                drop(l);
                let _ = app.emit("fl-remind-shown", &e.id);
                let _ = show(&app, e);
                l = plan.entries.lock().unwrap_or_else(|e| e.into_inner());
                continue;
            }
            let w = Duration::from_millis(wait_ms(&l, now_ms()));
            l = plan.changed.wait_timeout(l, w).unwrap_or_else(|e| e.into_inner()).0;
        }
    });
}

#[tauri::command]
pub fn remind_plan(app: AppHandle, plan: Vec<Entry>) {
    let p = app.state::<Plan>();
    *p.entries.lock().unwrap_or_else(|e| e.into_inner()) = plan;
    p.changed.notify_all();
}

/// Show one now ("Send a test", "Another one").
#[tauri::command]
pub async fn remind_show(app: AppHandle, entry: Entry) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || show(&app, entry)).await.map_err(|e| e.to_string())?
}

fn pressed(app: &AppHandle, action: &str, e: &Entry) {
    if action == "read" {
        if let Some(w) = app.get_webview_window("main") {
            let _ = w.unminimize();
            let _ = w.show();
            let _ = w.set_focus();
        }
    }
    let _ = app.emit("fl-remind", Pressed { action: action.into(), id: e.id.clone(), book: e.book.clone() });
}

/// The buttons, as (action, label). Tapping the notification itself is "read".
fn buttons(e: &Entry) -> Vec<(&'static str, String)> {
    let mut b = vec![("read", e.go.clone())];
    if !e.alt.is_empty() {
        b.push(("next", "Another one".into()));
    }
    b.push(("later", "In an hour".into()));
    b.push(("skip", "Not today".into()));
    b
}

#[cfg(target_os = "linux")]
fn show(app: &AppHandle, e: Entry) -> Result<(), String> {
    let mut n = notify_rust::Notification::new();
    // Notification bodies may contain markup on Linux, and a book's title is just text.
    let body = e.body.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;");
    n.appname("FluidLibrary").summary(&e.title).body(&body).icon("fluidlibrary").action("default", "Open");
    for (a, l) in buttons(&e) {
        n.action(a, &l);
    }
    let h = n.show().map_err(|x| x.to_string())?;
    let app = app.clone();
    std::thread::spawn(move || {
        h.wait_for_action(|a| match a {
            "default" => pressed(&app, "read", &e),
            "read" | "next" | "later" | "skip" => pressed(&app, a, &e),
            _ => {}
        });
    });
    Ok(())
}

#[cfg(target_os = "macos")]
fn show(_app: &AppHandle, e: Entry) -> Result<(), String> {
    notify_rust::Notification::new().summary(&e.title).body(&e.body).show().map(|_| ()).map_err(|x| x.to_string())
}

#[cfg(windows)]
fn show(app: &AppHandle, e: Entry) -> Result<(), String> {
    use tauri_winrt_notification::Toast;
    // Windows shows notifications only for apps it knows by an ID. The installer registers one with
    // the Start menu shortcut; the portable version has none, so make sure it's there.
    let id = app.config().identifier.clone();
    if let Ok(k) = windows_registry::CURRENT_USER.create(format!("Software\\Classes\\AppUserModelId\\{id}")) {
        let _ = k.set_string("DisplayName", "FluidLibrary");
    }
    let mut t = Toast::new(&id).title(&e.title).text1(&e.body);
    for (a, l) in buttons(&e) {
        t = t.add_button(&l, a);
    }
    let app = app.clone();
    t.on_activated(move |a| {
        let a = a.unwrap_or_default();
        pressed(&app, if a.is_empty() { "read" } else { &a }, &e);
        Ok(())
    })
    .show()
    .map_err(|x| x.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn e(id: &str, at: u64) -> Entry {
        Entry { id: id.into(), at, title: String::new(), body: String::new(), book: String::new(), go: "Read now".into(), alt: vec![] }
    }

    #[test]
    fn shows_only_the_latest_due_and_keeps_the_rest() {
        let mut l = vec![e("a", 1000), e("b", 2000), e("c", 9000)];
        assert_eq!(take_due(&mut l, 2500).unwrap().id, "b");
        assert_eq!(l.iter().map(|x| x.id.as_str()).collect::<Vec<_>>(), ["c"]);
        assert!(take_due(&mut l, 2600).is_none());
    }

    #[test]
    fn drops_reminders_missed_during_a_long_sleep() {
        let mut l = vec![e("a", 1000)];
        assert!(take_due(&mut l, 1000 + LATE_MS).is_none());
        assert!(l.is_empty());
    }

    #[test]
    fn waits_until_the_next_one_but_never_long() {
        assert_eq!(wait_ms(&[e("a", 5000)], 1000), 4000);
        assert_eq!(wait_ms(&[e("a", 5_000_000)], 1000), 30_000);
        assert_eq!(wait_ms(&[e("a", 1000)], 1000), 50);
    }

    #[test]
    fn offers_another_book_only_when_there_is_one() {
        let mut x = e("a", 1);
        assert_eq!(buttons(&x).iter().map(|b| b.0).collect::<Vec<_>>(), ["read", "later", "skip"]);
        x.alt = vec![serde_json::json!({})];
        assert_eq!(buttons(&x).iter().map(|b| b.0).collect::<Vec<_>>(), ["read", "next", "later", "skip"]);
    }
}
