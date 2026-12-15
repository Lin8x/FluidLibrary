/* ---------- book content: chapters, pictures, positions, reading time ---------- */
// Chapters come from the core as the book's own (X)HTML. They're cleaned here (only plain
// text markup, links, pictures and tables survive; scripts, styles and forms never do), and
// every word is wrapped so highlights, read-aloud, drawings and positions can point at it.

const TAGS = new Set('p div span h1 h2 h3 h4 h5 h6 em i b strong u s small big sup sub a img br hr blockquote q cite ul ol li dl dt dd table thead tbody tfoot tr th td caption figure figcaption pre code section article aside header footer main abbr mark del ins ruby rt rp center'.split(' '));
const BLOCKS = new Set('p div h1 h2 h3 h4 h5 h6 blockquote ul ol li dl dt dd table tr th td caption figure figcaption pre section article aside header footer main center br hr'.split(' '));
const DROP = new Set('script style noscript iframe object embed form input button select textarea template head title meta link audio video canvas math'.split(' '));

function joinPath(base, rel) {
  if (/^[a-z]+:/i.test(rel)) return rel;
  const dir = base.includes('/') ? base.slice(0, base.lastIndexOf('/')) : '';
  const parts = [];
  ((rel.startsWith('/') || !dir ? '' : dir + '/') + rel).split('#')[0].split('/').forEach(seg => {
    let s = seg; try { s = decodeURIComponent(seg); } catch {}
    if (!s || s === '.') return; if (s === '..') parts.pop(); else parts.push(s);
  });
  return parts.join('/');
}

function cleanInto(src, dst, path) {
  for (const n of [...src.childNodes]) {
    if (n.nodeType === 3) { dst.appendChild(document.createTextNode(n.nodeValue)); continue; }
    if (n.nodeType !== 1) continue;
    const tag = (n.localName || '').toLowerCase();
    if (DROP.has(tag)) continue;
    if (tag === 'svg') { const im = n.querySelector('image'); if (im) { const h = im.getAttribute('href') || im.getAttributeNS('http://www.w3.org/1999/xlink', 'href'); if (h) { const i = document.createElement('img'); i.dataset.src = joinPath(path, h); i.alt = ''; dst.appendChild(i); } } continue; }
    if (!TAGS.has(tag)) { cleanInto(n, dst, path); continue; }
    const el = document.createElement(tag === 'body' ? 'div' : tag);
    const id = n.getAttribute('id'); if (id) el.id = 'c-' + id;
    if (tag === 'a') {
      const h = n.getAttribute('href') || '';
      if (/^https:\/\//i.test(h)) { el.dataset.ext = h; el.setAttribute('role', 'link'); }
      else if (h && !/^[a-z]+:/i.test(h)) { el.dataset.href = h.startsWith('#') ? path + h : joinPath(path, h) + (h.includes('#') ? '#' + h.split('#')[1] : ''); }
    }
    if (tag === 'img') { const s = n.getAttribute('src'); if (!s) continue; el.dataset.src = joinPath(path, s); el.alt = n.getAttribute('alt') || ''; }
    if (tag === 'td' || tag === 'th') ['colspan', 'rowspan'].forEach(a => n.getAttribute(a) && el.setAttribute(a, n.getAttribute(a)));
    const cls = (n.getAttribute('class') || '').toLowerCase();
    if (cls === 'pdfpg' && n.getAttribute('data-pg')) { el.className = 'pdfpg'; el.dataset.pg = n.getAttribute('data-pg'); }
    if (['li', 'fnote', 'fnotes'].includes(cls)) el.classList.add(cls);
    if (/\b(center|centered|centre)\b/.test(cls) || (n.getAttribute('style') || '').includes('text-align: center')) el.classList.add('cc');
    cleanInto(n, el, path);
    dst.appendChild(el);
  }
}

// Wrap words (.w, numbered per chapter) and sentences (.s; a sentence split by markup keeps one number).
function wrapWords(root) {
  let wi = 0, si = 0, cur = -1, newSent = true;
  const seq = [];
  (function walk(n) { for (const c of [...n.childNodes]) { if (c.nodeType === 3) seq.push(c); else if (c.nodeType === 1) { const blk = BLOCKS.has(c.localName); if (blk) seq.push(null); walk(c); if (blk) seq.push(null); } } })(root);
  for (const t of seq) {
    if (t === null) { newSent = true; continue; }
    const s = t.nodeValue; if (!s.trim()) continue;
    const frag = document.createDocumentFragment(); let sp = null;
    for (const tok of s.split(/(\s+)/)) {
      if (!tok) continue;
      if (/^\s+$/.test(tok)) { (sp || frag).appendChild(document.createTextNode(tok)); continue; }
      if (newSent) { cur = si++; newSent = false; sp = null; }
      if (!sp) { sp = document.createElement('span'); sp.className = 's'; sp.dataset.s = cur; frag.appendChild(sp); }
      const w = document.createElement('span'); w.className = 'w'; w.dataset.i = wi++; w.textContent = tok; sp.appendChild(w);
      if (/[.!?…]["'”’)\]]*$/.test(tok) && !/^(Mr|Mrs|Ms|Dr|St|Jr|Sr|vs|etc|e\.g|i\.e)\.$/i.test(tok)) newSent = true;
    }
    t.replaceWith(frag);
  }
  return {words: wi, sents: si};
}

function bionicize(root) { $$('.w', root).forEach(w => { const t = w.textContent, k = Math.ceil(t.length / 2); w.innerHTML = `<b>${esc(t.slice(0, k))}</b>${esc(t.slice(k))}`; }); }

// Turn a chapter's raw HTML into reader HTML. Pictures load from inside the book.
function prepChapter(raw, path) {
  const xml = /^\s*<\?xml|xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/.test(raw.slice(0, 600));
  let doc = new DOMParser().parseFromString(raw, xml ? 'application/xhtml+xml' : 'text/html');
  if (xml && doc.querySelector('parsererror')) doc = new DOMParser().parseFromString(raw, 'text/html');
  const body = doc.body || doc.documentElement;
  const out = document.createElement('div');
  cleanInto(body, out, path);
  const counts = wrapWords(out);
  return {root: out, ...counts};
}

function resUrl(path) {
  if (!R.urls) R.urls = new Map();
  if (R.urls.has(path)) return R.urls.get(path);
  let u = '';
  try { u = URL.createObjectURL(new Blob([R.file.resource(path)], {type: R.file.resourceType(path)})); } catch {}
  R.urls.set(path, u); return u;
}

// A BCP 47 language tag for the open book (hyphenation needs one); English when the book doesn't say.
const LANG_NAMES = {english: 'en', french: 'fr', german: 'de', spanish: 'es', italian: 'it', portuguese: 'pt', dutch: 'nl', swedish: 'sv', danish: 'da', norwegian: 'nb', finnish: 'fi', polish: 'pl', russian: 'ru', czech: 'cs', turkish: 'tr', greek: 'el'};
function bookLang() {
  const l = String((R.b && R.b.lang) || '').trim().toLowerCase();
  if (/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(l)) return l;
  return LANG_NAMES[l] || 'en';
}

/* loading a book */
async function loadContent(b) {
  R.info = null; R.file = null; R.pdf = null;
  if (b.fmt === 'PDF') {
    R.pdf = await API.openPdf(b.hash, async () => { const x = await API.storage.loadBook(b.hash); if (!x) throw new Error("This book's file isn't on this device. Import it again to read it here."); return x; });
    R.npages = R.pdf.numPages; R.nch = Math.ceil(R.npages / 10);
    R.info = {toc: [], chapters: Array.from({length: R.nch}, (_, i) => ({words: 0, path: 'p' + i}))};
    try { const ol = await R.pdf.getOutline(); if (ol) { for (const o of ol.slice(0, 200)) { let pg = 0; try { const dest = typeof o.dest === 'string' ? await R.pdf.getDestination(o.dest) : o.dest; if (dest) pg = await R.pdf.getPageIndex(dest[0]); } catch {} R.info.toc.push({title: o.title, page: pg, chapter: Math.floor(pg / 10), depth: 0}); } } } catch {}
    return;
  }
  R.file = await API.bookFile(b.hash, b.path || 'book.' + b.fmt.toLowerCase());
  R.info = JSON.parse(R.file.info());
  R.nch = R.info.chapters.length; R.npages = R.nch;
}

// Load chapter `i` into R.html (cleaned, words wrapped). PDFs in text view read ten pages at a time.
async function loadChapter(i) {
  R.ch = Math.max(0, Math.min(R.nch - 1, i));
  if (R.pdf) {
    const from = R.ch * 10 + 1, to = Math.min(R.npages, from + 9);
    const blocks = await API.reflow(R.pdf, from, to);
    // Chapters from the PDF's own outline start on a new page, with their title as the heading.
    const starts = new Map((R.info.toc || []).filter(x => x.page + 1 >= from && x.page + 1 <= to).map(x => [x.page + 1, x.title]));
    let html = '', lastPg = 0;
    blocks.forEach(b => {
      const mark = b.page !== lastPg ? `<span class="pdfpg" data-pg="${b.page}"></span>` : '';
      if (b.page !== lastPg && starts.has(b.page) && b.kind !== 'h') html += `<h2 class="chap">${esc(starts.get(b.page))}</h2>`;
      const chap = b.kind === 'h' && ((starts.has(b.page) && b.page !== lastPg) || CHAPTER_RE.test(b.text));
      const t = esc(b.text);
      if (b.kind === 'note' && !html.includes('class="fnotes"')) html += '<hr><div class="fnotes">';
      html += b.kind === 'h' ? (chap ? `<h2>${mark}${t}</h2>` : `<h3>${mark}${t}</h3>`)
        : b.kind === 'c' ? `<p class="center">${mark}${t.replace(/\n/g, '<br>')}</p>`
        : b.kind === 'li' ? `<p class="li">${mark}${t}</p>`
        : b.kind === 'hr' ? `<hr>${mark}`
        : b.kind === 'note' ? `<p class="fnote">${mark}${t}</p>`
        : `<p>${mark}${t}</p>`;
      lastPg = b.page;
    });
    if (html.includes('class="fnotes"')) html += '</div>';
    const r = prepChapter(`<html><body>${html || '<p>No text on these pages.</p>'}</body></html>`, '');
    markChapters(r.root, []);
    finishChapter(r); return;
  }
  const c = JSON.parse(R.file.chapter(R.ch));
  const r = prepChapter(c.html, c.path);
  markChapters(r.root, (R.info.toc || []).filter(x => x.chapter === R.ch && x.anchor && (x.depth || 0) === 0).map(x => x.anchor));
  finishChapter(r);
}
// Headings that open a chapter start on a fresh page (but not the one already at the top).
const CHAPTER_RE = /^(chapter|part|book|prologue|epilogue|introduction|preface|foreword|afterword|contents|acknowledg|appendix|stave|act)\b|^([0-9]{1,3}|[ivxlc]{1,7})\.?$/i;
function markChapters(root, anchors) {
  const cands = new Set($$('h1, h2', root));
  $$('h3', root).forEach(h => { if (CHAPTER_RE.test(h.textContent.trim())) cands.add(h); });
  anchors.forEach(a => { const el = root.querySelector('#c-' + CSS.escape(a)); if (el) cands.add(el.closest('h1,h2,h3,h4,h5,h6,p,div,section') || el); });
  const words = $$('.w', root);
  // the first word at or after an element, as an index into the chapter's words
  const wordAt = el => { const w = el.querySelector('.w') || words.find(w => el.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_FOLLOWING); return w ? +w.dataset.i : Infinity; };
  const list = [...cands].sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  let last = 0; // where the current page-started section begins (the chapter starts on a fresh page)
  for (const el of list) {
    el.classList.remove('chap');
    const at = wordAt(el);
    // Only start a new page once the section before has real content: a title page's lines,
    // or a chapter number followed by its title, stay together.
    if (at === Infinity || at - last < 40) continue;
    el.classList.add('chap'); last = at;
  }
  // the opening paragraph of the chapter and of each chapter inside it
  const opening = h => { let n = h; while (n && !(n.tagName === 'P' && n.textContent.trim().length > 40)) n = n.nextElementSibling; return n; };
  const firstP = $$('p', root).find(p => p.textContent.trim().length > 40);
  [firstP, ...$$('.chap', root).map(opening)].forEach(p => p && p.classList.add('lead'));
}
function finishChapter(r) {
  $$('img[data-src]', r.root).forEach(im => { const u = resUrl(im.dataset.src); if (u) im.src = u; else im.remove(); });
  if (S.r.bionic) bionicize(r.root);
  const next = R.ch < R.nch - 1 ? chTitle(R.ch + 1) : '';
  r.root.insertAdjacentHTML('beforeend', `<div class="chend">${R.ch < R.nch - 1 ? `<span class="muted sm">End of this part</span><button class="btn" data-r="nextch">${ico('chevr', 16)}Next${next ? ': ' + esc(next) : ''}</button>` : `<span class="muted sm">The end</span>${R.b.status !== 'finished' ? `<button class="btn pri" data-act="markfinished" data-id="${R.b.id}">${ico('check', 16)}Mark as finished</button>` : ''}`}</div>`);
  R.html = r.root.innerHTML; R.words = r.words; R.sents = r.sents;
}
function chTitle(i) {
  const t = (R.info && R.info.toc || []).filter(x => x.chapter === i && !x.page);
  if (t.length) return t[0].title;
  if (R.pdf) return `Pages ${i * 10 + 1} to ${Math.min(R.npages, i * 10 + 10)}`;
  return R.nch > 1 ? `Part ${i + 1}` : '';
}
// The heading shown under the title in the reader.
function whereLabel() {
  if (R.b.fmt === 'CBZ' || isOrig()) return `Page ${(R.b.fmt === 'CBZ' ? R.cpage : R.opage) + 1} of ${R.npages}`;
  // One part can hold several chapters: name the last one that starts on or before this page.
  const toc = R.info.toc || [], here = toc.filter(x => x.chapter === R.ch), fl = R.el && $('#flow', R.el);
  // A chapter counts once it has started by the top part of the page you're on.
  const scroll = S.r.layout === 'scroll', st = R.W ? step() : 1e9, top = R.page * st, colh = fl ? fl.clientHeight : 1e9;
  const started = el => scroll ? el.offsetTop < (fl ? fl.scrollTop + fl.clientHeight * .4 : 0) : el.offsetLeft < top || (el.offsetLeft < top + st && el.offsetTop < colh * .4);
  let pick = null;
  for (const x of here) {
    if (!x.anchor) { if (!pick) pick = x; continue; }
    const el = fl && fl.querySelector('#c-' + CSS.escape(x.anchor)); if (!el) continue;
    if (started(el)) pick = x;
  }
  if (!pick) pick = toc.filter(x => x.chapter < R.ch).pop();
  return pick ? pick.title : chTitle(R.ch) || 'Reading';
}

/* positions */
function chWords() { return (R.info && R.info.chapters || []).map(c => c.words || 1); }
// How far into the whole book (0 to 1) the current place is.
function bookFrac() {
  if (R.b.fmt === 'CBZ') return R.npages > 1 ? R.cpage / (R.npages - 1) : 0;
  if (isOrig()) return R.npages > 1 ? R.opage / (R.npages - 1) : 0;
  const cw = chWords(), tot = cw.reduce((a, x) => a + x, 0) || 1, before = cw.slice(0, R.ch).reduce((a, x) => a + x, 0);
  const w = anchorWord() || 0;
  return Math.min(1, (before + (R.words ? w / R.words : 0) * (cw[R.ch] || 1)) / tot);
}
function curLoc() {
  if (R.b.fmt === 'CBZ') return {page: R.cpage};
  if (isOrig()) return {opage: R.opage, ch: Math.floor(R.opage / 10)};
  return {ch: R.ch, w: anchorWord() || 0};
}
let posT;
function savePos() {
  clearTimeout(posT);
  posT = setTimeout(() => {
    if (!R.el || !R.b) return;
    const f = bookFrac(), loc = curLoc();
    try { API.call('progress', {id: R.b.id, fraction: f, locator: loc}); } catch {}
    R.b.prog = Math.min(.999, f); R.b.locator = loc; R.b.last = new Date(); if (R.b.status === 'unread' || R.b.status === 'wish') R.b.status = 'reading';
    touchSess();
  }, 700);
}
// Jump to a stored place: {ch, w} in text, {page} in comics, {opage} in original pages.
async function goLoc(loc) {
  if (!loc) return;
  if (R.b.fmt === 'CBZ') { R.cpage = Math.max(0, Math.min(R.npages - 1, loc.page || 0)); return buildReader(); }
  if (loc.opage != null && origAble(R.b)) { R.view = 'orig'; R.opage = loc.opage; return buildReader(); }
  if (R.view === 'orig') { R.opage = (loc.ch || 0) * 10; return buildReader(); }
  if ((loc.ch || 0) !== R.ch || !R.html) await loadChapter(loc.ch || 0);
  R.anchor = loc.w || 0; R.page = 0; buildReader();
}
async function goChapter(i, where) {
  if (i < 0 || i >= R.nch) return;
  stopTTS(); await loadChapter(i); R.anchor = null; R.page = where === 'end' ? 1e6 : 0;
  if (where === 'end' && S.r.layout === 'scroll') R.scrollEnd = true;
  buildReader(); savePos();
}

/* reading time */
function touchSess() {
  const now = Date.now(), s = R.sess; if (!s) return;
  const gap = now - s.last; if (gap < 120000 && !document.hidden) s.active += gap; s.last = now;
}
function endSess() {
  const s = R.sess; if (!s || !R.b) return; touchSess(); R.sess = null;
  if (s.active < 20000) return;
  try { API.call('put', {kind: 'session', patch: {book: R.b.id, start: s.start, minutes: Math.round(s.active / 6000) / 10, device: S.plat, words: Math.round(Math.max(0, bookFrac() - s.frac0) * (R.b.words || 0))}}); } catch {}
}
document.addEventListener('visibilitychange', () => { if (!R.el) return; if (document.hidden) { endSess(); API.flush(); } else R.sess = {start: Date.now(), last: Date.now(), active: 0, frac0: bookFrac()}; });

/* comics (CBZ) */
function comicPath(i) { return R.info.chapters[i] && R.info.chapters[i].path; }
function comicHTML() {
  const n = R.npages, p = R.cpage = Math.max(0, Math.min(n - 1, R.cpage || 0));
  if (R.cdir === 'webtoon') return `<div class="webtoon">${Array.from({length: n}, (_, i) => `<img data-cp="${i}" alt="Page ${i + 1}" loading="lazy" style="aspect-ratio:2/3">`).join('')}</div>`;
  return `<div class="cbody"><div class="cpage img ${R.cmode === 'width' ? 'fitw' : ''}"><img src="${esc(resUrl(comicPath(p)))}" alt="Page ${p + 1} of ${n}" draggable="false"></div></div>
    ${showArrows() ? `<button class="edgebtn l" data-r="cl" aria-label="Page to the left">${ico('chevl')}</button><button class="edgebtn r" data-r="cr" aria-label="Page to the right">${ico('chevr')}</button>` : ''}${R.pen ? penHTML() : ''}`;
}
function setupComic() {
  const wt = $('.webtoon', R.el);
  if (wt) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const im = e.target; im.src = resUrl(comicPath(+im.dataset.cp)); im.style.aspectRatio = ''; io.unobserve(im); } }), {root: wt, rootMargin: '1200px 0px'});
    $$('img[data-cp]', wt).forEach(im => io.observe(im));
    const first = $(`img[data-cp="${R.cpage}"]`, wt); if (first) setTimeout(() => first.scrollIntoView({block: 'start'}), 30);
    wt.addEventListener('scroll', () => { const ims = $$('img[data-cp]', wt), top = wt.scrollTop; const cur = ims.find(im => im.offsetTop + im.offsetHeight > top + 40); if (cur && +cur.dataset.cp !== R.cpage) { R.cpage = +cur.dataset.cp; posUI(bookFrac()); savePos(); } }, {passive: true});
  }
  // keep the next page ready
  if (R.cpage + 1 < R.npages && R.cdir !== 'webtoon') { const im = new Image(); im.src = resUrl(comicPath(R.cpage + 1)); }
}
function comicTurn(dir) {
  const np = R.cpage + dir;
  if (np < 0) return toast('This is the first page');
  if (np >= R.npages) { if (R.b.status !== 'finished') toast('That was the last page', 'Mark as finished', () => markFinished(R.b.id)); else toast('That was the last page'); return; }
  R.cpage = np; buildReader(); savePos();
  if (animOn()) { const n = $('.cpage', R.el); n && n.animate([{transform: `translateX(${(R.cdir === 'rtl' ? -1 : 1) * dir * 40}px)`, opacity: .3}, {transform: 'none', opacity: 1}], {duration: turnSpeed() * 1000, easing: 'cubic-bezier(.2,.8,.2,1)'}); }
}
function zoomPanel() {
  const im = $('.cpage img', R.el); if (!im) return;
  const z = document.createElement('div'); z.className = 'zoomed'; z.innerHTML = `<img src="${im.src}" alt="" style="max-width:none;width:200%"><p>Drag to look around · tap to zoom out</p>`;
  z.onclick = () => z.remove(); $('#rbody', R.el).appendChild(z);
}

/* original pages (PDF) */
function origHTML() {
  const i = R.opage = Math.max(0, Math.min(R.npages - 1, R.opage || 0)), scan = !hasText(R.b);
  return `${scan && !R.scanSeen ? `<div class="obanner">${ico('eye', 18)}<span class="grow"><b>Scanned pages, no text layer</b><small>Listening, search, highlights and text settings need text, so they're off for this book. Page turns, zoom, the pen and bookmarks all work.</small></span><button class="btn sm" data-act="scanok">Got it</button></div>` : ''}
    <div class="obody ${R.ofit === 'width' ? 'fitw' : ''}" style="--oz:${R.ozoom || 1}"><div class="opage pdf ${S.r.oinv ? 'inv' : ''}" role="img" aria-label="Page ${i + 1} of ${R.npages}"><canvas></canvas></div></div>
    ${showArrows() ? `<button class="edgebtn l" data-r="prev" aria-label="Previous page">${ico('chevl')}</button><button class="edgebtn r" data-r="next" aria-label="Next page">${ico('chevr')}</button>` : ''}${R.pen ? penHTML() : ''}`;
}
async function drawOrig() {
  const box = $('.obody', R.el), pg = $('.opage', R.el); if (!box || !pg || !R.pdf) return;
  const page = await R.pdf.getPage(R.opage + 1), vp = page.getViewport({scale: 1});
  const fitW = R.ofit === 'width' ? box.clientWidth - 20 : Math.min(box.clientWidth - 20, (box.clientHeight - 20) * vp.width / vp.height);
  const w = Math.max(200, fitW * (R.ozoom || 1));
  pg.style.width = w + 'px'; pg.style.height = w * vp.height / vp.width + 'px'; pg.style.aspectRatio = 'auto';
  await API.renderPage(R.pdf, R.opage + 1, $('canvas', pg), w);
  drawInk();
}
function origTurn(dir) {
  const np = (R.opage || 0) + dir;
  if (np < 0) return toast('This is the first page');
  if (np >= R.npages) { if (R.b.status !== 'finished') toast('That was the last page', 'Mark as finished', () => markFinished(R.b.id)); else toast('That was the last page'); return; }
  const was = $('.opage', R.el), old = was && was.cloneNode(true);
  // a cloned canvas is blank, so carry the old page's pixels over
  if (old) { const c0 = $('canvas', was), c1 = $('canvas', old); if (c0 && c1) { c1.width = c0.width; c1.height = c0.height; c1.style.cssText = c0.style.cssText; c1.getContext('2d').drawImage(c0, 0, 0); } }
  const r = was && was.getBoundingClientRect();
  R.opage = np; buildReader(); savePos();
  origAnim(dir, old, r, R.drawing);
}
// Original pages turn with the same style as text pages: curl, slide, swipe up, fade or instant.
async function origAnim(dir, old, r, ready) {
  const box = $('.obody', R.el);
  const style = !animOn() ? 'none' : S.prefs.anim.turn, dur = turnSpeed() * 1000;
  if (style === 'none' || !old || !box || !r) { await ready; return; }
  const br = box.getBoundingClientRect();
  old.style.cssText += `;position:absolute;margin:0;left:${r.left - br.left + box.scrollLeft}px;top:${r.top - br.top + box.scrollTop}px;width:${r.width}px;height:${r.height}px;z-index:2;pointer-events:none`;
  box.appendChild(old);
  await ready;
  const pg = $('.opage', R.el); if (!pg || !old.isConnected) { old.remove(); return; }
  const ease = 'cubic-bezier(.25,.8,.25,1)', done = () => old.remove();
  if (style === 'slide') {
    old.animate([{transform: 'none'}, {transform: `translateX(${-dir * (r.width + 40)}px)`}], {duration: dur, easing: ease, fill: 'forwards'}).onfinish = done;
    pg.animate([{transform: `translateX(${dir * (r.width + 40)}px)`}, {transform: 'none'}], {duration: dur, easing: ease});
  } else if (style === 'fade') {
    old.animate([{opacity: 1}, {opacity: 0}], {duration: dur * .8, easing: 'ease-out', fill: 'forwards'}).onfinish = done;
    pg.animate([{opacity: 0}, {opacity: 1}], {duration: dur * .8, easing: 'ease-out'});
  } else if (style === 'vertical') {
    old.animate([{transform: 'none', opacity: 1}, {transform: `translateY(${-dir * 60}px)`, opacity: 0}], {duration: dur * .7, easing: ease, fill: 'forwards'}).onfinish = done;
    pg.animate([{transform: `translateY(${dir * 60}px)`, opacity: 0}, {transform: 'none', opacity: 1}], {duration: dur, easing: ease});
  } else {
    // curl: going forward the old page lifts away from the spine; going back the new page swings in over it
    box.style.perspective = '2200px';
    const leaf = dir > 0 ? old : pg;
    if (dir < 0) { old.style.zIndex = 0; pg.style.zIndex = 3; }
    leaf.style.transformOrigin = 'left center'; leaf.style.backfaceVisibility = 'hidden';
    const kf = [{transform: 'rotateY(0deg)'}, {transform: 'rotateY(-88deg) skewY(-2deg)', offset: .5, filter: 'brightness(.82)'}, {transform: 'rotateY(-180deg)'}];
    const a = leaf.animate(dir > 0 ? kf : kf.slice().reverse(), {duration: dur * 1.2, easing: 'cubic-bezier(.33,.08,.2,1)', fill: dir > 0 ? 'forwards' : 'none'});
    a.onfinish = () => { done(); pg.style.zIndex = ''; leaf.style.transformOrigin = ''; leaf.style.backfaceVisibility = ''; box.style.perspective = ''; };
  }
}

async function setView(v) {
  if (v === 'text' && !hasText(R.b)) return toast("This PDF is scanned pages with no text layer, so it can't be shown as text.");
  stopTTS();
  if (v === 'orig' && R.view !== 'orig') R.opage = Math.min(R.npages - 1, R.ch * 10 + Math.round((R.pages > 1 ? R.page / (R.pages - 1) : 0) * 9));
  if (v === 'text' && R.view === 'orig') { R.view = 'text'; await loadChapter(Math.floor(R.opage / 10)); R.anchor = null; R.page = 0; }
  R.view = v; R.b.view = v; API.call('put', {kind: 'book', id: R.b.id, patch: {view: v}}); buildReader(); savePos();
  toast(v === 'orig' ? 'Showing the original pages' : 'Showing reflowed text');
}

/* contents and search */
function tocSheet() {
  const toc = (R.info.toc || []).length ? R.info.toc : Array.from({length: R.nch}, (_, i) => ({title: chTitle(i) || `Part ${i + 1}`, chapter: i, depth: 0}));
  const here = R.b.fmt === 'CBZ' ? -1 : isOrig() ? Math.floor(R.opage / 10) : R.ch;
  const curI = toc.reduce((k, x, i) => x.chapter <= here ? i : k, -1);
  const ov = sheet('Contents', R.b.fmt === 'CBZ' ? `<div class="sbgrid">${Array.from({length: R.npages}, (_, i) => `<button class="sbbook ${i === R.cpage ? 'on' : ''}" data-cpg="${i}"><b>Page ${i + 1}</b></button>`).join('')}</div>`
    : toc.map((x, i) => `<button class="row" style="width:100%;text-align:left;padding-left:${8 + (x.depth || 0) * 16}px" data-toc="${i}"><span class="grow">${esc(x.title || 'Untitled')}</span>${i === curI ? '<span class="pill acc">Now</span>' : ''}</button>`).join('') || '<p class="muted">This book has no table of contents.</p>');
  ov.addEventListener('click', async e => {
    const b = e.target.closest('[data-toc],[data-cpg]'); if (!b) return; closeOv(ov);
    if (b.dataset.cpg) { R.cpage = +b.dataset.cpg; buildReader(); return savePos(); }
    const x = toc[+b.dataset.toc];
    if (x.page != null && isOrig()) { R.opage = x.page; buildReader(); return savePos(); }
    await goChapter(x.chapter, 'start');
    if (x.anchor) { const el = $('#c-' + CSS.escape(x.anchor), R.el); const w = el && (el.matches('.w') ? el : $('.w', el) || el.nextElementSibling && $('.w', el.nextElementSibling)); if (w) jumpTo(+w.dataset.i); }
    else if (x.page != null) { const m = $(`.pdfpg[data-pg="${x.page + 1}"]`, R.el); const w = m && $$('.w', R.el).find(w => m.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_FOLLOWING); if (w) jumpTo(+w.dataset.i); }
  });
}
const _txt = new Map();
async function chapterText(i) {
  const k = R.b.id + ':' + i; if (_txt.has(k)) return _txt.get(k);
  let t = '';
  if (R.pdf) { for (let p = i * 10 + 1; p <= Math.min(R.npages, i * 10 + 10); p++) t += (await API.pageText(R.pdf, p)).join(' ') + ' '; }
  else { const c = JSON.parse(R.file.chapter(i)); t = prepChapter(c.html, c.path).root.textContent; }
  t = t.replace(/\s+/g, ' '); _txt.set(k, t); return t;
}
function searchSheet() {
  const ov = sheet('Search in book', `<input type="search" id="bsq" placeholder="Words or a phrase" autofocus aria-label="Search in this book"><div id="bsr" style="margin-top:10px"><p class="muted sm">Searches the whole book.</p></div>`);
  let run = 0;
  $('#bsq', ov).oninput = async e => {
    const q = e.target.value.trim().toLowerCase(), my = ++run, out = $('#bsr', ov);
    if (q.length < 2) { out.innerHTML = '<p class="muted sm">Type at least 2 letters.</p>'; return; }
    out.innerHTML = '<p class="muted sm">Searching…</p>';
    await new Promise(r => setTimeout(r, 180)); if (my !== run) return;
    const res = [];
    for (let i = 0; i < R.nch && res.length < 60; i++) {
      const t = await chapterText(i); if (my !== run) return;
      const low = t.toLowerCase(); let k = low.indexOf(q);
      while (k >= 0 && res.length < 60) { res.push({ch: i, w: (t.slice(0, k).match(/\S+/g) || []).length, snip: t.slice(Math.max(0, k - 50), k + q.length + 60)}); k = low.indexOf(q, k + q.length); }
    }
    out.innerHTML = res.length ? `<p class="muted sm">${res.length >= 60 ? 'First 60 results' : res.length + ' result' + (res.length > 1 ? 's' : '')}</p>` + res.map(r => `<button class="row" style="width:100%;text-align:left" data-sch="${r.ch}" data-sw="${r.w}"><span class="grow" style="font-family:Literata,serif">…${esc(r.snip)}…<small>${esc(chTitle(r.ch) || '')}</small></span></button>`).join('') : '<p class="muted sm">No matches.</p>';
  };
  ov.addEventListener('click', async e => { const b = e.target.closest('[data-sch]'); if (!b) return; closeOv(ov); if (isOrig()) await setView('text'); await goChapter(+b.dataset.sch, 'start'); jumpTo(+b.dataset.sw); });
}
function jumpTo(i) {
  const w = $(`.w[data-i="${i}"]`, R.el); if (!w) return;
  if (S.r.layout === 'scroll') w.scrollIntoView({block: 'center'}); else if (R.W) setPage(Math.floor(w.offsetLeft / step()));
  w.animate([{background: 'rgba(255,200,0,.8)'}, {background: 'transparent'}], {duration: 1400});
  drawInk(); savePos();
}

/* read aloud (the system's speech voices). Android's WebView has no speechSynthesis, so there
   it goes through the phone's own text-to-speech engine (flnative's tts_* commands). */
const NTTS = API.isTauri && API.isAndroid;
const NV = {loaded: false, ready: false, engine: '', list: []};
function ntLoad() {
  if (!NTTS) return Promise.resolve();
  return API.invoke('plugin:flnative|tts_voices').then(r => { Object.assign(NV, {loaded: true, ready: !!r.ready, engine: r.engine || '', list: r.voices || []}); }, () => { Object.assign(NV, {loaded: true, ready: false}); })
    .then(() => { if (R.el && R.panel && R.ptab === 'listen') refreshPanel(); if (!R.el && S.view === 'settings') render(true); });
}
const ttsOK = () => isPiper(ttsVoiceSel()) || (NTTS ? !NV.loaded || NV.ready : 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined');
function ttsVoices() { return NTTS ? NV.list : ttsOK() ? speechSynthesis.getVoices() : []; }
/* Android voice ids look like "en-us-x-iol-local", so they're shown as "English (United States) 2". */
function voiceLabel(v) {
  if (!v.label) return v.name + ' (' + v.lang + ')';
  const same = NV.list.filter(x => x.label === v.label);
  return v.label + (same.length > 1 ? ' ' + (same.indexOf(v) + 1) : '');
}
// While a book is open, speed and voice are that book's (kept with its other reading settings).
const ttsRate = () => ttsOpt('ttsSpeed');
const ttsVoiceSel = () => R.el && S.r.voice != null ? S.r.voice : S.prefs.voice;
function voiceName(n) { if (isPiper(n)) return piperLabel(n); const v = ttsVoices().find(x => x.name === n); return v ? voiceLabel(v).split(' (')[0] : n; }
function voiceOpts(sel = ttsVoiceSel()) {
  const mine = Object.keys(S.prefs.pv || {});
  const sys = ttsVoices().map(v => `<option value="${esc(v.name)}" ${sel === v.name ? 'selected' : ''}>${esc(voiceLabel(v))}${v.localService ? '' : ' · online'}</option>`).join('');
  const nat = mine.flatMap(k => { const m = S.prefs.pv[k], spk = m.speakers || []; return (spk.length > 1 ? spk.map((s, i) => 'piper:' + k + '#' + i) : ['piper:' + k]); })
    .map(v => `<option value="${esc(v)}" ${sel === v ? 'selected' : ''}>${esc(piperLabel(v))}</option>`).join('');
  // a built-in voice that was removed still shows, so the select doesn't silently change
  const gone = isPiper(sel) && !mine.includes(piperKey(sel)) ? `<option value="${esc(sel)}" selected>${esc(piperLabel(sel))} (not downloaded)</option>` : '';
  return (nat || gone ? `<optgroup label="Built-in natural voices">${nat}${gone}</optgroup>` : '') + (sys ? `<optgroup label="This device's voices">${sys}</optgroup>` : '');
}
function curVoiceName() { const s = ttsVoiceSel(); if (isPiper(s)) return piperLabel(s).split(' · ')[0]; const v = ttsVoices().find(x => x.name === s); return v ? voiceLabel(v).split(' (')[0] : 'Default voice'; }
function ttsGet() {
  if (!NTTS) return toast(S.plat === 'desktop' ? 'On Linux, install speech-dispatcher with espeak-ng or piper; on Windows, Settings › Time & language › Speech' : 'Add voices in your system settings');
  API.invoke('plugin:flnative|tts_get_voices').then(() => { NV.back = true; }, e => toast(String(e)));
}
function ttsFail(e) {
  e = String(e);
  if (/no-engine/.test(e)) return toast('This phone has no text-to-speech app yet', 'Get voices', ttsGet);
  if (/voice-not-downloaded/.test(e)) return toast("That voice isn't downloaded yet", 'Get voices', ttsGet);
  if (/offline/.test(e)) return toast('That voice needs the internet. Pick an offline voice in Listen.');
  toast('Reading aloud stopped: ' + e);
}
/* ---- built-in natural voices (Piper, see lib/voices.ts) ---- */
const isPiper = v => /^piper:/.test(v || '');
const piperKey = v => String(v).slice(6).split('#')[0];
const piperSpk = v => +(String(v).split('#')[1] || 0);
const cap = s => s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
function piperLabel(v) {
  const k = piperKey(v), m = (S.prefs.pv || {})[k], [lang, name, q] = k.split('-');
  const base = m ? `${cap(m.name)} · ${m.language} (${m.country})` : `${cap(name || k)} · ${lang}`;
  const spk = m && m.speakers && m.speakers.length > 1 ? ` · voice ${piperSpk(v) + 1} of ${m.speakers.length}` : '';
  return base + spk + (q === 'high' ? ' · HD' : '');
}
// Read-aloud settings: the open book's own when it has one, else everyone's defaults.
const TTS_DEF = {ttsSpeed: 1, ttsPitch: 1, ttsVol: 1, ttsExpr: .667, ttsVar: .8, ttsGap: 0, ttsParaGap: .4, ttsBass: 0, ttsTreble: 0};
const ttsOpt = k => (R.el && S.r[k] != null ? S.r[k] : S.prefs[k] != null ? S.prefs[k] : TTS_DEF[k]);
const PCACHE = new Map();
function piperOpts() { return {speed: ttsOpt('ttsSpeed'), pitch: ttsOpt('ttsPitch'), expression: ttsOpt('ttsExpr'), variation: ttsOpt('ttsVar'), speaker: piperSpk(ttsVoiceSel())}; }
function piperAudio(text) {
  const v = ttsVoiceSel(), o = piperOpts(), key = v + '|' + JSON.stringify(o) + '|' + text;
  if (!PCACHE.has(key)) { PCACHE.set(key, API.voices.synth(piperKey(v), text, o)); while (PCACHE.size > 4) PCACHE.delete(PCACHE.keys().next().value); }
  return PCACHE.get(key);
}
// Seconds to wait after sentence i: the sentence pause, plus the paragraph pause when the next sentence starts a new paragraph.
function ttsPause(i) {
  const a = sentSpans(i).pop(), b = sentSpans(i + 1)[0];
  const blk = el => el && el.closest('p,li,h1,h2,h3,h4,h5,h6,blockquote,div');
  return ttsOpt('ttsGap') + (a && b && blk(a) !== blk(b) ? ttsOpt('ttsParaGap') : 0);
}
function sentenceText(i) { return sentSpans(i).flatMap(s => $$('.w', s)).map(w => w.textContent).join(' '); }
function piperFail(e) {
  const m = String(e && e.message || e), t = R.tts; if (t) t.on = false; updateTTSUI();
  if (/engine-missing|voice-missing/.test(m)) return toast("That voice isn't on this device yet", 'Voices', voicesSheet);
  toast('Reading aloud stopped: ' + m);
}
function piperSpeak(t, text, ws, starts) {
  const gen = t.gen = (t.gen || 0) + 1;
  t.w = 0; showTTSPos(false); touchSess();
  const next = sentenceText(t.s + 1);
  piperAudio(text).then(a => {
    if (gen !== t.gen || !t.on) return;
    if (next) piperAudio(next).catch(() => {}); // made while this one plays, so there's no gap
    return API.voices.play(a, {pitch: ttsOpt('ttsPitch'), volume: ttsOpt('ttsVol'), bass: ttsOpt('ttsBass'), treble: ttsOpt('ttsTreble'), onTime: f => {
      // follow along word by word, by where we are in the sentence's letters
      if (gen !== t.gen) return; const c = f * text.length; let i = starts.findIndex((s, j) => c >= s && (j === starts.length - 1 || c < starts[j + 1])); if (i < 0) i = 0;
      if (i !== t.w) { t.w = i; $$('.speakw', R.el).forEach(x => x.classList.remove('speakw')); if (ws[i]) { ws[i].classList.add('speakw'); if (S.r.layout !== 'scroll' && R.W) { const pg = Math.floor(ws[i].offsetLeft / step()); if (pg > R.page) turn(1); } } }
    }}).then(ended => { if (!ended || gen !== t.gen || !t.on) return; t.s++; t.w = 0; setTimeout(() => { if (gen === t.gen && t.on) { ttsSpeak(); savePos(); } }, ttsPause(t.s - 1) * 1000); });
  }).catch(e => { if (gen === t.gen) piperFail(e); });
}

// The read-aloud controls, for the open book (Listen panel) or for every book (Settings).
function ttsControls(book) {
  const v = k => book ? ttsOpt(k) : (S.prefs[k] != null ? S.prefs[k] : TTS_DEF[k]);
  const sl = (k, label, min, max, st, fmt, sub) => `<label class="tslider"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="range" min="${min}" max="${max}" step="${st}" value="${v(k)}" data-tset="${k}"><output>${fmt(v(k))}</output></label>`;
  const nat = isPiper(book ? ttsVoiceSel() : S.prefs.voice);
  return `<div class="tsel"><select data-voice aria-label="Voice"><option value="">System default</option>${voiceOpts(book ? ttsVoiceSel() : S.prefs.voice)}</select><button class="btn sm" data-act="voices">${ico('dl', 16)}Voices</button></div>
    ${sl('ttsSpeed', 'Speed', .5, 3, .05, x => (+x).toFixed(2).replace(/0$/, '') + '×')}
    ${sl('ttsPitch', 'Pitch', .7, 1.4, .02, x => (x >= 1 ? '+' : '') + Math.round((x - 1) * 100) + '%')}
    ${sl('ttsVol', 'Volume', .1, 1, .05, x => Math.round(x * 100) + '%')}
    ${sl('ttsGap', 'Pause between sentences', 0, 1.5, .1, x => (+x).toFixed(1) + ' s')}
    ${sl('ttsParaGap', 'Extra pause at a new paragraph', 0, 2, .1, x => (+x).toFixed(1) + ' s')}
    ${nat ? sl('ttsExpr', 'Expression', .2, 1.2, .02, x => Math.round(x * 100) + '%', 'Flatter or livelier') + sl('ttsVar', 'Rhythm', .2, 1.4, .02, x => Math.round(x * 100) + '%', 'Steady or more varied timing')
      + sl('ttsBass', 'Warmth', -8, 8, 1, x => (x > 0 ? '+' : '') + x + ' dB', 'Less or more bass') + sl('ttsTreble', 'Clarity', -8, 8, 1, x => (x > 0 ? '+' : '') + x + ' dB', 'Softer or crisper') : '<p class="muted xs">Natural voices also have expression, rhythm, warmth and clarity.</p>'}
    <button class="btn sm ghost" data-act="ttsreset">Reset voice settings</button>`;
}

// ---- the voices list: download, preview, use, remove ----
function fmtMB(n) { return Math.round(n / 1048576) + ' MB'; }
async function voicesSheet() {
  const ov = sheet('Voices', '<div id="vbody"><p class="muted sm">Loading the list of voices…</p></div>', {page: true});
  const body = $('#vbody', ov); let cat = [], q = '', lang = '', qual = '', busy = {};
  const forBook = !!R.el;
  const QL = {high: 'HD', medium: 'Natural', low: 'Light', x_low: 'Extra light'};
  // the book's language (or the device's) comes first in the list
  const pref = String((R.b && R.b.lang) || navigator.language || 'en').slice(0, 2).toLowerCase();
  const draw = async () => {
    const mine = await API.voices.installed(), eng = await API.voices.engineReady();
    const sel = forBook ? ttsVoiceSel() : S.prefs.voice;
    const card = (v, have) => {
      const using = isPiper(sel) && piperKey(sel) === v.key;
      return `<div class="vcard ${using ? 'on' : ''}"><button class="vplay" data-vprev="${esc(v.key)}" aria-label="Hear ${esc(cap(v.name))}">${ico('play', 20)}</button>
        <span class="grow"><b>${esc(cap(v.name))}${using ? ' <span class="pill acc">In use</span>' : ''}</b><small>${esc(v.language)} · ${esc(v.country)}</small>
        <span class="vtags"><span class="pill">${QL[v.quality] || v.quality}</span>${v.speakers.length > 1 ? `<span class="pill">${v.speakers.length} voices</span>` : ''}<span class="pill">${fmtMB(v.size)}</span></span>
        ${busy[v.key] != null ? `<span class="bar" style="margin-top:8px"><i style="width:${busy[v.key]}%"></i></span>` : ''}</span>
        <span class="vact">${have ? `${using ? '' : `<button class="btn sm pri" data-vuse="${esc(v.key)}">Use</button>`}<button class="ib" data-vdel="${esc(v.key)}" aria-label="Remove ${esc(cap(v.name))}">${ico('trash', 18)}</button>`
          : `<button class="btn sm" data-vget="${esc(v.key)}" ${busy[v.key] != null ? 'disabled' : ''}>${busy[v.key] != null ? Math.round(busy[v.key]) + '%' : ico('dl', 16) + 'Get'}</button>`}</span></div>`;
    };
    const ql = q.toLowerCase();
    const match = v => (!ql || (v.language + ' ' + v.country + ' ' + v.name + ' ' + v.lang).toLowerCase().includes(ql)) && (!lang || v.language === lang) && (!qual || v.quality === qual);
    const have = cat.filter(v => mine.includes(v.key)), more = cat.filter(v => !mine.includes(v.key) && match(v));
    const groups = {}; more.forEach(v => (groups[v.language] = groups[v.language] || []).push(v));
    const langs = [...new Set(cat.map(v => v.language))];
    const used = mine.reduce((n, k) => n + ((cat.find(v => v.key === k) || {}).size || 0), 0) + (eng ? API.voices.ENGINE_BYTES : 0);
    body.innerHTML = `<div class="vhero"><div class="vhicon">${ico('head', 28)}</div><div><h3>Natural voices</h3><p class="sm muted">They run on this device, offline, on every platform, and sound like a person reading. Each voice downloads once (most are 20 to 75 MB); the first one also gets the speech engine (${fmtMB(API.voices.ENGINE_BYTES)}, once). ${forBook ? '<b>Use</b> sets the voice for <b>this book</b>.' : '<b>Use</b> sets the voice for every book that doesn\'t have its own.'}</p></div></div>
      <h4 class="vh">On this device ${have.length ? `<small>${fmtMB(used)} used</small>` : ''}</h4>
      ${have.length ? `<div class="vgrid">${have.map(v => card(v, true)).join('')}</div>` : '<p class="muted sm">No voices yet. Pick one below: try a few, they\'re easy to remove.</p>'}
      <h4 class="vh">Get more voices <small>${cat.length} in ${langs.length} languages</small></h4>
      <div class="vfilters"><input type="search" placeholder="Search by language, country or name" data-vq value="${esc(q)}">
        <select data-vlang aria-label="Language"><option value="">All languages</option>${langs.map(l => `<option ${l === lang ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
        <select data-vqual aria-label="Quality"><option value="">Any quality</option>${Object.entries(QL).map(([k, l]) => `<option value="${k}" ${k === qual ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${Object.entries(groups).sort((a, b) => (b[1][0].family === pref) - (a[1][0].family === pref)).map(([l, vs]) => `<h5 class="vlang">${esc(l)} <small>${vs.length}</small></h5><div class="vgrid">${vs.map(v => card(v, false)).join('')}</div>`).join('') || '<p class="muted sm">No voices match.</p>'}
      <p class="muted xs" style="margin-top:18px">HD voices sound best and are the largest; Light voices are smaller and quicker on older phones. ${eng ? `Speech engine installed. <button class="linkbtn" data-veng>Remove it</button>.` : ''} Voices are from the Piper project; each has its own licence, listed on its page at huggingface.co/rhasspy/piper-voices.</p>`;
  };
  try { cat = await API.voices.catalog(); } catch (e) { body.innerHTML = `<p class="muted sm">${esc(String(e.message || e))}</p>`; return; }
  await draw();
  let qt; body.addEventListener('input', e => { if (e.target.matches('[data-vq]')) { q = e.target.value; clearTimeout(qt); qt = setTimeout(async () => { await draw(); const i = $('[data-vq]', body); i.focus(); i.setSelectionRange(q.length, q.length); }, 200); } });
  body.addEventListener('change', e => { if (e.target.matches('[data-vlang]')) { lang = e.target.value; draw(); } if (e.target.matches('[data-vqual]')) { qual = e.target.value; draw(); } });
  body.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.vget) {
      const v = cat.find(x => x.key === d.vget); busy[v.key] = 0; await draw();
      const tick = p => { busy[v.key] = p; const btn = $(`[data-vget="${CSS.escape(v.key)}"]`, body); if (btn) { btn.textContent = Math.round(p) + '%'; const i = btn.closest('.vcard').querySelector('.bar i'); if (i) i.style.width = p + '%'; } };
      try {
        if (!(await API.voices.engineReady())) await API.voices.installEngine(p => tick(p * .3));
        await API.voices.downloadVoice(v, p => tick(30 + p * .7));
        S.prefs.pv = Object.assign({}, S.prefs.pv, {[v.key]: {name: v.name, language: v.language, country: v.country, quality: v.quality, speakers: v.speakers}}); save('prefs');
        toast(`${cap(v.name)} is ready`, 'Use it', () => { useVoice('piper:' + v.key); draw(); });
      } catch (err) { toast(String(err.message || err)); }
      delete busy[v.key]; return draw();
    }
    if (d.vuse) { useVoice('piper:' + d.vuse); return draw(); }
    if (d.vdel) { await API.voices.removeVoice(d.vdel); const pv = Object.assign({}, S.prefs.pv); delete pv[d.vdel]; S.prefs.pv = pv; save('prefs'); toast('Voice removed'); return draw(); }
    if (d.veng) { await API.voices.removeEngine(); toast('Speech engine removed'); return draw(); }
    if (d.vprev) {
      // the Piper project's own sample of this voice (a few seconds of speech)
      const v = cat.find(x => x.key === d.vprev), dir = v.onnx.slice(0, v.onnx.lastIndexOf('/'));
      b.classList.add('busy');
      try { const r = await fetch(`https://huggingface.co/rhasspy/piper-voices/resolve/main/${dir}/samples/speaker_0.mp3`, {referrerPolicy: 'no-referrer'}); if (!r.ok) throw 0; const a = new Audio(URL.createObjectURL(await r.blob())); await a.play(); } catch { toast("Couldn't play a sample of that voice"); }
      b.classList.remove('busy');
    }
  });
}
function useVoice(v) {
  if (R.el) { S.r.voice = v; save('r'); updateTTSUI(); refreshPanel(); } else { S.prefs.voice = v; save('prefs'); render(true); }
  PCACHE.clear(); toast(R.el ? 'This book now reads in ' + piperLabel(v).split(' · ')[0] : 'Default voice changed');
}

if (NTTS) { ntLoad(); document.addEventListener('visibilitychange', () => { if (!document.hidden && NV.back) { NV.back = false; ntLoad(); } }); }
function sentSpans(i) { return $$(`.s[data-s="${i}"]`, R.el); }
function firstSentence() {
  const a = anchorWord(); const w = a != null && $(`.w[data-i="${a}"]`, R.el); const s = w && w.closest('.s');
  return s ? +s.dataset.s : 0;
}
function startTTS() {
  if (!ttsOK()) { if (NTTS) ttsFail('no-engine'); else toast("This device has no read-aloud voices. On Linux, install speech-dispatcher with espeak-ng or piper."); return; }
  R.tts = R.tts || {on: false, s: firstSentence(), w: 0, sleep: 0};
  R.tts.on = true; if (R.tts.sleep && R.tts.sleep !== 'ch' && !R.tts.until) R.tts.until = Date.now() + R.tts.sleep * 60000;
  ttsSpeak();
}
function stopTTS() {
  if (R.tts) { R.tts.on = false; R.tts.gen = (R.tts.gen || 0) + 1; }
  API.voices.stop();
  if (NTTS) API.invoke('plugin:flnative|tts_stop').catch(() => {}); else if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (R.el) $$('.speak,.speakw,.speakp', R.el).forEach(x => x.classList.remove('speak', 'speakw', 'speakp'));
}
function showTTSPos(jump) {
  const t = R.tts; if (!t || !R.el) return null;
  t.s = Math.max(0, Math.min(t.s, (R.sents || 1) - 1));
  const sp = sentSpans(t.s); if (!sp.length) return null;
  $$('.speak,.speakw,.speakp', R.el).forEach(x => x.classList.remove('speak', 'speakw', 'speakp'));
  sp.forEach(s => { s.classList.add('speak'); if (!t.on) s.classList.add('speakp'); });
  const ws = sp.flatMap(s => $$('.w', s)), w = ws[t.w] || ws[0]; if (w && t.on) w.classList.add('speakw');
  const s = sp[0];
  if (S.r.layout !== 'scroll' && R.W) { const pg = Math.floor((w || s).offsetLeft / step()); if (pg !== R.page) { if (jump || Math.abs(pg - R.page) > 1) { setPage(pg); drawInk(); } else turn(pg > R.page ? 1 : -1); } }
  else if (S.r.layout === 'scroll') (w || s).scrollIntoView({block: 'center', behavior: jump || !animOn() ? 'auto' : 'smooth'});
  return s;
}
function ttsSpeak() {
  const t = R.tts; if (!t || !t.on || !R.el) return;
  if (t.until && Date.now() > t.until) { t.on = false; t.until = 0; showTTSPos(); updateTTSUI(); return toast('Sleep timer: stopped reading'); }
  const sp = sentSpans(t.s);
  if (!sp.length) {
    if (t.sleep === 'ch') { t.on = false; updateTTSUI(); return toast('End of the chapter: stopped reading'); }
    if (R.ch < R.nch - 1) { goChapter(R.ch + 1, 'start').then(() => { if (R.tts) { R.tts.s = 0; R.tts.w = 0; R.tts.on = true; ttsSpeak(); } }); return; }
    t.on = false; updateTTSUI(); return toast('That was the end of the book');
  }
  const ws = sp.flatMap(s => $$('.w', s)), words = ws.map(w => w.textContent);
  const text = words.join(' '); const starts = []; let k = 0; words.forEach(w => { starts.push(k); k += w.length + 1; });
  if (isPiper(ttsVoiceSel())) return piperSpeak(t, text, ws, starts);
  if (NTTS) {
    const gen = t.gen = (t.gen || 0) + 1;
    t.w = 0; showTTSPos(false); touchSess();
    API.invoke('plugin:flnative|tts_speak', {text, rate: ttsRate(), pitch: ttsOpt('ttsPitch'), volume: ttsOpt('ttsVol'), lang: R.b.lang || null, voice: ttsVoiceSel() || null})
      .then(r => { if (gen !== t.gen || !t.on || !r || !r.done) return; t.s++; t.w = 0; setTimeout(() => { if (gen === t.gen && t.on) { ttsSpeak(); savePos(); } }, ttsPause(t.s - 1) * 1000); },
            e => { if (gen !== t.gen) return; t.on = false; updateTTSUI(); ttsFail(e); });
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.rate = ttsRate(); u.pitch = ttsOpt('ttsPitch'); u.volume = ttsOpt('ttsVol'); if (R.b.lang) u.lang = R.b.lang;
  const v = ttsVoices().find(x => x.name === ttsVoiceSel()); if (v) u.voice = v;
  const gen = t.gen = (t.gen || 0) + 1;
  t.w = 0; showTTSPos(false); touchSess();
  u.onboundary = e => { if (gen !== t.gen || e.name === 'sentence') return; let i = starts.findIndex((s, j) => e.charIndex >= s && (j === starts.length - 1 || e.charIndex < starts[j + 1])); if (i < 0) i = 0; t.w = i; $$('.speakw', R.el).forEach(x => x.classList.remove('speakw')); if (ws[i]) { ws[i].classList.add('speakw'); if (S.r.layout !== 'scroll' && R.W) { const pg = Math.floor(ws[i].offsetLeft / step()); if (pg > R.page) turn(1); } } };
  u.onend = () => { if (gen !== t.gen || !t.on) return; t.s++; t.w = 0; setTimeout(() => { if (gen === t.gen && t.on) { ttsSpeak(); savePos(); } }, ttsPause(t.s - 1) * 1000); };
  u.onerror = e => { if (gen !== t.gen || e.error === 'interrupted' || e.error === 'canceled') return; t.on = false; updateTTSUI(); toast('Reading aloud stopped: ' + e.error); };
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
function ttsStep() { ttsSpeak(); }
if (!NTTS && ttsOK()) speechSynthesis.onvoiceschanged = () => { if (R.el && R.panel && R.ptab === 'listen') refreshPanel(); };

/* focus modes over the current chapter */
function words() { return $$('.w', R.el).map(w => w.textContent); }
function sentencesText() { const m = new Map(); $$('.s', R.el).forEach(s => m.set(s.dataset.s, (m.get(s.dataset.s) || '') + ' ' + s.textContent)); return [...m.values()].map(x => x.trim()); }

/* finishing */
function markFinished(id) {
  API.call('put', {kind: 'book', id, patch: {status: 'finished', finished: Date.now(), progress: 1}}); loadBooks();
  if (R.b && R.b.id === id) { R.b = byId(id) || R.b; }
  toast('Marked as finished. Nice!'); if (!R.el) render(true);
}
