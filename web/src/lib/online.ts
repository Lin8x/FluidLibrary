// Find online for free: free book sites and the reader's own sources (OPDS catalogs, websites with
// book or PDF files on their pages, search addresses). The core reads catalogs and pages
// (online_feed, online_page); this file fetches them.
//
// The apps fetch through their native side (no CORS limits, and http:// works for a Calibre server
// at home). Browsers try the site directly, and when the site doesn't allow that, go through the
// FluidLibrary server the web app came from (/v1/fetch), which never reaches its own network.

import { isTauri, invoke } from "./platform";
import { call } from "./core";

export type Kind = "opds" | "site" | "search" | "ia";
export interface Source {
  id: string;
  n: string;
  kind: Kind;
  /** OPDS root or start page; for "search", the search address with {query} */
  url: string;
  /** Search address with {query} (OPDS sources find their own from the catalog when this is empty) */
  search?: string;
  /** Where free picks for Home come from */
  picks?: string;
  d: string;
  fmts?: string;
  lang?: string;
  /** Your own sources */
  mine?: boolean;
  /** Only links containing this (websites) */
  filter?: string;
  /** Look one page deeper behind Download buttons (websites) */
  deep?: boolean;
  /** The sign-in's user name; the password is kept in the sealed library */
  user?: string;
}

export interface FileLink { href: string; format: string; mime?: string; label?: string; size?: number }
export interface Entry {
  id: string; title: string; authors: string[]; summary?: string; cover?: string; language?: string; year?: string;
  subjects: string[]; files: FileLink[]; href?: string; restricted: boolean;
  /** Filled in here: which source it came from */
  src?: string;
}
export interface Feed { title: string; entries: Entry[]; sections: { title: string; href: string }[]; next?: string; search?: string; search_description?: string }
export interface Page { title: string; files: FileLink[]; pages: FileLink[] }

const GUT = "https://www.gutenberg.org/ebooks/search.opds/";
/** Free, legal book sites built in. Searching and recommending are switched per source in Settings. */
export const BUILTIN: Source[] = [
  { id: "gutenberg", n: "Project Gutenberg", kind: "opds", url: GUT, search: GUT + "?query={query}", picks: GUT + "?sort_order=downloads", d: "75,000+ public-domain books", fmts: "EPUB, Kindle, TXT" },
  { id: "standard-ebooks", n: "Standard Ebooks", kind: "opds", url: "https://standardebooks.org/feeds/atom/new-releases", picks: "https://standardebooks.org/feeds/atom/new-releases", d: "Public-domain classics, carefully formatted. New releases; Patrons Circle members can sign in for the whole catalog", fmts: "EPUB, AZW3, KEPUB" },
  { id: "internet-archive", n: "Internet Archive (free downloads)", kind: "ia", url: "https://archive.org", picks: "popular", d: "Only books anyone may download, not lending-library books", fmts: "PDF, EPUB, DJVU" },
  { id: "feedbooks", n: "Feedbooks", kind: "opds", url: "https://catalog.feedbooks.com/catalog/index.json", d: "A bookstore with a public-domain shelf. Only the free books are offered here", fmts: "EPUB" },
  { id: "unglue-it", n: "Unglue.it", kind: "opds", url: "https://unglue.it/api/opds/", d: "Books their authors made free (Creative Commons and more)", fmts: "EPUB, PDF" },
  { id: "wolne-lektury", n: "Wolne Lektury", kind: "opds", url: "https://wolnelektury.pl/opds/", d: "Polish school reading and classics", fmts: "EPUB, PDF, FB2", lang: "pl" },
  { id: "textos-info", n: "textos.info", kind: "opds", url: "https://www.textos.info/catalogo.atom", d: "Spanish public-domain literature", fmts: "EPUB, PDF", lang: "es" },
];
export const DEFAULT_ON: Record<string, { search: boolean; rec: boolean }> = {
  gutenberg: { search: true, rec: true },
  "standard-ebooks": { search: true, rec: true },
  "internet-archive": { search: true, rec: false },
  feedbooks: { search: false, rec: false },
  "unglue-it": { search: false, rec: false },
  "wolne-lektury": { search: false, rec: false },
  "textos-info": { search: false, rec: false },
};

// ---------- fetching ----------
const viaServer = new Set<string>();
const hostOf = (u: string) => { try { return new URL(u).host; } catch { return ""; } };
const basic = (user?: string, pass?: string) => (user ? "Basic " + btoa(unescape(encodeURIComponent(`${user}:${pass || ""}`))) : "");
export interface Auth { user?: string; pass?: string }

function checkUrl(url: string) {
  if (!/^https?:\/\/[^/\s]+/i.test(url)) throw new Error("That doesn't look like a web address. It should start with https://");
}
async function browserFetch(url: string, auth: string): Promise<Response> {
  const host = hostOf(url);
  // The web app's security policy only lets it reach https:// itself, so http:// always goes through the server.
  if (!viaServer.has(host) && url.startsWith("https:")) {
    try {
      const r = await fetch(url, { referrerPolicy: "no-referrer", credentials: "omit", headers: auth ? { authorization: auth } : {} });
      Object.defineProperty(r, "flUrl", { value: r.url || url });
      return r;
    } catch { viaServer.add(host); }
  }
  let r: Response;
  try { r = await fetch("/v1/fetch?url=" + encodeURIComponent(url), { headers: auth ? { "x-fl-auth": auth } : {} }); }
  catch { throw new Error("This site doesn't let browsers read it. Use the FluidLibrary app, or the web app from your FluidLibrary server."); }
  if (r.status === 404 || r.status === 405 || (r.headers.get("content-type") || "").startsWith("text/html") && !r.headers.get("x-fl-url")) throw new Error("This site doesn't let browsers read it. Use the FluidLibrary app, or the web app from your FluidLibrary server.");
  if (!r.ok && r.status !== 401 && r.status !== 403 && !r.headers.get("x-fl-url")) throw new Error((await r.text()).slice(0, 200) || `The server answered ${r.status}`);
  Object.defineProperty(r, "flUrl", { value: r.headers.get("x-fl-url") || url });
  return r;
}
function statusErr(status: number): Error {
  if (status === 401 || status === 403) return new Error("This source wants a sign-in. Check the user name and password in Settings › Online book sources.");
  if (status === 404) return new Error("Nothing at this address (404)");
  if (status === 429) return new Error("The site is busy (too many requests). Try again in a minute.");
  return new Error(`The site answered ${status}`);
}

/** A catalog or a page as text, with the address it ended up at. */
export async function getText(url: string, a: Auth = {}): Promise<{ url: string; type: string; body: string }> {
  checkUrl(url);
  const auth = basic(a.user, a.pass);
  if (isTauri) {
    const r = await invoke<{ status: number; url: string; type: string; body: string }>("web_get", { url, headers: auth ? { authorization: auth } : {} });
    if (r.status >= 400) throw statusErr(r.status);
    return r;
  }
  const r = await browserFetch(url, auth);
  if (!r.ok) throw statusErr(r.status);
  return { url: (r as any).flUrl, type: r.headers.get("content-type") || "", body: await r.text() };
}

const STEP = 4 * 1024 * 1024;
/** A book file, with progress (bytes so far, total or 0). */
export async function getFile(url: string, a: Auth = {}, onProgress?: (got: number, total: number) => void): Promise<Uint8Array> {
  checkUrl(url);
  const auth = basic(a.user, a.pass);
  const parts: Uint8Array[] = [];
  let got = 0;
  if (isTauri) {
    let total = Infinity;
    while (got < total) {
      const r = await invoke<{ status: number; total: number; data: string }>("web_get_range", { url, start: got, len: STEP, headers: auth ? { authorization: auth } : {} });
      if (r.status >= 400) throw statusErr(r.status);
      const bin = atob(r.data), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      parts.push(u); got += u.length; total = r.total > 0 ? r.total : got;
      onProgress?.(got, r.total);
      if (!u.length) break;
    }
  } else {
    const r = await browserFetch(url, auth);
    if (!r.ok || !r.body) throw statusErr(r.status);
    const total = +(r.headers.get("content-length") || 0), rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProgress?.(got, total); }
  }
  const out = new Uint8Array(got);
  let at = 0; for (const p of parts) { out.set(p, at); at += p.length; }
  // A web page instead of a book: the site wants a sign-in, a click, or the link went stale.
  const head = new TextDecoder().decode(out.slice(0, 200)).trimStart().toLowerCase();
  if (head.startsWith("<!doctype html") || head.startsWith("<html")) throw new Error("The site sent a web page instead of the book. Open it on the site to download it there.");
  return out;
}

// ---------- reading ----------
export async function feed(url: string, a: Auth = {}): Promise<Feed> {
  const r = await getText(url, a);
  const f = call<Feed>("online_feed", { body: r.body, url: r.url });
  f.entries = f.entries.filter((e) => e.files.length || e.href);
  return f;
}
export async function page(url: string, a: Auth = {}, filter = ""): Promise<Page> {
  const r = await getText(url, a);
  if (/^\s*[<{]/.test(r.body) && /<feed[\s>]|"publications"|"navigation"/.test(r.body.slice(0, 4000))) {
    // A catalog after all: show its books as files
    const f = call<Feed>("online_feed", { body: r.body, url: r.url });
    return { title: f.title, files: f.entries.flatMap((e) => e.files.map((x) => ({ ...x, label: e.title }))), pages: [] };
  }
  return call<Page>("online_page", { body: r.body, url: r.url, filter });
}
/** A page's files, and the files behind its Download buttons (one page deeper, at most 4 pages). */
export async function pageDeep(url: string, a: Auth = {}, filter = ""): Promise<Page> {
  const p = await page(url, a, filter);
  if (p.files.length >= 1 && !p.pages.length) return p;
  const seen = new Set(p.files.map((f) => f.href));
  for (const sub of p.pages.slice(0, 4)) {
    try {
      const q = await page(sub.href, a, filter);
      for (const f of q.files) if (!seen.has(f.href)) { seen.add(f.href); p.files.push({ ...f, label: f.label || sub.label }); }
    } catch { /* a page that won't load is skipped */ }
  }
  return p;
}

// OpenSearch descriptions name the search address in a <Url template="…">.
const searchCache = new Map<string, string>();
async function searchUrl(src: Source, a: Auth): Promise<string> {
  if (src.search) return src.search;
  if (searchCache.has(src.id)) return searchCache.get(src.id)!;
  const f = await feed(src.url, a);
  let t = f.search ? f.search.replace("{searchTerms}", "{query}") : "";
  if (!t && f.search_description) {
    const d = await getText(f.search_description, a);
    const m = /<Url[^>]*type="application\/atom\+xml[^"]*"[^>]*template="([^"]+)"/i.exec(d.body) || /<Url[^>]*template="([^"]+)"[^>]*type="application\/atom\+xml/i.exec(d.body);
    if (m) t = new URL(m[1].replace(/&amp;/g, "&"), d.url).href.replace(/%7BsearchTerms%7D|\{searchTerms\??\}/g, "{query}");
  }
  searchCache.set(src.id, t);
  return t;
}
const fill = (t: string, q: string) => t.replace(/\{(query|searchTerms|title)\}/g, encodeURIComponent(q)).replace(/\{(author|isbn)\}/g, "");

/** Search one source. Websites and search addresses give their book files as entries. */
export async function search(src: Source, q: string, a: Auth = {}): Promise<Entry[]> {
  const tag = (es: Entry[]) => es.map((e) => ({ ...e, src: src.id }));
  if (src.kind === "ia") return tag(await iaSearch(q));
  if (src.kind === "opds") {
    const t = await searchUrl(src, a);
    if (t) return tag((await feed(fill(t, q), a)).entries);
    // No search in this catalog (Standard Ebooks' new releases): look through it instead
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return tag((await feed(src.url, a)).entries.filter((e) => words.every((w) => (e.title + " " + e.authors.join(" ") + " " + e.subjects.join(" ")).toLowerCase().includes(w))));
  }
  const url = src.kind === "search" ? fill(src.url, q) : src.search ? fill(src.search, q) : "";
  if (!url) return [];
  const p = await (src.deep ? pageDeep(url, a, src.filter) : page(url, a, src.filter));
  return tag(pageEntries(p, url));
}
export function pageEntries(p: Page, url: string): Entry[] {
  const by = new Map<string, Entry>();
  for (const f of p.files) {
    const name = decodeURIComponent((f.href.split(/[?#]/)[0].split("/").pop() || "").replace(/\.[a-z0-9]+(\.[a-z0-9]+)?$/i, "")).replace(/[-_+.]+/g, " ").trim();
    const title = (f.label && f.label.length > 3 && !/^(epub|pdf|mobi|azw3|cbz|cbr|fb2|djvu|txt|download|get)$/i.test(f.label) ? f.label : name) || p.title || hostOf(url);
    const key = title.toLowerCase();
    const e = by.get(key) || { id: f.href, title, authors: [], subjects: [], files: [], restricted: false };
    e.files.push(f); by.set(key, e);
  }
  return [...by.values()];
}
/** Free picks for Home from one source. */
export async function picks(src: Source, a: Auth = {}): Promise<Entry[]> {
  if (src.kind === "ia") return (await iaSearch("", true)).map((e) => ({ ...e, src: src.id }));
  const url = src.picks || src.url;
  if (src.kind !== "opds") return [];
  let f = await feed(url, a);
  // A catalog root with only sections: take the first section that has books
  for (let i = 0; i < 2 && !f.entries.some((e) => e.files.length) && (f.sections[0] || f.entries[0]?.href); i++) f = await feed((f.sections[0] || { href: f.entries[0].href! }).href, a);
  return f.entries.map((e) => ({ ...e, src: src.id }));
}
/** An entry's files, opening its own catalog page when the list only linked to it (Gutenberg). */
export async function resolve(e: Entry, a: Auth = {}): Promise<Entry> {
  if (e.files.length || !e.href) return e;
  if (e.href.startsWith("ia:")) return { ...e, files: await iaFiles(e.href.slice(3)) };
  const f = await feed(e.href, a);
  const own = f.entries.find((x) => x.files.length);
  return own ? { ...e, ...own, title: own.title || e.title, src: e.src, cover: own.cover || e.cover, summary: own.summary || e.summary } : e;
}

// ---------- Internet Archive: only items marked free to download ----------
async function iaSearch(q: string, popular = false): Promise<Entry[]> {
  const query = `${q ? `(${q}) AND ` : ""}mediatype:texts AND format:(EPUB OR "Text PDF") AND NOT access-restricted-item:true AND NOT collection:inlibrary AND NOT collection:printdisabled`;
  const u = `https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=year&fl[]=language&fl[]=subject&fl[]=description&rows=30&output=json${popular ? "&sort[]=downloads+desc" : ""}`;
  const r = JSON.parse((await getText(u)).body);
  const arr = (x: any) => (Array.isArray(x) ? x : x ? [x] : []).map(String);
  return (r.response?.docs || []).map((d: any) => ({
    id: d.identifier, title: String(d.title || d.identifier), authors: arr(d.creator).slice(0, 3), year: d.year ? String(d.year) : "", language: arr(d.language)[0] || "",
    subjects: arr(d.subject).slice(0, 6), summary: String(arr(d.description)[0] || "").replace(/<[^>]+>/g, " ").slice(0, 600), files: [],
    href: "ia:" + d.identifier, cover: `https://archive.org/services/img/${encodeURIComponent(d.identifier)}`, restricted: false,
  }));
}
async function iaFiles(id: string): Promise<FileLink[]> {
  const m = JSON.parse((await getText(`https://archive.org/metadata/${encodeURIComponent(id)}`)).body);
  if (m.metadata?.["access-restricted-item"] === "true") return [];
  const want: Record<string, string> = { EPUB: "EPUB", "Text PDF": "PDF", PDF: "PDF", DjVu: "DJVU", "DjVuTXT": "TXT" };
  return (m.files || []).filter((f: any) => want[f.format] && !f.private).map((f: any) => ({
    href: `https://archive.org/download/${encodeURIComponent(id)}/${f.name.split("/").map(encodeURIComponent).join("/")}`,
    format: want[f.format], size: +f.size || 0, label: f.name,
  })).sort((a: FileLink, b: FileLink) => ["EPUB", "PDF", "DJVU", "TXT"].indexOf(a.format) - ["EPUB", "PDF", "DJVU", "TXT"].indexOf(b.format));
}
