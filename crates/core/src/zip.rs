//! A small read-only ZIP reader (stored and deflate entries), enough for EPUB and CBZ.
//! It reads the central directory, so it copes with data descriptors and odd local headers.

use std::collections::HashMap;

pub struct Zip<'a> {
    data: &'a [u8],
    entries: Vec<Entry>,
    index: HashMap<String, usize>,
    /// The central directory was missing or broken, so entries were recovered from the
    /// local headers: the archive is probably cut short.
    pub recovered: bool,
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
        // Read the central directory; if it's missing or unusable (a download that stopped early,
        // a huge comment, bytes added in front), recover the entries from their local headers.
        match Self::open_cd(data) {
            Ok(z) if !z.entries.is_empty() => Ok(z),
            first => {
                let entries = scan_local(data);
                if entries.is_empty() {
                    return first.and_then(|_| Err("This file isn't a valid ZIP archive".to_string()));
                }
                let index = entries.iter().enumerate().map(|(i, e)| (e.name.clone(), i)).collect();
                Ok(Zip { data, entries, index, recovered: true })
            }
        }
    }

    fn open_cd(data: &'a [u8]) -> Result<Zip<'a>, String> {
        let bad = || "This file isn't a valid ZIP archive".to_string();
        // End of central directory: search the last 64 KiB + 22 bytes.
        let start = data.len().saturating_sub(65_557);
        let eocd = (start..data.len().saturating_sub(21)).rev().find(|&i| data[i..i + 4] == [0x50, 0x4b, 0x05, 0x06]).ok_or_else(bad)?;
        let mut count = u16le(data, eocd + 10).ok_or_else(bad)? as usize;
        let cd_size = u32le(data, eocd + 12).ok_or_else(bad)? as usize;
        let mut cd = u32le(data, eocd + 16).ok_or_else(bad)? as usize;
        // ZIP64
        if (count == 0xffff || cd == 0xffff_ffff) && eocd >= 20 && data[eocd - 20..eocd - 16] == [0x50, 0x4b, 0x06, 0x07] {
            let z64 = u64le(data, eocd - 12).ok_or_else(bad)? as usize;
            if data.get(z64..z64 + 4) == Some(&[0x50, 0x4b, 0x06, 0x06]) {
                count = u64le(data, z64 + 32).ok_or_else(bad)? as usize;
                cd = u64le(data, z64 + 48).ok_or_else(bad)? as usize;
            }
        }
        // Bytes added in front of the archive shift every offset by the same amount.
        let mut shift = if cd != 0xffff_ffff { eocd.saturating_sub(cd + cd_size) } else { 0 };
        if shift > 0 && data.get(cd..cd + 4) != Some(&[0x50, 0x4b, 0x01, 0x02]) && data.get(cd + shift..cd + shift + 4) == Some(&[0x50, 0x4b, 0x01, 0x02]) {
            cd += shift;
        } else {
            shift = 0;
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
            if shift > 0 && data.get(local_offset..local_offset + 4) != Some(&[0x50, 0x4b, 0x03, 0x04]) {
                local_offset += shift;
            }
            entries.push(Entry { name, method, comp_size, size, local_offset });
            p += 46 + nlen + xlen + clen;
        }
        let index = entries.iter().enumerate().map(|(i, e)| (e.name.clone(), i)).collect();
        Ok(Zip { data, entries, index, recovered: false })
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
/// Entries found by walking the local file headers from the front: for archives whose central
/// directory is missing or broken. Entries written with a data descriptor (sizes after the data)
/// end at the descriptor whose size matches, or at the next header; a cut-off last entry is dropped.
fn scan_local(data: &[u8]) -> Vec<Entry> {
    const LOCAL: [u8; 4] = [0x50, 0x4b, 0x03, 0x04];
    let find = |from: usize, sig: &[u8]| data.get(from..).and_then(|d| d.windows(4).position(|w| w == sig)).map(|i| from + i);
    let mut out = Vec::new();
    let Some(mut p) = find(0, &LOCAL) else { return out };
    while out.len() < 100_000 && data.get(p..p + 4) == Some(&LOCAL) {
        let (Some(flags), Some(method), Some(c), Some(sz), Some(nlen), Some(xlen)) =
            (u16le(data, p + 6), u16le(data, p + 8), u32le(data, p + 18), u32le(data, p + 22), u16le(data, p + 26), u16le(data, p + 28))
        else {
            break;
        };
        let start = p + 30 + nlen as usize + xlen as usize;
        let Some(raw) = data.get(p + 30..p + 30 + nlen as usize) else { break };
        let name = if flags & 0x800 != 0 { String::from_utf8_lossy(raw).into_owned() } else { raw.iter().map(|&c| c as char).collect() };
        let (comp, mut size, next);
        if flags & 8 == 0 && c != 0xffff_ffff && (c != 0 || method == 0) {
            comp = c as usize;
            size = sz as usize;
            next = start + comp;
        } else {
            // Look for the data descriptor whose compressed size matches where it sits.
            let mut q = start;
            let mut found = None;
            while let Some(d) = find(q, &[0x50, 0x4b, 0x07, 0x08]) {
                if u32le(data, d + 8).map(|v| v as usize) == Some(d - start) {
                    found = Some((d - start, u32le(data, d + 12).unwrap_or(0) as usize, d + 16));
                    break;
                }
                q = d + 1;
            }
            match found.or_else(|| find(start, &LOCAL).or_else(|| find(start, &[0x50, 0x4b, 0x01, 0x02])).map(|n| (n - start, 0, n))) {
                Some((cs, us, n)) => {
                    comp = cs;
                    size = us;
                    next = n;
                }
                None => break, // cut off
            }
        }
        if start + comp > data.len() {
            break;
        }
        if size == 0 && method == 0 {
            size = comp;
        }
        if !name.ends_with('/') {
            out.push(Entry { name, method, comp_size: comp, size, local_offset: p });
        }
        match find(next, &LOCAL) {
            Some(n) if n == next || data.get(next..n).is_some_and(|gap| gap.len() <= 16) => p = n,
            _ => break,
        }
    }
    out
}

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
        '€', '\u{81}', '‚', 'ƒ', '„', '…', '†', '‡', 'ˆ', '‰', 'Š', '‹', 'Œ', '\u{8d}', 'Ž', '\u{8f}', '\u{90}', '‘', '’', '“', '”', '•', '–', '—', '˜', '™',
        'š', '›', 'œ', '\u{9d}', 'ž', 'Ÿ',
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
    fn recovers_damaged_archives() {
        let z = make_zip(&[("mimetype", b"application/epub+zip"), ("META-INF/container.xml", b"<container/>"), ("c.opf", b"<package/>")]);
        // A download that stopped before the central directory.
        let cut = &z[..z.iter().rposition(|_| true).unwrap() - 120];
        let zip = super::Zip::open(cut).unwrap();
        assert_eq!(zip.read("META-INF/container.xml").unwrap(), b"<container/>");
        // Bytes added in front of the archive.
        let mut pre = b"junk header bytes".to_vec();
        pre.extend_from_slice(&z);
        let zip = super::Zip::open(&pre).unwrap();
        assert_eq!(zip.read("c.opf").unwrap(), b"<package/>");
        // No central directory and an entry written with a data descriptor.
        let mut dd = Vec::new();
        dd.extend_from_slice(&[0x50, 0x4b, 3, 4, 20, 0, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 0, 0, 0]);
        dd.extend_from_slice(b"a.txt");
        dd.extend_from_slice(b"hello");
        dd.extend_from_slice(&[0x50, 0x4b, 7, 8, 0, 0, 0, 0, 5, 0, 0, 0, 5, 0, 0, 0]);
        let zip = super::Zip::open(&dd).unwrap();
        assert_eq!(zip.read("a.txt").unwrap(), b"hello");
    }

    #[test]
    fn decodes_text() {
        assert_eq!(super::decode_text(&[0xef, 0xbb, 0xbf, b'h', b'i']), "hi");
        assert_eq!(super::decode_text(&[b'c', b'a', b'f', 0xe9]), "café");
        assert_eq!(super::decode_text(&[0xff, 0xfe, b'h', 0, b'i', 0]), "hi");
    }
}
