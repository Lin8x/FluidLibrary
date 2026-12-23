//! The app facade every platform talks to: one JSON command interface (`call`), so the
//! WebAssembly and native bindings stay a few lines each.
//!
//! Everything lives in a replicated [`Store`] of entities:
//! `book`, `shelf`, `hl` (highlights and notes), `bm` (bookmarks), `ink` (drawings, one per
//! page), `session` (reading time) and `setting`. The library file on disk is compressed and
//! sealed with the device key (XChaCha20-Poly1305), so it's never readable on its own.

use crate::store::Store;
use serde::{Deserialize, Serialize};
use serde_json::{json, Map, Value};

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
pub struct SyncCfg {
    pub server: String,
    /// Base64 library sync key (shared by linked devices, never sent to the server).
    pub key: String,
    /// This device's id and token on the server.
    pub device: String,
    pub token: String,
    pub last_ok_ms: u64,
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(default)]
struct State {
    store: Store,
    sync: SyncCfg,
}

pub struct App {
    st: State,
    key: Option<[u8; 32]>,
    dirty: bool,
}

const FILE_CONTEXT: &[u8] = b"fluidlibrary library v1";
pub const KINDS: &[&str] = &["book", "shelf", "hl", "bm", "ink", "session", "setting"];

fn err(e: impl std::fmt::Display) -> Value {
    json!({ "error": e.to_string() })
}
fn s<'a>(v: &'a Value, k: &str) -> &'a str {
    v.get(k).and_then(|x| x.as_str()).unwrap_or("")
}
fn n(v: &Value, k: &str) -> u64 {
    v.get(k).and_then(|x| x.as_f64()).map(|f| f.max(0.0) as u64).unwrap_or(0)
}
fn obj(v: &Value, k: &str) -> Map<String, Value> {
    v.get(k).and_then(|x| x.as_object()).cloned().unwrap_or_default()
}

pub fn new_id() -> String {
    crate::rand_hex(8)
}

impl App {
    /// Open the library from its saved bytes (or start an empty one). `key` is the device key
    /// that seals the file; without one the file is only compressed (tests and the CLI).
    pub fn new(data: Option<&[u8]>, key: Option<&[u8]>, node: u64) -> Result<App, String> {
        let key: Option<[u8; 32]> = match key {
            Some(k) if k.len() == 32 => Some(k.try_into().unwrap()),
            Some(k) if !k.is_empty() => return Err("The device key has the wrong length".into()),
            _ => None,
        };
        let st = match data {
            Some(b) if !b.is_empty() => {
                let z = if crate::crypto::is_envelope(b) {
                    let k = key.ok_or("This library is locked with a device key that's missing")?;
                    crate::crypto::open(&crate::crypto::subkey(&k, "library file"), b, FILE_CONTEXT)
                        .map_err(|_| "The library file couldn't be decrypted with this device's key")?
                } else {
                    b.to_vec()
                };
                let json = crate::decompress(&z)?;
                let mut st: State = serde_json::from_slice(&json).map_err(|e| format!("The library file is damaged: {e}"))?;
                st.store.node = node;
                st.store.clock.n = node;
                st
            }
            _ => State { store: Store::new(node), sync: SyncCfg::default() },
        };
        Ok(App { st, key, dirty: false })
    }

    /// Bytes to save, or `None` when nothing changed since the last call.
    pub fn take_data(&mut self) -> Option<Vec<u8>> {
        if !self.dirty {
            return None;
        }
        self.dirty = false;
        Some(self.data())
    }

    pub fn data(&self) -> Vec<u8> {
        let z = crate::compress(&serde_json::to_vec(&self.st).expect("serialize"));
        match &self.key {
            Some(k) => crate::crypto::seal(&crate::crypto::subkey(k, "library file"), &z, FILE_CONTEXT),
            None => z,
        }
    }

    pub fn store(&self) -> &Store {
        &self.st.store
    }

    /// Run one command. `args` and the result are JSON; failures come back as `{"error": "..."}`.
    pub fn call(&mut self, cmd: &str, args: &Value) -> Value {
        match self.run(cmd, args) {
            Ok(v) => v,
            Err(e) => err(e),
        }
    }

    fn put(&mut self, now: u64, kind: &str, id: &str, patch: &Map<String, Value>) {
        self.st.store.set(now, kind, id, patch);
        self.dirty = true;
    }

    fn run(&mut self, cmd: &str, a: &Value) -> Result<Value, String> {
        let now = n(a, "now").max(1);
        let kind = s(a, "kind");
        let check_kind = || if KINDS.contains(&kind) { Ok(()) } else { Err(format!("Unknown kind {kind}")) };
        Ok(match cmd {
            "version" => json!(crate::VERSION),
            // Find online for free: read a catalog or a web page the app fetched
            "online_feed" => json!(crate::opds::parse_feed(s(a, "body"), s(a, "url"))?),
            "online_page" => json!(crate::opds::page_links(s(a, "body"), s(a, "url"), s(a, "filter"))),
            "list" => {
                check_kind()?;
                let mut v = self.st.store.list_json(kind);
                if let Some(book) = a.get("book").and_then(|b| b.as_str()) {
                    v.retain(|x| x.get("book").and_then(|b| b.as_str()) == Some(book));
                }
                json!(v)
            }
            "get" => {
                check_kind()?;
                self.st.store.get(kind, s(a, "id")).filter(|e| e.is_live()).map(|e| e.to_json(s(a, "id"))).unwrap_or(Value::Null)
            }
            "put" => {
                check_kind()?;
                let id = if s(a, "id").is_empty() { new_id() } else { s(a, "id").to_string() };
                let patch = obj(a, "patch");
                self.put(now, kind, &id, &patch);
                json!({ "id": id })
            }
            "delete" => {
                check_kind()?;
                self.st.store.delete(now, kind, s(a, "id"));
                self.dirty = true;
                json!(true)
            }
            "restore" => {
                check_kind()?;
                self.st.store.restore(now, kind, s(a, "id"));
                self.dirty = true;
                json!(true)
            }
            "delete_book" => {
                // The book and everything that belongs to it.
                let id = s(a, "id").to_string();
                for k in ["hl", "bm", "ink", "session"] {
                    let ids: Vec<String> =
                        self.st.store.live(k).filter(|(_, e)| e.fields.get("book").is_some_and(|f| f.value == json!(id))).map(|(i, _)| i.clone()).collect();
                    for i in ids {
                        self.st.store.delete(now, k, &i);
                    }
                }
                self.st.store.delete(now, "book", &id);
                self.dirty = true;
                json!(true)
            }
            "find_file" => {
                let hash = s(a, "hash");
                let hit = self.st.store.live("book").find(|(_, e)| e.fields.get("hash").is_some_and(|f| f.value == json!(hash))).map(|(i, _)| i.clone());
                json!(hit)
            }
            "add_book" => {
                let hash = s(a, "hash");
                if let Some((id, _)) = self.st.store.live("book").find(|(_, e)| e.fields.get("hash").is_some_and(|f| f.value == json!(hash))) {
                    return Ok(json!({ "id": id, "duplicate": true }));
                }
                let id = new_id();
                let mut patch = obj(a, "book");
                patch.insert("hash".into(), json!(hash));
                patch.insert("added".into(), json!(now));
                patch.entry("status").or_insert(json!("unread"));
                patch.entry("progress").or_insert(json!(0));
                self.put(now, "book", &id, &patch);
                json!({ "id": id, "duplicate": false })
            }
            "progress" => {
                // Reading position: where, how far, and when.
                let id = s(a, "id").to_string();
                let frac = a.get("fraction").and_then(|f| f.as_f64()).unwrap_or(0.0).clamp(0.0, 1.0);
                let mut p = Map::new();
                p.insert("locator".into(), a.get("locator").cloned().unwrap_or(Value::Null));
                p.insert("progress".into(), json!((frac * 10_000.0).round() / 10_000.0));
                p.insert("last".into(), json!(now));
                let status =
                    self.st.store.get("book", &id).and_then(|e| e.fields.get("status")).and_then(|f| f.value.as_str().map(str::to_string)).unwrap_or_default();
                if status == "unread" || status == "wish" {
                    p.insert("status".into(), json!("reading"));
                }
                self.put(now, "book", &id, &p);
                json!(true)
            }
            "set_place" => {
                // Your place set by hand, back or forward: the start, anywhere in between, or the end.
                let id = s(a, "id").to_string();
                if self.st.store.get("book", &id).filter(|e| e.is_live()).is_none() {
                    return Err("That book isn't in the library".into());
                }
                let frac = a.get("fraction").and_then(|f| f.as_f64()).unwrap_or(0.0).clamp(0.0, 1.0);
                let frac = (frac * 10_000.0).round() / 10_000.0;
                let mut p = Map::new();
                p.insert("progress".into(), json!(frac));
                p.insert("locator".into(), if frac == 0.0 { Value::Null } else { a.get("locator").cloned().unwrap_or(Value::Null) });
                let status =
                    self.st.store.get("book", &id).and_then(|e| e.fields.get("status")).and_then(|f| f.value.as_str().map(str::to_string)).unwrap_or_default();
                if frac >= 1.0 {
                    p.insert("status".into(), json!("finished"));
                    if status != "finished" {
                        p.insert("finished".into(), json!(now));
                    }
                } else if frac == 0.0 {
                    if status == "reading" || status == "finished" {
                        p.insert("status".into(), json!("unread"));
                    }
                } else {
                    if status != "reading" {
                        p.insert("status".into(), json!("reading"));
                    }
                    p.insert("last".into(), json!(now));
                }
                self.put(now, "book", &id, &p);
                json!(true)
            }
            "settings" => {
                let mut m = Map::new();
                for (id, e) in self.st.store.live("setting") {
                    if let Some(v) = e.fields.get("value") {
                        m.insert(id.clone(), v.value.clone());
                    }
                }
                Value::Object(m)
            }
            "set_setting" => {
                let mut p = Map::new();
                p.insert("value".into(), a.get("value").cloned().unwrap_or(Value::Null));
                self.put(now, "setting", s(a, "key"), &p);
                json!(true)
            }
            "stats" => self.stats(now, a.get("tz").and_then(|t| t.as_i64()).unwrap_or(0)),
            "export_notes" => json!(self.export_notes(s(a, "book"))),
            "conflicts" => json!(self.st.store.conflicts.values().collect::<Vec<_>>()),
            "resolve" => {
                self.st.store.resolve(now, s(a, "id"), a.get("take_other").and_then(|b| b.as_bool()).unwrap_or(false));
                self.dirty = true;
                json!(true)
            }
            // ---- sync ----
            "sync_info" => {
                let c = &self.st.sync;
                json!({ "on": !c.key.is_empty(), "server": c.server, "device": c.device, "registered": !c.token.is_empty(), "pending": self.st.store.outbox.len(), "last_ok": c.last_ok_ms, "cursor": self.st.store.cursor, "token": c.token })
            }
            "sync_create" => {
                let key: [u8; 32] = crate::random();
                self.st.sync = SyncCfg { server: s(a, "server").trim_end_matches('/').to_string(), key: crate::b64(&key), ..Default::default() };
                // Everything already here goes up once, so new devices get the whole library.
                self.st.store.outbox = self.st.store.snapshot_ops();
                self.dirty = true;
                json!({ "code": crate::sync::link_code(&self.st.sync.server, &key) })
            }
            "sync_code" => {
                let key = self.sync_key()?;
                json!({ "code": crate::sync::link_code(&self.st.sync.server, &key) })
            }
            "sync_join" => {
                let (server, key) = crate::sync::parse_link_code(s(a, "code"))?;
                self.st.sync = SyncCfg { server, key: crate::b64(&key), ..Default::default() };
                self.st.store.outbox = self.st.store.snapshot_ops();
                self.st.store.cursor = 0;
                self.dirty = true;
                json!({ "server": self.st.sync.server })
            }
            "sync_registered" => {
                self.st.sync.device = s(a, "device").to_string();
                self.st.sync.token = s(a, "token").to_string();
                self.dirty = true;
                json!(true)
            }
            "sync_leave" => {
                self.st.sync = SyncCfg::default();
                self.st.store.outbox.clear();
                self.st.store.cursor = 0;
                self.dirty = true;
                json!(true)
            }
            "sync_outgoing" => {
                // At most 500 ops per batch; the id is stable so a retried push is a no-op.
                let key = self.sync_key()?;
                let ops: Vec<_> = self.st.store.outbox.iter().take(500).cloned().collect();
                if ops.is_empty() {
                    return Ok(Value::Null);
                }
                let ids: Vec<String> = ops.iter().map(|o| o.id.clone()).collect();
                let id = crate::sha256_hex(ids.join(",").as_bytes())[..32].to_string();
                json!({ "id": id, "ids": ids, "data": crate::b64(&crate::sync::seal_batch(&key, &ops)) })
            }
            "sync_ack" => {
                let ids: Vec<String> = a.get("ids").and_then(|v| serde_json::from_value(v.clone()).ok()).unwrap_or_default();
                self.st.store.ack(&ids);
                self.st.sync.last_ok_ms = now;
                self.dirty = true;
                json!(self.st.store.outbox.len())
            }
            "sync_incoming" => {
                let key = self.sync_key()?;
                let mut applied = 0;
                let mut skipped = 0;
                for b in a.get("batches").and_then(|b| b.as_array()).cloned().unwrap_or_default() {
                    match crate::unb64(s(&b, "data")).and_then(|d| crate::sync::open_batch(&key, &d)) {
                        Ok(ops) => {
                            applied += ops.len();
                            self.st.store.apply_remote(&ops, now);
                        }
                        Err(_) => skipped += 1,
                    }
                }
                if let Some(c) = a.get("cursor").and_then(|c| c.as_u64()) {
                    self.st.store.cursor = c;
                }
                self.st.sync.last_ok_ms = now;
                self.dirty = true;
                json!({ "applied": applied, "skipped": skipped })
            }
            "erase" => {
                let node = self.st.store.node;
                self.st = State { store: Store::new(node), sync: SyncCfg::default() };
                self.dirty = true;
                json!(true)
            }
            _ => return Err(format!("Unknown command {cmd}")),
        })
    }

    fn sync_key(&self) -> Result<[u8; 32], String> {
        crate::unb64(&self.st.sync.key)?.try_into().map_err(|_| "Sync isn't set up".to_string())
    }

    fn field<'a>(&'a self, kind: &str, id: &str, f: &str) -> Option<&'a Value> {
        self.st.store.get(kind, id).and_then(|e| e.fields.get(f)).map(|v| &v.value)
    }

    /// Reading time and progress. `tz` is the local offset from UTC in minutes.
    fn stats(&self, now: u64, tz: i64) -> Value {
        let day = |ms: u64| (ms as i64 + tz * 60_000).div_euclid(86_400_000);
        let today = day(now);
        let mut per_day: std::collections::BTreeMap<i64, f64> = Default::default();
        let mut words_total = 0u64;
        for (_, e) in self.st.store.live("session") {
            // Time you added by hand can be kept on the book only, out of goals, streaks and stats.
            if e.fields.get("counted").is_some_and(|f| f.value == json!(false)) {
                continue;
            }
            let g = |k: &str| e.fields.get(k).and_then(|v| v.value.as_f64()).unwrap_or(0.0);
            let (start, mins) = (g("start") as u64, g("minutes"));
            *per_day.entry(day(start)).or_default() += mins;
            words_total += g("words") as u64;
        }
        let mut streak = 0;
        let mut d = today;
        if per_day.get(&d).copied().unwrap_or(0.0) < 1.0 {
            d -= 1; // today doesn't break the streak until it's over
        }
        while per_day.get(&d).copied().unwrap_or(0.0) >= 1.0 {
            streak += 1;
            d -= 1;
        }
        let mut best = 0;
        let mut run = 0;
        let mut prev: Option<i64> = None;
        for (&d, &m) in &per_day {
            if m < 1.0 {
                continue;
            }
            run = if prev == Some(d - 1) { run + 1 } else { 1 };
            best = best.max(run);
            prev = Some(d);
        }
        let week: Vec<f64> = (0..7).map(|i| (per_day.get(&(today - 6 + i)).copied().unwrap_or(0.0) * 10.0).round() / 10.0).collect();
        let year_start_ms = {
            // Days since 1970 of Jan 1st this (local) year.
            let (y, _, _) = civil(today);
            days_from_civil(y, 1, 1)
        };
        let mut finished_year = 0;
        let mut finished = 0;
        let mut reading = 0;
        for (id, _) in self.st.store.live("book") {
            match self.field("book", id, "status").and_then(|v| v.as_str()) {
                Some("finished") => {
                    finished += 1;
                    let fin = self.field("book", id, "finished").and_then(|v| v.as_u64()).unwrap_or(0);
                    if day(fin) >= year_start_ms {
                        finished_year += 1;
                    }
                }
                Some("reading") => reading += 1,
                _ => {}
            }
        }
        json!({
            "today_minutes": (per_day.get(&today).copied().unwrap_or(0.0) * 10.0).round() / 10.0,
            "week": week,
            "streak": streak,
            "best_streak": best.max(streak),
            "total_minutes": per_day.values().sum::<f64>().round(),
            "words": words_total,
            "finished": finished,
            "finished_this_year": finished_year,
            "reading": reading,
            "books": self.st.store.live("book").count(),
        })
    }

    fn export_notes(&self, book: &str) -> String {
        let t = self.field("book", book, "title").and_then(|v| v.as_str()).unwrap_or("Untitled");
        let au = self
            .field("book", book, "authors")
            .and_then(|v| v.as_array())
            .map(|a| a.iter().filter_map(|x| x.as_str()).collect::<Vec<_>>().join(", "))
            .unwrap_or_default();
        let mut hs: Vec<Value> = self.st.store.list_json("hl").into_iter().filter(|h| h.get("book").and_then(|b| b.as_str()) == Some(book)).collect();
        hs.sort_by(|a, b| {
            let k = |h: &Value| (h.get("chapter").and_then(|c| c.as_u64()).unwrap_or(0), h.get("start").and_then(|c| c.as_u64()).unwrap_or(0));
            k(a).cmp(&k(b))
        });
        let mut out = format!("# {t}\n");
        if !au.is_empty() {
            out.push_str(&format!("*{au}*\n"));
        }
        for h in hs {
            out.push('\n');
            for line in s(&h, "text").lines() {
                out.push_str(&format!("> {line}\n"));
            }
            if !s(&h, "note").is_empty() {
                out.push_str(&format!("\n{}\n", s(&h, "note")));
            }
        }
        out
    }
}

/// Days since 1970-01-01 → (year, month, day). Howard Hinnant's algorithm.
pub fn civil(z: i64) -> (i64, u32, u32) {
    let z = z + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let m = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    (if m <= 2 { y + 1 } else { y }, m, d)
}

pub fn days_from_civil(y: i64, m: u32, d: u32) -> i64 {
    let y = if m <= 2 { y - 1 } else { y };
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let mp = (m as i64 + 9) % 12;
    let doy = (153 * mp + 2) / 5 + d as i64 - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146_097 + doe - 719_468
}

#[cfg(test)]
mod tests {
    use super::*;

    fn call(app: &mut App, cmd: &str, a: Value) -> Value {
        let r = app.call(cmd, &a);
        assert!(r.get("error").is_none(), "{cmd}: {r}");
        r
    }

    #[test]
    fn books_progress_notes_and_reload() {
        let key = [7u8; 32];
        let mut app = App::new(None, Some(&key), 1).unwrap();
        let r = call(&mut app, "add_book", json!({"now": 1000, "hash": "abc", "book": {"title": "Tidewright", "authors": ["Ilse Varrow"]}}));
        let id = r["id"].as_str().unwrap().to_string();
        assert_eq!(call(&mut app, "add_book", json!({"now": 1001, "hash": "abc", "book": {}}))["duplicate"], json!(true));
        call(&mut app, "progress", json!({"now": 2000, "id": id, "fraction": 0.25, "locator": {"chapter": 2, "word": 140}}));
        call(
            &mut app,
            "put",
            json!({"now": 2100, "kind": "hl", "patch": {"book": id, "chapter": 2, "start": 10, "text": "The tide came in", "note": "lovely"}}),
        );
        call(&mut app, "put", json!({"now": 2200, "kind": "session", "patch": {"book": id, "start": 2000, "minutes": 12, "words": 2400}}));
        let data = app.take_data().unwrap();
        assert!(crate::crypto::is_envelope(&data));
        assert!(app.take_data().is_none());
        assert!(App::new(Some(&data), Some(&[8u8; 32]), 1).is_err());
        let mut b = App::new(Some(&data), Some(&key), 1).unwrap();
        let book = call(&mut b, "get", json!({"kind": "book", "id": id}));
        assert_eq!(book["status"], json!("reading"));
        assert_eq!(book["progress"], json!(0.25));
        assert!(call(&mut b, "export_notes", json!({"book": id})).as_str().unwrap().contains("> The tide came in\n\nlovely"));
        let st = call(&mut b, "stats", json!({"now": 2300, "tz": 0}));
        assert_eq!(st["today_minutes"], json!(12.0));
        assert_eq!(st["streak"], json!(1));
        call(&mut b, "delete_book", json!({"now": 3000, "id": id}));
        assert_eq!(call(&mut b, "list", json!({"kind": "hl"})), json!([]));
    }

    #[test]
    fn place_and_time_set_by_hand() {
        let mut app = App::new(None, None, 1).unwrap();
        let id = call(&mut app, "add_book", json!({"now": 1000, "hash": "h1", "book": {"title": "Saltmere"}}))["id"].as_str().unwrap().to_string();
        let get = |app: &mut App| call(app, "get", json!({"kind": "book", "id": id}));
        // Forward, then back past where you were: both are fine.
        call(&mut app, "set_place", json!({"now": 2000, "id": id, "fraction": 0.6, "locator": {"ch": 5, "w": 10}}));
        assert_eq!((get(&mut app)["status"].clone(), get(&mut app)["progress"].clone()), (json!("reading"), json!(0.6)));
        call(&mut app, "set_place", json!({"now": 3000, "id": id, "fraction": 0.2, "locator": {"ch": 1, "w": 0}}));
        assert_eq!(get(&mut app)["progress"], json!(0.2));
        assert_eq!(get(&mut app)["locator"], json!({"ch": 1, "w": 0}));
        // The end marks it finished; the start makes it not started again.
        call(&mut app, "set_place", json!({"now": 4000, "id": id, "fraction": 1.0}));
        assert_eq!((get(&mut app)["status"].clone(), get(&mut app)["finished"].clone()), (json!("finished"), json!(4000)));
        call(&mut app, "set_place", json!({"now": 5000, "id": id, "fraction": 0.0, "locator": {"ch": 3}}));
        assert_eq!((get(&mut app)["status"].clone(), get(&mut app)["locator"].clone()), (json!("unread"), Value::Null));
        assert!(app.call("set_place", &json!({"id": "nope", "fraction": 0.5})).get("error").is_some());
        // Time added by hand counts, can take time off, and can stay out of the stats.
        let day = 86_400_000u64;
        call(&mut app, "put", json!({"now": 6000, "kind": "session", "patch": {"book": id, "start": 10 * day + 1000, "minutes": 40, "manual": true}}));
        call(&mut app, "put", json!({"now": 6001, "kind": "session", "patch": {"book": id, "start": 10 * day + 2000, "minutes": -10, "manual": true}}));
        call(
            &mut app,
            "put",
            json!({"now": 6002, "kind": "session", "patch": {"book": id, "start": 9 * day, "minutes": 50, "manual": true, "counted": false}}),
        );
        let st = call(&mut app, "stats", json!({"now": 10 * day + 5000, "tz": 0}));
        assert_eq!((st["today_minutes"].clone(), st["total_minutes"].clone(), st["streak"].clone()), (json!(30.0), json!(30.0), json!(1)));
    }

    #[test]
    fn sync_round_trip() {
        let mut a = App::new(None, None, 1).unwrap();
        call(&mut a, "put", json!({"now": 10, "kind": "shelf", "id": "s1", "patch": {"name": "Cozy reads"}}));
        let code = call(&mut a, "sync_create", json!({"server": "https://library.example.com/"}))["code"].as_str().unwrap().to_string();
        let out = call(&mut a, "sync_outgoing", json!({}));
        let mut b = App::new(None, None, 2).unwrap();
        call(&mut b, "sync_join", json!({"code": code}));
        call(&mut b, "sync_incoming", json!({"now": 20, "batches": [{"data": out["data"]}], "cursor": 1}));
        assert_eq!(call(&mut b, "get", json!({"kind": "shelf", "id": "s1"}))["name"], json!("Cozy reads"));
        call(&mut a, "sync_ack", json!({"now": 30, "ids": out["ids"]}));
        assert_eq!(call(&mut a, "sync_outgoing", json!({})), Value::Null);
    }

    #[test]
    fn calendar() {
        assert_eq!(civil(0), (1970, 1, 1));
        assert_eq!(days_from_civil(2026, 12, 9), 20_796);
        assert_eq!(civil(20_796), (2026, 12, 9));
    }
}
