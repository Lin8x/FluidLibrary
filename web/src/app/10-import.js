/* ---------- adding books ---------- */
function importSheet() {
  sheet('Add books', `<div class="drop" id="drop" style="text-align:center;margin:10px 0">${ico('dl', 30)}<p style="margin:8px 0"><b>Drop files here</b><br><span class="muted sm">EPUB, PDF, Word, CBZ, FB2 and TXT</span></p><button class="btn pri" data-act="pick">${ico('plus', 18)}Choose files</button></div>
    ${scanCard()}
    ${onlineCard()}
    <p class="muted sm">Books are copied into FluidLibrary's own storage on this device. Nothing is uploaded, and the original files stay where they are.</p>
    <p class="muted xs">MOBI, AZW3 and CBR can't be opened yet: convert them to EPUB or CBZ first (Calibre does this for free). Books with DRM can't be opened.</p>`);
}
async function pickBooks() { const fs = await API.pickFiles(API.ACCEPT); if (fs.length) importFiles(fs); }

// One file: show each step, then a review screen. Several: add them all with what's in the files.
async function importFiles(files) {
  files = [...files]; while ($('#layer > .ov')) closeOv();
  // FluidLibrary books someone shared: the book and everything that came with it
  for (const f of files.filter(isFlbook)) { try { await importFlbook(f); } catch (e) { toast("Couldn't open " + f.name + ': ' + friendlyErr(e)); } }
  files = files.filter(f => !isFlbook(f)); if (!files.length) return;
  if (files.length === 1) return importOne(files[0]);
  S.importing = {done: 0, total: files.length}; render(true);
  let added = 0, dup = 0; const fails = [];
  for (const f of files) {
    try { const imp = await API.readFile(f); if (imp.duplicate) dup++; else { await API.addImported(imp); added++; } }
    catch (e) { fails.push(f.name + ': ' + friendlyErr(e)); }
    S.importing.done++; if (S.view === 'library' || S.view === 'home') render(true);
  }
  S.importing = null; loadData(); render(true);
  toast(`${added} book${added === 1 ? '' : 's'} added${dup ? `, ${dup} already in your library` : ''}${fails.length ? `, ${fails.length} couldn't be read` : ''}`, fails.length ? 'Details' : 'Show', () => fails.length ? sheet("Files that couldn't be added", fails.map(x => `<p class="sm">${esc(x)}</p>`).join(''), {center: true}) : go('library'));
}
const friendlyErr = e => { const m = String(e && e.message || e); return m === 'pdf' ? 'PDF reading failed' : m; };
async function importOne(f) {
  const steps = [['Reading the file', `${f.name} · ${fmtSize(f.size)}`], ['Finding the cover and details inside', 'Title, author, series, description'], ['Checking your library', 'So the same book isn\'t added twice']];
  const ov = sheet('Adding 1 book', `<div class="impfile">${ico('book', 22)}<span class="grow"><b>${esc(f.name)}</b><br><span class="muted sm">${fmtSize(f.size)}</span></span></div><div class="impsteps">${steps.map(([a, b]) => `<div class="st"><i></i><span><b>${a}</b><br><small class="muted">${esc(b)}</small></span></div>`).join('')}</div>`);
  const els = $$('.impsteps .st', ov); const mark = (k, st) => els[k] && (els[k].className = 'st ' + st);
  mark(0, 'run');
  let imp;
  try { await new Promise(r => setTimeout(r, 30)); imp = await API.readFile(f); }
  catch (e) { mark(0, 'err'); els[0].querySelector('small').textContent = friendlyErr(e); return; }
  mark(0, 'done'); mark(1, 'run'); await new Promise(r => setTimeout(r, animOn() ? 250 : 0)); mark(1, 'done'); mark(2, 'run'); await new Promise(r => setTimeout(r, animOn() ? 200 : 0));
  if (imp.duplicate) { mark(2, 'done'); els[2].querySelector('small').textContent = 'This book is already in your library'; ov.querySelector('.body').insertAdjacentHTML('beforeend', `<div style="display:flex;gap:8px;margin-top:12px"><button class="btn pri" data-dupopen>Open it</button></div>`); ov.querySelector('[data-dupopen]').onclick = () => { closeOv(ov); go('book-' + imp.duplicate); }; return; }
  mark(2, 'done'); if (ov.isConnected) reviewImport(ov, imp);
}

const META_SRC = {openlibrary: 'Open Library', google: 'Google Books', isbn: 'ISBN lookup'};
const LANGS = ['', 'en', 'es', 'fr', 'de', 'it', 'pt', 'nl', 'ja', 'zh', 'ko', 'ru', 'ar'];
const LANGN = {'': 'Not set', en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian', pt: 'Portuguese', nl: 'Dutch', ja: 'Japanese', zh: 'Chinese', ko: 'Korean', ru: 'Russian', ar: 'Arabic'};
// Go to a page, then do something once the page has rendered (the route change would otherwise close a reader opened too early).
function goThen(h, fn) { if (location.hash === '#' + h) { route(); fn(); return; } addEventListener('hashchange', () => setTimeout(fn, 0), {once: true}); location.hash = h; }
// A plain object with the details the review and lookup screens edit.
function draftFrom(m, extra = {}) {
  return Object.assign({t: m.title || '', authors: (m.authors || []).slice(), series: m.series ? [m.series, m.series_index || 1] : null, pub: m.publisher || '', year: m.year || '', pages: m.pages || 0, isbn: m.isbn || '', lang: (m.language || '').slice(0, 2).toLowerCase(), blurb: m.description || '', tags: (m.subjects || m.tags || []).map(x => String(x).toLowerCase()).slice(0, 8)}, extra);
}
function draftPatch(d) {
  return {title: d.t, authors: d.authors, series: d.series ? d.series[0] : null, series_index: d.series ? d.series[1] : null, publisher: d.pub, year: +d.year || null, pages: +d.pages || undefined, isbn: d.isbn, language: d.lang, description: d.blurb, tags: d.tags, ...(d.cover ? {cover: d.cover, colors: d.colors} : {})};
}

// Review screen after a file is read: edit anything, and check the details online before adding.
// x (optional, from the scanner): a category to start with, where the book came from, and what to do once it's added.
function reviewImport(prev, imp, x = {}) {
  closeOv(prev);
  const b = draftFrom(imp.meta, {fmt: imp.format, c: imp.colors, img: imp.cover, cover: imp.cover, colors: imp.colors, genre: x.genre || API.guessGenre(imp.meta.subjects, imp.format), _status: 'unread'});
  b._src = {t: 'file', a: 'file', blurb: b.blurb ? 'file' : null, series: b.series ? 'file' : null, pub: b.pub ? 'file' : null, year: b.year ? 'file' : null, isbn: b.isbn ? 'file' : null, c: imp.cover ? 'file' : null};
  const ov = sheet('Check the details', '<div id="impb"></div>', {foot: `${imp.format !== 'CBZ' ? `<button class="btn" data-impadd="read">${ico('book', 18)}Add and start reading</button>` : `<button class="btn" data-impadd="read">${ico('book', 18)}Add and read</button>`}<button class="btn pri" data-impadd="add">Add to library</button>`});
  const srcTag = k => { const v = b._src[k]; return v ? `<small class="srct ${v === 'you' ? 'you' : v === 'file' ? '' : 'on'}">${v === 'file' ? 'from the file' : v === 'you' ? 'edited by you' : 'from ' + v}</small>` : ''; };
  const sync = () => $$('[data-imp]', ov).forEach(i => {
    const k = i.dataset.imp, v = i.value;
    if (k === 'status') b._status = v;
    else if (k === 'a') b.authors = v.split(',').map(x => x.trim()).filter(Boolean);
    else if (k === 'series') b.series = v.trim() ? [v.trim(), (b.series && b.series[1]) || 1] : null;
    else if (k === 'sno') { if (b.series) b.series[1] = +v || 1; }
    else if (k === 'year' || k === 'pages') b[k] = +v || '';
    else if (k === 'tagstr') b.tags = v.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
    else b[k] = v;
  });
  const draw = () => {
    const shown = {t: b.t || 'Untitled', a: b.authors.join(', '), c: b.colors, img: b.cover, fmt: b.fmt};
    $('#impb', ov).innerHTML = `<div class="imprev"><div class="ic">${cover(shown)}${b._hiCover ? '<span class="pill hi">New cover</span>' : ''}</div><div class="grow" style="display:grid;gap:8px">
      <label class="fl"><span>Title ${srcTag('t')}</span><input type="text" value="${esc(b.t)}" data-imp="t"></label><label class="fl"><span>Author ${srcTag('a')}</span><input type="text" value="${esc(b.authors.join(', '))}" data-imp="a" placeholder="Unknown author"></label>
      <div class="pills">${b.series ? `<span class="pill">${esc(b.series[0])} #${b.series[1]}</span>` : ''}<span class="pill">${b.fmt}</span>${b.pages ? `<span class="pill">${b.pages} pages</span>` : ''}${b.year ? `<span class="pill">${b.year}</span>` : ''}<span class="pill">${fmtSize(imp.size)}</span>${imp.format === 'PDF' && !imp.meta.hasText ? '<span class="pill warn">Scanned pages</span>' : ''}${imp.meta.incomplete ? '<span class="pill warn">Incomplete file</span>' : ''}</div></div></div>
      ${imp.meta.incomplete ? `<div class="metacard warn">${ico('shield', 20)}<span class="grow"><b>This file is incomplete</b><small>It looks like it didn't finish downloading, so some of the book is missing. You can still add it and read what's there, but download it again to get the whole book.</small></span></div>` : ''}
      <div class="metacard ${b._checked ? 'ok' : ''}">${ico('globe', 20)}<span class="grow"><b>${b._checked ? 'Checked on ' + META_SRC[b._checked] : 'Details from the file'}</b><small>${b._checked ? 'You picked which details to use. Look again any time.' : 'Search online to fill gaps, fix a wrong title or get a better cover. You pick what changes.'}</small></span><button class="btn sm ${b._checked ? 'ghost' : 'pri'}" data-impmeta>${ico('search', 16)}${b._checked ? 'Search again' : 'Check online'}</button></div>
      <label class="fl"><span>Description ${srcTag('blurb')}</span><textarea rows="4" data-imp="blurb">${esc(b.blurb)}</textarea></label>
      <details class="impmore"><summary>More details <small class="muted">series, publisher, year, ISBN, language, tags</small></summary>
        <div class="impgrid">
          <label class="fl wide"><span>Series ${srcTag('series')}</span><input type="text" value="${esc(b.series ? b.series[0] : '')}" placeholder="Not part of a series" data-imp="series"></label>
          <label class="fl"><span>Number</span><input type="number" min="0" step="any" value="${b.series ? b.series[1] : ''}" data-imp="sno"></label>
          <label class="fl wide"><span>Publisher ${srcTag('pub')}</span><input type="text" value="${esc(b.pub)}" data-imp="pub"></label>
          <label class="fl"><span>Year ${srcTag('year')}</span><input type="number" value="${esc(b.year)}" data-imp="year"></label>
          <label class="fl"><span>Pages</span><input type="number" value="${esc(b.pages)}" data-imp="pages"></label>
          <label class="fl wide"><span>ISBN ${srcTag('isbn')}</span><input type="text" value="${esc(b.isbn)}" data-imp="isbn"></label>
          <label class="fl"><span>Language</span><select data-imp="lang">${LANGS.concat(LANGS.includes(b.lang) ? [] : [b.lang]).map(l => `<option value="${esc(l)}" ${l === b.lang ? 'selected' : ''}>${esc(LANGN[l] || l)}</option>`).join('')}</select></label>
          <label class="fl full"><span>Tags <small class="muted">separate with commas</small></span><input type="text" value="${esc(b.tags.join(', '))}" data-imp="tagstr"></label>
        </div></details>
      <div class="row"><span class="grow">Category</span>${categorySelect('data-imp="genre" style="width:auto;max-width:200px"', b.genre)}</div>
      <div class="row"><span class="grow">Put it on</span><select data-imp="status" style="width:auto">${[['unread','Not started'],['reading','Currently reading'],['wish','Wishlist'],['finished','Finished']].map(([v, l]) => `<option value="${v}" ${b._status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <p class="xs muted">The file is copied into your library and stays on this device. A search only sends the title, author or ISBN.</p>`;
  };
  draw();
  ov.addEventListener('input', e => { const k = e.target.dataset.imp; if (k && b._src[k] !== undefined && k !== 'status') { b._src[k] = 'you'; const st = e.target.closest('.fl') && e.target.closest('.fl').querySelector('.srct'); if (st) { st.className = 'srct you'; st.textContent = 'edited by you'; } } });
  ov.addEventListener('click', e => { if (e.target.closest('[data-impmeta]')) { sync(); metaSearch(b, () => draw()); } });
  ov.querySelector('.foot').onclick = async e => {
    const btn = e.target.closest('[data-impadd]'); if (!btn) return;
    sync(); btn.disabled = true;
    const patch = Object.assign(draftPatch(b), {genre: b.genre || 'Uncategorized', status: b._status, src: (x.src || 'From the book file') + (b._checked ? ', checked on ' + META_SRC[b._checked] : '')});
    if (b._status === 'finished') { patch.finished = Date.now(); patch.progress = 1; }
    let id; try { id = await API.addImported(imp, patch); } catch (err) { btn.disabled = false; return toast(friendlyErr(err)); }
    loadData(); closeOv(ov); if (x.onAdded) x.onAdded(id);
    // Already reading it (in print or another app): set your place and the time you've spent before going on.
    if (b._status === 'reading') { goThen('book-' + id, () => progressSheet(byId(id), {start: true, after: btn.dataset.impadd === 'read' ? () => openReader(byId(id)) : () => render(true)})); return; }
    if (btn.dataset.impadd === 'read') { goThen('book-' + id, () => openReader(byId(id))); toast(`“${b.t}” added. Enjoy!`); }
    else { go('book-' + id); toast(`“${b.t}” added to your library`, 'Show on shelf', () => { S.lib.layout = 'shelf'; S.lib.sv = 'all'; save('lib'); go('library'); }); }
  };
}

// Details for a book already in the library, from Open Library or Google Books.
function fetchMeta(id) {
  const x = byId(id); if (!x) return;
  const d = draftFrom({title: x.t, authors: x.authors, series: x.series && x.series[0], series_index: x.series && x.series[1], publisher: x.pub, year: x.year, pages: x.pages, isbn: x.isbn, language: x.lang, description: x.blurb, tags: x.tags}, {c: x.c, img: x.img, fmt: x.fmt});
  d._src = x.src === 'Edited by you' ? {t: 'you', a: 'you', blurb: 'you'} : {};
  while ($('#layer > .ov')) closeOv();
  metaSearch(d, ks => {
    if (!ks || !ks.length) return;
    const patch = draftPatch(d), out = {};
    const map = {t: 'title', a: 'authors', series: ['series', 'series_index'], pub: 'publisher', year: 'year', pages: 'pages', isbn: 'isbn', lang: 'language', blurb: 'description', tags: 'tags', c: ['cover', 'colors']};
    ks.forEach(k => [].concat(map[k] || []).forEach(f => { if (patch[f] !== undefined) out[f] = patch[f]; }));
    out.src = 'Checked on ' + META_SRC[d._checked];
    API.call('put', {kind: 'book', id, patch: out}); loadBooks(); render(true);
  });
}

// Search a source, pick the right match, then tick which details to use.
async function olSearch(q, isbn) {
  const F = 'key,title,author_name,first_publish_year,publisher,isbn,number_of_pages_median,cover_i,subject,language,series,edition_count';
  const j = await API.getJSON(`https://openlibrary.org/search.json?${isbn ? 'isbn=' + encodeURIComponent(isbn) : 'q=' + encodeURIComponent(q)}&fields=${F}&limit=8`);
  return (j.docs || []).map(o => ({t: o.title || '', authors: o.author_name || [], pub: (o.publisher || [])[0] || '', year: o.first_publish_year || '', pages: o.number_of_pages_median || 0,
    isbn: (o.isbn || []).find(i => i.length === 13) || (o.isbn || [])[0] || '', lang: ({eng: 'en', spa: 'es', fre: 'fr', ger: 'de', ita: 'it', por: 'pt', dut: 'nl', jpn: 'ja', chi: 'zh', kor: 'ko', rus: 'ru', ara: 'ar'})[(o.language || [])[0]] || '',
    tags: (o.subject || []).slice(0, 6).map(s => s.toLowerCase()), coverUrl: o.cover_i ? `https://covers.openlibrary.org/b/id/${o.cover_i}-L.jpg` : '', work: o.key, series: o.series && o.series[0] ? [o.series[0], 1] : null, blurb: ''}));
}
async function gbSearch(q, isbn) {
  const j = await API.getJSON(`https://www.googleapis.com/books/v1/volumes?q=${isbn ? 'isbn:' + encodeURIComponent(isbn) : encodeURIComponent(q)}&maxResults=8&printType=books`);
  return (j.items || []).map(it => { const v = it.volumeInfo || {}; const ids = v.industryIdentifiers || [];
    return {t: v.title + (v.subtitle ? ': ' + v.subtitle : ''), authors: v.authors || [], pub: v.publisher || '', year: (v.publishedDate || '').slice(0, 4), pages: v.pageCount || 0, isbn: (ids.find(i => i.type === 'ISBN_13') || ids[0] || {}).identifier || '', lang: v.language || '',
      tags: (v.categories || []).map(s => s.toLowerCase()), coverUrl: v.imageLinks ? (v.imageLinks.thumbnail || v.imageLinks.smallThumbnail || '').replace('http://', 'https://').replace('&edge=curl', '') : '', blurb: (v.description || '').replace(/<[^>]+>/g, ''), series: null}; });
}
async function fillDetails(c) {
  if (c.work && !c.blurb) { try { const w = await API.getJSON(`https://openlibrary.org${c.work}.json`); const desc = typeof w.description === 'string' ? w.description : w.description && w.description.value; if (desc) c.blurb = desc.replace(/\r/g, '').split(/\n-{3,}|\n\(\[source\]/)[0].trim(); } catch {} }
  if (c.coverUrl && !c.cover) { try { const r = await fetch(c.coverUrl, {referrerPolicy: 'no-referrer'}); if (r.ok) { const bl = await r.blob(); if (bl.size > 1200) { const cv = await API.coverFrom(bl); if (cv) { c.cover = cv.url; c.colors = cv.colors; } } } } catch {} }
  return c;
}
function metaSearch(b, done) {
  let src = S.prefs.metaSrc === 'google' ? 'google' : 'openlibrary', q = [b.t, (b.authors || [])[0]].filter(Boolean).join(' '), pick = null, cands = [];
  const ov = sheet('Find details online', '<div id="msb"></div>', {center: true});
  ov.classList.add('metaov');
  const resHTML = () => `<div class="brtools"><label class="search">${ico('search', 18)}<input id="mq" type="search" value="${esc(src === 'isbn' ? b.isbn : q)}" aria-label="${src === 'isbn' ? 'ISBN' : 'Title and author'}" placeholder="${src === 'isbn' ? 'ISBN' : 'Title and author'}"></label><button class="btn sm" data-mgo>Search</button></div>
    <div class="seg wide" role="group" aria-label="Where to look">${Object.entries(META_SRC).map(([k, l]) => `<button type="button" data-msrc="${k}" class="${src === k ? 'on' : ''}" aria-pressed="${src === k}">${l}</button>`).join('')}</div>
    <div id="mres"><div class="msearching"><span class="spin"></span>Searching ${META_SRC[src]}…</div></div>
    <p class="xs muted" style="margin-top:12px">Only what's in the search box is sent. Change the default source in Settings › Library.</p>`;
  const list = () => {
    const box = $('#mres', ov); if (!box) return;
    if (!cands.length) { box.innerHTML = `<p class="sm muted" style="margin:14px 0">No matches on ${META_SRC[src]}. Try fewer words, or another source.</p>`; return; }
    box.innerHTML = `<p class="sm muted" style="margin:10px 0 6px">${cands.length} result${cands.length > 1 ? 's' : ''} on ${src === 'isbn' ? 'Open Library' : META_SRC[src]}</p>` + cands.map((c, i) => `<button class="mcand" data-mpick="${i}"><div class="cv xs ${c.coverUrl ? 'img' : ''}" style="background:${(b.c || ['#444'])[0]}">${c.coverUrl ? `<img src="${esc(c.coverUrl.replace('-L.jpg', '-S.jpg'))}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</div><span class="grow"><b>${esc(c.t)}</b><small>${esc([c.authors.join(', '), c.pub, c.year, c.pages ? c.pages + ' pages' : ''].filter(Boolean).join(' · '))}</small></span><span class="mscore ${i === 0 ? 'hi' : ''}">${i === 0 ? 'Best match' : 'Match ' + (i + 1)}</span></button>`).join('');
  };
  const search = async () => {
    $('#msb', ov).innerHTML = resHTML();
    try { const isbn = src === 'isbn' ? (b.isbn || '').replace(/[^\dXx]/g, '') : ''; if (src === 'isbn' && !isbn) { cands = []; $('#mres', ov).innerHTML = '<p class="sm muted" style="margin:14px 0">This book has no ISBN yet. Type one above.</p>'; return; }
      cands = src === 'google' ? await gbSearch(q) : await olSearch(q, isbn); }
    catch (e) { cands = []; const box = $('#mres', ov); if (box) box.innerHTML = `<p class="sm" style="margin:14px 0">Couldn't reach ${META_SRC[src]}: ${esc(e.message || e)}. Check your connection, or try again.</p>`; return; }
    if (ov.isConnected) list();
  };
  const FIELDS = [['t', 'Title'], ['a', 'Author'], ['series', 'Series'], ['c', 'Cover'], ['blurb', 'Description'], ['pub', 'Publisher'], ['year', 'Year'], ['pages', 'Pages'], ['isbn', 'ISBN'], ['lang', 'Language'], ['tags', 'Subjects']];
  const val = (o, k) => k === 'a' ? (o.authors || []) : o[k];
  const show = (k, v) => k === 'series' ? (v ? v[0] + ' #' + v[1] : 'None') : k === 'a' ? (v.join(', ') || 'None') : k === 'tags' ? (v || []).join(', ') : k === 'lang' ? (LANGN[v] || v || 'Not set') : k === 'blurb' ? (String(v || '').length > 110 ? String(v).slice(0, 110) + '…' : v || 'None') : String(v || '·');
  const compare = c => {
    pick = c;
    $('#msb', ov).innerHTML = `<button class="btn sm ghost" data-mback>${ico('chevl', 16)}Back to results</button>
      <p class="sm muted" style="margin:10px 0 4px">Tick what to use. Anything you typed yourself starts unticked.</p>
      <div class="mcmp">${FIELDS.map(([k, l]) => {
        if (k === 'c' && !c.cover) return '';
        const now = val(b, k), nw = val(c, k), empty = k !== 'c' && (nw == null || nw === '' || (Array.isArray(nw) && !nw.length));
        if (empty) return '';
        const same = k !== 'c' && JSON.stringify(now) === JSON.stringify(nw), mine = b._src && b._src[k] === 'you', blank = !now || (Array.isArray(now) && !now.length);
        return `<label class="row mrow ${same ? 'same' : ''}"><input type="checkbox" data-mf="${k}" ${same || (mine && !blank) ? '' : 'checked'} ${same ? 'disabled' : ''}><span class="grow"><b>${l}</b>${mine ? ' <span class="pill warn">You typed this</span>' : ''}${same ? '<small>Same as now</small>' : k === 'c' ? `<span class="mcov">${cover(Object.assign({t: b.t, a: (b.authors || []).join(', '), fmt: b.fmt}, {c: b.colors || b.c || ['#555', '#777', '#fff'], img: b.cover || b.img}), 'xs')}${ico('chevr', 16)}${cover({t: c.t, a: '', c: c.colors || ['#555', '#777', '#fff'], img: c.cover, fmt: b.fmt}, 'xs')}<small>New cover from ${src === 'google' ? 'Google Books' : 'Open Library'}</small></span>` : `<small class="mnow">Now: ${esc(show(k, now))}</small><small class="mnew">New: ${esc(show(k, nw))}</small>`}</span></label>`;
      }).join('') || '<p class="muted sm">This match has nothing new for this book.</p>'}</div>
      <div class="mfoot"><button class="btn ghost" data-mnone>Keep everything</button><button class="btn pri" data-mapply>Use ticked details</button></div>`;
  };
  ov.addEventListener('click', async e => {
    const t = e.target;
    if (t.closest('[data-msrc]')) { src = t.closest('[data-msrc]').dataset.msrc; return search(); }
    if (t.closest('[data-mgo]')) { const v = $('#mq', ov).value.trim(); if (src === 'isbn') b.isbn = v || b.isbn; else q = v || q; return search(); }
    if (t.closest('[data-mpick]')) { const c = cands[+t.closest('[data-mpick]').dataset.mpick]; $('#mres', ov).innerHTML = `<div class="msearching"><span class="spin"></span>Getting the details…</div>`; await fillDetails(c); if (ov.isConnected) compare(c); return; }
    if (t.closest('[data-mback]')) { $('#msb', ov).innerHTML = resHTML(); return list(); }
    if (t.closest('[data-mnone]')) { closeOv(ov); b._checked = src; done([]); return toast('Kept your details'); }
    if (t.closest('[data-mapply]')) {
      const ks = $$('[data-mf]', ov).filter(x => x.checked).map(x => x.dataset.mf);
      ks.forEach(k => { if (k === 'c') { b.cover = pick.cover; b.colors = pick.colors; b.img = pick.cover; b.c = pick.colors; b._hiCover = true; } else if (k === 'a') b.authors = pick.authors.slice(); else b[k] = Array.isArray(pick[k]) ? pick[k].slice() : pick[k]; if (b._src) b._src[k] = src === 'google' ? 'Google Books' : 'Open Library'; });
      b._checked = src; closeOv(ov); done(ks);
      toast(ks.length ? `Updated ${ks.length} detail${ks.length > 1 ? 's' : ''} from ${src === 'google' ? 'Google Books' : 'Open Library'}` : 'Nothing changed');
    }
  });
  ov.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'mq') { e.preventDefault(); $('[data-mgo]', ov).click(); } });
  search();
}
