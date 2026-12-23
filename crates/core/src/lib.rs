//! FluidLibrary core. Shared by every platform: compiled natively for the desktop,
//! Android and server builds, and to WebAssembly for the web app (which the desktop and
//! Android shells also run).
//!
//! * [`app::App`]: the library (books, shelves, highlights, bookmarks, drawings, reading
//!   sessions, settings) behind one JSON command interface.
//! * [`formats`]: reads EPUB, CBZ, FB2 and TXT files (metadata, cover, table of contents,
//!   chapters and pictures). PDFs are rendered by the web layer.
//! * [`store`] and [`sync`]: the replicated store and end-to-end encrypted sync.

#![allow(clippy::needless_range_loop, clippy::inconsistent_digit_grouping, clippy::field_reassign_with_default, clippy::chunks_exact_to_as_chunks)]

pub mod app;
pub mod crypto;
pub mod date;
pub mod formats;
pub mod hlc;
pub mod opds;
pub mod schedule;
pub mod store;
pub mod sync;
pub mod zip;

pub use app::App;

pub const VERSION: &str = env!("CARGO_PKG_VERSION");

/// Random bytes from the operating system (or the browser's crypto in WebAssembly).
pub fn random<const N: usize>() -> [u8; N] {
    let mut b = [0u8; N];
    getrandom::getrandom(&mut b).expect("rng");
    b
}

pub fn rand_hex(bytes: usize) -> String {
    let mut b = vec![0u8; bytes];
    getrandom::getrandom(&mut b).expect("rng");
    b.iter().map(|x| format!("{x:02x}")).collect()
}

pub fn compress(data: &[u8]) -> Vec<u8> {
    ruzstd::encoding::compress_to_vec(data, ruzstd::encoding::CompressionLevel::Fastest)
}

pub fn decompress(data: &[u8]) -> Result<Vec<u8>, String> {
    use std::io::Read;
    let mut dec = ruzstd::decoding::StreamingDecoder::new(data).map_err(|e| e.to_string())?;
    let mut out = Vec::new();
    dec.read_to_end(&mut out).map_err(|e| e.to_string())?;
    Ok(out)
}

pub fn b64(b: &[u8]) -> String {
    use base64::Engine;
    base64::engine::general_purpose::STANDARD.encode(b)
}

pub fn unb64(s: &str) -> Result<Vec<u8>, String> {
    use base64::Engine;
    base64::engine::general_purpose::STANDARD.decode(s.trim()).map_err(|_| "Invalid base64".to_string())
}

/// Hex SHA-256, used as a book file's identity (the same file imported twice is a duplicate).
pub fn sha256_hex(b: &[u8]) -> String {
    use sha2::{Digest, Sha256};
    Sha256::digest(b).iter().map(|x| format!("{x:02x}")).collect()
}
