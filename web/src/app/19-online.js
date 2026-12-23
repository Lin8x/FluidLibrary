/* ---------- find books online for free ---------- */
// Add books › Find online for free searches free, legal book sites and the reader's own sources
// (OPDS catalogs, websites with book or PDF files on their pages, search addresses), then downloads
// the file and goes through the usual Check the details step. Home shows free picks from the sources
// the reader allows in recommendations. Each source has its own Search and Recommend switch.
// Fetching and reading catalogs is in src/lib/online.ts and the core (online_feed, online_page).

const OLN = API.online;
const OL_OPENS = ['EPUB', 'PDF', 'CBZ', 'FB2', 'DOCX', 'DOC', 'TXT'];
const OL_KIND = {opds: 'OPDS catalog', site: 'Website', search: 'Search address', ia: 'Search'};
S.prefs.online = Object.assign({on: {}, mine: [], home: true, fmt: 'epub', hidden: []}, S.prefs.online || {});
for (const [k, v] of Object.entries(OLN.DEFAULT_ON)) if (!S.prefs.online.on[k]) S.prefs.online.on[k] = Object.assign({}, v);
const olAll = () => OLN.BUILTIN.concat(S.prefs.online.mine);
const olSrc = id => olAll().find(s => s.id === id);
const olOn = (id, k) => !!(S.prefs.online.on[id] || {})[k];
const olSearchOn = () => olAll().filter(s => olOn(s.id, 'search'));
const olRecOn = () => olAll().filter(s => olOn(s.id, 'rec'));
const olPw = id => { try { return (API.call('settings') || {})['olpw:' + id] || ''; } catch { return ''; } };
const olSetPw = (id, v) => { try { API.call('put', {kind: 'setting', id: 'olpw:' + id, patch: {value: v || null}}); } catch {} };
const olAuth = s => s && s.user ? {user: s.user, pass: olPw(s.id)} : {};
const olBook = e => ({t: e.title || 'Untitled', a: (e.authors || []).join(', ') || olSrc(e.src)?.n || '', c: API.colorsFor(e.title || e.id || 'x'), img: e.cover || '', fmt: (e.files[0] || {}).format || 'EPUB'});
const olErr = e => String(e && e.message || e).replace(/^Error: /, '');
// Entries shown in sheets are kept here by a short key, so buttons can name them.
const OLE = new Map();
const olKey = e => { const k = 'e' + (OLE.size + 1); OLE.set(k, e); return k; };

/* ---- Home: free picks ---- */
// A book, not a section of the catalog: it has files, or details that only books have.
const olIsBook = e => e.files.length || (e.href || '').startsWith('ia:') || (e.href && ((e.authors || []).length || e.summary));
const OLP = {loading: false};
function olPicksStale() {
  const c = store.get('olpicks', null), want = olRecOn().map(s => s.id).sort().join(',');
  return !c || c.src !== want || Date.now() - c.at > 12 * 3600e3;
}
async function olLoadPicks() {
  if (OLP.loading || !S.prefs.online.home || !olRecOn().length) return;
  OLP.loading = true;
  const srcs = olRecOn(), lists = await Promise.all(srcs.map(s => OLN.picks(s, olAuth(s)).catch(() => [])));
  OLP.loading = false;
  // Take turns between sources, so one big catalog doesn't fill the row
  const out = [];
  for (let i = 0; out.length < 40 && lists.some(l => l[i]); i++) lists.forEach(l => { if (l[i] && !l[i].restricted && olIsBook(l[i])) out.push(l[i]); });
  store.set('olpicks', {at: Date.now(), src: srcs.map(s => s.id).sort().join(','), items: out.map(e => Object.assign({}, e, {summary: (e.summary || '').slice(0, 600)}))});
  if (S.view === 'home' && !R.el) render(true);
}
function freePicks() {
  if (!S.prefs.online.home || !olRecOn().length) return '';
  if (olPicksStale()) setTimeout(olLoadPicks, 400);
  const c = store.get('olpicks', null); if (!c || !c.items.length) return '';
  const likes = new Set(allBooks().filter(b => b.status !== 'unread' || b.rating >= 4).map(b => (b.genre || '').toLowerCase()));
  const hid = new Set(S.prefs.online.hidden), mine = new Set(allBooks().map(b => b.t.toLowerCase()));
  const day = Math.floor(Date.now() / 864e5);
  const items = c.items.filter(e => !hid.has(e.id) && !mine.has((e.title || '').toLowerCase()) && olOn(e.src, 'rec'))
    .map((e, i) => [e, (e.subjects || []).some(s => [...likes].some(l => l && s.toLowerCase().includes(l))) ? 0 : 1, (hashStr(e.id + day) % 1000)])
    .sort((x, y) => x[1] - y[1] || x[2] - y[2]).slice(0, 14).map(x => x[0]);
  if (!items.length) return '';
  const n = olRecOn().length;
  return `<div class="secthead"><h2>Free to read, picked for you</h2><span class="grow"></span><button class="btn sm ghost" data-ol="find">${ico('search', 15)}Find more</button><button class="ib" data-ol="recmenu" aria-label="Recommendation options">${ico('sliders', 18)}</button></div>
    <p class="muted sm" style="margin:-4px 0 10px">From ${n === 1 ? esc(olRecOn()[0].n) : n + ' free sources'}. Nothing downloads until you pick one.</p>
    <div class="hscroll">${items.map(e => { const b = olBook(e); return `<button class="mini freemini" data-olbook="${olKey(e)}" aria-label="${esc(b.t)}${b.a ? ' by ' + esc(b.a) : ''}, free from ${esc(olSrc(e.src)?.n || '')}">${cover(b)}<b>${esc(b.t)}</b><small>${esc(b.a)}</small><small class="fsrc">${ico('globe', 12)}${esc(olSrc(e.src)?.n || '')}</small></button>`; }).join('')}</div>`;
}
function olRecMenu(anchor) {
  menu(anchor, mItems(['Free books on Home', ['sources', 'Choose sources', 'sliders'], ['find', 'Find online for free', 'search'], ['refresh', 'Show new picks', 'undo'], '-', ['off', 'Hide this section', 'x']]), v => {
    if (v === 'sources') go('prefs-booksrc');
    if (v === 'find') olFind();
    if (v === 'refresh') { store.set('olpicks', null); olLoadPicks(); toast('Looking for new picks…'); }
    if (v === 'off') { S.prefs.online.home = false; save('prefs'); render(true); toast('Free picks hidden from Home', 'Undo', () => { S.prefs.online.home = true; save('prefs'); render(true); }); }
  });
}

/* ---- one row in a list of books ---- */
function olRow(e) {
  const b = olBook(e), k = olKey(e), s = olSrc(e.src);
  const fm = [...new Set(e.files.map(f => f.format))];
  return `<div class="olrow"><button class="olcv" data-olbook="${k}" aria-label="About ${esc(b.t)}">${cover(b)}</button><button class="grow oltxt" data-olbook="${k}"><b>${esc(b.t)}</b><small>${esc([b.a, e.year].filter(Boolean).join(' · '))}</small><span class="pills">${fm.map(f => `<span class="pill">${f}</span>`).join('')}${s ? `<span class="pill acc">${esc(s.n)}</span>` : ''}</span></button>${e.files.length || e.href ? `<button class="btn sm pri" data-olget="${k}">${ico('dl', 15)}${e.files.length ? 'Get' : 'Open'}</button>` : ''}</div>`;
}

/* ---- Find online for free ---- */
const OLF = {q: '', src: 'all', tab: 'search', link: '', res: null, status: {}, seq: 0};
function olFind(o = {}) {
  Object.assign(OLF, o);
  while ($('#layer > .ov')) closeOv();
  const ov = sheet('Find online for free', '<div id="olb"></div>', {head: `<button class="btn sm ghost" data-ol="manage">${ico('sliders', 15)}Sources</button>`});
  ov.classList.add('olov');
  const listHTML = () => {
    if (!OLF.res) return `<p class="muted sm">${olSearchOn().length ? 'Type a title, an author or a subject.' : 'No sources are turned on for searching. <button class="linkbtn" data-ol="manage">Choose sources</button>'}</p>`;
    const st = Object.entries(OLF.status).map(([id, v]) => `<span class="${v.err ? 'olbad' : ''}">${esc(olSrc(id)?.n || id)}: ${v.busy ? '<span class="spin"></span>' : v.err ? esc(v.err) : v.n}</span>`).join(' · ');
    const res = OLF.res.filter(e => OLF.src === 'all' || e.src === OLF.src);
    return `<p class="xs muted olstat">${st}</p><div class="ollist">${res.map(olRow).join('') || (Object.values(OLF.status).some(v => v.busy) ? '' : `<div class="card sm">Nothing free found for “${esc(OLF.q)}”. Try fewer words, or <button class="linkbtn" data-ol="manage">turn on more sources</button>.</div>`)}</div>`;
  };
  const draw = () => {
    const srcs = olSearchOn();
    $('#olb', ov).innerHTML = `${seg('oltab', [['search', 'Search', 'search'], ['browse', 'Browse a source', 'lib'], ['link', 'Paste a link', 'link']], OLF.tab, true)}
    ${OLF.tab === 'search' ? `<form class="olform" data-olsearch><label class="search" style="flex:1">${ico('search', 18)}<input id="olq" type="search" enterkeyhint="search" placeholder="Title, author or subject" value="${esc(OLF.q)}" aria-label="Search free books"></label><button class="btn pri">Search</button></form>
      <div class="views" style="padding:6px 0" role="group" aria-label="Where to look"><button class="chip ${OLF.src === 'all' ? 'on' : ''}" data-olsrc="all">All ${srcs.length} sources</button>${srcs.map(s => `<button class="chip ${OLF.src === s.id ? 'on' : ''}" data-olsrc="${esc(s.id)}">${esc(s.n)}</button>`).join('')}</div>
      <div id="olres">${listHTML()}</div><p class="xs muted" style="margin-top:12px">Only searches sites that let anyone download their books. A search sends only the words you type.</p>`
    : OLF.tab === 'browse' ? `<p class="sm muted" style="margin:12px 0 8px">Look around a catalog or a site, section by section.</p>
      <div class="olsrcs">${olAll().filter(s => olOn(s.id, 'search') || s.mine).map(s => `<button class="olsrc" data-olbrowse="${esc(s.id)}"><span class="ic">${ico(s.kind === 'opds' ? 'lib' : s.kind === 'site' ? 'globe' : 'search', 20)}</span><span class="grow"><b>${esc(s.n)}</b><small>${esc(s.kind === 'ia' ? 'Most downloaded' : OL_KIND[s.kind])} · ${esc(s.d)}</small></span>${ico('chevr', 16)}</button>`).join('')}</div>`
    : `<p class="sm" style="margin:12px 0 8px">Paste a link to a book file, the page it's on, or an OPDS catalog. FluidLibrary finds the book files there (EPUB, PDF, CBZ, FB2, Word, TXT) and lets you pick one.</p>
      <form class="olform" data-ollinkf><input type="url" id="ollink" style="flex:1" placeholder="https://example.org/books/some-book" value="${esc(OLF.link)}" aria-label="Link"><button class="btn pri">Look</button></form>
      <div id="ollinkres"></div>
      <p class="xs muted" style="margin-top:12px">Works with direct file links, download pages and PDF hosting sites. A site that only gives files after you sign in or solve a check has to be downloaded in your browser, then added with Choose files.</p>`}`;
    const q = $('#olq', ov); if (q && !OLF.q) q.focus({preventScroll: true});
  };
  ov._draw = draw; ov._list = () => { const r = $('#olres', ov); if (r) r.innerHTML = listHTML(); };
  draw();
  ov.addEventListener('submit', e => { e.preventDefault(); if (e.target.matches('[data-olsearch]')) { OLF.q = $('#olq', ov).value.trim(); olRunSearch(ov); } if (e.target.matches('[data-ollinkf]')) { OLF.link = $('#ollink', ov).value.trim(); olReadLink(ov); } });
  ov.addEventListener('click', e => {
    const t = e.target.closest('[data-v],[data-olsrc],[data-olbrowse]'); if (!t) return;
    if (t.closest('[data-seg="oltab"]')) { e.stopPropagation(); OLF.tab = t.dataset.v; return draw(); }
    if (t.dataset.olsrc) { OLF.src = t.dataset.olsrc; $$('[data-olsrc]', ov).forEach(c => c.classList.toggle('on', c === t)); return ov._list(); }
    if (t.dataset.olbrowse) return olBrowse(olSrc(t.dataset.olbrowse));
  }, true);
  if (OLF.q && !OLF.res) olRunSearch(ov);
}
async function olRunSearch(ov) {
  const q = OLF.q; if (!q) return;
  const seq = ++OLF.seq, srcs = olSearchOn();
  OLF.res = []; OLF.status = {}; srcs.forEach(s => { OLF.status[s.id] = {busy: true}; });
  ov._list();
  await Promise.all(srcs.map(async s => {
    try { const r = (await OLN.search(s, q, olAuth(s))).filter(e => !e.restricted && (e.files.length || e.href)); if (seq !== OLF.seq) return; OLF.res.push(...r.slice(0, 30)); OLF.status[s.id] = {n: r.length}; }
    catch (err) { if (seq !== OLF.seq) return; OLF.status[s.id] = {err: olErr(err).slice(0, 90)}; }
    if (ov.isConnected) ov._list();
  }));
}
async function olReadLink(ov) {
  const box = $('#ollinkres', ov), u = OLF.link;
  box.innerHTML = '<p class="sm muted"><span class="spin"></span> Reading it…</p>';
  try {
    const fmt = /\.(epub|pdf|cbz|fb2|docx?|txt|mobi|azw3|cbr|djvu)(\?|#|$)/i.exec(u);
    let files, title = '';
    if (fmt) files = [{href: u, format: fmt[1].toUpperCase().replace('DOC', 'DOC'), label: decodeURIComponent(u.split(/[?#]/)[0].split('/').pop())}];
    else {
      const r = await OLN.getText(u);
      if (/<feed[\s>]|"publications"|"navigation"/.test(r.body.slice(0, 4000))) { box.innerHTML = ''; return olBrowse({id: 'link', n: 'Catalog', kind: 'opds', url: u, d: ''}); }
      const p = await OLN.pageDeep(u); files = p.files; title = p.title;
    }
    if (!files.length) { box.innerHTML = `<div class="card sm" style="margin-top:12px">No book files on this page. If the site wants you to sign in or press a button first, download the book in your browser, then add it with Choose files.</div>`; return; }
    const e = {id: u, title: title || files[0].label || 'Book', authors: [], subjects: [], files, restricted: false, src: ''};
    const k = olKey(e);
    box.innerHTML = `<div class="card" style="margin-top:12px"><b class="sm">${files.length === 1 ? 'A book file' : `Found ${files.length} book files`}</b>${olFileList(e)}
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn pri" data-olgetf="${k}">${ico('dl', 15)}Download and add</button>${fmt ? '' : `<button class="btn ghost" data-ol="savesite">${ico('plus', 15)}Save this site as a source</button>`}</div></div>`;
  } catch (err) { box.innerHTML = `<p class="sm" style="color:var(--warn);margin-top:12px">${esc(olErr(err))}</p>`; }
}
function olFileList(e) {
  const pref = S.prefs.online.fmt === 'pdf' ? ['PDF', 'EPUB'] : ['EPUB', 'PDF'];
  const files = e.files.slice().sort((a, b) => (OL_OPENS.includes(b.format) - OL_OPENS.includes(a.format)) || ((pref.indexOf(a.format) + 1 || 9) - (pref.indexOf(b.format) + 1 || 9)));
  e.files = files;
  const first = files.findIndex(f => OL_OPENS.includes(f.format));
  return files.map((f, i) => { const ok = OL_OPENS.includes(f.format); return `<label class="row ${ok ? '' : 'dim'}"><input type="radio" name="olf" value="${i}" ${i === first ? 'checked' : ''} ${ok ? '' : 'disabled'}><span class="grow">${esc(f.format)}${f.label && files.length > 1 ? ` · <span class="muted">${esc(f.label.slice(0, 60))}</span>` : ''}<small>${ok ? ({EPUB: 'Text that fits your screen. Best for reading.', PDF: 'The printed pages as they are', CBZ: 'Comic pages', FB2: 'Text that fits your screen', TXT: 'Plain text, no pictures'}[f.format] || 'Opens here') : "FluidLibrary can't open this format yet"}</small></span><span class="muted xs">${fmtSize(f.size)}</span></label>`; }).join('');
}

/* ---- browse a source ---- */
async function olBrowse(s, url) {
  if (!s) return;
  const ov = sheet(s.n, '<div id="olbr"><p class="sm muted"><span class="spin"></span> Opening…</p></div>', {back: () => {}});
  ov.classList.add('olov');
  const hist = [];
  const show = async u => {
    const box = $('#olbr', ov); box.innerHTML = '<p class="sm muted"><span class="spin"></span> Opening…</p>';
    try {
      let f;
      if (s.kind === 'ia') f = {title: 'Most downloaded', entries: await OLN.picks(s), sections: []};
      else if (s.kind === 'opds') f = await OLN.feed(u, olAuth(s));
      else { const p = await OLN.pageDeep(u, olAuth(s), s.filter || ''); f = {title: p.title, entries: OLN.pageEntries(p, u), sections: p.pages.map(x => ({title: x.label || 'Download page', href: x.href}))}; }
      f.entries.forEach(e => { e.src = e.src || s.id; });
      const books = f.entries.filter(e => !e.restricted), navs = books.filter(e => !e.files.length && e.href && !e.href.startsWith('ia:') && !e.summary && !(e.authors || []).length);
      const items = books.filter(e => !navs.includes(e));
      box.innerHTML = `${hist.length ? `<button class="btn sm ghost" data-olup>${ico('chevl', 15)}Back</button>` : ''}<p class="sm muted" style="margin:6px 0 8px">${esc(f.title || OL_KIND[s.kind])}</p>
        ${(f.sections || []).length || navs.length ? `<div class="views" style="padding:2px 0 10px" role="group">${(f.sections || []).concat(navs.map(e => ({title: e.title, href: e.href}))).slice(0, 40).map(x => `<button class="chip" data-olnav="${esc(x.href)}">${esc(x.title)}</button>`).join('')}</div>` : ''}
        <div class="ollist">${items.map(olRow).join('') || (navs.length ? '' : '<div class="card sm">No free books here.</div>')}</div>
        ${f.next ? `<button class="btn" style="margin-top:12px" data-olnav="${esc(f.next)}">More</button>` : ''}`;
    } catch (err) { box.innerHTML = `<div class="card sm">${esc(olErr(err))}</div>`; }
  };
  ov.addEventListener('click', e => {
    const n = e.target.closest('[data-olnav]'); if (n) { hist.push(ov._cur); ov._cur = n.dataset.olnav; return show(ov._cur); }
    if (e.target.closest('[data-olup]')) { ov._cur = hist.pop(); return show(ov._cur); }
  });
  ov._cur = url || s.url; show(ov._cur);
}

/* ---- one free book, then download ---- */
async function olBookSheet(e) {
  const s = olSrc(e.src), b = olBook(e);
  const ov = sheet(b.t, `<div class="imprev"><div class="ic">${cover(b)}</div><div class="grow"><div class="sm muted">${esc([b.a, e.year, e.language].filter(Boolean).join(' · '))}</div>
      ${e.summary ? `<p style="margin:8px 0" class="sm">${esc(e.summary.slice(0, 900))}</p>` : ''}<div class="pills">${s ? `<span class="pill acc">${ico('globe', 12)}${esc(s.n)}</span>` : ''}<span class="pill ok">${ico('check', 12)}Free to download</span>${(e.subjects || []).slice(0, 3).map(x => `<span class="pill">${esc(x)}</span>`).join('')}</div></div></div>
    <h3 style="margin:16px 0 4px">Format</h3><div id="olfmts"><p class="sm muted"><span class="spin"></span> Finding the files…</p></div>
    ${s && olOn(s.id, 'rec') && S.prefs.online.home ? `<p class="xs muted" style="margin-top:12px">Free picks on Home come from ${esc(s.n)}. <button class="linkbtn" data-olhide="${esc(e.id)}">Don't show this book</button> · <button class="linkbtn" data-olrecoff="${esc(s.id)}">Stop recommending from ${esc(s.n)}</button></p>` : ''}`,
    {center: true, foot: `<button class="btn pri" data-olgetf="${olKey(e)}" disabled>${ico('dl', 16)}Download and add</button>`});
  ov.classList.add('olov');
  try {
    const full = await OLN.resolve(e, olAuth(s));
    Object.assign(e, full, {src: e.src});
    const box = $('#olfmts', ov); if (!box) return;
    if (!e.files.length) { box.innerHTML = '<p class="sm">This one has no file to download here.</p>'; return; }
    box.innerHTML = olFileList(e);
    const btn = $('[data-olgetf]', ov); if (btn) btn.disabled = !e.files.some(f => OL_OPENS.includes(f.format));
  } catch (err) { const box = $('#olfmts', ov); if (box) box.innerHTML = `<p class="sm" style="color:var(--warn)">${esc(olErr(err))}</p>`; }
}
async function olDownload(e, btn) {
  const pick = $$('input[name="olf"]').find(x => x.checked);
  const f = pick ? e.files[+pick.value] : e.files.find(x => OL_OPENS.includes(x.format));
  if (!f) return toast("There's no file FluidLibrary can open here");
  const s = olSrc(e.src);
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Downloading'; }
  try {
    const bytes = await OLN.getFile(f.href, olAuth(s), (got, total) => { if (btn) btn.innerHTML = `<span class="spin"></span>${total ? Math.round(got / total * 100) + '%' : fmtSize(got)}`; });
    const ext = {EPUB: 'epub', PDF: 'pdf', CBZ: 'cbz', FB2: 'fb2', DOCX: 'docx', DOC: 'doc', TXT: 'txt'}[f.format] || 'bin';
    const name = ((e.title || 'book').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'book') + '.' + ext;
    importFiles([new File([bytes], name)]);
  } catch (err) { if (btn) { btn.disabled = false; btn.innerHTML = `${ico('dl', 16)}Try again`; } toast("Couldn't download it: " + olErr(err)); }
}

/* ---- Settings › Library & import › Online book sources ---- */
function olSrcRow(s) {
  return `<div class="row bsrow"><span class="grow"><b>${esc(s.n)}</b><small>${esc(OL_KIND[s.kind])} · ${esc(s.d)}${s.fmts ? ' · ' + esc(s.fmts) : ''}</small>${s.user ? `<small>${ico('lock', 12)} Signs in as ${esc(s.user)}</small>` : ''}</span>
    <span class="bsctl"><label class="bstog"><input type="checkbox" class="sw" data-olsw="${esc(s.id)}:search" ${olOn(s.id, 'search') ? 'checked' : ''}><small>Search</small></label>
    <label class="bstog"><input type="checkbox" class="sw" data-olsw="${esc(s.id)}:rec" ${olOn(s.id, 'rec') ? 'checked' : ''} ${S.prefs.online.home && s.kind !== 'search' ? '' : 'disabled'}><small>Recommend</small></label>
    <button class="ib" data-oledit="${esc(s.id)}" aria-label="${s.mine ? 'Edit' : 'Sign in to'} ${esc(s.n)}" title="${s.mine ? 'Edit' : 'Sign in'}">${ico(s.mine ? 'edit' : 'key', 18)}</button></span></div>`;
}
SETS.booksrc = () => {
  const o = S.prefs.online, n = olSearchOn().length, r = olRecOn().length;
  return `<p class="sm muted" style="margin:0 0 12px">Where <b>Find online for free</b> looks, and which sources can suggest free books on Home. Turn each one on for searching, recommendations, both or neither. Searches send only what you type.</p>
    ${group('Recommendations', sw('prefs.online.home', o.home, 'Show free books on Home', o.home ? `From ${r} source${r === 1 ? '' : 's'} below` : 'Off: no free picks on Home, and nothing is fetched for them') + selRow('Pick this format when there\'s a choice', 'prefs.online.fmt', [['epub', 'EPUB, then PDF'], ['pdf', 'PDF, then EPUB']]))}
    ${group(`Your sources <span class="pill">${o.mine.length}</span>`, `${o.mine.map(olSrcRow).join('') || '<p class="sm muted" style="margin:8px 0">Add a Calibre, Kavita or Komga server, your library\'s catalog, or any site you download books or PDFs from.</p>'}
      <div class="row" style="border:0"><button class="btn sm" data-ol="addsrc">${ico('plus', 16)}Add a source</button><span class="muted xs">OPDS catalogs, websites with book or PDF files, or a search address with {query}</span></div>`)}
    ${group(`Free book sites <span class="pill">${n} searched · ${r} recommended</span>`, OLN.BUILTIN.map(olSrcRow).join(''))}
    <p class="xs muted">Only add sites that let you download their books. FluidLibrary doesn't get around paywalls, sign-ins you don't have, or DRM.${API.kind === 'web' ? ' In a browser, sites that don\'t allow browsers are fetched by the FluidLibrary server this web app came from.' : ''}</p>`;
};
function olSourceSheet(edit, fromLink) {
  const s = edit ? olSrc(edit) : {kind: fromLink ? 'site' : 'opds', n: '', url: fromLink || '', user: '', deep: true, filter: '', search: ''};
  const builtin = edit && !s.mine;
  const st = {kind: s.kind, signin: !!s.user, deep: s.deep !== false};
  const ov = sheet(builtin ? s.n : edit ? 'Edit source' : 'Add a source', '<div id="bsa"></div>', {center: true, foot: `${edit && !builtin ? `<button class="btn ghost danger" data-bsdel>${ico('trash', 16)}Remove</button><span class="grow"></span>` : ''}<button class="btn ghost" data-bstest>Test it</button><button class="btn pri" data-bssave>${edit ? 'Save' : 'Add source'}</button>`});
  const val = (id, d) => { const el = $('#' + id, ov); return el ? el.value : d; };
  const draw = () => {
    const keep = {bsn: val('bsn', s.n), bsu: val('bsu', s.url), bss: val('bss', s.search || ''), bsuser: val('bsuser', s.user || ''), bsf: val('bsf', s.filter || '')};
    $('#bsa', ov).innerHTML = builtin ? `<p class="sm">${esc(s.d)}</p>${sw('bs.signin', st.signin, 'Sign in to this source', s.id === 'standard-ebooks' ? 'Patrons Circle members: your email as the user name, password left empty. Shows the whole catalog.' : 'Only if you have an account there')}
      ${st.signin ? `<div style="display:grid;gap:12px;margin-top:10px"><label class="fld"><span>User name</span><input type="text" id="bsuser" value="${esc(keep.bsuser)}" autocomplete="off"></label><label class="fld"><span>Password <small class="muted">kept in your sealed library</small></span><input type="password" id="bspw" autocomplete="off" placeholder="${olPw(s.id) ? 'Saved · type to replace' : ''}"></label></div>` : ''}<div id="bsres"></div>`
    : `${seg('bskind', [['opds', 'OPDS catalog'], ['site', 'Website'], ['search', 'Search address']], st.kind, true)}
    <p class="xs muted" style="margin:8px 0">${{opds: 'Calibre, Calibre-Web, Kavita, Komga, Ubooquity, libraries and many book sites publish one. Browse and search it like a store.', site: 'Any site with book or PDF files on its pages, like a PDF hosting site or a free-books blog. FluidLibrary reads the page and lists the files it finds.', search: 'A site\'s search page. Put {query} where the words go.'}[st.kind]}</p>
    <div style="display:grid;gap:12px"><label class="fld"><span>Name</span><input type="text" id="bsn" value="${esc(keep.bsn)}" placeholder="${st.kind === 'opds' ? 'My Calibre server' : 'My favorite PDF site'}"></label>
    <label class="fld"><span>Address</span><input type="url" id="bsu" value="${esc(keep.bsu)}" placeholder="${{opds: 'https://my-server.example/opds', site: 'https://example.org/books', search: 'https://example.org/search?q={query}'}[st.kind]}"></label>
    ${st.kind === 'site' ? `<label class="fld"><span>Search address on this site <small class="muted">optional, with {query}</small></span><input type="url" id="bss" value="${esc(keep.bss)}" placeholder="https://example.org/?s={query}"></label>` : ''}</div>
    ${sw('bs.signin', st.signin, 'This source needs me to sign in', 'Name and password, sent only to this source')}
    ${st.signin ? `<div style="display:grid;gap:12px;margin-top:10px"><label class="fld"><span>User name</span><input type="text" id="bsuser" value="${esc(keep.bsuser)}" autocomplete="off"></label><label class="fld"><span>Password <small class="muted">kept in your sealed library</small></span><input type="password" id="bspw" autocomplete="off" placeholder="${edit && olPw(edit) ? 'Saved · type to replace' : ''}"></label></div>` : ''}
    ${st.kind !== 'opds' ? `<details class="impmore"><summary>Advanced <small class="muted">for sites that hide their files</small></summary><div style="display:grid;gap:10px;padding:10px 0">
      ${sw('bs.deep', st.deep, 'Follow download buttons one page deep', 'Many sites put the file behind a Download page')}
      <label class="fld"><span>Only files whose link contains <small class="muted">optional</small></span><input type="text" id="bsf" value="${esc(keep.bsf)}" placeholder="/download/"></label></div></details>` : ''}
    <div id="bsres"></div>`;
  };
  draw();
  const current = () => {
    const url = (val('bsu', s.url) || '').trim(), n = (val('bsn', s.n) || '').trim();
    return Object.assign({}, s, builtin ? {} : {kind: st.kind, url, search: (val('bss', '') || '').trim(), n: n || (url.match(/^https?:\/\/([^/]+)/) || [])[1] || 'My source', d: (url.match(/^https?:\/\/([^/]+)/) || [])[1] || 'Your source', filter: (val('bsf', '') || '').trim(), deep: st.deep, mine: true}, {user: st.signin ? (val('bsuser', '') || '').trim() : ''});
  };
  const test = async () => {
    const box = $('#bsres', ov), c = current(), pw = val('bspw', '') || olPw(c.id || '');
    const a = c.user ? {user: c.user, pass: pw} : {};
    box.innerHTML = '<p class="sm muted"><span class="spin"></span> Trying it…</p>';
    try {
      let msg;
      if (c.kind === 'opds') { const f = await OLN.feed(c.url, a); msg = `Found ${f.title ? `“${esc(f.title)}”: ` : 'a catalog: '}${f.entries.length} entries${f.sections.length ? `, ${f.sections.length} sections` : ''}${f.next ? ', more pages' : ''}`; }
      else if (c.kind === 'ia') { msg = `Found ${(await OLN.picks(c)).length} free books`; }
      else { const u = c.kind === 'search' ? c.url.replace('{query}', 'alice') : c.url; const p = await (c.deep ? OLN.pageDeep(u, a, c.filter) : OLN.page(u, a, c.filter)); msg = `Read the page: ${p.files.length} book file${p.files.length === 1 ? '' : 's'}${p.files.length ? ` (${[...new Set(p.files.map(f => f.format))].join(', ')})` : ''}${p.pages.length ? `, ${p.pages.length} download page${p.pages.length === 1 ? '' : 's'}` : ''}${c.kind === 'search' ? ' for “alice”' : ''}`; }
      box.innerHTML = `<div class="card sm" style="margin-top:10px">${ico('check', 16)} ${msg}.</div>`;
    } catch (err) { box.innerHTML = `<div class="card sm" style="margin-top:10px;color:var(--warn)">${esc(olErr(err))}</div>`; }
  };
  ov.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    const sg = t.closest('[data-seg]');
    if (sg && sg.dataset.seg === 'bskind') { e.stopPropagation(); st.kind = t.dataset.v; return draw(); }
    if (t.dataset.bstest != null) return test();
    if (t.dataset.bsdel != null) { const prev = S.prefs.online.mine.slice(); S.prefs.online.mine = S.prefs.online.mine.filter(x => x.id !== edit); save('prefs'); closeOv(ov); render(true); return toast(`${s.n} removed`, 'Undo', () => { S.prefs.online.mine = prev; save('prefs'); render(true); }); }
    if (t.dataset.bssave != null) {
      const c = current();
      if (!builtin && !/^https?:\/\/[^/\s]+/i.test(c.url)) { $('#bsres', ov).innerHTML = '<p class="sm" style="color:var(--warn)">The address should start with https:// (or http:// for a server at home).</p>'; return; }
      if (!builtin && c.kind === 'search' && !c.url.includes('{query}')) { $('#bsres', ov).innerHTML = '<p class="sm" style="color:var(--warn)">Put {query} in the address where the search words go.</p>'; return; }
      if (!edit) c.id = 'my-' + Math.random().toString(36).slice(2, 9);
      const pw = val('bspw', ''); if (pw) olSetPw(c.id, pw); if (!c.user) olSetPw(c.id, '');
      if (builtin) { const i = OLN.BUILTIN.findIndex(x => x.id === c.id); S.prefs.online.signin = Object.assign({}, S.prefs.online.signin, {[c.id]: c.user}); OLN.BUILTIN[i].user = c.user; if (c.id === 'standard-ebooks') OLN.BUILTIN[i].url = c.user ? 'https://standardebooks.org/feeds/opds' : 'https://standardebooks.org/feeds/atom/new-releases'; }
      else S.prefs.online.mine = edit ? S.prefs.online.mine.map(x => x.id === edit ? c : x) : S.prefs.online.mine.concat(c);
      if (!edit) S.prefs.online.on[c.id] = {search: true, rec: c.kind === 'opds'};
      save('prefs'); store.set('olpicks', null); closeOv(ov); render(true);
      toast(edit ? `${c.n} saved` : `${c.n} added to Find online for free`);
    }
  }, true);
  ov.addEventListener('change', e => { const k = e.target.dataset.sw; if (!k || !k.startsWith('bs.')) return; e.stopPropagation(); if (k === 'bs.signin') st.signin = e.target.checked; if (k === 'bs.deep') st.deep = e.target.checked; draw(); }, true);
}
// Sign-ins to built-in sources (Standard Ebooks' Patrons Circle) are kept per device
for (const [id, user] of Object.entries(S.prefs.online.signin || {})) { const b = OLN.BUILTIN.find(x => x.id === id); if (b && user) { b.user = user; if (id === 'standard-ebooks') b.url = 'https://standardebooks.org/feeds/opds'; } }

/* ---- the card in Add books ---- */
function onlineCard() {
  const n = olSearchOn();
  return `<div class="olcard"><span class="scicon">${ico('globe', 24)}</span><span class="grow"><b>Find online for free</b><small>${n.length ? `Search ${esc(n.slice(0, 2).map(s => s.n).join(', '))}${n.length > 2 ? ` and ${n.length - 2} more` : ''}` : 'Search free book sites'}, your own sources, or paste a link to any book or PDF.</small></span><button class="btn sm pri" data-ol="find">${ico('search', 15)}Search</button></div>`;
}

/* ---- wiring ---- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-ol],[data-olbook],[data-olget],[data-olgetf],[data-olhide],[data-olrecoff],[data-oledit]'); if (!t) return;
  const d = t.dataset;
  if (d.olbook) return olBookSheet(OLE.get(d.olbook));
  if (d.olget) { const en = OLE.get(d.olget); if (!en.files.length && en.href && !en.href.startsWith('ia:') && !en.summary && !(en.authors || []).length) return olBrowse(olSrc(en.src) || {id: 'x', n: en.title, kind: 'opds', url: en.href, d: ''}, en.href); return olBookSheet(en); }
  if (d.olgetf) return olDownload(OLE.get(d.olgetf), t);
  if (d.olhide) { S.prefs.online.hidden = S.prefs.online.hidden.concat(d.olhide).slice(-500); save('prefs'); closeOv(); render(true); return toast("That book won't be suggested again", 'Undo', () => { S.prefs.online.hidden = S.prefs.online.hidden.filter(x => x !== d.olhide); save('prefs'); render(true); }); }
  if (d.olrecoff) { S.prefs.online.on[d.olrecoff].rec = false; save('prefs'); closeOv(); render(true); return toast(`No more picks from ${olSrc(d.olrecoff).n}`, 'Undo', () => { S.prefs.online.on[d.olrecoff].rec = true; save('prefs'); render(true); }); }
  if (d.oledit) return olSourceSheet(d.oledit);
  const a = d.ol;
  if (a === 'find') return olFind();
  if (a === 'recmenu') return olRecMenu(t);
  if (a === 'manage') { while ($('#layer > .ov')) closeOv(); return go('prefs-booksrc'); }
  if (a === 'addsrc') return olSourceSheet();
  if (a === 'savesite') return olSourceSheet(null, OLF.link);
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset || {};
  if (d.sw === 'prefs.online.home') { store.set('olpicks', null); return setTimeout(() => render(true)); }
  if (!d.olsw) return;
  const [id, k] = d.olsw.split(':');
  S.prefs.online.on[id] = Object.assign({}, S.prefs.online.on[id], {[k]: t.checked}); save('prefs');
  if (k === 'rec') store.set('olpicks', null);
  render(true);
  toast(`${olSrc(id).n}: ${k === 'search' ? (t.checked ? 'searched' : 'not searched') : (t.checked ? 'recommended on Home' : 'not recommended')}`);
});
