/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY = 'fl2-';
const store = {
  get(k, d) { try { const v = localStorage.getItem(KEY + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch {} },
  clear() { try { Object.keys(localStorage).filter(k => k.startsWith(KEY)).forEach(k => localStorage.removeItem(k)); } catch {} },
};
const sysReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hash = n => { const x = Math.sin(n * 99.13 + 7.7) * 10000; return x - Math.floor(x); };
function hsl2hex(h, s, l) { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))).toString(16).padStart(2, '0'); return '#' + f(0) + f(8) + f(4); }
const uid = () => Math.random().toString(36).slice(2, 9);
const fmtMin = m => m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.round(m)} min`;
const app = () => $('#app');

const P = {
  swap:'<path d="M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7"/>', unlink:'<path d="M9 15l-2 2a3 3 0 0 1-4-4l3-3M15 9l2-2a3 3 0 0 1 4 4l-3 3M4 4l16 16"/>',
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  lib:'<path d="M4 4h4v16H4zM10 4h4v16h-4zM15.5 5.5l3-.8 3.2 14-3 .8z"/>',
  book:'<path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0 0 4h13v-2"/>',
  bm:'<path d="M6 3h12v18l-6-4-6 4z"/>', stats:'<path d="M5 20v-9M11 20V5M17 20v-6M3 20h18"/>',
  study:'<path d="M3 8l9-4 9 4-9 4zM7 10v5c0 1.5 2.5 3 5 3s5-1.5 5-3v-5"/>',
  gear:'<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', plus:'<path d="M12 5v14M5 12h14"/>',
  filter:'<path d="M4 5h16l-6 8v6l-4-2v-4z"/>', sort:'<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>',
  grid:'<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  list:'<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  shelf:'<path d="M3 20h18M5 20V7h3v13M10 20V5h3v15M15.6 20l-1.4-12 3-.4 1.4 12"/>',
  chevl:'<path d="M15 18l-6-6 6-6"/>', chevr:'<path d="M9 6l6 6-6 6"/>', chevd:'<path d="M6 9l6 6 6-6"/>',
  x:'<path d="M6 6l12 12M18 6L6 18"/>', more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  share:'<path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7"/>', play:'<path d="M7 4l13 8-13 8z"/>', pause:'<path d="M8 4v16M16 4v16"/>',
  head:'<path d="M4 16v-4a8 8 0 0 1 16 0v4M4 15h3v6H4zM17 15h3v6h-3z"/>',
  aa:'<path d="M3 18l5-12 5 12M5 14h6M15 18v-5a2.5 2.5 0 0 1 5 0v5M20 15.5h-3a1.6 1.6 0 0 0 0 3.2h3"/>',
  layers:'<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>', pen:'<path d="M4 20l4-1 11-11-3-3L5 16zM14 6l3 3"/>',
  hl:'<path d="M9 15l-4 4h5l2-2M8 12l4 4 8-8-4-4z"/>', eraser:'<path d="M8 20h12M5 15l9-9 5 5-9 9H7z"/>',
  undo:'<path d="M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3"/>', redo:'<path d="M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3"/>', check:'<path d="M5 12l5 5 9-10"/>',
  star:'<path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.7l6.2-.9z"/>',
  bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', notes:'<path d="M5 3h14v18H5zM9 8h6M9 12h6M9 16h4"/>',
  toc:'<path d="M4 6h16M4 12h10M4 18h13"/>', lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  cloud:'<path d="M7 18a4 4 0 0 1-.6-8A6 6 0 0 1 18 9.5a4.3 4.3 0 0 1 0 8.5z"/>', phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18h2"/>',
  dl:'<path d="M12 4v12M7 11l5 5 5-5M5 20h14"/>', info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>', trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-3.5 3.5-5 7-5s6.2 1.5 7 5M16 4.5a3.5 3.5 0 0 1 0 7M18 15c2 .6 3.5 2.2 4 5"/>',
  spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>', folder:'<path d="M3 6h6l2 2h10v11H3z"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  key:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>', target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  map:'<path d="M9 4l6 2 6-2v16l-6 2-6-2-6 2V6zM9 4v16M15 6v16"/>', moon:'<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  expand:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', sound:'<path d="M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  translate:'<path d="M4 5h8M8 3v2M5 11c2 0 5-2 6-6M6 7c1 2 3 4 6 4M13 21l4-10 4 10M14.5 18h5"/>',
  cal:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  flame:'<path d="M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 1-3 1-6 1-9z"/>',
  sliders:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  palette:'<path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  quote:'<path d="M5 17h4l2-4V7H5v6h3zM13 17h4l2-4V7h-6v6h3z"/>', eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  wand:'<path d="M5 19L17 7M15 5l1-2 1 2 2 1-2 1-1 2-1-2-2-1zM6 4v3M4.5 5.5h3M19 15v3M17.5 16.5h3"/>', archive:'<path d="M3 5h18v4H3zM5 9v10h14V9M10 13h4"/>',
  hand:'<path d="M8 13V5a1.5 1.5 0 0 1 3 0v6M11 10V4a1.5 1.5 0 0 1 3 0v7M14 10V5.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6 7-2.5 0-4-1-5.5-3L3 14.5a1.5 1.5 0 0 1 2.3-2L8 15"/>',
  scroll:'<path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4"/>', kid:'<circle cx="12" cy="7" r="3"/><path d="M8 21v-5l-3-3M16 21v-5l3-3M8 13h8"/>',
  ink:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
};
const ico = (n, s = 20) => `<svg class="i" viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${P[n] || ''}</svg>`;
const logo = (s = 32) => `<svg width="${s}" height="${s}" aria-hidden="true"><use href="#logo"/></svg>`;

/* ---------- made-up data ---------- */
const BK = [
  [1,'The Lantern Cartographer','Ilse Varrow',['#1c3a5e','#2e6a95','#f3d27a'],412,.37,'Fantasy',['The Saltglass Maps',1],5,'EPUB',false,'Saltmere Press',2024,['cozy','adventure'],'Playfair Display','In a harbor city where every street moves with the tide, a young mapmaker inherits a lantern that shows the roads that are about to exist. To keep it, she has to chart a route no one has come back from.',true],
  [2,'Tidewright','Ilse Varrow',['#0f4b4b','#1d7d7b','#e9f1df'],468,0,'Fantasy',['The Saltglass Maps',2],0,'EPUB',false,'Saltmere Press',2025,['adventure'],'Playfair Display','The second Saltglass map leads under the sea wall, into the drowned archive where the tide keeps its ledgers.',false],
  [3,'The Drowned Archive','Ilse Varrow',['#2b2350','#4b3d8c','#ffd9a8'],502,0,'Fantasy',['The Saltglass Maps',3],0,'EPUB',false,'Saltmere Press',2026,['adventure'],'Playfair Display','Wren follows her grandmother\'s cipher into the archive at the bottom of the tide, where the city remembers every street it ever lost.',false],
  [4,'A Quiet Number','Teodor Halsey',['#5a1e1e','#8f2d2d','#f5e6d8'],288,1,'Mystery',null,4,'EPUB',false,'Greyline Books',2021,['short','twisty'],'Libre Baskerville','A retired actuary notices that one name keeps showing up in the death tables of a small coastal town, always one year early.',false],
  [5,'Small Hours Club','Teodor Halsey',['#1f2a24','#3d5a4a','#e8d38f'],318,0,'Mystery',null,0,'AZW3',true,'Greyline Books',2023,['twisty'],'Libre Baskerville','Four night-shift workers find the same stranger on each of their security tapes.',false],
  [6,'Ninefold Garden','Priya Anand-Kell',['#2e4a1e','#4d7a2f','#f0f5d8'],196,0,'Literary',null,0,'PDF',false,'Fernhouse',2022,['cozy','short'],'Literata','Nine short pieces set in one rooftop garden over a single summer, told by its unlikely caretakers.',false],
  [7,'The Glass Committee','Odile Banerjee',['#2b2d42','#4a4e75','#edf2f4'],840,0,'Literary',null,0,'EPUB',false,'Northlight',2020,['epic'],'Cinzel','Three generations of a family who make stained glass for buildings that keep being torn down.',false],
  [8,'Static Over Ardent','Rook Delaney',['#14141c','#3a2d5c','#9ef0ff'],624,.72,'Science fiction',['Ardent Relay',1],4,'MOBI',false,'Vantage SF',2023,['epic','twisty'],'Oswald','A signal from a colony ship lost a century ago starts answering questions nobody has asked yet.',true],
  [9,'The Ardent Silence','Rook Delaney',['#1a1430','#4a2f6b','#ffd38a'],588,0,'Science fiction',['Ardent Relay',2],0,'EPUB',true,'Vantage SF',2025,['epic'],'Oswald','Contact has a cost, and the relay crew are the first to pay it.',false],
  [10,'Sourdough for Insomniacs','Marta Quill',['#c98a3a','#e3b46b','#3b2410'],164,.12,'Cooking',null,5,'PDF',false,'Crumb & Co.',2022,['cozy','short'],'Bebas Neue','Night-shift bread: forty recipes timed around a sleepless schedule, with notes on starters that forgive you.',false],
  [11,'Atlas of Lost Recipes','Marta Quill',['#7a2e12','#b5541f','#fde7c8'],298,0,'Cooking',null,4,'EPUB',false,'Crumb & Co.',2024,['cozy'],'Bebas Neue','Dishes recovered from letters, ledgers and one very stubborn grandmother.',false],
  [12,'Paper Moths','Juniper Hale',['#ead7c6','#cfa98a','#4b2e2a'],240,0,'Romance',null,0,'EPUB',false,'Lindenleaf',2024,['cozy','short'],'Playfair Display','Two rival bookbinders have to share a stall at the winter market. Neither will admit who is leaving the notes.',false],
  [13,'Cinder Choir','Juniper Hale',['#3b0d24','#7a1d48','#ffc7da'],436,.05,'Romance',null,0,'AZW3',false,'Lindenleaf',2025,[],'Playfair Display','A choir director with a ruined voice and a pyrotechnician who can\'t sing a note.',false],
  [14,'Iron Orchard Vol. 1','Kaito Mirebeau',['#d63a2f','#f2683a','#fff3e0'],180,.5,'Manga',['Iron Orchard',1],4,'CBZ',false,'Paneltide',2023,['short'],'Bebas Neue','A farm girl and a retired war robot try to bring an orchard back from rust. Reads right to left.',false],
  [15,'Iron Orchard Vol. 2','Kaito Mirebeau',['#2f6bd6','#3a9af2','#fff3e0'],176,0,'Manga',['Iron Orchard',2],0,'CBZ',false,'Paneltide',2024,['short'],'Bebas Neue','Harvest season brings scrap hunters to the orchard gate.',false],
  [16,'Grammar of Rivers','Odile Banerjee',['#16425b','#2f7f9e','#d9f0f7'],512,0,'Nonfiction',null,0,'PDF',false,'Northlight',2019,[],'Cinzel','How rivers shaped the words we use for time, debt and belonging, one delta at a time.',false],
  [17,'Field Notes on Patience','Hollis Brandt',['#6b6f5c','#9aa086','#fbfaf3'],224,1,'Nonfiction',null,5,'TXT',false,'Fernhouse',2021,['short','cozy'],'Literata','Essays from ten years of birdwatching in the same three acres.',false],
  [18,'Wren and the Weather Engine','Bea Olatunde',['#f2b134','#f7d36b','#2a2335'],132,1,'Kids',null,5,'EPUB',false,'Puddlejump',2022,['cozy','short'],'Oswald','Wren builds a machine that can make one cloud. Then it makes a second one by itself.',false],
];
const books = BK.map(([id,t,a,c,pages,prog,genre,series,rating,fmt,drm,pub,year,moods,sf,blurb,audio]) => ({
  id, t, a, c, pages, prog, genre, series, rating, fmt, drm, pub, year, moods, sf, blurb, audio,
  lang: 'English', size: (pages * (fmt === 'PDF' ? 18 : fmt === 'CBZ' ? 210 : 5.6) / 1000).toFixed(1) + ' MB',
  isbn: '978-0-' + String(100000 + id * 7919).slice(0, 6) + '-' + (id % 9) + '-' + (id % 7),
  added: new Date(2026, (id * 5) % 11, 1 + (id * 3) % 27), last: prog > 0 && prog < 1 ? new Date(2026, 11, 9 - (id % 4)) : prog === 1 ? new Date(2026, (id * 2) % 11, 12) : null,
  tags: [genre.toLowerCase(), ...(moods || [])], path: `~/Books/${a.split(' ').pop()}/${t.replace(/[^\w]+/g, '_')}.${fmt.toLowerCase()}`,
  words: pages * 270, src: 'From the book file',
}));
const byId = id => books.concat(S.imported || []).find(b => b.id == id);
const allBooks = () => books.concat(S.imported || []);
const wishlist = [
  {t:'Ardent Relay: Short Transmissions', a:'Rook Delaney', price:'$4.99', alert:'$2.99', note:'Lowest in 90 days', lib:'Available now at your library', c:['#20123a','#5e3b8f','#ffe1a8']},
  {t:'The Bindery at Winter Market', a:'Juniper Hale', price:'$13.99', alert:'$9.99', note:'Price alert set', lib:'Waitlist, about 3 weeks', c:['#6a1c2c','#b54a5a','#ffe6e0']},
];
const friends = [{n:'Juno Park', d:'Linked friend · Pixel 9'}, {n:'Rhea Talmadge', d:'Linked friend · Windows PC'}, {n:'Sam Ostrowski', d:'Linked friend · Web'}];
const dict = {
  lantern:['noun','A lamp with a transparent case protecting the flame.','linterna'], cartographer:['noun','A person who draws or makes maps.','cartógrafa'],
  harbor:['noun','A sheltered place on the coast where ships can moor.','puerto'], ledger:['noun','A book in which accounts or records are kept.','libro de registro'],
  tide:['noun','The regular rising and falling of the sea.','marea'], compass:['noun','An instrument that shows the direction of magnetic north.','brújula'],
  brine:['noun','Water strongly saturated with salt.','salmuera'], quay:['noun','A platform beside water for loading ships.','muelle'],
  vellum:['noun','Fine parchment used for writing or maps.','vitela'], meridian:['noun','A line of constant longitude through a place.','meridiano'],
  cipher:['noun','A secret or disguised way of writing; a code.','cifrado'], archive:['noun','A collection of historical records, or the place they are kept.','archivo'],
};
const CH = [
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
  'So she wrote. She measured the fountain by paces, the arches by the span of her hands, the angle of the light by the meridian line she had learned as a child. The lantern hummed in her fist, warm as bread.',
  'When the bells rang the half hour, the square shivered. The edges of the glass began to fold inward, like a page being turned by a careful hand, and Wren understood that she had perhaps a minute left to finish the map.',
  'She drew faster. The fountain, the arches, the door she had come through, which was already narrowing into a seam of shadow. Corrin read her the angles aloud, his voice steady, as if he had done this before.',
  'They ran. The glass folded behind them with a sound like a breath let out, and when Wren looked back from the alley mouth there was only a blank wall, damp with sea air, and a gull watching them with professional disinterest.',
  ['h','Chapter Three: The Ledger of Low Water'],
  'Morning in the archive smelled of dust and seawater. The ledgers were stacked to the ceiling, each one bound in sharkskin and tied with a ribbon whose color marked the year.',
  'Corrin set a lamp between them and opened the oldest book he owned. Its pages were stained in the shape of tides, high marks and low marks running like a coastline across the text.',
  '"Your grandmother\'s road is in here," he said. "Somewhere. She wrote in a cipher only the tide could read."',
  'Wren laid her new map beside the ledger. The square of green glass, the reversed fountain, the door. On the stained page, faint as a watermark, the same shapes waited, drawn forty years earlier by a hand she knew better than her own.',
  'She traced the line with one finger. It did not stop at the square. It went on, down through the harbor wall, under the water, toward a place the ledger called only the low archive.',
  '"That is not a road," Corrin said. "That is a door."',
  'Outside, the bells began to ring for the turning tide, and the lantern on the table, which no one had lit, began very softly to glow.',
];
