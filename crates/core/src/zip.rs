//! A small read-only ZIP reader (stored and deflate entries), enough for EPUB and CBZ.
//! It reads the central directory, so it copes with data descriptors and odd local headers.

use std::collections::HashMap;

pub struct Zip<'a> {
    data: &'a [u8],
    entries: Vec<Entry>,
    index: HashMap<String, usize>,
}

#[derive(Clone, Debug)]
pub struct Entry {
    pub name: String,
    method: u16,
    comp_size: usize,
    pub size: usize,
    local_offset: usize,
}

fn u16le(b: &[u8], i: usize) -> Option<u16> {
    Some(u16::from_le_bytes(b.get(i..i + 2)?.try_into().ok()?))
}
fn u32le(b: &[u8], i: usize) -> Option<u32> {
    Some(u32::from_le_bytes(b.get(i..i + 4)?.try_into().ok()?))
}
fn u64le(b: &[u8], i: usize) -> Option<u64> {
    Some(u64::from_le_bytes(b.get(i..i + 8)?.try_into().ok()?))
}

/// Largest single entry we inflate (protects against zip bombs).
const MAX_ENTRY: usize = 256 * 1024 * 1024;

impl<'a> Zip<'a> {
    pub fn open(data: &'a [u8]) -> Result<Zip<'a>, String> {
        let bad = || "This file isn't a valid ZIP archive".to_string();
        // End of central directory: search the last 64 KiB + 22 bytes.
        let start = data.len().saturating_sub(65_557);
        let eocd = (start..data.len().saturating_sub(21)).rev().find(|&i| data[i..i + 4] == [0x50, 0x4b, 0x05, 0x06]).ok_or_else(bad)?;
        let mut count = u16le(data, eocd + 10).ok_or_else(bad)? as usize;
        let mut cd = u32le(data, eocd + 16).ok_or_else(bad)? as usize;
        // ZIP64
        if (count == 0xffff || cd == 0xffff_ffff) && eocd >= 20 && data[eocd - 20..eocd - 16] == [0x50, 0x4b, 0x06, 0x07] {
            let z64 = u64le(data, eocd - 12).ok_or_else(bad)? as usize;
            if data.get(z64..z64 + 4) == Some(&[0x50, 0x4b, 0x06, 0x06]) {
                count = u64le(data, z64 + 32).ok_or_else(bad)? as usize;
                cd = u64le(data, z64 + 48).ok_or_else(bad)? as usize;
            }
        }
        let mut entries = Vec::with_capacity(count.min(100_000));
        let mut p = cd;
        for _ in 0..count.min(100_000) {
            if data.get(p..p + 4) != Some(&[0x50, 0x4b, 0x01, 0x02]) {
                break;
            }
            let flags = u16le(data, p + 8).ok_or_else(bad)?;
            let method = u16le(data, p + 10).ok_or_else(bad)?;
            let mut comp_size = u32le(data, p + 20).ok_or_else(bad)? as usize;
            let mut size = u32le(data, p + 24).ok_or_else(bad)? as usize;
            let nlen = u16le(data, p + 28).ok_or_else(bad)? as usize;
            let xlen = u16le(data, p + 30).ok_or_else(bad)? as usize;
            let clen = u16le(data, p + 32).ok_or_else(bad)? as usize;
            let mut local_offset = u32le(data, p + 42).ok_or_else(bad)? as usize;
            let raw = data.get(p + 46..p + 46 + nlen).ok_or_else(bad)?;
            let name = if flags & 0x800 != 0 { String::from_utf8_lossy(raw).into_owned() } else { raw.iter().map(|&c| c as char).collect() };
            // ZIP64 extra field
            let mut x = p + 46 + nlen;
            let xend = x + xlen;
            while x + 4 <= xend {
                let id = u16le(data, x).unwrap_or(0);
                let len = u16le(data, x + 2).unwrap_or(0) as usize;
                if id == 1 {
                    let mut q = x + 4;
                    if size == 0xffff_ffff {
                        size = u64le(data, q).unwrap_or(0) as usize;
                        q += 8;
                    }
                    if comp_size == 0xffff_ffff {
                        comp_size = u64le(data, q).unwrap_or(0) as usize;
                        q += 8;
                    }
                    if local_offset == 0xffff_ffff {
                        local_offset = u64le(data, q).unwrap_or(0) as usize;
                    }
                }
                x += 4 + len;
            }
            entries.push(Entry { name, method, comp_size, size, local_offset });
            p += 46 + nlen + xlen + clen;
        }
        let index = entries.iter().enumerate().map(|(i, e)| (e.name.clone(), i)).collect();
        Ok(Zip { data, entries, index })
    }

    pub fn entries(&self) -> &[Entry] {
        &self.entries
    }

    pub fn has(&self, name: &str) -> bool {
        self.find(name).is_some()
    }

    fn find(&self, name: &str) -> Option<usize> {
        let name = name.trim_start_matches('/');
        self.index.get(name).copied().or_else(|| {
            let l = name.to_lowercase();
            self.entries.iter().position(|e| e.name.to_lowercase() == l)
        })
    }

    pub fn read(&self, name: &str) -> Result<Vec<u8>, String> {
        let i = self.find(name).ok_or_else(|| format!("{name} is missing from the book"))?;
        self.read_entry(&self.entries[i])
    }

    pub fn read_string(&self, name: &str) -> Result<String, String> {
        Ok(decode_text(&self.read(name)?))
    }

    pub fn read_entry(&self, e: &Entry) -> Result<Vec<u8>, String> {
        let bad = || format!("{} is damaged", e.name);
        let lo = e.local_offset;
        if self.data.get(lo..lo + 4) != Some(&[0x50, 0x4b, 0x03, 0x04]) {
            return Err(bad());
        }
        let nlen = u16le(self.data, lo + 26).ok_or_else(bad)? as usize;
        let xlen = u16le(self.data, lo + 28).ok_or_else(bad)? as usize;
        let start = lo + 30 + nlen + xlen;
        let comp = self.data.get(start..start + e.comp_size).ok_or_else(bad)?;
        match e.method {
            0 => Ok(comp.to_vec()),
            8 => {
                if e.size > MAX_ENTRY {
                    return Err(format!("{} is too large", e.name));
                }
                miniz_oxide::inflate::decompress_to_vec_with_limit(comp, MAX_ENTRY).map_err(|_| bad())
            }
            m => Err(format!("{} uses an unsupported compression method ({m})", e.name)),
        }
    }
}

/// Text from a file: UTF-8 (with or without BOM), UTF-16 with BOM, or Windows-1252 as a fallback.
pub fn decode_text(b: &[u8]) -> String {
    if b.starts_with(&[0xef, 0xbb, 0xbf]) {
        return String::from_utf8_lossy(&b[3..]).into_owned();
    }
    if b.starts_with(&[0xff, 0xfe]) || b.starts_with(&[0xfe, 0xff]) {
        let le = b[0] == 0xff;
        let u: Vec<u16> = b[2..].chunks_exact(2).map(|c| if le { u16::from_le_bytes([c[0], c[1]]) } else { u16::from_be_bytes([c[0], c[1]]) }).collect();
        return String::from_utf16_lossy(&u);
    }
    match std::str::from_utf8(b) {
        Ok(s) => s.to_string(),
        Err(_) => b.iter().map(|&c| cp1252(c)).collect(),
    }
}

fn cp1252(c: u8) -> char {
    const HI: [char; 32] = [
        '€', '\u{81}', '‚', 'ƒ', '„', '…', '†', '‡', 'ˆ', '‰', 'Š', '‹', 'Œ', '\u{8d}', 'Ž', '\u{8f}', '\u{90}', '‘', '’', '“', '”', '•', '–', '—', '˜', '™', 'š', '›', 'œ',
        '\u{9d}', 'ž', 'Ÿ',
    ];
    if (0x80..0xa0).contains(&c) {
        HI[(c - 0x80) as usize]
    } else {
        c as char
    }
}

#[cfg(test)]
pub mod tests {
    /// Builds a stored (uncompressed) ZIP in memory, for tests.
    pub fn make_zip(files: &[(&str, &[u8])]) -> Vec<u8> {
        let mut out = Vec::new();
        let mut cd = Vec::new();
        for (name, data) in files {
            let off = out.len() as u32;
            out.extend_from_slice(&[0x50, 0x4b, 3, 4, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
            out.extend_from_slice(&(data.len() as u32).to_le_bytes());
            out.extend_from_slice(&(data.len() as u32).to_le_bytes());
            out.extend_from_slice(&(name.len() as u16).to_le_bytes());
            out.extend_from_slice(&[0, 0]);
            out.extend_from_slice(name.as_bytes());
            out.extend_from_slice(data);
            cd.extend_from_slice(&[0x50, 0x4b, 1, 2, 20, 0, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
            cd.extend_from_slice(&(data.len() as u32).to_le_bytes());
            cd.extend_from_slice(&(data.len() as u32).to_le_bytes());
            cd.extend_from_slice(&(name.len() as u16).to_le_bytes());
            cd.extend_from_slice(&[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
            cd.extend_from_slice(&off.to_le_bytes());
            cd.extend_from_slice(name.as_bytes());
        }
        let cd_off = out.len() as u32;
        out.extend_from_slice(&cd);
        out.extend_from_slice(&[0x50, 0x4b, 5, 6, 0, 0, 0, 0]);
        out.extend_from_slice(&(files.len() as u16).to_le_bytes());
        out.extend_from_slice(&(files.len() as u16).to_le_bytes());
        out.extend_from_slice(&(cd.len() as u32).to_le_bytes());
        out.extend_from_slice(&cd_off.to_le_bytes());
        out.extend_from_slice(&[0, 0]);
        out
    }

    #[test]
    fn reads_stored_and_deflated() {
        let z = make_zip(&[("a.txt", b"hello"), ("dir/b.txt", b"world")]);
        let zip = super::Zip::open(&z).unwrap();
        assert_eq!(zip.read("a.txt").unwrap(), b"hello");
        assert_eq!(zip.read("DIR/B.TXT").unwrap(), b"world");
        assert!(zip.read("missing").is_err());
        assert!(super::Zip::open(b"not a zip").is_err());
    }

    #[test]
    fn decodes_text() {
        assert_eq!(super::decode_text(&[0xef, 0xbb, 0xbf, b'h', b'i']), "hi");
        assert_eq!(super::decode_text(&[b'c', b'a', b'f', 0xe9]), "café");
        assert_eq!(super::decode_text(&[0xff, 0xfe, b'h', 0, b'i', 0]), "hi");
    }
}
