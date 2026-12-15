//! Reading book files. [`Book::open`] detects the format from the file's bytes, and gives
//! the metadata, cover, table of contents and chapters. Chapters come back as HTML for the
//! web layer to sanitize and lay out; pictures come back through [`Book::resource`].

mod cbz;
mod doc;
mod docx;
mod epub;
mod fb2;
mod txt;
pub mod xml;

use serde::Serialize;

#[derive(Clone, Debug, Default, Serialize)]
pub struct BookInfo {
    /// EPUB, CBZ, FB2, TXT, DOCX or DOC.
    pub format: String,
    pub title: String,
    pub authors: Vec<String>,
    pub series: Option<String>,
    pub series_index: Option<f64>,
    pub publisher: String,
    pub year: Option<i32>,
    pub language: String,
    pub isbn: String,
    pub description: String,
    pub subjects: Vec<String>,
    /// Path of the cover picture inside the book, if it has one.
    pub cover: Option<String>,
    pub toc: Vec<TocItem>,
    pub chapters: Vec<ChapterRef>,
    pub words: usize,
    /// Pre-paginated EPUB (picture books, comics): shown as pages, not reflowed.
    pub fixed_layout: bool,
    /// Right-to-left page order (manga, Arabic, Hebrew).
    pub rtl: bool,
    /// The file is damaged or cut short (usually a download that didn't finish): what's
    /// readable was kept, but parts of the book are missing.
    pub incomplete: bool,
}

#[derive(Clone, Debug, Default, Serialize)]
pub struct TocItem {
    pub title: String,
    pub chapter: usize,
    pub anchor: String,
    pub depth: usize,
}

#[derive(Clone, Debug, Default, Serialize)]
pub struct ChapterRef {
    pub path: String,
    pub words: usize,
}

#[derive(Debug, Serialize)]
pub struct Chapter {
    pub html: String,
    /// Where the chapter lives inside the book, for resolving relative links and pictures.
    pub path: String,
}

enum Kind {
    Epub(epub::Epub),
    Cbz(Vec<String>),
    Fb2(fb2::Fb2),
    Txt(Vec<String>),
    /// Word documents: chapters as HTML; .docx pictures are read from the zip.
    Docx(Vec<String>),
    Doc(Vec<String>),
}

pub struct Book {
    data: Vec<u8>,
    kind: Kind,
    info: BookInfo,
}

/// What kind of file this is, from its first bytes. `pdf` and `mobi` are recognized so the
/// app can say what to do with them.
pub fn sniff(data: &[u8], name: &str) -> &'static str {
    let ext = name.rsplit('.').next().unwrap_or("").to_lowercase();
    if data.starts_with(b"%PDF") {
        return "pdf";
    }
    if data.len() > 68 && (&data[60..68] == b"BOOKMOBI" || &data[60..68] == b"TEXtREAd") {
        return "mobi";
    }
    if data.starts_with(&[0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]) {
        return "doc";
    }
    if data.starts_with(b"Rar!") {
        return "cbr";
    }
    if data.starts_with(b"PK\x03\x04") {
        return match crate::zip::Zip::open(data) {
            Ok(z) if z.has("META-INF/container.xml") => "epub",
            Ok(z) if z.has("word/document.xml") => "docx",
            Ok(z) if z.entries().iter().any(|e| e.name.to_lowercase().ends_with(".fb2")) => "fb2",
            // An EPUB missing its container.xml (cut off or badly made) still has its XHTML chapters.
            Ok(z) if z.entries().iter().any(|e| e.name.to_lowercase().ends_with(".xhtml") || e.name.to_lowercase().ends_with(".opf")) || ext == "epub" => {
                "epub"
            }
            Ok(z) if z.entries().iter().any(|e| is_image(&e.name)) => "cbz",
            _ if ext == "epub" => "epub",
            _ => "zip",
        };
    }
    let head = String::from_utf8_lossy(&data[..data.len().min(2048)]);
    if head.contains("<FictionBook") {
        return "fb2";
    }
    if std::str::from_utf8(&data[..data.len().min(4096)]).is_ok() || ["txt", "md", "text"].contains(&ext.as_str()) {
        return "txt";
    }
    "unknown"
}

pub fn is_image(name: &str) -> bool {
    let n = name.to_lowercase();
    !n.starts_with("__macosx/") && [".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif", ".bmp"].iter().any(|e| n.ends_with(e))
}

pub fn mime_of(path: &str) -> &'static str {
    let p = path.to_lowercase();
    match p.rsplit('.').next().unwrap_or("") {
        "jpg" | "jpeg" => "image/jpeg",
        "png" => "image/png",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "avif" => "image/avif",
        "svg" => "image/svg+xml",
        "bmp" => "image/bmp",
        "css" => "text/css",
        "ttf" => "font/ttf",
        "otf" => "font/otf",
        "woff" => "font/woff",
        "woff2" => "font/woff2",
        "xhtml" | "html" | "htm" => "application/xhtml+xml",
        _ => "application/octet-stream",
    }
}

/// Rough word count of an HTML or XML string (tags removed).
pub fn count_words(html: &str) -> usize {
    let mut n = 0;
    let mut in_tag = false;
    let mut in_word = false;
    for c in html.chars() {
        match c {
            '<' => {
                in_tag = true;
                in_word = false;
            }
            '>' => in_tag = false,
            _ if in_tag => {}
            c if c.is_alphanumeric() => {
                if !in_word {
                    n += 1;
                    in_word = true;
                }
            }
            _ => in_word = false,
        }
    }
    n
}

pub(crate) fn esc(s: &str) -> String {
    s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;")
}

/// "Last, First" becomes "First Last"; other names are kept as they are.
pub fn tidy_author(a: &str) -> String {
    let a = a.trim();
    match a.split_once(',') {
        Some((last, first)) if !first.trim().is_empty() && !last.contains(' ') && !first.contains(',') => format!("{} {}", first.trim(), last.trim()),
        _ => a.to_string(),
    }
}

/// A title from a file name: "the_lantern-cartographer (v2).epub" → "The lantern cartographer (v2)".
pub fn title_from_name(name: &str) -> String {
    let base = name.rsplit(['/', '\\']).next().unwrap_or(name);
    let stem = base.rsplit_once('.').map(|(s, _)| s).unwrap_or(base);
    let t = stem.replace(['_', '-'], " ").split_whitespace().collect::<Vec<_>>().join(" ");
    let mut c = t.chars();
    match c.next() {
        Some(f) => f.to_uppercase().collect::<String>() + c.as_str(),
        None => "Untitled".into(),
    }
}

impl Book {
    pub fn open(name: &str, data: Vec<u8>) -> Result<Book, String> {
        let (kind, mut info) = match sniff(&data, name) {
            "epub" => {
                let (e, info) = epub::Epub::open(&data)?;
                (Kind::Epub(e), info)
            }
            "cbz" => {
                let (p, info) = cbz::open(&data, name)?;
                (Kind::Cbz(p), info)
            }
            "fb2" => {
                let (f, info) = fb2::Fb2::open(&data)?;
                (Kind::Fb2(f), info)
            }
            "txt" => {
                let (c, info) = txt::open(&data, name);
                (Kind::Txt(c), info)
            }
            "docx" => {
                let (c, info) = docx::open(&data)?;
                (Kind::Docx(c), info)
            }
            "doc" => {
                let (c, info) = doc::open(&data, name)?;
                (Kind::Doc(c), info)
            }
            "pdf" => return Err("pdf".into()),
            "mobi" => return Err("MOBI and AZW3 books can't be opened yet. Convert them to EPUB with Calibre for now.".into()),
            "cbr" => return Err("CBR comics (RAR) can't be opened yet. Repack them as CBZ for now.".into()),
            _ => return Err("This file isn't a book FluidLibrary can read (EPUB, PDF, Word, CBZ, FB2 or TXT)".into()),
        };
        if info.title.trim().is_empty() {
            info.title = title_from_name(name);
        }
        info.authors = info.authors.iter().map(|a| tidy_author(a)).filter(|a| !a.is_empty()).collect();
        info.words = info.chapters.iter().map(|c| c.words).sum();
        Ok(Book { data, kind, info })
    }

    pub fn info(&self) -> &BookInfo {
        &self.info
    }

    pub fn chapter(&self, i: usize) -> Result<Chapter, String> {
        match &self.kind {
            Kind::Epub(e) => e.chapter(&self.data, i),
            Kind::Cbz(pages) => {
                let p = pages.get(i).ok_or("No such page")?;
                Ok(Chapter { html: format!(r#"<img src="{}" alt="Page {}">"#, esc(p), i + 1), path: String::new() })
            }
            Kind::Fb2(f) => f.chapter(i),
            Kind::Txt(c) | Kind::Doc(c) => c.get(i).map(|h| Chapter { html: h.clone(), path: String::new() }).ok_or_else(|| "No such chapter".into()),
            Kind::Docx(c) => c.get(i).map(|h| Chapter { html: h.clone(), path: "word/document.xml".into() }).ok_or_else(|| "No such chapter".into()),
        }
    }

    /// A picture, font or stylesheet from inside the book, by its path.
    pub fn resource(&self, path: &str) -> Result<(String, Vec<u8>), String> {
        match &self.kind {
            Kind::Epub(_) | Kind::Cbz(_) | Kind::Docx(_) => {
                let z = crate::zip::Zip::open(&self.data)?;
                let p = epub::norm_path(path);
                Ok((mime_of(&p).to_string(), z.read(&p)?))
            }
            Kind::Fb2(f) => f.binary(path),
            Kind::Txt(_) | Kind::Doc(_) => Err("This book has no pictures".into()),
        }
    }

    /// The cover picture, if the book has one.
    pub fn cover(&self) -> Option<(String, Vec<u8>)> {
        self.info.cover.as_ref().and_then(|c| self.resource(c).ok())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn helpers() {
        assert_eq!(tidy_author("Varrow, Ilse"), "Ilse Varrow");
        assert_eq!(tidy_author("Ilse Varrow"), "Ilse Varrow");
        assert_eq!(title_from_name("dir/the_lantern-cartographer.epub"), "The lantern cartographer");
        assert_eq!(count_words("<p>Hello <b>wide</b> world</p>"), 3);
        assert_eq!(sniff(b"%PDF-1.7", "x.pdf"), "pdf");
        assert_eq!(sniff(b"Just some text", "x.txt"), "txt");
    }
}
