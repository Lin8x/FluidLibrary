//! FluidLibrary server (optional).
//!
//! * Serves the web app (PWA).
//! * Relays end-to-end encrypted sync batches between your devices. It stores them in
//!   SQLite (WAL), a durable queue that survives restarts. It can't read them.
//! * Relays book-details lookups for browsers that can't reach the source directly, to an allow-list only.
//! * Forwards encrypted backups to rclone remotes (SFTP, FTP, SMB, Google Drive...).
//! * Runs its own scheduled backup of the sync database.
//! * Optional Docker self-update (off by default).
//!
//! Configuration is environment variables only; see docs/self-hosting.md.

mod docker;

use axum::body::{Body, Bytes};
use axum::extract::{ConnectInfo, Path, Query, State};
use axum::http::{HeaderMap, StatusCode};
use axum::response::{IntoResponse, Response};
use axum::routing::{get, post, put};
use axum::{Json, Router};
use rusqlite::{params, Connection, OptionalExtension};
use serde::Deserialize;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::net::SocketAddr;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};

pub const VERSION: &str = env!("CARGO_PKG_VERSION");

#[derive(Clone)]
struct Config {
    data: String,
    web: String,
    invite: String,
    trust_proxy: bool,
    metrics: bool,
    rclone_config: String,
    backup_remote: String,
    backup_cron: String,
    self_update: bool,
    max_devices: usize,
    /// /v1/fetch for the web app's Find online for free (FL_FETCH=off turns it off)
    fetch: bool,
    /// Let /v1/fetch reach addresses on the server's own network (FL_FETCH_LAN=on), for a Calibre server at home
    fetch_lan: bool,
}

impl Config {
    fn from_env() -> Self {
        let e = |k: &str, d: &str| std::env::var(k).unwrap_or_else(|_| d.to_string());
        let b = |k: &str| matches!(e(k, "").to_lowercase().as_str(), "1" | "true" | "yes" | "on");
        Config {
            data: e("FL_DATA_DIR", "/data"),
            web: e("FL_WEB_DIR", "/app/web"),
            invite: e("FL_INVITE", ""),
            trust_proxy: b("FL_TRUST_PROXY"),
            metrics: b("FL_METRICS"),
            rclone_config: e("FL_RCLONE_CONFIG", ""),
            backup_remote: e("FL_BACKUP_REMOTE", ""),
            backup_cron: e("FL_BACKUP_CRON", "0 3 * * *"),
            self_update: b("FL_SELF_UPDATE"),
            max_devices: e("FL_MAX_DEVICES", "20").parse().unwrap_or(20),
            fetch: !matches!(e("FL_FETCH", "on").to_lowercase().as_str(), "0" | "false" | "no" | "off"),
            fetch_lan: b("FL_FETCH_LAN"),
        }
    }
}

struct Metrics {
    requests: u64,
    pushed: u64,
    pulled: u64,
    relayed: u64,
    rate_limited: u64,
}

struct AppState {
    db: Mutex<Connection>,
    cfg: Config,
    limits: Mutex<HashMap<String, (f64, Instant)>>,
    metrics: Mutex<Metrics>,
    started: Instant,
}

type S = Arc<AppState>;

fn now_ms() -> i64 {
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap().as_millis() as i64
}

fn token() -> String {
    let mut b = [0u8; 32];
    getrandom::getrandom(&mut b).expect("rng");
    hex::encode(b)
}

fn hash(t: &str) -> String {
    hex::encode(Sha256::digest(t.as_bytes()))
}

pub fn open_db(path: &str) -> rusqlite::Result<Connection> {
    let c = Connection::open(path)?;
    c.execute_batch(
        "PRAGMA journal_mode=WAL;
         PRAGMA synchronous=FULL;
         PRAGMA foreign_keys=ON;
         CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, name TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE, created INTEGER NOT NULL, last_seen INTEGER NOT NULL);
         CREATE TABLE IF NOT EXISTS batches (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, device TEXT NOT NULL, data BLOB NOT NULL, received INTEGER NOT NULL);
         CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);
         INSERT OR IGNORE INTO meta (k, v) VALUES ('schema', '1');",
    )?;
    Ok(c)
}

type ApiResult = Result<Response, (StatusCode, String)>;

fn bad(code: StatusCode, msg: &str) -> (StatusCode, String) {
    (code, msg.to_string())
}

fn client_ip(s: &S, h: &HeaderMap, addr: SocketAddr) -> String {
    if s.cfg.trust_proxy {
        if let Some(f) = h.get("x-forwarded-for").and_then(|v| v.to_str().ok()) {
            return f.split(',').next().unwrap_or("").trim().to_string();
        }
    }
    addr.ip().to_string()
}

/// Token bucket per client IP: `rate` requests per second, bursts of `burst`.
fn rate_limit(s: &S, key: &str, rate: f64, burst: f64) -> Result<(), (StatusCode, String)> {
    let mut m = s.limits.lock().unwrap();
    let now = Instant::now();
    let e = m.entry(key.to_string()).or_insert((burst, now));
    e.0 = (e.0 + now.duration_since(e.1).as_secs_f64() * rate).min(burst);
    e.1 = now;
    if e.0 < 1.0 {
        s.metrics.lock().unwrap().rate_limited += 1;
        return Err(bad(StatusCode::TOO_MANY_REQUESTS, "Too many requests, slow down"));
    }
    e.0 -= 1.0;
    if m.len() > 10_000 {
        m.retain(|_, v| now.duration_since(v.1) < Duration::from_secs(600));
    }
    Ok(())
}

/// The calling device, from its bearer token.
fn device(s: &S, h: &HeaderMap) -> Result<String, (StatusCode, String)> {
    let t = h.get("authorization").and_then(|v| v.to_str().ok()).and_then(|v| v.strip_prefix("Bearer ")).unwrap_or("");
    if t.is_empty() {
        return Err(bad(StatusCode::UNAUTHORIZED, "Missing device token"));
    }
    let db = s.db.lock().unwrap();
    let id: Option<String> = db
        .query_row("SELECT id FROM devices WHERE token_hash = ?1", params![hash(t)], |r| r.get(0))
        .optional()
        .map_err(|e| bad(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string()))?;
    let id = id.ok_or_else(|| bad(StatusCode::UNAUTHORIZED, "Unknown or revoked device"))?;
    let _ = db.execute("UPDATE devices SET last_seen = ?1 WHERE id = ?2", params![now_ms(), id]);
    Ok(id)
}

fn db_err(e: rusqlite::Error) -> (StatusCode, String) {
    tracing::error!(error = %e, "database error");
    bad(StatusCode::INTERNAL_SERVER_ERROR, "Database error")
}

// ---------- health ----------

async fn healthz() -> &'static str {
    "ok"
}

async fn readyz(State(s): State<S>) -> ApiResult {
    let db = s.db.lock().unwrap();
    db.query_row("SELECT 1", [], |_| Ok(())).map_err(|_| bad(StatusCode::SERVICE_UNAVAILABLE, "database not ready"))?;
    Ok("ready".into_response())
}

async fn metrics(State(s): State<S>) -> ApiResult {
    if !s.cfg.metrics {
        return Err(bad(StatusCode::NOT_FOUND, "metrics are off (FL_METRICS=1)"));
    }
    let m = s.metrics.lock().unwrap();
    let db = s.db.lock().unwrap();
    let batches: i64 = db.query_row("SELECT COUNT(*) FROM batches", [], |r| r.get(0)).unwrap_or(0);
    let devices: i64 = db.query_row("SELECT COUNT(*) FROM devices", [], |r| r.get(0)).unwrap_or(0);
    let body = format!(
        "# TYPE fluidlibrary_requests_total counter\nfluidlibrary_requests_total {}\n# TYPE fluidlibrary_batches_pushed_total counter\nfluidlibrary_batches_pushed_total {}\n# TYPE fluidlibrary_batches_pulled_total counter\nfluidlibrary_batches_pulled_total {}\n# TYPE fluidlibrary_relayed_total counter\nfluidlibrary_relayed_total {}\n# TYPE fluidlibrary_rate_limited_total counter\nfluidlibrary_rate_limited_total {}\n# TYPE fluidlibrary_batches gauge\nfluidlibrary_batches {}\n# TYPE fluidlibrary_devices gauge\nfluidlibrary_devices {}\n# TYPE fluidlibrary_uptime_seconds gauge\nfluidlibrary_uptime_seconds {}\nfluidlibrary_info{{version=\"{}\"}} 1\n",
        m.requests, m.pushed, m.pulled, m.relayed, m.rate_limited, batches, devices, s.started.elapsed().as_secs(), VERSION
    );
    Ok(([("content-type", "text/plain; version=0.0.4")], body).into_response())
}

// ---------- devices ----------

#[derive(Deserialize)]
struct NewDevice {
    name: String,
    #[serde(default)]
    invite: String,
}

async fn register(State(s): State<S>, ConnectInfo(addr): ConnectInfo<SocketAddr>, h: HeaderMap, Json(b): Json<NewDevice>) -> ApiResult {
    rate_limit(&s, &format!("reg:{}", client_ip(&s, &h, addr)), 0.05, 5.0)?;
    let db = s.db.lock().unwrap();
    let count: i64 = db.query_row("SELECT COUNT(*) FROM devices", [], |r| r.get(0)).map_err(db_err)?;
    // The first device may always register; later ones need the invite if one is set.
    if count > 0 && !s.cfg.invite.is_empty() && b.invite != s.cfg.invite {
        return Err(bad(StatusCode::FORBIDDEN, "This server needs an invite code"));
    }
    if count as usize >= s.cfg.max_devices {
        return Err(bad(StatusCode::FORBIDDEN, "Device limit reached"));
    }
    let t = token();
    let id = token()[..16].to_string();
    let name: String = b.name.chars().take(60).collect();
    db.execute("INSERT INTO devices (id, name, token_hash, created, last_seen) VALUES (?1, ?2, ?3, ?4, ?4)", params![id, name, hash(&t), now_ms()])
        .map_err(db_err)?;
    tracing::info!(device = %id, "device registered");
    Ok(Json(json!({"id": id, "token": t})).into_response())
}

async fn list_devices(State(s): State<S>, h: HeaderMap) -> ApiResult {
    let me = device(&s, &h)?;
    let db = s.db.lock().unwrap();
    let mut st = db.prepare("SELECT id, name, created, last_seen FROM devices ORDER BY created").map_err(db_err)?;
    let rows: Vec<Value> = st
        .query_map([], |r| {
            Ok(json!({"id": r.get::<_, String>(0)?, "name": r.get::<_, String>(1)?, "created": r.get::<_, i64>(2)?, "last_seen": r.get::<_, i64>(3)?}))
        })
        .map_err(db_err)?
        .flatten()
        .map(|mut v| {
            v["current"] = json!(v["id"] == json!(me));
            v
        })
        .collect();
    Ok(Json(rows).into_response())
}

async fn revoke(State(s): State<S>, h: HeaderMap, Path(id): Path<String>) -> ApiResult {
    device(&s, &h)?;
    let db = s.db.lock().unwrap();
    db.execute("DELETE FROM devices WHERE id = ?1", params![id]).map_err(db_err)?;
    tracing::info!(device = %id, "device revoked");
    Ok(StatusCode::NO_CONTENT.into_response())
}

// ---------- sync ----------

#[derive(Deserialize)]
struct Batch {
    id: String,
    data: String,
}

#[derive(Deserialize)]
struct Push {
    batches: Vec<Batch>,
}

/// Idempotent: a batch id already stored is ignored, so retries after a dropped
/// connection or a restart never duplicate data.
async fn push(State(s): State<S>, h: HeaderMap, Json(p): Json<Push>) -> ApiResult {
    let dev = device(&s, &h)?;
    rate_limit(&s, &format!("push:{dev}"), 2.0, 30.0)?;
    let mut db = s.db.lock().unwrap();
    let tx = db.transaction().map_err(db_err)?;
    let mut n = 0;
    for b in &p.batches {
        if b.id.len() > 200 || b.data.len() > 16 * 1024 * 1024 {
            return Err(bad(StatusCode::PAYLOAD_TOO_LARGE, "Batch too large"));
        }
        n += tx
            .execute("INSERT OR IGNORE INTO batches (id, device, data, received) VALUES (?1, ?2, ?3, ?4)", params![b.id, dev, b.data, now_ms()])
            .map_err(db_err)?;
    }
    tx.commit().map_err(db_err)?;
    let cursor: i64 = db.query_row("SELECT COALESCE(MAX(seq), 0) FROM batches", [], |r| r.get(0)).map_err(db_err)?;
    s.metrics.lock().unwrap().pushed += n as u64;
    Ok(Json(json!({"stored": n, "cursor": cursor})).into_response())
}

#[derive(Deserialize)]
struct PullQ {
    #[serde(default)]
    after: i64,
}

async fn pull(State(s): State<S>, h: HeaderMap, Query(q): Query<PullQ>) -> ApiResult {
    let dev = device(&s, &h)?;
    rate_limit(&s, &format!("pull:{dev}"), 5.0, 60.0)?;
    let db = s.db.lock().unwrap();
    let mut st = db.prepare("SELECT seq, id, data FROM batches WHERE seq > ?1 AND device != ?2 ORDER BY seq LIMIT 201").map_err(db_err)?;
    let mut rows: Vec<(i64, String, String)> =
        st.query_map(params![q.after, dev], |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?))).map_err(db_err)?.flatten().collect();
    let more = rows.len() > 200;
    rows.truncate(200);
    let max: i64 = db.query_row("SELECT COALESCE(MAX(seq), 0) FROM batches", [], |r| r.get(0)).map_err(db_err)?;
    let cursor = if more { rows.last().map(|r| r.0).unwrap_or(q.after) } else { max.max(q.after) };
    s.metrics.lock().unwrap().pulled += rows.len() as u64;
    Ok(Json(
        json!({"cursor": cursor, "more": more, "batches": rows.iter().map(|(seq, id, data)| json!({"seq": seq, "id": id, "data": data})).collect::<Vec<_>>()}),
    )
    .into_response())
}

// ---------- relay for browsers ----------

const RELAY_HOSTS: &[&str] = &["openlibrary.org", "covers.openlibrary.org", "www.googleapis.com"];

fn relay_allowed(url: &str) -> bool {
    let Some(rest) = url.strip_prefix("https://") else { return false };
    let host = rest.split(['/', '?']).next().unwrap_or("");
    let host = host.rsplit_once('@').map(|(_, h)| h).unwrap_or(host);
    let host = host.split(':').next().unwrap_or("");
    RELAY_HOSTS.iter().any(|h| host == *h || host.ends_with(&format!(".{h}")))
}

#[derive(Deserialize)]
struct RelayReq {
    url: String,
    method: Option<String>,
    headers: Option<HashMap<String, String>>,
    body: Option<String>,
}

async fn relay(State(s): State<S>, h: HeaderMap, Json(r): Json<RelayReq>) -> ApiResult {
    let dev = device(&s, &h)?;
    rate_limit(&s, &format!("relay:{dev}"), 0.5, 20.0)?;
    if !relay_allowed(&r.url) {
        return Err(bad(StatusCode::FORBIDDEN, "That host isn't on the relay allow-list"));
    }
    let method = reqwest::Method::from_bytes(r.method.as_deref().unwrap_or("GET").as_bytes()).map_err(|_| bad(StatusCode::BAD_REQUEST, "bad method"))?;
    let client = reqwest::Client::builder()
        .https_only(true)
        .timeout(Duration::from_secs(60))
        .user_agent(concat!("FluidLibrary-server/", env!("CARGO_PKG_VERSION")))
        .build()
        .unwrap();
    let mut req = client.request(method, &r.url);
    for (k, v) in r.headers.unwrap_or_default() {
        if ["authorization", "content-type", "content-length", "accept"].contains(&k.to_lowercase().as_str()) {
            req = req.header(k, v);
        }
    }
    if let Some(b) = r.body {
        req = req.body(b);
    }
    let res = req.send().await.map_err(|e| bad(StatusCode::BAD_GATEWAY, &format!("Upstream error: {}", e.without_url())))?;
    let status = res.status().as_u16();
    let body = res.text().await.unwrap_or_default();
    s.metrics.lock().unwrap().relayed += 1;
    Ok(Json(json!({"status": status, "body": body})).into_response())
}

// ---------- translation language packs for browsers ----------
// Mozilla's model bucket doesn't allow browsers to fetch from it, so the web app downloads the
// translation models (Firefox Translations, ~25 MB a language pair) through its own server. Only the
// model list and the model files of that one bucket can be fetched, and the bytes are streamed.

const MODEL_BUCKET: &str = "https://storage.googleapis.com/moz-fx-translations-data--303e-prod-translations-data/";

fn model_path_ok(p: &str) -> bool {
    p == "db/models.json"
        || (p.starts_with("models/")
            && p.ends_with(".gz")
            && !p.contains("..")
            && p.len() < 300
            && p.chars().all(|c| c.is_ascii_alphanumeric() || "-_./".contains(c)))
}

async fn translate_model(State(s): State<S>, Path(path): Path<String>) -> ApiResult {
    if !model_path_ok(&path) {
        return Err(bad(StatusCode::NOT_FOUND, "Not a translation model"));
    }
    rate_limit(&s, "translate-models", 1.0, 40.0)?;
    let client = reqwest::Client::builder()
        .https_only(true)
        .connect_timeout(Duration::from_secs(20))
        .user_agent(concat!("FluidLibrary-server/", env!("CARGO_PKG_VERSION")))
        .build()
        .unwrap();
    let res =
        client.get(format!("{MODEL_BUCKET}{path}")).send().await.map_err(|e| bad(StatusCode::BAD_GATEWAY, &format!("Upstream error: {}", e.without_url())))?;
    if !res.status().is_success() {
        return Err(bad(StatusCode::BAD_GATEWAY, &format!("Upstream error: {}", res.status())));
    }
    let len = res.content_length();
    let stream = futures_util::stream::unfold(res, |mut r| async move {
        match r.chunk().await {
            Ok(Some(b)) => Some((Ok::<Bytes, std::io::Error>(b), r)),
            Ok(None) => None,
            Err(e) => Some((Err(std::io::Error::other(e.without_url().to_string())), r)),
        }
    });
    let mut out = Response::new(Body::from_stream(stream));
    let hd = out.headers_mut();
    hd.insert(
        axum::http::header::CONTENT_TYPE,
        axum::http::HeaderValue::from_static(if path.ends_with(".json") { "application/json" } else { "application/octet-stream" }),
    );
    hd.insert(axum::http::header::CACHE_CONTROL, axum::http::HeaderValue::from_static("public, max-age=86400"));
    if let Some(n) = len {
        hd.insert(axum::http::header::CONTENT_LENGTH, n.into());
    }
    Ok(out)
}

// ---------- Find online for free (web app) ----------
// Browsers can't read most book catalogs and sites (no CORS), so the web app asks its own server to
// fetch a catalog, a page or a book file. Only GET, only http(s), never the server's own network
// (unless FL_FETCH_LAN is on), each redirect checked again, at most 400 MB, rate limited per client.

#[derive(Deserialize)]
struct FetchQ {
    url: String,
}

const FETCH_MAX: u64 = 400 * 1024 * 1024;

fn public_ip(ip: std::net::IpAddr) -> bool {
    use std::net::IpAddr;
    match ip {
        IpAddr::V4(v) => {
            let o = v.octets();
            !(v.is_private()
                || v.is_loopback()
                || v.is_link_local()
                || v.is_broadcast()
                || v.is_documentation()
                || v.is_unspecified()
                || v.is_multicast()
                || o[0] == 0
                || o[0] >= 240
                || (o[0] == 100 && (64..128).contains(&o[1]))
                || (o[0] == 192 && o[1] == 0 && o[2] == 0)
                || (o[0] == 198 && (18..20).contains(&o[1])))
        }
        IpAddr::V6(v) => {
            if let Some(m) = v.to_ipv4_mapped() {
                return public_ip(IpAddr::V4(m));
            }
            let s = v.segments();
            !(v.is_loopback()
                || v.is_unspecified()
                || v.is_multicast()
                || (s[0] & 0xfe00) == 0xfc00
                || (s[0] & 0xffc0) == 0xfe80
                || s[0] == 0x2001 && s[1] == 0xdb8)
        }
    }
}

/// Where `url` may be fetched from: its host pinned to an address that passed the check.
async fn fetch_target(s: &S, url: &str) -> Result<(reqwest::Url, SocketAddr), (StatusCode, String)> {
    let u = reqwest::Url::parse(url).map_err(|_| bad(StatusCode::BAD_REQUEST, "Not a web address"))?;
    if !matches!(u.scheme(), "http" | "https") || !u.username().is_empty() || u.password().is_some() {
        return Err(bad(StatusCode::BAD_REQUEST, "Only http:// and https:// addresses can be fetched"));
    }
    let host = u.host_str().ok_or_else(|| bad(StatusCode::BAD_REQUEST, "Not a web address"))?.trim_matches(['[', ']']).to_string();
    let port = u.port_or_known_default().unwrap_or(443);
    let addrs: Vec<SocketAddr> =
        tokio::net::lookup_host((host.as_str(), port)).await.map_err(|_| bad(StatusCode::BAD_GATEWAY, "That site's name couldn't be found"))?.collect();
    let ok = addrs.into_iter().find(|a| s.cfg.fetch_lan || public_ip(a.ip()));
    let addr = ok.ok_or_else(|| bad(StatusCode::FORBIDDEN, "That address is on the server's own network. Set FL_FETCH_LAN=on to allow it."))?;
    Ok((u, addr))
}

/// The reader's sign-in goes only to the site they gave it for, never to one that site redirects to.
fn auth_goes_to(asked: &str, now: &reqwest::Url) -> bool {
    reqwest::Url::parse(asked).is_ok_and(|a| a.origin() == now.origin())
}

async fn web_fetch(State(s): State<S>, ConnectInfo(addr): ConnectInfo<SocketAddr>, h: HeaderMap, Query(q): Query<FetchQ>) -> ApiResult {
    if !s.cfg.fetch {
        return Err(bad(StatusCode::NOT_IMPLEMENTED, "This server doesn't fetch for the web app (FL_FETCH is off)"));
    }
    rate_limit(&s, &format!("fetch:{}", client_ip(&s, &h, addr)), 1.0, 40.0)?;
    rate_limit(&s, "fetch-all", 10.0, 200.0)?;
    // The reader's sign-in for their own source, if any, travels in x-fl-auth.
    let auth = h.get("x-fl-auth").and_then(|v| v.to_str().ok()).map(String::from);
    let mut url = q.url.clone();
    let mut res = None;
    for _ in 0..6 {
        let (u, pin) = fetch_target(&s, &url).await?;
        let client = reqwest::Client::builder()
            .redirect(reqwest::redirect::Policy::none())
            .connect_timeout(Duration::from_secs(20))
            .timeout(Duration::from_secs(600))
            .resolve(u.host_str().unwrap_or("").trim_matches(['[', ']']), pin)
            .user_agent(concat!("FluidLibrary-server/", env!("CARGO_PKG_VERSION"), " (ebook reader; +https://github.com/Lin8x/FluidLibrary)"))
            .build()
            .map_err(|e| bad(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string()))?;
        let mut rq = client.get(u.clone());
        if let Some(a) = auth.as_ref().filter(|_| auth_goes_to(&q.url, &u)) {
            rq = rq.header("authorization", a);
        }
        let r = rq.send().await.map_err(|e| bad(StatusCode::BAD_GATEWAY, &format!("Couldn't reach the site: {}", e.without_url())))?;
        if r.status().is_redirection() {
            let loc = r.headers().get("location").and_then(|v| v.to_str().ok()).unwrap_or("");
            url = u.join(loc).map_err(|_| bad(StatusCode::BAD_GATEWAY, "The site sent a broken redirect"))?.to_string();
            continue;
        }
        res = Some((u, r));
        break;
    }
    let (final_url, r) = res.ok_or_else(|| bad(StatusCode::BAD_GATEWAY, "Too many redirects"))?;
    let status = r.status();
    if r.content_length().is_some_and(|n| n > FETCH_MAX) {
        return Err(bad(StatusCode::PAYLOAD_TOO_LARGE, "That file is over 400 MB"));
    }
    let ty = r.headers().get("content-type").cloned();
    let len = r.content_length();
    let mut sent = 0u64;
    let stream = futures_util::stream::unfold((r, false), move |(mut r, done)| async move {
        if done {
            return None;
        }
        match r.chunk().await {
            Ok(Some(b)) => {
                sent += b.len() as u64;
                if sent > FETCH_MAX {
                    return Some((Err(std::io::Error::other("over 400 MB")), (r, true)));
                }
                Some((Ok::<Bytes, std::io::Error>(b), (r, false)))
            }
            Ok(None) => None,
            Err(e) => Some((Err(std::io::Error::other(e.without_url().to_string())), (r, true))),
        }
    });
    // fused: the compression layer can poll again after the end
    let mut out = Response::new(Body::from_stream(futures_util::StreamExt::fuse(stream)));
    *out.status_mut() = StatusCode::from_u16(status.as_u16()).unwrap_or(StatusCode::BAD_GATEWAY);
    let hd = out.headers_mut();
    if let Some(t) = ty {
        if let Ok(v) = axum::http::HeaderValue::from_bytes(t.as_bytes()) {
            hd.insert(axum::http::header::CONTENT_TYPE, v);
        }
    }
    if let Some(n) = len {
        hd.insert(axum::http::header::CONTENT_LENGTH, n.into());
    }
    if let Ok(v) = axum::http::HeaderValue::from_str(final_url.as_str()) {
        hd.insert("x-fl-url", v);
    }
    hd.insert("x-content-type-options", axum::http::HeaderValue::from_static("nosniff"));
    hd.insert("content-security-policy", axum::http::HeaderValue::from_static("sandbox"));
    hd.insert(axum::http::header::CACHE_CONTROL, axum::http::HeaderValue::from_static("no-store"));
    Ok(out)
}

// ---------- backups via rclone ----------

fn rclone(s: &S) -> Result<tokio::process::Command, (StatusCode, String)> {
    if s.cfg.rclone_config.is_empty() {
        return Err(bad(StatusCode::NOT_IMPLEMENTED, "Set FL_RCLONE_CONFIG to forward backups (see docs/self-hosting.md)"));
    }
    let mut c = tokio::process::Command::new("rclone");
    c.arg("--config").arg(&s.cfg.rclone_config);
    Ok(c)
}

fn safe(p: &str) -> bool {
    !p.is_empty() && !p.contains("..") && !p.starts_with('/') && p.len() < 300 && p.chars().all(|c| c.is_ascii_alphanumeric() || "-_./:TZ".contains(c))
}

async fn backup_put(State(s): State<S>, h: HeaderMap, Path((remote, path)): Path<(String, String)>, body: Bytes) -> ApiResult {
    device(&s, &h)?;
    if !safe(&remote) || !safe(&path) {
        return Err(bad(StatusCode::BAD_REQUEST, "Bad path"));
    }
    let mut c = rclone(&s)?;
    let mut child = c
        .args(["rcat", &format!("{remote}:{path}")])
        .stdin(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| bad(StatusCode::INTERNAL_SERVER_ERROR, &format!("rclone: {e}")))?;
    {
        use tokio::io::AsyncWriteExt;
        let mut stdin = child.stdin.take().unwrap();
        stdin.write_all(&body).await.map_err(|e| bad(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string()))?;
    }
    let st = child.wait().await.map_err(|e| bad(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string()))?;
    if !st.success() {
        return Err(bad(StatusCode::BAD_GATEWAY, "rclone upload failed"));
    }
    Ok(StatusCode::CREATED.into_response())
}

#[derive(Deserialize)]
struct ListQ {
    #[serde(default)]
    prefix: String,
}

async fn backup_list(State(s): State<S>, h: HeaderMap, Path(remote): Path<String>, Query(q): Query<ListQ>) -> ApiResult {
    device(&s, &h)?;
    if !safe(&remote) || (!q.prefix.is_empty() && !safe(&q.prefix)) {
        return Err(bad(StatusCode::BAD_REQUEST, "Bad path"));
    }
    let out =
        rclone(&s)?.args(["lsf", &format!("{remote}:{}", q.prefix)]).output().await.map_err(|e| bad(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string()))?;
    let names: Vec<String> = String::from_utf8_lossy(&out.stdout).lines().filter(|l| l.ends_with(".fbbackup")).map(String::from).collect();
    Ok(Json(names).into_response())
}

async fn backup_delete(State(s): State<S>, h: HeaderMap, Path((remote, path)): Path<(String, String)>) -> ApiResult {
    device(&s, &h)?;
    if !safe(&remote) || !safe(&path) || !path.ends_with(".fbbackup") {
        return Err(bad(StatusCode::BAD_REQUEST, "Bad path"));
    }
    rclone(&s)?.args(["deletefile", &format!("{remote}:{path}")]).status().await.map_err(|e| bad(StatusCode::INTERNAL_SERVER_ERROR, &e.to_string()))?;
    Ok(StatusCode::NO_CONTENT.into_response())
}

/// The server's own scheduled backup: a consistent copy of the sync database (it only
/// holds encrypted data), uploaded with rclone, on FL_BACKUP_CRON.
async fn backup_loop(s: S) {
    if s.cfg.backup_remote.is_empty() || s.cfg.rclone_config.is_empty() {
        return;
    }
    if !fluidlibrary_core::schedule::cron_valid(&s.cfg.backup_cron) {
        tracing::error!(cron = %s.cfg.backup_cron, "FL_BACKUP_CRON is not a valid cron expression; server backups are off");
        return;
    }
    let mut failures = 0u32;
    loop {
        let now = now_ms() as u64;
        let next = fluidlibrary_core::schedule::cron_next(&s.cfg.backup_cron, now).unwrap_or(now + 86_400_000);
        tokio::time::sleep(Duration::from_millis(next.saturating_sub(now))).await;
        loop {
            match server_backup(&s).await {
                Ok(name) => {
                    tracing::info!(file = %name, "server backup uploaded");
                    failures = 0;
                    break;
                }
                Err(e) => {
                    failures += 1;
                    tracing::warn!(error = %e, failures, "server backup failed, retrying");
                    tokio::time::sleep(Duration::from_millis(fluidlibrary_core::schedule::retry_delay(failures))).await;
                    if failures > 8 {
                        break;
                    }
                }
            }
        }
    }
}

async fn server_backup(s: &S) -> Result<String, String> {
    let tmp = format!("{}/backup-snapshot.sqlite", s.cfg.data);
    {
        let db = s.db.lock().unwrap();
        let _ = std::fs::remove_file(&tmp);
        db.execute("VACUUM INTO ?1", params![tmp]).map_err(|e| e.to_string())?;
    }
    let name = format!("fluidlibrary-server-{}.sqlite", fluidlibrary_core::date::from_unix_ms(now_ms() as u64));
    let st = tokio::process::Command::new("rclone")
        .args(["--config", &s.cfg.rclone_config, "copyto", &tmp, &format!("{}/{name}", s.cfg.backup_remote.trim_end_matches('/'))])
        .status()
        .await
        .map_err(|e| e.to_string())?;
    let _ = std::fs::remove_file(&tmp);
    if st.success() {
        Ok(name)
    } else {
        Err("rclone copy failed".into())
    }
}

// ---------- server updates ----------

async fn update_status(State(s): State<S>, h: HeaderMap) -> ApiResult {
    device(&s, &h)?;
    let latest = docker::latest_version().await.unwrap_or_default();
    Ok(Json(json!({
        "current": VERSION,
        "latest": latest,
        "available": !latest.is_empty() && fluidlibrary_core::schedule::newer(&latest, VERSION),
        "self_update": s.cfg.self_update && docker::socket_available(),
        "command": "docker compose pull && docker compose up -d",
    }))
    .into_response())
}

async fn update_now(State(s): State<S>, h: HeaderMap) -> ApiResult {
    device(&s, &h)?;
    if !s.cfg.self_update {
        return Err(bad(StatusCode::FORBIDDEN, "Self-update is off. Run: docker compose pull && docker compose up -d"));
    }
    docker::self_update().await.map_err(|e| bad(StatusCode::BAD_GATEWAY, &e))?;
    Ok(Json(json!({"ok": true, "note": "Pulling the new image; the server restarts in a moment."})).into_response())
}

// ---------- app ----------

fn router(s: S) -> Router {
    let web = s.cfg.web.clone();
    let api = Router::new()
        .route("/healthz", get(healthz))
        .route("/readyz", get(readyz))
        .route("/metrics", get(metrics))
        .route("/v1/devices", post(register).get(list_devices))
        .route("/v1/devices/{id}", axum::routing::delete(revoke))
        .route("/v1/sync/push", post(push))
        .route("/v1/sync/pull", get(pull))
        .route("/v1/relay", post(relay))
        .route("/v1/backup/{remote}/", get(backup_list))
        .route("/v1/backup/{remote}/{*path}", put(backup_put).delete(backup_delete))
        .route("/v1/server/update", get(update_status).post(update_now))
        .route("/v1/translate/{*path}", get(translate_model))
        .route("/v1/fetch", get(web_fetch))
        .layer(axum::middleware::from_fn_with_state(s.clone(), count))
        .with_state(s);
    let static_files = tower_http::services::ServeDir::new(&web).append_index_html_on_directories(true).precompressed_gzip();
    api.fallback_service(static_files)
        .layer(tower_http::limit::RequestBodyLimitLayer::new(64 * 1024 * 1024))
        .layer(tower_http::compression::CompressionLayer::new())
        .layer(tower_http::set_header::SetResponseHeaderLayer::overriding(
            axum::http::header::X_CONTENT_TYPE_OPTIONS,
            axum::http::HeaderValue::from_static("nosniff"),
        ))
        .layer(tower_http::set_header::SetResponseHeaderLayer::overriding(
            axum::http::header::REFERRER_POLICY,
            axum::http::HeaderValue::from_static("no-referrer"),
        ))
        .layer(tower_http::set_header::SetResponseHeaderLayer::if_not_present(
            axum::http::header::X_FRAME_OPTIONS,
            axum::http::HeaderValue::from_static("DENY"),
        ))
        .layer(axum::middleware::from_fn(cors))
}

async fn count(State(s): State<S>, req: axum::extract::Request, next: axum::middleware::Next) -> Response {
    s.metrics.lock().unwrap().requests += 1;
    next.run(req).await
}

/// Apps on other origins (desktop, phones, the GitHub Pages PWA) call the API with a
/// bearer token, never cookies, so allowing any origin is safe.
async fn cors(req: axum::extract::Request, next: axum::middleware::Next) -> Response {
    let preflight = req.method() == axum::http::Method::OPTIONS;
    let mut res = if preflight { Response::new(Body::empty()) } else { next.run(req).await };
    let h = res.headers_mut();
    h.insert("access-control-allow-origin", "*".parse().unwrap());
    h.insert("access-control-allow-headers", "authorization, content-type".parse().unwrap());
    h.insert("access-control-allow-methods", "GET, POST, PUT, DELETE, OPTIONS".parse().unwrap());
    h.insert("access-control-max-age", "86400".parse().unwrap());
    res
}

#[tokio::main]
async fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.get(1).map(String::as_str) == Some("healthcheck") {
        // For Docker HEALTHCHECK in a distroless image (no curl).
        let port = std::env::var("FL_PORT").unwrap_or_else(|_| "8080".into());
        let ok = std::net::TcpStream::connect_timeout(&format!("127.0.0.1:{port}").parse().unwrap(), Duration::from_secs(3))
            .and_then(|mut s| {
                use std::io::{Read, Write};
                s.write_all(b"GET /healthz HTTP/1.0\r\n\r\n")?;
                let mut b = String::new();
                s.read_to_string(&mut b)?;
                Ok(b.starts_with("HTTP/1.1 200") || b.starts_with("HTTP/1.0 200"))
            })
            .unwrap_or(false);
        std::process::exit(if ok { 0 } else { 1 });
    }
    if args.get(1).map(String::as_str) == Some("recreate") {
        // Helper mode used by Docker self-update.
        let code = docker::recreate(args.get(2).cloned().unwrap_or_default(), args.get(3).cloned().unwrap_or_default()).await;
        std::process::exit(code);
    }

    let filter = tracing_subscriber::EnvFilter::try_from_env("FL_LOG").unwrap_or_else(|_| "info".into());
    if std::env::var("FL_LOG_FORMAT").as_deref() == Ok("json") {
        tracing_subscriber::fmt().with_env_filter(filter).json().init();
    } else {
        tracing_subscriber::fmt().with_env_filter(filter).init();
    }
    let cfg = Config::from_env();
    std::fs::create_dir_all(&cfg.data).expect("data dir");
    let db = open_db(&format!("{}/fluidlibrary.sqlite", cfg.data)).expect("open database");
    let state = Arc::new(AppState {
        db: Mutex::new(db),
        cfg: cfg.clone(),
        limits: Mutex::new(HashMap::new()),
        metrics: Mutex::new(Metrics { requests: 0, pushed: 0, pulled: 0, relayed: 0, rate_limited: 0 }),
        started: Instant::now(),
    });
    tokio::spawn(backup_loop(state.clone()));
    let port: u16 = std::env::var("FL_PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(8080);
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    tracing::info!(version = VERSION, %addr, invite = !cfg.invite.is_empty(), "FluidLibrary server listening");
    let listener = tokio::net::TcpListener::bind(addr).await.expect("bind");
    axum::serve(listener, router(state).into_make_service_with_connect_info::<SocketAddr>())
        .with_graceful_shutdown(async {
            let _ = tokio::signal::ctrl_c().await;
        })
        .await
        .expect("server");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn relay_allow_list() {
        assert!(relay_allowed("https://openlibrary.org/search.json?q=tide"));
        assert!(relay_allowed("https://covers.openlibrary.org/b/id/1-L.jpg"));
        assert!(!relay_allowed("http://openlibrary.org/"));
        assert!(!relay_allowed("https://evil.com/?x=openlibrary.org"));
        assert!(!relay_allowed("https://openlibrary.org.evil.com/"));
    }

    #[test]
    fn fetch_never_reaches_private_addresses() {
        let ip = |s: &str| s.parse::<std::net::IpAddr>().unwrap();
        assert!(public_ip(ip("93.184.216.34")));
        assert!(public_ip(ip("2606:2800:220:1:248:1893:25c8:1946")));
        for p in [
            "127.0.0.1",
            "10.1.2.3",
            "192.168.1.20",
            "172.16.0.1",
            "169.254.169.254",
            "100.64.0.1",
            "0.0.0.0",
            "::1",
            "fd00::1",
            "fe80::1",
            "::ffff:127.0.0.1",
            "::ffff:10.0.0.1",
        ] {
            assert!(!public_ip(ip(p)), "{p}");
        }
    }

    #[test]
    fn sign_in_stays_with_its_own_site() {
        let to = |s: &str| auth_goes_to("https://books.example/opds", &reqwest::Url::parse(s).unwrap());
        assert!(to("https://books.example/opds"));
        assert!(to("https://books.example/files/1.epub"));
        assert!(!to("https://cdn.example/1.epub"));
        assert!(!to("http://books.example/opds"));
        assert!(!to("https://books.example:8443/opds"));
    }

    #[test]
    fn translate_model_paths() {
        assert!(model_path_ok("db/models.json"));
        assert!(model_path_ok("models/en-es/retrain_x-Y/exported/model.enes.intgemm.alphas.bin.gz"));
        assert!(!model_path_ok("models/../db/secret.gz"));
        assert!(!model_path_ok("models/en-es/model.bin"));
        assert!(!model_path_ok("db/other.json"));
        assert!(!model_path_ok("models/a b.gz"));
    }

    #[test]
    fn durable_queue_survives_restart_and_dedupes() {
        let dir = std::env::temp_dir().join(format!("fbtest-{}", token()));
        std::fs::create_dir_all(&dir).unwrap();
        let p = dir.join("db.sqlite");
        let p = p.to_str().unwrap();
        {
            let c = open_db(p).unwrap();
            c.execute("INSERT OR IGNORE INTO batches (id, device, data, received) VALUES ('b1', 'd1', 'x', 1)", []).unwrap();
            c.execute("INSERT OR IGNORE INTO batches (id, device, data, received) VALUES ('b1', 'd1', 'x', 1)", []).unwrap();
        }
        let c = open_db(p).unwrap();
        let n: i64 = c.query_row("SELECT COUNT(*) FROM batches", [], |r| r.get(0)).unwrap();
        assert_eq!(n, 1);
        std::fs::remove_dir_all(dir).ok();
    }

    #[test]
    fn safe_paths() {
        assert!(safe("fluidlibrary/fluidlibrary-2026-11-30T10-00-00Z.fbbackup"));
        assert!(!safe("../etc/passwd"));
        assert!(!safe("/abs"));
        assert!(!safe("a b"));
    }
}
