/* ---------- translate books ---------- */
// Books can be read translated into another language (mockup round 13). Only text that reflows:
// EPUB, FB2, Word, TXT and PDFs in Reflowed text; never original PDF pages, scanned pages or comics.
//  - Per book (book.tr): nothing happens until both the book's language and the language to
//    translate into are picked. {mode:'on', from, to, show} or {mode:'off'} ("never translate it").
//  - For every book (S.prefs.tr.auto): translate into one language, from any other language or only
//    the ones picked. Books whose language isn't set are left alone. A book's own choice wins.
// Each chapter is translated the first time it's shown (the original shows meanwhile) and kept on
// the device, and the next chapter is translated ahead. Words of the translation carry the numbers
// of the original words at the same place in the paragraph, so the reading position, highlights,
// notes and drawings stay put when switching between the original and the translation.

const TR_CODES = ['af', 'ar', 'az', 'be', 'bg', 'bn', 'bs', 'ca', 'cs', 'da', 'de', 'el', 'en', 'es', 'et', 'eu', 'fa', 'fi', 'fr', 'gl', 'gu', 'he', 'hi', 'hr', 'hu', 'id', 'is', 'it', 'ja', 'kn', 'ko', 'lt', 'lv', 'ml', 'mr', 'ms', 'nb', 'nl', 'pl', 'pt', 'ro', 'ru', 'sk', 'sl', 'sq', 'sr', 'sv', 'ta', 'te', 'th', 'tl', 'tr', 'ug', 'uk', 'ur', 'vi', 'zh', 'zh_hant'];
const TR_ISO3 = {eng:'en', fra:'fr', fre:'fr', spa:'es', deu:'de', ger:'de', ita:'it', por:'pt', rus:'ru', jpn:'ja', zho:'zh', chi:'zh', kor:'ko', ara:'ar', nld:'nl', dut:'nl', pol:'pl', tur:'tr', ukr:'uk', ces:'cs', cze:'cs', swe:'sv', dan:'da', fin:'fi', nor:'nb', nob:'nb', ell:'el', gre:'el', heb:'he', hin:'hi', fas:'fa', per:'fa', vie:'vi', tha:'th', ind:'id', ron:'ro', rum:'ro', hun:'hu', bul:'bg', cat:'ca', slk:'sk', slo:'sk', slv:'sl', hrv:'hr', srp:'sr', est:'et', lav:'lv', lit:'lt', isl:'is', ice:'is', msa:'ms', may:'ms', ben:'bn', tam:'ta', tel:'te', urd:'ur', eus:'eu', baq:'eu', glg:'gl', sqi:'sq', alb:'sq', aze:'az', bel:'be', bos:'bs', afr:'af', fil:'tl', tgl:'tl', guj:'gu', kan:'kn', mal:'ml', mar:'mr', uig:'ug', no:'nb', iw:'he', in:'id'};
let trDN = null;
function langName(c) {
  if (!c) return '';
  if (c === 'zh') return 'Chinese (Simplified)';
  if (c === 'zh_hant') return 'Chinese (Traditional)';
  try { trDN = trDN || new Intl.DisplayNames(['en'], {type: 'language'}); return trDN.of(c) || c; } catch { return c; }
}
const trLangs = () => TR_CODES.map(c => [c, langName(c)]).sort((a, b) => a[1].localeCompare(b[1]));
// A language code from whatever the book's details say: "en", "en-US", "eng", "English", "Français"…
function langCode(l) {
  const s = String(l || '').trim().toLowerCase(); if (!s) return null;
  if (/^zh[-_](hant|tw|hk|mo)\b/.test(s)) return 'zh_hant';
  const m = s.match(/^([a-z]{2,3})(?:[-_][a-z0-9-]+)?$/);
  if (m) { const c = TR_ISO3[m[1]] || m[1]; return c.length === 2 ? c : null; }
  const byName = TR_CODES.find(c => langName(c).toLowerCase() === s || langName(c).toLowerCase().split(' (')[0] === s);
  if (byName) return byName;
  const own = {'français': 'fr', 'español': 'es', 'deutsch': 'de', 'italiano': 'it', 'português': 'pt', 'nederlands': 'nl', 'polski': 'pl', 'русский': 'ru', '日本語': 'ja', '中文': 'zh', '한국어': 'ko', 'türkçe': 'tr', 'svenska': 'sv', 'українська': 'uk'}[s];
  return own || null;
}

if (!S.prefs.tr) S.prefs.tr = {auto: false, to: langCode(navigator.language) || 'en', from: 'any', only: [], show: 'replace', eng: 'device', server: ''};
const TR = {packs: null, engine: null, busy: null, job: 0, err: null, sizes: {}};
function trSecret(k) { try { return (API.call('settings') || {})[k] || ''; } catch { return ''; } }
function trSetSecret(k, v) { try { API.call('put', {kind: 'setting', id: k, patch: {value: v || null}}); } catch {} }
const trEngine = () => { const p = S.prefs.tr; return {kind: p.eng, server: p.server, key: trSecret(p.eng === 'deepl' ? 'trDeepl' : 'trServerKey')}; };

// What a book is translated from and into, or why not.
function trFor(b, ignoreOwn) {
  if (!b) return {why: 'none'};
  if (b.fmt === 'CBZ') return {why: 'comic'};
  if (!hasText(b)) return {why: 'notext'};
  const own = ignoreOwn ? null : b.tr, g = S.prefs.tr;
  if (own && own.mode === 'off') return {why: 'bookoff'};
  if (own && own.mode === 'on' && own.from && own.to && own.from !== own.to) return {from: own.from, to: own.to, src: 'book', show: own.show || g.show};
  if (!g.auto) return {why: 'globaloff'};
  const from = langCode(b.lang);
  if (!from) return {why: 'nolang'};
  if (from === g.to) return {why: 'same'};
  if (g.from === 'only' && !(g.only || []).includes(from)) return {why: 'notlisted', from};
  return {from, to: g.to, src: 'global', show: g.show};
}
const TR_WHY = {comic: 'Comics and manga can\'t be translated: their words are part of the pictures.', notext: 'Scanned pages have no text to translate', bookoff: 'Never translated (this book\'s own choice)', globaloff: 'Off', nolang: 'Off: the book\'s language isn\'t set', same: 'Off: already in your language', notlisted: 'Off: its language isn\'t on your list', none: 'Off'};
const trLabel = t => t.to ? `${langName(t.from)} → ${langName(t.to)}${t.src === 'book' ? ' (this book)' : ' (every book)'}` : TR_WHY[t.why] || 'Off';
// The translation the open book shows right now (null when it shows the original).
function trNow() { if (!R.el || !R.b || R.trOrig || isOrig()) return null; const t = trFor(R.b); return t.to ? t : null; }
function trLangNow() { const t = trNow(); return t && R.trShown ? t.to : null; }

/* ---- building a translated chapter ---- */
const TR_SKIP = new Set(['br', 'hr', 'pre']);
// The innermost blocks that hold text (paragraphs, headings, list items, table cells…), in order.
function trLeaves(root) {
  const all = $$('*', root), hasBlock = new Set();
  all.forEach(el => { if (BLOCKS.has(el.localName) && !TR_SKIP.has(el.localName)) for (let p = el.parentElement; p && p !== root; p = p.parentElement) { if (hasBlock.has(p)) break; hasBlock.add(p); } });
  return all.filter(el => BLOCKS.has(el.localName) && !TR_SKIP.has(el.localName) && !hasBlock.has(el) && !el.closest('pre') && el.textContent.trim());
}
// Text and the cleaned markup only: the translation comes back as HTML, so it's cleaned again.
const TR_ATTRS = new Set(['id', 'class', 'role', 'alt', 'colspan', 'rowspan', 'data-src', 'data-href', 'data-ext', 'data-pg']);
function trSafe(html) {
  const tp = document.createElement('template'); tp.innerHTML = html;
  (function walk(n) {
    for (const c of [...n.childNodes]) {
      if (c.nodeType === 3) continue;
      if (c.nodeType !== 1) { c.remove(); continue; }
      const tag = c.localName;
      if (DROP.has(tag)) { c.remove(); continue; }
      walk(c);
      if (!TAGS.has(tag)) { c.replaceWith(...c.childNodes); continue; }
      [...c.attributes].forEach(a => { if (!TR_ATTRS.has(a.name)) c.removeAttribute(a.name); });
    }
  })(tp.content);
  return tp.innerHTML;
}
function trPlain(raw, path) {
  const xml = /^\s*<\?xml|xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/.test(raw.slice(0, 600));
  let doc = new DOMParser().parseFromString(raw, xml ? 'application/xhtml+xml' : 'text/html');
  if (xml && doc.querySelector('parsererror')) doc = new DOMParser().parseFromString(raw, 'text/html');
  const out = document.createElement('div'); cleanInto(doc.body || doc.documentElement, out, path); return out;
}
// The original chapter (r, words wrapped) plus the translated blocks → the translated chapter, with
// each translated word numbered like the original word at the same place in its paragraph.
function trBuild(r, raw, path, list, mark) {
  const plain = trPlain(raw, path), lo = trLeaves(r.root), lp = trLeaves(plain);
  if (lo.length !== lp.length || list.length !== lp.length) return null;
  const ranges = lo.map(el => { const ws = $$('.w', el); return ws.length ? [+ws[0].dataset.i, ws.length] : null; });
  lp.forEach((el, k) => { if (list[k] != null) el.innerHTML = trSafe(list[k]); el.dataset.tl = k; });
  lo.forEach(el => el.dataset.tl = '');
  const counts = wrapWords(plain);
  let last = 0;
  lp.forEach((el, k) => {
    const ws = $$('.w', el), rg = ranges[k];
    ws.forEach((w, j) => { w.dataset.i = rg ? rg[0] + Math.floor(j * rg[1] / ws.length) : last; });
    if (rg) last = rg[0] + rg[1] - 1;
  });
  // Words outside those blocks weren't translated: they pair up with the original's one to one.
  const restO = $$('.w', r.root).filter(w => !w.closest('[data-tl]')), restP = $$('.w', plain).filter(w => !w.closest('[data-tl]'));
  restP.forEach((w, j) => { const o = restO[Math.min(j, restO.length - 1)]; w.dataset.i = o ? o.dataset.i : 0; });
  $$('[data-tl]', plain).forEach(el => delete el.dataset.tl); $$('[data-tl]', r.root).forEach(el => delete el.dataset.tl);
  mark(plain);
  return {root: plain, words: r.words, sents: counts.sents};
}
const trKey = (b, ch, t) => `v1:${b.hash}:${b.fmt === 'PDF' ? 'p' : ''}${ch}:${t.from}-${t.to}:${S.prefs.tr.eng}`;
const trSources = (raw, path) => trLeaves(trPlain(raw, path)).map(el => el.innerHTML);

// Called by loadChapter with the original chapter: shows the translation if it's ready, otherwise
// shows the original and translates it in the background.
async function trFinish(r, raw, path, mark) {
  R.raw = {raw, path, mark, ch: R.ch}; R.trShown = false; R.origHtml = null;
  const t = trNow();
  if (!t) { trSide(r); return finishChapter(r); }
  let list = null; try { list = await API.translate.cached(trKey(R.b, R.ch, t)); } catch {}
  const tr = list && trBuild(r, raw, path, list, mark);
  if (tr) {
    const orig = r.root.cloneNode(true); R.origHtml = orig;
    finishChapter(tr); R.trShown = true; trSide(null); trAhead(t); return;
  }
  finishChapter(r); trSide(r);
  trRun(t, R.ch);
}
// "Next to the original": the original chapter in the second pane.
function trSide(r) {
  const t = trNow();
  if (!t || t.show !== 'side' || !R.trShown) { if (R.side && R.side.kind === 'orig') R.side = null; return; }
  const src = R.origHtml; if (!src) return;
  const c = src.cloneNode(true); $$('img[data-src]', c).forEach(im => { const u = resUrl(im.dataset.src); if (u) im.src = u; else im.remove(); });
  R.side = Object.assign({link: true, split: 50, swap: false}, R.side && R.side.kind === 'orig' ? R.side : {}, {kind: 'orig', html: c.innerHTML});
}

// Make sure the engine and language packs are on the device (on-device translation only).
async function trReady(t, note) {
  if (S.prefs.tr.eng !== 'device') return;
  const T = API.translate;
  if (!(await T.engineReady())) { note('Getting the translation engine (5 MB, once)', 0); await T.installEngine(p => note('Getting the translation engine (5 MB, once)', p)); TR.engine = true; }
  for (const pair of await T.route(t.from, t.to)) {
    if (await T.hasPack(pair)) continue;
    const [a, b] = pair.split('-'), label = `Getting the ${langName(a)} → ${langName(b)} language pack`;
    note(label, 0); await T.installPack(pair, p => note(label, p)); TR.packs = null;
  }
}
async function trRun(t, ch) {
  const job = ++TR.job, b = R.b, raw = R.raw;
  const note = (msg, pct) => { if (job !== TR.job) return; TR.busy = {msg, pct}; trStrip(); };
  TR.err = null; note('Translating into ' + langName(t.to), null);
  try {
    await trReady(t, note);
    note('Translating into ' + langName(t.to), null);
    const src = trSources(raw.raw, raw.path), key = trKey(b, ch, t);
    const out = new Array(src.length).fill(null), idx = src.map((s, i) => i);
    for (let i = 0; i < idx.length; i += 48) {
      if (job !== TR.job) return;
      const part = idx.slice(i, i + 48);
      const res = await API.translate.translate(trEngine(), t.from, t.to, part.map(k => src[k]));
      part.forEach((k, j) => out[k] = res[j]);
      note('Translating into ' + langName(t.to), Math.round(Math.min(i + 48, idx.length) / idx.length * 100));
    }
    await API.translate.keep(key, out);
    if (job !== TR.job || R.b !== b || R.ch !== ch || !R.el) return;
    TR.busy = null;
    const r = prepChapter(raw.raw, raw.path); raw.mark(r.root);
    const tr = trBuild(r, raw.raw, raw.path, out, raw.mark);
    if (!tr) throw new Error('The translation didn\'t line up with the book. Showing the original.');
    R.anchor = R.el.querySelector('#flow') ? anchorWord() : R.anchor;
    R.origHtml = r.root.cloneNode(true);
    finishChapter(tr); R.trShown = true; trSide(null);
    const keep = R.anchor; buildReader(); R.anchor = keep;
    trAhead(t);
  } catch (e) {
    if (job !== TR.job) return;
    TR.busy = null; TR.err = String(e && e.message || e);
    if (/^pack-missing|^engine-missing/.test(TR.err)) TR.err = 'The language pack is missing. Try again to download it.';
    trStrip();
  }
}
// Translate the next chapter ahead, quietly, so turning into it is instant.
async function trAhead(t) {
  const b = R.b, n = R.ch + 1;
  if (!R.file || n >= R.nch) return;
  const job = TR.job;
  setTimeout(async () => {
    try {
      if (job !== TR.job || R.b !== b) return;
      const key = trKey(b, n, t); if (await API.translate.cached(key)) return;
      const c = JSON.parse(R.file.chapter(n)), src = trSources(c.html, c.path);
      const out = await API.translate.translate(trEngine(), t.from, t.to, src);
      await API.translate.keep(key, out);
    } catch {}
  }, 1500);
}
// A small strip at the top of the page while a chapter is being translated, or when it failed.
function trStrip() {
  if (!R.el) return;
  const body = $('#rbody', R.el); if (!body) return;
  let s = $('.trbusy', body);
  if (!TR.busy && !TR.err) { if (s) s.remove(); return; }
  if (!s) { s = document.createElement('div'); s.className = 'trbusy'; s.setAttribute('role', 'status'); body.appendChild(s); }
  s.innerHTML = TR.err ? `${ico('translate', 16)}<span class="grow">${esc(TR.err)}</span><button class="btn sm" data-tr="retry">Try again</button><button class="ib sm" data-tr="dismiss" aria-label="Close">${ico('x', 14)}</button>`
    : `<span class="spin"></span><span class="grow">${esc(TR.busy.msg)}${TR.busy.pct != null ? ` · ${Math.round(TR.busy.pct)}%` : '…'}<small>The original shows until it's ready</small></span>`;
}
// The bar at the start of a translated chapter.
function trBar() {
  const t = trNow(); if (!t && !(R.trOrig && trFor(R.b).to)) return '';
  if (R.trOrig) { const t2 = trFor(R.b); return `<div class="trbar">${ico('translate', 16)}<span class="grow">Showing the original ${esc(langName(t2.from))}</span><button class="btn sm" data-tr="showtr">Show ${esc(langName(t2.to))}</button></div>`; }
  if (!R.trShown) return '';
  const e = S.prefs.tr.eng;
  return `<div class="trbar">${ico('translate', 16)}<span class="grow">Translated from ${esc(langName(t.from))} into ${esc(langName(t.to))}<small>${e === 'device' ? 'On this device' : e === 'server' ? 'Your translation server' : 'DeepL'} · ${t.src === 'book' ? 'this book\'s setting' : 'your setting for every book'}</small></span><button class="btn sm" data-tr="showorig">Original</button><button class="ib sm" data-tr="book" aria-label="Translation settings for this book">${ico('gear', 16)}</button></div>`;
}
// Switch the open book between the translation and the original, keeping the place.
async function trReload() {
  if (!R.el || !R.b || isOrig() || R.b.fmt === 'CBZ') { if (R.el) buildReader(); return; }
  TR.job++; TR.busy = null; TR.err = null;
  R.anchor = R.el.querySelector('#flow') ? anchorWord() : R.anchor;
  const keep = R.anchor;
  if (R.side && R.side.kind === 'orig') R.side = null;
  await loadChapter(R.ch); R.anchor = keep; buildReader(); R.anchor = keep;
}

/* ---- reader: top bar button, Display panel section, quick menu ---- */
function trTopBtn() {
  if (!R.b || R.b.fmt === 'CBZ' || !hasText(R.b)) return '';
  const t = trFor(R.b), on = t.to && !R.trOrig;
  return `<button class="ib trq ${on ? 'tron' : ''}" data-tr="quick" aria-label="Translation: ${esc(trLabel(t))}" title="Translation: ${esc(trLabel(t))}">${ico('translate')}${on ? `<i>${esc(t.to.split('_')[0].toUpperCase())}</i>` : ''}</button>`;
}
function trPanel() {
  if (!R.b || R.b.fmt === 'CBZ' || !hasText(R.b)) return '';
  if (isOrig()) return `<h4>Translate</h4><div class="lockcard">${ico('translate', 20)}<span class="grow"><b>Translation works in Reflowed text</b><small>Original pages stay as printed.</small></span><button class="btn sm pri" data-act="totext">Switch</button></div>`;
  const t = trFor(R.b);
  return `<h4>Translate</h4><button class="sbstart" data-tr="book">${ico('translate', 20)}<span class="grow"><b>${t.to ? esc(langName(t.from)) + ' → ' + esc(langName(t.to)) : 'Not translated'}</b><small>${t.to ? (t.src === 'book' ? 'This book\'s own setting' : 'From your setting for every book') + (t.show === 'side' ? ' · next to the original' : '') + (R.trOrig ? ' · showing the original' : '') : esc(TR_WHY[t.why] || '')}</small></span>${ico('chevr', 16)}</button>`;
}
function trQuick(anchor) {
  const t = trFor(R.b), side = t.show === 'side';
  const items = t.to ? [langName(t.from) + ' → ' + langName(t.to), ['tr', 'Show the ' + langName(t.to), 'translate'], ['orig', 'Show the original', 'book'], ['side', side ? 'Translation only' : 'Next to the original', 'layers'], '-', ['book', 'Translation for this book…', 'gear']]
    : ['Not translated', ['book', 'Translate this book…', 'translate'], ['global', 'Settings for every book', 'gear']];
  menu(anchor, mItems(items, t.to ? (R.trOrig ? 'orig' : 'tr') : null), v => {
    if (v === 'tr' || v === 'orig') { R.trOrig = v === 'orig'; trReload(); }
    if (v === 'side') { const own = R.b.tr && R.b.tr.mode === 'on' ? R.b.tr : {mode: 'on', from: t.from, to: t.to}; trSaveBook(R.b, Object.assign({}, own, {show: side ? 'replace' : 'side'})); R.trOrig = false; trReload(); }
    if (v === 'book') trBookSheet(R.b);
    if (v === 'global') { closeReader(); go('prefs-translate'); }
  });
}
function trSaveBook(b, v) {
  b.tr = v; try { API.call('put', {kind: 'book', id: b.id, patch: {tr: v}}); } catch {}
}

/* ---- one book's translation ---- */
function trBookSheet(b) {
  if (!b) return;
  if (b.fmt === 'CBZ' || !hasText(b)) return toast(b.fmt === 'CBZ' ? TR_WHY.comic : TR_WHY.notext);
  const own = b.tr || {mode: 'global'}, g = S.prefs.tr, fileLang = langCode(b.lang);
  const st = {mode: own.mode || 'global', from: own.from || '', to: own.to || (g.to !== fileLang ? g.to : ''), show: own.show || g.show};
  const ov = sheet('Translate this book', '<div id="trb"></div>', {center: true, foot: '<button class="btn ghost" data-trcancel>Cancel</button><button class="btn pri" data-trsave>Save</button>'});
  const langSel = (id, cur, first) => `<select id="${id}"><option value="" ${cur ? '' : 'selected'}>${first}</option>${trLangs().map(([c, n]) => `<option value="${c}" ${cur === c ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  let have = null, size = null;
  const check = async () => {
    have = null; size = null;
    if (!(st.mode === 'on' && st.from && st.to && st.from !== st.to) || g.eng !== 'device') return;
    try { const prs = await API.translate.route(st.from, st.to), reg = await API.translate.registry(); have = (await Promise.all(prs.map(p => API.translate.hasPack(p)))).every(Boolean); size = prs.reduce((a, p) => a + ((reg.get(p) || {}).size || 0), 0); }
    catch (e) { have = 'none'; }
    if (ov.isConnected) draw(true);
  };
  const draw = (noCheck) => {
    const gt = trFor(b, true), ready = st.from && st.to && st.from !== st.to;
    $('#trb', ov).innerHTML = `<div class="imprev" style="align-items:center"><div class="ic" style="width:48px">${cover(b, 'xs')}</div><div class="grow"><b>${esc(b.t)}</b><div class="sm muted">${esc(b.a)} · ${b.fmt}${b.fmt === 'PDF' ? ' · translated in Reflowed text' : ''}</div></div></div>
      ${seg('trmode', [['global', 'Use my setting for every book'], ['on', 'Translate this book'], ['off', 'Never translate it']], st.mode, true)}
      ${st.mode === 'global' ? `<div class="card sm" style="margin-top:12px">${g.auto ? `Every book is translated into <b>${esc(langName(g.to))}</b> from ${g.from === 'any' ? 'any other language' : esc((g.only || []).map(langName).join(', ') || 'no languages yet')}.` : 'Automatic translation is off for every book.'}<br><span class="muted">For this book: ${esc(trLabel(gt))}</span>${gt.why === 'nolang' ? `<br><span class="muted">Set its language in <button class="linkbtn" data-trlang>the book's details</button>, or pick Translate this book.</span>` : ''}<div style="margin-top:8px"><button class="btn sm ghost" data-trglobal>Change it for every book</button></div></div>`
      : st.mode === 'off' ? `<p class="sm muted" style="margin:12px 0 0">This book always opens in its own language, even when automatic translation is on.</p>`
      : `<div class="trpick"><label class="fld"><span>This book is in</span>${langSel('trfrom', st.from, 'Choose a language')}</label><button class="ib trswap" data-trswap aria-label="Swap languages">${ico('swap', 18)}</button><label class="fld"><span>Translate it into</span>${langSel('trto', st.to, 'Choose a language')}</label></div>
        ${!st.from && fileLang ? `<p class="xs muted" style="margin:6px 0 0">The book's details say ${esc(langName(fileLang))}. <button class="linkbtn" data-trfile>Use ${esc(langName(fileLang))}</button></p>` : !st.from ? `<p class="xs muted" style="margin:6px 0 0">The file doesn't say what language it's in, so pick it here.</p>` : ''}
        ${st.from && st.from === st.to ? `<p class="sm" style="color:var(--warn);margin:8px 0 0">Pick two different languages.</p>` : ''}
        <h4 style="margin:16px 0 6px">Show</h4>${seg('trshow', [['replace', 'Translation only'], ['side', 'Next to the original']], st.show, true)}
        ${ready ? `<div class="row" style="margin-top:10px"><span class="grow">${esc(langName(st.from))} → ${esc(langName(st.to))}<small>${g.eng === 'device' ? (have === 'none' ? 'There\'s no on-device translation for these two languages yet' : have ? 'Language pack installed · works offline' : `Language pack${size ? ', about ' + fmtSize(size) : ''}, downloads once when you save · works offline`) : g.eng === 'server' ? 'Sent to your translation server' : 'Sent to DeepL with your key'}</small></span>${g.eng !== 'device' ? '' : have === true ? `<span class="pill ok">${ico('check', 12)}Ready</span>` : have === 'none' ? '<span class="pill warn">Not available</span>' : '<span class="pill">Will download</span>'}</div>` : ''}`}
      <p class="xs muted" style="margin-top:14px">Your place, highlights, notes and drawings stay with the original text, so switching back and forth keeps them. Read aloud uses a voice for the language on the page.</p>`;
    $('[data-trsave]', ov).disabled = st.mode === 'on' && (!ready || have === 'none');
    if (!noCheck) check();
  };
  draw();
  ov._trseg = (name, v) => { if (name === 'trmode') st.mode = v; if (name === 'trshow') st.show = v; draw(); };
  ov.addEventListener('change', e => { if (e.target.id === 'trfrom') { st.from = e.target.value; draw(); } if (e.target.id === 'trto') { st.to = e.target.value; draw(); } });
  ov.addEventListener('click', e => {
    const t = e.target.closest('[data-trfile],[data-trswap],[data-trsave],[data-trcancel],[data-trglobal],[data-trlang]'); if (!t) return;
    if (t.dataset.trfile !== undefined) { st.from = fileLang; return draw(); }
    if (t.dataset.trswap !== undefined) { [st.from, st.to] = [st.to, st.from]; return draw(); }
    if (t.dataset.trcancel !== undefined) return closeOv(ov);
    if (t.dataset.trglobal !== undefined) { closeOv(ov); if (R.el) closeReader(); return go('prefs-translate'); }
    if (t.dataset.trlang !== undefined) { closeOv(ov); if (R.el) closeReader(); return editSheet(b.id); }
    const was = b.tr || null;
    trSaveBook(b, st.mode === 'global' ? null : st.mode === 'off' ? {mode: 'off'} : {mode: 'on', from: st.from, to: st.to, show: st.show});
    closeOv(ov);
    trAfterChange(b);
    toast(st.mode === 'on' ? `Translating into ${langName(st.to)}` : st.mode === 'off' ? 'This book won\'t be translated' : 'This book follows your setting for every book', 'Undo', () => { trSaveBook(b, was); trAfterChange(b); });
  });
}
function trAfterChange(b) {
  if (R.el && R.b && (!b || R.b.id === b.id)) { R.trOrig = false; trReload(); if (R.panel) refreshPanel(); }
  else if (S.view === 'prefs' || S.view === 'book') render(true);
}

/* ---- the selection bar's Translate ---- */
async function trSelection(ctx) {
  const bar = $('.selbar', R.el); if (!bar) return;
  const t = trNow(), show = (html) => { const d = $('.def.trsel', bar) || (bar.insertAdjacentHTML('afterbegin', '<div class="def trsel"></div>'), $('.def.trsel', bar)); d.innerHTML = html; };
  // In a translation, show the original words at that place.
  if (t && R.trShown && R.origHtml) {
    const ws = $$('.w', R.origHtml).filter(w => +w.dataset.i >= ctx.a && +w.dataset.i <= ctx.b).map(w => w.textContent).join(' ');
    return show(`<b style="color:#fff">${esc(langName(t.from))}</b> · ${esc(ws || '…')}`);
  }
  const from = langCode(R.b.lang), to = S.prefs.tr.to || 'en';
  if (!from) return show('<span style="opacity:.85">Set the book\'s language in its details to translate from it.</span>');
  if (from === to) return show(`<span style="opacity:.85">This book is already in ${esc(langName(to))}. Pick another language in Settings › Translation.</span>`);
  show('<span class="spin"></span> Translating…');
  try {
    await trReady({from, to}, (m, p) => show(`<span class="spin"></span> ${esc(m)}${p != null ? ' · ' + Math.round(p) + '%' : '…'}`));
    const [out] = await API.translate.translate(trEngine(), from, to, [esc(ctx.text || '')]);
    const tmp = document.createElement('div'); tmp.innerHTML = trSafe(out);
    show(`<b style="color:#fff">${esc(langName(to))}</b> · ${esc(tmp.textContent)}<br><span style="opacity:.7">${S.prefs.tr.eng === 'device' ? 'Translated on this device' : S.prefs.tr.eng === 'server' ? 'Your translation server' : 'DeepL'}</span>`);
  } catch (e) { show(`<span style="opacity:.85">${esc(String(e && e.message || e))}</span>`); }
}

/* ---- book page ---- */
function trFact(b) {
  if (b.fmt === 'CBZ' || !hasText(b)) return '';
  const t = trFor(b);
  return `<div class="fact"><small>Translation</small><b title="${esc(trLabel(t))}">${esc(t.to ? 'Into ' + langName(t.to) : t.why === 'bookoff' ? 'Never' : t.why === 'nolang' ? 'Language not set' : 'Off')}</b></div>`;
}
function trRow(b) {
  if (b.fmt === 'CBZ' || !hasText(b)) return '';
  const t = trFor(b);
  return `<div class="trrow">${ico('translate', 18)}<span class="grow sm">${t.to ? `Reads in <b>${esc(langName(t.to))}</b>, translated from ${esc(langName(t.from))}` : 'Read it in another language'}</span><button class="btn sm ${t.to ? 'ghost' : ''}" data-tr="bookpage" data-id="${esc(b.id)}">${t.to ? 'Change' : 'Translate'}</button></div>`;
}

/* ---- Settings › Translation ---- */
async function trLoadStatus() {
  try { const [p, e] = await Promise.all([API.translate.packs(), API.translate.engineReady()]); TR.packs = p; TR.engine = e; } catch { TR.packs = []; TR.engine = false; }
  if (S.view === 'prefs' && S.param === 'translate' && !R.el) render(true);
}
SETS.translate = () => {
  const g = S.prefs.tr, own = allBooks().filter(b => b.tr && b.fmt !== 'CBZ');
  if (TR.packs == null) { TR.packs = []; trLoadStatus(); }
  const langs = trLangs();
  const engRow = g.eng === 'server' ? `<label class="fld" style="margin:6px 0 10px"><span>Server address</span><input type="url" data-trserver placeholder="https://translate.example.net" value="${esc(g.server)}"></label><label class="fld" style="margin:0 0 6px"><span>API key, if your server needs one</span><input type="password" data-trkey="trServerKey" placeholder="${trSecret('trServerKey') ? 'Saved · type to replace' : 'Optional'}" autocomplete="off"></label><p class="xs muted" style="margin:0 0 8px">A LibreTranslate server you run yourself. Only the text being translated is sent.</p>`
    : g.eng === 'deepl' ? `<label class="fld" style="margin:6px 0 10px"><span>DeepL API key</span><input type="password" data-trkey="trDeepl" placeholder="${trSecret('trDeepl') ? 'Saved · type to replace' : 'Paste your key'}" autocomplete="off"></label><p class="xs muted" style="margin:0 0 8px">The book's text is sent to DeepL to be translated. The key is kept in your encrypted library${API.kind === 'web' ? '. Browsers can\'t reach DeepL directly, so use the FluidLibrary app for DeepL' : ''}.</p>` : '';
  return group('Translate books automatically', sw('prefs.tr.auto', g.auto, 'Translate every book into one language', g.auto ? `Books in other languages open in ${esc(langName(g.to))}. Each book can still have its own choice.` : 'Off: books are only translated when you turn it on for that book') +
      (g.auto ? `<div class="row"><span class="grow">Into</span><select data-trto>${langs.map(([c, n]) => `<option value="${c}" ${g.to === c ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div><div class="row"><span class="grow">From</span>${seg('trfromall', [['any', 'Any other language'], ['only', 'Only these']], g.from)}</div>` +
        (g.from === 'only' ? `<div class="views trchips" role="group" aria-label="Languages to translate">${langs.filter(l => l[0] !== g.to).map(([c, n]) => `<button class="chip ${(g.only || []).includes(c) ? 'on' : ''}" data-tronly="${c}" aria-pressed="${(g.only || []).includes(c)}">${esc(n)}</button>`).join('')}</div>` : '') +
        `<div class="row"><span class="grow">Show</span>${seg('trshowall', [['replace', 'Translation only'], ['side', 'Next to the original']], g.show)}</div><p class="xs muted" style="margin:6px 0 8px">Books whose language isn't set are left as they are. Set it in the book's details, or pick the languages on the book itself.</p>` : '')) +
    group('Translate with', `<div class="row"><span class="grow">Engine<small>${g.eng === 'device' ? 'Mozilla\'s open Firefox Translations models, with offline language packs. Nothing leaves your device.' : g.eng === 'server' ? 'Your own server, for devices without much room' : 'Online, needs a DeepL account'}</small></span>${seg('treng', [['device', 'On this device'], ['server', 'My server'], ['deepl', 'DeepL']], g.eng)}</div>` + engRow +
      (g.eng === 'device' ? `<h4 style="margin:12px 0 4px">Language packs</h4>${(TR.packs || []).map(p => { const [a, b] = p.pair.split('-'); return `<div class="row"><span class="grow">${esc(langName(a))} → ${esc(langName(b))}<small>Installed · ${fmtSize(p.size)} download · works offline</small></span><button class="btn sm ghost" data-trrm="${esc(p.pair)}">Remove</button></div>`; }).join('') || '<p class="sm muted">None yet. A pack downloads the first time a book needs it.</p>'}
        <div class="row" style="border:0"><button class="btn sm" data-tr="addpack">${ico('plus', 16)}Add a language pack</button><span class="xs muted">Languages that don't have a pack with each other go through English.</span></div>
        ${TR.engine ? `<div class="row"><span class="grow">Translation engine<small>Installed · about 5 MB · Bergamot, MPL-2.0</small></span><button class="btn sm ghost" data-tr="rmengine">Remove</button></div>` : ''}${API.kind === 'web' ? '<p class="xs muted">In a browser, language packs download through the FluidLibrary server the web app came from.</p>' : ''}` : '')) +
    group(`Books with their own choice <span class="pill">${own.length}</span>`, own.map(b => `<div class="row">${cover(b, 'xs')}<span class="grow"><b>${esc(b.t)}</b><small>${b.tr.mode === 'off' ? 'Never translated' : `${esc(langName(b.tr.from))} → ${esc(langName(b.tr.to))}${b.tr.show === 'side' ? ' · next to the original' : ''}`}</small></span><button class="btn sm ghost" data-tr="bookset" data-id="${esc(b.id)}">Change</button><button class="btn sm ghost" data-trreset="${esc(b.id)}">Use my setting</button></div>`).join('') || '<p class="sm muted">None. Open a book\'s Translate option to give it its own.</p>') +
    group('', `<p class="xs muted" style="margin:6px 0">Translation works on text that reflows: EPUB, FB2, Word and TXT files, and PDFs in Reflowed text. Original PDF pages, scanned pages and comics stay as they are. To translate just a word or a sentence, select it while reading and tap Translate.</p><div class="row" style="border:0"><button class="btn sm ghost" data-tr="clearcache">Forget translated chapters</button><span class="xs muted">They're kept on this device so each is translated once.</span></div>`);
};
function trPackSheet() {
  let a = '', b = S.prefs.tr.to || 'en';
  const ov = sheet('Add a language pack', '<div id="trpk"></div>', {center: true, foot: '<button class="btn pri" data-trpkgo>Download</button>'});
  const sel = (id, cur) => `<select id="${id}"><option value="">Choose</option>${trLangs().map(([c, n]) => `<option value="${c}" ${cur === c ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  let info = '';
  const draw = () => { $('#trpk', ov).innerHTML = `<div class="trpick"><label class="fld"><span>From</span>${sel('pkfrom', a)}</label><span></span><label class="fld"><span>Into</span>${sel('pkto', b)}</label></div><p class="sm muted" style="margin-top:10px" id="pkinfo">${a && b && a !== b ? info || 'Works offline once downloaded.' : 'Pick two different languages.'}</p>`; $('[data-trpkgo]', ov).disabled = !(a && b && a !== b); };
  const look = async () => { info = ''; if (!(a && b && a !== b)) return draw(); try { const prs = await API.translate.route(a, b), reg = await API.translate.registry(); info = `${prs.length > 1 ? 'Two packs, through English' : 'One pack'}, about ${fmtSize(prs.reduce((s, p) => s + ((reg.get(p) || {}).size || 0), 0))}. Works offline once downloaded.`; } catch (e) { info = String(e.message || e); } if (ov.isConnected) draw(); };
  draw(); look();
  ov.addEventListener('change', e => { if (e.target.id === 'pkfrom') a = e.target.value; if (e.target.id === 'pkto') b = e.target.value; draw(); look(); });
  $('[data-trpkgo]', ov).onclick = async e => {
    const btn = e.currentTarget; btn.disabled = true;
    try { await trReady({from: a, to: b}, (m, p) => { btn.innerHTML = `<span class="spin"></span>${p != null ? Math.round(p) + '%' : ''}`; }); closeOv(ov); toast(`${langName(a)} → ${langName(b)} is ready`); TR.packs = null; render(true); }
    catch (err) { btn.disabled = false; btn.textContent = 'Download'; const i = $('#pkinfo', ov); if (i) i.textContent = String(err.message || err); }
  };
}

/* ---- wiring ---- */
function trSeg(name, v, btn) {
  $$('button', btn.parentElement).forEach(x => { x.classList.toggle('on', x === btn); x.setAttribute('aria-pressed', x === btn); });
  const ov = btn.closest('.ov'); if (ov && ov._trseg) return ov._trseg(name, v);
  const g = S.prefs.tr;
  if (name === 'trfromall') g.from = v; if (name === 'trshowall') g.show = v; if (name === 'treng') g.eng = v;
  save('prefs'); render(true);
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tr],[data-trrm],[data-trreset],[data-tronly]'); if (!t) return;
  const d = t.dataset, g = S.prefs.tr;
  if (d.trrm) { API.translate.removePack(d.trrm).then(() => { TR.packs = null; render(true); toast('Language pack removed. It downloads again if a book needs it.'); }); return; }
  if (d.trreset) { const b = byId(d.trreset); if (!b) return; const was = b.tr; trSaveBook(b, null); render(true); return toast('That book follows your setting again', 'Undo', () => { trSaveBook(b, was); render(true); }); }
  if (d.tronly) { g.only = (g.only || []).includes(d.tronly) ? g.only.filter(x => x !== d.tronly) : (g.only || []).concat(d.tronly); save('prefs'); return render(true); }
  const a = d.tr;
  if (a === 'quick') return trQuick(t);
  if (a === 'showorig' || a === 'showtr') { R.trOrig = a === 'showorig'; return trReload(); }
  if (a === 'book') return trBookSheet(R.b);
  if (a === 'bookpage' || a === 'bookset') return trBookSheet(byId(d.id));
  if (a === 'addpack') return trPackSheet();
  if (a === 'retry') { TR.err = null; trStrip(); const tt = trNow(); if (tt) trRun(tt, R.ch); return; }
  if (a === 'dismiss') { TR.err = null; return trStrip(); }
  if (a === 'rmengine') { API.translate.removeEngine().then(() => { TR.engine = false; render(true); toast('Translation engine removed'); }); return; }
  if (a === 'clearcache') { API.translate.clearCache().then(() => toast('Translated chapters forgotten. They\'re translated again when you read them.')); return; }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset || {};
  if (d.sw === 'prefs.tr.auto') { if (R.el) trReload(); if (t.checked) toast(`Books in other languages now open in ${langName(S.prefs.tr.to)}`); }
  if (d.trto !== undefined) { S.prefs.tr.to = t.value; S.prefs.tr.only = (S.prefs.tr.only || []).filter(x => x !== t.value); save('prefs'); render(true); }
  if (d.trserver !== undefined) { S.prefs.tr.server = t.value.trim(); save('prefs'); toast('Server saved'); }
  if (d.trkey) { trSetSecret(d.trkey, t.value.trim()); t.value = ''; t.placeholder = 'Saved · type to replace'; toast('Key saved'); }
});
