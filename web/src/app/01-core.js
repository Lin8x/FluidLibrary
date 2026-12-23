/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = 'fl2-';
// Reading defaults ('r') are also kept in the library data itself (a 'setting' entry), so they
// sync and survive a reinstall; the core copy wins when both exist.
const CORE_KEYS = new Set(['r']);
let coreSet = null;
const coreSettings = () => coreSet || (coreSet = (() => { try { return API.call('settings') || {}; } catch { return {}; } })());
const store = {
  get(k, d) {
    if (CORE_KEYS.has(k)) { const c = coreSettings()[k]; if (c != null) return c; }
    try { const v = localStorage.getItem(KEY + k); return v ? JSON.parse(v) : d; } catch { return d; }
  },
  set(k, v) {
    try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch {}
    if (CORE_KEYS.has(k) && JSON.stringify(coreSettings()[k]) !== JSON.stringify(v)) { try { API.call('put', {kind: 'setting', id: k, patch: {value: v}}); coreSet[k] = clone(v); } catch {} }
  },
  clear() { try { Object.keys(localStorage).filter(k => k.startsWith(KEY)).forEach(k => localStorage.removeItem(k)); } catch {} },
};
const sysReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hash = n => { const x = Math.sin(n * 99.13 + 7.7) * 10000; return x - Math.floor(x); };
function hsl2hex(h, s, l) { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0'); return '#' + f(0) + f(8) + f(4); }
const uid = () => Math.random().toString(36).slice(2, 9);
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.round(m)} min`;
const app = () => $('#app');

const P = {
  stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
  swap:'<path d="M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7"/>', unlink:'<path d="M9 15l-2 2a3 3 0 0 1-4-4l3-3M15 9l2-2a3 3 0 0 1 4 4l-3 3M4 4l16 16"/>',
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  lib:'<path d="M4 4h4v16H4zM10 4h4v16h-4zM15.5 5.5l3-.8 3.2 14-3 .8z"/>',
  book:'<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0 0 4h13v-2"/>',
  bm:'<path d="M6 3h12v18l-6-4-6 4z"/>', stats:'<path d="M5 20v-9M11 20V5M17 20v-6M3 20h18"/>',
  study:'<path d="M3 8l9-4 9 4-9 4zM7 10v5c0 1.5 2.5 3 5 3s5-1.5 5-3v-5"/>',
  gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', plus:'<path d="M12 5v14M5 12h14"/>',
  filter:'<path d="M4 5h16l-6 8v6l-4-2v-4z"/>', sort:'<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>',
  grid:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  list:'<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  shelf:'<path d="M3 20h18M5 20V7h3v13M10 20V5h3v15M15.6 20l-1.4-12 3-.4 1.4 12"/>',
  chevl:'<path d="M15 18l-6-6 6-6"/>', chevr:'<path d="M9 6l6 6-6 6"/>', chevd:'<path d="M6 9l6 6 6-6"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>', more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  share:'<path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7"/>', play:'<path d="M7 4l13 8-13 8z"/>', pause:'<path d="M8 4v16M16 4v16"/>',
  head:'<path d="M4 16v-4a8 8 0 0 1 16 0v4M4 15h3v6H4zM17 15h3v6h-3z"/>',
  aa:'<path d="M3 18l5-12 5 12M5 14h6M15 18v-5a2.5 2.5 0 0 1 5 0v5M20 15.5h-3a1.6 1.6 0 0 0 0 3.2h3"/>',
  layers:'<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>', pen:'<path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/>',
  hl:'<path d="M9 15l-4 4h5l2-2M8 12l4 4 8-8-4-4z"/>', eraser:'<path d="M8 20h12M5 15l9-9 5 5-9 9H7z"/>',
  undo:'<path d="M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3"/>', redo:'<path d="M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3"/>', check:'<path d="M5 12l5 5 9-10"/>',
  star:'<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.7l6.2-.9z"/>',
  bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', notes:'<path d="M5 3h14v18H5zM9 8h6M9 12h6M9 16h4"/>',
  toc:'<path d="M4 6h16M4 12h10M4 18h13"/>', lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  cloud:'<path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9.5a4.3 4.3 0 0 1 0 8.5z"/>', phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18h2"/>',
  dl:'<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>', trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-3.5 3.5-5 7-5s6.2 1.5 7 5M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.5 2.2 4 5"/>',
  spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>', folder:'<path d="M3 6h6l2 2h10v11H3z"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  key:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  map:'<path d="M9 4l6 2 6-2v16l-6 2-6-2-6 2V6zM9 4v16M15 6v16"/>', moon:'<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  expand:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', sound:'<path d="M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  translate:'<path d="M4 5h8M8 3v2M5 11c2 0 5-2 6-6M6 7c1 2 3 4 6 4M13 21l4-10 4 10M14.5 18h5"/>',
  cal:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  flame:'<path d="M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 1-3 1-6 1-9z"/>',
  sliders:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  palette:'<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  quote:'<path d="M5 17h4l2-4V7H5v6h3zM13 17h4l2-4V7h-6v6h3z"/>', eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  wand:'<path d="M5 19L17 7M15 5l1-2 1 2 2 1-2 1-1 2-1-2-2-1zM6 4v3M4.5 5.5h3M19 15v3M17.5 16.5h3"/>', archive:'<path d="M3 5h18v4H3zM5 9v10h14V9M10 13h4"/>',
  hand:'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 10V4a1.5 1.5 0 0 1 3 0v7M14 10V5.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6 7-2.5 0-4-1-5.5-3L3 14.5a1.5 1.5 0 0 1 2.3-2L8 15"/>',
  scroll:'<path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4"/>', kid:'<circle cx="12" cy="7" r="3"/><path d="M8 21v-5l-3-3M16 21v-5l3-3M8 13h8"/>',
  ink:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
};
const ico = (n, s = 20) => `<svg class="i" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${P[n] || ''}</svg>`;
const logo = (s = 32) => `<img class="applogo" src="${API.appicon.src(S.icon, s * devicePixelRatio)}" width="${s}" height="${s}" alt="">`;
// A 3D picture for an empty screen (public/icons/art)
const art = (n, s = 132) => `<img class="art" src="./icons/art/${n}.svg" width="${s}" height="${s}" alt="">`;

/* ---------- library data (from the core) ---------- */
// Books come from the core as entities; the UI works with this simpler shape.
let books = [];
const SPINE_FONTS = ['Playfair Display', 'Libre Baskerville', 'Cinzel', 'Oswald', 'Bebas Neue', 'Literata'];
const hashStr = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const fmtSize = n => !n ? '' : n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
function mapBook(e) {
  const authors = Array.isArray(e.authors) ? e.authors : [];
  const status = e.status || 'unread';
  const prog = status === 'finished' ? 1 : Math.min(.999, e.progress || 0);
  const sid = hashStr(e.id);
  return {
    id: e.id, t: e.title || 'Untitled', a: authors.join(', ') || 'Unknown author', authors,
    c: Array.isArray(e.colors) && e.colors.length === 3 ? e.colors : API.colorsFor(e.title || e.id),
    img: e.cover || null, pages: e.pages || Math.max(1, Math.round((e.words || 0) / 275)), prog,
    genre: e.genre || 'Uncategorized', series: e.series ? [e.series, e.series_index || 1] : null,
    rating: e.rating || 0, fmt: e.format || 'EPUB', drm: false, pub: e.publisher || '', year: e.year || '',
    moods: (e.tags || []).filter(t => ['cozy','short','twisty','epic','adventure'].includes(t)), sf: SPINE_FONTS[sid % SPINE_FONTS.length],
    blurb: e.description || '', audio: false, lang: e.language || '', size: fmtSize(e.size), isbn: e.isbn || '',
    added: new Date(e.added || Date.now()), last: e.last ? new Date(e.last) : null, tags: e.tags || [], path: e.name || '',
    words: e.words || 0, src: e.src || 'From the book file', status, wish: status === 'wish', fav: !!e.fav,
    finished: e.finished ? new Date(e.finished) : null, locator: e.locator || null, hash: e.hash, chapters: e.chapters || [],
    toc: e.toc || [], rtl: !!e.rtl, fixed: !!e.fixed, hasTextLayer: e.has_text !== false, shelves: e.shelves || [], rset: e.rset || null, view: e.view || null, tr: e.tr || null, incomplete: !!e.incomplete,
    scan: e.format === 'PDF' && e.has_text === false, isNew: !!e.added && Date.now() - e.added < 86400000 * 2 && !e.last,
  };
}
function loadBooks() { books = API.call('list', {kind: 'book'}).map(mapBook); }
const byId = id => books.find(b => b.id == id);
const allBooks = () => books;
// Not in this version: wishlist prices, friends, dictionaries. Kept empty so views stay simple.
const wishlist = [];
const friends = [];
const dict = {};
