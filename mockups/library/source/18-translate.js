/* ---------- round 13: translate books automatically ---------- */
// Books can be read translated into another language. It works on reflowed text only (EPUB, MOBI/AZW3,
// FB2, DOCX, TXT, and PDFs in Reflowed text), never on original PDF pages, scanned pages without text,
// or comics, whose words are part of the pictures.
// Two levels, like the other settings:
//  - Per book: nothing happens until you say what language the book is in AND what to translate it into.
//  - Global (Settings › Dictionaries & translation): "Translate books automatically" into one language,
//    from any other language or only the ones you pick. Books with no language set are left alone.
//  A book's own choice (translate it, or "never translate this book") always wins over the global one.
// Translation runs on the device by default (offline language packs, nothing leaves the device). A
// LibreTranslate server of your own or a DeepL key are optional. The text is translated a little ahead
// of where you are reading and kept, so it's only done once. Highlights and notes are pinned to the
// original sentence, so they stay put when you switch back to the original.
// Only Spanish and French have sample text in the mockup (the same samples side by side uses).

const TLANGS = [['en', 'English'], ['es', 'Spanish'], ['fr', 'French'], ['de', 'German'], ['it', 'Italian'], ['pt', 'Portuguese'], ['nl', 'Dutch'], ['pl', 'Polish'], ['cs', 'Czech'], ['ru', 'Russian'], ['uk', 'Ukrainian'], ['tr', 'Turkish'], ['ar', 'Arabic'], ['fa', 'Persian'], ['hi', 'Hindi'], ['ja', 'Japanese'], ['ko', 'Korean'], ['zh', 'Chinese']];
const langName = c => (TLANGS.find(l => l[0] === c) || [c, c])[1];
const langCode = n => { const l = TLANGS.find(x => x[1].toLowerCase() === String(n || '').toLowerCase() || x[0] === n); return l ? l[0] : null; };
const packMB = (a, b) => 14 + ((a.charCodeAt(0) + b.charCodeAt(1)) % 9) * 2;
// made-up library facts for the demo: one book in French, one with no language in its file
books.forEach(b => { if (b.id === 17) b.lang = ''; if (b.id === 12) b.lang = 'French'; });
if (!S.prefs.tr) S.prefs.tr = {auto: false, to: 'en', from: 'any', only: ['fr', 'es'], show: 'replace', eng: 'device', server: '', packs: ['en-es', 'fr-en']};
S.trBook = store.get('trBook', {5: {mode: 'off'}});
const saveTr = () => { store.set('trBook', S.trBook); save('prefs'); };

// What a book is translated from and into right now, or why not.
function trFor(b) {
  if (!b) return {why: 'none'};
  if (b.fmt === 'CBZ') return {why: 'comic'};
  const own = S.trBook[b.id], g = S.prefs.tr;
  if (own && own.mode === 'off') return {why: 'bookoff'};
  if (own && own.mode === 'on') return {from: own.from, to: own.to, src: 'book', show: own.show || g.show};
  if (!g.auto) return {why: 'globaloff'};
  const from = langCode(b.lang);
  if (!from) return {why: 'nolang'};
  if (from === g.to) return {why: 'same'};
  if (g.from === 'only' && !g.only.includes(from)) return {why: 'notlisted', from};
  return {from, to: g.to, src: 'global', show: g.show};
}
const trWhy = {comic: 'Comics and manga can\'t be translated: their words are part of the pictures.', bookoff: 'Never translated (this book\'s own choice)', globaloff: 'Off', nolang: 'Off: the book\'s language isn\'t set', same: 'Off: already in your language', notlisted: 'Off: its language isn\'t on your list'};
const trLabel = t => t.to ? `${langName(t.from)} → ${langName(t.to)}${t.src === 'book' ? ' (this book)' : ' (everywhere)'}` : trWhy[t.why] || 'Off';
const hasSample = c => c === 'es' || c === 'fr';

/* ---- the reader: translated text ---- */
{ const old = textHTML; textHTML = function () {
  const t = trFor(R.b), base = old();
  if (!t.to || isOrig() || !hasText(R.b)) return base;
  if (R.trOrig) return `<div class="trbar">${ico('translate', 16)}<span class="grow">Showing the original ${esc(langName(t.from))}</span><button class="btn sm" data-tr="showtr">Show ${esc(langName(t.to))}</button></div>` + base;
  const bar = `<div class="trbar">${ico('translate', 16)}<span class="grow">Translated from ${esc(langName(t.from))} into ${esc(langName(t.to))}<small>${S.prefs.tr.eng === 'device' ? 'On this device' : S.prefs.tr.eng === 'server' ? 'Your translation server' : 'DeepL'} · ${t.src === 'book' ? 'this book\'s setting' : 'your setting for every book'}</small></span><button class="btn sm" data-tr="showorig">Original</button><button class="ib" data-tr="book" aria-label="Translation settings for this book">${ico('gear', 16)}</button></div>`;
  if (!hasSample(t.to)) return bar + `<p class="trnote">The mockup only has sample text in Spanish and French. In the app this page is in ${esc(langName(t.to))}.</p>` + base;
  const tr = TRANS[t.to].paras; let si = 0, wi = 100000, k = 0; // highlights stay on the original words (word numbers past the original's)
  return bar + CH.map(p => {
    const q = tr[k++];
    if (Array.isArray(p)) return `<h2 class="chstart">${esc(q ? q[1] : p[1])}</h2>`;
    const txt = q || p, sents = txt.match(/[^.!?]+[.!?]+["”»]?\s*|[^.!?]+$/g) || [txt];
    return `<p class="${q ? '' : 'trpend'}" ${q ? '' : 'title="Translating…"'}>` + sents.map(s => `<span class="s" data-s="${si++}">` + s.trim().split(/\s+/).map(w => `<span class="w" data-i="${wi++}">${esc(w)}</span>`).join(' ') + '</span>').join(' ') + '</p>';
  }).join('') + `<p class="trnote">${ico('translate', 14)} Translating the next pages… (in the mockup only the start of the chapter has a sample translation)</p>`;
}; }
// A translate button in the reader's top bar shows whether the book is translated.
{ const old = buildReader; buildReader = function () {
  if (R.b && R._trFor !== R.b.id) { R._trFor = R.b.id; R.trOrig = false; const t = trFor(R.b); if (t.to && t.show === 'side' && hasSample(t.to) && !isOrig()) R.side = {kind: 'tr', lang: t.to}; }
  old();
  const t = trFor(R.b), s = R.el && R.el.querySelector('.rtop [data-r="search"]');
  if (s && R.b.fmt !== 'CBZ') s.insertAdjacentHTML('beforebegin', `<button class="ib trq ${t.to && !R.trOrig ? 'tron' : ''}" data-tr="quick" aria-label="Translation: ${esc(trLabel(t))}" title="Translation: ${esc(trLabel(t))}">${ico('translate')}${t.to && !R.trOrig ? `<i>${t.to.toUpperCase()}</i>` : ''}</button>`);
}; }
// Display panel: a Translate section
{ const old = panelBody; panelBody = function () {
  const html = old(); if (R.ptab !== 'display') return html;
  return isOrig() ? html + trPanel() : html.replace('<h4>Page color</h4>', trPanel() + '<h4>Page color</h4>');
}; }
function trPanel() {
  const t = trFor(R.b);
  if (R.b.fmt === 'CBZ') return '';
  if (isOrig()) return `<h4>Translate</h4><div class="lockcard">${ico('translate', 20)}<span class="grow"><b>Translation works in Reflowed text</b><small>Original pages stay as printed.</small></span><button class="btn sm pri" data-act="totext">Switch</button></div>`;
  return `<h4>Translate</h4><button class="sbstart" data-tr="book">${ico('translate', 20)}<span class="grow"><b>${t.to ? esc(langName(t.from)) + ' → ' + esc(langName(t.to)) : 'Not translated'}</b><small>${t.to ? (t.src === 'book' ? 'This book\'s own setting' : 'From your setting for every book') + (t.show === 'side' ? ' · side by side' : '') : esc(trWhy[t.why] || '')}</small></span>${ico('chevr', 16)}</button>`;
}
function trQuick(anchor) {
  const t = trFor(R.b);
  const items = t.to ? [langName(t.from) + ' → ' + langName(t.to), ['tr', 'Show the ' + langName(t.to), 'translate'], ['orig', 'Show the original', 'book'], ['side', 'Side by side', 'layers'], '-', ['book', 'Translation for this book…', 'gear']]
    : ['Not translated', ['book', 'Translate this book…', 'translate'], ['global', 'Settings for every book', 'gear']];
  menu(anchor, mItems(items, t.to ? (R.side && R.side.kind === 'tr' ? 'side' : R.trOrig ? 'orig' : 'tr') : null), v => {
    if (v === 'tr' || v === 'orig') { R.trOrig = v === 'orig'; if (R.side && R.side.kind === 'tr') R.side = null; buildReader(); }
    if (v === 'side') { if (!hasSample(t.to)) return toast('The mockup only has Spanish and French samples for side by side'); R.side = {kind: 'tr', lang: t.to}; buildReader(); }
    if (v === 'book') trBookSheet(R.b);
    if (v === 'global') { closeReader(); go('prefs-dictionaries'); }
  });
}

/* ---- one book's translation ---- */
function trBookSheet(b) {
  const own = S.trBook[b.id] || {mode: 'global'}, g = S.prefs.tr, fileLang = langCode(b.lang);
  const st = {mode: own.mode, from: own.from || '', to: own.to || (g.to !== fileLang ? g.to : ''), show: own.show || g.show};
  const ov = sheet('Translate this book', '<div id="trb"></div>', {center: true, foot: '<button class="btn ghost" data-trcancel>Cancel</button><button class="btn pri" data-trsave>Save</button>'});
  const langSel = (id, cur, first) => `<select id="${id}"><option value="" ${cur ? '' : 'selected'}>${first}</option>${TLANGS.map(([c, n]) => `<option value="${c}" ${cur === c ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const draw = () => {
    const gt = (() => { const keep = S.trBook[b.id]; delete S.trBook[b.id]; const r = trFor(b); if (keep) S.trBook[b.id] = keep; return r; })();
    const ready = st.from && st.to && st.from !== st.to, pk = ready ? st.from + '-' + st.to : '', have = g.eng !== 'device' || g.packs.includes(pk);
    $('#trb', ov).innerHTML = `<div class="imprev" style="align-items:center"><div class="ic" style="width:48px">${cover(b, 'xs')}</div><div class="grow"><b>${esc(b.t)}</b><div class="sm muted">${esc(b.a)} · ${b.fmt}${b.fmt === 'PDF' ? ' · translated in Reflowed text' : ''}</div></div></div>
      ${seg('trmode', [['global', 'Use my setting for every book'], ['on', 'Translate this book'], ['off', 'Never translate it']], st.mode, true)}
      ${st.mode === 'global' ? `<div class="card sm" style="margin-top:12px">${g.auto ? `Every book is translated into <b>${esc(langName(g.to))}</b> from ${g.from === 'any' ? 'any other language' : esc(g.only.map(langName).join(', '))}.` : 'Automatic translation is off for every book.'}<br><span class="muted">For this book: ${esc(trLabel(gt))}</span>${gt.why === 'nolang' ? `<br><span class="muted">Set its language in <button class="linkbtn" data-trlang>the book's details</button>, or pick Translate this book.</span>` : ''}<div style="margin-top:8px"><button class="btn sm ghost" data-trglobal>Change it for every book</button></div></div>`
      : st.mode === 'off' ? `<p class="sm muted" style="margin:12px 0 0">This book always opens in its own language, even when automatic translation is on.</p>`
      : `<div class="trpick"><label class="fld"><span>This book is in</span>${langSel('trfrom', st.from, 'Choose a language')}</label><button class="ib trswap" data-trswap aria-label="Swap languages">${ico('redo', 18)}</button><label class="fld"><span>Translate it into</span>${langSel('trto', st.to, 'Choose a language')}</label></div>
        ${!st.from && fileLang ? `<p class="xs muted" style="margin:6px 0 0">The book's details say ${esc(langName(fileLang))}. <button class="linkbtn" data-trfile>Use ${esc(langName(fileLang))}</button></p>` : !st.from ? `<p class="xs muted" style="margin:6px 0 0">The file doesn't say what language it's in, so pick it here.</p>` : ''}
        ${st.from && st.from === st.to ? `<p class="sm" style="color:var(--warn);margin:8px 0 0">Pick two different languages.</p>` : ''}
        <h4 style="margin:16px 0 6px">Show</h4>${seg('trshow', [['replace', 'Translation only'], ['side', 'Next to the original']], st.show, true)}
        ${ready ? `<div class="row" style="margin-top:10px"><span class="grow">${esc(langName(st.from))} → ${esc(langName(st.to))}<small>${g.eng === 'device' ? (have ? 'Language pack installed · works offline' : `Language pack, ${packMB(st.from, st.to)} MB, downloads once when you save · works offline`) : g.eng === 'server' ? 'Sent to your translation server' : 'Sent to DeepL with your key'}</small></span>${have ? `<span class="pill ok">${ico('check', 12)}Ready</span>` : '<span class="pill">Will download</span>'}</div>` : ''}`}
      <p class="xs muted" style="margin-top:14px">Your highlights and notes stay pinned to the original sentences, so switching back and forth keeps them in place. Read aloud uses a ${st.mode === 'on' && st.to ? esc(langName(st.to)) : 'matching'} voice.</p>`;
    $('[data-trsave]', ov).disabled = st.mode === 'on' && !ready;
  };
  draw();
  ov._trseg = (name, v) => { if (name === 'trmode') st.mode = v; if (name === 'trshow') st.show = v; draw(); };
  ov.addEventListener('change', e => { if (e.target.id === 'trfrom') { st.from = e.target.value; draw(); } if (e.target.id === 'trto') { st.to = e.target.value; draw(); } });
  ov.addEventListener('click', e => {
    const t = e.target.closest('[data-trfile],[data-trswap],[data-trsave],[data-trcancel],[data-trglobal],[data-trlang]'); if (!t) return;
    if (t.dataset.trfile !== undefined) { st.from = fileLang; return draw(); }
    if (t.dataset.trswap !== undefined) { [st.from, st.to] = [st.to, st.from]; return draw(); }
    if (t.dataset.trcancel !== undefined) return closeOv(ov);
    if (t.dataset.trglobal !== undefined) { closeOv(ov); if (R.el) closeReader(); return go('prefs-dictionaries'); }
    if (t.dataset.trlang !== undefined) { closeOv(ov); if (R.el) closeReader(); go('book-' + b.id); return setTimeout(() => { const e2 = $(`[data-edit="${b.id}"]`); e2 && e2.click(); }, 60); }
    const was = S.trBook[b.id];
    if (st.mode === 'global') delete S.trBook[b.id]; else S.trBook[b.id] = st.mode === 'off' ? {mode: 'off'} : {mode: 'on', from: st.from, to: st.to, show: st.show};
    const pk = st.from + '-' + st.to, dl = st.mode === 'on' && S.prefs.tr.eng === 'device' && !S.prefs.tr.packs.includes(pk);
    if (dl) S.prefs.tr.packs.push(pk);
    saveTr(); closeOv(ov);
    trApply();
    toast(st.mode === 'on' ? (dl ? `Downloading the ${langName(st.from)} → ${langName(st.to)} pack (${packMB(st.from, st.to)} MB), then translating` : `Translating into ${langName(st.to)}`) : st.mode === 'off' ? 'This book won\'t be translated' : 'This book follows your setting for every book', 'Undo', () => { if (was) S.trBook[b.id] = was; else delete S.trBook[b.id]; saveTr(); trApply(); });
  });
}
function trApply() {
  if (R.el && R.b) { R._trFor = null; R.side = null; buildReader(); if (R.panel) refreshPanel(); }
  else if (S.view === 'prefs' || S.view === 'book') render(true);
}

/* ---- book page: a Translation fact and button ---- */
{ const old = views.book; views.book = id => {
  const r = old(id), b = byId(id); if (!b || !r.body) return r;
  const t = trFor(b);
  r.body = r.body.replace('<div class="facts">', `<div class="facts"><div class="fact"><small>Translation</small><b title="${esc(trLabel(t))}">${esc(t.to ? 'Into ' + langName(t.to) : t.why === 'bookoff' ? 'Never' : t.why === 'nolang' ? 'Language not set' : 'Off')}</b></div>`)
    .replace('<h2>About this book</h2>', b.fmt === 'CBZ' ? '<h2>About this book</h2>' : `<div class="trrow">${ico('translate', 18)}<span class="grow sm">${t.to ? `Reads in <b>${esc(langName(t.to))}</b>, translated from ${esc(langName(t.from))}` : `Read it in another language`}</span><button class="btn sm ${t.to ? 'ghost' : ''}" data-tr="bookpage" data-id="${b.id}">${t.to ? 'Change' : 'Translate'}</button></div><h2>About this book</h2>`);
  return r;
}; }
// Book details can now leave the language empty, so the dictionary and translation know when it's unknown.
{ const old = views.book; views.book = id => { const r = old(id); if (r.body) r.body = r.body.replace('<dt>Language</dt><dd></dd>', '<dt>Language</dt><dd>Not set</dd>').replace(/(<small>Language<\/small><b title=")(">)(<\/b>)/, '$1Not set$2Not set$3'); return r; }; }

/* ---- Settings › Dictionaries & translation ---- */
SECT.forEach(s => { if (s[0] === 'dictionaries') s[1] = 'Dictionaries & translation'; });
{ const old = SETS.dictionaries; SETS.dictionaries = () => {
  const g = S.prefs.tr, inst = g.packs.map(p => p.split('-'));
  const own = Object.entries(S.trBook).filter(([id]) => byId(id)).map(([id, o]) => ({b: byId(id), o}));
  const engRow = g.eng === 'server' ? `<label class="fld" style="margin:6px 0 10px"><span>Server address</span><input type="url" data-trserver placeholder="https://translate.example.net" value="${esc(g.server)}"></label><p class="xs muted" style="margin:-4px 0 8px">A LibreTranslate server you run yourself. Only the text being translated is sent.</p>`
    : g.eng === 'deepl' ? `<label class="fld" style="margin:6px 0 10px"><span>DeepL API key</span><input type="password" data-trkey placeholder="Paste your key"></label><p class="xs muted" style="margin:-4px 0 8px">The book's text is sent to DeepL to be translated. The key is kept in your device's secure storage.</p>` : '';
  return old().replace(/<div class="group"><h3>Translation<\/h3>[\s\S]*$/, '') +
    group('Translate books automatically', sw('prefs.tr.auto', g.auto, 'Translate every book into one language', g.auto ? `Books in other languages open in ${langName(g.to)}. Each book can still have its own choice.` : 'Off: books are only translated when you turn it on for that book') +
      (g.auto ? selRow('Into', 'prefs.tr.to', TLANGS) + `<div class="row"><span class="grow">From</span>${seg('trfromall', [['any', 'Any other language'], ['only', 'Only these']], g.from)}</div>` +
        (g.from === 'only' ? `<div class="views" style="padding:6px 0 10px;flex-wrap:wrap" role="group" aria-label="Languages to translate">${TLANGS.filter(l => l[0] !== g.to).map(([c, n]) => `<button class="chip ${g.only.includes(c) ? 'on' : ''}" data-tronly="${c}" aria-pressed="${g.only.includes(c)}">${n}</button>`).join('')}</div>` : '') +
        `<div class="row"><span class="grow">Show</span>${seg('trshowall', [['replace', 'Translation only'], ['side', 'Next to the original']], g.show)}</div><p class="xs muted" style="margin:6px 0 8px">Books whose language isn't set are left as they are. Set it in the book's details, or pick the languages on the book itself.</p>` : '')) +
    group('Translate with', `<div class="row"><span class="grow">Engine<small>${g.eng === 'device' ? 'Offline language packs, the same open models Firefox uses. Nothing leaves your device.' : g.eng === 'server' ? 'Your own server, for devices without much storage' : 'Online, needs a DeepL account'}</small></span>${seg('treng', [['device', 'On this device'], ['server', 'My server'], ['deepl', 'DeepL']], g.eng)}</div>` + engRow +
      (g.eng === 'device' ? `<h4 style="margin:12px 0 4px">Language packs</h4>${inst.map(([a, b]) => `<div class="row"><span class="grow">${langName(a)} → ${langName(b)}<small>Installed · ${packMB(a, b)} MB · works offline</small></span><button class="btn sm ghost" data-trrm="${a}-${b}">Remove</button></div>`).join('') || '<p class="sm muted">None yet. A pack downloads the first time a book needs it.</p>'}
        <div class="row" style="border:0"><button class="btn sm" data-tr="addpack">${ico('plus', 16)}Add a language pack</button><span class="xs muted">Packs between two languages that aren't English go through English.</span></div>` : '')) +
    group(`Books with their own choice <span class="pill">${own.length}</span>`, own.map(({b, o}) => `<div class="row">${cover(b, 'xs')}<span class="grow"><b>${esc(b.t)}</b><small>${o.mode === 'off' ? 'Never translated' : `${langName(o.from)} → ${langName(o.to)}${o.show === 'side' ? ' · side by side' : ''}`}</small></span><button class="btn sm ghost" data-tr="bookset" data-id="${b.id}">Change</button><button class="btn sm ghost" data-trreset="${b.id}">Use my setting</button></div>`).join('') || '<p class="sm muted">None. Open a book\'s Translate option to give it its own.</p>') +
    group('', `<p class="xs muted" style="margin:6px 0">Translation works on text that reflows: EPUB, MOBI, AZW3, FB2, Word and TXT files, and PDFs in Reflowed text. Original PDF pages, scanned pages without text and comics stay as they are. To translate just a word or a sentence, select it while reading and tap Translate.</p>`);
}; }
function addPackSheet() {
  const g = S.prefs.tr; let a = '', b = g.to || 'en';
  const ov = sheet('Add a language pack', '<div id="trpk"></div>', {center: true, foot: '<button class="btn pri" data-trpkgo>Download</button>'});
  const sel = (id, cur) => `<select id="${id}">${['<option value="">Choose</option>'].concat(TLANGS.map(([c, n]) => `<option value="${c}" ${cur === c ? 'selected' : ''}>${n}</option>`)).join('')}</select>`;
  const draw = () => { $('#trpk', ov).innerHTML = `<div class="trpick"><label class="fld"><span>From</span>${sel('pkfrom', a)}</label><span></span><label class="fld"><span>Into</span>${sel('pkto', b)}</label></div><p class="sm muted" style="margin-top:10px">${a && b && a !== b ? `About ${packMB(a, b)} MB. Works offline once downloaded.` : 'Pick two different languages.'}</p>`; $('[data-trpkgo]', ov).disabled = !(a && b && a !== b) || g.packs.includes(a + '-' + b); };
  draw();
  ov.addEventListener('change', e => { if (e.target.id === 'pkfrom') a = e.target.value; if (e.target.id === 'pkto') b = e.target.value; draw(); });
  $('[data-trpkgo]', ov).onclick = () => { g.packs.push(a + '-' + b); save('prefs'); closeOv(ov); render(true); toast(`${langName(a)} → ${langName(b)} downloaded`); };
}

/* ---- wiring ---- */
{ const old = segChange; segChange = function (name, v, btn) {
  if (!name.startsWith('tr')) return old(name, v, btn);
  $$('button', btn.parentElement).forEach(x => { x.classList.toggle('on', x === btn); x.setAttribute('aria-pressed', x === btn); });
  const ov = btn.closest('.ov'); if (ov && ov._trseg) return ov._trseg(name, v);
  const g = S.prefs.tr;
  if (name === 'trfromall') g.from = v; if (name === 'trshowall') g.show = v; if (name === 'treng') g.eng = v;
  save('prefs'); render(true);
}; }
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tr],[data-trrm],[data-trreset],[data-tronly]'); if (!t) return;
  const d = t.dataset, g = S.prefs.tr;
  if (d.trrm) { g.packs = g.packs.filter(p => p !== d.trrm); save('prefs'); render(true); return toast('Language pack removed. It downloads again if a book needs it.', 'Undo', () => { g.packs.push(d.trrm); save('prefs'); render(true); }); }
  if (d.trreset) { const was = S.trBook[d.trreset]; delete S.trBook[d.trreset]; saveTr(); render(true); return toast('That book follows your setting again', 'Undo', () => { S.trBook[d.trreset] = was; saveTr(); render(true); }); }
  if (d.tronly) { g.only = g.only.includes(d.tronly) ? g.only.filter(x => x !== d.tronly) : g.only.concat(d.tronly); save('prefs'); return render(true); }
  const a = d.tr;
  if (a === 'quick') return trQuick(t);
  if (a === 'showorig' || a === 'showtr') { R.trOrig = a === 'showorig'; return buildReader(); }
  if (a === 'book') return trBookSheet(R.b);
  if (a === 'bookpage' || a === 'bookset') return trBookSheet(byId(d.id));
  if (a === 'addpack') return addPackSheet();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.sw === 'prefs.tr.auto') { if (R.el) trApply(); toast(t.checked ? `Books in other languages now open in ${langName(S.prefs.tr.to)}` : 'Automatic translation is off'); }
  if (t.dataset && t.dataset.set === 'prefs.tr.to') { S.prefs.tr.only = S.prefs.tr.only.filter(x => x !== t.value); save('prefs'); setTimeout(() => render(true)); }
  if (t.dataset && t.dataset.trserver !== undefined) { S.prefs.tr.server = t.value; save('prefs'); toast('Server saved'); }
  if (t.dataset && t.dataset.trkey !== undefined) { t.value = ''; toast('Key saved in secure storage'); }
});
