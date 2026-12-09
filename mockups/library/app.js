/* FluidLibrary clickable mockup. Simulates screens only; all people, books and numbers are made up. */
{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = { get(k, d) { try { const v = localStorage.getItem('fl-' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('fl-' + k, JSON.stringify(v)); } catch {} } };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- made-up data ---------- */
const B = (id, t, a, c, pages, prog, genre, series, sn, rating, fmt, drm, moods, blurb) => ({id, t, a, c, pages, prog, genre, series, sn, rating, fmt, drm, moods, blurb});
const books = [
  B(1,'The Lantern Cartographer','Ilse Varrow',['#1d3b5c','#2f6690','#f3d27a'],412,.37,'Fantasy','The Saltglass Maps',1,5,'EPUB',false,['cozy'],'In a harbor city where every street moves with the tide, a young mapmaker inherits a lantern that shows the roads that are about to exist. To keep it, she must chart a route no one has survived.'),
  B(2,'Tidewright','Ilse Varrow',['#0f4c4c','#1c7c7c','#e9f1df'],468,null,'Fantasy','The Saltglass Maps',2,0,'EPUB',false,[],'The second Saltglass map leads under the sea wall, into the drowned archive where the tide keeps its ledgers.'),
  B(3,'A Quiet Number','Teodor Halsey',['#5a1e1e','#8f2d2d','#f5e6d8'],288,1,'Mystery',null,0,4,'EPUB',false,['short'],'A retired actuary notices that one name keeps reappearing in the death tables of a small coastal town, always one year early.'),
  B(4,'Ninefold Garden','Priya Anand-Kell',['#2e4a1e','#4d7a2f','#f0f5d8'],196,null,'Literary',null,0,0,'PDF',false,['cozy','short'],'Nine short pieces set in one rooftop garden over a single summer, told by the plants\' unlikely caretakers.'),
  B(5,'Static Over Ardent','Rook Delaney',['#14141c','#3a2d5c','#9ef0ff'],624,.72,'Science fiction','Ardent Relay',1,4,'MOBI',false,[],'A signal from a colony ship lost a century ago starts answering questions nobody has asked yet.'),
  B(6,'The Ardent Silence','Rook Delaney',['#1a1430','#4a2f6b','#ffd38a'],588,null,'Science fiction','Ardent Relay',2,0,'EPUB',true,[],'Contact has a cost, and the relay crew are the first to pay it.'),
  B(7,'Sourdough for Insomniacs','Marta Quill',['#c98a3a','#e3b46b','#3b2410'],164,.12,'Cooking',null,0,5,'PDF',false,['cozy','short'],'Night-shift bread: forty recipes timed around a sleepless schedule, with notes on starters that forgive you.'),
  B(8,'Paper Moths','Juniper Hale',['#e9d6c5','#cfa98a','#4b2e2a'],240,null,'Romance',null,0,0,'EPUB',false,['cozy','short'],'Two rival bookbinders are forced to share a stall at the winter market. Neither will admit who is leaving the notes.'),
  B(9,'Iron Orchard Vol. 1','Kaito Mirebeau',['#d63a2f','#f2683a','#fff3e0'],180,.5,'Manga','Iron Orchard',1,4,'CBZ',false,['short'],'A farm girl and a decommissioned war robot try to bring an orchard back from rust. Reads right to left.'),
  B(10,'Iron Orchard Vol. 2','Kaito Mirebeau',['#2f6bd6','#3a9af2','#fff3e0'],176,null,'Manga','Iron Orchard',2,0,'CBZ',false,['short'],'Harvest season brings scrap hunters to the orchard gate.'),
  B(11,'The Long Way Down the Map','Ilse Varrow',['#3e2a14','#7a5528','#f6e7c1'],352,null,'Fantasy',null,0,0,'EPUB',false,[],'A standalone tale of a courier who delivers letters to places that no longer exist.'),
  B(12,'Grammar of Rivers','Odile Banerjee',['#16425b','#2f7f9e','#d9f0f7'],512,null,'Nonfiction',null,0,0,'PDF',false,[],'How rivers shaped the words we use for time, debt and belonging, told one delta at a time.'),
  B(13,'Small Hours Club','Teodor Halsey',['#202a24','#3d5a4a','#e8d38f'],318,null,'Mystery',null,0,0,'EPUB',true,[],'Four night-shift workers find the same stranger in each of their security tapes.'),
  B(14,'Wren and the Weather Engine','Bea Olatunde',['#f2b134','#f7d36b','#2a2335'],132,1,'Kids',null,0,5,'EPUB',false,['cozy','short'],'Wren builds a machine that can make one cloud. Then it makes a second one on its own.'),
  B(15,'Field Notes on Patience','Hollis Brandt',['#6b6f5c','#9aa086','#fbfaf3'],224,null,'Nonfiction',null,0,0,'TXT',false,['short'],'Essays from a decade of birdwatching in the same three acres.'),
  B(16,'Cinder Choir','Juniper Hale',['#3b0d24','#7a1d48','#ffc7da'],436,.05,'Romance',null,0,0,'AZW3',false,[],'A choir director with a ruined voice and a pyrotechnician who cannot sing a note.'),
  B(17,'Atlas of Lost Recipes','Marta Quill',['#7a2e12','#b5541f','#fde7c8'],298,null,'Cooking',null,0,4,'EPUB',false,['cozy'],'Dishes recovered from letters, ledgers and one very stubborn grandmother.'),
  B(18,'The Glass Committee','Odile Banerjee',['#2b2d42','#4a4e75','#edf2f4'],840,null,'Literary',null,0,0,'EPUB',false,[],'Three generations of a family that makes stained glass for buildings that keep being torn down.'),
];
const wishlist = [
  {t:'The Drowned Archive', a:'Ilse Varrow', price:'$14.99', drop:'$9.99 alert set', lib:'2 copies at your library'},
  {t:'Ardent Relay: Shorts', a:'Rook Delaney', price:'$4.99', drop:'Lowest in 90 days', lib:'Waitlist, about 3 weeks'},
];
const friends = ['Juno Park','Rhea Talmadge','Sam Ostrowski'];
const dict = {
  lantern:['noun','A lamp with a transparent case protecting the flame.','linterna'],
  cartographer:['noun','A person who draws or produces maps.','cartógrafa'],
  harbor:['noun','A place on the coast where ships may moor in shelter.','puerto'],
  ledger:['noun','A book in which accounts or records are kept.','libro mayor'],
  tide:['noun','The alternate rising and falling of the sea.','marea'],
  compass:['noun','An instrument showing the direction of magnetic north.','brújula'],
  brine:['noun','Water strongly saturated with salt.','salmuera'],
  quay:['noun','A stone or metal platform lying alongside water for loading ships.','muelle'],
  vellum:['noun','Fine parchment, used for writing or maps.','vitela'],
  meridian:['noun','A circle of constant longitude passing through a place.','meridiano'],
};
const chapterText = [
  ['h','Chapter Two: The Moving Streets'],
  'Nobody in Saltmere trusted a map older than a week. The streets shifted with the tide, curling like ribbon around the harbor, and every morning the cartographers climbed the bell tower to measure where the city had wandered overnight.',
  'Wren Ostler had climbed it for six years. She knew which stairs complained, which bells were cracked, and which of the old guild masters would pretend not to see her vellum sheets spread across the landing.',
  'The lantern arrived on a Tuesday, wrapped in oilcloth and string. There was no letter, only a label in her grandmother\'s cramped hand: for the roads that are not built yet. Wren laughed at it, and then she lit it.',
  'The light did not fall where it should. It spilled sideways across the quay, along the brine-dark stones, and drew a thin gold line down an alley that had not been there at breakfast. The line ended at a door. The door was open.',
  '"You are not supposed to have that," said a voice behind her. It belonged to Master Corrin, keeper of the city ledger, who had never once in six years spoken to her first.',
  'He looked at the lantern the way a sailor looks at weather. "Your grandmother charted one road with it. One. It took her forty years to come back."',
  'Wren turned the brass key at the base, and the gold line brightened. Somewhere below, the tide was coming in, and the city began, very gently, to move.',
  'She did what every good cartographer does when the world refuses to sit still. She took out her compass, wrote the date and the hour in the margin, and began to draw.',
  'The alley bent twice to the left and once, impossibly, upward. At the top was a square she had never seen, paved in green glass, with a fountain that ran in reverse, water climbing out of the basin and back into a stone fish\'s mouth.',
  'Corrin had followed her. He stood at the edge of the glass with his ledger pressed to his chest like a shield. "Write down everything," he said quietly. "Every turn. If the tide takes this square tonight, you are the only record it ever existed."',
  'So she wrote. She measured the fountain by paces, the arches by the span of her hands, the angle of the light by the meridian line she had memorized as a child. The lantern hummed in her fist, warm as bread.',
  'When the bells rang the half hour, the square shivered. The edges of the glass began to fold inward, like a page being turned by a careful hand, and Wren understood that she had perhaps a minute left to finish the map.',
  ['h','Chapter Three: The Ledger of Low Water'],
  'Morning in the archive smelled of dust and seawater. The ledgers were stacked to the ceiling, each one bound in sharkskin and tied with a ribbon whose color marked the year.',
  'Corrin set a lamp between them and opened the oldest book he owned. Its pages were water-stained in the shape of tides, high marks and low marks running like a coastline across the text.',
  '"Your grandmother\'s road is in here," he said. "Somewhere. She wrote in a cipher only the tide could read."',
];
const studyVocab = [
  {w:'meridian', d:'A circle of constant longitude.', b:'The Lantern Cartographer', ok:true},
  {w:'actuary', d:'A person who compiles and analyses statistics to calculate risk.', b:'A Quiet Number', ok:false},
  {w:'quay', d:'A platform alongside water for loading ships.', b:'The Lantern Cartographer', ok:false},
  {w:'heliograph', d:'A signalling device that reflects sunlight with a mirror.', b:'Static Over Ardent', ok:true},
];

/* ---------- state ---------- */
const S = {
  view: 'library', sort: store.get('sort','category'), layout: store.get('layout','shelf'), q: '', mood: null,
  demo: 'normal',
  prefs: Object.assign({theme:'system', accent:null, hc:false, curl:true, sound:true, perf:false, eink:false, sync:'webdav', autoImport:true, src:'openlibrary', channel:'stable', kids:false, lock:false, ambience:'off'}, store.get('prefs',{})),
  r: Object.assign({mode:'paged', fs:19, lh:1.6, font:'Literata', margin:4, theme:'light', spread:true, justify:true}, store.get('reader',{})),
  hl: store.get('hl', [{book:1, s:5, color:'y', text:'The light did not fall where it should.', note:'Foreshadowing for the gold line?'}]),
  vocab: store.get('vocab', studyVocab),
  bm: Object.assign({preset:'stripes', c1:'#1d3b5c', c2:'#f3d27a', text:'Keep going', font:'Playfair Display', hole:true, qr:false, size:'2x6'}, store.get('bm',{})),
  myBms: store.get('mybms', []),
  imported: [],
};
const saveP = () => store.set('prefs', S.prefs);
const saveR = () => store.set('reader', S.r);

function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('show'), 2600); }
function applyPrefs() {
  const root = document.documentElement;
  if (S.prefs.theme === 'system') root.removeAttribute('data-theme'); else root.dataset.theme = S.prefs.theme;
  root.classList.toggle('hc', S.prefs.hc);
  document.body.classList.toggle('perf', S.prefs.perf || reduced);
  if (S.prefs.accent) root.style.setProperty('--acc', S.prefs.accent); else root.style.removeProperty('--acc');
}
const fx = () => S.prefs.curl && !S.prefs.perf && !S.prefs.eink && !reduced;

/* ---------- covers, spines ---------- */
function cover(b, size = 12) {
  const [c1, c2, c3] = b.c;
  return `<div class="cv" style="font-size:${size}px;background:linear-gradient(160deg,${c1},${c2});color:${c3}"><span class="orn" style="background:${c3}"></span><div class="ct">${esc(b.t)}</div><div class="ca">${esc(b.a.toUpperCase())}</div></div>`;
}
const hash = n => { let x = Math.sin(n * 99.13) * 10000; return x - Math.floor(x); };
function spine(b) {
  const [c1, c2, c3] = b.c;
  const w = Math.round(22 + Math.min(1, (b.pages - 100) / 800) * 38);
  const h = Math.round(168 + hash(b.id) * 40);
  const mid = b.prog > 0 && b.prog < 1;
  const sur = b.a.split(' ').pop();
  const label = `${b.t} by ${b.a}, ${b.pages} pages${mid ? ', ' + Math.round(b.prog * 100) + '% read' : b.prog === 1 ? ', finished' : ''}`;
  return `<button class="spine" data-id="${b.id}" style="width:${w}px;height:${h}px;background:linear-gradient(90deg,${c1},${c2} 55%,${c1});color:${c3}" aria-label="${esc(label)}" title="${esc(b.t)}">
    <span class="band1" style="background:${c3}"></span><span class="st">${esc(b.t)}</span><span class="band2" style="background:${c3}"></span><span class="sa">${esc(sur.slice(0,6))}</span>
    ${mid ? `<span class="bm" style="background:linear-gradient(${S.bm.c1},${S.bm.c2})"></span>` : ''}</button>`;
}
const allBooks = () => books.concat(S.imported);
function filtered() {
  const q = S.q.trim().toLowerCase();
  return allBooks().filter(b => (!q || [b.t, b.a, b.genre, b.series || ''].join(' ').toLowerCase().includes(q))
    && (!S.mood || (S.mood === 'short' ? b.pages <= 250 : b.moods.includes(S.mood))));
}
function groups(list) {
  const g = new Map(); const add = (k, b) => { if (!g.has(k)) g.set(k, []); g.get(k).push(b); };
  if (S.sort === 'category') list.forEach(b => add(b.genre, b));
  if (S.sort === 'series') { list.filter(b => b.series).sort((x, y) => x.sn - y.sn).forEach(b => add(b.series, b)); list.filter(b => !b.series).forEach(b => add('Standalone', b)); }
  if (S.sort === 'reading') { list.forEach(b => add(b.prog > 0 && b.prog < 1 ? 'Currently reading' : b.prog === 1 ? 'Finished' : 'Not started', b)); }
  if (S.sort === 'rating') { list.slice().sort((x, y) => y.rating - x.rating).forEach(b => add(b.rating ? '★'.repeat(b.rating) : 'Unrated', b)); }
  if (S.sort === 'reading') return ['Currently reading','Not started','Finished'].filter(k => g.has(k)).map(k => [k, g.get(k)]);
  return [...g];
}

/* ---------- library ---------- */
function viewLibrary() {
  const sorts = [['category','Category'],['series','Series'],['reading','Currently reading'],['rating','Rating']];
  const moods = [['cozy','Cozy reads'],['short','Under 3 hours'],['wish','Wishlist']];
  let body = '';
  if (S.demo === 'error') body += `<div class="banner err" role="alert"><div class="grow"><b>Sync paused.</b> Your WebDAV server rejected the login 3 minutes ago. Reading and notes keep working offline and will sync later.</div><button class="btn sm" data-act="retry">Retry</button><button class="btn sm ghost" data-go="prefs">Sync settings</button></div>`;
  if (S.demo === 'loading') body += `<div class="banner"><div class="grow"><b>Importing 4 of 12 books</b> from the watched folder Downloads/Books. Reading metadata and covers.<div class="bar"><i style="width:33%"></i></div></div><button class="btn sm ghost" data-act="cancelimport">Cancel</button></div>`;
  if (S.demo === 'empty') {
    body += `<div class="empty"><div class="drop" id="drop"><svg width="72" height="72" viewBox="0 0 24 24" fill="var(--acc)" aria-hidden="true"><path d="M4 4h4v16H4zM10 4h3v16h-3zM15.5 5.2l3-.8 3.6 14.6-3 .8z"/></svg>
      <h2>Your shelves are empty</h2><p class="muted">Drop EPUB, PDF, MOBI, AZW3, CBZ, CBR or TXT files here. Books stay on this device; nothing needs an account.</p>
      <div class="chips" style="justify-content:center"><label class="btn pri">Choose files<input type="file" multiple hidden data-act="files"></label><button class="btn" data-act="import">Watched folder, Calibre, OPDS…</button></div></div></div>`;
    return shell('Library', body);
  }
  body += `<div class="chips" role="group" aria-label="Sort shelves">${sorts.map(([k, l]) => `<button class="chip ${S.sort === k && !S.mood ? 'on' : ''}" data-sort="${k}">${l}</button>`).join('')}
    <span style="width:1px;background:var(--line);margin:0 4px"></span>${moods.map(([k, l]) => `<button class="chip ${S.mood === k ? 'on' : ''}" data-mood="${k}">${l}</button>`).join('')}</div>`;
  if (S.mood === 'wish') {
    body += `<div class="cards">${wishlist.map(w => `<div class="card"><h3>${esc(w.t)}</h3><div class="muted">${esc(w.a)}</div><p><b>${w.price}</b> · ${esc(w.drop)}</p><p class="muted">${esc(w.lib)}</p><div class="chips"><a class="btn sm" href="#library" data-act="libby">Borrow with Libby</a><button class="btn sm ghost" data-act="alert">Edit price alert</button></div></div>`).join('')}</div>`;
    return shell('Library', body);
  }
  const list = filtered();
  if (!list.length) body += `<div class="empty"><h2>No books match “${esc(S.q)}”</h2><p class="muted">Try an author, a series or a genre.</p><button class="btn" data-act="clearq">Clear search</button></div>`;
  else if (S.layout === 'grid') body += `<div class="grid">${list.map(b => `<button class="tile" data-id="${b.id}" aria-label="${esc(b.t)} by ${esc(b.a)}">${cover(b, 13)}<b>${esc(b.t)}</b><small>${esc(b.a)}</small>${b.prog ? `<div class="bar"><i style="width:${b.prog * 100}%"></i></div>` : ''}</button>`).join('')}</div>`;
  else body += `<div class="wall"><div class="shelves">${groups(list).map(([k, bs]) => `<section class="shelfrow"><div class="shelfhead">${esc(k)} <small>${bs.length} book${bs.length > 1 ? 's' : ''}</small></div>
      <div class="shelf" role="list">${S.demo === 'loading' && k === groups(list)[0][0] ? [1,2,3].map(i => `<span class="spine skel" style="width:${28 + i * 6}px;height:${180 + i * 6}px"></span>`).join('') : ''}${bs.map(spine).join('')}</div><div class="plank"></div></section>`).join('')}</div></div>
      <p class="muted" style="font-size:13px">Tap a spine to pull the book out. Spine color comes from the cover; thicker spines are longer books. A ribbon marks books you're partway through. Arrow keys move along a shelf.</p>`;
  return shell('Library', body);
}
function shell(title, body) {
  const lib = S.view === 'library';
  return `<div class="top"><h1>${title}</h1>${lib ? `<label class="search"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/></svg><input id="q" type="search" placeholder="Search title, author, series, genre" value="${esc(S.q)}" aria-label="Search library"></label>
    <div class="seg" role="group" aria-label="Layout"><button data-layout="shelf" class="${S.layout === 'shelf' ? 'on' : ''}">Shelf</button><button data-layout="grid" class="${S.layout === 'grid' ? 'on' : ''}">Grid</button></div>
    <button class="btn pri" data-act="import">Add books</button>` : ''}</div>${body}`;
}

/* ---------- pull-out stage ---------- */
let stageBook = null;
function backFace(b) {
  const by = allBooks().filter(x => x.a === b.a && x.id !== b.id);
  const sim = allBooks().filter(x => x.genre === b.genre && x.a !== b.a);
  const pct = Math.round((b.prog || 0) * 100);
  return `<div class="back"><h3>${esc(b.t)}</h3><div class="muted">${esc(b.a)}${b.series ? ` · ${esc(b.series)} #${b.sn}` : ''} · ${b.fmt}${b.drm ? ' · DRM' : ''}</div>
    <div class="stars" role="group" aria-label="Your rating">${[1,2,3,4,5].map(i => `<button class="icon" style="width:28px;height:28px;color:inherit" data-rate="${i}" aria-label="${i} star${i > 1 ? 's' : ''}">${i <= b.rating ? '★' : '☆'}</button>`).join('')}</div>
    <div class="bar"><i style="width:${pct}%"></i></div><small class="muted">${b.prog === 1 ? 'Finished' : b.prog ? pct + '% read · about ' + Math.round(b.pages * (1 - b.prog) * 1.6 / 60) + ' h left' : 'Not started · about ' + Math.round(b.pages * 1.6 / 60) + ' h'}</small>
    <p class="blurb" id="blurb">${esc(b.blurb)}</p><small class="muted">Blurb from the book file. <button class="btn sm ghost" data-act="editblurb">Edit</button><button class="btn sm ghost" data-act="isbn">Look up by ISBN</button></small>
    ${by.length ? `<h3 style="margin-top:10px;font-size:13px">More by ${esc(b.a)}</h3><div class="minis">${by.map(x => `<button class="tile" data-mini="${x.id}" aria-label="${esc(x.t)}">${cover(x, 6)}</button>`).join('')}</div>` : ''}
    ${sim.length ? `<h3 style="margin-top:10px;font-size:13px">Similar ${esc(b.genre.toLowerCase())}</h3><div class="minis">${sim.slice(0, 5).map(x => `<button class="tile" data-mini="${x.id}" aria-label="${esc(x.t)}">${cover(x, 6)}</button>`).join('')}</div>` : ''}</div>`;
}
function openStage(b, fromEl) {
  stageBook = b;
  const st = $('#stage'); st.hidden = false;
  const H = Math.min(430, innerHeight * .58), W = H * .66, D = Math.max(18, Math.min(56, b.pages / 14));
  const sr = fromEl ? fromEl.getBoundingClientRect() : {left: innerWidth / 2, top: innerHeight / 2, width: D, height: H * .5};
  st.innerHTML = `<p class="hint">Tap the cover to open · Flip for the back · Swipe down or press Esc to put it back</p>
    <div class="book3d" id="b3d" tabindex="0" role="button" aria-label="${esc(b.t)}. Press Enter to open." style="--w:${W}px;--h:${H}px;--d:${D}px;width:${W}px;height:${H}px;--endp:${b.c[0]}">
      <div class="firstpage"><p style="text-align:center;margin-top:30%"><b>${esc(b.t)}</b><br><i>${esc(b.a)}</i></p></div>
      <div class="hinge"><div class="face">${cover(b, 17)}</div><div class="face endp"></div></div>
      <div class="face back">${backFace(b)}</div>
      <div class="face spinef" style="background:linear-gradient(90deg,${b.c[0]},${b.c[1]},${b.c[0]});color:${b.c[2]};display:grid;place-items:center"><span style="writing-mode:vertical-rl;transform:rotate(180deg);font-weight:800;font-size:12px">${esc(b.t)}</span></div>
      <div class="face pages"></div></div>
    <div class="stagebar"><button class="btn pri" data-st="open">Open</button><button class="btn" data-st="flip">Flip over</button><button class="btn" data-st="share">Share</button><button class="btn" data-st="back">Put back</button></div>`;
  const el = $('#b3d');
  const target = () => { el.style.left = (innerWidth / 2 - W / 2) + 'px'; el.style.top = (innerHeight / 2 - H / 2 - 20) + 'px'; };
  el.style.left = (sr.left + sr.width / 2 - W / 2) + 'px'; el.style.top = (sr.top + sr.height / 2 - H / 2) + 'px';
  const fromTile = fromEl && fromEl.classList.contains('tile');
  el.style.transform = fromTile ? `scale(${(sr.width / W).toFixed(3)})` : `scale(${(sr.height / H).toFixed(3)}) rotateY(90deg)`;
  el.dataset.side = 'front';
  requestAnimationFrame(() => requestAnimationFrame(() => { st.classList.add('in'); target(); el.style.transform = 'rotateY(-8deg)'; el.focus({preventScroll: true}); }));
  el._sr = sr;
}
function flip() { const el = $('#b3d'); if (!el) return; const back = el.dataset.side !== 'back'; el.dataset.side = back ? 'back' : 'front'; el.style.transform = back ? 'rotateY(180deg)' : 'rotateY(-8deg)'; }
function putBack() {
  const st = $('#stage'), el = $('#b3d'); if (!el) return;
  const sp = $(`.spine[data-id="${stageBook.id}"]`); const sr = sp ? sp.getBoundingClientRect() : el._sr;
  const H = el.offsetHeight, W = el.offsetWidth;
  el.style.left = (sr.left + sr.width / 2 - W / 2) + 'px'; el.style.top = (sr.top + sr.height / 2 - H / 2) + 'px';
  el.style.transform = `scale(${(sr.height / H).toFixed(3)}) rotateY(90deg)`; st.classList.remove('in');
  setTimeout(() => { st.hidden = true; st.innerHTML = ''; sp && sp.focus({preventScroll: true}); }, fx() ? 600 : 0);
}
function openFromStage() {
  const el = $('#b3d'), b = stageBook;
  if (el.dataset.side === 'back') { flip(); return; }
  if (!fx()) { closeStage(); openReader(b); return; }
  el.style.transform = `translateX(${el.offsetWidth / 2}px) rotateY(0deg) scale(1.05)`; el.classList.add('open');
  setTimeout(() => { closeStage(); openReader(b); }, 950);
}
function closeStage() { const st = $('#stage'); st.hidden = true; st.classList.remove('in'); st.innerHTML = ''; }

/* ---------- reader ---------- */
const R = {}; // live reader state
function renderText(bionic) {
  let si = 0;
  return chapterText.map(p => {
    if (Array.isArray(p)) return `<h2>${esc(p[1])}</h2>`;
    const sents = p.match(/[^.!?]+[.!?]+["”]?\s*|[^.!?]+$/g) || [p];
    return '<p>' + sents.map(s => `<span class="s" data-s="${si++}">` + s.trim().split(/\s+/).map(w => {
      const inner = bionic ? `<b>${esc(w.slice(0, Math.ceil(w.length / 2)))}</b>${esc(w.slice(Math.ceil(w.length / 2)))}` : esc(w);
      return `<span class="w">${inner}</span>`;
    }).join(' ') + '</span>').join(' ') + '</p>';
  }).join('');
}
const icons = {
  back:'<path d="M15.4 5.4 14 4l-8 8 8 8 1.4-1.4L8.8 12z"/>', aa:'<path d="M3 19 8 5h2l5 14h-2.2l-1.2-3.5H6.4L5.2 19zm4-5.5h4l-2-5.8zM17.5 19c-1.6 0-2.7-1-2.7-2.4 0-1.6 1.3-2.5 3.6-2.5h1.4v-.4c0-.8-.5-1.3-1.5-1.3-.8 0-1.4.3-1.7 1l-1.5-.7c.5-1.2 1.7-1.9 3.3-1.9 2.1 0 3.3 1.1 3.3 3V19h-1.8v-.9c-.5.6-1.4.9-2.4.9zm.5-1.4c1 0 1.8-.6 1.8-1.5v-.6h-1.3c-1.2 0-1.8.4-1.8 1 0 .7.5 1.1 1.3 1.1z"/>',
  tts:'<path d="M3 9h4l5-4v14l-5-4H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/>',
  focus:'<path d="M3 3h6v2H5v4H3zm12 0h6v6h-2V5h-4zM3 15h2v4h4v2H3zm16 0h2v6h-6v-2h4zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z"/>',
  notes:'<path d="M5 3h14v18l-7-4-7 4zm2 2v12.3l5-2.8 5 2.8V5z"/>', share:'<path d="M18 16a3 3 0 0 0-2.2 1l-7-4a3 3 0 0 0 0-2l7-4A3 3 0 1 0 15 5l-7 4a3 3 0 1 0 0 6l7 4A3 3 0 1 0 18 16z"/>',
  more:'<path d="M12 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/>', bm:'<path d="M6 3h12v18l-6-4-6 4z"/>',
};
const ib = (k, label, act) => `<button class="icon" data-r="${act}" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24">${icons[k]}</svg></button>`;
function openReader(b) {
  Object.assign(R, {b, page: 0, pages: 1, tts: null, focus: null, bionic: false, side: false, draw: false, auto: null});
  const el = document.createElement('div'); el.id = 'reader'; el.className = 'reader'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Reading ' + b.t);
  document.body.appendChild(el); R.el = el; renderReader();
  if (b.prog > 0 && b.prog < 1) setTimeout(() => toast('Resumed where you left off, 2 min ago on your phone'), 400);
}
function renderReader() {
  const b = R.b, el = R.el, r = S.r, comic = b.fmt === 'CBZ';
  el.className = `reader ${S.prefs.eink ? 'eink' : r.theme}`;
  el.style.setProperty('--fs', r.fs + 'px'); el.style.setProperty('--lh', r.lh); el.style.setProperty('--rf', `'${r.font}'`);
  el.innerHTML = `<div class="rbar">${ib('back','Back to library','close')}<span class="t">${esc(b.t)}${comic ? ' · ' + (R.rtl === false ? 'Left to right' : 'Right to left') : ' · Chapter 2'}</span>
    ${comic ? `<button class="btn sm ghost" data-r="rtl">${R.rtl === false ? 'LTR' : 'RTL'}</button>` : ib('aa','Text and layout','aa') + ib('tts','Read aloud','tts') + ib('focus','Focus modes','focus')}
    ${ib('bm','Add bookmark','bm')}${comic ? '' : ib('notes','Highlights and notes','notes')}${ib('share','Share book','share')}${ib('more','More','more')}</div>
    ${R.tts ? ttsBar() : ''}
    <div class="rbody" id="rbody">${comic ? comicPage() : R.side ? sideBySide() : `<div class="pagearea" id="pa" style="inset:8px ${r.margin}vw"><div class="flow ${r.mode === 'scroll' ? 'scroll' : ''} ${R.bionic ? 'bionic' : ''}" id="flow" style="text-align:${r.justify ? 'justify' : 'left'}">${renderText(R.bionic)}</div>${R.focus === 'guide' ? '<div class="guide" id="guide"></div>' : ''}</div>
      ${r.mode === 'paged' ? '<button class="navzone l" data-r="prev" aria-label="Previous page"></button><button class="navzone r" data-r="next" aria-label="Next page"></button>' : ''}`}
      ${R.draw ? '<canvas class="ink" id="ink"></canvas>' : ''}</div>
    <div class="rfoot"><span id="rpos">${comic ? 'Page ' + ((R.cpage || 0) + 1) + ' of 24 · tap a panel to zoom' : 'Chapter 2 · 6 min left in chapter'}</span><div class="bar"><i id="rprog" style="width:${Math.round((b.prog || 0) * 100)}%"></i></div><span id="rpg"></span></div>`;
  if (!comic && !R.side) { requestAnimationFrame(layoutPages); applyHl(); }
  if (R.draw) setupInk();
}
function layoutPages() {
  const pa = $('#pa'), fl = $('#flow'); if (!pa || !fl) return;
  if (S.r.mode === 'scroll') { fl.style.columnWidth = ''; fl.style.width = ''; fl.style.transform = ''; $('#rpg').textContent = 'Scroll'; fl.onscroll = () => { const p = fl.scrollTop / (fl.scrollHeight - fl.clientHeight || 1); $('#rprog').style.width = Math.round(p * 100) + '%'; $('#rpos').textContent = `Chapter 2 · ${Math.max(1, Math.round(6 * (1 - p)))} min left in chapter`; }; return; }
  const W = pa.clientWidth, gap = 48, spread = S.r.spread && W > 860;
  R.W = W; R.gap = gap;
  fl.style.width = W + 'px'; fl.style.columnGap = gap + 'px'; fl.style.columnWidth = (spread ? (W - gap) / 2 : W) + 'px';
  R.pages = Math.max(1, Math.round((fl.scrollWidth + gap) / (W + gap)));
  goPage(Math.min(R.page, R.pages - 1), 0);
}
function goPage(p, dir) {
  const fl = $('#flow'); if (!fl) return;
  p = Math.max(0, Math.min(R.pages - 1, p));
  if (p === R.page && dir) { toast(dir > 0 ? 'End of the chapter sample' : 'Start of the chapter'); return; }
  if (dir && fx()) {
    const lf = document.createElement('div'); const full = !(S.r.spread && R.W > 860);
    lf.className = `leaf ${dir < 0 ? 'l goback' : 'go'} ${full ? 'full' : ''}`; $('#rbody').appendChild(lf);
    setTimeout(() => lf.remove(), 520);
    if (S.prefs.sound) R.flipCount = (R.flipCount || 0) + 1;
  }
  R.page = p;
  fl.style.transform = `translateX(${-p * (R.W + R.gap)}px)`;
  if (S.prefs.eink || !fx()) fl.style.transition = 'none';
  const pct = (p + 1) / R.pages;
  $('#rpg').textContent = `${p + 1} / ${R.pages}`; $('#rprog').style.width = Math.round(pct * 100) + '%';
  $('#rpos').textContent = `Chapter 2 · ${Math.max(1, Math.round(6 * (1 - pct)))} min left in chapter`;
}
function applyHl() { S.hl.filter(h => h.book === R.b.id).forEach(h => { const s = $(`.s[data-s="${h.s}"]`, R.el); if (s) { s.classList.add('hl-' + h.color); if (h.note) s.title = 'Note: ' + h.note; } }); }
function sideBySide() {
  const p = chapterText.filter(x => !Array.isArray(x)).slice(0, 6);
  return `<div class="pagearea"><div class="side2"><div><h3>English (original)</h3>${p.map(x => `<p>${esc(x)}</p>`).join('')}</div><div><h3>Second pane: The Long Way Down the Map</h3><p>Pick any second book or a translation for this pane. Scrolling can be linked so both stay at the same place.</p>${chapterText.slice(9, 13).map(x => `<p>${esc(x)}</p>`).join('')}</div></div></div>`;
}
function comicPage() {
  const pg = R.cpage || 0;
  const scenes = [['#ffd27a','#d63a2f','Orchard at dawn'],['#9fd3ff','#2f6bd6','Robot wakes'],['#f7e3c1','#7a5528','Rust on the gate'],['#c8f2c0','#2e7a2f','First blossom'],['#ffcfd8','#a3324a','Storm coming']];
  const panels = scenes.map((s, i) => `<button class="panel ${i === 2 ? 'big' : ''}" data-panel="${i}" aria-label="Panel ${i + 1}: ${s[2]}" style="background:linear-gradient(160deg,${s[0]},#fff)"><span class="n">${i + 1}</span><svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" width="100%" height="100%"><circle cx="${30 + i * 9}" cy="30" r="14" fill="${s[1]}" opacity=".8"/><rect x="55" y="${20 + i * 3}" width="28" height="30" rx="3" fill="#333" opacity=".6"/><path d="M0 52 Q50 ${40 - i * 2} 100 52 V60 H0z" fill="${s[1]}" opacity=".4"/></svg></button>`).join('');
  return `<div class="comic"><div class="cpage ${R.rtl === false ? '' : 'rtl'}" aria-label="Page ${pg + 1}">${panels}</div></div>
    <button class="navzone l" data-r="cprev" aria-label="Previous page"></button><button class="navzone r" data-r="cnext" aria-label="Next page"></button>`;
}
function zoomPanel(i) {
  const body = $('#rbody'); const src = $(`.panel[data-panel="${i}"]`); if (!src) return;
  const z = document.createElement('div'); z.className = 'zoomed'; z.innerHTML = src.outerHTML + `<p style="color:#fff;position:absolute;bottom:12px;font-size:13px">Panel ${i + 1} of 5 · arrows step panels · Esc or tap to zoom out</p>`;
  z.querySelector('.panel').removeAttribute('data-panel'); z.onclick = () => z.remove(); z.dataset.i = i; body.appendChild(z);
}
function ttsBar() {
  return `<div class="ttsbar" role="region" aria-label="Read aloud"><button class="btn sm pri" data-r="ttsplay">${R.tts.on ? 'Pause' : 'Play'}</button>
    <label>Speed <select data-r="ttsspeed" style="width:auto;padding:4px 8px">${[.75,1,1.25,1.5,2].map(v => `<option ${v === R.tts.speed ? 'selected' : ''} value="${v}">${v}×</option>`).join('')}</select></label>
    <label>Voice <select style="width:auto;padding:4px 8px"><option>Ava (neural, offline)</option><option>Theo (neural, offline)</option><option>System voice</option></select></label>
    <label>Sleep <select data-r="ttssleep" style="width:auto;padding:4px 8px"><option value="0">Off</option><option value="15">15 min</option><option value="30">30 min</option><option value="ch">End of chapter</option></select></label>
    <button class="btn sm ghost" data-r="audiobook">Switch to audiobook</button><span class="muted" id="ttsinfo">${R.tts.sleep ? 'Sleep timer: ' + R.tts.sleep : ''}</span></div>`;
}
function ttsStep() {
  const t = R.tts; if (!t || !t.on) return;
  const sents = $$('.s', R.el); let s = sents[t.s]; if (!s) { t.on = false; toast('Finished reading the chapter'); return; }
  $$('.speak', R.el).forEach(x => x.classList.remove('speak')); $$('.speakw', R.el).forEach(x => x.classList.remove('speakw'));
  s.classList.add('speak'); const ws = $$('.w', s); const w = ws[t.w];
  if (S.r.mode === 'paged' && R.W) { const pg = Math.floor(s.offsetLeft / (R.W + R.gap)); if (pg !== R.page) goPage(pg, 1); }
  else s.scrollIntoView({block: 'center', behavior: 'smooth'});
  if (w) w.classList.add('speakw');
  t.w++; if (t.w >= ws.length) { t.w = 0; t.s++; }
  t.h = setTimeout(ttsStep, 60000 / (190 * t.speed));
}
let rsvpH = null;
function rsvp() {
  const words = chapterText.filter(x => !Array.isArray(x)).join(' ').split(/\s+/); let i = 0, wpm = 300, on = true;
  const ov = document.createElement('div'); ov.className = 'rsvp';
  ov.innerHTML = `<div style="text-align:center"><div class="word" id="rw" aria-live="off"></div><p class="muted" style="margin:20px 0 8px">RSVP speed reading · <span id="wpm">300</span> words per minute</p><input type="range" min="150" max="800" step="25" value="300" id="wpmr" aria-label="Words per minute" style="max-width:300px"><div class="chips" style="justify-content:center;margin-top:10px"><button class="btn sm" id="rp">Pause</button><button class="btn sm ghost" id="rx">Close</button></div></div>`;
  $('#rbody').appendChild(ov);
  const show = () => { const w = words[i % words.length]; const o = Math.max(0, Math.floor(w.length * .35)); $('#rw', ov).innerHTML = esc(w.slice(0, o)) + '<em>' + esc(w[o] || '') + '</em>' + esc(w.slice(o + 1)); i++; };
  const tick = () => { if (on) show(); rsvpH = setTimeout(tick, 60000 / wpm); }; tick();
  $('#wpmr', ov).oninput = e => { wpm = +e.target.value; $('#wpm', ov).textContent = wpm; };
  $('#rp', ov).onclick = e => { on = !on; e.target.textContent = on ? 'Pause' : 'Play'; };
  $('#rx', ov).onclick = () => { clearTimeout(rsvpH); ov.remove(); R.focus = null; };
}
function setupInk() {
  const c = $('#ink'), body = $('#rbody'); c.width = body.clientWidth * devicePixelRatio; c.height = body.clientHeight * devicePixelRatio;
  const x = c.getContext('2d'); x.scale(devicePixelRatio, devicePixelRatio); x.lineCap = 'round'; x.strokeStyle = '#c0392b';
  let down = false;
  c.onpointerdown = e => { down = true; x.beginPath(); x.moveTo(e.offsetX, e.offsetY); c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!down) return; x.lineWidth = e.pointerType === 'pen' ? 1 + e.pressure * 4 : 2.5; x.lineTo(e.offsetX, e.offsetY); x.stroke(); };
  c.onpointerup = () => down = false;
}
function wordPop(w) {
  closePop();
  const raw = w.textContent.replace(/[^A-Za-z'-]/g, ''); const key = raw.toLowerCase(); const d = dict[key];
  const r = w.getBoundingClientRect(); const p = document.createElement('div'); p.className = 'pop'; p.id = 'pop';
  p.innerHTML = `<b style="font-size:16px">${esc(raw)}</b> ${d ? `<span class="muted">${d[0]}</span><div>${esc(d[1])}</div><div class="muted" style="font-size:13px">Spanish: ${esc(d[2])} · Offline English dictionary</div>` : `<div class="muted">No entry in the installed pocket dictionary. The full offline English dictionary (38 MB) can be added in Settings.</div>`}
    <div class="acts" role="group" aria-label="Highlight color"><button class="dot" style="background:#ffd60a" data-hl="y" aria-label="Highlight yellow"></button><button class="dot" style="background:#5aa0ff" data-hl="b" aria-label="Highlight blue"></button><button class="dot" style="background:#ff78b4" data-hl="p" aria-label="Highlight pink"></button>
    <button class="btn sm" data-pop="note">Note</button><button class="btn sm" data-pop="vocab">Add to vocab</button><button class="btn sm" data-pop="quote">Quote card</button><button class="btn sm ghost" data-pop="ask">Ask the book</button></div>`;
  document.body.appendChild(p);
  p.style.left = Math.max(8, Math.min(innerWidth - p.offsetWidth - 8, r.left + r.width / 2 - p.offsetWidth / 2)) + 'px';
  p.style.top = (r.bottom + 8 + p.offsetHeight > innerHeight ? r.top - p.offsetHeight - 8 : r.bottom + 8) + 'px';
  p._w = w; p._word = raw; p._d = d;
}
function closePop() { const p = $('#pop'); if (p) p.remove(); }

/* ---------- sheets ---------- */
function sheet(title, html, center) {
  const w = $('#sheet'); w.hidden = false;
  w.innerHTML = `<div class="sheet ${center ? 'center' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2><button class="icon" data-close aria-label="Close">✕</button></header>${html}</div>`;
  w._prev = document.activeElement; setTimeout(() => ($('.sheet [autofocus]', w) || $('.sheet button', w)).focus(), 30);
}
function closeSheet() { const w = $('#sheet'); if (w.hidden) return; w.hidden = true; w.innerHTML = ''; w._prev && w._prev.focus && w._prev.focus(); }
const sw = (id, on, label, sub = '', dis = false) => `<label class="row"><span class="grow">${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" class="sw" data-pref="${id}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}></label>`;
function seg(name, opts, cur) { return `<div class="seg" role="group" data-seg="${name}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`; }
function aaSheet() {
  const r = S.r;
  sheet('Text and layout', `<div class="row"><span class="grow">Layout</span>${seg('mode', [['paged','Pages'],['scroll','Scroll']], r.mode)}</div>
    <div class="row"><span class="grow">Theme</span>${seg('theme', [['light','Light'],['sepia','Sepia'],['dark','Dark']], r.theme)}</div>
    <div class="row"><span class="grow">Font</span><select data-rs="font" style="max-width:220px">${[['Literata','Literata'],['Atkinson Hyperlegible','Atkinson Hyperlegible (dyslexia-friendly)'],['Georgia','Georgia'],['Manrope','Sans serif']].map(([v, l]) => `<option value="${v}" ${r.font === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="row"><span class="grow">Size <small>${r.fs}px</small></span><input type="range" min="14" max="30" value="${r.fs}" data-rs="fs" aria-label="Font size" style="max-width:200px"></div>
    <div class="row"><span class="grow">Line spacing <small>${r.lh}</small></span><input type="range" min="1.2" max="2.2" step=".1" value="${r.lh}" data-rs="lh" aria-label="Line spacing" style="max-width:200px"></div>
    <div class="row"><span class="grow">Margins <small>${r.margin}%</small></span><input type="range" min="1" max="14" value="${r.margin}" data-rs="margin" aria-label="Margins" style="max-width:200px"></div>
    <label class="row"><span class="grow">Two pages side by side<small>On wide screens</small></span><input type="checkbox" class="sw" data-rs="spread" ${r.spread ? 'checked' : ''}></label>
    <label class="row"><span class="grow">Justify text</span><input type="checkbox" class="sw" data-rs="justify" ${r.justify ? 'checked' : ''}></label>
    ${sw('curl', S.prefs.curl, '3D page curl and hardcover opening', 'Turn off for speed, battery or e-ink')}
    ${sw('sound', S.prefs.sound, 'Soft page-turn sound')}
    <div class="row"><span class="grow">Ambience</span>${seg('ambience', [['off','Off'],['rain','Rain'],['cafe','Café'],['fire','Fireplace']], S.prefs.ambience)}</div>
    <p class="muted" style="font-size:13px">E-ink mode, high contrast and color themes live in Settings.</p>`);
}
function notesSheet() {
  const hs = S.hl.filter(h => h.book === R.b.id);
  const md = `# ${R.b.t}\n*${R.b.a}*\n\n` + hs.map(h => `> ${h.text}\n${h.note ? '\n' + h.note + '\n' : ''}`).join('\n');
  sheet('Highlights and notes', `${hs.length ? hs.map(h => `<div class="row"><span class="grow"><span class="hl-${h.color}" style="font-family:Literata,serif">${esc(h.text)}</span>${h.note ? `<small>${esc(h.note)}</small>` : ''}</span></div>`).join('') : '<p class="muted">Tap any word to highlight its sentence or add a note.</p>'}
    <h3 style="margin-top:16px">Export to Markdown</h3><pre id="md">${esc(md)}</pre><div class="chips"><button class="btn sm" data-copy="md">Copy Markdown</button><button class="btn sm ghost" data-act="recap">Recap where I left off</button></div>`);
}
function focusSheet() {
  sheet('Focus modes', `<div class="row"><span class="grow">Reading guide</span>${seg('focus', [['none','Off'],['guide','Line guide'],['bionic','Bionic'],['rsvp','RSVP']], R.focus || (R.bionic ? 'bionic' : 'none'))}</div>
    <p class="muted">Line guide follows your pointer or finger. Bionic bolds the start of each word. RSVP flashes one word at a time.</p>
    <div class="row"><span class="grow">Auto-scroll<small>Switches to scroll layout</small></span>${seg('auto', [['0','Off'],['1','Slow'],['2','Medium'],['4','Fast']], R.auto || 0)}</div>`);
}
function moreSheet() {
  sheet('More', `<div class="row"><span class="grow">Side-by-side reading<small>Two books or a translation</small></span><input type="checkbox" class="sw" data-r2="side" ${R.side ? 'checked' : ''}></div>
    <div class="row"><span class="grow">Draw in the margins<small>Stylus pressure supported</small></span><input type="checkbox" class="sw" data-r2="draw" ${R.draw ? 'checked' : ''}></div>
    <div class="row"><span class="grow">Recap where I left off</span><button class="btn sm" data-act="recap">Open</button></div>
    <div class="row"><span class="grow">Cite this book</span><button class="btn sm" data-go="study">APA / MLA</button></div>
    <div class="row"><span class="grow">Open a comic to try manga mode</span><button class="btn sm" data-act="comic">Iron Orchard</button></div>`);
}
function recapSheet() {
  sheet('Recap', `<p style="font-family:Literata,serif">So far: Wren, a tower cartographer in the shifting city of Saltmere, receives her grandmother's lantern. Its light reveals an alley that did not exist that morning, leading to a glass square. Master Corrin, keeper of the city ledger, warns her the lantern once cost her grandmother forty years.</p>
    <p class="muted" style="font-size:13px">Spoiler-safe: written only from pages you've read (up to 37%).</p>
    <label class="search" style="max-width:none;margin:10px 0"><input id="ask" placeholder="Ask about this book, e.g. who is Corrin?" aria-label="Ask about this book"></label><div id="ans" class="muted"></div>
    <p class="muted" style="font-size:12px">Simulated answer for the mockup.</p>`);
  $('#ask').onkeydown = e => { if (e.key === 'Enter') $('#ans').textContent = /corrin/i.test(e.target.value) ? 'Corrin is the keeper of Saltmere\'s city ledger. He knew Wren\'s grandmother and is the first to recognize the lantern (Chapter 2).' : 'From what you\'ve read so far: the lantern shows roads that are about to exist, and maps go out of date within a week because the streets move with the tide.'; };
}
function qrSvg(seed) {
  let s = ''; for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) { const f = (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17); const on = f ? (x % 6 === 0 || y % 6 === 0 || (x % 6 > 1 && x % 6 < 5 && y % 6 > 1 && y % 6 < 5) || x === 24 || y === 24 || x === 18 || y === 18) : hash(x * 31 + y * 7 + seed) > .5; if (on) s += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
  return `<svg class="qr" viewBox="0 0 25 25" fill="#000" role="img" aria-label="Pairing QR code">${s}</svg>`;
}
function shareSheet(b) {
  sheet('Share “' + b.t + '”', `<div style="display:flex;gap:14px;align-items:center;margin-bottom:8px"><div style="width:60px">${cover(b, 6)}</div><div><b>${esc(b.t)}</b><div class="muted">${b.fmt} · ${b.drm ? 'DRM protected' : 'DRM-free'}</div></div></div>
    ${b.drm ? `<div class="banner"><div class="grow">This book has DRM, so the file itself can't be passed on. Your friend gets your notes, highlights and bookmarks, and can add them to their own copy.</div></div>` : ''}
    <label class="row"><span class="grow">Book file<small>${b.drm ? 'Not available for DRM books' : '2.4 MB, DRM-free'}</small></span><input type="checkbox" class="sw" ${b.drm ? 'disabled' : 'checked'}></label>
    <label class="row"><span class="grow">Metadata, cover and blurb</span><input type="checkbox" class="sw" checked></label>
    <label class="row"><span class="grow">Rating and tags</span><input type="checkbox" class="sw" checked></label>
    <label class="row"><span class="grow">Highlights and notes<small>${S.hl.filter(h => h.book === b.id).length} items</small></span><input type="checkbox" class="sw" checked></label>
    <label class="row"><span class="grow">My bookmark design</span><input type="checkbox" class="sw" checked></label>
    <label class="row"><span class="grow">Reading position</span><input type="checkbox" class="sw"></label>
    <h3 style="margin-top:16px">Send to</h3><div class="chips">${friends.map(f => `<button class="chip" data-friend="${esc(f)}">${esc(f)}</button>`).join('')}</div>
    <details><summary class="btn sm ghost">Or show a share code</summary><div style="display:flex;gap:14px;align-items:center;margin-top:8px">${qrSvg(b.id)}<p class="muted" style="font-size:13px">Scan in FluidLibrary on their device. End-to-end encrypted; the link expires in 24 hours.</p></div></details>`);
}
function importSheet() {
  sheet('Add books', `<div class="empty" style="padding:10px"><div class="drop" id="drop" style="padding:20px"><b>Drop files here</b><p class="muted" style="margin:4px 0 10px">EPUB, PDF, MOBI, AZW3, CBZ, CBR, TXT, FB2, DJVU</p><label class="btn pri">Choose files<input type="file" multiple hidden data-act="files"></label></div></div>
    <div class="row"><span class="grow">Watched folders<small>~/Books · ~/Downloads (new files import automatically)</small></span><button class="btn sm">Add folder</button></div>
    <div class="row"><span class="grow">Calibre library<small>Imports books, metadata, tags and series</small></span><button class="btn sm" data-act="calibre">Connect</button></div>
    <div class="row"><span class="grow">OPDS catalog</span></div><input type="url" placeholder="https://example-library.org/opds" aria-label="OPDS catalog address">
    <div class="row"><span class="grow">Scan an ISBN barcode<small>Log a print book you own</small></span><label class="btn sm">Scan<input type="file" accept="image/*" hidden data-act="isbnscan"></label></div>
    <div class="row"><span class="grow">Duplicate check<small>Skips files already on your shelves</small></span><input type="checkbox" class="sw" checked></div>`);
}
function quoteSheet(text) {
  const b = R.b || books[0];
  sheet('Quote card', `<div style="background:linear-gradient(150deg,${S.bm.c1},${b.c[1]});color:${S.bm.c2};border-radius:18px;padding:28px;aspect-ratio:4/5;max-width:340px;margin:auto;display:flex;flex-direction:column;justify-content:space-between">
    <div style="font-family:'${S.bm.font}',serif;font-size:22px;line-height:1.3">“${esc(text)}”</div><div style="font-size:13px;font-weight:700">${esc(b.t)}<br>${esc(b.a)}</div></div>
    <p class="muted" style="text-align:center">Styled with your bookmark design. In the app this saves a PNG or opens the share menu.</p><div class="chips" style="justify-content:center"><button class="btn sm" data-copytext="${esc(`“${text}” (${b.t}, ${b.a})`)}">Copy text</button></div>`, true);
}

/* ---------- other views ---------- */
function viewStats() {
  const genres = [['Fantasy',34],['Mystery',18],['Romance',14],['Sci-fi',12],['Cooking',8]];
  const heat = Array.from({length: 126}, (_, i) => { const v = hash(i + 3); return v > .82 ? 'l3' : v > .6 ? 'l2' : v > .4 ? 'l1' : ''; });
  return shell('Reading stats', `<div class="cards">
    <div class="card"><div class="muted">Streak</div><div class="big">12 days</div><small class="muted">Best: 31 days</small></div>
    <div class="card"><div class="muted">2026 goal</div><div class="big">19 / 24</div><div class="bar" style="height:8px"><i style="width:79%"></i></div><small class="muted">5 to go, about 1 every 4 days</small></div>
    <div class="card"><div class="muted">This week</div><div class="big">4 h 40 m</div><small class="muted">612 pages · avg 31 min a day</small></div></div>
    <div class="cards" style="margin-top:16px"><div class="card"><h2>Top genres</h2>${genres.map(([g, n]) => `<div class="hbar"><span>${g}</span><span class="tr"><i style="width:${n / 34 * 100}%"></i></span><span>${n}%</span></div>`).join('')}</div>
    <div class="card"><h2>Reading calendar</h2><div class="heat" aria-label="Days read in the last 18 weeks">${heat.map(c => `<i class="${c}"></i>`).join('')}</div><small class="muted">Last 18 weeks</small></div>
    <div class="card"><h2>Reading spots</h2><table><tr><td>Home, window seat</td><td style="text-align:right">58%</td></tr><tr><td>Northside café</td><td style="text-align:right">21%</td></tr><tr><td>Morning train</td><td style="text-align:right">17%</td></tr><tr><td>Elsewhere</td><td style="text-align:right">4%</td></tr></table><small class="muted">Location is off by default. These come from spots you tagged.</small></div></div>
    <h2 style="margin-top:26px">Year in review</h2><div class="recap"><div class="big">19 books · 6,204 pages</div><div>Your year was mostly <b>Fantasy</b>, with a Saltglass Maps binge in October. Longest session: 3 h 12 m on a Sunday.</div>
    <div class="q">“Write down everything. Every turn.”</div><small>Your most highlighted line · The Lantern Cartographer</small><div><button class="btn sm" data-act="sharerecap">Share recap</button></div></div>`);
}
function viewStudy() {
  const cards = S.hl.map(h => [h.text, h.note || 'From ' + (books.find(b => b.id === h.book) || {}).t]).concat(S.vocab.map(v => [v.w, v.d]));
  const i = (S.fi || 0) % cards.length; const b = books[0];
  return shell('Study', `<div class="cards"><div class="card"><h2>Flashcards</h2><p class="muted">Made from your highlights and saved words. Tap to flip.</p>
    <button class="flash" id="flash"><div class="in"><div class="f">${esc(cards[i][0])}</div><div class="f b">${esc(cards[i][1])}</div></div></button>
    <div class="chips" style="margin-top:12px"><button class="btn sm" data-act="again">Again</button><button class="btn sm pri" data-act="gotit">Got it</button><span class="muted" style="align-self:center">${i + 1} of ${cards.length}</span></div></div>
    <div class="card"><h2>Cite a book</h2>${seg('cite', [['apa','APA'],['mla','MLA']], S.cite || 'apa')}<pre id="cite" style="white-space:pre-wrap;margin-top:10px">${S.cite === 'mla' ? `Varrow, Ilse. ${b.t}. Saltmere Press, 2024.` : `Varrow, I. (2024). ${b.t}. Saltmere Press.`}</pre><button class="btn sm" data-copy="cite">Copy</button></div></div>
    <h2 style="margin-top:24px">Vocabulary builder</h2><div class="card scroll"><table class="stack"><thead><tr><th>Word</th><th>Meaning</th><th>Found in</th><th>Learned</th></tr></thead><tbody>${S.vocab.map((v, k) => `<tr><td><b>${esc(v.w)}</b></td><td>${esc(v.d)}</td><td>${esc(v.b)}</td><td><input type="checkbox" class="sw" data-vocab="${k}" ${v.ok ? 'checked' : ''} aria-label="Mark ${esc(v.w)} learned"></td></tr>`).join('')}</tbody></table></div>`);
}
function bmSvg(d, w = 200, h = 600) {
  const {c1, c2, preset, text, font, hole, qr} = d; let pat = '';
  if (preset === 'stripes') for (let i = 0; i < 12; i++) pat += `<rect x="0" y="${60 + i * 40}" width="${w}" height="12" fill="${c2}" opacity=".85"/>`;
  if (preset === 'stars') for (let i = 0; i < 40; i++) pat += `<circle cx="${hash(i) * w}" cy="${80 + hash(i + 50) * (h - 160)}" r="${1 + hash(i + 9) * 3}" fill="${c2}"/>` + (i % 8 === 0 ? `<line x1="${hash(i) * w}" y1="${80 + hash(i + 50) * (h - 160)}" x2="${hash(i + 1) * w}" y2="${80 + hash(i + 51) * (h - 160)}" stroke="${c2}" stroke-width="1" opacity=".6"/>` : '');
  if (preset === 'deco') for (let i = 0; i < 8; i++) pat += `<path d="M${w / 2} ${90 + i * 55} l${w / 2 - 20} 40 h-${w - 40}z" fill="none" stroke="${c2}" stroke-width="3"/>`;
  if (preset === 'waves') for (let i = 0; i < 14; i++) pat += `<path d="M0 ${70 + i * 34} q${w / 4} -18 ${w / 2} 0 t${w / 2} 0" fill="none" stroke="${c2}" stroke-width="4"/>`;
  if (preset === 'cover') pat = `<circle cx="${w}" cy="${h * .7}" r="${w * .9}" fill="${c2}" opacity=".5"/><circle cx="0" cy="${h * .3}" r="${w * .5}" fill="${c2}" opacity=".3"/>`;
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><rect width="${w}" height="${h}" rx="10" fill="${c1}"/>${pat}
    ${hole ? `<circle cx="${w / 2}" cy="34" r="9" fill="#fff" stroke="${c2}" stroke-width="2"/>` : ''}
    <rect x="16" y="${h - 150}" width="${w - 32}" height="${qr ? 134 : 70}" rx="8" fill="${c1}" opacity=".85"/>
    <text x="${w / 2}" y="${h - 108}" text-anchor="middle" font-family="${font}, serif" font-size="22" font-weight="700" fill="${c2}">${esc(text).slice(0, 18)}</text>
    ${qr ? `<g transform="translate(${w / 2 - 25},${h - 90}) scale(2)" fill="${c2}">${Array.from({length: 225}, (_, i) => hash(i + 7) > .5 || (i % 15 < 4 && i < 60) ? `<rect x="${i % 15 * 1.66}" y="${Math.floor(i / 15) * 1.66}" width="1.7" height="1.7"/>` : '').join('')}</g>` : ''}</svg>`;
}
function viewBookmarks() {
  const d = S.bm; const presets = [['stripes','Stripes'],['stars','Constellation'],['deco','Deco'],['waves','Waves'],['cover','From a cover']];
  return shell('Bookmarks', `<div class="bmd"><div><div class="bmprev" id="bmprev">${bmSvg(d)}</div><p class="muted" style="font-size:13px;text-align:center">${{'2x6':'2 × 6 in (5 × 15 cm)','15x6':'1.5 × 6 in','2x7':'2 × 7 in'}[d.size]} · shows on your shelves and in the reader</p></div>
    <div><h2>Design</h2><div class="presets">${presets.map(([k, l]) => `<button data-preset="${k}" class="${d.preset === k ? 'on' : ''}" aria-label="${l}" title="${l}">${bmSvg(Object.assign({}, d, {preset: k, text: '', qr: false}), 100, 300)}</button>`).join('')}</div>
    <div class="row"><span class="grow">Colors</span><div class="colors"><input type="color" value="${d.c1}" data-bm="c1" aria-label="Base color"><input type="color" value="${d.c2}" data-bm="c2" aria-label="Accent color"><button class="btn sm ghost" data-act="fromcover">Use a book's colors</button></div></div>
    <div class="row"><span class="grow">Text</span><input type="text" value="${esc(d.text)}" data-bm="text" maxlength="18" style="max-width:220px" aria-label="Bookmark text"></div>
    <div class="row"><span class="grow">Lettering</span><select data-bm="font" style="max-width:220px">${['Playfair Display','Bebas Neue','Literata','Manrope'].map(f => `<option ${d.font === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
    <div class="row"><span class="grow">Size</span>${seg('bmsize', [['2x6','2×6 in'],['15x6','1.5×6'],['2x7','2×7']], d.size)}</div>
    <label class="row"><span class="grow">Tassel hole guide</span><input type="checkbox" class="sw" data-bm="hole" ${d.hole ? 'checked' : ''}></label>
    <label class="row"><span class="grow">QR code to my notes<small>Links back to this book's highlights</small></span><input type="checkbox" class="sw" data-bm="qr" ${d.qr ? 'checked' : ''}></label>
    <div class="chips" style="margin-top:14px"><button class="btn pri" data-act="usebm">Use in the app</button><button class="btn" data-act="printbm">Export for printing</button><button class="btn ghost" data-act="savebm">Save design</button></div>
    ${S.myBms.length ? `<h3 style="margin-top:16px">My designs</h3><div class="presets">${S.myBms.map((m, i) => `<button data-mybm="${i}" aria-label="Saved design ${i + 1}">${bmSvg(m, 100, 300)}</button>`).join('')}</div>` : ''}</div></div>`);
}
function printSheet() {
  sheet('Export for printing', `<div class="row"><span class="grow">Paper</span>${seg('paper', [['letter','US Letter'],['a4','A4']], 'letter')}</div>
    <div class="row"><span class="grow">Per sheet</span>${seg('per', [['3','3'],['4','4']], '4')}</div>
    <label class="row"><span class="grow">3 mm bleed and crop marks</span><input type="checkbox" class="sw" checked></label>
    <label class="row"><span class="grow">Back side (double-sided)</span><input type="checkbox" class="sw"></label>
    <div class="printsheet" aria-label="Print sheet preview">${[0,1,2,3].map(() => `<div style="position:relative;padding:8px;background:repeating-linear-gradient(0deg,#000 0 1px,transparent 1px 100%) 0 0/8px 8px no-repeat,repeating-linear-gradient(90deg,#000 0 1px,transparent 1px 100%) 0 0/8px 8px no-repeat">${bmSvg(S.bm)}</div>`).join('')}</div>
    <p class="muted" style="font-size:13px">In the app this saves a 300 dpi PDF (CMYK-safe colors) and an SVG. This preview page can't download files, so the SVG is below to copy.</p>
    <pre id="svgsrc">${esc(bmSvg(S.bm))}</pre><button class="btn sm" data-copy="svgsrc">Copy SVG</button>`, true);
}
function viewPrefs() {
  const p = S.prefs;
  return shell('Settings', `<div class="cards" style="align-items:start">
  <div class="card"><h2>Appearance</h2><div class="row"><span class="grow">Theme</span>${seg('ptheme', [['system','System'],['light','Light'],['dark','Dark']], p.theme)}</div>
    <div class="row"><span class="grow">Accent color</span><div class="colors"><input type="color" value="${p.accent || '#2448d8'}" data-pref="accent" aria-label="Accent color"><button class="btn sm ghost" data-act="resetacc">Reset</button></div></div>
    ${sw('hc', p.hc, 'High contrast')}${sw('eink', p.eink, 'E-ink mode', 'No animation, pure black on white, fewer refreshes')}
    ${sw('perf', p.perf || reduced, 'Performance mode', reduced ? 'On because your system asks for reduced motion' : 'Turns off 3D, blur and shadows')}${sw('curl', p.curl, '3D page curl and hardcover opening')}</div>
  <div class="card"><h2>Sync and backup</h2><div class="row"><span class="grow">Sync to</span><select data-pref="sync" style="max-width:200px">${[['off','Off (this device only)'],['webdav','WebDAV / Nextcloud'],['gdrive','Google Drive'],['server','My FluidLibrary server']].map(([v, l]) => `<option value="${v}" ${p.sync === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div class="row"><span class="grow">${S.demo === 'error' ? '<span style="color:var(--warn)">Paused: login rejected</span>' : 'Last synced 2 min ago'}<small>End-to-end encrypted. The storage only sees encrypted blobs.</small></span></div>
    <div class="row"><span class="grow">Link another device<small>Phone, tablet or computer</small></span><button class="btn sm" data-act="link">Show QR</button></div>
    <div class="row"><span class="grow">Keep books offline</span><select style="max-width:160px"><option>Currently reading</option><option>All books</option><option>None</option></select></div></div>
  <div class="card"><h2>Library</h2>${sw('autoImport', p.autoImport, 'Auto-import from watched folders', '~/Books, ~/Downloads')}
    <div class="row"><span class="grow">Metadata source</span>${seg('src', [['openlibrary','Open Library'],['google','Google Books']], p.src)}</div>
    ${sw('askmeta', true, 'Ask before replacing anything I wrote', 'Always on', true)}${sw('dupes', true, 'Detect duplicates')}${sw('seriesgrp', true, 'Group books by series')}</div>
  <div class="card"><h2>Dictionaries</h2><div class="row"><span class="grow">English pocket dictionary<small>Installed · 4 MB</small></span></div><div class="row"><span class="grow">Full English dictionary<small>38 MB</small></span><button class="btn sm">Download</button></div><div class="row"><span class="grow">English → Spanish<small>Installed · 9 MB</small></span></div></div>
  <div class="card"><h2>Privacy and lock</h2>${sw('lock', p.lock, 'App lock', 'PIN, password or fingerprint')}${sw('kids', p.kids, 'Kids mode', 'Read-along highlighting, a locked shelf and PIN-protected settings')}</div>
  <div class="card"><h2>Updates</h2><div class="row"><span class="grow">Channel</span>${seg('channel', [['stable','Stable'],['beta','Beta']], p.channel)}</div><div class="row"><span class="grow">Checks daily and tells you<small>Version 0.1.0 · up to date</small></span><button class="btn sm" data-act="update">Check now</button></div></div>
  <div class="card"><h2>Keyboard</h2><table><tr><td>/</td><td>Search</td></tr><tr><td>← →</td><td>Move along a shelf, turn pages</td></tr><tr><td>Enter</td><td>Pull out / open book</td></tr><tr><td>Esc</td><td>Put back / close</td></tr><tr><td>+ −</td><td>Text size in the reader</td></tr></table></div></div>`);
}

/* ---------- router ---------- */
const views = {library: viewLibrary, stats: viewStats, study: viewStudy, bookmarks: viewBookmarks, prefs: viewPrefs};
function render() {
  const v = $('#view'); const focusQ = document.activeElement && document.activeElement.id === 'q';
  v.innerHTML = views[S.view]();
  $$('.rail a').forEach(a => a.classList.toggle('on', a.dataset.nav === S.view));
  if (focusQ) { const q = $('#q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
function route() { const h = location.hash.slice(1); S.view = views[h] ? h : 'library'; closeSheet(); closeStage(); if (R.el) closeReader(); render(); }
addEventListener('hashchange', route);

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button, a, [data-act], .w, .panel') || e.target;
  const d = t.dataset || {};
  if (e.target.id === 'sheet') return closeSheet();
  if (d.close !== undefined) return closeSheet();
  if (t.id === 'stage' || e.target.id === 'stage') return putBack();
  if (!t.closest('#pop') && !t.classList.contains('w')) closePop();

  if (t.classList.contains('spine') && d.id) return openStage(allBooks().find(b => b.id == d.id), t);
  if (t.classList.contains('tile') && d.id) return openStage(allBooks().find(b => b.id == d.id), t);
  if (d.mini) { const b = allBooks().find(x => x.id == d.mini); closeStage(); return openStage(b, null); }
  if (t.closest('#b3d') && !t.closest('.back button, .back .tile, .back textarea')) return openFromStage();
  if (d.st === 'open') return openFromStage();
  if (d.st === 'flip') return flip();
  if (d.st === 'back') return putBack();
  if (d.st === 'share') return shareSheet(stageBook);
  if (d.rate) { stageBook.rating = +d.rate; $('.back', $('#b3d')).outerHTML = backFace(stageBook); toast('Rated ' + d.rate + ' stars'); return; }
  if (d.sort) { S.sort = d.sort; S.mood = null; store.set('sort', S.sort); return render(); }
  if (d.mood) { S.mood = S.mood === d.mood ? null : d.mood; return render(); }
  if (d.layout) { S.layout = d.layout; store.set('layout', S.layout); return render(); }
  if (d.state) { S.demo = d.state; $$('#demo [data-state]').forEach(b => b.classList.toggle('on', b === t)); if (S.view !== 'library') location.hash = 'library'; return render(); }
  if (d.go) { location.hash = d.go; if (R.el) closeReader(); return; }
  if (d.friend) { closeSheet(); return toast('Sent to ' + d.friend + ' (simulated)'); }
  if (d.copy || d.copytext) { const txt = d.copytext || $('#' + d.copy).textContent; navigator.clipboard && navigator.clipboard.writeText(txt).then(() => toast('Copied'), () => toast('Copy blocked here; select the text instead')); return; }
  if (d.preset) { S.bm.preset = d.preset; store.set('bm', S.bm); return render(); }
  if (d.mybm) { Object.assign(S.bm, S.myBms[d.mybm]); store.set('bm', S.bm); return render(); }
  if (d.v && t.parentElement.dataset.seg) return segChange(t.parentElement.dataset.seg, d.v);
  if (d.hl) { const p = $('#pop'); const s = p._w.closest('.s'); s.classList.remove('hl-y', 'hl-b', 'hl-p'); s.classList.add('hl-' + d.hl); S.hl = S.hl.filter(h => !(h.book === R.b.id && h.s == s.dataset.s)); S.hl.push({book: R.b.id, s: +s.dataset.s, color: d.hl, text: s.textContent.trim()}); store.set('hl', S.hl); closePop(); return toast('Highlighted'); }
  if (d.pop) return popAct(d.pop);
  if (d.panel !== undefined) return zoomPanel(+d.panel);
  if (t.classList.contains('w') && R.el) return wordPop(t);
  if (d.r) return readerAct(d.r);
  if (d.act) return act(d.act, t);
  if (t.id === 'flash' || t.closest('#flash')) return $('#flash').classList.toggle('flip');
});
function popAct(a) {
  const p = $('#pop'); const s = p._w.closest('.s');
  if (a === 'note') { closePop(); sheet('Add a note', `<p style="font-family:Literata,serif" class="hl-y">${esc(s.textContent)}</p><textarea id="notetx" rows="4" autofocus placeholder="Your note"></textarea><div class="chips" style="margin-top:10px"><button class="btn pri" id="savenote">Save note</button></div>`); $('#savenote').onclick = () => { S.hl.push({book: R.b.id, s: +s.dataset.s, color: 'y', text: s.textContent.trim(), note: $('#notetx').value}); store.set('hl', S.hl); s.classList.add('hl-y'); closeSheet(); toast('Note saved'); }; return; }
  if (a === 'vocab') { S.vocab.push({w: p._word.toLowerCase(), d: p._d ? p._d[1] : 'Definition pending (offline)', b: R.b.t, ok: false}); store.set('vocab', S.vocab); closePop(); return toast(`Added “${p._word}” to your vocabulary`); }
  if (a === 'quote') { closePop(); return quoteSheet(s.textContent.trim()); }
  if (a === 'ask') { closePop(); return recapSheet(); }
}
function closeReader() { if (!R.el) return; if (R.tts) clearTimeout(R.tts.h); clearInterval(R.autoH); clearTimeout(rsvpH); R.el.remove(); R.el = null; closePop(); const sp = $(`.spine[data-id="${R.b.id}"]`); sp && sp.focus(); }
function readerAct(a) {
  if (a === 'close') return closeReader();
  if (a === 'next') return goPage(R.page + 1, 1);
  if (a === 'prev') return goPage(R.page - 1, -1);
  if (a === 'cnext' || a === 'cprev') { const fwd = (a === 'cnext') !== (R.rtl !== false); R.cpage = Math.max(0, (R.cpage || 0) + (fwd ? 1 : -1)); renderReader(); return toast('Page ' + (R.cpage + 1)); }
  if (a === 'rtl') { R.rtl = R.rtl === false; return renderReader(); }
  if (a === 'aa') return aaSheet();
  if (a === 'notes') return notesSheet();
  if (a === 'focus') return focusSheet();
  if (a === 'more') return moreSheet();
  if (a === 'share') return shareSheet(R.b);
  if (a === 'bm') return toast('Bookmarked page ' + (R.page + 1) + ' with your “' + S.bm.text + '” design');
  if (a === 'audiobook') return toast('Audiobook paired: jumping to 1:42:10 in the audio, the same spot');
  if (a === 'tts') { if (R.tts) { clearTimeout(R.tts.h); $$('.speak,.speakw', R.el).forEach(x => x.classList.remove('speak', 'speakw')); R.tts = null; } else R.tts = {on: false, s: firstSentenceOnPage(), w: 0, speed: 1}; renderReader(); return; }
  if (a === 'ttsplay') { R.tts.on = !R.tts.on; $('[data-r="ttsplay"]').textContent = R.tts.on ? 'Pause' : 'Play'; if (R.tts.on) ttsStep(); else clearTimeout(R.tts.h); }
}
function firstSentenceOnPage() { const ss = $$('.s', R.el); if (!R.W) return 0; const i = ss.findIndex(s => Math.floor(s.offsetLeft / (R.W + R.gap)) >= R.page); return Math.max(0, i); }
function segChange(name, v) {
  const rr = () => { saveR(); if (R.el) renderReader(); };
  if (name === 'mode') { S.r.mode = v; rr(); return aaSheet(); }
  if (name === 'theme') { S.r.theme = v; rr(); return aaSheet(); }
  if (name === 'ambience') { S.prefs.ambience = v; saveP(); aaSheet(); return toast(v === 'off' ? 'Ambience off' : 'Playing ' + {rain:'rain',cafe:'café',fire:'fireplace'}[v] + ' sounds (simulated)'); }
  if (name === 'focus') { closeSheet(); R.bionic = v === 'bionic'; R.focus = v === 'guide' ? 'guide' : v === 'rsvp' ? 'rsvp' : null; renderReader(); if (v === 'rsvp') rsvp(); return; }
  if (name === 'auto') { clearInterval(R.autoH); R.auto = +v; closeSheet(); if (+v) { S.r.mode = 'scroll'; renderReader(); let acc = 0; R.autoH = setInterval(() => { const f = $('#flow'); if (!f || document.hidden) return; acc += .5 * v; if (acc >= 1) { f.scrollTop += Math.floor(acc); acc %= 1; } }, 40); toast('Auto-scroll on. Tap the page to pause.'); } return; }
  if (name === 'ptheme') { S.prefs.theme = v; saveP(); applyPrefs(); return render(); }
  if (name === 'src' || name === 'channel') { S.prefs[name] = v; saveP(); return render(); }
  if (name === 'cite') { S.cite = v; return render(); }
  if (name === 'bmsize') { S.bm.size = v; store.set('bm', S.bm); return render(); }
  $$(`[data-seg="${name}"] button`).forEach(b => b.classList.toggle('on', b.dataset.v === v));
}
function act(a, t) {
  if (a === 'import') return importSheet();
  if (a === 'retry') { S.demo = 'normal'; $$('#demo [data-state]').forEach(b => b.classList.toggle('on', b.dataset.state === 'normal')); render(); return toast('Synced. 3 changes uploaded, 1 downloaded.'); }
  if (a === 'cancelimport') { S.demo = 'normal'; render(); return toast('Import stopped. 4 books were added.'); }
  if (a === 'clearq') { S.q = ''; return render(); }
  if (a === 'libby' || a === 'alert') return toast(a === 'libby' ? 'Opens your library app (simulated)' : 'Alert at $9.99 or less');
  if (a === 'editblurb') { const p = $('#blurb'); p.outerHTML = `<textarea id="blurbtx" rows="5">${esc(stageBook.blurb)}</textarea><button class="btn sm pri" data-act="saveblurb">Save</button>`; $('#blurbtx').focus(); return; }
  if (a === 'saveblurb') { stageBook.blurb = $('#blurbtx').value; stageBook.userBlurb = true; $('.back', $('#b3d')).outerHTML = backFace(stageBook); return toast('Blurb saved. Shared copies will carry it.'); }
  if (a === 'isbn') { const bf = $('.back', $('#b3d')); bf.insertAdjacentHTML('beforeend', `<div class="banner" style="margin-top:10px"><div class="grow">Open Library has a different description for ISBN 978-0-00-000000-0. ${stageBook.userBlurb ? '<b>You wrote the current blurb.</b> ' : ''}Replace it?</div><button class="btn sm" data-act="isbnyes">Replace</button><button class="btn sm ghost" data-act="isbnno">Keep mine</button></div>`); return; }
  if (a === 'isbnyes' || a === 'isbnno') { if (a === 'isbnyes') stageBook.blurb = 'From Open Library: ' + stageBook.blurb; $('.back', $('#b3d')).outerHTML = backFace(stageBook); return toast(a === 'isbnyes' ? 'Blurb replaced' : 'Kept your blurb'); }
  if (a === 'recap') return recapSheet();
  if (a === 'comic') { closeSheet(); closeReader(); return openReader(books.find(b => b.fmt === 'CBZ')); }
  if (a === 'calibre') { closeSheet(); return toast('Found Calibre library: 214 books, 37 series. Importing in the background.'); }
  if (a === 'link') return sheet('Link a device', `<div style="display:grid;place-items:center;gap:10px">${qrSvg(42)}<p class="muted" style="text-align:center">Scan with FluidLibrary on your other device. Or enter code <b>482 913</b>. Works over your local network, Tailscale or your sync server.</p></div>`, true);
  if (a === 'update') return toast('You have the latest version (simulated)');
  if (a === 'resetacc') { S.prefs.accent = null; saveP(); applyPrefs(); return render(); }
  if (a === 'sharerecap') return toast('Recap image ready to share (simulated)');
  if (a === 'gotit' || a === 'again') { S.fi = (S.fi || 0) + 1; return render(); }
  if (a === 'usebm') { store.set('bm', S.bm); return toast('Bookmark applied. Look for it on books you are partway through.'); }
  if (a === 'savebm') { S.myBms.push(Object.assign({}, S.bm)); store.set('mybms', S.myBms); render(); return toast('Design saved'); }
  if (a === 'printbm') return printSheet();
  if (a === 'fromcover') { const b = books[Math.floor(Math.random() * books.length)]; Object.assign(S.bm, {c1: b.c[0], c2: b.c[2], preset: 'cover'}); store.set('bm', S.bm); render(); return toast('Colors from “' + b.t + '”'); }
}
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'q') { S.q = t.value; return render(); }
  if (d.rs) { S.r[d.rs] = t.type === 'checkbox' ? t.checked : t.tagName === 'SELECT' ? t.value : +t.value; saveR(); if (R.el) renderReader(); const sm = t.closest('.row') && t.closest('.row').querySelector('small'); if (sm && t.type === 'range') sm.textContent = t.value + (d.rs === 'fs' ? 'px' : d.rs === 'margin' ? '%' : ''); return; }
  if (d.pref) { S.prefs[d.pref] = t.type === 'checkbox' ? t.checked : t.value; saveP(); applyPrefs(); if (R.el) renderReader(); if (d.pref === 'eink' || d.pref === 'perf') render(); return; }
  if (d.bm) { S.bm[d.bm] = t.type === 'checkbox' ? t.checked : t.value; store.set('bm', S.bm); $('#bmprev').innerHTML = bmSvg(S.bm); return; }
  if (d.vocab !== undefined) { S.vocab[d.vocab].ok = t.checked; store.set('vocab', S.vocab); return; }
  if (d.r2) { R[d.r2] = t.checked; closeSheet(); renderReader(); if (d.r2 === 'draw' && t.checked) toast('Draw with a stylus, finger or mouse'); return; }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.act === 'files' && t.files.length) { const names = [...t.files].map(f => f.name); closeSheet(); S.demo = 'loading'; render(); setTimeout(() => { names.forEach((n, i) => S.imported.push(B(900 + S.imported.length, n.replace(/\.[^.]+$/, '').slice(0, 40), 'Unknown author', ['#444a5a','#6b7287','#ffffff'], 300, null, 'Imported', null, 0, 0, (n.split('.').pop() || 'FILE').toUpperCase().slice(0, 4), false, [], 'No description in the file. Look it up by ISBN or write your own.'))); S.demo = 'normal'; S.sort = 'category'; render(); toast(names.length + ' book' + (names.length > 1 ? 's' : '') + ' added to Imported'); }, 1400); }
  if (t.dataset.act === 'isbnscan' && t.files.length) { closeSheet(); toast('Barcode read: ISBN 978-0-00-000000-0 · logged as a print book'); }
  if (t.dataset.r === 'ttssleep') { R.tts.sleep = t.selectedOptions[0].textContent; $('#ttsinfo').textContent = t.value === '0' ? '' : 'Sleep timer: ' + R.tts.sleep; }
  if (t.dataset.r === 'ttsspeed') R.tts.speed = +t.value;
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { const z = $('.zoomed'); if (z) return z.remove(); if ($('#pop')) return closePop(); if (!$('#sheet').hidden) return closeSheet(); if (!$('#stage').hidden) return putBack(); if (R.el) return closeReader(); }
  if (e.target.matches && e.target.matches('input, textarea, select')) return;
  if (!$('#sheet').hidden) return;
  if (!$('#stage').hidden) { if (e.key === 'f' || e.key === 'F') flip(); if (e.key === 'Enter' && e.target.id === 'b3d') { e.preventDefault(); openFromStage(); } return; }
  if (R.el) {
    const z = $('.zoomed'); if (z && /Arrow/.test(e.key)) { const i = (+z.dataset.i + (e.key === 'ArrowRight' ? 1 : 4)) % 5; z.remove(); return zoomPanel(i); }
    if (R.b.fmt === 'CBZ') { if (e.key === 'ArrowRight') readerAct('cnext'); if (e.key === 'ArrowLeft') readerAct('cprev'); return; }
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') { e.preventDefault(); goPage(R.page + 1, 1); }
    if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); goPage(R.page - 1, -1); }
    if (e.key === '+' || e.key === '=') { S.r.fs = Math.min(30, S.r.fs + 1); saveR(); renderReader(); }
    if (e.key === '-') { S.r.fs = Math.max(14, S.r.fs - 1); saveR(); renderReader(); }
    return;
  }
  if (e.key === '/') { const q = $('#q'); if (q) { e.preventDefault(); q.focus(); } }
  if (e.target.classList && e.target.classList.contains('spine') && /Arrow(Left|Right|Up|Down)/.test(e.key)) {
    e.preventDefault(); const all = $$('.spine[data-id]'); const sh = e.target.parentElement; const row = $$('.spine[data-id]', sh);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const i = row.indexOf(e.target) + (e.key === 'ArrowRight' ? 1 : -1); (row[i] || e.target).focus(); }
    else { const shelves = $$('.shelf'); const si = shelves.indexOf(sh) + (e.key === 'ArrowDown' ? 1 : -1); const tgt = shelves[si] && $('.spine[data-id]', shelves[si]); (tgt || e.target).focus(); }
  }
});
let sy = null, sx = null;
document.addEventListener('pointerdown', e => { if (!$('#stage').hidden && !e.target.closest('.stagebar,.back')) { sy = e.clientY; sx = e.clientX; } });
document.addEventListener('pointerup', e => { if (sy !== null) { const dy = e.clientY - sy, dx = e.clientX - sx; sy = null; if (dy > 70 || Math.abs(dx) > 90) { e.preventDefault(); putBack(); swallow = true; setTimeout(() => swallow = false, 50); } } });
let swallow = false;
document.addEventListener('click', e => { if (swallow) { e.stopPropagation(); e.preventDefault(); } }, true);
document.addEventListener('pointermove', e => { const g = $('#guide'); if (g && R.el) { const r = $('#pa').getBoundingClientRect(); g.style.top = Math.max(0, e.clientY - r.top - 14) + 'px'; } });
document.addEventListener('visibilitychange', () => { if (document.hidden && R.tts && R.tts.on) { /* audio keeps playing in the real app; the mockup pauses */ } });
addEventListener('resize', () => { if (R.el && $('#flow')) layoutPages(); });
document.addEventListener('dragover', e => { if (e.target.closest && e.target.closest('#drop')) e.preventDefault(); });
document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('#drop'); if (!d) return; e.preventDefault(); const inp = $('input[type=file]', d); if (inp && e.dataTransfer.files.length) { const dt = new DataTransfer(); [...e.dataTransfer.files].forEach(f => dt.items.add(f)); inp.files = dt.files; inp.dispatchEvent(new Event('change', {bubbles: true})); } });

applyPrefs(); route();
}
