//! A forgiving XML tokenizer, enough to read EPUB package files, NCX and FB2 metadata.
//! Names are reported without their namespace prefix (`dc:title` becomes `title`).

#[derive(Debug, Clone, PartialEq)]
pub enum Tok {
    Start { name: String, attrs: Vec<(String, String)>, empty: bool },
    End { name: String },
    Text(String),
}

impl Tok {
    pub fn attr(&self, key: &str) -> Option<&str> {
        match self {
            Tok::Start { attrs, .. } => attrs.iter().find(|(k, _)| k.eq_ignore_ascii_case(key)).map(|(_, v)| v.as_str()),
            _ => None,
        }
    }
    pub fn is_start(&self, n: &str) -> bool {
        matches!(self, Tok::Start { name, .. } if name.eq_ignore_ascii_case(n))
    }
    pub fn is_end(&self, n: &str) -> bool {
        matches!(self, Tok::End { name } if name.eq_ignore_ascii_case(n))
            || matches!(self, Tok::Start { name, empty: true, .. } if name.eq_ignore_ascii_case(n))
    }
}

fn local(n: &str) -> String {
    n.rsplit(':').next().unwrap_or(n).to_string()
}

pub fn unescape(s: &str) -> String {
    if !s.contains('&') {
        return s.to_string();
    }
    let mut out = String::with_capacity(s.len());
    let mut rest = s;
    while let Some(i) = rest.find('&') {
        out.push_str(&rest[..i]);
        rest = &rest[i..];
        // Look a few bytes ahead for the ';' (rounded down to a character boundary: the text may be any UTF-8).
        let mut look = rest.len().min(12);
        while !rest.is_char_boundary(look) {
            look -= 1;
        }
        if let Some(j) = rest[..look].find(';') {
            let ent = &rest[1..j];
            let ch = match ent {
                "amp" => Some('&'),
                "lt" => Some('<'),
                "gt" => Some('>'),
                "quot" => Some('"'),
                "apos" => Some('\''),
                "nbsp" => Some('\u{a0}'),
                "mdash" => Some('—'),
                "ndash" => Some('–'),
                "hellip" => Some('…'),
                "rsquo" => Some('’'),
                "lsquo" => Some('‘'),
                "rdquo" => Some('”'),
                "ldquo" => Some('“'),
                e if e.starts_with("#x") || e.starts_with("#X") => u32::from_str_radix(&e[2..], 16).ok().and_then(char::from_u32),
                e if e.starts_with('#') => e[1..].parse().ok().and_then(char::from_u32),
                _ => None,
            };
            if let Some(c) = ch {
                out.push(c);
                rest = &rest[j + 1..];
                continue;
            }
        }
        out.push('&');
        rest = &rest[1..];
    }
    out.push_str(rest);
    out
}

pub fn tokens(src: &str) -> Vec<Tok> {
    let mut out = Vec::new();
    let b = src.as_bytes();
    let mut i = 0;
    while i < b.len() {
        if b[i] != b'<' {
            let j = src[i..].find('<').map(|j| i + j).unwrap_or(b.len());
            let t = &src[i..j];
            if !t.trim().is_empty() {
                out.push(Tok::Text(unescape(t)));
            }
            i = j;
            continue;
        }
        let rest = &src[i..];
        if rest.starts_with("<!--") {
            i += rest.find("-->").map(|j| j + 3).unwrap_or(rest.len());
            continue;
        }
        if rest.starts_with("<![CDATA[") {
            let end = rest.find("]]>").unwrap_or(rest.len());
            out.push(Tok::Text(rest[9..end].to_string()));
            i += (end + 3).min(rest.len());
            continue;
        }
        if rest.starts_with("<?") || rest.starts_with("<!") {
            i += rest.find('>').map(|j| j + 1).unwrap_or(rest.len());
            continue;
        }
        // find the closing '>' outside quotes
        let mut j = 1;
        let mut q: Option<u8> = None;
        let rb = rest.as_bytes();
        while j < rb.len() {
            let c = rb[j];
            match q {
                Some(qc) if c == qc => q = None,
                Some(_) => {}
                None if c == b'"' || c == b'\'' => q = Some(c),
                None if c == b'>' => break,
                None => {}
            }
            j += 1;
        }
        let inner = &rest[1..j.min(rest.len())];
        i += (j + 1).min(rest.len());
        if let Some(n) = inner.strip_prefix('/') {
            out.push(Tok::End { name: local(n.trim()) });
            continue;
        }
        let empty = inner.ends_with('/');
        let inner = inner.trim_end_matches('/');
        let name_end = inner.find(|c: char| c.is_whitespace()).unwrap_or(inner.len());
        let name = local(&inner[..name_end]);
        let mut attrs = Vec::new();
        let mut a = &inner[name_end..];
        loop {
            a = a.trim_start();
            let Some(eq) = a.find('=') else { break };
            let key = a[..eq].trim();
            let after = a[eq + 1..].trim_start();
            let (val, rest_a) = match after.chars().next() {
                Some(c @ ('"' | '\'')) => {
                    let end = after[1..].find(c).map(|e| e + 1).unwrap_or(after.len());
                    (&after[1..end], &after[(end + 1).min(after.len())..])
                }
                _ => {
                    let end = after.find(char::is_whitespace).unwrap_or(after.len());
                    (&after[..end], &after[end..])
                }
            };
            if !key.is_empty() && !key.contains(char::is_whitespace) {
                attrs.push((local(key), unescape(val)));
            }
            a = rest_a;
        }
        out.push(Tok::Start { name, attrs, empty });
    }
    out
}

/// Text inside the element that starts at `toks[i]` (concatenated, whitespace collapsed).
pub fn text_of(toks: &[Tok], i: usize) -> String {
    let Tok::Start { name, empty, .. } = &toks[i] else { return String::new() };
    if *empty {
        return String::new();
    }
    let mut depth = 0;
    let mut s = String::new();
    for t in &toks[i + 1..] {
        match t {
            Tok::Start { name: n, empty: false, .. } if n == name => depth += 1,
            Tok::End { name: n } if n == name => {
                if depth == 0 {
                    break;
                }
                depth -= 1;
            }
            Tok::Text(x) => {
                s.push_str(x);
                s.push(' ');
            }
            _ => {}
        }
    }
    s.split_whitespace().collect::<Vec<_>>().join(" ")
}

#[cfg(test)]
mod tests {
    #[test]
    fn unescape_copes_with_multibyte_text_after_an_ampersand() {
        assert_eq!(super::unescape("a & b ––– c"), "a & b ––– c");
        assert_eq!(super::unescape("x &amp; y"), "x & y");
    }

    use super::*;
    #[test]
    fn tokenizes() {
        let t = tokens(r#"<?xml version="1.0"?><dc:title id='t'>Tom &amp; Jerry</dc:title><br/><!-- x --><a href="a>b">x</a>"#);
        assert!(t[0].is_start("title"));
        assert_eq!(t[0].attr("id"), Some("t"));
        assert_eq!(text_of(&t, 0), "Tom & Jerry");
        assert!(matches!(&t[3], Tok::Start { empty: true, .. }));
        assert_eq!(t[4].attr("href"), Some("a>b"));
        assert_eq!(unescape("&#233;&#x41;&bogus;"), "éA&bogus;");
    }
}
