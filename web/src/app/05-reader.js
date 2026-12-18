/* ---------- reader ---------- */
const R = {el: null};
const RTHEMES = [['paper','#fbf8f1','#29251f','Paper'],['white','#fff','#111','White'],['sepia','#f3e7cf','#47361f','Sepia'],['gray','#d9d9d6','#222','Gray'],['dark','#1a1a1c','#dcd7cd','Dark'],['black','#000','#c9c4ba','Black'],['eink','#fff','#000','E-ink'],['app','var(--bg)','var(--ink)','Match app theme'],['custom','var(--cpg)','var(--cpk)','Custom colors']];
const FONTS = [['Literata','Literata'],['Georgia','Georgia'],['Libre Baskerville','Baskerville'],['Atkinson Hyperlegible','Atkinson (dyslexia-friendly)'],['Inter','Inter (sans)'],['Oswald','Condensed']];
// Books without a text layer (scanned PDFs) open as their original pages. Features that need text are
// switched off with a reason, until the text is recognized on the device. Any PDF can switch views.
const hasText = b => !b.scan && b.fmt !== 'CBZ';
const origAble = b => b.fmt === 'PDF' || !!b.scan;
const isOrig = () => !!R.b && R.b.fmt !== 'CBZ' && R.view === 'orig';
const viewSeg = () => origAble(R.b) ? `<h4>View</h4>${hasText(R.b) ? seg('rview', [['text', 'Reflowed text'], ['orig', 'Original pages']], R.view, true) + (R.b.fmt === 'PDF' ? `<p class="muted xs" style="margin:6px 0 0">This PDF opens in the view you last read it in. ${R.view !== (S.prefs.pdfView || 'orig') ? `<button class="linkbtn" data-act="pdfviewdef">Open every PDF this way</button>` : `New PDFs open this way too.`}</p>` : '') : '<p class="muted sm">Original pages only: this PDF is scanned images with no text layer.</p>'}` : '';
const noText = (what) => `<div class="lockcard">${ico('lock', 20)}<span class="grow"><b>${what} needs text</b><small>This book is scanned page images with no text layer, so this isn't available for it.</small></span></div>`;
function textHTML() { return trBar() + (R.html || ''); }
// Each book reads with the defaults plus its own changes, unless "use defaults for every book" is on.
function loadBookR(b) {
  const def = S.rDef || S.r;
  if (S.prefs.forceR) { S.r = def; S.rDef = null; }
  else { S.rDef = def; S.r = Object.assign(clone(def), S.bookR[b.id] || {}); }
  R.cdir = S.r.cdir; R.cmode = S.r.cmode; R.focus = S.r.focus === 'guide' ? 'guide' : null; S.r.bionic = S.r.focus === 'bionic' || (S.r.bionic && S.r.focus === 'none');
}
async function openReader(b, opts = {}) {
  if (!b) return;
  closeReader(true);
  Object.assign(R, {b, page: 0, pages: 1, panel: null, ptab: 'display', tts: null, focus: null, side: null, pen: null, auto: 0, cpage: 0, opage: 0, cmode: 'page', cdir: 'rtl', immersive: false, anchor: null, html: '', ch: 0, urls: new Map(), inkUndo: [], scanSeen: false});
  loadBookR(b);
  if (b.fmt === 'CBZ' && !S.bookR[b.id] && b.rtl === false && R.cdir === 'rtl' && !S.prefs.forceR) R.cdir = 'ltr';
  R.view = origAble(b) ? (!hasText(b) ? 'orig' : b.view || (b.fixed && b.fmt === 'PDF' ? S.prefs.pdfView || 'orig' : 'text')) : 'text'; R.ozoom = 1; R.ofit = 'page';
  const el = document.createElement('div'); el.className = readerClasses(); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Reading ' + b.t);
  el.innerHTML = `<div class="rload">${cover(b)}<p class="muted">Opening…</p></div>`;
  app().appendChild(el); R.el = el;
  // Pictures change the page count once they load: lay the pages out again, keeping the place.
  el.addEventListener('load', e => { if (e.target.tagName === 'IMG' && e.target.closest('#flow')) { clearTimeout(R.imgT); R.imgT = setTimeout(() => { if (R.el !== el) return; R.anchor = anchorWord(); layoutPages(); posUI(); }, 120); } }, true);
  const loc = opts.loc || b.locator || {};
  try {
    await loadContent(b);
    if (R.el !== el) return;
    if (b.fmt === 'CBZ') R.cpage = loc.page || 0;
    else if (R.view === 'orig') R.opage = loc.opage != null ? loc.opage : (loc.ch || 0) * 10;
    else { await loadChapter(loc.ch || 0); R.anchor = loc.w || 0; }
    if (R.view === 'orig' && b.fmt === 'PDF' && hasText(b) && false) await loadChapter(0);
  } catch (e) { if (R.el === el) { el.remove(); R.el = null; } toast(String(e && e.message || e)); return; }
  if (R.el !== el) return;
  R.sess = {start: Date.now(), last: Date.now(), active: 0, frac0: b.prog || 0};
  buildReader();
  if (b.prog > 0 && b.prog < 1 && !opts.loc) setTimeout(() => toast(`Picked up where you left off${b.last ? ', ' + ago(+b.last) : ''}`), 300);
  if (opts.loc && opts.msg) setTimeout(() => toast(opts.msg), 300);
  if (opts.listen && hasText(b)) { if (R.view === 'orig') await setView('text', true); if (R.el !== el) return; R.ptab = 'listen'; R.panel = true; buildReader(); setTimeout(startTTS, 120); }
  else if (S.r.focus === 'rsvp' || S.r.focus === 'tele') setTimeout(() => { if (R.el && R.b === b) { R.focus = S.r.focus; S.r.focus === 'rsvp' ? rsvp() : tele(); } }, 700);
}
function closeReader(silent) {
  if (!R.el) return;
  savePosNow(); endSess();
  if (S.rDef) { S.r = S.rDef; S.rDef = null; }
  stopTTS(); clearInterval(R.autoH); clearTimeout(R.rsvpH); R.el.remove(); R.el = null;
  if (R.urls) { R.urls.forEach(u => u && URL.revokeObjectURL(u)); R.urls = new Map(); }
  API.flush(); loadBooks();
  if (!silent) { render(true); }
}
function savePosNow() { if (!R.el || !R.b || (!R.html && R.b.fmt !== 'CBZ' && !isOrig())) return; clearTimeout(posT); try { API.call('progress', {id: R.b.id, fraction: bookFrac(), locator: curLoc()}); } catch {} }
function readerClasses() {
  const t = S.prefs.eink ? 'eink' : S.r.theme;
  return `reader t-${t} rf-${gOpt('ttsFollow') || 'box'} ${gOpt('ttsDim') ? 'rfdim' : ''} ${R.immersive ? 'immersive' : ''} ${animOn() ? '' : 'noanim'} ${R.pen ? 'penon' : ''} ${R.pen && !penCfg.stylusOnly ? 'fingerdraw' : ''}`;
}
function buildReader() {
  const b = R.b, el = R.el, r = S.r, comic = b.fmt === 'CBZ';
  if (R.el.querySelector('#flow')) R.anchor = anchorWord();
  el.className = readerClasses();
  Object.entries({'--fs': r.fs + 'px', '--lh': r.lh, '--rf': `'${r.font}'`, '--mx': r.mx + '%', '--ta': r.align, '--ps': (r.ps || (r.ti ? 0 : .8)) + 'em', '--ls': r.ls + 'em', '--ti': r.ti + 'em', '--mw': r.mw + 'px'}).forEach(([k, v]) => el.style.setProperty(k, v));
  const marked = !!bmHere();
  el.innerHTML = `<div class="rtop"><button class="ib" data-r="close" aria-label="Close book">${ico('chevl')}</button><button class="ib" data-r="toc" aria-label="Contents">${ico('toc')}</button>
      <div class="t"><b>${esc(b.t)}</b><small id="rwhere">${esc(whereLabel())}</small></div>
      ${trTopBtn()}<button class="ib" data-r="search" aria-label="Search in book">${ico('search')}</button><button class="ib" data-r="bm" aria-label="${marked ? 'Remove bookmark' : 'Bookmark this page'}" aria-pressed="${marked}" style="${marked ? 'color:var(--acc)' : ''}">${marked ? `<svg class="i" viewBox="0 0 24 24" style="fill:currentColor">${P.bm}</svg>` : ico('bm')}</button><button class="ib" data-r="more" aria-label="More">${ico('more')}</button></div>
    <div class="rbody" id="rbody">${bodyHTML()}</div>
    <div class="rbot">${R.tts ? playerHTML() : ''}<div class="scrub"><span id="rpg">${comic || isOrig() ? 'Page ' + ((comic ? R.cpage : R.opage) + 1) + ' of ' + R.npages : ''}</span><input type="range" id="rscrub" min="0" max="100" value="0" aria-label="Position in book"><span id="rleft"></span></div>
      <div class="qs">${[['display','Display','aa'],['mode','Read mode','layers'],['listen','Listen','head'],['notes','Notes','notes'],['pen','Pen','pen'],['full','Focus','expand']].map(([k, l, i]) => `<button class="qb ${(k === 'pen' && R.pen) || (R.panel && R.ptab === k) ? 'on' : ''} ${k === 'listen' && (!hasText(b) || isOrig()) ? 'dim' : ''}" data-q="${k}" aria-label="${l}">${ico(i, 20)}${l}</button>`).join('')}</div></div>
    ${R.panel ? panelHTML() : ''}`;
  if (!comic && !R.side && !isOrig()) requestAnimationFrame(() => { layoutPages(); applyHl(); if (R.tts) showTTSPos(); });
  if (!comic && R.side) setupSide();
  if (comic) { setupComic(); posUI(bookFrac()); }
  if (isOrig()) { R.drawing = drawOrig(); posUI(bookFrac()); }
  requestAnimationFrame(() => drawInk());
  bindReader(); trStrip();
}
function bodyHTML() {
  const b = R.b, r = S.r;
  if (b.fmt === 'CBZ') return comicHTML();
  if (R.side) return sideHTML();
  if (isOrig()) return origHTML();
  const scroll = r.layout === 'scroll';
  return `<div class="pagearea" id="pa"><div class="flow ${scroll ? 'scroll' : ''} ${r.bionic ? 'bionic' : ''}" id="flow" lang="${esc(bookLang())}" style="${r.bold ? 'font-weight:600' : ''}">${textHTML()}</div>${R.focus === 'guide' ? '<div class="guide" id="guide" style="top:35%"></div>' : ''}</div>
    ${showArrows() ? `<button class="edgebtn l" data-r="prev" aria-label="Previous page">${ico('chevl')}</button><button class="edgebtn r" data-r="next" aria-label="Next page">${ico('chevr')}</button>` : ''}${R.pen ? penHTML() : ''}`;
}

/* layout */
function step() { return R.W + R.gap; }
function spread() { const r = S.r; return r.layout === 'spread' || (r.layout === 'auto' && R.W > 860); }
function layoutPages() {
  const pa = $('#pa', R.el), fl = $('#flow', R.el); if (!pa || !fl) return;
  if (S.r.layout === 'scroll') {
    fl.style.columnWidth = ''; fl.style.width = ''; fl.style.transform = '';
    if (R.scrollEnd) { fl.scrollTop = fl.scrollHeight; R.scrollEnd = false; }
    else if (R.anchor != null) { const w = $(`.w[data-i="${R.anchor}"]`, fl); if (w) fl.scrollTop = w.offsetTop - 20; }
    R.anchor = null;
    const upd = () => { posUI(); savePos(); };
    fl.onscroll = upd; posUI(); drawInk(); return;
  }
  const W = pa.clientWidth, gap = Math.max(32, W * .06); R.W = W; R.gap = gap;
  fl.style.setProperty('--colh', fl.clientHeight + 'px');
  fl.style.width = W + 'px'; fl.style.columnGap = gap + 'px'; fl.style.columnWidth = (spread() ? (W - gap) / 2 : W) + 'px';
  R.pages = Math.max(1, Math.round((fl.scrollWidth + gap) / step()));
  if (R.anchor != null) { const w = $(`.w[data-i="${R.anchor}"]`, fl); if (w) R.page = Math.floor(w.offsetLeft / step()); R.anchor = null; }
  setPage(Math.min(R.page, R.pages - 1));
  drawInk();
}
// Where the reader is in this chapter (0 to 1).
function chFrac() {
  const fl = $('#flow', R.el); if (!fl) return 0;
  if (S.r.layout === 'scroll') return fl.scrollTop / Math.max(1, fl.scrollHeight - fl.clientHeight);
  return R.pages > 1 ? R.page / (R.pages - 1) : 0;
}
function anchorWord() {
  const fl = $('#flow', R.el); if (!fl) return null;
  const ws = $$('.w', fl);
  if (S.r.layout === 'scroll') { const w = ws.find(w => w.offsetTop >= fl.scrollTop); return w ? +w.dataset.i : (ws.length ? +ws[ws.length - 1].dataset.i : null); }
  if (!R.W) return null; const w = ws.find(w => Math.floor(w.offsetLeft / step()) >= R.page); return w ? +w.dataset.i : null;
}
function setPage(p) {
  const fl = $('#flow', R.el); if (!fl) return;
  R.page = p; fl.style.transition = 'none'; fl.style.transform = `translateX(${-p * step()}px)`;
  posUI(); savePos();
}
function posUI() {
  const pg = $('#rpg', R.el), lf = $('#rleft', R.el), sc = $('#rscrub', R.el); if (!pg) return;
  const frac = bookFrac();
  if (R.b.fmt === 'CBZ' || isOrig()) { const cur = (R.b.fmt === 'CBZ' ? R.cpage : R.opage) + 1; pg.textContent = `Page ${cur} of ${R.npages}`; lf.textContent = `${Math.round(frac * 100)}%`; }
  else {
    const cf = chFrac(), cw = chWords()[R.ch] || R.words || 0, leftMin = Math.max(0, cw * (1 - cf) / 250);
    pg.textContent = S.r.layout === 'scroll' ? (R.nch > 1 ? `Part ${R.ch + 1} of ${R.nch}` : `${Math.round(cf * 100)}% of the chapter`) : `Page ${R.page + 1} of ${R.pages}${spread() ? ' (spread)' : ''}${R.nch > 1 ? ` · part ${R.ch + 1} of ${R.nch}` : ''}`;
    lf.textContent = `${leftMin >= 1 ? Math.round(leftMin) + ' min left in chapter · ' : ''}${Math.round(frac * 100)}%`;
  }
  sc.value = Math.round(frac * 1000) / 10;
  const wh = $('#rwhere', R.el); if (wh) wh.textContent = whereLabel();
  const bmb = $('[data-r="bm"]', R.el); if (bmb) { const on = !!bmHere(); bmb.style.color = on ? 'var(--acc)' : ''; bmb.innerHTML = on ? `<svg class="i" viewBox="0 0 24 24" style="fill:currentColor">${P.bm}</svg>` : ico('bm'); bmb.setAttribute('aria-pressed', on); ribbonUI(on); }
}
// The bookmark on the visible page, if there is one.
function bmHere() {
  if (!R.b) return null;
  const mine = S.bms.filter(m => m.book === R.b.id);
  if (R.b.fmt === 'CBZ') return mine.find(m => m.loc && m.loc.page === R.cpage);
  if (isOrig()) return mine.find(m => m.loc && m.loc.opage === R.opage);
  const fl = $('#flow', R.el); if (!fl) return null;
  return mine.find(m => { if (!m.loc || m.loc.ch !== R.ch) return false; const w = $(`.w[data-i="${m.loc.w}"]`, fl); if (!w) return false;
    if (S.r.layout === 'scroll') return w.offsetTop >= fl.scrollTop - 4 && w.offsetTop < fl.scrollTop + fl.clientHeight;
    const pg = Math.floor(w.offsetLeft / step()); return pg === R.page || (spread() && pg === R.page); });
}
/* page turns */
function turn(dir) {
  if (R.b.fmt === 'CBZ') return comicTurn(dir);
  if (isOrig()) return origTurn(dir);
  if (S.r.layout === 'scroll') {
    const fl = $('#flow', R.el);
    if (dir > 0 && fl.scrollTop + fl.clientHeight >= fl.scrollHeight - 4) return R.ch < R.nch - 1 ? goChapter(R.ch + 1, 'start') : toast('That was the end of the book');
    if (dir < 0 && fl.scrollTop <= 2) return R.ch > 0 ? goChapter(R.ch - 1, 'end') : toast('This is the start of the book');
    fl.scrollBy({top: dir * fl.clientHeight * .9, behavior: animOn() ? 'smooth' : 'auto'}); return;
  }
  const np = R.page + dir;
  if (np < 0) return R.ch > 0 ? goChapter(R.ch - 1, 'end') : toast('This is the start of the book');
  if (np >= R.pages) return R.ch < R.nch - 1 ? goChapter(R.ch + 1, 'start') : toast(R.b.status === 'finished' ? 'That was the end of the book' : 'That was the end of the book', R.b.status === 'finished' ? '' : 'Mark as finished', () => markFinished(R.b.id));
  const style = !animOn() ? 'none' : S.prefs.anim.turn, dur = turnSpeed() * 1000;
  const pa = $('#pa', R.el), fl = $('#flow', R.el), body = $('#rbody', R.el);
  if (style === 'curl') curl(dir, np, dur * 1.25, pa, fl, body);
  else if (style === 'slide') { fl.style.transition = `transform ${dur}ms cubic-bezier(.25,.8,.25,1)`; fl.style.transform = `translateX(${-np * step()}px)`; R.page = np; posUI(); savePos(); }
  else if (style === 'vertical') { setPage(np); fl.animate([{transform: `translateX(${-np * step()}px) translateY(${dir * 60}px)`, opacity: .2}, {transform: `translateX(${-np * step()}px) translateY(0)`, opacity: 1}], {duration: dur, easing: 'cubic-bezier(.2,.8,.2,1)'}); }
  else if (style === 'fade') { setPage(np); fl.animate([{opacity: 0}, {opacity: 1}], {duration: dur * .8, easing: 'ease-out'}); }
  else setPage(np);
  drawInk();
  if (S.prefs.sound && style === 'curl') R.flips = (R.flips || 0) + 1;
}
function pageClone(fl, page, offset, w) {
  const c = fl.cloneNode(true); c.removeAttribute('id'); c.style.transition = 'none'; c.style.position = 'absolute'; c.style.top = '0'; c.style.left = '0';
  c.style.transform = `translateX(${-page * step() - offset}px)`; c.style.width = R.W + 'px';
  const box = document.createElement('div'); box.style.cssText = `position:absolute;inset:0;overflow:hidden`; box.appendChild(c); return box;
}
function curl(dir, np, dur, pa, fl, body) {
  const sp = spread(), half = (R.W - R.gap) / 2, pageW = sp ? half : R.W;
  const L = pa.offsetLeft, T = pa.offsetTop, H = pa.clientHeight;
  const leaf = document.createElement('div'); leaf.className = 'leaf';
  const right = sp ? L + half + R.gap : L;
  const fwd = dir > 0;
  leaf.style.cssText = `left:${fwd ? right : (sp ? L : L)}px;top:${T}px;width:${pageW}px;height:${H}px;transform-origin:${fwd ? 'left' : (sp ? 'right' : 'left')} center`;
  const front = document.createElement('div'), back = document.createElement('div');
  [front, back].forEach(f => { f.style.cssText = 'position:absolute;inset:0;backface-visibility:hidden;background:var(--pg);overflow:hidden'; });
  back.style.transform = 'rotateY(180deg)';
  if (fwd) {
    front.appendChild(pageClone(fl, R.page, sp ? half + R.gap : 0));
    if (sp) back.appendChild(pageClone(fl, np, 0)); else back.style.background = 'linear-gradient(90deg,color-mix(in srgb,var(--pg) 88%,#000),var(--pg))';
  } else {
    if (sp) { front.appendChild(pageClone(fl, R.page, 0)); back.appendChild(pageClone(fl, np, half + R.gap)); }
    else { front.appendChild(pageClone(fl, np, 0)); }
  }
  const sh1 = document.createElement('div'); sh1.className = 'shade'; front.appendChild(sh1);
  leaf.append(front, back); body.appendChild(leaf);
  const shadow = document.createElement('div'); shadow.style.cssText = `position:absolute;left:${L}px;top:${T}px;width:${R.W}px;height:${H}px;pointer-events:none;z-index:2;background:linear-gradient(${fwd ? 90 : 270}deg,transparent 40%,rgba(0,0,0,.18))`; body.appendChild(shadow);
  const ease = 'cubic-bezier(.33,.08,.2,1)';
  if (fwd || sp) {
    setPage(np);
    const from = fwd ? 0 : 0, to = fwd ? -180 : 180;
    leaf.animate([{transform: `rotateY(${from}deg)`}, {transform: `rotateY(${to / 2}deg) skewY(${fwd ? -2.5 : 2.5}deg) scaleX(.98)`, offset: .5}, {transform: `rotateY(${to}deg)`}], {duration: dur, easing: ease});
    sh1.animate([{background: 'linear-gradient(90deg,transparent,rgba(0,0,0,0))'}, {background: `linear-gradient(${fwd ? 270 : 90}deg,rgba(0,0,0,.28),rgba(255,255,255,.08))`, offset: .5}, {background: 'linear-gradient(90deg,transparent,rgba(0,0,0,0))'}], {duration: dur, easing: ease});
  } else {
    leaf.animate([{transform: 'rotateY(-180deg)'}, {transform: 'rotateY(-90deg) skewY(2.5deg)', offset: .5}, {transform: 'rotateY(0deg)'}], {duration: dur, easing: ease});
    setTimeout(() => setPage(np), dur - 10);
  }
  shadow.animate([{opacity: 0}, {opacity: 1, offset: .45}, {opacity: 0}], {duration: dur, easing: 'ease-in-out'});
  setTimeout(() => { leaf.remove(); shadow.remove(); }, dur + 20);
}

/* highlights */
function applyHl() {
  const fl = $('#flow', R.el); if (!fl) return;
  $$('.w.hl', fl).forEach(w => { w.className = 'w'; delete w.dataset.h; });
  S.hl.filter(h => h.book === R.b.id && (h.ch || 0) === R.ch).forEach(h => {
    for (let i = h.a; i <= h.b; i++) for (const w of $$(`.w[data-i="${i}"]`, fl)) { { w.classList.add('hl', 'hl-' + h.color); if (h.style === 'ul') w.classList.add('ul'); w.dataset.h = h.id; if (i === h.b) { w.classList.add('hle'); if (h.note) w.classList.add('hasnote'); } } }
  });
}
function selRange() {
  const sel = getSelection(); if (!sel.rangeCount || sel.isCollapsed) return null;
  const rg = sel.getRangeAt(0); const fl = $('#flow', R.el); if (!fl || !fl.contains(rg.commonAncestorContainer)) return null;
  const ws = $$('.w', fl).filter(w => rg.intersectsNode(w)); if (!ws.length) return null;
  return {a: +ws[0].dataset.i, b: +ws[ws.length - 1].dataset.i, rect: rg.getBoundingClientRect(), text: sel.toString().trim()};
}
function closeSelbar() { const s = $('.selbar', R.el); if (s) s.remove(); }
function selbar(rect, html, ctx) {
  closeSelbar(); const body = $('#rbody', R.el); const br = body.getBoundingClientRect();
  const s = document.createElement('div'); s.className = 'selbar'; s.setAttribute('role', 'toolbar'); s.innerHTML = html; body.appendChild(s); s._ctx = ctx;
  let left = rect.left - br.left + rect.width / 2 - s.offsetWidth / 2; left = Math.max(8, Math.min(br.width - s.offsetWidth - 8, left));
  let top = rect.top - br.top - s.offsetHeight - 10; if (top < 6) top = rect.bottom - br.top + 10;
  s.style.left = left + 'px'; s.style.top = top + 'px';
}
const HLC = [['y','#ffd400','Yellow'],['g','#50c878','Green'],['b','#5aa0ff','Blue'],['p','#ff6eaa','Pink']];
function selectionBar(r) {
  selbar(r.rect, `${HLC.map(([k, c, n]) => `<button class="cdot" style="background:${c}" data-hlc="${k}" aria-label="Highlight ${n}"></button>`).join('')}<button data-hlc="ul" aria-label="Underline">U̲</button><span class="sep"></span>
    <button data-sa="note">${ico('edit', 16)}Note</button><button data-sa="copy">${ico('copy', 16)}Copy</button>${r.a === r.b ? `<button data-sa="define">${ico('book', 16)}Define</button>` : ''}<button data-sa="translate">${ico('translate', 16)}Translate</button><button data-sa="quote">${ico('quote', 16)}Quote card</button><button data-sa="find">${ico('search', 16)}Search</button>`, {type: 'sel', ...r});
}
function hlBar(h, rect) {
  selbar(rect, `${h.note ? `<div class="def">“${esc(h.note)}”</div>` : ''}${HLC.map(([k, c, n]) => `<button class="cdot ${h.color === k ? 'on' : ''}" style="background:${c}" data-recolor="${k}" aria-label="Change to ${n}"></button>`).join('')}<button data-hs="style">${h.style === 'ul' ? 'Highlight' : 'Underline'}</button><span class="sep"></span>
    <button data-hs="note">${ico('edit', 16)}${h.note ? 'Edit note' : 'Add note'}</button><button data-hs="copy">${ico('copy', 16)}Copy</button><button data-hs="quote">${ico('quote', 16)}Quote card</button><button data-hs="del" style="color:#ff8f8f">${ico('trash', 16)}Remove</button>`, {type: 'hl', h});
}
function wordBar(w) {
  const raw = w.textContent.replace(/[^A-Za-z'-]/g, ''), d = dict[raw.toLowerCase()];
  const i = +w.dataset.i;
  selbar(w.getBoundingClientRect(), `<div class="def"><b style="color:#fff">${esc(raw)}</b> ${d ? `<i>${d[0]}</i> · ${esc(d[1])}<br><span style="opacity:.7">Spanish: ${esc(d[2])} · offline dictionary</span>` : '<span style="opacity:.8">Not in the pocket dictionary. Add the full offline English dictionary (38 MB) in Settings.</span>'}</div>
    ${HLC.map(([k, c, n]) => `<button class="cdot" style="background:${c}" data-hlc="${k}" aria-label="Highlight ${n}"></button>`).join('')}<span class="sep"></span><button data-sa="sentence">Select sentence</button><button data-sa="vocab">${ico('plus', 16)}Vocabulary</button><button data-sa="ask">${ico('spark', 16)}Ask the book</button>`, {type: 'sel', a: i, b: i, text: raw, word: raw, d});
}
function addHl(ctx, color, style = 'hl') {
  const text = $$('.w', $('#flow', R.el)).filter(w => +w.dataset.i >= ctx.a && +w.dataset.i <= ctx.b).map(w => w.textContent).join(' ');
  const h = {id: uid(), book: R.b.id, ch: R.ch, a: ctx.a, b: ctx.b, text, where: whereLabel(), color, style, note: '', at: Date.now()};
  S.hl = S.hl.filter(x => !(x.book === h.book && (x.ch || 0) === h.ch && x.a <= h.b && x.b >= h.a)); S.hl.push(h); save('hl');
  getSelection().removeAllRanges(); closeSelbar(); applyHl(); return h;
}
function noteSheet(h) {
  const ov = sheet(h.note ? 'Edit note' : 'Add a note', `<p class="hlq" style="border-color:${HLC.find(c => c[0] === h.color)[1]}">${esc(hlText(h))}</p><textarea id="ntx" rows="5" autofocus placeholder="What are you thinking?">${esc(h.note)}</textarea>`,
    {center: true, foot: `<button class="btn ghost" data-ncan>Cancel</button><button class="btn pri" data-nsave>Save note</button>`});
  ov.querySelector('[data-ncan]').onclick = () => closeOv(ov);
  ov.querySelector('[data-nsave]').onclick = () => { h.note = $('#ntx').value.trim(); save('hl'); closeOv(ov); applyHl(); if (R.panel && R.ptab === 'notes') refreshPanel(); toast('Note saved'); };
}

/* pen */
let penCfg = {tool: 'pen', color: '#c0392b', size: 3, stylusOnly: false, sawStylus: false};
function penHTML() {
  return `<div class="pentools" role="toolbar" aria-label="Pen tools">${seg('pentool', [['pen','Pen','pen'],['marker','Marker','hl'],['eraser','Eraser','eraser']], penCfg.tool)}
    ${['#c0392b','#1d4ed8','#15803d','#111111','#f59e0b'].map(c => `<button class="cdot ${penCfg.color === c ? 'on' : ''}" style="background:${c}" data-pc="${c}" aria-label="Color ${c}"></button>`).join('')}
    <input type="range" min="1" max="12" value="${penCfg.size}" data-psize data-def="3" aria-label="Size" style="width:70px">
    <button class="ib" data-pu aria-label="Undo" title="Undo">${ico('undo', 18)}</button><button class="btn sm ghost" data-pclear title="Remove the drawings on this page">Clear page</button>
    ${seg('pdraw', [['any', S.plat === 'phone' || S.plat === 'tablet' ? 'Finger draws' : 'Mouse draws'], ['stylus', 'Stylus only']], penCfg.stylusOnly ? 'stylus' : 'any')}
    <button class="btn sm pri" data-q="pen">Done</button></div>`;
}
// Drawings are saved with the book. In books each stroke is pinned to the word under it, so it stays on
// its page through page turns, scrolling, resizing and text size changes. In comics it stays on its page.
const SVGNS = 'http://www.w3.org/2000/svg', f1 = n => Math.round(n * 10) / 10;
const inkSave = () => save('ink');
function inkKey() { const b = R.b; if (isOrig()) return b.id + ':o' + (R.opage || 0); return b.fmt === 'CBZ' ? (R.cdir === 'webtoon' ? b.id + ':wt' : b.id + ':c' + R.cpage) : b.id + ':t' + (R.ch || 0); }
function inkHost() { if (!R.el || !R.b || R.side) return null; if (isOrig()) return $('.opage', R.el); return R.b.fmt === 'CBZ' ? $(R.cdir === 'webtoon' ? '.webtoon' : '.cpage', R.el) : $('#flow', R.el); }
const inkNorm = () => isOrig() || (R.b.fmt === 'CBZ' && R.cdir !== 'webtoon');
function inkLayer(h) {
  let s = h.querySelector(':scope > svg.inkl');
  if (!s) { s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('class', 'inkl' + (inkNorm() ? ' norm' : '')); s.setAttribute('aria-hidden', 'true'); h.appendChild(s); }
  if (inkNorm()) s.setAttribute('viewBox', `0 0 1000 ${Math.round(h.offsetHeight / h.offsetWidth * 1000)}`);
  return s;
}
// Where the pointer is, in the page's own coordinates (comic pages use 1000 units across, so drawings scale with the page).
function inkPt(e, h) { const r = h.getBoundingClientRect(); if (inkNorm()) { const k = 1000 / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; } return [e.clientX - r.left + h.scrollLeft, e.clientY - r.top + h.scrollTop]; }
function wPos(w, h, hr) { const r = w.getBoundingClientRect(); return [r.left - hr.left + h.scrollLeft, r.top - hr.top + h.scrollTop, r.width, r.height]; }
function inkOff(st, h, hr) { if (st.a == null) return [0, 0]; const w = h.querySelector(`.w[data-i="${st.a}"]`); return w ? wPos(w, h, hr) : null; }
function inkD(pts) {
  const P = p => f1(p[0]) + ' ' + f1(p[1]);
  if (pts.length === 1) return `M${P(pts[0])}l.01 0`;
  if (pts.length === 2) return `M${P(pts[0])}L${P(pts[1])}`;
  let d = 'M' + P(pts[0]);
  for (let i = 1; i < pts.length - 1; i++) d += `Q${P(pts[i])} ${P([(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2])}`;
  return d + 'L' + P(pts[pts.length - 1]);
}
const inkA = st => ({stroke: st.color, 'stroke-width': f1(st.w), 'stroke-opacity': st.tool === 'marker' ? .38 : 1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none'});
const inkAttrs = st => Object.entries(inkA(st)).map(([k, v]) => `${k}="${v}"`).join(' ');
function drawInk() {
  const h = inkHost(); if (!h) return; const L = inkLayer(h), hr = h.getBoundingClientRect();
  L.innerHTML = (S.ink[inkKey()] || []).map(st => { const o = inkOff(st, h, hr); return o ? `<path transform="translate(${f1(o[0])} ${f1(o[1])})" d="${inkD(st.pts)}" ${inkAttrs(st)}/>` : ''; }).join('');
}
const inkW = st => st.pen ? st.base * (.4 + 1.6 * st.pr.reduce((a, b) => a + b, 0) / st.pr.length) : st.base;
function inkLive(st) { Object.entries(inkA(st)).forEach(([k, v]) => st.el.setAttribute(k, v)); st.el.setAttribute('d', inkD(st.pts)); }
function inkStart(e, h) {
  const p = inkPt(e, h), L = inkLayer(h);
  if (penCfg.tool === 'eraser') { const d = {erase: true, h, del: []}; inkErase(d, p); return d; }
  const k = inkNorm() ? 1000 / h.getBoundingClientRect().width : 1;
  const st = {tool: penCfg.tool, color: penCfg.color, base: penCfg.size * (penCfg.tool === 'marker' ? 4 : 1) * k, pts: [p], pr: [e.pressure || .5], pen: e.pointerType === 'pen'};
  st.w = inkW(st); st.el = document.createElementNS(SVGNS, 'path'); L.appendChild(st.el); inkLive(st);
  return {st, h};
}
function inkMove(d, e) {
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  (evs.length ? evs : [e]).forEach(ev => {
    const p = inkPt(ev, d.h);
    if (d.erase) return inkErase(d, p);
    const l = d.st.pts[d.st.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < (inkNorm() ? 1.2 : .6)) return;
    d.st.pts.push(p); if (d.st.pen) d.st.pr.push(ev.pressure || .5);
  });
  if (!d.erase) { d.st.w = inkW(d.st); inkLive(d.st); }
}
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
// The eraser removes whole strokes it touches, and shows a ring so you can see what it will hit.
function inkErase(d, p) {
  const list = S.ink[inkKey()] || [], hr = d.h.getBoundingClientRect(), r = penCfg.size * 2.5 * (inkNorm() ? 1000 / hr.width : 1);
  let hit = false;
  for (let i = list.length - 1; i >= 0; i--) {
    const st = list[i], o = inkOff(st, d.h, hr); if (!o) continue;
    const q = [p[0] - o[0], p[1] - o[1]], R2 = r + st.w / 2;
    if (st.pts.length === 1 ? Math.hypot(q[0] - st.pts[0][0], q[1] - st.pts[0][1]) < R2 : st.pts.some((pt, j) => j && segDist(q, st.pts[j - 1], pt) < R2)) { d.del.push([i, st]); list.splice(i, 1); hit = true; }
  }
  if (hit) drawInk();
  const L = inkLayer(d.h); let ring = L.querySelector('.ering');
  if (!ring) { ring = document.createElementNS(SVGNS, 'circle'); ring.setAttribute('class', 'ering'); L.appendChild(ring); }
  ring.setAttribute('cx', f1(p[0])); ring.setAttribute('cy', f1(p[1])); ring.setAttribute('r', f1(r));
}
function inkEnd(d) {
  const key = inkKey(); R.inkUndo = R.inkUndo || [];
  if (d.erase) { if (d.del.length) { R.inkUndo.push({key, del: d.del}); inkSave(); } drawInk(); return; }
  const st = d.st, out = {tool: st.tool, color: st.color, w: f1(st.w), pts: st.pts.map(p => [f1(p[0]), f1(p[1])])};
  if (R.b.fmt !== 'CBZ' && !isOrig()) {
    // pin the stroke to the word nearest its middle
    const h = d.h, hr = h.getBoundingClientRect(), cx = st.pts.reduce((a, p) => a + p[0], 0) / st.pts.length, cy = st.pts.reduce((a, p) => a + p[1], 0) / st.pts.length;
    let best = null, bd = Infinity;
    $$('.w', h).forEach(w => { const [x, y, ww, wh] = wPos(w, h, hr), dd = Math.hypot(Math.max(x - cx, 0, cx - x - ww), Math.max(y - cy, 0, cy - y - wh)); if (dd < bd) { bd = dd; best = [w, x, y]; } });
    if (best) { out.a = +best[0].dataset.i; out.pts = st.pts.map(p => [f1(p[0] - best[1]), f1(p[1] - best[2])]); }
  }
  (S.ink[key] = S.ink[key] || []).push(out); R.inkUndo.push({key, add: out}); inkSave(); drawInk();
}
function inkUndo() {
  const u = (R.inkUndo || []).pop(); if (!u) return toast('Nothing to undo');
  const list = S.ink[u.key] = S.ink[u.key] || [];
  if (u.add) { const i = list.indexOf(u.add); if (i >= 0) list.splice(i, 1); } else u.del.slice().reverse().forEach(([i, st]) => list.splice(i, 0, st));
  inkSave(); drawInk(); if (u.key !== inkKey()) toast('Undid a change on another page');
}
function inkClearPage() {
  const key = inkKey(), list = S.ink[key] || [], h = inkHost(); if (!h || !list.length) return toast('Nothing drawn on this page');
  const hr = h.getBoundingClientRect(), vr = $('#rbody', R.el).getBoundingClientRect(), del = [];
  for (let i = list.length - 1; i >= 0; i--) {
    const st = list[i], o = inkOff(st, h, hr); if (!o) continue;
    const x = hr.left - h.scrollLeft + o[0] + st.pts[0][0], y = hr.top - h.scrollTop + o[1] + st.pts[0][1];
    if (inkNorm() || (x >= vr.left && x <= vr.right && y >= vr.top && y <= vr.bottom)) { del.push([i, st]); list.splice(i, 1); }
  }
  if (!del.length) return toast('Nothing drawn on this page');
  (R.inkUndo = R.inkUndo || []).push({key, del}); inkSave(); drawInk(); toast('Cleared this page', 'Undo', inkUndo);
}
// Pages of this book that have drawings, for the Notes tab.
function inkPages() {
  const id = R.b.id + ':', out = [];
  Object.keys(S.ink).filter(k => k.startsWith(id) && S.ink[k].length).forEach(k => {
    const list = S.ink[k], t = k.slice(id.length);
    if (t[0] === 'c') out.push({go: t, n: list.length, l: 'Page ' + (+t.slice(1) + 1)});
    else if (t[0] === 'o') out.push({go: t, n: list.length, l: 'Page ' + (+t.slice(1) + 1) + ' (original)'});
    else if (t === 'wt') out.push({go: '', n: list.length, l: 'Vertical scroll'});
    else { const ch = +t.slice(1) || 0; out.push({go: 't' + ch, n: list.length, l: chTitle(ch) || 'Part ' + (ch + 1)}); }
  });
  return out;
}

/* panel */
function panelHTML() {
  const tabs = [['display','Display'],['mode','Read mode'],['listen','Listen'],['notes','Notes']];
  return `<aside class="rpanel" aria-label="Reading options"><header><h2>${tabs.find(t => t[0] === R.ptab)[1]}</h2><button class="ib" data-q="close" aria-label="Close panel">${ico('x')}</button></header>
    <div class="ptabs">${tabs.map(([k, l]) => `<button class="chip ${R.ptab === k ? 'on' : ''}" data-ptab="${k}">${l}</button>`).join('')}</div><div class="body" id="pbody">${panelBody()}</div></aside>`;
}
function refreshPanel() { const b = $('#pbody', R.el); if (b) { const st = b.scrollTop; b.innerHTML = panelBody(); b.scrollTop = st; } }
const slider = (k, l, min, max, stp, unit = '') => `<label class="sl"><span>${l}</span><input type="range" min="${min}" max="${max}" step="${stp}" value="${S.r[k]}" data-rs="${k}" data-def="${D.r[k]}"><output>${S.r[k]}${unit}</output></label>`;
const optSvg = {
  single:'<rect x="9" y="3" width="18" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 8h12M12 12h12M12 16h9" stroke="currentColor" stroke-width="1.3"/>',
  spread:'<rect x="2" y="3" width="15" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="19" y="3" width="15" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 8h9M5 12h9M22 8h9M22 12h9" stroke="currentColor" stroke-width="1.3"/>',
  scroll:'<rect x="9" y="1" width="18" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 5h12M12 9h12M12 13h12M12 17h12M12 21h9" stroke="currentColor" stroke-width="1.3"/><path d="M31 9v10M29 17l2 2 2-2" stroke="currentColor" stroke-width="1.4" fill="none"/>',
  auto:'<rect x="4" y="5" width="12" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="20" y="3" width="13" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/><path d="M16 14h4" stroke="currentColor" stroke-width="1.4"/>',
  curl:'<path d="M6 4h16v20H6z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M22 4c6 3 8 10 6 20H22" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  slide:'<rect x="2" y="4" width="14" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".5"/><rect x="18" y="4" width="14" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 14h6M12 12l2 2-2 2" stroke="currentColor" stroke-width="1.4" fill="none"/>',
  vertical:'<rect x="10" y="1" width="16" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".5"/><rect x="10" y="15" width="16" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  fade:'<rect x="9" y="3" width="18" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 2"/>',
  none:'<rect x="9" y="3" width="18" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 26L28 2" stroke="currentColor" stroke-width="1.4"/>',
};
const opt = (name, v, l, cur, icon) => `<button data-opt="${name}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}" aria-pressed="${String(cur) === String(v)}"><svg viewBox="0 0 36 28">${optSvg[icon || v] || ''}</svg>${l}</button>`;
function panelBody() {
  const r = S.r, comic = R.b.fmt === 'CBZ';
  const gbar = `<button class="gbar" data-act="rglobal">${ico('gear', 16)}<span>Settings for all books</span>${ico('chevr', 16)}</button>`;
  if (R.ptab === 'display' && isOrig()) return gbar + viewSeg() + trPanel() + `<h4>Fit</h4>${seg('ofit', [['page','Whole page'],['width','Fit width']], R.ofit, true)}
    <h4>Zoom</h4>${seg('ozoom', [[1,'100%'],[1.25,'125%'],[1.5,'150%'],[2,'200%']], R.ozoom, true)}
    ${sw('r.oinv', !!S.r.oinv, 'Night pages', 'Inverts the page colors for reading in the dark')}
    ${hasText(R.b) ? '<p class="muted xs">Fonts, text size and spacing apply in Reflowed text.</p>' : noText('Changing fonts and text size')}`;
  if (R.ptab === 'display') return gbar + viewSeg() + trPanel() + `<h4>Page color</h4><div class="themesw">${RTHEMES.map(([k, bg, fg, n]) => `<button style="background:${bg};color:${fg}" data-rt="${k}" class="${(S.prefs.eink ? 'eink' : r.theme) === k ? 'on' : ''}" aria-label="${n}" title="${n}">Aa</button>`).join('')}</div>${r.theme === 'custom' && !S.prefs.eink ? `<div class="row" style="border:0;padding:8px 0 0"><span class="grow sm">Page and text</span><div class="colors"><input type="color" value="${S.prefs.col.page}" data-col="page" aria-label="Page color"><input type="color" value="${S.prefs.col.pageInk}" data-col="pageInk" aria-label="Text color"></div></div>` : ''}
    <h4>Font</h4><select data-rs="font" aria-label="Font">${FONTS.map(([v, l]) => `<option value="${v}" ${r.font === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <div style="display:flex;gap:6px;margin-top:8px"><button class="btn sm" data-fs="-1" aria-label="Smaller text">A−</button><button class="btn sm" data-fs="1" aria-label="Bigger text">A+</button><label class="btn sm ghost"><input type="checkbox" data-rb="bold" ${r.bold ? 'checked' : ''}>Bolder</label></div>
    <h4>Spacing</h4>${slider('fs', 'Text size', 13, 32, 1, 'px')}${slider('lh', 'Line height', 1.2, 2.2, .1)}${slider('mx', 'Margins', 1, 18, 1, '%')}${slider('ps', 'Paragraphs', 0, 2, .1, 'em')}${slider('ti', 'Indent', 0, 3, .2, 'em')}${slider('ls', 'Letter spacing', 0, .12, .01, 'em')}
    ${r.layout === 'scroll' ? slider('mw', 'Line length', 480, 1000, 20, 'px') : ''}
    <h4>Alignment</h4>${seg('ralign', [['justify','Justified'],['left','Left']], r.align, true)}
    <div class="rown">${S.prefs.forceR ? `<b>Every book uses your defaults</b><span>Per-book settings are switched off, so changes here change your defaults.</span>` : S.bookR[R.b.id] ? `<b>This book has its own settings</b><span>${esc(rSummary(S.bookR[R.b.id]))}</span>` : `<b>This book uses your defaults</b><span>Change anything here and it's kept for this book only.</span>`}<div>${!S.prefs.forceR && S.bookR[R.b.id] ? `<button class="btn sm" data-act="rdefault">Make these my defaults</button><button class="btn sm" data-act="rbookreset">Reset this book</button>` : ''}<button class="btn sm" data-act="rglobal">${ico('gear', 16)}Settings for all books</button></div></div>`;
  if (R.ptab === 'mode' && isOrig()) return gbar + viewSeg() + `<h4>Page turn</h4><div class="opt">${['curl','slide','vertical','fade','none'].map(v => opt('turn', v, {curl:'Page curl', slide:'Slide', vertical:'Swipe up', fade:'Fade', none:'Instant'}[v], S.prefs.anim.turn)).join('')}</div>${tapNavHTML()}
    ${hasText(R.b) ? '<p class="muted xs">Focus modes, auto-scroll and side by side work in Reflowed text.</p>' : noText('Focus modes and side by side')}`;
  if (R.ptab === 'mode') {
    if (comic) return gbar + `<h4>Reading direction</h4><div class="opt">${opt('cdir', 'rtl', 'Right to left (manga)', R.cdir, 'slide')}${opt('cdir', 'ltr', 'Left to right', R.cdir, 'slide')}${opt('cdir', 'webtoon', 'Vertical scroll', R.cdir, 'vertical')}</div>
      <h4>Fit</h4><div class="opt">${opt('cmode', 'page', 'Whole page', R.cmode, 'single')}${opt('cmode', 'width', 'Fit width', R.cmode, 'scroll')}</div>
      <h4>Page turn</h4><div class="opt">${['curl','slide','fade','none'].map(v => opt('turn', v, {curl:'Page curl', slide:'Slide', fade:'Fade', none:'Instant'}[v], S.prefs.anim.turn)).join('')}</div>
      ${tapNavHTML()}<div class="rown">${S.prefs.forceR ? `<b>Every book uses your defaults</b><span>Per-book settings are switched off, so changes here change your defaults.</span>` : S.bookR[R.b.id] ? `<b>This book has its own settings</b><span>${esc(rSummary(S.bookR[R.b.id]))}</span>` : `<b>This book uses your defaults</b><span>Change anything here and it's kept for this book only.</span>`}<div>${!S.prefs.forceR && S.bookR[R.b.id] ? `<button class="btn sm" data-act="rdefault">Make these my defaults</button><button class="btn sm" data-act="rbookreset">Reset this book</button>` : ''}<button class="btn sm" data-act="rglobal">${ico('gear', 16)}Settings for all books</button></div></div>`;
    return gbar + `<h4>Layout</h4><div class="opt">${opt('layout', 'auto', 'Auto', r.layout)}${opt('layout', 'single', 'One page', r.layout)}${opt('layout', 'spread', 'Two pages', r.layout)}${opt('layout', 'scroll', 'Scroll', r.layout)}</div>
      <h4>Page turn</h4><div class="opt">${['curl','slide','vertical','fade','none'].map(v => opt('turn', v, {curl:'Page curl', slide:'Slide', vertical:'Swipe up', fade:'Fade', none:'Instant'}[v], S.prefs.anim.turn)).join('')}</div>
      <div style="margin-top:8px">${seg('tspeed', [['fast','Fast'],['normal','Normal'],['slow','Slow']], S.prefs.anim.speed, true)}</div>
      ${tapNavHTML()}
      <h4>Focus</h4><div class="opt">${[['none','Off','fade'],['guide','Line guide','single'],['bionic','Bionic','single'],['rsvp','One word','auto'],['tele','One sentence','vertical']].map(([v, l, i]) => opt('focus', v, l, R.focus || (r.bionic ? 'bionic' : 'none'), i)).join('')}</div>
      <h4>Auto-scroll</h4>${seg('auto', [[0,'Off'],[1,'Slow'],[2,'Medium'],[4,'Fast']], R.auto, true)}
      <h4>Side by side</h4>${R.side ? `<div class="sbcur">${cover(sideInfo(R.side).b, 'xs')}<span class="grow"><b>${esc(sideInfo(R.side).t)}</b><small>${esc(sideInfo(R.side).sub)}</small></span><button class="btn sm" data-act="pick2">Change</button><button class="btn sm ghost" data-act="sideoff">Turn off</button></div>` : `<button class="sbstart" data-act="pick2">${ico('layers', 20)}<span class="grow"><b>Read side by side</b><small>Next to a translation, another book or your notes</small></span>${ico('chevr', 16)}</button>`}
      ${sw('prefs.eink', S.prefs.eink, 'E-ink mode', 'No animations, pure black on white')}<div class="rown">${S.prefs.forceR ? `<b>Every book uses your defaults</b><span>Per-book settings are switched off, so changes here change your defaults.</span>` : S.bookR[R.b.id] ? `<b>This book has its own settings</b><span>${esc(rSummary(S.bookR[R.b.id]))}</span>` : `<b>This book uses your defaults</b><span>Change anything here and it's kept for this book only.</span>`}<div>${!S.prefs.forceR && S.bookR[R.b.id] ? `<button class="btn sm" data-act="rdefault">Make these my defaults</button><button class="btn sm" data-act="rbookreset">Reset this book</button>` : ''}<button class="btn sm" data-act="rglobal">${ico('gear', 16)}Settings for all books</button></div></div>`;
  }
  if (R.ptab === 'listen' && !hasText(R.b)) return noText('Listening');
  if (R.ptab === 'listen' && isOrig()) return `<div class="lockcard">${ico('head', 20)}<span class="grow"><b>Listening reads the text version</b><small>Reading aloud uses the reflowed text, so you can follow along word by word.</small></span><button class="btn sm pri" data-act="totextplay">${ico('play', 16)}Read aloud</button></div>`;
  if (R.ptab === 'listen') {
    const t = R.tts;
    return `<div class="card" style="text-align:center;margin-top:6px"><div class="big" style="font-size:22px">${t && t.on ? 'Reading aloud' : t ? 'Paused' : 'Ready to read aloud'}</div><p class="muted sm">${!ttsOK() ? 'Pick a voice below, or download a natural one with Voices.' : t ? 'The marked sentence on the page is ' + (t.on ? 'being read now' : 'where it picks up') : 'Starts at the top of this page'}</p>
      <div style="display:flex;justify-content:center;gap:8px"><button class="ib" data-tts="back" aria-label="Previous sentence">${ico('undo')}</button><button class="btn pri lg" data-tts="toggle">${ico(t && t.on ? 'pause' : 'play', 18)}${t && t.on ? 'Pause' : 'Play'}</button><button class="ib" data-tts="fwd" aria-label="Next sentence">${ico('redo')}</button></div><div class="lsleep">${ico('moon', 14)}<span>Sleep</span>${seg('sleep', [[0,'Off'],[15,'15 min'],[30,'30 min'],['ch','Chapter end']], t ? t.sleep || 0 : 0)}</div></div>
      ${listenSections(true)}`;
  }
  const hs = S.hl.filter(h => h.book === R.b.id), bms = S.bms.filter(m => m.book === R.b.id), inks = inkPages();
  const hlNote = !hasText(R.b) ? '<p class="muted sm">Highlights need text. Use the pen to mark up the page, or recognize the text first.</p>' : isOrig() ? '<p class="muted sm">Highlight in Reflowed text. The pen works on the original pages.</p>' : '<p class="muted sm">Select text with your mouse or finger, then pick a color.</p>';
  return `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px"><span class="pill">${hs.length} highlights</span><span class="pill">${hs.filter(h => h.note).length} notes</span><span class="pill">${bms.length} bookmarks</span><span class="pill">${inks.reduce((a, x) => a + x.n, 0)} drawings</span></div>
    ${hs.length ? hs.map(h => `<div class="row" style="align-items:flex-start"><span class="grow"><span class="hl-${h.color}" style="font-family:Literata,serif;font-size:14.5px;${h.style === 'ul' ? 'background:none;text-decoration:underline 2px' : ''}">${esc(hlText(h))}</span>${h.note ? `<small>✎ ${esc(h.note)}</small>` : ''}<small>${esc([h.where, typeof h.at === 'number' ? dayLabel(h.at) : h.at].filter(Boolean).join(' · '))}</small></span><button class="ib" data-gohl="${h.id}" aria-label="Go to highlight">${ico('chevr', 18)}</button><button class="ib" data-delhl="${h.id}" aria-label="Remove highlight">${ico('trash', 18)}</button></div>`).join('') : hlNote}
    ${inks.length ? `<h4>Drawings</h4>${inks.map(x => `<div class="row"><span style="width:18px;color:var(--acc)">${ico('pen', 18)}</span><span class="grow">${x.l}<small>${x.n} stroke${x.n > 1 ? 's' : ''}</small></span>${x.go ? `<button class="ib" data-inkgo="${x.go}" aria-label="Go to ${x.l}">${ico('chevr', 18)}</button>` : ''}</div>`).join('')}` : ''}
    ${bms.length ? `<h4>Bookmarks</h4>${bms.map(m => `<div class="row"><span style="width:16px">${bmSvg(design(m.design), 32, 96)}</span><span class="grow">${esc(m.where)}${m.note ? `<small>${esc(m.note)}</small>` : ''}</span><button class="ib" data-delbm="${m.id}" aria-label="Remove bookmark">${ico('trash', 18)}</button></div>`).join('')}` : ''}
    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn sm" data-act="exportmd" data-id="${R.b.id}">Export Markdown</button></div>`;
}

/* comics */
const showArrows = () => S.r.arrows === 'always' || (S.r.arrows === 'pen' && R.pen);
// Shared "turning pages" controls for every format, in the Read mode panel.
function tapNavHTML() {
  const r = S.r;
  return `<h4>Tap to turn</h4>${seg('tap', [['sides','Tap the sides'],['next','Tap = next'],['off','Off']], r.tap, true)}
    ${r.tap !== 'off' ? `<div class="row" style="padding:8px 0;border:0"><span class="grow sm">Tap area</span>${seg('tz', [['s','Small'],['m','Medium'],['l','Large']], r.tz)}</div>` : ''}
    ${sw('r.swipe', r.swipe, 'Swipe to turn', R.b.fmt === 'CBZ' && R.cdir === 'rtl' ? 'Swipe right for the next page (manga)' : 'Swipe left for the next page')}
    <div class="row" style="padding:8px 0;border:0"><span class="grow sm">Arrow buttons</span>${seg('arrows', [['always','Always'],['pen','With pen'],['never','Never']], r.arrows)}</div>
    <p class="muted xs">${R.b.fmt === 'CBZ' ? 'Double-tap the page to zoom in. ' : ''}Tap the middle to show or hide the controls. Keyboard arrows always work${S.plat === 'phone' || S.plat === 'tablet' ? ', and volume keys can turn pages too' : ''}.</p>`;
}
const TZ = {s: .18, m: .3, l: .42};
function flashZones() {
  const body = $('#rbody', R.el); if (!body || S.r.tap === 'off') return;
  $$('.tzones', body).forEach(x => x.remove());
  const w = TZ[S.r.tz] * 100, rtl = R.b.fmt === 'CBZ' && R.cdir === 'rtl', next = S.r.tap === 'next';
  body.insertAdjacentHTML('beforeend', `<div class="tzones" aria-hidden="true">${next ? '<i style="left:0;right:0">Next page</i>' : `<i style="left:0;width:${w}%">${rtl ? 'Next' : 'Back'}</i><i style="right:0;width:${w}%">${rtl ? 'Back' : 'Next'}</i><i class="mid" style="left:${w}%;right:${w}%">Show controls</i>`}</div>`);
  setTimeout(() => $$('.tzones', body).forEach(x => x.remove()), 1400);
}

/* listening (simulated) */
// Marks the sentence and word being read (or where it will pick up when paused) and keeps it on screen.
function playerHTML() {
  const t = R.tts;
  return `<div style="display:flex;align-items:center;gap:6px;padding:4px 0;font-size:13px;flex-wrap:wrap;justify-content:center"><button class="ib" data-tts="back" aria-label="Previous sentence">${ico('undo', 18)}</button><button class="btn sm pri" data-tts="toggle">${ico(t.on ? 'pause' : 'play', 16)}${t.on ? 'Pause' : 'Play'}</button><button class="ib" data-tts="fwd" aria-label="Next sentence">${ico('redo', 18)}</button><span class="pill">${ttsRate()}×</span><span class="pill">${esc(curVoiceName())}</span>${t.sleep ? `<span class="pill">${ico('moon', 12)}${t.sleep === 'ch' ? 'End of chapter' : t.sleep + ' min'}</span>` : ''}<button class="btn sm ghost" data-tts="stop">Stop</button></div>`;
}

/* focus overlays */
function rsvp() {
  const ws = words(); if (!ws.length) return; let i = anchorWord() || 0, wpm = 320, on = true;
  const ov = document.createElement('div'); ov.className = 'rsvp';
  ov.innerHTML = `<div><div class="word" id="rw"></div><p style="color:var(--pm);margin:22px 0 8px;font-family:Inter;font-size:13px"><span id="wpm">320</span> words a minute</p><input type="range" min="150" max="900" step="25" value="320" data-def="320" id="wpmr" aria-label="Words per minute" style="max-width:280px"><div style="display:flex;gap:8px;justify-content:center;margin-top:12px"><button class="btn sm" id="rp">Pause</button><button class="btn sm ghost" id="rx">Back to the page</button></div></div>`;
  $('#rbody', R.el).appendChild(ov);
  const show = () => { const w = ws[i % ws.length], o = Math.max(0, Math.floor(w.length * .35)); $('#rw', ov).innerHTML = esc(w.slice(0, o)) + '<em>' + esc(w[o] || '') + '</em>' + esc(w.slice(o + 1)); i++; };
  const tick = () => { if (on) show(); R.rsvpH = setTimeout(tick, 60000 / wpm * (/[.,;!?]$/.test(ws[(i - 1) % ws.length]) ? 1.8 : 1)); }; tick();
  $('#wpmr', ov).oninput = e => { wpm = +e.target.value; $('#wpm', ov).textContent = wpm; };
  $('#rp', ov).onclick = e => { on = !on; e.target.textContent = on ? 'Pause' : 'Play'; };
  $('#rx', ov).onclick = () => { clearTimeout(R.rsvpH); ov.remove(); R.focus = null; refreshPanel(); };
}
function tele() {
  const ss = sentencesText(); if (!ss.length) return; let i = firstSentence();
  const ov = document.createElement('div'); ov.className = 'tele';
  const show = () => { ov.innerHTML = `<div class="prev">${esc(ss[i - 1] || '')}</div><div>${esc(ss[i])}</div><div style="display:flex;gap:8px;font-family:Inter"><button class="btn sm" data-tl="-1">Back</button><button class="btn sm pri" data-tl="1">Next sentence</button><button class="btn sm ghost" data-tl="x">Back to the page</button></div>`; };
  show(); $('#rbody', R.el).appendChild(ov);
  ov.onclick = e => { const b = e.target.closest('[data-tl]'); if (!b) { i = Math.min(ss.length - 1, i + 1); return show(); } if (b.dataset.tl === 'x') { ov.remove(); R.focus = null; refreshPanel(); return; } i = Math.max(0, Math.min(ss.length - 1, i + +b.dataset.tl)); show(); };
}

/* toc + search */

/* ---------- side by side ---------- */
// Mockup text for the second pane. The Spanish and French are our own sample translations of the demo chapter.
const SIDE_KINDS = {book: 'Another book', notes: 'Your notes', same: 'Same book, another place'};
function sideInfo(s) {
  if (s.kind === 'book') { const b = byId(s.id) || R.b; return {t: b.t, sub: b.a + (s.title ? ' · ' + s.title : ''), b}; }
  if (s.kind === 'notes') return {t: 'Notes and highlights', sub: R.b.t, b: R.b};
  if (s.kind === 'orig') { const t = trFor(R.b); return {t: R.b.t, sub: 'Original · ' + langName(t.from), b: R.b}; }
  return {t: R.b.t, sub: s.title || 'Another part', b: R.b};
}
function sidePaneBody(s) {
  if (s.kind !== 'notes') return s.html || '<p class="muted">Loading…</p>';
  const hs = S.hl.filter(h => h.book === R.b.id), bms = S.bms.filter(m => m.book === R.b.id);
  return (hs.length || bms.length) ? hs.map(h => `<div class="sbnote" style="--hc:${(HLC.find(c => c[0] === h.color) || HLC[0])[1]}"><q>${esc(hlText(h))}</q>${h.note ? `<p>${esc(h.note)}</p>` : ''}<button class="btn sm ghost" data-gohl="${h.id}">Go to this spot</button></div>`).join('') + bms.map(m => `<div class="sbnote" style="--hc:var(--acc)"><b>${ico('bm', 14)} ${esc(m.where)}</b>${m.note ? `<p>${esc(m.note)}</p>` : ''}</div>`).join('')
    : `<p class="muted" style="font-family:Inter;font-size:14px">No notes in this book yet. Highlights you make while reading show up here right away.</p>`;
}
// Load the second pane: another book at its reading position, or another part of this one.
async function loadSide(kind, id, ch) {
  if (kind === 'notes') return {kind};
  const b = kind === 'book' ? byId(id) : R.b;
  const f = kind === 'book' ? await API.bookFile(b.hash, b.path) : R.file;
  const info = JSON.parse(f.info()), i = Math.max(0, Math.min(info.chapters.length - 1, ch != null ? ch : (b.locator && b.locator.ch) || 0));
  const c = JSON.parse(f.chapter(i)), r = prepChapter(c.html, c.path);
  $$('img[data-src]', r.root).forEach(im => { try { const u = URL.createObjectURL(new Blob([f.resource(im.dataset.src)], {type: f.resourceType(im.dataset.src)})); R.urls.set('side:' + uid(), u); im.src = u; } catch { im.remove(); } });
  const toc = (info.toc || []).filter(x => x.chapter <= i).pop();
  return {kind, id: b.id, ch: i, n: info.chapters.length, html: r.root.innerHTML, title: toc ? toc.title : `Part ${i + 1}`};
}
async function sideMove(d) {
  const s = R.side; if (!s || s.kind === 'notes') return;
  if (s.kind === 'orig') return goChapter(R.ch + d);
  const nc = s.ch + d; if (nc < 0 || nc >= s.n) return toast(d > 0 ? 'That was the last part' : 'This is the first part');
  try { Object.assign(s, await loadSide(s.kind, s.id, nc)); buildReader(); } catch (e) { toast(String(e.message || e)); }
}
function sidePicker() {
  const others = allBooks().filter(b => b.id !== R.b.id && ['EPUB', 'FB2', 'TXT', 'DOCX', 'DOC'].includes(b.fmt));
  const cur = R.side;
  const isOn = (k, v) => cur && cur.kind === k && (k === 'book' ? cur.id == v : true) ? 'on' : '';
  const ov = sheet('Side by side', `<p class="sm muted" style="margin:6px 0 14px">Read “${esc(R.b.t)}” next to something else, like a translation you have as its own book. Drag the middle bar to resize, and link the panes so they scroll together.</p>
    <h4 class="sbh4">Something to keep open</h4>
    <div class="sbopts"><button class="sbopt ${isOn('notes')}" data-side2="notes"><span class="lang">${ico('hl', 18)}</span><span><b>Your notes and highlights</b><small>For this book, updates as you highlight</small></span></button>${R.nch > 1 ? `<button class="sbopt ${isOn('same')}" data-side2="same"><span class="lang">${ico('book', 18)}</span><span><b>Another part of this book</b><small>Opens the next part; move with the arrows on the pane</small></span></button>` : ''}</div>
    <h4 class="sbh4">Another book</h4>
    ${others.length ? `<input type="search" placeholder="Search your library" data-sbq aria-label="Search books for the second pane" style="margin-bottom:10px">
    <div class="sbgrid">${others.map(b => `<button class="sbbook ${isOn('book', b.id)}" data-side2="book:${b.id}" data-sbt="${esc((b.t + ' ' + b.a).toLowerCase())}">${cover(b)}<b>${esc(b.t)}</b><small>${esc(b.a)}</small></button>`).join('')}</div>` : '<p class="muted sm">Add another EPUB, Word, FB2 or TXT book to read it alongside this one.</p>'}`);
  ov.classList.add('sbpick');
  const q = ov.querySelector('[data-sbq]'); if (q) q.oninput = e => { const v = e.target.value.toLowerCase(); $$('.sbbook', ov).forEach(x => x.hidden = !x.dataset.sbt.includes(v)); };
  ov.querySelector('.body').addEventListener('click', async e => {
    const b = e.target.closest('[data-side2]'); if (!b) return;
    const [kind, v] = b.dataset.side2.split(':');
    closeOv(ov);
    try { const side = await loadSide(kind, v, kind === 'same' ? Math.min(R.nch - 1, R.ch + 1) : null); R.side = Object.assign({link: kind === 'book', split: 50, swap: false}, side); }
    catch (err) { return toast(String(err.message || err)); }
    R.panel = false; buildReader();
    toast(kind === 'book' ? '“' + byId(v).t + '” on the right' : SIDE_KINDS[kind] + ' on the right');
  });
}
function sideHTML() {
  const s = R.side, info = sideInfo(s), split = s.split || 50, phone = phoneR();
  const pane = (side, title, sub, b, body, btns) => `<section class="sbpane ${side}"><header class="sbh">${cover(b, 'xs')}<span class="grow"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${btns}</header><div class="sbbody" data-sb="${side}">${body}</div></section>`;
  const left = pane('l', R.b.t, whereLabel(), R.b, R.html, '');
  const right = pane('r', info.t, info.sub, info.b, sidePaneBody(s), `${s.kind !== 'notes' ? `<button class="ib sm" data-act="sideprev" aria-label="Previous part">${ico('chevl', 16)}</button><button class="ib sm" data-act="sidenext" aria-label="Next part">${ico('chevr', 16)}</button>` : ''}<button class="btn sm" data-act="pick2">${ico('swap', 15)}Change</button><button class="ib sm" data-act="sideoff" aria-label="Close side by side">${ico('x', 17)}</button>`);
  return `<div class="side2 ${phone ? 'stack' : ''}" style="--split:${split}%">${s.swap ? right : left}<div class="sbdiv" role="separator" aria-label="Drag to resize the panes" tabindex="0"><span class="grip"></span><button class="sbtool ${s.link ? 'on' : ''}" data-act="sblink" title="${s.link ? 'Scrolling together' : 'Scrolling separately'}" aria-label="Link scrolling" aria-pressed="${!!s.link}">${ico(s.link ? 'link' : 'unlink', 15)}</button><button class="sbtool" data-act="sbswap" title="Swap sides" aria-label="Swap sides">${ico('swap', 15)}</button></div>${s.swap ? left : right}</div>`;
}
function phoneR() { return S.plat === 'phone' || app().clientWidth < 700; }
function setupSide() {
  const box = $('.side2', R.el); if (!box) return;
  const bodies = $$('.sbbody', box); let lock = false;
  bodies.forEach(el => el.addEventListener('scroll', () => {
    if (!R.side.link || lock || R.side.kind === 'notes') return;
    const other = bodies.find(x => x !== el); lock = true;
    const p = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
    other.scrollTop = p * (other.scrollHeight - other.clientHeight);
    requestAnimationFrame(() => lock = false);
  }, {passive: true}));
  const div = $('.sbdiv', box);
  div.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    div.setPointerCapture(e.pointerId); box.classList.add('dragging');
    const r = box.getBoundingClientRect(), stack = box.classList.contains('stack');
    const mv = ev => { const v = stack ? (ev.clientY - r.top) / r.height : (ev.clientX - r.left) / r.width; R.side.split = Math.round(Math.max(22, Math.min(78, v * 100))); box.style.setProperty('--split', R.side.split + '%'); };
    const up = () => { div.removeEventListener('pointermove', mv); box.classList.remove('dragging'); };
    div.addEventListener('pointermove', mv); div.addEventListener('pointerup', up, {once: true}); div.addEventListener('pointercancel', up, {once: true});
  });
  div.addEventListener('keydown', e => { const d = {ArrowLeft: -5, ArrowUp: -5, ArrowRight: 5, ArrowDown: 5}[e.key]; if (d) { R.side.split = Math.max(22, Math.min(78, (R.side.split || 50) + d)); box.style.setProperty('--split', R.side.split + '%'); e.preventDefault(); } });
}
