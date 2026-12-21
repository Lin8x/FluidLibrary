/* ---------- reader input ---------- */
function ribbonUI(on) {
  const body = $('#rbody', R.el); if (!body) return; let rb = $('.pbm', body);
  if (!on) { rb && rb.remove(); return; }
  if (rb) return; const d = design((bmHere() || {}).design || S.defDesign);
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
function rGlobalSheet() {
  const ov = sheet('Settings for all books', '<div id="rgl"></div><p class="xs muted" style="margin-top:12px">Fonts, text size, page color and the rest are in <a href="#prefs-reading" data-act="rgoset">Settings › Reading defaults</a>.</p>');
  ov.classList.add('rglobal'); refreshGlobal();
}
function refreshGlobal() { const g = $('#rgl'); if (g) g.innerHTML = readDefaults(); }
function palette() {
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="scrim"></div><div class="pal" role="dialog" aria-label="Search everything"><input id="palq" placeholder="Search books, authors, notes, settings…" aria-label="Search everything"><div class="res" id="palr"></div></div>`;
  layer().appendChild(ov); ov.querySelector('.scrim').onclick = () => closeOv(ov);
  let idx = 0, res = [];
  const all = () => [...allBooks().map(b => ({i: 'book', l: b.t, s: b.a, f: () => go('book-' + b.id)})), ...S.hl.map(h => ({i: 'hl', l: hlText(h).slice(0, 60), s: 'Highlight · ' + byId(h.book).t, f: () => go('book-' + h.book)})),
    ...NAV.map(([v, l, i]) => ({i, l, s: 'Go to', f: () => go(v)})), ...SECT.filter(s => s.length > 1).map(s => ({i: s[2], l: s[1], s: 'Settings', f: () => go('prefs-' + s[0])})),
    {i: 'spark', l: 'Play 2026 Reading Rewind', s: 'Action', f: wrapped}, {i: 'target', l: 'Edit reading goal', s: 'Action', f: goalSheet}, {i: 'bell', l: 'Reading reminders', s: 'Action', f: remSheet}, {i: 'plus', l: 'Add books', s: 'Action', f: importSheet}, {i: 'spark', l: 'Turn off book animations', s: 'Action', f: () => { S.prefs.anim.lift = S.prefs.anim.open = false; S.prefs.anim.turn = 'none'; save('prefs'); toast('Book animations off'); }}];
  const draw = () => { const q = $('#palq', ov).value.toLowerCase(); res = all().filter(r => !q || (r.l + ' ' + r.s).toLowerCase().includes(q)).slice(0, 12); idx = Math.min(idx, res.length - 1);
    $('#palr', ov).innerHTML = res.length ? res.map((r, k) => `<button data-pal="${k}" class="${k === idx ? 'on' : ''}">${ico(r.i, 18)}<span>${esc(r.l)}</span><small>${esc(r.s)}</small></button>`).join('') : '<p class="muted" style="padding:12px">Nothing found.</p>'; };
  draw(); $('#palq', ov).focus();
  $('#palq', ov).oninput = () => { idx = 0; draw(); };
  $('#palq', ov).onkeydown = e => { if (e.key === 'ArrowDown') { idx = Math.min(res.length - 1, idx + 1); draw(); e.preventDefault(); } if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); draw(); e.preventDefault(); } if (e.key === 'Enter' && res[idx]) { closeOv(ov); res[idx].f(); } };
  $('#palr', ov).onclick = e => { const b = e.target.closest('[data-pal]'); if (b) { closeOv(ov); res[+b.dataset.pal].f(); } };
}
function keysSheet() { sheet('Keyboard shortcuts', keysTable(), {center: true}); }
// Online lookup (simulated): search a source, pick the right match, then tick which details to use.

/* ---------- segmented controls ---------- */
function segChange(name, v, btn) {
  if (name.startsWith('tr')) return trSeg(name, v, btn);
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
    case 'ttsspeed': if (R.el) { S.r.ttsSpeed = +v; save('r'); } else { S.prefs.ttsSpeed = +v; save('prefs'); } mark(); if (R.el) updateTTSUI(); return;
    case 'meta': S.prefs.metaSrc = v; save('prefs'); return mark();
    case 'channel': S.prefs.channel = v; save('prefs'); API.updates.savePrefs({channel: v}); UPD.info = null; toast(v === 'beta' ? 'You\'ll get beta updates (GitHub pre-releases)' : 'Back on the stable channel'); return mark();
    case 'lockkind': S.prefs.lockKind = v; save('prefs'); return render(true);
    case 'ralign': S.r.align = v; save('r'); return rr();
    case 'rview': return setView(v);
    case 'toastlvl': S.prefs.toasts = v; save('prefs'); return mark ? mark() : render(true);
    case 'pdfview': S.prefs.pdfView = v; save('prefs'); return mark();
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
  const t = e.target.closest('button, a, [data-book], [data-act], tr[data-book], a[data-href], a[data-ext]');
  if (menuEl && !e.target.closest('.menu')) closeMenu();
  if (!t) return;
  const d = t.dataset;
  if (d.v && t.parentElement && t.parentElement.dataset.seg) return segChange(t.parentElement.dataset.seg, d.v, t);
  if (d.go) { e.preventDefault(); return go(d.go); }
  if (d.sv) { e.preventDefault(); S.lib.sv = d.sv; save('lib'); return go('library'); }
  if (d.book && !t.closest('.reader')) { e.preventDefault(); return openBook(d.book, t); }
  if (d.read) { const from = t.closest('.cont') ? $('.cont .cv') : $('.bk .cvbox .cv'); return openRead(d.read, from); }
  if (d.listen) return openReader(byId(d.listen), {listen: true});
  if (d.author) { S.lib.q = d.author; S.lib.sv = 'all'; save('lib'); return go('library'); }
  if (d.f) { const a = S.lib.f[d.f]; const i = a.indexOf(d.v); i < 0 ? a.push(d.v) : a.splice(i, 1); save('lib'); return refreshFilters(); }
  if (d.unf) { const f = S.lib.f; if (d.unf === 'q') S.lib.q = ''; else if (d.unf === 'rating') f.rating = 0; else if (d.unf === 'drm' || d.unf === 'audio') f[d.unf] = false; else f[d.unf] = f[d.unf].filter(x => x !== d.v); save('lib'); return render(); }
  if (d.sortcol) { if (S.lib.sort === d.sortcol) S.lib.dir *= -1; else { S.lib.sort = d.sortcol; S.lib.dir = 1; } save('lib'); return render(); }
  if (d.rate) { const b = byId(d.id); const v = b.rating === +d.rate ? 0 : +d.rate; API.call('put', {kind: 'book', id: b.id, patch: {rating: v}}); loadBooks(); render(true); return toast(v ? `Rated ${v} star${v > 1 ? 's' : ''}` : 'Rating cleared'); }
  if (d.edit) return editSheet(d.edit);
  if (d.savemeta) return saveMeta(d.savemeta);
  if (d.thm) { S.prefs.appTheme = d.thm; Object.assign(S.prefs.col, {tint: null, acc: null, acc2: null, strength: null}); if (d.tm) { S.theme = d.tm; store.set('theme', d.tm); } mk(); save('prefs'); applyLook(); return render(true); }
  if (d.delthm) { S.prefs.myThemes = S.prefs.myThemes.filter(t => t.id !== d.delthm); if (S.prefs.appTheme === d.delthm) S.prefs.appTheme = 'library'; save('prefs'); applyLook(); toast('Theme deleted'); return render(true); }
  if (d.bookr) { delete S.bookR[d.bookr]; save('bookR'); toast('Back on your defaults'); if (R.el) { if (R.b.id == d.bookr) { loadBookR(R.b); buildReader(); } return refreshGlobal(); } return render(true); }
  if (d.colreset) { S.prefs.col[d.colreset] = null; save('prefs'); applyLook(); return render(true); }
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
  if (d.ttsget !== undefined) return ttsGet();
  // read-aloud controls (11-voices.js)
  const inBook = !!(R.el && t.closest('.reader'));
  const ttsRefresh = () => inBook ? refreshPanel() : render(true);
  if (d.lspeed) { setTts('ttsSpeed', +d.lspeed, !!d.book); if (inBook) updateTTSUI(); return ttsRefresh(); }
  if (d.tpause) { setTts('ttsPause', d.tpause, !!d.book); return ttsRefresh(); }
  if (d.tfollow) { S.prefs.ttsFollow = d.tfollow; save('prefs'); if (R.el) R.el.className = readerClasses(); return ttsRefresh(); }
  if (d.rback !== undefined) { t.parentNode.removeChild(t); const s0 = sentSpans(R.tts ? R.tts.s : 0), w0 = s0.flatMap(x => $$('.w', x))[R.tts ? R.tts.w : 0]; if (w0 || s0[0]) followTo(w0 || s0[0], true); return; }
  if (d.ownv) { delete S.bookR[d.ownv]; save('bookR'); toast('That book now reads with your defaults'); return render(true); }
  if (d.sayscope) { R.sayScope = d.sayscope; return ttsRefresh(); }
  if (d.saysug) { const i = $('[data-say1]', t.closest('.laccb') || document); if (i) { i.value = d.saysug; $('[data-say2]', t.closest('.laccb') || document).focus(); } return; }
  if (d.sayhear) return hearVoice(ttsVoiceSel(), d.sayhear, t);
  if (d.sayadd !== undefined) {
    const box = t.closest('.laccb') || document, w = $('[data-say1]', box).value.trim(), x = $('[data-say2]', box).value.trim();
    if (!w || !x) return toast('Type the word, and how to say it');
    const book = !!d.book && (R.sayScope || 'book') === 'book', list = (book ? S.r.ttsSays : S.prefs.ttsSays) || [];
    const next = list.filter(([a]) => a.toLowerCase() !== w.toLowerCase()).concat([[w, x]]);
    if (book) { S.r.ttsSays = next; save('r'); } else { S.prefs.ttsSays = next; save('prefs'); }
    PCACHE.clear(); toast(`“${w}” will be said “${x}”`); return ttsRefresh();
  }
  if (d.saydel) { const [sc, ...rest] = d.saydel.split(':'), w = rest.join(':'); if (sc === 'book') { S.r.ttsSays = (S.r.ttsSays || []).filter(([a]) => a !== w); if (!S.r.ttsSays.length) delete S.r.ttsSays; save('r'); } else { S.prefs.ttsSays = (S.prefs.ttsSays || []).filter(([a]) => a !== w); save('prefs'); } PCACHE.clear(); return ttsRefresh(); }
  if (d.sayexport !== undefined) return exportSays(!!d.book);
  if (d.sayimport !== undefined) return importSays(!!d.book);
  if (t.closest('.reader') && readerClick(t, d, e)) return;
  if (t.closest('.reader')) { const ln = t.closest('a[data-href],a[data-ext]'); if (ln) { e.preventDefault(); return followLink(ln); } }
  if (d.act) { e.preventDefault(); return act(d.act, t); }
  if (t.id === 'flash' || t.closest('#flash')) { const f = $('#flash .fin'); f.style.transform = f.style.transform ? '' : 'rotateY(180deg)'; }
});
function prompt2(m) {
  const ov = sheet('Bookmark note', `<textarea id="bmn" rows="3" autofocus>${esc(m.note)}</textarea>`, {center: true, foot: '<button class="btn pri" data-bmsave>Save</button>'});
  ov.querySelector('[data-bmsave]').onclick = () => { m.note = $('#bmn').value; save('bms'); closeOv(ov); render(true); };
}
function goBm(m) { const b = byId(m.book); if (!b) return toast('That book is no longer in your library'); openReader(b, {loc: m.loc, msg: 'Opened at your bookmark: ' + m.where}); }
// Links inside a book go to that place; web links open in the browser.
async function followLink(a) {
  if (a.dataset.ext) return API.openExternal(a.dataset.ext).catch(() => toast("That link couldn't be opened"));
  const [path, frag] = a.dataset.href.split('#');
  const i = (R.info.chapters || []).findIndex(c => c.path === path);
  if (i < 0) return;
  if (i !== R.ch) await goChapter(i, 'start');
  if (frag) { const el = $('#c-' + CSS.escape(frag), R.el); const w = el && (el.matches('.w') ? el : $('.w', el) || (el.nextElementSibling && $('.w', el.nextElementSibling))); if (w) jumpTo(+w.dataset.i); }
}
function readerClick(t, d, e) {
  if (d.r) {
    const r = d.r;
    if (r === 'close') { closeReader(); return true; }
    if (r === 'toc') { tocSheet(); return true; }
    if (r === 'search') { if (!hasText(R.b)) { const o = sheet('Search in this book', noText('Search'), {center: true}); return true; } searchSheet(); return true; }
    if (r === 'bm') { const ex = bmHere(); if (ex) { S.bms = S.bms.filter(m => m !== ex); save('bms'); toast('Bookmark removed'); } else { const loc = curLoc(); const m = {id: uid(), book: R.b.id, loc, where: R.b.fmt === 'CBZ' || isOrig() ? `Page ${(R.b.fmt === 'CBZ' ? R.cpage : R.opage) + 1}` : `${whereLabel()} · ${Math.round(bookFrac() * 100)}%`, note: '', design: S.defDesign, at: Date.now()}; S.bms.push(m); save('bms'); toast('Bookmarked', 'Add a note', () => prompt2(m)); } posUI(); return true; }
    if (r === 'nextch') { goChapter(R.ch + 1, 'start'); return true; }
    if (r === 'more') { menu(t, mItems([['details','Book details','info'],['side','Side by side','layers'],['eink','E-ink mode','sun'],['shortcuts','Keyboard shortcuts','key'],...(R.b.status !== 'finished' ? [['fin','Mark as finished','check']] : [])]), v => { if (v === 'details') { const id = R.b.id; closeReader(true); go('book-' + id); } if (v === 'side') { if (R.side) { R.side = null; buildReader(); } else if (isOrig() || R.b.fmt === 'CBZ') toast('Side by side works with text books'); else sidePicker(); } if (v === 'eink') { S.prefs.eink = !S.prefs.eink; save('prefs'); buildReader(); } if (v === 'shortcuts') keysSheet(); if (v === 'fin') markFinished(R.b.id); }); return true; }
    if (r === 'prev' || r === 'next') { if (t.classList.contains('tapnav')) { if (S.r.tap === 'off') return true; if (S.r.tap === 'next') { turn(1); return true; } } turn(r === 'next' ? 1 : -1); return true; }
    if (r === 'cl' || r === 'cr') { const rtl = R.cdir === 'rtl'; turn((r === 'cr') !== rtl ? 1 : -1); return true; }
  }
  if (d.q) {
    const q = d.q;
    if (q === 'close') { R.panel = false; buildReader(); return true; }
    if (q === 'pen') { R.pen = !R.pen; buildReader(); if (R.pen) toast(penCfg.stylusOnly ? 'Draw with your stylus. Fingers still turn pages and select text.' : (coarse() ? 'Draw with your finger. Use the arrows at the sides to turn pages.' : 'Draw with your mouse. Use the arrows at the sides or the keyboard to turn pages.')); return true; }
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
    if (d.sa === 'translate') trSelection(ctx);
    if (d.sa === 'copy') { navigator.clipboard && navigator.clipboard.writeText(ctx.text).catch(() => {}); closeSelbar(); toast('Copied'); }
    if (d.sa === 'quote') { closeSelbar(); quoteSheet(ctx.text || hlText(ctx)); }
    if (d.sa === 'find') { closeSelbar(); searchSheet(); setTimeout(() => { const i = $('#bsq'); if (i) { i.value = (ctx.text || '').split(/\s+/).slice(0, 4).join(' '); i.dispatchEvent(new Event('input')); } }, 50); }
    if (d.sa === 'web') { closeSelbar(); API.openExternal('https://duckduckgo.com/?q=' + encodeURIComponent((ctx.text || '').slice(0, 200))).catch(() => {}); }
    if (d.sa === 'sentence') { const s = $(`.w[data-i="${ctx.a}"]`, R.el).closest('.s'); const rg = document.createRange(); rg.selectNodeContents(s); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg); const r = selRange(); r && selectionBar(r); }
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
  if (d.tts === 'get') { ttsGet(); return true; }
  if (d.tts) {
    if ((d.tts === 'back' || d.tts === 'fwd') && !R.tts) R.tts = {on: false, s: firstSentence(), w: 0, sleep: 0};
    if (d.tts === 'toggle') { if (!R.tts || !R.tts.on) { startTTS(); } else { R.tts.on = false; R.tts.gen = (R.tts.gen || 0) + 1; clearTimeout(R.tts.h); pauseVoices(); R.tts.w = 0; showTTSPos(true); mediaUpdate(sentenceText(R.tts.s)); } }
    if (d.tts === 'back') { if (R.tts.w > 1) R.tts.w = 0; else R.tts.s = Math.max(0, R.tts.s - 1); R.tts.w = 0; clearTimeout(R.tts.h); showTTSPos(true); if (R.tts.on) R.tts.h = setTimeout(ttsStep, 350); }
    if (d.tts === 'fwd') { R.tts.s++; R.tts.w = 0; clearTimeout(R.tts.h); showTTSPos(true); if (R.tts.on) R.tts.h = setTimeout(ttsStep, 350); }
    if (d.tts === 'stop') { stopTTS(); R.tts = null; mediaStop(); }
    updateTTSUI(); return true;
  }
  if (d.pc) { penCfg.color = d.pc; $$('.pentools .cdot', R.el).forEach(b => b.classList.toggle('on', b === t)); return true; }
  if (d.pu !== undefined) { inkUndo(); return true; }
  if (d.pclear !== undefined) { inkClearPage(); return true; }
  if (d.inkgo) { const k = d.inkgo[0], n = +d.inkgo.slice(1); R.panel = false; if (k === 'c') { R.cpage = n; buildReader(); } else if (k === 'o') { R.opage = n; buildReader(); } else goChapter(n, 'start'); return true; }
  if (d.gohl) { const h = S.hl.find(x => x.id === d.gohl); if (!h) return true; (async () => { if (isOrig()) await setView('text'); if ((h.ch || 0) !== R.ch) await goChapter(h.ch || 0, 'start'); if (phone()) { R.panel = false; buildReader(); } setTimeout(() => jumpTo(h.a), 80); })(); return true; }
  if (d.delhl) { const h = S.hl.find(x => x.id === d.delhl); S.hl = S.hl.filter(x => x !== h); save('hl'); applyHl(); refreshPanel(); toast('Highlight removed', 'Undo', () => { S.hl.push(h); save('hl'); applyHl(); refreshPanel(); }); return true; }
  if (d.delbm) { S.bms = S.bms.filter(x => x.id !== d.delbm); save('bms'); refreshPanel(); posUI(); return true; }
  if (d.gobm2) { const m = S.bms.find(x => x.id === d.gobm2); if (m) { R.panel = false; goLoc(m.loc); } return true; }

  return false;
}
function liveR() {
  if (!R.el) return; const r = S.r;
  Object.entries({'--fs': r.fs + 'px', '--lh': r.lh, '--mx': r.mx + '%', '--ps': (r.ps || (r.ti ? 0 : .8)) + 'em', '--ls': r.ls + 'em', '--ti': r.ti + 'em', '--mw': r.mw + 'px'}).forEach(([k, v]) => R.el.style.setProperty(k, v));
  clearTimeout(R.lt); R.anchor = anchorWord(); R.lt = setTimeout(() => { layoutPages(); applyHl(); }, 60);
}

/* ---------- actions ---------- */
function act(a, t) {
  const id = t.dataset.id || null;
  const A = {
    palette, goal: goalSheet, reminders: remSheet, import: importSheet, pick: pickBooks, filters: filtersSheet, keys: keysSheet,
    syncnow: () => syncNow(true),
    sortmenu: () => menu(t, mItems(['Sort by', ...SORTS.map(s => [s[0], s[1]]), '-', 'Order', ['asc', S.lib.sort === 'title' || S.lib.sort === 'author' ? 'A to Z' : 'Low to high'], ['desc', S.lib.sort === 'title' || S.lib.sort === 'author' ? 'Z to A' : 'High to low']], S.lib.sort) + `<style>.menu [data-v="${S.lib.dir > 0 ? 'asc' : 'desc'}"]{color:var(--acc);font-weight:600}</style>`, v => { if (v === 'asc' || v === 'desc') S.lib.dir = v === 'asc' ? 1 : -1; else { S.lib.sort = v; S.lib.dir = ['added','last','prog','rating'].includes(v) ? -1 : 1; } save('lib'); render(); }),
    groupmenu: () => menu(t, mItems(['Group shelves by', ...GROUPS.map(g => [g[0], g[1]])], S.lib.group), v => { S.lib.group = v; save('lib'); render(); }),
    clearf: () => { S.lib.f = clone(D.lib.f); S.lib.q = ''; save('lib'); while ($('#layer > .ov')) closeOv(); render(); },
    newshelf: () => shelfSheet(),
    railmenu: () => { const a = app(); if (a.dataset.railopen) delete a.dataset.railopen; else a.dataset.railopen = '1'; },
    sharebook: () => shareBookSheet(byId(id)),
    bookmore: () => { const b = byId(id); menu(t, mItems([...(b.status !== 'finished' ? [['fin','Mark as finished','check']] : []), ['shelf','Shelves','lib'], ['dl','Save a copy of the file','dl'], ['rset','Reading settings for this book','sliders'], '-', ['rm','Remove from library','trash']]), v => {
      if (v === 'fin') markFinished(id);
      if (v === 'shelf') editSheet(id);
      if (v === 'dl') API.storage.loadBook(b.hash).then(x => x ? API.saveFiles([{name: b.path || (b.t + '.' + b.fmt.toLowerCase()), data: x}]).then(n => n && toast('Saved'), e => toast(String(e.message || e))) : toast("The file isn't on this device"));
      if (v === 'rset') go('prefs-bookr');
      if (v === 'rm') { const ov = sheet('Remove “' + b.t + '”?', `<p>This removes the book, its highlights, notes, bookmarks and drawings from your library${S.sync.on ? ' on every linked device' : ''}. The original file you imported isn't touched.</p>`, {center: true, foot: '<button class="btn ghost" data-rmno>Keep it</button><button class="btn danger" data-rmyes>Remove</button>'}); ov.querySelector('[data-rmno]').onclick = () => closeOv(ov); ov.querySelector('[data-rmyes]').onclick = () => { API.call('delete_book', {id}); if (!allBooks().some(x => x.id !== id && x.hash === b.hash)) API.storage.saveBook(b.hash, undefined); closeOv(ov); loadData(); go('library'); toast('Removed'); }; }
    }); },
    statusmenu: () => menu(t, mItems([['unread','Not started'],['reading','Reading'],['finished','Finished'],['wish','Wishlist'],['dnf','Did not finish']], byId(id).status), v => { const patch = {status: v}; if (v === 'finished') { patch.finished = Date.now(); patch.progress = 1; } if (v === 'unread') { patch.progress = 0; patch.locator = null; } API.call('put', {kind: 'book', id, patch}); loadBooks(); render(true); toast('Status updated'); }),
    fav: () => { const b = byId(id); API.call('put', {kind: 'book', id, patch: {fav: !b.fav}}); loadBooks(); render(true); toast(!b.fav ? 'Added to favorites' : 'Removed from favorites'); },
    markfinished: () => markFinished(id),
    scanok: () => { R.scanSeen = true; const o = $('.obanner', R.el); if (o) o.remove(); },
    coverclear: () => { API.call('put', {kind: 'book', id, patch: {cover: null}}); loadBooks(); const el = $('#e-cv'); if (el) el.innerHTML = cover(byId(id)); render(true); },
    bookdesign: () => menu(t, mItems(['Bookmark design for this book', ...S.designs.map(x => [x.id, x.name, 'bm'])], S.defDesign), v => toast(`This book now uses “${design(v).name}”`)),
    fetchmeta: () => fetchMeta(id), isbn: () => fetchMeta(id),
    exportmd: () => { const b = byId(id), md = API.call('export_notes', {book: id}); const ov = sheet('Export notes', `<pre id="mdx">${esc(md)}</pre><p class="muted sm">Plain Markdown, ready for Obsidian, Logseq, Notion or any notes app.</p>`, {center: true, foot: `<button class="btn ghost" data-copy="mdx">Copy</button><button class="btn pri" data-mdsave>Save .md file</button>`}); ov.querySelector('[data-mdsave]').onclick = () => API.download(b.t.replace(/[\\/:*?"<>|]+/g, '') + ' notes.md', md, 'text/markdown'); },
    newdesign: () => { S.draft = {id: null, name: 'New design', preset: 'botanic', c1: '#2e4a1e', c2: '#f0f5d8', text: 'Chapter & verse', font: 'Cinzel', hole: true, qr: false, size: '2x6'}; go('bookmarks-designer'); },
    savedesign: () => { const d = S.draft; if (d.id && S.designs.some(x => x.id === d.id)) S.designs = S.designs.map(x => x.id === d.id ? clone(d) : x); else { d.id = uid(); S.designs.push(clone(d)); } save('designs'); toast('Design saved', 'See all', () => go('bookmarks-designs')); },
    defdraft: () => { act('savedesign', t); S.defDesign = S.draft.id; save('defDesign'); toast('Saved and set as your default'); },
    printbm: () => printSheet(), fakeprint: () => window.print(),
    fromcover: () => menu(t, mItems(['Use colors from', ...allBooks().slice(0, 12).map(b => [b.id, b.t])]), v => { const b = byId(v); Object.assign(S.draft, {c1: b.c[0], c2: b.c[2], preset: 'cover'}); render(true); }),
    rdefault: () => { ['voice', 'ttsSays', ...Object.keys(TTS_DEF)].forEach(k => { if (S.r[k] != null) S.prefs[k] = S.r[k]; delete S.r[k]; }); save('prefs'); Object.assign(S.rDef, clone(S.r)); store.set('r', S.rDef); delete S.bookR[R.b.id]; save('bookR'); refreshPanel(); toast('These are now your defaults for every book'); },
    rbookreset: () => { delete S.bookR[R.b.id]; save('bookR'); S.r = clone(S.rDef); R.cdir = S.r.cdir; R.cmode = S.r.cmode; R.focus = S.r.focus === 'guide' ? 'guide' : null; buildReader(); toast('This book is back on your defaults'); },
    rsetdef: () => rGlobalSheet(),
    rglobal: () => rGlobalSheet(),
    rgoset: () => { while ($('#layer > .ov')) closeOv(); if (R.el) closeReader(); go('prefs-reading'); },
    totext: () => setView('text'),
    pdfviewdef: () => { S.prefs.pdfView = R.view; save('prefs'); toast('PDFs you haven\'t set a view for now open in ' + (R.view === 'orig' ? 'original pages' : 'reflowed text')); refreshPanel(); },
    totextplay: async () => { await setView('text', true); R.ptab = 'listen'; R.panel = true; buildReader(); setTimeout(startTTS, 120); },
    voices: () => voicesPage(),
    ttsdefault: () => { ['voice', 'ttsSays', ...Object.keys(TTS_DEF)].forEach(k => { if (S.r[k] != null) S.prefs[k] = S.r[k]; delete S.r[k]; }); save('prefs'); save('r'); PCACHE.clear(); refreshPanel(); toast('These are now your read-aloud defaults for every book'); },
    ttsglobal: () => { closeReader(); go('prefs-listening'); },
    savetweak: () => voicesPage('create', {id: 'c' + Date.now().toString(36), name: '', base: (v => /^custom:/.test(v) ? (customVoice(v.slice(7)) || {}).base || '' : /^kokoro:/.test(v) ? 'kokoro' : v)(ttsVoiceSel()), mix: (v => /^kokoro:/.test(v) ? [[v.slice(7), 100]] : /^custom:/.test(v) ? ((customVoice(v.slice(7)) || {}).mix || []) : [])(ttsVoiceSel()), pitch: ttsOpt('ttsPitch'), expr: ttsOpt('ttsExpr'), var: ttsOpt('ttsVar'), bass: ttsOpt('ttsBass'), treble: ttsOpt('ttsTreble'), dlg: ''}),
    ttsreset: () => { if (R.el && t.closest('.reader')) { ['voice', 'ttsSays', ...Object.keys(TTS_DEF)].forEach(k => delete S.r[k]); save('r'); refreshPanel(); updateTTSUI(); toast('This book reads with your defaults again'); } else { Object.keys(TTS_DEF).forEach(k => delete S.prefs[k]); save('prefs'); render(true); toast('Read-aloud defaults reset (your voice and pronunciations are kept)'); } PCACHE.clear(); },
    bookrpage: () => { while ($('#layer > .ov')) closeOv(); if (R.el) closeReader(true); go('prefs-bookr'); },
    bropen: () => openReader(byId(id)),
    bookrall: () => { S.bookR = {}; save('bookR'); toast('Every book now uses your defaults'); if (R.el) { loadBookR(R.b); buildReader(); return refreshGlobal(); } render(true); },
    pick2: () => sidePicker(),
    sideoff: () => { R.side = null; buildReader(); toast('Side by side is off'); },
    sideprev: () => sideMove(-1), sidenext: () => sideMove(1),
    sbswap: () => { R.side.swap = !R.side.swap; buildReader(); },
    sblink: () => { R.side.link = !R.side.link; const b = $('[data-act=sblink]', R.el); if (b) { b.classList.toggle('on', R.side.link); b.setAttribute('aria-pressed', R.side.link); b.innerHTML = ico(R.side.link ? 'link' : 'unlink', 15); } toast(R.side.link ? 'The panes scroll together' : 'Each pane scrolls on its own'); },
    shufflecol: () => { const h = Math.random() * 360, sp = [150, 40, 200, -50][Math.floor(Math.random() * 4)]; Object.assign(S.prefs.col, {tint: hsl2hex(h, 70, 52), acc: hsl2hex(h + 8, 78, 44), acc2: hsl2hex(h + sp, 80, 56), strength: 100 + Math.round(Math.random() * 6) * 10}); save('prefs'); applyLook(); render(true); toast('New colors. Save them as your own theme if you like them.'); },
    savetheme: () => { const {t, tint, acc, acc2, k} = colors(); const n = 'My theme ' + ((S.prefs.myThemes || []).length + 1); const id = 'my' + uid(); S.prefs.myThemes = (S.prefs.myThemes || []).concat([{id, n, tint, acc: acc[0], accD: acc[1], acc2, k: Math.round(k * 100), wood: S.prefs.col.wood === 'theme' ? t.wood : S.prefs.col.wood}]); S.prefs.appTheme = id; Object.assign(S.prefs.col, {tint: null, acc: null, acc2: null, strength: null}); save('prefs'); applyLook(); render(true); toast(`Saved as “${n}”. It syncs to your other devices.`); },
    copytheme: () => { const {tint, acc, acc2, k} = colors(); const code = 'FLT1:' + btoa(JSON.stringify({tint, acc: acc[0], acc2, k: Math.round(k * 100), bg: S.prefs.col.bg, side: S.prefs.col.side})); if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {}); toast('Theme code copied. Paste it in Settings › Appearance on any device, or send it to a friend.'); },
    resetcol: () => { const keep = {hl: S.prefs.col.hl, page: S.prefs.col.page, pageInk: S.prefs.col.pageInk}; S.prefs.col = Object.assign(clone(D.prefs.col), keep); save('prefs'); applyLook(); render(true); toast('Back to the theme\'s own colors'); },
    resethl: () => { S.prefs.col.hl = clone(D.prefs.col.hl); save('prefs'); applyLook(); render(true); },
    allanimoff: () => { Object.assign(S.prefs.anim, {lift: false, open: false, hover: false, turn: 'none'}); save('prefs'); applyLook(); render(true); toast('All book animations are off'); },
    ...SETTINGS_ACTS(t),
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
  if (t.id === 'rscrub') { const f = +t.value / 100, lf = $('#rleft', R.el); if (lf) lf.textContent = `Go to ${Math.round(f * 100)}%`; return; }
  if (d.set && t.type === 'range') { setPath(d.set, +t.value); const o = t.parentElement.querySelector('output'); if (o) o.textContent = t.value + (d.set === 'prefs.textSize' ? '%' : 'px'); applyLook(); return; }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'rscrub' && R.el) return scrubTo(+t.value / 100);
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
  if (d.colsel) { S.prefs.col[d.colsel] = t.value; save('prefs'); applyLook(); return; }
  if ((d.col || d.colr || d.colhex) && S.view === 'prefs' && !R.el) { render(true); return; }
  if (d.set && t.tagName === 'SELECT' && d.set.startsWith('rd.')) { setPath(d.set, t.value); if (R.el) { loadBookR(R.b); buildReader(); } toast('Default saved for every book'); return; }
  if (d.set && t.tagName === 'SELECT') { if (d.set.startsWith('x.')) return toast('Saved'); setPath(d.set, t.value); if (d.set.startsWith('prefs.libOpen')) { applyLibOpen(); toast('The library will open like this from now on'); } applyLook(); if (R.el) buildReader(); return; }
  if (d.rem && t.type !== 'range') { const ov = t.closest('.ov'); ov._r[d.rem] = t.type === 'checkbox' ? t.checked : t.value; if (d.rem === 'on') ov._draw(); return; }
  if (d.rtime) { t.closest('.ov')._r.times[+d.rtime] = t.value; return; }
  if (d.rb) { S.r[d.rb] = t.checked; save('r'); buildReader(); return; }
  if (false) { penCfg.stylusOnly = t.checked; toast(t.checked ? 'Only a stylus draws. Fingers and mouse turn pages and select text.' : 'Mouse and fingers draw too. Use the side arrows or keys to turn pages.'); return; }
  if (d.tset) {
    const k = d.tset, val = +t.value, book = !!d.book;
    setTts(k, val, book);
    const o = t.parentElement.querySelector('output'), f = d.fmt;
    if (o) o.textContent = f === 'pct' ? Math.round(val * 100) + '%' : f === 'db' ? (val > 0 ? '+' : '') + val + ' dB' : f === 'sec' ? val.toFixed(1) + ' s' : f === 'pitch' ? (val >= 1 ? '+' : '') + Math.round((val - 1) * 100) + '%' : k === 'ttsSpeed' ? val.toFixed(2).replace(/0$/, '') + '×' : k === 'ttsHuman' || k === 'ttsRoom' ? val + '%' : String(val);
    if (book) updateTTSUI(); return;
  }
  if (d.tsw) { setTts(d.tsw, t.checked, !!d.book); return R.el && t.closest('.reader') ? refreshPanel() : render(true); }
  if (d.tdlg !== undefined) { setTts('ttsDlgVoice', t.value, !!d.book); return; }
  if (d.voice !== undefined) { PCACHE.clear(); if (R.el && t.closest('.reader')) { S.r.voice = t.value; save('r'); updateTTSUI(); refreshPanel(); } else { S.prefs.voice = t.value; save('prefs'); } return; }
  if (d.vocab) { const v = store.get('vocab', null); if (v) { v[+d.vocab][3] = t.checked; store.set('vocab', v); } return; }
  if (d.bmfilter !== undefined) { S.bmFilter = t.value; return render(true); }
  if (d.citebook !== undefined) { $('#cite').textContent = citation(byId(t.value)); return; }
  if (d.files !== undefined && t.files.length) return importFiles(t.files);
  if (d.coverpick !== undefined && t.files.length) return setCoverFile(d.coverpick, t.files[0]);
});

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  const k = e.key, typing = e.target.matches && e.target.matches('input, textarea, select');
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'k') { e.preventDefault(); return palette(); }
  if (k === 'Escape') {
    if (menuEl) return closeMenu();
    if (R.el) { const z = $('.zoomed', R.el); if (z) return z.remove(); if ($('.selbar', R.el)) { getSelection().removeAllRanges(); return closeSelbar(); } }
    if (closeOv()) return;
    if (R.el) { const o = $('.rsvp,.tele', R.el); if (o) { o.remove(); clearTimeout(R.rsvpH); R.focus = null; return; } if (R.panel) { R.panel = false; return buildReader(); } if (R.immersive) { R.immersive = false; return R.el.classList.remove('immersive'); } return closeReader(); }
    return;
  }
  if (typing) return;
  if ($('#layer > .ov')) return;
  if (R.el) {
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
document.addEventListener('drop', e => { if (!e.dataTransfer || !e.dataTransfer.files.length) return; e.preventDefault(); const d = e.target.closest && e.target.closest('#drop'); if (d) d.classList.remove('over'); if (R.el) return; importFiles(e.dataTransfer.files); });
document.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (R.el && $('#flow', R.el)) { R.anchor = anchorWord(); layoutPages(); } else if (R.el) drawInk(); }, 120); });
document.addEventListener('visibilitychange', () => { if (document.hidden && R.autoH) { /* auto-scroll pauses itself while hidden */ } });


document.addEventListener('click', e => { const a = app(); if (!a || !a.dataset.railopen) return; if (e.target.closest('[data-act="railmenu"]')) return; if (!e.target.closest('.side') || e.target.closest('.nav a')) delete a.dataset.railopen; }, true);
