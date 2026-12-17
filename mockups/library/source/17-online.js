/* ---------- round 12: find books online for free ---------- */
// Add books › Find online for free searches free, legal book sites (Standard Ebooks, Project Gutenberg,
// Wikisource, Open Textbook Library and more) and your own sources, then downloads the file and goes
// through the usual Check the details step. Your own sources can be OPDS catalogs (Calibre, Kavita,
// Komga, a library), any website with book or PDF files on its pages, or a search address with {query}.
// Home shows free books picked for you from the sources you allow in recommendations.
// Every title and author below is made up for the mockup; the source names are real sites.

const BSRC = [
  // id, name, kind, what it has, formats, recommend by default
  ['standard-ebooks', 'Standard Ebooks', 'opds', 'Public-domain classics, carefully formatted', 'EPUB, AZW3, KEPUB', true],
  ['gutenberg', 'Project Gutenberg', 'opds', '75,000+ public-domain books', 'EPUB, TXT, HTML', true],
  ['wikisource', 'Wikisource', 'site', 'Public-domain texts in 70+ languages', 'EPUB, PDF', false],
  ['ia-free', 'Internet Archive (free downloads)', 'site', 'Only books marked free to download', 'PDF, EPUB, DJVU', false],
  ['open-textbooks', 'Open Textbook Library', 'site', 'Openly licensed university textbooks', 'PDF, EPUB', false],
  ['openstax', 'OpenStax', 'site', 'Free college textbooks', 'PDF', false],
  ['doab', 'Directory of Open Access Books', 'opds', 'Open-access academic books', 'PDF, EPUB', false],
  ['feedbooks-pd', 'Feedbooks public domain', 'opds', 'Public-domain fiction and classics', 'EPUB', true],
  ['global-grey', 'Global Grey', 'site', 'Hand-made public-domain ebooks', 'EPUB, PDF, AZW3', false],
  ['comic-museum', 'Digital Comic Museum', 'site', 'Public-domain golden-age comics', 'CBZ, PDF', false],
  ['wolne-lektury', 'Wolne Lektury', 'opds', 'Polish school reading and classics', 'EPUB, PDF', false],
  ['aozora', 'Aozora Bunko', 'site', 'Japanese public-domain literature', 'TXT, HTML', false],
].map(([id, n, kind, d, fmts, rec]) => ({id, n, kind, d, fmts, rec}));
const BS_KIND = {opds: 'OPDS catalog', site: 'Website', search: 'Search address', link: 'Link'};
if (!S.prefs.bs) S.prefs.bs = {on: {}, custom: [], home: true, fmt: 'epub'};
BSRC.forEach(s => { if (!S.prefs.bs.on[s.id]) S.prefs.bs.on[s.id] = {search: ['standard-ebooks', 'gutenberg', 'wikisource', 'open-textbooks', 'feedbooks-pd', 'global-grey'].includes(s.id), rec: s.rec}; });
const bsAll = () => BSRC.concat(S.prefs.bs.custom);
const bsById = id => bsAll().find(s => s.id === id);
const bsOn = (id, k) => !!(S.prefs.bs.on[id] || {})[k];
const bsSearchOn = () => bsAll().filter(s => bsOn(s.id, 'search'));
const bsRecOn = () => bsAll().filter(s => bsOn(s.id, 'rec'));

// made-up books the sources "have"
const FREE = [
  ['The Lamplighter of Owl Street', 'Edith Marrowby', 1891, 'Literary', 'standard-ebooks', ['EPUB', 'AZW3', 'KEPUB'], 312, ['#2b3a2f', '#5d7a52', '#f1e3b4'], 'A widowed lamplighter keeps one lamp burning on a street the council has forgotten, and the people who come to read under it change the street for good.'],
  ['A Winter at Halloway Fen', 'Thomas Pell', 1904, 'Mystery', 'standard-ebooks', ['EPUB', 'AZW3', 'KEPUB'], 248, ['#1d2a3c', '#46617f', '#e3edf7'], 'A surveyor snowed in at a fenland inn counts the guests at dinner and finds one more than there are rooms.'],
  ['The Glass Orchard', 'Augusta Wren', 1912, 'Fantasy', 'gutenberg', ['EPUB', 'TXT', 'HTML'], 276, ['#3f2346', '#8a4d8f', '#f6dcf5'], 'Seven sisters inherit an orchard where the fruit is blown from glass and must be picked before the first frost cracks it.'],
  ['Letters from the Salt Road', 'Harriet Combe', 1888, 'Historical', 'gutenberg', ['EPUB', 'TXT'], 198, ['#4a3423', '#a0754a', '#fbe9cf'], 'A year of letters from a woman who drives a salt wagon across three counties, and the man in each town who waits for them.'],
  ['Principles of Small Machines', 'R. A. Thistle', 1921, 'Science', 'open-textbooks', ['PDF', 'EPUB'], 420, ['#18333a', '#2f6d78', '#d6f3f7'], 'An introductory course on levers, gears, springs and clockwork, with worked problems and drawings.'],
  ['The Moth Queen of Brackenhall', 'Lydia Fenn', 1899, 'Fantasy', 'feedbooks-pd', ['EPUB'], 230, ['#2e2340', '#5e4a85', '#e9e0ff'], 'A girl who can hear moths is crowned by them, and has a single summer to keep the lamps of Brackenhall from being lit.'],
  ['Notes on Tidal Cities', 'Owen Marsh', 1910, 'Nonfiction', 'wikisource', ['EPUB', 'PDF'], 164, ['#123245', '#2e6a8a', '#cfeaf7'], 'Essays on harbor towns built to flood and drain twice a day, and the habits of the people who live in them.'],
  ['Captain Comet and the Iron Moon', 'Ben Starling', 1948, 'Comics', 'comic-museum', ['CBZ', 'PDF'], 52, ['#5a1a1a', '#c0392b', '#ffe28a'], 'A golden-age adventure: the Iron Moon has stopped in the sky, and only Captain Comet can find out who stopped it.'],
  ['The Cartographer\'s Daughter', 'Mabel Orrin', 1895, 'Literary', 'global-grey', ['EPUB', 'PDF', 'AZW3'], 288, ['#3a2b1a', '#7b5a32', '#f5e6c8'], 'Raised among her father\'s unfinished maps, a young woman sets out to draw the one coast he never reached.'],
  ['Introduction to Quiet Numbers', 'Clara Voss', 1931, 'Science', 'ia-free', ['PDF', 'DJVU'], 360, ['#202a20', '#4f6b4f', '#e3f0de'], 'A gentle first course in number theory, written for readers who were told they were bad at mathematics.'],
].map(([t, a, year, genre, src, fmts, pages, c, blurb], i) => ({id: 'f' + i, t, a, year, genre, src, fmts, pages, c, blurb, fmt: fmts[0], prog: 0}));
const freeBy = id => FREE.find(f => f.id === id);
const myGenres = () => [...new Set(allBooks().filter(b => b.prog > 0 || b.rating >= 4).map(b => b.genre))];
function freeRecs() {
  if (!S.prefs.bs.home) return [];
  const on = bsRecOn().map(s => s.id), likes = myGenres(), hid = S.prefs.bs.hidden || [];
  return FREE.filter(f => on.includes(f.src) && !hid.includes(f.id)).sort((x, y) => likes.includes(y.genre) - likes.includes(x.genre));
}
const freeMini = f => `<button class="mini freemini" data-fbook="${f.id}" aria-label="${esc(f.t)} by ${esc(f.a)}, free from ${esc(bsById(f.src).n)}">${cover(f)}<b>${esc(f.t)}</b><small>${esc(f.a)}</small><small class="fsrc">${ico('globe', 12)}${esc(bsById(f.src).n)}</small></button>`;
const fmtPills = f => f.fmts.map(x => `<span class="pill">${x}</span>`).join('');

/* ---- Home: free books picked for you ---- */
{ const old = views.home; views.home = () => {
  const r = old(); if (S.demo === 'empty') return r;
  const recs = freeRecs(), likes = myGenres();
  const sec = recs.length ? `<div class="secthead"><h2>Free to read, picked for you</h2><span class="grow"></span><button class="btn sm ghost" data-ol="find">${ico('search', 15)}Find more</button><button class="ib" data-ol="recmenu" aria-label="Recommendation options">${ico('sliders', 18)}</button></div>
    <p class="muted sm" style="margin:-4px 0 10px">From ${bsRecOn().length === 1 ? esc(bsRecOn()[0].n) : bsRecOn().length + ' free sources'}${likes.length ? `, leaning toward ${esc(likes.slice(0, 2).join(' and ').toLowerCase())}` : ''}. Nothing downloads until you pick one.</p>
    <div class="hscroll">${recs.map(freeMini).join('')}</div>` : '';
  r.body = r.body.replace(/<\/div>\s*$/, sec + '</div>');
  return r;
}; }

/* ---- the Find online for free sheet ---- */
const OL = {q: '', src: 'all', tab: 'search', link: ''};
function findOnline(o = {}) {
  if (o.q != null) OL.q = o.q; if (o.src) OL.src = o.src; if (o.tab) OL.tab = o.tab;
  const ov = sheet('Find online for free', '<div id="olb"></div>', {head: `<button class="btn sm ghost" data-ol="manage">${ico('sliders', 15)}Sources</button>`});
  ov.classList.add('olov');
  const results = () => {
    const srcs = bsSearchOn().map(s => s.id), q = OL.q.trim().toLowerCase();
    return FREE.filter(f => (OL.src === 'all' ? srcs.includes(f.src) : f.src === OL.src) && (!q || (f.t + ' ' + f.a + ' ' + f.genre).toLowerCase().includes(q)));
  };
  const row = f => `<div class="olrow"><button class="olcv" data-fbook="${f.id}" aria-label="About ${esc(f.t)}">${cover(f)}</button><button class="grow oltxt" data-fbook="${f.id}"><b>${esc(f.t)}</b><small>${esc(f.a)} · ${f.year} · ${f.pages} pages</small><span class="pills">${fmtPills(f)}<span class="pill acc">${esc(bsById(f.src).n)}</span></span></button><button class="btn sm pri" data-fget="${f.id}">${ico('dl', 15)}Get</button></div>`;
  const draw = () => {
    const srcs = bsSearchOn(), res = results();
    $('#olb', ov).innerHTML = `${seg('oltab', [['search', 'Search', 'search'], ['browse', 'Browse a source', 'lib'], ['link', 'Paste a link', 'link']], OL.tab, true)}
    ${OL.tab === 'search' ? `<label class="search" style="width:100%;margin:12px 0 6px">${ico('search', 18)}<input id="olq" type="search" placeholder="Title, author or subject" value="${esc(OL.q)}" aria-label="Search free books"></label>
      <div class="views" style="padding:6px 0" role="group" aria-label="Where to look"><button class="chip ${OL.src === 'all' ? 'on' : ''}" data-olsrc="all">All ${srcs.length} sources</button>${srcs.map(s => `<button class="chip ${OL.src === s.id ? 'on' : ''}" data-olsrc="${s.id}">${esc(s.n)}</button>`).join('')}</div>
      <p class="xs muted" style="margin:4px 0 8px">${OL.q ? `${res.length} free book${res.length === 1 ? '' : 's'}` : 'Popular right now'} · only searches sites that let anyone download their books</p>
      <div class="ollist">${res.map(row).join('') || `<div class="card sm">Nothing found${OL.q ? ` for “${esc(OL.q)}”` : ''}. Try another word, or <button class="linkbtn" data-ol="manage">turn on more sources</button>.</div>`}</div>`
    : OL.tab === 'browse' ? `<p class="sm muted" style="margin:12px 0 8px">OPDS catalogs and websites have their own sections. Pick one to look around.</p>
      <div class="olsrcs">${srcs.map(s => `<button class="olsrc" data-olbrowse="${s.id}"><span class="ic">${ico(s.kind === 'opds' ? 'lib' : s.kind === 'search' ? 'search' : 'globe', 20)}</span><span class="grow"><b>${esc(s.n)}</b><small>${esc(BS_KIND[s.kind])} · ${esc(s.d)}</small></span>${ico('chevr', 16)}</button>`).join('')}</div>`
    : `<p class="sm" style="margin:12px 0 8px">Paste a link to a book file or to the page it's on. FluidLibrary finds the book files there (EPUB, PDF, MOBI, AZW3, CBZ, CBR, FB2, DJVU, TXT) and lets you pick one.</p>
      <div style="display:flex;gap:8px"><input type="url" id="ollink" style="flex:1" placeholder="https://example.org/books/some-book" value="${esc(OL.link)}" aria-label="Link"><button class="btn pri" data-ol="readlink">Look</button></div>
      <div id="ollinkres"></div>
      <p class="xs muted" style="margin-top:12px">Works with direct file links, download pages and PDF hosting sites. If the site needs you to sign in, it opens in a small browser window and the download is caught for you.</p>`}`;
    const q = $('#olq', ov); if (q) { q.focus({preventScroll: true}); q.setSelectionRange(q.value.length, q.value.length); }
  };
  draw();
  ov.addEventListener('input', e => { if (e.target.id === 'olq') { OL.q = e.target.value; clearTimeout(OL.h); OL.h = setTimeout(draw, 250); } if (e.target.id === 'ollink') OL.link = e.target.value; });
  ov.addEventListener('click', e => {
    const t = e.target.closest('[data-v],[data-olsrc],[data-olbrowse],[data-ol="readlink"]'); if (!t) return;
    if (t.closest('[data-seg="oltab"]')) { OL.tab = t.dataset.v; return draw(); }
    if (t.dataset.olsrc) { OL.src = t.dataset.olsrc; return draw(); }
    if (t.dataset.olbrowse) return browseSource(t.dataset.olbrowse);
    if (t.dataset.ol === 'readlink') return readLink(ov);
  });
  ov._redraw = draw;
}
function readLink(ov) {
  const box = $('#ollinkres', ov), u = (OL.link || '').trim();
  if (!/^https?:\/\/\S+\.\S+/.test(u)) { box.innerHTML = '<p class="sm" style="color:var(--warn)">That doesn\'t look like a web address. It should start with https://</p>'; return; }
  const direct = /\.(epub|pdf|mobi|azw3|cbz|cbr|fb2|djvu|txt)(\?|$)/i.exec(u);
  box.innerHTML = '<p class="sm muted"><span class="spin"></span> Reading the page…</p>';
  setTimeout(() => {
    const files = direct ? [[u.split('/').pop().split('?')[0], direct[1].toUpperCase(), '3.2 MB']] : [['the-moth-queen-of-brackenhall.epub', 'EPUB', '1.1 MB'], ['the-moth-queen-of-brackenhall.pdf', 'PDF', '4.8 MB'], ['the-moth-queen-of-brackenhall.azw3', 'AZW3', '1.4 MB']];
    box.innerHTML = `<div class="card" style="margin-top:12px"><b class="sm">${direct ? 'A book file' : `Found ${files.length} book files on this page`}</b>${files.map(([n, f, s], i) => `<label class="row"><input type="radio" name="olf" ${i === 0 ? 'checked' : ''}><span class="grow">${esc(n)}<small>${f} · ${s}</small></span>${i === 0 && !direct ? '<span class="pill ok">Best for reading</span>' : ''}</label>`).join('')}
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn pri" data-fget="f5">${ico('dl', 15)}Download and add</button>${direct ? '' : `<button class="btn ghost" data-ol="savesite">${ico('plus', 15)}Save this site as a source</button>`}</div></div>`;
  }, animOn() ? 700 : 150);
}
function browseSource(id) {
  const s = bsById(id), mine = FREE.filter(f => f.src === id), all = mine.length ? mine : FREE.slice(0, 3);
  const secs = s.kind === 'opds' ? ['New', 'Most popular', 'Subjects', 'Authors A–Z'] : s.kind === 'search' ? ['Search'] : ['Newest on the site', 'Collections'];
  let cur = secs[0];
  const ov = sheet(s.n, '<div id="olbr"></div>', {back: () => {}});
  ov.classList.add('olov');
  const draw = () => { $('#olbr', ov).innerHTML = `<p class="sm muted" style="margin:0 0 8px">${esc(BS_KIND[s.kind])} · ${esc(s.d)} · ${esc(s.fmts || 'EPUB, PDF')}</p>
    <div class="views" style="padding:4px 0 10px" role="group">${secs.map(x => `<button class="chip ${x === cur ? 'on' : ''}" data-olsec="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    ${cur === 'Subjects' ? `<div class="olsrcs">${['Fiction', 'Mystery', 'Fantasy', 'Poetry', 'History', 'Science', 'Children\'s', 'Philosophy'].map(g => `<button class="olsrc" data-olsec="New"><span class="grow"><b>${g}</b><small>${20 + g.length * 7} books</small></span>${ico('chevr', 16)}</button>`).join('')}</div>`
    : `<div class="ollist">${all.map(f => `<div class="olrow"><button class="olcv" data-fbook="${f.id}">${cover(f)}</button><button class="grow oltxt" data-fbook="${f.id}"><b>${esc(f.t)}</b><small>${esc(f.a)} · ${f.year}</small><span class="pills">${fmtPills(f)}</span></button><button class="btn sm pri" data-fget="${f.id}">${ico('dl', 15)}Get</button></div>`).join('')}</div>`}`; };
  draw();
  ov.addEventListener('click', e => { const t = e.target.closest('[data-olsec]'); if (t) { cur = t.dataset.olsec; draw(); } });
}

/* ---- one free book: details, then download ---- */
function freeBook(id) {
  const f = freeBy(id), s = bsById(f.src);
  const ov = sheet(f.t, `<div class="imprev"><div class="ic">${cover(f)}</div><div class="grow"><div class="sm muted">${esc(f.a)} · ${f.year} · ${f.pages} pages · ${esc(f.genre)}</div>
      <p style="margin:8px 0">${esc(f.blurb)}</p><div class="pills"><span class="pill acc">${ico('globe', 12)}${esc(s.n)}</span><span class="pill ok">${ico('check', 12)}Free to download</span><span class="pill">Public domain</span></div></div></div>
    <h3 style="margin:16px 0 4px">Format</h3>${f.fmts.map((x, i) => `<label class="row"><input type="radio" name="ffmt" value="${x}" ${i === 0 ? 'checked' : ''}><span class="grow">${x}<small>${x === 'EPUB' || x === 'KEPUB' ? 'Text that reflows to your screen. Best for reading.' : x === 'PDF' ? 'The printed pages as they are' : x === 'CBZ' ? 'Comic pages' : x === 'TXT' ? 'Plain text, no pictures' : x === 'AZW3' ? 'Kindle format' : x === 'DJVU' ? 'Scanned pages' : 'Web page'}</small></span><span class="muted xs">${(f.pages * (x === 'PDF' || x === 'DJVU' ? 14 : x === 'CBZ' ? 190 : 4.2) / 1000).toFixed(1)} MB</span></label>`).join('')}
    ${bsOn(s.id, 'rec') && S.prefs.bs.home ? `<p class="xs muted" style="margin-top:12px">Shown on Home because ${esc(s.n)} is in your recommendations. <button class="linkbtn" data-fhide="${f.id}">Don't show this book</button> · <button class="linkbtn" data-frecoff="${s.id}">Stop recommending from ${esc(s.n)}</button></p>` : ''}`,
    {center: true, foot: `<button class="btn ghost" data-ol="site">Open on ${esc(s.n)}</button><button class="btn pri" data-fget="${f.id}">${ico('dl', 16)}Download and add</button>`});
  ov.classList.add('olov');
}
function getFree(id, btn) {
  const f = freeBy(id), s = bsById(f.src);
  const fmt = ($('input[name="ffmt"]:checked') || {}).value || f.fmts[0];
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Downloading'; }
  setTimeout(() => {
    while ($('#layer > .ov')) closeOv();
    const smp = {t: f.t, a: f.a, c: f.c, pages: f.pages, genre: f.genre, series: null, fmt: fmt === 'KEPUB' ? 'EPUB' : fmt, pub: s.n, year: f.year, moods: [], sf: 'Libre Baskerville', file: f.t.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.' + fmt.toLowerCase(), mb: (f.pages * 4.2 / 1000).toFixed(1), blurb: f.blurb};
    reviewImport(null, smp);
    const top = $$('#layer > .ov').pop(); if (!top) return;
    top.querySelector('.body').insertAdjacentHTML('afterbegin', `<div class="banner" style="margin:0 0 12px">${ico('globe')}<div class="grow sm"><b>Downloaded from ${esc(s.n)}</b> · ${esc(fmt)} · public domain. Check the details, then add it.</div></div>`);
  }, animOn() ? 900 : 200);
}
function recMenu(anchor) {
  menu(anchor, mItems(['Free books on Home', ['sources', 'Choose sources', 'sliders'], ['find', 'Find online for free', 'search'], '-', ['off', 'Hide this section', 'x']]), v => {
    if (v === 'sources') go('prefs-booksrc');
    if (v === 'find') findOnline();
    if (v === 'off') { S.prefs.bs.home = false; save('prefs'); render(true); toast('Free picks hidden from Home', 'Undo', () => { S.prefs.bs.home = true; save('prefs'); render(true); }); }
  });
}

/* ---- Settings › Library & import › Online book sources ---- */
function bsRow(s) {
  const custom = s.id.startsWith('my-');
  return `<div class="row bsrow"><span class="grow"><b>${esc(s.n)}</b><small>${esc(BS_KIND[s.kind])} · ${esc(s.d)}${s.fmts ? ' · ' + esc(s.fmts) : ''}</small>${s.signin ? `<small>${ico('lock', 12)} Signs in as ${esc(s.user || 'you')}</small>` : ''}</span>
    <label class="bstog"><input type="checkbox" class="sw" data-bs="${s.id}:search" ${bsOn(s.id, 'search') ? 'checked' : ''}><small>Search</small></label>
    <label class="bstog"><input type="checkbox" class="sw" data-bs="${s.id}:rec" ${bsOn(s.id, 'rec') ? 'checked' : ''} ${S.prefs.bs.home ? '' : 'disabled'}><small>Recommend</small></label>
    ${custom ? `<button class="ib" data-bsedit="${s.id}" aria-label="Edit ${esc(s.n)}">${ico('edit', 18)}</button>` : ''}</div>`;
}
SETS.booksrc = () => {
  const n = bsSearchOn().length, r = bsRecOn().length;
  return `<p class="sm muted" style="margin:0 0 12px">Where <b>Find online for free</b> looks, and which sources can suggest free books on Home. Turn each one on for searching, recommendations, both or neither. Searches send only what you type.</p>
    ${group('Recommendations', sw('prefs.bs.home', S.prefs.bs.home, 'Show free books on Home', S.prefs.bs.home ? `From ${r} source${r === 1 ? '' : 's'} below, matched to what you read` : 'Off: no free picks on Home, and nothing is fetched for them') + selRow('Pick this format when there\'s a choice', 'prefs.bs.fmt', [['epub', 'EPUB, then PDF'], ['pdf', 'PDF, then EPUB'], ['ask', 'Ask me every time']]))}
    ${group(`Your sources <span class="pill">${S.prefs.bs.custom.length}</span>`, `${S.prefs.bs.custom.map(bsRow).join('') || '<p class="sm muted" style="margin:8px 0">Add a Calibre or Kavita server, your library\'s catalog, or any site you download books or PDFs from.</p>'}
      <div class="row" style="border:0"><button class="btn sm" data-ol="addsrc">${ico('plus', 16)}Add a source</button><span class="muted xs">OPDS catalogs, websites with book or PDF files, or a search address with {query}</span></div>`)}
    ${group(`Free book sites <span class="pill">${n} searched · ${r} recommended</span>`, BSRC.map(bsRow).join(''))}
    <p class="xs muted">Only add sites that let you download their books. FluidLibrary doesn't get around paywalls, sign-ins you don't have, or DRM.</p>`;
};
XSUBP.booksrc = ['booksrc', 'Online book sources', 'globe', 'library', 'Library & import', 'Online book sources', null];
{ const old = SETS.library; SETS.library = () => old().replace('<h3>Other sources</h3>', `<h3>Other sources</h3><div class="row"><span class="grow">Find online for free<small>${bsSearchOn().length} sources searched · ${S.prefs.bs.home ? bsRecOn().length + ' recommended on Home' : 'not shown on Home'}${S.prefs.bs.custom.length ? ' · ' + S.prefs.bs.custom.length + ' of your own' : ''}</small></span><button class="btn sm" data-go="prefs-booksrc">Manage${ico('chevr', 16)}</button></div>`); }

function addBookSource(edit, fromLink) {
  const s = edit ? bsById(edit) : {kind: fromLink ? 'site' : 'opds', n: '', u: fromLink || '', signin: false, user: ''};
  const st = {kind: s.kind, signin: s.signin, how: s.how || 'password', tested: false};
  const ov = sheet(edit ? 'Edit source' : 'Add a source', '<div id="bsa"></div>', {center: true, foot: `${edit ? `<button class="btn ghost danger" data-bsdel>${ico('trash', 16)}Remove</button><span class="grow"></span>` : ''}<button class="btn ghost" data-bstest>Test it</button><button class="btn pri" data-bssave>${edit ? 'Save' : 'Add source'}</button>`});
  const ph = {opds: 'https://my-server.example/opds', site: 'https://example.org/books', search: 'https://example.org/search?q={query}'}[st.kind];
  const draw = () => { const v = id => esc(($('#' + id, ov) || {}).value ?? (id === 'bsn' ? s.n : id === 'bsu' ? s.u || '' : id === 'bsuser' ? s.user || '' : ''));
    $('#bsa', ov).innerHTML = `${seg('bskind', [['opds', 'OPDS catalog'], ['site', 'Website'], ['search', 'Search address']], st.kind, true)}
    <p class="xs muted" style="margin:8px 0">${{opds: 'Calibre, Calibre-Web, Kavita, Komga, Ubooquity, libraries and many book sites publish one. Browse and search it like a store.', site: 'Any site with book or PDF files on its pages, like a PDF hosting site or a free-books blog. FluidLibrary reads the pages you open and lists the files it finds.', search: 'A site\'s search page. Put {query} where the words go; {title}, {author} and {isbn} also work.'}[st.kind]}</p>
    <div style="display:grid;gap:12px"><label class="fld"><span>Name</span><input type="text" id="bsn" value="${v('bsn')}" placeholder="${st.kind === 'opds' ? 'My Calibre server' : 'My favorite PDF site'}"></label>
    <label class="fld"><span>Address</span><input type="url" id="bsu" value="${v('bsu')}" placeholder="${{opds: 'https://my-server.example/opds', site: 'https://example.org/books', search: 'https://example.org/search?q={query}'}[st.kind]}"></label></div>
    ${sw('bs.signin', st.signin, 'This source needs me to sign in')}
    ${st.signin ? `${seg('bshow', [['password', 'Name and password'], ['browser', 'Sign in on the site']], st.how)}
      ${st.how === 'password' ? `<div style="display:grid;gap:12px;margin-top:10px"><label class="fld"><span>User name</span><input type="text" id="bsuser" value="${v('bsuser')}" autocomplete="off"></label><label class="fld"><span>Password <small class="muted">kept encrypted on your devices</small></span><input type="password" id="bspw" autocomplete="off"></label></div>` : '<p class="xs muted" style="margin:8px 0">The site opens in a small browser window the first time. Sign in as usual, and FluidLibrary keeps that sign-in for this source only.</p>'}` : ''}
    ${st.kind !== 'opds' ? `<details class="impmore"><summary>Advanced <small class="muted">for sites that hide their files</small></summary><div style="display:grid;gap:10px;padding:10px 0">
      ${sw('x.bsfollow', true, 'Follow download buttons one page deep', 'Many sites put the file behind a Download page')}
      <label class="fld"><span>Only files whose link contains <small class="muted">optional</small></span><input type="text" placeholder="/download/"></label>
      <label class="fld"><span>File types</span><input type="text" value="epub, pdf, mobi, azw3, cbz, cbr, fb2, djvu, txt"></label></div></details>` : ''}
    ${sw('bs.newsearch', true, 'Search it in Find online for free')}${sw('bs.newrec', st.kind === 'opds', 'Recommend its books on Home', st.kind === 'opds' ? '' : 'Works when the site lists new books')}
    <div id="bsres"></div>`; };
  draw();
  ov.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    const sg = t.closest('[data-seg]');
    if (sg && sg.dataset.seg === 'bskind') { st.kind = t.dataset.v; return draw(); }
    if (sg && sg.dataset.seg === 'bshow') { st.how = t.dataset.v; return draw(); }
    if (t.dataset.bstest != null) { const box = $('#bsres', ov); box.innerHTML = '<p class="sm muted"><span class="spin"></span> Trying it…</p>'; setTimeout(() => { box.innerHTML = `<div class="card sm" style="margin-top:10px">${ico('check', 16)} ${st.kind === 'opds' ? 'Found an OPDS catalog: 4 sections, 1,240 books' + (st.signin ? ', signed in' : '') : st.kind === 'site' ? 'Read the page: 14 book files (11 PDF, 3 EPUB) and 2 download pages' : 'Searched for “lantern”: 9 results with downloads'}.</div>`; }, animOn() ? 700 : 150); return; }
    if (t.dataset.bsdel != null) { const prev = S.prefs.bs.custom.slice(); S.prefs.bs.custom = S.prefs.bs.custom.filter(x => x.id !== edit); save('prefs'); closeOv(ov); render(true); return toast(`${s.n} removed`, 'Undo', () => { S.prefs.bs.custom = prev; save('prefs'); render(true); }); }
    if (t.dataset.bssave != null) {
      const n = $('#bsn', ov).value.trim() || (st.kind === 'opds' ? 'My catalog' : 'My source'), u = $('#bsu', ov).value.trim(), user = ($('#bsuser', ov) || {}).value || '';
      const host = (u.match(/^https?:\/\/([^/]+)/) || [])[1] || '';
      const ns = {id: edit || 'my-' + uid(), n, u, kind: st.kind, d: host || 'Your source', fmts: '', signin: st.signin, how: st.how, user};
      const srch = $('[data-sw="bs.newsearch"]', ov).checked, rec = $('[data-sw="bs.newrec"]', ov).checked;
      S.prefs.bs.custom = edit ? S.prefs.bs.custom.map(x => x.id === edit ? ns : x) : S.prefs.bs.custom.concat(ns);
      S.prefs.bs.on[ns.id] = {search: srch, rec}; save('prefs'); closeOv(ov); render(true);
      toast(edit ? `${n} saved` : `${n} added${srch ? ' to Find online for free' : ''}`);
    }
  });
  ov.addEventListener('change', e => { if (e.target.dataset.sw === 'bs.signin') { e.stopPropagation(); st.signin = e.target.checked; draw(); } else if (e.target.dataset.sw && e.target.dataset.sw.startsWith('bs.')) e.stopPropagation(); }, true);
  if (edit) setTimeout(() => { const n = $('[data-sw="bs.newsearch"]', ov), r = $('[data-sw="bs.newrec"]', ov); if (n) n.checked = bsOn(edit, 'search'); if (r) r.checked = bsOn(edit, 'rec'); });
}

/* ---- where it starts: Add books, the empty library, search everything ---- */
function onlineCard() {
  return `<div class="scancard olcard"><span class="scicon">${ico('globe', 24)}</span><span class="grow"><b>Find online for free</b><small>Search Standard Ebooks, Project Gutenberg and ${Math.max(0, bsSearchOn().length - 2)} more free sources, your own sources, or paste a link to any book or PDF.</small></span><button class="btn sm pri" data-ol="find">${ico('search', 15)}Search</button></div>`;
}
{ const old = importSheet; importSheet = function () { old(); const top = $$('#layer > .ov').pop(); const sc = top && top.querySelector('.scancard'); if (sc) sc.insertAdjacentHTML('beforebegin', onlineCard()); }; }

/* ---- wiring ---- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-ol],[data-fbook],[data-fget],[data-fhide],[data-frecoff],[data-bsedit]'); if (!t) return;
  const d = t.dataset;
  if (d.fget) return getFree(d.fget, t);
  if (d.fbook) return freeBook(d.fbook);
  if (d.fhide) { S.prefs.bs.hidden = (S.prefs.bs.hidden || []).concat(d.fhide); save('prefs'); closeOv(); render(true); return toast('That book won\'t be suggested again', 'Undo', () => { S.prefs.bs.hidden = S.prefs.bs.hidden.filter(x => x !== d.fhide); save('prefs'); render(true); }); }
  if (d.frecoff) { S.prefs.bs.on[d.frecoff].rec = false; save('prefs'); closeOv(); render(true); return toast(`No more suggestions from ${bsById(d.frecoff).n}`, 'Undo', () => { S.prefs.bs.on[d.frecoff].rec = true; save('prefs'); render(true); }); }
  if (d.bsedit) return addBookSource(d.bsedit);
  const a = d.ol;
  if (a === 'find') { while ($('#layer > .ov')) closeOv(); return findOnline(); }
  if (a === 'recmenu') return recMenu(t);
  if (a === 'manage') { while ($('#layer > .ov')) closeOv(); return go('prefs-booksrc'); }
  if (a === 'addsrc') return addBookSource();
  if (a === 'savesite') return addBookSource(null, OL.link);
  if (a === 'site') return toast('Opens the book\'s page on the site in your browser');
});
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset && t.dataset.sw === 'prefs.bs.home') return setTimeout(() => render(true));
  if (!t.dataset || !t.dataset.bs) return;
  const [id, k] = t.dataset.bs.split(':'); S.prefs.bs.on[id] = Object.assign({}, S.prefs.bs.on[id], {[k]: t.checked}); save('prefs');
  const s = bsById(id); toast(`${s.n}: ${k === 'search' ? (t.checked ? 'searched' : 'not searched') : (t.checked ? 'recommended on Home' : 'not recommended')}`);
});
