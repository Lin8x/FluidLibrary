//! Reading online book catalogs and web pages, for "Find online for free".
//!
//! * `parse_feed` reads an OPDS 1 catalog (Atom XML, also plain Atom feeds with enclosures, such as
//!   Standard Ebooks' new releases) or an OPDS 2 catalog (JSON) into one shape: books with their
//!   download links, sections to open, the next page and a search template.
//! * `page_links` reads any HTML page and lists the book files it links to (EPUB, PDF, MOBI, …),
//!   plus links that look like download pages, so a site that hides its files one page deep works too.
//!
//! Nothing here touches the network: the app fetches, the core reads.

use crate::formats::xml::{self, Tok};
use serde::Serialize;
use serde_json::Value;

#[derive(Debug, Default, Clone, Serialize, PartialEq)]
pub struct FileLink {
    pub href: String,
    /// EPUB, PDF, MOBI, AZW3, CBZ, CBR, FB2, DJVU, TXT, DOCX, HTML or "" when unknown
    pub format: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub mime: String,
    /// The link's text or title, if any
    #[serde(skip_serializing_if = "String::is_empty")]
    pub label: String,
    /// Bytes, when the catalog says
    #[serde(skip_serializing_if = "is_zero")]
    pub size: u64,
}

fn is_zero(n: &u64) -> bool {
    *n == 0
}

#[derive(Debug, Default, Clone, Serialize, PartialEq)]
pub struct Entry {
    pub id: String,
    pub title: String,
    pub authors: Vec<String>,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub summary: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub cover: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub language: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub year: String,
    pub subjects: Vec<String>,
    /// Book files to download
    pub files: Vec<FileLink>,
    /// A section or a book's own page in the catalog, to open next (for entries without files)
    #[serde(skip_serializing_if = "String::is_empty")]
    pub href: String,
    /// Whether the files need buying, borrowing or a sign-in (they're left out of "free")
    pub restricted: bool,
}

#[derive(Debug, Default, Clone, Serialize, PartialEq)]
pub struct Feed {
    pub title: String,
    pub entries: Vec<Entry>,
    /// Links to other sections (OPDS 2 navigation, or "related"/"start" style links)
    pub sections: Vec<Section>,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub next: String,
    /// A search address with {searchTerms}, or an OpenSearch description to fetch for one
    #[serde(skip_serializing_if = "String::is_empty")]
    pub search: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    pub search_description: String,
}

#[derive(Debug, Default, Clone, Serialize, PartialEq)]
pub struct Section {
    pub title: String,
    pub href: String,
}

const EXTS: [(&str, &str); 13] = [
    ("epub", "EPUB"),
    ("kepub", "EPUB"),
    ("pdf", "PDF"),
    ("mobi", "MOBI"),
    ("azw3", "AZW3"),
    ("azw", "AZW3"),
    ("cbz", "CBZ"),
    ("cbr", "CBR"),
    ("fb2", "FB2"),
    ("djvu", "DJVU"),
    ("txt", "TXT"),
    ("docx", "DOCX"),
    ("doc", "DOC"),
];

/// The book format a MIME type or a file name stands for, or "".
pub fn format_of(mime: &str, href: &str) -> String {
    let m = mime.split(';').next().unwrap_or("").trim().to_ascii_lowercase();
    let by_mime = match m.as_str() {
        "application/epub+zip" | "application/kepub+zip" => "EPUB",
        "application/pdf" => "PDF",
        "application/x-mobipocket-ebook" => "MOBI",
        "application/vnd.amazon.ebook" | "application/x-mobi8-ebook" | "application/vnd.amazon.mobi8-ebook" => "AZW3",
        "application/vnd.comicbook+zip" | "application/x-cbz" => "CBZ",
        "application/vnd.comicbook-rar" | "application/x-cbr" => "CBR",
        "application/x-fictionbook+xml" | "application/fb2" | "application/fb2+zip" | "application/x-zip-compressed-fb2" => "FB2",
        "image/vnd.djvu" | "image/x-djvu" => "DJVU",
        "text/plain" => "TXT",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" => "DOCX",
        _ => "",
    };
    if !by_mime.is_empty() {
        return by_mime.into();
    }
    let path = href.split(['?', '#']).next().unwrap_or("").to_ascii_lowercase();
    let path = path.trim_end_matches('/');
    // Gutenberg names files like 1342.epub3.images or 1342.epub.noimages
    let name = path.rsplit('/').next().unwrap_or("");
    for part in name.split('.').skip(1) {
        for (e, f) in EXTS {
            if part == e || part.starts_with(e) && part[e.len()..].chars().all(|c| c.is_ascii_digit()) {
                return f.into();
            }
        }
    }
    String::new()
}

/// `href` resolved against `base` (enough of RFC 3986 for catalogs and web pages).
pub fn join(base: &str, href: &str) -> String {
    let href = href.trim();
    if href.is_empty() {
        return base.to_string();
    }
    if let Some(i) = href.find(':') {
        let scheme = &href[..i];
        if !scheme.is_empty() && scheme.chars().all(|c| c.is_ascii_alphanumeric() || "+-.".contains(c)) && !href[..i].contains('/') {
            return href.to_string();
        }
    }
    let (scheme, rest) = match base.find("://") {
        Some(i) => (&base[..i], &base[i + 3..]),
        None => return href.to_string(),
    };
    if let Some(h) = href.strip_prefix("//") {
        return format!("{scheme}://{h}");
    }
    let host_end = rest.find('/').unwrap_or(rest.len());
    let host = &rest[..host_end];
    let full_path = &rest[host_end..];
    let path = full_path.split(['?', '#']).next().unwrap_or("");
    if href.starts_with('#') {
        return format!("{scheme}://{host}{}{href}", full_path.split('#').next().unwrap_or(""));
    }
    if href.starts_with('?') {
        return format!("{scheme}://{host}{path}{href}");
    }
    let merged = if href.starts_with('/') {
        href.to_string()
    } else {
        let dir = match path.rfind('/') {
            Some(i) => &path[..=i],
            None => "/",
        };
        format!("{dir}{href}")
    };
    // remove dot segments in the path (not the query)
    let (p, q) = match merged.find(['?', '#']) {
        Some(i) => (&merged[..i], &merged[i..]),
        None => (merged.as_str(), ""),
    };
    let mut out: Vec<&str> = Vec::new();
    let segs: Vec<&str> = p.split('/').collect();
    for (k, s) in segs.iter().enumerate() {
        match *s {
            "." => {
                if k == segs.len() - 1 {
                    out.push("");
                }
            }
            ".." => {
                if out.len() > 1 {
                    out.pop();
                }
                if k == segs.len() - 1 {
                    out.push("");
                }
            }
            _ => out.push(s),
        }
    }
    let mut p = out.join("/");
    if !p.starts_with('/') {
        p.insert(0, '/');
    }
    format!("{scheme}://{host}{p}{q}")
}

/// Read a catalog: OPDS 2 (JSON) or OPDS 1 / Atom (XML). `url` is where it came from, for links.
pub fn parse_feed(body: &str, url: &str) -> Result<Feed, String> {
    let t = body.trim_start_matches('\u{feff}').trim_start();
    if t.starts_with('{') {
        let v: Value = serde_json::from_str(t).map_err(|e| format!("Not a catalog: {e}"))?;
        return Ok(parse_json(&v, url));
    }
    if !t.starts_with('<') {
        return Err("Not a catalog: this address didn't send OPDS or Atom".into());
    }
    let toks = xml::tokens(t);
    if !toks.iter().any(|x| x.is_start("feed") || x.is_start("entry")) {
        return Err("Not a catalog: this is a web page, not OPDS. Add it as a website instead.".into());
    }
    Ok(parse_atom(&toks, url))
}

fn link_attrs(t: &Tok) -> (String, String, String, String) {
    let g = |k| t.attr(k).unwrap_or("").to_string();
    (g("rel"), g("type"), g("href"), g("title"))
}

fn parse_atom(toks: &[Tok], url: &str) -> Feed {
    let mut f = Feed::default();
    let mut i = 0;
    let mut depth_entry = false;
    while i < toks.len() {
        let t = &toks[i];
        if t.is_start("entry") {
            let end = end_of(toks, i);
            f.entries.push(parse_atom_entry(&toks[i + 1..end], url));
            i = end + 1;
            depth_entry = false;
            continue;
        }
        if !depth_entry && t.is_start("title") && f.title.is_empty() {
            f.title = xml::text_of(toks, i);
        }
        if t.is_start("link") {
            let (rel, ty, href, title) = link_attrs(t);
            let abs = join(url, &href);
            match rel.as_str() {
                "next" => f.next = abs,
                "search" => {
                    if href.contains("{searchTerms}") || ty.contains("atom") {
                        if href.contains("{searchTerms}") {
                            f.search = abs.replace("%7BsearchTerms%7D", "{searchTerms}");
                        } else {
                            f.search_description = abs;
                        }
                    } else {
                        f.search_description = abs;
                    }
                }
                r if !href.is_empty()
                    && (r.contains("opds-spec.org/sort/")
                        || r.contains("opds-spec.org/featured")
                        || r.contains("opds-spec.org/recommended")
                        || r == "related") =>
                {
                    f.sections.push(Section { title: if title.is_empty() { section_name(r) } else { title }, href: abs });
                }
                _ => {}
            }
        }
        i += 1;
    }
    f
}

fn section_name(rel: &str) -> String {
    if rel.contains("sort/new") {
        "New".into()
    } else if rel.contains("sort/popular") {
        "Popular".into()
    } else if rel.contains("featured") {
        "Featured".into()
    } else if rel.contains("recommended") {
        "Recommended".into()
    } else {
        "More".into()
    }
}

fn end_of(toks: &[Tok], i: usize) -> usize {
    let Tok::Start { name, empty, .. } = &toks[i] else { return i };
    if *empty {
        return i;
    }
    let mut d = 0;
    for (k, t) in toks.iter().enumerate().skip(i + 1) {
        match t {
            Tok::Start { name: n, empty: false, .. } if n.eq_ignore_ascii_case(name) => d += 1,
            Tok::End { name: n } if n.eq_ignore_ascii_case(name) => {
                if d == 0 {
                    return k;
                }
                d -= 1;
            }
            _ => {}
        }
    }
    toks.len().saturating_sub(1)
}

fn clean(s: &str) -> String {
    // summaries can hold escaped HTML: keep the words only
    let s = if s.contains('<') { strip_tags(s) } else { s.to_string() };
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

fn strip_tags(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut inside = false;
    for c in s.chars() {
        match c {
            '<' => inside = true,
            '>' if inside => {
                inside = false;
                out.push(' ');
            }
            _ if !inside => out.push(c),
            _ => {}
        }
    }
    xml::unescape(&out)
}

fn parse_atom_entry(toks: &[Tok], url: &str) -> Entry {
    let mut e = Entry::default();
    let mut nav = String::new();
    let mut alt = String::new();
    let mut i = 0;
    while i < toks.len() {
        let t = &toks[i];
        if t.is_start("author") {
            let end = end_of(toks, i);
            if let Some(k) = (i..end).find(|&k| toks[k].is_start("name")) {
                let n = xml::text_of(toks, k);
                if !n.is_empty() {
                    e.authors.push(n);
                }
            }
            i = end + 1;
            continue;
        }
        if t.is_start("title") && e.title.is_empty() {
            e.title = clean(&xml::text_of(toks, i));
        } else if t.is_start("id") && e.id.is_empty() {
            e.id = xml::text_of(toks, i);
        } else if (t.is_start("summary") || t.is_start("content")) && e.summary.is_empty() {
            e.summary = clean(&xml::text_of(toks, i));
        } else if t.is_start("language") && e.language.is_empty() {
            e.language = xml::text_of(toks, i);
        } else if (t.is_start("issued") || t.is_start("date") || t.is_start("published")) && e.year.is_empty() {
            let d = xml::text_of(toks, i);
            if d.len() >= 4 && d[..4].chars().all(|c| c.is_ascii_digit()) {
                e.year = d[..4].to_string();
            }
        } else if t.is_start("category") {
            if let Some(l) = t.attr("label").or(t.attr("term")) {
                let l = l.trim();
                if !l.is_empty() && !l.starts_with("http") && !e.subjects.iter().any(|s| s == l) {
                    e.subjects.push(l.to_string());
                }
            }
        } else if t.is_start("link") {
            let (rel, ty, href, title) = link_attrs(t);
            if href.is_empty() {
                i += 1;
                continue;
            }
            let abs = join(url, &href);
            let fmt = format_of(&ty, &href);
            let size = t.attr("length").and_then(|n| n.parse().ok()).unwrap_or(0);
            if rel.contains("opds-spec.org/acquisition") || rel == "enclosure" {
                let paid =
                    rel.ends_with("/buy") || rel.ends_with("/borrow") || rel.ends_with("/subscribe") || rel.ends_with("/sample") || rel.ends_with("/preview");
                if paid {
                    e.restricted = true;
                } else if !fmt.is_empty() || rel.contains("acquisition") {
                    e.files.push(FileLink { href: abs, format: fmt, mime: ty, label: title, size });
                }
            } else if rel.contains("opds-spec.org/image") && !rel.contains("thumbnail") {
                e.cover = abs;
            } else if rel.contains("opds-spec.org/image/thumbnail") || rel == "http://opds-spec.org/thumbnail" {
                if e.cover.is_empty() {
                    e.cover = abs;
                }
            } else if ty.contains("opds-catalog") || ty.contains("atom+xml") {
                if nav.is_empty() || rel == "subsection" || rel.is_empty() {
                    nav = abs;
                }
            } else if rel == "alternate" || rel.is_empty() {
                if !fmt.is_empty() {
                    e.files.push(FileLink { href: abs, format: fmt, mime: ty, label: title, size });
                } else if alt.is_empty() {
                    alt = abs;
                }
            }
        }
        i += 1;
    }
    if e.files.is_empty() {
        e.href = nav;
    }
    if e.href.is_empty() && e.files.is_empty() && !alt.is_empty() && e.restricted {
        e.href = String::new();
    }
    e.files.retain(|f| !f.format.is_empty());
    e
}

fn js(v: &Value, k: &str) -> String {
    match v.get(k) {
        Some(Value::String(s)) => s.clone(),
        Some(Value::Object(o)) => o.values().find_map(|x| x.as_str().map(String::from)).unwrap_or_default(),
        _ => String::new(),
    }
}

fn names(v: Option<&Value>) -> Vec<String> {
    match v {
        Some(Value::String(s)) => vec![s.clone()],
        Some(Value::Object(_)) => vec![js(v.unwrap(), "name")].into_iter().filter(|s| !s.is_empty()).collect(),
        Some(Value::Array(a)) => a.iter().flat_map(|x| names(Some(x))).collect(),
        _ => vec![],
    }
}

fn json_links(v: Option<&Value>) -> Vec<&Value> {
    v.and_then(|x| x.as_array()).map(|a| a.iter().collect()).unwrap_or_default()
}

fn rels(l: &Value) -> Vec<String> {
    match l.get("rel") {
        Some(Value::String(s)) => vec![s.clone()],
        Some(Value::Array(a)) => a.iter().filter_map(|x| x.as_str().map(String::from)).collect(),
        _ => vec![],
    }
}

fn parse_json(v: &Value, url: &str) -> Feed {
    let mut f = Feed { title: v.get("metadata").map(|m| js(m, "title")).unwrap_or_default(), ..Default::default() };
    for l in json_links(v.get("links")) {
        let href = js(l, "href");
        let r = rels(l);
        if r.iter().any(|x| x == "next") {
            f.next = join(url, &href);
        }
        if r.iter().any(|x| x == "search") {
            let h = join(url, &href).replace("%7B", "{").replace("%7D", "}");
            // OPDS 2 uses URI templates: {?query} or {query}
            f.search = h.replace("{?query}", "?query={searchTerms}").replace("{query}", "{searchTerms}");
        }
    }
    for n in json_links(v.get("navigation")) {
        f.sections.push(Section { title: js(n, "title"), href: join(url, &js(n, "href")) });
    }
    let mut pubs: Vec<&Value> = json_links(v.get("publications"));
    for g in json_links(v.get("groups")) {
        let title = g.get("metadata").map(|m| js(m, "title")).unwrap_or_default();
        if let Some(self_link) = json_links(g.get("links")).into_iter().find(|l| rels(l).iter().any(|r| r == "self")) {
            f.sections.push(Section { title: title.clone(), href: join(url, &js(self_link, "href")) });
        }
        for n in json_links(g.get("navigation")) {
            f.sections.push(Section { title: js(n, "title"), href: join(url, &js(n, "href")) });
        }
        pubs.extend(json_links(g.get("publications")));
    }
    for p in pubs {
        let m = p.get("metadata").cloned().unwrap_or(Value::Null);
        let mut e = Entry {
            id: js(&m, "identifier"),
            title: js(&m, "title"),
            authors: names(m.get("author")),
            summary: clean(&js(&m, "description")),
            language: match m.get("language") {
                Some(Value::Array(a)) => a.first().and_then(|x| x.as_str()).unwrap_or("").to_string(),
                _ => js(&m, "language"),
            },
            year: js(&m, "published").chars().take(4).collect(),
            subjects: names(m.get("subject")),
            ..Default::default()
        };
        for l in json_links(p.get("links")) {
            let href = js(l, "href");
            let ty = js(l, "type");
            let r = rels(l);
            let fmt = format_of(&ty, &href);
            if r.iter().any(|x| x.ends_with("/buy") || x.ends_with("/borrow") || x.ends_with("/subscribe") || x.ends_with("/sample") || x.ends_with("/preview"))
            {
                e.restricted = true;
            } else if r.iter().any(|x| x.contains("acquisition")) && !fmt.is_empty() {
                e.files.push(FileLink { href: join(url, &href), format: fmt, mime: ty, label: js(l, "title"), size: 0 });
            } else if r.iter().any(|x| x == "self") && (ty.contains("opds") || ty.contains("json")) {
                e.href = join(url, &href);
            }
        }
        if let Some(img) = json_links(p.get("images")).first() {
            e.cover = join(url, &js(img, "href"));
        }
        if !e.files.is_empty() {
            e.href.clear();
        }
        f.entries.push(e);
    }
    f
}

#[derive(Debug, Default, Clone, Serialize, PartialEq)]
pub struct Page {
    pub title: String,
    /// Book files linked from the page, best first (EPUB before PDF, then the rest)
    pub files: Vec<FileLink>,
    /// Links that look like download pages ("Download", "/download/…"), to look at one page deeper
    pub pages: Vec<FileLink>,
}

fn rank(f: &str) -> usize {
    ["EPUB", "PDF", "CBZ", "FB2", "DOCX", "AZW3", "MOBI", "DJVU", "CBR", "TXT", "DOC"].iter().position(|x| *x == f).unwrap_or(99)
}

/// The book files a web page links to. `filter`, when not empty, keeps only links containing it.
pub fn page_links(html: &str, url: &str, filter: &str) -> Page {
    let toks = xml::tokens(html);
    let mut p = Page::default();
    let mut base = url.to_string();
    let mut seen = std::collections::HashSet::new();
    let mut i = 0;
    while i < toks.len() {
        let t = &toks[i];
        if t.is_start("base") {
            if let Some(h) = t.attr("href") {
                base = join(url, h);
            }
        } else if t.is_start("title") && p.title.is_empty() {
            p.title = clean(&xml::text_of(&toks, i));
        } else if t.is_start("meta") && p.title.is_empty() && t.attr("property") == Some("og:title") {
            p.title = t.attr("content").unwrap_or("").trim().to_string();
        }
        let href = if t.is_start("a") || t.is_start("link") && t.attr("rel").is_some_and(|r| r.contains("alternate") || r.contains("enclosure")) {
            t.attr("href")
        } else if t.is_start("iframe") || t.is_start("embed") || t.is_start("source") {
            t.attr("src")
        } else if t.is_start("object") {
            t.attr("data")
        } else if t.is_start("meta") && t.attr("name").is_some_and(|n| n.eq_ignore_ascii_case("citation_pdf_url")) {
            t.attr("content")
        } else {
            None
        };
        if let Some(h) = href {
            let h = h.trim();
            if !h.is_empty() && !h.starts_with("javascript:") && !h.starts_with("mailto:") && !h.starts_with('#') {
                let abs = join(&base, h);
                if abs.starts_with("http") && (filter.is_empty() || abs.contains(filter)) && seen.insert(abs.clone()) {
                    let label = if t.is_start("a") { clean(&xml::text_of(&toks, i)) } else { String::new() };
                    let label = if label.is_empty() { t.attr("title").or(t.attr("download")).unwrap_or("").trim().to_string() } else { label };
                    let ty = t.attr("type").unwrap_or("");
                    let fmt = format_of(ty, &abs);
                    let fmt = if fmt.is_empty() { format_of("", &format!("x/{}", label.split_whitespace().last().unwrap_or(""))) } else { fmt };
                    let fmt =
                        if fmt.is_empty() && t.attr("download").is_some() { format_of("", &format!("x/{}", t.attr("download").unwrap_or(""))) } else { fmt };
                    if !fmt.is_empty() && fmt != "TXT" || fmt == "TXT" && abs.to_ascii_lowercase().contains(".txt") {
                        p.files.push(FileLink { href: abs, format: fmt, mime: ty.to_string(), label, size: 0 });
                    } else if t.is_start("a") {
                        let l = label.to_ascii_lowercase();
                        let a = abs.to_ascii_lowercase();
                        if l.contains("download")
                            || l == "get"
                            || l.contains("get the book")
                            || l.contains("get ebook")
                            || a.contains("/download")
                            || a.contains("download.php")
                            || a.contains("/dl/")
                            || a.contains("/get/")
                        {
                            p.pages.push(FileLink { href: abs, format: String::new(), mime: String::new(), label, size: 0 });
                        }
                    }
                }
            }
        }
        i += 1;
    }
    p.files.sort_by_key(|f| rank(&f.format));
    p.pages.truncate(12);
    p
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn joins_links() {
        let b = "https://ex.org/a/b/feed.xml?x=1";
        assert_eq!(join(b, "c.epub"), "https://ex.org/a/b/c.epub");
        assert_eq!(join(b, "../c.epub"), "https://ex.org/a/c.epub");
        assert_eq!(join(b, "/root"), "https://ex.org/root");
        assert_eq!(join(b, "//cdn.ex.org/x.pdf"), "https://cdn.ex.org/x.pdf");
        assert_eq!(join(b, "?page=2"), "https://ex.org/a/b/feed.xml?page=2");
        assert_eq!(join(b, "https://other.org/z"), "https://other.org/z");
        assert_eq!(join("https://ex.org", "x"), "https://ex.org/x");
        assert_eq!(join(b, "./d/./e?q=../1"), "https://ex.org/a/b/d/e?q=../1");
    }

    #[test]
    fn formats_from_type_and_name() {
        assert_eq!(format_of("application/epub+zip", "x"), "EPUB");
        assert_eq!(format_of("", "https://ex.org/1342.epub3.images"), "EPUB");
        assert_eq!(format_of("", "https://ex.org/f/book.PDF?dl=1"), "PDF");
        assert_eq!(format_of("text/html", "https://ex.org/page"), "");
        assert_eq!(format_of("", "https://ex.org/book.kepub.epub"), "EPUB");
    }

    const OPDS1: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:opds="http://opds-spec.org/2010/catalog">
  <title>Sample catalog</title>
  <link rel="next" href="?start_index=26" type="application/atom+xml;profile=opds-catalog"/>
  <link rel="search" type="application/opensearchdescription+xml" href="/opensearch.xml"/>
  <link rel="http://opds-spec.org/sort/popular" href="/popular" type="application/atom+xml;profile=opds-catalog;kind=acquisition"/>
  <entry>
    <title>The Lamplighter of Owl Street</title>
    <id>urn:x:1</id>
    <author><name>Edith Marrowby</name></author>
    <dcterms:language>en</dcterms:language>
    <dcterms:issued>1891</dcterms:issued>
    <category term="Fiction" label="Fiction"/>
    <summary type="html">&lt;p&gt;A lamp on a &lt;i&gt;forgotten&lt;/i&gt; street.&lt;/p&gt;</summary>
    <link rel="http://opds-spec.org/image" href="covers/1.jpg" type="image/jpeg"/>
    <link rel="http://opds-spec.org/acquisition/open-access" href="/books/1.epub" type="application/epub+zip" length="1024"/>
    <link rel="http://opds-spec.org/acquisition" href="/books/1.pdf" type="application/pdf"/>
  </entry>
  <entry>
    <title>Mysteries</title>
    <id>urn:x:nav</id>
    <link rel="subsection" href="/mystery" type="application/atom+xml;profile=opds-catalog;kind=acquisition"/>
  </entry>
  <entry>
    <title>A Paid Book</title>
    <link rel="http://opds-spec.org/acquisition/buy" href="/buy/9" type="text/html"/>
  </entry>
</feed>"#;

    #[test]
    fn reads_opds1() {
        let f = parse_feed(OPDS1, "https://cat.example.org/opds/root.xml").unwrap();
        assert_eq!(f.title, "Sample catalog");
        assert_eq!(f.next, "https://cat.example.org/opds/root.xml?start_index=26");
        assert_eq!(f.search_description, "https://cat.example.org/opensearch.xml");
        assert_eq!(f.sections, vec![Section { title: "Popular".into(), href: "https://cat.example.org/popular".into() }]);
        let e = &f.entries[0];
        assert_eq!(e.title, "The Lamplighter of Owl Street");
        assert_eq!(e.authors, vec!["Edith Marrowby"]);
        assert_eq!(e.summary, "A lamp on a forgotten street.");
        assert_eq!(e.year, "1891");
        assert_eq!(e.language, "en");
        assert_eq!(e.cover, "https://cat.example.org/opds/covers/1.jpg");
        assert_eq!(e.files.len(), 2);
        assert_eq!(e.files[0].format, "EPUB");
        assert_eq!(e.files[0].size, 1024);
        assert_eq!(e.files[1].href, "https://cat.example.org/books/1.pdf");
        assert!(e.href.is_empty());
        assert_eq!(f.entries[1].href, "https://cat.example.org/mystery");
        assert!(f.entries[2].restricted);
        assert!(f.entries[2].files.is_empty());
    }

    #[test]
    fn reads_atom_enclosures_and_search_templates() {
        let x = r#"<feed xmlns="http://www.w3.org/2005/Atom"><title>New</title>
          <link rel="search" type="application/atom+xml" href="https://ex.org/s?q={searchTerms}"/>
          <entry><title>A Winter at Halloway Fen</title><author><name>Thomas Pell</name></author>
          <link href="https://ex.org/ebooks/pell/fen" rel="alternate" type="text/html"/>
          <link href="https://ex.org/ebooks/pell/fen/downloads/fen.epub" rel="enclosure" type="application/epub+zip"/></entry></feed>"#;
        let f = parse_feed(x, "https://ex.org/feeds/new").unwrap();
        assert_eq!(f.search, "https://ex.org/s?q={searchTerms}");
        assert_eq!(f.entries[0].files[0].href, "https://ex.org/ebooks/pell/fen/downloads/fen.epub");
    }

    #[test]
    fn reads_opds2() {
        let j = r#"{"metadata":{"title":"Catalog"},
          "links":[{"rel":"self","href":"/cat.json"},{"rel":"search","href":"/search{?query}","type":"application/opds+json","templated":true},{"rel":"next","href":"/cat.json?page=2"}],
          "navigation":[{"title":"Public domain","href":"/pd.json","type":"application/opds+json"}],
          "groups":[{"metadata":{"title":"Popular"},"links":[{"rel":"self","href":"/popular.json"}],
            "publications":[{"metadata":{"title":"The Glass Orchard","author":[{"name":"Augusta Wren"}],"language":"en","published":"1912-01-01","subject":["Fantasy"]},
              "links":[{"rel":"http://opds-spec.org/acquisition/open-access","href":"/b/7.epub","type":"application/epub+zip"},{"rel":"http://opds-spec.org/acquisition/buy","href":"/buy/7","type":"text/html"}],
              "images":[{"href":"/c/7.jpg","type":"image/jpeg"}]}]}]}"#;
        let f = parse_feed(j, "https://ex.org/cat.json").unwrap();
        assert_eq!(f.search, "https://ex.org/search?query={searchTerms}");
        assert_eq!(f.next, "https://ex.org/cat.json?page=2");
        assert_eq!(f.sections.len(), 2);
        assert_eq!(f.sections[0].href, "https://ex.org/pd.json");
        let e = &f.entries[0];
        assert_eq!(e.authors, vec!["Augusta Wren"]);
        assert_eq!(e.year, "1912");
        assert_eq!(e.files[0].href, "https://ex.org/b/7.epub");
        assert_eq!(e.cover, "https://ex.org/c/7.jpg");
        assert!(e.restricted);
    }

    #[test]
    fn web_pages_are_not_catalogs() {
        assert!(parse_feed("<!DOCTYPE html><html><body>hi</body></html>", "https://ex.org").is_err());
        assert!(parse_feed("plain", "https://ex.org").is_err());
    }

    #[test]
    fn finds_book_files_on_pages() {
        let h = r#"<html><head><title>The Moth Queen | Free PDF</title><meta name="citation_pdf_url" content="/files/moth.pdf"></head><body>
          <a href="/files/moth-queen.epub">EPUB</a>
          <a href="https://cdn.ex.org/moth-queen.pdf?token=1">Read online</a>
          <a href="/get/123" class="btn">Download</a>
          <a href="/about">About us</a>
          <a href="/files/moth-queen.epub">EPUB again</a>
          <a href="/f/9" download="moth.azw3">Kindle</a>
          <iframe src="/viewer/moth.pdf"></iframe>
          <a href="javascript:void(0)">x</a>
        </body></html>"#;
        let p = page_links(h, "https://pdfs.example.org/book/moth", "");
        assert_eq!(p.title, "The Moth Queen | Free PDF");
        let hrefs: Vec<_> = p.files.iter().map(|f| (f.format.as_str(), f.href.as_str())).collect();
        assert_eq!(hrefs[0], ("EPUB", "https://pdfs.example.org/files/moth-queen.epub"));
        assert!(hrefs.contains(&("PDF", "https://pdfs.example.org/files/moth.pdf")));
        assert!(hrefs.contains(&("PDF", "https://cdn.ex.org/moth-queen.pdf?token=1")));
        assert!(hrefs.contains(&("PDF", "https://pdfs.example.org/viewer/moth.pdf")));
        assert!(hrefs.contains(&("AZW3", "https://pdfs.example.org/f/9")));
        assert_eq!(p.files.len(), 5);
        assert_eq!(p.pages.len(), 1);
        assert_eq!(p.pages[0].href, "https://pdfs.example.org/get/123");
        let only = page_links(h, "https://pdfs.example.org/book/moth", "cdn.ex.org");
        assert_eq!(only.files.len(), 1);
    }
}
