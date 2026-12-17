/* ---------- book page ---------- */
const sessions = b => b.prog ? [['Today', 18, 'Phone'], ['Yesterday', 42, 'Desktop'], ['Dec 6', 25, 'Tablet'], ['Dec 4', 61, 'Desktop']].slice(0, b.prog === 1 ? 4 : 3) : [];
function seriesOf(b) { return b.series ? allBooks().filter(x => x.series && x.series[0] === b.series[0]).sort((x, y) => x.series[1] - y.series[1]) : []; }
function progLine(b) {
  if (b.prog === 1) return `Finished on ${b.last.toLocaleDateString('en-US', {month:'long', day:'numeric'})} · read once`;
  if (!b.prog) return `Not started · about ${fmtMin(b.pages * 1.55)} to read`;
  return `${Math.round(b.prog * 100)}% · page ${Math.round(b.pages * b.prog)} of ${b.pages} · ${fmtMin(b.pages * (1 - b.prog) * 1.55)} left · last read today on your phone`;
}
views.book = id => {
  const b = byId(id); if (!b) return views.library();
  const ser = seriesOf(b), by = allBooks().filter(x => x.a === b.a && x.id !== b.id), sim = allBooks().filter(x => x.genre === b.genre && x.a !== b.a).concat(allBooks().filter(x => x.moods.some(m => b.moods.includes(m)) && x.genre !== b.genre && x.id !== b.id)).slice(0, 8);
  const hls = S.hl.filter(h => h.book === b.id), bms = S.bms.filter(x => x.book === b.id);
  const fact = (l, v) => `<div class="fact"><small>${l}</small><b title="${esc(v)}">${esc(v)}</b></div>`;
  const st = status(b);
  return {title: b.t, tclass: 'hide-sm', back: 'library', search: false,
    actions: `<button class="ib" data-share="${b.id}" aria-label="Share">${ico('share')}</button><button class="ib" data-edit="${b.id}" aria-label="Edit details">${ico('edit')}</button><button class="ib" data-act="bookmore" data-id="${b.id}" aria-label="More">${ico('more')}</button>`,
    body: `<div class="bk">
    <div><div class="cvbox">${cover(b)}</div>
      <div class="acts"><button class="btn pri lg" data-read="${b.id}">${ico('book', 18)}${b.prog > 0 && b.prog < 1 ? 'Continue' : b.prog === 1 ? 'Read again' : 'Start reading'}</button>${b.audio ? `<button class="btn lg" data-listen="${b.id}" aria-label="Listen">${ico('head', 18)}<span class="hide-sm">Listen</span></button>` : ''}</div>
      <div class="acts" style="margin-top:8px"><button class="btn sm ghost ${b.fav ? 'favon' : ''}" data-act="fav" style="min-width:15.4em;justify-content:flex-start" data-id="${b.id}" aria-pressed="${!!b.fav}">${b.fav ? `<svg class="i" viewBox="0 0 24 24" width="16" height="16" style="fill:currentColor">${P.star}</svg>Remove from favorites` : `${ico('star', 16)}Add to favorites`}</button><button class="btn sm ghost" data-share="${b.id}">${ico('share', 16)}Share</button><button class="btn sm ghost" data-edit="${b.id}">${ico('edit', 16)}Edit details</button><button class="btn sm ghost" data-act="bookdesign" data-id="${b.id}">${ico('bm', 16)}Bookmark style</button></div></div>
    <div>
      <div class="head">${b.series ? `<a class="pill acc" href="#series" style="text-decoration:none">${esc(b.series[0])} · book ${b.series[1]} of ${ser.length}</a>` : `<span class="pill">${esc(b.genre)}</span>`}
      <h1 style="margin-top:10px">${esc(b.t)}</h1><div class="by">by <a data-author="${esc(b.a)}">${esc(b.a)}</a></div>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:6px"><span class="stars" role="group" aria-label="Your rating">${[1,2,3,4,5].map(i => `<button data-rate="${i}" data-id="${b.id}" aria-label="Rate ${i} star${i > 1 ? 's' : ''}">${i <= b.rating ? '★' : '☆'}</button>`).join('')}</span>
        <button class="btn sm ghost" data-act="statusmenu" data-id="${b.id}">${ico(st === 'Finished' ? 'check' : 'book', 16)}${st}${ico('chevd', 14)}</button></div></div>
      ${progBlock(b)}
      <div class="facts">${b.scan ? fact('Text', S.ocr[b.id] ? 'Recognized on this device' : 'Scanned pages, no text yet') : ''}${fact('Opens in', S.bookR[b.id] ? rSummary(S.bookR[b.id]) + ' (this book)' : 'Your defaults')}${fact('Format', b.fmt + ' · ' + b.size)}${fact('Length', b.pages + ' pages')}${fact('Reading time', fmtMin(b.pages * 1.55))}${fact('Published', b.year + ' · ' + b.pub)}${fact('Language', b.lang)}${fact('Sharing', b.drm ? 'DRM: notes only' : 'DRM-free')}${fact('Added', b.added.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}))}${b.audio ? fact('Audiobook', 'Paired · 11 h 20 min') : fact('Audiobook', 'None paired')}</div>
      <h2>About this book</h2><p class="blurb">${esc(b.blurb)}</p>
      <div class="sm muted" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${esc(b.src)}<button class="btn sm ghost" data-edit="${b.id}">Edit</button><button class="btn sm ghost" data-act="isbn" data-id="${b.id}">Look up by ISBN</button></div>
      <div class="tags" style="margin-top:12px">${b.tags.map(t => `<span class="pill">${esc(t)}</span>`).join('')}<button class="pill" data-edit="${b.id}" style="cursor:pointer">${ico('plus', 12)}Tag</button></div>
      ${ser.length ? `<div class="secthead"><h2>${esc(b.series[0])}</h2><span class="muted sm">${ser.length} books · reading order</span></div><div class="series">${ser.map(x => `<button class="it ${x.id === b.id ? 'cur' : ''}" data-book="${x.id}"><span class="num">${x.series[1]}</span>${cover(x)}<span style="flex:1;min-width:0"><b>${esc(x.t)}</b><br><span class="muted sm">${x.year} · ${x.pages} pages</span></span>${x.prog === 1 ? '<span class="pill ok">Read</span>' : x.prog > 0 ? `<span class="pill acc">${Math.round(x.prog * 100)}%</span>` : x.id === b.id ? '' : ser.some(y => y.series[1] === x.series[1] - 1 && y.prog > 0) ? '<span class="pill">Up next</span>' : ''}</button>`).join('')}</div>` : ''}
      <div class="secthead"><h2>Your notes</h2><span class="muted sm">${hls.length} highlight${hls.length !== 1 ? 's' : ''} · ${bms.length} bookmark${bms.length !== 1 ? 's' : ''}</span><span class="grow"></span>${hls.length ? `<button class="btn sm ghost" data-act="exportmd" data-id="${b.id}">Export Markdown</button>` : ''}</div>
      ${hls.length ? hls.slice(0, 3).map(h => `<div class="hlq" style="border-color:${{y:'#f5c400',g:'#3ca460',b:'#3d82f0',p:'#e8508f'}[h.color]}">${esc(hlText(h))}${h.note ? `<small>Note: ${esc(h.note)}</small>` : ''}</div>`).join('') : '<p class="muted">Highlights, notes and drawings you make while reading show up here.</p>'}
      ${bms.length ? `<div class="bmlist" style="margin-top:10px">${bms.map(bmItem).join('')}</div>` : ''}
      ${by.length ? `<div class="secthead"><h2>More by ${esc(b.a)}</h2></div><div class="hscroll">${by.map(mini).join('')}</div>` : ''}
      <div class="secthead"><h2>Similar books</h2></div><div class="hscroll">${sim.map(mini).join('')}</div>
      <div class="secthead"><h2>Details</h2></div>
      <dl class="meta"><dt>Title</dt><dd>${esc(b.t)}</dd><dt>Author</dt><dd>${esc(b.a)}</dd><dt>Series</dt><dd>${b.series ? esc(b.series[0]) + ', book ' + b.series[1] : '·'}</dd><dt>Publisher</dt><dd>${esc(b.pub)}, ${b.year}</dd><dt>ISBN</dt><dd>${b.isbn}</dd><dt>Language</dt><dd>${b.lang}</dd><dt>Pages and words</dt><dd>${b.pages} pages · about ${b.words.toLocaleString()} words</dd><dt>File</dt><dd>${b.fmt}, ${b.size} · ${esc(bookPath(b))}</dd><dt>Info file</dt><dd>fluidlibrary.json next to it, updated 2 minutes ago <button class="btn sm ghost" data-act6="lffolder" data-id="${b.id}">Show</button></dd><dt>DRM</dt><dd>${b.drm ? 'Protected: only notes and bookmarks can be shared' : 'None: the full book can be shared'}</dd><dt>Identifiers</dt><dd>Calibre #${200 + b.id} · Open Library OL${9000 + b.id}W</dd></dl>
      ${historyCard(b)}
    </div></div>`};
};
const hlText = h => { const w = words(); return w.slice(h.a, h.b + 1).join(' '); };
let _words = null;
function words() { if (!_words) _words = CH.filter(p => !Array.isArray(p)).join(' ').split(/\s+/); return _words; }
function bmItem(m) {
  const b = byId(m.book), d = design(m.design);
  return `<button class="bmitem" data-gobm="${m.id}">${bmSvg(d, 60, 180)}<span style="width:44px;flex:none">${cover(b)}</span><span style="flex:1;min-width:0"><b>${esc(b.t)}</b><br><span class="sm muted">${esc(m.where)} · ${esc(m.at)}</span>${m.note ? `<br><span class="sm">${esc(m.note)}</span>` : ''}</span>${ico('chevr', 18)}</button>`;
}

/* ---------- lift: spine to book page ---------- */
function flyEl(b, W, H, D) {
  const f = document.createElement('div'); f.className = 'fly';
  f.style.cssText = `width:${W}px;height:${H}px;--w:${W}px;--d:${D}px`;
  f.innerHTML = `<div class="f front">${cover(b)}</div><div class="f sp" style="background:linear-gradient(90deg,${b.c[0]},${b.c[1]},${b.c[0]})"></div><div class="f pg"></div>`;
  app().appendChild(f); return f;
}
const pose = (x, y, ry, s, extra = '') => `translate(${x}px,${y}px) ${extra} rotateY(${ry}deg) scale(${s})`;
function openBook(id, from) {
  const b = byId(id);
  if (!from || !from.classList.contains('spine') || !animOn('lift')) return go('book-' + id);
  const pr = app().getBoundingClientRect(), sr = from.getBoundingClientRect();
  const W = phone() ? 150 : 300, H = W * 1.5, D = Math.max(14, Math.min(46, b.pages / 14)) * (W / 300);
  const cx = sr.left - pr.left + sr.width / 2 - W / 2, cy = sr.top - pr.top + sr.height / 2 - H / 2, s0 = sr.height / H;
  const f = flyEl(b, W, H, D); from.classList.add('lift');
  const k = turnSpeed() / .34;
  const a1 = f.animate([{transform: pose(cx, cy, 90, s0)}, {transform: pose(cx, cy - 46, 55, s0 * 1.15, 'translateZ(60px)')}], {duration: 260 * k, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards'});
  let started = false;
  const fin = () => { if (!f.isConnected) return; f.remove(); const t = $('.bk .cvbox .cv'); if (t) t.style.visibility = ''; };
  setTimeout(() => { a1.onfinish && a1.onfinish(); setTimeout(fin, 560 * k + 400); }, 260 * k + 300);
  a1.onfinish = () => {
    if (started) return; started = true;
    go('book-' + id);
    requestAnimationFrame(() => {
      const t = $('.bk .cvbox .cv'); if (!t) { f.remove(); return; }
      const tr = t.getBoundingClientRect(); t.style.visibility = 'hidden';
      const tx = tr.left - pr.left + tr.width / 2 - W / 2, ty = tr.top - pr.top + tr.height / 2 - H / 2, ts = tr.width / W;
      const a2 = f.animate([{transform: pose(cx, cy - 46, 55, s0 * 1.15, 'translateZ(60px)')}, {transform: pose((cx + tx) / 2, (cy + ty) / 2 - 40, 18, (s0 + ts) / 1.6, 'translateZ(120px)'), offset: .55}, {transform: pose(tx, ty, 0, ts)}], {duration: 560 * k, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards'});
      a2.onfinish = () => { t.style.visibility = ''; f.remove(); };
    });
  };
}

/* ---------- open: cover to full-size open book to reader ---------- */
function openRead(id, from, opts = {}) {
  const b = byId(id);
  if (!animOn('open') || !from) return openReader(b, opts);
  const pr = app().getBoundingClientRect(), sr = from.getBoundingClientRect();
  const aw = pr.width, ah = pr.height, ph = aw <= 760;
  let H = ah * .84, W = H * .66; if (!ph && W * 2 > aw * .94) { W = aw * .47; H = W / .66; } if (ph) { W = Math.min(aw * .78, W); H = W / .66; }
  const op = document.createElement('div'); op.className = 'opener';
  const first = CH.slice(0, 3).map(p => Array.isArray(p) ? `<h3 style="margin:0 0 10px;font-size:${W / 16}px">${esc(p[1])}</h3>` : `<p style="margin:0 0 8px;font-size:${W / 28}px;text-align:justify;line-height:1.55">${esc(p)}</p>`).join('');
  op.innerHTML = `<div class="ob" style="width:${W}px;height:${H}px"><div class="pages" style="align-content:start;text-align:left;padding:9% 10%">${first}</div><span class="edge"></span><div class="hinge" style="--endp:${b.c[0]}"><div class="f">${cover(b)}</div><div class="f endp"></div></div></div>`;
  app().appendChild(op);
  const ob = op.querySelector('.ob'), hinge = op.querySelector('.hinge');
  const k = turnSpeed() / .34;
  const x0 = sr.left - pr.left + sr.width / 2 - W / 2, y0 = sr.top - pr.top + sr.height / 2 - H / 2, s0 = sr.width / W;
  const xc = aw / 2 - W / 2, yc = ah / 2 - H / 2;
  const xo = ph ? xc + W * .02 : xc + W / 2, so = ph ? Math.max(aw / W, ah / H) * 1.02 : 1.04;
  requestAnimationFrame(() => op.classList.add('dim'));
  const a1 = ob.animate([{transform: `translate(${x0}px,${y0}px) scale(${s0})`}, {transform: `translate(${xc}px,${yc}px) rotateY(-14deg) rotateX(4deg) scale(1)`, offset: .75}, {transform: `translate(${xc}px,${yc}px) rotateY(-6deg) scale(1)`}], {duration: 520 * k, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards'});
  let phase = 0;
  const step2 = () => {
    if (phase) return; phase = 1;
    hinge.animate([{transform: 'rotateY(0)'}, {transform: 'rotateY(-180deg)'}], {duration: 760 * k, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards'});
    const a2 = ob.animate([{transform: `translate(${xc}px,${yc}px) rotateY(-6deg) scale(1)`}, {transform: `translate(${xo}px,${yc}px) rotateY(0) scale(1)`, offset: .7}, {transform: `translate(${xo}px,${yc}px) scale(${so})`}], {duration: 980 * k, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards'});
    a2.onfinish = done; setTimeout(done, 980 * k + 400);
  };
  const done = () => { if (phase === 2) return; phase = 2; openReader(b, opts); R.el.animate([{opacity: 0}, {opacity: 1}], {duration: 220, easing: 'ease-out'}); setTimeout(() => op.remove(), 230); };
  a1.onfinish = step2; setTimeout(step2, 520 * k + 300);
}

/* ---------- edit details ---------- */
function editSheet(id) {
  const b = byId(id);
  const ov = sheet('Edit details', `<div style="display:flex;gap:14px;align-items:flex-end;margin:10px 0 6px"><div style="width:90px">${cover(b)}</div><div style="display:grid;gap:6px"><label class="btn sm">${ico('edit', 16)}Choose image<input type="file" accept="image/*" hidden data-coverpick></label><button class="btn sm ghost" data-act="covers" data-id="${b.id}">Find covers online</button></div></div>
    <div style="display:grid;gap:12px;margin-top:12px">
    <label class="fld"><span>Title</span><input type="text" id="e-t" value="${esc(b.t)}"></label>
    <label class="fld"><span>Author</span><input type="text" id="e-a" value="${esc(b.a)}"></label>
    <div style="display:grid;grid-template-columns:1fr 90px;gap:10px"><label class="fld"><span>Series</span><input type="text" id="e-s" value="${esc(b.series ? b.series[0] : '')}" placeholder="Not in a series"></label><label class="fld"><span>Number</span><input type="number" id="e-n" value="${b.series ? b.series[1] : ''}"></label></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="fld"><span>Publisher</span><input type="text" value="${esc(b.pub)}"></label><label class="fld"><span>Year</span><input type="number" value="${b.year}"></label></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="fld"><span>ISBN</span><input type="text" value="${b.isbn}"></label><label class="fld"><span>Language</span><input type="text" value="${b.lang}"></label></div>
    <label class="fld"><span>Category</span>${catSelect('id="e-g"', b.genre)}</label>
    <label class="fld"><span>Tags, separated by commas</span><input type="text" id="e-tags" value="${esc(b.tags.join(', '))}"></label>
    <label class="fld"><span>Blurb</span><textarea id="e-bl" rows="6">${esc(b.blurb)}</textarea></label>
    <div class="row" style="border:0">${ico('globe')}<span class="grow">Fill in blanks from Open Library<small>You'll see every change first. Anything you wrote stays unless you tick it.</small></span><button class="btn sm" data-act="fetchmeta" data-id="${b.id}">Look up</button></div></div>`,
    {foot: `<button class="btn ghost" data-sclose3>Cancel</button><button class="btn pri" data-savemeta="${b.id}">Save</button>`});
  ov.querySelector('[data-sclose3]').onclick = () => closeOv(ov);
}
function fetchMeta(id) {
  const b = byId(id);
  sheet('Found on Open Library', `<p class="muted sm">ISBN ${b.isbn}. Tick what to replace. Fields you edited yourself start unticked.</p>
    ${[['Blurb', b.blurb.slice(0, 70) + '…', 'A cartographer\'s apprentice inherits a lantern that reveals roads not yet built…', b.src === 'Written by you'], ['Cover', 'Current cover', 'Higher resolution cover (1600 × 2400)', false], ['Subjects', b.tags.join(', '), 'Maps, Harbors, Coming of age', false], ['Published', String(b.year), b.year + ' (first edition)', false]].map(([f, a, c, mine]) => `<label class="row" style="align-items:flex-start"><input type="checkbox" ${mine ? '' : 'checked'} style="margin-top:4px;width:18px;height:18px"><span class="grow"><b>${f}</b>${mine ? ' <span class="pill warn">You wrote this</span>' : ''}<small>Now: ${esc(a)}</small><small>New: ${esc(c)}</small></span></label>`).join('')}`,
    {center: true, foot: `<button class="btn ghost" data-sclose4>Keep everything</button><button class="btn pri" data-act="applymeta">Replace ticked</button>`}).querySelector('[data-sclose4]').onclick = () => closeOv();
}

/* ---------- sharing ---------- */
function qrSvg(seed) {
  let s = '';
  for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) {
    const fin = (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17);
    const fx = x > 17 ? x - 18 : x, fy = y > 17 ? y - 18 : y;
    const on = fin ? (fx === 0 || fy === 0 || fx === 6 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5)) : hash(x * 31 + y * 7 + seed) > .52;
    if (on) s += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return `<svg class="qr" viewBox="0 0 25 25" fill="#000" role="img" aria-label="Share code">${s}</svg>`;
}
/* round 9b: one Share sheet. Pick the format, then what goes with it: each format offers only what it
   can really hold. The FluidLibrary format carries everything, so it opens for a friend exactly as
   it looks for you. */
const SHARE_FMTS = {
  FLB: ['FluidLibrary book', 'For people using FluidLibrary: opens exactly the way it looks for you, with everything you pick below', 'flbook'],
  EPUB: ['EPUB', 'The standard ebook format: opens in almost every reading app', 'epub'],
  PDF: ['PDF', 'Fixed pages that look the same everywhere: good for printing', 'pdf'],
  TXT: ['Plain text', 'Just the words, for any device or editor', 'txt'],
  HTML: ['Web page', 'One file that opens in any browser', 'html'],
  CBZ: ['CBZ comic', 'The pages as pictures, for comic readers', 'cbz'],
};
// what each format can carry, and how
const SHARE_EXTRAS = {
  file:   ['The book file', 'The book itself'],
  meta:   ['Details and cover', 'Title, author, series, blurb and cover, with your edits'],
  rate:   ['Your rating, tags and shelves', ''],
  hl:     ['Highlights and notes', ''],
  ink:    ['Drawings', 'What you drew on the pages'],
  bm:     ['Bookmarks', 'Your saved places in the book'],
  design: ['Your bookmark design', ''],
  look:   ['How it looks', 'Font, size, page color and layout you set for this book'],
  pos:    ['Where you are', 'Your place in the book'],
};
function shareCan(b, f) {
  const orig = f === b.fmt, pdfBook = b.fmt === 'PDF';
  if (f === 'FLB') return {file: 'The original ' + b.fmt + ' file (' + b.size + ')', meta: 'Including your edits', rate: '', hl: S.hl.filter(h => h.book === b.id).length + ' highlights and notes', ink: 'On the pages, as you drew them', bm: '', design: design(S.defDesign).name, look: '', pos: 'Off by default'};
  if (f === 'PDF') return {meta: orig ? 'Your edited title and author in the file’s details' : 'A cover page and the details', hl: orig ? 'As real PDF highlights and comments, so any PDF app shows them' : 'Marked in the text, notes as comments', ink: orig || pdfBook ? 'As PDF drawings on the pages' : null, bm: 'As the PDF’s bookmarks list'};
  if (f === 'EPUB') return {meta: orig ? 'Your edits to the details and cover' : 'Details and cover', hl: 'Marked in the text, with your notes in a chapter at the end', bm: 'As a list of your saved places at the end'};
  if (f === 'HTML') return {meta: 'A cover and the details at the top', hl: 'Marked in the text, with your notes at the end', bm: 'As links to your saved places'};
  if (f === 'TXT') return {meta: 'The title and author at the top', hl: 'Your highlights and notes at the end'};
  if (f === 'CBZ') return {meta: orig ? 'Your edits, in the comic’s info file' : 'Details'};
  return {};
}
const SHARE_ON = {file: true, meta: true, rate: true, hl: true, ink: true, bm: true, design: true, look: true, pos: false};
function shareFormats(b) {
  const conv = b.fmt === 'CBZ' ? ['PDF'] : ['EPUB', 'PDF', 'TXT', 'HTML'];
  return ['FLB', b.fmt, ...conv.filter(f => f !== b.fmt)];
}
function shareBody(b) {
  const fs = shareFormats(b), cur = S.shareFmt && fs.includes(S.shareFmt) ? S.shareFmt : 'FLB', can = shareCan(b, cur), x = S.shareX || (S.shareX = Object.assign({}, SHARE_ON));
  const desc = f => f === b.fmt ? 'The original file' + (b.drm ? ' (with its DRM)' : '') + '. Best for other reading apps' : f === 'FLB' ? SHARE_FMTS.FLB[1] : SHARE_FMTS[f][1] + ' · made when you share';
  const size = f => f === b.fmt ? b.size : f === 'FLB' ? b.size.replace(/[\d.]+/, n => (+n + .3).toFixed(1)) : f === 'TXT' ? '≈ 0.4 MB' : f === 'HTML' ? '≈ 0.6 MB' : '≈ ' + (b.fmt === 'CBZ' ? '24' : '1.2') + ' MB';
  const keys = Object.keys(SHARE_EXTRAS).filter(k => can[k] !== undefined && can[k] !== null);
  const added = keys.filter(k => x[k]).length;
  return `<div class="group sfmt"><h3>Format</h3>
    ${fs.map(f => `<label class="row sfrow ${f === cur ? 'on' : ''}"><input type="radio" name="sfmt" value="${f}" ${f === cur ? 'checked' : ''} data-sfmt="${f}"><span class="grow"><b>${SHARE_FMTS[f][0]}${f === 'FLB' ? ' <span class="pill acc">For FluidLibrary</span>' : ''}${f === b.fmt ? ' <span class="pill ok">Recommended</span> <span class="pill">Original</span>' : ''}</b><small>${desc(f)}</small></span><span class="muted xs">${size(f)}</span></label>`).join('')}</div>
    <div class="group"><h3>What goes with it</h3>
      ${keys.length ? keys.map(k => sw('sx.' + k, !!x[k], SHARE_EXTRAS[k][0], can[k] || SHARE_EXTRAS[k][1])).join('') : '<p class="muted sm">This format holds only the words.</p>'}
      ${cur === b.fmt && !added ? '<p class="muted xs">Nothing added: the file goes exactly as you added it.</p>' : cur === b.fmt ? '<p class="muted xs">Added to a copy. Your own file isn’t changed.</p>' : ''}
      ${cur !== 'FLB' ? `<p class="muted xs">${cur === 'PDF' ? (can.ink ? 'Drawings, highlights and comments' : 'Highlights and comments') + ' are standard PDF annotations: Adobe, Preview, Edge, Chrome and phone PDF apps all show them.' + (can.ink ? '' : ' Drawings only go with a PDF that was a PDF to begin with, since the pages here are new.') : cur === 'EPUB' ? 'EPUB has no standard for drawings or highlight colors, so highlights are marked in the text and your notes are a chapter at the end.' : 'Drawings can’t go in this format.'}</p>` : ''}</div>
    <div class="group"><h3>Send</h3><div class="sfbtns"><button class="btn" data-sfsave>${ico('dl', 16)}Save to…</button><button class="btn pri" data-sfshare>${ico('share', 16)}Share…</button></div>
      <p class="muted xs">Share opens your device's share menu (messages, mail, Drive, Bluetooth…). Save puts the file in a folder you pick.${cur === 'FLB' ? ' Your friend opens it in FluidLibrary and it lands in their library with everything you picked.' : ''}</p>
      ${cur === 'FLB' ? `<h4 class="vlang" style="margin-top:14px">Or send it straight to a friend</h4>${friends.map(f => `<div class="devrow"><span class="ic">${ico('user')}</span><span class="grow" style="flex:1"><b>${esc(f.n)}</b><br><span class="muted sm">${esc(f.d)}</span></span><button class="btn sm" data-sendto="${esc(f.n)}">Send</button></div>`).join('')}
      <div style="display:flex;gap:16px;align-items:center;padding:10px 0;flex-wrap:wrap">${qrSvg(b.id)}<div style="flex:1 1 180px" class="sm"><b>Or a one-time code</b><p class="muted">Scan in FluidLibrary on any device. Encrypted end to end; it expires in 24 hours and works once.</p><button class="btn sm" data-act="copylink">Copy link</button></div></div>` : ''}</div>`;
}
function shareSheet(id) {
  const b = byId(id);
  const ov = sheet('Share “' + b.t + '”', `<div style="display:flex;gap:14px;align-items:center;margin:8px 0 4px"><div style="width:56px">${cover(b)}</div><div><b>${esc(b.t)}</b><div class="muted sm">${b.fmt} · ${b.size} · ${b.drm ? 'DRM protected' : 'DRM-free'}</div></div></div>
    ${b.drm ? `<div class="banner warn" style="margin-top:10px">${ico('lock')}<div class="grow sm">This book has DRM. It can only be shared as it is, with its DRM still on, so your friend needs an app and account that can open it.</div></div>` : ''}
    <div id="sbody">${shareBody(b)}</div><p class="sm"><a href="#" data-act="howshare">How sharing works</a></p>`);
  const redraw = () => { $('#sbody', ov).innerHTML = shareBody(b); };
  ov.addEventListener('change', e => { const t = e.target; if (t.dataset.sfmt) { S.shareFmt = t.dataset.sfmt; redraw(); } if (t.dataset.sw && t.dataset.sw.startsWith('sx.')) { e.stopPropagation(); S.shareX[t.dataset.sw.slice(3)] = t.checked; redraw(); } }, true);
  ov.addEventListener('click', e => { const x = e.target.closest('[data-sfsave],[data-sfshare]'); if (!x) return; e.stopPropagation(); const f = $('.sfmt input:checked', ov).value, name = b.t + '.' + SHARE_FMTS[f][2];
    toast(x.dataset.sfsave != null ? 'Saved ' + name : 'Opened the share menu with ' + name); });
  return ov;
}
function howShare() {
  sheet('How sharing works', `<div class="flowpic"><div><b>1</b>Pick a book and what to include</div><div><b>2</b>Send to a linked friend or share a code</div><div><b>3</b>It's encrypted on your device</div><div><b>4</b>They tap Add, and it lands with your notes</div></div>
    <div class="steps">
      <div><span><b>Choose what goes with it.</b> The file, its details and blurb, your rating and tags, highlights and notes, drawings, and your bookmark design. Each one has its own switch.</span></div>
      <div><span><b>Send it the way you like.</b> To friends you've linked (on the same network, over Tailscale, or through your own FluidLibrary server), as a QR code, or as a one-time link. There's no FluidLibrary cloud in the middle.</span></div>
      <div><span><b>Any book can go in full.</b> DRM books are sent as they are, with the DRM still on, and only if you turn on the book file. Your notes and bookmarks attach to your friend's own copy, matched by ISBN or title.</span></div>
      <div><span><b>Private by design.</b> Everything is encrypted end to end, the link works once and expires in 24 hours, and you can see and revoke what you've shared in Settings › Sharing.</span></div>
      <div><span><b>Their copy is theirs.</b> Your friend's highlights stay separate from yours. Shared notes show with your name, and they can hide them.</span></div></div>`, {center: true});
}
