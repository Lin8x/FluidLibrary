//! Word documents (.docx): read as a reflowable book, not a picture of pages, so every reading
//! feature works. Headings, bold, italics, underline, lists, tables, links and pictures are kept;
//! chapters start at each top-level heading (or the document is split into parts of a few
//! thousand words when it has none). Title and author come from docProps/core.xml.

use super::xml::{tokens, Tok};
use super::{esc, BookInfo, ChapterRef, TocItem};
use std::collections::HashMap;

/// Chapters of a long document without headings are split at about this many words.
const PART_WORDS: usize = 6000;
/// The "Title" style: shown as a heading, but it doesn't start a chapter.
const TITLE: usize = 100;

pub fn open(data: &[u8]) -> Result<(Vec<String>, BookInfo), String> {
    let z = crate::zip::Zip::open(data)?;
    let doc = z.read_string("word/document.xml").map_err(|_| "This Word file has no document inside")?;
    let mut info = BookInfo { format: "DOCX".into(), ..Default::default() };

    // title, author, subject, keywords
    if let Ok(core) = z.read_string("docProps/core.xml") {
        let t = tokens(&core);
        for (i, tok) in t.iter().enumerate() {
            let text = || if let Some(Tok::Text(s)) = t.get(i + 1) { s.trim().to_string() } else { String::new() };
            match tok {
                Tok::Start { name, .. } if name == "title" => info.title = text(),
                Tok::Start { name, .. } if name == "creator" => {
                    let a = text();
                    if !a.is_empty() {
                        info.authors.push(a);
                    }
                }
                Tok::Start { name, .. } if name == "description" => info.description = text(),
                Tok::Start { name, .. } if name == "keywords" => {
                    info.subjects = text().split([',', ';']).map(|s| s.trim().to_string()).filter(|s| !s.is_empty()).collect()
                }
                Tok::Start { name, .. } if name == "language" => info.language = text(),
                _ => {}
            }
        }
    }

    // style id -> heading level (from the style's name or outline level, so "Titre1" works too)
    let mut heading: HashMap<String, usize> = HashMap::new();
    if let Ok(styles) = z.read_string("word/styles.xml") {
        let t = tokens(&styles);
        let mut cur: Option<String> = None;
        for tok in &t {
            match tok {
                Tok::Start { name, .. } if name == "style" => cur = tok.attr("styleId").map(str::to_string),
                Tok::Start { name, .. } if name == "name" => {
                    if let (Some(id), Some(v)) = (&cur, tok.attr("val")) {
                        let l = v.to_lowercase();
                        if l == "title" {
                            heading.insert(id.clone(), TITLE);
                        } else if let Some(n) = l.strip_prefix("heading ").and_then(|n| n.trim().parse::<usize>().ok()) {
                            heading.insert(id.clone(), n.clamp(1, 6));
                        }
                    }
                }
                Tok::Start { name, .. } if name == "outlineLvl" => {
                    if let (Some(id), Some(v)) = (&cur, tok.attr("val").and_then(|v| v.parse::<usize>().ok())) {
                        heading.entry(id.clone()).or_insert((v + 1).clamp(1, 6));
                    }
                }
                Tok::End { name } if name == "style" => cur = None,
                _ => {}
            }
        }
    }
    // relationship id -> picture path or link
    let mut rels: HashMap<String, String> = HashMap::new();
    if let Ok(r) = z.read_string("word/_rels/document.xml.rels") {
        for tok in tokens(&r) {
            if tok.is_start("Relationship") {
                if let (Some(id), Some(target)) = (tok.attr("Id"), tok.attr("Target")) {
                    rels.insert(id.to_string(), target.to_string());
                }
            }
        }
    }

    // the body: paragraphs and tables, as HTML blocks with their heading level
    let t = tokens(&doc);
    let mut blocks: Vec<(usize, String)> = Vec::new(); // (heading level or 0, html)
    let mut i = 0;
    let mut in_table = 0usize;
    let mut table = String::new();
    while i < t.len() {
        match &t[i] {
            Tok::Start { name, empty: false, .. } if name == "tbl" => {
                in_table += 1;
                if in_table == 1 {
                    table = String::from("<table>");
                }
            }
            Tok::End { name } if name == "tbl" => {
                in_table = in_table.saturating_sub(1);
                if in_table == 0 {
                    table.push_str("</table>");
                    blocks.push((0, std::mem::take(&mut table)));
                }
            }
            Tok::Start { name, empty: false, .. } if name == "tr" && in_table == 1 => table.push_str("<tr>"),
            Tok::End { name } if name == "tr" && in_table == 1 => table.push_str("</tr>"),
            Tok::Start { name, empty: false, .. } if name == "tc" && in_table == 1 => table.push_str("<td>"),
            Tok::End { name } if name == "tc" && in_table == 1 => table.push_str("</td>"),
            Tok::Start { name, empty: false, .. } if name == "p" => {
                let (end, level, html, page_break) = paragraph(&t, i, &heading, &rels);
                if page_break && in_table == 0 {
                    blocks.push((0, "<hr class=\"pb\">".into()));
                }
                if in_table > 0 {
                    table.push_str(&html);
                } else if !html.is_empty() {
                    blocks.push((level, html));
                }
                i = end;
            }
            _ => {}
        }
        i += 1;
    }
    if blocks.is_empty() {
        return Err("This Word document is empty".into());
    }

    // chapters: at each top-level heading in use, else parts of PART_WORDS words
    let top = blocks.iter().filter(|b| b.0 > 0 && b.0 != TITLE).map(|b| b.0).min();
    let doc_title = blocks.iter().find(|b| b.0 == TITLE).map(|b| plain(&b.1)).unwrap_or_default();
    let mut chapters: Vec<(String, String)> = vec![(String::new(), String::new())];
    let mut words = 0usize;
    for (level, html) in blocks {
        let w = super::count_words(&html);
        let starts = match top {
            Some(t) => level == t,
            None => words > PART_WORDS && html.starts_with("<p"),
        };
        if starts && !chapters.last().unwrap().1.trim().is_empty() {
            chapters.push((String::new(), String::new()));
            words = 0;
        }
        let ch = chapters.last_mut().unwrap();
        if level > 0 && ch.0.is_empty() && Some(level) == top {
            ch.0 = plain(&html);
        }
        if html != "<hr class=\"pb\">" || !ch.1.is_empty() {
            ch.1.push_str(&html);
        }
        words += w;
    }
    let mut out = Vec::new();
    for (title, html) in chapters.into_iter().filter(|c| !c.1.trim().is_empty()) {
        if !title.is_empty() {
            info.toc.push(TocItem { title, chapter: out.len(), ..Default::default() });
        }
        info.chapters.push(ChapterRef { path: "word/document.xml".into(), words: super::count_words(&html) });
        out.push(html);
    }
    if info.title.trim().is_empty() && !doc_title.is_empty() {
        info.title = doc_title;
    }
    if info.title.trim().is_empty() {
        info.title = info.toc.first().map(|t| t.title.clone()).filter(|t| t.len() < 120).unwrap_or_default();
    }
    Ok((out, info))
}

/// One paragraph starting at `t[i]`: returns (index of its end tag, heading level, html, page break before it).
fn paragraph(t: &[Tok], i: usize, heading: &HashMap<String, usize>, rels: &HashMap<String, String>) -> (usize, usize, String, bool) {
    let mut level = 0;
    let mut list = false;
    let mut center = false;
    let mut page_break = false;
    let mut html = String::new();
    let (mut b, mut it, mut u) = (false, false, false);
    let mut open_link = false;
    let mut j = i + 1;
    let mut depth = 1usize;
    while j < t.len() {
        match &t[j] {
            Tok::Start { name, empty: false, .. } if name == "p" => depth += 1,
            Tok::End { name } if name == "p" => {
                depth -= 1;
                if depth == 0 {
                    break;
                }
            }
            Tok::Start { name, .. } if name == "pStyle" => level = tok_val(&t[j]).and_then(|v| heading.get(v).copied()).unwrap_or(0),
            Tok::Start { name, .. } if name == "numPr" => list = true,
            Tok::Start { name, .. } if name == "jc" => center = tok_val(&t[j]) == Some("center"),
            Tok::Start { name, .. } if name == "pageBreakBefore" => page_break = true,
            Tok::Start { name, .. } if name == "r" => {
                b = false;
                it = false;
                u = false;
            }
            Tok::Start { name, .. } if name == "b" => b = tok_val(&t[j]).is_none_or(|v| v != "0" && v != "false"),
            Tok::Start { name, .. } if name == "i" => it = tok_val(&t[j]).is_none_or(|v| v != "0" && v != "false"),
            Tok::Start { name, .. } if name == "u" => u = tok_val(&t[j]).is_some_and(|v| v != "none"),
            Tok::Start { name, .. } if name == "hyperlink" => {
                if let Some(href) = t[j].attr("id").and_then(|id| rels.get(id)).filter(|h| h.starts_with("https://")) {
                    html.push_str(&format!(r#"<a href="{}">"#, esc(href)));
                    open_link = true;
                }
            }
            Tok::End { name } if name == "hyperlink" && open_link => {
                html.push_str("</a>");
                open_link = false;
            }
            Tok::Start { name, empty, .. } if name == "t" => {
                let text = match t.get(j + 1) {
                    Some(Tok::Text(s)) if !*empty => s.clone(),
                    _ if t[j].attr("space") == Some("preserve") => " ".into(),
                    _ => String::new(),
                };
                if !text.is_empty() {
                    let mut s = esc(&text);
                    if u {
                        s = format!("<u>{s}</u>");
                    }
                    if it {
                        s = format!("<em>{s}</em>");
                    }
                    if b && level == 0 {
                        s = format!("<strong>{s}</strong>");
                    }
                    html.push_str(&s);
                }
            }
            Tok::Start { name, .. } if name == "tab" => html.push(' '),
            Tok::Start { name, .. } if name == "br" => {
                if t[j].attr("type") == Some("page") {
                    page_break = true;
                } else {
                    html.push_str("<br>");
                }
            }
            Tok::Start { name, .. } if name == "lastRenderedPageBreak" => {}
            Tok::Start { name, .. } if name == "blip" => {
                if let Some(target) = t[j].attr("embed").and_then(|id| rels.get(id)) {
                    html.push_str(&format!(r#"<img src="{}" alt="">"#, esc(target)));
                }
            }
            Tok::Start { name, .. } if name == "imagedata" => {
                if let Some(target) = t[j].attr("id").and_then(|id| rels.get(id)) {
                    html.push_str(&format!(r#"<img src="{}" alt="">"#, esc(target)));
                }
            }
            _ => {}
        }
        j += 1;
    }
    if open_link {
        html.push_str("</a>");
    }
    let trimmed = html.trim();
    let out = if trimmed.is_empty() || trimmed == "<br>" {
        String::new()
    } else if level == TITLE {
        format!(r#"<h1 class="center">{trimmed}</h1>"#)
    } else if level > 0 {
        format!("<h{level}>{trimmed}</h{level}>")
    } else if list {
        format!("<ul><li>{trimmed}</li></ul>")
    } else if center {
        format!(r#"<p class="center">{trimmed}</p>"#)
    } else {
        format!("<p>{trimmed}</p>")
    };
    (j, level, out, page_break)
}

fn plain(html: &str) -> String {
    tokens(html).iter().filter_map(|t| if let Tok::Text(s) = t { Some(s.trim().to_string()) } else { None }).collect::<Vec<_>>().join(" ")
}

fn tok_val(t: &Tok) -> Option<&str> {
    t.attr("val")
}

#[cfg(test)]
mod tests {
    use crate::zip::tests::make_zip;

    #[test]
    fn reads_docx() {
        let doc = br#"<?xml version="1.0"?><w:document xmlns:w="w"><w:body>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>The First Tide</w:t></w:r></w:p>
          <w:p><w:r><w:t xml:space="preserve">Nobody in </w:t></w:r><w:r><w:rPr><w:i/></w:rPr><w:t>Saltmere</w:t></w:r><w:r><w:t xml:space="preserve"> trusted a map.</w:t></w:r></w:p>
          <w:p><w:pPr><w:numPr/></w:pPr><w:r><w:rPr><w:b/></w:rPr><w:t>Rule one</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>The Second Tide</w:t></w:r></w:p>
          <w:tbl><w:tr><w:tc><w:p><w:r><w:t>Cell</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
          <w:p><w:r><w:drawing><a:blip r:embed="rId5"/></w:drawing></w:r></w:p>
        </w:body></w:document>"#;
        let styles = br#"<w:styles><w:style w:styleId="Heading1"><w:name w:val="heading 1"/></w:style></w:styles>"#;
        let rels = br#"<Relationships><Relationship Id="rId5" Target="media/image1.png"/></Relationships>"#;
        let core = br#"<cp:coreProperties><dc:title>Tidewright Notes</dc:title><dc:creator>Ilse Varrow</dc:creator></cp:coreProperties>"#;
        let z = make_zip(&[
            ("word/document.xml", doc),
            ("word/styles.xml", styles),
            ("word/_rels/document.xml.rels", rels),
            ("docProps/core.xml", core),
            ("word/media/image1.png", b"\x89PNG"),
        ]);
        assert_eq!(crate::formats::sniff(&z, "notes.docx"), "docx");
        let b = crate::formats::Book::open("notes.docx", z).unwrap();
        assert_eq!(b.info().title, "Tidewright Notes");
        assert_eq!(b.info().authors, vec!["Ilse Varrow"]);
        assert_eq!(b.info().chapters.len(), 2);
        assert_eq!(b.info().toc[1].title, "The Second Tide");
        let c = b.chapter(0).unwrap();
        assert!(c.html.contains("Nobody in <em>Saltmere</em> trusted a map."), "{}", c.html);
        assert!(c.html.contains("<ul><li><strong>Rule one</strong></li></ul>"));
        let c2 = b.chapter(1).unwrap();
        assert!(c2.html.contains("<td><p>Cell</p></td>") && c2.html.contains(r#"<img src="media/image1.png""#), "{}", c2.html);
        assert_eq!(super::super::epub::norm_path(&super::super::epub::join(&c2.path, "media/image1.png")), "word/media/image1.png");
        assert!(b.resource("word/media/image1.png").is_ok());
    }
}
