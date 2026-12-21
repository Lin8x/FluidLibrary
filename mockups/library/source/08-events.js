/* ---------- reader input ---------- */
function ribbonUI(on) {
  const body = $('#rbody', R.el); if (!body) return; let rb = $('.pbm', body);
  if (!on) { rb && rb.remove(); return; }
  if (rb) return; const d = design((S.bms.find(m => m.book === R.b.id && m.page === R.page) || {}).design || S.defDesign);
  rb = document.createElement('div'); rb.className = 'pbm'; rb.style.cssText = `position:absolute;top:0;right:calc(var(--mx,6%) + 8px);width:22px;height:56px;z-index:7;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.3))`;
  rb.innerHTML = `<svg viewBox="0 0 22 56" width="22" height="56"><defs><linearGradient id="rbg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${d.c1}"/><stop offset="1" stop-color="${d.c2}"/></linearGradient></defs><path d="M0 0h22v56l-11-9-11 9z" fill="url(#rbg)"/></svg>`;
  body.appendChild(rb); if (animOn()) rb.animate([{transform: 'translateY(-56px)'}, {transform: 'none'}], {duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)'});
}
let ptr = null;
function bindReader() {
  const body = $('#rbody', R.el); if (!body) return;
  body.addEventListener('pointerdown', e => {
    if (e.target.closest('.selbar,.pentools,.edgebtn,.rsvp,.tele,.zoomed,.webtoon button')) return;
    ptr = {x: e.clientX, y: e.clientY, t: Date.now(), type: e.pointerType, id: e.pointerId, draw: false};
    if (R.pen && e.pointerType === 'pen' && !penCfg.sawStylus) { penCfg.sawStylus = true; penCfg.stylusOnly = true; R.el.classList.remove('fingerdraw'); toast('Stylus found. It draws, and your fingers turn pages and select text. Change this in the pen bar.'); refreshPen(); }
    const host = R.pen && (e.pointerType === 'pen' || !penCfg.stylusOnly) && e.button === 0 ? inkHost() : null;
    if (host) { e.preventDefault(); try { body.setPointerCapture(e.pointerId); } catch (_) {} getSelection().removeAllRanges(); ptr.draw = inkStart(e, host); return; }
    if (R.pen && R.side && e.pointerType !== 'touch') toast('Drawing works when side by side is off');
    clearTimeout(R.lp);
    const w = e.target.closest('.w');
    if (w && !e.target.closest('.hl')) R.lp = setTimeout(() => { if (ptr && !ptr.moved) { ptr.long = true; getSelection().removeAllRanges(); wordBar(w); } }, 520);
  });
  body.addEventListener('pointermove', e => {
    if (R.focus === 'guide') { const g = $('#guide', R.el), pa = $('#pa', R.el); if (g && pa) g.style.top = Math.max(0, e.clientY - pa.getBoundingClientRect().top - 14) + 'px'; }
    if (!ptr || ptr.id !== e.pointerId) return;
    if (Math.abs(e.clientX - ptr.x) + Math.abs(e.clientY - ptr.y) > 8) { ptr.moved = true; clearTimeout(R.lp); }
    if (ptr.draw) inkMove(ptr.draw, e);
  });
  body.addEventListener('pointercancel', e => { if (ptr && ptr.id === e.pointerId && ptr.draw) { inkEnd(ptr.draw); ptr = null; } });
  body.addEventListener('pointerup', e => {
    clearTimeout(R.lp);
    if (!ptr || ptr.id !== e.pointerId) return; const p = ptr; ptr = null;
    if (p.draw) { inkEnd(p.draw); return; }
    if (p.long || e.target.closest('.selbar,.pentools,.edgebtn,.rpanel,.zoomed,.rsvp,.tele,.side2,button:not(.panel)')) return;
    const r = selRange(); if (r) { selectionBar(r); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    const noSwipe = R.b.fmt === 'CBZ' ? R.cdir === 'webtoon' : S.r.layout === 'scroll' && !isOrig();
    if (S.r.swipe !== false && !noSwipe && Math.abs(dx) > 50 && Math.abs(dy) < 70) { closeSelbar(); const rtl = R.b.fmt === 'CBZ' && R.cdir === 'rtl'; turn((dx < 0) !== rtl ? 1 : -1); return; }
    if (S.prefs.anim.turn === 'vertical' && Math.abs(dy) > 50 && Math.abs(dx) < 60 && S.r.layout !== 'scroll') { turn(dy < 0 ? 1 : -1); return; }
    if (p.moved) return;
    if ($('.selbar', R.el)) { closeSelbar(); return; }
    const hw = e.target.closest('.w.hl');
    if (hw) { const h = S.hl.find(x => x.id === hw.dataset.h); if (h) { const ws = $$(`.w[data-h="${h.id}"]`, R.el), a = ws[0].getBoundingClientRect(), b2 = ws[ws.length - 1].getBoundingClientRect(); hlBar(h, {left: Math.min(a.left, b2.left), right: Math.max(a.right, b2.right), top: a.top, bottom: b2.bottom, width: Math.abs(b2.right - a.left), height: b2.bottom - a.top}); return; } }
    // Taps turn pages by where you tap, the same for books, PDFs, comics and manga.
    const scrollish = (R.b.fmt !== 'CBZ' && S.r.layout === 'scroll' && !isOrig()) || (R.b.fmt === 'CBZ' && R.cdir === 'webtoon');
    if (S.r.tap !== 'off' && !scrollish) {
      const br = body.getBoundingClientRect(), f = (e.clientX - br.left) / br.width, z = TZ[S.r.tz] || .3;
      const zone = f < z ? 'l' : f > 1 - z ? 'r' : 'm';
      if (S.r.tap === 'next' && (zone !== 'm' || !e.target.closest('.panel'))) { R.noClick = Date.now(); turn(1); return; }
      if (zone !== 'm') { R.noClick = Date.now(); const rtl = R.b.fmt === 'CBZ' && R.cdir === 'rtl'; turn((zone === 'r') !== rtl ? 1 : -1); return; }
    }
    R.immersive = !R.immersive; R.el.classList.toggle('immersive', R.immersive);
  });
}
document.addEventListener('selectionchange', () => {
  if (!R.el || ptr) return; clearTimeout(R.selT);
  R.selT = setTimeout(() => { const r = selRange(); if (r && (!$('.selbar', R.el) || $('.selbar', R.el)._ctx.type !== 'sel' || $('.selbar', R.el)._ctx.b !== r.b)) selectionBar(r); }, 350);
});
function refreshPen() { const pt = $('.pentools', R.el); if (pt) pt.outerHTML = penHTML(); }
function updateTTSUI() {
  const rb = $('.rbot', R.el); if (!rb) return;
  const old = rb.firstElementChild.classList.contains('scrub') ? null : rb.firstElementChild;
  if (old) old.remove(); if (R.tts) rb.insertAdjacentHTML('afterbegin', playerHTML());
  refreshPanel();
}
function quoteSheet(text) {
  const b = R.b || byId(1), d = design(S.defDesign);
  sheet('Quote card', `<div style="background:linear-gradient(150deg,${d.c1},${b.c[1]});color:${d.c2};border-radius:20px;padding:28px;aspect-ratio:4/5;max-width:320px;margin:10px auto;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden"><div style="position:absolute;right:-30px;bottom:-30px;width:150px;opacity:.5">${bmSvg(d, 60, 180)}</div>
    <div style="font-family:'${d.font}',serif;font-size:22px;line-height:1.3;position:relative">“${esc(text)}”</div><div style="font-size:13px;font-weight:700;position:relative">${esc(b.t)}<br>${esc(b.a)}</div></div>
    <p class="muted sm" style="text-align:center">Styled with your “${esc(d.name)}” bookmark. In the app this saves an image or opens the share menu.</p>`, {center: true, foot: `<button class="btn ghost" data-copytext="${esc(`“${text}” (${b.t}, ${b.a})`)}">Copy text</button><button class="btn pri" data-act="wsave">Save image</button>`});
}
function recapSheet(q = '') {
  const ov = sheet('Recap so far', `<p style="font-family:Literata,serif;font-size:16px;line-height:1.6">Wren, a cartographer in the shifting harbor city of Saltmere, receives her grandmother's lantern. Its light reveals an alley that wasn't there that morning, leading to a square of green glass. Master Corrin, keeper of the city ledger, warns her the lantern once cost her grandmother forty years, then helps her map the square before the tide folds it away.</p>
    <p class="muted xs">Spoiler-safe: written only from what you've read (up to 37%). Runs on this device.</p>
    <label class="search" style="width:100%;margin:12px 0">${ico('spark', 18)}<input id="ask" placeholder="Ask about the book, like “who is Corrin?”" value="${esc(q)}"></label><div id="ans"></div>`, {center: true});
  const ans = v => { $('#ans', ov).innerHTML = v ? `<div class="card sm">${/corrin/i.test(v) ? 'Corrin keeps Saltmere\'s city ledger. He knew Wren\'s grandmother and is the first to recognize the lantern (chapter 2).' : /lantern/i.test(v) ? 'The lantern shows roads that are about to exist. Wren\'s grandmother used it once, and it took her forty years to come back (chapter 2).' : 'From what you\'ve read so far: maps in Saltmere go out of date within a week because the streets move with the tide.'}<div class="muted xs" style="margin-top:6px">Simulated answer for the mockup</div></div>` : ''; };
  $('#ask', ov).onkeydown = e => { if (e.key === 'Enter') ans(e.target.value); }; if (q) ans(q);
}
function rGlobalSheet() {
  const ov = sheet('Settings for all books', '<div id="rgl"></div><p class="xs muted" style="margin-top:12px">Fonts, text size, page color and the rest are in <a href="#prefs-reading" data-act="rgoset">Settings › Reading defaults</a>.</p>');
  ov.classList.add('rglobal'); refreshGlobal();
}
function refreshGlobal() { const g = $('#rgl'); if (g) g.innerHTML = readDefaults(); }
function importSheet() {
  sheet('Add books', `<div class="drop" id="drop" style="text-align:center;margin:10px 0">${ico('dl', 30)}<p style="margin:8px 0"><b>Drop files here</b><br><span class="muted sm">EPUB, PDF, MOBI, AZW3, CBZ, CBR, FB2, DJVU, TXT</span></p><button class="btn pri" data-act="fakepick">${ico('plus', 18)}Choose files</button><p class="xs muted" style="margin:10px 0 0">Mockup: this pretends you picked a book. <label style="color:var(--acc);cursor:pointer;font-weight:600">Pick a real file instead<input type="file" multiple hidden data-files></label></p></div>
    ${scanCard()}${btnRow('Watch a folder', 'New files there are added by themselves', 'Pick folder', 'addfolder')}${btnRow('Calibre library', 'Books, tags, series and ratings', 'Connect', 'calibre')}${btnRow('OPDS catalog', 'Browse and download from catalogs like Standard Ebooks', 'Add', 'opds')}${btnRow('Scan an ISBN barcode', 'Log a print book you own', 'Scan', 'isbnscan')}${btnRow('From another device', 'Linked devices sync your library', 'Link', 'linkqr')}`);
}
function palette() {
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="scrim"></div><div class="pal" role="dialog" aria-label="Search everything"><input id="palq" placeholder="Search books, authors, notes, settings…" aria-label="Search everything"><div class="res" id="palr"></div></div>`;
  layer().appendChild(ov); ov.querySelector('.scrim').onclick = () => closeOv(ov);
  let idx = 0, res = [];
  const all = () => [...allBooks().map(b => ({i: 'book', l: b.t, s: b.a, f: () => go('book-' + b.id)})), ...S.hl.map(h => ({i: 'hl', l: hlText(h).slice(0, 60), s: 'Highlight · ' + byId(h.book).t, f: () => go('book-' + h.book)})),
    ...NAV.map(([v, l, i]) => ({i, l, s: 'Go to', f: () => go(v)})), ...SECT.filter(s => s.length > 1).map(s => ({i: s[2], l: s[1], s: 'Settings', f: () => go('prefs-' + s[0])})),
    {i: 'spark', l: 'Play 2026 Reading Rewind', s: 'Action', f: wrapped}, {i: 'target', l: 'Edit reading goal', s: 'Action', f: goalSheet}, {i: 'bell', l: 'Reading reminders', s: 'Action', f: remSheet}, {i: 'plus', l: 'Add books', s: 'Action', f: importSheet}, {i: 'cam', l: 'Scan a print book', s: 'Action', f: () => scanStart()}, {i: 'spark', l: 'Turn off book animations', s: 'Action', f: () => { S.prefs.anim.lift = S.prefs.anim.open = false; S.prefs.anim.turn = 'none'; save('prefs'); toast('Book animations off'); }}];
  const draw = () => { const q = $('#palq', ov).value.toLowerCase(); res = all().filter(r => !q || (r.l + ' ' + r.s).toLowerCase().includes(q)).slice(0, 12); idx = Math.min(idx, res.length - 1);
    $('#palr', ov).innerHTML = res.length ? res.map((r, k) => `<button data-pal="${k}" class="${k === idx ? 'on' : ''}">${ico(r.i, 18)}<span>${esc(r.l)}</span><small>${esc(r.s)}</small></button>`).join('') : '<p class="muted" style="padding:12px">Nothing found.</p>'; };
  draw(); $('#palq', ov).focus();
  $('#palq', ov).oninput = () => { idx = 0; draw(); };
  $('#palq', ov).onkeydown = e => { if (e.key === 'ArrowDown') { idx = Math.min(res.length - 1, idx + 1); draw(); e.preventDefault(); } if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); draw(); e.preventDefault(); } if (e.key === 'Enter' && res[idx]) { closeOv(ov); res[idx].f(); } };
  $('#palr', ov).onclick = e => { const b = e.target.closest('[data-pal]'); if (b) { closeOv(ov); res[+b.dataset.pal].f(); } };
}
function keysSheet() { sheet('Keyboard shortcuts', keysTable(), {center: true}); }
const SAMPLES = [
  {t:'The Clockwork Orchard', a:'Mira Ashdown', c:['#3b1f4a','#7a3e7f','#f4d38a'], pages:384, genre:'Fantasy', series:['The Orchard Cycle', 1], fmt:'EPUB', pub:'Fernlight Books', year:2025, moods:['cozy','whimsical'], sf:'Cinzel', file:'The Clockwork Orchard - Mira Ashdown.epub', mb:'2.4',
   blurb:'Every autumn the brass trees of Hollin Vale bear one impossible fruit. This year it is a key, and the orchard keeper\'s apprentice has three days to learn what it opens before the clockmakers\' guild comes to take it.'},
  {t:'Northbound Static', a:'Jonah Revel', c:['#0e2a3a','#1f5f7a','#9fe8ff'], pages:296, genre:'Science fiction', series:null, fmt:'PDF', pub:'Relay House', year:2026, moods:['tense','short'], sf:'Oswald', file:'northbound_static.pdf', mb:'5.1',
   blurb:'A night-shift radio operator on an arctic rail line starts picking up a broadcast from a train that was scrapped forty years ago. It is asking for the next station.'},
  {t:'Salt & Saffron', a:'Leila Moradi', c:['#7a2d12','#c4621d','#fff1d6'], pages:212, genre:'Cooking', series:null, fmt:'EPUB', pub:'Hearth & Table', year:2024, moods:['cozy'], sf:'Playfair Display', file:'Salt_and_Saffron.epub', mb:'18.3',
   blurb:'Ninety recipes from a family kitchen in Shiraz and a restaurant in Leeds, with the stories that travelled between them.'},
];
let sampleN = 0;
function fakePick() {
  while ($('#layer > .ov')) closeOv();
  const smp = SAMPLES[sampleN++ % SAMPLES.length];
  const steps = [['Reading the file', smp.fmt + ' · ' + smp.mb + ' MB · no DRM'], ['Found the cover and details inside', 'Title, author, ' + (smp.series ? 'series, ' : '') + 'description'], ['Matched by ISBN on Open Library', 'Filled in ' + smp.pages + ' pages, publisher and year'], ['Checked for duplicates', 'Not in your library yet']];
  const ov = sheet('Adding 1 book', `<div class="impfile">${ico('book', 22)}<span class="grow"><b>${esc(smp.file)}</b><br><span class="muted sm">${smp.mb} MB</span></span></div><div class="impsteps">${steps.map(([a, b]) => `<div class="st"><i></i><span><b>${a}</b><br><small class="muted">${b}</small></span></div>`).join('')}</div>`);
  const els = $$('.impsteps .st', ov); let k = 0;
  const tick = () => { if (!ov.isConnected) return; if (k > 0) els[k - 1].classList.replace('run', 'done'); if (k < els.length) { els[k].classList.add('run'); k++; setTimeout(tick, animOn() ? 520 : 150); } else setTimeout(() => ov.isConnected && reviewImport(ov, smp), 250); };
  tick();
}
const META_SRC = {openlibrary: 'Open Library', google: 'Google Books', isbn: 'ISBN lookup'};
const LANGS = ['English', 'Spanish', 'French', 'German', 'Japanese', 'Other'];
// Review screen after a file is added: edit anything, and check the details online before adding.
// Go to a page, then do something once the page has rendered (the route change would otherwise close a reader opened too early).
function goThen(h, fn) { if (location.hash === '#' + h) { route(); fn(); return; } addEventListener('hashchange', () => setTimeout(fn, 0), {once: true}); location.hash = h; }
function reviewImport(prev, smp) {
  closeOv(prev);
  const id = 900 + S.imported.length;
  const b = Object.assign({}, books[0], {id, t: smp.t, a: smp.a, c: smp.c, pages: smp.pages, prog: 0, rating: 0, genre: smp.genre, series: smp.series, fmt: smp.fmt, drm: false, pub: smp.pub, year: smp.year, moods: smp.moods, sf: smp.sf, blurb: smp.blurb, audio: false,
    size: smp.mb + ' MB', words: smp.pages * 270, added: new Date(), last: null, tags: [smp.genre.toLowerCase(), 'new', ...smp.moods], path: '~/Books/' + smp.a.split(' ').pop() + '/' + smp.file, src: 'From the book file', isbn: '978-1-' + (480000 + id * 37) + '-' + (id % 9) + '-' + (id % 7), lang: 'English', isNew: true});
  // where each detail came from: the file, an online source, or you
  b._src = {t: 'file', a: 'file', blurb: 'file', series: smp.series ? 'file' : null, pub: 'online', year: 'online', pages: 'online', isbn: 'file', c: 'file'};
  // book files often store the author as "Last, First"; an online check fixes that
  const nm = smp.a.split(' '); b.a = nm.length > 1 ? nm[nm.length - 1] + ', ' + nm.slice(0, -1).join(' ') : smp.a; b._realA = smp.a;
  b._file = {t: smp.t, a: b.a, blurb: smp.blurb};
  b._status = 'unread';
  const ov = sheet('Check the details', '<div id="impb"></div>', {foot: `<button class="btn" data-impadd="read">${ico('book', 18)}Add and start reading</button><button class="btn pri" data-impadd="add">Add to library</button>`});
  const srcTag = k => { const v = b._src[k]; return v ? `<small class="srct ${v === 'you' ? 'you' : v === 'file' ? '' : 'on'}">${v === 'file' ? 'from the file' : v === 'you' ? 'edited by you' : v === 'online' ? 'from ' + META_SRC[S.prefs.metaSrc || 'openlibrary'] : 'from ' + v}</small>` : ''; };
  const sync = () => $$('[data-imp]', ov).forEach(i => {
    const k = i.dataset.imp, v = i.value;
    if (k === 'status') b._status = v;
    else if (k === 'series') b.series = v.trim() ? [v.trim(), (b.series && b.series[1]) || 1] : null;
    else if (k === 'sno') { if (b.series) b.series[1] = +v || 1; }
    else if (k === 'year' || k === 'pages') b[k] = +v || b[k];
    else if (k === 'tagstr') b.tags = v.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
    else b[k] = v;
  });
  const draw = () => {
    const online = Object.values(b._src).some(v => v && v !== 'file' && v !== 'you');
    $('#impb', ov).innerHTML = `<div class="imprev"><div class="ic">${cover(b)}${b._hiCover ? '<span class="pill hi">HD cover</span>' : ''}</div><div class="grow" style="display:grid;gap:8px">
      <label class="fl"><span>Title ${srcTag('t')}</span><input type="text" value="${esc(b.t)}" data-imp="t"></label><label class="fl"><span>Author ${srcTag('a')}</span><input type="text" value="${esc(b.a)}" data-imp="a"></label>
      <div class="pills">${b.series ? `<span class="pill">${esc(b.series[0])} #${b.series[1]}</span>` : ''}<span class="pill">${b.fmt}</span><span class="pill">${b.pages} pages</span><span class="pill">${b.year}</span><span class="pill" style="color:var(--ok)">${ico('check', 14)}No DRM</span></div></div></div>
      <div class="metacard ${online ? 'ok' : ''}">${ico('globe', 20)}<span class="grow"><b>${b._checked ? 'Checked on ' + (b._checked === 'isbn' ? 'ISBN lookup' : srcById(b._checked).n) : 'Details from the file, plus a quick ISBN match'}</b><small>${b._checked ? 'You picked which details to use. Look again any time.' : 'Search online to fill gaps, fix a wrong title or get a better cover. You pick what changes.'}</small></span><button class="btn sm ${b._checked ? 'ghost' : 'pri'}" data-impmeta>${ico('search', 16)}${b._checked ? 'Search again' : 'Check online'}</button></div>
      <label class="fl"><span>Description ${srcTag('blurb')}</span><textarea rows="4" data-imp="blurb">${esc(b.blurb)}</textarea></label>
      <details class="impmore"><summary>More details <small class="muted">series, publisher, year, ISBN, language, tags</small></summary>
        <div class="impgrid">
          <label class="fl wide"><span>Series ${srcTag('series')}</span><input type="text" value="${esc(b.series ? b.series[0] : '')}" placeholder="Not part of a series" data-imp="series"></label>
          <label class="fl"><span>Number</span><input type="number" min="1" value="${b.series ? b.series[1] : ''}" data-imp="sno"></label>
          <label class="fl wide"><span>Publisher ${srcTag('pub')}</span><input type="text" value="${esc(b.pub)}" data-imp="pub"></label>
          <label class="fl"><span>Year ${srcTag('year')}</span><input type="number" value="${b.year}" data-imp="year"></label>
          <label class="fl"><span>Pages ${srcTag('pages')}</span><input type="number" value="${b.pages}" data-imp="pages"></label>
          <label class="fl wide"><span>ISBN ${srcTag('isbn')}</span><input type="text" value="${esc(b.isbn)}" data-imp="isbn"></label>
          <label class="fl"><span>Language</span><select data-imp="lang">${LANGS.map(l => `<option ${l === b.lang ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="fl full"><span>Tags <small class="muted">separate with commas</small></span><input type="text" value="${esc(b.tags.filter(t => t !== 'new').join(', '))}" data-imp="tagstr"></label>
        </div></details>
      <div class="row"><span class="grow">Category</span>${catSelect('data-imp="genre" style="width:auto"', b.genre)}</div>
      <div class="row"><span class="grow">Put it on</span><select data-imp="status" style="width:auto">${[['unread','Not started'],['reading','Currently reading'],['wish','Wishlist'],['finished','Finished']].map(([v, l]) => `<option value="${v}" ${b._status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <p class="xs muted">The file is copied into its own folder in your library folder, with an info file next to it, so your library can be rebuilt after a reinstall. A search only sends the title, author or ISBN.</p>`;
  };
  draw();
  ov.addEventListener('input', e => { const k = e.target.dataset.imp; if (k && b._src[k] !== undefined && k !== 'status') { b._src[k] = 'you'; const t = e.target.closest('.fl'); const st = t && t.querySelector('.srct'); if (st) { st.className = 'srct you'; st.textContent = 'edited by you'; } } });
  ov.addEventListener('click', e => { if (e.target.closest('[data-impmeta]')) { sync(); metaSearch(b, () => draw()); } });
  ov.querySelector('.foot').onclick = e => {
    const btn = e.target.closest('[data-impadd]'); if (!btn) return;
    sync(); const v = b._status;
    if (v === 'reading') b.prog = .01; if (v === 'finished') { b.prog = 1; b.last = new Date(); } if (v === 'wish') b.wish = true;
    b.tags = [b.genre.toLowerCase(), 'new', ...b.tags.filter(t => t !== 'new' && t !== b.genre.toLowerCase())];
    b.src = b._checked ? 'From the book file, checked on ' + (b._checked === 'isbn' ? 'ISBN lookup' : srcById(b._checked).n) : 'From the book file';
    S.imported.push(b); if (S.demo === 'empty') S.demo = 'normal'; mk(); closeOv(ov);
    // Already reading it (in print or another app): set your place and the time you've spent before going on.
    if (v === 'reading') { goThen('book-' + id, () => progressSheet(b, {start: true, after: btn.dataset.impadd === 'read' ? () => openReader(b) : null})); return; }
    if (btn.dataset.impadd === 'read') { goThen('book-' + id, () => openReader(b)); toast(`“${b.t}” added. Enjoy!`); }
    else { go('book-' + id); toast(`“${b.t}” added to your library`, 'Show on shelf', () => { S.lib.layout = 'shelf'; S.lib.sv = 'all'; go('library'); }); }
  };
}
// Online lookup (simulated): search a source, pick the right match, then tick which details to use.
function metaSearch(b, done) {
  let src = S.prefs.srcOn[0] || 'open-library', q = b.t + ' ' + b.a, pick = null;
  const ov = sheet('Find details online', '<div id="msb"></div>', {center: true});
  // While a match is open, the close button goes back to the results instead of closing everything.
  ov.querySelector('[data-sclose]').onclick = () => { if (pick) { pick = null; search(); } else closeOv(ov); };
  ov.classList.add('metaov');
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k))); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(f).map(x => x.toString(16).padStart(2, '0')).join(''); };
  const extra = {openlibrary: ' Includes a map of the harbor city and a short afterword from the author.', google: ' A story about maps, memory and the places we choose to stay.', isbn: ''};
  const cands = () => {
    const isbn = src === 'isbn';
    const best = {t: b.t, a: b._realA || b.a, series: b.series || (b.t.length > 12 ? null : null), pub: b.pub, year: b.year, pages: b.pages + (src === 'google' ? 4 : 0), isbn: b.isbn, lang: 'English', blurb: b.blurb + (extra[src] || ''), tags: [b.genre.toLowerCase(), ...(b.moods || []), 'fiction'].slice(0, 4), c: [shade(b.c[0], 1.08), shade(b.c[1], 1.08), b.c[2]], hi: true, score: isbn ? 100 : 96, why: isbn ? 'Same ISBN as the file' : 'Title, author and ISBN match'};
    if (isbn) return [best];
    return [best,
      Object.assign({}, best, {pub: b.pub + ' (paperback)', year: b.year + 1, pages: b.pages + 14, isbn: b.isbn.replace(/\d$/, d => (+d + 3) % 10), c: [shade(b.c[0], .8), shade(b.c[1], .9), b.c[2]], hi: false, score: 81, why: 'Same book, a different edition'}),
      Object.assign({}, best, {t: b.t + ': A Companion', a: b._realA || b.a, pub: 'Fan Atlas Press', year: b.year + 2, pages: 96, blurb: 'Notes, maps and essays about ' + b.t + '.', isbn: '979-8-' + (300000 + b.id) + '-11-2', c: ['#3d4354', '#646c82', '#ffffff'], hi: false, score: 42, why: 'Only the title is close'})];
  };
  const resHTML = () => `<div class="brtools"><label class="search">${ico('search', 18)}<input id="mq" type="search" value="${esc(src === 'isbn' ? b.isbn : q)}" aria-label="${src === 'isbn' ? 'ISBN' : 'Title and author'}" placeholder="${src === 'isbn' ? 'ISBN' : 'Title and author'}"></label><button class="btn sm" data-mgo>Search</button></div>
    <div class="views" style="padding:8px 0" role="group" aria-label="Where to look">${[['isbn','By ISBN']].concat(S.prefs.srcOn.slice(0, 5).map(id => [id, srcById(id).n])).map(([k, l]) => `<button type="button" data-msrc="${k}" class="chip ${src === k ? 'on' : ''}" aria-pressed="${src === k}">${esc(l)}</button>`).join('')}<a class="chip" href="#prefs-sources" data-sclose4x>${ico('sliders', 14)}Sources</a></div>
    <div id="mres"><div class="msearching"><span class="spin"></span>Searching ${esc(src === 'isbn' ? 'by ISBN' : srcById(src).n)}…</div></div>
    <p class="xs muted" style="margin-top:12px">Only what's in the search box is sent. Change the default source in Settings › Library &amp; import.</p>`;
  const list = () => { const L = cands(); $('#mres', ov).innerHTML = `<p class="sm muted" style="margin:10px 0 6px">${L.length} result${L.length > 1 ? 's' : ''} on ${(src === 'isbn' ? 'ISBN lookup' : srcById(src).n)}</p>` + L.map((c, i) => `<button class="mcand" data-mpick="${i}">${cover(Object.assign({}, b, {t: c.t, a: c.a, c: c.c}), 'xs')}<span class="grow"><b>${esc(c.t)}</b><small>${esc(c.a)} · ${esc(c.pub)} · ${c.year} · ${c.pages} pages</small><small>${esc(c.why)}</small></span><span class="mscore ${c.score > 90 ? 'hi' : c.score > 70 ? 'mid' : ''}">${i === 0 ? 'Best match' : c.score + '% match'}</span></button>`).join(''); };
  const search = () => { $('#msb', ov).innerHTML = resHTML(); setTimeout(() => ov.isConnected && $('#mres', ov) && list(), animOn() ? 650 : 150); };
  const FIELDS = [['t', 'Title'], ['a', 'Author'], ['series', 'Series'], ['c', 'Cover'], ['blurb', 'Description'], ['pub', 'Publisher'], ['year', 'Year'], ['pages', 'Pages'], ['isbn', 'ISBN'], ['lang', 'Language'], ['tags', 'Subjects']];
  const show = (k, v) => k === 'series' ? (v ? v[0] + ' #' + v[1] : 'None') : k === 'c' ? '' : k === 'tags' ? v.join(', ') : k === 'blurb' ? (String(v).length > 90 ? '…' + String(v).slice(-90) : v) : String(v);
  const compare = c => {
    pick = c;
    $('#msb', ov).innerHTML = `<button class="btn sm ghost" data-mback>${ico('chevl', 16)}Back to results</button>
      <p class="sm muted" style="margin:10px 0 4px">Tick what to use from ${(src === 'isbn' ? 'ISBN lookup' : srcById(src).n)}. Anything you typed yourself starts unticked.</p>
      <div class="mcmp">${FIELDS.map(([k, l]) => {
        const now = k === 'c' ? null : b[k], nw = c[k], same = k === 'c' ? !c.hi : JSON.stringify(now) === JSON.stringify(nw), mine = b._src[k] === 'you';
        return `<label class="row mrow ${same ? 'same' : ''}"><input type="checkbox" data-mf="${k}" ${same || mine ? '' : 'checked'} ${same ? 'disabled' : ''}><span class="grow"><b>${l}</b>${mine ? ' <span class="pill warn">You typed this</span>' : ''}${same ? '<small>Same as now</small>' : k === 'c' ? `<span class="mcov">${cover(b, 'xs')}${ico('chevr', 16)}${cover(Object.assign({}, b, {c: c.c}), 'xs')}<small>Higher resolution cover, 1600 × 2400</small></span>` : `<small class="mnow">Now: ${esc(show(k, now))}</small><small class="mnew">New: ${esc(show(k, nw))}</small>`}</span></label>`;
      }).join('')}</div>
      <div class="mfoot"><button class="btn ghost" data-mnone>Keep everything</button><button class="btn pri" data-mapply>Use ticked details</button></div>`;
  };
  ov.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-msrc]')) { src = t.closest('[data-msrc]').dataset.msrc; return search(); }
    if (t.closest('[data-mgo]')) { const v = $('#mq', ov).value.trim(); if (src === 'isbn') b.isbn = v || b.isbn; else q = v || q; return search(); }
    if (t.closest('[data-mpick]')) return compare(cands()[+t.closest('[data-mpick]').dataset.mpick]);
    if (t.closest('[data-mback]')) { pick = null; return search(); }
    if (t.closest('[data-mnone]')) { closeOv(ov); b._checked = src; done(); return toast('Kept your details'); }
    if (t.closest('[data-mapply]')) {
      const ks = $$('[data-mf]', ov).filter(x => x.checked).map(x => x.dataset.mf);
      ks.forEach(k => { if (k === 'c') { b.c = pick.c; b._hiCover = true; } else b[k] = Array.isArray(pick[k]) ? pick[k].slice() : pick[k]; b._src[k] = (src === 'isbn' ? 'ISBN lookup' : srcById(src).n); });
      b._checked = src; closeOv(ov); done();
      toast(ks.length ? `Updated ${ks.length} detail${ks.length > 1 ? 's' : ''} from ${(src === 'isbn' ? 'ISBN lookup' : srcById(src).n)}` : 'Nothing changed');
    }
  });
  ov.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'mq') { e.preventDefault(); $('[data-mgo]', ov).click(); } });
  search();
}
function importFiles(files) {
  const names = [...files].map(f => f.name); while ($('#layer > .ov')) closeOv();
  S.demo = 'loading'; mk(); render();
  setTimeout(() => {
    names.forEach(n => S.imported.push(Object.assign({}, books[0], {id: 900 + S.imported.length, t: n.replace(/\.[^.]+$/, '').slice(0, 48) || 'Untitled', a: 'Unknown author', c: ['#3d4354', '#646c82', '#ffffff'], prog: 0, rating: 0, genre: 'Just added', series: null, fmt: (n.split('.').pop() || 'FILE').toUpperCase().slice(0, 4), moods: [], tags: ['new'], blurb: 'No description in the file yet. Look it up by ISBN or write your own.', src: 'No description in the file', audio: false, added: new Date(), sf: 'Inter'})));
    S.demo = 'normal'; mk(); render(); toast(names.length + ' book' + (names.length > 1 ? 's' : '') + ' added', 'Show', () => { S.lib.group = 'category'; go('library'); });
  }, 1500);
}

/* ---------- segmented controls ---------- */
function segChange(name, v, btn) {
  const ov = btn.closest('.ov');
  const mark = () => $$('button', btn.parentElement).forEach(b => { b.classList.toggle('on', b === btn); b.setAttribute('aria-pressed', b === btn); });
  const rr = () => { if (R.el) { buildReader(); } };
  switch (name) {
    case 'layout': S.lib.layout = v; save('lib'); return render();
    case 'frating': S.lib.f.rating = +v; save('lib'); return refreshFilters();
    case 'bmtab': return go(v === 'saved' ? 'bookmarks' : 'bookmarks-' + v);
    case 'per': return go(v === 'week' ? 'stats' : 'stats-' + v);
    case 'cite': S.cite = v; return render(true);
    case 'bmsize': S.draft.size = v; return render(true);
    case 'mode': S.theme = v; store.set('theme', v); applyLook(); mk(); return render(true);
    case 'spine': S.prefs.spine = v; save('prefs'); return render(true);
    case 'bgs': S.prefs.col.bg = v; save('prefs'); applyLook(); return mark();
    case 'sidest': S.prefs.col.side = v; save('prefs'); applyLook(); return mark();
    case 'turn': S.prefs.anim.turn = v; save('prefs'); mark(); return;
    case 'tspeed': S.prefs.anim.speed = v; save('prefs'); mark(); return;
    case 'ttsspeed': S.prefs.ttsSpeed = +v; save('prefs'); mark(); if (R.el) updateTTSUI(); return;
    case 'meta': S.prefs.metaSrc = v; save('prefs'); return mark();
    case 'slook': S.prefs.srcLook = v; save('prefs'); return mark();
    case 'sndtimer': R.snd.timer = v; return mark();
    case 'channel': S.prefs.channel = v; save('prefs'); toast(v === 'beta' ? 'You\'ll get beta updates (GitHub pre-releases)' : 'Back on the stable channel'); return mark();
    case 'lockkind': S.prefs.lockKind = v; save('prefs'); return render(true);
    case 'ralign': S.r.align = v; save('r'); return rr();
    case 'rview': return setView(v);
    case 'toastlvl': S.prefs.toasts = v; save('prefs'); return mark ? mark() : render(true);
    case 'pdfview': S.prefs.pdfView = v; save('prefs'); return render(true);
    case 'ofit': R.ofit = v; return rr();
    case 'ozoom': R.ozoom = +v; return rr();
    case 'brf': S.brF = v; mark(); return brFilter();
    case 'tap': S.r.tap = v; save('r'); refreshPanel(); return flashZones();
    case 'tz': S.r.tz = v; save('r'); mark(); return flashZones();
    case 'arrows': S.r.arrows = v; save('r'); return buildReader();
    case 'auto': R.auto = +v; clearInterval(R.autoH); if (R.auto) { if (S.r.layout !== 'scroll') { S.r.layout = 'scroll'; save('r'); buildReader(); } let acc = 0; R.autoH = setInterval(() => { const f = $('#flow', R.el); if (!f || document.hidden) return; acc += .45 * R.auto; if (acc >= 1) { f.scrollTop += Math.floor(acc); acc %= 1; } }, 40); toast('Auto-scroll on. Tap the page to show controls, set Off to stop.'); } return refreshPanel();
    case 'sleep': if (!R.tts) R.tts = {on: false, s: firstSentence(), w: 0}; R.tts.sleep = v === '0' ? 0 : v; updateTTSUI(); return toast(v === '0' ? 'Sleep timer off' : 'Sleep timer set');
    case 'gtype': ov._g.type = v; ov._g.amount = v === 'pages' ? 25 : v === 'chapters' ? 1 : 30; return ov._draw();
    case 'rmode': ov._r.mode = v; return ov._draw();
    case 'rstyle': ov._r.style = v; return ov._draw();
    case 'pentool': penCfg.tool = v; return mark();
    case 'pdraw': penCfg.stylusOnly = v === 'stylus'; R.el.classList.toggle('fingerdraw', !penCfg.stylusOnly); toast(penCfg.stylusOnly ? 'Only a stylus draws. Fingers and mouse turn pages and select text.' : 'Fingers and mouse draw now. Use the side arrows to turn pages.'); return mark();
    default: mark();
  }
}

/* ---------- clicks ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button, a, [data-book], [data-act], tr[data-book]');
  if (menuEl && !e.target.closest('.menu')) closeMenu();
  if (!t) return;
  const d = t.dataset;
  if (d.mk) { e.preventDefault(); if (d.mk === 'shape') { S.shape = d.v; store.set('shape', d.v); applyShapeFrame(); mk(); return; } if (d.mk === 'plat') { S.plat = d.v; store.set('plat', d.v); applyLook(); mk(); render(true); if (R.el) buildReader(); } if (d.mk === 'theme') { S.theme = d.v; store.set('theme', d.v); applyLook(); mk(); if (S.view === 'prefs') render(true); } if (d.mk === 'demo') { S.demo = d.v; mk(); render(); } return; }
  if (W && (d.w || d.wgo)) { if (d.w === 'close') return wClose(); if (d.w === 'pause') return wPause(!W.paused); if (W.skip) return; if (d.w === 'next') return W.i === WS.length - 1 ? wClose() : wShow(W.i + 1); if (d.w === 'prev') return wShow(W.i - 1); if (d.wgo) return wShow(0); }
  if (d.v && t.parentElement && t.parentElement.dataset.seg) return segChange(t.parentElement.dataset.seg, d.v, t);
  if (d.go) { e.preventDefault(); return go(d.go); }
  if (d.sv) { e.preventDefault(); S.lib.sv = d.sv; save('lib'); return go('library'); }
  if (d.book && !t.closest('.reader')) { e.preventDefault(); return openBook(+d.book, t); }
  if (d.read) { const from = t.closest('.cont') ? $('.cont .cv') : $('.bk .cvbox .cv'); return openRead(+d.read, from); }
  if (d.listen) return openReader(byId(d.listen), {listen: true});
  if (d.author) { S.lib.q = d.author; S.lib.sv = 'all'; save('lib'); return go('library'); }
  if (d.f) { const a = S.lib.f[d.f]; const i = a.indexOf(d.v); i < 0 ? a.push(d.v) : a.splice(i, 1); save('lib'); return refreshFilters(); }
  if (d.unf) { const f = S.lib.f; if (d.unf === 'q') S.lib.q = ''; else if (d.unf === 'rating') f.rating = 0; else if (d.unf === 'drm' || d.unf === 'audio') f[d.unf] = false; else f[d.unf] = f[d.unf].filter(x => x !== d.v); save('lib'); return render(); }
  if (d.sortcol) { if (S.lib.sort === d.sortcol) S.lib.dir *= -1; else { S.lib.sort = d.sortcol; S.lib.dir = 1; } save('lib'); return render(); }
  if (d.rate) { const b = byId(d.id); b.rating = b.rating === +d.rate ? 0 : +d.rate; render(true); return toast(b.rating ? `Rated ${b.rating} star${b.rating > 1 ? 's' : ''}` : 'Rating cleared'); }
  if (d.share) return shareSheet(+d.share);
  if (d.edit) return editSheet(+d.edit);
  if (d.savemeta) { const b = byId(d.savemeta); b.t = $('#e-t').value || b.t; b.a = $('#e-a').value || b.a; b.genre = $('#e-g').value || b.genre; b.blurb = $('#e-bl').value; b.src = 'Written by you'; b.tags = $('#e-tags').value.split(',').map(x => x.trim()).filter(Boolean); const s = $('#e-s').value.trim(); b.series = s ? [s, +$('#e-n').value || 1] : null; closeOv(); render(true); return toast('Details saved. Shared copies carry your edits.'); }
  if (d.sendto) { closeOv(); return toast(`Sent to ${d.sendto}. They'll see it next time they open FluidLibrary.`); }
  if (d.thm) { S.prefs.appTheme = d.thm; Object.assign(S.prefs.col, {tint: null, acc: null, acc2: null, strength: null}); if (d.tm) { S.theme = d.tm; store.set('theme', d.tm); } mk(); save('prefs'); applyLook(); return render(true); }
  if (d.delthm) { S.prefs.myThemes = S.prefs.myThemes.filter(t => t.id !== d.delthm); if (S.prefs.appTheme === d.delthm) S.prefs.appTheme = 'library'; save('prefs'); applyLook(); toast('Theme deleted'); return render(true); }
  if (d.jump !== undefined && R.el && R.side) { let n = 0, k = 0; const ps = CH.map(p => Array.isArray(p) ? 0 : p.split(/\s+/).length); while (k < ps.length && n + ps[k] <= +d.jump) { n += ps[k]; k++; } const el = $(`.sbpane.l [data-p="${k}"]`, R.el) || $(`.sbbody[data-sb=l] [data-p="${k}"]`, R.el); if (el) { el.scrollIntoView({block: 'center', behavior: animOn() ? 'smooth' : 'auto'}); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1400); } return; }
  if (d.bookr) { delete S.bookR[d.bookr]; store.set('bookR2', S.bookR); toast('Back on your defaults'); if (R.el) { if (R.b.id == d.bookr) { loadBookR(R.b); buildReader(); } return refreshGlobal(); } return render(true); }
  if (d.colreset) { S.prefs.col[d.colreset] = null; save('prefs'); applyLook(); return render(true); }
  if (d.sync) { S.prefs.sync = d.sync; save('prefs'); render(true); return toast(d.sync === 'off' ? 'Sync off. Everything stays on this device.' : 'Sync target changed'); }
  if (d.preset) { S.draft.preset = d.preset; return render(true); }
  if (d.editdesign) { S.draft = clone(design(d.editdesign)); return go('bookmarks-designer'); }
  if (d.defdesign) { S.defDesign = d.defdesign; save('defDesign'); render(true); return toast('New bookmarks and shelf ribbons use this design'); }
  if (d.designmore) return menu(t, mItems([['dup','Duplicate','copy'],['print','Print','dl'],['del','Delete','trash']]), v => { const dz = design(d.designmore); if (v === 'dup') { S.designs.push(Object.assign(clone(dz), {id: uid(), name: dz.name + ' copy'})); save('designs'); render(true); } if (v === 'print') printSheet(dz); if (v === 'del') { if (S.designs.length < 2) return toast('Keep at least one design'); S.designs = S.designs.filter(x => x.id !== dz.id); if (S.defDesign === dz.id) S.defDesign = S.designs[0].id; save('designs', 'defDesign'); render(true); toast('Design deleted'); } });
  if (d.bmmore) return menu(t, mItems([['open','Open at this page','book'],['note','Edit note','edit'],['style','Change design','bm'],['del','Remove','trash']]), v => { const m = S.bms.find(x => x.id === d.bmmore); if (v === 'open') goBm(m); if (v === 'note') { const n = prompt2(m); } if (v === 'style') { m.design = S.designs[(S.designs.findIndex(x => x.id === m.design) + 1) % S.designs.length].id; save('bms'); render(true); } if (v === 'del') { S.bms = S.bms.filter(x => x !== m); save('bms'); render(true); toast('Bookmark removed', 'Undo', () => { S.bms.push(m); save('bms'); render(true); }); } });
  if (d.gobm) return goBm(S.bms.find(x => x.id === d.gobm));
  if (d.gday) { const g = t.closest('.ov')._g, i = +d.gday; g.days = g.days.includes(i) ? g.days.filter(x => x !== i) : [...g.days, i]; return t.closest('.ov')._draw(); }
  if (d.rday) { const r = t.closest('.ov')._r, i = +d.rday; r.days = r.days.includes(i) ? r.days.filter(x => x !== i) : [...r.days, i]; return t.closest('.ov')._draw(); }
  if (d.radd !== undefined) { const ov = t.closest('.ov'); ov._r.times.push('12:30'); return ov._draw(); }
  if (d.rdel) { const ov = t.closest('.ov'); ov._r.times.splice(+d.rdel, 1); return ov._draw(); }
  if (d.copy || d.copytext) { const txt = d.copytext || $('#' + d.copy).textContent; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied'), () => toast('Copying is blocked in this preview; select the text instead')); return; }
  if (d.pal) return;
  if (t.closest('.reader') && readerClick(t, d, e)) return;
  if (d.act) { e.preventDefault(); return act(d.act, t); }
  if (t.id === 'flash' || t.closest('#flash')) { const f = $('#flash .fin'); f.style.transform = f.style.transform ? '' : 'rotateY(180deg)'; }
});
function prompt2(m) {
  const ov = sheet('Bookmark note', `<textarea id="bmn" rows="3" autofocus>${esc(m.note)}</textarea>`, {center: true, foot: '<button class="btn pri" data-bmsave>Save</button>'});
  ov.querySelector('[data-bmsave]').onclick = () => { m.note = $('#bmn').value; save('bms'); closeOv(ov); render(true); };
}
function goBm(m) { const b = byId(m.book); openReader(b); if (b.fmt !== 'CBZ') setTimeout(() => { if (S.r.layout !== 'scroll') setPage(Math.min(R.pages - 1, m.page % R.pages)); drawInk(); toast('Opened at your bookmark: ' + m.where); }, 80); }
function readerClick(t, d, e) {
  if (d.r) {
    const r = d.r;
    if (r === 'close') { closeReader(); return true; }
    if (r === 'toc') { tocSheet(); return true; }
    if (r === 'search') { if (!hasText(R.b)) { const o = sheet('Search in this book', noText('Search'), {center: true}); return true; } searchSheet(); return true; }
    if (r === 'bm') { const ex = S.bms.find(m => m.book === R.b.id && m.page === R.page); if (ex) { S.bms = S.bms.filter(m => m !== ex); save('bms'); toast('Bookmark removed'); } else { const m = {id: uid(), book: R.b.id, page: R.page, where: R.b.fmt === 'CBZ' ? `Page ${R.cpage + 1}` : `Chapter 2 · page ${R.page + 1} of ${R.pages}`, note: '', design: S.defDesign, at: 'Today'}; S.bms.push(m); save('bms'); toast(`Bookmarked page ${R.page + 1}`, 'Add a note', () => prompt2(m)); } posUI(R.pages > 1 ? R.page / (R.pages - 1) : 0); refreshPanel(); return true; }
    if (r === 'more') { menu(t, mItems([['bms','Bookmarks','bm'],['place','Edit progress and time','edit'],['about','About this book','info'],['details','Book page','book'],['share','Share','share'],['side','Side by side','layers'],['recap','Recap so far','spark'],['eink','E-ink mode','sun'],['shortcuts','Keyboard shortcuts','key']]), v => { if (v === 'bms') bmSheet(); if (v === 'place') progressSheet(R.b); if (v === 'about') aboutSheet(); if (v === 'details') { const id = R.b.id; closeReader(true); go('book-' + id); } if (v === 'share') shareSheet(R.b.id); if (v === 'side') { if (R.side) { R.side = null; buildReader(); } else sidePicker(); } if (v === 'recap') recapSheet(); if (v === 'eink') { S.prefs.eink = !S.prefs.eink; save('prefs'); buildReader(); } if (v === 'shortcuts') keysSheet(); }); return true; }
    if (r === 'prev' || r === 'next') { if (t.classList.contains('tapnav')) { if (S.r.tap === 'off') return true; if (S.r.tap === 'next') { turn(1); return true; } } turn(r === 'next' ? 1 : -1); return true; }
    if (r === 'cl' || r === 'cr') { const rtl = R.cdir === 'rtl'; turn((r === 'cr') !== rtl ? 1 : -1); return true; }
  }
  if (d.q) {
    const q = d.q;
    if (q === 'close') { R.panel = false; buildReader(); return true; }
    if (q === 'pen') { R.pen = !R.pen; buildReader(); if (R.pen) toast(penCfg.stylusOnly ? 'Draw with your stylus. Fingers still turn pages and select text.' : (S.plat === 'phone' || S.plat === 'tablet' ? 'Draw with your finger. Use the arrows at the sides to turn pages.' : 'Draw with your mouse. Use the arrows at the sides or the keyboard to turn pages.')); return true; }
    if (q === 'full') { R.immersive = true; R.panel = false; buildReader(); toast('Tap the middle of the page to bring the controls back'); return true; }
    if (R.panel && R.ptab === q) R.panel = false; else { R.panel = true; R.ptab = q; }
    buildReader(); return true;
  }
  if (d.ptab) { R.ptab = d.ptab; const p = $('.rpanel', R.el); p.outerHTML = panelHTML(); $$('.qb', R.el).forEach(b => b.classList.toggle('on', b.dataset.q === R.ptab)); return true; }
  if (d.opt) {
    const v = d.v;
    if (d.opt === 'layout') { S.r.layout = v; save('r'); buildReader(); return true; }
    if (d.opt === 'turn') { S.prefs.anim.turn = v; save('prefs'); refreshPanel(); turn(1); return true; }
    if (d.opt === 'focus') { S.r.bionic = v === 'bionic'; S.r.focus = v; save('r'); R.focus = v === 'guide' ? 'guide' : null; buildReader(); if (v === 'rsvp') { R.focus = 'rsvp'; rsvp(); } if (v === 'tele') { R.focus = 'tele'; tele(); } return true; }
    if (d.opt === 'cdir') { R.cdir = S.r.cdir = v; save('r'); buildReader(); return true; }
    if (d.opt === 'cmode') { R.cmode = S.r.cmode = v; save('r'); buildReader(); if (v === 'panel') zoomPanel(0); return true; }
  }
  if (d.rt) { if (d.rt === 'eink') { S.prefs.eink = true; } else { S.prefs.eink = false; S.r.theme = d.rt; } save('r', 'prefs'); R.el.className = readerClasses(); refreshPanel(); return true; }
  if (d.fs) { S.r.fs = Math.max(13, Math.min(32, S.r.fs + +d.fs)); save('r'); liveR(); refreshPanel(); return true; }
  if (d.hlc) { const ctx = $('.selbar', R.el)._ctx; const h = addHl(ctx, d.hlc === 'ul' ? 'y' : d.hlc, d.hlc === 'ul' ? 'ul' : 'hl'); refreshPanel(); toast('Highlighted', 'Undo', () => { S.hl = S.hl.filter(x => x !== h); save('hl'); applyHl(); refreshPanel(); }); return true; }
  if (d.sa) {
    const ctx = $('.selbar', R.el)._ctx;
    if (d.sa === 'note') noteSheet(addHl(ctx, 'y'));
    if (d.sa === 'copy') { navigator.clipboard && navigator.clipboard.writeText(ctx.text).catch(() => {}); closeSelbar(); toast('Copied'); }
    if (d.sa === 'define') wordBar($(`.w[data-i="${ctx.a}"]`, R.el));
    if (d.sa === 'translate') { const s = $('.selbar', R.el); s.insertAdjacentHTML('afterbegin', `<div class="def"><b style="color:#fff">Spanish</b> · ${esc(ctx.d ? ctx.d[2] : 'La luz no cayó donde debía.')}<br><span style="opacity:.7">Offline translation (sample)</span></div>`); }
    if (d.sa === 'quote') { closeSelbar(); quoteSheet(ctx.text || hlText(ctx)); }
    if (d.sa === 'find') { closeSelbar(); searchSheet(); setTimeout(() => { const i = $('#bsq'); if (i) { i.value = ctx.text.split(' ')[0]; i.dispatchEvent(new Event('input')); } }, 50); }
    if (d.sa === 'sentence') { const s = $(`.w[data-i="${ctx.a}"]`, R.el).closest('.s'); const rg = document.createRange(); rg.selectNodeContents(s); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg); const r = selRange(); r && selectionBar(r); }
    if (d.sa === 'vocab') { const v = store.get('vocab', null) || []; v.push([ctx.word.toLowerCase(), ctx.d ? ctx.d[1] : 'Definition added when online', R.b.t, false]); store.set('vocab', v); closeSelbar(); toast(`Added “${ctx.word}” to your vocabulary`); }
    if (d.sa === 'ask') { closeSelbar(); recapSheet('Who or what is ' + ctx.word + '?'); }
    return true;
  }
  if (d.recolor || d.hs) {
    const h = $('.selbar', R.el)._ctx.h;
    if (d.recolor) { h.color = d.recolor; save('hl'); applyHl(); hlBar(h, $('.selbar', R.el).getBoundingClientRect()); closeSelbar(); toast('Color changed'); }
    if (d.hs === 'style') { h.style = h.style === 'ul' ? 'hl' : 'ul'; save('hl'); applyHl(); closeSelbar(); }
    if (d.hs === 'note') { closeSelbar(); noteSheet(h); }
    if (d.hs === 'copy') { navigator.clipboard && navigator.clipboard.writeText(hlText(h)).catch(() => {}); closeSelbar(); toast('Copied'); }
    if (d.hs === 'quote') { closeSelbar(); quoteSheet(hlText(h)); }
    if (d.hs === 'del') { S.hl = S.hl.filter(x => x !== h); save('hl'); applyHl(); closeSelbar(); refreshPanel(); toast('Highlight removed', 'Undo', () => { S.hl.push(h); save('hl'); applyHl(); refreshPanel(); }); }
    refreshPanel(); return true;
  }
  if (d.tts) {
    if ((d.tts === 'back' || d.tts === 'fwd') && !R.tts) R.tts = {on: false, s: firstSentence(), w: 0, sleep: 0};
    if (d.tts === 'toggle') { if (!R.tts || !R.tts.on) { startTTS(); } else { R.tts.on = false; clearTimeout(R.tts.h); R.tts.w = Math.max(0, R.tts.w - 1); showTTSPos(true); } }
    if (d.tts === 'back') { if (R.tts.w > 1) R.tts.w = 0; else R.tts.s = Math.max(0, R.tts.s - 1); R.tts.w = 0; clearTimeout(R.tts.h); showTTSPos(true); if (R.tts.on) R.tts.h = setTimeout(ttsStep, 350); }
    if (d.tts === 'fwd') { R.tts.s++; R.tts.w = 0; clearTimeout(R.tts.h); showTTSPos(true); if (R.tts.on) R.tts.h = setTimeout(ttsStep, 350); }
    if (d.tts === 'stop') { stopTTS(); R.tts = null; }
    updateTTSUI(); return true;
  }
  if (d.pc) { penCfg.color = d.pc; $$('.pentools .cdot', R.el).forEach(b => b.classList.toggle('on', b === t)); return true; }
  if (d.pu !== undefined) { inkUndo(); return true; }
  if (d.pclear !== undefined) { inkClearPage(); return true; }
  if (d.inkgo) { if (d.inkgo[0] === 'c') { R.cpage = +d.inkgo.slice(1); R.panel = false; buildReader(); } else { setPage(+d.inkgo.slice(1)); drawInk(); R.panel = false; buildReader(); } return true; }
  if (d.gohl) { const h = S.hl.find(x => x.id === d.gohl); if (phone()) { R.panel = false; buildReader(); setTimeout(() => jumpTo(h.a), 60); } else jumpTo(h.a); return true; }
  if (d.delhl) { const h = S.hl.find(x => x.id === d.delhl); S.hl = S.hl.filter(x => x !== h); save('hl'); applyHl(); refreshPanel(); toast('Highlight removed', 'Undo', () => { S.hl.push(h); save('hl'); applyHl(); refreshPanel(); }); return true; }
  if (d.delbm) { S.bms = S.bms.filter(x => x.id !== d.delbm); save('bms'); refreshPanel(); posUI(R.pages > 1 ? R.page / (R.pages - 1) : 0); return true; }
  if (d.panel !== undefined) { if (e && e.detail >= 2 && Date.now() - (R.noClick || 0) > 450) { R.immersive = false; R.el.classList.remove('immersive'); zoomPanel(+d.panel); } return true; }
  return false;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ch],[data-jump]'); if (!b) return;
  closeOv(); if (b.dataset.ch) { const i = +b.dataset.ch; if (i === 2) jumpTo(words().indexOf('Morning')); else if (i === 1) jumpTo(0); else toast('This sample only has chapters 2 and 3'); } else jumpTo(+b.dataset.jump);
});
function liveR() {
  if (!R.el) return; const r = S.r;
  Object.entries({'--fs': r.fs + 'px', '--lh': r.lh, '--mx': r.mx + '%', '--ps': r.ps + 'em', '--ls': r.ls + 'em', '--ti': r.ti + 'em', '--mw': r.mw + 'px'}).forEach(([k, v]) => R.el.style.setProperty(k, v));
  clearTimeout(R.lt); R.anchor = anchorWord(); R.lt = setTimeout(() => { layoutPages(); applyHl(); }, 60);
}

/* ---------- actions ---------- */
function act(a, t) {
  const id = t.dataset.id ? +t.dataset.id : null;
  const A = {
    palette, goal: goalSheet, reminders: remSheet, wrapped, howshare: howShare, import: importSheet, fakepick: fakePick, scan: () => scanStart(), scanresume: () => scanOpen(t.dataset.sid), scandel: () => scanDel(t.dataset.sid), filters: filtersSheet, keys: keysSheet,
    fav: () => { const b = byId(id); b.fav = !b.fav; render(true); toast(b.fav ? 'Added to favorites' : 'Removed from favorites'); },
    acceptshare: () => toast('“Paper Moths” added with Juno\'s notes', 'Open', () => go('book-12')),
    retry: () => { S.demo = 'normal'; mk(); render(); toast('Synced. 3 changes sent, 1 received.'); },
    cancelimport: () => { S.demo = 'normal'; mk(); render(); toast('Import stopped. 4 books were added.'); },
    sortmenu: () => menu(t, mItems(['Sort by', ...SORTS.map(s => [s[0], s[1]]), '-', 'Order', ['asc', S.lib.sort === 'title' || S.lib.sort === 'author' ? 'A to Z' : 'Low to high'], ['desc', S.lib.sort === 'title' || S.lib.sort === 'author' ? 'Z to A' : 'High to low']], S.lib.sort) + `<style>.menu [data-v="${S.lib.dir > 0 ? 'asc' : 'desc'}"]{color:var(--acc);font-weight:600}</style>`, v => { if (v === 'asc' || v === 'desc') S.lib.dir = v === 'asc' ? 1 : -1; else { S.lib.sort = v; S.lib.dir = ['added','last','prog','rating'].includes(v) ? -1 : 1; } save('lib'); render(); }),
    groupmenu: () => menu(t, mItems(['Group shelves by', ...GROUPS.map(g => [g[0], g[1]])], S.lib.group), v => { S.lib.group = v; save('lib'); render(); }),
    clearf: () => { S.lib.f = clone(D.lib.f); S.lib.q = ''; save('lib'); while ($('#layer > .ov')) closeOv(); render(); },
    newshelf: () => { const ov = sheet('New shelf', `<label class="fld"><span>Name</span><input type="text" autofocus placeholder="Summer reads"></label><h3 style="margin-top:16px">Fill it</h3>${seg('shelfkind', [['hand','I\'ll add books'],['smart','Automatically']], 'smart', true)}<p class="muted sm">Smart shelves use your current filters: ${fCount() ? fCount() + ' active' : 'none yet'}. Change them any time.</p>`, {foot: '<button class="btn pri" data-mkshelf>Create shelf</button>'}); ov.querySelector('[data-mkshelf]').onclick = () => { closeOv(ov); toast('Shelf created'); }; },
    libby: () => toast('Opens your library app (simulated)'), pricealert: () => toast('Price alert updated'),
    select: () => toast('Select mode: tick books, then tag, move to a shelf, share or remove them together'),
    bookmore: () => menu(t, mItems([['fin','Mark as finished','check'],['shelf','Add to a shelf','lib'],...(byId(id).fmt === 'PDF' ? [['scanadd','Add scanned pages','cam']] : []),['loc','Show file in folder','folder'],['conv','Convert to EPUB','refresh'],'-',['rm','Remove from library','trash']]), v => { const b = byId(id); if (v === 'scanadd') return scanStart({target: b.id}); if (v === 'fin') { b.prog = 1; b.last = new Date(); render(true); toast('Marked as finished'); } if (v === 'rm') { toast('Moved to Recently removed', 'Undo', () => toast('Restored')); go('library'); } if (v === 'loc') folderSheet(b); if (v === 'conv') toast('Converting in the background. The original stays.'); if (v === 'shelf') toast('Added to Cozy reads'); }),
    statusmenu: () => menu(t, mItems([['0','Not started'],['r','Reading'],['1','Finished'],['p','Paused'],['dnf','Did not finish']], ''), v => { const b = byId(id); b.prog = v === '0' ? 0 : v === '1' ? 1 : v === 'r' ? (b.prog > 0 && b.prog < 1 ? b.prog : .01) : b.prog; render(true); toast('Status updated'); }),
    bookdesign: () => menu(t, mItems(['Bookmark design for this book', ...S.designs.map(x => [x.id, x.name, 'bm'])], S.defDesign), v => toast(`This book now uses “${design(v).name}”`)),
    isbn: () => fetchMeta(id), fetchmeta: () => fetchMeta(id), applymeta: () => { closeOv(); toast('Details updated from Open Library'); },
    covers: () => toast('Found 6 covers on Open Library (simulated)'),
    exportmd: () => { const b = byId(id), hs = S.hl.filter(h => h.book === b.id); sheet('Export notes', `<pre id="mdx"># ${esc(b.t)}\n*${esc(b.a)}*\n\n${hs.map(h => `> ${esc(hlText(h))}\n${h.note ? '\n' + esc(h.note) + '\n' : ''}`).join('\n')}</pre><p class="muted sm">The app saves this as a .md file, or sends it to Obsidian, Logseq or Notion.</p>`, {center: true, foot: '<button class="btn pri" data-copy="mdx">Copy Markdown</button>'}); },
    copylink: () => toast('Link copied (sample)'),
    newdesign: () => { S.draft = {id: null, name: 'New design', preset: 'botanic', c1: '#2e4a1e', c2: '#f0f5d8', text: 'Chapter & verse', font: 'Cinzel', hole: true, qr: false, size: '2x6'}; go('bookmarks-designer'); },
    savedesign: () => { const d = S.draft; if (d.id && S.designs.some(x => x.id === d.id)) S.designs = S.designs.map(x => x.id === d.id ? clone(d) : x); else { d.id = uid(); S.designs.push(clone(d)); } save('designs'); toast('Design saved', 'See all', () => go('bookmarks-designs')); },
    defdraft: () => { act('savedesign', t); S.defDesign = S.draft.id; save('defDesign'); toast('Saved and set as your default'); },
    printbm: () => printSheet(), fakeprint: () => toast('In the app this saves a print-ready PDF'),
    fromcover: () => menu(t, mItems(['Use colors from', ...allBooks().slice(0, 10).map(b => [b.id, b.t])]), v => { const b = byId(v); Object.assign(S.draft, {c1: b.c[0], c2: b.c[2], preset: 'cover'}); render(true); }),
    again: () => { S.fi = (S.fi || 0) + 1; render(true); }, gotit: () => { S.fi = (S.fi || 0) + 1; render(true); toast('Nice. You\'ll see it again in 4 days.'); },
    rdefault: () => { Object.assign(S.rDef, clone(S.r)); store.set('r', S.rDef); delete S.bookR[R.b.id]; store.set('bookR2', S.bookR); refreshPanel(); toast('These are now your defaults for every book'); },
    rbookreset: () => { delete S.bookR[R.b.id]; store.set('bookR2', S.bookR); S.r = clone(S.rDef); R.cdir = S.r.cdir; R.cmode = S.r.cmode; R.focus = S.r.focus === 'guide' ? 'guide' : null; buildReader(); toast('This book is back on your defaults'); },
    rsetdef: () => rGlobalSheet(),
    rglobal: () => rGlobalSheet(),
    rgoset: () => { while ($('#layer > .ov')) closeOv(); if (R.el) closeReader(); go('prefs-reading'); },
    ocr: () => ocrSheet(), totext: () => setView('text'),
    bookrpage: () => { while ($('#layer > .ov')) closeOv(); if (R.el) closeReader(true); go('prefs-bookr'); },
    bropen: () => openReader(byId(id)),
    bookrall: () => { S.bookR = {}; store.set('bookR2', S.bookR); toast('Every book now uses your defaults'); if (R.el) { loadBookR(R.b); buildReader(); return refreshGlobal(); } render(true); },
    audiobook: () => toast('Switched to the audiobook at 1:42:10, the same spot. Switch back any time.'),
    recap: () => recapSheet(), pick2: () => sidePicker(),
    sideoff: () => { R.side = null; buildReader(); toast('Side by side is off'); },
    sbswap: () => { R.side.swap = !R.side.swap; buildReader(); },
    sblink: () => { R.side.link = !R.side.link; const b = $('[data-act=sblink]', R.el); if (b) { b.classList.toggle('on', R.side.link); b.setAttribute('aria-pressed', R.side.link); b.innerHTML = ico(R.side.link ? 'link' : 'unlink', 15); } toast(R.side.link ? 'The panes scroll together' : 'Each pane scrolls on its own'); },
    findtr: () => toast('Searching your library and OPDS catalogs for other translations…'),
    wshare: () => toast('Share card ready (simulated)'), wsave: () => toast('In the app this saves an image'),
    shufflecol: () => { const h = Math.random() * 360, sp = [150, 40, 200, -50][Math.floor(Math.random() * 4)]; Object.assign(S.prefs.col, {tint: hsl2hex(h, 70, 52), acc: hsl2hex(h + 8, 78, 44), acc2: hsl2hex(h + sp, 80, 56), strength: 100 + Math.round(Math.random() * 6) * 10}); save('prefs'); applyLook(); render(true); toast('New colors. Save them as your own theme if you like them.'); },
    savetheme: () => { const {t, tint, acc, acc2, k} = colors(); const n = 'My theme ' + ((S.prefs.myThemes || []).length + 1); const id = 'my' + uid(); S.prefs.myThemes = (S.prefs.myThemes || []).concat([{id, n, tint, acc: acc[0], accD: acc[1], acc2, k: Math.round(k * 100), wood: S.prefs.col.wood === 'theme' ? t.wood : S.prefs.col.wood}]); S.prefs.appTheme = id; Object.assign(S.prefs.col, {tint: null, acc: null, acc2: null, strength: null}); save('prefs'); applyLook(); render(true); toast(`Saved as “${n}”. It syncs to your other devices.`); },
    copytheme: () => { const {tint, acc, acc2, k} = colors(); const code = 'FLT1:' + btoa(JSON.stringify({tint, acc: acc[0], acc2, k: Math.round(k * 100), bg: S.prefs.col.bg, side: S.prefs.col.side})); if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {}); toast('Theme code copied. Paste it in Settings › Appearance on any device, or send it to a friend.'); },
    resetcol: () => { const keep = {hl: S.prefs.col.hl, page: S.prefs.col.page, pageInk: S.prefs.col.pageInk}; S.prefs.col = Object.assign(clone(D.prefs.col), keep); save('prefs'); applyLook(); render(true); toast('Back to the theme\'s own colors'); },
    resethl: () => { S.prefs.col.hl = clone(D.prefs.col.hl); save('prefs'); applyLook(); render(true); },
    allanimoff: () => { Object.assign(S.prefs.anim, {lift: false, open: false, hover: false, turn: 'none'}); save('prefs'); applyLook(); render(true); toast('All book animations are off'); },
    dldict: () => toast('Downloading in the background'), addfolder: () => toast('Opens your system folder picker'),
    calibre: () => toast('Found a Calibre library: 214 books in 37 series. Importing in the background.'), opds: () => toast('Add a catalog address, like Standard Ebooks'),
    isbnscan: () => toast('Opens the camera to scan a barcode'), addfriend: () => linkSheet('qr'), revoke: () => toast('Access removed right away'),
    testconn: () => toast(S.demo === 'error' ? 'Sign-in failed: check your app password' : 'Reached the server · signed in · encryption OK'),
    selfhost: () => sheet('Run your own server', `<p class="sm">One small container serves sync, backups and the web app.</p><pre id="dk">docker run -d --name fluidlibrary \\\n  -p 7800:7800 -v fluidlibrary:/data \\\n  --memory 128m ghcr.io/lin8x/fluidlibrary</pre><p class="muted sm">Also available: compose.yaml, Portainer stack, Unraid, TrueNAS and CasaOS templates, .deb/.rpm with a systemd service, and a Windows service.</p>`, {center: true, foot: '<button class="btn" data-copy="dk">Copy</button>'}),
    adddest: () => toast('Pick S3, WebDAV, SFTP, SMB, Google Drive, OneDrive, Dropbox or a folder'), backupnow: () => toast('Backing up… 214 MB, encrypted'), restore: () => toast('Choose a backup to check first'),
    linkqr: () => linkSheet('qr'), linknear: () => linkSheet('near'), linktype: () => linkSheet('type'), nothis: () => { closeOv(); toast('Ignored'); }, linkok: () => { closeOv(); toast('Linked. Your library starts syncing.'); },
    setpin: pinSheet, diag: () => toast('Diagnostics copied, without any titles or notes'), dysfont: () => { S.r.font = 'Atkinson Hyperlegible'; save('r'); toast('Reader font set to Atkinson Hyperlegible'); },
    checkupd: () => { toast('Checking…'); setTimeout(() => toast('You have the latest version (simulated)'), 900); }, verify: () => toast('Opens docs/verify.md'), notes: () => toast('Opens the release notes'), licenses: () => toast('Opens the license list'),
  };
  (A[a] || (() => {}))();
}

/* ---------- inputs ---------- */
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'gq') { S.lib.q = t.value; save('lib'); if (S.view !== 'library') { go('library'); } else render(); const q = $('#gq'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } return; }
  if (t.id === 'brq') { S.brQ = t.value; brFilter(); return; }
  if (t.id === 'setq') { S.setQ = t.value; render(true); const q = $('#setq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); return; }
  if (d.gs !== undefined) { S.lib.gs = +t.value; save('lib'); $$('.grid').forEach(g => g.style.setProperty('--gs', t.value + 'px')); return; }
  if (d.rs) { const k = d.rs; S.r[k] = k === 'font' ? t.value : +t.value; save('r'); const o = t.parentElement.querySelector('output'); if (o) o.textContent = t.value + ({fs: 'px', mx: '%', ps: 'em', ti: 'em', ls: 'em', mw: 'px'}[k] || ''); if (k === 'font') buildReader(); else liveR(); return; }
  if (d.bm) { S.draft[d.bm] = t.value; const p = $('#bmprev'); if (p) p.innerHTML = bmSvg(S.draft); return; }
  if (d.col) { S.prefs.col[d.col] = t.value; const hx = t.parentElement.querySelector('[data-colhex]'); if (hx) hx.value = t.value; save('prefs'); applyLook(); return; }
  if (d.colhex) { if (/^#[0-9a-f]{6}$/i.test(t.value)) { S.prefs.col[d.colhex] = t.value; const ci = t.parentElement.querySelector('[data-col]'); if (ci) ci.value = t.value; save('prefs'); applyLook(); } return; }
  if (d.colr) { S.prefs.col[d.colr] = +t.value; t.parentElement.querySelector('output').textContent = t.value + '%'; save('prefs'); applyLook(); return; }
  if (d.colhl) { S.prefs.col.hl[d.colhl] = t.value; save('prefs'); applyLook(); return; }
  if (d.g) { const ov = t.closest('.ov'); ov._g[d.g] = +t.value; t.parentElement.querySelector('output').textContent = t.value + (d.g === 'amount' ? ' ' + (ov._g.type === 'minutes' ? 'min' : ov._g.type) : ''); return; }
  if (d.rem && t.type === 'range') { const ov = t.closest('.ov'); ov._r[d.rem] = +t.value; t.parentElement.querySelector('output').textContent = t.value; return; }
  if (d.psize !== undefined) { penCfg.size = +t.value; return; }
  if (t.id === 'rscrub') { if (S.r.layout === 'scroll') { const f = $('#flow', R.el); f.scrollTop = t.value / 100 * (f.scrollHeight - f.clientHeight); } else if (R.b.fmt !== 'CBZ') { setPage(Math.round(t.value / 100 * (R.pages - 1))); drawInk(); } return; }
  if (d.set && t.type === 'range') { setPath(d.set, +t.value); const o = t.parentElement.querySelector('output'); if (o) o.textContent = t.value + (d.set === 'prefs.textSize' ? '%' : 'px'); applyLook(); return; }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.sw) {
    const p = d.sw, v = t.checked;
    if (p.startsWith('x.')) return toast(v ? 'On' : 'Off');
    if (p === 'r.swipe' && R.el) { S.r.swipe = v; save('r'); toast(v ? 'Swipe to turn is on' : 'Swipe to turn is off'); return; }
    if (p === 'rd.swipe') { setPath(p, v); if (R.el) { loadBookR(R.b); buildReader(); } return; }
    if (p === 'r2.side') { if (v) sidePicker(); else { R.side = null; buildReader(); } return; }
    if (p.startsWith('draft.')) { S.draft[p.slice(6)] = v; const pv = $('#bmprev'); if (pv) pv.innerHTML = bmSvg(S.draft); return; }
    if (p.startsWith('lib.f.')) { S.lib.f[p.slice(6)] = v; save('lib'); return refreshFilters(); }
    setPath(p, v); applyLook();
    if (p === 'r.oinv' && R.el) { buildReader(); return; }
    if (p === 'prefs.forceR') { toast(v ? 'Every book now opens with your defaults' : 'Books use their own settings again'); if (R.el) { loadBookR(R.b); buildReader(); } refreshGlobal(); if (S.view === 'prefs' && !R.el) render(true); return; }
    if (R.el && (p === 'prefs.eink')) { buildReader(); return; }
    if (S.view === 'prefs') render(true);
    return;
  }
  if (d.brsort !== undefined) { S.brSort = t.value; render(true); return; }
  if (t.id === 'mkThm') { S.prefs.appTheme = t.value; Object.assign(S.prefs.col, {tint: null, acc: null, acc2: null, strength: null}); save('prefs'); applyLook(); if (S.view === 'prefs') render(true); return; }
  if (d.colsel) { S.prefs.col[d.colsel] = t.value; save('prefs'); applyLook(); return; }
  if ((d.col || d.colr || d.colhex) && S.view === 'prefs' && !R.el) { render(true); return; }
  if (d.set && t.tagName === 'SELECT' && d.set.startsWith('rd.')) { setPath(d.set, t.value); if (R.el) { loadBookR(R.b); buildReader(); } toast('Default saved for every book'); return; }
  if (d.set && t.tagName === 'SELECT') { if (d.set.startsWith('x.')) return toast('Saved'); setPath(d.set, t.value); if (d.set.startsWith('prefs.libOpen')) { applyLibOpen(); toast('The library will open like this from now on'); } applyLook(); if (R.el) buildReader(); return; }
  if (d.rem && t.type !== 'range') { const ov = t.closest('.ov'); ov._r[d.rem] = t.type === 'checkbox' ? t.checked : t.value; if (d.rem === 'on') ov._draw(); return; }
  if (d.rtime) { t.closest('.ov')._r.times[+d.rtime] = t.value; return; }
  if (d.rb) { S.r[d.rb] = t.checked; save('r'); buildReader(); return; }
  if (false) { penCfg.stylusOnly = t.checked; toast(t.checked ? 'Only a stylus draws. Fingers and mouse turn pages and select text.' : 'Mouse and fingers draw too. Use the side arrows or keys to turn pages.'); return; }
  if (d.voice !== undefined) { S.prefs.voice = t.value; save('prefs'); return; }
  if (d.vocab) { const v = store.get('vocab', null); if (v) { v[+d.vocab][3] = t.checked; store.set('vocab', v); } return; }
  if (d.bmfilter !== undefined) { S.bmFilter = t.value; return render(true); }
  if (d.citebook !== undefined) { $('#cite').textContent = citation(byId(t.value)); return; }
  if (d.files !== undefined && t.files.length) return importFiles(t.files);
  if (d.coverpick !== undefined && t.files.length) return toast('Cover updated');
});

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  const k = e.key, typing = e.target.matches && e.target.matches('input, textarea, select');
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'k') { e.preventDefault(); return palette(); }
  if (k === 'Escape') {
    if (menuEl) return closeMenu();
    if (W) return wClose();
    if (R.el) { const z = $('.zoomed', R.el); if (z) return z.remove(); if ($('.selbar', R.el)) { getSelection().removeAllRanges(); return closeSelbar(); } }
    if (closeOv()) return;
    if (R.el) { const o = $('.rsvp,.tele', R.el); if (o) { o.remove(); clearTimeout(R.rsvpH); R.focus = null; return; } if (R.panel) { R.panel = false; return buildReader(); } if (R.immersive) { R.immersive = false; return R.el.classList.remove('immersive'); } return closeReader(); }
    return;
  }
  if (typing) return;
  if (W) { if (k === 'ArrowRight') wShow(W.i + 1); if (k === 'ArrowLeft') wShow(W.i - 1); if (k === ' ') { e.preventDefault(); wPause(!W.paused); } return; }
  if ($('#layer > .ov')) return;
  if (R.el) {
    const z = $('.zoomed', R.el); if (z && /Arrow/.test(k)) { const i = (+z.dataset.i + (k === 'ArrowRight' ? 1 : 4)) % 5; z.remove(); return zoomPanel(i); }
    if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); return turn(R.b.fmt === 'CBZ' && R.cdir === 'rtl' && k === 'ArrowRight' ? -1 : 1); }
    if (k === 'ArrowLeft' || k === 'PageUp' || (k === ' ' && e.shiftKey)) { e.preventDefault(); return turn(R.b.fmt === 'CBZ' && R.cdir === 'rtl' && k === 'ArrowLeft' ? 1 : -1); }
    if (k === '+' || k === '=') { S.r.fs = Math.min(32, S.r.fs + 1); save('r'); return liveR(); }
    if (k === '-') { S.r.fs = Math.max(13, S.r.fs - 1); save('r'); return liveR(); }
    const r = selRange();
    if ((k === 'h' || k === 'n') && r) { const h = addHl(r, 'y'); refreshPanel(); if (k === 'n') noteSheet(h); return; }
    if (k === 'b') return readerClick($('[data-r="bm"]', R.el), {r: 'bm'});
    if (k === 'l') return readerClick($('[data-q="listen"]', R.el), {tts: 'toggle'});
    if (k === 'f') { R.immersive = !R.immersive; return R.el.classList.toggle('immersive', R.immersive); }
    if (k === 'd') return readerClick($('[data-q="display"]', R.el), {q: 'display'});
    return;
  }
  if (k === '/') { const q = $('#gq'); if (q && q.offsetParent) { e.preventDefault(); q.focus(); } return; }
  if (e.target.classList && e.target.classList.contains('spine') && /Arrow/.test(k)) {
    e.preventDefault(); const sh = e.target.parentElement, row = $$('.spine[data-book]', sh);
    if (k === 'ArrowRight' || k === 'ArrowLeft') { const n = row[row.indexOf(e.target) + (k === 'ArrowRight' ? 1 : -1)]; (n || e.target).focus(); }
    else { const shs = $$('.shelf'); const n = shs[shs.indexOf(sh) + (k === 'ArrowDown' ? 1 : -1)]; const tg = n && $('.spine[data-book]', n); (tg || e.target).focus(); }
  }
});
document.addEventListener('dragover', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) d.classList.remove('over'); });
document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('#drop'); if (!d) return; e.preventDefault(); if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files); });
let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (R.el && $('#flow', R.el)) { R.anchor = anchorWord(); layoutPages(); } else if (R.el) drawInk(); }, 120); });
document.addEventListener('visibilitychange', () => { if (document.hidden && R.autoH) { /* auto-scroll pauses itself while hidden */ } });


document.addEventListener('click', e => { const a = app(); if (!a) return; if (e.target.closest('[data-act="railmenu"]')) { e.preventDefault(); e.stopPropagation(); if (a.dataset.railopen) delete a.dataset.railopen; else a.dataset.railopen = '1'; return; } if (a.dataset.railopen && (!e.target.closest('.side') || e.target.closest('.nav a'))) delete a.dataset.railopen; }, true);
