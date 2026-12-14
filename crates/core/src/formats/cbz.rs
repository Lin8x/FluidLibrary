//! CBZ comics: a ZIP of pictures, read in natural order ("page2" before "page10").
//! A ComicInfo.xml file, when present, gives the title, series, writer and reading direction.

use super::xml::{text_of, tokens, Tok};
use super::{is_image, BookInfo, ChapterRef};
use crate::zip::Zip;

/// Compare names so that numbers sort by value.
pub fn natural_cmp(a: &str, b: &str) -> std::cmp::Ordering {
    let (mut x, mut y) = (a.chars().peekable(), b.chars().peekable());
    loop {
        match (x.peek().copied(), y.peek().copied()) {
            (None, None) => return std::cmp::Ordering::Equal,
            (None, _) => return std::cmp::Ordering::Less,
            (_, None) => return std::cmp::Ordering::Greater,
            (Some(c), Some(d)) if c.is_ascii_digit() && d.is_ascii_digit() => {
                let mut n1 = String::new();
                while let Some(c) = x.peek().copied().filter(|c| c.is_ascii_digit()) {
                    n1.push(c);
                    x.next();
                }
                let mut n2 = String::new();
                while let Some(d) = y.peek().copied().filter(|c| c.is_ascii_digit()) {
                    n2.push(d);
                    y.next();
                }
                let (t1, t2) = (n1.trim_start_matches('0'), n2.trim_start_matches('0'));
                let o = t1.len().cmp(&t2.len()).then(t1.cmp(t2));
                if o != std::cmp::Ordering::Equal {
                    return o;
                }
            }
            (Some(c), Some(d)) => {
                let o = c.to_lowercase().cmp(d.to_lowercase());
                if o != std::cmp::Ordering::Equal {
                    return o;
                }
                x.next();
                y.next();
            }
        }
    }
}

pub fn open(data: &[u8], name: &str) -> Result<(Vec<String>, BookInfo), String> {
    let z = Zip::open(data)?;
    let mut pages: Vec<String> = z.entries().iter().filter(|e| is_image(&e.name) && e.size > 0).map(|e| e.name.clone()).collect();
    pages.sort_by(|a, b| natural_cmp(a, b));
    if pages.is_empty() {
        return Err("This comic has no pages".into());
    }
    let mut info = BookInfo { format: "CBZ".into(), title: super::title_from_name(name), incomplete: z.recovered, ..Default::default() };
    if let Some(ci) = z.entries().iter().find(|e| e.name.to_lowercase().ends_with("comicinfo.xml")).and_then(|e| z.read_entry(e).ok()) {
        let t = tokens(&crate::zip::decode_text(&ci));
        for (i, tok) in t.iter().enumerate() {
            let Tok::Start { name, .. } = tok else { continue };
            let v = || text_of(&t, i);
            match name.as_str() {
                "Title" if !v().is_empty() => info.title = v(),
                "Series" => info.series = Some(v()),
                "Number" => info.series_index = v().parse().ok(),
                "Writer" => info.authors = v().split(',').map(|s| s.trim().to_string()).filter(|s| !s.is_empty()).collect(),
                "Publisher" => info.publisher = v(),
                "Year" => info.year = v().parse().ok(),
                "Summary" => info.description = v(),
                "LanguageISO" => info.language = v(),
                "Genre" => info.subjects = v().split(',').map(|s| s.trim().to_string()).collect(),
                "Manga" => info.rtl = v().starts_with("YesAndRightToLeft"),
                _ => {}
            }
        }
    }
    info.cover = pages.iter().find(|p| p.to_lowercase().contains("cover")).or(pages.first()).cloned();
    info.chapters = pages.iter().map(|p| ChapterRef { path: p.clone(), words: 0 }).collect();
    info.fixed_layout = true;
    Ok((pages, info))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn natural_order_and_comicinfo() {
        assert_eq!(natural_cmp("p2.jpg", "p10.jpg"), std::cmp::Ordering::Less);
        let z = crate::zip::tests::make_zip(&[
            ("p10.jpg", b"x"),
            ("p2.jpg", b"x"),
            ("ComicInfo.xml", b"<ComicInfo><Title>Iron Orchard</Title><Writer>Kaito Mirebeau</Writer><Manga>YesAndRightToLeft</Manga></ComicInfo>"),
        ]);
        let b = crate::formats::Book::open("orchard.cbz", z).unwrap();
        assert_eq!(b.info().title, "Iron Orchard");
        assert!(b.info().rtl);
        assert_eq!(b.info().chapters[0].path, "p2.jpg");
    }
}
