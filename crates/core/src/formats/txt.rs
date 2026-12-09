//! Plain text and Markdown. Chapters are found from lines like "Chapter 3" or "# Heading";
//! paragraphs are separated by blank lines (or every line, when the file has no blank lines).

use super::{esc, BookInfo, ChapterRef, TocItem};

fn is_heading(line: &str) -> Option<String> {
    let l = line.trim();
    if l.len() > 80 || l.is_empty() {
        return None;
    }
    if let Some(h) = l.strip_prefix("# ").or_else(|| l.strip_prefix("## ")) {
        return Some(h.trim().to_string());
    }
    let low = l.to_lowercase();
    let word = ["chapter ", "part ", "book ", "prologue", "epilogue", "capítulo ", "chapitre ", "kapitel "].iter().any(|w| low.starts_with(w));
    if word {
        return Some(l.to_string());
    }
    None
}

pub fn open(data: &[u8], name: &str) -> (Vec<String>, BookInfo) {
    let text = crate::zip::decode_text(data).replace("\r\n", "\n").replace('\r', "\n");
    let blank_lines = text.contains("\n\n");
    let mut chapters: Vec<(String, Vec<String>)> = vec![(String::new(), Vec::new())];
    let mut para = String::new();
    let flush = |para: &mut String, ch: &mut Vec<(String, Vec<String>)>| {
        let p = para.split_whitespace().collect::<Vec<_>>().join(" ");
        if !p.is_empty() {
            ch.last_mut().unwrap().1.push(p);
        }
        para.clear();
    };
    for line in text.lines() {
        if let Some(h) = is_heading(line) {
            flush(&mut para, &mut chapters);
            if chapters.last().is_some_and(|c| c.1.is_empty() && c.0.is_empty()) {
                chapters.last_mut().unwrap().0 = h;
            } else {
                chapters.push((h, Vec::new()));
            }
            continue;
        }
        if line.trim().is_empty() || !blank_lines {
            flush(&mut para, &mut chapters);
            if !blank_lines {
                para.push_str(line);
                flush(&mut para, &mut chapters);
            }
            continue;
        }
        para.push(' ');
        para.push_str(line);
    }
    flush(&mut para, &mut chapters);
    chapters.retain(|c| !c.1.is_empty() || !c.0.is_empty());
    // Split very long chapterless texts so each part loads quickly.
    let mut out: Vec<(String, Vec<String>)> = Vec::new();
    for (h, ps) in chapters {
        if ps.len() > 400 {
            for (k, chunk) in ps.chunks(300).enumerate() {
                out.push((if k == 0 { h.clone() } else { String::new() }, chunk.to_vec()));
            }
        } else {
            out.push((h, ps));
        }
    }
    if out.is_empty() {
        out.push((String::new(), vec![String::new()]));
    }
    let mut info = BookInfo { format: "TXT".into(), title: super::title_from_name(name), ..Default::default() };
    let mut html = Vec::new();
    for (i, (h, ps)) in out.iter().enumerate() {
        let words: usize = ps.iter().map(|p| p.split_whitespace().count()).sum();
        let mut s = String::new();
        if !h.is_empty() {
            s.push_str(&format!("<h2>{}</h2>", esc(h)));
            info.toc.push(TocItem { title: h.clone(), chapter: i, ..Default::default() });
        }
        for p in ps {
            s.push_str(&format!("<p>{}</p>", esc(p)));
        }
        info.chapters.push(ChapterRef { path: String::new(), words });
        html.push(s);
    }
    (html, info)
}

#[cfg(test)]
mod tests {
    #[test]
    fn finds_chapters() {
        let (h, i) = super::open(b"Chapter 1\n\nIt was night.\nStill night.\n\nMorning came.\n\nChapter 2\n\nThe end.", "a_story.txt");
        assert_eq!(i.title, "A story");
        assert_eq!(h.len(), 2);
        assert_eq!(i.toc[1].title, "Chapter 2");
        assert!(h[0].contains("<p>It was night. Still night.</p>"));
    }
}
