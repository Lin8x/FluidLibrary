//! End-to-end encrypted sync. The server only ever stores opaque, compressed,
//! encrypted batches of operations; it can't read titles, notes or highlights.
//!
//! Push: `POST /v1/sync/push {device, batches: [{id, data}]}` (data = base64 sealed batch)
//! Pull: `GET  /v1/sync/pull?after=<cursor>` -> `{cursor, batches: [{seq, id, data}]}`

use crate::store::Op;

const BATCH_CONTEXT: &[u8] = b"fluidlibrary sync batch";

/// Encrypt and compress a batch of ops with the library's sync key (XChaCha20-Poly1305 envelope).
pub fn seal_batch(key: &[u8; 32], ops: &[Op]) -> Vec<u8> {
    let z = crate::compress(&serde_json::to_vec(ops).expect("serialize"));
    crate::crypto::seal(&crate::crypto::subkey(key, "fluidlibrary sync v1"), &z, BATCH_CONTEXT)
}

pub fn open_batch(key: &[u8; 32], data: &[u8]) -> Result<Vec<Op>, String> {
    let z = crate::crypto::open(&crate::crypto::subkey(key, "fluidlibrary sync v1"), data, BATCH_CONTEXT)
        .map_err(|_| "A sync batch couldn't be decrypted (wrong sync key?)".to_string())?;
    let json = crate::decompress(&z)?;
    serde_json::from_slice(&json).map_err(|e| e.to_string())
}

/// A device link code carries the server URL and the sync key, shown as a QR code on
/// the first device and scanned on the next.
pub fn link_code(server: &str, key: &[u8; 32]) -> String {
    format!("fluidlibrary:sync?v=1&server={}&key={}", urlenc(server), crate::b64(key).replace('+', "-").replace('/', "_"))
}

pub fn parse_link_code(code: &str) -> Result<(String, [u8; 32]), String> {
    let q = code.trim().strip_prefix("fluidlibrary:sync?").ok_or("Not a FluidLibrary link code")?;
    let mut server = None;
    let mut key = None;
    for kv in q.split('&') {
        match kv.split_once('=') {
            Some(("server", v)) => server = Some(urldec(v)),
            Some(("key", v)) => key = crate::unb64(&v.replace('-', "+").replace('_', "/")).ok(),
            _ => {}
        }
    }
    let key: [u8; 32] = key.and_then(|k| k.try_into().ok()).ok_or("Link code has no valid key")?;
    Ok((server.ok_or("Link code has no server")?, key))
}

fn urlenc(s: &str) -> String {
    s.bytes().map(|b| if b.is_ascii_alphanumeric() || b"-._~:/".contains(&b) { (b as char).to_string() } else { format!("%{b:02X}") }).collect()
}

fn urldec(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::new();
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn batches_and_codes() {
        let key = crate::random::<32>();
        let mut s = crate::store::Store::new(1);
        let mut m = serde_json::Map::new();
        m.insert("note".into(), "Secret thought".into());
        let ops = s.set(1, "hl", "h", &m);
        let sealed = seal_batch(&key, &ops);
        assert!(!sealed.windows(6).any(|w| w == b"Secret"));
        assert_eq!(open_batch(&key, &sealed).unwrap(), ops);
        assert!(open_batch(&crate::random(), &sealed).is_err());
        let code = link_code("https://library.example.com:8443/x", &key);
        assert_eq!(parse_link_code(&code).unwrap(), ("https://library.example.com:8443/x".to_string(), key));
    }
}
