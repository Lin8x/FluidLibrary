/* ---------- state ---------- */
const D = {
  lib: {layout:'shelf', sort:'title', dir:1, group:'category', f:{fmt:[], status:[], rating:0, len:[], moods:[], drm:false, audio:false}, sv:'all', q:'', gs:138},
  prefs: {anim:{lift:true, open:true, turn:'curl', speed:'normal', hover:true}, followMotion:true, perf:false, eink:false, appTheme:'library', accent:null, hc:false,
    textSize:100, density:'comfortable', spine:'cloth', start:'home', sync:'webdav', autoCheck:'daily', channel:'stable', autoDl:false, lockOn:false, lockKind:'pin',
    kids:false, voice:'Ava (natural, offline)', ttsSpeed:1, sound:true, metaSrc:'openlibrary', askReplace:true, dupes:true, autoImport:true, notifyShare:true, lang:'English'},
  r: {layout:'auto', font:'Literata', fs:19, lh:1.6, mx:6, theme:'paper', align:'justify', ps:.9, ls:0, ti:1.4, tap:'sides', vol:true, bionic:false, guide:false, mw:720, bold:false},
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
  draft: null, imported: [], ink: {},
};
const save = (...keys) => keys.forEach(k => store.set(k, S[k]));
const design = id => S.designs.find(d => d.id === id) || S.designs[0];
const animOn = k => !S.prefs.perf && !S.prefs.eink && !(S.prefs.followMotion && sysReduced) && (k ? S.prefs.anim[k] : true);
const turnSpeed = () => ({fast:.2, normal:.34, slow:.55}[S.prefs.anim.speed] || .34);
const phone = () => app().clientWidth <= 760;

/* ---------- toasts, overlays, menus ---------- */
function toast(msg, label, fn) {
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
  t.innerHTML = `<span>${esc(msg)}</span>${label ? `<button>${esc(label)}</button>` : ''}`;
  if (label) t.querySelector('button').onclick = () => { fn && fn(); t.remove(); };
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), label ? 5000 : 2800);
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
  return `<button class="spine" data-book="${b.id}" style="width:${w}px;height:${h}px;--sp:${bg};--st:${c3};--fo:${c3};--sf:'${b.sf}';--fs:${fs}px;--fw:${b.sf === 'Bebas Neue' || b.sf === 'Oswald' ? 400 : 700}" aria-label="${esc(label)}" title="${esc(b.t)}">
    <span class="foil"></span><span class="st">${esc(b.t)}</span>${w > 34 ? `<span class="sa">${esc(sur)}</span>` : ''}<span class="mark"></span>
    ${mid ? `<span class="rib" style="--b1:${d.c1};--b2:${d.c2}"></span>` : ''}</button>`;
}

/* ---------- shell ---------- */
const NAV = [['home','Home','home'],['library','Library','lib'],['bookmarks','Bookmarks','bm'],['stats','Goals & stats','stats'],['study','Study','study'],['prefs','Settings','gear']];
function shellHTML() {
  return `<div class="shell"><aside class="side" aria-label="Main">
      <div class="brand">${logo()}FluidLibrary</div>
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
  const lnk = ([v, l, i], n) => `<a href="#${v}" class="${S.view === v || (v === 'library' && ['book','series','authors'].includes(S.view)) ? 'on' : ''}" ${S.view === v ? 'aria-current="page"' : ''}>${ico(i)}${l}${n != null ? `<span class="n">${n}</span>` : ''}</a>`;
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
function mk() {
  const b = (g, v, l, cur) => `<button data-mk="${g}" data-v="${v}" class="${cur === v ? 'on' : ''}">${l}</button>`;
  $('#mkPlat').innerHTML = [['desktop','Desktop (Linux, Windows)'],['web','Web app'],['tablet','Tablet'],['phone','Phone (Android)']].map(([v, l]) => b('plat', v, l, S.plat)).join('');
  $('#mkTheme').innerHTML = [['system','System'],['light','Light'],['dark','Dark']].map(([v, l]) => b('theme', v, l, S.theme)).join('');
  $('#mkState').innerHTML = [['normal','Normal'],['empty','Empty library'],['loading','Importing'],['error','Sync error'],['offline','Offline']].map(([v, l]) => b('demo', v, l, S.demo)).join('');
}
function applyLook() {
  const root = document.documentElement;
  if (S.theme === 'system') root.removeAttribute('data-theme'); else root.dataset.theme = S.theme;
  document.body.className = (S.plat === 'phone' ? 'phone' : S.plat === 'tablet' ? 'tablet' : '') + (animOn() ? '' : ' noanim') + (S.prefs.anim.hover ? '' : ' nohover');
  root.classList.toggle('hc', S.prefs.hc);
  const t = THEMES.find(x => x.id === S.prefs.appTheme) || THEMES[0];
  root.style.setProperty('--acc', S.prefs.accent || t.acc);
  root.style.setProperty('--wall', t.wall ? `light-dark(${t.wall[0]},${t.wall[1]})` : '');
  if (!t.wall) root.style.removeProperty('--wall');
  root.style.fontSize = ''; app().style.zoom = S.prefs.textSize === 100 ? '' : S.prefs.textSize / 100;
}
const THEMES = [
  {id:'library', n:'Library', acc:'#2f5bea', wall:null, sw:['#2f5bea','#efe9e1','#a87a50']},
  {id:'ink', n:'Ink', acc:'#111827', wall:['#ececec','#121212'], sw:['#111827','#ececec','#555']},
  {id:'forest', n:'Reading room', acc:'#1f7a55', wall:['#e7eee6','#101612'], sw:['#1f7a55','#e7eee6','#6d4d2f']},
  {id:'rose', n:'Rose', acc:'#d6336c', wall:['#f6e9ec','#170f12'], sw:['#d6336c','#f6e9ec','#8a5a63']},
  {id:'sunset', n:'Sunset', acc:'#e8590c', wall:['#f7ebe1','#17110d'], sw:['#e8590c','#f7ebe1','#9a5b32']},
  {id:'ocean', n:'Harbor', acc:'#0c7bb3', wall:['#e4eef3','#0d1418'], sw:['#0c7bb3','#e4eef3','#4f6b7a']},
  {id:'violet', n:'Twilight', acc:'#6741d9', wall:['#ece8f6','#110f18'], sw:['#6741d9','#ece8f6','#5e4e86']},
  {id:'mono', n:'Paper', acc:'#5c5346', wall:['#f3efe6','#14120f'], sw:['#5c5346','#f3efe6','#b8a98f']},
  {id:'hcblue', n:'High contrast', acc:'#0039d6', wall:['#ffffff','#000000'], sw:['#0039d6','#ffffff','#000']},
];
