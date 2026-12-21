/* ---------- state ---------- */
const D = {
  lib: {layout:'shelf', sort:'title', dir:1, group:'category', f:{fmt:[], status:[], rating:0, len:[], moods:[], drm:false, audio:false}, sv:'all', q:'', gs:138},
  prefs: {anim:{lift:true, open:true, turn:'curl', speed:'normal', hover:true}, followMotion:true, perf:false, eink:false, appTheme:'library', hc:false, myThemes:[], libOpen:{layout:'last', sv:'all', sort:'last', group:'last'}, forceR:false,
    col:{tint:null, acc:null, acc2:null, strength:null, bg:'glow', side:'match', pureBlack:false, wall:null, wood:'theme', foil:'book', hl:{y:'#ffd400', g:'#50c878', b:'#5aa0ff', p:'#ff6eaa'}, page:'#fbf3e4', pageInk:'#2b2420'},
    textSize:100, pdfView:'orig', density:'comfortable', spine:'cloth', start:'home', sync:'webdav', autoCheck:'daily', channel:'stable', autoDl:false, lockOn:false, lockKind:'pin',
    kids:false, voice:'', ttsSpeed:1, sound:true, metaSrc:'openlibrary', askReplace:true, dupes:true, autoImport:true, notifyShare:true, lang:'English'},
  r: {layout:'auto', font:'Literata', fs:19, lh:1.6, mx:6, theme:'paper', align:'justify', ps:0, ls:0, ti:1.4, tap:'sides', vol:true, bionic:false, guide:false, mw:720, bold:false, focus:'none', cdir:'rtl', cmode:'page', tz:'m', swipe:true, arrows:'pen'},
  goal: {type:'minutes', amount:30, days:[0,1,2,3,4,5,6], yearly:24},
  rem: {on:true, mode:'fixed', times:['21:30'], from:'09:00', to:'21:00', count:2, quietFrom:'23:00', quietTo:'07:00', streak:true, style:'gentle', days:[0,1,2,3,4,5,6]},
};
const clone = o => JSON.parse(JSON.stringify(o));
const CATEGORIES = ['Fiction', 'Fantasy', 'Science fiction', 'Mystery', 'Thriller', 'Horror', 'Romance', 'Historical fiction', 'Literary fiction', 'Young adult', 'Kids', 'Comics', 'Poetry', 'Drama', 'Classics', 'Nonfiction', 'Biography', 'History', 'Science', 'Philosophy', 'Religion', 'Self-help', 'Business', 'Psychology', 'Politics', 'Travel', 'Cooking', 'Art', 'Music', 'Health', 'Reference', 'Textbook', 'Uncategorized'];
// A real dropdown (no typing): the standard categories plus any already used in the library.
function categorySelect(attrs, cur) {
  const all = [...new Set([...CATEGORIES, ...allBooks().map(x => x.genre).filter(Boolean), cur || 'Uncategorized'])].sort((a, b) => a === 'Uncategorized' ? 1 : b === 'Uncategorized' ? -1 : a.localeCompare(b));
  return `<select ${attrs}>${all.map(g => `<option value="${esc(g)}" ${g === (cur || 'Uncategorized') ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>`;
}
const S = {
  plat: detectPlat(), theme: store.get('theme', 'system'),
  view: 'home', param: null,
  lib: Object.assign(clone(D.lib), store.get('lib', {})),
  prefs: Object.assign(clone(D.prefs), store.get('prefs', {})),
  r: Object.assign(clone(D.r), (r => { if (r && r.ps === .9 && !store.get('psFix', false)) { r.ps = 0; store.set('psFix', true); } return r || {}; })(store.get('r', {}))),
  goal: Object.assign(clone(D.goal), store.get('goal', {})),
  rem: Object.assign(clone(D.rem), store.get('rem', {})),
  hl: [], bms: [],
  designs: store.get('designs', [
    {id:'d1', name:'Saltglass', preset:'stripes', c1:'#1c3a5e', c2:'#f3d27a', text:'Keep going', font:'Playfair Display', hole:true, qr:false, size:'2x6', tassel:'#f3d27a'},
    {id:'d2', name:'Night sky', preset:'stars', c1:'#14141c', c2:'#9ef0ff', text:'Ad astra', font:'Cinzel', hole:true, qr:true, size:'2x6', tassel:'#9ef0ff'},
    {id:'d3', name:'Bakery', preset:'waves', c1:'#c98a3a', c2:'#fff3e0', text:'Rise', font:'Bebas Neue', hole:false, qr:false, size:'15x6', tassel:'#3b2410'},
  ]),
  defDesign: store.get('defDesign', 'd1'),
  draft: null, imported: [], ink: {}, rDef: null, ocr: {}, shelves: [], sync: {on: false},
  bookR: {},
};
// 'empty' until the first book is added (the views show a welcome then).
Object.defineProperty(S, 'demo', {get: () => books.length ? 'normal' : 'empty', set() {}});
const mk = () => {};
// While a book is open, reading settings are saved for that book only (only what differs from the defaults).
const save = (...keys) => keys.forEach(k => {
  if (k === 'r' && S.rDef && R.el && R.b) { const d = {}; Object.keys(S.r).forEach(x => { if (JSON.stringify(S.r[x]) !== JSON.stringify(S.rDef[x])) d[x] = S.r[x]; }); if (Object.keys(d).length) S.bookR[R.b.id] = d; else delete S.bookR[R.b.id]; return persistBookR(); }
  if (k === 'rd') { store.set('r', S.rDef || S.r); return; }
  if (k === 'hl' || k === 'bms') return persistList(k === 'hl' ? 'hl' : 'bm', S[k]);
  if (k === 'ink') return persistInk();
  if (k === 'bookR2' || k === 'bookR') return persistBookR();
  store.set(k, S[k]);
});
// Highlights, bookmarks, drawings and per-book settings live in the core (they sync).
const saved = {hl: new Map(), bm: new Map(), ink: new Map(), rset: new Map()};
function persistList(kind, arr) {
  const seen = new Set();
  arr.forEach(x => { if (!x.id) x.id = uid(); seen.add(x.id); const j = JSON.stringify(x); if (saved[kind].get(x.id) !== j) { const {id, ...patch} = x; API.call('put', {kind, id, patch}); saved[kind].set(x.id, j); } });
  [...saved[kind].keys()].forEach(id => { if (!seen.has(id)) { API.call('delete', {kind, id}); saved[kind].delete(id); } });
}
const inkId = k => 'i' + k.replace(/[^\w]/g, '_');
function persistInk() {
  Object.entries(S.ink).forEach(([k, strokes]) => { const j = JSON.stringify(strokes); if (saved.ink.get(k) !== j) { const book = k.split(':')[0]; if (strokes.length) API.call('put', {kind: 'ink', id: inkId(k), patch: {book, key: k, strokes}}); else if (saved.ink.has(k)) API.call('delete', {kind: 'ink', id: inkId(k)}); saved.ink.set(k, j); } });
}
function persistBookR() {
  books.forEach(b => { const v = S.bookR[b.id] || null, j = JSON.stringify(v); if ((saved.rset.get(b.id) ?? 'null') !== j) { API.call('put', {kind: 'book', id: b.id, patch: {rset: v}}); saved.rset.set(b.id, j); b.rset = v; } });
}
// Read everything from the core (at start, and after sync brings changes).
function loadData() {
  loadBooks();
  S.hl = API.call('list', {kind: 'hl'}); saved.hl = new Map(S.hl.map(x => [x.id, JSON.stringify(x)]));
  S.bms = API.call('list', {kind: 'bm'}); saved.bm = new Map(S.bms.map(x => [x.id, JSON.stringify(x)]));
  S.ink = {}; saved.ink = new Map();
  API.call('list', {kind: 'ink'}).forEach(e => { S.ink[e.key] = e.strokes || []; saved.ink.set(e.key, JSON.stringify(e.strokes || [])); });
  S.bookR = {}; saved.rset = new Map();
  books.forEach(b => { if (b.rset) S.bookR[b.id] = b.rset; saved.rset.set(b.id, JSON.stringify(b.rset || null)); });
  // Earlier versions kept per-book settings and the text/original view only in the browser's storage: move them into each book.
  const oldR = store.get('bookR2', null), oldV = store.get('bview', null);
  if (oldR || oldV) {
    books.forEach(b => {
      if (oldR && oldR[b.id] && !S.bookR[b.id]) S.bookR[b.id] = oldR[b.id];
      if (oldV && oldV[b.id] && !b.view) { b.view = oldV[b.id]; API.call('put', {kind: 'book', id: b.id, patch: {view: b.view}}); }
    });
    persistBookR(); try { localStorage.removeItem(KEY + 'bookR2'); localStorage.removeItem(KEY + 'bview'); } catch {}
  }
  S.shelves = API.call('list', {kind: 'shelf'}).sort((a, b) => (a.order || 0) - (b.order || 0) || String(a.name).localeCompare(b.name));
}
function detectPlat() {
  const w = Math.min(innerWidth, screen.width || innerWidth), touch = matchMedia('(pointer: coarse)').matches;
  if (touch && w <= 760) return 'phone';
  if (touch && w <= 1366) return 'tablet';
  return API.kind === 'web' ? 'web' : 'desktop';
}
// S.rd is always the defaults for every book, even while a book with its own settings is open.
Object.defineProperty(S, 'rd', {get: () => S.rDef || S.r});
const RLABEL = {layout: {auto: 'Auto', single: 'One page', spread: 'Two pages', scroll: 'Scroll'}, focus: {none: 'Normal', guide: 'Line guide', bionic: 'Bionic', rsvp: 'One word at a time', tele: 'One sentence at a time'}};
// Every setting a book changes, as short labels (used for the pills on the per-book settings page).
function rParts(o) {
  const CM = {page: 'Whole page', width: 'Fit width', panel: 'Panel by panel'}, CD = {rtl: 'Right to left', ltr: 'Left to right', webtoon: 'Vertical scroll'};
  return Object.entries(o).map(([k, v]) => k === 'layout' ? RLABEL.layout[v] : k === 'focus' ? RLABEL.focus[v] : k === 'theme' ? (RTHEMES.find(t => t[0] === v) || [, , , v])[3] + ' page' : k === 'fs' ? v + 'px text' : k === 'font' ? v : k === 'cdir' ? CD[v] : k === 'cmode' ? CM[v] : k === 'lh' ? 'Line height ' + v : k === 'mx' ? 'Margins ' + v + '%' : k === 'align' ? (v === 'justify' ? 'Justified' : 'Left aligned') : k === 'oinv' ? (v ? 'Night pages' : '') : k === 'ttsSpeed' ? 'Reads aloud at ' + v + '×' : k === 'ttsPitch' ? 'Voice pitch ' + ((v >= 1 ? '+' : '') + Math.round((v - 1) * 100)) + '%' : k === 'ttsVol' ? 'Voice volume ' + Math.round(v * 100) + '%' : k === 'ttsGap' ? v + ' s between sentences' : k === 'ttsParaGap' ? v + ' s more at paragraphs' : k === 'ttsBass' ? 'Voice warmth ' + v + ' dB' : k === 'ttsTreble' ? 'Voice clarity ' + v + ' dB' : k === 'ttsExpr' ? 'Voice expression ' + Math.round(v * 100) + '%' : k === 'ttsVar' ? 'Voice rhythm ' + Math.round(v * 100) + '%' : k === 'voice' ? (v ? 'Voice: ' + voiceName(v) : '') : k + ': ' + v).filter(Boolean);
}
function rSummary(o) { const parts = []; if (o.layout) parts.push(RLABEL.layout[o.layout]); if (o.focus && o.focus !== 'none') parts.push(RLABEL.focus[o.focus]); if (o.theme) parts.push((RTHEMES.find(t => t[0] === o.theme) || [, , , o.theme])[3] + ' page'); if (o.fs) parts.push(o.fs + 'px text'); if (o.font) parts.push(o.font); if (o.cdir) parts.push(o.cdir === 'rtl' ? 'Right to left' : o.cdir === 'ltr' ? 'Left to right' : 'Vertical scroll'); const n = Object.keys(o).length - parts.length; if (n > 0) parts.push(n + ' more'); return parts.join(' · '); }
const design = id => S.designs.find(d => d.id === id) || S.designs[0];
const animOn = k => !S.prefs.perf && !S.prefs.eink && !(S.prefs.followMotion && sysReduced) && (k ? S.prefs.anim[k] : true);
const turnSpeed = () => ({fast:.2, normal:.34, slow:.55}[S.prefs.anim.speed] || .34);
/* ---------- layout: from the space the window has, never from the device ----------
   The one place the layout sizes are named (CSS px, about the same as Android dp). #app gets
   data-w (narrow | medium | wide | vwide), data-h (tall | short | vshort) and data-nav (tabs | rail |
   side), and every screen's CSS and code switch on those, live, as the window changes. */
const LAYOUT = {
  narrow: 600,     // under this it's a phone layout: one pane, bottom navigation, bottom sheets
  tall: 1.45,      // ...or narrower than `medium` and at least this much taller than wide (about 9:16)
  medium: 840,     // side rail, list and detail side by side where they fit
  wide: 1280,      // full sidebar, two or three panes
  vwide: 1800,     // more columns, content kept to a readable width
  short: 560,      // wider than tall and under this height: navigation to the side, slim headers
  vshort: 420,     // under this: secondary panels and decorations hide first
};
function shapeOf(w, h) {
  const width = w < LAYOUT.narrow || (w < LAYOUT.medium && h >= w * LAYOUT.tall) ? 'narrow' : w < LAYOUT.wide ? 'medium' : w < LAYOUT.vwide ? 'wide' : 'vwide';
  const height = h < LAYOUT.vshort ? 'vshort' : h < LAYOUT.short && w > h ? 'short' : 'tall';
  const nav = width === 'narrow' ? 'tabs' : width === 'medium' || height !== 'tall' ? 'rail' : 'side';
  return {width, height, nav};
}
let SHAPE = {width: '', height: '', nav: ''};
function applyShape(first) {
  const el = app(); if (!el) return;
  const s = shapeOf(el.clientWidth || innerWidth, el.clientHeight || innerHeight);
  if (s.width === SHAPE.width && s.height === SHAPE.height && s.nav === SHAPE.nav) return;
  const widthChanged = s.width !== SHAPE.width && !first; SHAPE = s;
  const set = () => { el.dataset.w = s.width; el.dataset.h = s.height; el.dataset.nav = s.nav; if (s.nav !== 'rail') delete el.dataset.railopen; if (widthChanged) keepWhileRedrawing(() => render(true)); };
  set();
  // a gentle settle into the new layout (none with Reduce motion or performance mode)
  if (!first && animOn()) { el.classList.remove('reshape'); void el.offsetWidth; el.classList.add('reshape'); }
}
// Redraw for a new layout without losing what's open: the scroll position, and anything being typed.
function keepWhileRedrawing(fn) {
  const m = $('#main'), st = m ? m.scrollTop : 0, a = document.activeElement;
  const key = a && a.matches && a.matches('input,textarea') ? (a.id ? '#' + a.id : [...a.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${CSS.escape(x.value)}"]`).join('')) : '';
  const val = key ? a.value : null, sel = key ? [a.selectionStart, a.selectionEnd] : null;
  fn();
  const m2 = $('#main'); if (m2) m2.scrollTop = st;
  if (key) { const b = document.querySelector(key); if (b) { b.value = val; b.focus({preventScroll: true}); try { b.setSelectionRange(...sel); } catch {} } }
}
function watchShape() {
  const el = app(); if (!el || el._shapeWatch) return; el._shapeWatch = true;
  new ResizeObserver(() => applyShape()).observe(el); applyShape(true);
  // the on-screen keyboard: keep sheets and fields above it
  if (window.visualViewport) { const kb = () => { const k = Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop); el.style.setProperty('--kb', k + 'px'); }; visualViewport.addEventListener('resize', kb); visualViewport.addEventListener('scroll', kb); kb(); }
}
// a finger rather than a mouse (only for wording like "tap" or "click"; never for the layout)
const coarse = () => matchMedia('(pointer: coarse)').matches;
const phone = () => (SHAPE.width || shapeOf(app().clientWidth, app().clientHeight).width) === 'narrow';

/* ---------- toasts, overlays, menus ---------- */
// Pop-up messages: small, at most two on screen, and a repeat of the same message counts up (×2, ×3)
// instead of stacking. Tap one to dismiss it. Settings › Notifications can keep only the important
// ones (errors and messages with an action like Undo) or turn them off (errors still show).
const TOAST_IMPORTANT = /couldn|can't|cannot|failed|error|not |no |isn't|wasn't|missing|damaged|stopped|blocked|denied|offline|too |needs? |first|give |type |use the/i;
function toast(msg, label, fn) {
  const lvl = (S.prefs && S.prefs.toasts) || 'all', important = !!label || TOAST_IMPORTANT.test(msg);
  if ((lvl === 'important' || lvl === 'off') && !important) return;
  if (lvl === 'off' && label) return;
  const box = $('#toasts'); if (!box) return;
  const same = [...box.children].find(t => t._msg === msg && t._label === (label || ''));
  if (same) { same._n++; same.querySelector('.tn').textContent = '×' + same._n; same.classList.remove('bump'); void same.offsetWidth; same.classList.add('bump'); clearTimeout(same._h); same._h = setTimeout(() => same.remove(), label ? 5000 : 2600); if (fn) same._fn = fn; return; }
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t._msg = msg; t._label = label || ''; t._n = 1; t._fn = fn;
  t.innerHTML = `<span class="tm">${esc(msg)}</span><b class="tn"></b>${label ? `<button>${esc(label)}</button>` : ''}`;
  if (label) t.querySelector('button').onclick = e => { e.stopPropagation(); t._fn && t._fn(); t.remove(); };
  t.onclick = () => t.remove();
  box.appendChild(t); while (box.children.length > 2) box.firstElementChild.remove();
  t._h = setTimeout(() => t.remove(), label ? 5000 : 2600);
}
function layer() { return $('#layer'); }
function sheet(title, body, o = {}) {
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="scrim"></div><div class="sheet ${o.center ? 'center' : ''} ${o.page ? 'page' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header>${o.back || o.page ? `<button class="ib" ${o.page ? 'data-sclose2' : 'data-sback'} aria-label="Back">${ico('chevl')}</button>` : ''}<h2>${esc(title)}</h2>${o.head || ''}<button class="ib" data-sclose aria-label="Close">${ico('x')}</button></header>
    <div class="body">${body}</div>${o.foot ? `<div class="foot">${o.foot}</div>` : ''}</div>`;
  layer().appendChild(ov);
  ov._prev = document.activeElement; ov._onClose = o.onClose;
  ov.querySelector('.scrim').onclick = () => closeOv(ov);
  ov.querySelector('[data-sclose]').onclick = () => closeOv(ov);
  const bk = ov.querySelector('[data-sclose2]'); if (bk) bk.onclick = () => closeOv(ov);
  if (o.back) ov.querySelector('[data-sback]').onclick = () => { closeOv(ov); o.back(); };
  setTimeout(() => { if (matchMedia('(pointer: coarse)').matches) return; const f = ov.querySelector('[autofocus]') || ov.querySelector('.body button, .body input, .body select'); f && f.focus({preventScroll: true}); }, 40);
  return ov;
}
function closeOv(ov) {
  ov = ov || $$('#layer > .ov').pop(); if (!ov) return false;
  ov.remove(); ov._onClose && ov._onClose(); ov._prev && ov._prev.isConnected && ov._prev.focus({preventScroll: true}); return true;
}
let menuEl = null;
function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
function menu(anchor, html, onPick) {
  closeMenu();
  const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu'); m.innerHTML = html;
  app().appendChild(m); menuEl = m;
  const ar = anchor.getBoundingClientRect(), pr = app().getBoundingClientRect();
  let left = ar.left - pr.left; if (left + m.offsetWidth > pr.width - 8) left = Math.max(8, ar.right - pr.left - m.offsetWidth);
  let top = ar.bottom - pr.top + 6; if (top + m.offsetHeight > pr.height - 8) top = Math.max(8, ar.top - pr.top - m.offsetHeight - 6);
  m.style.left = left + 'px'; m.style.top = top + 'px';
  m.onclick = e => { const b = e.target.closest('button[data-v]'); if (!b) return; e.stopPropagation(); const keep = onPick(b.dataset.v, b); if (!keep) closeMenu(); };
  const f = m.querySelector('button'); f && f.focus({preventScroll: true});
}
const mItems = (items, cur) => items.map(it => it === '-' ? '<hr>' : typeof it === 'string' ? `<h5>${esc(it)}</h5>` : `<button data-v="${esc(it[0])}" class="${String(cur) === String(it[0]) ? 'on' : ''}" role="menuitem">${it[2] ? ico(it[2], 18) : ''}${esc(it[1])}</button>`).join('');
const seg = (name, opts, cur, wide) => `<div class="seg ${wide ? 'wide' : ''}" role="group" data-seg="${name}">${opts.map(([v, l, i]) => `<button type="button" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}" aria-pressed="${String(cur) === String(v)}">${i ? ico(i, 16) : ''}${l}</button>`).join('')}</div>`;
const sw = (key, on, label, sub = '', dis = false) => `<label class="row"><span class="grow">${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" class="sw" data-sw="${key}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}></label>`;
function getPath(path) { return path.split('.').reduce((o, k) => o && o[k], S); }
function setPath(path, v) { const ks = path.split('.'); const last = ks.pop(); const o = ks.reduce((o, k) => o[k], S); o[last] = v; save(ks[0]); }

/* ---------- covers and spines ---------- */
function cover(b, extra = '') {
  const [c1, c2, c3] = b.c;
  if (b.img) return `<div class="cv img ${b.fmt === 'CBZ' ? 'comic' : ''} ${extra}" style="background:${c1}"><img src="${esc(b.img)}" alt="" loading="lazy" decoding="async"></div>`;
  return `<div class="cv ${b.fmt === 'CBZ' ? 'comic' : ''} ${extra}" style="background:linear-gradient(160deg,${c1},${c2});color:${c3}"><span class="orn" style="background:${c3}"></span><span class="orn2" style="background:${c3}"></span><div class="ct">${esc(b.t)}</div><div class="ca">${esc(b.a.toUpperCase())}</div></div>`;
}
function spineDims(b) { return {w: Math.round(24 + Math.min(1, (b.pages - 100) / 760) * 38), h: Math.round(176 + (hashStr(b.id) % 1000) / 1000 * 34)}; }
function spine(b) {
  const [c1, c2, c3] = b.c; const {w, h} = spineDims(b);
  const mid = b.prog > 0 && b.prog < 1; const d = design(S.defDesign);
  const style = S.prefs.spine;
  const bg = style === 'flat' ? c1 : style === 'leather' ? `linear-gradient(90deg,${c1},${c2} 50%,${c1})` : `linear-gradient(90deg,${c1},${c2} 50%,${c1})`;
  const avail = h * .64 - (w > 34 ? 40 : 0), fs = Math.max(8.5, Math.min(15, w * .44, avail / (b.t.length * (b.sf === 'Bebas Neue' || b.sf === 'Oswald' ? .46 : .58))));
  const sur = b.a.split(' ').pop();
  const label = `${b.t} by ${b.a}. ${b.pages} pages${mid ? ', ' + Math.round(b.prog * 100) + '% read' : b.prog === 1 ? ', finished' : ''}`;
  return `<button class="spine ${b.isNew ? 'isnew' : ''}" data-book="${b.id}" style="width:${w}px;height:${h}px;--sp:${bg};--st:${c3};--fo:${c3};--sf:'${b.sf}';--fs:${fs}px;--fw:${b.sf === 'Bebas Neue' || b.sf === 'Oswald' ? 400 : 700}" aria-label="${esc(label)}" title="${esc(b.t)}">
    <span class="foil"></span><span class="st">${esc(b.t)}</span>${w > 34 ? `<span class="sa">${esc(sur)}</span>` : ''}<span class="mark"></span>
    ${mid ? `<span class="rib" style="--b1:${d.c1};--b2:${d.c2}"></span>` : ''}</button>`;
}

/* ---------- shell ---------- */
const NAV = [['home','Home','home'],['library','Library','lib'],['bookmarks','Bookmarks','bm'],['stats','Goals & stats','stats'],['prefs','Settings','gear']];
function shellHTML() {
  return `<div class="shell"><aside class="side" aria-label="Main">
      <button class="ib railbtn" data-act="railmenu" aria-label="Menu" title="Menu">${ico('list', 22)}</button>
      <div class="brand">${logo()}<span>FluidLibrary</span></div>
      <nav class="nav" id="nav"></nav>
      <div class="sidefoot" id="syncfoot"></div>
    </aside>
    <header class="top" id="top"></header>
    <main id="main" tabindex="-1"></main>
    <nav class="tabs" id="tabs" aria-label="Main"></nav>
    </div><div id="layer"></div><div id="toasts" aria-live="polite"></div>`;
}
function syncFoot() {
  const y = S.sync;
  const m = !y.on ? ['', 'On this device · encrypted'] : y.error ? ['err', 'Sync paused · tap to fix'] : !navigator.onLine ? ['warn', `Offline${y.pending ? ` · ${y.pending} changes waiting` : ''}`] : ['', y.last ? `Synced ${ago(y.last)} · encrypted` : 'Syncing…'];
  return `<span class="dot ${m[0]}"></span><a href="#prefs-sync" style="color:inherit;text-decoration:none">${m[1]}</a>`;
}
function ago(ms) { const s = (Date.now() - ms) / 1000; return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' days ago'; }
function navHTML() {
  const reading = allBooks().filter(b => b.status === 'reading').length, wish = allBooks().filter(b => b.status === 'wish').length;
  const lnk = ([v, l, i], n) => `<a href="#${v}" title="${l}" class="${S.view === v || (v === 'library' && ['book','series','authors'].includes(S.view)) ? 'on' : ''}" ${S.view === v ? 'aria-current="page"' : ''}>${ico(i)}${l}${n != null ? `<span class="n">${n}</span>` : ''}</a>`;
  const sv = k => S.view === 'library' && S.lib.sv === k ? 'on' : '';
  return lnk(NAV[0]) + lnk(NAV[1], allBooks().length) + `<a href="#series" class="${S.view === 'series' ? 'on' : ''}" style="padding-left:42px;font-size:14px">Series</a><a href="#authors" class="${S.view === 'authors' ? 'on' : ''}" style="padding-left:42px;font-size:14px">Authors</a>` +
    lnk(NAV[2], S.bms.length) + lnk(NAV[3]) + `<h4>Shelves</h4>` +
    [['reading','Currently reading',reading],['wish','Wishlist',wish],['fav','Favorites']].map(([k, l, n]) => `<a data-sv="${k}" class="${sv(k)}">${ico(k === 'wish' || k === 'fav' ? 'star' : 'bm', 18)}${l}${n ? `<span class="n">${n}</span>` : ''}</a>`).join('') +
    S.shelves.map(x => `<a data-sv="s:${esc(x.id)}" class="${sv('s:' + x.id)}">${ico('bm', 18)}${esc(x.name)}<span class="n">${allBooks().filter(b => b.shelves.includes(x.id)).length || ''}</span></a>`).join('') +
    `<a data-act="newshelf" class="muted">${ico('plus', 18)}New shelf</a>` + lnk(NAV[4]);
}
function tabsHTML() {
  return [['home','Home','home'],['library','Library','lib'],['bookmarks','Bookmarks','bm'],['stats','Goals','stats'],['prefs','Settings','gear']].map(([v, l, i]) =>
    `<a href="#${v}" class="${S.view === v || (v === 'library' && ['book','series','authors'].includes(S.view)) ? 'on' : ''}">${ico(i, 22)}${l}</a>`).join('');
}
function topHTML(v) {
  return `${v.back ? `<button class="ib" data-go="${v.back}" aria-label="Back">${ico('chevl')}</button>` : ''}<h1 class="${v.tclass || ''}">${esc(v.title)}</h1><span class="grow"></span>
    ${v.search !== false ? `<label class="search">${ico('search', 18)}<input id="gq" type="search" placeholder="Search books, authors, notes" value="${esc(S.lib.q)}" aria-label="Search everything"><kbd>Ctrl K</kbd></label>` : ''}
    ${v.actions || ''}${v.search !== false ? `<button class="ib show-sm" data-act="palette" aria-label="Search">${ico('search')}</button>` : ''}`;
}
let views = {};
function render(keepScroll) {
  const m = $('#main'); const st = keepScroll ? m.scrollTop : 0;
  const v = (views[S.view] || views.home)(S.param);
  $('#nav').innerHTML = navHTML(); $('#tabs').innerHTML = tabsHTML(); $('#syncfoot').innerHTML = syncFoot();
  $('#top').innerHTML = topHTML(v);
  m.innerHTML = v.body; m.scrollTop = st;
  v.after && v.after();
}
function route() {
  const h = location.hash.slice(1) || S.prefs.start;
  const [v, ...rest] = h.split('-'); const param = rest.join('-') || null;
  S.view = views[v] ? v : 'home'; S.param = param; closeMenu();
  while ($('#layer > .ov')) closeOv();
  if (R.el) closeReader(true);
  render(); $('#main').focus({preventScroll: true});
}
function go(h) { if (location.hash === '#' + h) route(); else location.hash = h; }

const WOODS = {oak:['#a87a50','#7d5533'], walnut:['#5b3a24','#3a2416'], maple:['#d9b07a','#b88a52'], cherry:['#9b4a2c','#6e2f1a'], white:['#e9e6e1','#c9c4bc'], black:['#2a2a2c','#141416']};
const FOILS = {book:null, gold:'#e2c071', silver:'#d9dde3', copper:'#d58a5a', black:'#151515'};
function lum(hex) { const n = parseInt(hex.slice(1), 16), f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255); }
const inkOn = hex => lum(hex) > .42 ? '#111' : '#fff';
const mix = (c, p, base) => `color-mix(in oklab,${c} ${Math.max(0, Math.min(70, p)).toFixed(1)}%,${base})`;
function allThemes() { return THEMES.concat(S.prefs.myThemes || []); }
function curTheme() { return allThemes().find(x => x.id === S.prefs.appTheme) || THEMES[0]; }
function colors() {
  const t = curTheme(), c = S.prefs.col;
  const acc = c.acc ? [c.acc, c.acc] : [t.acc, t.accD || t.acc];
  return {t, tint: c.tint || t.tint, acc, acc2: c.acc2 || t.acc2, k: (c.strength ?? t.k ?? 100) / 100};
}
// Builds the full palette for one mode, so previews and the live app share the same maths.
function themePal(tint, k, mode, acc2, pure) {
  if (mode === 'light') return {bg: mix(tint, 9 * k, '#fff'), bg2: mix(tint, 17 * k, '#f4f4f6'), bg3: mix(tint, 26 * k, '#e8e9ed'), line: mix(tint, 30 * k, '#e3e4e8'), ink: mix(tint, 20 * Math.min(k, 1), '#111216'), ink2: mix(tint, 32 * Math.min(k, 1), '#5d616b'), g2: mix(acc2, 22 * k, '#fff'), wall: mix(tint, 20 * k, '#f3ede4')};
  const base = pure ? '#000' : '#0b0c0f';
  return {bg: mix(tint, 13 * k, base), bg2: mix(tint, 19 * k, pure ? '#0d0d0f' : '#16171b'), bg3: mix(tint, 27 * k, '#202227'), line: mix(tint, 32 * k, '#2a2c32'), ink: mix(tint, 8 * Math.min(k, 1), '#f3f3f5'), ink2: mix(tint, 26 * Math.min(k, 1), '#a2a7b1'), g2: mix(acc2, 24 * k, base), wall: mix(tint, 18 * k, '#14110e')};
}
function applyLibOpen() { const o = Object.assign({layout: 'last', sv: 'all', sort: 'last', group: 'last'}, S.prefs.libOpen); S.prefs.libOpen = o; Object.entries(o).forEach(([k, v]) => { if (v !== 'last') S.lib[k] = v; }); save('lib'); }
function applyLook() {
  const root = document.documentElement;
  S.prefs.col = Object.assign(clone(D.prefs.col), S.prefs.col || {}); S.prefs.col.hl = Object.assign(clone(D.prefs.col.hl), S.prefs.col.hl || {});
  if (S.theme === 'system') root.removeAttribute('data-theme'); else root.dataset.theme = S.theme;
  document.body.className = (animOn() ? '' : 'noanim') + (S.prefs.anim.hover ? '' : ' nohover');
  const c = S.prefs.col, {t, tint, acc, acc2, k} = colors();
  root.classList.toggle('hc', S.prefs.hc || !!t.hc);
  const L = themePal(tint, t.hc ? 0 : k, 'light', acc2), Dk = themePal(tint, t.hc ? 0 : k, 'dark', acc2, c.pureBlack || t.hc);
  const set = (n, v) => root.style.setProperty(n, v);
  ['bg', 'bg2', 'bg3', 'line', 'ink', 'ink2', 'g2'].forEach(n => set('--' + n, `light-dark(${L[n]},${Dk[n]})`));
  set('--acc', `light-dark(${acc[0]},${acc[1]})`); set('--acc-ink', `light-dark(${inkOn(acc[0])},${inkOn(acc[1])})`);
  set('--acc2', acc2); set('--tint', tint);
  set('--wall', c.wall ? c.wall : `light-dark(${L.wall},${Dk.wall})`);
  const w = WOODS[c.wood === 'theme' ? (t.wood || 'oak') : c.wood] || WOODS.oak; set('--wood', w[0]); set('--wood2', w[1]);
  if (FOILS[c.foil] || c.foil.startsWith('#')) set('--foil', FOILS[c.foil] || c.foil); else root.style.removeProperty('--foil');
  root.classList.toggle('foiled', c.foil !== 'book');
  Object.entries(c.hl).forEach(([kk, v]) => { set('--h' + kk, v); const h = typeof HLC !== 'undefined' && HLC.find(x => x[0] === kk); if (h) h[1] = v; });
  set('--cpg', c.page); set('--cpk', c.pageInk);
  root.dataset.bgs = c.bg; root.dataset.side = c.side;
  root.style.fontSize = ''; app().style.zoom = S.prefs.textSize === 100 ? '' : S.prefs.textSize / 100;
}
// tint = background color, acc/accD = accent in white and black mode, acc2 = second accent for gradients
const THEMES = [
  {id:'library', n:'Library', tint:'#c08a4a', acc:'#2f5bea', accD:'#7096ff', acc2:'#d8a64a', wood:'oak'},
  {id:'ocean', n:'Harbor', tint:'#1689c9', acc:'#0b6fa8', accD:'#4cbcf2', acc2:'#16c2a3', wood:'white'},
  {id:'forest', n:'Reading room', tint:'#2e8b5c', acc:'#1b6e4b', accD:'#4fd194', acc2:'#c9a227', wood:'walnut'},
  {id:'rose', n:'Rose', tint:'#e64d84', acc:'#c9245f', accD:'#ff70a0', acc2:'#ff9a62', wood:'cherry'},
  {id:'sunset', n:'Sunset', tint:'#f2762b', acc:'#d24e06', accD:'#ff8f45', acc2:'#e64980', wood:'cherry'},
  {id:'violet', n:'Twilight', tint:'#7b5cf2', acc:'#5d37d6', accD:'#a08bff', acc2:'#e64995', wood:'black'},
  {id:'lagoon', n:'Lagoon', tint:'#0fb8a6', acc:'#08857a', accD:'#33e0cb', acc2:'#4c6ef5', wood:'maple'},
  {id:'candy', n:'Candy', tint:'#de58d6', acc:'#b322ad', accD:'#f585ee', acc2:'#4dabf7', wood:'white'},
  {id:'citrus', n:'Citrus', tint:'#a6c41a', acc:'#4f7d00', accD:'#bce642', acc2:'#f5a300', wood:'maple'},
  {id:'ember', n:'Ember', tint:'#e23a3a', acc:'#c01f1f', accD:'#ff7070', acc2:'#f59f00', wood:'walnut'},
  {id:'aurora', n:'Aurora', tint:'#19c493', acc:'#0b9469', accD:'#3ee0b0', acc2:'#8a5cf6', wood:'black'},
  {id:'sakura', n:'Sakura', tint:'#f08fb2', acc:'#cf3c74', accD:'#ff96bd', acc2:'#9775fa', wood:'maple'},
  {id:'coffee', n:'Coffee', tint:'#94704f', acc:'#784b27', accD:'#d9a877', acc2:'#e0ad55', wood:'walnut'},
  {id:'midnight', n:'Midnight', tint:'#3655d9', acc:'#2c45c2', accD:'#7c96ff', acc2:'#1fb6cf', wood:'black'},
  {id:'mono', n:'Paper', tint:'#8a8070', acc:'#5c5346', accD:'#d3c6ad', acc2:'#a08a6a', wood:'oak', k:70},
  {id:'ink', n:'Ink', tint:'#64666e', acc:'#14161c', accD:'#eceef2', acc2:'#8a8f99', wood:'black', k:40},
  {id:'hcblue', n:'High contrast', tint:'#888', acc:'#0039d6', accD:'#86a8ff', acc2:'#0039d6', wood:'black', hc:true},
];

// Every slider with a data-def gets a reset button, shown once it's moved off its default. Resetting
// sets the value and fires the slider's own input and change events, so it saves like a drag would.
function rsdefSync(i) { const b = i._rsdef; if (b) b.classList.toggle('off', Math.abs(+i.value - +i.dataset.def) < 1e-9); }
function rsdefAdd(root) {
  (root.querySelectorAll ? root : document).querySelectorAll('input[type=range][data-def]').forEach(i => {
    if (i._rsdef || i.dataset.def === '' || i.dataset.def === 'undefined') return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'rsdef ib'; b.innerHTML = ico('undo', 15);
    const name = i.getAttribute('aria-label') || (i.closest('label') && (i.closest('label').querySelector('span') || {}).firstChild && i.closest('label').querySelector('span').firstChild.textContent) || 'this';
    b.setAttribute('aria-label', 'Reset ' + String(name).trim().toLowerCase() + ' to default'); b.title = 'Reset to default';
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); i.value = i.dataset.def; i.dispatchEvent(new Event('input', {bubbles: true})); i.dispatchEvent(new Event('change', {bubbles: true})); rsdefSync(i); });
    const out = i.nextElementSibling && i.nextElementSibling.tagName === 'OUTPUT' ? i.nextElementSibling : null;
    if (out) { const w = document.createElement('span'); w.className = 'rsout'; out.replaceWith(w); w.append(b, out); } else i.after(b);
    i._rsdef = b; rsdefSync(i);
  });
}
document.addEventListener('input', e => { if (e.target._rsdef) rsdefSync(e.target); }, true);
new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches('input[type=range][data-def]') || n.querySelector('input[type=range][data-def]'))) rsdefAdd(n); }).observe(document.documentElement, {childList: true, subtree: true});

// Update `el` to match new HTML by changing only what differs, so a redraw doesn't flash, jump or
// lose focus (used by pages that redraw on every change, like Voices).
function morphTo(el, html) {
  const t = document.createElement('div'); t.innerHTML = html; morph(el, t);
}
function morph(from, to) {
  const a = [...from.childNodes], b = [...to.childNodes];
  if (a.length !== b.length) { from.replaceChildren(...b); return; }
  a.forEach((x, i) => {
    const y = b[i];
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) return x.replaceWith(y);
    if (x.nodeType === 3 || x.nodeType === 8) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
    if (x.nodeType !== 1) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(x.tagName)) {
      for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
      for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
      if (x.tagName === 'SELECT') { if (x.innerHTML !== y.innerHTML) x.innerHTML = y.innerHTML; x.value = y.value; }
      else if (document.activeElement !== x) { if (x.type === 'checkbox' || x.type === 'radio') x.checked = y.hasAttribute('checked'); else if (x.value !== y.value) x.value = y.value; }
      return;
    }
    if (x.isEqualNode(y)) return;
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    morph(x, y);
  });
}
