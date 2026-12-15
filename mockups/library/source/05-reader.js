/* ---------- reader ---------- */
const R = {el: null};
const RTHEMES = [['paper','#fbf8f1','#29251f','Paper'],['white','#fff','#111','White'],['sepia','#f3e7cf','#47361f','Sepia'],['gray','#d9d9d6','#222','Gray'],['dark','#1a1a1c','#dcd7cd','Dark'],['black','#000','#c9c4ba','Black'],['eink','#fff','#000','E-ink'],['app','var(--bg)','var(--ink)','Match app theme'],['custom','var(--cpg)','var(--cpk)','Custom colors']];
const FONTS = [['Literata','Literata'],['Georgia','Georgia'],['Libre Baskerville','Baskerville'],['Atkinson Hyperlegible','Atkinson (dyslexia-friendly)'],['Inter','Inter (sans)'],['Oswald','Condensed']];
// Books without a text layer (scanned PDFs) open as their original pages. Features that need text are
// switched off with a reason, until the text is recognized on the device. Any PDF can switch views.
books.forEach(b => { if (b.id === 16) b.scan = true; });
const hasText = b => !b.scan || !!S.ocr[b.id];
const origAble = b => b.fmt === 'PDF' || !!b.scan;
const isOrig = () => !!R.b && R.b.fmt !== 'CBZ' && R.view === 'orig';
function origPages() {
  // A printed book: a page holds about 300 words, and every chapter starts on a fresh page.
  const out = []; let cur = [], n = 0;
  CH.forEach(p => {
    if (Array.isArray(p)) { if (cur.length) out.push(cur); cur = [p]; n = 90; return; }
    const w = p.split(/\s+/).length; if (cur.length && n + w > 215) { out.push(cur); cur = []; n = 0; } cur.push(p); n += w;
  });
  if (cur.length) out.push(cur); return out;
}
function origHTML() {
  const pages = origPages(), n = pages.length, i = R.opage = Math.min(R.opage || 0, n - 1), scan = !hasText(R.b);
  return `${scan ? `<div class="obanner">${ico('eye', 18)}<span class="grow"><b>Scanned pages, no text yet</b><small>Listening, search, highlights, the dictionary and text settings need text. Page turns, zoom, the pen and bookmarks all work.</small></span><button class="btn sm pri" data-act="ocr">Recognize text</button></div>` : ''}
    <div class="obody ${R.ofit === 'width' ? 'fitw' : ''} ${scan ? 'hasban' : ''}" style="--oz:${R.ozoom || 1}"><div class="opage ${R.b.scan ? 'scan' : ''} ${S.r.oinv ? 'inv' : ''}" role="img" aria-label="Page ${i + 1} of ${n}${scan ? ', a scanned image without text' : ''}"><div class="oin">${pages[i].map(t => Array.isArray(t) ? `<h2 class="ochap">${esc(t[1])}</h2>` : `<p>${esc(t)}</p>`).join('')}</div><span class="opn">${i + 23}</span></div></div>
    ${showArrows() ? `<button class="edgebtn l" data-r="prev" aria-label="Previous page">${ico('chevl')}</button><button class="edgebtn r" data-r="next" aria-label="Next page">${ico('chevr')}</button>` : ''}${R.pen ? penHTML() : ''}`;
}
function origTurn(dir) {
  const n = origPages().length, np = (R.opage || 0) + dir;
  if (np < 0 || np >= n) { toast(dir > 0 ? 'That\'s the end of this sample' : 'This is the first page'); return; }
  const was = $('.opage', R.el), old = was && was.cloneNode(true), r = was && was.getBoundingClientRect();
  R.opage = np; buildReader();
  origAnim(dir, old, r, null);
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

function setView(v) {
  if (v === 'text' && !hasText(R.b)) { ocrSheet(); return; }
  const n = origPages().length;
  if (v === 'orig' && R.view !== 'orig') R.opage = Math.min(n - 1, Math.round((R.pages > 1 ? R.page / (R.pages - 1) : 0) * (n - 1)));
  if (v === 'text' && R.view === 'orig') { R.anchor = null; R.page = 0; }
  stopTTS(); R.view = v; S.bview[R.b.id] = v; store.set('bview', S.bview); buildReader();
  toast(v === 'orig' ? 'Showing the original pages' : 'Showing reflowed text');
}
const viewSeg = () => origAble(R.b) ? `<h4>View</h4>${seg('rview', [['text', hasText(R.b) ? 'Reflowed text' : 'Text (not yet)'], ['orig', 'Original pages']], R.view, true)}${!hasText(R.b) ? `<p class="muted xs">This book is scanned pages. <a href="#" data-act="ocr">Recognize the text</a> to read it as text.</p>` : ''}` : '';
const noText = (what) => `<div class="lockcard">${ico('lock', 20)}<span class="grow"><b>${what} needs text</b><small>This book is scanned page images. Recognize the text on this device to switch it on. Nothing is uploaded.</small></span><button class="btn sm pri" data-act="ocr">Recognize text</button></div>`;
function ocrSheet() {
  const b = R.b;
  const ov = sheet('Recognize text', `<p class="sm muted" style="margin-top:4px">FluidLibrary reads the words on each page image, right on this device. Nothing is uploaded.</p>
    <div class="row"><span class="grow">Language of the book<small>Helps with accents and hyphenation</small></span><select style="width:auto"><option>English</option><option>Spanish</option><option>French</option><option>German</option><option>Japanese</option></select></div>
    <label class="row"><span class="grow">Keep the original pages<small>Switch between text and the original any time</small></span><input type="checkbox" class="sw" checked disabled></label>
    <p class="xs muted">Text from scans can have mistakes. You can fix a word by selecting it and choosing Edit text.</p><div id="ocrp"></div>`,
    {center: true, foot: `<button class="btn ghost" data-ocrno>Not now</button><button class="btn pri" data-ocrgo>Start (about ${Math.max(1, Math.round(b.pages / 220))} min)</button>`});
  ov.querySelector('[data-ocrno]').onclick = () => closeOv(ov);
  ov.querySelector('[data-ocrgo]').onclick = e => {
    e.currentTarget.disabled = true; let k = 0; const p = $('#ocrp', ov);
    const tick = () => {
      if (!ov.isConnected) return; k = Math.min(100, k + 6);
      p.innerHTML = `<div class="ocrbar"><i style="width:${k}%"></i></div><p class="sm" style="margin:6px 0 0">${k < 100 ? `Reading page ${Math.max(1, Math.round(k / 100 * b.pages))} of ${b.pages}…` : 'Done'}</p><p class="xs muted">You can keep reading while this runs.</p>`;
      if (k < 100) return setTimeout(tick, animOn() ? 110 : 25);
      S.ocr[b.id] = true; store.set('ocr', S.ocr); closeOv(ov);
      if (R.el && R.b === b) { buildReader(); toast('Text ready. Listening, search and highlights now work.', 'Read as text', () => setView('text')); }
    };
    tick();
  };
}
function textHTML() {
  let si = 0, wi = 0, k = 0;
  const pdf = R.b && R.b.fmt === 'PDF', rf = S.prefs.reflow || {}, title = R.b ? R.b.t.toUpperCase() : '';
  // What a raw PDF extraction leaves behind when a cleanup switch is off: running heads, page numbers, page marks.
  const junk = () => { if (!pdf) return ''; const pn = 23 + Math.floor(k / 3); if (k++ % 3 !== 2) return '';
    return (rf.marks ? `<span class="pmark" aria-hidden="true">p. ${pn}</span>` : '') + (!rf.heads ? `<p class="rawpdf">${esc(title)}</p>` : '') + (!rf.pagenums ? `<p class="rawpdf">${pn}</p>` : ''); };
  return CH.map(p => {
    if (Array.isArray(p)) return `<h2 class="chstart">${esc(p[1])}</h2>`;
    const extra = junk();
    const sents = p.match(/[^.!?]+[.!?]+["”]?\s*|[^.!?]+$/g) || [p];
    return '<p>' + sents.map(s => `<span class="s" data-s="${si++}">` + s.trim().split(/\s+/).map(w => {
      const inner = S.r.bionic ? `<b>${esc(w.slice(0, Math.ceil(w.length / 2)))}</b>${esc(w.slice(Math.ceil(w.length / 2)))}` : esc(w);
      return `<span class="w" data-i="${wi++}">${inner}</span>`;
    }).join(' ') + '</span>').join(' ') + '</p>' + extra;
  }).join('');
}
// Each book reads with the defaults plus its own changes, unless "use defaults for every book" is on.
function loadBookR(b) {
  const def = S.rDef || S.r;
  if (S.prefs.forceR) { S.r = def; S.rDef = null; }
  else { S.rDef = def; S.r = Object.assign(clone(def), S.bookR[b.id] || {}); }
  R.cdir = S.r.cdir; R.cmode = S.r.cmode; R.focus = S.r.focus === 'guide' ? 'guide' : null; S.r.bionic = S.r.focus === 'bionic' || (S.r.bionic && S.r.focus === 'none');
}
function openReader(b, opts = {}) {
  closeReader(true);
  Object.assign(R, {b, page: 0, pages: 1, panel: null, ptab: 'display', tts: null, focus: null, side: false, pen: null, auto: 0, cpage: 0, cmode: 'page', cdir: 'rtl', immersive: false, anchor: null});
  loadBookR(b);
  R.view = origAble(b) ? (!hasText(b) ? 'orig' : S.bview[b.id] || 'text') : 'text'; R.opage = 0; R.ozoom = 1; R.ofit = 'page';
  if (b.prog > 0 && b.prog < 1) R.resume = true;
  const el = document.createElement('div'); el.className = 'reader'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Reading ' + b.t);
  app().appendChild(el); R.el = el;
  buildReader();
  if (R.resume) { R.anchor = 120; setTimeout(() => toast('Picked up where you left off on your phone, 2 min ago'), 300); }
  if (opts.listen) { R.ptab = 'listen'; R.panel = true; startTTS(); buildReader(); }
  else if (S.r.focus === 'rsvp' || S.r.focus === 'tele') setTimeout(() => { if (R.el && R.b === b) { R.focus = S.r.focus; S.r.focus === 'rsvp' ? rsvp() : tele(); } }, 700);
}
function closeReader(silent) {
  if (!R.el) return;
  if (S.rDef) { S.r = S.rDef; S.rDef = null; }
  stopTTS(); clearInterval(R.autoH); clearTimeout(R.rsvpH); R.el.remove(); R.el = null;
  if (!silent) { render(true); }
}
function readerClasses() {
  const t = S.prefs.eink ? 'eink' : S.r.theme;
  return `reader t-${t} rf-${S.prefs.follow || 'box'} ${S.prefs.followDim ? 'rfdim' : ''} ${R.immersive ? 'immersive' : ''} ${animOn() ? '' : 'noanim'} ${R.pen ? 'penon' : ''} ${R.pen && !penCfg.stylusOnly ? 'fingerdraw' : ''}`;
}
function buildReader() {
  const b = R.b, el = R.el, r = S.r, comic = b.fmt === 'CBZ';
  if (R.el.querySelector('#flow')) R.anchor = anchorWord();
  el.className = readerClasses();
  Object.entries({'--fs': r.fs + 'px', '--lh': r.lh, '--rf': `'${r.font}'`, '--mx': r.mx + '%', '--ta': r.align, '--ps': r.ps + 'em', '--ls': r.ls + 'em', '--ti': r.ti + 'em', '--mw': r.mw + 'px'}).forEach(([k, v]) => el.style.setProperty(k, v));
  const marked = S.bms.some(m => m.book === b.id && m.page === R.page);
  el.innerHTML = `<div class="rtop"><button class="ib" data-r="close" aria-label="Close book">${ico('chevl')}</button><button class="ib" data-r="toc" aria-label="Contents">${ico('toc')}</button>
      <div class="t"><b>${esc(b.t)}</b><small>${comic ? 'Volume 1 · ' + (R.cdir === 'rtl' ? 'right to left' : R.cdir === 'ltr' ? 'left to right' : 'vertical scroll') : 'Chapter 2 · The Moving Streets'}</small></div>
      <button class="ib" data-r="search" aria-label="Search in book">${ico('search')}</button><button class="ib" data-r="bm" aria-label="${marked ? 'Remove bookmark' : 'Bookmark this page'}" aria-pressed="${marked}" style="${marked ? 'color:var(--acc)' : ''}">${marked ? `<svg class="i" viewBox="0 0 24 24" style="fill:currentColor">${P.bm}</svg>` : ico('bm')}</button><button class="ib" data-r="more" aria-label="More">${ico('more')}</button></div>
    <div class="rbody" id="rbody">${bodyHTML()}</div>
    <div class="rbot">${R.tts ? playerHTML() : ''}<div class="scrub"><span id="rpg">${comic ? 'Page ' + (R.cpage + 1) + ' of 24' : isOrig() ? 'Page ' + ((R.opage || 0) + 1) + ' of ' + origPages().length + ' · original' : ''}</span><input type="range" id="rscrub" min="0" max="100" value="0" aria-label="Position in book"><span id="rleft"></span></div>
      <div class="qs">${[['display','Display','aa'],['mode','Read mode','layers'],['listen','Listen','head'],['sounds','Sounds','sound'],['notes','Notes','notes'],['pen','Pen','pen'],['full','Focus','expand']].map(([k, l, i]) => `<button class="qb ${(k === 'pen' && R.pen) || (R.panel && R.ptab === k) ? 'on' : ''} ${k === 'listen' && !hasText(b) ? 'dim' : ''}" data-q="${k}" aria-label="${l}">${ico(i, 20)}${l}</button>`).join('')}</div></div>
    ${R.panel ? panelHTML() : ''}`;
  if (!comic && !R.side && !isOrig()) requestAnimationFrame(() => { layoutPages(); applyHl(); });
  if (!comic && R.side) setupSide();
  setTimeout(() => { if (R.el) { bmTicks(); sndBadge(); } }, 120);
  requestAnimationFrame(() => drawInk());
  bindReader();
}
function bodyHTML() {
  const b = R.b, r = S.r;
  if (b.fmt === 'CBZ') return comicHTML();
  if (R.side) return sideHTML();
  if (isOrig()) return origHTML();
  const scroll = r.layout === 'scroll';
  return `<div class="pagearea" id="pa"><div class="flow ${scroll ? 'scroll' : ''} ${r.bionic ? 'bionic' : ''} ${R.b.fmt !== 'PDF' || (S.prefs.reflow || {}).newpage !== false ? 'chbreak' : ''}" id="flow" style="${r.bold ? 'font-weight:600' : ''}">${textHTML()}</div>${R.focus === 'guide' ? '<div class="guide" id="guide" style="top:35%"></div>' : ''}</div>
    ${showArrows() ? `<button class="edgebtn l" data-r="prev" aria-label="Previous page">${ico('chevl')}</button><button class="edgebtn r" data-r="next" aria-label="Next page">${ico('chevr')}</button>` : ''}${R.pen ? penHTML() : ''}`;
}

/* layout */
function step() { return R.W + R.gap; }
function spread() { const r = S.r; return r.layout === 'spread' || (r.layout === 'auto' && R.W > 860); }
function layoutPages() {
  const pa = $('#pa', R.el), fl = $('#flow', R.el); if (!pa || !fl) return;
  if (S.r.layout === 'scroll') {
    fl.style.columnWidth = ''; fl.style.width = ''; fl.style.transform = '';
    // In scroll mode a new chapter still starts at the top of a fresh screen, like a new page.
    const hs = fl.classList.contains('chbreak') ? $$('h2.chstart', fl).slice(1) : [];
    hs.forEach(h => h.style.marginTop = '');
    hs.forEach(h => { const H = fl.clientHeight, top = h.offsetTop, gap = H - (top % H); h.style.marginTop = `calc(${gap > H * .15 ? gap : gap + H}px + 1em)`; h.classList.add('newscreen'); });
    if (R.anchor != null) { const w = $(`.w[data-i="${R.anchor}"]`, fl); if (w) fl.scrollTop = w.offsetTop - 20; }
    const upd = () => { const p = fl.scrollTop / Math.max(1, fl.scrollHeight - fl.clientHeight); posUI(p); };
    fl.onscroll = upd; upd(); drawInk(); return;
  }
  const W = pa.clientWidth, gap = Math.max(32, W * .06); R.W = W; R.gap = gap;
  fl.style.width = W + 'px'; fl.style.columnGap = gap + 'px'; fl.style.columnWidth = (spread() ? (W - gap) / 2 : W) + 'px';
  R.pages = Math.max(1, Math.round((fl.scrollWidth + gap) / step()));
  if (R.anchor != null) { const w = $(`.w[data-i="${R.anchor}"]`, fl); if (w) R.page = Math.floor(w.offsetLeft / step()); R.anchor = null; }
  setPage(Math.min(R.page, R.pages - 1));
  drawInk();
}
function anchorWord() {
  const fl = $('#flow', R.el); if (!fl) return null;
  const ws = $$('.w', fl);
  if (S.r.layout === 'scroll') { const w = ws.find(w => w.offsetTop >= fl.scrollTop); return w ? +w.dataset.i : null; }
  if (!R.W) return null; const w = ws.find(w => Math.floor(w.offsetLeft / step()) >= R.page); return w ? +w.dataset.i : null;
}
function setPage(p) {
  const fl = $('#flow', R.el); if (!fl) return;
  R.page = p; fl.style.transition = 'none'; fl.style.transform = `translateX(${-p * step()}px)`;
  posUI(R.pages > 1 ? p / (R.pages - 1) : 0);
}
function posUI(frac) {
  const total = 14, cur = R.b.fmt === 'CBZ' ? R.cpage + 1 : S.r.layout === 'scroll' ? Math.max(1, Math.round(frac * total)) : R.page + 1;
  const n = S.r.layout === 'scroll' ? total : R.pages;
  const pg = $('#rpg', R.el), lf = $('#rleft', R.el), sc = $('#rscrub', R.el); if (!pg) return;
  if (R.b.fmt !== 'CBZ') pg.textContent = `Page ${cur} of ${n}${spread() && S.r.layout !== 'scroll' ? ' (spread)' : ''}`;
  lf.textContent = `${Math.max(1, Math.round(6 * (1 - frac)))} min left in chapter · ${Math.round(30 + frac * 14)}%`;
  sc.value = Math.round(frac * 100);
  const bmb = $('[data-r="bm"]', R.el); if (bmb) { const on = S.bms.some(m => m.book === R.b.id && m.page === R.page); bmb.style.color = on ? 'var(--acc)' : ''; bmb.innerHTML = on ? `<svg class="i" viewBox="0 0 24 24" style="fill:currentColor">${P.bm}</svg>` : ico('bm'); bmb.setAttribute('aria-pressed', on); ribbonUI(on); }
}

/* page turns */
function turn(dir) {
  if (R.b.fmt === 'CBZ') return comicTurn(dir);
  if (isOrig()) return origTurn(dir);
  if (S.r.layout === 'scroll') { const fl = $('#flow', R.el), H = fl.clientHeight, ch = dir > 0 && $$('h2.newscreen', fl).map(h => h.offsetTop - 24).find(t => t > fl.scrollTop + 8 && t <= fl.scrollTop + H); if (ch) { fl.scrollTo({top: ch, behavior: animOn() ? 'smooth' : 'auto'}); return; } fl.scrollBy({top: dir * H * .9, behavior: animOn() ? 'smooth' : 'auto'}); return; }
  const np = R.page + dir;
  if (np < 0 || np >= R.pages) { toast(dir > 0 ? 'That\'s the end of this sample chapter' : 'This is the start of the chapter'); return; }
  const style = !animOn() ? 'none' : S.prefs.anim.turn, dur = turnSpeed() * 1000;
  const pa = $('#pa', R.el), fl = $('#flow', R.el), body = $('#rbody', R.el);
  if (style === 'curl') curl(dir, np, dur * 1.25, pa, fl, body);
  else if (style === 'slide') { fl.style.transition = `transform ${dur}ms cubic-bezier(.25,.8,.25,1)`; fl.style.transform = `translateX(${-np * step()}px)`; R.page = np; posUI(R.pages > 1 ? np / (R.pages - 1) : 0); }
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
  S.hl.filter(h => h.book === R.b.id).forEach(h => {
    for (let i = h.a; i <= h.b; i++) { const w = $(`.w[data-i="${i}"]`, fl); if (w) { w.classList.add('hl', 'hl-' + h.color); if (h.style === 'ul') w.classList.add('ul'); w.dataset.h = h.id; if (i === h.b) { w.classList.add('hle'); if (h.note) w.classList.add('hasnote'); } } }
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
  const h = {id: uid(), book: R.b.id, a: ctx.a, b: ctx.b, color, style, note: '', at: 'Today'};
  S.hl = S.hl.filter(x => !(x.book === h.book && x.a <= h.b && x.b >= h.a)); S.hl.push(h); save('hl');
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
    <input type="range" min="1" max="12" value="${penCfg.size}" data-psize aria-label="Size" style="width:70px">
    <button class="ib" data-pu aria-label="Undo" title="Undo">${ico('undo', 18)}</button><button class="btn sm ghost" data-pclear title="Remove the drawings on this page">Clear page</button>
    ${seg('pdraw', [['any', S.plat === 'phone' || S.plat === 'tablet' ? 'Finger draws' : 'Mouse draws'], ['stylus', 'Stylus only']], penCfg.stylusOnly ? 'stylus' : 'any')}
    <button class="btn sm pri" data-q="pen">Done</button></div>`;
}
// Drawings are saved with the book. In books each stroke is pinned to the word under it, so it stays on
// its page through page turns, scrolling, resizing and text size changes. In comics it stays on its page.
const SVGNS = 'http://www.w3.org/2000/svg', f1 = n => Math.round(n * 10) / 10;
const inkSave = () => store.set('ink', S.ink);
function inkKey() { const b = R.b; if (isOrig()) return b.id + ':o' + (R.opage || 0); return b.fmt === 'CBZ' ? (R.cdir === 'webtoon' ? b.id + ':wt' : b.id + ':c' + R.cpage) : b.id + ':t'; }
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
    else if (S.r.layout === 'scroll' || !R.W) out.push({go: '', n: list.length, l: 'This chapter'});
    else { const by = {}; list.forEach(st => { const w = $(`#flow .w[data-i="${st.a}"]`, R.el); const pg = w ? Math.floor(w.offsetLeft / step()) : 0; by[pg] = (by[pg] || 0) + 1; }); Object.keys(by).sort((a, b) => a - b).forEach(pg => out.push({go: 't' + pg, n: by[pg], l: 'Page ' + (+pg + 1)})); }
  });
  return out;
}

/* panel */
function panelHTML() {
  const tabs = [['display','Display'],['mode','Read mode'],['listen','Listen'],['sounds','Sounds'],['notes','Notes']];
  return `<aside class="rpanel" aria-label="Reading options"><header><h2>${tabs.find(t => t[0] === R.ptab)[1]}</h2><button class="ib" data-q="close" aria-label="Close panel">${ico('x')}</button></header>
    <div class="ptabs">${tabs.map(([k, l]) => `<button class="chip ${R.ptab === k ? 'on' : ''}" data-ptab="${k}">${l}</button>`).join('')}</div><div class="body" id="pbody">${panelBody()}</div></aside>`;
}
function refreshPanel() { const b = $('#pbody', R.el); if (b) { const st = b.scrollTop; b.innerHTML = panelBody(); b.scrollTop = st; } }
const slider = (k, l, min, max, stp, unit = '') => `<label class="sl"><span>${l}</span><input type="range" min="${min}" max="${max}" step="${stp}" value="${S.r[k]}" data-rs="${k}"><output>${S.r[k]}${unit}</output></label>`;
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
  if (R.ptab === 'display' && isOrig()) return gbar + viewSeg() + `<h4>Fit</h4>${seg('ofit', [['page','Whole page'],['width','Fit width']], R.ofit, true)}
    <h4>Zoom</h4>${seg('ozoom', [[1,'100%'],[1.25,'125%'],[1.5,'150%'],[2,'200%']], R.ozoom, true)}
    ${sw('r.oinv', !!S.r.oinv, 'Night pages', 'Inverts the page colors for reading in the dark')}
    ${hasText(R.b) ? '<p class="muted xs">Fonts, text size and spacing apply in Reflowed text.</p>' : noText('Changing fonts and text size')}`;
  if (R.ptab === 'display') return gbar + viewSeg() + (R.b.fmt === 'PDF' && R.view !== 'orig' ? reflowHTML('book') : '') + `<h4>Page color</h4><div class="themesw">${RTHEMES.map(([k, bg, fg, n]) => `<button style="background:${bg};color:${fg}" data-rt="${k}" class="${(S.prefs.eink ? 'eink' : r.theme) === k ? 'on' : ''}" aria-label="${n}" title="${n}">Aa</button>`).join('')}</div>${r.theme === 'custom' && !S.prefs.eink ? `<div class="row" style="border:0;padding:8px 0 0"><span class="grow sm">Page and text</span><div class="colors"><input type="color" value="${S.prefs.col.page}" data-col="page" aria-label="Page color"><input type="color" value="${S.prefs.col.pageInk}" data-col="pageInk" aria-label="Text color"></div></div>` : ''}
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
      <h4>Fit</h4><div class="opt">${opt('cmode', 'page', 'Whole page', R.cmode, 'single')}${opt('cmode', 'width', 'Fit width', R.cmode, 'scroll')}${opt('cmode', 'panel', 'Panel by panel', R.cmode, 'auto')}</div>
      <h4>Page turn</h4><div class="opt">${['curl','slide','fade','none'].map(v => opt('turn', v, {curl:'Page curl', slide:'Slide', fade:'Fade', none:'Instant'}[v], S.prefs.anim.turn)).join('')}</div>
      ${tapNavHTML()}<p class="muted xs">With Panel by panel, arrows, taps and swipes move one panel at a time.</p><div class="rown">${S.prefs.forceR ? `<b>Every book uses your defaults</b><span>Per-book settings are switched off, so changes here change your defaults.</span>` : S.bookR[R.b.id] ? `<b>This book has its own settings</b><span>${esc(rSummary(S.bookR[R.b.id]))}</span>` : `<b>This book uses your defaults</b><span>Change anything here and it's kept for this book only.</span>`}<div>${!S.prefs.forceR && S.bookR[R.b.id] ? `<button class="btn sm" data-act="rdefault">Make these my defaults</button><button class="btn sm" data-act="rbookreset">Reset this book</button>` : ''}<button class="btn sm" data-act="rglobal">${ico('gear', 16)}Settings for all books</button></div></div>`;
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
  if (R.ptab === 'listen' && isOrig()) return `<div class="lockcard">${ico('head', 20)}<span class="grow"><b>Listening reads the text version</b><small>Switch to Reflowed text to follow along word by word.</small></span><button class="btn sm pri" data-act="totext">Switch</button></div>`;
  if (R.ptab === 'sounds') return soundsHTML();
  if (R.ptab === 'listen') {
    const t = R.tts;
    return `<div class="card" style="text-align:center;margin-top:6px"><div class="big" style="font-size:22px">${t && t.on ? 'Reading aloud' : t ? 'Paused' : 'Ready to read aloud'}</div><p class="muted sm">${t ? 'The marked sentence on the page is ' + (t.on ? 'being read now' : 'where it picks up') : 'Chapter 2 · starts at the top of this page'}</p>
      <div style="display:flex;justify-content:center;gap:8px"><button class="ib" data-tts="back" aria-label="Previous sentence">${ico('undo')}</button><button class="btn pri lg" data-tts="toggle">${ico(t && t.on ? 'pause' : 'play', 18)}${t && t.on ? 'Pause' : 'Play'}</button><button class="ib" data-tts="fwd" aria-label="Next sentence">${ico('redo')}</button></div></div>
      <h4>Voice for this book</h4>${voiceControls(true)}
      <h4>Sleep timer</h4>${seg('sleep', [[0,'Off'],[15,'15 min'],[30,'30 min'],['ch','End of chapter']], t ? t.sleep || 0 : 0, true)}
      <h4>Follow along</h4><div class="seg wide" role="group" data-seg7="follow">${[['box', 'Word box'], ['under', 'Underline'], ['karaoke', 'Karaoke']].map(([v, l]) => `<button type="button" data-follow7="${v}" class="${(S.prefs.follow || 'box') === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="muted xs" style="margin:6px 0">${{box: 'The word being read gets a solid box; its sentence is softly tinted.', under: 'The word being read is underlined; nothing else changes.', karaoke: 'Words change colour as they are read, like song lyrics.'}[S.prefs.follow || 'box']}</p>
      ${sw('prefs.followTurn', S.prefs.followTurn !== false, 'Turn pages for me', 'The page turns when reading moves onto the next one. Page away yourself and it waits, with a button back.')}
      ${sw('prefs.followDim', !!S.prefs.followDim, 'Dim the rest of the page', 'Only the sentence being read stays bright')}
      <h4>When you leave the app</h4>
      ${sw('prefs.bgRead', S.prefs.bgRead !== false, 'Keep reading in the background', 'Reading carries on with the screen off or in another app, with play, pause and skip on the lock screen and in the notification')}
      ${sw('prefs.pip', S.prefs.pip !== false, 'Floating sentence window', 'When you leave the app while it reads, a small window shows the sentence being read, word by word')}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 2px"><button class="btn sm" data-act7="pipdemo">${ico('expand', 16)}Show the floating window</button><button class="btn sm ghost" data-act7="lockdemo">${ico('bell', 16)}Show the lock screen</button></div>
      <h4>Audiobook</h4>${R.b.audio ? `<div class="row"><span class="grow">The Lantern Cartographer (audiobook)<small>Paired · 11 h 20 min · synced to this page</small></span><button class="btn sm" data-act="audiobook">Switch</button></div>` : `<div class="row"><span class="grow">No audiobook paired<small>Add an M4B or MP3 folder and FluidLibrary lines it up with the text</small></span><button class="btn sm ghost">Pair</button></div>`}`;
  }
  const hs = S.hl.filter(h => h.book === R.b.id), bms = S.bms.filter(m => m.book === R.b.id), inks = inkPages();
  const hlNote = !hasText(R.b) ? '<p class="muted sm">Highlights need text. Use the pen to mark up the page, or recognize the text first.</p>' : isOrig() ? '<p class="muted sm">Highlight in Reflowed text. The pen works on the original pages.</p>' : '<p class="muted sm">Select text with your mouse or finger, then pick a color.</p>';
  return `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px"><span class="pill">${hs.length} highlights</span><span class="pill">${hs.filter(h => h.note).length} notes</span><span class="pill">${bms.length} bookmarks</span><span class="pill">${inks.reduce((a, x) => a + x.n, 0)} drawings</span></div>
    ${hs.length ? hs.map(h => `<div class="row" style="align-items:flex-start"><span class="grow"><span class="hl-${h.color}" style="font-family:Literata,serif;font-size:14.5px;${h.style === 'ul' ? 'background:none;text-decoration:underline 2px' : ''}">${esc(hlText(h))}</span>${h.note ? `<small>✎ ${esc(h.note)}</small>` : ''}<small>${esc(h.at)}</small></span><button class="ib" data-gohl="${h.id}" aria-label="Go to highlight">${ico('chevr', 18)}</button><button class="ib" data-delhl="${h.id}" aria-label="Remove highlight">${ico('trash', 18)}</button></div>`).join('') : hlNote}
    ${inks.length ? `<h4>Drawings</h4>${inks.map(x => `<div class="row"><span style="width:18px;color:var(--acc)">${ico('pen', 18)}</span><span class="grow">${x.l}<small>${x.n} stroke${x.n > 1 ? 's' : ''}</small></span>${x.go ? `<button class="ib" data-inkgo="${x.go}" aria-label="Go to ${x.l}">${ico('chevr', 18)}</button>` : ''}</div>`).join('')}` : ''}
    ${bms.length ? `<h4>Bookmarks</h4>${bms.map(m => `<div class="row"><span style="width:16px">${bmSvg(design(m.design), 32, 96)}</span><span class="grow">${esc(m.where)}${m.note ? `<small>${esc(m.note)}</small>` : ''}</span><button class="ib" data-delbm="${m.id}" aria-label="Remove bookmark">${ico('trash', 18)}</button></div>`).join('')}` : ''}
    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn sm" data-act="exportmd" data-id="${R.b.id}">Export Markdown</button><button class="btn sm ghost" data-act="recap">Recap so far</button></div>`;
}

/* comics */
const SC = [['#ffd27a','#d63a2f','Orchard at dawn'],['#9fd3ff','#2f6bd6','The robot wakes'],['#f7e3c1','#7a5528','Rust on the gate'],['#c8f2c0','#2e7a2f','First blossom'],['#ffcfd8','#a3324a','Storm coming']];
const panelSvg = (s, i, p) => `<svg viewBox="0 0 100 70" preserveAspectRatio="xMidYMid slice"><rect width="100" height="70" fill="${s[0]}"/><circle cx="${24 + ((i + p) * 13) % 50}" cy="30" r="15" fill="${s[1]}" opacity=".85"/><rect x="58" y="${18 + i * 3}" width="26" height="32" rx="3" fill="#333" opacity=".65"/><circle cx="66" cy="${28 + i * 3}" r="2.5" fill="#ffd400"/><path d="M0 60 Q50 ${44 - i * 2} 100 60 V70 H0z" fill="${s[1]}" opacity=".45"/>${i === 1 ? '<path d="M8 8h34v14H20l-6 6v-6H8z" fill="#fff" stroke="#111"/><path d="M12 13h24M12 17h16" stroke="#111"/>' : ''}</svg>`;
const showArrows = () => S.r.arrows === 'always' || (S.r.arrows === 'pen' && R.pen);
// Shared "turning pages" controls for every format, in the Read mode panel.
function tapNavHTML() {
  const r = S.r;
  return `<h4>Tap to turn</h4>${seg('tap', [['sides','Tap the sides'],['next','Tap = next'],['off','Off']], r.tap, true)}
    ${r.tap !== 'off' ? `<div class="row" style="padding:8px 0;border:0"><span class="grow sm">Tap area</span>${seg('tz', [['s','Small'],['m','Medium'],['l','Large']], r.tz)}</div>` : ''}
    ${sw('r.swipe', r.swipe, 'Swipe to turn', R.b.fmt === 'CBZ' && R.cdir === 'rtl' ? 'Swipe right for the next page (manga)' : 'Swipe left for the next page')}
    <div class="row" style="padding:8px 0;border:0"><span class="grow sm">Arrow buttons</span>${seg('arrows', [['always','Always'],['pen','With pen'],['never','Never']], r.arrows)}</div>
    <p class="muted xs">${R.b.fmt === 'CBZ' ? 'Double-tap a panel to zoom in. ' : ''}Tap the middle to show or hide the controls. Keyboard arrows always work${S.plat === 'phone' || S.plat === 'tablet' ? ', and volume keys can turn pages too' : ''}.</p>`;
}
const TZ = {s: .18, m: .3, l: .42};
function flashZones() {
  const body = $('#rbody', R.el); if (!body || S.r.tap === 'off') return;
  $$('.tzones', body).forEach(x => x.remove());
  const w = TZ[S.r.tz] * 100, rtl = R.b.fmt === 'CBZ' && R.cdir === 'rtl', next = S.r.tap === 'next';
  body.insertAdjacentHTML('beforeend', `<div class="tzones" aria-hidden="true">${next ? '<i style="left:0;right:0">Next page</i>' : `<i style="left:0;width:${w}%">${rtl ? 'Next' : 'Back'}</i><i style="right:0;width:${w}%">${rtl ? 'Back' : 'Next'}</i><i class="mid" style="left:${w}%;right:${w}%">Show controls</i>`}</div>`);
  setTimeout(() => $$('.tzones', body).forEach(x => x.remove()), 1400);
}
function comicHTML() {
  const p = R.cpage;
  if (R.cdir === 'webtoon') return `<div class="webtoon">${[0, 1, 2].flatMap(pg => SC.map((s, i) => `<div class="panel" style="--pb:${s[0]}">${panelSvg(s, i, pg)}</div>`)).join('')}</div>`;
  return `<div class="cbody"><div class="cpage ${R.cdir === 'rtl' ? 'rtl' : ''} ${R.cmode === 'width' ? 'fitw' : ''}">${SC.map((s, i) => `<button class="panel ${i === 2 ? 'wide' : ''}" data-panel="${i}" style="--pb:${s[0]}" aria-label="Panel ${i + 1}: ${s[2]}"><span class="n">${i + 1}</span>${panelSvg(s, i, p)}</button>`).join('')}</div></div>
    ${showArrows() ? `<button class="edgebtn l" data-r="cl" aria-label="Page to the left">${ico('chevl')}</button><button class="edgebtn r" data-r="cr" aria-label="Page to the right">${ico('chevr')}</button>` : ''}`;
}
function comicTurn(dir) {
  if (R.cmode === 'panel') { const z = $('.zoomed', R.el); const i = z ? +z.dataset.i + dir : dir > 0 ? 0 : 4; if (z) z.remove(); if (i >= 0 && i < 5) return zoomPanel(i); R.cpage = Math.max(0, R.cpage + dir); buildReader(); return; }
  R.cpage = Math.max(0, Math.min(23, R.cpage + dir)); const c = $('.cpage', R.el);
  buildReader();
  if (animOn()) { const n = $('.cpage', R.el); n && n.animate([{transform: `translateX(${(R.cdir === 'rtl' ? -1 : 1) * dir * 40}px)`, opacity: .3}, {transform: 'none', opacity: 1}], {duration: turnSpeed() * 1000, easing: 'cubic-bezier(.2,.8,.2,1)'}); }
}
function zoomPanel(i) {
  const s = SC[i]; const z = document.createElement('div'); z.className = 'zoomed'; z.dataset.i = i;
  z.innerHTML = `<button class="panel" style="--pb:${s[0]}" aria-label="Zoom out">${panelSvg(s, i, R.cpage)}</button><p>Panel ${i + 1} of 5 · arrows or taps move panels · Esc zooms out</p>`;
  z.onclick = e => { if (R.cmode === 'panel' && e.target.closest('.zoomed') && !e.target.closest('.panel')) return; z.remove(); };
  $('#rbody', R.el).appendChild(z);
}

/* listening (simulated) */
function startTTS() {
  R.tts = R.tts || {on: false, s: firstSentence(), w: 0, sleep: 0};
  R.tts.on = true; ttsStep();
}
function stopTTS() { if (R.tts) { clearTimeout(R.tts.h); R.tts.on = false; } if (R.el) $$('.speak,.speakw,.speakp', R.el).forEach(x => x.classList.remove('speak', 'speakw', 'speakp')); }
function firstSentence() { const ss = $$('.s', R.el); if (!R.W) return 0; const i = ss.findIndex(s => Math.floor(s.offsetLeft / step()) >= R.page); return Math.max(0, i); }
// Marks the sentence and word being read (or where it will pick up when paused) and keeps it on screen.
function showTTSPos(jump) {
  const t = R.tts; if (!t || !R.el) return null;
  const ss = $$('.s', R.el); t.s = Math.max(0, Math.min(t.s, ss.length - 1)); const s = ss[t.s]; if (!s) return null;
  $$('.speak,.speakw,.speakp', R.el).forEach(x => x.classList.remove('speak', 'speakw', 'speakp'));
  s.classList.add('speak'); if (!t.on) s.classList.add('speakp');
  const ws = $$('.w', s), w = ws[t.w]; $$('.spoken', R.el).forEach(x => x.classList.remove('spoken'));
  if (w) { w.classList.add('speakw'); ws.slice(0, t.w).forEach(x => x.classList.add('spoken')); }
  followWord(w || s, jump);
  return s;
}
// Follow along: the page turns by itself when the word being read moves onto the next page. If you
// have paged away yourself, it leaves you there and offers a button back to the words being read.
function followWord(el, jump) {
  const t = R.tts, back = $('.rback', R.el);
  if (S.r.layout === 'scroll') { if (jump || S.prefs.followTurn !== false) el.scrollIntoView({block: 'center', behavior: jump || !animOn() ? 'auto' : 'smooth'}); return; }
  if (!R.W) return;
  const pg = Math.floor(el.offsetLeft / step());
  const away = !jump && t.pg != null && R.page !== t.pg && R.page !== pg;
  if (jump || (!away && S.prefs.followTurn !== false)) { if (pg !== R.page) { if (jump || Math.abs(pg - R.page) > 1) { setPage(pg); drawInk(); } else turn(pg > R.page ? 1 : -1); } t.pg = pg; if (back) back.remove(); return; }
  t.pg = pg;
  if (away && !back) { R.el.insertAdjacentHTML('beforeend', `<button class="rback" data-rback>${ico('head', 16)}Back to the words being read</button>`); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-rback]'); if (!b || !R.tts) return; b.remove(); const s = $$('.s', R.el)[R.tts.s], w = s && $$('.w', s)[R.tts.w]; followWord(w || s, true); }, true);
function ttsStep() {
  const t = R.tts; if (!t || !t.on || !R.el) return;
  const ss = $$('.s', R.el); if (!ss[t.s]) { t.on = false; toast('End of the chapter sample'); refreshPanel(); return; }
  const s = showTTSPos(false), ws = $$('.w', s);
  t.w++; if (t.w >= ws.length) { t.w = 0; t.s++; }
  t.h = setTimeout(ttsStep, 60000 / (185 * S.prefs.ttsSpeed));
}
function playerHTML() {
  const t = R.tts;
  return `<div style="display:flex;align-items:center;gap:6px;padding:4px 0;font-size:13px;flex-wrap:wrap;justify-content:center"><button class="ib" data-tts="back" aria-label="Previous sentence">${ico('undo', 18)}</button><button class="btn sm pri" data-tts="toggle">${ico(t.on ? 'pause' : 'play', 16)}${t.on ? 'Pause' : 'Play'}</button><button class="ib" data-tts="fwd" aria-label="Next sentence">${ico('redo', 18)}</button><span class="pill">${tOpt('ttsSpeed')}×</span><span class="pill">${esc(pvName(curPV()).split(' · ')[0])}</span>${t.sleep ? `<span class="pill">${ico('moon', 12)}${t.sleep === 'ch' ? 'End of chapter' : t.sleep + ' min'}</span>` : ''}<button class="btn sm ghost" data-tts="stop">Stop</button></div>`;
}

/* focus overlays */
function rsvp() {
  const ws = words(); let i = R.anchor || 0, wpm = 320, on = true;
  const ov = document.createElement('div'); ov.className = 'rsvp';
  ov.innerHTML = `<div><div class="word" id="rw"></div><p style="color:var(--pm);margin:22px 0 8px;font-family:Inter;font-size:13px"><span id="wpm">320</span> words a minute</p><input type="range" min="150" max="900" step="25" value="320" id="wpmr" aria-label="Words per minute" style="max-width:280px"><div style="display:flex;gap:8px;justify-content:center;margin-top:12px"><button class="btn sm" id="rp">Pause</button><button class="btn sm ghost" id="rx">Back to the page</button></div></div>`;
  $('#rbody', R.el).appendChild(ov);
  const show = () => { const w = ws[i % ws.length], o = Math.max(0, Math.floor(w.length * .35)); $('#rw', ov).innerHTML = esc(w.slice(0, o)) + '<em>' + esc(w[o] || '') + '</em>' + esc(w.slice(o + 1)); i++; };
  const tick = () => { if (on) show(); R.rsvpH = setTimeout(tick, 60000 / wpm * (/[.,;!?]$/.test(ws[(i - 1) % ws.length]) ? 1.8 : 1)); }; tick();
  $('#wpmr', ov).oninput = e => { wpm = +e.target.value; $('#wpm', ov).textContent = wpm; };
  $('#rp', ov).onclick = e => { on = !on; e.target.textContent = on ? 'Pause' : 'Play'; };
  $('#rx', ov).onclick = () => { clearTimeout(R.rsvpH); ov.remove(); R.focus = null; refreshPanel(); };
}
function tele() {
  const ss = CH.filter(p => !Array.isArray(p)).join(' ').match(/[^.!?]+[.!?]+["”]?/g); let i = 0;
  const ov = document.createElement('div'); ov.className = 'tele';
  const show = () => { ov.innerHTML = `<div class="prev">${esc(ss[i - 1] || '')}</div><div>${esc(ss[i])}</div><div style="display:flex;gap:8px;font-family:Inter"><button class="btn sm" data-tl="-1">Back</button><button class="btn sm pri" data-tl="1">Next sentence</button><button class="btn sm ghost" data-tl="x">Back to the page</button></div>`; };
  show(); $('#rbody', R.el).appendChild(ov);
  ov.onclick = e => { const b = e.target.closest('[data-tl]'); if (!b) { i = Math.min(ss.length - 1, i + 1); return show(); } if (b.dataset.tl === 'x') { ov.remove(); R.focus = null; refreshPanel(); return; } i = Math.max(0, Math.min(ss.length - 1, i + +b.dataset.tl)); show(); };
}

/* toc + search */
function tocSheet() {
  if (S.bms.some(m => m.book === R.b.id)) setTimeout(() => { const h = $('#layer > .ov:last-child header h2'); if (h) h.insertAdjacentHTML('afterend', `<button class="btn sm" data-act4="bms" style="margin-left:auto;margin-right:8px">${ico('bm', 16)}Bookmarks</button>`); }, 0);
  const chs = ['Chapter One: The Bell Tower', 'Chapter Two: The Moving Streets', 'Chapter Three: The Ledger of Low Water', 'Chapter Four: Brine and Vellum', 'Chapter Five: The Low Archive', 'Chapter Six: Forty Years', 'Chapter Seven: The Turning Tide'];
  sheet('Contents', chs.map((c, i) => `<button class="row" style="width:100%;text-align:left" data-ch="${i}"><span class="grow">${c}<small>${i < 1 ? 'Read' : i === 1 ? 'You are here · 6 min left' : (i * 9 + 14) + ' min'}</small></span>${i === 1 ? '<span class="pill acc">Now</span>' : ''}</button>`).join(''));
}
function searchSheet() {
  const ov = sheet('Search in book', `<input type="search" id="bsq" placeholder="Words or a phrase" autofocus aria-label="Search in this book"><div id="bsr" style="margin-top:10px"><p class="muted sm">Try “lantern” or “tide”.</p></div>`);
  $('#bsq', ov).oninput = e => {
    const q = e.target.value.trim().toLowerCase(), ws = words(); const res = [];
    if (q.length > 1) ws.forEach((w, i) => { if (w.toLowerCase().includes(q) && res.length < 30) res.push(i); });
    $('#bsr', ov).innerHTML = q.length < 2 ? '<p class="muted sm">Type at least 2 letters.</p>' : res.length ? `<p class="muted sm">${res.length} result${res.length > 1 ? 's' : ''} in this chapter</p>` + res.map(i => `<button class="row" style="width:100%;text-align:left" data-jump="${i}"><span class="grow" style="font-family:Literata,serif">…${esc(ws.slice(Math.max(0, i - 6), i).join(' '))} <mark>${esc(ws[i])}</mark> ${esc(ws.slice(i + 1, i + 7).join(' '))}…</span></button>`).join('') : '<p class="muted">No matches.</p>';
  };
}
function jumpTo(i) {
  if (S.r.layout === 'scroll') { const w = $(`.w[data-i="${i}"]`, R.el); w && w.scrollIntoView({block: 'center'}); }
  else { const w = $(`.w[data-i="${i}"]`, R.el); if (w) setPage(Math.floor(w.offsetLeft / step())); }
  const w = $(`.w[data-i="${i}"]`, R.el); if (w) w.animate([{background: 'rgba(255,200,0,.8)'}, {background: 'transparent'}], {duration: 1400});
  drawInk();
}

/* ---------- side by side ---------- */
// Mockup text for the second pane. The Spanish and French are our own sample translations of the demo chapter.
const TRANS = {
  es: {n: 'Español', paras: [
    ['h', 'Capítulo dos: Las calles que se mueven'],
    'En Saltmere nadie se fiaba de un mapa con más de una semana. Las calles se movían con la marea, se enroscaban como cintas alrededor del puerto, y cada mañana los cartógrafos subían al campanario para medir hacia dónde se había desplazado la ciudad durante la noche.',
    'Wren Ostler llevaba seis años subiendo. Sabía qué escalones se quejaban, qué campanas estaban rajadas y cuáles de los viejos maestros del gremio fingían no ver sus pliegos de vitela extendidos en el rellano.',
    'El farol llegó un martes, envuelto en hule y cordel. No traía carta, solo una etiqueta con la letra apretada de su abuela: para los caminos que aún no existen. Wren se rio, y después lo encendió.',
    'La luz no cayó donde debía. Se derramó de lado por el muelle, sobre las piedras oscuras de salitre, y trazó una fina línea dorada por un callejón que no estaba allí a la hora del desayuno. La línea terminaba en una puerta. La puerta estaba abierta.',
    '—Se supone que eso no debería tenerlo usted —dijo una voz a su espalda. Era el maestro Corrin, guardián del registro de la ciudad, que en seis años nunca le había hablado primero.',
    'Miró el farol como un marinero mira el cielo. —Su abuela trazó un camino con él. Uno solo. Tardó cuarenta años en volver.',
    'Wren giró la llave de latón de la base y la línea dorada brilló más. Abajo subía la marea, y la ciudad empezó, muy despacio, a moverse.',
    'Hizo lo que hace todo buen cartógrafo cuando el mundo se niega a estarse quieto. Sacó la brújula, anotó la fecha y la hora en el margen y empezó a dibujar.',
  ]},
  fr: {n: 'Français', paras: [
    ['h', 'Chapitre deux : Les rues qui bougent'],
    'À Saltmere, personne ne se fiait à une carte vieille de plus d\'une semaine. Les rues bougeaient avec la marée, s\'enroulaient comme des rubans autour du port, et chaque matin les cartographes montaient au clocher pour mesurer où la ville avait dérivé pendant la nuit.',
    'Wren Ostler y montait depuis six ans. Elle savait quelles marches grinçaient, quelles cloches étaient fêlées, et lesquels des vieux maîtres de la guilde feignaient de ne pas voir ses feuilles de vélin étalées sur le palier.',
    'La lanterne arriva un mardi, enveloppée de toile cirée et de ficelle. Pas de lettre, seulement une étiquette de l\'écriture serrée de sa grand-mère : pour les routes qui n\'existent pas encore. Wren en rit, puis l\'alluma.',
    'La lumière ne tomba pas où elle aurait dû. Elle glissa de biais sur le quai, le long des pierres noires de sel, et traça un mince fil d\'or dans une ruelle qui n\'était pas là au petit-déjeuner. Le fil s\'arrêtait à une porte. La porte était ouverte.',
    '« Vous n\'êtes pas censée avoir ça », dit une voix derrière elle. C\'était maître Corrin, gardien du registre de la ville, qui en six ans ne lui avait jamais adressé la parole le premier.',
    'Il regarda la lanterne comme un marin regarde le temps. « Votre grand-mère a tracé une route avec. Une seule. Il lui a fallu quarante ans pour revenir. »',
    'Wren tourna la clé de laiton à la base, et le fil d\'or s\'illumina. En contrebas, la marée montait, et la ville se mit, tout doucement, à bouger.',
    'Elle fit ce que fait tout bon cartographe quand le monde refuse de rester immobile. Elle sortit sa boussole, nota la date et l\'heure dans la marge, et commença à dessiner.',
  ]},
};
const OTHER = [
  'The kettle had been singing for a full minute before anyone moved to take it off the stove. That was the kind of house it was: slow in the mornings, generous with time, a little careless with the gas bill.',
  'Outside, the rain had settled into the patient sort that means to stay all day. It ran in ropes off the gutters and turned the garden path into a small brown river with opinions about where it wanted to go.',
  'She took her tea to the window seat and opened the notebook she had been avoiding for a week. The first page was blank. The second page was blank. The third had one word on it, underlined twice, and she still did not know what it meant.',
  'Somewhere upstairs a door opened and closed. Footsteps crossed the landing, paused, and went back the way they came, as if whoever it was had forgotten what they were looking for halfway through looking.',
  'By the time the tea was cold she had written half a page, crossed out most of it, and drawn a small, careful map of the garden in the margin. It was not what she had meant to do. It was, she suspected, exactly what she needed.',
];
const SIDE_KINDS = {tr: 'Translation', book: 'Another book', notes: 'Your notes', same: 'Same book, another place'};
function sideInfo(s) {
  if (s.kind === 'tr') return {t: R.b.t, sub: TRANS[s.lang].n + ' translation', b: R.b};
  if (s.kind === 'book') { const b = byId(s.id); return {t: b.t, sub: b.a + ' · Chapter 1', b}; }
  if (s.kind === 'notes') return {t: 'Notes and highlights', sub: R.b.t, b: R.b};
  return {t: R.b.t, sub: 'Chapter 3 · kept open here', b: R.b};
}
const paraHTML = arr => arr.map((p, i) => Array.isArray(p) ? `<h2 data-p="${i}">${esc(p[1])}</h2>` : `<p data-p="${i}">${esc(p)}</p>`).join('');
function sidePaneBody(s) {
  if (s.kind === 'tr') return paraHTML(TRANS[s.lang].paras);
  if (s.kind === 'book') { const b = byId(s.id); return paraHTML([['h', 'Chapter One'], b.blurb].concat(OTHER)); }
  if (s.kind === 'same') { const k = CH.findIndex((p, i) => i > 0 && Array.isArray(p)); return paraHTML(CH.slice(k)); }
  const hs = S.hl.filter(h => h.book === R.b.id), bms = S.bms.filter(m => m.book === R.b.id);
  return (hs.length || bms.length) ? hs.map(h => `<div class="sbnote" style="--hc:${(HLC.find(c => c[0] === h.color) || HLC[0])[1]}"><q>${esc(hlText(h))}</q>${h.note ? `<p>${esc(h.note)}</p>` : ''}<button class="btn sm ghost" data-jump="${h.a}">Go to this spot</button></div>`).join('') + bms.map(m => `<div class="sbnote" style="--hc:var(--acc)"><b>${ico('bm', 14)} ${esc(m.where)}</b>${m.note ? `<p>${esc(m.note)}</p>` : ''}</div>`).join('')
    : `<p class="muted" style="font-family:Inter;font-size:14px">No notes in this book yet. Highlights you make while reading show up here right away.</p>`;
}
function sideHTML() {
  const s = R.side, info = sideInfo(s), split = s.split || 50, phone = phoneR();
  const pane = (side, title, sub, b, body, btns) => `<section class="sbpane ${side}"><header class="sbh">${cover(b, 'xs')}<span class="grow"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${btns}</header><div class="sbbody" data-sb="${side}">${body}</div></section>`;
  const left = pane('l', R.b.t, 'English · original', R.b, paraHTML(CH), '');
  const right = pane('r', info.t, info.sub, info.b, sidePaneBody(s), `<button class="btn sm" data-act="pick2">${ico('swap', 15)}Change</button><button class="ib sm" data-act="sideoff" aria-label="Close side by side">${ico('x', 17)}</button>`);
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
function sidePicker() {
  const others = allBooks().filter(b => b.id !== R.b.id && b.fmt !== 'CBZ');
  const cur = R.side;
  const isOn = (k, v) => cur && cur.kind === k && (k === 'tr' ? cur.lang === v : k === 'book' ? cur.id == v : true) ? 'on' : '';
  const ov = sheet('Side by side', `<p class="sm muted" style="margin:6px 0 14px">Read “${esc(R.b.t)}” next to something else. Drag the middle bar to resize, and link the panes so they scroll together.</p>
    <h4 class="sbh4">Translation of this book</h4>
    <div class="sbopts">${Object.entries(TRANS).map(([k, t]) => `<button class="sbopt ${isOn('tr', k)}" data-side2="tr:${k}"><span class="lang">${k.toUpperCase()}</span><span><b>${t.n}</b><small>In your library · lines up paragraph by paragraph</small></span></button>`).join('')}<button class="sbopt" data-act="findtr"><span class="lang">${ico('search', 18)}</span><span><b>Find another language</b><small>Search your library and OPDS catalogs</small></span></button></div>
    <h4 class="sbh4">Something to keep open</h4>
    <div class="sbopts"><button class="sbopt ${isOn('notes')}" data-side2="notes"><span class="lang">${ico('hl', 18)}</span><span><b>Your notes and highlights</b><small>For this book, updates as you highlight</small></span></button><button class="sbopt ${isOn('same')}" data-side2="same"><span class="lang">${ico('book', 18)}</span><span><b>Another place in this book</b><small>Keep a map, glossary or earlier chapter open</small></span></button></div>
    <h4 class="sbh4">Another book</h4>
    <input type="search" placeholder="Search your library" data-sbq aria-label="Search books for the second pane" style="margin-bottom:10px">
    <div class="sbgrid">${others.map(b => `<button class="sbbook ${isOn('book', b.id)}" data-side2="book:${b.id}" data-sbt="${esc((b.t + ' ' + b.a).toLowerCase())}">${cover(b)}<b>${esc(b.t)}</b><small>${esc(b.a)}</small></button>`).join('')}</div>`);
  ov.classList.add('sbpick');
  ov.querySelector('[data-sbq]').oninput = e => { const q = e.target.value.toLowerCase(); $$('.sbbook', ov).forEach(x => x.hidden = !x.dataset.sbt.includes(q)); };
  ov.querySelector('.body').addEventListener('click', e => {
    const b = e.target.closest('[data-side2]'); if (!b) return;
    const [kind, v] = b.dataset.side2.split(':');
    R.side = Object.assign({link: true, split: 50, swap: false}, R.side || {}, {kind, lang: kind === 'tr' ? v : null, id: kind === 'book' ? +v : null});
    R.side.link = kind === 'tr';
    closeOv(ov); R.panel = false; buildReader();
    toast(kind === 'tr' ? TRANS[v].n + ' translation on the right' : kind === 'book' ? '“' + byId(v).t + '” on the right' : SIDE_KINDS[kind] + ' on the right');
  });
}
