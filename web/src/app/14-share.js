/* ---------- sharing a book (approved mockup round 9b) ----------
   One sheet: pick the format, then what goes with it (each format offers only what it can really
   hold), then send it with the system share menu or save it where you pick.
   The FluidLibrary book (.flbook) is the original file plus the reader's own things, so it opens
   for a friend exactly as it looks for them. Other formats are made on the device (lib/convert.ts). */
const SHARE_FMTS = {
  FLB: ['FluidLibrary book', 'For people using FluidLibrary: opens exactly the way it looks for you, with everything you pick below', 'flbook', 'application/octet-stream'],
  EPUB: ['EPUB', 'The standard ebook format: opens in almost every reading app', 'epub', 'application/epub+zip'],
  PDF: ['PDF', 'Fixed pages that look the same everywhere: good for printing', 'pdf', 'application/pdf'],
  TXT: ['Plain text', 'Just the words, for any device or editor', 'txt', 'text/plain'],
  HTML: ['Web page', 'One file that opens in any browser', 'html', 'text/html'],
  CBZ: ['CBZ comic', 'The pages as pictures, for comic readers', 'cbz', 'application/octet-stream'],
  FB2: ['FB2', 'FictionBook ebook', 'fb2', 'application/octet-stream'],
  DOCX: ['Word document', 'Opens in Word, Google Docs and LibreOffice', 'docx', 'application/octet-stream'],
  DOC: ['Word 97-2003 document', 'Opens in Word and LibreOffice', 'doc', 'application/msword'],
};
const SHARE_EXTRAS = {
  meta: ['Details and cover', 'Title, author, series, blurb and cover, with your edits'],
  rate: ['Your rating, tags and shelves', ''],
  hl: ['Highlights and notes', ''],
  ink: ['Drawings', 'What you drew on the pages'],
  bm: ['Bookmarks', 'Your saved places in the book'],
  look: ['How it looks', 'Font, size, page color and layout you set for this book'],
  pos: ['Where you are', 'Your place in the book'],
};
const SHARE_ON = {meta: true, rate: true, hl: true, ink: true, bm: true, look: true, pos: false};
const ORIG_EXT = {EPUB: 'epub', PDF: 'pdf', CBZ: 'cbz', FB2: 'fb2', TXT: 'txt', DOCX: 'docx', DOC: 'doc'};
const bookHls = b => S.hl.filter(h => h.book === b.id);
const bookBms = b => S.bms.filter(m => m.book === b.id);
const bookInk = b => Object.keys(S.ink).filter(k => k.startsWith(b.id + ':') && (S.ink[k] || []).length);
function shareFormats(b) {
  const conv = b.fmt === 'CBZ' || b.scan ? ['PDF'] : ['EPUB', 'PDF', 'TXT', 'HTML'];
  return ['FLB', b.fmt, ...conv.filter(f => f !== b.fmt)];
}
// What each format can carry for this book, with a line on how. (Absent: the format can't hold it.)
function shareCan(b, f) {
  const n = bookHls(b).length, orig = f === b.fmt;
  if (f === 'FLB') return {meta: 'Including your edits', rate: '', hl: n + ' highlight' + (n === 1 ? '' : 's') + ' and notes', ink: 'On the pages, as you drew them', bm: '', look: '', pos: 'Off by default'};
  if (f === 'PDF' && orig) return {meta: 'Your edited title and author in the file’s details', hl: 'As comments in the PDF, with your notes', ink: bookInk(b).some(k => /:o\d+$/.test(k)) ? 'Drawn on the pages, so any PDF app shows them' : 'Drawn on the pages (you haven’t drawn on this one yet)', bm: 'As the PDF’s bookmarks list'};
  if (orig) return {};
  if (f === 'PDF') return {meta: 'A cover page and the details', hl: 'Marked in the text, notes as comments', bm: 'As the PDF’s bookmarks list'};
  if (f === 'EPUB') return {meta: 'Details and cover', hl: 'Marked in the text, with your notes in a chapter at the end', bm: 'As a list of your saved places at the end'};
  if (f === 'HTML') return {meta: 'A cover and the details at the top', hl: 'Marked in the text, with your notes at the end', bm: 'As a list of your saved places at the end'};
  if (f === 'TXT') return {meta: 'The title and author at the top', hl: 'Your highlights and notes at the end', bm: 'Your saved places at the end'};
  return {};
}
const shareName = (b, ext) => ((b.t || 'Book').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 120) || 'Book') + '.' + ext;

function shareBookSheet(b) {
  if (!b) return;
  let cur = 'FLB'; const x = Object.assign({}, SHARE_ON);
  const ov = sheet('Share “' + b.t + '”', `<div class="shhead">${cover(b, 'xs')}<div><b>${esc(b.t)}</b><div class="muted sm">${esc(b.a)} · ${b.fmt} · ${b.size}</div></div></div><div id="sbody"></div>`);
  const body = $('#sbody', ov);
  const draw = () => {
    const fs = shareFormats(b), can = shareCan(b, cur), keys = Object.keys(SHARE_EXTRAS).filter(k => k in can);
    const desc = f => f === b.fmt ? 'The original file. Best for other reading apps' : f === 'FLB' ? SHARE_FMTS.FLB[1] : SHARE_FMTS[f][1] + ' · made when you share';
    morphTo(body, `<div class="group sfmt"><h3>Format</h3>
      ${fs.map(f => `<label class="row sfrow ${f === cur ? 'on' : ''}"><input type="radio" name="sfmt" value="${f}" ${f === cur ? 'checked' : ''} data-sfmt="${f}"><span class="grow"><b>${SHARE_FMTS[f][0]}${f === 'FLB' ? ' <span class="pill acc">For FluidLibrary</span>' : ''}${f === b.fmt ? ' <span class="pill ok">Recommended</span> <span class="pill">Original</span>' : ''}</b><small>${desc(f)}</small></span><span class="muted xs">${f === b.fmt || f === 'FLB' ? b.size : ''}</span></label>`).join('')}</div>
      <div class="group"><h3>What goes with it</h3>
        ${keys.length ? keys.map(k => `<label class="row"><span class="grow">${SHARE_EXTRAS[k][0]}<small>${esc(can[k] || SHARE_EXTRAS[k][1])}</small></span><input type="checkbox" class="sw" data-sx="${k}" ${x[k] ? 'checked' : ''}></label>`).join('')
          : `<p class="muted sm">${cur === b.fmt ? 'The file goes exactly as you added it. To send your notes and highlights with it, pick FluidLibrary book' + (b.fmt === 'PDF' || b.fmt === 'CBZ' ? '' : ', or a format made fresh like EPUB') + '.' : 'This format holds only the words.'}</p>`}
        ${cur === b.fmt && keys.some(k => x[k]) ? '<p class="muted xs">Added to a copy. Your own file isn’t changed.</p>' : ''}
        ${cur === 'PDF' && keys.length ? `<p class="muted xs">${can.ink ? 'Drawings, highlights and comments' : 'Highlights and comments'} show in Adobe, Preview, Edge, Chrome and phone PDF apps.${can.ink ? '' : ' Drawings only go with a book that was a PDF to begin with, since the pages here are new.'}</p>` : ''}
        ${cur === 'EPUB' ? '<p class="muted xs">EPUB has no standard for drawings, so they stay with you.</p>' : ''}</div>
      <div class="group"><h3>Send</h3><div class="sfbtns"><button class="btn" data-sfsave>${ico('dl', 16)}Save to…</button>${API.canShareFiles() ? `<button class="btn pri" data-sfshare>${ico('share', 16)}Share…</button>` : ''}</div>
        <p class="muted xs">${API.canShareFiles() ? 'Share opens your device’s share menu (messages, mail, Drive, Bluetooth…). ' : ''}Save puts the file in a folder you pick.${cur === 'FLB' ? ' Your friend opens it in FluidLibrary and it lands in their library with everything you picked.' : ''}</p>
        <div class="sfprog" hidden><span class="bar"><i style="width:0"></i></span><small class="muted xs">Making the file…</small></div></div>`);
  };
  body.addEventListener('change', e => { const t = e.target; if (t.dataset.sfmt) { cur = t.dataset.sfmt; draw(); } if (t.dataset.sx) { x[t.dataset.sx] = t.checked; draw(); } });
  body.addEventListener('click', async e => {
    const btn = e.target.closest('[data-sfsave],[data-sfshare]'); if (!btn) return; e.stopPropagation();
    const pr = $('.sfprog', body), bar = $('.sfprog i', body); pr.hidden = false; $$('.sfbtns .btn', body).forEach(z => { z.disabled = true; });
    const opts = Object.fromEntries(Object.keys(shareCan(b, cur)).map(k => [k, !!x[k]]));
    try {
      const file = await makeShareFile(b, cur, opts, p => { bar.style.width = Math.round(p * 100) + '%'; });
      if (btn.dataset.sfshare != null) { await API.shareFiles([file]); closeOv(ov); }
      else { const n = await API.saveFiles([file]); if (n) { closeOv(ov); toast('Saved ' + file.name); } }
    } catch (err) { if (!/abort|cancel/i.test(String(err && (err.name || err.message || err)))) toast("Couldn't make the file: " + (err.message || err)); }
    if (ov.isConnected) { pr.hidden = true; $$('.sfbtns .btn', body).forEach(z => { z.disabled = false; }); }
  });
  draw();
}

// A picture's bytes from its data: or blob: URL (the app's security rules don't allow fetching data: URLs).
async function imgBytes(u) {
  const m = /^data:([^;,]+)(;base64)?,(.*)$/.exec(u || '');
  if (m) return {type: m[1], data: m[2] ? Uint8Array.from(atob(m[3]), c => c.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(m[3]))};
  if (/^blob:/.test(u || '')) { try { const bl = await (await fetch(u)).blob(); return {type: bl.type || 'image/jpeg', data: new Uint8Array(await bl.arrayBuffer())}; } catch {} }
  return null;
}
// Everything the converter needs, read from the stored file (not the open reader).
async function exportSource(b, o, prog) {
  const out = {title: b.t, authors: b.authors && b.authors.length ? b.authors : [], language: b.lang || '', description: o.meta ? b.blurb || '' : '', chapters: [], cover: null, notes: null, marks: null, bookmarks: null};
  if (o.meta && b.img) out.cover = await imgBytes(b.img);
  const titles = [];
  if (b.fmt === 'PDF') {
    const doc = await API.openPdf(b.hash, async () => { const z = await API.storage.loadBook(b.hash); if (!z) throw new Error("This book's file isn't on this device"); return z; });
    for (let from = 1; from <= doc.numPages; from += 10) {
      const to = Math.min(doc.numPages, from + 9), blocks = await API.reflow(doc, from, to);
      out.chapters.push({html: blocks.map(z => { const t = esc(z.text); return z.kind === 'h' ? (CHAPTER_RE.test(z.text) ? `<h2>${t}</h2>` : `<h3>${t}</h3>`) : z.kind === 'c' ? `<p class="center">${t.replace(/\n/g, '<br>')}</p>` : z.kind === 'hr' ? '<hr>' : z.kind === 'li' ? `<li>${t}</li>` : `<p>${t}</p>`; }).join('')});
      titles.push('Pages ' + from + '–' + to);
      prog && prog(to / doc.numPages * .6);
    }
  } else {
    const f = await API.bookFile(b.hash, b.path || 'book.' + (ORIG_EXT[b.fmt] || 'bin')), info = JSON.parse(f.info());
    const tocAt = new Map((info.toc || []).filter(t => !t.depth).map(t => [t.chapter, t.title]));
    for (let i = 0; i < info.chapters.length; i++) {
      const c = JSON.parse(f.chapter(i)); out.chapters.push({title: tocAt.get(i) || '', html: c.html, path: c.path}); titles.push(tocAt.get(i) || 'Part ' + (i + 1));
      prog && prog(i / info.chapters.length * .4);
    }
    out.resource = async (src, path) => { const p = path ? joinPath(path, src.split('#')[0]) : src; try { return {type: f.resourceType(p), data: f.resource(p)}; } catch { return null; } };
  }
  if (o.hl) {
    out.notes = bookHls(b).map(h => ({quote: h.text || '', note: h.note || '', chapter: h.where || ''})).filter(n => n.quote);
    out.marks = bookHls(b).map(h => ({ch: h.ch || 0, text: h.text || '', note: h.note || '', color: h.color})).filter(m => m.text);
  }
  if (o.bm) out.bookmarks = bookBms(b).map(m => ({ch: m.loc && m.loc.ch != null ? m.loc.ch : m.loc && m.loc.opage != null ? Math.floor(m.loc.opage / 10) : 0, label: m.where || titles[(m.loc && m.loc.ch) || 0] || 'Saved place', note: m.note || ''}));
  return out;
}

// The FluidLibrary book: a zip with the original file and fluidlibrary.json (what was picked).
async function flbookFile(b, o) {
  const data = await API.storage.loadBook(b.hash); if (!data) throw new Error("This book's file isn't on this device. Import it again to share it.");
  const rec = API.call('list', {kind: 'book'}).find(e => e.id === b.id) || {};
  const pick = keys => Object.fromEntries(keys.filter(k => rec[k] != null).map(k => [k, rec[k]]));
  const j = {fluidlibrary: 'book', version: 1, file: 'book.' + (ORIG_EXT[b.fmt] || 'bin'), name: rec.name || '', format: b.fmt,
    details: o.meta ? pick(['title', 'authors', 'series', 'series_index', 'publisher', 'year', 'language', 'isbn', 'description', 'genre', 'colors']) : null,
    personal: o.rate ? pick(['rating', 'tags', 'shelves', 'fav']) : null,
    highlights: o.hl ? bookHls(b).map(h => { const c = Object.assign({}, h); delete c.id; delete c.book; return c; }) : null,
    bookmarks: o.bm ? bookBms(b).map(m => { const c = Object.assign({}, m); delete c.id; delete c.book; return c; }) : null,
    drawings: o.ink ? Object.fromEntries(bookInk(b).map(k => [k.slice(b.id.length + 1), S.ink[k]])) : null,
    look: o.look ? S.bookR[b.id] || null : null,
    position: o.pos ? {locator: b.locator || null, progress: b.prog || 0} : null};
  const files = [[j.file, data], ['fluidlibrary.json', new TextEncoder().encode(JSON.stringify(j))]];
  const cv = o.meta && b.img ? await imgBytes(b.img) : null;
  if (cv) { files.push(['cover', cv.data]); j.cover = 'cover'; j.coverType = cv.type; files[1][1] = new TextEncoder().encode(JSON.stringify(j)); }
  return {name: shareName(b, 'flbook'), data: await API.zipFiles(files), type: 'application/octet-stream'};
}

// The file to share, made now.
async function makeShareFile(b, fmt, o, prog) {
  if (fmt === 'FLB') return flbookFile(b, o);
  if (fmt === b.fmt) {
    let data = await API.storage.loadBook(b.hash); if (!data) throw new Error("This book's file isn't on this device. Import it again to share it.");
    if (fmt === 'PDF' && (o.meta || o.hl || o.ink || o.bm)) {
      const ink = {}; if (o.ink) bookInk(b).forEach(k => { const m = /:o(\d+)$/.exec(k); if (m) ink[+m[1]] = S.ink[k]; });
      data = await API.annotatePdf(data, {title: o.meta ? b.t : '', authors: o.meta ? b.authors : [], ink,
        comments: o.hl ? bookHls(b).filter(h => h.text).map(h => ({page: (h.ch || 0) * 10, text: '“' + h.text + '”' + (h.note ? '\n\n' + h.note : '')})) : [],
        bookmarks: o.bm ? bookBms(b).map(m => ({page: m.loc && m.loc.opage != null ? m.loc.opage : ((m.loc && m.loc.ch) || 0) * 10, label: (m.where || 'Saved place') + (m.note ? ' · ' + m.note : '')})) : []});
    }
    return {name: shareName(b, ORIG_EXT[b.fmt] || 'bin'), data, type: SHARE_FMTS[fmt] ? SHARE_FMTS[fmt][3] : 'application/octet-stream'};
  }
  const src = await exportSource(b, o, prog);
  const data = await API.convertBook(src, fmt); prog && prog(1);
  return {name: shareName(b, SHARE_FMTS[fmt][2]), data, type: SHARE_FMTS[fmt][3]};
}

/* ---------- opening a FluidLibrary book someone shared ---------- */
async function unzipStored(bytes) {
  const out = {}; const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let o = 0;
  while (o + 30 <= bytes.length && d.getUint32(o, true) === 0x04034b50) {
    const method = d.getUint16(o + 8, true), csize = d.getUint32(o + 18, true), nlen = d.getUint16(o + 26, true), xlen = d.getUint16(o + 28, true);
    const name = new TextDecoder().decode(bytes.subarray(o + 30, o + 30 + nlen)), start = o + 30 + nlen + xlen, raw = bytes.subarray(start, start + csize);
    out[name] = method === 0 ? raw : method === 8 ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : null;
    o = start + csize;
  }
  return out;
}
const isFlbook = f => /\.flbook$/i.test(f.name);
async function importFlbook(f) {
  const z = await unzipStored(new Uint8Array(await f.arrayBuffer())), j = z['fluidlibrary.json'] && JSON.parse(new TextDecoder().decode(z['fluidlibrary.json']));
  if (!j || j.fluidlibrary !== 'book' || !z[j.file]) throw new Error("This isn't a FluidLibrary book");
  const imp = await API.readFile(new File([z[j.file]], j.name || j.file));
  const det = j.details || {}, per = j.personal || {}, edits = {};
  ['title', 'authors', 'series', 'series_index', 'publisher', 'year', 'language', 'isbn', 'description', 'genre', 'colors'].forEach(k => { if (det[k] != null) edits[k] = det[k]; });
  ['rating', 'tags', 'shelves', 'fav'].forEach(k => { if (per[k] != null) edits[k] = per[k]; });
  if (z.cover && j.cover) { const bl = new Blob([z.cover], {type: j.coverType || 'image/jpeg'}); try { edits.cover = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(bl); }); } catch {} }
  let id = imp.duplicate, merged = !!id;
  if (!id) id = await API.addImported(imp, edits);
  loadData();
  // their notes, marks and drawings join the book (yours stay; the same highlight isn't added twice)
  (j.highlights || []).forEach(h => { if (!S.hl.some(x => x.book === id && x.ch === h.ch && x.a === h.a && x.b === h.b)) S.hl.push(Object.assign({}, h, {id: uid(), book: id})); });
  (j.bookmarks || []).forEach(m => { if (!S.bms.some(x => x.book === id && JSON.stringify(x.loc) === JSON.stringify(m.loc))) S.bms.push(Object.assign({}, m, {id: uid(), book: id})); });
  Object.entries(j.drawings || {}).forEach(([k, strokes]) => { const key = id + ':' + k; S.ink[key] = [...(S.ink[key] || []), ...(strokes || [])]; });
  if (j.look && !S.bookR[id]) S.bookR[id] = j.look;
  save('hl'); save('bms'); save('ink'); save('bookR');
  if (j.position && j.position.locator && !merged) { try { API.call('progress', {id, fraction: j.position.progress || 0, locator: j.position.locator}); } catch {} }
  loadData(); render(true);
  toast(merged ? 'Added their notes and highlights to your copy' : '“' + (edits.title || imp.meta.title) + '” added with everything that came with it', 'Open', () => openBookPage(id));
  return id;
}
function openBookPage(id) { go('book-' + id); }
