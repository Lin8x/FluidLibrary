/* ---------- state ---------- */
const D = {
  lib: {layout:'shelf', sort:'title', dir:1, group:'category', f:{fmt:[], status:[], rating:0, len:[], moods:[], drm:false, audio:false}, sv:'all', q:'', gs:138},
  prefs: {anim:{lift:true, open:true, turn:'curl', speed:'normal', hover:true}, followMotion:true, perf:false, eink:false, appTheme:'library', hc:false, myThemes:[], libOpen:{layout:'last', sv:'all', sort:'last', group:'last'}, forceR:false,
    col:{tint:null, acc:null, acc2:null, strength:null, bg:'glow', side:'match', pureBlack:false, wall:null, wood:'theme', foil:'book', hl:{y:'#ffd400', g:'#50c878', b:'#5aa0ff', p:'#ff6eaa'}, page:'#fbf3e4', pageInk:'#2b2420'},
    textSize:100, density:'comfortable', spine:'cloth', start:'home', sync:'webdav', autoCheck:'daily', channel:'stable', autoDl:false, lockOn:false, lockKind:'pin',
    kids:false, voice:'Ava (natural, offline)', ttsSpeed:1, sound:true, metaSrc:'openlibrary', askReplace:true, dupes:true, autoImport:true, notifyShare:true, lang:'English'},
  r: {layout:'auto', font:'Literata', fs:19, lh:1.6, mx:6, theme:'paper', align:'justify', ps:.9, ls:0, ti:1.4, tap:'sides', vol:true, bionic:false, guide:false, mw:720, bold:false, focus:'none', cdir:'rtl', cmode:'page', tz:'m', swipe:true, arrows:'pen'},
  goal: {type:'minutes', amount:30, days:[0,1,2,3,4,5,6], yearly:24},
  rem: {on:true, mode:'fixed', times:['21:30'], from:'09:00', to:'21:00', count:2, quietFrom:'23:00', quietTo:'07:00', streak:true, style:'gentle', days:[0,1,2,3,4,5,6]},
};
const clone = o => JSON.parse(JSON.stringify(o));
const S = {
  plat: store.get('plat', 'desktop'), theme: store.get('theme', 'system'), demo: 'normal',
  view: 'home', param: null,
  lib: Object.assign(clone(D.lib), store.get('lib', {})),
  prefs: Object.assign(clone(D.prefs), store.get('prefs', {})),
  r: Object.assign(clone(D.r), store.get('r', {})),
  goal: Object.assign(clone(D.goal), store.get('goal', {})),
  rem: Object.assign(clone(D.rem), store.get('rem', {})),
  hl: store.get('hl', [
    {id:'h1', book:1, a:58, b:76, color:'y', style:'hl', note:'', at:'Dec 7'},
    {id:'h2', book:1, a:196, b:213, color:'b', style:'hl', note:'This is the whole book in one line.', at:'Dec 8'},
    {id:'h3', book:8, a:10, b:30, color:'p', style:'hl', note:'', at:'Nov 30'},
  ]),
  bms: store.get('bms', [
    {id:'b1', book:1, page:3, where:'Chapter 2 · page 3 of 14', note:'Corrin finally speaks', design:'d1', at:'Dec 8'},
    {id:'b2', book:8, page:211, where:'Part 3 · page 211', note:'', design:'d2', at:'Dec 2'},
    {id:'b3', book:14, page:61, where:'Chapter 4 · page 61', note:'Robot wakes up', design:'d1', at:'Nov 21'},
    {id:'b4', book:10, page:18, where:'Starters · page 18', note:'Try this one Friday', design:'d3', at:'Oct 30'},
  ]),
  designs: store.get('designs', [
    {id:'d1', name:'Saltglass', preset:'stripes', c1:'#1c3a5e', c2:'#f3d27a', text:'Keep going', font:'Playfair Display', hole:true, qr:false, size:'2x6', tassel:'#f3d27a'},
    {id:'d2', name:'Night sky', preset:'stars', c1:'#14141c', c2:'#9ef0ff', text:'Ad astra', font:'Cinzel', hole:true, qr:true, size:'2x6', tassel:'#9ef0ff'},
    {id:'d3', name:'Bakery', preset:'waves', c1:'#c98a3a', c2:'#fff3e0', text:'Rise', font:'Bebas Neue', hole:false, qr:false, size:'15x6', tassel:'#3b2410'},
  ]),
  defDesign: store.get('defDesign', 'd1'),
  draft: null, imported: [], ink: store.get('ink', {}), rDef: null, ocr: store.get('ocr', {}), bview: store.get('bview', {}),
  bookR: store.get('bookR2', {8: {layout:'scroll', theme:'sepia', fs:21}, 4: {focus:'bionic', layout:'single'}, 14: {cdir:'ltr', cmode:'width'}, 1: {theme:'dark', fs:20}, 3: {layout:'spread'}, 6: {focus:'guide', lh:1.8}, 10: {theme:'white', layout:'scroll'}, 12: {focus:'tele'}, 15: {cdir:'webtoon'}, 17: {fs:23, theme:'gray', font:'Atkinson Hyperlegible'}}),
};
// While a book is open, reading settings are saved for that book only (only what differs from the defaults).
const save = (...keys) => keys.forEach(k => {
  if (k === 'r' && S.rDef && R.el && R.b) { const d = {}; Object.keys(S.r).forEach(x => { if (JSON.stringify(S.r[x]) !== JSON.stringify(S.rDef[x])) d[x] = S.r[x]; }); if (Object.keys(d).length) S.bookR[R.b.id] = d; else delete S.bookR[R.b.id]; store.set('bookR2', S.bookR); return; }
  if (k === 'rd') { store.set('r', S.rDef || S.r); return; }
  store.set(k, S[k]);
});
// S.rd is always the defaults for every book, even while a book with its own settings is open.
Object.defineProperty(S, 'rd', {get: () => S.rDef || S.r});
const RLABEL = {layout: {auto: 'Auto', single: 'One page', spread: 'Two pages', scroll: 'Scroll'}, focus: {none: 'Normal', guide: 'Line guide', bionic: 'Bionic', rsvp: 'One word at a time', tele: 'One sentence at a time'}};
// Every setting a book changes, as short labels (used for the pills on the per-book settings page).
function rParts(o) {
  const CM = {page: 'Whole page', width: 'Fit width', panel: 'Panel by panel'}, CD = {rtl: 'Right to left', ltr: 'Left to right', webtoon: 'Vertical scroll'};
  return Object.entries(o).map(([k, v]) => k === 'layout' ? RLABEL.layout[v] : k === 'focus' ? RLABEL.focus[v] : k === 'theme' ? (RTHEMES.find(t => t[0] === v) || [, , , v])[3] + ' page' : k === 'fs' ? v + 'px text' : k === 'font' ? v : k === 'cdir' ? CD[v] : k === 'cmode' ? CM[v] : k === 'lh' ? 'Line height ' + v : k === 'mx' ? 'Margins ' + v + '%' : k === 'align' ? (v === 'justify' ? 'Justified' : 'Left aligned') : k === 'oinv' ? (v ? 'Night pages' : '') : k + ': ' + v).filter(Boolean);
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
  ov.innerHTML = `<div class="scrim"></div><div class="sheet ${o.center ? 'center' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <header>${o.back ? `<button class="ib" data-sback aria-label="Back">${ico('chevl')}</button>` : ''}<h2>${esc(title)}</h2>${o.head || ''}<button class="ib" data-sclose aria-label="Close">${ico('x')}</button></header>
    <div class="body">${body}</div>${o.foot ? `<div class="foot">${o.foot}</div>` : ''}</div>`;
  layer().appendChild(ov);
  ov._prev = document.activeElement; ov._onClose = o.onClose;
  ov.querySelector('.scrim').onclick = () => closeOv(ov);
  ov.querySelector('[data-sclose]').onclick = () => closeOv(ov);
  if (o.back) ov.querySelector('[data-sback]').onclick = () => { closeOv(ov); o.back(); };
  setTimeout(() => { const f = ov.querySelector('[autofocus]') || ov.querySelector('.body button, .body input, .body select'); f && f.focus({preventScroll: true}); }, 40);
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
  if (b.coverImg) return `<div class="cv photo ${extra}" style="background:#e9e3d6 url('${b.coverImg}') center/cover" aria-label="${esc(b.t)}"></div>`;
  const [c1, c2, c3] = b.c;
  return `<div class="cv ${b.fmt === 'CBZ' ? 'comic' : ''} ${extra}" style="background:linear-gradient(160deg,${c1},${c2});color:${c3}"><span class="orn" style="background:${c3}"></span><span class="orn2" style="background:${c3}"></span><div class="ct">${esc(b.t)}</div><div class="ca">${esc(b.a.toUpperCase())}</div></div>`;
}
function spineDims(b) { return {w: Math.round(24 + Math.min(1, (b.pages - 100) / 760) * 38), h: Math.round(176 + hash(b.id) * 34)}; }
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
const NAV = [['home','Home','home'],['library','Library','lib'],['bookmarks','Bookmarks','bm'],['stats','Goals & stats','stats'],['study','Study','study'],['prefs','Settings','gear']];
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
  const m = {normal:['', 'Synced 2 min ago · encrypted'], error:['err', 'Sync paused · tap to fix'], offline:['warn', 'Offline · 3 changes waiting'], loading:['', 'Importing 4 of 12…'], empty:['', 'Synced · encrypted']}[S.demo];
  return `<span class="dot ${m[0]}"></span><a href="#prefs-sync" style="color:inherit;text-decoration:none">${m[1]}</a>`;
}
function navHTML() {
  const reading = allBooks().filter(b => b.prog > 0 && b.prog < 1).length;
  const lnk = ([v, l, i], n) => `<a href="#${v}" title="${l}" class="${S.view === v || (v === 'library' && ['book','series','authors'].includes(S.view)) ? 'on' : ''}" ${S.view === v ? 'aria-current="page"' : ''}>${ico(i)}${l}${n != null ? `<span class="n">${n}</span>` : ''}</a>`;
  return lnk(NAV[0]) + lnk(NAV[1], allBooks().length) + `<a href="#series" class="${S.view === 'series' ? 'on' : ''}" style="padding-left:42px;font-size:14px">Series</a><a href="#authors" class="${S.view === 'authors' ? 'on' : ''}" style="padding-left:42px;font-size:14px">Authors</a>` +
    lnk(NAV[2], S.bms.length) + lnk(NAV[3]) + lnk(NAV[4]) + `<h4>Shelves</h4>` +
    [['reading','Currently reading',reading],['cozy','Cozy reads'],['short','Under 3 hours'],['wish','Wishlist',wishlist.length],['shared','Shared with me',1]].map(([k, l, n]) => `<a data-sv="${k}">${ico(k === 'wish' ? 'star' : k === 'shared' ? 'users' : 'bm', 18)}${l}${n != null ? `<span class="n">${n}</span>` : ''}</a>`).join('') + lnk(NAV[5]);
}
function tabsHTML() {
  return [['home','Home','home'],['library','Library','lib'],['bookmarks','Bookmarks','bm'],['stats','Goals','stats'],['prefs','Settings','gear']].map(([v, l, i]) =>
    `<a href="#${v}" class="${S.view === v || (v === 'library' && ['book','series','authors'].includes(S.view)) || (v === 'stats' && S.view === 'study') ? 'on' : ''}">${ico(i, 22)}${l}</a>`).join('');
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

/* ---------- mockup strip ---------- */
// Window shapes to check the layout with (width x height in CSS px); "Drag" is a window you resize yourself.
const SHAPES = [['fit', 'Fit'], ['390x844', 'Narrow tall'], ['760x1000', 'Medium'], ['1280x800', 'Wide'], ['2200x1000', 'Very wide'], ['900x460', 'Short wide'], ['1000x360', 'Very short'], ['drag', 'Drag']];
function applyShapeFrame() {
  const a = app(), st = $('#stage'), v = S.shape || 'fit'; document.body.dataset.shape = v;
  a.style.width = a.style.height = a.style.transform = ''; a.style.transformOrigin = '';
  if (/^\d+x\d+$/.test(v)) { const [w, h] = v.split('x').map(Number); a.style.width = w + 'px'; a.style.height = h + 'px'; const k = Math.min(1, (st.clientWidth - 32) / w, (st.clientHeight - 32) / h); if (k < 1) { a.style.transform = `scale(${k})`; } }
  if (v === 'drag') { a.style.width = Math.min(900, st.clientWidth - 40) + 'px'; a.style.height = Math.min(700, st.clientHeight - 40) + 'px'; }
}
function mk() {
  const b = (g, v, l, cur) => `<button data-mk="${g}" data-v="${v}" class="${cur === v ? 'on' : ''}">${l}</button>`;
  $('#mkPlat').innerHTML = [['desktop','Desktop (Linux, Windows)'],['web','Web app'],['tablet','Tablet'],['phone','Phone (Android)']].map(([v, l]) => b('plat', v, l, S.plat)).join('');
  $('#mkShape').innerHTML = '<span class="glbl">Window</span>' + SHAPES.map(([v, l]) => b('shape', v, l, S.shape || 'fit')).join('');
  $('#mkTheme').innerHTML = [['system','System'],['light','White'],['dark','Black']].map(([v, l]) => b('theme', v, l, S.theme)).join('') + `<select id="mkThm" aria-label="Color theme">${allThemes().map(t => `<option value="${t.id}" ${S.prefs.appTheme === t.id ? 'selected' : ''}>${esc(t.n)}</option>`).join('')}</select>`;
  $('#mkState').innerHTML = [['normal','Normal'],['empty','Empty library'],['loading','Importing'],['error','Sync error'],['offline','Offline']].map(([v, l]) => b('demo', v, l, S.demo)).join('');
}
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
  document.body.className = (S.plat === 'phone' ? 'phone' : S.plat === 'tablet' ? 'tablet' : '') + (animOn() ? '' : ' noanim') + (S.prefs.anim.hover ? '' : ' nohover');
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
