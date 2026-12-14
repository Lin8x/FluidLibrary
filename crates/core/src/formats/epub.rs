//! EPUB 2 and 3: container.xml → package (OPF) → metadata, manifest, spine, and the table of
//! contents from the EPUB 3 nav document or the EPUB 2 NCX.

use super::xml::{text_of, tokens, Tok};
use super::{count_words, BookInfo, Chapter, ChapterRef, TocItem};
use crate::zip::Zip;
use std::collections::HashMap;

pub struct Epub {
    spine: Vec<String>,
}

/// Resolve `.` and `..` and percent-escapes in a path inside the archive.
pub fn norm_path(p: &str) -> String {
    let p = pct_decode(p.split('#').next().unwrap_or(""));
    let mut parts: Vec<&str> = Vec::new();
    for seg in p.split('/') {
        match seg {
            "" | "." => {}
            ".." => {
                parts.pop();
            }
            s => parts.push(s),
        }
    }
    parts.join("/")
}

fn pct_decode(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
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

pub fn join(base_file: &str, rel: &str) -> String {
    if rel.contains("://") {
        return rel.to_string();
    }
    let dir = base_file.rsplit_once('/').map(|(d, _)| d).unwrap_or("");
    if dir.is_empty() || rel.starts_with('/') {
        norm_path(rel)
    } else {
        norm_path(&format!("{dir}/{rel}"))
    }
}

fn isbn_of(s: &str) -> Option<String> {
    let d: String = s.chars().filter(|c| c.is_ascii_digit() || *c == 'X' || *c == 'x').collect();
    if (d.len() == 13 && (d.starts_with("978") || d.starts_with("979"))) || (d.len() == 10 && s.to_lowercase().contains("isbn")) {
        Some(d.to_uppercase())
    } else {
        None
    }
}

impl Epub {
    pub fn open(data: &[u8]) -> Result<(Epub, BookInfo), String> {
        let z = Zip::open(data)?;
        // The package file, from container.xml, or any .opf in the archive when that's missing.
        let opf_path = z
            .read_string("META-INF/container.xml")
            .ok()
            .and_then(|c| tokens(&c).iter().find(|t| t.is_start("rootfile")).and_then(|t| t.attr("full-path")).map(norm_path))
            .filter(|p| z.has(p))
            .or_else(|| z.entries().iter().find(|e| e.name.to_lowercase().ends_with(".opf")).map(|e| e.name.clone()));
        let Some(opf) = opf_path.as_ref().and_then(|p| z.read_string(p).ok()) else {
            return Self::rescue(&z);
        };
        let opf_path = opf_path.unwrap_or_default();
        let t = tokens(&opf);
        let mut info = BookInfo { format: "EPUB".into(), incomplete: z.recovered, ..Default::default() };

        // metadata
        let mut cover_id = None;
        let mut collections: HashMap<String, String> = HashMap::new();
        let mut coll_index: HashMap<String, f64> = HashMap::new();
        for (i, tok) in t.iter().enumerate() {
            let Tok::Start { name, .. } = tok else { continue };
            match name.as_str() {
                "title" if info.title.is_empty() => info.title = text_of(&t, i),
                "creator" => {
                    let role = tok.attr("role").unwrap_or("aut");
                    if role == "aut" || role.is_empty() {
                        let a = text_of(&t, i);
                        if !a.is_empty() && !info.authors.contains(&a) {
                            info.authors.push(a);
                        }
                    }
                }
                "publisher" if info.publisher.is_empty() => info.publisher = text_of(&t, i),
                "language" if info.language.is_empty() => info.language = text_of(&t, i),
                "description" if info.description.is_empty() => info.description = strip_tags(&text_of(&t, i)),
                "subject" => {
                    let s = text_of(&t, i);
                    if !s.is_empty() && info.subjects.len() < 12 {
                        info.subjects.push(s);
                    }
                }
                "date" if info.year.is_none() => info.year = text_of(&t, i).get(..4).and_then(|y| y.parse().ok()),
                "identifier" if info.isbn.is_empty() => {
                    if let Some(isbn) = isbn_of(&text_of(&t, i)) {
                        info.isbn = isbn;
                    }
                }
                "meta" => {
                    match (tok.attr("name"), tok.attr("content")) {
                        (Some("cover"), Some(c)) => cover_id = Some(c.to_string()),
                        (Some("calibre:series"), Some(c)) => info.series = Some(c.to_string()),
                        (Some("calibre:series_index"), Some(c)) => info.series_index = c.parse().ok(),
                        _ => {}
                    }
                    match tok.attr("property") {
                        Some("belongs-to-collection") => {
                            collections.insert(tok.attr("id").unwrap_or("").to_string(), text_of(&t, i));
                        }
                        Some("group-position") => {
                            if let Some(r) = tok.attr("refines") {
                                coll_index.insert(r.trim_start_matches('#').to_string(), text_of(&t, i).parse().unwrap_or(0.0));
                            }
                        }
                        Some("rendition:layout") if text_of(&t, i) == "pre-paginated" => info.fixed_layout = true,
                        _ => {}
                    }
                }
                "spine" => info.rtl = tok.attr("page-progression-direction") == Some("rtl"),
                _ => {}
            }
        }
        if info.series.is_none() {
            if let Some((id, name)) = collections.iter().next() {
                info.series = Some(name.clone());
                info.series_index = coll_index.get(id).copied();
            }
        }

        // manifest
        let mut items: HashMap<String, (String, String, String)> = HashMap::new(); // id -> (path, media, props)
        for tok in t.iter().filter(|x| x.is_start("item")) {
            if let (Some(id), Some(href)) = (tok.attr("id"), tok.attr("href")) {
                items.insert(
                    id.to_string(),
                    (join(&opf_path, href), tok.attr("media-type").unwrap_or("").to_string(), tok.attr("properties").unwrap_or("").to_string()),
                );
            }
        }
        info.cover = items
            .values()
            .find(|(_, _, p)| p.split_whitespace().any(|x| x == "cover-image"))
            .map(|(p, _, _)| p.clone())
            .or_else(|| cover_id.as_ref().and_then(|c| items.get(c)).filter(|(_, m, _)| m.starts_with("image/")).map(|(p, _, _)| p.clone()))
            .or_else(|| items.values().find(|(p, m, _)| m.starts_with("image/") && p.to_lowercase().contains("cover")).map(|(p, _, _)| p.clone()));

        // spine
        let mut spine = Vec::new();
        for tok in t.iter().filter(|x| x.is_start("itemref")) {
            if let Some((p, _, _)) = tok.attr("idref").and_then(|r| items.get(r)) {
                if z.has(p) {
                    spine.push(p.clone());
                }
            }
        }
        if spine.is_empty() {
            return Self::rescue(&z);
        }
        for p in &spine {
            let words = z.read_string(p).map(|s| count_words(&s)).unwrap_or(0);
            info.chapters.push(ChapterRef { path: p.clone(), words });
        }

        // table of contents
        let index: HashMap<&str, usize> = spine.iter().enumerate().map(|(i, p)| (p.as_str(), i)).collect();
        let mut toc = Vec::new();
        if let Some((nav, _, _)) = items.values().find(|(_, _, p)| p.split_whitespace().any(|x| x == "nav")) {
            if let Ok(src) = z.read_string(nav) {
                let nt = tokens(&src);
                let mut in_toc = false;
                let mut depth = 0usize;
                for (i, tok) in nt.iter().enumerate() {
                    match tok {
                        Tok::Start { name, .. } if name == "nav" => in_toc = tok.attr("type").is_none_or(|v| v.contains("toc")),
                        Tok::End { name } if name == "nav" => in_toc = false,
                        Tok::Start { name, empty: false, .. } if in_toc && name == "ol" => depth += 1,
                        Tok::End { name } if in_toc && name == "ol" => depth = depth.saturating_sub(1),
                        Tok::Start { name, .. } if in_toc && name == "a" => {
                            if let Some(href) = tok.attr("href") {
                                let path = join(nav, href);
                                if let Some(&ch) = index.get(path.as_str()) {
                                    toc.push(TocItem {
                                        title: text_of(&nt, i),
                                        chapter: ch,
                                        anchor: href.split_once('#').map(|x| x.1.to_string()).unwrap_or_default(),
                                        depth: depth.saturating_sub(1),
                                    });
                                }
                            }
                        }
                        _ => {}
                    }
                }
            }
        }
        if toc.is_empty() {
            let ncx = t
                .iter()
                .find(|x| x.is_start("spine"))
                .and_then(|s| s.attr("toc"))
                .and_then(|id| items.get(id))
                .map(|x| x.0.clone())
                .or_else(|| items.values().find(|(_, m, _)| m == "application/x-dtbncx+xml").map(|x| x.0.clone()));
            if let Some(ncx) = ncx {
                if let Ok(src) = z.read_string(&ncx) {
                    let nt = tokens(&src);
                    let mut depth = 0usize;
                    let mut title = String::new();
                    for (i, tok) in nt.iter().enumerate() {
                        match tok {
                            Tok::Start { name, empty: false, .. } if name == "navPoint" => depth += 1,
                            Tok::End { name } if name == "navPoint" => depth = depth.saturating_sub(1),
                            Tok::Start { name, .. } if name == "text" => title = text_of(&nt, i),
                            Tok::Start { name, .. } if name == "content" => {
                                if let Some(src) = tok.attr("src") {
                                    let path = join(&ncx, src);
                                    if let Some(&ch) = index.get(path.as_str()) {
                                        toc.push(TocItem {
                                            title: title.clone(),
                                            chapter: ch,
                                            anchor: src.split_once('#').map(|x| x.1.to_string()).unwrap_or_default(),
                                            depth: depth.saturating_sub(1),
                                        });
                                    }
                                }
                            }
                            _ => {}
                        }
                    }
                }
            }
        }
        info.toc = toc;
        Ok((Epub { spine }, info))
    }

    /// A damaged EPUB (often a download that stopped part way) with no usable package file:
    /// read whatever chapters are there, in file-name order, so the book still opens.
    fn rescue(z: &Zip) -> Result<(Epub, BookInfo), String> {
        let mut spine: Vec<String> = z
            .entries()
            .iter()
            .map(|e| e.name.clone())
            .filter(|n| {
                let l = n.to_lowercase();
                (l.ends_with(".xhtml") || l.ends_with(".html") || l.ends_with(".htm")) && !l.contains("nav.") && !l.contains("toc.")
            })
            .collect();
        if spine.is_empty() {
            return Err("This book file is incomplete (it may not have finished downloading). Download it again, then add it.".into());
        }
        // Natural order, so chapter2 comes before chapter10.
        let key = |s: &String| {
            let mut k = Vec::new();
            let mut num = String::new();
            for c in s.to_lowercase().chars() {
                if c.is_ascii_digit() {
                    num.push(c);
                } else {
                    if !num.is_empty() {
                        k.push(format!("{:0>12}", num));
                        num.clear();
                    }
                    k.push(c.to_string());
                }
            }
            if !num.is_empty() {
                k.push(format!("{:0>12}", num));
            }
            k.concat()
        };
        spine.sort_by_key(key);
        let mut info = BookInfo { format: "EPUB".into(), incomplete: true, ..Default::default() };
        for p in &spine {
            let words = z.read_string(p).map(|s| count_words(&s)).unwrap_or(0);
            info.chapters.push(ChapterRef { path: p.clone(), words });
        }
        Ok((Epub { spine }, info))
    }

    pub fn chapter(&self, data: &[u8], i: usize) -> Result<Chapter, String> {
        let p = self.spine.get(i).ok_or("No such chapter")?;
        let z = Zip::open(data)?;
        Ok(Chapter { html: z.read_string(p)?, path: p.clone() })
    }
}

fn strip_tags(s: &str) -> String {
    let mut out = String::new();
    let mut in_tag = false;
    for c in s.chars() {
        match c {
            '<' => in_tag = true,
            '>' => {
                in_tag = false;
                out.push(' ');
            }
            _ if !in_tag => out.push(c),
            _ => {}
        }
    }
    super::xml::unescape(&out).split_whitespace().collect::<Vec<_>>().join(" ")
}

#[cfg(test)]
pub mod tests {
    use crate::zip::tests::make_zip;

    pub fn sample_epub() -> Vec<u8> {
        make_zip(&[
            ("mimetype", b"application/epub+zip"),
            ("META-INF/container.xml", br#"<?xml version="1.0"?><container><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>"#),
            (
                "OEBPS/content.opf",
                br#"<package xmlns="http://www.idpf.org/2007/opf" version="3.0"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
                <dc:title>The Lantern Cartographer</dc:title><dc:creator>Varrow, Ilse</dc:creator><dc:language>en</dc:language>
                <dc:identifier>urn:isbn:978-1-4028-9462-6</dc:identifier><dc:date>2024-03-01</dc:date><dc:publisher>Saltmere Press</dc:publisher>
                <meta name="calibre:series" content="The Saltglass Maps"/><meta name="calibre:series_index" content="1"/><meta name="cover" content="cov"/>
                </metadata><manifest>
                <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
                <item id="c1" href="text/ch%201.xhtml" media-type="application/xhtml+xml"/>
                <item id="c2" href="text/ch2.xhtml" media-type="application/xhtml+xml"/>
                <item id="cov" href="img/cover.png" media-type="image/png"/>
                </manifest><spine><itemref idref="c1"/><itemref idref="c2"/></spine></package>"#,
            ),
            ("OEBPS/nav.xhtml", br#"<html><body><nav epub:type="toc"><ol><li><a href="text/ch%201.xhtml">One</a></li><li><a href="text/ch2.xhtml#s">Two</a></li></ol></nav></body></html>"#),
            ("OEBPS/text/ch 1.xhtml", br#"<html><body><h1>One</h1><p>Nobody in Saltmere trusted a map.</p><img src="../img/cover.png"/></body></html>"#),
            ("OEBPS/text/ch2.xhtml", br#"<html><body><h1 id="s">Two</h1><p>The streets shifted.</p></body></html>"#),
            ("OEBPS/img/cover.png", b"\x89PNG fake"),
        ])
    }

    #[test]
    fn opens_an_epub_with_no_package_file() {
        let z = make_zip(&[
            ("mimetype", b"application/epub+zip"),
            ("OEBPS/chapter10.xhtml", b"<html><body><p>Ten</p></body></html>"),
            ("OEBPS/chapter2.xhtml", b"<html><body><p>Two &ndash; two</p></body></html>"),
        ]);
        assert_eq!(crate::formats::sniff(&z, "cut.epub"), "epub");
        let (_, info) = super::Epub::open(&z).unwrap();
        let paths: Vec<_> = info.chapters.iter().map(|c| c.path.as_str()).collect();
        assert_eq!(paths, ["OEBPS/chapter2.xhtml", "OEBPS/chapter10.xhtml"]);
        assert!(info.incomplete);
        assert!(!super::Epub::open(&sample_epub()).unwrap().1.incomplete);
        assert!(super::Epub::open(&make_zip(&[("mimetype", b"application/epub+zip")])).err().unwrap().contains("incomplete"));
    }

    #[test]
    fn reads_an_epub() {
        let b = crate::formats::Book::open("x.epub", sample_epub()).unwrap();
        let i = b.info();
        assert_eq!(i.format, "EPUB");
        assert_eq!(i.title, "The Lantern Cartographer");
        assert_eq!(i.authors, vec!["Ilse Varrow"]);
        assert_eq!(i.series.as_deref(), Some("The Saltglass Maps"));
        assert_eq!(i.isbn, "9781402894626");
        assert_eq!(i.year, Some(2024));
        assert_eq!(i.chapters.len(), 2);
        assert_eq!(i.toc.len(), 2);
        assert_eq!(i.toc[1].anchor, "s");
        assert_eq!(i.cover.as_deref(), Some("OEBPS/img/cover.png"));
        let c = b.chapter(0).unwrap();
        assert!(c.html.contains("Saltmere"));
        assert_eq!(super::join(&c.path, "../img/cover.png"), "OEBPS/img/cover.png");
        assert_eq!(b.cover().unwrap().0, "image/png");
        assert!(i.words >= 9);
    }
}
