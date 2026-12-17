// Turning a book into another format to share it: EPUB, PDF, plain text or a single web page.
// Everything happens on the device. The input is the book as the reader shows it: its chapters as
// HTML (PDFs give their reflowed text), its pictures, and its details.

import { PDFDocument, PDFFont, PDFPage, PDFName, PDFNull, PDFHexString, PDFRef, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";

export interface ExportChapter { title?: string; html: string; path?: string }
export interface ExportBook {
  title: string;
  authors: string[];
  language?: string;
  description?: string;
  chapters: ExportChapter[];
  /** A picture from inside the book, by its src in a chapter (relative to the chapter's path). */
  resource?: (src: string, chapterPath: string) => Promise<{ type: string; data: Uint8Array } | null>;
  cover?: { type: string; data: Uint8Array } | null;
  /** The reader's highlights and notes, added as a last chapter when asked. */
  notes?: { quote: string; note?: string; chapter?: string }[];
  /** Highlights to mark in the text: the words, in chapter `ch`, with their color and note. */
  marks?: { ch: number; text: string; note?: string; color?: string }[];
  /** Saved places: listed at the end, and in a PDF's bookmarks list. */
  bookmarks?: { ch: number; label: string; note?: string }[];
}

const xmlEsc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const enc = new TextEncoder();
const extOf = (type: string) => ({ "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/webp": "webp", "image/svg+xml": "svg", "image/avif": "avif" } as Record<string, string>)[type] || "bin";

function notesHtml(b: ExportBook): string {
  if (!b.notes || !b.notes.length) return "";
  return `<h1>My highlights and notes</h1>` + b.notes.map((n) => `<blockquote><p>${xmlEsc(n.quote)}</p></blockquote>${n.note ? `<p><i>${xmlEsc(n.note)}</i></p>` : ""}${n.chapter ? `<p class="src">${xmlEsc(n.chapter)}</p>` : ""}`).join("");
}
function placesHtml(b: ExportBook): string {
  if (!b.bookmarks || !b.bookmarks.length) return "";
  return `<h1>My saved places</h1>` + b.bookmarks.map((m) => `<p><b>${xmlEsc(m.label)}</b>${m.note ? ` · ${xmlEsc(m.note)}` : ""}</p>`).join("");
}
function allChapters(b: ExportBook): ExportChapter[] {
  const out = [...b.chapters], n = notesHtml(b), m = placesHtml(b);
  if (n) out.push({ title: "My highlights and notes", html: n });
  if (m) out.push({ title: "My saved places", html: m });
  return out;
}
const HLC: Record<string, string> = { y: "#ffe066", g: "#8ce99a", b: "#74c0fc", p: "#f783ac" };
const hlColor = (c?: string) => (c && c.startsWith("#") ? c : HLC[c || "y"] || HLC.y);
// Mark the reader's highlights in a chapter: the first place each one's words appear.
function markChapter(d: Document, i: number, b: ExportBook) {
  const ms = (b.marks || []).filter((m) => m.ch === i && m.text.trim());
  if (!ms.length) return;
  for (const m of ms) {
    const nodes: Text[] = []; const tw = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT); let n: Node | null;
    while ((n = tw.nextNode())) nodes.push(n as Text);
    // the text with collapsed spaces, and where each character came from
    let all = ""; const at: [Text, number][] = [];
    for (const t of nodes) { const v = t.nodeValue || ""; for (let k = 0; k < v.length; k++) { const ch = /\s/.test(v[k]) ? " " : v[k]; if (ch === " " && all.endsWith(" ")) continue; all += ch; at.push([t, k]); } }
    const want = m.text.replace(/\s+/g, " ").trim(), s0 = all.indexOf(want);
    if (s0 < 0) continue;
    const e0 = s0 + want.length - 1, first = at[s0], last = at[e0];
    // wrap the part of each text node in range
    const inRange: Text[] = []; let on = false;
    for (const t of nodes) { if (t === first[0]) on = true; if (on) inRange.push(t); if (t === last[0]) break; }
    inRange.forEach((t, k) => {
      const a = k === 0 ? first[1] : 0, z = t === last[0] ? last[1] + 1 : (t.nodeValue || "").length;
      if (z <= a) return;
      const mid = t.splitText(a); mid.splitText(z - a);
      const mk = d.createElement("mark"); mk.setAttribute("data-c", hlColor(m.color)); if (m.note && k === 0) mk.setAttribute("data-n", m.note); if (m.note && k === 0) mk.setAttribute("title", m.note);
      mid.parentNode!.replaceChild(mk, mid); mk.appendChild(mid);
    });
  }
}
// The book's HTML as a document we can walk, without running anything in it.
function parse(html: string): Document {
  const d = new DOMParser().parseFromString(`<!doctype html><html><body>${html}</body></html>`, "text/html");
  d.querySelectorAll("script,style,iframe,object,embed,link,meta,form,input,button").forEach((e) => e.remove());
  d.querySelectorAll("*").forEach((e) => [...e.attributes].forEach((a) => { if (/^on/i.test(a.name) || (a.name === "href" && /^\s*javascript:/i.test(a.value))) e.removeAttribute(a.name); }));
  // the reader's own markup (word spans, page marks) isn't part of the book
  d.querySelectorAll(".pdfpg").forEach((e) => e.remove());
  return d;
}

/* ---------- plain text ---------- */
function blockText(el: Element): string {
  const out: string[] = []; let line = "";
  const walk = (n: Node) => {
    if (n.nodeType === 3) { line += (n.nodeValue || "").replace(/\s+/g, " "); return; }
    if (n.nodeType !== 1) return;
    const e = n as Element, tag = e.tagName;
    const block = /^(P|DIV|H[1-6]|LI|BLOCKQUOTE|TR|SECTION|ARTICLE|PRE|FIGURE|FIGCAPTION|DT|DD)$/.test(tag);
    if (tag === "BR") { out.push(line.trim()); line = ""; return; }
    if (tag === "HR") { if (line.trim()) out.push(line.trim()); line = ""; out.push("", "* * *", ""); return; }
    if (tag === "IMG") return;
    if (block && line.trim()) { out.push(line.trim()); line = ""; }
    e.childNodes.forEach(walk);
    if (block) { if (line.trim()) out.push(line.trim()); line = ""; out.push(""); }
  };
  walk(el);
  if (line.trim()) out.push(line.trim());
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}
export function toText(b: ExportBook): Uint8Array {
  const head = `${b.title}\n${b.authors.length ? "by " + b.authors.join(", ") + "\n" : ""}\n\n`;
  const body = allChapters(b).map((c) => blockText(parse(c.html).body)).join("\n\n\n");
  return enc.encode(head + body + "\n");
}

/* ---------- pictures: gather the ones a chapter uses ---------- */
async function gather(b: ExportBook, d: Document, path: string, take: (img: { type: string; data: Uint8Array }, el: HTMLImageElement) => void) {
  for (const img of [...d.querySelectorAll("img")]) {
    const src = img.getAttribute("src") || "";
    let r: { type: string; data: Uint8Array } | null = null;
    if (/^data:/.test(src)) { const m = /^data:([^;,]+)(;base64)?,(.*)$/.exec(src); if (m) r = { type: m[1], data: m[2] ? Uint8Array.from(atob(m[3]), (c) => c.charCodeAt(0)) : enc.encode(decodeURIComponent(m[3])) }; }
    else if (b.resource && src && !/^(https?:|blob:)/.test(src)) r = await b.resource(src, path).catch(() => null);
    if (r) take(r, img); else img.remove();
  }
}

/* ---------- one web page ---------- */
const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
export async function toHtml(b: ExportBook): Promise<Uint8Array> {
  let body = "";
  const chsH = allChapters(b);
  for (let i = 0; i < chsH.length; i++) {
    const c = chsH[i], d = parse(c.html); markChapter(d, i, b);
    d.querySelectorAll("mark").forEach((m) => m.setAttribute("style", `background:${m.getAttribute("data-c")}`));
    await gather(b, d, c.path || "", (img, el) => el.setAttribute("src", `data:${img.type};base64,${b64(img.data)}`));
    body += `<section>${d.body.innerHTML}</section>\n`;
  }
  const cover = b.cover ? `<img class="cover" src="data:${b.cover.type};base64,${b64(b.cover.data)}" alt="">` : "";
  return enc.encode(`<!doctype html><html lang="${xmlEsc(b.language || "en")}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${xmlEsc(b.title)}</title>
<style>body{max-width:38em;margin:2em auto;padding:0 1.2em;font:1.1em/1.6 Georgia,serif;color:#222;background:#fdfbf7}img{max-width:100%;height:auto}h1,h2,h3{line-height:1.25}section{margin:3em 0;border-top:1px solid #ddd;padding-top:1em}section:first-of-type{border:0}.cover{display:block;max-height:80vh;margin:0 auto 2em}blockquote{border-left:3px solid #c9b;margin:1em 0;padding-left:1em}.center{text-align:center}</style></head>
<body><header>${cover}<h1>${xmlEsc(b.title)}</h1>${b.authors.length ? `<p>${xmlEsc(b.authors.join(", "))}</p>` : ""}</header>
${body}</body></html>`);
}

/* ---------- EPUB 3 ---------- */
// A small zip writer (files stored, not compressed: books are mostly pictures, already compressed).
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(d: Uint8Array) { let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = CRC[(c ^ d[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
export function zip(files: [string, Uint8Array][]): Uint8Array {
  const parts: Uint8Array[] = [], central: Uint8Array[] = []; let off = 0;
  for (const [name, data] of files) {
    const nb = enc.encode(name), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nb.length, true);
    parts.push(new Uint8Array(h.buffer), nb, data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nb);
    off += 30 + nb.length + data.length;
  }
  const csize = central.reduce((n, p) => n + p.length, 0);
  const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
  const all = [...parts, ...central, new Uint8Array(e.buffer)], out = new Uint8Array(all.reduce((n, p) => n + p.length, 0)); let o = 0;
  for (const p of all) { out.set(p, o); o += p.length; }
  return out;
}
export async function toEpub(b: ExportBook): Promise<Uint8Array> {
  const id = "urn:uuid:" + (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())), lang = b.language || "en";
  const files: [string, Uint8Array][] = [["mimetype", enc.encode("application/epub+zip")], ["META-INF/container.xml", enc.encode(`<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`)]];
  const manifest: string[] = [], spine: string[] = [], nav: string[] = [], seen = new Map<string, string>();
  let n = 0;
  const addImg = (img: { type: string; data: Uint8Array }) => { const key = img.data.length + ":" + crc32(img.data); if (seen.has(key)) return seen.get(key)!; const name = `images/i${++n}.${extOf(img.type)}`; files.push(["OEBPS/" + name, img.data]); manifest.push(`<item id="img${n}" href="${name}" media-type="${img.type}"/>`); seen.set(key, name); return name; };
  let coverName = "";
  if (b.cover) { coverName = addImg(b.cover); manifest[manifest.length - 1] = manifest[manifest.length - 1].replace("/>", ' properties="cover-image"/>'); }
  const ser = new XMLSerializer();
  const chs = allChapters(b);
  for (let i = 0; i < chs.length; i++) {
    const c = chs[i], d = parse(c.html); markChapter(d, i, b);
    d.querySelectorAll("mark").forEach((m) => { m.setAttribute("style", `background:${m.getAttribute("data-c")}`); m.removeAttribute("data-c"); m.removeAttribute("data-n"); });
    await gather(b, d, c.path || "", (img, el) => el.setAttribute("src", addImg(img)));
    d.querySelectorAll("a[href]").forEach((a) => { if (!/^(https?:|mailto:)/.test(a.getAttribute("href") || "")) a.removeAttribute("href"); });
    const inner = [...d.body.childNodes].map((x) => ser.serializeToString(x).replace(/ xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g, "")).join("");
    const title = c.title || d.querySelector("h1,h2,h3")?.textContent?.trim() || `Part ${i + 1}`;
    files.push([`OEBPS/c${i + 1}.xhtml`, enc.encode(`<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${xmlEsc(lang)}" xml:lang="${xmlEsc(lang)}"><head><meta charset="utf-8"/><title>${xmlEsc(title)}</title><link rel="stylesheet" href="book.css"/></head><body>${inner}</body></html>`)]);
    manifest.push(`<item id="c${i + 1}" href="c${i + 1}.xhtml" media-type="application/xhtml+xml"/>`);
    spine.push(`<itemref idref="c${i + 1}"/>`);
    nav.push(`<li><a href="c${i + 1}.xhtml">${xmlEsc(title)}</a></li>`);
  }
  files.push(["OEBPS/book.css", enc.encode("body{font-family:serif;line-height:1.5}img{max-width:100%}h1,h2,h3{text-align:center;page-break-before:always}p{margin:0;text-indent:1.3em}h1+p,h2+p,h3+p,hr+p{text-indent:0}.center{text-align:center;text-indent:0}blockquote{margin:1em 1.5em}")]);
  files.push(["OEBPS/nav.xhtml", enc.encode(`<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><meta charset="utf-8"/><title>Contents</title></head><body><nav epub:type="toc" id="toc"><h1>Contents</h1><ol>${nav.join("")}</ol></nav></body></html>`)]);
  const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
  files.push(["OEBPS/content.opf", enc.encode(`<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">${id}</dc:identifier><dc:title>${xmlEsc(b.title)}</dc:title>${b.authors.map((a) => `<dc:creator>${xmlEsc(a)}</dc:creator>`).join("")}<dc:language>${xmlEsc(lang)}</dc:language>${b.description ? `<dc:description>${xmlEsc(b.description)}</dc:description>` : ""}<meta property="dcterms:modified">${now}</meta>${coverName ? '<meta name="cover" content="img1"/>' : ""}</metadata>
<manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="css" href="book.css" media-type="text/css"/>${manifest.join("")}</manifest><spine>${spine.join("")}</spine></package>`)]);
  return zip(files);
}

/* ---------- PDF ---------- */
// Literata (SIL Open Font License, already part of the app), split by script like the web fonts:
// each piece is loaded only when the book uses its letters.
const FONT_URLS = import.meta.glob("/node_modules/@fontsource/literata/files/literata-*-{400,700}-{normal,italic}.woff", { query: "?url", import: "default", eager: true }) as Record<string, string>;
const SUBSETS = ["latin", "latin-ext", "cyrillic", "cyrillic-ext", "greek", "greek-ext", "vietnamese"];
type Style = "r" | "i" | "b" | "bi";
const STYLE_FILE: Record<Style, string> = { r: "400-normal", i: "400-italic", b: "700-normal", bi: "700-italic" };
interface Run { text: string; style: Style; size: number; hl?: { color: string; note?: string; id: number } }
interface Block { kind: "p" | "h1" | "h2" | "h3" | "quote" | "center" | "hr" | "img" | "break"; runs: Run[]; img?: { type: string; data: Uint8Array }; ch?: number }

let markSeq = 0;
export async function toPdf(b: ExportBook): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(b.title); pdf.setAuthor(b.authors.join(", ")); pdf.setCreator("FluidLibrary"); if (b.language) pdf.setLanguage(b.language);
  // 1. the book as blocks of styled text
  const blocks: Block[] = [];
  const chs = allChapters(b);
  for (let i = 0; i < chs.length; i++) {
    const c = chs[i], d = parse(c.html), imgs = new Map<Element, { type: string; data: Uint8Array }>(); markChapter(d, i, b);
    await gather(b, d, c.path || "", (img, el) => imgs.set(el, img));
    blocks.push({ kind: "break", runs: [], ch: i });
    const walkBlock = (el: Element, kind: Block["kind"]) => {
      let runs: Run[] = [];
      const flush = () => { if (runs.some((r) => r.text.trim())) blocks.push({ kind, runs }); runs = []; };
      const size = kind === "h1" ? 20 : kind === "h2" ? 16 : kind === "h3" ? 13 : 11;
      const inl = (n: Node, st: Style, hl?: Run["hl"]) => {
        if (n.nodeType === 3) { const t = (n.nodeValue || "").replace(/\s+/g, " "); if (t) runs.push({ text: t, style: st, size, hl }); return; }
        if (n.nodeType !== 1) return;
        const e = n as Element, tag = e.tagName;
        if (tag === "IMG") { flush(); const im = imgs.get(e); if (im) blocks.push({ kind: "img", runs: [], img: im }); return; }
        if (tag === "BR") { flush(); return; }
        if (/^(P|DIV|H[1-6]|LI|BLOCKQUOTE|SECTION|ARTICLE|FIGURE|TABLE|TR|UL|OL|HR|PRE|DL|DT|DD)$/.test(tag)) { flush(); block(e); return; }
        const bold = /^(B|STRONG)$/.test(tag) || /^(TH)$/.test(tag), ital = /^(I|EM|CITE)$/.test(tag);
        const ns: Style = bold && ital ? "bi" : bold ? (st === "i" || st === "bi" ? "bi" : "b") : ital ? (st === "b" || st === "bi" ? "bi" : "i") : st;
        const nh = tag === "MARK" ? { color: e.getAttribute("data-c") || HLC.y, note: e.getAttribute("data-n") || undefined, id: ++markSeq } : hl;
        e.childNodes.forEach((x) => inl(x, ns, nh));
      };
      el.childNodes.forEach((x) => inl(x, kind.startsWith("h") ? "b" : "r"));
      flush();
    };
    const block = (e: Element) => {
      const tag = e.tagName;
      if (tag === "HR") { blocks.push({ kind: "hr", runs: [] }); return; }
      const kind: Block["kind"] = tag === "H1" ? "h1" : tag === "H2" ? "h2" : /^H[3-6]$/.test(tag) ? "h3" : tag === "BLOCKQUOTE" ? "quote" : e.classList.contains("center") ? "center" : "p";
      if (/^(DIV|SECTION|ARTICLE|UL|OL|TABLE|TR|DL|FIGURE)$/.test(tag) && [...e.children].some((x) => /^(P|DIV|H[1-6]|LI|BLOCKQUOTE|TR|TD|UL|OL|IMG|FIGURE|SECTION)$/.test(x.tagName))) { e.childNodes.forEach((x) => (x.nodeType === 1 ? block(x as Element) : x.nodeValue?.trim() && blocks.push({ kind: "p", runs: [{ text: x.nodeValue.trim(), style: "r", size: 11 }] }))); return; }
      if (tag === "LI") { const r = { text: "•  ", style: "r" as Style, size: 11 }; const before = blocks.length; walkBlock(e, "p"); if (blocks[before]) blocks[before].runs.unshift(r); return; }
      walkBlock(e, kind);
    };
    block(d.body);
  }
  // 2. fonts for the letters the book uses
  const used = new Set<number>(); blocks.forEach((bl) => bl.runs.forEach((r) => { for (const ch of r.text) used.add(ch.codePointAt(0)!); }));
  for (const ch of b.title + b.authors.join(", ") + "0123456789*") used.add(ch.codePointAt(0)!);
  const fonts: Record<string, PDFFont> = {}, sets: Record<string, Set<number>> = {};
  const fontFor = async (sub: string, st: Style) => {
    const k = sub + ":" + st; if (fonts[k]) return fonts[k];
    const url = FONT_URLS[`/node_modules/@fontsource/literata/files/literata-${sub}-${STYLE_FILE[st]}.woff`]; if (!url) return null;
    const f = await pdf.embedFont(new Uint8Array(await (await fetch(url)).arrayBuffer()), { subset: true });
    fonts[k] = f; sets[k] = new Set(f.getCharacterSet()); return f;
  };
  // which subset has a letter (checked against each subset's regular face)
  for (const sub of SUBSETS) await fontFor(sub, "r");
  const subOf = new Map<number, string>();
  for (const cp of used) { const s = SUBSETS.find((x) => sets[x + ":r"].has(cp)); subOf.set(cp, s || ""); }
  // 3. lay it out: A5 pages, Literata 11 pt, the way a printed book is set
  const W = 419.5, H = 595.3, M = { t: 56, b: 60, l: 50, r: 50 }, TW = W - M.l - M.r;
  let page: PDFPage = pdf.addPage([W, H]), y = H - M.t, pageNo = 1;
  const footer = (p: PDFPage, n: number) => { const f = fonts["latin:r"]; const s = String(n); p.drawText(s, { x: W / 2 - f.widthOfTextAtSize(s, 9) / 2, y: 32, size: 9, font: f, color: rgb(.45, .45, .45) }); };
  const newPage = () => { footer(page, pageNo); page = pdf.addPage([W, H]); pageNo++; y = H - M.t; };
  // title page
  { const f = await fontFor("latin", "b"); const t = b.title; let ty = H * .62; const words = t.split(/\s+/); let line = "";
    const lines: string[] = []; for (const w of words) { const tryL = line ? line + " " + w : w; if (f!.widthOfTextAtSize(tryL, 24) > TW && line) { lines.push(line); line = w; } else line = tryL; } if (line) lines.push(line);
    for (const l of lines) { const clean = [...l].filter((ch) => subOf.get(ch.codePointAt(0)!) === "latin" || ch === " ").join(""); page.drawText(clean, { x: W / 2 - f!.widthOfTextAtSize(clean, 24) / 2, y: ty, size: 24, font: f! }); ty -= 30; }
    if (b.authors.length) { const a = b.authors.join(", "), fr = fonts["latin:r"], clean = [...a].filter((ch) => subOf.get(ch.codePointAt(0)!) === "latin" || ch === " ").join(""); page.drawText(clean, { x: W / 2 - fr.widthOfTextAtSize(clean, 13) / 2, y: ty - 14, size: 13, font: fr, color: rgb(.3, .3, .3) }); }
    newPage(); }
  // a word as pieces in the fonts that have its letters
  type Piece = { text: string; font: PDFFont; size: number; w: number; hl?: Run["hl"] };
  const pieces = async (text: string, st: Style, size: number): Promise<Piece[]> => {
    const out: Piece[] = []; let cur = "", curSub = "";
    const push = async () => { if (!cur) return; const f = (await fontFor(curSub || "latin", st)) || fonts["latin:r"]; const safe = [...cur].filter((ch) => (sets[(curSub || "latin") + ":" + st] || sets[(curSub || "latin") + ":r"]).has(ch.codePointAt(0)!)).join("") || ""; if (safe) out.push({ text: safe, font: f, size, w: f.widthOfTextAtSize(safe, size) }); cur = ""; };
    for (const ch of text) { const s = subOf.get(ch.codePointAt(0)!) || (ch === " " ? curSub : ""); if (s !== curSub && cur) await push(); curSub = s || curSub; if (s || ch === " ") cur += ch; }
    await push(); return out;
  };
  const noted = new Set<number>(), chapterPage: Record<number, PDFPage> = {};
  for (const bl of blocks) {
    if (bl.kind === "break") { if (y < H - M.t - 1) newPage(); if (bl.ch != null) chapterPage[bl.ch] = page; continue; }
    if (bl.kind === "hr") { y -= 14; if (y < M.b) newPage(); const f = fonts["latin:r"]; page.drawText("*   *   *", { x: W / 2 - f.widthOfTextAtSize("*   *   *", 11) / 2, y, size: 11, font: f, color: rgb(.4, .4, .4) }); y -= 14; continue; }
    if (bl.kind === "img" && bl.img) {
      try {
        const im = bl.img.type === "image/png" ? await pdf.embedPng(bl.img.data) : bl.img.type === "image/jpeg" ? await pdf.embedJpg(bl.img.data) : null;
        if (im) { let w = Math.min(TW, im.width), h = im.height * (w / im.width); const maxH = H - M.t - M.b; if (h > maxH) { w *= maxH / h; h = maxH; } if (y - h < M.b) newPage(); page.drawImage(im, { x: M.l + (TW - w) / 2, y: y - h, width: w, height: h }); y -= h + 10; }
      } catch { /* a picture PDF can't hold is left out */ }
      continue;
    }
    const size = bl.runs[0]?.size || 11, lh = size * 1.45, indent = bl.kind === "p" && blocks[blocks.indexOf(bl) - 1]?.kind === "p" ? 14 : 0;
    const left = M.l + (bl.kind === "quote" ? 18 : 0), width = TW - (bl.kind === "quote" ? 36 : 0);
    if (bl.kind.startsWith("h")) y -= size * .9;
    // words with their pieces, then lines
    const words: { ps: Piece[]; w: number; space: number }[] = [];
    for (const r of bl.runs) for (const tok of r.text.split(/(\s+)/)) {
      if (!tok) continue;
      if (/^\s+$/.test(tok)) { if (words.length) words[words.length - 1].space = (fonts["latin:r"].widthOfTextAtSize(" ", r.size)); continue; }
      const ps = await pieces(tok, r.style, r.size); if (!ps.length) continue;
      if (r.hl) ps.forEach((q) => { q.hl = r.hl; });
      const last = words[words.length - 1];
      if (last && !last.space) { last.ps.push(...ps); last.w += ps.reduce((n, p) => n + p.w, 0); } else words.push({ ps, w: ps.reduce((n, p) => n + p.w, 0), space: 0 });
    }
    let i = 0, first = true;
    while (i < words.length) {
      const avail = width - (first ? indent : 0); let j = i, lw = 0;
      while (j < words.length && (lw + words[j].w <= avail || j === i)) { lw += words[j].w + (j + 1 < words.length ? words[j].space : 0); j++; }
      if (y - lh < M.b) newPage();
      y -= lh;
      const line = words.slice(i, j), last = j >= words.length;
      const natural = line.reduce((n, w) => n + w.w, 0), gaps = line.length - 1;
      const justify = (bl.kind === "p" || bl.kind === "quote") && !last && gaps > 0;
      const gap = justify ? (avail - natural) / gaps : (line[0]?.space || size * .25);
      let x = bl.kind === "center" || bl.kind.startsWith("h") ? M.l + (TW - (natural + gaps * gap)) / 2 : left + (first ? indent : 0);
      for (const w of line) {
        for (const p of w.ps) {
          if (p.hl) {
            const c = p.hl.color.replace("#", ""), col = rgb(parseInt(c.slice(0, 2), 16) / 255, parseInt(c.slice(2, 4), 16) / 255, parseInt(c.slice(4, 6), 16) / 255);
            page.drawRectangle({ x: x - 1, y: y - p.size * .28, width: p.w + 2 + (w.ps[w.ps.length - 1] === p && w !== line[line.length - 1] ? gap : 0), height: p.size * 1.25, color: col, opacity: .45 });
            if (p.hl.note && !noted.has(p.hl.id)) { noted.add(p.hl.id); comment(page, x, y + p.size, p.hl.note); }
          }
          page.drawText(p.text, { x, y, size: p.size, font: p.font }); x += p.w;
        }
        x += gap;
      }
      i = j; first = false;
    }
    y -= bl.kind.startsWith("h") ? size * .6 : bl.kind === "p" ? 0 : 6;
  }
  footer(page, pageNo);
  // the bookmarks list: the chapters, then the reader's saved places
  const outline: [string, PDFPage][] = [];
  chs.forEach((c, i) => { const t = c.title || ""; if (t && chapterPage[i]) outline.push([t, chapterPage[i]]); });
  (b.bookmarks || []).forEach((m) => { if (chapterPage[m.ch]) outline.push(["★ " + m.label + (m.note ? " · " + m.note : ""), chapterPage[m.ch]]); });
  addOutline(pdf, outline);
  return pdf.save();
}
// A sticky-note comment: shown by every PDF app as a note icon you can open.
function comment(page: PDFPage, x: number, y: number, text: string) {
  const ctx = page.doc.context;
  const a = ctx.obj({ Type: "Annot", Subtype: "Text", Rect: [x, y, x + 16, y + 16], Contents: PDFHexString.fromText(text), Name: "Comment", C: [1, .85, .3], F: 4, T: PDFHexString.fromText("FluidLibrary") });
  page.node.addAnnot(ctx.register(a));
}
// The PDF's bookmarks list (its outline), flat.
function addOutline(pdf: PDFDocument, items: [string, PDFPage][]) {
  if (!items.length) return;
  const ctx = pdf.context, root = ctx.nextRef(), refs = items.map(() => ctx.nextRef());
  items.forEach(([title, pg], i) => {
    const o: Record<string, unknown> = { Title: PDFHexString.fromText(title), Parent: root, Dest: [pg.ref, PDFName.of("XYZ"), PDFNull, PDFNull, PDFNull] };
    if (i > 0) o.Prev = refs[i - 1];
    if (i < items.length - 1) o.Next = refs[i + 1];
    ctx.assign(refs[i], ctx.obj(o as any));
  });
  ctx.assign(root, ctx.obj({ Type: "Outlines", First: refs[0], Last: refs[refs.length - 1], Count: items.length }));
  pdf.catalog.set(PDFName.of("Outlines"), root);
  pdf.catalog.set(PDFName.of("PageMode"), PDFName.of("UseOutlines"));
}

/**
 * The reader's own PDF with what they added: drawings on the pages (as part of each page, so every
 * PDF app shows them), highlights and notes as comments on their page, the saved places as the PDF's
 * bookmarks list, and the edited title and author in the file's details.
 */
export async function annotatePdf(bytes: Uint8Array, o: { title?: string; authors?: string[]; ink?: Record<number, { color: string; w: number; tool?: string; pts: number[][] }[]>; comments?: { page: number; text: string }[]; bookmarks?: { page: number; label: string }[] }): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
  const pages = pdf.getPages();
  if (o.title) pdf.setTitle(o.title);
  if (o.authors && o.authors.length) pdf.setAuthor(o.authors.join(", "));
  for (const [k, strokes] of Object.entries(o.ink || {})) {
    const pg = pages[+k]; if (!pg) continue;
    const { width, height } = pg.getSize(), s = width / 1000; // drawings are kept 1000 units across the page
    for (const st of strokes) {
      if (!st.pts.length) continue;
      const d = "M" + st.pts.map((p) => `${(p[0] * s).toFixed(2)} ${(p[1] * s).toFixed(2)}`).join(" L");
      const c = (st.color || "#c0392b").replace("#", "");
      pg.drawSvgPath(d, { x: 0, y: height, borderColor: rgb(parseInt(c.slice(0, 2), 16) / 255, parseInt(c.slice(2, 4), 16) / 255, parseInt(c.slice(4, 6), 16) / 255), borderWidth: (st.w || 3) * s, borderOpacity: st.tool === "marker" ? .38 : 1, borderLineCap: 1 as any });
    }
  }
  const byPage = new Map<number, string[]>();
  (o.comments || []).forEach((c) => { const l = byPage.get(c.page) || []; l.push(c.text); byPage.set(c.page, l); });
  for (const [n, texts] of byPage) { const pg = pages[n]; if (!pg) continue; const { width, height } = pg.getSize(); texts.forEach((t, i) => comment(pg, width - 30, height - 40 - i * 22, t)); }
  addOutline(pdf, (o.bookmarks || []).filter((m) => pages[m.page]).map((m) => [m.label, pages[m.page]]));
  return pdf.save();
}

export type ExportFormat = "EPUB" | "PDF" | "TXT" | "HTML";
export async function convert(b: ExportBook, f: ExportFormat): Promise<Uint8Array> {
  if (f === "EPUB") return toEpub(b);
  if (f === "PDF") return toPdf(b);
  if (f === "HTML") return toHtml(b);
  return toText(b);
}
