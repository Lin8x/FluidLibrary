//! FictionBook 2 (FB2 and FB2.ZIP): metadata from <title-info>, chapters from top-level
//! <section>s, pictures from <binary> (base64).

use super::xml::{text_of, tokens, Tok};
use super::{esc, BookInfo, Chapter, ChapterRef, TocItem};
use std::collections::HashMap;

pub struct Fb2 {
    chapters: Vec<String>,
    binaries: HashMap<String, (String, String)>,
}

impl Fb2 {
    pub fn open(data: &[u8]) -> Result<(Fb2, BookInfo), String> {
        let text = if data.starts_with(b"PK") {
            let z = crate::zip::Zip::open(data)?;
            let e = z.entries().iter().find(|e| e.name.to_lowercase().ends_with(".fb2")).cloned().ok_or("No FB2 file inside")?;
            crate::zip::decode_text(&z.read_entry(&e)?)
        } else {
            crate::zip::decode_text(data)
        };
        let t = tokens(&text);
        let mut info = BookInfo { format: "FB2".into(), ..Default::default() };
        let mut in_title_info = false;
        let mut in_publish = false;
        for (i, tok) in t.iter().enumerate() {
            match tok {
                Tok::Start { name, .. } if name == "title-info" => in_title_info = true,
                Tok::End { name } if name == "title-info" => in_title_info = false,
                Tok::Start { name, .. } if name == "publish-info" => in_publish = true,
                Tok::End { name } if name == "publish-info" => in_publish = false,
                Tok::Start { name, .. } if in_title_info => match name.as_str() {
                    "book-title" => info.title = text_of(&t, i),
                    "author" => {
                        let part = |n: &str| {
                            t[i..].iter().take_while(|x| !x.is_end("author")).position(|x| x.is_start(n)).map(|p| text_of(&t, i + p)).unwrap_or_default()
                        };
                        let a =
                            [part("first-name"), part("middle-name"), part("last-name")].into_iter().filter(|s| !s.is_empty()).collect::<Vec<_>>().join(" ");
                        if !a.is_empty() {
                            info.authors.push(a);
                        }
                    }
                    "genre" => info.subjects.push(text_of(&t, i).replace('_', " ")),
                    "lang" => info.language = text_of(&t, i),
                    "annotation" => info.description = text_of(&t, i),
                    "sequence" => {
                        info.series = tok.attr("name").map(str::to_string);
                        info.series_index = tok.attr("number").and_then(|n| n.parse().ok());
                    }
                    "coverpage" => {
                        if let Some(img) = t[i..].iter().take_while(|x| !x.is_end("coverpage")).find(|x| x.is_start("image")) {
                            info.cover = img.attr("href").map(|h| h.trim_start_matches('#').to_string());
                        }
                    }
                    _ => {}
                },
                Tok::Start { name, .. } if in_publish => match name.as_str() {
                    "publisher" => info.publisher = text_of(&t, i),
                    "year" => info.year = text_of(&t, i).get(..4).and_then(|y| y.parse().ok()),
                    "isbn" => info.isbn = text_of(&t, i).chars().filter(|c| c.is_ascii_digit() || *c == 'X').collect(),
                    _ => {}
                },
                _ => {}
            }
        }
        // binaries
        let mut binaries = HashMap::new();
        for (i, tok) in t.iter().enumerate() {
            if tok.is_start("binary") {
                if let Some(id) = tok.attr("id") {
                    if let Some(Tok::Text(b)) = t.get(i + 1) {
                        binaries.insert(id.to_string(), (tok.attr("content-type").unwrap_or("image/jpeg").to_string(), b.split_whitespace().collect()));
                    }
                }
            }
        }
        // chapters: top-level sections of the first <body>
        let mut chapters = Vec::new();
        let mut depth = 0usize;
        let mut body_done = false;
        let mut cur = String::new();
        let mut cur_title = String::new();
        let mut in_body = false;
        for (i, tok) in t.iter().enumerate() {
            match tok {
                Tok::Start { name, .. } if name == "body" && !body_done => in_body = true,
                Tok::End { name } if name == "body" && in_body => {
                    in_body = false;
                    body_done = true;
                }
                _ if !in_body => {}
                Tok::Start { name, empty: false, .. } if name == "section" => {
                    depth += 1;
                    if depth == 1 {
                        cur.clear();
                        cur_title.clear();
                    }
                }
                Tok::End { name } if name == "section" => {
                    if depth == 1 {
                        info.chapters.push(ChapterRef { path: String::new(), words: super::count_words(&cur) });
                        if !cur_title.is_empty() {
                            info.toc.push(TocItem { title: cur_title.clone(), chapter: chapters.len(), ..Default::default() });
                        }
                        chapters.push(std::mem::take(&mut cur));
                    }
                    depth = depth.saturating_sub(1);
                }
                _ if depth == 0 => {}
                Tok::Start { name, .. } if name == "title" => {
                    let tt = text_of(&t, i);
                    if depth == 1 && cur_title.is_empty() {
                        cur_title = tt.clone();
                    }
                    cur.push_str(&format!("<h{l}>{}</h{l}>", esc(&tt), l = (depth + 1).min(6)));
                }
                Tok::Start { name, .. } if name == "p" && !inside(&t, i, "title") => cur.push_str(&format!("<p>{}</p>", esc(&text_of(&t, i)))),
                Tok::Start { name, .. } if name == "empty-line" => cur.push_str("<br>"),
                Tok::Start { name, .. } if name == "image" => {
                    if let Some(h) = tok.attr("href") {
                        cur.push_str(&format!(r#"<img src="{}" alt="">"#, esc(h.trim_start_matches('#'))));
                    }
                }
                _ => {}
            }
        }
        if chapters.is_empty() {
            return Err("This FB2 book has no chapters".into());
        }
        Ok((Fb2 { chapters, binaries }, info))
    }

    pub fn chapter(&self, i: usize) -> Result<Chapter, String> {
        self.chapters.get(i).map(|h| Chapter { html: h.clone(), path: String::new() }).ok_or_else(|| "No such chapter".into())
    }

    pub fn binary(&self, id: &str) -> Result<(String, Vec<u8>), String> {
        let (m, b) = self.binaries.get(id.trim_start_matches('#')).ok_or("Picture not found")?;
        Ok((m.clone(), crate::unb64(b)?))
    }
}

/// Is token `i` nested in an element named `n`? (Looks back for an unclosed start tag.)
fn inside(t: &[Tok], i: usize, n: &str) -> bool {
    let mut depth = 0i32;
    for tok in t[..i].iter().rev() {
        match tok {
            Tok::End { name } if name == n => depth += 1,
            Tok::Start { name, empty: false, .. } if name == n => {
                if depth == 0 {
                    return true;
                }
                depth -= 1;
            }
            Tok::Start { name, .. } if name == "section" => return false,
            _ => {}
        }
    }
    false
}

#[cfg(test)]
mod tests {
    #[test]
    fn reads_fb2() {
        let src = br#"<?xml version="1.0" encoding="utf-8"?><FictionBook><description><title-info><genre>sf_fantasy</genre><author><first-name>Ilse</first-name><last-name>Varrow</last-name></author><book-title>Tidewright</book-title><lang>en</lang><sequence name="Saltglass" number="2"/></title-info></description><body><section><title><p>One</p></title><p>Tide in.</p></section><section><title><p>Two</p></title><p>Tide out.</p></section></body></FictionBook>"#;
        let b = crate::formats::Book::open("t.fb2", src.to_vec()).unwrap();
        assert_eq!(b.info().title, "Tidewright");
        assert_eq!(b.info().authors, vec!["Ilse Varrow"]);
        assert_eq!(b.info().series_index, Some(2.0));
        assert_eq!(b.info().toc.len(), 2);
        assert!(b.chapter(1).unwrap().html.contains("Tide out."));
    }
}
