//! Old Word documents (.doc, Word 97 to 2003, and Word 6/95): the text and its paragraphs are
//! read from the compound file and laid out like a plain-text book (chapters from lines such as
//! "Chapter 3"). Title and author come from the document's summary information.

use super::BookInfo;

/// A Compound File (the container of .doc, .xls and .ppt files).
struct Cfb<'a> {
    d: &'a [u8],
    shift: u32,
    fat: Vec<u32>,
    minifat: Vec<u32>,
    mini: Vec<u8>,
    cutoff: u64,
    dir: Vec<(String, u8, u32, u64)>, // name, type, start sector, size
}

const END: u32 = 0xFFFF_FFFE;

fn u16_at(d: &[u8], o: usize) -> Option<u16> {
    d.get(o..o + 2).map(|b| u16::from_le_bytes([b[0], b[1]]))
}
fn u32_at(d: &[u8], o: usize) -> Option<u32> {
    d.get(o..o + 4).map(|b| u32::from_le_bytes([b[0], b[1], b[2], b[3]]))
}

impl<'a> Cfb<'a> {
    fn open(d: &'a [u8]) -> Result<Cfb<'a>, String> {
        let bad = || "This Word file is damaged".to_string();
        if !d.starts_with(&[0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]) {
            return Err(bad());
        }
        let shift = u16_at(d, 0x1E).ok_or_else(bad)? as u32;
        if !(7..=16).contains(&shift) {
            return Err(bad());
        }
        let ssize = 1usize << shift;
        let mut c = Cfb { d, shift, fat: Vec::new(), minifat: Vec::new(), mini: Vec::new(), cutoff: u32_at(d, 0x38).unwrap_or(4096) as u64, dir: Vec::new() };
        // the FAT's own sectors: 109 in the header, the rest in the DIFAT chain
        let mut fat_secs: Vec<u32> = (0..109).filter_map(|k| u32_at(d, 0x4C + k * 4)).filter(|&s| s < 0xFFFF_FFFA).collect();
        let (mut di, mut guard) = (u32_at(d, 0x44).unwrap_or(END), 0);
        while di < 0xFFFF_FFFA && guard < 100_000 {
            let o = c.offset(di);
            let n = ssize / 4 - 1;
            fat_secs.extend((0..n).filter_map(|k| u32_at(d, o + k * 4)).filter(|&s| s < 0xFFFF_FFFA));
            di = u32_at(d, o + n * 4).unwrap_or(END);
            guard += 1;
        }
        for s in fat_secs {
            let o = c.offset(s);
            c.fat.extend((0..ssize / 4).map(|k| u32_at(d, o + k * 4).unwrap_or(END)));
        }
        // directory
        let dirdata = c.chain(u32_at(d, 0x30).ok_or_else(bad)?, u64::MAX);
        for e in dirdata.chunks_exact(128) {
            let nlen = (u16_at(e, 64).unwrap_or(0) as usize).min(64);
            let name = String::from_utf16_lossy(&e[..nlen.saturating_sub(2)].chunks_exact(2).map(|b| u16::from_le_bytes([b[0], b[1]])).collect::<Vec<_>>());
            let size = u32_at(e, 120).unwrap_or(0) as u64 | if shift > 9 { (u32_at(e, 124).unwrap_or(0) as u64) << 32 } else { 0 };
            c.dir.push((name, e[66], u32_at(e, 116).unwrap_or(END), size));
        }
        let root = c.dir.first().filter(|e| e.1 == 5).cloned().ok_or_else(bad)?;
        c.mini = c.chain(root.2, root.3);
        let mf = c.chain(u32_at(d, 0x3C).unwrap_or(END), u64::MAX);
        c.minifat = mf.chunks_exact(4).map(|b| u32::from_le_bytes([b[0], b[1], b[2], b[3]])).collect();
        Ok(c)
    }

    fn offset(&self, sector: u32) -> usize {
        ((sector as usize) + 1) << self.shift
    }

    /// The bytes of a chain of sectors, cut to `size`.
    fn chain(&self, mut s: u32, size: u64) -> Vec<u8> {
        let ssize = 1usize << self.shift;
        let mut out = Vec::new();
        let mut n = 0;
        while s < 0xFFFF_FFFA && (out.len() as u64) < size && n <= self.fat.len() {
            let o = self.offset(s);
            let Some(b) = self.d.get(o..(o + ssize).min(self.d.len())) else { break };
            out.extend_from_slice(b);
            s = self.fat.get(s as usize).copied().unwrap_or(END);
            n += 1;
        }
        if size != u64::MAX {
            out.truncate(size as usize);
        }
        out
    }

    fn stream(&self, name: &str) -> Option<Vec<u8>> {
        let (_, _, start, size) = self.dir.iter().find(|e| e.1 == 2 && e.0.eq_ignore_ascii_case(name))?.clone();
        if size >= self.cutoff {
            return Some(self.chain(start, size));
        }
        let mut out = Vec::new();
        let (mut s, mut n) = (start, 0);
        while s < 0xFFFF_FFFA && (out.len() as u64) < size && n <= self.minifat.len() {
            let o = s as usize * 64;
            out.extend_from_slice(self.mini.get(o..(o + 64).min(self.mini.len()))?);
            s = self.minifat.get(s as usize).copied().unwrap_or(END);
            n += 1;
        }
        out.truncate(size as usize);
        Some(out)
    }
}

/// Windows-1252, the code page of 8-bit text in Word files.
fn cp1252(b: &[u8]) -> String {
    const HI: [char; 32] = [
        '€', '\u{81}', '‚', 'ƒ', '„', '…', '†', '‡', 'ˆ', '‰', 'Š', '‹', 'Œ', '\u{8d}', 'Ž', '\u{8f}', '\u{90}', '‘', '’', '“', '”', '•', '–', '—', '˜', '™',
        'š', '›', 'œ', '\u{9d}', 'ž', 'Ÿ',
    ];
    b.iter().map(|&c| if (0x80..0xA0).contains(&c) { HI[(c - 0x80) as usize] } else { c as char }).collect()
}

/// The main text of the document (no headers, footnotes or comments), with Word's marks.
fn main_text(c: &Cfb) -> Result<String, String> {
    let wd = c.stream("WordDocument").ok_or("This file isn't a Word document")?;
    if u16_at(&wd, 0) != Some(0xA5EC) && u16_at(&wd, 0) != Some(0xA5DC) {
        return Err("This file isn't a Word document".into());
    }
    let flags = u16_at(&wd, 0x0A).unwrap_or(0);
    if flags & 0x0100 != 0 {
        return Err("This Word document is password-protected. Open it in Word, remove the password, and add it again.".into());
    }
    let nfib = u16_at(&wd, 2).unwrap_or(0);
    if nfib < 0x00C1 {
        // Word 6/95: one run of 8-bit text
        let (a, b) = (u32_at(&wd, 0x18).unwrap_or(0) as usize, u32_at(&wd, 0x1C).unwrap_or(0) as usize);
        return wd.get(a..b.min(wd.len())).map(cp1252).ok_or_else(|| "This Word file is damaged".into());
    }
    // the FIB's variable parts: rgW, rgLw (ccpText), then the fc/lcb pairs (Clx is pair 33)
    let csw = u16_at(&wd, 32).unwrap_or(14) as usize;
    let lw = 34 + csw * 2;
    let cslw = u16_at(&wd, lw).unwrap_or(22) as usize;
    let ccp_text = u32_at(&wd, lw + 2 + 12).unwrap_or(u32::MAX);
    let pairs = lw + 2 + cslw * 4 + 2;
    let fc_clx = u32_at(&wd, pairs + 33 * 8).unwrap_or(0) as usize;
    let lcb_clx = u32_at(&wd, pairs + 33 * 8 + 4).unwrap_or(0) as usize;
    let table = c.stream(if flags & 0x0200 != 0 { "1Table" } else { "0Table" }).ok_or("This Word file is damaged")?;
    let clx = table.get(fc_clx..fc_clx + lcb_clx).ok_or("This Word file is damaged")?;
    // skip Prc blocks to the piece table
    let mut i = 0;
    while clx.get(i) == Some(&1) {
        i += 3 + u16_at(clx, i + 1).unwrap_or(0) as usize;
    }
    if clx.get(i) != Some(&2) {
        return Err("This Word file is damaged".into());
    }
    let lcb = u32_at(clx, i + 1).unwrap_or(0) as usize;
    let plc = clx.get(i + 5..i + 5 + lcb).ok_or("This Word file is damaged")?;
    let n = (lcb.saturating_sub(4)) / 12;
    let mut out = String::new();
    for k in 0..n {
        let (cp0, cp1) = (u32_at(plc, k * 4).unwrap_or(0), u32_at(plc, k * 4 + 4).unwrap_or(0));
        if cp0 >= ccp_text {
            break;
        }
        let count = (cp1.min(ccp_text).saturating_sub(cp0)) as usize;
        let fc = u32_at(plc, (n + 1) * 4 + k * 8 + 2).unwrap_or(0);
        if fc & 0x4000_0000 != 0 {
            let o = ((fc & 0x3FFF_FFFF) / 2) as usize;
            if let Some(b) = wd.get(o..(o + count).min(wd.len())) {
                out.push_str(&cp1252(b));
            }
        } else {
            let o = fc as usize;
            if let Some(b) = wd.get(o..(o + count * 2).min(wd.len())) {
                out.push_str(&String::from_utf16_lossy(&b.chunks_exact(2).map(|x| u16::from_le_bytes([x[0], x[1]])).collect::<Vec<_>>()));
            }
        }
    }
    Ok(out)
}

/// Word's marks to plain text: paragraphs become blank-line separated, fields keep their result.
fn clean(raw: &str) -> String {
    let mut out = String::with_capacity(raw.len());
    let mut fields: Vec<bool> = Vec::new(); // per open field: showing its result yet?
    for ch in raw.chars() {
        match ch {
            '\u{13}' => fields.push(false),
            '\u{14}' => {
                if let Some(f) = fields.last_mut() {
                    *f = true;
                }
            }
            '\u{15}' => {
                fields.pop();
            }
            _ if fields.last() == Some(&false) => {}
            '\r' | '\u{07}' | '\u{0c}' => out.push_str("\n\n"),
            '\u{0b}' => out.push('\n'),
            '\t' => out.push(' '),
            '\u{1e}' => out.push('-'),
            '\u{1f}' => {}
            c if (c as u32) < 0x20 => {}
            c => out.push(c),
        }
    }
    out
}

/// Title and author from the "\x05SummaryInformation" property set.
fn summary(c: &Cfb) -> (String, String) {
    let Some(s) = c.stream("\u{5}SummaryInformation") else { return Default::default() };
    let Some(sec) = u32_at(&s, 44).map(|v| v as usize) else { return Default::default() };
    let count = u32_at(&s, sec + 4).unwrap_or(0).min(256) as usize;
    let (mut title, mut author) = (String::new(), String::new());
    for k in 0..count {
        let (Some(pid), Some(off)) = (u32_at(&s, sec + 8 + k * 8), u32_at(&s, sec + 12 + k * 8)) else { break };
        let o = sec + off as usize;
        if u32_at(&s, o) != Some(0x1E) {
            continue;
        }
        let len = u32_at(&s, o + 4).unwrap_or(0) as usize;
        let v = s.get(o + 8..o + 8 + len).map(|b| cp1252(b).trim_matches(char::from(0)).trim().to_string()).unwrap_or_default();
        match pid {
            2 => title = v,
            4 => author = v,
            _ => {}
        }
    }
    (title, author)
}

pub fn open(data: &[u8], name: &str) -> Result<(Vec<String>, BookInfo), String> {
    let c = Cfb::open(data)?;
    let text = clean(&main_text(&c)?);
    if text.trim().is_empty() {
        return Err("This Word document is empty".into());
    }
    let (html, mut info) = super::txt::open(text.as_bytes(), name);
    info.format = "DOC".into();
    let (title, author) = summary(&c);
    if !title.is_empty() {
        info.title = title;
    }
    if !author.is_empty() {
        info.authors.push(author);
    }
    Ok((html, info))
}

#[cfg(test)]
mod tests {
    #[test]
    fn cleans_word_marks() {
        let raw = "Chapter 1\rThe \u{13} HYPERLINK \"x\" \u{14}harbor\u{15} was\tquiet.\u{0b}Still.\rCell\u{07}";
        assert_eq!(super::clean(raw), "Chapter 1\n\nThe harbor was quiet.\nStill.\n\nCell\n\n");
    }

    #[test]
    fn reads_doc() {
        let d = std::fs::read(concat!(env!("CARGO_MANIFEST_DIR"), "/tests/fixtures/lanterns.doc")).unwrap();
        assert_eq!(crate::formats::sniff(&d, "x.doc"), "doc");
        let b = crate::formats::Book::open("x.doc", d).unwrap();
        assert_eq!(b.info().format, "DOC");
        assert_eq!(b.info().title, "The Lantern Keepers");
        assert_eq!(b.info().authors, vec!["Orla Penhallow"]);
        assert_eq!(
            b.info().toc.iter().map(|t| t.title.as_str()).collect::<Vec<_>>(),
            ["Chapter 1: The First Dark", "Chapter 2: A Map of Small Lights", "Chapter 3: What the River Said"]
        );
        let c = b.chapter(1).unwrap();
        assert!(c.html.contains("<p>The lanterns on Harrow Street went out one by one, and nobody in town could say why. Again and again.</p>"), "{}", c.html);
    }
}
