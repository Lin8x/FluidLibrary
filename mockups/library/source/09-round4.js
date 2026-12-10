/* ---------- round 4: sources, voices, sounds, smart reflow, categories, bookmarks ---------- */

/* categories: pick from a list, or make a new one */
const BASE_CATS = ['Fantasy', 'Science fiction', 'Mystery', 'Thriller', 'Romance', 'Literary', 'Historical', 'Horror', 'Nonfiction', 'Biography', 'History', 'Science', 'Self-help', 'Cooking', 'Poetry', 'Kids', 'Young adult', 'Comics', 'Manga', 'Reference', 'Uncategorized'];
const allCats = () => [...new Set(BASE_CATS.concat(S.prefs.cats || [], books.map(b => b.genre)))].sort((a, b) => a === 'Uncategorized' ? 1 : b === 'Uncategorized' ? -1 : a.localeCompare(b));
const catSelect = (attrs, cur) => `<select ${attrs} data-catsel>${allCats().map(c => `<option ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join('')}<option value="__new">New category…</option></select>`;
document.addEventListener('change', e => {
  const t = e.target; if (!t.matches || !t.matches('[data-catsel]') || t.value !== '__new') return;
  const prev = [...t.options].find(o => o.defaultSelected); t.value = prev ? prev.value : 'Uncategorized';
  const ov = sheet('New category', `<label class="fld"><span>Name</span><input type="text" id="ncat" autofocus maxlength="40" placeholder="Like Cozy mysteries"></label><p class="muted xs">It's added to the list for every book. Manage categories in Settings › Library.</p>`, {center: true, foot: '<button class="btn pri" data-ncat>Add</button>'});
  ov.querySelector('[data-ncat]').onclick = () => { const v = $('#ncat', ov).value.trim(); if (!v) return; S.prefs.cats = [...new Set((S.prefs.cats || []).concat(v))]; save('prefs'); t.insertAdjacentHTML('afterbegin', `<option>${esc(v)}</option>`); t.value = v; closeOv(ov); toast(`Category “${v}” added`); };
});

/* metadata sources: a catalog of 100+, with your order on top */
const SRC_KINDS = [['general','General'],['library','Libraries'],['store','Stores'],['comics','Comics & manga'],['academic','Academic'],['free','Free ebooks'],['audio','Audiobooks'],['genre','Genre databases'],['custom','Custom']];
const SRC = [];
const addSrc = (kind, list, extra = {}) => list.forEach(x => { const [n, region, gives, key] = Array.isArray(x) ? x : [x]; SRC.push(Object.assign({id: n.toLowerCase().replace(/[^a-z0-9]+/g, '-'), n, kind, region: region || 'Worldwide', gives: gives || 'dcs', key: !!key}, extra)); });
addSrc('general', [['Open Library','Worldwide','dcsi'],['Google Books','Worldwide','dcsi',true],['Internet Archive','Worldwide','dc'],['Wikidata','Worldwide','ds'],['BookBrainz','Worldwide','ds'],['Hardcover','Worldwide','dcs',true],['LibraryThing','Worldwide','dsc',true],['ISBNdb','Worldwide','dci',true],['WorldCat','Worldwide','di',true],['Goodreads (via your export)','Worldwide','ds']]);
addSrc('library', [['Library of Congress','United States','di'],['British Library','United Kingdom','di'],['Deutsche Nationalbibliothek','Germany','dsi'],['Bibliothèque nationale de France','France','di'],['National Diet Library','Japan','di'],['Library and Archives Canada','Canada','di'],['Trove (National Library of Australia)','Australia','di',true],['Biblioteca Nacional de España','Spain','di'],['KB National Library','Netherlands','di'],['Royal Danish Library','Denmark','di'],['LIBRIS','Sweden','di'],['Oria / BIBSYS','Norway','di'],['Finna','Finland','dic'],['SBN OPAC','Italy','di'],['National Library of New Zealand','New Zealand','di'],['National Library of Poland','Poland','di'],['National Library of the Czech Republic','Czechia','di'],['Swiss National Library','Switzerland','di'],['Austrian National Library','Austria','di'],['Russian State Library','Russia','di'],['National Library of China','China','di'],['National Library of Korea','South Korea','di'],['National Library of Israel','Israel','di'],['K10plus (GBV)','Germany','di'],['SUDOC','France','di'],['HathiTrust','United States','di'],['Europeana','Europe','dc'],['National Library of Ireland','Ireland','di'],['National Library of Scotland','United Kingdom','di'],['Biblioteca Nacional de Portugal','Portugal','di'],['National Library of Brazil','Brazil','di'],['National Library of Mexico','Mexico','di'],['National Library of India','India','di'],['National Library of South Africa','South Africa','di']]);
addSrc('store', [['Amazon.com','United States','dcs'],['Amazon.co.uk','United Kingdom','dcs'],['Amazon.de','Germany','dcs'],['Amazon.fr','France','dcs'],['Amazon.co.jp','Japan','dcs'],['Amazon.ca','Canada','dcs'],['Amazon.it','Italy','dcs'],['Amazon.es','Spain','dcs'],['Amazon.in','India','dcs'],['Amazon.com.au','Australia','dcs'],['Amazon.com.br','Brazil','dcs'],['Amazon.com.mx','Mexico','dcs'],['Amazon.nl','Netherlands','dcs'],['Apple Books','Worldwide','dc'],['Kobo','Worldwide','dcs'],['Barnes & Noble','United States','dc'],['Bookshop.org','United States','dc'],['Waterstones','United Kingdom','dc'],['Foyles','United Kingdom','dc'],['Indigo','Canada','dc'],['Booktopia','Australia','dc'],['Dymocks','Australia','dc'],['Thalia','Germany','dc'],['Hugendubel','Germany','dc'],['Weltbild','Germany','dc'],['Fnac','France','dc'],['Casa del Libro','Spain','dc'],['IBS.it','Italy','dc'],['Bol.com','Netherlands','dc'],['Saxo','Denmark','dc'],['Adlibris','Sweden','dc'],['Bokus','Sweden','dc'],['Douban','China','dcs'],['Dangdang','China','dc'],['Kinokuniya','Japan','dc'],['Rakuten Books','Japan','dc'],['Yes24','South Korea','dc'],['Aladin','South Korea','dc'],['Kyobo','South Korea','dc'],['Litres','Russia','dc'],['Estante Virtual','Brazil','dc'],['Gandhi','Mexico','dc'],['Takealot','South Africa','dc']]);
addSrc('comics', [['Comic Vine','Worldwide','dcs',true],['Grand Comics Database','Worldwide','ds'],['League of Comic Geeks','Worldwide','dcs'],['MangaDex','Worldwide','dcs'],['AniList','Worldwide','dcs'],['MyAnimeList','Worldwide','dcs'],['Kitsu','Worldwide','dcs'],['MangaUpdates','Worldwide','ds'],['Metron','Worldwide','dcs',true]]);
addSrc('academic', [['Crossref','Worldwide','d'],['OpenAlex','Worldwide','d'],['Semantic Scholar','Worldwide','d'],['DataCite','Worldwide','d'],['PubMed','Worldwide','d'],['arXiv','Worldwide','d'],['DOAB','Worldwide','dc'],['OAPEN','Worldwide','dc'],['Zenodo','Worldwide','d'],['Springer Nature','Worldwide','dc',true]]);
addSrc('free', [['Project Gutenberg','Worldwide','dc'],['Standard Ebooks','Worldwide','dcs'],['Wikisource','Worldwide','d'],['Feedbooks','Worldwide','dc'],['Smashwords','Worldwide','dc'],['ManyBooks','Worldwide','dc'],['Global Grey','Worldwide','dc']]);
addSrc('audio', [['Audible','Worldwide','dcs'],['Libro.fm','Worldwide','dc'],['LibriVox','Worldwide','d']]);
addSrc('genre', [['ISFDB (science fiction and fantasy)','Worldwide','dsc'],['FantLab','Russia','dsc'],['noosfere','France','dsc'],['FictionDB','Worldwide','ds'],['Biblionet','Greece','dc'],['Fantastic Fiction','Worldwide','ds'],['Romance.io','Worldwide','ds']]);
// round 4b: more sources
addSrc('general', [['Wikipedia','Worldwide','d'],['OpenLibrary covers','Worldwide','c'],['Bing Books','Worldwide','dc'],['Edelweiss+','Worldwide','dc'],['NetGalley','Worldwide','dc'],['StoryGraph (via your export)','Worldwide','ds'],['Babelio','France','dcs'],['Lovelybooks','Germany','dcs'],['Lubimyczytać','Poland','dcs'],['Skoob','Brazil','dcs'],['Livelib','Russia','dcs'],['Bookmeter','Japan','dc'],['Moly.hu','Hungary','dcs'],['Databazeknih.cz','Czech Republic','dcs'],['Anobii','Italy','dcs'],['Goodreads lists','Worldwide','s'],['Bookogs','Worldwide','dci'],['ISBNSearch.org','Worldwide','di'],['ISBN Plus','Worldwide','di',true],['Bowker Books in Print','United States','di',true],['Nielsen BookData','United Kingdom','dci',true]]);
addSrc('library', [['Harvard Library','United States','di'],['HathiTrust catalog','Worldwide','di'],['Smithsonian Libraries','United States','dc'],['New York Public Library','United States','dc'],['Bodleian Libraries','United Kingdom','di'],['Cambridge University Library','United Kingdom','di'],['Library Hub Discover (Jisc)','United Kingdom','di'],['Wellcome Collection','United Kingdom','dc'],['Polona','Poland','dc'],['National Library of Wales','United Kingdom','di'],['National Library of Greece','Greece','di'],['National Library of Turkey','Turkey','di'],['National Library of Iran','Iran','di'],['National Library of Egypt','Egypt','di'],['National Library of Singapore','Singapore','dc'],['National Library of Malaysia','Malaysia','di'],['National Library of Indonesia','Indonesia','di'],['National Library of Thailand','Thailand','di'],['National Library of Vietnam','Vietnam','di'],['National Library of the Philippines','Philippines','di'],['National Library of Argentina','Argentina','di'],['National Library of Chile','Chile','di'],['National Library of Colombia','Colombia','di'],['National Library of Peru','Peru','di'],['National Library of Nigeria','Nigeria','di'],['National Library of Kenya','Kenya','di'],['National Széchényi Library','Hungary','di'],['National Library of Romania','Romania','di'],['National Library of Ukraine','Ukraine','di'],['National Library of Estonia','Estonia','di'],['National Library of Latvia','Latvia','di'],['National Library of Lithuania','Lithuania','di'],['National Library of Slovenia (COBISS)','Slovenia','di'],['National Library of Serbia','Serbia','di'],['National Library of Croatia','Croatia','di'],['National Library of Iceland','Iceland','di'],['KBR Royal Library of Belgium','Belgium','di'],['Taiwan National Central Library','Taiwan','di'],['Hong Kong Public Libraries','Hong Kong','di'],['CiNii Books','Japan','di'],['OverDrive / Libby','Worldwide','dc'],['hoopla','United States','dc'],['BiblioCommons','Worldwide','dc']]);
addSrc('store', [['Amazon.se','Sweden','dcs'],['Amazon.pl','Poland','dcs'],['Amazon.sg','Singapore','dcs'],['Amazon.ae','United Arab Emirates','dcs'],['Amazon.sa','Saudi Arabia','dcs'],['Amazon.com.tr','Turkey','dcs'],['Google Play Books','Worldwide','dcs'],['Bookshop.org UK','United Kingdom','dc'],['Blackwell\'s','United Kingdom','dc'],['WHSmith','United Kingdom','dc'],['Hive','United Kingdom','dc'],['Powell\'s Books','United States','dc'],['Books-A-Million','United States','dc'],['ThriftBooks','United States','dc'],['AbeBooks','Worldwide','dc'],['Better World Books','Worldwide','dc'],['eBooks.com','Worldwide','dc'],['Rakuten Kobo Japan','Japan','dcs'],['Honto','Japan','dcs'],['BookWalker','Japan','dcs'],['Kinokuniya Japan','Japan','dc'],['Ridibooks','South Korea','dcs'],['Aladin Korea','South Korea','dc'],['JD.com Books','China','dc'],['Books.com.tw','Taiwan','dc'],['Readings','Australia','dc'],['QBD','Australia','dc'],['Mighty Ape','New Zealand','dc'],['Whitcoulls','New Zealand','dc'],['Chapters Indigo','Canada','dc'],['Livraria Cultura','Brazil','dc'],['Amazon Kindle Store','Worldwide','dcs'],['Cuspide','Argentina','dc'],['Buscalibre','Latin America','dc'],['Empik','Poland','dc'],['Libristo','Czech Republic','dc'],['Libraccio','Italy','dc'],['Feltrinelli','Italy','dc'],['Mondadori Store','Italy','dc'],['El Corte Inglés','Spain','dc'],['Bertrand','Portugal','dc'],['Decitre','France','dc'],['Cultura','France','dc'],['Osiander','Germany','dc'],['Orell Füssli','Switzerland','dc'],['Ex Libris','Switzerland','dc'],['Akademibokhandeln','Sweden','dc'],['Ark Bokhandel','Norway','dc'],['Suomalainen Kirjakauppa','Finland','dc'],['Arcadia','Denmark','dc'],['Ozon Books','Russia','dc'],['Yakaboo','Ukraine','dc'],['D&R','Turkey','dc'],['Jarir','Saudi Arabia','dc'],['Exclusive Books','South Africa','dc'],['Flipkart Books','India','dc'],['Crossword','India','dc']]);
addSrc('comics', [['ComicBookRoundUp','Worldwide','ds'],['Marvel Unlimited','Worldwide','dcs'],['DC Universe Infinite','Worldwide','dcs'],['Webtoon','Worldwide','dcs'],['Tapas','Worldwide','dcs'],['Manga Plus','Worldwide','dcs'],['Anime-Planet','Worldwide','dcs'],['Baka-Updates Novel','Worldwide','ds'],['NovelUpdates','Worldwide','ds'],['BDGest / Bedetheque','France','dcs'],['Comic Book Plus','Worldwide','dc'],['Lambiek Comiclopedia','Worldwide','d'],['Mangaupdates groups','Worldwide','s'],['Kitsu manga','Worldwide','dcs']]);
addSrc('academic', [['DBLP','Worldwide','d'],['CORE','Worldwide','d'],['BASE (Bielefeld)','Worldwide','d'],['Europe PMC','Worldwide','d'],['DOAJ','Worldwide','d'],['JSTOR','Worldwide','d',true],['ORCID','Worldwide','d'],['SciELO','Latin America','d'],['J-STAGE','Japan','d'],['CNKI','China','d',true],['HAL','France','d'],['SSRN','Worldwide','d'],['bioRxiv','Worldwide','d'],['PhilPapers','Worldwide','d'],['Google Scholar (links only)','Worldwide','d']]);
addSrc('free', [['Gutenberg Australia','Australia','dc'],['Project Gutenberg Canada','Canada','dc'],['Distributed Proofreaders','Worldwide','d'],['Open Textbook Library','Worldwide','dc'],['OpenStax','Worldwide','dc'],['Bookboon','Worldwide','dc'],['Free-eBooks.net','Worldwide','dc'],['Obooko','Worldwide','dc'],['Planet eBook','Worldwide','dc'],['Wikibooks','Worldwide','d'],['Aozora Bunko','Japan','d'],['Gallica (free books)','France','dc'],['Projekt Gutenberg-DE','Germany','d'],['Biblioteca Virtual Miguel de Cervantes','Spain','dc'],['Liber Liber','Italy','dc'],['Wolne Lektury','Poland','dcs'],['Runeberg','Sweden','d']]);
addSrc('audio', [['Spotify audiobooks','Worldwide','dcs'],['Audible UK','United Kingdom','dcs'],['Audible DE','Germany','dcs'],['Audible JP','Japan','dcs'],['Storytel','Worldwide','dcs'],['BookBeat','Europe','dcs'],['Nextory','Europe','dcs'],['Chirp','United States','dc'],['Audiobooks.com','Worldwide','dc'],['Kobo Audiobooks','Worldwide','dcs'],['Apple Books audiobooks','Worldwide','dcs'],['Google Play audiobooks','Worldwide','dcs'],['Downpour','United States','dc'],['Audnexus','Worldwide','dcs'],['Ximalaya','China','dc'],['Podimo','Europe','dc']]);
addSrc('genre', [['Internet Book List','Worldwide','ds'],['SF Encyclopedia','Worldwide','d'],['Locus Index','Worldwide','ds'],['Tor.com','Worldwide','d'],['Goodreads Choice (via export)','Worldwide','d'],['RomanceDB','Worldwide','ds'],['All About Romance','Worldwide','d'],['Stop, You\'re Killing Me! (mysteries)','Worldwide','ds'],['Classic Crime Fiction','Worldwide','ds'],['Gialli.it','Italy','ds'],['Horror Novel Reviews','Worldwide','d'],['Tolkien Gateway','Worldwide','d'],['Fandom wikis','Worldwide','ds'],['Royal Road','Worldwide','dcs'],['Archive of Our Own','Worldwide','ds'],['Wattpad','Worldwide','dcs'],['ScribbleHub','Worldwide','dcs'],['Children\'s Books Online','Worldwide','dc'],['Common Sense Media','Worldwide','d'],['Lexile Find a Book','Worldwide','d'],['Christian Book Distributors','United States','dc'],['Cookbook databases (Eat Your Books)','Worldwide','dc',true]]);
{ const seen = new Set(); for (let i = SRC.length - 1; i >= 0; i--) { if (seen.has(SRC[i].id)) SRC.splice(i, 1); else seen.add(SRC[i].id); } }
const GIVES = {d: 'Details', c: 'Covers', s: 'Series', i: 'ISBN lookup'};
const srcById = id => SRC.concat(S.prefs.customSrc || []).find(s => s.id === id);
if (!S.prefs.srcOn) S.prefs.srcOn = ['open-library', 'google-books', 'wikidata', 'internet-archive', 'mangadex', 'project-gutenberg'];
if (!S.prefs.srcKeys) S.prefs.srcKeys = {};
const srcState = s => s.id === 'google-books' && !S.prefs.srcKeys[s.id] ? ['warn', 'Busy: Google limits lookups without your own key (HTTP 429). Add a free API key.'] : s.key && !S.prefs.srcKeys[s.id] ? ['', 'Needs a free API key'] : ['ok', 'Ready'];
function srcRow(s, on) {
  const st = srcState(s);
  return `<div class="row srow" data-sq="${esc((s.n + ' ' + s.region + ' ' + s.kind).toLowerCase())}" data-skind="${s.kind}" data-son="${on ? 1 : 0}">
    ${on ? `<span class="shandle" aria-hidden="true">${ico('list', 18)}</span>` : ''}<span class="grow"><b>${esc(s.n)}</b><small>${esc(s.region)} · ${[...s.gives].map(g => GIVES[g]).join(', ')}${s.key ? ' · needs a key' : ''}</small>${st[0] === 'warn' ? `<small style="color:var(--warn)">${esc(st[1])}</small>` : ''}</span>
    ${on ? `<button class="ib" data-smove="${s.id}:-1" aria-label="Move up"><span style="display:inline-flex;transform:rotate(180deg)">${ico('chevd', 16)}</span></button><button class="ib" data-smove="${s.id}:1" aria-label="Move down">${ico('chevd', 16)}</button>` : ''}
    <button class="btn sm ghost" data-sinfo="${s.id}">Details</button><input type="checkbox" class="sw" data-son-t="${s.id}" ${on ? 'checked' : ''} aria-label="Use ${esc(s.n)}"></div>`;
}
function sourcesPage() {
  const on = S.prefs.srcOn.map(srcById).filter(Boolean), all = SRC.concat(S.prefs.customSrc || []);
  const regions = [...new Set(all.map(s => s.region))].sort();
  return `<p class="sm muted" style="margin:0 0 12px">${all.length} sources. When you look up a book, FluidLibrary asks the sources you turned on, in your order. Lookups only send the title, author or ISBN.</p>
    <div class="brtools"><label class="search">${ico('search', 18)}<input id="srcq" type="search" placeholder="Search ${all.length} sources" aria-label="Search sources"></label><select id="srcreg" aria-label="Country">${['Any country'].concat(regions).map(r => `<option>${esc(r)}</option>`).join('')}</select></div>
    <div class="views" style="padding:8px 0" role="group" aria-label="Kind"><button class="chip on" data-skf="all">All</button>${SRC_KINDS.map(([k, l]) => `<button class="chip" data-skf="${k}">${l} <span class="muted">${all.filter(s => s.kind === k).length}</span></button>`).join('')}</div>
    ${group(`Turned on <span class="pill">${on.length}</span>`, `<div class="row" style="border:0"><span class="grow sm">When looking up a book</span>${seg('slook', [['first','Use the first good match'],['all','Ask all and let me compare']], S.prefs.srcLook || 'all')}</div><div id="srcon">${on.map(s => srcRow(s, true)).join('')}</div>`)}
    <div id="srcall">${SRC_KINDS.map(([k, l]) => { const xs = all.filter(s => s.kind === k && !S.prefs.srcOn.includes(s.id)); return xs.length ? `<details class="sgrp" data-sgrp="${k}"><summary><b>${l}</b> <span class="muted sm">${xs.length}</span></summary>${xs.map(s => srcRow(s, false)).join('')}</details>` : ''; }).join('')}</div>
    <p class="sm muted" id="srcnone" hidden>No sources match.</p>
    <div class="row" style="border:0"><button class="btn sm" data-act4="addsrc">${ico('plus', 16)}Add a custom source</button><span class="muted xs">OPDS catalogs, SRU library endpoints, or any web address with {isbn} or {query}</span></div>`;
}
function srcFilter() {
  const q = ($('#srcq') || {}).value || '', reg = ($('#srcreg') || {}).value || 'Any country', k = S.srcKind || 'all';
  let n = 0;
  $$('#srcall .srow, #srcon .srow').forEach(r => { const ok = (!q || q.toLowerCase().split(/\s+/).every(w => r.dataset.sq.includes(w))) && (reg === 'Any country' || r.dataset.sq.includes(reg.toLowerCase())) && (k === 'all' || r.dataset.skind === k); r.hidden = !ok; if (ok) n++; });
  const narrow = !!q || reg !== 'Any country' || k !== 'all';
  $$('.sgrp').forEach(g => { g.hidden = !$$('.srow', g).some(r => !r.hidden); if (narrow) g.open = true; });
  const nn = $('#srcnone'); if (nn) nn.hidden = n > 0;
}
function srcInfo(id) {
  const s = srcById(id), st = srcState(s);
  const ov = sheet(s.n, `<div class="pills" style="margin:6px 0 12px"><span class="pill">${esc(SRC_KINDS.find(k => k[0] === s.kind)[1])}</span><span class="pill">${esc(s.region)}</span>${[...s.gives].map(g => `<span class="pill">${GIVES[g]}</span>`).join('')}</div>
    <div class="row"><span class="dot ${st[0] === 'warn' ? 'warn' : ''}"></span><span class="grow">${esc(st[1])}</span></div>
    ${s.key || s.id === 'google-books' ? `<label class="fld" style="margin-top:12px"><span>Your API key <small class="muted">stays on your devices, encrypted</small></span><input type="text" id="skey" value="${esc(S.prefs.srcKeys[s.id] || '')}" placeholder="Paste your key" autocomplete="off"></label><p class="xs muted">${s.id === 'google-books' ? 'Without a key, Google Books shares one small quota with everyone and often answers “too many requests”. A free key from Google Cloud Console fixes that.' : 'This source gives free keys to anyone who signs up.'} <a href="#">How to get a key</a></p>` : ''}
    <div class="row"><span class="grow">What it's sent<small>The title and author, or the ISBN. Nothing else.</small></span></div>
    <div class="row"><span class="grow">If it's busy<small>Waits a moment and tries again, then moves on to your next source</small></span></div>`, {center: true, foot: `${s.key || s.id === 'google-books' ? '<button class="btn pri" data-skeysave>Save key</button>' : ''}<button class="btn ghost" data-stest>Test it</button>`});
  const sv = ov.querySelector('[data-skeysave]'); if (sv) sv.onclick = () => { S.prefs.srcKeys[s.id] = $('#skey', ov).value.trim(); save('prefs'); closeOv(ov); render(true); toast('Key saved'); };
  ov.querySelector('[data-stest]').onclick = () => toast(srcState(s)[0] === 'warn' ? `${s.n}: busy (429). Add a key, or it will be skipped for now.` : `${s.n} answered in 240 ms`);
}
function addSourceSheet() {
  const ov = sheet('Add a custom source', `${seg('cstype', [['opds','OPDS catalog'],['sru','Library (SRU)'],['url','Web address']], 'opds', true)}
    <div style="display:grid;gap:12px;margin-top:12px"><label class="fld"><span>Name</span><input type="text" id="csn" placeholder="My city library"></label><label class="fld"><span>Address</span><input type="url" id="csu" placeholder="https://example.org/opds or …?q={query}"></label></div>
    <p class="xs muted">Use {isbn}, {title}, {author} or {query} in a web address. FluidLibrary reads OPDS, SRU (MARC or Dublin Core) and JSON-LD book data.</p>`, {center: true, foot: '<button class="btn pri" data-csadd>Add source</button>'});
  ov.querySelector('[data-csadd]').onclick = () => { const n = $('#csn', ov).value.trim() || 'Custom source'; const s = {id: 'custom-' + uid(), n, kind: 'custom', region: 'Worldwide', gives: 'dc', key: false}; S.prefs.customSrc = (S.prefs.customSrc || []).concat(s); S.prefs.srcOn.push(s.id); save('prefs'); closeOv(ov); render(true); toast(`${n} added and turned on`); };
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-skf],[data-smove],[data-sinfo],[data-act4]'); if (!t) return;
  const d = t.dataset;
  if (d.skf) { S.srcKind = d.skf; $$('[data-skf]').forEach(c => c.classList.toggle('on', c === t)); return srcFilter(); }
  if (d.smove) { const [id, dir] = d.smove.split(':'), L = S.prefs.srcOn, i = L.indexOf(id), j = i + +dir; if (j < 0 || j >= L.length) return; [L[i], L[j]] = [L[j], L[i]]; save('prefs'); return render(true); }
  if (d.sinfo) return srcInfo(d.sinfo);
  if (d.act4 === 'addsrc') return addSourceSheet();
  if (d.act4 === 'voices') return voicesSheet();
  if (d.act4 === 'bms') return bmSheet();
  if (d.act4 === 'reflowall') return go('prefs-reading');
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.sonT) { const id = t.dataset.sonT; S.prefs.srcOn = t.checked ? S.prefs.srcOn.concat(id) : S.prefs.srcOn.filter(x => x !== id); save('prefs'); render(true); toast(t.checked ? `${srcById(id).n} turned on` : `${srcById(id).n} turned off`); }
  if (t.id === 'srcreg') srcFilter();
});
document.addEventListener('input', e => { if (e.target.id === 'srcq') srcFilter(); });

/* built-in voices: natural voices that run on the device, on every platform */
const VOICES = [['ava','Ava','English (US)','warm, mid',62],['theo','Theo','English (US)','calm, low',62],['mira','Mira','English (UK)','bright',58],['ollie','Ollie','English (UK)','storyteller',60],['lucia','Lucía','Spanish (Spain)','warm',61],['mateo','Mateo','Spanish (Mexico)','calm',61],['camille','Camille','French','soft',63],['jonas','Jonas','German','clear',62],['giulia','Giulia','Italian','bright',60],['ana','Ana','Portuguese (Brazil)','warm',61],['sanne','Sanne','Dutch','clear',59],['haruki','Haruki','Japanese','calm',75],['mei','Mei','Chinese (Mandarin)','clear',78],['jiwoo','Ji-woo','Korean','soft',70],['olga','Olga','Russian','clear',63],['aisha','Aisha','Arabic','warm',66],['priya','Priya','Hindi','warm',64]];
if (!S.prefs.voicesIn) S.prefs.voicesIn = ['ava'];
const voiceName = () => { const v = VOICES.find(x => x[0] === S.prefs.voiceId) || VOICES[0]; return S.prefs.voiceId === 'system' ? 'Your device\'s voice' : `${v[1]} · ${v[2]}`; };
function voicesSheet() {
  const draw = () => `<p class="sm muted" style="margin-top:4px">Natural voices built into FluidLibrary. They run on this device, on Windows, Linux, Android and the web app alike, and work offline once downloaded.</p>
    ${group('On this device', VOICES.filter(v => S.prefs.voicesIn.includes(v[0])).map(v => `<div class="row"><button class="ib" data-vplay="${v[0]}" aria-label="Hear ${v[1]}">${ico('play', 18)}</button><span class="grow"><b>${v[1]}</b><small>${v[2]} · ${v[3]} · ${v[4]} MB</small></span>${(S.prefs.voiceId || 'ava') === v[0] ? '<span class="pill acc">In use</span>' : `<button class="btn sm" data-vuse="${v[0]}">Use</button>`}<button class="ib" data-vdel="${v[0]}" aria-label="Remove ${v[1]}">${ico('trash', 18)}</button></div>`).join(''))}
    ${group('More voices', `<input type="search" placeholder="Search by language" data-vq style="margin:8px 0">` + VOICES.filter(v => !S.prefs.voicesIn.includes(v[0])).map(v => `<div class="row vrow" data-vl="${esc((v[1] + ' ' + v[2]).toLowerCase())}"><button class="ib" data-vplay="${v[0]}" aria-label="Hear ${v[1]}">${ico('play', 18)}</button><span class="grow"><b>${v[1]}</b><small>${v[2]} · ${v[3]} · ${v[4]} MB</small></span><button class="btn sm" data-vget="${v[0]}">${ico('dl', 16)}Download</button></div>`).join(''))}
    ${group('Other voices', `<div class="row"><span class="grow">Your device's own voices<small>Also available, if your system has them</small></span><button class="btn sm ghost" data-vuse="system">Use</button></div>`)}`;
  const ov = sheet('Voices', `<div id="vbody">${draw()}</div>`);
  ov.addEventListener('click', e => {
    const b = e.target.closest('[data-vplay],[data-vget],[data-vuse],[data-vdel]'); if (!b) return; const d = b.dataset;
    if (d.vplay) return toast('“The lantern arrived on a Tuesday…” (sample)');
    if (d.vget) { b.disabled = true; b.innerHTML = '<span class="spin"></span>Downloading'; setTimeout(() => { S.prefs.voicesIn.push(d.vget); save('prefs'); $('#vbody', ov).innerHTML = draw(); toast('Voice ready, works offline'); }, 900); return; }
    if (d.vuse) { S.prefs.voiceId = d.vuse; save('prefs'); $('#vbody', ov).innerHTML = draw(); if (R.el) refreshPanel(); return toast('Voice changed'); }
    if (d.vdel) { S.prefs.voicesIn = S.prefs.voicesIn.filter(x => x !== d.vdel); if (S.prefs.voiceId === d.vdel) S.prefs.voiceId = S.prefs.voicesIn[0] || 'system'; save('prefs'); $('#vbody', ov).innerHTML = draw(); }
  });
  ov.addEventListener('input', e => { if (e.target.matches('[data-vq]')) { const q = e.target.value.toLowerCase(); $$('.vrow', ov).forEach(r => r.hidden = !r.dataset.vl.includes(q)); } });
}

/* sounds: ambience and your own music while you read */
const SOUNDS = [['rain','Rain on the window','cloud'],['cafe','Café','users'],['fire','Fireplace','flame'],['forest','Forest','spark'],['ocean','Ocean waves','map'],['train','Night train','timer'],['library','Quiet library','lib'],['piano','Soft piano','sound']];
if (!R.snd) R.snd = {on: {}, vol: {rain: 60, cafe: 40, fire: 50, forest: 50, ocean: 50, train: 45, library: 30, piano: 50}, music: null, duck: true, mood: false};
function soundsHTML() {
  const s = R.snd, playing = Object.keys(s.on).filter(k => s.on[k]);
  return `<div class="card" style="text-align:center;margin-top:6px"><div class="big" style="font-size:20px">${playing.length || s.music ? 'Playing' : 'Nothing playing'}</div><p class="muted sm">${playing.length ? playing.map(k => SOUNDS.find(x => x[0] === k)[1]).join(' + ') : 'Mix any sounds below, or play your own music.'}${s.music ? ` · ${esc(s.music)}` : ''}</p>${playing.length || s.music ? '<button class="btn sm" data-snd="stop">Stop all</button>' : ''}</div>
    <h4>Ambience</h4><div class="sndgrid">${SOUNDS.map(([k, n, i]) => `<div class="snd ${s.on[k] ? 'on' : ''}"><button data-snd="${k}" aria-pressed="${!!s.on[k]}">${ico(i, 22)}<span>${n}</span></button>${s.on[k] ? `<input type="range" min="0" max="100" value="${s.vol[k]}" data-sndv="${k}" aria-label="${n} volume">` : ''}</div>`).join('')}</div>
    <h4>Your music</h4><div class="row"><span class="grow">${s.music ? esc(s.music) : 'Play a folder or playlist'}<small>MP3, FLAC, OGG and M4A from this device</small></span><button class="btn sm" data-snd="music">${s.music ? 'Change' : 'Choose'}</button></div>
    ${sw('x.duck', s.duck, 'Lower the sounds while reading aloud')}${sw('x.mood', s.mood, 'Match the book\'s mood', 'Rain for mysteries, a fire for cozy reads')}
    <h4>Stop after</h4>${seg('sndtimer', [[0,'Never'],[15,'15 min'],[30,'30 min'],['ch','End of chapter']], s.timer || 0, true)}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-snd]'); if (!b || !R.el) return; const k = b.dataset.snd, s = R.snd;
  if (k === 'stop') { s.on = {}; s.music = null; }
  else if (k === 'music') { s.music = 'Evening playlist · 14 songs'; toast('Opens your file picker (sample)'); }
  else s.on[k] = !s.on[k];
  refreshPanel(); sndBadge();
});
document.addEventListener('input', e => { const v = e.target.dataset && e.target.dataset.sndv; if (v) R.snd.vol[v] = +e.target.value; });
function sndBadge() { const b = $('[data-q="sounds"]', R.el); if (b) b.classList.toggle('playing', Object.values(R.snd.on).some(Boolean) || !!R.snd.music); }

/* smart reflow for PDFs */
const REFLOW = [['outline','Chapters from the PDF\'s bookmarks','Its table of contents decides where chapters start'],['headings','Find headings by type size','For PDFs without bookmarks: big or bold lines become headings'],['newpage','Start each chapter on a new page','Like a printed book'],['heads','Remove running headers and footers','The book title or chapter name repeated at the top or bottom of every page'],['pagenums','Remove page numbers',''],['join','Join paragraphs split across pages','And words broken with a hyphen at the end of a line'],['tocpages','Skip the printed contents pages','The app has its own table of contents'],['notes','Move footnotes to the end of the chapter','Each note keeps a link back'],['figures','Keep pictures, tables and equations as images','Cut from the original page so nothing is lost'],['marks','Show where the original pages begin','A small page number in the margin']];
if (!S.prefs.reflow) S.prefs.reflow = {outline: true, headings: true, newpage: true, heads: true, pagenums: true, join: true, tocpages: true, notes: true, figures: true, marks: false};
const reflowHTML = (scope) => `<h4>Smart reflow</h4><p class="muted xs" style="margin:0 0 6px">How the PDF's pages become flowing text. ${scope === 'book' ? 'Changes here apply to this book.' : 'Defaults for every PDF; each book can change them.'}</p>
  ${REFLOW.map(([k, l, sub]) => sw('prefs.reflow.' + k, S.prefs.reflow[k], l, sub)).join('')}
  ${scope === 'book' ? `<button class="btn sm ghost" data-act4="reflowall" style="margin-top:8px">Defaults for all PDFs</button>` : ''}`;

/* bookmarks: one tap away while reading */
function bmSheet() {
  const bms = S.bms.filter(m => m.book === R.b.id);
  const ov = sheet('Bookmarks', bms.length ? bms.map(m => `<button class="bmitem" data-bmjump="${m.id}" style="width:100%">${bmSvg(design(m.design), 40, 120)}<span style="flex:1;min-width:0;text-align:left"><b>${esc(m.where)}</b>${m.note ? `<br><span class="sm muted">${esc(m.note)}</span>` : ''}<br><span class="xs muted">${esc(m.at)}</span></span>${ico('chevr', 18)}</button>`).join('') + `<button class="btn sm" data-r="bm" style="margin-top:10px">${ico('plus', 16)}Bookmark this page</button>` : `<p class="muted">No bookmarks in this book yet. Tap the bookmark at the top to add one.</p>`);
  ov.addEventListener('click', e => { const b = e.target.closest('[data-bmjump]'); if (!b) return; const m = S.bms.find(x => x.id === b.dataset.bmjump); closeOv(ov); if (S.r.layout !== 'scroll') { setPage(Math.min(R.pages - 1, m.page % R.pages)); drawInk(); } toast('Jumped to ' + m.where); });
}
// Bookmark ticks on the position slider: tap one to jump.
function bmTicks() {
  const sc = $('.scrub', R.el); if (!sc || R.b.fmt === 'CBZ') return; $$('.bmtick', sc).forEach(x => x.remove());
  const r = $('#rscrub', R.el); if (!r) return;
  S.bms.filter(m => m.book === R.b.id).forEach(m => { const f = R.pages > 1 ? (m.page % R.pages) / (R.pages - 1) : 0; r.insertAdjacentHTML('afterend', `<button class="bmtick" data-bmjump2="${m.id}" style="left:calc(${r.offsetLeft}px + ${f} * ${r.offsetWidth}px)" aria-label="Go to bookmark: ${esc(m.where)}" title="${esc(m.where)}"></button>`); });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-bmjump2]'); if (!b || !R.el) return; const m = S.bms.find(x => x.id === b.dataset.bmjump2); setPage(Math.min(R.pages - 1, m.page % R.pages)); drawInk(); toast(m.where); });

/* categories editor (Settings › Library) */
function catsSheet() {
  const draw = () => allCats().map(c => { const n = books.filter(b => b.genre === c).length; return `<div class="row"><span class="grow">${esc(c)}<small>${n} book${n === 1 ? '' : 's'}</small></span>${c !== 'Uncategorized' ? `<button class="btn sm ghost" data-catren="${esc(c)}">Rename</button><button class="ib" data-catdel="${esc(c)}" aria-label="Delete ${esc(c)}">${ico('trash', 18)}</button>` : ''}</div>`; }).join('');
  const ov = sheet('Categories', `<div id="catl">${draw()}</div>`, {foot: '<button class="btn pri" data-catadd>New category</button>'});
  ov.addEventListener('click', e => {
    const d = e.target.closest('[data-catren],[data-catdel],[data-catadd]'); if (!d) return;
    if (d.dataset.catdel) { const c = d.dataset.catdel; S.prefs.cats = (S.prefs.cats || []).filter(x => x !== c); books.forEach(b => { if (b.genre === c) b.genre = 'Uncategorized'; }); save('prefs'); toast(`“${c}” deleted. Its books are now Uncategorized.`); }
    if (d.dataset.catren) { const c = d.dataset.catren; books.forEach(b => { if (b.genre === c) b.genre = c + ' (renamed)'; }); toast('In the app you type the new name here'); }
    if (d.dataset.catadd !== undefined) { S.prefs.cats = (S.prefs.cats || []).concat('New category ' + ((S.prefs.cats || []).length + 1)); save('prefs'); }
    $('#catl', ov).innerHTML = draw();
  });
}
document.addEventListener('click', e => { if (e.target.closest('[data-act4="cats"]')) catsSheet(); });

/* about this book, without leaving the reader */
function aboutSheet() {
  const b = R.b;
  sheet('About this book', `<div style="display:flex;gap:14px;align-items:flex-start"><div style="width:84px;flex:none">${cover(b)}</div><div style="min-width:0"><b style="font-size:17px">${esc(b.t)}</b><div class="muted sm">by ${esc(b.a)}${b.year ? ' · ' + b.year : ''}</div><div class="muted xs" style="margin-top:4px">${esc(b.fmt)} · ${b.pages} pages · ${esc(b.genre)}</div></div></div>
    <p class="blurb" style="margin-top:14px">${b.blurb ? esc(b.blurb) : '<span class="muted">No description yet.</span>'}</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn sm" data-act="fetchmeta" data-id="${b.id}">Look up online</button><button class="btn sm ghost" data-edit="${b.id}">Edit details</button></div>`);
}
