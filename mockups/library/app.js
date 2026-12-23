/* FluidLibrary mockup. Built from source/*.js by source/build.sh. Simulates screens only; every person, book and number is made up. */
{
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
const logo = (s = 32) => aiImg(S.icon.id, S.icon.v, s, {crop: true}); // drawn in 20-icons.js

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
/* ---------- home ---------- */
const reading = () => allBooks().filter(b => b.prog > 0 && b.prog < 1).sort((x, y) => (y.last || 0) - (x.last || 0));
const mini = b => `<button class="mini" data-book="${b.id}" aria-label="${esc(b.t)} by ${esc(b.a)}">${cover(b)}<b>${esc(b.t)}</b><small>${esc(b.a)}</small>${b.prog > 0 && b.prog < 1 ? `<div class="bar"><i style="width:${b.prog * 100}%"></i></div>` : ''}</button>`;
function ring(p, label, sub) {
  const r = 40, c = 2 * Math.PI * r;
  return `<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="${esc(label)}"><circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--bg3)" stroke-width="10"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--acc)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${c * Math.min(1, p)} ${c}" transform="rotate(-90 50 50)"/><text x="50" y="50" text-anchor="middle" font-size="20" font-weight="800" fill="currentColor">${esc(label)}</text><text x="50" y="68" text-anchor="middle" font-size="10" fill="var(--ink2)">${esc(sub)}</text></svg>`;
}
const goalText = () => ({minutes:`${S.goal.amount} min a day`, pages:`${S.goal.amount} pages a day`, chapters:`${S.goal.amount} chapter${S.goal.amount > 1 ? 's' : ''} a day`, books:`${S.goal.yearly} books this year`}[S.goal.type]);
function nextReminder() {
  const r = S.rem; if (!r.on) return 'Reminders are off';
  if (r.mode === 'random') return `${r.count} random nudge${r.count > 1 ? 's' : ''} between ${r.from} and ${r.to}`;
  if (r.mode === 'smart') return 'Around 9:40 PM, when you usually read';
  return 'Today at ' + r.times.join(', ');
}
views.home = () => {
  if (S.demo === 'empty') return {title: 'Home', body: `<div class="pad">${emptyLibrary()}</div>`};
  const cur = reading(); const b = cur[0]; const today = 18;
  const pct = Math.round(b.prog * 100); const left = Math.round(b.pages * (1 - b.prog) * 1.55);
  const upNext = books.filter(x => x.series && x.prog === 0 && books.some(y => y.series && y.series[0] === x.series[0] && y.series[1] === x.series[1] - 1 && y.prog > 0));
  return {title: 'Home', body: `<div class="pad">${banners()}
    <div class="hero">
      <section class="cont" style="--c1:${b.c[0]};--c2:${b.c[1]};--c3:${b.c[2]}" aria-label="Continue reading">
        <button data-book="${b.id}" aria-label="Open ${esc(b.t)} details" style="flex:none">${cover(b)}</button>
        <div style="flex:1;min-width:0"><div class="sm" style="opacity:.85;font-weight:600">Continue reading · Chapter 2</div><h2>${esc(b.t)}</h2><div style="opacity:.9">${esc(b.a)}${b.series ? ` · ${esc(b.series[0])} #${b.series[1]}` : ''}</div>
          <div class="bar"><i style="width:${pct}%"></i></div><div class="sm" style="opacity:.85">${pct}% · ${fmtMin(left)} left in the book · 6 min left in the chapter</div>
          <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn" data-read="${b.id}">${ico('book', 18)}Resume</button>${b.audio ? `<button class="btn ghost" data-listen="${b.id}">${ico('head', 18)}Listen</button>` : ''}</div></div>
      </section>
      <section class="card goalcard" aria-label="Today's goal">
        <div class="ringw">${ring(today / S.goal.amount, today + ' min', 'of ' + S.goal.amount)}<div><h3 style="margin:0">Today's goal</h3><div class="muted sm">${esc(goalText())}</div><div style="display:flex;gap:6px;align-items:center;margin-top:6px;font-weight:700">${ico('flame', 18)}12-day streak</div></div></div>
        <div class="row" style="padding:6px 0;border:0">${ico('bell', 18)}<span class="grow sm">${esc(nextReminder())}</span><button class="btn sm ghost" data-act="reminders">Change</button></div>
        <div style="display:flex;gap:8px"><button class="btn sm" data-act="goal">Edit goal</button><button class="btn sm ghost" data-go="stats">See stats</button></div>
      </section>
    </div>
    <button class="wrapban" data-act="wrapped">${ico('spark', 30)}<span style="flex:1"><b>Your 2026 Reading Rewind is ready</b><span style="opacity:.9">19 books, 6,204 pages and the line you highlighted most. Takes about a minute.</span></span>${ico('play', 26)}</button>
    ${cur.length > 1 ? `<div class="secthead"><h2>Also reading</h2></div><div class="hscroll">${cur.slice(1).map(mini).join('')}</div>` : ''}
    ${upNext.length ? `<div class="secthead"><h2>Up next in your series</h2></div><div class="hscroll">${upNext.map(mini).join('')}</div>` : ''}
    <div class="secthead"><h2>Shared with you</h2><span class="grow"></span></div>
    <div class="card" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div style="width:54px">${cover(byId(12))}</div><div style="flex:1 1 200px"><b>Juno Park shared “Paper Moths”</b><div class="muted sm">DRM-free book file, 14 highlights, 3 notes and her “Pressed flowers” bookmark. Yesterday.</div></div><button class="btn sm pri" data-act="acceptshare">Add to library</button><button class="btn sm ghost" data-act="howshare">How sharing works</button></div>
    <div class="secthead"><h2>Recently added</h2><span class="grow"></span><a href="#library" class="sm">See all</a></div><div class="hscroll">${allBooks().slice().sort((x, y) => y.added - x.added).slice(0, 8).map(mini).join('')}</div>
    <div class="secthead"><h2>Because you finished A Quiet Number</h2></div><div class="hscroll">${[5, 8, 7, 16].map(i => mini(byId(i))).join('')}</div>
  </div>`};
};
function banners() {
  if (S.demo === 'error') return `<div class="banner err" role="alert">${ico('cloud')}<div class="grow"><b>Sync is paused.</b> Your WebDAV server turned down the sign-in 3 minutes ago. Reading, notes and highlights keep working and will sync later.</div><button class="btn sm" data-act="retry">Try again</button><button class="btn sm ghost" data-go="prefs-sync">Sync settings</button></div>`;
  if (S.demo === 'offline') return `<div class="banner warn">${ico('cloud')}<div class="grow"><b>You're offline.</b> Everything still works. 3 changes are queued and sync when you're back online.</div></div>`;
  if (S.demo === 'loading') return `<div class="banner">${ico('dl')}<div class="grow"><b>Importing 4 of 12 books</b> from your watched folder ~/Downloads. Reading metadata and covers.<div class="bar" style="margin-top:6px"><i style="width:33%"></i></div></div><button class="btn sm ghost" data-act="cancelimport">Stop</button></div>`;
  return '';
}
function emptyLibrary() {
  return `<div class="empty"><div class="drop" id="drop">${art('shelf', '168 208 688 612', 168)}<h2 style="margin-top:10px">Bring your books in</h2><p class="muted">Drop EPUB, PDF, MOBI, AZW3, CBZ, CBR, FB2, DJVU or TXT files here. They stay on this device, and nothing needs an account.</p>
    <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"><button class="btn pri" data-act="fakepick">${ico('plus', 18)}Choose files</button><button class="btn" data-act="import">Watched folder, Calibre or OPDS</button></div></div>
    <p class="muted sm">Already use FluidLibrary on another device? <a href="#prefs-devices">Link it</a> and your library syncs here.</p></div>`;
}

/* ---------- library ---------- */
const SORTS = [['title','Title'],['author','Author'],['added','Date added'],['last','Last read'],['prog','Progress'],['rating','Your rating'],['pages','Length'],['year','Year published'],['series','Series order']];
const GROUPS = [['none','No grouping'],['category','Category'],['series','Series'],['author','Author'],['status','Reading status'],['rating','Rating'],['format','Format'],['letter','First letter'],['year','Year published']];
const SVIEWS = [['all','All books'],['reading','Currently reading'],['cozy','Cozy reads'],['short','Under 3 hours'],['unread','Not started'],['finished','Finished'],['wish','Wishlist'],['shared','Shared with me']];
const status = b => b.prog === 1 ? 'Finished' : b.prog > 0 ? 'Reading' : 'Not started';
const lenBand = b => b.pages <= 250 ? 'Under 3 h' : b.pages <= 500 ? '3 to 8 h' : 'Over 8 h';
function libList() {
  const L = S.lib, f = L.f, q = L.q.trim().toLowerCase();
  let list = allBooks().filter(b => {
    if (q && ![b.t, b.a, b.genre, b.series ? b.series[0] : '', b.pub, b.isbn, ...b.tags].join(' ').toLowerCase().includes(q)) return false;
    if (L.sv === 'reading' && status(b) !== 'Reading') return false;
    if (L.sv === 'cozy' && !b.moods.includes('cozy')) return false;
    if (L.sv === 'short' && b.pages > 250) return false;
    if (L.sv === 'unread' && b.prog !== 0) return false;
    if (L.sv === 'finished' && b.prog !== 1) return false;
    if (L.sv === 'shared' && b.id !== 12) return false;
    if (f.fmt.length && !f.fmt.includes(b.fmt)) return false;
    if (f.status.length && !f.status.includes(status(b))) return false;
    if (f.rating && b.rating < f.rating) return false;
    if (f.len.length && !f.len.includes(lenBand(b))) return false;
    if (f.moods.length && !f.moods.some(m => b.moods.includes(m))) return false;
    if (f.drm && b.drm) return false;
    if (f.audio && !b.audio) return false;
    return true;
  });
  const k = L.sort, d = L.dir;
  const val = b => ({title: b.t.replace(/^(The|A|An) /, ''), author: b.a.split(' ').pop() + b.a, added: +b.added, last: +(b.last || 0), prog: b.prog, rating: b.rating, pages: b.pages, year: b.year, series: (b.series ? b.series[0] + String(b.series[1]).padStart(3, '0') : '~' + b.t)}[k]);
  list.sort((x, y) => { const a = val(x), c = val(y); return (typeof a === 'string' ? a.localeCompare(c) : a - c) * d; });
  return list;
}
function libGroups(list) {
  const g = new Map(), add = (key, b) => { if (!g.has(key)) g.set(key, []); g.get(key).push(b); };
  const G = S.lib.group;
  list.forEach(b => add(G === 'none' ? 'All books' : G === 'category' ? b.genre : G === 'series' ? (b.series ? b.series[0] : 'Standalone') : G === 'author' ? b.a : G === 'status' ? status(b) : G === 'rating' ? (b.rating ? '★'.repeat(b.rating) : 'Not rated') : G === 'format' ? b.fmt : G === 'letter' ? b.t.replace(/^(The|A|An) /, '')[0].toUpperCase() : String(b.year), b));
  let arr = [...g];
  if (G === 'series') { arr.sort((a, b) => a[0] === 'Standalone' ? 1 : b[0] === 'Standalone' ? -1 : a[0].localeCompare(b[0])); arr.forEach(([, bs]) => bs.sort((x, y) => (x.series ? x.series[1] : 0) - (y.series ? y.series[1] : 0))); }
  else if (G === 'status') arr.sort((a, b) => ['Reading','Not started','Finished'].indexOf(a[0]) - ['Reading','Not started','Finished'].indexOf(b[0]));
  else if (G === 'rating') arr.sort((a, b) => b[0].length - a[0].length);
  else if (G !== 'none') arr.sort((a, b) => a[0].localeCompare(b[0]));
  return arr;
}
const fCount = () => { const f = S.lib.f; return f.fmt.length + f.status.length + (f.rating ? 1 : 0) + f.len.length + f.moods.length + (f.drm ? 1 : 0) + (f.audio ? 1 : 0); };
function activePills() {
  const f = S.lib.f, p = [];
  f.fmt.forEach(v => p.push(['fmt', v, v])); f.status.forEach(v => p.push(['status', v, v])); f.len.forEach(v => p.push(['len', v, v])); f.moods.forEach(v => p.push(['moods', v, v[0].toUpperCase() + v.slice(1)]));
  if (f.rating) p.push(['rating', f.rating, f.rating + '★ and up']); if (f.drm) p.push(['drm', 1, 'DRM-free']); if (f.audio) p.push(['audio', 1, 'Has audiobook']);
  if (S.lib.q) p.push(['q', 1, `“${S.lib.q}”`]);
  return p.length ? `<div class="active-f">${p.map(([k, v, l]) => `<button class="chip on" data-unf="${k}" data-v="${esc(v)}" aria-label="Remove filter ${esc(l)}">${esc(l)}<span class="x">×</span></button>`).join('')}<button class="chip" data-act="clearf">Clear all</button></div>` : '';
}
views.library = () => {
  const L = S.lib;
  if (S.demo === 'empty') return {title: 'Library', body: `<div class="pad">${emptyLibrary()}</div>`};
  const sortL = SORTS.find(s => s[0] === L.sort)[1], dirL = L.sort === 'title' || L.sort === 'author' ? (L.dir > 0 ? 'A–Z' : 'Z–A') : (L.dir > 0 ? 'low to high' : 'high to low');
  const tool = `<div class="ltool">${seg('layout', [['shelf','<span class="lbl">Shelf</span>','shelf'],['grid','<span class="lbl">Grid</span>','grid'],['list','<span class="lbl">List</span>','list']], L.layout)}
    <button class="btn sm ghost" data-act="sortmenu" aria-haspopup="menu">${ico('sort', 18)}<span class="lbl">${esc(sortL)} · ${dirL}</span></button>
    ${L.layout !== 'list' ? `<button class="btn sm ghost" data-act="groupmenu" aria-haspopup="menu">${ico('layers', 18)}<span class="lbl">${L.group === 'none' ? 'No grouping' : 'By ' + GROUPS.find(g => g[0] === L.group)[1].toLowerCase()}</span></button>` : ''}
    <button class="btn sm ${fCount() ? 'pri' : 'ghost'}" data-act="filters">${ico('filter', 18)}<span class="lbl">Filters</span>${fCount() ? ` ${fCount()}` : ''}</button>
    <span class="grow"></span>${L.layout === 'grid' ? `<input type="range" min="96" max="200" value="${L.gs}" data-gs aria-label="Cover size" style="width:110px" class="hide-sm">` : ''}
    <button class="btn sm pri" data-act="import">${ico('plus', 18)}<span class="lbl">Add books</span></button></div>`;
  const svRow = `<div class="views" role="group" aria-label="Shelves">${SVIEWS.map(([k, l]) => `<button class="chip ${L.sv === k ? 'on' : ''}" data-sv="${k}">${l}</button>`).join('')}<button class="chip" data-act="newshelf">${ico('plus', 16)}New shelf</button></div>`;
  if (L.sv === 'wish') return {title: 'Library', body: tool + svRow + `<div class="pad"><div class="cards">${wishlist.map((w, i) => `<div class="card" style="display:flex;gap:14px"><div style="width:70px;flex:none">${cover({t:w.t, a:w.a, c:w.c, fmt:'EPUB'})}</div><div style="flex:1"><b>${esc(w.t)}</b><div class="muted sm">${esc(w.a)}</div><div style="margin:8px 0"><b>${w.price}</b> <span class="pill acc">Alert at ${w.alert}</span></div><div class="sm muted">${esc(w.note)} · ${esc(w.lib)}</div><div style="display:flex;gap:6px;margin-top:10px;flex-wrap:wrap"><button class="btn sm" data-act="libby">Borrow with Libby</button><button class="btn sm ghost" data-act="pricealert">Price alert</button></div></div></div>`).join('')}</div><p class="muted sm" style="margin-top:14px">Prices come from stores you pick in Settings › Library. FluidLibrary only links to them.</p></div>`};
  const list = libList();
  let body = tool + svRow + activePills() + (S.demo !== 'normal' ? `<div class="pad" style="padding-bottom:0">${banners()}</div>` : '');
  if (!list.length) body += `<div class="empty">${art('glasses', '200 190 624 640')}<h2>No books match</h2><p class="muted">Try fewer filters or a different search.</p><button class="btn" data-act="clearf">Clear filters</button></div>`;
  else if (L.layout === 'grid') body += libGroups(list).map(([k, bs]) => `${S.lib.group !== 'none' ? `<div class="secthead" style="margin:18px clamp(14px,3cqw,32px) 0"><h2>${esc(k)}</h2><span class="muted sm">${bs.length}</span></div>` : ''}<div class="grid" style="--gs:${L.gs}px">${bs.map(tile).join('')}</div>`).join('');
  else if (L.layout === 'list') body += `<div class="listwrap"><table class="ltab"><thead><tr>${[['title','Title'],['author','Author'],['series','Series'],['prog','Progress'],['rating','Rating'],['pages','Length'],['added','Added']].map(([k, l]) => `<th data-sortcol="${k}" aria-sort="${L.sort === k ? (L.dir > 0 ? 'ascending' : 'descending') : 'none'}" class="${['series','added','pages'].includes(k) ? 'hide-sm' : ''}">${l}${L.sort === k ? (L.dir > 0 ? ' ↑' : ' ↓') : ''}</th>`).join('')}<th class="hide-sm">Format</th></tr></thead><tbody>
      ${list.map(b => `<tr data-book="${b.id}" tabindex="0"><td><div style="display:flex;gap:10px;align-items:center"><span style="width:32px;flex:none">${cover(b)}</span><b>${esc(b.t)}</b></div></td><td>${esc(b.a)}</td><td class="hide-sm">${b.series ? `${esc(b.series[0])} #${b.series[1]}` : '<span class="muted">·</span>'}</td><td style="min-width:80px"><div class="bar"><i style="width:${b.prog * 100}%"></i></div><small class="muted">${status(b)}</small></td><td>${b.rating ? '★'.repeat(b.rating) : '<span class="muted">·</span>'}</td><td class="hide-sm">${b.pages} p</td><td class="hide-sm">${b.added.toLocaleDateString('en-US', {month:'short', day:'numeric'})}</td><td class="hide-sm"><span class="pill">${b.fmt}</span></td></tr>`).join('')}</tbody></table></div>`;
  else body += `<div class="wall"><div class="shelves">${libGroups(list).map(([k, bs]) => `<section class="shelfrow" aria-label="${esc(k)}"><div class="shelfhead">${esc(k)} <small>${bs.length}</small></div><div class="shelf" role="list">${S.demo === 'loading' && k === libGroups(list)[0][0] ? [1, 2, 3].map(i => `<span class="spine skel" style="width:${26 + i * 6}px;height:${184 + i * 6}px"></span>`).join('') : ''}${bs.map(spine).join('')}</div><div class="plank"></div></section>`).join('')}</div></div>
    <p class="muted sm" style="margin:0 clamp(14px,3cqw,32px) 20px">Spines use each cover's colors, and longer books have thicker spines. A ribbon in your bookmark design sticks out of books you're partway through. Tap a spine to lift it out. For very big libraries, Grid and List load faster.</p>`;
  return {title: 'Library', actions: `<button class="ib hide-sm" data-act="select" aria-label="Select books">${ico('check')}</button>`, body};
};
const tile = b => `<button class="tile" data-book="${b.id}" aria-label="${esc(b.t)} by ${esc(b.a)}"><div class="cvw">${cover(b)}${b.prog === 1 ? `<span class="badge pill ok">${ico('check', 12)}Read</span>` : b.isNew ? '<span class="badge pill new">New</span>' : ''}</div><b>${esc(b.t)}</b><small>${esc(b.a)}</small>${b.prog > 0 && b.prog < 1 ? `<div class="bar"><i style="width:${b.prog * 100}%"></i></div>` : ''}</button>`;
function filtersSheet() {
  const f = S.lib.f;
  const chipset = (k, opts) => `<div class="chips">${opts.map(v => { const val = Array.isArray(v) ? v[0] : v, l = Array.isArray(v) ? v[1] : v; return `<button class="chip ${f[k].includes(val) ? 'on' : ''}" data-f="${k}" data-v="${val}">${l}</button>`; }).join('')}</div>`;
  const ov = sheet('Filters', `<div class="fgrp"><h4>Format</h4>${chipset('fmt', ['EPUB','PDF','MOBI','AZW3','CBZ','TXT'])}</div>
    <div class="fgrp"><h4>Reading status</h4>${chipset('status', ['Not started','Reading','Finished'])}</div>
    <div class="fgrp"><h4>Your rating</h4>${seg('frating', [[0,'Any'],[3,'3★+'],[4,'4★+'],[5,'5★']], f.rating, true)}</div>
    <div class="fgrp"><h4>Length</h4>${chipset('len', ['Under 3 h','3 to 8 h','Over 8 h'])}</div>
    <div class="fgrp"><h4>Mood</h4>${chipset('moods', [['cozy','Cozy'],['adventure','Adventure'],['twisty','Twisty'],['epic','Epic'],['short','Quick read']])}</div>
    ${sw('lib.f.drm', f.drm, 'DRM-free only', 'Books you can share in full')}${sw('lib.f.audio', f.audio, 'Has a paired audiobook')}
    <div class="fgrp"><h4>Language</h4><select aria-label="Language"><option>Any language</option><option>English</option><option>Spanish</option></select></div>`,
    {foot: `<button class="btn ghost" data-act="clearf">Clear all</button><button class="btn pri" data-sclose2>Show ${libList().length} books</button>`});
  ov.querySelector('[data-sclose2]').onclick = () => closeOv(ov);
  return ov;
}
function refreshFilters() { const ov = $$('#layer > .ov').pop(); if (ov) { closeOv(ov); } render(true); filtersSheet(); }

/* ---------- series & authors ---------- */
views.series = () => {
  const m = new Map(); allBooks().filter(b => b.series).forEach(b => { if (!m.has(b.series[0])) m.set(b.series[0], []); m.get(b.series[0]).push(b); });
  return {title: 'Series', back: 'library', body: `<div class="pad"><div class="cards">${[...m].map(([n, bs]) => { bs.sort((a, b) => a.series[1] - b.series[1]); const done = bs.filter(b => b.prog === 1).length, rd = bs.find(b => b.prog > 0 && b.prog < 1);
    return `<div class="card"><div style="display:flex;gap:6px;margin-bottom:12px">${bs.map(b => `<button style="width:62px" data-book="${b.id}" aria-label="${esc(b.t)}">${cover(b)}</button>`).join('')}</div><h3>${esc(n)}</h3><div class="muted sm">${esc(bs[0].a)} · ${bs.length} books · ${done} finished</div>${rd ? `<div class="sm" style="margin-top:6px">Reading #${rd.series[1]}, ${Math.round(rd.prog * 100)}%</div>` : ''}</div>`; }).join('')}</div></div>`};
};
views.authors = () => {
  const m = new Map(); allBooks().forEach(b => { if (!m.has(b.a)) m.set(b.a, []); m.get(b.a).push(b); });
  return {title: 'Authors', back: 'library', body: `<div class="pad"><div class="cards">${[...m].sort((a, b) => a[0].split(' ').pop().localeCompare(b[0].split(' ').pop())).map(([a, bs]) => `<button class="card" data-author="${esc(a)}" style="text-align:left;display:flex;gap:14px;align-items:center"><span style="width:48px;height:48px;border-radius:50%;background:linear-gradient(135deg,${bs[0].c[0]},${bs[0].c[1]});color:${bs[0].c[2]};display:grid;place-items:center;font-weight:800;flex:none">${esc(a.split(' ').map(x => x[0]).join(''))}</span><span><b>${esc(a)}</b><br><span class="muted sm">${bs.length} book${bs.length > 1 ? 's' : ''} · ${[...new Set(bs.map(b => b.genre))].join(', ')}</span></span></button>`).join('')}</div></div>`};
};
/* ---------- book page ---------- */
const sessions = b => b.prog ? [['Today', 18, 'Phone'], ['Yesterday', 42, 'Desktop'], ['Dec 6', 25, 'Tablet'], ['Dec 4', 61, 'Desktop']].slice(0, b.prog === 1 ? 4 : 3) : [];
function seriesOf(b) { return b.series ? allBooks().filter(x => x.series && x.series[0] === b.series[0]).sort((x, y) => x.series[1] - y.series[1]) : []; }
function progLine(b) {
  if (b.prog === 1) return `Finished on ${b.last.toLocaleDateString('en-US', {month:'long', day:'numeric'})} · read once`;
  if (!b.prog) return `Not started · about ${fmtMin(b.pages * 1.55)} to read`;
  return `${Math.round(b.prog * 100)}% · page ${Math.round(b.pages * b.prog)} of ${b.pages} · ${fmtMin(b.pages * (1 - b.prog) * 1.55)} left · last read today on your phone`;
}
views.book = id => {
  const b = byId(id); if (!b) return views.library();
  const ser = seriesOf(b), by = allBooks().filter(x => x.a === b.a && x.id !== b.id), sim = allBooks().filter(x => x.genre === b.genre && x.a !== b.a).concat(allBooks().filter(x => x.moods.some(m => b.moods.includes(m)) && x.genre !== b.genre && x.id !== b.id)).slice(0, 8);
  const hls = S.hl.filter(h => h.book === b.id), bms = S.bms.filter(x => x.book === b.id);
  const fact = (l, v) => `<div class="fact"><small>${l}</small><b title="${esc(v)}">${esc(v)}</b></div>`;
  const st = status(b);
  return {title: b.t, tclass: 'hide-sm', back: 'library', search: false,
    actions: `<button class="ib" data-share="${b.id}" aria-label="Share">${ico('share')}</button><button class="ib" data-edit="${b.id}" aria-label="Edit details">${ico('edit')}</button><button class="ib" data-act="bookmore" data-id="${b.id}" aria-label="More">${ico('more')}</button>`,
    body: `<div class="bk">
    <div><div class="cvbox">${cover(b)}</div>
      <div class="acts"><button class="btn pri lg" data-read="${b.id}">${ico('book', 18)}${b.prog > 0 && b.prog < 1 ? 'Continue' : b.prog === 1 ? 'Read again' : 'Start reading'}</button>${b.audio ? `<button class="btn lg" data-listen="${b.id}" aria-label="Listen">${ico('head', 18)}<span class="hide-sm">Listen</span></button>` : ''}</div>
      <div class="acts" style="margin-top:8px"><button class="btn sm ghost ${b.fav ? 'favon' : ''}" data-act="fav" style="min-width:15.4em;justify-content:flex-start" data-id="${b.id}" aria-pressed="${!!b.fav}">${b.fav ? `<svg class="i" viewBox="0 0 24 24" width="16" height="16" style="fill:currentColor">${P.star}</svg>Remove from favorites` : `${ico('star', 16)}Add to favorites`}</button><button class="btn sm ghost" data-share="${b.id}">${ico('share', 16)}Share</button><button class="btn sm ghost" data-edit="${b.id}">${ico('edit', 16)}Edit details</button><button class="btn sm ghost" data-act="bookdesign" data-id="${b.id}">${ico('bm', 16)}Bookmark style</button></div></div>
    <div>
      <div class="head">${b.series ? `<a class="pill acc" href="#series" style="text-decoration:none">${esc(b.series[0])} · book ${b.series[1]} of ${ser.length}</a>` : `<span class="pill">${esc(b.genre)}</span>`}
      <h1 style="margin-top:10px">${esc(b.t)}</h1><div class="by">by <a data-author="${esc(b.a)}">${esc(b.a)}</a></div>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:6px"><span class="stars" role="group" aria-label="Your rating">${[1,2,3,4,5].map(i => `<button data-rate="${i}" data-id="${b.id}" aria-label="Rate ${i} star${i > 1 ? 's' : ''}">${i <= b.rating ? '★' : '☆'}</button>`).join('')}</span>
        <button class="btn sm ghost" data-act="statusmenu" data-id="${b.id}">${ico(st === 'Finished' ? 'check' : 'book', 16)}${st}${ico('chevd', 14)}</button></div></div>
      ${progBlock(b)}
      <div class="facts">${b.scan ? fact('Text', S.ocr[b.id] ? 'Recognized on this device' : 'Scanned pages, no text yet') : ''}${fact('Opens in', S.bookR[b.id] ? rSummary(S.bookR[b.id]) + ' (this book)' : 'Your defaults')}${fact('Format', b.fmt + ' · ' + b.size)}${fact('Length', b.pages + ' pages')}${fact('Reading time', fmtMin(b.pages * 1.55))}${fact('Published', b.year + ' · ' + b.pub)}${fact('Language', b.lang)}${fact('Sharing', b.drm ? 'DRM: notes only' : 'DRM-free')}${fact('Added', b.added.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}))}${b.audio ? fact('Audiobook', 'Paired · 11 h 20 min') : fact('Audiobook', 'None paired')}</div>
      <h2>About this book</h2><p class="blurb">${esc(b.blurb)}</p>
      <div class="sm muted" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${esc(b.src)}<button class="btn sm ghost" data-edit="${b.id}">Edit</button><button class="btn sm ghost" data-act="isbn" data-id="${b.id}">Look up by ISBN</button></div>
      <div class="tags" style="margin-top:12px">${b.tags.map(t => `<span class="pill">${esc(t)}</span>`).join('')}<button class="pill" data-edit="${b.id}" style="cursor:pointer">${ico('plus', 12)}Tag</button></div>
      ${ser.length ? `<div class="secthead"><h2>${esc(b.series[0])}</h2><span class="muted sm">${ser.length} books · reading order</span></div><div class="series">${ser.map(x => `<button class="it ${x.id === b.id ? 'cur' : ''}" data-book="${x.id}"><span class="num">${x.series[1]}</span>${cover(x)}<span style="flex:1;min-width:0"><b>${esc(x.t)}</b><br><span class="muted sm">${x.year} · ${x.pages} pages</span></span>${x.prog === 1 ? '<span class="pill ok">Read</span>' : x.prog > 0 ? `<span class="pill acc">${Math.round(x.prog * 100)}%</span>` : x.id === b.id ? '' : ser.some(y => y.series[1] === x.series[1] - 1 && y.prog > 0) ? '<span class="pill">Up next</span>' : ''}</button>`).join('')}</div>` : ''}
      <div class="secthead"><h2>Your notes</h2><span class="muted sm">${hls.length} highlight${hls.length !== 1 ? 's' : ''} · ${bms.length} bookmark${bms.length !== 1 ? 's' : ''}</span><span class="grow"></span>${hls.length ? `<button class="btn sm ghost" data-act="exportmd" data-id="${b.id}">Export Markdown</button>` : ''}</div>
      ${hls.length ? hls.slice(0, 3).map(h => `<div class="hlq" style="border-color:${{y:'#f5c400',g:'#3ca460',b:'#3d82f0',p:'#e8508f'}[h.color]}">${esc(hlText(h))}${h.note ? `<small>Note: ${esc(h.note)}</small>` : ''}</div>`).join('') : '<p class="muted">Highlights, notes and drawings you make while reading show up here.</p>'}
      ${bms.length ? `<div class="bmlist" style="margin-top:10px">${bms.map(bmItem).join('')}</div>` : ''}
      ${by.length ? `<div class="secthead"><h2>More by ${esc(b.a)}</h2></div><div class="hscroll">${by.map(mini).join('')}</div>` : ''}
      <div class="secthead"><h2>Similar books</h2></div><div class="hscroll">${sim.map(mini).join('')}</div>
      <div class="secthead"><h2>Details</h2></div>
      <dl class="meta"><dt>Title</dt><dd>${esc(b.t)}</dd><dt>Author</dt><dd>${esc(b.a)}</dd><dt>Series</dt><dd>${b.series ? esc(b.series[0]) + ', book ' + b.series[1] : '·'}</dd><dt>Publisher</dt><dd>${esc(b.pub)}, ${b.year}</dd><dt>ISBN</dt><dd>${b.isbn}</dd><dt>Language</dt><dd>${b.lang}</dd><dt>Pages and words</dt><dd>${b.pages} pages · about ${b.words.toLocaleString()} words</dd><dt>File</dt><dd>${b.fmt}, ${b.size} · ${esc(bookPath(b))}</dd><dt>Info file</dt><dd>fluidlibrary.json next to it, updated 2 minutes ago <button class="btn sm ghost" data-act6="lffolder" data-id="${b.id}">Show</button></dd><dt>DRM</dt><dd>${b.drm ? 'Protected: only notes and bookmarks can be shared' : 'None: the full book can be shared'}</dd><dt>Identifiers</dt><dd>Calibre #${200 + b.id} · Open Library OL${9000 + b.id}W</dd></dl>
      ${historyCard(b)}
    </div></div>`};
};
const hlText = h => { const w = words(); return w.slice(h.a, h.b + 1).join(' '); };
let _words = null;
function words() { if (!_words) _words = CH.filter(p => !Array.isArray(p)).join(' ').split(/\s+/); return _words; }
function bmItem(m) {
  const b = byId(m.book), d = design(m.design);
  return `<button class="bmitem" data-gobm="${m.id}">${bmSvg(d, 60, 180)}<span style="width:44px;flex:none">${cover(b)}</span><span style="flex:1;min-width:0"><b>${esc(b.t)}</b><br><span class="sm muted">${esc(m.where)} · ${esc(m.at)}</span>${m.note ? `<br><span class="sm">${esc(m.note)}</span>` : ''}</span>${ico('chevr', 18)}</button>`;
}

/* ---------- lift: spine to book page ---------- */
function flyEl(b, W, H, D) {
  const f = document.createElement('div'); f.className = 'fly';
  f.style.cssText = `width:${W}px;height:${H}px;--w:${W}px;--d:${D}px`;
  f.innerHTML = `<div class="f front">${cover(b)}</div><div class="f sp" style="background:linear-gradient(90deg,${b.c[0]},${b.c[1]},${b.c[0]})"></div><div class="f pg"></div>`;
  app().appendChild(f); return f;
}
const pose = (x, y, ry, s, extra = '') => `translate(${x}px,${y}px) ${extra} rotateY(${ry}deg) scale(${s})`;
function openBook(id, from) {
  const b = byId(id);
  if (!from || !from.classList.contains('spine') || !animOn('lift')) return go('book-' + id);
  const pr = app().getBoundingClientRect(), sr = from.getBoundingClientRect();
  const W = phone() ? 150 : 300, H = W * 1.5, D = Math.max(14, Math.min(46, b.pages / 14)) * (W / 300);
  const cx = sr.left - pr.left + sr.width / 2 - W / 2, cy = sr.top - pr.top + sr.height / 2 - H / 2, s0 = sr.height / H;
  const f = flyEl(b, W, H, D); from.classList.add('lift');
  const k = turnSpeed() / .34;
  const a1 = f.animate([{transform: pose(cx, cy, 90, s0)}, {transform: pose(cx, cy - 46, 55, s0 * 1.15, 'translateZ(60px)')}], {duration: 260 * k, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards'});
  let started = false;
  const fin = () => { if (!f.isConnected) return; f.remove(); const t = $('.bk .cvbox .cv'); if (t) t.style.visibility = ''; };
  setTimeout(() => { a1.onfinish && a1.onfinish(); setTimeout(fin, 560 * k + 400); }, 260 * k + 300);
  a1.onfinish = () => {
    if (started) return; started = true;
    go('book-' + id);
    requestAnimationFrame(() => {
      const t = $('.bk .cvbox .cv'); if (!t) { f.remove(); return; }
      const tr = t.getBoundingClientRect(); t.style.visibility = 'hidden';
      const tx = tr.left - pr.left + tr.width / 2 - W / 2, ty = tr.top - pr.top + tr.height / 2 - H / 2, ts = tr.width / W;
      const a2 = f.animate([{transform: pose(cx, cy - 46, 55, s0 * 1.15, 'translateZ(60px)')}, {transform: pose((cx + tx) / 2, (cy + ty) / 2 - 40, 18, (s0 + ts) / 1.6, 'translateZ(120px)'), offset: .55}, {transform: pose(tx, ty, 0, ts)}], {duration: 560 * k, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards'});
      a2.onfinish = () => { t.style.visibility = ''; f.remove(); };
    });
  };
}

/* ---------- open: cover to full-size open book to reader ---------- */
function openRead(id, from, opts = {}) {
  const b = byId(id);
  if (!animOn('open') || !from) return openReader(b, opts);
  const pr = app().getBoundingClientRect(), sr = from.getBoundingClientRect();
  const aw = pr.width, ah = pr.height, ph = aw <= 760;
  let H = ah * .84, W = H * .66; if (!ph && W * 2 > aw * .94) { W = aw * .47; H = W / .66; } if (ph) { W = Math.min(aw * .78, W); H = W / .66; }
  const op = document.createElement('div'); op.className = 'opener';
  const first = CH.slice(0, 3).map(p => Array.isArray(p) ? `<h3 style="margin:0 0 10px;font-size:${W / 16}px">${esc(p[1])}</h3>` : `<p style="margin:0 0 8px;font-size:${W / 28}px;text-align:justify;line-height:1.55">${esc(p)}</p>`).join('');
  op.innerHTML = `<div class="ob" style="width:${W}px;height:${H}px"><div class="pages" style="align-content:start;text-align:left;padding:9% 10%">${first}</div><span class="edge"></span><div class="hinge" style="--endp:${b.c[0]}"><div class="f">${cover(b)}</div><div class="f endp"></div></div></div>`;
  app().appendChild(op);
  const ob = op.querySelector('.ob'), hinge = op.querySelector('.hinge');
  const k = turnSpeed() / .34;
  const x0 = sr.left - pr.left + sr.width / 2 - W / 2, y0 = sr.top - pr.top + sr.height / 2 - H / 2, s0 = sr.width / W;
  const xc = aw / 2 - W / 2, yc = ah / 2 - H / 2;
  const xo = ph ? xc + W * .02 : xc + W / 2, so = ph ? Math.max(aw / W, ah / H) * 1.02 : 1.04;
  requestAnimationFrame(() => op.classList.add('dim'));
  const a1 = ob.animate([{transform: `translate(${x0}px,${y0}px) scale(${s0})`}, {transform: `translate(${xc}px,${yc}px) rotateY(-14deg) rotateX(4deg) scale(1)`, offset: .75}, {transform: `translate(${xc}px,${yc}px) rotateY(-6deg) scale(1)`}], {duration: 520 * k, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards'});
  let phase = 0;
  const step2 = () => {
    if (phase) return; phase = 1;
    hinge.animate([{transform: 'rotateY(0)'}, {transform: 'rotateY(-180deg)'}], {duration: 760 * k, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards'});
    const a2 = ob.animate([{transform: `translate(${xc}px,${yc}px) rotateY(-6deg) scale(1)`}, {transform: `translate(${xo}px,${yc}px) rotateY(0) scale(1)`, offset: .7}, {transform: `translate(${xo}px,${yc}px) scale(${so})`}], {duration: 980 * k, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards'});
    a2.onfinish = done; setTimeout(done, 980 * k + 400);
  };
  const done = () => { if (phase === 2) return; phase = 2; openReader(b, opts); R.el.animate([{opacity: 0}, {opacity: 1}], {duration: 220, easing: 'ease-out'}); setTimeout(() => op.remove(), 230); };
  a1.onfinish = step2; setTimeout(step2, 520 * k + 300);
}

/* ---------- edit details ---------- */
function editSheet(id) {
  const b = byId(id);
  const ov = sheet('Edit details', `<div style="display:flex;gap:14px;align-items:flex-end;margin:10px 0 6px"><div style="width:90px">${cover(b)}</div><div style="display:grid;gap:6px"><label class="btn sm">${ico('edit', 16)}Choose image<input type="file" accept="image/*" hidden data-coverpick></label><button class="btn sm ghost" data-act="covers" data-id="${b.id}">Find covers online</button></div></div>
    <div style="display:grid;gap:12px;margin-top:12px">
    <label class="fld"><span>Title</span><input type="text" id="e-t" value="${esc(b.t)}"></label>
    <label class="fld"><span>Author</span><input type="text" id="e-a" value="${esc(b.a)}"></label>
    <div style="display:grid;grid-template-columns:1fr 90px;gap:10px"><label class="fld"><span>Series</span><input type="text" id="e-s" value="${esc(b.series ? b.series[0] : '')}" placeholder="Not in a series"></label><label class="fld"><span>Number</span><input type="number" id="e-n" value="${b.series ? b.series[1] : ''}"></label></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="fld"><span>Publisher</span><input type="text" value="${esc(b.pub)}"></label><label class="fld"><span>Year</span><input type="number" value="${b.year}"></label></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="fld"><span>ISBN</span><input type="text" value="${b.isbn}"></label><label class="fld"><span>Language</span><input type="text" value="${b.lang}"></label></div>
    <label class="fld"><span>Category</span>${catSelect('id="e-g"', b.genre)}</label>
    <label class="fld"><span>Tags, separated by commas</span><input type="text" id="e-tags" value="${esc(b.tags.join(', '))}"></label>
    <label class="fld"><span>Blurb</span><textarea id="e-bl" rows="6">${esc(b.blurb)}</textarea></label>
    <div class="row" style="border:0">${ico('globe')}<span class="grow">Fill in blanks from Open Library<small>You'll see every change first. Anything you wrote stays unless you tick it.</small></span><button class="btn sm" data-act="fetchmeta" data-id="${b.id}">Look up</button></div></div>`,
    {foot: `<button class="btn ghost" data-sclose3>Cancel</button><button class="btn pri" data-savemeta="${b.id}">Save</button>`});
  ov.querySelector('[data-sclose3]').onclick = () => closeOv(ov);
}
function fetchMeta(id) {
  const b = byId(id);
  sheet('Found on Open Library', `<p class="muted sm">ISBN ${b.isbn}. Tick what to replace. Fields you edited yourself start unticked.</p>
    ${[['Blurb', b.blurb.slice(0, 70) + '…', 'A cartographer\'s apprentice inherits a lantern that reveals roads not yet built…', b.src === 'Written by you'], ['Cover', 'Current cover', 'Higher resolution cover (1600 × 2400)', false], ['Subjects', b.tags.join(', '), 'Maps, Harbors, Coming of age', false], ['Published', String(b.year), b.year + ' (first edition)', false]].map(([f, a, c, mine]) => `<label class="row" style="align-items:flex-start"><input type="checkbox" ${mine ? '' : 'checked'} style="margin-top:4px;width:18px;height:18px"><span class="grow"><b>${f}</b>${mine ? ' <span class="pill warn">You wrote this</span>' : ''}<small>Now: ${esc(a)}</small><small>New: ${esc(c)}</small></span></label>`).join('')}`,
    {center: true, foot: `<button class="btn ghost" data-sclose4>Keep everything</button><button class="btn pri" data-act="applymeta">Replace ticked</button>`}).querySelector('[data-sclose4]').onclick = () => closeOv();
}

/* ---------- sharing ---------- */
function qrSvg(seed) {
  let s = '';
  for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) {
    const fin = (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17);
    const fx = x > 17 ? x - 18 : x, fy = y > 17 ? y - 18 : y;
    const on = fin ? (fx === 0 || fy === 0 || fx === 6 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5)) : hash(x * 31 + y * 7 + seed) > .52;
    if (on) s += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return `<svg class="qr" viewBox="0 0 25 25" fill="#000" role="img" aria-label="Share code">${s}</svg>`;
}
/* round 9b: one Share sheet. Pick the format, then what goes with it: each format offers only what it
   can really hold. The FluidLibrary format carries everything, so it opens for a friend exactly as
   it looks for you. */
const SHARE_FMTS = {
  FLB: ['FluidLibrary book', 'For people using FluidLibrary: opens exactly the way it looks for you, with everything you pick below', 'flbook'],
  EPUB: ['EPUB', 'The standard ebook format: opens in almost every reading app', 'epub'],
  PDF: ['PDF', 'Fixed pages that look the same everywhere: good for printing', 'pdf'],
  TXT: ['Plain text', 'Just the words, for any device or editor', 'txt'],
  HTML: ['Web page', 'One file that opens in any browser', 'html'],
  CBZ: ['CBZ comic', 'The pages as pictures, for comic readers', 'cbz'],
};
// what each format can carry, and how
const SHARE_EXTRAS = {
  file:   ['The book file', 'The book itself'],
  meta:   ['Details and cover', 'Title, author, series, blurb and cover, with your edits'],
  rate:   ['Your rating, tags and shelves', ''],
  hl:     ['Highlights and notes', ''],
  ink:    ['Drawings', 'What you drew on the pages'],
  bm:     ['Bookmarks', 'Your saved places in the book'],
  design: ['Your bookmark design', ''],
  look:   ['How it looks', 'Font, size, page color and layout you set for this book'],
  pos:    ['Where you are', 'Your place in the book'],
};
function shareCan(b, f) {
  const orig = f === b.fmt, pdfBook = b.fmt === 'PDF';
  if (f === 'FLB') return {file: 'The original ' + b.fmt + ' file (' + b.size + ')', meta: 'Including your edits', rate: '', hl: S.hl.filter(h => h.book === b.id).length + ' highlights and notes', ink: 'On the pages, as you drew them', bm: '', design: design(S.defDesign).name, look: '', pos: 'Off by default'};
  if (f === 'PDF') return {meta: orig ? 'Your edited title and author in the file’s details' : 'A cover page and the details', hl: orig ? 'As real PDF highlights and comments, so any PDF app shows them' : 'Marked in the text, notes as comments', ink: orig || pdfBook ? 'As PDF drawings on the pages' : null, bm: 'As the PDF’s bookmarks list'};
  if (f === 'EPUB') return {meta: orig ? 'Your edits to the details and cover' : 'Details and cover', hl: 'Marked in the text, with your notes in a chapter at the end', bm: 'As a list of your saved places at the end'};
  if (f === 'HTML') return {meta: 'A cover and the details at the top', hl: 'Marked in the text, with your notes at the end', bm: 'As links to your saved places'};
  if (f === 'TXT') return {meta: 'The title and author at the top', hl: 'Your highlights and notes at the end'};
  if (f === 'CBZ') return {meta: orig ? 'Your edits, in the comic’s info file' : 'Details'};
  return {};
}
const SHARE_ON = {file: true, meta: true, rate: true, hl: true, ink: true, bm: true, design: true, look: true, pos: false};
function shareFormats(b) {
  const conv = b.fmt === 'CBZ' ? ['PDF'] : ['EPUB', 'PDF', 'TXT', 'HTML'];
  return ['FLB', b.fmt, ...conv.filter(f => f !== b.fmt)];
}
function shareBody(b) {
  const fs = shareFormats(b), cur = S.shareFmt && fs.includes(S.shareFmt) ? S.shareFmt : 'FLB', can = shareCan(b, cur), x = S.shareX || (S.shareX = Object.assign({}, SHARE_ON));
  const desc = f => f === b.fmt ? 'The original file' + (b.drm ? ' (with its DRM)' : '') + '. Best for other reading apps' : f === 'FLB' ? SHARE_FMTS.FLB[1] : SHARE_FMTS[f][1] + ' · made when you share';
  const size = f => f === b.fmt ? b.size : f === 'FLB' ? b.size.replace(/[\d.]+/, n => (+n + .3).toFixed(1)) : f === 'TXT' ? '≈ 0.4 MB' : f === 'HTML' ? '≈ 0.6 MB' : '≈ ' + (b.fmt === 'CBZ' ? '24' : '1.2') + ' MB';
  const keys = Object.keys(SHARE_EXTRAS).filter(k => can[k] !== undefined && can[k] !== null);
  const added = keys.filter(k => x[k]).length;
  return `<div class="group sfmt"><h3>Format</h3>
    ${fs.map(f => `<label class="row sfrow ${f === cur ? 'on' : ''}"><input type="radio" name="sfmt" value="${f}" ${f === cur ? 'checked' : ''} data-sfmt="${f}"><span class="grow"><b>${SHARE_FMTS[f][0]}${f === 'FLB' ? ' <span class="pill acc">For FluidLibrary</span>' : ''}${f === b.fmt ? ' <span class="pill ok">Recommended</span> <span class="pill">Original</span>' : ''}</b><small>${desc(f)}</small></span><span class="muted xs">${size(f)}</span></label>`).join('')}</div>
    <div class="group"><h3>What goes with it</h3>
      ${keys.length ? keys.map(k => sw('sx.' + k, !!x[k], SHARE_EXTRAS[k][0], can[k] || SHARE_EXTRAS[k][1])).join('') : '<p class="muted sm">This format holds only the words.</p>'}
      ${cur === b.fmt && !added ? '<p class="muted xs">Nothing added: the file goes exactly as you added it.</p>' : cur === b.fmt ? '<p class="muted xs">Added to a copy. Your own file isn’t changed.</p>' : ''}
      ${cur !== 'FLB' ? `<p class="muted xs">${cur === 'PDF' ? (can.ink ? 'Drawings, highlights and comments' : 'Highlights and comments') + ' are standard PDF annotations: Adobe, Preview, Edge, Chrome and phone PDF apps all show them.' + (can.ink ? '' : ' Drawings only go with a PDF that was a PDF to begin with, since the pages here are new.') : cur === 'EPUB' ? 'EPUB has no standard for drawings or highlight colors, so highlights are marked in the text and your notes are a chapter at the end.' : 'Drawings can’t go in this format.'}</p>` : ''}</div>
    <div class="group"><h3>Send</h3><div class="sfbtns"><button class="btn" data-sfsave>${ico('dl', 16)}Save to…</button><button class="btn pri" data-sfshare>${ico('share', 16)}Share…</button></div>
      <p class="muted xs">Share opens your device's share menu (messages, mail, Drive, Bluetooth…). Save puts the file in a folder you pick.${cur === 'FLB' ? ' Your friend opens it in FluidLibrary and it lands in their library with everything you picked.' : ''}</p>
      ${cur === 'FLB' ? `<h4 class="vlang" style="margin-top:14px">Or send it straight to a friend</h4>${friends.map(f => `<div class="devrow"><span class="ic">${ico('user')}</span><span class="grow" style="flex:1"><b>${esc(f.n)}</b><br><span class="muted sm">${esc(f.d)}</span></span><button class="btn sm" data-sendto="${esc(f.n)}">Send</button></div>`).join('')}
      <div style="display:flex;gap:16px;align-items:center;padding:10px 0;flex-wrap:wrap">${qrSvg(b.id)}<div style="flex:1 1 180px" class="sm"><b>Or a one-time code</b><p class="muted">Scan in FluidLibrary on any device. Encrypted end to end; it expires in 24 hours and works once.</p><button class="btn sm" data-act="copylink">Copy link</button></div></div>` : ''}</div>`;
}
function shareSheet(id) {
  const b = byId(id);
  const ov = sheet('Share “' + b.t + '”', `<div style="display:flex;gap:14px;align-items:center;margin:8px 0 4px"><div style="width:56px">${cover(b)}</div><div><b>${esc(b.t)}</b><div class="muted sm">${b.fmt} · ${b.size} · ${b.drm ? 'DRM protected' : 'DRM-free'}</div></div></div>
    ${b.drm ? `<div class="banner warn" style="margin-top:10px">${ico('lock')}<div class="grow sm">This book has DRM. It can only be shared as it is, with its DRM still on, so your friend needs an app and account that can open it.</div></div>` : ''}
    <div id="sbody">${shareBody(b)}</div><p class="sm"><a href="#" data-act="howshare">How sharing works</a></p>`);
  const redraw = () => { $('#sbody', ov).innerHTML = shareBody(b); };
  ov.addEventListener('change', e => { const t = e.target; if (t.dataset.sfmt) { S.shareFmt = t.dataset.sfmt; redraw(); } if (t.dataset.sw && t.dataset.sw.startsWith('sx.')) { e.stopPropagation(); S.shareX[t.dataset.sw.slice(3)] = t.checked; redraw(); } }, true);
  ov.addEventListener('click', e => { const x = e.target.closest('[data-sfsave],[data-sfshare]'); if (!x) return; e.stopPropagation(); const f = $('.sfmt input:checked', ov).value, name = b.t + '.' + SHARE_FMTS[f][2];
    toast(x.dataset.sfsave != null ? 'Saved ' + name : 'Opened the share menu with ' + name); });
  return ov;
}
function howShare() {
  sheet('How sharing works', `<div class="flowpic"><div><b>1</b>Pick a book and what to include</div><div><b>2</b>Send to a linked friend or share a code</div><div><b>3</b>It's encrypted on your device</div><div><b>4</b>They tap Add, and it lands with your notes</div></div>
    <div class="steps">
      <div><span><b>Choose what goes with it.</b> The file, its details and blurb, your rating and tags, highlights and notes, drawings, and your bookmark design. Each one has its own switch.</span></div>
      <div><span><b>Send it the way you like.</b> To friends you've linked (on the same network, over Tailscale, or through your own FluidLibrary server), as a QR code, or as a one-time link. There's no FluidLibrary cloud in the middle.</span></div>
      <div><span><b>Any book can go in full.</b> DRM books are sent as they are, with the DRM still on, and only if you turn on the book file. Your notes and bookmarks attach to your friend's own copy, matched by ISBN or title.</span></div>
      <div><span><b>Private by design.</b> Everything is encrypted end to end, the link works once and expires in 24 hours, and you can see and revoke what you've shared in Settings › Sharing.</span></div>
      <div><span><b>Their copy is theirs.</b> Your friend's highlights stay separate from yours. Shared notes show with your name, and they can hide them.</span></div></div>`, {center: true});
}
/* ---------- reader ---------- */
const R = {el: null};
const RTHEMES = [['paper','#fbf8f1','#29251f','Paper'],['white','#fff','#111','White'],['sepia','#f3e7cf','#47361f','Sepia'],['gray','#d9d9d6','#222','Gray'],['dark','#1a1a1c','#dcd7cd','Dark'],['black','#000','#c9c4ba','Black'],['eink','#fff','#000','E-ink'],['app','var(--bg)','var(--ink)','Match app theme'],['custom','var(--cpg)','var(--cpk)','Custom colors']];
const FONTS = [['Literata','Literata'],['Georgia','Georgia'],['Libre Baskerville','Baskerville'],['Atkinson Hyperlegible','Atkinson (dyslexia-friendly)'],['Inter','Inter (sans)'],['Oswald','Condensed']];
// Books without a text layer (scanned PDFs) open as their original pages. Features that need text are
// switched off with a reason, until the text is recognized on the device. Any PDF can switch views.
books.forEach(b => { if (b.id === 16) b.scan = true; });
const hasText = b => !b.scan || !!S.ocr[b.id];
const origAble = b => b.fmt === 'PDF' || !!b.scan;
const isOrig = () => !!R.b && R.b.fmt !== 'CBZ' && R.view === 'orig';
function origPages() {
  // Scanned books made in the app (and books you added scanned pages to) keep their own list of pages.
  if (R.b && R.b.pagesList) return R.b.pagesList;
  // A printed book: a page holds about 300 words, and every chapter starts on a fresh page.
  const out = []; let cur = [], n = 0;
  CH.forEach(p => {
    if (Array.isArray(p)) { if (cur.length) out.push(cur); cur = [p]; n = 90; return; }
    const w = p.split(/\s+/).length; if (cur.length && n + w > 215) { out.push(cur); cur = []; n = 0; } cur.push(p); n += w;
  });
  if (cur.length) out.push(cur); return out;
}
function origHTML() {
  const pages = origPages(), n = pages.length, i = R.opage = Math.min(R.opage || 0, n - 1), scan = !hasText(R.b);
  return `${scan ? `<div class="obanner">${ico('eye', 18)}<span class="grow"><b>Scanned pages, no text yet</b><small>Listening, search, highlights, the dictionary and text settings need text. Page turns, zoom, the pen and bookmarks all work.</small></span><button class="btn sm pri" data-act="ocr">Recognize text</button></div>` : ''}
    <div class="obody ${R.ofit === 'width' ? 'fitw' : ''} ${scan ? 'hasban' : ''}" style="--oz:${R.ozoom || 1}"><div class="opage ${R.b.scan && !pages[i].img ? 'scan' : ''} ${pages[i].img ? 'oimgp' : ''} ${S.r.oinv ? 'inv' : ''}" role="img" aria-label="Page ${i + 1} of ${n}${scan ? ', a scanned image without text' : ''}">${pages[i].img ? `<img class="oimg" src="${pages[i].img}" alt="">` : `<div class="oin">${pages[i].map(t => Array.isArray(t) ? `<h2 class="ochap">${esc(t[1])}</h2>` : `<p>${esc(t)}</p>`).join('')}</div><span class="opn">${i + 23}</span>`}</div></div>
    ${showArrows() ? `<button class="edgebtn l" data-r="prev" aria-label="Previous page">${ico('chevl')}</button><button class="edgebtn r" data-r="next" aria-label="Next page">${ico('chevr')}</button>` : ''}${R.pen ? penHTML() : ''}`;
}
function origTurn(dir) {
  const n = origPages().length, np = (R.opage || 0) + dir;
  if (np < 0 || np >= n) { toast(dir > 0 ? 'That\'s the end of this sample' : 'This is the first page'); return; }
  const was = $('.opage', R.el), old = was && was.cloneNode(true), r = was && was.getBoundingClientRect();
  R.opage = np; buildReader();
  origAnim(dir, old, r, null);
}
// Original pages turn with the same style as text pages: curl, slide, swipe up, fade or instant.
async function origAnim(dir, old, r, ready) {
  const box = $('.obody', R.el);
  const style = !animOn() ? 'none' : S.prefs.anim.turn, dur = turnSpeed() * 1000;
  if (style === 'none' || !old || !box || !r) { await ready; return; }
  const br = box.getBoundingClientRect();
  old.style.cssText += `;position:absolute;margin:0;left:${r.left - br.left + box.scrollLeft}px;top:${r.top - br.top + box.scrollTop}px;width:${r.width}px;height:${r.height}px;z-index:2;pointer-events:none`;
  box.appendChild(old);
  await ready;
  const pg = $('.opage', R.el); if (!pg || !old.isConnected) { old.remove(); return; }
  const ease = 'cubic-bezier(.25,.8,.25,1)', done = () => old.remove();
  if (style === 'slide') {
    old.animate([{transform: 'none'}, {transform: `translateX(${-dir * (r.width + 40)}px)`}], {duration: dur, easing: ease, fill: 'forwards'}).onfinish = done;
    pg.animate([{transform: `translateX(${dir * (r.width + 40)}px)`}, {transform: 'none'}], {duration: dur, easing: ease});
  } else if (style === 'fade') {
    old.animate([{opacity: 1}, {opacity: 0}], {duration: dur * .8, easing: 'ease-out', fill: 'forwards'}).onfinish = done;
    pg.animate([{opacity: 0}, {opacity: 1}], {duration: dur * .8, easing: 'ease-out'});
  } else if (style === 'vertical') {
    old.animate([{transform: 'none', opacity: 1}, {transform: `translateY(${-dir * 60}px)`, opacity: 0}], {duration: dur * .7, easing: ease, fill: 'forwards'}).onfinish = done;
    pg.animate([{transform: `translateY(${dir * 60}px)`, opacity: 0}, {transform: 'none', opacity: 1}], {duration: dur, easing: ease});
  } else {
    // curl: going forward the old page lifts away from the spine; going back the new page swings in over it
    box.style.perspective = '2200px';
    const leaf = dir > 0 ? old : pg;
    if (dir < 0) { old.style.zIndex = 0; pg.style.zIndex = 3; }
    leaf.style.transformOrigin = 'left center'; leaf.style.backfaceVisibility = 'hidden';
    const kf = [{transform: 'rotateY(0deg)'}, {transform: 'rotateY(-88deg) skewY(-2deg)', offset: .5, filter: 'brightness(.82)'}, {transform: 'rotateY(-180deg)'}];
    const a = leaf.animate(dir > 0 ? kf : kf.slice().reverse(), {duration: dur * 1.2, easing: 'cubic-bezier(.33,.08,.2,1)', fill: dir > 0 ? 'forwards' : 'none'});
    a.onfinish = () => { done(); pg.style.zIndex = ''; leaf.style.transformOrigin = ''; leaf.style.backfaceVisibility = ''; box.style.perspective = ''; };
  }
}

function setView(v) {
  if (v === 'text' && !hasText(R.b)) { ocrSheet(); return; }
  const n = origPages().length;
  if (v === 'orig' && R.view !== 'orig') R.opage = Math.min(n - 1, Math.round((R.pages > 1 ? R.page / (R.pages - 1) : 0) * (n - 1)));
  if (v === 'text' && R.view === 'orig') { R.anchor = null; R.page = 0; }
  stopTTS(); R.view = v; S.bview[R.b.id] = v; store.set('bview', S.bview); buildReader();
  toast(v === 'orig' ? 'Showing the original pages' : 'Showing reflowed text');
}
const viewSeg = () => origAble(R.b) ? `<h4>View</h4>${seg('rview', [['text', hasText(R.b) ? 'Reflowed text' : 'Text (not yet)'], ['orig', 'Original pages']], R.view, true)}${!hasText(R.b) ? `<p class="muted xs">This book is scanned pages. <a href="#" data-act="ocr">Recognize the text</a> to read it as text.</p>` : ''}` : '';
const noText = (what) => `<div class="lockcard">${ico('lock', 20)}<span class="grow"><b>${what} needs text</b><small>This book is scanned page images. Recognize the text on this device to switch it on. Nothing is uploaded.</small></span><button class="btn sm pri" data-act="ocr">Recognize text</button></div>`;
function ocrSheet() {
  const b = R.b;
  const ov = sheet('Recognize text', `<p class="sm muted" style="margin-top:4px">FluidLibrary reads the words on each page image, right on this device. Nothing is uploaded.</p>
    <div class="row"><span class="grow">Language of the book<small>Helps with accents and hyphenation</small></span><select style="width:auto"><option>English</option><option>Spanish</option><option>French</option><option>German</option><option>Japanese</option></select></div>
    <label class="row"><span class="grow">Keep the original pages<small>Switch between text and the original any time</small></span><input type="checkbox" class="sw" checked disabled></label>
    <p class="xs muted">Text from scans can have mistakes. You can fix a word by selecting it and choosing Edit text.</p><div id="ocrp"></div>`,
    {center: true, foot: `<button class="btn ghost" data-ocrno>Not now</button><button class="btn pri" data-ocrgo>Start (about ${Math.max(1, Math.round(b.pages / 220))} min)</button>`});
  ov.querySelector('[data-ocrno]').onclick = () => closeOv(ov);
  ov.querySelector('[data-ocrgo]').onclick = e => {
    e.currentTarget.disabled = true; let k = 0; const p = $('#ocrp', ov);
    const tick = () => {
      if (!ov.isConnected) return; k = Math.min(100, k + 6);
      p.innerHTML = `<div class="ocrbar"><i style="width:${k}%"></i></div><p class="sm" style="margin:6px 0 0">${k < 100 ? `Reading page ${Math.max(1, Math.round(k / 100 * b.pages))} of ${b.pages}…` : 'Done'}</p><p class="xs muted">You can keep reading while this runs.</p>`;
      if (k < 100) return setTimeout(tick, animOn() ? 110 : 25);
      S.ocr[b.id] = true; store.set('ocr', S.ocr); closeOv(ov);
      if (R.el && R.b === b) { buildReader(); toast('Text ready. Listening, search and highlights now work.', 'Read as text', () => setView('text')); }
    };
    tick();
  };
}
function textHTML() {
  let si = 0, wi = 0, k = 0;
  const pdf = R.b && R.b.fmt === 'PDF', rf = S.prefs.reflow || {}, title = R.b ? R.b.t.toUpperCase() : '';
  // What a raw PDF extraction leaves behind when a cleanup switch is off: running heads, page numbers, page marks.
  const junk = () => { if (!pdf) return ''; const pn = 23 + Math.floor(k / 3); if (k++ % 3 !== 2) return '';
    return (rf.marks ? `<span class="pmark" aria-hidden="true">p. ${pn}</span>` : '') + (!rf.heads ? `<p class="rawpdf">${esc(title)}</p>` : '') + (!rf.pagenums ? `<p class="rawpdf">${pn}</p>` : ''); };
  return CH.map(p => {
    if (Array.isArray(p)) return `<h2 class="chstart">${esc(p[1])}</h2>`;
    const extra = junk();
    const sents = p.match(/[^.!?]+[.!?]+["”]?\s*|[^.!?]+$/g) || [p];
    return '<p>' + sents.map(s => `<span class="s" data-s="${si++}">` + s.trim().split(/\s+/).map(w => {
      const inner = S.r.bionic ? `<b>${esc(w.slice(0, Math.ceil(w.length / 2)))}</b>${esc(w.slice(Math.ceil(w.length / 2)))}` : esc(w);
      return `<span class="w" data-i="${wi++}">${inner}</span>`;
    }).join(' ') + '</span>').join(' ') + '</p>' + extra;
  }).join('');
}
// Each book reads with the defaults plus its own changes, unless "use defaults for every book" is on.
function loadBookR(b) {
  const def = S.rDef || S.r;
  if (S.prefs.forceR) { S.r = def; S.rDef = null; }
  else { S.rDef = def; S.r = Object.assign(clone(def), S.bookR[b.id] || {}); }
  R.cdir = S.r.cdir; R.cmode = S.r.cmode; R.focus = S.r.focus === 'guide' ? 'guide' : null; S.r.bionic = S.r.focus === 'bionic' || (S.r.bionic && S.r.focus === 'none');
}
function openReader(b, opts = {}) {
  closeReader(true);
  Object.assign(R, {b, page: 0, pages: 1, panel: null, ptab: 'display', tts: null, focus: null, side: false, pen: null, auto: 0, cpage: 0, cmode: 'page', cdir: 'rtl', immersive: false, anchor: null});
  loadBookR(b);
  R.view = origAble(b) ? (!hasText(b) ? 'orig' : S.bview[b.id] || 'text') : 'text'; R.opage = 0; R.ozoom = 1; R.ofit = 'page';
  if (b.prog > 0 && b.prog < 1) R.resume = true;
  const el = document.createElement('div'); el.className = 'reader'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Reading ' + b.t);
  app().appendChild(el); R.el = el;
  buildReader();
  if (R.resume) { R.anchor = 120; setTimeout(() => toast('Picked up where you left off on your phone, 2 min ago'), 300); }
  if (opts.listen) { R.ptab = 'listen'; R.panel = true; startTTS(); buildReader(); }
  else if (S.r.focus === 'rsvp' || S.r.focus === 'tele') setTimeout(() => { if (R.el && R.b === b) { R.focus = S.r.focus; S.r.focus === 'rsvp' ? rsvp() : tele(); } }, 700);
}
function closeReader(silent) {
  if (!R.el) return;
  if (S.rDef) { S.r = S.rDef; S.rDef = null; }
  stopTTS(); clearInterval(R.autoH); clearTimeout(R.rsvpH); R.el.remove(); R.el = null;
  if (!silent) { render(true); }
}
function readerClasses() {
  const t = S.prefs.eink ? 'eink' : S.r.theme;
  return `reader t-${t} rf-${S.prefs.follow || 'box'} ${S.prefs.followDim ? 'rfdim' : ''} ${R.immersive ? 'immersive' : ''} ${animOn() ? '' : 'noanim'} ${R.pen ? 'penon' : ''} ${R.pen && !penCfg.stylusOnly ? 'fingerdraw' : ''}`;
}
function buildReader() {
  const b = R.b, el = R.el, r = S.r, comic = b.fmt === 'CBZ';
  if (R.el.querySelector('#flow')) R.anchor = anchorWord();
  el.className = readerClasses();
  Object.entries({'--fs': r.fs + 'px', '--lh': r.lh, '--rf': `'${r.font}'`, '--mx': r.mx + '%', '--ta': r.align, '--ps': r.ps + 'em', '--ls': r.ls + 'em', '--ti': r.ti + 'em', '--mw': r.mw + 'px'}).forEach(([k, v]) => el.style.setProperty(k, v));
  const marked = S.bms.some(m => m.book === b.id && m.page === R.page);
  el.innerHTML = `<div class="rtop"><button class="ib" data-r="close" aria-label="Close book">${ico('chevl')}</button><button class="ib" data-r="toc" aria-label="Contents">${ico('toc')}</button>
      <div class="t"><b>${esc(b.t)}</b><small>${comic ? 'Volume 1 · ' + (R.cdir === 'rtl' ? 'right to left' : R.cdir === 'ltr' ? 'left to right' : 'vertical scroll') : 'Chapter 2 · The Moving Streets'}</small></div>
      <button class="ib" data-r="search" aria-label="Search in book">${ico('search')}</button><button class="ib" data-r="bm" aria-label="${marked ? 'Remove bookmark' : 'Bookmark this page'}" aria-pressed="${marked}" style="${marked ? 'color:var(--acc)' : ''}">${marked ? `<svg class="i" viewBox="0 0 24 24" style="fill:currentColor">${P.bm}</svg>` : ico('bm')}</button><button class="ib" data-r="more" aria-label="More">${ico('more')}</button></div>
    <div class="rbody" id="rbody">${bodyHTML()}</div>
    <div class="rbot">${R.tts ? playerHTML() : ''}<div class="scrub"><span id="rpg">${comic ? 'Page ' + (R.cpage + 1) + ' of 24' : isOrig() ? 'Page ' + ((R.opage || 0) + 1) + ' of ' + origPages().length + ' · original' : ''}</span><input type="range" id="rscrub" min="0" max="100" value="0" aria-label="Position in book"><span id="rleft"></span></div>
      <div class="qs">${[['display','Display','aa'],['mode','Read mode','layers'],['listen','Listen','head'],['sounds','Sounds','sound'],['notes','Notes','notes'],['pen','Pen','pen'],['full','Focus','expand']].map(([k, l, i]) => `<button class="qb ${(k === 'pen' && R.pen) || (R.panel && R.ptab === k) ? 'on' : ''} ${k === 'listen' && !hasText(b) ? 'dim' : ''}" data-q="${k}" aria-label="${l}">${ico(i, 20)}${l}</button>`).join('')}</div></div>
    ${R.panel ? panelHTML() : ''}`;
  if (!comic && !R.side && !isOrig()) requestAnimationFrame(() => { layoutPages(); applyHl(); });
  if (!comic && R.side) setupSide();
  setTimeout(() => { if (R.el) { bmTicks(); sndBadge(); } }, 120);
  requestAnimationFrame(() => drawInk());
  bindReader();
}
function bodyHTML() {
  const b = R.b, r = S.r;
  if (b.fmt === 'CBZ') return comicHTML();
  if (R.side) return sideHTML();
  if (isOrig()) return origHTML();
  const scroll = r.layout === 'scroll';
  return `<div class="pagearea" id="pa"><div class="flow ${scroll ? 'scroll' : ''} ${r.bionic ? 'bionic' : ''} ${R.b.fmt !== 'PDF' || (S.prefs.reflow || {}).newpage !== false ? 'chbreak' : ''}" id="flow" style="${r.bold ? 'font-weight:600' : ''}">${textHTML()}</div>${R.focus === 'guide' ? '<div class="guide" id="guide" style="top:35%"></div>' : ''}</div>
    ${showArrows() ? `<button class="edgebtn l" data-r="prev" aria-label="Previous page">${ico('chevl')}</button><button class="edgebtn r" data-r="next" aria-label="Next page">${ico('chevr')}</button>` : ''}${R.pen ? penHTML() : ''}`;
}

/* layout */
function step() { return R.W + R.gap; }
function spread() { const r = S.r; return r.layout === 'spread' || (r.layout === 'auto' && R.W > 860); }
function layoutPages() {
  const pa = $('#pa', R.el), fl = $('#flow', R.el); if (!pa || !fl) return;
  if (S.r.layout === 'scroll') {
    fl.style.columnWidth = ''; fl.style.width = ''; fl.style.transform = '';
    // In scroll mode a new chapter still starts at the top of a fresh screen, like a new page.
    const hs = fl.classList.contains('chbreak') ? $$('h2.chstart', fl).slice(1) : [];
    hs.forEach(h => h.style.marginTop = '');
    hs.forEach(h => { const H = fl.clientHeight, top = h.offsetTop, gap = H - (top % H); h.style.marginTop = `calc(${gap > H * .15 ? gap : gap + H}px + 1em)`; h.classList.add('newscreen'); });
    if (R.anchor != null) { const w = $(`.w[data-i="${R.anchor}"]`, fl); if (w) fl.scrollTop = w.offsetTop - 20; }
    const upd = () => { const p = fl.scrollTop / Math.max(1, fl.scrollHeight - fl.clientHeight); posUI(p); };
    fl.onscroll = upd; upd(); drawInk(); return;
  }
  const W = pa.clientWidth, gap = Math.max(32, W * .06); R.W = W; R.gap = gap;
  fl.style.width = W + 'px'; fl.style.columnGap = gap + 'px'; fl.style.columnWidth = (spread() ? (W - gap) / 2 : W) + 'px';
  R.pages = Math.max(1, Math.round((fl.scrollWidth + gap) / step()));
  if (R.anchor != null) { const w = $(`.w[data-i="${R.anchor}"]`, fl); if (w) R.page = Math.floor(w.offsetLeft / step()); R.anchor = null; }
  setPage(Math.min(R.page, R.pages - 1));
  drawInk();
}
function anchorWord() {
  const fl = $('#flow', R.el); if (!fl) return null;
  const ws = $$('.w', fl);
  if (S.r.layout === 'scroll') { const w = ws.find(w => w.offsetTop >= fl.scrollTop); return w ? +w.dataset.i : null; }
  if (!R.W) return null; const w = ws.find(w => Math.floor(w.offsetLeft / step()) >= R.page); return w ? +w.dataset.i : null;
}
function setPage(p) {
  const fl = $('#flow', R.el); if (!fl) return;
  R.page = p; fl.style.transition = 'none'; fl.style.transform = `translateX(${-p * step()}px)`;
  posUI(R.pages > 1 ? p / (R.pages - 1) : 0);
}
function posUI(frac) {
  const total = 14, cur = R.b.fmt === 'CBZ' ? R.cpage + 1 : S.r.layout === 'scroll' ? Math.max(1, Math.round(frac * total)) : R.page + 1;
  const n = S.r.layout === 'scroll' ? total : R.pages;
  const pg = $('#rpg', R.el), lf = $('#rleft', R.el), sc = $('#rscrub', R.el); if (!pg) return;
  if (R.b.fmt !== 'CBZ') pg.textContent = `Page ${cur} of ${n}${spread() && S.r.layout !== 'scroll' ? ' (spread)' : ''}`;
  lf.textContent = `${Math.max(1, Math.round(6 * (1 - frac)))} min left in chapter · ${Math.round(30 + frac * 14)}%`;
  sc.value = Math.round(frac * 100);
  const bmb = $('[data-r="bm"]', R.el); if (bmb) { const on = S.bms.some(m => m.book === R.b.id && m.page === R.page); bmb.style.color = on ? 'var(--acc)' : ''; bmb.innerHTML = on ? `<svg class="i" viewBox="0 0 24 24" style="fill:currentColor">${P.bm}</svg>` : ico('bm'); bmb.setAttribute('aria-pressed', on); ribbonUI(on); }
}

/* page turns */
function turn(dir) {
  if (R.b.fmt === 'CBZ') return comicTurn(dir);
  if (isOrig()) return origTurn(dir);
  if (S.r.layout === 'scroll') { const fl = $('#flow', R.el), H = fl.clientHeight, ch = dir > 0 && $$('h2.newscreen', fl).map(h => h.offsetTop - 24).find(t => t > fl.scrollTop + 8 && t <= fl.scrollTop + H); if (ch) { fl.scrollTo({top: ch, behavior: animOn() ? 'smooth' : 'auto'}); return; } fl.scrollBy({top: dir * H * .9, behavior: animOn() ? 'smooth' : 'auto'}); return; }
  const np = R.page + dir;
  if (np < 0 || np >= R.pages) { toast(dir > 0 ? 'That\'s the end of this sample chapter' : 'This is the start of the chapter'); return; }
  const style = !animOn() ? 'none' : S.prefs.anim.turn, dur = turnSpeed() * 1000;
  const pa = $('#pa', R.el), fl = $('#flow', R.el), body = $('#rbody', R.el);
  if (style === 'curl') curl(dir, np, dur * 1.25, pa, fl, body);
  else if (style === 'slide') { fl.style.transition = `transform ${dur}ms cubic-bezier(.25,.8,.25,1)`; fl.style.transform = `translateX(${-np * step()}px)`; R.page = np; posUI(R.pages > 1 ? np / (R.pages - 1) : 0); }
  else if (style === 'vertical') { setPage(np); fl.animate([{transform: `translateX(${-np * step()}px) translateY(${dir * 60}px)`, opacity: .2}, {transform: `translateX(${-np * step()}px) translateY(0)`, opacity: 1}], {duration: dur, easing: 'cubic-bezier(.2,.8,.2,1)'}); }
  else if (style === 'fade') { setPage(np); fl.animate([{opacity: 0}, {opacity: 1}], {duration: dur * .8, easing: 'ease-out'}); }
  else setPage(np);
  drawInk();
  if (S.prefs.sound && style === 'curl') R.flips = (R.flips || 0) + 1;
}
function pageClone(fl, page, offset, w) {
  const c = fl.cloneNode(true); c.removeAttribute('id'); c.style.transition = 'none'; c.style.position = 'absolute'; c.style.top = '0'; c.style.left = '0';
  c.style.transform = `translateX(${-page * step() - offset}px)`; c.style.width = R.W + 'px';
  const box = document.createElement('div'); box.style.cssText = `position:absolute;inset:0;overflow:hidden`; box.appendChild(c); return box;
}
function curl(dir, np, dur, pa, fl, body) {
  const sp = spread(), half = (R.W - R.gap) / 2, pageW = sp ? half : R.W;
  const L = pa.offsetLeft, T = pa.offsetTop, H = pa.clientHeight;
  const leaf = document.createElement('div'); leaf.className = 'leaf';
  const right = sp ? L + half + R.gap : L;
  const fwd = dir > 0;
  leaf.style.cssText = `left:${fwd ? right : (sp ? L : L)}px;top:${T}px;width:${pageW}px;height:${H}px;transform-origin:${fwd ? 'left' : (sp ? 'right' : 'left')} center`;
  const front = document.createElement('div'), back = document.createElement('div');
  [front, back].forEach(f => { f.style.cssText = 'position:absolute;inset:0;backface-visibility:hidden;background:var(--pg);overflow:hidden'; });
  back.style.transform = 'rotateY(180deg)';
  if (fwd) {
    front.appendChild(pageClone(fl, R.page, sp ? half + R.gap : 0));
    if (sp) back.appendChild(pageClone(fl, np, 0)); else back.style.background = 'linear-gradient(90deg,color-mix(in srgb,var(--pg) 88%,#000),var(--pg))';
  } else {
    if (sp) { front.appendChild(pageClone(fl, R.page, 0)); back.appendChild(pageClone(fl, np, half + R.gap)); }
    else { front.appendChild(pageClone(fl, np, 0)); }
  }
  const sh1 = document.createElement('div'); sh1.className = 'shade'; front.appendChild(sh1);
  leaf.append(front, back); body.appendChild(leaf);
  const shadow = document.createElement('div'); shadow.style.cssText = `position:absolute;left:${L}px;top:${T}px;width:${R.W}px;height:${H}px;pointer-events:none;z-index:2;background:linear-gradient(${fwd ? 90 : 270}deg,transparent 40%,rgba(0,0,0,.18))`; body.appendChild(shadow);
  const ease = 'cubic-bezier(.33,.08,.2,1)';
  if (fwd || sp) {
    setPage(np);
    const from = fwd ? 0 : 0, to = fwd ? -180 : 180;
    leaf.animate([{transform: `rotateY(${from}deg)`}, {transform: `rotateY(${to / 2}deg) skewY(${fwd ? -2.5 : 2.5}deg) scaleX(.98)`, offset: .5}, {transform: `rotateY(${to}deg)`}], {duration: dur, easing: ease});
    sh1.animate([{background: 'linear-gradient(90deg,transparent,rgba(0,0,0,0))'}, {background: `linear-gradient(${fwd ? 270 : 90}deg,rgba(0,0,0,.28),rgba(255,255,255,.08))`, offset: .5}, {background: 'linear-gradient(90deg,transparent,rgba(0,0,0,0))'}], {duration: dur, easing: ease});
  } else {
    leaf.animate([{transform: 'rotateY(-180deg)'}, {transform: 'rotateY(-90deg) skewY(2.5deg)', offset: .5}, {transform: 'rotateY(0deg)'}], {duration: dur, easing: ease});
    setTimeout(() => setPage(np), dur - 10);
  }
  shadow.animate([{opacity: 0}, {opacity: 1, offset: .45}, {opacity: 0}], {duration: dur, easing: 'ease-in-out'});
  setTimeout(() => { leaf.remove(); shadow.remove(); }, dur + 20);
}

/* highlights */
function applyHl() {
  const fl = $('#flow', R.el); if (!fl) return;
  $$('.w.hl', fl).forEach(w => { w.className = 'w'; delete w.dataset.h; });
  S.hl.filter(h => h.book === R.b.id).forEach(h => {
    for (let i = h.a; i <= h.b; i++) { const w = $(`.w[data-i="${i}"]`, fl); if (w) { w.classList.add('hl', 'hl-' + h.color); if (h.style === 'ul') w.classList.add('ul'); w.dataset.h = h.id; if (i === h.b) { w.classList.add('hle'); if (h.note) w.classList.add('hasnote'); } } }
  });
}
function selRange() {
  const sel = getSelection(); if (!sel.rangeCount || sel.isCollapsed) return null;
  const rg = sel.getRangeAt(0); const fl = $('#flow', R.el); if (!fl || !fl.contains(rg.commonAncestorContainer)) return null;
  const ws = $$('.w', fl).filter(w => rg.intersectsNode(w)); if (!ws.length) return null;
  return {a: +ws[0].dataset.i, b: +ws[ws.length - 1].dataset.i, rect: rg.getBoundingClientRect(), text: sel.toString().trim()};
}
function closeSelbar() { const s = $('.selbar', R.el); if (s) s.remove(); }
function selbar(rect, html, ctx) {
  closeSelbar(); const body = $('#rbody', R.el); const br = body.getBoundingClientRect();
  const s = document.createElement('div'); s.className = 'selbar'; s.setAttribute('role', 'toolbar'); s.innerHTML = html; body.appendChild(s); s._ctx = ctx;
  let left = rect.left - br.left + rect.width / 2 - s.offsetWidth / 2; left = Math.max(8, Math.min(br.width - s.offsetWidth - 8, left));
  let top = rect.top - br.top - s.offsetHeight - 10; if (top < 6) top = rect.bottom - br.top + 10;
  s.style.left = left + 'px'; s.style.top = top + 'px';
}
const HLC = [['y','#ffd400','Yellow'],['g','#50c878','Green'],['b','#5aa0ff','Blue'],['p','#ff6eaa','Pink']];
function selectionBar(r) {
  selbar(r.rect, `${HLC.map(([k, c, n]) => `<button class="cdot" style="background:${c}" data-hlc="${k}" aria-label="Highlight ${n}"></button>`).join('')}<button data-hlc="ul" aria-label="Underline">U̲</button><span class="sep"></span>
    <button data-sa="note">${ico('edit', 16)}Note</button><button data-sa="copy">${ico('copy', 16)}Copy</button>${r.a === r.b ? `<button data-sa="define">${ico('book', 16)}Define</button>` : ''}<button data-sa="translate">${ico('translate', 16)}Translate</button><button data-sa="quote">${ico('quote', 16)}Quote card</button><button data-sa="find">${ico('search', 16)}Search</button>`, {type: 'sel', ...r});
}
function hlBar(h, rect) {
  selbar(rect, `${h.note ? `<div class="def">“${esc(h.note)}”</div>` : ''}${HLC.map(([k, c, n]) => `<button class="cdot ${h.color === k ? 'on' : ''}" style="background:${c}" data-recolor="${k}" aria-label="Change to ${n}"></button>`).join('')}<button data-hs="style">${h.style === 'ul' ? 'Highlight' : 'Underline'}</button><span class="sep"></span>
    <button data-hs="note">${ico('edit', 16)}${h.note ? 'Edit note' : 'Add note'}</button><button data-hs="copy">${ico('copy', 16)}Copy</button><button data-hs="quote">${ico('quote', 16)}Quote card</button><button data-hs="del" style="color:#ff8f8f">${ico('trash', 16)}Remove</button>`, {type: 'hl', h});
}
function wordBar(w) {
  const raw = w.textContent.replace(/[^A-Za-z'-]/g, ''), d = dict[raw.toLowerCase()];
  const i = +w.dataset.i;
  selbar(w.getBoundingClientRect(), `<div class="def"><b style="color:#fff">${esc(raw)}</b> ${d ? `<i>${d[0]}</i> · ${esc(d[1])}<br><span style="opacity:.7">Spanish: ${esc(d[2])} · offline dictionary</span>` : '<span style="opacity:.8">Not in the pocket dictionary. Add the full offline English dictionary (38 MB) in Settings.</span>'}</div>
    ${HLC.map(([k, c, n]) => `<button class="cdot" style="background:${c}" data-hlc="${k}" aria-label="Highlight ${n}"></button>`).join('')}<span class="sep"></span><button data-sa="sentence">Select sentence</button><button data-sa="vocab">${ico('plus', 16)}Vocabulary</button><button data-sa="ask">${ico('spark', 16)}Ask the book</button>`, {type: 'sel', a: i, b: i, text: raw, word: raw, d});
}
function addHl(ctx, color, style = 'hl') {
  const h = {id: uid(), book: R.b.id, a: ctx.a, b: ctx.b, color, style, note: '', at: 'Today'};
  S.hl = S.hl.filter(x => !(x.book === h.book && x.a <= h.b && x.b >= h.a)); S.hl.push(h); save('hl');
  getSelection().removeAllRanges(); closeSelbar(); applyHl(); return h;
}
function noteSheet(h) {
  const ov = sheet(h.note ? 'Edit note' : 'Add a note', `<p class="hlq" style="border-color:${HLC.find(c => c[0] === h.color)[1]}">${esc(hlText(h))}</p><textarea id="ntx" rows="5" autofocus placeholder="What are you thinking?">${esc(h.note)}</textarea>`,
    {center: true, foot: `<button class="btn ghost" data-ncan>Cancel</button><button class="btn pri" data-nsave>Save note</button>`});
  ov.querySelector('[data-ncan]').onclick = () => closeOv(ov);
  ov.querySelector('[data-nsave]').onclick = () => { h.note = $('#ntx').value.trim(); save('hl'); closeOv(ov); applyHl(); if (R.panel && R.ptab === 'notes') refreshPanel(); toast('Note saved'); };
}

/* pen */
let penCfg = {tool: 'pen', color: '#c0392b', size: 3, stylusOnly: false, sawStylus: false};
function penHTML() {
  return `<div class="pentools" role="toolbar" aria-label="Pen tools">${seg('pentool', [['pen','Pen','pen'],['marker','Marker','hl'],['eraser','Eraser','eraser']], penCfg.tool)}
    ${['#c0392b','#1d4ed8','#15803d','#111111','#f59e0b'].map(c => `<button class="cdot ${penCfg.color === c ? 'on' : ''}" style="background:${c}" data-pc="${c}" aria-label="Color ${c}"></button>`).join('')}
    <input type="range" min="1" max="12" value="${penCfg.size}" data-psize aria-label="Size" style="width:70px">
    <button class="ib" data-pu aria-label="Undo" title="Undo">${ico('undo', 18)}</button><button class="btn sm ghost" data-pclear title="Remove the drawings on this page">Clear page</button>
    ${seg('pdraw', [['any', S.plat === 'phone' || S.plat === 'tablet' ? 'Finger draws' : 'Mouse draws'], ['stylus', 'Stylus only']], penCfg.stylusOnly ? 'stylus' : 'any')}
    <button class="btn sm pri" data-q="pen">Done</button></div>`;
}
// Drawings are saved with the book. In books each stroke is pinned to the word under it, so it stays on
// its page through page turns, scrolling, resizing and text size changes. In comics it stays on its page.
const SVGNS = 'http://www.w3.org/2000/svg', f1 = n => Math.round(n * 10) / 10;
const inkSave = () => store.set('ink', S.ink);
function inkKey() { const b = R.b; if (isOrig()) return b.id + ':o' + (R.opage || 0); return b.fmt === 'CBZ' ? (R.cdir === 'webtoon' ? b.id + ':wt' : b.id + ':c' + R.cpage) : b.id + ':t'; }
function inkHost() { if (!R.el || !R.b || R.side) return null; if (isOrig()) return $('.opage', R.el); return R.b.fmt === 'CBZ' ? $(R.cdir === 'webtoon' ? '.webtoon' : '.cpage', R.el) : $('#flow', R.el); }
const inkNorm = () => isOrig() || (R.b.fmt === 'CBZ' && R.cdir !== 'webtoon');
function inkLayer(h) {
  let s = h.querySelector(':scope > svg.inkl');
  if (!s) { s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('class', 'inkl' + (inkNorm() ? ' norm' : '')); s.setAttribute('aria-hidden', 'true'); h.appendChild(s); }
  if (inkNorm()) s.setAttribute('viewBox', `0 0 1000 ${Math.round(h.offsetHeight / h.offsetWidth * 1000)}`);
  return s;
}
// Where the pointer is, in the page's own coordinates (comic pages use 1000 units across, so drawings scale with the page).
function inkPt(e, h) { const r = h.getBoundingClientRect(); if (inkNorm()) { const k = 1000 / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; } return [e.clientX - r.left + h.scrollLeft, e.clientY - r.top + h.scrollTop]; }
function wPos(w, h, hr) { const r = w.getBoundingClientRect(); return [r.left - hr.left + h.scrollLeft, r.top - hr.top + h.scrollTop, r.width, r.height]; }
function inkOff(st, h, hr) { if (st.a == null) return [0, 0]; const w = h.querySelector(`.w[data-i="${st.a}"]`); return w ? wPos(w, h, hr) : null; }
function inkD(pts) {
  const P = p => f1(p[0]) + ' ' + f1(p[1]);
  if (pts.length === 1) return `M${P(pts[0])}l.01 0`;
  if (pts.length === 2) return `M${P(pts[0])}L${P(pts[1])}`;
  let d = 'M' + P(pts[0]);
  for (let i = 1; i < pts.length - 1; i++) d += `Q${P(pts[i])} ${P([(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2])}`;
  return d + 'L' + P(pts[pts.length - 1]);
}
const inkA = st => ({stroke: st.color, 'stroke-width': f1(st.w), 'stroke-opacity': st.tool === 'marker' ? .38 : 1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none'});
const inkAttrs = st => Object.entries(inkA(st)).map(([k, v]) => `${k}="${v}"`).join(' ');
function drawInk() {
  const h = inkHost(); if (!h) return; const L = inkLayer(h), hr = h.getBoundingClientRect();
  L.innerHTML = (S.ink[inkKey()] || []).map(st => { const o = inkOff(st, h, hr); return o ? `<path transform="translate(${f1(o[0])} ${f1(o[1])})" d="${inkD(st.pts)}" ${inkAttrs(st)}/>` : ''; }).join('');
}
const inkW = st => st.pen ? st.base * (.4 + 1.6 * st.pr.reduce((a, b) => a + b, 0) / st.pr.length) : st.base;
function inkLive(st) { Object.entries(inkA(st)).forEach(([k, v]) => st.el.setAttribute(k, v)); st.el.setAttribute('d', inkD(st.pts)); }
function inkStart(e, h) {
  const p = inkPt(e, h), L = inkLayer(h);
  if (penCfg.tool === 'eraser') { const d = {erase: true, h, del: []}; inkErase(d, p); return d; }
  const k = inkNorm() ? 1000 / h.getBoundingClientRect().width : 1;
  const st = {tool: penCfg.tool, color: penCfg.color, base: penCfg.size * (penCfg.tool === 'marker' ? 4 : 1) * k, pts: [p], pr: [e.pressure || .5], pen: e.pointerType === 'pen'};
  st.w = inkW(st); st.el = document.createElementNS(SVGNS, 'path'); L.appendChild(st.el); inkLive(st);
  return {st, h};
}
function inkMove(d, e) {
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  (evs.length ? evs : [e]).forEach(ev => {
    const p = inkPt(ev, d.h);
    if (d.erase) return inkErase(d, p);
    const l = d.st.pts[d.st.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) < (inkNorm() ? 1.2 : .6)) return;
    d.st.pts.push(p); if (d.st.pen) d.st.pr.push(ev.pressure || .5);
  });
  if (!d.erase) { d.st.w = inkW(d.st); inkLive(d.st); }
}
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
// The eraser removes whole strokes it touches, and shows a ring so you can see what it will hit.
function inkErase(d, p) {
  const list = S.ink[inkKey()] || [], hr = d.h.getBoundingClientRect(), r = penCfg.size * 2.5 * (inkNorm() ? 1000 / hr.width : 1);
  let hit = false;
  for (let i = list.length - 1; i >= 0; i--) {
    const st = list[i], o = inkOff(st, d.h, hr); if (!o) continue;
    const q = [p[0] - o[0], p[1] - o[1]], R2 = r + st.w / 2;
    if (st.pts.length === 1 ? Math.hypot(q[0] - st.pts[0][0], q[1] - st.pts[0][1]) < R2 : st.pts.some((pt, j) => j && segDist(q, st.pts[j - 1], pt) < R2)) { d.del.push([i, st]); list.splice(i, 1); hit = true; }
  }
  if (hit) drawInk();
  const L = inkLayer(d.h); let ring = L.querySelector('.ering');
  if (!ring) { ring = document.createElementNS(SVGNS, 'circle'); ring.setAttribute('class', 'ering'); L.appendChild(ring); }
  ring.setAttribute('cx', f1(p[0])); ring.setAttribute('cy', f1(p[1])); ring.setAttribute('r', f1(r));
}
function inkEnd(d) {
  const key = inkKey(); R.inkUndo = R.inkUndo || [];
  if (d.erase) { if (d.del.length) { R.inkUndo.push({key, del: d.del}); inkSave(); } drawInk(); return; }
  const st = d.st, out = {tool: st.tool, color: st.color, w: f1(st.w), pts: st.pts.map(p => [f1(p[0]), f1(p[1])])};
  if (R.b.fmt !== 'CBZ' && !isOrig()) {
    // pin the stroke to the word nearest its middle
    const h = d.h, hr = h.getBoundingClientRect(), cx = st.pts.reduce((a, p) => a + p[0], 0) / st.pts.length, cy = st.pts.reduce((a, p) => a + p[1], 0) / st.pts.length;
    let best = null, bd = Infinity;
    $$('.w', h).forEach(w => { const [x, y, ww, wh] = wPos(w, h, hr), dd = Math.hypot(Math.max(x - cx, 0, cx - x - ww), Math.max(y - cy, 0, cy - y - wh)); if (dd < bd) { bd = dd; best = [w, x, y]; } });
    if (best) { out.a = +best[0].dataset.i; out.pts = st.pts.map(p => [f1(p[0] - best[1]), f1(p[1] - best[2])]); }
  }
  (S.ink[key] = S.ink[key] || []).push(out); R.inkUndo.push({key, add: out}); inkSave(); drawInk();
}
function inkUndo() {
  const u = (R.inkUndo || []).pop(); if (!u) return toast('Nothing to undo');
  const list = S.ink[u.key] = S.ink[u.key] || [];
  if (u.add) { const i = list.indexOf(u.add); if (i >= 0) list.splice(i, 1); } else u.del.slice().reverse().forEach(([i, st]) => list.splice(i, 0, st));
  inkSave(); drawInk(); if (u.key !== inkKey()) toast('Undid a change on another page');
}
function inkClearPage() {
  const key = inkKey(), list = S.ink[key] || [], h = inkHost(); if (!h || !list.length) return toast('Nothing drawn on this page');
  const hr = h.getBoundingClientRect(), vr = $('#rbody', R.el).getBoundingClientRect(), del = [];
  for (let i = list.length - 1; i >= 0; i--) {
    const st = list[i], o = inkOff(st, h, hr); if (!o) continue;
    const x = hr.left - h.scrollLeft + o[0] + st.pts[0][0], y = hr.top - h.scrollTop + o[1] + st.pts[0][1];
    if (inkNorm() || (x >= vr.left && x <= vr.right && y >= vr.top && y <= vr.bottom)) { del.push([i, st]); list.splice(i, 1); }
  }
  if (!del.length) return toast('Nothing drawn on this page');
  (R.inkUndo = R.inkUndo || []).push({key, del}); inkSave(); drawInk(); toast('Cleared this page', 'Undo', inkUndo);
}
// Pages of this book that have drawings, for the Notes tab.
function inkPages() {
  const id = R.b.id + ':', out = [];
  Object.keys(S.ink).filter(k => k.startsWith(id) && S.ink[k].length).forEach(k => {
    const list = S.ink[k], t = k.slice(id.length);
    if (t[0] === 'c') out.push({go: t, n: list.length, l: 'Page ' + (+t.slice(1) + 1)});
    else if (t[0] === 'o') out.push({go: t, n: list.length, l: 'Page ' + (+t.slice(1) + 1) + ' (original)'});
    else if (t === 'wt') out.push({go: '', n: list.length, l: 'Vertical scroll'});
    else if (S.r.layout === 'scroll' || !R.W) out.push({go: '', n: list.length, l: 'This chapter'});
    else { const by = {}; list.forEach(st => { const w = $(`#flow .w[data-i="${st.a}"]`, R.el); const pg = w ? Math.floor(w.offsetLeft / step()) : 0; by[pg] = (by[pg] || 0) + 1; }); Object.keys(by).sort((a, b) => a - b).forEach(pg => out.push({go: 't' + pg, n: by[pg], l: 'Page ' + (+pg + 1)})); }
  });
  return out;
}

/* panel */
function panelHTML() {
  const tabs = [['display','Display'],['mode','Read mode'],['listen','Listen'],['sounds','Sounds'],['notes','Notes']];
  return `<aside class="rpanel" aria-label="Reading options"><header><h2>${tabs.find(t => t[0] === R.ptab)[1]}</h2><button class="ib" data-q="close" aria-label="Close panel">${ico('x')}</button></header>
    <div class="ptabs">${tabs.map(([k, l]) => `<button class="chip ${R.ptab === k ? 'on' : ''}" data-ptab="${k}">${l}</button>`).join('')}</div><div class="body" id="pbody">${panelBody()}</div></aside>`;
}
function refreshPanel() { const b = $('#pbody', R.el); if (b) { const st = b.scrollTop; b.innerHTML = panelBody(); b.scrollTop = st; } }
const slider = (k, l, min, max, stp, unit = '') => `<label class="sl"><span>${l}</span><input type="range" min="${min}" max="${max}" step="${stp}" value="${S.r[k]}" data-rs="${k}"><output>${S.r[k]}${unit}</output></label>`;
const optSvg = {
  single:'<rect x="9" y="3" width="18" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 8h12M12 12h12M12 16h9" stroke="currentColor" stroke-width="1.3"/>',
  spread:'<rect x="2" y="3" width="15" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="19" y="3" width="15" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 8h9M5 12h9M22 8h9M22 12h9" stroke="currentColor" stroke-width="1.3"/>',
  scroll:'<rect x="9" y="1" width="18" height="26" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 5h12M12 9h12M12 13h12M12 17h12M12 21h9" stroke="currentColor" stroke-width="1.3"/><path d="M31 9v10M29 17l2 2 2-2" stroke="currentColor" stroke-width="1.4" fill="none"/>',
  auto:'<rect x="4" y="5" width="12" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="20" y="3" width="13" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="2 2"/><path d="M16 14h4" stroke="currentColor" stroke-width="1.4"/>',
  curl:'<path d="M6 4h16v20H6z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M22 4c6 3 8 10 6 20H22" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  slide:'<rect x="2" y="4" width="14" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".5"/><rect x="18" y="4" width="14" height="20" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 14h6M12 12l2 2-2 2" stroke="currentColor" stroke-width="1.4" fill="none"/>',
  vertical:'<rect x="10" y="1" width="16" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".5"/><rect x="10" y="15" width="16" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/>',
  fade:'<rect x="9" y="3" width="18" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 2"/>',
  none:'<rect x="9" y="3" width="18" height="22" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 26L28 2" stroke="currentColor" stroke-width="1.4"/>',
};
const opt = (name, v, l, cur, icon) => `<button data-opt="${name}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}" aria-pressed="${String(cur) === String(v)}"><svg viewBox="0 0 36 28">${optSvg[icon || v] || ''}</svg>${l}</button>`;
function panelBody() {
  const r = S.r, comic = R.b.fmt === 'CBZ';
  const gbar = `<button class="gbar" data-act="rglobal">${ico('gear', 16)}<span>Settings for all books</span>${ico('chevr', 16)}</button>`;
  if (R.ptab === 'display' && isOrig()) return gbar + viewSeg() + `<h4>Fit</h4>${seg('ofit', [['page','Whole page'],['width','Fit width']], R.ofit, true)}
    <h4>Zoom</h4>${seg('ozoom', [[1,'100%'],[1.25,'125%'],[1.5,'150%'],[2,'200%']], R.ozoom, true)}
    ${sw('r.oinv', !!S.r.oinv, 'Night pages', 'Inverts the page colors for reading in the dark')}
    ${hasText(R.b) ? '<p class="muted xs">Fonts, text size and spacing apply in Reflowed text.</p>' : noText('Changing fonts and text size')}`;
  if (R.ptab === 'display') return gbar + viewSeg() + (R.b.fmt === 'PDF' && R.view !== 'orig' ? reflowHTML('book') : '') + `<h4>Page color</h4><div class="themesw">${RTHEMES.map(([k, bg, fg, n]) => `<button style="background:${bg};color:${fg}" data-rt="${k}" class="${(S.prefs.eink ? 'eink' : r.theme) === k ? 'on' : ''}" aria-label="${n}" title="${n}">Aa</button>`).join('')}</div>${r.theme === 'custom' && !S.prefs.eink ? `<div class="row" style="border:0;padding:8px 0 0"><span class="grow sm">Page and text</span><div class="colors"><input type="color" value="${S.prefs.col.page}" data-col="page" aria-label="Page color"><input type="color" value="${S.prefs.col.pageInk}" data-col="pageInk" aria-label="Text color"></div></div>` : ''}
    <h4>Font</h4><select data-rs="font" aria-label="Font">${FONTS.map(([v, l]) => `<option value="${v}" ${r.font === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <div style="display:flex;gap:6px;margin-top:8px"><button class="btn sm" data-fs="-1" aria-label="Smaller text">A−</button><button class="btn sm" data-fs="1" aria-label="Bigger text">A+</button><label class="btn sm ghost"><input type="checkbox" data-rb="bold" ${r.bold ? 'checked' : ''}>Bolder</label></div>
    <h4>Spacing</h4>${slider('fs', 'Text size', 13, 32, 1, 'px')}${slider('lh', 'Line height', 1.2, 2.2, .1)}${slider('mx', 'Margins', 1, 18, 1, '%')}${slider('ps', 'Paragraphs', 0, 2, .1, 'em')}${slider('ti', 'Indent', 0, 3, .2, 'em')}${slider('ls', 'Letter spacing', 0, .12, .01, 'em')}
    ${r.layout === 'scroll' ? slider('mw', 'Line length', 480, 1000, 20, 'px') : ''}
    <h4>Alignment</h4>${seg('ralign', [['justify','Justified'],['left','Left']], r.align, true)}
    <div class="rown">${S.prefs.forceR ? `<b>Every book uses your defaults</b><span>Per-book settings are switched off, so changes here change your defaults.</span>` : S.bookR[R.b.id] ? `<b>This book has its own settings</b><span>${esc(rSummary(S.bookR[R.b.id]))}</span>` : `<b>This book uses your defaults</b><span>Change anything here and it's kept for this book only.</span>`}<div>${!S.prefs.forceR && S.bookR[R.b.id] ? `<button class="btn sm" data-act="rdefault">Make these my defaults</button><button class="btn sm" data-act="rbookreset">Reset this book</button>` : ''}<button class="btn sm" data-act="rglobal">${ico('gear', 16)}Settings for all books</button></div></div>`;
  if (R.ptab === 'mode' && isOrig()) return gbar + viewSeg() + `<h4>Page turn</h4><div class="opt">${['curl','slide','vertical','fade','none'].map(v => opt('turn', v, {curl:'Page curl', slide:'Slide', vertical:'Swipe up', fade:'Fade', none:'Instant'}[v], S.prefs.anim.turn)).join('')}</div>${tapNavHTML()}
    ${hasText(R.b) ? '<p class="muted xs">Focus modes, auto-scroll and side by side work in Reflowed text.</p>' : noText('Focus modes and side by side')}`;
  if (R.ptab === 'mode') {
    if (comic) return gbar + `<h4>Reading direction</h4><div class="opt">${opt('cdir', 'rtl', 'Right to left (manga)', R.cdir, 'slide')}${opt('cdir', 'ltr', 'Left to right', R.cdir, 'slide')}${opt('cdir', 'webtoon', 'Vertical scroll', R.cdir, 'vertical')}</div>
      <h4>Fit</h4><div class="opt">${opt('cmode', 'page', 'Whole page', R.cmode, 'single')}${opt('cmode', 'width', 'Fit width', R.cmode, 'scroll')}${opt('cmode', 'panel', 'Panel by panel', R.cmode, 'auto')}</div>
      <h4>Page turn</h4><div class="opt">${['curl','slide','fade','none'].map(v => opt('turn', v, {curl:'Page curl', slide:'Slide', fade:'Fade', none:'Instant'}[v], S.prefs.anim.turn)).join('')}</div>
      ${tapNavHTML()}<p class="muted xs">With Panel by panel, arrows, taps and swipes move one panel at a time.</p><div class="rown">${S.prefs.forceR ? `<b>Every book uses your defaults</b><span>Per-book settings are switched off, so changes here change your defaults.</span>` : S.bookR[R.b.id] ? `<b>This book has its own settings</b><span>${esc(rSummary(S.bookR[R.b.id]))}</span>` : `<b>This book uses your defaults</b><span>Change anything here and it's kept for this book only.</span>`}<div>${!S.prefs.forceR && S.bookR[R.b.id] ? `<button class="btn sm" data-act="rdefault">Make these my defaults</button><button class="btn sm" data-act="rbookreset">Reset this book</button>` : ''}<button class="btn sm" data-act="rglobal">${ico('gear', 16)}Settings for all books</button></div></div>`;
    return gbar + `<h4>Layout</h4><div class="opt">${opt('layout', 'auto', 'Auto', r.layout)}${opt('layout', 'single', 'One page', r.layout)}${opt('layout', 'spread', 'Two pages', r.layout)}${opt('layout', 'scroll', 'Scroll', r.layout)}</div>
      <h4>Page turn</h4><div class="opt">${['curl','slide','vertical','fade','none'].map(v => opt('turn', v, {curl:'Page curl', slide:'Slide', vertical:'Swipe up', fade:'Fade', none:'Instant'}[v], S.prefs.anim.turn)).join('')}</div>
      <div style="margin-top:8px">${seg('tspeed', [['fast','Fast'],['normal','Normal'],['slow','Slow']], S.prefs.anim.speed, true)}</div>
      ${tapNavHTML()}
      <h4>Focus</h4><div class="opt">${[['none','Off','fade'],['guide','Line guide','single'],['bionic','Bionic','single'],['rsvp','One word','auto'],['tele','One sentence','vertical']].map(([v, l, i]) => opt('focus', v, l, R.focus || (r.bionic ? 'bionic' : 'none'), i)).join('')}</div>
      <h4>Auto-scroll</h4>${seg('auto', [[0,'Off'],[1,'Slow'],[2,'Medium'],[4,'Fast']], R.auto, true)}
      <h4>Side by side</h4>${R.side ? `<div class="sbcur">${cover(sideInfo(R.side).b, 'xs')}<span class="grow"><b>${esc(sideInfo(R.side).t)}</b><small>${esc(sideInfo(R.side).sub)}</small></span><button class="btn sm" data-act="pick2">Change</button><button class="btn sm ghost" data-act="sideoff">Turn off</button></div>` : `<button class="sbstart" data-act="pick2">${ico('layers', 20)}<span class="grow"><b>Read side by side</b><small>Next to a translation, another book or your notes</small></span>${ico('chevr', 16)}</button>`}
      ${sw('prefs.eink', S.prefs.eink, 'E-ink mode', 'No animations, pure black on white')}<div class="rown">${S.prefs.forceR ? `<b>Every book uses your defaults</b><span>Per-book settings are switched off, so changes here change your defaults.</span>` : S.bookR[R.b.id] ? `<b>This book has its own settings</b><span>${esc(rSummary(S.bookR[R.b.id]))}</span>` : `<b>This book uses your defaults</b><span>Change anything here and it's kept for this book only.</span>`}<div>${!S.prefs.forceR && S.bookR[R.b.id] ? `<button class="btn sm" data-act="rdefault">Make these my defaults</button><button class="btn sm" data-act="rbookreset">Reset this book</button>` : ''}<button class="btn sm" data-act="rglobal">${ico('gear', 16)}Settings for all books</button></div></div>`;
  }
  if (R.ptab === 'listen' && !hasText(R.b)) return noText('Listening');
  if (R.ptab === 'listen' && isOrig()) return `<div class="lockcard">${ico('head', 20)}<span class="grow"><b>Listening reads the text version</b><small>Switch to Reflowed text to follow along word by word.</small></span><button class="btn sm pri" data-act="totext">Switch</button></div>`;
  if (R.ptab === 'sounds') return soundsHTML();
  if (R.ptab === 'listen') {
    const t = R.tts;
    return `<div class="card" style="text-align:center;margin-top:6px"><div class="big" style="font-size:22px">${t && t.on ? 'Reading aloud' : t ? 'Paused' : 'Ready to read aloud'}</div><p class="muted sm">${t ? 'The marked sentence on the page is ' + (t.on ? 'being read now' : 'where it picks up') : 'Chapter 2 · starts at the top of this page'}</p>
      <div style="display:flex;justify-content:center;gap:8px"><button class="ib" data-tts="back" aria-label="Previous sentence">${ico('undo')}</button><button class="btn pri lg" data-tts="toggle">${ico(t && t.on ? 'pause' : 'play', 18)}${t && t.on ? 'Pause' : 'Play'}</button><button class="ib" data-tts="fwd" aria-label="Next sentence">${ico('redo')}</button></div><div class="lsleep">${ico('moon', 14)}<span>Sleep</span>${seg('sleep', [[0,'Off'],[15,'15 min'],[30,'30 min'],['ch','Chapter end']], t ? t.sleep || 0 : 0)}</div></div>
      ${listenOrganized()}
      <details class="lacc" data-acc="audiobook" ${openAcc('audiobook')}><summary><span>${ico('head', 18)}Audiobook</span><small>${R.b.audio ? 'Paired' : 'None paired'}</small></summary>${R.b.audio ? `<div class="row"><span class="grow">The Lantern Cartographer (audiobook)<small>Paired · 11 h 20 min · synced to this page</small></span><button class="btn sm" data-act="audiobook">Switch</button></div>` : `<div class="row"><span class="grow">No audiobook paired<small>Add an M4B or MP3 folder and FluidLibrary lines it up with the text</small></span><button class="btn sm ghost">Pair</button></div>`}</details>`;
  }
  const hs = S.hl.filter(h => h.book === R.b.id), bms = S.bms.filter(m => m.book === R.b.id), inks = inkPages();
  const hlNote = !hasText(R.b) ? '<p class="muted sm">Highlights need text. Use the pen to mark up the page, or recognize the text first.</p>' : isOrig() ? '<p class="muted sm">Highlight in Reflowed text. The pen works on the original pages.</p>' : '<p class="muted sm">Select text with your mouse or finger, then pick a color.</p>';
  return `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0 10px"><span class="pill">${hs.length} highlights</span><span class="pill">${hs.filter(h => h.note).length} notes</span><span class="pill">${bms.length} bookmarks</span><span class="pill">${inks.reduce((a, x) => a + x.n, 0)} drawings</span></div>
    ${hs.length ? hs.map(h => `<div class="row" style="align-items:flex-start"><span class="grow"><span class="hl-${h.color}" style="font-family:Literata,serif;font-size:14.5px;${h.style === 'ul' ? 'background:none;text-decoration:underline 2px' : ''}">${esc(hlText(h))}</span>${h.note ? `<small>✎ ${esc(h.note)}</small>` : ''}<small>${esc(h.at)}</small></span><button class="ib" data-gohl="${h.id}" aria-label="Go to highlight">${ico('chevr', 18)}</button><button class="ib" data-delhl="${h.id}" aria-label="Remove highlight">${ico('trash', 18)}</button></div>`).join('') : hlNote}
    ${inks.length ? `<h4>Drawings</h4>${inks.map(x => `<div class="row"><span style="width:18px;color:var(--acc)">${ico('pen', 18)}</span><span class="grow">${x.l}<small>${x.n} stroke${x.n > 1 ? 's' : ''}</small></span>${x.go ? `<button class="ib" data-inkgo="${x.go}" aria-label="Go to ${x.l}">${ico('chevr', 18)}</button>` : ''}</div>`).join('')}` : ''}
    ${bms.length ? `<h4>Bookmarks</h4>${bms.map(m => `<div class="row"><span style="width:16px">${bmSvg(design(m.design), 32, 96)}</span><span class="grow">${esc(m.where)}${m.note ? `<small>${esc(m.note)}</small>` : ''}</span><button class="ib" data-delbm="${m.id}" aria-label="Remove bookmark">${ico('trash', 18)}</button></div>`).join('')}` : ''}
    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="btn sm" data-act="exportmd" data-id="${R.b.id}">Export Markdown</button><button class="btn sm ghost" data-act="recap">Recap so far</button></div>`;
}

/* comics */
const SC = [['#ffd27a','#d63a2f','Orchard at dawn'],['#9fd3ff','#2f6bd6','The robot wakes'],['#f7e3c1','#7a5528','Rust on the gate'],['#c8f2c0','#2e7a2f','First blossom'],['#ffcfd8','#a3324a','Storm coming']];
const panelSvg = (s, i, p) => `<svg viewBox="0 0 100 70" preserveAspectRatio="xMidYMid slice"><rect width="100" height="70" fill="${s[0]}"/><circle cx="${24 + ((i + p) * 13) % 50}" cy="30" r="15" fill="${s[1]}" opacity=".85"/><rect x="58" y="${18 + i * 3}" width="26" height="32" rx="3" fill="#333" opacity=".65"/><circle cx="66" cy="${28 + i * 3}" r="2.5" fill="#ffd400"/><path d="M0 60 Q50 ${44 - i * 2} 100 60 V70 H0z" fill="${s[1]}" opacity=".45"/>${i === 1 ? '<path d="M8 8h34v14H20l-6 6v-6H8z" fill="#fff" stroke="#111"/><path d="M12 13h24M12 17h16" stroke="#111"/>' : ''}</svg>`;
const showArrows = () => S.r.arrows === 'always' || (S.r.arrows === 'pen' && R.pen);
// Shared "turning pages" controls for every format, in the Read mode panel.
function tapNavHTML() {
  const r = S.r;
  return `<h4>Tap to turn</h4>${seg('tap', [['sides','Tap the sides'],['next','Tap = next'],['off','Off']], r.tap, true)}
    ${r.tap !== 'off' ? `<div class="row" style="padding:8px 0;border:0"><span class="grow sm">Tap area</span>${seg('tz', [['s','Small'],['m','Medium'],['l','Large']], r.tz)}</div>` : ''}
    ${sw('r.swipe', r.swipe, 'Swipe to turn', R.b.fmt === 'CBZ' && R.cdir === 'rtl' ? 'Swipe right for the next page (manga)' : 'Swipe left for the next page')}
    <div class="row" style="padding:8px 0;border:0"><span class="grow sm">Arrow buttons</span>${seg('arrows', [['always','Always'],['pen','With pen'],['never','Never']], r.arrows)}</div>
    <p class="muted xs">${R.b.fmt === 'CBZ' ? 'Double-tap a panel to zoom in. ' : ''}Tap the middle to show or hide the controls. Keyboard arrows always work${S.plat === 'phone' || S.plat === 'tablet' ? ', and volume keys can turn pages too' : ''}.</p>`;
}
const TZ = {s: .18, m: .3, l: .42};
function flashZones() {
  const body = $('#rbody', R.el); if (!body || S.r.tap === 'off') return;
  $$('.tzones', body).forEach(x => x.remove());
  const w = TZ[S.r.tz] * 100, rtl = R.b.fmt === 'CBZ' && R.cdir === 'rtl', next = S.r.tap === 'next';
  body.insertAdjacentHTML('beforeend', `<div class="tzones" aria-hidden="true">${next ? '<i style="left:0;right:0">Next page</i>' : `<i style="left:0;width:${w}%">${rtl ? 'Next' : 'Back'}</i><i style="right:0;width:${w}%">${rtl ? 'Back' : 'Next'}</i><i class="mid" style="left:${w}%;right:${w}%">Show controls</i>`}</div>`);
  setTimeout(() => $$('.tzones', body).forEach(x => x.remove()), 1400);
}
function comicHTML() {
  const p = R.cpage;
  if (R.cdir === 'webtoon') return `<div class="webtoon">${[0, 1, 2].flatMap(pg => SC.map((s, i) => `<div class="panel" style="--pb:${s[0]}">${panelSvg(s, i, pg)}</div>`)).join('')}</div>`;
  return `<div class="cbody"><div class="cpage ${R.cdir === 'rtl' ? 'rtl' : ''} ${R.cmode === 'width' ? 'fitw' : ''}">${SC.map((s, i) => `<button class="panel ${i === 2 ? 'wide' : ''}" data-panel="${i}" style="--pb:${s[0]}" aria-label="Panel ${i + 1}: ${s[2]}"><span class="n">${i + 1}</span>${panelSvg(s, i, p)}</button>`).join('')}</div></div>
    ${showArrows() ? `<button class="edgebtn l" data-r="cl" aria-label="Page to the left">${ico('chevl')}</button><button class="edgebtn r" data-r="cr" aria-label="Page to the right">${ico('chevr')}</button>` : ''}`;
}
function comicTurn(dir) {
  if (R.cmode === 'panel') { const z = $('.zoomed', R.el); const i = z ? +z.dataset.i + dir : dir > 0 ? 0 : 4; if (z) z.remove(); if (i >= 0 && i < 5) return zoomPanel(i); R.cpage = Math.max(0, R.cpage + dir); buildReader(); return; }
  R.cpage = Math.max(0, Math.min(23, R.cpage + dir)); const c = $('.cpage', R.el);
  buildReader();
  if (animOn()) { const n = $('.cpage', R.el); n && n.animate([{transform: `translateX(${(R.cdir === 'rtl' ? -1 : 1) * dir * 40}px)`, opacity: .3}, {transform: 'none', opacity: 1}], {duration: turnSpeed() * 1000, easing: 'cubic-bezier(.2,.8,.2,1)'}); }
}
function zoomPanel(i) {
  const s = SC[i]; const z = document.createElement('div'); z.className = 'zoomed'; z.dataset.i = i;
  z.innerHTML = `<button class="panel" style="--pb:${s[0]}" aria-label="Zoom out">${panelSvg(s, i, R.cpage)}</button><p>Panel ${i + 1} of 5 · arrows or taps move panels · Esc zooms out</p>`;
  z.onclick = e => { if (R.cmode === 'panel' && e.target.closest('.zoomed') && !e.target.closest('.panel')) return; z.remove(); };
  $('#rbody', R.el).appendChild(z);
}

/* listening (simulated) */
function startTTS() {
  R.tts = R.tts || {on: false, s: firstSentence(), w: 0, sleep: 0};
  R.tts.on = true; ttsStep();
}
function stopTTS() { if (R.tts) { clearTimeout(R.tts.h); R.tts.on = false; } if (R.el) $$('.speak,.speakw,.speakp', R.el).forEach(x => x.classList.remove('speak', 'speakw', 'speakp')); }
function firstSentence() { const ss = $$('.s', R.el); if (!R.W) return 0; const i = ss.findIndex(s => Math.floor(s.offsetLeft / step()) >= R.page); return Math.max(0, i); }
// Marks the sentence and word being read (or where it will pick up when paused) and keeps it on screen.
function showTTSPos(jump) {
  const t = R.tts; if (!t || !R.el) return null;
  const ss = $$('.s', R.el); t.s = Math.max(0, Math.min(t.s, ss.length - 1)); const s = ss[t.s]; if (!s) return null;
  $$('.speak,.speakw,.speakp', R.el).forEach(x => x.classList.remove('speak', 'speakw', 'speakp'));
  s.classList.add('speak'); if (!t.on) s.classList.add('speakp');
  const ws = $$('.w', s), w = ws[t.w]; $$('.spoken', R.el).forEach(x => x.classList.remove('spoken'));
  if (w) { w.classList.add('speakw'); ws.slice(0, t.w).forEach(x => x.classList.add('spoken')); }
  followWord(w || s, jump);
  return s;
}
// Follow along: the page turns by itself when the word being read moves onto the next page. If you
// have paged away yourself, it leaves you there and offers a button back to the words being read.
function followWord(el, jump) {
  const t = R.tts, back = $('.rback', R.el);
  if (S.r.layout === 'scroll') { if (jump || S.prefs.followTurn !== false) el.scrollIntoView({block: 'center', behavior: jump || !animOn() ? 'auto' : 'smooth'}); return; }
  if (!R.W) return;
  const pg = Math.floor(el.offsetLeft / step());
  const away = !jump && t.pg != null && R.page !== t.pg && R.page !== pg;
  if (jump || (!away && S.prefs.followTurn !== false)) { if (pg !== R.page) { if (jump || Math.abs(pg - R.page) > 1) { setPage(pg); drawInk(); } else turn(pg > R.page ? 1 : -1); } t.pg = pg; if (back) back.remove(); return; }
  t.pg = pg;
  if (away && !back) { R.el.insertAdjacentHTML('beforeend', `<button class="rback" data-rback>${ico('head', 16)}Back to the words being read</button>`); }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-rback]'); if (!b || !R.tts) return; b.remove(); const s = $$('.s', R.el)[R.tts.s], w = s && $$('.w', s)[R.tts.w]; followWord(w || s, true); }, true);
function ttsStep() {
  const t = R.tts; if (!t || !t.on || !R.el) return;
  const ss = $$('.s', R.el); if (!ss[t.s]) { t.on = false; toast('End of the chapter sample'); refreshPanel(); return; }
  const s = showTTSPos(false), ws = $$('.w', s);
  t.w++; if (t.w >= ws.length) { t.w = 0; t.s++; }
  t.h = setTimeout(ttsStep, 60000 / (185 * S.prefs.ttsSpeed));
}
function playerHTML() {
  const t = R.tts;
  return `<div style="display:flex;align-items:center;gap:6px;padding:4px 0;font-size:13px;flex-wrap:wrap;justify-content:center"><button class="ib" data-tts="back" aria-label="Previous sentence">${ico('undo', 18)}</button><button class="btn sm pri" data-tts="toggle">${ico(t.on ? 'pause' : 'play', 16)}${t.on ? 'Pause' : 'Play'}</button><button class="ib" data-tts="fwd" aria-label="Next sentence">${ico('redo', 18)}</button><span class="pill">${tOpt('ttsSpeed')}×</span><span class="pill">${esc(pvName(curPV()).split(' · ')[0])}</span>${t.sleep ? `<span class="pill">${ico('moon', 12)}${t.sleep === 'ch' ? 'End of chapter' : t.sleep + ' min'}</span>` : ''}<button class="btn sm ghost" data-tts="stop">Stop</button></div>`;
}

/* focus overlays */
function rsvp() {
  const ws = words(); let i = R.anchor || 0, wpm = 320, on = true;
  const ov = document.createElement('div'); ov.className = 'rsvp';
  ov.innerHTML = `<div><div class="word" id="rw"></div><p style="color:var(--pm);margin:22px 0 8px;font-family:Inter;font-size:13px"><span id="wpm">320</span> words a minute</p><input type="range" min="150" max="900" step="25" value="320" id="wpmr" aria-label="Words per minute" style="max-width:280px"><div style="display:flex;gap:8px;justify-content:center;margin-top:12px"><button class="btn sm" id="rp">Pause</button><button class="btn sm ghost" id="rx">Back to the page</button></div></div>`;
  $('#rbody', R.el).appendChild(ov);
  const show = () => { const w = ws[i % ws.length], o = Math.max(0, Math.floor(w.length * .35)); $('#rw', ov).innerHTML = esc(w.slice(0, o)) + '<em>' + esc(w[o] || '') + '</em>' + esc(w.slice(o + 1)); i++; };
  const tick = () => { if (on) show(); R.rsvpH = setTimeout(tick, 60000 / wpm * (/[.,;!?]$/.test(ws[(i - 1) % ws.length]) ? 1.8 : 1)); }; tick();
  $('#wpmr', ov).oninput = e => { wpm = +e.target.value; $('#wpm', ov).textContent = wpm; };
  $('#rp', ov).onclick = e => { on = !on; e.target.textContent = on ? 'Pause' : 'Play'; };
  $('#rx', ov).onclick = () => { clearTimeout(R.rsvpH); ov.remove(); R.focus = null; refreshPanel(); };
}
function tele() {
  const ss = CH.filter(p => !Array.isArray(p)).join(' ').match(/[^.!?]+[.!?]+["”]?/g); let i = 0;
  const ov = document.createElement('div'); ov.className = 'tele';
  const show = () => { ov.innerHTML = `<div class="prev">${esc(ss[i - 1] || '')}</div><div>${esc(ss[i])}</div><div style="display:flex;gap:8px;font-family:Inter"><button class="btn sm" data-tl="-1">Back</button><button class="btn sm pri" data-tl="1">Next sentence</button><button class="btn sm ghost" data-tl="x">Back to the page</button></div>`; };
  show(); $('#rbody', R.el).appendChild(ov);
  ov.onclick = e => { const b = e.target.closest('[data-tl]'); if (!b) { i = Math.min(ss.length - 1, i + 1); return show(); } if (b.dataset.tl === 'x') { ov.remove(); R.focus = null; refreshPanel(); return; } i = Math.max(0, Math.min(ss.length - 1, i + +b.dataset.tl)); show(); };
}

/* toc + search */
function tocSheet() {
  if (S.bms.some(m => m.book === R.b.id)) setTimeout(() => { const h = $('#layer > .ov:last-child header h2'); if (h) h.insertAdjacentHTML('afterend', `<button class="btn sm" data-act4="bms" style="margin-left:auto;margin-right:8px">${ico('bm', 16)}Bookmarks</button>`); }, 0);
  const chs = ['Chapter One: The Bell Tower', 'Chapter Two: The Moving Streets', 'Chapter Three: The Ledger of Low Water', 'Chapter Four: Brine and Vellum', 'Chapter Five: The Low Archive', 'Chapter Six: Forty Years', 'Chapter Seven: The Turning Tide'];
  sheet('Contents', chs.map((c, i) => `<button class="row" style="width:100%;text-align:left" data-ch="${i}"><span class="grow">${c}<small>${i < 1 ? 'Read' : i === 1 ? 'You are here · 6 min left' : (i * 9 + 14) + ' min'}</small></span>${i === 1 ? '<span class="pill acc">Now</span>' : ''}</button>`).join(''));
}
function searchSheet() {
  const ov = sheet('Search in book', `<input type="search" id="bsq" placeholder="Words or a phrase" autofocus aria-label="Search in this book"><div id="bsr" style="margin-top:10px"><p class="muted sm">Try “lantern” or “tide”.</p></div>`);
  $('#bsq', ov).oninput = e => {
    const q = e.target.value.trim().toLowerCase(), ws = words(); const res = [];
    if (q.length > 1) ws.forEach((w, i) => { if (w.toLowerCase().includes(q) && res.length < 30) res.push(i); });
    $('#bsr', ov).innerHTML = q.length < 2 ? '<p class="muted sm">Type at least 2 letters.</p>' : res.length ? `<p class="muted sm">${res.length} result${res.length > 1 ? 's' : ''} in this chapter</p>` + res.map(i => `<button class="row" style="width:100%;text-align:left" data-jump="${i}"><span class="grow" style="font-family:Literata,serif">…${esc(ws.slice(Math.max(0, i - 6), i).join(' '))} <mark>${esc(ws[i])}</mark> ${esc(ws.slice(i + 1, i + 7).join(' '))}…</span></button>`).join('') : '<p class="muted">No matches.</p>';
  };
}
function jumpTo(i) {
  if (S.r.layout === 'scroll') { const w = $(`.w[data-i="${i}"]`, R.el); w && w.scrollIntoView({block: 'center'}); }
  else { const w = $(`.w[data-i="${i}"]`, R.el); if (w) setPage(Math.floor(w.offsetLeft / step())); }
  const w = $(`.w[data-i="${i}"]`, R.el); if (w) w.animate([{background: 'rgba(255,200,0,.8)'}, {background: 'transparent'}], {duration: 1400});
  drawInk();
}

/* ---------- side by side ---------- */
// Mockup text for the second pane. The Spanish and French are our own sample translations of the demo chapter.
const TRANS = {
  es: {n: 'Español', paras: [
    ['h', 'Capítulo dos: Las calles que se mueven'],
    'En Saltmere nadie se fiaba de un mapa con más de una semana. Las calles se movían con la marea, se enroscaban como cintas alrededor del puerto, y cada mañana los cartógrafos subían al campanario para medir hacia dónde se había desplazado la ciudad durante la noche.',
    'Wren Ostler llevaba seis años subiendo. Sabía qué escalones se quejaban, qué campanas estaban rajadas y cuáles de los viejos maestros del gremio fingían no ver sus pliegos de vitela extendidos en el rellano.',
    'El farol llegó un martes, envuelto en hule y cordel. No traía carta, solo una etiqueta con la letra apretada de su abuela: para los caminos que aún no existen. Wren se rio, y después lo encendió.',
    'La luz no cayó donde debía. Se derramó de lado por el muelle, sobre las piedras oscuras de salitre, y trazó una fina línea dorada por un callejón que no estaba allí a la hora del desayuno. La línea terminaba en una puerta. La puerta estaba abierta.',
    '—Se supone que eso no debería tenerlo usted —dijo una voz a su espalda. Era el maestro Corrin, guardián del registro de la ciudad, que en seis años nunca le había hablado primero.',
    'Miró el farol como un marinero mira el cielo. —Su abuela trazó un camino con él. Uno solo. Tardó cuarenta años en volver.',
    'Wren giró la llave de latón de la base y la línea dorada brilló más. Abajo subía la marea, y la ciudad empezó, muy despacio, a moverse.',
    'Hizo lo que hace todo buen cartógrafo cuando el mundo se niega a estarse quieto. Sacó la brújula, anotó la fecha y la hora en el margen y empezó a dibujar.',
  ]},
  fr: {n: 'Français', paras: [
    ['h', 'Chapitre deux : Les rues qui bougent'],
    'À Saltmere, personne ne se fiait à une carte vieille de plus d\'une semaine. Les rues bougeaient avec la marée, s\'enroulaient comme des rubans autour du port, et chaque matin les cartographes montaient au clocher pour mesurer où la ville avait dérivé pendant la nuit.',
    'Wren Ostler y montait depuis six ans. Elle savait quelles marches grinçaient, quelles cloches étaient fêlées, et lesquels des vieux maîtres de la guilde feignaient de ne pas voir ses feuilles de vélin étalées sur le palier.',
    'La lanterne arriva un mardi, enveloppée de toile cirée et de ficelle. Pas de lettre, seulement une étiquette de l\'écriture serrée de sa grand-mère : pour les routes qui n\'existent pas encore. Wren en rit, puis l\'alluma.',
    'La lumière ne tomba pas où elle aurait dû. Elle glissa de biais sur le quai, le long des pierres noires de sel, et traça un mince fil d\'or dans une ruelle qui n\'était pas là au petit-déjeuner. Le fil s\'arrêtait à une porte. La porte était ouverte.',
    '« Vous n\'êtes pas censée avoir ça », dit une voix derrière elle. C\'était maître Corrin, gardien du registre de la ville, qui en six ans ne lui avait jamais adressé la parole le premier.',
    'Il regarda la lanterne comme un marin regarde le temps. « Votre grand-mère a tracé une route avec. Une seule. Il lui a fallu quarante ans pour revenir. »',
    'Wren tourna la clé de laiton à la base, et le fil d\'or s\'illumina. En contrebas, la marée montait, et la ville se mit, tout doucement, à bouger.',
    'Elle fit ce que fait tout bon cartographe quand le monde refuse de rester immobile. Elle sortit sa boussole, nota la date et l\'heure dans la marge, et commença à dessiner.',
  ]},
};
const OTHER = [
  'The kettle had been singing for a full minute before anyone moved to take it off the stove. That was the kind of house it was: slow in the mornings, generous with time, a little careless with the gas bill.',
  'Outside, the rain had settled into the patient sort that means to stay all day. It ran in ropes off the gutters and turned the garden path into a small brown river with opinions about where it wanted to go.',
  'She took her tea to the window seat and opened the notebook she had been avoiding for a week. The first page was blank. The second page was blank. The third had one word on it, underlined twice, and she still did not know what it meant.',
  'Somewhere upstairs a door opened and closed. Footsteps crossed the landing, paused, and went back the way they came, as if whoever it was had forgotten what they were looking for halfway through looking.',
  'By the time the tea was cold she had written half a page, crossed out most of it, and drawn a small, careful map of the garden in the margin. It was not what she had meant to do. It was, she suspected, exactly what she needed.',
];
const SIDE_KINDS = {tr: 'Translation', book: 'Another book', notes: 'Your notes', same: 'Same book, another place'};
function sideInfo(s) {
  if (s.kind === 'tr') return {t: R.b.t, sub: TRANS[s.lang].n + ' translation', b: R.b};
  if (s.kind === 'book') { const b = byId(s.id); return {t: b.t, sub: b.a + ' · Chapter 1', b}; }
  if (s.kind === 'notes') return {t: 'Notes and highlights', sub: R.b.t, b: R.b};
  return {t: R.b.t, sub: 'Chapter 3 · kept open here', b: R.b};
}
const paraHTML = arr => arr.map((p, i) => Array.isArray(p) ? `<h2 data-p="${i}">${esc(p[1])}</h2>` : `<p data-p="${i}">${esc(p)}</p>`).join('');
function sidePaneBody(s) {
  if (s.kind === 'tr') return paraHTML(TRANS[s.lang].paras);
  if (s.kind === 'book') { const b = byId(s.id); return paraHTML([['h', 'Chapter One'], b.blurb].concat(OTHER)); }
  if (s.kind === 'same') { const k = CH.findIndex((p, i) => i > 0 && Array.isArray(p)); return paraHTML(CH.slice(k)); }
  const hs = S.hl.filter(h => h.book === R.b.id), bms = S.bms.filter(m => m.book === R.b.id);
  return (hs.length || bms.length) ? hs.map(h => `<div class="sbnote" style="--hc:${(HLC.find(c => c[0] === h.color) || HLC[0])[1]}"><q>${esc(hlText(h))}</q>${h.note ? `<p>${esc(h.note)}</p>` : ''}<button class="btn sm ghost" data-jump="${h.a}">Go to this spot</button></div>`).join('') + bms.map(m => `<div class="sbnote" style="--hc:var(--acc)"><b>${ico('bm', 14)} ${esc(m.where)}</b>${m.note ? `<p>${esc(m.note)}</p>` : ''}</div>`).join('')
    : `<p class="muted" style="font-family:Inter;font-size:14px">No notes in this book yet. Highlights you make while reading show up here right away.</p>`;
}
function sideHTML() {
  const s = R.side, info = sideInfo(s), split = s.split || 50, phone = phoneR();
  const pane = (side, title, sub, b, body, btns) => `<section class="sbpane ${side}"><header class="sbh">${cover(b, 'xs')}<span class="grow"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${btns}</header><div class="sbbody" data-sb="${side}">${body}</div></section>`;
  const left = pane('l', R.b.t, 'English · original', R.b, paraHTML(CH), '');
  const right = pane('r', info.t, info.sub, info.b, sidePaneBody(s), `<button class="btn sm" data-act="pick2">${ico('swap', 15)}Change</button><button class="ib sm" data-act="sideoff" aria-label="Close side by side">${ico('x', 17)}</button>`);
  return `<div class="side2 ${phone ? 'stack' : ''}" style="--split:${split}%">${s.swap ? right : left}<div class="sbdiv" role="separator" aria-label="Drag to resize the panes" tabindex="0"><span class="grip"></span><button class="sbtool ${s.link ? 'on' : ''}" data-act="sblink" title="${s.link ? 'Scrolling together' : 'Scrolling separately'}" aria-label="Link scrolling" aria-pressed="${!!s.link}">${ico(s.link ? 'link' : 'unlink', 15)}</button><button class="sbtool" data-act="sbswap" title="Swap sides" aria-label="Swap sides">${ico('swap', 15)}</button></div>${s.swap ? left : right}</div>`;
}
function phoneR() { return phone(); }
function setupSide() {
  const box = $('.side2', R.el); if (!box) return;
  const bodies = $$('.sbbody', box); let lock = false;
  bodies.forEach(el => el.addEventListener('scroll', () => {
    if (!R.side.link || lock || R.side.kind === 'notes') return;
    const other = bodies.find(x => x !== el); lock = true;
    const p = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
    other.scrollTop = p * (other.scrollHeight - other.clientHeight);
    requestAnimationFrame(() => lock = false);
  }, {passive: true}));
  const div = $('.sbdiv', box);
  div.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    div.setPointerCapture(e.pointerId); box.classList.add('dragging');
    const r = box.getBoundingClientRect(), stack = box.classList.contains('stack');
    const mv = ev => { const v = stack ? (ev.clientY - r.top) / r.height : (ev.clientX - r.left) / r.width; R.side.split = Math.round(Math.max(22, Math.min(78, v * 100))); box.style.setProperty('--split', R.side.split + '%'); };
    const up = () => { div.removeEventListener('pointermove', mv); box.classList.remove('dragging'); };
    div.addEventListener('pointermove', mv); div.addEventListener('pointerup', up, {once: true}); div.addEventListener('pointercancel', up, {once: true});
  });
  div.addEventListener('keydown', e => { const d = {ArrowLeft: -5, ArrowUp: -5, ArrowRight: 5, ArrowDown: 5}[e.key]; if (d) { R.side.split = Math.max(22, Math.min(78, (R.side.split || 50) + d)); box.style.setProperty('--split', R.side.split + '%'); e.preventDefault(); } });
}
function sidePicker() {
  const others = allBooks().filter(b => b.id !== R.b.id && b.fmt !== 'CBZ');
  const cur = R.side;
  const isOn = (k, v) => cur && cur.kind === k && (k === 'tr' ? cur.lang === v : k === 'book' ? cur.id == v : true) ? 'on' : '';
  const ov = sheet('Side by side', `<p class="sm muted" style="margin:6px 0 14px">Read “${esc(R.b.t)}” next to something else. Drag the middle bar to resize, and link the panes so they scroll together.</p>
    <h4 class="sbh4">Translation of this book</h4>
    <div class="sbopts">${Object.entries(TRANS).map(([k, t]) => `<button class="sbopt ${isOn('tr', k)}" data-side2="tr:${k}"><span class="lang">${k.toUpperCase()}</span><span><b>${t.n}</b><small>In your library · lines up paragraph by paragraph</small></span></button>`).join('')}<button class="sbopt" data-act="findtr"><span class="lang">${ico('search', 18)}</span><span><b>Find another language</b><small>Search your library and OPDS catalogs</small></span></button></div>
    <h4 class="sbh4">Something to keep open</h4>
    <div class="sbopts"><button class="sbopt ${isOn('notes')}" data-side2="notes"><span class="lang">${ico('hl', 18)}</span><span><b>Your notes and highlights</b><small>For this book, updates as you highlight</small></span></button><button class="sbopt ${isOn('same')}" data-side2="same"><span class="lang">${ico('book', 18)}</span><span><b>Another place in this book</b><small>Keep a map, glossary or earlier chapter open</small></span></button></div>
    <h4 class="sbh4">Another book</h4>
    <input type="search" placeholder="Search your library" data-sbq aria-label="Search books for the second pane" style="margin-bottom:10px">
    <div class="sbgrid">${others.map(b => `<button class="sbbook ${isOn('book', b.id)}" data-side2="book:${b.id}" data-sbt="${esc((b.t + ' ' + b.a).toLowerCase())}">${cover(b)}<b>${esc(b.t)}</b><small>${esc(b.a)}</small></button>`).join('')}</div>`);
  ov.classList.add('sbpick');
  ov.querySelector('[data-sbq]').oninput = e => { const q = e.target.value.toLowerCase(); $$('.sbbook', ov).forEach(x => x.hidden = !x.dataset.sbt.includes(q)); };
  ov.querySelector('.body').addEventListener('click', e => {
    const b = e.target.closest('[data-side2]'); if (!b) return;
    const [kind, v] = b.dataset.side2.split(':');
    R.side = Object.assign({link: true, split: 50, swap: false}, R.side || {}, {kind, lang: kind === 'tr' ? v : null, id: kind === 'book' ? +v : null});
    R.side.link = kind === 'tr';
    closeOv(ov); R.panel = false; buildReader();
    toast(kind === 'tr' ? TRANS[v].n + ' translation on the right' : kind === 'book' ? '“' + byId(v).t + '” on the right' : SIDE_KINDS[kind] + ' on the right');
  });
}
/* ---------- bookmarks ---------- */
function bmSvg(d, w = 200, h = 600) {
  const {c1, c2, preset, text, font, hole, qr} = d; let pat = '';
  if (preset === 'stripes') for (let i = 0; i < 12; i++) pat += `<rect x="0" y="${h * .1 + i * h * .066}" width="${w}" height="${h * .02}" fill="${c2}" opacity=".85"/>`;
  if (preset === 'stars') for (let i = 0; i < 46; i++) pat += `<circle cx="${hash(i) * w}" cy="${h * .12 + hash(i + 50) * h * .62}" r="${(1 + hash(i + 9) * 3) * w / 200}" fill="${c2}"/>`;
  if (preset === 'deco') for (let i = 0; i < 8; i++) pat += `<path d="M${w / 2} ${h * .14 + i * h * .085} l${w / 2 - w * .1} ${h * .06} h-${w * .8}z" fill="none" stroke="${c2}" stroke-width="${w * .015}"/>`;
  if (preset === 'waves') for (let i = 0; i < 14; i++) pat += `<path d="M0 ${h * .1 + i * h * .055} q${w / 4} -${h * .03} ${w / 2} 0 t${w / 2} 0" fill="none" stroke="${c2}" stroke-width="${w * .02}"/>`;
  if (preset === 'cover') pat = `<circle cx="${w}" cy="${h * .55}" r="${w * .9}" fill="${c2}" opacity=".45"/><circle cx="0" cy="${h * .25}" r="${w * .5}" fill="${c2}" opacity=".28"/>`;
  if (preset === 'botanic') for (let i = 0; i < 7; i++) pat += `<path d="M${w / 2} ${h * .14 + i * h * .08} c${w * .2} -${h * .03} ${w * .3} ${h * .01} ${w * .34} ${h * .04} M${w / 2} ${h * .16 + i * h * .08} c-${w * .2} -${h * .03} -${w * .3} ${h * .01} -${w * .34} ${h * .04}" fill="none" stroke="${c2}" stroke-width="${w * .014}"/><path d="M${w / 2} ${h * .1} V${h * .72}" stroke="${c2}" stroke-width="${w * .012}"/>`;
  const fsz = w * .11;
  return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="${w}" height="${h}" rx="${w * .05}" fill="${c1}"/>${pat}
    ${hole ? `<circle cx="${w / 2}" cy="${h * .055}" r="${w * .045}" fill="#fff" stroke="${c2}" stroke-width="${w * .01}"/>` : ''}
    ${text || qr ? `<rect x="${w * .08}" y="${h * (qr ? .74 : .82)}" width="${w * .84}" height="${h * (qr ? .22 : .12)}" rx="${w * .04}" fill="${c1}" opacity=".9"/>` : ''}
    ${text ? `<text x="${w / 2}" y="${h * (qr ? .79 : .9)}" text-anchor="middle" font-family="${esc(font)}, serif" font-size="${fsz}" font-weight="700" fill="${c2}">${esc(text).slice(0, 18)}</text>` : ''}
    ${qr ? `<g transform="translate(${w / 2 - w * .14},${h * .81}) scale(${w * .28 / 25})" fill="${c2}">${Array.from({length: 625}, (_, i) => { const x = i % 25, y = Math.floor(i / 25), fin = (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17); return (fin ? (x % 18 === 0 || y % 18 === 0 || x % 18 === 6 || y % 18 === 6 || (x % 18 > 1 && x % 18 < 5 && y % 18 > 1 && y % 18 < 5)) : hash(i + 7) > .55) ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : ''; }).join('')}</g>` : ''}</svg>`;
}
const PRESETS = [['stripes','Stripes'],['stars','Constellation'],['deco','Deco'],['waves','Waves'],['botanic','Botanical'],['cover','From a cover']];
views.bookmarks = tab => {
  tab = tab || 'saved';
  const head = `<div class="ltool">${seg('bmtab', [['saved','Saved bookmarks'],['designs','My designs'],['designer','Designer']], tab)}<span class="grow"></span>${tab === 'saved' ? `<select data-bmfilter aria-label="Filter by book" style="width:auto;max-width:200px"><option value="">All books</option>${[...new Set(S.bms.map(m => m.book))].map(id => `<option value="${id}" ${S.bmFilter == id ? 'selected' : ''}>${esc(byId(id).t)}</option>`).join('')}</select>` : ''}${tab === 'designs' ? `<button class="btn sm pri" data-act="newdesign">${ico('plus', 16)}New design</button>` : ''}</div>`;
  if (tab === 'saved') {
    const list = S.bms.filter(m => !S.bmFilter || m.book == S.bmFilter);
    const g = new Map(); list.forEach(m => { if (!g.has(m.book)) g.set(m.book, []); g.get(m.book).push(m); });
    return {title: 'Bookmarks', body: head + `<div class="pad">${list.length ? [...g].map(([id, ms]) => `<div class="secthead" style="margin-top:8px"><h2>${esc(byId(id).t)}</h2><span class="muted sm">${ms.length}</span></div><div class="bmlist">${ms.map(m => `<div style="display:flex;gap:6px;align-items:center">${bmItem(m)}<button class="ib" data-bmmore="${m.id}" aria-label="Bookmark options">${ico('more')}</button></div>`).join('')}</div>`).join('') : `<div class="empty">${ico('bm', 40)}<h2>No bookmarks yet</h2><p class="muted">Tap the bookmark at the top of any page. It shows up here and as a ribbon on your shelf.</p></div>`}
      <p class="muted sm" style="margin-top:20px">Each bookmark uses one of your designs, so it looks the same on the shelf, in the reader and when you print it.</p></div>`};
  }
  if (tab === 'designs') return {title: 'Bookmarks', body: head + `<div class="pad"><div class="presets" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px">${S.designs.map(d => `<div class="card" style="padding:12px;text-align:center"><div style="height:200px;display:flex;justify-content:center">${bmSvg(d, 70, 210)}</div><b style="display:block;margin-top:8px">${esc(d.name)}</b><span class="muted xs">${S.bms.filter(m => m.design === d.id).length} bookmarks${S.defDesign === d.id ? ' · default' : ''}</span>
      <div style="display:flex;gap:4px;justify-content:center;margin-top:8px;flex-wrap:wrap"><button class="btn sm" data-editdesign="${d.id}">Edit</button>${S.defDesign !== d.id ? `<button class="btn sm ghost" data-defdesign="${d.id}">Make default</button>` : '<span class="pill acc">Default</span>'}<button class="ib" data-designmore="${d.id}" aria-label="More">${ico('more', 18)}</button></div></div>`).join('')}
      <button class="card" data-act="newdesign" style="display:grid;place-items:center;gap:8px;min-height:300px;border-style:dashed">${ico('plus', 30)}<b>New design</b><span class="muted xs">Start from a preset or a book's colors</span></button></div></div>`};
  const d = S.draft || (S.draft = clone(design(S.defDesign)));
  return {title: 'Bookmarks', body: head + `<div class="pad"><div class="bmd"><div><div class="bmprev" id="bmprev">${bmSvg(d)}</div><p class="muted sm" style="text-align:center">${{'2x6':'2 × 6 in (5 × 15 cm)','15x6':'1.5 × 6 in (4 × 15 cm)','2x7':'2 × 7 in (5 × 18 cm)'}[d.size]}</p></div>
    <div><label class="fld"><span>Name</span><input type="text" value="${esc(d.name)}" data-bm="name"></label>
    <h3 style="margin-top:16px">Pattern</h3><div class="presets">${PRESETS.map(([k, l]) => `<button data-preset="${k}" class="${d.preset === k ? 'on' : ''}" aria-label="${l}" title="${l}">${bmSvg(Object.assign({}, d, {preset: k, text: '', qr: false}), 100, 300)}</button>`).join('')}</div>
    <div class="group"><div class="row"><span class="grow">Colors</span><div class="colors"><input type="color" value="${d.c1}" data-bm="c1" aria-label="Base color"><input type="color" value="${d.c2}" data-bm="c2" aria-label="Pattern color"><button class="btn sm ghost" data-act="fromcover">From a book</button></div></div>
    <div class="row"><span class="grow">Text</span><input type="text" value="${esc(d.text)}" data-bm="text" maxlength="18" style="max-width:200px" aria-label="Bookmark text"></div>
    <div class="row"><span class="grow">Lettering</span><select data-bm="font">${['Playfair Display','Cinzel','Bebas Neue','Literata','Libre Baskerville','Inter'].map(f => `<option ${d.font === f ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
    <div class="row"><span class="grow">Size</span>${seg('bmsize', [['2x6','2×6 in'],['15x6','1.5×6'],['2x7','2×7']], d.size)}</div>
    ${sw('draft.hole', d.hole, 'Tassel hole', 'Adds a cut guide on the print file')}${sw('draft.qr', d.qr, 'QR code to your notes', 'Scan it to open this book\'s highlights')}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="savedesign">Save design</button><button class="btn" data-act="printbm">Print or export</button><button class="btn ghost" data-act="defdraft">Save and make default</button></div></div></div></div>`};
};
function printSheet(d) {
  d = d || S.draft || design(S.defDesign);
  const ov = sheet('Print or export', `<div class="row"><span class="grow">Paper</span>${seg('paper', [['letter','US Letter'],['a4','A4']], 'letter')}</div>
    <div class="row"><span class="grow">How many</span>${seg('per', [['1','1'],['4','4 per sheet'],['8','8 per sheet']], '4')}</div>
    ${sw('x.bleed', true, '3 mm bleed and crop marks', 'For clean edges when you cut')}${sw('x.back', false, 'Print a back side', 'Book title and your favorite line')}${sw('x.cmyk', true, 'Print-safe colors (CMYK)')}
    <div class="printsheet" aria-label="Print preview">${[0, 1, 2, 3].map(() => bmSvg(d, 200, 600)).join('')}</div>
    <p class="muted sm">The app saves a 300 dpi PDF and an SVG, ready for a home printer or a print shop. This preview page can't download files, so the SVG is below to copy.</p>
    <pre id="svgsrc">${esc(bmSvg(d))}</pre>`, {center: true, foot: `<button class="btn ghost" data-copy="svgsrc">Copy SVG</button><button class="btn pri" data-act="fakeprint">Save PDF</button>`});
}

/* ---------- goals & stats ---------- */
const DAYS = ['S','M','T','W','T','F','S'];
views.stats = per => {
  per = per || 'week';
  const mins = [34, 22, 0, 41, 30, 55, 18], g = S.goal.type === 'minutes' ? S.goal.amount : 30, mx = Math.max(...mins, g) * 1.15;
  const heat = Array.from({length: 182}, (_, i) => { const v = hash(i + 3); return v > .8 ? 'l3' : v > .58 ? 'l2' : v > .38 ? 'l1' : ''; });
  return {title: 'Goals & stats', body: `<div class="ltool">${seg('per', [['week','Week'],['month','Month'],['year','Year'],['all','All time']], per)}<span class="grow"></span><button class="btn sm" data-act="goal">${ico('target', 16)}Goals</button><button class="btn sm" data-act="reminders">${ico('bell', 16)}Reminders</button></div>
  <div class="pad">
    <button class="wrapban" data-act="wrapped" style="margin-top:0">${ico('spark', 30)}<span style="flex:1"><b>2026 Reading Rewind</b><span style="opacity:.9">Your year in books, story by story.</span></span>${ico('play', 26)}</button>
    <div class="cards" style="margin-top:16px">
      <div class="card"><div class="ringw">${ring(18 / g, '18 min', 'of ' + g)}<div><b>Today</b><div class="muted sm">${esc(goalText())}</div><div class="sm" style="margin-top:4px">12 min to go</div></div></div></div>
      <div class="card"><div class="muted sm">Streak</div><div class="big">${ico('flame', 26)} 12 days</div><div class="muted sm" style="margin-top:6px">Best: 31 days · 1 streak freeze left this month</div></div>
      <div class="card"><div class="muted sm">2026 books</div><div class="big">19 / ${S.goal.yearly}</div><div class="bar" style="margin-top:10px;height:7px"><i style="width:${19 / S.goal.yearly * 100}%"></i></div><div class="muted sm" style="margin-top:6px">${S.goal.yearly - 19} to go · about one every 4 days</div></div>
      <div class="card"><div class="muted sm">This ${per === 'all' ? 'year' : per}</div><div class="big">${{week:'3 h 20 min', month:'14 h 5 min', year:'94 h', all:'212 h'}[per]}</div><div class="muted sm" style="margin-top:6px">${{week:'612 pages · 5 of 7 days on goal', month:'2,410 pages · 4 books', year:'6,204 pages · 19 books', all:'14,880 pages · 41 books'}[per]}</div></div></div>
    <div class="cards" style="margin-top:14px;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr))">
      <div class="card"><h2>Minutes per day</h2><div class="cols" role="img" aria-label="Minutes read each day this week">${mins.map((m, i) => `<div><i class="${m >= g ? 'met' : ''}" style="height:${m / mx * 100}%"></i>${['Thu','Fri','Sat','Sun','Mon','Tue','Wed'][i]}</div>`).join('')}<span class="gl" style="bottom:${g / mx * 100 * .82 + 18}px">goal ${g}</span></div></div>
      <div class="card"><h2>What you read</h2>${[['Fantasy',34],['Mystery',18],['Romance',14],['Sci-fi',12],['Cooking',8],['Manga',7]].map(([n, v]) => `<div class="hbar"><span>${n}</span><span class="tr"><i style="width:${v / 34 * 100}%"></i></span><span>${v}%</span></div>`).join('')}</div>
      <div class="card"><h2>When you read</h2><div class="cols" style="height:110px">${[2, 1, 0, 0, 0, 1, 3, 4, 2, 2, 3, 5, 4, 3, 3, 4, 5, 6, 8, 10, 14, 18, 12, 6].map((v, i) => `<div><i style="height:${v / 18 * 100}%;max-width:10px"></i>${i % 6 === 0 ? (i ? i + 'h' : '12a') : ''}</div>`).join('')}</div><p class="muted sm">Most of your reading happens between 9 and 11 PM.</p></div>
      <div class="card"><h2>Reading calendar</h2><div class="heat" role="img" aria-label="Days you read over the last six months">${heat.map(c => `<i class="${c}"></i>`).join('')}</div><p class="muted sm" style="margin-top:8px">Last 26 weeks · darker means longer</p></div>
      <div class="card"><h2>Reading spots</h2><div class="mapbox"><svg viewBox="0 0 400 220" role="img" aria-label="Map of places you read"><path d="M0 150 C80 120 120 170 200 140 S320 90 400 120 V220 H0z" fill="color-mix(in srgb,var(--acc) 14%,transparent)"/><path d="M30 40 L140 60 L220 30 L360 70" stroke="var(--line)" stroke-width="6" fill="none"/><path d="M60 0 V220 M250 0 V220" stroke="var(--line)" stroke-width="4"/>${[[120,80,'Home, window seat','58%'],[260,60,'Northside café','21%'],[200,150,'Morning train','17%']].map(([x, y, n, p]) => `<g><circle cx="${x}" cy="${y}" r="${parseInt(p) / 4 + 6}" fill="var(--acc)" opacity=".25"/><circle cx="${x}" cy="${y}" r="6" fill="var(--acc)"/><text x="${x + 12}" y="${y + 4}" font-size="12" fill="currentColor" font-weight="600">${n} · ${p}</text></g>`).join('')}</svg></div><p class="muted sm" style="margin-top:8px">Off unless you turn it on. Spots are named by you and never leave your devices.</p></div>
    </div>
    <div class="secthead"><h2>Milestones</h2></div><div class="hscroll">${[['flame','31-day streak','October'],['book','1,000 pages','in March'],['target','Goal met 5 weeks in a row','November'],['star','Finished a series','Iron Orchard'],['moon','Night owl','100 hours after 9 PM']].map(([i, t, s]) => `<div class="card" style="width:170px;text-align:center"><div style="width:48px;height:48px;margin:0 auto 8px;border-radius:50%;background:var(--accs);color:var(--acc);display:grid;place-items:center">${ico(i, 24)}</div><b class="sm">${t}</b><div class="muted xs">${s}</div></div>`).join('')}</div>
  </div>`};
};
function goalSheet() {
  const g = clone(S.goal);
  const draw = () => `<h3>Daily goal</h3>${seg('gtype', [['minutes','Minutes'],['pages','Pages'],['chapters','Chapters']], g.type === 'books' ? 'minutes' : g.type, true)}
    <label class="sl" style="grid-template-columns:auto 1fr 64px;margin-top:12px"><span>Each day</span><input type="range" min="${g.type === 'chapters' ? 1 : 5}" max="${g.type === 'pages' ? 150 : g.type === 'chapters' ? 6 : 180}" step="${g.type === 'chapters' ? 1 : 5}" value="${g.amount}" data-g="amount"><output>${g.amount} ${g.type === 'minutes' ? 'min' : g.type}</output></label>
    <h3 style="margin-top:16px">On these days</h3><div class="goal-days">${DAYS.map((d, i) => `<button data-gday="${i}" class="${g.days.includes(i) ? 'on' : ''}" aria-pressed="${g.days.includes(i)}" aria-label="${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][i]}">${d}</button>`).join('')}</div>
    <h3 style="margin-top:18px">Yearly goal</h3><label class="sl" style="grid-template-columns:auto 1fr 64px"><span>Books in 2026</span><input type="range" min="1" max="100" value="${g.yearly}" data-g="yearly"><output>${g.yearly}</output></label>
    ${sw('x.freeze', true, 'Streak freezes', 'Miss a day without losing your streak, twice a month')}${sw('x.vac', false, 'Pause goals', 'For holidays or busy weeks')}`;
  const ov = sheet('Reading goals', `<div id="gbody">${draw()}</div>`, {foot: `<button class="btn pri" data-gsave>Save goals</button>`});
  ov._g = g; ov._draw = () => { $('#gbody', ov).innerHTML = draw(); };
  ov.querySelector('[data-gsave]').onclick = () => { S.goal = g; save('goal'); closeOv(ov); render(true); toast('Goal saved: ' + goalText()); };
  return ov;
}
function remSheet() {
  const r = clone(S.rem);
  const draw = () => `${`<label class="row"><span class="grow"><b>Reading reminders</b><small>A nudge to read, on this device and your others</small></span><input type="checkbox" class="sw" data-rem="on" ${r.on ? 'checked' : ''}></label>`}
    <div style="${r.on ? '' : 'opacity:.45;pointer-events:none'}">
    <h3 style="margin-top:14px">When</h3>${seg('rmode', [['fixed','At set times'],['random','Random times'],['smart','When I usually read']], r.mode, true)}
    ${r.mode === 'fixed' ? `<div style="display:grid;gap:8px;margin-top:12px">${r.times.map((t, i) => `<div style="display:flex;gap:8px"><input type="time" value="${t}" data-rtime="${i}" aria-label="Reminder time ${i + 1}">${r.times.length > 1 ? `<button class="ib" data-rdel="${i}" aria-label="Remove time">${ico('trash', 18)}</button>` : ''}</div>`).join('')}<button class="btn sm ghost" data-radd style="justify-self:start">${ico('plus', 16)}Add a time</button></div>` : ''}
    ${r.mode === 'random' ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px"><label class="fld"><span>From</span><input type="time" value="${r.from}" data-rem="from"></label><label class="fld"><span>To</span><input type="time" value="${r.to}" data-rem="to"></label></div><label class="sl" style="grid-template-columns:auto 1fr 40px"><span>Nudges a day</span><input type="range" min="1" max="5" value="${r.count}" data-rem="count"><output>${r.count}</output></label>` : ''}
    ${r.mode === 'smart' ? `<p class="muted sm" style="margin-top:10px">FluidLibrary learns when you usually open a book (right now around 9:40 PM) and reminds you then. This stays on your devices.</p>` : ''}
    <h3 style="margin-top:16px">Days</h3><div class="goal-days">${DAYS.map((d, i) => `<button data-rday="${i}" class="${r.days.includes(i) ? 'on' : ''}" aria-pressed="${r.days.includes(i)}">${d}</button>`).join('')}</div>
    ${sw('x.ifgoal', true, 'Skip if I already hit today\'s goal')}${`<label class="row"><span class="grow">Streak at risk<small>One extra nudge at 8 PM if you haven't read today</small></span><input type="checkbox" class="sw" data-rem="streak" ${r.streak ? 'checked' : ''}></label>`}
    <div class="row"><span class="grow">Quiet hours</span><input type="time" value="${r.quietFrom}" style="width:auto" data-rem="quietFrom" aria-label="Quiet from"> to <input type="time" value="${r.quietTo}" style="width:auto" data-rem="quietTo" aria-label="Quiet until"></div>
    <h3 style="margin-top:14px">Tone</h3>${seg('rstyle', [['gentle','Gentle'],['coach','Motivating'],['book','Just the book']], r.style, true)}
    <div class="notif"><span class="ic">${ico('book', 18)}</span><div><b class="sm">FluidLibrary · now</b><div class="sm">${{gentle:'A few pages of The Lantern Cartographer before bed? You\'re 6 minutes from the end of the chapter.', coach:'12 minutes left on today\'s goal. Keep your 12-day streak going!', book:'The Lantern Cartographer · Chapter 2 · 6 min left'}[r.style]}</div><small>Tap to open right where you stopped</small></div></div>
    <p class="muted xs">Android and desktop use system notifications. The web app asks for permission the first time.</p></div>`;
  const ov = sheet('Reminders', `<div id="rbody2">${draw()}</div>`, {foot: `<button class="btn ghost" data-rtest>Send a test</button><button class="btn pri" data-rsave>Save</button>`});
  ov._r = r; ov._draw = () => { $('#rbody2', ov).innerHTML = draw(); };
  ov.querySelector('[data-rsave]').onclick = () => { S.rem = r; save('rem'); closeOv(ov); render(true); toast(r.on ? 'Reminders saved' : 'Reminders off'); };
  ov.querySelector('[data-rtest]').onclick = () => toast('Test notification sent to this device');
  return ov;
}

/* ---------- wrapped ---------- */
const WS = [
  {bg:'linear-gradient(160deg,#ff3d6e,#ff8a3d)', blobs:[['#ffd23f',220,-40,-40],['#7b2cbf',260,180,520]], html:`<div class="k in">FluidLibrary Reading Rewind</div><div class="huge in2">Your 2026 in books</div><p class="in3">Tap to keep going.</p>`},
  {bg:'linear-gradient(160deg,#1d1bd8,#5b2cd8)', blobs:[['#2ee6a6',240,200,-30],['#ff4f8b',180,-60,560]], html:`<div class="k in">You spent</div><div class="huge in2">94 hours</div><p class="in3">reading this year. That's 5,640 minutes, more than a full day every month.</p>`},
  {bg:'linear-gradient(160deg,#0d9488,#14532d)', blobs:[['#fde047',200,220,600]], html:`<div class="k in">You finished</div><div class="big in2">19 books<br>6,204 pages</div><div class="in3" style="display:flex;margin-top:10px">${[1, 4, 8, 14, 17, 18, 10].map((id, i) => `<div style="width:70px;margin-left:${i ? -26 : 0}px;transform:rotate(${(i - 3) * 5}deg)">${cover(books.find(b => b.id === id))}</div>`).join('')}</div>`},
  {bg:'linear-gradient(160deg,#f59e0b,#dc2626)', blobs:[['#fff',160,240,40]], html:`<div class="k in">Your top genre</div><div class="huge in2">Fantasy</div><div class="in3" style="display:grid;gap:8px">${[['Fantasy',34],['Mystery',18],['Romance',14],['Sci-fi',12]].map(([n, v]) => `<div style="display:flex;gap:10px;align-items:center;font-weight:700"><span style="width:80px">${n}</span><span style="flex:1;height:12px;background:rgba(255,255,255,.25);border-radius:9px"><i style="display:block;height:100%;width:${v / 34 * 100}%;background:#fff;border-radius:9px"></i></span>${v}%</div>`).join('')}</div>`},
  {bg:'linear-gradient(160deg,#1c3a5e,#0b1320)', blobs:[['#f3d27a',260,160,-60]], html:`<div class="k in">Your top author</div><div class="big in2">Ilse Varrow</div><p class="in3">You spent 31 hours in Saltmere, and read all three Saltglass Maps books in October.</p>`},
  {bg:'linear-gradient(160deg,#9333ea,#db2777)', blobs:[['#22d3ee',200,-50,560]], html:`<div class="k in">Your top books</div><div class="wlist in2">${[1, 4, 14, 17, 18].map(id => { const b = books.find(x => x.id === id); return `<div>${cover(b)}<span>${esc(b.t)}<br><small style="font-weight:500;opacity:.8;font-size:13px">${esc(b.a)}</small></span></div>`; }).join('')}</div>`},
  {bg:'linear-gradient(160deg,#f3e7cf,#e9cfa0)', fg:'#2a2016', blobs:[['#c2410c',140,260,80]], html:`<div class="k in">The line you highlighted most</div><div class="in2" style="font-family:Literata,serif;font-size:clamp(26px,8cqw,38px);line-height:1.2;font-weight:600">“Write down everything. Every turn.”</div><p class="in3">The Lantern Cartographer · highlighted on 3 devices, shared twice</p>`},
  {bg:'linear-gradient(160deg,#111827,#312e81)', blobs:[['#fde68a',90,280,120],['#a78bfa',260,-80,520]], html:`<div class="k in">Your reading personality</div><div class="big in2">The Night Owl Cartographer</div><p class="in3">68% of your reading happened after 9 PM, and you never skip the maps at the front.</p>`},
  {bg:'linear-gradient(160deg,#16a34a,#065f46)', blobs:[['#bbf7d0',220,200,560]], html:`<div class="k in">Your longest streak</div><div class="huge in2">31 days</div><p class="in3">October 3 to November 2. Your best month was October, with 4 books.</p>`},
  {bg:'linear-gradient(160deg,#ff3d6e,#1d1bd8)', blobs:[['#ffd23f',200,250,-40]], html:`<div class="k in">2026 Reading Rewind</div><div class="wcard in2"><div><small>Time reading</small><b>94 h</b></div><div><small>Books</small><b>19</b></div><div><small>Top genre</small><b>Fantasy</b></div><div><small>Top author</small><b>Ilse Varrow</b></div><div><small>Streak</small><b>31 days</b></div><div><small>You are</small><b>Night owl</b></div></div><div class="wshare in3"><button class="btn" data-act="wshare">${ico('share', 16)}Share</button><button class="btn" data-act="wsave">${ico('dl', 16)}Save image</button><button class="btn" data-wgo="0" style="background:rgba(255,255,255,.2);color:#fff">Watch again</button></div>`},
];
let W = null;
function wrapped() {
  const ov = document.createElement('div'); ov.className = 'wrapped'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '2026 Reading Rewind');
  ov.innerHTML = `<div class="wstory" tabindex="0"><div class="wbars">${WS.map(() => '<i><b></b></i>').join('')}</div><div class="wtop">${logo(22)}<span>2026 Reading Rewind</span><span class="grow"></span><button class="ib" data-w="pause" aria-label="Pause">${ico('pause', 18)}</button><button class="ib" data-w="close" aria-label="Close">${ico('x')}</button></div><div id="wsl"></div><button class="wtap l" data-w="prev" aria-label="Previous"></button><button class="wtap r" data-w="next" aria-label="Next"></button></div>`;
  app().appendChild(ov); W = {ov, i: 0, paused: false}; wShow(0); $('.wstory', ov).focus();
  const st = $('.wstory', ov); let holdT;
  st.addEventListener('pointerdown', e => { if (e.target.closest('.wtop,.wshare')) return; holdT = setTimeout(() => { if (W) { W.held = true; wPause(true); } }, 220); });
  st.addEventListener('pointerup', () => { clearTimeout(holdT); if (W && W.held) { W.held = false; wPause(false); W.skip = true; setTimeout(() => W && (W.skip = false), 30); } });
}
function wShow(i) {
  if (!W) return; W.i = i = Math.max(0, Math.min(WS.length - 1, i)); const s = WS[i];
  $$('.wbars i', W.ov).forEach((b, k) => { b.className = k < i ? 'done' : k === i ? 'now' : ''; });
  const st = $('.wstory', W.ov); st.style.background = s.bg; st.style.color = s.fg || '#fff';
  $('#wsl', W.ov).innerHTML = `<div class="wslide">${(s.blobs || []).map(([c, sz, x, y]) => `<span class="wblob" style="background:${c};width:${sz}px;height:${sz}px;left:${x}px;top:${y}px;opacity:.35"></span>`).join('')}${s.html}</div>`;
  const bar = $('.wbars i.now b', W.ov); clearTimeout(W.t);
  if (i < WS.length - 1 && animOn()) { bar.onanimationend = () => wShow(W.i + 1); } else { bar.onanimationend = null; if (!animOn()) bar.style.width = '100%'; }
  if (W.paused) st.classList.add('paused');
}
function wPause(p) { if (!W) return; W.paused = p; $('.wstory', W.ov).classList.toggle('paused', p); const b = $('[data-w="pause"]', W.ov); if (b) b.innerHTML = ico(p ? 'play' : 'pause', 18); }
function wClose() { if (!W) return; W.ov.remove(); W = null; }

/* ---------- study ---------- */
views.study = () => {
  const cards = S.hl.map(h => [hlText(h), h.note || 'From ' + byId(h.book).t]).concat([['meridian', 'A line of constant longitude through a place.'], ['quay', 'A platform beside water for loading ships.'], ['actuary', 'Someone who works out risk using statistics.']]);
  const i = (S.fi || 0) % cards.length, b = byId(1);
  const vocab = store.get('vocab', [['meridian','A line of constant longitude through a place.','The Lantern Cartographer',true],['actuary','Someone who works out risk using statistics.','A Quiet Number',false],['quay','A platform beside water for loading ships.','The Lantern Cartographer',false],['heliograph','A signalling device that flashes sunlight with a mirror.','Static Over Ardent',true]]);
  return {title: 'Study', body: `<div class="pad"><div class="cards">
    <div class="card"><h2>Flashcards</h2><p class="muted sm">From your highlights and saved words. Tap the card to flip it.</p><button class="flash" id="flash" style="width:100%;height:210px;perspective:900px;display:block"><div class="fin" style="position:relative;height:100%;transform-style:preserve-3d;transition:transform .45s"><div style="position:absolute;inset:0;backface-visibility:hidden;border-radius:14px;background:var(--bg2);display:grid;place-items:center;padding:20px;font-family:Literata,serif;font-size:18px">${esc(cards[i][0])}</div><div style="position:absolute;inset:0;backface-visibility:hidden;border-radius:14px;background:var(--accs);display:grid;place-items:center;padding:20px;transform:rotateY(180deg)">${esc(cards[i][1])}</div></div></button>
      <div style="display:flex;gap:8px;margin-top:12px;align-items:center"><button class="btn sm" data-act="again">Again</button><button class="btn sm pri" data-act="gotit">Got it</button><span class="muted sm" style="margin-left:auto">${i + 1} of ${cards.length}</span></div></div>
    <div class="card"><h2>Cite a book</h2><select data-citebook style="margin-bottom:10px">${allBooks().map(x => `<option value="${x.id}">${esc(x.t)}</option>`).join('')}</select>${seg('cite', [['apa','APA'],['mla','MLA'],['chicago','Chicago']], S.cite || 'apa', true)}<pre id="cite" style="margin-top:10px">${citation(b)}</pre><button class="btn sm" data-copy="cite">Copy</button></div></div>
    <div class="secthead"><h2>Vocabulary</h2><span class="muted sm">${vocab.length} words · tap a word while reading to add it</span></div>
    <div class="card" style="padding:4px 16px">${vocab.map(([w, d, bk, ok], k) => `<div class="row"><span class="grow"><b>${esc(w)}</b><small>${esc(d)}</small><small>${esc(bk)}</small></span><label class="sm" style="display:flex;gap:6px;align-items:center">Learned<input type="checkbox" class="sw" data-vocab="${k}" ${ok ? 'checked' : ''}></label></div>`).join('')}</div></div>`};
};
function citation(b, s = S.cite || 'apa') {
  const [first, ...rest] = b.a.split(' '), last = rest.join(' ');
  return {apa: `${last}, ${first[0]}. (${b.year}). ${b.t}. ${b.pub}.`, mla: `${last}, ${first}. ${b.t}. ${b.pub}, ${b.year}.`, chicago: `${last}, ${first}. ${b.t}. ${b.pub}, ${b.year}.`}[s];
}
/* ---------- settings ---------- */
const SECT = [
  ['App'],
  ['general','General','gear'],['appearance','Appearance','palette'],['animations','Animations','spark'],['notifications','Goals & reminders','bell'],
  ['Reading'],
  ['reading','Reading defaults','book'],['listening','Listening','head'],['dictionaries','Dictionaries','translate'],
  ['Library'],
  ['library','Library & import','lib'],['sharing','Sharing','users'],
  ['Devices and data'],
  ['sync','Sync','cloud'],['backups','Backups','archive'],['devices','Linked devices','phone'],
  ['Privacy'],
  ['privacy','Privacy & lock','lock'],['kids','Kids mode','kid'],['accessibility','Accessibility','eye'],
  ['About'],
  ['about','About & updates','info'],
];
// Each section's icon is a white glyph on a small gradient tile, one color per section.
const STILE = {general: ['#a3a9b5', '#6b7280'], appearance: ['#ff8fb8', '#d92d78'], animations: ['#c39bff', '#7d3fe0'], notifications: ['#ff8a80', '#dc2f2f'],
  reading: ['#7ea2ff', '#2f55d8'], listening: ['#ffb163', '#e2660c'], dictionaries: ['#5fd3c4', '#0f8a7d'], library: ['#c99a6b', '#7a4a24'], sharing: ['#74c7ff', '#1479cf'],
  sync: ['#6fd6f2', '#0f86b8'], backups: ['#93a4bb', '#48596f'], devices: ['#7fdc9a', '#1f9348'], privacy: ['#8b90f5', '#4a3fc4'], kids: ['#ffd35c', '#d98a00'], accessibility: ['#6db7ff', '#1a5fd0'], about: ['#b7bcc6', '#7b8290']};
const stile = (k, i, s = 26) => `<span class="stile" style="--t1:${(STILE[k] || STILE.general)[0]};--t2:${(STILE[k] || STILE.general)[1]};--ts:${s}px">${ico(i, Math.round(s * .62))}</span>`;
// Extra settings subpages added by later parts: [id, title, icon, parent, parent title, phone title, filter]
const XSUBP = {};
const group = (title, inner) => `<div class="group">${title ? `<h3>${title}</h3>` : ''}${inner}</div>`;
const selRow = (label, path, opts, sub = '') => `<div class="row"><span class="grow">${label}${sub ? `<small>${sub}</small>` : ''}</span><select data-set="${path}">${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(getPath(path)) === String(v) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select></div>`;
const btnRow = (label, sub, btn, act, cls = '') => `<div class="row"><span class="grow">${label}${sub ? `<small>${sub}</small>` : ''}</span><button class="btn sm ${cls}" data-act="${act}">${btn}</button></div>`;
const installType = () => ({desktop:'AppImage on Linux (updates itself)', web:'Installed web app (updates in the background)', tablet:'APK from GitHub (updates in the app)', phone:'APK from GitHub (updates in the app)'}[S.plat]);
const effMode = () => S.theme === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : S.theme;
function themeCard(t) {
  const half = mode => {
    const P = themePal(t.tint, t.hc ? 0 : (t.k ?? 100) / 100, mode, t.acc2, mode === 'dark' && (t.hc || S.prefs.col.pureBlack)), a = mode === 'dark' ? (t.accD || t.acc) : t.acc;
    const on = S.prefs.appTheme === t.id && effMode() === mode;
    return `<button data-thm="${t.id}" data-tm="${mode}" class="${on ? 'on' : ''}" style="--pb:${P.bg};--p2:${P.bg2};--pi:${P.ink};--pa:${a};--pg2:${P.g2}" aria-label="${esc(t.n)}, ${mode === 'dark' ? 'black' : 'white'}" aria-pressed="${on}"><i class="ps"></i><i class="pl"></i><i class="pl s"></i><i class="pa"></i></button>`;
  };
  const mine = t.id.startsWith('my');
  return `<div class="tcard ${S.prefs.appTheme === t.id ? 'on' : ''}"><div class="tprev">${half('light')}${half('dark')}</div><span>${esc(t.n)}${mine ? `<button class="tdel" data-delthm="${t.id}" aria-label="Delete ${esc(t.n)}">${ico('x', 14)}</button>` : ''}</span></div>`;
}
// Books with their own reading settings: the first five here, the rest on their own page with search.
function bookRList() {
  const sort = S.brSort || 'title', L = Object.entries(S.bookR).filter(([id]) => byId(id)).map(([id, o]) => ({id, o, b: byId(id)}));
  return L.sort((x, y) => sort === 'most' ? Object.keys(y.o).length - Object.keys(x.o).length : sort === 'author' ? x.b.a.localeCompare(y.b.a) || x.b.t.localeCompare(y.b.t) : x.b.t.localeCompare(y.b.t));
}
const bookRRow = ({id, o, b}, full) => `<div class="row brow" data-q="${esc((b.t + ' ' + b.a + ' ' + rParts(o).join(' ')).toLowerCase())}" data-fmt="${b.fmt === 'CBZ' ? 'comic' : 'book'}">${cover(b, 'xs')}<span class="grow"><b class="brt">${esc(b.t)}</b><small>${esc(b.a)}${full ? ' · ' + b.fmt : ''}</small>${full ? `<span class="brpills">${rParts(o).map(p => `<span class="pill">${esc(p)}</span>`).join('')}</span>` : `<small>${esc(rSummary(o))}</small>`}</span><span class="bract">${full ? `<button class="btn sm" data-act="bropen" data-id="${id}">Open</button>` : ''}<button class="btn sm ghost" data-bookr="${id}">Use defaults</button></span></div>`;
function bookRGroup() {
  const L = bookRList(); if (!L.length) return group('Books with their own settings', `<p class="sm muted">None yet. Every book opens with your defaults.</p>`);
  return group(`Books with their own settings <span class="pill">${L.length}</span>`, L.slice(0, 5).map(x => bookRRow(x, false)).join('') +
    `<div class="row" style="border:0">${L.length > 5 ? `<button class="btn sm" data-act="bookrpage">See all ${L.length} books${ico('chevr', 16)}</button>` : `<button class="btn sm ghost" data-act="bookrpage">Search and manage${ico('chevr', 16)}</button>`}<span class="grow"></span><button class="btn sm ghost" data-act="bookrall">Reset all</button></div>`);
}
function brFilter() {
  const q = (S.brQ || '').toLowerCase().trim(), f = S.brF || 'all', rows = $$('#brlist .brow'); let n = 0;
  rows.forEach(r => { const ok = (!q || q.split(/\s+/).every(w => r.dataset.q.includes(w))) && (f === 'all' || r.dataset.fmt === f); r.hidden = !ok; if (ok) n++; });
  const c = $('#brcount'); if (c) c.textContent = n === rows.length ? `${n} book${n === 1 ? '' : 's'} with their own settings` : `Showing ${n} of ${rows.length}`;
  const e = $('#brempty'); if (e) e.hidden = n > 0 || !rows.length;
}
const readDefaults = () => group('How every book opens', `<p class="sm muted" style="margin:8px 0 2px">Your defaults. Any book can have its own: change it while reading and it stays with that book.</p>` + selRow('Layout', 'rd.layout', [['auto','Auto (two pages if wide)'],['single','One page'],['spread','Two pages'],['scroll','Scroll']]) + selRow('Read mode', 'rd.focus', [['none','Normal'],['guide','Line guide'],['bionic','Bionic (bold word starts)'],['rsvp','One word at a time'],['tele','One sentence at a time']]) + selRow('Comics and manga', 'rd.cdir', [['rtl','Right to left (manga)'],['ltr','Left to right'],['webtoon','Vertical scroll (webtoon)']]) + selRow('Comic pages', 'rd.cmode', [['page','Whole page'],['width','Fit width'],['panel','Panel by panel']]) + selRow('Page turn', 'prefs.anim.turn', [['curl','Page curl'],['slide','Slide'],['vertical','Swipe up'],['fade','Fade'],['none','Instant']]) + sw('prefs.forceR', S.prefs.forceR, 'Use these for every book', 'Overrides each book\'s own settings. They are kept, so turning this off brings them back.')) +
    bookRGroup();
const SETS = {
  sources: () => sourcesPage(),
  bookr: () => {
    const L = bookRList();
    return `<div class="brtools"><label class="search">${ico('search', 18)}<input id="brq" type="search" placeholder="Search title, author or setting" aria-label="Search books with their own settings" value="${esc(S.brQ || '')}"></label>${seg('brf', [['all','All'],['book','Books'],['comic','Comics']], S.brF || 'all')}<select data-brsort aria-label="Sort">${[['title','Title A–Z'],['author','Author'],['most','Most changes']].map(([v, l]) => `<option value="${v}" ${(S.brSort || 'title') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <p class="sm muted" id="brcount"></p>
      ${L.length ? `<div class="group" id="brlist">${L.map(x => bookRRow(x, true)).join('')}</div><p class="sm muted" id="brempty" hidden>No books match. Try another word.</p>
      <div class="row" style="border:0"><span class="grow sm muted">Change a book's settings while reading it and it shows up here.${S.prefs.forceR ? ' Right now “Use these for every book” is on, so these are paused.' : ''}</span><button class="btn sm ghost" data-act="bookrall">Reset all to defaults</button></div>` : `<p class="sm muted">None yet. Every book opens with your defaults.</p>`}`;
  },
  general: () => group('', selRow('Language', 'prefs.lang', ['English'], 'More languages are on the way') + selRow('Open the app to', 'prefs.start', [['home','Home'],['library','Library'],['bookmarks','Bookmarks']]) + sw('x.resume', true, 'Reopen the book I was reading') + sw('x.confirm', true, 'Ask before removing a book')) +
    group('Keyboard', `<p class="sm muted">Press <span class="kbd">Ctrl</span> <span class="kbd">K</span> anywhere to search books, notes and settings.</p><button class="btn sm" data-act="keys">See all shortcuts</button>`),
  appearance: () => {
    const c = S.prefs.col, cur = colors();
    const hx = v => /^#[0-9a-f]{6}$/i.test(v || '') ? v : '#888888';
    const colRow = (label, key, def, sub = '') => `<div class="row"><span class="grow">${label}${sub ? `<small>${sub}</small>` : ''}</span><div class="colors"><input type="color" value="${hx(c[key] || def)}" data-col="${key}" aria-label="${label}"><input type="text" value="${c[key] || ''}" placeholder="${def}" data-colhex="${key}" style="width:96px" aria-label="${label} hex code"><button class="btn sm ghost" data-colreset="${key}" ${c[key] ? '' : 'disabled'}>Reset</button></div></div>`;
    return group('Mode', `<div class="row"><span class="grow">White or black<small>Every theme comes in both</small></span>${seg('mode', [['system','Match system'],['light','White'],['dark','Black']], S.theme)}</div>` + sw('prefs.col.pureBlack', c.pureBlack, 'True black', 'Black mode uses pure #000, which saves battery on OLED phones')) +
    group('Color theme', `<p class="sm muted" style="margin:10px 0 0">Tap the white or the black side of a theme.</p><div class="thm">${allThemes().map(themeCard).join('')}<button class="tshuffle" data-act="shufflecol">${ico('spark', 22)}<span>Surprise me</span></button></div>`) +
    group('Make it yours', colRow('Background color', 'tint', cur.t.tint, 'Tints every surface in the app') + colRow('Accent', 'acc', cur.t.acc, 'Buttons, links, progress') + colRow('Second accent', 'acc2', cur.t.acc2, 'Gradients, Reading Rewind, goal rings') +
      `<label class="sl" style="grid-template-columns:8em 1fr 54px"><span>Color strength</span><input type="range" min="0" max="200" step="5" value="${Math.round(cur.k * 100)}" data-colr="strength"><output>${Math.round(cur.k * 100)}%</output></label><p class="xs muted" style="margin:-4px 0 8px">0% is plain white or black, 200% is very colorful.</p>
      <div class="row"><span class="grow">Background</span>${seg('bgs', [['solid','Solid'],['gradient','Gradient'],['glow','Glow']], c.bg)}</div>
      <div class="row"><span class="grow">Sidebar</span>${seg('sidest', [['match','Match'],['tinted','Tinted'],['accent','Accent']], c.side)}</div>
      <div class="row" style="flex-wrap:wrap;gap:8px"><button class="btn sm" data-act="shufflecol">${ico('spark', 16)}Shuffle colors</button><button class="btn sm" data-act="savetheme">${ico('plus', 16)}Save as my theme</button><button class="btn sm ghost" data-act="copytheme">Copy theme code</button><button class="btn sm ghost" data-act="resetcol">Reset</button></div>`) +
    group('Shelf and spines', colRow('Shelf wall', 'wall', '#e9dfd0', 'Behind the books') + `<div class="row"><span class="grow">Shelf wood</span><select data-colsel="wood" style="width:auto">${[['theme','Match theme'],['oak','Oak'],['walnut','Walnut'],['maple','Maple'],['cherry','Cherry'],['white','Painted white'],['black','Painted black']].map(([v, l]) => `<option value="${v}" ${c.wood === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="row"><span class="grow">Spine lettering<small>Foil color for titles on the shelf</small></span><div class="colors"><select data-colsel="foil" style="width:auto">${[['book','Each book\'s own'],['gold','Gold'],['silver','Silver'],['copper','Copper'],['black','Black']].map(([v, l]) => `<option value="${v}" ${c.foil === v ? 'selected' : ''}>${l}</option>`).join('')}${c.foil.startsWith('#') ? `<option value="${c.foil}" selected>Custom</option>` : ''}</select><input type="color" value="${hx(c.foil.startsWith('#') ? c.foil : FOILS[c.foil] || '#e2c071')}" data-col="foil" aria-label="Custom foil color"></div></div>`) +
    group('Highlight colors', `<div class="row"><span class="grow">Your four highlighters</span><div class="colors">${HLC.map(([kk, , n]) => `<label class="hlpick" title="${n}"><input type="color" value="${c.hl[kk]}" data-colhl="${kk}" aria-label="${n} highlighter"></label>`).join('')}<button class="btn sm ghost" data-act="resethl">Reset</button></div></div>`) +
    group('Reading page', `<div class="row"><span class="grow">Custom page<small>Used when you pick Custom in the reader</small></span><div class="colors"><span class="pgprev" style="background:var(--cpg);color:var(--cpk)">Aa</span><input type="color" value="${c.page}" data-col="page" aria-label="Page color"><input type="color" value="${c.pageInk}" data-col="pageInk" aria-label="Text color"></div></div>`) +
    group('Library look', `<div class="row"><span class="grow">Spines</span>${seg('spine', [['cloth','Cloth'],['leather','Leather'],['flat','Flat']], S.prefs.spine)}</div>${selRow('Density', 'prefs.density', [['comfortable','Comfortable'],['compact','Compact']])}`) +
    group('Text', `<label class="sl" style="grid-template-columns:8em 1fr 50px"><span>App text size</span><input type="range" min="85" max="130" step="5" value="${S.prefs.textSize}" data-set="prefs.textSize"><output>${S.prefs.textSize}%</output></label>${sw('prefs.hc', S.prefs.hc, 'High contrast')}`);
  },
  animations: () => `<div class="banner">${ico('spark')}<div class="grow sm">Turn off any effect you don't want. Performance mode and e-ink mode switch them all off at once.</div><button class="btn sm" data-act="allanimoff">Turn all off</button></div>` +
    group('Book effects', sw('prefs.anim.lift', S.prefs.anim.lift, 'Lift books off the shelf', 'The book slides out and turns to face you') + sw('prefs.anim.open', S.prefs.anim.open, 'Open like a hardcover', 'The book grows to full size and the cover swings open') + sw('prefs.anim.hover', S.prefs.anim.hover, 'Spines rise on hover') +
      `<div class="row"><span class="grow">Page turns</span>${seg('turn', [['curl','Curl'],['slide','Slide'],['vertical','Swipe up'],['fade','Fade'],['none','Instant']], S.prefs.anim.turn)}</div><div class="row"><span class="grow">Speed</span>${seg('tspeed', [['fast','Fast'],['normal','Normal'],['slow','Slow']], S.prefs.anim.speed)}</div>` + sw('prefs.sound', S.prefs.sound, 'Page-turn sound')) +
    group('System', sw('prefs.followMotion', S.prefs.followMotion, 'Follow the system\'s Reduce motion', sysReduced ? 'Your system asks for less motion, so effects are off' : 'Your system allows motion') + sw('prefs.perf', S.prefs.perf, 'Performance mode', 'No 3D, blur or shadows; best for older devices and battery') + sw('prefs.eink', S.prefs.eink, 'E-ink mode', 'Pure black on white, no animation, fewer screen refreshes')),
  notifications: () => group('Pop-up messages', `<div class="row"><span class="grow">Show<small>The small messages at the bottom, like “Saved”. Repeats count up instead of stacking, and a tap dismisses one.</small></span>${seg('toastlvl', [['all', 'All'], ['important', 'Important only'], ['off', 'Errors only']], S.prefs.toasts || 'all')}</div>`) + group('Goals', `<div class="row"><span class="grow">${esc(goalText())}<small>${S.goal.yearly} books in 2026</small></span><button class="btn sm" data-act="goal">Edit goals</button></div>`) +
    group('Reminders', `<div class="row"><span class="grow">${esc(nextReminder())}<small>${S.rem.on ? {fixed:'At set times', random:'At random times', smart:'When you usually read'}[S.rem.mode] : 'Off'}</small></span><button class="btn sm" data-act="reminders">Change</button></div>`) +
    group('Other notifications', sw('x.nstreak', true, 'Streak at risk') + sw('prefs.notifyShare', S.prefs.notifyShare, 'Someone shares a book with me') + sw('x.nsync', true, 'Sync or backup problems') + sw('x.nprice', true, 'Wishlist price drops') + sw('x.nupd', true, 'App updates')),
  reading: () => readDefaults() +
    group('PDFs', `<div class="row"><span class="grow">Open PDFs in<small>For PDFs you haven't opened yet. After that, each PDF opens in the view you last read it in.</small></span>${seg('pdfview', [['orig', 'Original pages'], ['text', 'Reflowed text']], S.prefs.pdfView || 'orig')}</div>`) +
    group('PDFs', reflowHTML('all')) +
    group('Text and page', selRow('Font', 'r.font', FONTS) + `<label class="sl" style="grid-template-columns:8em 1fr 50px"><span>Text size</span><input type="range" min="13" max="32" value="${S.r.fs}" data-set="r.fs"><output>${S.r.fs}px</output></label>` + selRow('Page color', 'r.theme', RTHEMES.map(t => [t[0], t[3]]))) +
    group('Turning pages', `<p class="sm muted" style="margin:8px 0 2px">Works the same in books, PDFs, comics and manga.</p>` + selRow('Tap to turn', 'rd.tap', [['sides','Tap the sides'],['next','Tap anywhere for next'],['off','Off']]) + selRow('Tap area', 'rd.tz', [['s','Small (edges)'],['m','Medium'],['l','Large']]) + sw('rd.swipe', S.rd.swipe, 'Swipe to turn pages') + selRow('Arrow buttons', 'rd.arrows', [['always','Always show'],['pen','Only while using the pen'],['never','Never']]) + sw('r.vol', S.r.vol, 'Volume keys turn pages', 'Android') + sw('x.keepon', true, 'Keep the screen on while reading') + `<p class="sm muted">Animation settings are in <a href="#prefs-animations">Animations</a>.</p>`) +
    group('While reading', selRow('Show progress as', 'x.progas', ['Pages and time left', 'Percent', 'Time left in chapter']) + sw('x.tapdef', false, 'Tap a word to define it', 'Off: long-press or double-click instead') + sw('x.hyph', true, 'Hyphenate long words')),
  listening: () => group('Read aloud for every book', `<p class="muted sm" style="margin:4px 0 6px">Every book reads with these unless you change them in that book's Listen panel, the same way Display works.</p>${listenOrganized(false)}`) + ownVoiceBooks() +
    group('Audiobooks', `<div class="row"><span class="grow">Audiobook folder<small>~/Audiobooks · 2 paired</small></span><button class="btn sm ghost">Change</button></div>` + sw('x.autopair', true, 'Pair audiobooks with books automatically', 'Matched by title and author, then synced sentence by sentence')),
  dictionaries: () => group('Installed', `${[['English pocket dictionary','4 MB',true],['English to Spanish','9 MB',true],['Full English dictionary','38 MB',false],['English to French','11 MB',false],['Japanese to English (for manga)','26 MB',false]].map(([n, s, on]) => `<div class="row"><span class="grow">${n}<small>${on ? 'Installed · ' : ''}${s} · works offline</small></span>${on ? '<button class="btn sm ghost">Remove</button>' : '<button class="btn sm" data-act="dldict">Download</button>'}</div>`).join('')}`) + group('Translation', selRow('Translate into', 'x.tl', ['Spanish', 'French', 'German', 'Japanese'])),
  library: () => group('When the library opens', selRow('View', 'prefs.libOpen.layout', [['last','The one I used last'],['shelf','Shelf'],['grid','Grid'],['list','List']]) + selRow('Shelf', 'prefs.libOpen.sv', [['last','The one I used last']].concat(SVIEWS)) + selRow('Sort by', 'prefs.libOpen.sort', [['last','The one I used last']].concat(SORTS)) + selRow('Group by', 'prefs.libOpen.group', [['last','The one I used last']].concat(GROUPS)) + `<p class="xs muted" style="margin:4px 0 12px">You can still switch any of these in the library. This is only where it starts.</p>`) +
    group('Watched folders', `${['~/Books', '~/Downloads'].map(f => `<div class="devrow"><span class="ic">${ico('folder')}</span><span style="flex:1"><b>${f}</b><br><span class="muted sm">New books are added automatically</span></span><button class="ib" aria-label="Remove folder">${ico('trash', 18)}</button></div>`).join('')}<div class="row"><button class="btn sm" data-act="addfolder">${ico('plus', 16)}Add a folder</button></div>` + sw('prefs.autoImport', S.prefs.autoImport, 'Import new books automatically')) +
    group('Other sources', btnRow('Calibre library', 'Brings in books, tags, series and ratings', 'Connect', 'calibre') + `<div class="row"><span class="grow">OPDS catalogs<small>Project Gutenberg · Standard Ebooks</small></span><button class="btn sm ghost" data-act="opds">Add catalog</button></div>` + btnRow('Scan an ISBN barcode', 'Log print books you own', 'Scan', 'isbnscan') + btnRow('Scan a print book', 'Photograph the pages into a PDF book', 'Scan pages', 'scan')) +
    group('Details and covers', `<div class="row"><span class="grow">Metadata sources<small>${S.prefs.srcOn.length} turned on · ${SRC.length + (S.prefs.customSrc || []).length} available: libraries, stores, comics, academic and more</small></span><button class="btn sm" data-go="prefs-sources">Manage${ico('chevr', 16)}</button></div>` + `<div class="row"><span class="grow">Categories<small>${allCats().length} categories</small></span><button class="btn sm ghost" data-act4="cats">Edit</button></div>` + sw('prefs.askReplace', true, 'Ask before replacing anything I wrote', 'Always on', true) + sw('prefs.dupes', S.prefs.dupes, 'Find duplicate books', 'Same book in two formats stays as one, with both files')) +
    group('Wishlist', sw('x.prices', true, 'Track prices', 'Checks the stores you pick once a day') + `<div class="row"><span class="grow">Library app</span><select><option>Libby</option><option>Hoopla</option><option>None</option></select></div>`),
  sharing: () => `<div class="banner">${ico('users')}<div class="grow sm">Send a book to a friend with your notes, highlights and bookmark design. DRM books can be sent too, with their DRM left as it is.</div><button class="btn sm" data-act="howshare">How it works</button></div>` +
    group('Friends', friends.map(f => `<div class="devrow"><span class="ic">${ico('user')}</span><span style="flex:1"><b>${esc(f.n)}</b><br><span class="muted sm">${esc(f.d)}</span></span><button class="btn sm ghost">Remove</button></div>`).join('') + `<div class="row"><button class="btn sm" data-act="addfriend">${ico('plus', 16)}Add a friend</button></div>`) +
    group('Shared by you', `<div class="devrow"><span class="ic">${ico('share')}</span><span style="flex:1"><b>The Lantern Cartographer → Juno Park</b><br><span class="muted sm">File, notes and bookmark · Dec 3 · opened</span></span><button class="btn sm ghost" data-act="revoke">Revoke</button></div><div class="devrow"><span class="ic">${ico('share')}</span><span style="flex:1"><b>Small Hours Club → Sam Ostrowski</b><br><span class="muted sm">Notes only (DRM book) · Nov 28</span></span><button class="btn sm ghost" data-act="revoke">Revoke</button></div>`) +
    group('Include by default', sw('x.d1', true, 'Book file', 'DRM books are sent with their DRM still on') + sw('x.d1b', false, 'Include the file for DRM books too') + sw('x.d2', true, 'Highlights and notes') + sw('x.d3', true, 'Bookmark design') + sw('x.d4', false, 'Where I am in the book')),
  sync: () => group('Sync to', `<div class="thm" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${[['off','This device only','phone'],['webdav','WebDAV / Nextcloud','cloud'],['server','My FluidLibrary server','shield'],['gdrive','Google Drive','cloud'],['dropbox','Dropbox','cloud'],['onedrive','OneDrive','cloud'],['s3','S3 storage','archive']].map(([k, l, i]) => `<button data-sync="${k}" class="${S.prefs.sync === k ? 'on' : ''}" style="padding:12px;display:grid;gap:6px">${ico(i, 22)}<span style="padding:0">${l}</span></button>`).join('')}</div>`) +
    (S.prefs.sync === 'off' ? '' : group('Connection', `<div class="row"><span class="dot ${S.demo === 'error' ? 'err' : S.demo === 'offline' ? 'warn' : ''}"></span><span class="grow">${S.demo === 'error' ? 'Paused: the server turned down the sign-in' : S.demo === 'offline' ? 'Offline: 3 changes waiting' : 'Synced 2 minutes ago'}<small>${S.prefs.sync === 'server' ? 'library.example.net · your own server' : S.prefs.sync === 'webdav' ? 'https://cloud.example.net/remote.php/dav' : 'Signed in'}</small></span><button class="btn sm" data-act="testconn">Test connection</button></div>` +
      sw('x.sbooks', true, 'Sync book files too', 'Off: only positions, notes and settings') + sw('x.swifi', false, 'Only on Wi-Fi') + `<div class="row"><span class="grow">Encryption<small>End to end: XChaCha20-Poly1305, with X25519 + ML-KEM-768 keys. The storage only sees scrambled data.</small></span><span class="pill ok">${ico('lock', 12)}On</span></div>`)) +
    group('Self-hosting', `<p class="sm muted">Run the FluidLibrary server on a Raspberry Pi, NAS or small VPS with Docker. It uses about 25 MB of RAM when idle, serves the web app and keeps your sync and backups.</p><button class="btn sm ghost" data-act="selfhost">Setup guide</button>`),
  backups: () => group('Where', `${[['folder','External drive','/media/backup/FluidLibrary','Every day at 3:00 AM'],['shield','My FluidLibrary server','library.example.net','Every 6 hours']].map(([i, n, s, w]) => `<div class="devrow"><span class="ic">${ico(i)}</span><span style="flex:1"><b>${n}</b><br><span class="muted sm">${s} · ${w}</span></span><button class="btn sm ghost">Edit</button></div>`).join('')}<div class="row"><button class="btn sm" data-act="adddest">${ico('plus', 16)}Add a destination</button><span class="muted xs">S3, WebDAV, SFTP, SMB, Google Drive, OneDrive, Dropbox and more</span></div>`) +
    group('Status', `<div class="row"><span class="grow">Last backup: today at 3:00 AM<small>Next: tomorrow at 3:00 AM · 214 MB, encrypted · keeps 7 daily, 4 weekly, 6 monthly</small></span><button class="btn sm" data-act="backupnow">Back up now</button></div>` + btnRow('Restore from a backup', 'Checks the backup first; nothing is replaced until you confirm', 'Restore', 'restore', 'ghost')),
  devices: () => group('Your devices', `${[['phone','Pixel 8','This phone · Android','Now'],['key','Living-room PC','Windows · desktop app','2 min ago'],['globe','Firefox on the work laptop','Web app','Yesterday'],['shield','library.example.net','FluidLibrary server','Connected']].map(([i, n, s, w], k) => `<div class="devrow"><span class="ic">${ico(i)}</span><span style="flex:1"><b>${n}</b><br><span class="muted sm">${s} · ${w}</span></span>${k ? '<button class="btn sm ghost" data-act="revoke">Remove</button>' : '<span class="pill acc">This device</span>'}</div>`).join('')}`) +
    group('Link a device', `<div class="cards" style="padding:10px 0"><button class="card" data-act="linkqr" style="text-align:left">${ico('grid', 24)}<h3 style="margin-top:8px">Show a QR code</h3><span class="muted sm">Scan it with the other device</span></button><button class="card" data-act="linknear" style="text-align:left">${ico('globe', 24)}<h3 style="margin-top:8px">Find nearby</h3><span class="muted sm">On the same Wi-Fi, with a match code</span></button><button class="card" data-act="linktype" style="text-align:left">${ico('key', 24)}<h3 style="margin-top:8px">Type it in</h3><span class="muted sm">Address and pairing code</span></button></div>`),
  privacy: () => group('App lock', sw('prefs.lockOn', S.prefs.lockOn, 'Lock FluidLibrary', 'Ask for a PIN or password when the app opens') + (S.prefs.lockOn ? `<div class="row"><span class="grow">Unlock with</span>${seg('lockkind', [['pin','PIN'],['password','Password']], S.prefs.lockKind)}</div>${btnRow(S.prefs.lockKind === 'pin' ? 'Change PIN' : 'Change password', S.prefs.lockKind === 'pin' ? '4 to 12 digits' : '12 to 64 characters', 'Change', 'setpin')}${sw('x.bio', true, 'Fingerprint or Windows Hello')}${selRow('Lock after', 'x.lockafter', ['Right away', '1 minute', '5 minutes', '15 minutes'])}${sw('x.wipe', false, 'Erase app data after 10 wrong tries', 'Off by default. Backups are never touched.')}` : '')) +
    group('Privacy', sw('x.tele', false, 'Send crash reports', 'Off by default; nothing is ever sent without this') + sw('x.spots', false, 'Remember reading spots', 'Places you name yourself, kept on your devices') + btnRow('Copy diagnostics', 'Leaves out titles, notes and anything private', 'Copy', 'diag', 'ghost')),
  kids: () => group('', sw('prefs.kids', S.prefs.kids, 'Kids mode', 'A simpler app with only the shelves you choose') + (S.prefs.kids ? `${btnRow('Grown-up PIN', 'Needed to leave kids mode or change settings', 'Set PIN', 'setpin')}${selRow('Shelves they can see', 'x.kshelf', ['Kids', 'Kids and Cozy reads'])}${sw('x.kread', true, 'Read-along highlighting', 'Words light up as they are read aloud')}${selRow('Daily time limit', 'x.klimit', ['No limit', '30 minutes', '1 hour', '2 hours'])}${sw('x.kstore', true, 'Hide wishlist and store links')}` : '')),
  accessibility: () => group('', `<div class="row"><span class="grow">Screen readers<small>Every button has a label, and books are read in order with TalkBack, Narrator and Orca</small></span><span class="pill ok">Ready</span></div>` + sw('prefs.hc', S.prefs.hc, 'High contrast') + sw('x.big', false, 'Bigger touch targets') + sw('prefs.followMotion', S.prefs.followMotion, 'Follow Reduce motion') + `<div class="row"><span class="grow">Dyslexia-friendly font<small>Atkinson Hyperlegible, in the reader's Display panel</small></span><button class="btn sm ghost" data-act="dysfont">Use it</button></div>`) + group('Keyboard shortcuts', keysTable()),
  about: () => `<div style="display:flex;gap:16px;align-items:center;margin:8px 0 6px">${logo(64)}<div><h2 style="margin:0">FluidLibrary 0.1.0</h2><div class="muted sm">Stable channel · ${installType()}</div></div></div>` +
    group('Updates', `<div class="row"><span class="grow">You're up to date<small>Checked today at 4:12 PM</small></span><button class="btn sm" data-act="checkupd">Check for updates</button></div>${selRow('Check automatically', 'prefs.autoCheck', [['daily','Every day'],['weekly','Every week'],['manual','Only when I ask']])}${sw('prefs.autoDl', S.prefs.autoDl, 'Download updates automatically', 'You still choose when to install')}<div class="row"><span class="grow">Channel</span>${seg('channel', [['stable','Stable'],['beta','Beta']], S.prefs.channel)}</div>`) +
    group('This copy', `<div class="row"><span class="grow"><b style="color:var(--ok)">${ico('check', 16)} Matches the official FluidLibrary key</b><small>Release key fingerprint: 7A3F 91C2 0D4E 5B86 E21A  4C07 9F3D 22B1 6E58 0C94 (sample)</small></span></div>${btnRow('How to verify downloads yourself', '', 'Open guide', 'verify', 'ghost')}`) +
    group('', btnRow('Release notes', 'What changed in 0.1.0', 'Read', 'notes', 'ghost') + btnRow('Licenses', 'Apache-2.0 and open-source libraries', 'View', 'licenses', 'ghost')),
};
function keysTable() {
  return `<table style="width:100%;font-size:14px;border-collapse:collapse">${[['Ctrl K','Search everything'],['← →  Space','Turn pages'],['+  −','Text size in the reader'],['H','Highlight the selection'],['N','Add a note to the selection'],['B','Bookmark the page'],['L','Listen / pause'],['F','Focus (hide the controls)'],['D','Display panel'],['Esc','Close a panel, then the book']].map(([k, d]) => `<tr><td style="padding:7px 0;width:40%">${k.split('  ').map(x => `<span class="kbd">${x}</span>`).join(' ')}</td><td>${d}</td></tr>`).join('')}</table>`;
}
views.prefs = sec => {
  const q = (S.setQ || '').toLowerCase();
  const items = SECT.filter(s => s.length === 1 || !q || s[1].toLowerCase().includes(q) || SETS[s[0]]().toLowerCase().replace(/<[^>]+>/g, ' ').includes(q));
  const cur = sec || (phone() ? null : 'general');
  const SUBP = Object.assign({bookr: ['bookr', 'Books with their own settings', 'book', 'reading', 'Reading defaults', 'Per-book settings'], sources: ['sources', 'Metadata sources', 'globe', 'library', 'Library & import', 'Sources']}, XSUBP);
  const nav = `<nav class="setnav" aria-label="Settings sections"><label class="search">${ico('search', 18)}<input id="setq" type="search" placeholder="Search settings" value="${esc(S.setQ || '')}" aria-label="Search settings"></label>${items.map(s => s.length === 1 ? `<h5>${s[0]}</h5>` : `<button data-go="prefs-${s[0]}" class="${cur === s[0] || (SUBP[cur] && s[0] === SUBP[cur][3]) ? 'on' : ''}">${stile(s[0], s[2])}${s[1]}</button>`).join('')}</nav>`;
  const st = SUBP[cur] || SECT.find(s => s[0] === cur);
  return {title: phone() && st ? (SUBP[cur] ? SUBP[cur][5] : st[1]) : 'Settings', back: phone() && sec ? (SUBP[sec] ? 'prefs-' + SUBP[sec][3] : 'prefs') : null, search: false, after: cur === 'bookr' ? brFilter : cur === 'sources' ? srcFilter : (SUBP[cur] && SUBP[cur][6]) || null,
    body: `<div class="set ${sec ? 'sub' : ''}">${nav}<div class="setbody">${st ? `${SUBP[cur] ? `<button class="btn sm ghost hide-sm brback" data-go="prefs-${SUBP[cur][3]}">${ico('chevl', 16)}${SUBP[cur][4]}</button>` : ''}<h2 class="hide-sm">${st[1]}</h2>${SETS[cur]()}` : ''}</div></div>`};
};
function pinSheet() {
  let v = '';
  const isPin = S.prefs.lockKind === 'pin';
  const draw = () => isPin ? `<div style="text-align:center"><div style="font-size:30px;letter-spacing:10px;min-height:44px">${'•'.repeat(v.length) || '<span class="muted" style="font-size:15px;letter-spacing:0">Enter a new PIN</span>'}</div><div class="muted sm">${v.length} / 12 digits${v.length < 4 ? ` · ${4 - v.length} more needed` : ''}</div>
    <div style="display:grid;grid-template-columns:repeat(3,64px);gap:10px;justify-content:center;margin:16px 0">${[1,2,3,4,5,6,7,8,9,'⌫',0,'OK'].map(k => `<button class="btn" style="height:56px;font-size:20px" data-pk="${k}" ${k === 'OK' && v.length < 4 ? 'disabled' : ''}>${k}</button>`).join('')}</div></div>`
    : `<label class="fld"><span>New password</span><input type="text" id="pw" autofocus value="${esc(v)}" maxlength="64"></label><div class="muted sm" id="pwc" style="margin-top:6px">${v.length} / 64 characters${v.length < 12 ? ` · ${12 - v.length} more needed` : ''}</div><button class="btn pri" style="margin-top:12px" data-pk="OK">Save password</button>`;
  const ov = sheet(isPin ? 'Set a PIN' : 'Set a password', `<div id="pinb">${draw()}</div><p class="muted xs">Type it twice to confirm. Stored hashed with Argon2id; wrong tries wait longer each time (30 s after 5, up to 15 min).</p>`, {center: true});
  ov.onclick = e => { const b = e.target.closest('[data-pk]'); if (!b) return; const k = b.dataset.pk; if (k === 'OK') { if ((isPin && v.length >= 4) || (!isPin && v.length >= 12)) { closeOv(ov); toast((isPin ? 'PIN' : 'Password') + ' saved'); } return; } if (k === '⌫') v = v.slice(0, -1); else if (v.length < 12) v += k; $('#pinb', ov).innerHTML = draw(); };
  ov.oninput = e => { if (e.target.id === 'pw') { v = e.target.value; $('#pwc', ov).textContent = `${v.length} / 64 characters${v.length < 12 ? ` · ${12 - v.length} more needed` : ''}`; } };
}
function linkSheet(kind) {
  if (kind === 'qr') return sheet('Link with a QR code', `<div style="display:grid;place-items:center;gap:12px;text-align:center">${qrSvg(42)}<p class="muted sm">Open FluidLibrary on the other device › Settings › Linked devices › Scan QR code. The code works once and expires in 10 minutes.</p><span class="pill">Expires in 9:42</span></div>`, {center: true});
  if (kind === 'near') return sheet('Find nearby', `<p class="muted sm">Looking on your Wi-Fi…</p><div class="devrow"><span class="ic">${ico('key')}</span><span style="flex:1"><b>Living-room PC</b><br><span class="muted sm">192.168.1.24 · FluidLibrary 0.1.0</span></span></div><div class="card" style="text-align:center;margin-top:10px"><div class="muted sm">Check both screens show the same code</div><div class="big" style="letter-spacing:4px;margin:8px 0">482 913</div><div style="display:flex;gap:8px;justify-content:center"><button class="btn ghost" data-act="nothis">Not this one</button><button class="btn pri" data-act="linkok">Connect</button></div></div>`, {center: true});
  return sheet('Type it in', `<div style="display:grid;gap:12px"><label class="fld"><span>Address</span><input type="text" placeholder="192.168.1.24:7800 or library.example.net"></label><label class="fld"><span>Pairing code</span><input type="text" placeholder="6 digits"></label><label class="fld"><span>Certificate fingerprint (optional)</span><input type="text" placeholder="AB:CD:…"></label></div>`, {center: true, foot: '<button class="btn pri" data-act="linkok">Connect</button>'});
}
/* ---------- reader input ---------- */
function ribbonUI(on) {
  const body = $('#rbody', R.el); if (!body) return; let rb = $('.pbm', body);
  if (!on) { rb && rb.remove(); return; }
  if (rb) return; const d = design((S.bms.find(m => m.book === R.b.id && m.page === R.page) || {}).design || S.defDesign);
  rb = document.createElement('div'); rb.className = 'pbm'; rb.style.cssText = `position:absolute;top:0;right:calc(var(--mx,6%) + 8px);width:22px;height:56px;z-index:7;pointer-events:none;filter:drop-shadow(0 2px 3px rgba(0,0,0,.3))`;
  rb.innerHTML = `<svg viewBox="0 0 22 56" width="22" height="56"><defs><linearGradient id="rbg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${d.c1}"/><stop offset="1" stop-color="${d.c2}"/></linearGradient></defs><path d="M0 0h22v56l-11-9-11 9z" fill="url(#rbg)"/></svg>`;
  body.appendChild(rb); if (animOn()) rb.animate([{transform: 'translateY(-56px)'}, {transform: 'none'}], {duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)'});
}
let ptr = null;
function bindReader() {
  const body = $('#rbody', R.el); if (!body) return;
  body.addEventListener('pointerdown', e => {
    if (e.target.closest('.selbar,.pentools,.edgebtn,.rsvp,.tele,.zoomed,.webtoon button')) return;
    ptr = {x: e.clientX, y: e.clientY, t: Date.now(), type: e.pointerType, id: e.pointerId, draw: false};
    if (R.pen && e.pointerType === 'pen' && !penCfg.sawStylus) { penCfg.sawStylus = true; penCfg.stylusOnly = true; R.el.classList.remove('fingerdraw'); toast('Stylus found. It draws, and your fingers turn pages and select text. Change this in the pen bar.'); refreshPen(); }
    const host = R.pen && (e.pointerType === 'pen' || !penCfg.stylusOnly) && e.button === 0 ? inkHost() : null;
    if (host) { e.preventDefault(); try { body.setPointerCapture(e.pointerId); } catch (_) {} getSelection().removeAllRanges(); ptr.draw = inkStart(e, host); return; }
    if (R.pen && R.side && e.pointerType !== 'touch') toast('Drawing works when side by side is off');
    clearTimeout(R.lp);
    const w = e.target.closest('.w');
    if (w && !e.target.closest('.hl')) R.lp = setTimeout(() => { if (ptr && !ptr.moved) { ptr.long = true; getSelection().removeAllRanges(); wordBar(w); } }, 520);
  });
  body.addEventListener('pointermove', e => {
    if (R.focus === 'guide') { const g = $('#guide', R.el), pa = $('#pa', R.el); if (g && pa) g.style.top = Math.max(0, e.clientY - pa.getBoundingClientRect().top - 14) + 'px'; }
    if (!ptr || ptr.id !== e.pointerId) return;
    if (Math.abs(e.clientX - ptr.x) + Math.abs(e.clientY - ptr.y) > 8) { ptr.moved = true; clearTimeout(R.lp); }
    if (ptr.draw) inkMove(ptr.draw, e);
  });
  body.addEventListener('pointercancel', e => { if (ptr && ptr.id === e.pointerId && ptr.draw) { inkEnd(ptr.draw); ptr = null; } });
  body.addEventListener('pointerup', e => {
    clearTimeout(R.lp);
    if (!ptr || ptr.id !== e.pointerId) return; const p = ptr; ptr = null;
    if (p.draw) { inkEnd(p.draw); return; }
    if (p.long || e.target.closest('.selbar,.pentools,.edgebtn,.rpanel,.zoomed,.rsvp,.tele,.side2,button:not(.panel)')) return;
    const r = selRange(); if (r) { selectionBar(r); return; }
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    const noSwipe = R.b.fmt === 'CBZ' ? R.cdir === 'webtoon' : S.r.layout === 'scroll' && !isOrig();
    if (S.r.swipe !== false && !noSwipe && Math.abs(dx) > 50 && Math.abs(dy) < 70) { closeSelbar(); const rtl = R.b.fmt === 'CBZ' && R.cdir === 'rtl'; turn((dx < 0) !== rtl ? 1 : -1); return; }
    if (S.prefs.anim.turn === 'vertical' && Math.abs(dy) > 50 && Math.abs(dx) < 60 && S.r.layout !== 'scroll') { turn(dy < 0 ? 1 : -1); return; }
    if (p.moved) return;
    if ($('.selbar', R.el)) { closeSelbar(); return; }
    const hw = e.target.closest('.w.hl');
    if (hw) { const h = S.hl.find(x => x.id === hw.dataset.h); if (h) { const ws = $$(`.w[data-h="${h.id}"]`, R.el), a = ws[0].getBoundingClientRect(), b2 = ws[ws.length - 1].getBoundingClientRect(); hlBar(h, {left: Math.min(a.left, b2.left), right: Math.max(a.right, b2.right), top: a.top, bottom: b2.bottom, width: Math.abs(b2.right - a.left), height: b2.bottom - a.top}); return; } }
    // Taps turn pages by where you tap, the same for books, PDFs, comics and manga.
    const scrollish = (R.b.fmt !== 'CBZ' && S.r.layout === 'scroll' && !isOrig()) || (R.b.fmt === 'CBZ' && R.cdir === 'webtoon');
    if (S.r.tap !== 'off' && !scrollish) {
      const br = body.getBoundingClientRect(), f = (e.clientX - br.left) / br.width, z = TZ[S.r.tz] || .3;
      const zone = f < z ? 'l' : f > 1 - z ? 'r' : 'm';
      if (S.r.tap === 'next' && (zone !== 'm' || !e.target.closest('.panel'))) { R.noClick = Date.now(); turn(1); return; }
      if (zone !== 'm') { R.noClick = Date.now(); const rtl = R.b.fmt === 'CBZ' && R.cdir === 'rtl'; turn((zone === 'r') !== rtl ? 1 : -1); return; }
    }
    R.immersive = !R.immersive; R.el.classList.toggle('immersive', R.immersive);
  });
}
document.addEventListener('selectionchange', () => {
  if (!R.el || ptr) return; clearTimeout(R.selT);
  R.selT = setTimeout(() => { const r = selRange(); if (r && (!$('.selbar', R.el) || $('.selbar', R.el)._ctx.type !== 'sel' || $('.selbar', R.el)._ctx.b !== r.b)) selectionBar(r); }, 350);
});
function refreshPen() { const pt = $('.pentools', R.el); if (pt) pt.outerHTML = penHTML(); }
function updateTTSUI() {
  const rb = $('.rbot', R.el); if (!rb) return;
  const old = rb.firstElementChild.classList.contains('scrub') ? null : rb.firstElementChild;
  if (old) old.remove(); if (R.tts) rb.insertAdjacentHTML('afterbegin', playerHTML());
  refreshPanel();
}
function quoteSheet(text) {
  const b = R.b || byId(1), d = design(S.defDesign);
  sheet('Quote card', `<div style="background:linear-gradient(150deg,${d.c1},${b.c[1]});color:${d.c2};border-radius:20px;padding:28px;aspect-ratio:4/5;max-width:320px;margin:10px auto;display:flex;flex-direction:column;justify-content:space-between;position:relative;overflow:hidden"><div style="position:absolute;right:-30px;bottom:-30px;width:150px;opacity:.5">${bmSvg(d, 60, 180)}</div>
    <div style="font-family:'${d.font}',serif;font-size:22px;line-height:1.3;position:relative">“${esc(text)}”</div><div style="font-size:13px;font-weight:700;position:relative">${esc(b.t)}<br>${esc(b.a)}</div></div>
    <p class="muted sm" style="text-align:center">Styled with your “${esc(d.name)}” bookmark. In the app this saves an image or opens the share menu.</p>`, {center: true, foot: `<button class="btn ghost" data-copytext="${esc(`“${text}” (${b.t}, ${b.a})`)}">Copy text</button><button class="btn pri" data-act="wsave">Save image</button>`});
}
function recapSheet(q = '') {
  const ov = sheet('Recap so far', `<p style="font-family:Literata,serif;font-size:16px;line-height:1.6">Wren, a cartographer in the shifting harbor city of Saltmere, receives her grandmother's lantern. Its light reveals an alley that wasn't there that morning, leading to a square of green glass. Master Corrin, keeper of the city ledger, warns her the lantern once cost her grandmother forty years, then helps her map the square before the tide folds it away.</p>
    <p class="muted xs">Spoiler-safe: written only from what you've read (up to 37%). Runs on this device.</p>
    <label class="search" style="width:100%;margin:12px 0">${ico('spark', 18)}<input id="ask" placeholder="Ask about the book, like “who is Corrin?”" value="${esc(q)}"></label><div id="ans"></div>`, {center: true});
  const ans = v => { $('#ans', ov).innerHTML = v ? `<div class="card sm">${/corrin/i.test(v) ? 'Corrin keeps Saltmere\'s city ledger. He knew Wren\'s grandmother and is the first to recognize the lantern (chapter 2).' : /lantern/i.test(v) ? 'The lantern shows roads that are about to exist. Wren\'s grandmother used it once, and it took her forty years to come back (chapter 2).' : 'From what you\'ve read so far: maps in Saltmere go out of date within a week because the streets move with the tide.'}<div class="muted xs" style="margin-top:6px">Simulated answer for the mockup</div></div>` : ''; };
  $('#ask', ov).onkeydown = e => { if (e.key === 'Enter') ans(e.target.value); }; if (q) ans(q);
}
function rGlobalSheet() {
  const ov = sheet('Settings for all books', '<div id="rgl"></div><p class="xs muted" style="margin-top:12px">Fonts, text size, page color and the rest are in <a href="#prefs-reading" data-act="rgoset">Settings › Reading defaults</a>.</p>');
  ov.classList.add('rglobal'); refreshGlobal();
}
function refreshGlobal() { const g = $('#rgl'); if (g) g.innerHTML = readDefaults(); }
function importSheet() {
  sheet('Add books', `<div class="drop" id="drop" style="text-align:center;margin:10px 0">${ico('dl', 30)}<p style="margin:8px 0"><b>Drop files here</b><br><span class="muted sm">EPUB, PDF, MOBI, AZW3, CBZ, CBR, FB2, DJVU, TXT</span></p><button class="btn pri" data-act="fakepick">${ico('plus', 18)}Choose files</button><p class="xs muted" style="margin:10px 0 0">Mockup: this pretends you picked a book. <label style="color:var(--acc);cursor:pointer;font-weight:600">Pick a real file instead<input type="file" multiple hidden data-files></label></p></div>
    ${scanCard()}${btnRow('Watch a folder', 'New files there are added by themselves', 'Pick folder', 'addfolder')}${btnRow('Calibre library', 'Books, tags, series and ratings', 'Connect', 'calibre')}${btnRow('OPDS catalog', 'Browse and download from catalogs like Standard Ebooks', 'Add', 'opds')}${btnRow('Scan an ISBN barcode', 'Log a print book you own', 'Scan', 'isbnscan')}${btnRow('From another device', 'Linked devices sync your library', 'Link', 'linkqr')}`);
}
function palette() {
  const ov = document.createElement('div'); ov.className = 'ov';
  ov.innerHTML = `<div class="scrim"></div><div class="pal" role="dialog" aria-label="Search everything"><input id="palq" placeholder="Search books, authors, notes, settings…" aria-label="Search everything"><div class="res" id="palr"></div></div>`;
  layer().appendChild(ov); ov.querySelector('.scrim').onclick = () => closeOv(ov);
  let idx = 0, res = [];
  const all = () => [...allBooks().map(b => ({i: 'book', l: b.t, s: b.a, f: () => go('book-' + b.id)})), ...S.hl.map(h => ({i: 'hl', l: hlText(h).slice(0, 60), s: 'Highlight · ' + byId(h.book).t, f: () => go('book-' + h.book)})),
    ...NAV.map(([v, l, i]) => ({i, l, s: 'Go to', f: () => go(v)})), ...SECT.filter(s => s.length > 1).map(s => ({i: s[2], l: s[1], s: 'Settings', f: () => go('prefs-' + s[0])})),
    {i: 'spark', l: 'Play 2026 Reading Rewind', s: 'Action', f: wrapped}, {i: 'target', l: 'Edit reading goal', s: 'Action', f: goalSheet}, {i: 'bell', l: 'Reading reminders', s: 'Action', f: remSheet}, {i: 'plus', l: 'Add books', s: 'Action', f: importSheet}, {i: 'cam', l: 'Scan a print book', s: 'Action', f: () => scanStart()}, {i: 'spark', l: 'Turn off book animations', s: 'Action', f: () => { S.prefs.anim.lift = S.prefs.anim.open = false; S.prefs.anim.turn = 'none'; save('prefs'); toast('Book animations off'); }}];
  const draw = () => { const q = $('#palq', ov).value.toLowerCase(); res = all().filter(r => !q || (r.l + ' ' + r.s).toLowerCase().includes(q)).slice(0, 12); idx = Math.min(idx, res.length - 1);
    $('#palr', ov).innerHTML = res.length ? res.map((r, k) => `<button data-pal="${k}" class="${k === idx ? 'on' : ''}">${ico(r.i, 18)}<span>${esc(r.l)}</span><small>${esc(r.s)}</small></button>`).join('') : '<p class="muted" style="padding:12px">Nothing found.</p>'; };
  draw(); $('#palq', ov).focus();
  $('#palq', ov).oninput = () => { idx = 0; draw(); };
  $('#palq', ov).onkeydown = e => { if (e.key === 'ArrowDown') { idx = Math.min(res.length - 1, idx + 1); draw(); e.preventDefault(); } if (e.key === 'ArrowUp') { idx = Math.max(0, idx - 1); draw(); e.preventDefault(); } if (e.key === 'Enter' && res[idx]) { closeOv(ov); res[idx].f(); } };
  $('#palr', ov).onclick = e => { const b = e.target.closest('[data-pal]'); if (b) { closeOv(ov); res[+b.dataset.pal].f(); } };
}
function keysSheet() { sheet('Keyboard shortcuts', keysTable(), {center: true}); }
const SAMPLES = [
  {t:'The Clockwork Orchard', a:'Mira Ashdown', c:['#3b1f4a','#7a3e7f','#f4d38a'], pages:384, genre:'Fantasy', series:['The Orchard Cycle', 1], fmt:'EPUB', pub:'Fernlight Books', year:2025, moods:['cozy','whimsical'], sf:'Cinzel', file:'The Clockwork Orchard - Mira Ashdown.epub', mb:'2.4',
   blurb:'Every autumn the brass trees of Hollin Vale bear one impossible fruit. This year it is a key, and the orchard keeper\'s apprentice has three days to learn what it opens before the clockmakers\' guild comes to take it.'},
  {t:'Northbound Static', a:'Jonah Revel', c:['#0e2a3a','#1f5f7a','#9fe8ff'], pages:296, genre:'Science fiction', series:null, fmt:'PDF', pub:'Relay House', year:2026, moods:['tense','short'], sf:'Oswald', file:'northbound_static.pdf', mb:'5.1',
   blurb:'A night-shift radio operator on an arctic rail line starts picking up a broadcast from a train that was scrapped forty years ago. It is asking for the next station.'},
  {t:'Salt & Saffron', a:'Leila Moradi', c:['#7a2d12','#c4621d','#fff1d6'], pages:212, genre:'Cooking', series:null, fmt:'EPUB', pub:'Hearth & Table', year:2024, moods:['cozy'], sf:'Playfair Display', file:'Salt_and_Saffron.epub', mb:'18.3',
   blurb:'Ninety recipes from a family kitchen in Shiraz and a restaurant in Leeds, with the stories that travelled between them.'},
];
let sampleN = 0;
function fakePick() {
  while ($('#layer > .ov')) closeOv();
  const smp = SAMPLES[sampleN++ % SAMPLES.length];
  const steps = [['Reading the file', smp.fmt + ' · ' + smp.mb + ' MB · no DRM'], ['Found the cover and details inside', 'Title, author, ' + (smp.series ? 'series, ' : '') + 'description'], ['Matched by ISBN on Open Library', 'Filled in ' + smp.pages + ' pages, publisher and year'], ['Checked for duplicates', 'Not in your library yet']];
  const ov = sheet('Adding 1 book', `<div class="impfile">${ico('book', 22)}<span class="grow"><b>${esc(smp.file)}</b><br><span class="muted sm">${smp.mb} MB</span></span></div><div class="impsteps">${steps.map(([a, b]) => `<div class="st"><i></i><span><b>${a}</b><br><small class="muted">${b}</small></span></div>`).join('')}</div>`);
  const els = $$('.impsteps .st', ov); let k = 0;
  const tick = () => { if (!ov.isConnected) return; if (k > 0) els[k - 1].classList.replace('run', 'done'); if (k < els.length) { els[k].classList.add('run'); k++; setTimeout(tick, animOn() ? 520 : 150); } else setTimeout(() => ov.isConnected && reviewImport(ov, smp), 250); };
  tick();
}
const META_SRC = {openlibrary: 'Open Library', google: 'Google Books', isbn: 'ISBN lookup'};
const LANGS = ['English', 'Spanish', 'French', 'German', 'Japanese', 'Other'];
// Review screen after a file is added: edit anything, and check the details online before adding.
// Go to a page, then do something once the page has rendered (the route change would otherwise close a reader opened too early).
function goThen(h, fn) { if (location.hash === '#' + h) { route(); fn(); return; } addEventListener('hashchange', () => setTimeout(fn, 0), {once: true}); location.hash = h; }
function reviewImport(prev, smp) {
  closeOv(prev);
  const id = 900 + S.imported.length;
  const b = Object.assign({}, books[0], {id, t: smp.t, a: smp.a, c: smp.c, pages: smp.pages, prog: 0, rating: 0, genre: smp.genre, series: smp.series, fmt: smp.fmt, drm: false, pub: smp.pub, year: smp.year, moods: smp.moods, sf: smp.sf, blurb: smp.blurb, audio: false,
    size: smp.mb + ' MB', words: smp.pages * 270, added: new Date(), last: null, tags: [smp.genre.toLowerCase(), 'new', ...smp.moods], path: '~/Books/' + smp.a.split(' ').pop() + '/' + smp.file, src: 'From the book file', isbn: '978-1-' + (480000 + id * 37) + '-' + (id % 9) + '-' + (id % 7), lang: 'English', isNew: true});
  // where each detail came from: the file, an online source, or you
  b._src = {t: 'file', a: 'file', blurb: 'file', series: smp.series ? 'file' : null, pub: 'online', year: 'online', pages: 'online', isbn: 'file', c: 'file'};
  // book files often store the author as "Last, First"; an online check fixes that
  const nm = smp.a.split(' '); b.a = nm.length > 1 ? nm[nm.length - 1] + ', ' + nm.slice(0, -1).join(' ') : smp.a; b._realA = smp.a;
  b._file = {t: smp.t, a: b.a, blurb: smp.blurb};
  b._status = 'unread';
  const ov = sheet('Check the details', '<div id="impb"></div>', {foot: `<button class="btn" data-impadd="read">${ico('book', 18)}Add and start reading</button><button class="btn pri" data-impadd="add">Add to library</button>`});
  const srcTag = k => { const v = b._src[k]; return v ? `<small class="srct ${v === 'you' ? 'you' : v === 'file' ? '' : 'on'}">${v === 'file' ? 'from the file' : v === 'you' ? 'edited by you' : v === 'online' ? 'from ' + META_SRC[S.prefs.metaSrc || 'openlibrary'] : 'from ' + v}</small>` : ''; };
  const sync = () => $$('[data-imp]', ov).forEach(i => {
    const k = i.dataset.imp, v = i.value;
    if (k === 'status') b._status = v;
    else if (k === 'series') b.series = v.trim() ? [v.trim(), (b.series && b.series[1]) || 1] : null;
    else if (k === 'sno') { if (b.series) b.series[1] = +v || 1; }
    else if (k === 'year' || k === 'pages') b[k] = +v || b[k];
    else if (k === 'tagstr') b.tags = v.split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
    else b[k] = v;
  });
  const draw = () => {
    const online = Object.values(b._src).some(v => v && v !== 'file' && v !== 'you');
    $('#impb', ov).innerHTML = `<div class="imprev"><div class="ic">${cover(b)}${b._hiCover ? '<span class="pill hi">HD cover</span>' : ''}</div><div class="grow" style="display:grid;gap:8px">
      <label class="fl"><span>Title ${srcTag('t')}</span><input type="text" value="${esc(b.t)}" data-imp="t"></label><label class="fl"><span>Author ${srcTag('a')}</span><input type="text" value="${esc(b.a)}" data-imp="a"></label>
      <div class="pills">${b.series ? `<span class="pill">${esc(b.series[0])} #${b.series[1]}</span>` : ''}<span class="pill">${b.fmt}</span><span class="pill">${b.pages} pages</span><span class="pill">${b.year}</span><span class="pill" style="color:var(--ok)">${ico('check', 14)}No DRM</span></div></div></div>
      <div class="metacard ${online ? 'ok' : ''}">${ico('globe', 20)}<span class="grow"><b>${b._checked ? 'Checked on ' + (b._checked === 'isbn' ? 'ISBN lookup' : srcById(b._checked).n) : 'Details from the file, plus a quick ISBN match'}</b><small>${b._checked ? 'You picked which details to use. Look again any time.' : 'Search online to fill gaps, fix a wrong title or get a better cover. You pick what changes.'}</small></span><button class="btn sm ${b._checked ? 'ghost' : 'pri'}" data-impmeta>${ico('search', 16)}${b._checked ? 'Search again' : 'Check online'}</button></div>
      <label class="fl"><span>Description ${srcTag('blurb')}</span><textarea rows="4" data-imp="blurb">${esc(b.blurb)}</textarea></label>
      <details class="impmore"><summary>More details <small class="muted">series, publisher, year, ISBN, language, tags</small></summary>
        <div class="impgrid">
          <label class="fl wide"><span>Series ${srcTag('series')}</span><input type="text" value="${esc(b.series ? b.series[0] : '')}" placeholder="Not part of a series" data-imp="series"></label>
          <label class="fl"><span>Number</span><input type="number" min="1" value="${b.series ? b.series[1] : ''}" data-imp="sno"></label>
          <label class="fl wide"><span>Publisher ${srcTag('pub')}</span><input type="text" value="${esc(b.pub)}" data-imp="pub"></label>
          <label class="fl"><span>Year ${srcTag('year')}</span><input type="number" value="${b.year}" data-imp="year"></label>
          <label class="fl"><span>Pages ${srcTag('pages')}</span><input type="number" value="${b.pages}" data-imp="pages"></label>
          <label class="fl wide"><span>ISBN ${srcTag('isbn')}</span><input type="text" value="${esc(b.isbn)}" data-imp="isbn"></label>
          <label class="fl"><span>Language</span><select data-imp="lang">${LANGS.map(l => `<option ${l === b.lang ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <label class="fl full"><span>Tags <small class="muted">separate with commas</small></span><input type="text" value="${esc(b.tags.filter(t => t !== 'new').join(', '))}" data-imp="tagstr"></label>
        </div></details>
      <div class="row"><span class="grow">Category</span>${catSelect('data-imp="genre" style="width:auto"', b.genre)}</div>
      <div class="row"><span class="grow">Put it on</span><select data-imp="status" style="width:auto">${[['unread','Not started'],['reading','Currently reading'],['wish','Wishlist'],['finished','Finished']].map(([v, l]) => `<option value="${v}" ${b._status === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <p class="xs muted">The file is copied into its own folder in your library folder, with an info file next to it, so your library can be rebuilt after a reinstall. A search only sends the title, author or ISBN.</p>`;
  };
  draw();
  ov.addEventListener('input', e => { const k = e.target.dataset.imp; if (k && b._src[k] !== undefined && k !== 'status') { b._src[k] = 'you'; const t = e.target.closest('.fl'); const st = t && t.querySelector('.srct'); if (st) { st.className = 'srct you'; st.textContent = 'edited by you'; } } });
  ov.addEventListener('click', e => { if (e.target.closest('[data-impmeta]')) { sync(); metaSearch(b, () => draw()); } });
  ov.querySelector('.foot').onclick = e => {
    const btn = e.target.closest('[data-impadd]'); if (!btn) return;
    sync(); const v = b._status;
    if (v === 'reading') b.prog = .01; if (v === 'finished') { b.prog = 1; b.last = new Date(); } if (v === 'wish') b.wish = true;
    b.tags = [b.genre.toLowerCase(), 'new', ...b.tags.filter(t => t !== 'new' && t !== b.genre.toLowerCase())];
    b.src = b._checked ? 'From the book file, checked on ' + (b._checked === 'isbn' ? 'ISBN lookup' : srcById(b._checked).n) : 'From the book file';
    S.imported.push(b); if (S.demo === 'empty') S.demo = 'normal'; mk(); closeOv(ov);
    // Already reading it (in print or another app): set your place and the time you've spent before going on.
    if (v === 'reading') { goThen('book-' + id, () => progressSheet(b, {start: true, after: btn.dataset.impadd === 'read' ? () => openReader(b) : null})); return; }
    if (btn.dataset.impadd === 'read') { goThen('book-' + id, () => openReader(b)); toast(`“${b.t}” added. Enjoy!`); }
    else { go('book-' + id); toast(`“${b.t}” added to your library`, 'Show on shelf', () => { S.lib.layout = 'shelf'; S.lib.sv = 'all'; go('library'); }); }
  };
}
// Online lookup (simulated): search a source, pick the right match, then tick which details to use.
function metaSearch(b, done) {
  let src = S.prefs.srcOn[0] || 'open-library', q = b.t + ' ' + b.a, pick = null;
  const ov = sheet('Find details online', '<div id="msb"></div>', {center: true});
  // While a match is open, the close button goes back to the results instead of closing everything.
  ov.querySelector('[data-sclose]').onclick = () => { if (pick) { pick = null; search(); } else closeOv(ov); };
  ov.classList.add('metaov');
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k))); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(f).map(x => x.toString(16).padStart(2, '0')).join(''); };
  const extra = {openlibrary: ' Includes a map of the harbor city and a short afterword from the author.', google: ' A story about maps, memory and the places we choose to stay.', isbn: ''};
  const cands = () => {
    const isbn = src === 'isbn';
    const best = {t: b.t, a: b._realA || b.a, series: b.series || (b.t.length > 12 ? null : null), pub: b.pub, year: b.year, pages: b.pages + (src === 'google' ? 4 : 0), isbn: b.isbn, lang: 'English', blurb: b.blurb + (extra[src] || ''), tags: [b.genre.toLowerCase(), ...(b.moods || []), 'fiction'].slice(0, 4), c: [shade(b.c[0], 1.08), shade(b.c[1], 1.08), b.c[2]], hi: true, score: isbn ? 100 : 96, why: isbn ? 'Same ISBN as the file' : 'Title, author and ISBN match'};
    if (isbn) return [best];
    return [best,
      Object.assign({}, best, {pub: b.pub + ' (paperback)', year: b.year + 1, pages: b.pages + 14, isbn: b.isbn.replace(/\d$/, d => (+d + 3) % 10), c: [shade(b.c[0], .8), shade(b.c[1], .9), b.c[2]], hi: false, score: 81, why: 'Same book, a different edition'}),
      Object.assign({}, best, {t: b.t + ': A Companion', a: b._realA || b.a, pub: 'Fan Atlas Press', year: b.year + 2, pages: 96, blurb: 'Notes, maps and essays about ' + b.t + '.', isbn: '979-8-' + (300000 + b.id) + '-11-2', c: ['#3d4354', '#646c82', '#ffffff'], hi: false, score: 42, why: 'Only the title is close'})];
  };
  const resHTML = () => `<div class="brtools"><label class="search">${ico('search', 18)}<input id="mq" type="search" value="${esc(src === 'isbn' ? b.isbn : q)}" aria-label="${src === 'isbn' ? 'ISBN' : 'Title and author'}" placeholder="${src === 'isbn' ? 'ISBN' : 'Title and author'}"></label><button class="btn sm" data-mgo>Search</button></div>
    <div class="views" style="padding:8px 0" role="group" aria-label="Where to look">${[['isbn','By ISBN']].concat(S.prefs.srcOn.slice(0, 5).map(id => [id, srcById(id).n])).map(([k, l]) => `<button type="button" data-msrc="${k}" class="chip ${src === k ? 'on' : ''}" aria-pressed="${src === k}">${esc(l)}</button>`).join('')}<a class="chip" href="#prefs-sources" data-sclose4x>${ico('sliders', 14)}Sources</a></div>
    <div id="mres"><div class="msearching"><span class="spin"></span>Searching ${esc(src === 'isbn' ? 'by ISBN' : srcById(src).n)}…</div></div>
    <p class="xs muted" style="margin-top:12px">Only what's in the search box is sent. Change the default source in Settings › Library &amp; import.</p>`;
  const list = () => { const L = cands(); $('#mres', ov).innerHTML = `<p class="sm muted" style="margin:10px 0 6px">${L.length} result${L.length > 1 ? 's' : ''} on ${(src === 'isbn' ? 'ISBN lookup' : srcById(src).n)}</p>` + L.map((c, i) => `<button class="mcand" data-mpick="${i}">${cover(Object.assign({}, b, {t: c.t, a: c.a, c: c.c}), 'xs')}<span class="grow"><b>${esc(c.t)}</b><small>${esc(c.a)} · ${esc(c.pub)} · ${c.year} · ${c.pages} pages</small><small>${esc(c.why)}</small></span><span class="mscore ${c.score > 90 ? 'hi' : c.score > 70 ? 'mid' : ''}">${i === 0 ? 'Best match' : c.score + '% match'}</span></button>`).join(''); };
  const search = () => { $('#msb', ov).innerHTML = resHTML(); setTimeout(() => ov.isConnected && $('#mres', ov) && list(), animOn() ? 650 : 150); };
  const FIELDS = [['t', 'Title'], ['a', 'Author'], ['series', 'Series'], ['c', 'Cover'], ['blurb', 'Description'], ['pub', 'Publisher'], ['year', 'Year'], ['pages', 'Pages'], ['isbn', 'ISBN'], ['lang', 'Language'], ['tags', 'Subjects']];
  const show = (k, v) => k === 'series' ? (v ? v[0] + ' #' + v[1] : 'None') : k === 'c' ? '' : k === 'tags' ? v.join(', ') : k === 'blurb' ? (String(v).length > 90 ? '…' + String(v).slice(-90) : v) : String(v);
  const compare = c => {
    pick = c;
    $('#msb', ov).innerHTML = `<button class="btn sm ghost" data-mback>${ico('chevl', 16)}Back to results</button>
      <p class="sm muted" style="margin:10px 0 4px">Tick what to use from ${(src === 'isbn' ? 'ISBN lookup' : srcById(src).n)}. Anything you typed yourself starts unticked.</p>
      <div class="mcmp">${FIELDS.map(([k, l]) => {
        const now = k === 'c' ? null : b[k], nw = c[k], same = k === 'c' ? !c.hi : JSON.stringify(now) === JSON.stringify(nw), mine = b._src[k] === 'you';
        return `<label class="row mrow ${same ? 'same' : ''}"><input type="checkbox" data-mf="${k}" ${same || mine ? '' : 'checked'} ${same ? 'disabled' : ''}><span class="grow"><b>${l}</b>${mine ? ' <span class="pill warn">You typed this</span>' : ''}${same ? '<small>Same as now</small>' : k === 'c' ? `<span class="mcov">${cover(b, 'xs')}${ico('chevr', 16)}${cover(Object.assign({}, b, {c: c.c}), 'xs')}<small>Higher resolution cover, 1600 × 2400</small></span>` : `<small class="mnow">Now: ${esc(show(k, now))}</small><small class="mnew">New: ${esc(show(k, nw))}</small>`}</span></label>`;
      }).join('')}</div>
      <div class="mfoot"><button class="btn ghost" data-mnone>Keep everything</button><button class="btn pri" data-mapply>Use ticked details</button></div>`;
  };
  ov.addEventListener('click', e => {
    const t = e.target;
    if (t.closest('[data-msrc]')) { src = t.closest('[data-msrc]').dataset.msrc; return search(); }
    if (t.closest('[data-mgo]')) { const v = $('#mq', ov).value.trim(); if (src === 'isbn') b.isbn = v || b.isbn; else q = v || q; return search(); }
    if (t.closest('[data-mpick]')) return compare(cands()[+t.closest('[data-mpick]').dataset.mpick]);
    if (t.closest('[data-mback]')) { pick = null; return search(); }
    if (t.closest('[data-mnone]')) { closeOv(ov); b._checked = src; done(); return toast('Kept your details'); }
    if (t.closest('[data-mapply]')) {
      const ks = $$('[data-mf]', ov).filter(x => x.checked).map(x => x.dataset.mf);
      ks.forEach(k => { if (k === 'c') { b.c = pick.c; b._hiCover = true; } else b[k] = Array.isArray(pick[k]) ? pick[k].slice() : pick[k]; b._src[k] = (src === 'isbn' ? 'ISBN lookup' : srcById(src).n); });
      b._checked = src; closeOv(ov); done();
      toast(ks.length ? `Updated ${ks.length} detail${ks.length > 1 ? 's' : ''} from ${(src === 'isbn' ? 'ISBN lookup' : srcById(src).n)}` : 'Nothing changed');
    }
  });
  ov.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'mq') { e.preventDefault(); $('[data-mgo]', ov).click(); } });
  search();
}
function importFiles(files) {
  const names = [...files].map(f => f.name); while ($('#layer > .ov')) closeOv();
  S.demo = 'loading'; mk(); render();
  setTimeout(() => {
    names.forEach(n => S.imported.push(Object.assign({}, books[0], {id: 900 + S.imported.length, t: n.replace(/\.[^.]+$/, '').slice(0, 48) || 'Untitled', a: 'Unknown author', c: ['#3d4354', '#646c82', '#ffffff'], prog: 0, rating: 0, genre: 'Just added', series: null, fmt: (n.split('.').pop() || 'FILE').toUpperCase().slice(0, 4), moods: [], tags: ['new'], blurb: 'No description in the file yet. Look it up by ISBN or write your own.', src: 'No description in the file', audio: false, added: new Date(), sf: 'Inter'})));
    S.demo = 'normal'; mk(); render(); toast(names.length + ' book' + (names.length > 1 ? 's' : '') + ' added', 'Show', () => { S.lib.group = 'category'; go('library'); });
  }, 1500);
}

/* ---------- segmented controls ---------- */
function segChange(name, v, btn) {
  const ov = btn.closest('.ov');
  const mark = () => $$('button', btn.parentElement).forEach(b => { b.classList.toggle('on', b === btn); b.setAttribute('aria-pressed', b === btn); });
  const rr = () => { if (R.el) { buildReader(); } };
  switch (name) {
    case 'layout': S.lib.layout = v; save('lib'); return render();
    case 'frating': S.lib.f.rating = +v; save('lib'); return refreshFilters();
    case 'bmtab': return go(v === 'saved' ? 'bookmarks' : 'bookmarks-' + v);
    case 'per': return go(v === 'week' ? 'stats' : 'stats-' + v);
    case 'cite': S.cite = v; return render(true);
    case 'bmsize': S.draft.size = v; return render(true);
    case 'mode': S.theme = v; store.set('theme', v); applyLook(); mk(); return render(true);
    case 'spine': S.prefs.spine = v; save('prefs'); return render(true);
    case 'bgs': S.prefs.col.bg = v; save('prefs'); applyLook(); return mark();
    case 'sidest': S.prefs.col.side = v; save('prefs'); applyLook(); return mark();
    case 'turn': S.prefs.anim.turn = v; save('prefs'); mark(); return;
    case 'tspeed': S.prefs.anim.speed = v; save('prefs'); mark(); return;
    case 'ttsspeed': S.prefs.ttsSpeed = +v; save('prefs'); mark(); if (R.el) updateTTSUI(); return;
    case 'meta': S.prefs.metaSrc = v; save('prefs'); return mark();
    case 'slook': S.prefs.srcLook = v; save('prefs'); return mark();
    case 'sndtimer': R.snd.timer = v; return mark();
    case 'channel': S.prefs.channel = v; save('prefs'); toast(v === 'beta' ? 'You\'ll get beta updates (GitHub pre-releases)' : 'Back on the stable channel'); return mark();
    case 'lockkind': S.prefs.lockKind = v; save('prefs'); return render(true);
    case 'ralign': S.r.align = v; save('r'); return rr();
    case 'rview': return setView(v);
    case 'toastlvl': S.prefs.toasts = v; save('prefs'); return mark ? mark() : render(true);
    case 'pdfview': S.prefs.pdfView = v; save('prefs'); return render(true);
    case 'ofit': R.ofit = v; return rr();
    case 'ozoom': R.ozoom = +v; return rr();
    case 'brf': S.brF = v; mark(); return brFilter();
    case 'tap': S.r.tap = v; save('r'); refreshPanel(); return flashZones();
    case 'tz': S.r.tz = v; save('r'); mark(); return flashZones();
    case 'arrows': S.r.arrows = v; save('r'); return buildReader();
    case 'auto': R.auto = +v; clearInterval(R.autoH); if (R.auto) { if (S.r.layout !== 'scroll') { S.r.layout = 'scroll'; save('r'); buildReader(); } let acc = 0; R.autoH = setInterval(() => { const f = $('#flow', R.el); if (!f || document.hidden) return; acc += .45 * R.auto; if (acc >= 1) { f.scrollTop += Math.floor(acc); acc %= 1; } }, 40); toast('Auto-scroll on. Tap the page to show controls, set Off to stop.'); } return refreshPanel();
    case 'sleep': if (!R.tts) R.tts = {on: false, s: firstSentence(), w: 0}; R.tts.sleep = v === '0' ? 0 : v; updateTTSUI(); return toast(v === '0' ? 'Sleep timer off' : 'Sleep timer set');
    case 'gtype': ov._g.type = v; ov._g.amount = v === 'pages' ? 25 : v === 'chapters' ? 1 : 30; return ov._draw();
    case 'rmode': ov._r.mode = v; return ov._draw();
    case 'rstyle': ov._r.style = v; return ov._draw();
    case 'pentool': penCfg.tool = v; return mark();
    case 'pdraw': penCfg.stylusOnly = v === 'stylus'; R.el.classList.toggle('fingerdraw', !penCfg.stylusOnly); toast(penCfg.stylusOnly ? 'Only a stylus draws. Fingers and mouse turn pages and select text.' : 'Fingers and mouse draw now. Use the side arrows to turn pages.'); return mark();
    default: mark();
  }
}

/* ---------- clicks ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button, a, [data-book], [data-act], tr[data-book]');
  if (menuEl && !e.target.closest('.menu')) closeMenu();
  if (!t) return;
  const d = t.dataset;
  if (d.mk) { e.preventDefault(); if (d.mk === 'shape') { S.shape = d.v; store.set('shape', d.v); applyShapeFrame(); mk(); return; } if (d.mk === 'plat') { S.plat = d.v; store.set('plat', d.v); applyLook(); mk(); render(true); if (R.el) buildReader(); } if (d.mk === 'theme') { S.theme = d.v; store.set('theme', d.v); applyLook(); mk(); if (S.view === 'prefs') render(true); } if (d.mk === 'demo') { S.demo = d.v; mk(); render(); } return; }
  if (W && (d.w || d.wgo)) { if (d.w === 'close') return wClose(); if (d.w === 'pause') return wPause(!W.paused); if (W.skip) return; if (d.w === 'next') return W.i === WS.length - 1 ? wClose() : wShow(W.i + 1); if (d.w === 'prev') return wShow(W.i - 1); if (d.wgo) return wShow(0); }
  if (d.v && t.parentElement && t.parentElement.dataset.seg) return segChange(t.parentElement.dataset.seg, d.v, t);
  if (d.go) { e.preventDefault(); return go(d.go); }
  if (d.sv) { e.preventDefault(); S.lib.sv = d.sv; save('lib'); return go('library'); }
  if (d.book && !t.closest('.reader')) { e.preventDefault(); return openBook(+d.book, t); }
  if (d.read) { const from = t.closest('.cont') ? $('.cont .cv') : $('.bk .cvbox .cv'); return openRead(+d.read, from); }
  if (d.listen) return openReader(byId(d.listen), {listen: true});
  if (d.author) { S.lib.q = d.author; S.lib.sv = 'all'; save('lib'); return go('library'); }
  if (d.f) { const a = S.lib.f[d.f]; const i = a.indexOf(d.v); i < 0 ? a.push(d.v) : a.splice(i, 1); save('lib'); return refreshFilters(); }
  if (d.unf) { const f = S.lib.f; if (d.unf === 'q') S.lib.q = ''; else if (d.unf === 'rating') f.rating = 0; else if (d.unf === 'drm' || d.unf === 'audio') f[d.unf] = false; else f[d.unf] = f[d.unf].filter(x => x !== d.v); save('lib'); return render(); }
  if (d.sortcol) { if (S.lib.sort === d.sortcol) S.lib.dir *= -1; else { S.lib.sort = d.sortcol; S.lib.dir = 1; } save('lib'); return render(); }
  if (d.rate) { const b = byId(d.id); b.rating = b.rating === +d.rate ? 0 : +d.rate; render(true); return toast(b.rating ? `Rated ${b.rating} star${b.rating > 1 ? 's' : ''}` : 'Rating cleared'); }
  if (d.share) return shareSheet(+d.share);
  if (d.edit) return editSheet(+d.edit);
  if (d.savemeta) { const b = byId(d.savemeta); b.t = $('#e-t').value || b.t; b.a = $('#e-a').value || b.a; b.genre = $('#e-g').value || b.genre; b.blurb = $('#e-bl').value; b.src = 'Written by you'; b.tags = $('#e-tags').value.split(',').map(x => x.trim()).filter(Boolean); const s = $('#e-s').value.trim(); b.series = s ? [s, +$('#e-n').value || 1] : null; closeOv(); render(true); return toast('Details saved. Shared copies carry your edits.'); }
  if (d.sendto) { closeOv(); return toast(`Sent to ${d.sendto}. They'll see it next time they open FluidLibrary.`); }
  if (d.thm) { S.prefs.appTheme = d.thm; Object.assign(S.prefs.col, {tint: null, acc: null, acc2: null, strength: null}); if (d.tm) { S.theme = d.tm; store.set('theme', d.tm); } mk(); save('prefs'); applyLook(); return render(true); }
  if (d.delthm) { S.prefs.myThemes = S.prefs.myThemes.filter(t => t.id !== d.delthm); if (S.prefs.appTheme === d.delthm) S.prefs.appTheme = 'library'; save('prefs'); applyLook(); toast('Theme deleted'); return render(true); }
  if (d.jump !== undefined && R.el && R.side) { let n = 0, k = 0; const ps = CH.map(p => Array.isArray(p) ? 0 : p.split(/\s+/).length); while (k < ps.length && n + ps[k] <= +d.jump) { n += ps[k]; k++; } const el = $(`.sbpane.l [data-p="${k}"]`, R.el) || $(`.sbbody[data-sb=l] [data-p="${k}"]`, R.el); if (el) { el.scrollIntoView({block: 'center', behavior: animOn() ? 'smooth' : 'auto'}); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1400); } return; }
  if (d.bookr) { delete S.bookR[d.bookr]; store.set('bookR2', S.bookR); toast('Back on your defaults'); if (R.el) { if (R.b.id == d.bookr) { loadBookR(R.b); buildReader(); } return refreshGlobal(); } return render(true); }
  if (d.colreset) { S.prefs.col[d.colreset] = null; save('prefs'); applyLook(); return render(true); }
  if (d.sync) { S.prefs.sync = d.sync; save('prefs'); render(true); return toast(d.sync === 'off' ? 'Sync off. Everything stays on this device.' : 'Sync target changed'); }
  if (d.preset) { S.draft.preset = d.preset; return render(true); }
  if (d.editdesign) { S.draft = clone(design(d.editdesign)); return go('bookmarks-designer'); }
  if (d.defdesign) { S.defDesign = d.defdesign; save('defDesign'); render(true); return toast('New bookmarks and shelf ribbons use this design'); }
  if (d.designmore) return menu(t, mItems([['dup','Duplicate','copy'],['print','Print','dl'],['del','Delete','trash']]), v => { const dz = design(d.designmore); if (v === 'dup') { S.designs.push(Object.assign(clone(dz), {id: uid(), name: dz.name + ' copy'})); save('designs'); render(true); } if (v === 'print') printSheet(dz); if (v === 'del') { if (S.designs.length < 2) return toast('Keep at least one design'); S.designs = S.designs.filter(x => x.id !== dz.id); if (S.defDesign === dz.id) S.defDesign = S.designs[0].id; save('designs', 'defDesign'); render(true); toast('Design deleted'); } });
  if (d.bmmore) return menu(t, mItems([['open','Open at this page','book'],['note','Edit note','edit'],['style','Change design','bm'],['del','Remove','trash']]), v => { const m = S.bms.find(x => x.id === d.bmmore); if (v === 'open') goBm(m); if (v === 'note') { const n = prompt2(m); } if (v === 'style') { m.design = S.designs[(S.designs.findIndex(x => x.id === m.design) + 1) % S.designs.length].id; save('bms'); render(true); } if (v === 'del') { S.bms = S.bms.filter(x => x !== m); save('bms'); render(true); toast('Bookmark removed', 'Undo', () => { S.bms.push(m); save('bms'); render(true); }); } });
  if (d.gobm) return goBm(S.bms.find(x => x.id === d.gobm));
  if (d.gday) { const g = t.closest('.ov')._g, i = +d.gday; g.days = g.days.includes(i) ? g.days.filter(x => x !== i) : [...g.days, i]; return t.closest('.ov')._draw(); }
  if (d.rday) { const r = t.closest('.ov')._r, i = +d.rday; r.days = r.days.includes(i) ? r.days.filter(x => x !== i) : [...r.days, i]; return t.closest('.ov')._draw(); }
  if (d.radd !== undefined) { const ov = t.closest('.ov'); ov._r.times.push('12:30'); return ov._draw(); }
  if (d.rdel) { const ov = t.closest('.ov'); ov._r.times.splice(+d.rdel, 1); return ov._draw(); }
  if (d.copy || d.copytext) { const txt = d.copytext || $('#' + d.copy).textContent; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied'), () => toast('Copying is blocked in this preview; select the text instead')); return; }
  if (d.pal) return;
  if (t.closest('.reader') && readerClick(t, d, e)) return;
  if (d.act) { e.preventDefault(); return act(d.act, t); }
  if (t.id === 'flash' || t.closest('#flash')) { const f = $('#flash .fin'); f.style.transform = f.style.transform ? '' : 'rotateY(180deg)'; }
});
function prompt2(m) {
  const ov = sheet('Bookmark note', `<textarea id="bmn" rows="3" autofocus>${esc(m.note)}</textarea>`, {center: true, foot: '<button class="btn pri" data-bmsave>Save</button>'});
  ov.querySelector('[data-bmsave]').onclick = () => { m.note = $('#bmn').value; save('bms'); closeOv(ov); render(true); };
}
function goBm(m) { const b = byId(m.book); openReader(b); if (b.fmt !== 'CBZ') setTimeout(() => { if (S.r.layout !== 'scroll') setPage(Math.min(R.pages - 1, m.page % R.pages)); drawInk(); toast('Opened at your bookmark: ' + m.where); }, 80); }
function readerClick(t, d, e) {
  if (d.r) {
    const r = d.r;
    if (r === 'close') { closeReader(); return true; }
    if (r === 'toc') { tocSheet(); return true; }
    if (r === 'search') { if (!hasText(R.b)) { const o = sheet('Search in this book', noText('Search'), {center: true}); return true; } searchSheet(); return true; }
    if (r === 'bm') { const ex = S.bms.find(m => m.book === R.b.id && m.page === R.page); if (ex) { S.bms = S.bms.filter(m => m !== ex); save('bms'); toast('Bookmark removed'); } else { const m = {id: uid(), book: R.b.id, page: R.page, where: R.b.fmt === 'CBZ' ? `Page ${R.cpage + 1}` : `Chapter 2 · page ${R.page + 1} of ${R.pages}`, note: '', design: S.defDesign, at: 'Today'}; S.bms.push(m); save('bms'); toast(`Bookmarked page ${R.page + 1}`, 'Add a note', () => prompt2(m)); } posUI(R.pages > 1 ? R.page / (R.pages - 1) : 0); refreshPanel(); return true; }
    if (r === 'more') { menu(t, mItems([['bms','Bookmarks','bm'],['place','Edit progress and time','edit'],['about','About this book','info'],['details','Book page','book'],['share','Share','share'],['side','Side by side','layers'],['recap','Recap so far','spark'],['eink','E-ink mode','sun'],['shortcuts','Keyboard shortcuts','key']]), v => { if (v === 'bms') bmSheet(); if (v === 'place') progressSheet(R.b); if (v === 'about') aboutSheet(); if (v === 'details') { const id = R.b.id; closeReader(true); go('book-' + id); } if (v === 'share') shareSheet(R.b.id); if (v === 'side') { if (R.side) { R.side = null; buildReader(); } else sidePicker(); } if (v === 'recap') recapSheet(); if (v === 'eink') { S.prefs.eink = !S.prefs.eink; save('prefs'); buildReader(); } if (v === 'shortcuts') keysSheet(); }); return true; }
    if (r === 'prev' || r === 'next') { if (t.classList.contains('tapnav')) { if (S.r.tap === 'off') return true; if (S.r.tap === 'next') { turn(1); return true; } } turn(r === 'next' ? 1 : -1); return true; }
    if (r === 'cl' || r === 'cr') { const rtl = R.cdir === 'rtl'; turn((r === 'cr') !== rtl ? 1 : -1); return true; }
  }
  if (d.q) {
    const q = d.q;
    if (q === 'close') { R.panel = false; buildReader(); return true; }
    if (q === 'pen') { R.pen = !R.pen; buildReader(); if (R.pen) toast(penCfg.stylusOnly ? 'Draw with your stylus. Fingers still turn pages and select text.' : (S.plat === 'phone' || S.plat === 'tablet' ? 'Draw with your finger. Use the arrows at the sides to turn pages.' : 'Draw with your mouse. Use the arrows at the sides or the keyboard to turn pages.')); return true; }
    if (q === 'full') { R.immersive = true; R.panel = false; buildReader(); toast('Tap the middle of the page to bring the controls back'); return true; }
    if (R.panel && R.ptab === q) R.panel = false; else { R.panel = true; R.ptab = q; }
    buildReader(); return true;
  }
  if (d.ptab) { R.ptab = d.ptab; const p = $('.rpanel', R.el); p.outerHTML = panelHTML(); $$('.qb', R.el).forEach(b => b.classList.toggle('on', b.dataset.q === R.ptab)); return true; }
  if (d.opt) {
    const v = d.v;
    if (d.opt === 'layout') { S.r.layout = v; save('r'); buildReader(); return true; }
    if (d.opt === 'turn') { S.prefs.anim.turn = v; save('prefs'); refreshPanel(); turn(1); return true; }
    if (d.opt === 'focus') { S.r.bionic = v === 'bionic'; S.r.focus = v; save('r'); R.focus = v === 'guide' ? 'guide' : null; buildReader(); if (v === 'rsvp') { R.focus = 'rsvp'; rsvp(); } if (v === 'tele') { R.focus = 'tele'; tele(); } return true; }
    if (d.opt === 'cdir') { R.cdir = S.r.cdir = v; save('r'); buildReader(); return true; }
    if (d.opt === 'cmode') { R.cmode = S.r.cmode = v; save('r'); buildReader(); if (v === 'panel') zoomPanel(0); return true; }
  }
  if (d.rt) { if (d.rt === 'eink') { S.prefs.eink = true; } else { S.prefs.eink = false; S.r.theme = d.rt; } save('r', 'prefs'); R.el.className = readerClasses(); refreshPanel(); return true; }
  if (d.fs) { S.r.fs = Math.max(13, Math.min(32, S.r.fs + +d.fs)); save('r'); liveR(); refreshPanel(); return true; }
  if (d.hlc) { const ctx = $('.selbar', R.el)._ctx; const h = addHl(ctx, d.hlc === 'ul' ? 'y' : d.hlc, d.hlc === 'ul' ? 'ul' : 'hl'); refreshPanel(); toast('Highlighted', 'Undo', () => { S.hl = S.hl.filter(x => x !== h); save('hl'); applyHl(); refreshPanel(); }); return true; }
  if (d.sa) {
    const ctx = $('.selbar', R.el)._ctx;
    if (d.sa === 'note') noteSheet(addHl(ctx, 'y'));
    if (d.sa === 'copy') { navigator.clipboard && navigator.clipboard.writeText(ctx.text).catch(() => {}); closeSelbar(); toast('Copied'); }
    if (d.sa === 'define') wordBar($(`.w[data-i="${ctx.a}"]`, R.el));
    if (d.sa === 'translate') { const s = $('.selbar', R.el); s.insertAdjacentHTML('afterbegin', `<div class="def"><b style="color:#fff">Spanish</b> · ${esc(ctx.d ? ctx.d[2] : 'La luz no cayó donde debía.')}<br><span style="opacity:.7">Offline translation (sample)</span></div>`); }
    if (d.sa === 'quote') { closeSelbar(); quoteSheet(ctx.text || hlText(ctx)); }
    if (d.sa === 'find') { closeSelbar(); searchSheet(); setTimeout(() => { const i = $('#bsq'); if (i) { i.value = ctx.text.split(' ')[0]; i.dispatchEvent(new Event('input')); } }, 50); }
    if (d.sa === 'sentence') { const s = $(`.w[data-i="${ctx.a}"]`, R.el).closest('.s'); const rg = document.createRange(); rg.selectNodeContents(s); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(rg); const r = selRange(); r && selectionBar(r); }
    if (d.sa === 'vocab') { const v = store.get('vocab', null) || []; v.push([ctx.word.toLowerCase(), ctx.d ? ctx.d[1] : 'Definition added when online', R.b.t, false]); store.set('vocab', v); closeSelbar(); toast(`Added “${ctx.word}” to your vocabulary`); }
    if (d.sa === 'ask') { closeSelbar(); recapSheet('Who or what is ' + ctx.word + '?'); }
    return true;
  }
  if (d.recolor || d.hs) {
    const h = $('.selbar', R.el)._ctx.h;
    if (d.recolor) { h.color = d.recolor; save('hl'); applyHl(); hlBar(h, $('.selbar', R.el).getBoundingClientRect()); closeSelbar(); toast('Color changed'); }
    if (d.hs === 'style') { h.style = h.style === 'ul' ? 'hl' : 'ul'; save('hl'); applyHl(); closeSelbar(); }
    if (d.hs === 'note') { closeSelbar(); noteSheet(h); }
    if (d.hs === 'copy') { navigator.clipboard && navigator.clipboard.writeText(hlText(h)).catch(() => {}); closeSelbar(); toast('Copied'); }
    if (d.hs === 'quote') { closeSelbar(); quoteSheet(hlText(h)); }
    if (d.hs === 'del') { S.hl = S.hl.filter(x => x !== h); save('hl'); applyHl(); closeSelbar(); refreshPanel(); toast('Highlight removed', 'Undo', () => { S.hl.push(h); save('hl'); applyHl(); refreshPanel(); }); }
    refreshPanel(); return true;
  }
  if (d.tts) {
    if ((d.tts === 'back' || d.tts === 'fwd') && !R.tts) R.tts = {on: false, s: firstSentence(), w: 0, sleep: 0};
    if (d.tts === 'toggle') { if (!R.tts || !R.tts.on) { startTTS(); } else { R.tts.on = false; clearTimeout(R.tts.h); R.tts.w = Math.max(0, R.tts.w - 1); showTTSPos(true); } }
    if (d.tts === 'back') { if (R.tts.w > 1) R.tts.w = 0; else R.tts.s = Math.max(0, R.tts.s - 1); R.tts.w = 0; clearTimeout(R.tts.h); showTTSPos(true); if (R.tts.on) R.tts.h = setTimeout(ttsStep, 350); }
    if (d.tts === 'fwd') { R.tts.s++; R.tts.w = 0; clearTimeout(R.tts.h); showTTSPos(true); if (R.tts.on) R.tts.h = setTimeout(ttsStep, 350); }
    if (d.tts === 'stop') { stopTTS(); R.tts = null; }
    updateTTSUI(); return true;
  }
  if (d.pc) { penCfg.color = d.pc; $$('.pentools .cdot', R.el).forEach(b => b.classList.toggle('on', b === t)); return true; }
  if (d.pu !== undefined) { inkUndo(); return true; }
  if (d.pclear !== undefined) { inkClearPage(); return true; }
  if (d.inkgo) { if (d.inkgo[0] === 'c') { R.cpage = +d.inkgo.slice(1); R.panel = false; buildReader(); } else { setPage(+d.inkgo.slice(1)); drawInk(); R.panel = false; buildReader(); } return true; }
  if (d.gohl) { const h = S.hl.find(x => x.id === d.gohl); if (phone()) { R.panel = false; buildReader(); setTimeout(() => jumpTo(h.a), 60); } else jumpTo(h.a); return true; }
  if (d.delhl) { const h = S.hl.find(x => x.id === d.delhl); S.hl = S.hl.filter(x => x !== h); save('hl'); applyHl(); refreshPanel(); toast('Highlight removed', 'Undo', () => { S.hl.push(h); save('hl'); applyHl(); refreshPanel(); }); return true; }
  if (d.delbm) { S.bms = S.bms.filter(x => x.id !== d.delbm); save('bms'); refreshPanel(); posUI(R.pages > 1 ? R.page / (R.pages - 1) : 0); return true; }
  if (d.panel !== undefined) { if (e && e.detail >= 2 && Date.now() - (R.noClick || 0) > 450) { R.immersive = false; R.el.classList.remove('immersive'); zoomPanel(+d.panel); } return true; }
  return false;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ch],[data-jump]'); if (!b) return;
  closeOv(); if (b.dataset.ch) { const i = +b.dataset.ch; if (i === 2) jumpTo(words().indexOf('Morning')); else if (i === 1) jumpTo(0); else toast('This sample only has chapters 2 and 3'); } else jumpTo(+b.dataset.jump);
});
function liveR() {
  if (!R.el) return; const r = S.r;
  Object.entries({'--fs': r.fs + 'px', '--lh': r.lh, '--mx': r.mx + '%', '--ps': r.ps + 'em', '--ls': r.ls + 'em', '--ti': r.ti + 'em', '--mw': r.mw + 'px'}).forEach(([k, v]) => R.el.style.setProperty(k, v));
  clearTimeout(R.lt); R.anchor = anchorWord(); R.lt = setTimeout(() => { layoutPages(); applyHl(); }, 60);
}

/* ---------- actions ---------- */
function act(a, t) {
  const id = t.dataset.id ? +t.dataset.id : null;
  const A = {
    palette, goal: goalSheet, reminders: remSheet, wrapped, howshare: howShare, import: importSheet, fakepick: fakePick, scan: () => scanStart(), scanresume: () => scanOpen(t.dataset.sid), scandel: () => scanDel(t.dataset.sid), filters: filtersSheet, keys: keysSheet,
    fav: () => { const b = byId(id); b.fav = !b.fav; render(true); toast(b.fav ? 'Added to favorites' : 'Removed from favorites'); },
    acceptshare: () => toast('“Paper Moths” added with Juno\'s notes', 'Open', () => go('book-12')),
    retry: () => { S.demo = 'normal'; mk(); render(); toast('Synced. 3 changes sent, 1 received.'); },
    cancelimport: () => { S.demo = 'normal'; mk(); render(); toast('Import stopped. 4 books were added.'); },
    sortmenu: () => menu(t, mItems(['Sort by', ...SORTS.map(s => [s[0], s[1]]), '-', 'Order', ['asc', S.lib.sort === 'title' || S.lib.sort === 'author' ? 'A to Z' : 'Low to high'], ['desc', S.lib.sort === 'title' || S.lib.sort === 'author' ? 'Z to A' : 'High to low']], S.lib.sort) + `<style>.menu [data-v="${S.lib.dir > 0 ? 'asc' : 'desc'}"]{color:var(--acc);font-weight:600}</style>`, v => { if (v === 'asc' || v === 'desc') S.lib.dir = v === 'asc' ? 1 : -1; else { S.lib.sort = v; S.lib.dir = ['added','last','prog','rating'].includes(v) ? -1 : 1; } save('lib'); render(); }),
    groupmenu: () => menu(t, mItems(['Group shelves by', ...GROUPS.map(g => [g[0], g[1]])], S.lib.group), v => { S.lib.group = v; save('lib'); render(); }),
    clearf: () => { S.lib.f = clone(D.lib.f); S.lib.q = ''; save('lib'); while ($('#layer > .ov')) closeOv(); render(); },
    newshelf: () => { const ov = sheet('New shelf', `<label class="fld"><span>Name</span><input type="text" autofocus placeholder="Summer reads"></label><h3 style="margin-top:16px">Fill it</h3>${seg('shelfkind', [['hand','I\'ll add books'],['smart','Automatically']], 'smart', true)}<p class="muted sm">Smart shelves use your current filters: ${fCount() ? fCount() + ' active' : 'none yet'}. Change them any time.</p>`, {foot: '<button class="btn pri" data-mkshelf>Create shelf</button>'}); ov.querySelector('[data-mkshelf]').onclick = () => { closeOv(ov); toast('Shelf created'); }; },
    libby: () => toast('Opens your library app (simulated)'), pricealert: () => toast('Price alert updated'),
    select: () => toast('Select mode: tick books, then tag, move to a shelf, share or remove them together'),
    bookmore: () => menu(t, mItems([['fin','Mark as finished','check'],['shelf','Add to a shelf','lib'],...(byId(id).fmt === 'PDF' ? [['scanadd','Add scanned pages','cam']] : []),['loc','Show file in folder','folder'],['conv','Convert to EPUB','refresh'],'-',['rm','Remove from library','trash']]), v => { const b = byId(id); if (v === 'scanadd') return scanStart({target: b.id}); if (v === 'fin') { b.prog = 1; b.last = new Date(); render(true); toast('Marked as finished'); } if (v === 'rm') { toast('Moved to Recently removed', 'Undo', () => toast('Restored')); go('library'); } if (v === 'loc') folderSheet(b); if (v === 'conv') toast('Converting in the background. The original stays.'); if (v === 'shelf') toast('Added to Cozy reads'); }),
    statusmenu: () => menu(t, mItems([['0','Not started'],['r','Reading'],['1','Finished'],['p','Paused'],['dnf','Did not finish']], ''), v => { const b = byId(id); b.prog = v === '0' ? 0 : v === '1' ? 1 : v === 'r' ? (b.prog > 0 && b.prog < 1 ? b.prog : .01) : b.prog; render(true); toast('Status updated'); }),
    bookdesign: () => menu(t, mItems(['Bookmark design for this book', ...S.designs.map(x => [x.id, x.name, 'bm'])], S.defDesign), v => toast(`This book now uses “${design(v).name}”`)),
    isbn: () => fetchMeta(id), fetchmeta: () => fetchMeta(id), applymeta: () => { closeOv(); toast('Details updated from Open Library'); },
    covers: () => toast('Found 6 covers on Open Library (simulated)'),
    exportmd: () => { const b = byId(id), hs = S.hl.filter(h => h.book === b.id); sheet('Export notes', `<pre id="mdx"># ${esc(b.t)}\n*${esc(b.a)}*\n\n${hs.map(h => `> ${esc(hlText(h))}\n${h.note ? '\n' + esc(h.note) + '\n' : ''}`).join('\n')}</pre><p class="muted sm">The app saves this as a .md file, or sends it to Obsidian, Logseq or Notion.</p>`, {center: true, foot: '<button class="btn pri" data-copy="mdx">Copy Markdown</button>'}); },
    copylink: () => toast('Link copied (sample)'),
    newdesign: () => { S.draft = {id: null, name: 'New design', preset: 'botanic', c1: '#2e4a1e', c2: '#f0f5d8', text: 'Chapter & verse', font: 'Cinzel', hole: true, qr: false, size: '2x6'}; go('bookmarks-designer'); },
    savedesign: () => { const d = S.draft; if (d.id && S.designs.some(x => x.id === d.id)) S.designs = S.designs.map(x => x.id === d.id ? clone(d) : x); else { d.id = uid(); S.designs.push(clone(d)); } save('designs'); toast('Design saved', 'See all', () => go('bookmarks-designs')); },
    defdraft: () => { act('savedesign', t); S.defDesign = S.draft.id; save('defDesign'); toast('Saved and set as your default'); },
    printbm: () => printSheet(), fakeprint: () => toast('In the app this saves a print-ready PDF'),
    fromcover: () => menu(t, mItems(['Use colors from', ...allBooks().slice(0, 10).map(b => [b.id, b.t])]), v => { const b = byId(v); Object.assign(S.draft, {c1: b.c[0], c2: b.c[2], preset: 'cover'}); render(true); }),
    again: () => { S.fi = (S.fi || 0) + 1; render(true); }, gotit: () => { S.fi = (S.fi || 0) + 1; render(true); toast('Nice. You\'ll see it again in 4 days.'); },
    rdefault: () => { Object.assign(S.rDef, clone(S.r)); store.set('r', S.rDef); delete S.bookR[R.b.id]; store.set('bookR2', S.bookR); refreshPanel(); toast('These are now your defaults for every book'); },
    rbookreset: () => { delete S.bookR[R.b.id]; store.set('bookR2', S.bookR); S.r = clone(S.rDef); R.cdir = S.r.cdir; R.cmode = S.r.cmode; R.focus = S.r.focus === 'guide' ? 'guide' : null; buildReader(); toast('This book is back on your defaults'); },
    rsetdef: () => rGlobalSheet(),
    rglobal: () => rGlobalSheet(),
    rgoset: () => { while ($('#layer > .ov')) closeOv(); if (R.el) closeReader(); go('prefs-reading'); },
    ocr: () => ocrSheet(), totext: () => setView('text'),
    bookrpage: () => { while ($('#layer > .ov')) closeOv(); if (R.el) closeReader(true); go('prefs-bookr'); },
    bropen: () => openReader(byId(id)),
    bookrall: () => { S.bookR = {}; store.set('bookR2', S.bookR); toast('Every book now uses your defaults'); if (R.el) { loadBookR(R.b); buildReader(); return refreshGlobal(); } render(true); },
    audiobook: () => toast('Switched to the audiobook at 1:42:10, the same spot. Switch back any time.'),
    recap: () => recapSheet(), pick2: () => sidePicker(),
    sideoff: () => { R.side = null; buildReader(); toast('Side by side is off'); },
    sbswap: () => { R.side.swap = !R.side.swap; buildReader(); },
    sblink: () => { R.side.link = !R.side.link; const b = $('[data-act=sblink]', R.el); if (b) { b.classList.toggle('on', R.side.link); b.setAttribute('aria-pressed', R.side.link); b.innerHTML = ico(R.side.link ? 'link' : 'unlink', 15); } toast(R.side.link ? 'The panes scroll together' : 'Each pane scrolls on its own'); },
    findtr: () => toast('Searching your library and OPDS catalogs for other translations…'),
    wshare: () => toast('Share card ready (simulated)'), wsave: () => toast('In the app this saves an image'),
    shufflecol: () => { const h = Math.random() * 360, sp = [150, 40, 200, -50][Math.floor(Math.random() * 4)]; Object.assign(S.prefs.col, {tint: hsl2hex(h, 70, 52), acc: hsl2hex(h + 8, 78, 44), acc2: hsl2hex(h + sp, 80, 56), strength: 100 + Math.round(Math.random() * 6) * 10}); save('prefs'); applyLook(); render(true); toast('New colors. Save them as your own theme if you like them.'); },
    savetheme: () => { const {t, tint, acc, acc2, k} = colors(); const n = 'My theme ' + ((S.prefs.myThemes || []).length + 1); const id = 'my' + uid(); S.prefs.myThemes = (S.prefs.myThemes || []).concat([{id, n, tint, acc: acc[0], accD: acc[1], acc2, k: Math.round(k * 100), wood: S.prefs.col.wood === 'theme' ? t.wood : S.prefs.col.wood}]); S.prefs.appTheme = id; Object.assign(S.prefs.col, {tint: null, acc: null, acc2: null, strength: null}); save('prefs'); applyLook(); render(true); toast(`Saved as “${n}”. It syncs to your other devices.`); },
    copytheme: () => { const {tint, acc, acc2, k} = colors(); const code = 'FLT1:' + btoa(JSON.stringify({tint, acc: acc[0], acc2, k: Math.round(k * 100), bg: S.prefs.col.bg, side: S.prefs.col.side})); if (navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {}); toast('Theme code copied. Paste it in Settings › Appearance on any device, or send it to a friend.'); },
    resetcol: () => { const keep = {hl: S.prefs.col.hl, page: S.prefs.col.page, pageInk: S.prefs.col.pageInk}; S.prefs.col = Object.assign(clone(D.prefs.col), keep); save('prefs'); applyLook(); render(true); toast('Back to the theme\'s own colors'); },
    resethl: () => { S.prefs.col.hl = clone(D.prefs.col.hl); save('prefs'); applyLook(); render(true); },
    allanimoff: () => { Object.assign(S.prefs.anim, {lift: false, open: false, hover: false, turn: 'none'}); save('prefs'); applyLook(); render(true); toast('All book animations are off'); },
    dldict: () => toast('Downloading in the background'), addfolder: () => toast('Opens your system folder picker'),
    calibre: () => toast('Found a Calibre library: 214 books in 37 series. Importing in the background.'), opds: () => toast('Add a catalog address, like Standard Ebooks'),
    isbnscan: () => toast('Opens the camera to scan a barcode'), addfriend: () => linkSheet('qr'), revoke: () => toast('Access removed right away'),
    testconn: () => toast(S.demo === 'error' ? 'Sign-in failed: check your app password' : 'Reached the server · signed in · encryption OK'),
    selfhost: () => sheet('Run your own server', `<p class="sm">One small container serves sync, backups and the web app.</p><pre id="dk">docker run -d --name fluidlibrary \\\n  -p 7800:7800 -v fluidlibrary:/data \\\n  --memory 128m ghcr.io/lin8x/fluidlibrary</pre><p class="muted sm">Also available: compose.yaml, Portainer stack, Unraid, TrueNAS and CasaOS templates, .deb/.rpm with a systemd service, and a Windows service.</p>`, {center: true, foot: '<button class="btn" data-copy="dk">Copy</button>'}),
    adddest: () => toast('Pick S3, WebDAV, SFTP, SMB, Google Drive, OneDrive, Dropbox or a folder'), backupnow: () => toast('Backing up… 214 MB, encrypted'), restore: () => toast('Choose a backup to check first'),
    linkqr: () => linkSheet('qr'), linknear: () => linkSheet('near'), linktype: () => linkSheet('type'), nothis: () => { closeOv(); toast('Ignored'); }, linkok: () => { closeOv(); toast('Linked. Your library starts syncing.'); },
    setpin: pinSheet, diag: () => toast('Diagnostics copied, without any titles or notes'), dysfont: () => { S.r.font = 'Atkinson Hyperlegible'; save('r'); toast('Reader font set to Atkinson Hyperlegible'); },
    checkupd: () => { toast('Checking…'); setTimeout(() => toast('You have the latest version (simulated)'), 900); }, verify: () => toast('Opens docs/verify.md'), notes: () => toast('Opens the release notes'), licenses: () => toast('Opens the license list'),
  };
  (A[a] || (() => {}))();
}

/* ---------- inputs ---------- */
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'gq') { S.lib.q = t.value; save('lib'); if (S.view !== 'library') { go('library'); } else render(); const q = $('#gq'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } return; }
  if (t.id === 'brq') { S.brQ = t.value; brFilter(); return; }
  if (t.id === 'setq') { S.setQ = t.value; render(true); const q = $('#setq'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); return; }
  if (d.gs !== undefined) { S.lib.gs = +t.value; save('lib'); $$('.grid').forEach(g => g.style.setProperty('--gs', t.value + 'px')); return; }
  if (d.rs) { const k = d.rs; S.r[k] = k === 'font' ? t.value : +t.value; save('r'); const o = t.parentElement.querySelector('output'); if (o) o.textContent = t.value + ({fs: 'px', mx: '%', ps: 'em', ti: 'em', ls: 'em', mw: 'px'}[k] || ''); if (k === 'font') buildReader(); else liveR(); return; }
  if (d.bm) { S.draft[d.bm] = t.value; const p = $('#bmprev'); if (p) p.innerHTML = bmSvg(S.draft); return; }
  if (d.col) { S.prefs.col[d.col] = t.value; const hx = t.parentElement.querySelector('[data-colhex]'); if (hx) hx.value = t.value; save('prefs'); applyLook(); return; }
  if (d.colhex) { if (/^#[0-9a-f]{6}$/i.test(t.value)) { S.prefs.col[d.colhex] = t.value; const ci = t.parentElement.querySelector('[data-col]'); if (ci) ci.value = t.value; save('prefs'); applyLook(); } return; }
  if (d.colr) { S.prefs.col[d.colr] = +t.value; t.parentElement.querySelector('output').textContent = t.value + '%'; save('prefs'); applyLook(); return; }
  if (d.colhl) { S.prefs.col.hl[d.colhl] = t.value; save('prefs'); applyLook(); return; }
  if (d.g) { const ov = t.closest('.ov'); ov._g[d.g] = +t.value; t.parentElement.querySelector('output').textContent = t.value + (d.g === 'amount' ? ' ' + (ov._g.type === 'minutes' ? 'min' : ov._g.type) : ''); return; }
  if (d.rem && t.type === 'range') { const ov = t.closest('.ov'); ov._r[d.rem] = +t.value; t.parentElement.querySelector('output').textContent = t.value; return; }
  if (d.psize !== undefined) { penCfg.size = +t.value; return; }
  if (t.id === 'rscrub') { if (S.r.layout === 'scroll') { const f = $('#flow', R.el); f.scrollTop = t.value / 100 * (f.scrollHeight - f.clientHeight); } else if (R.b.fmt !== 'CBZ') { setPage(Math.round(t.value / 100 * (R.pages - 1))); drawInk(); } return; }
  if (d.set && t.type === 'range') { setPath(d.set, +t.value); const o = t.parentElement.querySelector('output'); if (o) o.textContent = t.value + (d.set === 'prefs.textSize' ? '%' : 'px'); applyLook(); return; }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.sw) {
    const p = d.sw, v = t.checked;
    if (p.startsWith('x.')) return toast(v ? 'On' : 'Off');
    if (p === 'r.swipe' && R.el) { S.r.swipe = v; save('r'); toast(v ? 'Swipe to turn is on' : 'Swipe to turn is off'); return; }
    if (p === 'rd.swipe') { setPath(p, v); if (R.el) { loadBookR(R.b); buildReader(); } return; }
    if (p === 'r2.side') { if (v) sidePicker(); else { R.side = null; buildReader(); } return; }
    if (p.startsWith('draft.')) { S.draft[p.slice(6)] = v; const pv = $('#bmprev'); if (pv) pv.innerHTML = bmSvg(S.draft); return; }
    if (p.startsWith('lib.f.')) { S.lib.f[p.slice(6)] = v; save('lib'); return refreshFilters(); }
    setPath(p, v); applyLook();
    if (p === 'r.oinv' && R.el) { buildReader(); return; }
    if (p === 'prefs.forceR') { toast(v ? 'Every book now opens with your defaults' : 'Books use their own settings again'); if (R.el) { loadBookR(R.b); buildReader(); } refreshGlobal(); if (S.view === 'prefs' && !R.el) render(true); return; }
    if (R.el && (p === 'prefs.eink')) { buildReader(); return; }
    if (S.view === 'prefs') render(true);
    return;
  }
  if (d.brsort !== undefined) { S.brSort = t.value; render(true); return; }
  if (t.id === 'mkThm') { S.prefs.appTheme = t.value; Object.assign(S.prefs.col, {tint: null, acc: null, acc2: null, strength: null}); save('prefs'); applyLook(); if (S.view === 'prefs') render(true); return; }
  if (d.colsel) { S.prefs.col[d.colsel] = t.value; save('prefs'); applyLook(); return; }
  if ((d.col || d.colr || d.colhex) && S.view === 'prefs' && !R.el) { render(true); return; }
  if (d.set && t.tagName === 'SELECT' && d.set.startsWith('rd.')) { setPath(d.set, t.value); if (R.el) { loadBookR(R.b); buildReader(); } toast('Default saved for every book'); return; }
  if (d.set && t.tagName === 'SELECT') { if (d.set.startsWith('x.')) return toast('Saved'); setPath(d.set, t.value); if (d.set.startsWith('prefs.libOpen')) { applyLibOpen(); toast('The library will open like this from now on'); } applyLook(); if (R.el) buildReader(); return; }
  if (d.rem && t.type !== 'range') { const ov = t.closest('.ov'); ov._r[d.rem] = t.type === 'checkbox' ? t.checked : t.value; if (d.rem === 'on') ov._draw(); return; }
  if (d.rtime) { t.closest('.ov')._r.times[+d.rtime] = t.value; return; }
  if (d.rb) { S.r[d.rb] = t.checked; save('r'); buildReader(); return; }
  if (false) { penCfg.stylusOnly = t.checked; toast(t.checked ? 'Only a stylus draws. Fingers and mouse turn pages and select text.' : 'Mouse and fingers draw too. Use the side arrows or keys to turn pages.'); return; }
  if (d.voice !== undefined) { S.prefs.voice = t.value; save('prefs'); return; }
  if (d.vocab) { const v = store.get('vocab', null); if (v) { v[+d.vocab][3] = t.checked; store.set('vocab', v); } return; }
  if (d.bmfilter !== undefined) { S.bmFilter = t.value; return render(true); }
  if (d.citebook !== undefined) { $('#cite').textContent = citation(byId(t.value)); return; }
  if (d.files !== undefined && t.files.length) return importFiles(t.files);
  if (d.coverpick !== undefined && t.files.length) return toast('Cover updated');
});

/* ---------- keyboard ---------- */
document.addEventListener('keydown', e => {
  const k = e.key, typing = e.target.matches && e.target.matches('input, textarea, select');
  if ((e.ctrlKey || e.metaKey) && k.toLowerCase() === 'k') { e.preventDefault(); return palette(); }
  if (k === 'Escape') {
    if (menuEl) return closeMenu();
    if (W) return wClose();
    if (R.el) { const z = $('.zoomed', R.el); if (z) return z.remove(); if ($('.selbar', R.el)) { getSelection().removeAllRanges(); return closeSelbar(); } }
    if (closeOv()) return;
    if (R.el) { const o = $('.rsvp,.tele', R.el); if (o) { o.remove(); clearTimeout(R.rsvpH); R.focus = null; return; } if (R.panel) { R.panel = false; return buildReader(); } if (R.immersive) { R.immersive = false; return R.el.classList.remove('immersive'); } return closeReader(); }
    return;
  }
  if (typing) return;
  if (W) { if (k === 'ArrowRight') wShow(W.i + 1); if (k === 'ArrowLeft') wShow(W.i - 1); if (k === ' ') { e.preventDefault(); wPause(!W.paused); } return; }
  if ($('#layer > .ov')) return;
  if (R.el) {
    const z = $('.zoomed', R.el); if (z && /Arrow/.test(k)) { const i = (+z.dataset.i + (k === 'ArrowRight' ? 1 : 4)) % 5; z.remove(); return zoomPanel(i); }
    if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) { e.preventDefault(); return turn(R.b.fmt === 'CBZ' && R.cdir === 'rtl' && k === 'ArrowRight' ? -1 : 1); }
    if (k === 'ArrowLeft' || k === 'PageUp' || (k === ' ' && e.shiftKey)) { e.preventDefault(); return turn(R.b.fmt === 'CBZ' && R.cdir === 'rtl' && k === 'ArrowLeft' ? 1 : -1); }
    if (k === '+' || k === '=') { S.r.fs = Math.min(32, S.r.fs + 1); save('r'); return liveR(); }
    if (k === '-') { S.r.fs = Math.max(13, S.r.fs - 1); save('r'); return liveR(); }
    const r = selRange();
    if ((k === 'h' || k === 'n') && r) { const h = addHl(r, 'y'); refreshPanel(); if (k === 'n') noteSheet(h); return; }
    if (k === 'b') return readerClick($('[data-r="bm"]', R.el), {r: 'bm'});
    if (k === 'l') return readerClick($('[data-q="listen"]', R.el), {tts: 'toggle'});
    if (k === 'f') { R.immersive = !R.immersive; return R.el.classList.toggle('immersive', R.immersive); }
    if (k === 'd') return readerClick($('[data-q="display"]', R.el), {q: 'display'});
    return;
  }
  if (k === '/') { const q = $('#gq'); if (q && q.offsetParent) { e.preventDefault(); q.focus(); } return; }
  if (e.target.classList && e.target.classList.contains('spine') && /Arrow/.test(k)) {
    e.preventDefault(); const sh = e.target.parentElement, row = $$('.spine[data-book]', sh);
    if (k === 'ArrowRight' || k === 'ArrowLeft') { const n = row[row.indexOf(e.target) + (k === 'ArrowRight' ? 1 : -1)]; (n || e.target).focus(); }
    else { const shs = $$('.shelf'); const n = shs[shs.indexOf(sh) + (k === 'ArrowDown' ? 1 : -1)]; const tg = n && $('.spine[data-book]', n); (tg || e.target).focus(); }
  }
});
document.addEventListener('dragover', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) { e.preventDefault(); d.classList.add('over'); } });
document.addEventListener('dragleave', e => { const d = e.target.closest && e.target.closest('#drop'); if (d) d.classList.remove('over'); });
document.addEventListener('drop', e => { const d = e.target.closest && e.target.closest('#drop'); if (!d) return; e.preventDefault(); if (e.dataTransfer.files.length) importFiles(e.dataTransfer.files); });
let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (R.el && $('#flow', R.el)) { R.anchor = anchorWord(); layoutPages(); } else if (R.el) drawInk(); }, 120); });
document.addEventListener('visibilitychange', () => { if (document.hidden && R.autoH) { /* auto-scroll pauses itself while hidden */ } });


document.addEventListener('click', e => { const a = app(); if (!a) return; if (e.target.closest('[data-act="railmenu"]')) { e.preventDefault(); e.stopPropagation(); if (a.dataset.railopen) delete a.dataset.railopen; else a.dataset.railopen = '1'; return; } if (a.dataset.railopen && (!e.target.closest('.side') || e.target.closest('.nav a'))) delete a.dataset.railopen; }, true);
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
  if (d.act4 === 'voices') return voicesPage();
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
/* ---------- round 5: sync targets, reach from anywhere, keys and recovery ---------- */
// Everything here is simulated. Domains are placeholders (yourdomain.com, example.net, 203.0.113.x),
// devices are fictional, and no real token, key, QR code or recovery word appears anywhere.

const RA_HOST = 'fluidlibrary.yourdomain.com', RA_API = 'fluidlibrary-api.yourdomain.com', RA_SVC = 'http://fluidlibrary:7801', RA_LAN = '192.168.1.24:7800';
if (!S.prefs.ra) S.prefs.ra = {m: {cloudflare: {step: 5, done: true}}, approve: 'any', strict: false, wordsAt: 'Dec 9', restoreDays: 34, firstRun: false};

/* ---------- presence: a fresh fingerprint or PIN for risky actions ---------- */
const FP = '<svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M12 11v3a8 8 0 0 0 1 4"/><path d="M8.5 12a3.5 3.5 0 0 1 7 0v1.5a12 12 0 0 0 .8 4"/><path d="M5.5 15.5A8 8 0 0 1 5 12a7 7 0 0 1 12.5-4.3"/><path d="M19 10.5a7 7 0 0 1 .3 2"/><path d="M9.6 20a11 11 0 0 1-1.6-5"/><path d="M7.5 4.6A9.5 9.5 0 0 1 16.5 4"/></svg>';
function presence(what, then) {
  const ov = sheet('Confirm it\'s you', `<div style="display:grid;place-items:center;gap:10px;text-align:center;padding:10px 0">
    <span style="color:var(--acc)">${FP}</span><p style="margin:0"><b>${esc(what)}</b></p>
    <p class="muted sm" style="margin:0;max-width:34ch">This needs your fingerprint or device PIN every time, even while the app is unlocked.</p>
    <div style="display:flex;gap:8px;margin-top:6px"><button class="btn pri" data-pfp>Use fingerprint</button><button class="btn ghost" data-ppin>Use PIN instead</button></div></div>`, {center: true});
  const ok = () => { $('.body', ov).innerHTML = `<div style="display:grid;place-items:center;gap:8px;padding:30px 0;color:var(--ok)">${ico('check', 40)}<b>Confirmed</b></div>`; setTimeout(() => { closeOv(ov); then(); }, 550); };
  ov.querySelector('[data-pfp]').onclick = ok;
  ov.querySelector('[data-ppin]').onclick = () => { $('.body', ov).innerHTML = `<div style="display:grid;gap:12px;padding:10px 0"><label class="fld"><span>Device PIN</span><input type="password" inputmode="numeric" placeholder="••••" autofocus></label><button class="btn pri" data-pgo>Confirm</button></div>`; ov.querySelector('[data-pgo]').onclick = ok; };
}

/* ---------- sync targets (built for hundreds) ---------- */
const SYNC_KINDS = [['server','FluidLibrary server','shield'],['webdav','WebDAV / Nextcloud','cloud'],['gdrive','Google Drive','cloud'],['dropbox','Dropbox','cloud'],['onedrive','OneDrive','cloud'],['s3','S3 storage','archive'],['sftp','SFTP','key'],['smb','SMB share','folder'],['syncthing','Syncthing folder','refresh']];
const SYNC_ST = {ok: ['Synced', ''], setup: ['Not set up', 'warn'], err: ['Error', 'err'], pause: ['Paused', 'warn']};
const SYNC = (() => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const places = ['Home NAS','Office','Mom\'s house','Cabin','Studio','Book club','Backup box','Garage Pi','Work laptop','Library server','Travel drive','Kids\' tablet','Shared family','Old desktop','University','Sister\'s Nextcloud','Basement rack','Seedbox','Coworking','Holiday flat'];
  const ago = ['just now','2 min ago','14 min ago','1 hour ago','3 hours ago','yesterday','2 days ago','last week'];
  const out = [{id: 's0', n: 'Home server', k: 'server', addr: 'library.example.net', st: 'ok', at: '2 min ago'}];
  for (let i = 1; i < 200; i++) {
    const k = SYNC_KINDS[Math.floor(rnd() * SYNC_KINDS.length)][0], p = places[Math.floor(rnd() * places.length)], r = rnd();
    const st = i === 3 || i === 41 || i === 117 ? 'err' : i % 29 === 5 ? 'setup' : i % 61 === 9 ? 'pause' : r < .035 ? 'setup' : 'ok';
    const host = p.toLowerCase().replace(/[^a-z]+/g, '') + (i % 7) + '.example.net';
    const addr = {server: host, webdav: `https://${host}/remote.php/dav`, gdrive: 'Google account · FluidLibrary folder', dropbox: 'Dropbox · /Apps/FluidLibrary', onedrive: 'OneDrive · /FluidLibrary', s3: `s3://${p.toLowerCase().replace(/[^a-z]+/g, '-')}-${i}`, sftp: `sftp://${host}/books`, smb: `\\\\${p.replace(/[^A-Za-z]+/g, '')}\\Books`, syncthing: `Folder “fluidlibrary-${i}”`}[k];
    out.push({id: 's' + i, n: `${p} ${['', '2', 'B', 'mirror'][i % 4]}`.trim() + (i > 20 ? ` #${i}` : ''), k, addr, st, at: st === 'setup' ? '' : ago[Math.floor(rnd() * ago.length)],
      why: st === 'err' ? ['The server turned down the sign-in', 'Certificate changed since linking', 'Storage is full'][i % 3] : st === 'setup' ? ['Needs a password', 'Needs a folder', 'Waiting for you to sign in'][i % 3] : st === 'pause' ? 'Paused by you' : ''});
  }
  return out;
})();
const syncKind = k => SYNC_KINDS.find(x => x[0] === k) || SYNC_KINDS[0];
const syncCounts = () => { const c = {ok: 0, setup: 0, err: 0, pause: 0}; SYNC.forEach(s => c[s.st]++); return c; };
const syncOrder = (list, how) => list.slice().sort(how === 'name' ? (a, b) => a.n.localeCompare(b.n) : (a, b) => ['err', 'setup', 'pause', 'ok'].indexOf(a.st) - ['err', 'setup', 'pause', 'ok'].indexOf(b.st));
const syncRow = s => { const [l, c] = SYNC_ST[s.st], kk = syncKind(s.k);
  return `<div class="row srow syncrow" data-sync-id="${s.id}" data-sq="${esc((s.n + ' ' + kk[1] + ' ' + s.addr + ' ' + l).toLowerCase())}" data-sst="${s.st}" data-skk="${s.k}">
    <span class="ic">${ico(kk[2], 20)}</span><span class="grow" style="min-width:0"><b>${esc(s.n)}</b><small class="ell">${esc(kk[1])} · ${esc(s.addr)}</small></span>
    <span class="sstat ${c}"><span class="dot ${c}"></span>${l}${s.st === 'ok' ? ` · ${s.at}` : s.why ? `<small>${esc(s.why)}</small>` : ''}</span>
    ${s.st === 'ok' ? `<button class="btn sm ghost" data-act5="syncinfo" data-id="${s.id}">Details</button>` : `<button class="btn sm ${s.st === 'err' ? 'pri' : ''}" data-act5="syncinfo" data-id="${s.id}">${s.st === 'setup' ? 'Set up' : s.st === 'err' ? 'Fix' : 'Resume'}</button>`}</div>`; };
const syncSummary = () => { const c = syncCounts(); return `${SYNC.length} targets · <span class="okc">${c.ok} synced</span>${c.err ? ` · <span class="errc">${c.err} with errors</span>` : ''}${c.setup ? ` · <span class="warnc">${c.setup} not set up</span>` : ''}${c.pause ? ` · ${c.pause} paused` : ''}`; };

SETS.sync = () => group('Sync targets', `<p class="sm" style="margin:6px 0 4px">${syncSummary()}</p><p class="xs muted" style="margin:0 0 6px">Problems first. Everything is end-to-end encrypted, so a target only stores scrambled data.</p>
    <div class="slist">${syncOrder(SYNC).slice(0, 5).map(syncRow).join('')}</div>
    <div class="row" style="border:0;gap:8px"><button class="btn sm pri" data-go="prefs-synclist">See all ${SYNC.length}${ico('chevr', 16)}</button><button class="btn sm" data-act5="addsync">${ico('plus', 16)}Add a target</button></div>`) +
  group('Every target', sw('x.sbooks', true, 'Sync book files too', 'Off: only positions, notes and settings') + sw('x.swifi', false, 'Only on Wi-Fi') +
    `<div class="row"><span class="grow">Encryption<small>End to end, hybrid post-quantum: X25519 + ML-KEM-1024 keys, XChaCha20-Poly1305 data, keys that ratchet forward. Targets only see scrambled data and its size.</small></span><span class="pill ok">${ico('lock', 12)}On</span></div>`) +
  group('Away from home', raCard()) +
  group('Self-hosting', `<p class="sm muted">Run the FluidLibrary server on a Raspberry Pi, NAS or small VPS with Docker. It uses about 25 MB of RAM when idle, serves the web app and keeps your sync and backups.</p><button class="btn sm ghost" data-act="selfhost">Setup guide</button>`);

SETS.synclist = () => { const c = syncCounts();
  return `<div class="brtools"><label class="search">${ico('search', 18)}<input id="syq" type="search" placeholder="Search ${SYNC.length} targets by name, address or type" aria-label="Search sync targets"></label>
      <select id="sykind" aria-label="Type"><option value="">Every type</option>${SYNC_KINDS.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select>
      <select id="sysort" aria-label="Sort"><option value="st">Problems first</option><option value="name">Name</option></select></div>
    <div class="views" style="padding:8px 0" role="group" aria-label="Status">${[['all', 'All', SYNC.length], ['attn', 'Needs attention', c.err + c.setup + c.pause], ['ok', 'Synced', c.ok], ['setup', 'Not set up', c.setup], ['err', 'Errors', c.err], ['pause', 'Paused', c.pause]].map(([k, l, n]) => `<button class="chip ${(S.syF || 'all') === k ? 'on' : ''}" data-syf="${k}">${l} <span class="muted">${n}</span></button>`).join('')}</div>
    <p class="xs muted" id="sycount" style="margin:2px 0 6px"></p>
    <div class="slist" id="syall">${syncOrder(SYNC, S.sySort).map(syncRow).join('')}</div>
    <p class="sm muted" id="synone" hidden>No targets match.</p>
    <div class="row" style="border:0;gap:8px"><button class="btn sm" data-act5="addsync">${ico('plus', 16)}Add a target</button><button class="btn sm ghost" data-act5="syncall">Sync all now</button></div>`; };
function syFilter() {
  const q = (($('#syq') || {}).value || '').toLowerCase().trim(), k = ($('#sykind') || {}).value || '', f = S.syF || 'all';
  let n = 0;
  $$('#syall .syncrow').forEach(r => { const st = r.dataset.sst, ok = (!q || q.split(/\s+/).every(w => r.dataset.sq.includes(w))) && (!k || r.dataset.skk === k) && (f === 'all' || (f === 'attn' ? st !== 'ok' : st === f)); r.hidden = !ok; if (ok) n++; });
  const c = $('#sycount'); if (c) c.textContent = n === SYNC.length ? `All ${n} targets` : `Showing ${n} of ${SYNC.length}`;
  const no = $('#synone'); if (no) no.hidden = n > 0;
}
function syncInfo(id) {
  const s = SYNC.find(x => x.id === id), kk = syncKind(s.k), [l, c] = SYNC_ST[s.st];
  const fix = s.st === 'setup' ? `<div class="group" style="margin-top:10px"><h3>To finish setting it up</h3>${s.why === 'Needs a password' ? `<label class="fld"><span>App password</span><input type="password" placeholder="From your ${esc(kk[1])} account"></label>` : s.why === 'Needs a folder' ? `<label class="fld"><span>Folder</span><input type="text" value="/FluidLibrary"></label>` : `<button class="btn sm">Sign in to ${esc(kk[1])}</button>`}</div>`
    : s.st === 'err' ? `<div class="lockcard" style="margin-top:10px">${ico('info', 20)}<span class="grow"><b>${esc(s.why)}</b><small>${s.why.startsWith('Certificate') ? 'The target shows a different certificate than when you linked it. If you didn\'t change it, don\'t continue: link it again at home.' : s.why.startsWith('Storage') ? 'Free some space on the target, or turn off book files for it.' : 'Check the app password for this target, then test again.'}</small></span></div>` : '';
  const ov = sheet(s.n, `<div class="row"><span class="ic" style="width:40px;height:40px;border-radius:12px;background:var(--bg2);display:grid;place-items:center">${ico(kk[2])}</span><span class="grow"><b>${esc(kk[1])}</b><small>${esc(s.addr)}</small></span><span class="sstat ${c}"><span class="dot ${c}"></span>${l}</span></div>
    ${s.st === 'ok' ? `<p class="sm muted">Last synced ${esc(s.at)} · end-to-end encrypted</p>` : ''}${fix}
    <div class="row" style="gap:8px;border:0;flex-wrap:wrap"><button class="btn sm pri" data-act5="testconn">Test connection</button>${s.st === 'pause' ? '<button class="btn sm" data-sy-do="resume">Resume</button>' : '<button class="btn sm" data-sy-do="now">Sync now</button><button class="btn sm ghost" data-sy-do="pause">Pause</button>'}<button class="btn sm ghost" data-sy-do="remove" style="color:var(--danger)">${ico('trash', 16)}Remove</button></div>`);
  ov.addEventListener('click', e => { const t = e.target.closest('[data-sy-do]'); if (!t) return; const v = t.dataset.syDo;
    if (v === 'remove') return presence(`Remove ${s.n}`, () => { SYNC.splice(SYNC.indexOf(s), 1); closeOv(ov); render(true); toast(`${s.n} removed · in the trash for 7 days`, 'Undo', () => {}); });
    s.st = v === 'pause' ? 'pause' : 'ok'; s.at = 'just now'; s.why = v === 'pause' ? 'Paused by you' : ''; closeOv(ov); render(true); toast(v === 'pause' ? 'Paused' : 'Synced'); });
}
function addSyncSheet() {
  const ov = sheet('Add a sync target', `<p class="sm muted">Your library is encrypted on this device before it leaves, so any of these works safely.</p><div class="thm" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${SYNC_KINDS.map(([k, l, i]) => `<button data-addk="${k}" style="padding:12px;display:grid;gap:6px">${ico(i, 22)}<span style="padding:0">${l}</span></button>`).join('')}</div>`, {center: true});
  ov.addEventListener('click', e => { const t = e.target.closest('[data-addk]'); if (!t) return; const k = t.dataset.addk; SYNC.unshift({id: 's' + uid(), n: 'New ' + syncKind(k)[1], k, addr: 'Not set up yet', st: 'setup', at: '', why: 'Needs a password'}); closeOv(ov); render(true); toast('Added · finish setting it up'); });
}

/* ---------- reach from anywhere: the methods and their steps ---------- */
const RA = {
  cloudflare: {n: 'Cloudflare Tunnel', ic: 'cloud', effort: 'Easy · about 15 minutes', cost: 'Free', sees: 'That you connected, when, from where and how much. Never your data.', ports: 'None', dash: 'Open the Cloudflare dashboard',
    steps: [
      {t: 'Create a tunnel', d: 'In Cloudflare, open Zero Trust › Networks › Tunnels and create a tunnel of the type Cloudflared. Copy its token and paste it here. FluidLibrary runs the connector for you, so no port opens at home.', path: ['Zero Trust', 'Networks', 'Tunnels'], btn: 'Create a tunnel', input: ['Tunnel token', 'Paste the token from the tunnel\'s page'], ck: 'The tunnel connects', ok: 'Connected · 4 connections to the nearest Cloudflare locations', bad: 'Cloudflare didn\'t accept the token. Copy it again from the tunnel\'s page; it\'s the long text after --token.'},
      {t: 'Add two public hostnames', d: 'Browsers and apps get their own address, so each can have the gate that fits it. In your tunnel, open Public hostnames and add both, pointing at this server.', path: ['Networks', 'Tunnels', 'Public hostnames'], btn: 'Add a public hostname', copy: [['For browsers', RA_HOST], ['For apps', RA_API], ['Service for both', RA_SVC]], ck: 'Both addresses reach this server, and the server identity key matches', ok: 'Both reach this server · identity key matches (ML-DSA-87 + Ed25519)', bad: `${RA_API} answers, but not with this server's identity key. Check that the service is ${RA_SVC}.`},
      {t: 'Guard the browser address', opt: true, d: 'In Access › Applications, add a self-hosted application for the browser address. Allow your email, with a login that supports passkeys: GitHub, Google, Microsoft, a self-hosted Pocket ID or Authentik, or Cloudflare\'s own security-key MFA. Never rely on emailed one-time codes alone. Set the session to 30 days so you aren\'t asked twice.', path: ['Access', 'Applications', 'Add an application'], btn: 'Self-hosted', copy: [['Application domain', RA_HOST], ['Session duration', '30 days']], ck: 'A browser that isn\'t signed in is stopped', ok: 'An anonymous browser was stopped at Cloudflare', bad: 'An anonymous browser got through. Check that the application covers the whole domain and has an Allow rule.'},
      {t: 'Let your apps in with device certificates', opt: true, d: 'Each device gets its own certificate, from a key that never leaves its security chip. Turn on client certificates for the apps address (SSL/TLS › Client Certificates › Hosts), add this firewall rule with the action Block, then paste an API token that can only manage client certificates for this zone.', path: ['SSL/TLS', 'Client Certificates', 'Hosts'], btn: 'Edit hosts', copy: [['Host', RA_API], ['WAF custom rule (action: Block)', `(http.host eq "${RA_API}" and not cf.tls_client_auth.cert_verified)`]], input: ['API token', 'Permission: SSL and Certificates › Edit, this zone only'], ck: 'A request without a certificate is blocked, and a test certificate gets through', ok: 'Blocked without a certificate · test certificate got through · certificates will be issued per device', bad: 'Cloudflare is asking for a login on the apps address. Check that the Access application only covers the browser address.', note: 'If your plan doesn\'t include client certificates, FluidLibrary gives each device its own Access service token instead. The device list then shows "Token gate" for those devices.'},
      {t: 'Tighten the settings', d: 'Set the minimum TLS version to 1.3, turn on HSTS, add a cache rule that bypasses the cache for both addresses, turn Bot Fight Mode off for the apps address, and add a rate limit on sign-in.', path: ['SSL/TLS', 'Edge Certificates'], btn: 'Minimum TLS version', copy: [['Rate limit path', '/api/signin'], ['Cache rule', `(http.host in {"${RA_HOST}" "${RA_API}"})`]], ck: 'The server checks each setting', ok: 'TLS 1.3 ✓ · HSTS ✓ · cache bypass ✓ · Bot Fight Mode off for apps ✓ · sign-in rate limit ✓', bad: 'Missing: HSTS. Turn it on under SSL/TLS › Edge Certificates, then check again.'}]},
  pangolin: {n: 'Self-hosted tunnel', sub: 'Pangolin on a small VPS (frp and rathole too)', ic: 'shield', effort: 'Medium · about 30 minutes', cost: 'A small VPS, from about $4 a month', sees: 'Only you: you run the VPS. Its host sees encrypted traffic.', ports: 'None at home', dash: 'Open the Pangolin docs',
    steps: [
      {t: 'Set up Pangolin on a VPS', d: 'Rent a small VPS, install Pangolin with its guide, and point your domain at the VPS.', path: ['Your VPS', 'Terminal'], btn: 'Install', copy: [['Domain for FluidLibrary', RA_HOST]], ck: 'Your domain points at the VPS and Pangolin answers', ok: 'Pangolin answers at pangolin.yourdomain.com', bad: 'The domain still points somewhere else. DNS changes can take a few minutes.'},
      {t: 'Connect this server as a site', d: 'In Pangolin, add a site, choose Newt, and paste the site\'s ID and secret here. FluidLibrary runs Newt for you.', path: ['Sites', 'Add a site', 'Newt'], btn: 'Create site', input: ['Newt ID and secret', 'Paste both from the site page'], ck: 'Newt connects to your VPS', ok: 'Connected through WireGuard to your VPS', bad: 'Newt couldn\'t sign in. Copy the ID and secret again.'},
      {t: 'Add a resource', d: 'Add an HTTP resource for FluidLibrary on your domain, with this server as its target.', path: ['Resources', 'Add a resource'], btn: 'Create resource', copy: [['Domain', RA_HOST], ['Target', RA_SVC]], ck: 'It reaches this server, and the identity key matches', ok: 'Reaches this server · identity key matches', bad: 'The resource answers, but not with this server\'s identity key. Check the target.'},
      {t: 'Add Pangolin\'s login for browsers', opt: true, d: 'Turn on Pangolin authentication for browsers, and add a rule that lets FluidLibrary\'s apps through with their own per-device header.', path: ['Resources', 'Authentication', 'Rules'], btn: 'Add rule', copy: [['Rule: allow when header present', 'X-FluidLibrary-Device']], ck: 'A browser that isn\'t signed in is stopped, and an app gets through', ok: 'Anonymous browser stopped · app got through', bad: 'Pangolin is asking apps for a login. Check the rule for the device header.'}],
    extra: 'Using frp or rathole instead? FluidLibrary makes a ready-to-paste config for both.'},
  domain: {n: 'Own domain + reverse proxy', sub: 'Caddy, nginx or Traefik with a forwarded port', ic: 'globe', effort: 'Medium · about 20 minutes', cost: 'A domain, about $10 a year', sees: 'Nobody else. But your home IP address becomes public.', ports: '443 on your router', dash: '',
    steps: [
      {t: 'Point your domain at home', d: 'Add a DNS record for your domain that points at your home IP, or use a dynamic DNS name if your IP changes.', path: ['Your DNS provider', 'DNS records'], btn: 'Add record', copy: [['Name', RA_HOST], ['Your home IP right now', '203.0.113.24']], ck: 'The name points at your home', ok: `${RA_HOST} → 203.0.113.24`, bad: 'The name points at a different address. DNS changes can take a few minutes.'},
      {t: 'Forward port 443', d: 'On your router, forward port 443 (TCP) to this machine.', path: ['Router', 'Port forwarding'], btn: 'Add rule', copy: [['Forward to', '192.168.1.24:443']], ck: 'Port 443 is reachable from outside', ok: 'Reachable from outside', bad: 'Nothing answers on 443 from outside. Some internet providers block it; a tunnel is the easier way then.'},
      {t: 'Add the proxy config', d: 'Paste this into your proxy. It gets a certificate on its own, uses TLS 1.3, and tells FluidLibrary which proxy to trust.', snippet: true, ck: 'A valid certificate, it reaches this server, and the identity key matches', ok: 'Valid certificate · reaches this server · identity key matches', bad: 'The certificate isn\'t valid yet. Caddy needs port 80 too for the first certificate.'},
      {t: 'Add a login gate for browsers', opt: true, d: 'Put Authelia, Authentik or oauth2-proxy in front with forward-auth, and let the app paths through when they carry their per-device credential.', path: ['Proxy config', 'forward_auth'], btn: 'Add', copy: [['Paths that accept device credentials', '/api/*']], ck: 'A browser that isn\'t signed in is stopped, and an app gets through', ok: 'Anonymous browser stopped · app got through', bad: 'Your gate is asking apps for a login. Check its rule for /api/*.'},
      {t: 'Recommended: block attackers', opt: true, d: 'Your home IP is now public. CrowdSec or fail2ban blocks addresses that keep trying, on top of FluidLibrary\'s own limits.', path: ['Server', 'Security'], btn: 'Install', ck: 'A blocker is watching the proxy logs', ok: 'CrowdSec is watching', bad: 'No blocker found. This step is optional.'}]},
  hosted: {n: 'Other hosted tunnel', sub: 'Tailscale Funnel, ngrok and similar', ic: 'link', effort: 'Easy', cost: 'Free or paid', sees: 'That provider sees when, from where and how much. Never your data.', ports: 'None', dash: '',
    steps: [{t: 'Paste the public address', d: 'Start the tunnel with your provider so it points at this server, then paste the public HTTPS address it gives you.', path: ['Your tunnel', 'Public URL'], btn: 'Copy URL', copy: [['Point the tunnel at', RA_SVC]], input: ['Public HTTPS address', 'https://…'], ck: 'It reaches this server, and the identity key matches', ok: 'Reaches this server · identity key matches', bad: 'That address answers, but not with this server\'s identity key.'}]},
  vpn: {n: 'VPN', sub: 'Tailscale, WireGuard or ZeroTier. Optional, never required', ic: 'lock', effort: 'Easy, but every device needs the VPN app', cost: 'Free', sees: 'WireGuard: nobody. Tailscale and ZeroTier: which of your devices connect, not your data.', ports: 'None for Tailscale and ZeroTier; one for WireGuard', dash: '',
    steps: [
      {t: 'Install the VPN', d: 'Install Tailscale, WireGuard or ZeroTier on this server and on each device you want to use away from home.', path: ['VPN app', 'Devices'], btn: 'Add device', ck: 'This server is on the VPN', ok: 'This server is on the VPN at 100.64.0.7', bad: 'This server isn\'t on a VPN yet.'},
      {t: 'Add the VPN address', d: 'FluidLibrary found this address. Apps try it when your home network isn\'t around.', copy: [['VPN address', '100.64.0.7:7800']], ck: 'Reachable over the VPN, with the certificate and identity key pinned', ok: 'Reachable · certificate and identity key match', bad: 'Not reachable over the VPN. Is the VPN app on?'}]},
  home: {n: 'Home only', sub: 'Nothing to set up', ic: 'home', effort: 'None', cost: 'Free', sees: 'Nobody', ports: 'None', dash: '', steps: []}
};
const raOn = () => Object.keys(RA).filter(k => S.prefs.ra.m[k] && S.prefs.ra.m[k].done);
const raChips = () => { const on = raOn().filter(k => k !== 'home'); return on.length ? on.map(k => `<span class="pill ok">${ico('check', 12)}${esc(RA[k].n.replace(' Tunnel', '').replace('Own domain + reverse proxy', 'Own domain').replace('Self-hosted tunnel', 'Pangolin').replace('Other hosted tunnel', 'Hosted tunnel'))}</span>`).join('') : '<span class="pill warn">Not set up</span>'; };
const isServerUI = () => S.plat === 'web';
function raCard() {
  return `<div class="racard"><div class="row" style="border:0;padding:4px 0"><span class="ic big">${ico('globe', 22)}</span><span class="grow"><b>Reach FluidLibrary from anywhere</b><small>No VPN needed. At home your devices talk to the server directly.</small></span></div>
    <div class="rastat"><span class="sm"><b>Away from home:</b></span>${raChips()}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm pri" data-go="prefs-remote">${raOn().length ? 'Manage' : 'Set up'}${ico('chevr', 16)}</button><button class="btn sm" data-act5="testconn">Test connection</button></div></div>`;
}

/* ---------- the "Reach from anywhere" page ---------- */
SETS.remote = () => {
  const ra = S.prefs.ra, on = raOn();
  const methods = Object.entries(RA).filter(([k]) => k !== 'home').map(([k, m]) => { const st = ra.m[k] || {}, n = m.steps.length;
    return `<div class="row srow"><span class="ic">${ico(m.ic, 20)}</span><span class="grow"><b>${esc(m.n)}</b><small>${st.done ? `Working · ${k === 'cloudflare' ? RA_HOST + ' and ' + RA_API : k === 'vpn' ? '100.64.0.7' : RA_HOST}` : st.step ? `Set up ${st.step} of ${n} steps · you can carry on where you left off` : esc(m.sub || m.effort)}</small></span>
      ${st.done ? `<span class="pill ok">${ico('check', 12)}On</span><button class="btn sm ghost" data-ra-open="${k}">Steps</button>` : `<button class="btn sm ${st.step ? 'pri' : ''}" data-ra-open="${k}">${st.step ? 'Continue' : 'Set up'}</button>`}</div>`; }).join('');
  const client = !isServerUI() ? `<div class="lockcard" style="margin-bottom:12px">${ico('info', 20)}<span class="grow"><b>The setup happens on your server</b><small>This app can't sign in to Cloudflare or a VPS for you. Open the server's setup in a browser at home, or read the same steps here.</small></span><span style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm pri" data-act5="openserver">Open the server's setup</button><button class="btn sm" data-ra-pick="ro">Show me the steps here</button></span></div>` : '';
  return client + `<div class="racard"><div class="rastat"><span class="sm"><b>Away from home:</b></span>${raChips()}</div><p class="xs muted" style="margin:6px 0 0">Apps try your home network first, then each way in below, in order, and switch on their own. Switching providers never means linking devices again.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">${isServerUI() ? `<button class="btn sm pri" data-ra-pick="new">${ico('plus', 16)}Add a way in</button>` : ''}<button class="btn sm" data-act5="testconn">Test connection</button><button class="btn sm ghost" data-act5="trouble">Troubleshooting</button></div></div>` +
    group('Ways in', `<div class="row srow"><span class="ic">${ico('home', 20)}</span><span class="grow"><b>Home network</b><small>${RA_LAN} · certificate and identity key pinned</small></span><span class="pill ok">${ico('check', 12)}Always on</span></div>${methods}`) +
    group('Keys and recovery', `<div class="row"><span class="grow">Your personal key<small>Created Dec 9 · signs every device you link · sealed by this device's security chip</small></span><span class="pill ok">${ico('key', 12)}Sealed</span></div>
      <div class="row"><span class="grow">Recovery words<small>24 words, written down and checked ${esc(ra.wordsAt)}. They bring back your personal key if you lose every device.</small></span><button class="btn sm" data-act5="words">Show again</button></div>
      <div class="row"><span class="grow">Approve new devices on</span>${seg('raapprove', [['this', 'This phone'], ['any', 'Any linked device']], ra.approve)}</div>
      ${sw('ra.strict', ra.strict, 'Strict mode', ra.strict ? 'On: nothing runs, not even sync, unless you unlocked FluidLibrary recently. Waiting work goes in a queue.' : 'Off: sync and backups keep running in the background while the app is locked. They only move encrypted data and can\'t read your library.')}
      ${selRow('Stay unlocked after leaving the app', 'x.ralock', ['Right away', '1 minute', '5 minutes', '15 minutes'])}
      <div class="row"><span class="grow">Test restore<small>${ra.restoreDays > 90 ? '<span class="errc">No restore tested in over 90 days</span>' : `Last tested ${ra.restoreDays} days ago · you'll get a reminder after 90 days`}</small></span><button class="btn sm" data-act5="testrestore">Test restore</button></div>
      <div class="row"><span class="grow">Lost a device?<small>Removes it, cuts off its keys and gate access, and changes the keys it could reach, in one step</small></span><button class="btn sm" data-act5="lost" style="color:var(--danger)">Lost device</button></div>
      <p class="xs muted" style="margin:10px 0 0">${ico('info', 12)} Lost recovery words and every device means lost data. Nobody can reset this, not even the server.</p>`) +
    group('What each way in can see', `<p class="sm muted" style="margin:6px 0">Everything goes through FluidLibrary's own end-to-end encrypted channel, so a provider can never read, change or pretend to be your server. It can still see that you connected, when, from where and how much.</p>${Object.values(RA).filter(m => m.steps.length).map(m => `<div class="row"><span class="grow">${esc(m.n)}<small>${esc(m.sees)}</small></span></div>`).join('')}`);
};

/* ---------- the guide (wizard) ---------- */
function raGuide(k, at, ro) {
  ro = ro || !isServerUI();
  const ov = sheet('Reach FluidLibrary from anywhere', '<div id="raw"></div>', {center: true});
  ov.querySelector('.sheet').classList.add('wiz');
  let m = k, i = at || 0; const res = {};
  const draw = () => {
    const box = $('#raw', ov);
    if (!m) {
      box.innerHTML = `<p class="sm" style="margin:6px 0 12px">Pick how your devices reach this server when you're away. You can add another way later, and several can be on at once.</p>
        <div class="ratable"><div class="rth"><span></span><span>Setup</span><span>Cost</span><span>Open ports</span><span>What a third party can see</span></div>
        ${Object.entries(RA).map(([key, x]) => `<button class="rtr ${S.prefs.ra.m[key] && S.prefs.ra.m[key].done ? 'done' : ''}" data-rapick="${key}"><span class="rtn">${ico(x.ic, 20)}<span><b>${esc(x.n)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}${key === 'cloudflare' ? '<small class="acc">Easiest</small>' : key === 'pangolin' ? '<small class="acc">Most private</small>' : ''}</span></span><span data-l="Setup">${esc(x.effort)}</span><span data-l="Cost">${esc(x.cost)}</span><span data-l="Open ports">${esc(x.ports)}</span><span data-l="Can see">${esc(x.sees)}</span></button>`).join('')}</div>`;
      return;
    }
    const x = RA[m], n = x.steps.length;
    if (!n) { box.innerHTML = `<div class="radone">${ico('home', 40)}<h3>Home only</h3><p class="sm muted">Nothing to set up. Away from home, your devices keep your books and notes offline, and sync the moment they're back on your Wi-Fi. Sharing links and the web app won't work away from home.</p><button class="btn" data-rapick="">Pick another way</button></div>`; return; }
    if (i >= n) {
      S.prefs.ra.m[m] = {step: n, done: true}; save('prefs');
      box.innerHTML = `<div class="radone"><span style="color:var(--ok)">${ico('check', 44)}</span><h3>Away from home: ${esc(x.n)} ✓</h3><p class="sm muted">Your linked devices pick this up on their own. Devices you link from now on get it in their QR code.</p><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center"><button class="btn pri" data-act5="linkqr">Link a device now</button><button class="btn" data-rapick="">Add another way in</button><button class="btn ghost" data-sclose2>Done</button></div></div>`;
      return;
    }
    const s = x.steps[i], r = res[i];
    if (!ro) { S.prefs.ra.m[m] = Object.assign({}, S.prefs.ra.m[m], {step: Math.max(i, (S.prefs.ra.m[m] || {}).step || 0)}); save('prefs'); }
    box.innerHTML = `<div class="raprog"><button class="btn sm ghost" data-rapick="">${ico('chevl', 16)}Ways in</button><span class="grow"><b>${esc(x.n)}</b> · step ${i + 1} of ${n}${s.opt ? ' · optional' : ''}</span>${ro ? '<span class="pill">Read only</span>' : ''}</div>
      <div class="rabar"><i style="width:${(i + (r && r.ok ? 1 : 0)) / n * 100}%"></i></div>
      <div class="rastep"><div class="rtext"><h3>${i + 1}. ${esc(s.t)}</h3><p>${esc(s.d)}</p>
        ${(s.copy || []).map(([l, v]) => `<div class="racopy"><span>${esc(l)}</span><code>${esc(v)}</code><button class="btn sm ghost" data-racopy="${esc(v)}">${ico('copy', 14)}Copy</button></div>`).join('')}
        ${s.snippet ? raSnippet() : ''}
        ${s.input ? `<label class="fld"><span>${esc(s.input[0])}</span><input type="password" placeholder="${esc(s.input[1])}" ${ro ? 'disabled' : ''} autocomplete="off"></label><p class="xs muted" style="margin:4px 0 0">Stored sealed on the server. It's never shown again or written to logs.</p>` : ''}
        ${s.note ? `<p class="xs muted">${ico('info', 12)} ${esc(s.note)}</p>` : ''}${x.extra && i === 0 ? `<p class="xs muted">${esc(x.extra)} <a href="#" data-act5="frp">Show the config</a></p>` : ''}
        <div class="raacts">${x.dash ? `<button class="btn sm" data-act5="dash" data-n="${esc(x.dash)}">${ico('link', 16)}${esc(x.dash)}</button>` : ''}${ro ? '' : `<button class="btn sm pri" data-racheck>${ico('refresh', 16)}Check this step</button>`}</div>
        <div class="racheck">${r ? r.busy ? `<span class="spin"></span>Checking: ${esc(s.ck)}…` : r.ok ? `<span class="okc">${ico('check', 16)} ${esc(s.ok)}</span>` : `<span class="errc">${ico('x', 16)} ${esc(s.bad)}</span>` : `<span class="muted xs">Check: ${esc(s.ck)}</span>`}</div></div>
        <div class="rill">${raIllo(s)}</div></div>
      <div class="ranav"><button class="btn ghost" data-rago="-1" ${i ? '' : 'disabled'}>Back</button><span class="grow"></span>${s.opt ? '<button class="btn ghost" data-rago="1">Skip</button>' : ''}<button class="btn ${r && r.ok || ro ? 'pri' : ''}" data-rago="1">${i === n - 1 ? 'Finish' : 'Next'}</button></div>`;
  };
  ov.addEventListener('click', e => {
    const t = e.target.closest('[data-rapick],[data-rago],[data-racheck],[data-racopy],[data-sclose2],[data-snip]'); if (!t) return;
    if (t.dataset.rapick !== undefined) { m = t.dataset.rapick || null; i = m && S.prefs.ra.m[m] && !S.prefs.ra.m[m].done ? S.prefs.ra.m[m].step || 0 : 0; Object.keys(res).forEach(x => delete res[x]); return draw(); }
    if (t.dataset.rago) { i = Math.max(0, i + +t.dataset.rago); return draw(); }
    if (t.dataset.racopy !== undefined) { try { navigator.clipboard.writeText(t.dataset.racopy); } catch (_) {} return toast('Copied'); }
    if (t.dataset.snip) { S.raSnip = t.dataset.snip; return draw(); }
    if (t.dataset.sclose2 !== undefined) { closeOv(ov); return render(true); }
    if (t.dataset.racheck !== undefined) { const at = i; res[at] = {busy: true}; draw(); setTimeout(() => { res[at] = {ok: !(S.demo === 'error' && at === 1) && !(S.demo === 'offline' && at === 0)}; if (at === i) draw(); }, 900); }
  });
  ov._onClose = () => { if (S.view === 'prefs') render(true); };
  draw();
}
function raSnippet() {
  const k = S.raSnip || 'caddy';
  const code = {caddy: `${RA_HOST} {\n  tls {\n    protocols tls1.3\n  }\n  reverse_proxy ${RA_SVC.replace('http://', '')}\n}`,
    nginx: `server {\n  listen 443 ssl;\n  server_name ${RA_HOST};\n  ssl_protocols TLSv1.3;\n  # certificates from certbot\n  location / {\n    proxy_pass ${RA_SVC};\n    proxy_set_header X-Forwarded-For $remote_addr;\n  }\n}`,
    traefik: `http:\n  routers:\n    fluidlibrary:\n      rule: "Host(\`${RA_HOST}\`)"\n      service: fluidlibrary\n      tls:\n        certResolver: le\n        options: tls13\n  services:\n    fluidlibrary:\n      loadBalancer:\n        servers:\n          - url: "${RA_SVC}"`}[k];
  return `<div class="views" style="padding:6px 0">${['caddy', 'nginx', 'traefik'].map(x => `<button class="chip ${k === x ? 'on' : ''}" data-snip="${x}">${x[0].toUpperCase() + x.slice(1)}</button>`).join('')}</div><pre class="rapre">${esc(code)}</pre>
    <div class="racopy"><span>On the server, in .env</span><code>TRUSTED_PROXIES=172.20.0.0/16</code><button class="btn sm ghost" data-racopy="TRUSTED_PROXIES=172.20.0.0/16">${ico('copy', 14)}Copy</button></div><button class="btn sm ghost" data-racopy="${esc(code)}">${ico('copy', 14)}Copy the config</button>`;
}
// An original, unbranded sketch of where to click: a generic dashboard with the path highlighted.
function raIllo(s) {
  const p = s.path || ['Settings'], last = p[p.length - 1];
  return `<svg viewBox="0 0 260 180" role="img" aria-label="Where to click: ${esc(p.join(' then '))}">
    <rect x="1" y="1" width="258" height="178" rx="10" fill="var(--bg)" stroke="var(--line)"/><rect x="1" y="1" width="258" height="20" rx="10" fill="var(--bg2)"/><circle cx="12" cy="11" r="3" fill="var(--line)"/><circle cx="22" cy="11" r="3" fill="var(--line)"/><circle cx="32" cy="11" r="3" fill="var(--line)"/>
    <rect x="1" y="21" width="72" height="158" fill="var(--bg2)"/>
    ${[0, 1, 2, 3, 4, 5].map(j => { const lbl = p[j < p.length - 1 ? j : -1]; const hl = j === Math.min(p.length - 2, 5); return j < p.length - 1 ? `<rect x="7" y="${32 + j * 22}" width="60" height="16" rx="5" fill="${hl ? 'var(--accs)' : 'transparent'}" ${hl ? 'stroke="var(--acc)"' : ''}/><text x="12" y="${43 + j * 22}" font-size="8.5" fill="${hl ? 'var(--acc)' : 'var(--ink2)'}" font-weight="${hl ? 700 : 500}">${esc(lbl.length > 14 ? lbl.slice(0, 13) + "…" : lbl)}</text>` : `<rect x="12" y="${37 + j * 22}" width="${30 + (j * 7) % 20}" height="6" rx="3" fill="var(--line)"/>`; }).join('')}
    <text x="86" y="40" font-size="11" font-weight="700" fill="var(--ink)">${esc(last.slice(0, 22))}</text>
    <rect x="86" y="50" width="150" height="7" rx="3.5" fill="var(--line)"/><rect x="86" y="62" width="110" height="7" rx="3.5" fill="var(--line)"/>
    <rect x="86" y="82" width="160" height="40" rx="7" fill="var(--bg2)" stroke="var(--line)"/><rect x="96" y="93" width="90" height="6" rx="3" fill="var(--line)"/><rect x="96" y="105" width="120" height="6" rx="3" fill="var(--line)"/>
    <rect x="86" y="136" width="${Math.min(150, 20 + (s.btn || 'Save').length * 6)}" height="24" rx="12" fill="var(--acc)"/><text x="96" y="152" font-size="9.5" font-weight="700" fill="var(--acc-ink)">${esc((s.btn || 'Save').slice(0, 24))}</text>
    <circle cx="${86 + Math.min(150, 20 + (s.btn || 'Save').length * 6) - 6}" cy="156" r="9" fill="none" stroke="var(--acc)" stroke-width="2" opacity=".5"/></svg><p class="xs muted" style="text-align:center;margin:4px 0 0">${esc(p.join(' › '))}</p>`;
}

/* ---------- test connection ---------- */
function testConn() {
  const err = S.demo === 'error', off = S.demo === 'offline', cf = raOn().includes('cloudflare');
  const rows = [
    ['Home network', off ? [false, 'Not found: you\'re away from home', null] : [true, `Found at ${RA_LAN}`]],
    [cf ? `${RA_API} (Cloudflare)` : 'Away-from-home address', !cf ? [false, 'Not set up yet', ['', 0]] : off ? [false, 'Cloudflare is offline, check the server', ['cloudflare', 0]] : [true, 'Reachable']],
    ['Secure connection', [true, 'TLS 1.3 · certificate pinned']],
    ['Server identity', [true, 'Matches your server']],
    ['Gate', err ? [false, 'Cloudflare is asking for a login; check its rule for apps', ['cloudflare', 3]] : cf ? [true, 'Certificate gate passed'] : [true, 'Not used']],
    ['This device\'s key', [true, 'Accepted · hardware-backed']],
    ['Encrypted channel', [true, 'Post-quantum hybrid ✓ (X25519 + ML-KEM-1024)']],
    ['Sync', err ? [false, 'Waiting for the gate', ['cloudflare', 3]] : [true, 'Working']],
    ['Path in use', [true, off ? (cf ? 'Cloudflare' : 'None') : 'Home']]];
  const ov = sheet('Test connection', `<div id="tcrows">${rows.map(([l], j) => `<div class="tcrow" data-j="${j}"><span class="tci"><span class="spin"></span></span><span class="grow"><b>${esc(l)}</b><small>Checking…</small></span></div>`).join('')}</div>`, {center: true, foot: '<button class="btn" data-tcagain>Check again</button>'});
  rows.forEach(([l, [ok, msg, fix]], j) => setTimeout(() => { const r = $(`.tcrow[data-j="${j}"]`, ov); if (!r) return;
    r.innerHTML = `<span class="tci ${ok ? 'okc' : 'errc'}">${ico(ok ? 'check' : 'x', 18)}</span><span class="grow"><b>${esc(l)}</b><small>${esc(msg)}</small></span>${fix ? `<button class="btn sm pri" data-tcfix="${fix[0]}:${fix[1]}">Fix this</button>` : ''}`; }, 220 + j * 170));
  ov.addEventListener('click', e => { const f = e.target.closest('[data-tcfix]'); if (f) { const [k, st] = f.dataset.tcfix.split(':'); closeOv(ov); return raGuide(k || null, +st); } if (e.target.closest('[data-tcagain]')) { closeOv(ov); testConn(); } });
}

/* ---------- troubleshooting ---------- */
const TROUBLE = [
  ['Works at home but not away', 'Check that a way in is set up and that the server is running. Test connection shows which step fails.', 'testconn'],
  ['Keeps asking to log in', 'A gate in front is asking apps for a login. Check its rule for apps: device certificates or per-device credentials must be let through.', 'gate'],
  ['Uploads stop at 100 MB', 'Some providers cut off big requests. FluidLibrary uploads in pieces under 100 MB and resumes; update the app on that device if it still stops.', 'testconn'],
  ['Certificate changed', 'The server shows a different certificate than when you linked. If you didn\'t change it, don\'t continue. Link this device again at home.', 'linkqr'],
  ['"This isn\'t your server"', 'Something answered with a different identity key. Don\'t continue: it may not be your server. Link again at home.', 'linkqr'],
  ['Access denied by the gate', 'The gate doesn\'t know this device. Remove and link it again, so it gets a new certificate or token.', 'gate'],
  ['Streaming stutters away from home', 'Read-aloud audio and big files are throttled by some providers. Try another way in, or download the book first.', 'testconn'],
  ['Lost a device', 'Use Lost device: it removes the device and changes every key it could reach, in one step.', 'lost'],
  ['Lost the recovery words', 'If any linked device still works, show new words from it now. If every device and the words are lost, the data can\'t be recovered.', 'words'],
  ['Switching to a different provider', 'Set up the new way in, then turn the old one off. Your devices keep working; only the address changes, and the identity key stays the same.', 'pick']];
function troubleSheet() {
  const ov = sheet('Troubleshooting', TROUBLE.map(([q, a, act], j) => `<details class="trb"><summary><b>${esc(q)}</b></summary><p class="sm muted">${esc(a)}</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm pri" data-trb="${act}">${{testconn: 'Test connection', gate: 'Open the gate step', linkqr: 'Link again', lost: 'Lost device', words: 'Show recovery words', pick: 'Add a way in'}[act]}</button><button class="btn sm ghost" data-trb="testconn">Check again</button></div></details>`).join(''));
  ov.addEventListener('click', e => { const t = e.target.closest('[data-trb]'); if (!t) return; const a = t.dataset.trb; closeOv(ov);
    if (a === 'testconn') testConn(); else if (a === 'gate') raGuide('cloudflare', 3); else if (a === 'linkqr') linkFlow(); else if (a === 'lost') lostDevice(); else if (a === 'words') presence('Show your recovery words', () => wordsSheet(false)); else raGuide(null); });
}

/* ---------- recovery words ---------- */
// Placeholder words only: never a real wallet or account phrase.
const WORDS = ['maple', 'harbor', 'lantern', 'velvet', 'orbit', 'pebble', 'quill', 'meadow', 'cinder', 'atlas', 'willow', 'saffron', 'tundra', 'echo', 'garnet', 'ripple', 'sparrow', 'canyon', 'ember', 'juniper', 'mosaic', 'nectar', 'opal', 'thistle'];
function wordsSheet(first, done) {
  const ov = sheet(first ? 'Your recovery words' : 'Recovery words', `<p class="sm">${first ? 'Write these 24 words on paper, in order, and keep them somewhere safe. They are the only way back into your library if you lose every device.' : 'These are the same 24 words you wrote down.'}</p>
    <div class="words">${WORDS.map((w, j) => `<span><i>${j + 1}</i>${w}</span>`).join('')}</div>
    <p class="xs muted">${ico('info', 12)} Lost recovery words and every device means lost data. Nobody can reset this. Don't take a screenshot or store them in a notes app.</p>`, {center: true, foot: first ? '<button class="btn pri" data-wcheck>I wrote them down</button>' : '<button class="btn" data-wdone>Done</button>'});
  ov.addEventListener('click', e => {
    if (e.target.closest('[data-wdone]')) closeOv(ov);
    if (e.target.closest('[data-wcheck]')) {
      const ask = [3, 11, 20]; let k = 0;
      const q = () => { const j = ask[k], opts = [WORDS[j], WORDS[(j + 5) % 24], WORDS[(j + 13) % 24]].sort();
        $('.body', ov).innerHTML = `<p class="sm">Check that you wrote them down: which is word <b>${j + 1}</b>?</p><div style="display:flex;gap:8px;flex-wrap:wrap">${opts.map(o => `<button class="btn" data-wpick="${o}">${o}</button>`).join('')}</div><p class="xs muted" style="margin-top:12px">Question ${k + 1} of ${ask.length}</p>`;
        $('.foot', ov).innerHTML = '<button class="btn ghost" data-wback>Show the words again</button>'; };
      q();
      ov.addEventListener('click', ev => { const p = ev.target.closest('[data-wpick]'); if (ev.target.closest('[data-wback]')) { closeOv(ov); return wordsSheet(true, done); } if (!p) return;
        if (p.dataset.wpick !== WORDS[ask[k]]) { p.classList.add('wrong'); return toast('Not that one. Look at your paper again.'); }
        if (++k < ask.length) return q();
        S.prefs.ra.wordsAt = 'today'; save('prefs'); closeOv(ov); toast('Checked. Keep the paper somewhere safe.'); done && done(); });
    }
  });
}

/* ---------- devices ---------- */
if (!S.devs) S.devs = [
  {id: 'd1', n: 'Pixel 8', ic: 'phone', type: 'Android phone', path: 'Home', hw: 'Hardware-backed · StrongBox', by: 'Set up first', seen: 'Now', gate: 'Certificate gate', me: true},
  {id: 'd2', n: 'Living-room PC', ic: 'key', type: 'Windows · desktop app', path: 'Home', hw: 'Hardware-backed · TPM', by: 'Approved on Pixel 8', seen: '2 min ago', gate: 'Certificate gate'},
  {id: 'd3', n: 'Firefox on the work laptop', ic: 'globe', type: 'Web app · passkey', path: 'Cloudflare', hw: 'Passkey-sealed key', by: 'Approved on Pixel 8', seen: 'Yesterday', gate: 'Access · passkey'},
  {id: 'd4', n: 'Old Kobo tablet', ic: 'book', type: 'Android tablet · linked the old way', path: 'Home', hw: 'Re-link for hardware security', by: 'Linked Dec 9', seen: '3 days ago', gate: 'Token gate', old: true},
  {id: 'srv', n: 'library.example.net', ic: 'shield', type: 'FluidLibrary server', path: 'Home', hw: 'Identity key ML-DSA-87 + Ed25519', by: '', seen: 'Connected', gate: '', server: true}];
const devRow = d => `<div class="devrow" data-dev="${d.id}"><span class="ic">${ico(d.ic)}</span><span style="flex:1;min-width:0"><b>${esc(d.n)}</b>${d.me ? ' <span class="pill acc">This device</span>' : ''}<br><span class="muted sm">${esc(d.type)} · ${esc(d.seen)}${d.server ? '' : ` · via ${esc(d.path)}`}</span><br><span class="xs ${d.old ? 'warnc' : 'okc'}">${d.old ? '' : ico('lock', 11) + ' '}${esc(d.hw)}</span>${d.gate ? `<span class="xs muted"> · ${esc(d.gate)}</span>` : ''}${d.by ? `<span class="xs muted"> · ${esc(d.by)}</span>` : ''}</span>
  ${d.server ? `<button class="btn sm ghost" data-act5="testconn">Test</button>` : d.old ? `<button class="btn sm" data-act5="relink" data-id="${d.id}">Re-link</button>` : ''}${d.server ? '' : `<button class="ib" data-devmenu="${d.id}" aria-label="More for ${esc(d.n)}">${ico('more')}</button>`}</div>`;
SETS.devices = () => group('Away from home', raCard()) +
  group('Your devices', S.devs.map(devRow).join('') + (S.devs.length > 2 ? `<div class="row" style="border:0"><button class="btn sm ghost" data-act5="removeall" style="color:var(--danger)">Remove all other devices</button></div>` : '')) +
  group('Link a device', `<div class="cards" style="padding:10px 0"><button class="card" data-act5="linkqr" style="text-align:left">${ico('grid', 24)}<h3 style="margin-top:8px">Show a QR code</h3><span class="muted sm">Scan it with the other device</span></button><button class="card" data-act="linknear" style="text-align:left">${ico('globe', 24)}<h3 style="margin-top:8px">Find nearby</h3><span class="muted sm">On the same Wi-Fi, with a match code</span></button><button class="card" data-act="linktype" style="text-align:left">${ico('key', 24)}<h3 style="margin-top:8px">Type it in</h3><span class="muted sm">Address and pairing code</span></button></div>`);
function lostDevice(id) {
  const others = S.devs.filter(d => !d.me && !d.server), d = id ? S.devs.find(x => x.id === id) : null;
  if (!d) { const ov = sheet('Which device is lost?', others.map(x => `<button class="devrow" data-lost="${x.id}" style="width:100%;text-align:left"><span class="ic">${ico(x.ic)}</span><span style="flex:1"><b>${esc(x.n)}</b><br><span class="muted sm">${esc(x.type)} · ${esc(x.seen)}</span></span></button>`).join(''), {center: true}); ov.addEventListener('click', e => { const t = e.target.closest('[data-lost]'); if (t) { closeOv(ov); lostDevice(t.dataset.lost); } }); return; }
  presence(`Mark ${d.n} as lost`, () => { S.devs = S.devs.filter(x => x !== d); render(true); toast(`${d.n} is cut off: its keys, sessions and gate access are revoked, and the keys it could reach were changed. Your other devices were told.`); });
}
function devMenu(anchor, id) {
  const d = S.devs.find(x => x.id === id);
  menu(anchor, mItems([['rename', 'Rename', 'edit'], ['lost', 'Lost device', 'lock'], ['remove', 'Remove', 'trash']]), v => {
    if (v === 'rename') { const n = prompt('Name', d.n); if (n) { d.n = n; render(true); } }
    if (v === 'lost') lostDevice(id);
    if (v === 'remove') presence(`Remove ${d.n}`, () => { S.devs = S.devs.filter(x => x !== d); render(true); toast(`${d.n} removed. Its keys stop working now.`); });
  });
}

/* ---------- linking a device ---------- */
function linkFlow() {
  const remote = raOn().filter(k => k !== 'home');
  const ov = sheet('Link a device', '<div id="lkb"></div>', {center: true});
  let secs = 600, tm = null;
  const box = () => $('#lkb', ov);
  const qr = () => { box().innerHTML = `${remote.length ? '' : `<div class="lockcard" style="margin-bottom:10px">${ico('info', 20)}<span class="grow"><b>This device will only connect at home</b><small>The server has no away-from-home address yet.</small></span><button class="btn sm" data-lk="setup">Set up remote access</button></div>`}
      <div class="lkgrid"><button class="qrhide" data-lk="reveal" aria-label="Show the QR code">${qrSvg(77)}<span>${ico('eye', 22)}<b>Tap to show the code</b><small>Hidden so nobody nearby can scan it</small></span></button>
      <div><p class="sm" style="margin-top:0">On the other device: FluidLibrary › Settings › Linked devices › <b>Scan QR code</b>.</p><p class="xs muted">Works once and expires in <b id="lkt">10:00</b>.</p>
        <p class="xs muted" style="margin-bottom:4px">The code carries:</p><ul class="xs muted lkul"><li>Every address: home${remote.map(k => ', ' + esc(RA[k].n)).join('')}</li><li>This server's certificate fingerprint and identity key fingerprint</li><li>A one-time pairing code</li>${remote.includes('cloudflare') ? '<li>What the device needs for the Cloudflare gate</li>' : ''}</ul></div></div>
      <div class="row" style="border:0"><button class="btn sm ghost" data-lk="scan">Mockup: the other device scans it</button></div>`;
    tm = setInterval(() => { secs--; const t = $('#lkt', ov); if (!t) return clearInterval(tm); t.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`; }, 1000); };
  ov._onClose = () => clearInterval(tm);
  ov.addEventListener('click', e => { const t = e.target.closest('[data-lk]'); if (!t) return; const a = t.dataset.lk;
    if (a === 'reveal') t.classList.add('shown');
    if (a === 'setup') { closeOv(ov); raGuide(null); }
    if (a === 'scan') { clearInterval(tm); box().innerHTML = `<div class="radone"><span class="spin" style="width:34px;height:34px"></span><h3>Creating this device's security keys…</h3><p class="sm muted">On the new device, inside its security chip. The private keys never leave it.</p></div>`;
      setTimeout(() => { box().innerHTML = `<div class="radone"><p class="sm muted" style="margin:0">Both screens show the same code</p><div class="mcode">418 207</div><p class="sm">Does <b>Pixel Tablet</b> show <b>418 207</b>?</p><div style="display:flex;gap:8px;justify-content:center"><button class="btn pri" data-lk="match">Yes, approve it</button><button class="btn ghost" data-lk="nomatch">No</button></div></div>`; }, 1300); }
    if (a === 'nomatch') { closeOv(ov); toast('Stopped. Nothing was linked.'); }
    if (a === 'match') presence('Approve Pixel Tablet', () => { S.devs.splice(S.devs.length - 1, 0, {id: 'd' + uid(), n: 'Pixel Tablet', ic: 'phone', type: 'Android tablet', path: 'Home', hw: 'Hardware-backed · StrongBox', by: 'Approved on Pixel 8', seen: 'Now', gate: remote.includes('cloudflare') ? 'Certificate gate' : ''}); box().innerHTML = `<div class="radone"><span style="color:var(--ok)">${ico('check', 44)}</span><h3>Pixel Tablet is linked</h3><p class="sm muted">Signed by your personal key · hardware-backed${remote.length ? ' · works at home and away' : ' · works at home'}</p><button class="btn pri" data-lk="close">Done</button></div>`; });
    if (a === 'close') { closeOv(ov); render(true); }
  });
  qr();
}

/* ---------- first run ---------- */
function firstRun() {
  const ov = sheet('Welcome to FluidLibrary', `<div class="radone"><span class="spin" style="width:34px;height:34px"></span><h3>Setting up FluidLibrary…</h3><p class="sm">${ico('check', 14)} Made your library folder at <b>${esc(LF_DEF[S.plat])}</b><br><span class="spin" style="width:12px;height:12px;display:inline-block;vertical-align:-1px"></span> Creating your personal key</p><p class="sm muted">The key is your identity in FluidLibrary. It signs every device you link, and it's sealed by this device's security chip.</p></div>`, {center: true});
  setTimeout(() => { closeOv(ov); wordsSheet(true, () => {
    const o2 = sheet('Want to use FluidLibrary away from home?', `<div class="radone">${ico('globe', 40)}<p class="sm">Read on your phone at a café, or open the web app at work, without a VPN. It takes about 15 minutes, and you can do it any time in Settings › Linked devices.</p><div style="display:flex;gap:8px;justify-content:center"><button class="btn pri" data-fr="now">Set up now</button><button class="btn ghost" data-fr="later">Later</button></div></div>`, {center: true});
    o2.addEventListener('click', e => { const t = e.target.closest('[data-fr]'); if (!t) return; closeOv(o2); if (t.dataset.fr === 'now') raGuide(null, 0, false); else toast('You can set it up any time in Settings › Linked devices'); }); }); }, 1400);
}

/* ---------- wiring ---------- */
XSUBP.synclist = ['synclist', 'Sync targets', 'cloud', 'sync', 'Sync', 'All targets', syFilter];
XSUBP.remote = ['remote', 'Reach from anywhere', 'globe', 'devices', 'Linked devices', 'Reach from anywhere', null];
document.addEventListener('click', e => {
  // the older link and test actions now open the new flows
  const old = e.target.closest('[data-act="linkqr"],[data-act="testconn"]');
  if (old) { e.stopImmediatePropagation(); e.preventDefault(); return old.dataset.act === 'linkqr' ? linkFlow() : testConn(); }
  const t = e.target.closest('[data-act5],[data-syf],[data-ra-open],[data-ra-pick],[data-devmenu],[data-dev]'); if (!t) return;
  const d = t.dataset;
  if (d.syf) { S.syF = d.syf; $$('[data-syf]').forEach(c => c.classList.toggle('on', c === t)); return syFilter(); }
  if (d.raOpen) { const st = S.prefs.ra.m[d.raOpen]; return raGuide(d.raOpen, st && !st.done ? st.step || 0 : 0); }
  if (d.raPick) return raGuide(null, 0, d.raPick === 'ro');
  if (d.devmenu) return devMenu(t, d.devmenu);
  if (d.dev && !e.target.closest('button')) return;
  const a = d.act5; if (!a) return;
  e.preventDefault();
  if (a === 'syncinfo') return syncInfo(d.id);
  if (a === 'addsync') return addSyncSheet();
  if (a === 'syncall') return toast(`Syncing ${SYNC.filter(s => s.st === 'ok').length} targets…`);
  if (a === 'testconn') return testConn();
  if (a === 'trouble') return troubleSheet();
  if (a === 'linkqr') { closeOv(); return linkFlow(); }
  if (a === 'words') return presence('Show your recovery words', () => wordsSheet(false));
  if (a === 'testrestore') return presence('Test a restore', () => { toast('Restoring the latest backup into a sandbox…'); setTimeout(() => { S.prefs.ra.restoreDays = 0; save('prefs'); render(true); toast('Restore works: 18 books, 214 notes, all readable. Nothing was replaced.'); }, 1400); });
  if (a === 'lost') return lostDevice();
  if (a === 'removeall') return presence('Remove all other devices', () => { S.devs = S.devs.filter(x => x.me || x.server); render(true); toast('Every other device is cut off, and the keys they could reach were changed.'); });
  if (a === 'relink') return linkFlow();
  if (a === 'openserver') return toast(`Opens https://${RA_LAN}/settings/remote when you're home`);
  if (a === 'dash') return toast(`Opens ${d.n.replace('Open ', '')} in your browser`);
  if (a === 'frp') return sheet('frp and rathole', `<p class="sm">Run the server half on your VPS and paste the client half into FluidLibrary's .env.</p><pre class="rapre">[[proxies]]\nname = "fluidlibrary"\ntype = "tcp"\nlocalIP = "fluidlibrary"\nlocalPort = 7801\nremotePort = 7801</pre><pre class="rapre">[client.services.fluidlibrary]\nlocal_addr = "fluidlibrary:7801"</pre>`, {center: true});
}, true);
document.addEventListener('click', e => { const t = e.target.closest('[data-seg="raapprove"] button'); if (t) { S.prefs.ra.approve = t.dataset.v; save('prefs'); toast(t.dataset.v === 'this' ? 'Only this phone can approve new devices' : 'Any linked device can approve new devices'); } });
document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.sw === 'ra.strict') { e.stopImmediatePropagation(); S.prefs.ra.strict = t.checked; save('prefs'); render(true); toast(t.checked ? 'Strict mode is on' : 'Strict mode is off'); } if (t.id === 'sykind') syFilter(); if (t.id === 'sysort') { S.sySort = t.value; render(true); } }, true);
document.addEventListener('input', e => { if (e.target.id === 'syq') syFilter(); });
$('#mkFirst') && ($('#mkFirst').onclick = () => firstRun());
/* ---------- round 6: the library folder, with an info file next to every book ---------- */
// Every book lives in its own folder inside the library folder, next to an info file (fluidlibrary.json)
// with its details, shelves, progress and notes. A fresh install, or a new device pointed at the folder,
// rebuilds the whole library from those files.
S.prefs.lf = Object.assign({path: null, layout: 'author', notes: true, seal: true, opf: true}, S.prefs.lf || {});
// The app's own folder, made on first run in each system's standard place for app data:
// Linux $XDG_DATA_HOME (~/.local/share), Windows %LOCALAPPDATA%, the server's data volume, and on
// Android the shared Documents folder, because Android deletes an app's private folders when it's removed.
const APPDIR = {desktop: '~/.local/share/FluidLibrary', web: '/data', tablet: 'Phone storage/Documents/FluidLibrary', phone: 'Phone storage/Documents/FluidLibrary'};
const APPDIR_WIN = '%LOCALAPPDATA%\\FluidLibrary';
const LF_DEF = {desktop: APPDIR.desktop + '/Library', web: '/data/library', tablet: APPDIR.tablet + '/Library', phone: APPDIR.phone + '/Library'};
const lfBackups = () => APPDIR[S.plat] + (S.plat === 'web' ? '/backups' : '/Backups');
const libRoot = () => S.prefs.lf.path || LF_DEF[S.plat];
const safeName = s => String(s).replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim();
function bookDir(b) {
  const a = safeName(b.a), t = safeName(b.t), L = S.prefs.lf.layout;
  return L === 'flat' ? `${t} - ${a}` : L === 'cat' ? `${safeName(b.genre)}/${a}/${t}` : `${a}/${t}`;
}
const bookFile = b => `${safeName(b.t)}.${b.fmt.toLowerCase()}`;
const bookPath = b => `${libRoot()}/${bookDir(b)}/${bookFile(b)}`;
const libSize = () => books.length * 23 + ' MB';

function infoJSON(b) {
  const hls = (S.hl || []).filter(h => h.book == b.id).length, seal = S.prefs.lf.seal;
  const o = {
    format: 'fluidlibrary-book/1',
    file: {name: bookFile(b), sha256: (b.id * 2654435761 >>> 0).toString(16).padStart(8, '0') + '…', size: b.size},
    title: b.t, authors: [b.a], series: b.series ? {name: b.series[0], number: b.series[1]} : null,
    publisher: b.pub, year: b.year, isbn: b.isbn, language: b.lang, category: b.genre,
    tags: b.tags.filter(t => t !== 'new'), favorite: !!b.fav, rating: b.rating || null,
    shelves: ['Cozy reads'].slice(0, b.id % 2), added: '2026-11-02',
    details_from: b.src
  };
  if (S.prefs.lf.notes) {
    o.reading = {percent: Math.round(b.prog * 100) / 100, position: 'epubcfi(/6/14!/4/2/56)', last_opened: b.last ? '2026-12-09' : null, minutes: Math.round(b.pages * b.prog * 1.5)};
    o.notes = seal ? {sealed_with: 'your personal key', highlights: hls, bookmarks: 2, drawings: 0, data: 'fl1.XC20P.b64:9u0sQm1…'} : {highlights: [{at: 'epubcfi(/6/8!/4/2/12)', text: 'An example highlight', color: 'yellow', note: ''}], bookmarks: [{at: 'epubcfi(/6/10!/4/2)', name: 'Chapter 2'}]};
  }
  return JSON.stringify(o, null, 2);
}

/* ----- Settings › Library & import › Library folder ----- */
const lfGroup = () => {
  const p = S.prefs.lf, srv = S.plat === 'web';
  return group('Library folder', `<div class="devrow"><span class="ic">${ico('folder')}</span><span style="flex:1;min-width:0"><b class="ell">${esc(libRoot())}</b><span class="muted sm">${srv ? 'On your server · ' : ''}${books.length} books · ${libSize()} · every book has an info file</span></span><button class="btn sm" data-act6="lfchange">Change</button>${S.plat === 'desktop' ? `<button class="btn sm ghost" data-act6="lfopen">Open</button>` : ''}</div>` +
    `<p class="xs muted" style="margin:2px 0 10px">${S.prefs.lf.path ? 'You moved it here.' : `Made for you when FluidLibrary was installed, in your system's usual place for app data${S.plat === 'desktop' ? ` (${APPDIR_WIN}\\Library on Windows)` : S.plat === 'web' ? '' : ', which is kept if the app is removed'}.`} Each book is copied here into its own folder, with an info file next to it that holds its details. If you reinstall the app, lose its data or set up a new device, point it at this folder and your whole library comes back.</p>` +
    selRow('Folders', 'prefs.lf.layout', [['author', 'Author / Title'], ['cat', 'Category / Author / Title'], ['flat', 'One folder per book']], 'Renaming a book or author moves its folder too') +
    sw('prefs.lf.notes', p.notes, 'Keep progress, notes and highlights in the info files', 'Off: only the book details are kept there') +
    (p.notes ? sw('prefs.lf.seal', p.seal, 'Lock notes and highlights', 'Sealed with your personal key. Your recovery words open them on a new install. Titles and authors stay readable.') : '') +
    sw('prefs.lf.opf', p.opf, 'Also write metadata.opf', 'Calibre, KOReader and other apps can read it') +
    `<div class="row"><span class="grow">See a book's folder<small>What's saved next to each book</small></span><button class="btn sm ghost" data-act6="lfexample">Show</button></div>` +
    `<div class="row"><span class="grow">Rebuild from the folder<small>Reads every info file again. Use it if the library looks wrong.</small></span><button class="btn sm ghost" data-act6="lfrebuild">Rebuild</button></div>`);
};
{ const old = SETS.library; SETS.library = () => lfGroup() + old(); }

/* ----- what's in a book's folder ----- */
function folderSheet(b) {
  const row = (ic, n, s, tag) => `<div class="tcrow"><span class="tci">${ico(ic, 18)}</span><span class="grow"><b class="ell">${esc(n)}</b><small>${s}</small></span>${tag ? `<span class="pill ${tag[1]}">${tag[0]}</span>` : ''}</div>`;
  sheet("This book's folder", `<div class="racopy"><span>Folder</span><code>${esc(libRoot() + '/' + bookDir(b))}/</code><button class="btn sm ghost" data-act6="copy">${ico('copy', 14)}</button></div>
    <div class="slist" style="margin:8px 0">${row('book', bookFile(b), `${esc(b.fmt)} · ${esc(b.size)} · the book itself, never changed`)}${row('info', 'fluidlibrary.json', 'Details, shelves' + (S.prefs.lf.notes ? ', progress and notes' : '') + ' · updated 2 minutes ago', ['Info file', 'acc'])}${row('grid', 'cover.jpg', '180 KB · the cover you picked')}${S.prefs.lf.opf ? row('list', 'metadata.opf', '3 KB · for Calibre and other apps') : ''}</div>
    <details class="trb"><summary><b>What's in the info file</b></summary><pre class="rapre">${esc(infoJSON(b))}</pre></details>
    <p class="xs muted">If the book file goes missing, the info file still keeps everything else, and the book shows as "File missing" until you add it again. FluidLibrary matches it by its fingerprint, so the name can change.</p>`,
    {center: true, foot: S.plat === 'desktop' ? `<button class="btn ghost" data-act6="lfopen">Open the folder</button>` : ''});
}

/* ----- change where the library folder is ----- */
function lfChange() {
  if (S.plat === 'web') return sheet('Library folder on your server', `<p class="sm">The server keeps books in <code>${esc(libRoot())}</code> inside its container. To use another disk, mount it and set the folder in the server's <code>.env</code>, then restart it. The server moves the books for you on the next start.</p>
    <pre class="rapre">FL_LIBRARY_DIR=/books</pre><pre class="rapre"># compose.yaml, under the fluidlibrary service\nvolumes:\n  - /srv/books:/books</pre>
    <p class="xs muted">If the new folder already has a FluidLibrary library in it, the server adds its books to yours instead of replacing anything.</p>`, {center: true});
  const mob = S.plat === 'phone' || S.plat === 'tablet';
  const opts = mob ? [[LF_DEF.phone, 'Phone storage · the standard place', 'Default'], ['SD card/Books/FluidLibrary', 'SD card · 41 GB free', ''], ['SD card/Ebooks', 'SD card/Ebooks · has a FluidLibrary library with 12 books', 'found']]
    : [[LF_DEF.desktop, 'The standard place for app data', 'Default'], ['~/Books/FluidLibrary', 'Your Books folder', ''], ['/mnt/nas/Books', 'NAS share · has a FluidLibrary library with 12 books', 'found'], ['/media/usb/FluidLibrary', 'USB drive · 112 GB free', '']];
  let pick = libRoot(), how = 'move';
  const ov = sheet('Move the library folder', '', {center: true, foot: '<button class="btn pri" data-lf="go">Move</button>'});
  const draw = () => {
    const o = opts.find(x => x[0] === pick), found = o && o[2] === 'found', same = pick === libRoot();
    $('.body', ov).innerHTML = `<div class="slist">${opts.map(([p, s, tag]) => `<label class="syncrow" style="cursor:pointer"><input type="radio" name="lfp" value="${esc(p)}" ${p === pick ? 'checked' : ''}><span class="grow" style="min-width:0"><b class="ell">${esc(p)}</b><small class="ell">${esc(s)}</small></span>${p === libRoot() ? '<span class="pill">Now</span>' : tag === 'found' ? '<span class="pill acc">Library found</span>' : ''}</label>`).join('')}
      <div class="row"><button class="btn sm ghost" data-lf="other">${ico('folder', 16)}Pick another folder…</button></div></div>
      ${same ? '' : found ? `<div class="row"><span class="grow">That folder already has books<small>Nothing in either library is deleted or replaced</small></span>${seg('lfhow', [['merge', 'Add mine to it'], ['use', 'Switch to that one']], how === 'move' ? (how = 'merge') : how)}</div>`
        : `<div class="lockcard" style="margin-top:6px">${ico('folder', 20)}<span class="grow"><b>Everything moves for you</b><small>Books, info files, covers and drawings. First a backup of the whole folder goes to ${esc(lfBackups())}, and every file is checked at the new place before the old copy is removed.</small></span></div>`}`;
    const b = $('[data-lf="go"]', ov); b.disabled = same; b.textContent = same ? 'Already here' : how === 'use' ? 'Switch' : how === 'merge' ? 'Add my books' : 'Move everything';
  };
  draw();
  ov.addEventListener('change', e => { if (e.target.name === 'lfp') { pick = e.target.value; how = 'move'; draw(); } });
  ov.addEventListener('click', e => {
    const s = e.target.closest('[data-seg="lfhow"] button'); if (s) { how = s.dataset.v; return draw(); }
    const t = e.target.closest('[data-lf]'); if (!t) return;
    if (t.dataset.lf === 'other') { if (!opts.find(x => x[0].endsWith('/Reading'))) opts.push([mob ? 'Phone storage/Reading' : '~/Reading', 'Picked just now · empty folder', '']); pick = opts[opts.length - 1][0]; how = 'move'; return draw(); }
    const n = books.length;
    $('.foot', ov).innerHTML = '';
    $('.body', ov).innerHTML = `<div class="radone"><span class="spin" style="width:30px;height:30px"></span><h3 id="lfmsg">${how === 'use' ? 'Reading the info files there…' : 'Backing up the folder…'}</h3><div class="rabar" style="width:min(320px,80%)"><i id="lfbar" style="width:0"></i></div><p class="sm muted">You can keep reading while this runs.</p></div>`;
    let i = 0; const tm = setInterval(() => { i++; const bar = $('#lfbar', ov); if (!bar) return clearInterval(tm); bar.style.width = (i / n * 100) + '%'; if (how !== 'use') $('#lfmsg', ov).textContent = i < n / 3 ? 'Backing up the folder…' : i < n ? `Moving ${i} of ${n} books…` : 'Checking every file…';
      if (i >= n + 2) { clearInterval(tm); S.prefs.lf.path = pick === LF_DEF[S.plat] ? null : pick; save('prefs'); closeOv(ov); render(true);
        toast(how === 'use' ? 'Switched. Your library now shows the 12 books in that folder.' : how === 'merge' ? `Added your ${n} books. That folder now has ${n + 12}, and a backup of both is in ${lfBackups()}.` : `Moved everything. A backup of the old folder is in ${lfBackups()}.`); } }, 90);
  });
}

/* ----- rebuild, and coming back after a reinstall ----- */
function lfRebuild() {
  const n = books.length;
  const ov = sheet('Rebuild from the folder', `<div class="radone"><span class="spin" style="width:30px;height:30px"></span><h3>Reading ${n} info files…</h3></div>`, {center: true, foot: '<button class="btn ghost" data-lf2="ok">Cancel</button>'});
  setTimeout(() => { $('.body', ov).innerHTML = `<div class="slist">${[['check', 'okc', `${n - 1} books match`, 'Details, shelves, progress and notes are the same as in the app'], ['info', 'warnc', '1 info file without its book', `${esc(books[0].t)}: the book file was moved or deleted. It's kept as "File missing".`], ['plus', 'okc', '1 book without an info file', `${esc(libRoot())}/new-download.epub: added, and its info file was written`]].map(([i, c, b, s]) => `<div class="tcrow"><span class="tci ${c}">${ico(i, 18)}</span><span class="grow"><b>${b}</b><small>${s}</small></span></div>`).join('')}</div>`;
    $('.foot', ov).innerHTML = `<button class="btn ghost" data-lf2="find">Find the missing file</button><button class="btn pri" data-lf2="ok">Done</button>`; }, 1100);
  ov.addEventListener('click', e => { const t = e.target.closest('[data-lf2]'); if (!t) return; closeOv(ov); if (t.dataset.lf2 === 'find') toast('Opens your system file picker. Any name works: it is matched by fingerprint.'); });
}

function lfReturn() {
  const n = books.length, notes = 214;
  const ov = sheet('Welcome back', `<div class="radone">${ico('folder', 40)}<h3>Found your library</h3><p class="sm"><b>${esc(libRoot())}</b> has ${n} books from before, with their details, shelves, progress and ${notes} notes.</p></div>`,
    {center: true, foot: `<button class="btn ghost" data-lr="other">Use another folder</button><button class="btn ghost" data-lr="fresh">Start fresh</button><button class="btn pri" data-lr="back">Bring it back</button>`});
  ov.addEventListener('click', e => {
    const t = e.target.closest('[data-lr]'); if (!t) return; const a = t.dataset.lr;
    if (a === 'fresh') { closeOv(ov); return toast('Starting fresh. The folder is left as it is.'); }
    if (a === 'other') { closeOv(ov); return lfChange(); }
    if (a === 'words') { $('.body', ov).innerHTML = `<p class="sm">Type your 24 recovery words to open your notes and highlights.</p><textarea rows="4" style="width:100%" placeholder="word1 word2 word3 …" aria-label="Recovery words"></textarea>`; $('.foot', ov).innerHTML = `<button class="btn ghost" data-lr="skip">Skip notes for now</button><button class="btn pri" data-lr="done">Open my notes</button>`; return; }
    if (a === 'back') {
      $('.foot', ov).innerHTML = ''; $('.body', ov).innerHTML = `<div class="radone"><span class="spin" style="width:30px;height:30px"></span><h3>Reading ${n} info files…</h3></div>`;
      return setTimeout(() => { $('.body', ov).innerHTML = `<div class="radone">${ico('check', 40)}<h3>${n} books are back</h3><p class="sm">With their details, covers, shelves and reading progress.${S.prefs.lf.seal ? ` Your ${notes} notes and highlights are locked with your personal key.` : ` And all ${notes} notes and highlights.`}</p></div>`;
        $('.foot', ov).innerHTML = S.prefs.lf.seal ? `<button class="btn ghost" data-lr="skip">Later</button><button class="btn pri" data-lr="words">Unlock my notes</button>` : `<button class="btn pri" data-lr="done">Open my library</button>`; }, 1300);
    }
    closeOv(ov); go('library');
    toast(a === 'skip' ? 'Your notes stay locked until you enter your recovery words in Settings › Linked devices' : `${n} books and ${notes} notes are back`);
  });
}

/* ----- wiring ----- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act6]'); if (!t) return;
  const a = t.dataset.act6;
  if (a === 'lfchange') return lfChange();
  if (a === 'lfopen') return toast(`Opens ${libRoot()} in your file manager`);
  if (a === 'lfexample') return folderSheet(books.find(b => (S.hl || []).some(h => h.book == b.id)) || books[0]);
  if (a === 'lfrebuild') return lfRebuild();
  if (a === 'lffolder') return folderSheet(byId(t.dataset.id));
  if (a === 'copy') return toast('Copied');
});
$('#mkReturn') && ($('#mkReturn').onclick = () => lfReturn());
/* ---------- round 7: built-in natural voices as a full page, per-book voice controls ---------- */
// Simulated: the real app downloads Piper voices (rhasspy/piper-voices) and a speech engine on
// demand. Here the list is a sample and downloads are pretend.
const PVOICES = [
  ['en_US-lessac-medium','Lessac','English','United States','medium',1,63],['en_US-amy-medium','Amy','English','United States','medium',1,63],['en_US-ryan-high','Ryan','English','United States','high',1,121],
  ['en_US-libritts-high','LibriTTS','English','United States','high',904,136],['en_US-kristin-medium','Kristin','English','United States','medium',1,63],['en_US-joe-medium','Joe','English','United States','medium',1,63],
  ['en_GB-alba-medium','Alba','English','Great Britain','medium',1,63],['en_GB-cori-high','Cori','English','Great Britain','high',1,114],['en_GB-northern_english_male-medium','Northern English male','English','Great Britain','medium',1,63],
  ['en_GB-southern_english_female-low','Southern English female','English','Great Britain','low',1,63],['en_GB-vctk-medium','VCTK','English','Great Britain','medium',109,76],
  ['es_ES-davefx-medium','Davefx','Spanish','Spain','medium',1,63],['es_MX-claude-high','Claude','Spanish','Mexico','high',1,63],['fr_FR-siwis-medium','Siwis','French','France','medium',1,63],
  ['de_DE-thorsten-high','Thorsten','German','Germany','high',1,114],['it_IT-paola-medium','Paola','Italian','Italy','medium',1,63],['pt_BR-faber-medium','Faber','Portuguese','Brazil','medium',1,63],
  ['nl_NL-mls-medium','MLS','Dutch','Netherlands','medium',52,76],['sv_SE-nst-medium','NST','Swedish','Sweden','medium',1,63],['zh_CN-huayan-medium','Huayan','Chinese','China','medium',1,63],
  ['ru_RU-irina-medium','Irina','Russian','Russia','medium',1,63],['pl_PL-gosia-medium','Gosia','Polish','Poland','medium',1,63],['uk_UA-ukrainian_tts-medium','Ukrainian TTS','Ukrainian','Ukraine','medium',3,76],
  ['ar_JO-kareem-medium','Kareem','Arabic','Jordan','medium',1,63],['hi_IN-pratham-medium','Pratham','Hindi','India','medium',1,63],['tr_TR-dfki-medium','DFKI','Turkish','Turkey','medium',1,63],
].map(([key, name, language, country, quality, speakers, mb]) => ({key, name, language, country, quality, speakers, mb}));
const PQ = {high: 'HD', medium: 'Natural', low: 'Light', x_low: 'Extra light'};
if (!S.prefs.pvIn) S.prefs.pvIn = ['en_US-lessac-medium'];
const TTS_D = {ttsSpeed: 1, ttsPitch: 1, ttsVol: 1, ttsGap: 0, ttsParaGap: .4, ttsExpr: .67, ttsVar: .8, ttsBass: 0, ttsTreble: 0};
// per book while a book is open (R.el), else the defaults for every book
const tOpt = k => (R.el && R.b && (S.prefs.bookVoice || {})[R.b.id] && S.prefs.bookVoice[R.b.id][k] != null ? S.prefs.bookVoice[R.b.id][k] : S.prefs[k] != null ? S.prefs[k] : TTS_D[k]);
const curPV = () => { const v = tOpt('voice') || S.prefs.voiceId || 'en_US-lessac-medium'; if (v === 'system' || /^[pkcs]:/.test(v) || PVOICES.some(x => x.key === v)) return v; return 'p:' + (S.prefs.pvIn[0] || 'en_US-lessac-medium'); };
const pvName = k => { if (/^[pkcs]:/.test(k)) { const m = allMine().find(x => x.id === k); return m ? `${m.name} · ${m.kind}` : k; } const v = PVOICES.find(x => x.key === k); return v ? `${v.name} · ${v.language} (${v.country})` : 'Your device\'s voice'; };
function setT(k, v, book) {
  if (book && R.b) { S.prefs.bookVoice = S.prefs.bookVoice || {}; S.prefs.bookVoice[R.b.id] = Object.assign({}, S.prefs.bookVoice[R.b.id], {[k]: v}); } else S.prefs[k] = v;
  save('prefs');
}
function voiceControls(book) {
  const sl = (k, label, min, max, st, fmt, sub) => `<label class="tslider"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="range" min="${min}" max="${max}" step="${st}" value="${book ? tOpt(k) : (S.prefs[k] ?? TTS_D[k])}" data-tset7="${k}" data-book="${book ? 1 : ''}"><output>${fmt(book ? tOpt(k) : (S.prefs[k] ?? TTS_D[k]))}</output></label>`;
  const sel = book ? curPV() : (S.prefs.voiceId || 'en_US-lessac-medium');
  const nat = sel !== 'system';
  return `<div class="tsel"><select data-vsel7 data-book="${book ? 1 : ''}" aria-label="Voice">${['Custom', 'Studio', 'Light', 'Server'].map(kind => { const vs = allMine().filter(v => v.kind === kind); return vs.length ? `<optgroup label="${{Custom: 'Your custom voices', Studio: 'Studio voices', Light: 'Light voices', Server: 'Your voice server'}[kind]}">${vs.map(v => `<option value="${v.id}" ${v.id === sel || v.id === 'p:' + sel ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}<optgroup label="This device's voices"><option value="system" ${sel === 'system' ? 'selected' : ''}>Your device's voice</option></optgroup></select><button class="btn sm" data-act7="voices">${ico('dl', 16)}Voices</button></div>
    ${sl('ttsSpeed', 'Speed', .5, 3, .05, x => (+x).toFixed(2).replace(/0$/, '') + '×')}
    ${sl('ttsPitch', 'Pitch', .7, 1.4, .02, x => (x >= 1 ? '+' : '') + Math.round((x - 1) * 100) + '%')}
    ${sl('ttsVol', 'Volume', .1, 1, .05, x => Math.round(x * 100) + '%')}
    ${sl('ttsGap', 'Pause between sentences', 0, 1.5, .1, x => (+x).toFixed(1) + ' s')}
    ${sl('ttsParaGap', 'Extra pause at a new paragraph', 0, 2, .1, x => (+x).toFixed(1) + ' s')}
    ${nat ? sl('ttsExpr', 'Expression', .2, 1.2, .02, x => Math.round(x * 100) + '%', 'Flatter or livelier') + sl('ttsVar', 'Rhythm', .2, 1.4, .02, x => Math.round(x * 100) + '%', 'Steady or more varied timing')
      + sl('ttsBass', 'Warmth', -8, 8, 1, x => (x > 0 ? '+' : '') + x + ' dB', 'Less or more bass') + sl('ttsTreble', 'Clarity', -8, 8, 1, x => (x > 0 ? '+' : '') + x + ' dB', 'Softer or crisper') : '<p class="muted xs">Natural voices also have expression, rhythm, warmth and clarity.</p>'}
    <button class="btn sm ghost" data-act7="ttsreset" data-book="${book ? 1 : ''}">Reset voice settings</button>`;
}
const TFMT = {ttsSpeed: x => x.toFixed(2).replace(/0$/, '') + '×', ttsPitch: x => (x >= 1 ? '+' : '') + Math.round((x - 1) * 100) + '%', ttsVol: x => Math.round(x * 100) + '%', ttsGap: x => x.toFixed(1) + ' s', ttsParaGap: x => x.toFixed(1) + ' s', ttsBass: x => (x > 0 ? '+' : '') + x + ' dB', ttsTreble: x => (x > 0 ? '+' : '') + x + ' dB'};
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset && t.dataset.tset7) { const k = t.dataset.tset7, v = +t.value; setT(k, v, !!t.dataset.book); const o = t.parentElement.querySelector('output'); if (o) o.textContent = (TFMT[k] || (x => Math.round(x * 100) + '%'))(v); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches && t.matches('[data-vsel7]')) { const book = !!t.dataset.book; if (book) setT('voice', t.value, true); else { S.prefs.voiceId = t.value; save('prefs'); } toast(book ? 'This book now reads in ' + pvName(t.value).split(' · ')[0] : 'Default voice changed'); if (R.el) refreshPanel(); else render(true); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act7]'); if (!b) return;
  if (b.dataset.act7 === 'voices') return voicesPage();
  if (b.dataset.act7 === 'ttsreset') { const book = !!b.dataset.book; if (book && R.b && S.prefs.bookVoice) delete S.prefs.bookVoice[R.b.id]; else Object.keys(TTS_D).forEach(k => delete S.prefs[k]); save('prefs'); toast('Voice settings reset'); if (R.el) refreshPanel(); else render(true); }
}, true);

function voicesPage() {
  const ov = sheet('Voices', '<div id="vbody"></div>'); const sh = $('.sheet', ov); sh.classList.add('page');
  sh.querySelector('header').insertAdjacentHTML('afterbegin', `<button class="ib" data-vback aria-label="Back">${ico('chevl')}</button>`); sh.querySelector('[data-vback]').onclick = () => closeOv(ov);
  const body = $('#vbody', ov); let q = '', lang = '', qual = '', busy = {}, engine = S.prefs.pvIn.length > 0;
  const forBook = !!R.el, pref = 'English';
  const draw = () => {
    const sel = forBook ? curPV() : (S.prefs.voiceId || 'en_US-lessac-medium');
    const card = (v, have) => { const using = v.key === sel;
      return `<div class="vcard ${using ? 'on' : ''}"><button class="vplay" data-vprev="${v.key}" aria-label="Hear ${esc(v.name)}">${ico('play', 20)}</button>
        <span class="grow"><b>${esc(v.name)}${using ? ' <span class="pill acc">In use</span>' : ''}</b><small>${esc(v.language)} · ${esc(v.country)}</small>
        <span class="vtags"><span class="pill">${PQ[v.quality]}</span>${v.speakers > 1 ? `<span class="pill">${v.speakers} voices</span>` : ''}<span class="pill">${v.mb} MB</span></span>
        ${busy[v.key] != null ? `<span class="bar" style="margin-top:8px"><i style="width:${busy[v.key]}%"></i></span>` : ''}</span>
        <span class="vact">${have ? `${using ? '' : `<button class="btn sm pri" data-vuse="${v.key}">Use</button>`}<button class="ib" data-vdel="${v.key}" aria-label="Remove ${esc(v.name)}">${ico('trash', 18)}</button>` : `<button class="btn sm" data-vget="${v.key}" ${busy[v.key] != null ? 'disabled' : ''}>${busy[v.key] != null ? Math.round(busy[v.key]) + '%' : ico('dl', 16) + 'Get'}</button>`}</span></div>`; };
    const ql = q.toLowerCase(), match = v => (!ql || (v.language + ' ' + v.country + ' ' + v.name).toLowerCase().includes(ql)) && (!lang || v.language === lang) && (!qual || v.quality === qual);
    const have = PVOICES.filter(v => S.prefs.pvIn.includes(v.key)), more = PVOICES.filter(v => !S.prefs.pvIn.includes(v.key) && match(v));
    const groups = {}; more.forEach(v => (groups[v.language] = groups[v.language] || []).push(v));
    const langs = [...new Set(PVOICES.map(v => v.language))].sort();
    body.innerHTML = `<div class="vhero"><div class="vhicon">${ico('head', 28)}</div><div><h3>Natural voices</h3><p class="sm muted">They run on this device, offline, on every platform, and sound like a person reading. Each voice downloads once (most are 20 to 75 MB); the first one also gets the speech engine (28 MB, once). ${forBook ? '<b>Use</b> sets the voice for <b>this book</b>.' : '<b>Use</b> sets the voice for every book that doesn\'t have its own.'}</p></div></div>
      <h4 class="vh">On this device ${have.length ? `<small>${have.reduce((n, v) => n + v.mb, 0) + (engine ? 28 : 0)} MB used</small>` : ''}</h4>
      ${have.length ? `<div class="vgrid">${have.map(v => card(v, true)).join('')}</div>` : '<p class="muted sm">No voices yet. Pick one below: try a few, they\'re easy to remove.</p>'}
      <h4 class="vh">Get more voices <small>193 in 59 languages (a sample here)</small></h4>
      <div class="vfilters"><input type="search" placeholder="Search by language, country or name" data-vq value="${esc(q)}">
        <select data-vlang aria-label="Language"><option value="">All languages</option>${langs.map(l => `<option ${l === lang ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select data-vqual aria-label="Quality"><option value="">Any quality</option>${Object.entries(PQ).map(([k, l]) => `<option value="${k}" ${k === qual ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${Object.entries(groups).sort((a, b) => (b[0] === pref) - (a[0] === pref) || a[0].localeCompare(b[0])).map(([l, vs]) => `<h5 class="vlang">${l} <small>${vs.length}</small></h5><div class="vgrid">${vs.map(v => card(v, false)).join('')}</div>`).join('') || '<p class="muted sm">No voices match.</p>'}
      <p class="muted xs" style="margin-top:18px">HD voices sound best and are the largest; Light voices are smaller and quicker on older phones. ${engine ? 'Speech engine installed. <button class="linkbtn" data-veng>Remove it</button>.' : ''} Voices are from the Piper project; each has its own licence.</p>`;
  };
  draw();
  body.addEventListener('input', e => { if (e.target.matches('[data-vq]')) { q = e.target.value; draw(); const i = $('[data-vq]', body); i.focus(); i.setSelectionRange(q.length, q.length); } });
  body.addEventListener('change', e => { if (e.target.matches('[data-vlang]')) { lang = e.target.value; draw(); } if (e.target.matches('[data-vqual]')) { qual = e.target.value; draw(); } });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.vget) { busy[d.vget] = 0; draw(); const tk = setInterval(() => { busy[d.vget] += 9 + Math.random() * 8; if (busy[d.vget] >= 100) { clearInterval(tk); delete busy[d.vget]; S.prefs.pvIn.push(d.vget); engine = true; save('prefs'); toast(`${PVOICES.find(v => v.key === d.vget).name} is ready`); } draw(); }, 160); return; }
    if (d.vuse) { if (forBook) setT('voice', d.vuse, true); else { S.prefs.voiceId = d.vuse; save('prefs'); } toast(forBook ? 'This book now reads in ' + pvName(d.vuse).split(' · ')[0] : 'Default voice changed'); draw(); if (R.el) refreshPanel(); return; }
    if (d.vdel) { S.prefs.pvIn = S.prefs.pvIn.filter(k => k !== d.vdel); save('prefs'); toast('Voice removed'); return draw(); }
    if (d.veng) { engine = false; toast('Speech engine removed'); return draw(); }
    if (d.vprev) return toast('“Marley was dead, to begin with.” (a sample of ' + PVOICES.find(v => v.key === d.vprev).name + ')');
  });
}

document.addEventListener('click', e => { const b = e.target.closest('[data-follow7]'); if (!b) return; S.prefs.follow = b.dataset.follow7; save('prefs'); if (R.el) { R.el.className = readerClasses(); refreshPanel(); } });

// Picture-in-picture and lock-screen previews (the real app uses Android's picture-in-picture and a
// media notification, and the Document Picture-in-Picture window on Windows, Linux and the web).
function curSentence() { const t = R.tts, ss = R.el ? $$('.s', R.el) : []; const s = ss[(t && t.s) || 0]; return s ? $$('.w', s).map((w, i) => `<span class="${t && i === t.w ? 'pw' : t && i < t.w ? 'pd' : ''}">${esc(w.textContent)}</span>`).join(' ') : 'The light did not fall where it should.'; }
function pipDemo() {
  $$('.pipwin').forEach(x => x.remove());
  const w = document.createElement('div'); w.className = 'pipwin'; w.innerHTML = `<div class="piph"><span class="grow">${esc(R.b ? R.b.t : 'Static Over Ardent')}<small>Chapter 2 · ${esc(pvName(curPV()).split(' · ')[0])}</small></span><button class="ib" data-pipx aria-label="Close">${ico('x', 16)}</button></div><p class="pipt">${curSentence()}</p><div class="pipc"><button class="ib" data-tts="back" aria-label="Previous sentence">${ico('undo', 18)}</button><button class="pipplay" data-tts="toggle" aria-label="Play or pause">${ico(R.tts && R.tts.on ? 'pause' : 'play', 20)}</button><button class="ib" data-tts="fwd" aria-label="Next sentence">${ico('redo', 18)}</button></div>`;
  document.body.appendChild(w); w.querySelector('[data-pipx]').onclick = () => { clearInterval(w._t); w.remove(); };
  w._t = setInterval(() => { if (!w.isConnected) return clearInterval(w._t); w.querySelector('.pipt').innerHTML = curSentence(); }, 250);
  toast('This floats over other apps while FluidLibrary reads');
}
function lockDemo() {
  const ov = sheet('Lock screen', `<div class="lockdemo"><div class="lkclock">9:41</div><div class="lkcard"><div class="lkart">${R.b ? cover(R.b, 'xs') : ''}</div><div class="grow"><b>${esc(R.b ? R.b.t : 'Static Over Ardent')}</b><small>FluidLibrary · Chapter 2</small><p class="lks">${curSentence()}</p><div class="lkbar"><i style="width:34%"></i></div></div><div class="lkc"><button class="ib">${ico('undo', 20)}</button><button class="ib">${ico(R.tts && R.tts.on ? 'pause' : 'play', 24)}</button><button class="ib">${ico('redo', 20)}</button></div></div></div><p class="muted sm">Play, pause and skip a sentence from the lock screen, the notification shade, headphones or a car. The sentence being read shows too.</p>`, {center: true});
}
document.addEventListener('click', e => { const b = e.target.closest('[data-act7]'); if (!b) return; if (b.dataset.act7 === 'pipdemo') pipDemo(); if (b.dataset.act7 === 'lockdemo') lockDemo(); }, true);

// The Listen panel, organized for phones: who's reading (a voice card), how fast (quick buttons),
// then everything else folded into sections that show their current values.
const OPEN_ACC = new Set();
const openAcc = k => OPEN_ACC.has(k) ? 'open' : '';
document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.lacc')) { if (d.open) OPEN_ACC.add(d.dataset.acc); else OPEN_ACC.delete(d.dataset.acc); } }, true);
function listenOrganized(book = true) {
  const gOpt = k => (S.prefs[k] != null ? S.prefs[k] : TTS_D[k]);
  const opt = book ? tOpt : gOpt, bk = book ? '1' : '';
  const gid = (v => (v === 'system' || /^[pkcs]:/.test(v)) ? v : 'p:' + v)(S.prefs.voiceId || 'p:' + (S.prefs.pvIn[0] || 'en_US-lessac-medium'));
  const id = book ? curPV() : gid, m = allMine().find(x => x.id === id || x.id === 'p:' + id), own = book && !!((S.prefs.bookVoice || {})[R.b.id] || {}).voice;
  const changed = book ? Object.keys((S.prefs.bookVoice || {})[R.b.id] || {}) : [];
  const name = m ? m.name : 'Your device\'s voice', kind = m ? m.kind : 'Device', sub = m ? m.sub : 'The voice built into this device';
  const sl = (k, label, min, max, st, fmt, sub2) => `<label class="tslider"><span>${label}${sub2 ? `<small>${sub2}</small>` : ''}</span><input type="range" min="${min}" max="${max}" step="${st}" value="${opt(k)}" data-tset7="${k}" data-book="${bk}"><output>${fmt(opt(k))}</output></label>`;
  const pct = x => Math.round(x * 100) + '%', db = x => (x > 0 ? '+' : '') + x + ' dB', sec = x => (+x).toFixed(1) + ' s', pitch = x => (x >= 1 ? '+' : '') + Math.round((x - 1) * 100) + '%';
  const sp = opt('ttsSpeed'), nat = id !== 'system';
  const acc = (k, icon, title, summary, body) => `<details class="lacc" data-acc="${k}" ${openAcc(k)}><summary><span>${ico(icon, 18)}${title}</span><small>${summary}</small></summary><div class="laccb">${body}</div></details>`;
  return `<div class="lvoice"><div class="lav">${esc(name[0])}</div><div class="grow"><b>${esc(name)} <span class="pill ${KINDC[kind] || ''}">${kind}</span></b><small>${esc(sub)}</small><small class="muted">${book ? (own ? 'Chosen for this book' : 'Same as your other books') : 'Every book reads with this unless you change it for that book'}</small></div><button class="btn sm pri" data-act7="voices">Change</button></div>
    ${book ? `<div class="lscope ${changed.length ? 'own' : ''}">${changed.length ? `${ico('book', 16)}<span class="grow">This book has its own voice settings<small>${changed.length} change${changed.length > 1 ? 's' : ''} from your defaults</small></span><button class="btn sm ghost" data-act7="ttsdefault">Use for all books</button><button class="btn sm ghost" data-act7="ttsreset" data-book="1">Reset</button>` : `${ico('book', 16)}<span class="grow">This book uses your read-aloud defaults<small>Change anything here and it's kept for this book only</small></span><button class="btn sm ghost" data-act7="ttsglobal">${ico('gear', 16)}Defaults</button>`}</div>` : ''}
    <div class="lspeed"><span>Speed</span><div class="lchips">${[.75, 1, 1.25, 1.5, 2].map(x => `<button class="chip ${Math.abs(sp - x) < .01 ? 'on' : ''}" data-lspeed="${x}" data-book="${bk}">${x}×</button>`).join('')}</div></div>
    ${acc('fine', 'sliders', 'Speed and volume', `${sp}× · ${pct(opt('ttsVol'))}`, sl('ttsSpeed', 'Exact speed', .5, 3, .05, x => (+x).toFixed(2).replace(/0$/, '') + '×') + sl('ttsVol', 'Volume', .1, 1, .05, pct))}
    ${nat ? acc('character', 'wand', 'Voice tweaks', `pitch ${pitch(opt('ttsPitch'))} · expression ${pct(opt('ttsExpr'))} · warmth ${db(opt('ttsBass'))}`, `<p class="rsnote">Adjust how this voice sounds${book ? ' in this book' : ''}. To keep a tweak as a voice of its own, save it as a custom voice.</p>` + sl('ttsPitch', 'Pitch', .7, 1.4, .02, pitch) + sl('ttsExpr', 'Expression', .2, 1.2, .02, pct, 'Flatter or livelier') + sl('ttsVar', 'Rhythm', .2, 1.4, .02, pct, 'Steady or more varied timing') + sl('ttsBass', 'Warmth', -8, 8, 1, db, 'Less or more bass') + sl('ttsTreble', 'Clarity', -8, 8, 1, db, 'Softer or crisper') + `<button class="btn sm" data-act7="savetweak">${ico('wand', 16)}Save as a custom voice</button>`) : ''}
    ${acc('style', 'book', 'Reading style', readingStyleSummary(), readingStyleHTML(book, sl, sec))}
    ${acc('says', 'aa', 'Pronunciations', `${S.prefs.narr.says.length} word${S.prefs.narr.says.length === 1 ? '' : 's'} fixed`, pronunciationsHTML(book))}
    ${acc('follow', 'eye', 'Follow along', `${{box: 'Word box', under: 'Underline', karaoke: 'Karaoke'}[S.prefs.follow || 'box']}${S.prefs.followTurn !== false ? ' · turns pages' : ''}`,
      `<div class="seg wide" role="group">${[['box', 'Word box'], ['under', 'Underline'], ['karaoke', 'Karaoke']].map(([v, l]) => `<button type="button" data-follow7="${v}" class="${(S.prefs.follow || 'box') === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="muted xs" style="margin:6px 0">${{box: 'The word being read gets a solid box; its sentence is softly tinted.', under: 'The word being read is underlined; nothing else changes.', karaoke: 'Words change colour as they are read, like song lyrics.'}[S.prefs.follow || 'box']}</p>
      ${sw('prefs.followTurn', S.prefs.followTurn !== false, 'Turn pages for me', 'Page away yourself and it waits, with a button back')}${sw('prefs.followDim', !!S.prefs.followDim, 'Dim the rest of the page')}`)}
    ${acc('leave', 'bell', 'When you leave the app', `${S.prefs.bgRead !== false ? 'keeps reading' : 'stops'}${S.prefs.pip !== false ? ' · floating window' : ''}`,
      `${sw('prefs.bgRead', S.prefs.bgRead !== false, 'Keep reading in the background', 'Lock screen, notification, headphone and car controls')}${sw('prefs.pip', S.prefs.pip !== false, 'Floating sentence window', 'Shows the sentence word by word over other apps')}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 2px"><button class="btn sm" data-act7="pipdemo">${ico('expand', 16)}Preview the window</button><button class="btn sm ghost" data-act7="lockdemo">${ico('bell', 16)}Preview the lock screen</button></div>`)}
    ${book ? '' : `<div class="lfoot"><button class="btn sm ghost" data-act7="ttsreset">Reset read-aloud defaults</button></div>`}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lspeed],[data-act7="narr"]'); if (!b) return;
  e.stopPropagation();
  if (b.dataset.lspeed) { setT('ttsSpeed', +b.dataset.lspeed, !!b.dataset.book); if (R.el) refreshPanel(); else render(true); return; }
  voicesPage('narration');
}, true);
// the sleep timer sits right under the play button

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act7="ttsdefault"],[data-act7="ttsglobal"]'); if (!b) return;
  if (b.dataset.act7 === 'ttsdefault') { const own = (S.prefs.bookVoice || {})[R.b.id] || {}; Object.entries(own).forEach(([k, v]) => { if (k === 'voice') S.prefs.voiceId = v; else S.prefs[k] = v; }); delete S.prefs.bookVoice[R.b.id]; save('prefs'); toast('These are now your read-aloud defaults for every book'); return refreshPanel(); }
  if (b.dataset.act7 === 'ttsglobal') { closeReader && closeReader(); location.hash = '#prefs-listening'; }
}, true);
// Books with their own read-aloud settings (like the per-book display list)
function ownVoiceBooks() {
  const L = Object.entries(S.prefs.bookVoice || {}).filter(([id, o]) => Object.keys(o).length && byId(id));
  return group(`Books with their own voice settings ${L.length ? `<span class="pill">${L.length}</span>` : ''}`, L.length ? L.map(([id, o]) => { const b = byId(id); return `<div class="row">${cover(b, 'xs')}<span class="grow"><b>${esc(b.t)}</b><small>${Object.keys(o).map(k => k === 'voice' ? pvName(o[k]).split(' · ')[0] : k === 'ttsSpeed' ? o[k] + '×' : {ttsPitch: 'pitch', ttsVol: 'volume', ttsGap: 'pauses', ttsParaGap: 'pauses', ttsExpr: 'expression', ttsVar: 'rhythm', ttsBass: 'warmth', ttsTreble: 'clarity'}[k]).filter((x, i, a) => a.indexOf(x) === i).join(' · ')}</small></span><button class="btn sm ghost" data-ownv="${id}">Use defaults</button></div>`; }).join('') : '<p class="muted sm">None yet. Every book reads with your defaults.</p>');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ownv]'); if (!b) return; delete S.prefs.bookVoice[b.dataset.ownv]; save('prefs'); toast('That book now reads with your defaults'); render(true); }, true);

// Reading style: how the book is read, whatever the voice.
function readingStyleSummary() { const n = S.prefs.narr; return [{tight: 'tight pauses', natural: 'natural pauses', relaxed: 'relaxed pauses'}[n.pauses], n.dialogue ? 'dialogue voice' : '', n.master ? 'studio sound' : ''].filter(Boolean).join(' · '); }
function readingStyleHTML(book, sl, sec) {
  const n = S.prefs.narr, row = (k, t, sub) => `<div class="row"><span class="grow">${t}<small>${sub}</small></span><label class="sw2"><input type="checkbox" data-rsw="${k}" ${n[k] ? 'checked' : ''}><span></span></label></div>`;
  return `<h5 class="vlang">Pauses</h5><div class="seg wide" role="group">${[['tight', 'Tight'], ['natural', 'Natural'], ['relaxed', 'Relaxed']].map(([k, l]) => `<button type="button" data-rpause="${k}" class="${n.pauses === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <p class="rsnote">Short at commas and dashes, longer at paragraphs, a beat at scene breaks, a breath before each chapter. Fine-tune:</p>
    ${sl('ttsGap', 'Extra between sentences', 0, 1.5, .1, sec)}${sl('ttsParaGap', 'Extra at a new paragraph', 0, 2, .1, sec)}
    <h5 class="vlang">Narration</h5>
    ${row('clean', 'Smart reading', 'Numbers, dates, money, abbreviations and Roman numerals read the way a narrator says them')}
    ${row('emph', 'Emphasis', 'Words in italics get a little stress')}
    ${row('dialogue', 'A different voice for dialogue', 'Words in quotes are read in a second voice')}
    ${n.dialogue ? `<div class="row"><span class="grow">Dialogue voice<small>A custom voice's own partner is used when it has one</small></span><select data-rdv style="width:auto;max-width:180px">${allMine().map(v => `<option value="${v.id}" ${v.id === n.dvoice ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>` : ''}
    <label class="tslider"><span>Humanize<small>Tiny natural changes in pace and pitch, so it never sounds like a loop</small></span><input type="range" min="0" max="100" step="5" value="${n.human}" data-rrange="human"><output>${n.human}%</output></label>
    <h5 class="vlang">Sound</h5>
    ${row('master', 'Studio sound', 'Audiobook mastering: even loudness, no rumble, softer harsh "s" sounds')}
    <label class="tslider"><span>Room<small>From a dry booth to a warm, quiet room</small></span><input type="range" min="0" max="100" step="5" value="${n.room}" data-rrange="room"><output>${n.room}%</output></label>`;
}
function pronunciationsHTML(book) {
  const n = S.prefs.narr;
  return `<p class="rsnote">Fix how names and words are said, for every voice.</p>
    <div class="seg wide" role="group" style="margin:0 0 8px">${[['all', 'All books'], ['book', book ? 'This book' : 'One book…']].map(([k, l]) => `<button type="button" data-rscope="${k}" class="${(n.scope || 'all') === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${n.says.map(([w, x], i) => `<div class="row"><span class="grow"><b>${esc(w)}</b><small>said as “${esc(x)}”</small></span><button class="ib" aria-label="Hear it" data-rhear>${ico('play', 18)}</button><button class="ib" data-rsaydel="${i}" aria-label="Remove">${ico('trash', 18)}</button></div>`).join('')}
    <div class="vsay"><input type="text" placeholder="Word" data-rsw1><input type="text" placeholder="Say it like" data-rsw2><button class="btn sm" data-rsayadd>Add</button></div>
    <p class="muted xs">Names found in this book: <button class="linkbtn" data-rsug>Saltmere</button> · <button class="linkbtn" data-rsug>Corrin</button> · <button class="linkbtn" data-rsug>Wren</button></p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0"><button class="btn sm" data-rimport>${ico('dl', 16)}Import a file</button><button class="btn sm ghost" data-rexport>${ico('share', 16)}Export</button></div>
    <p class="muted xs">Imports .pls (the W3C standard audiobook tools use), .csv or .tsv (word, then how to say it), .json and .txt. You review new and changed words first.</p>`;
}
const rsRefresh = () => { if (R.el) refreshPanel(); else render(true); };
document.addEventListener('change', e => { const t = e.target; if (!t.matches) return;
  if (t.matches('[data-rsw]')) { S.prefs.narr[t.dataset.rsw] = t.checked; save('prefs'); rsRefresh(); }
  if (t.matches('[data-rdv]')) { S.prefs.narr.dvoice = t.value; save('prefs'); } });
document.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('[data-rrange]')) { S.prefs.narr[t.dataset.rrange] = +t.value; t.parentElement.querySelector('output').textContent = t.value + '%'; save('prefs'); } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rpause],[data-rscope],[data-rsaydel],[data-rsayadd],[data-rsug],[data-rimport],[data-rexport],[data-rhear],[data-act7="savetweak"]'); if (!b) return; e.stopPropagation(); const d = b.dataset, n = S.prefs.narr;
  if (d.rpause) { n.pauses = d.rpause; save('prefs'); return rsRefresh(); }
  if (d.rscope) { n.scope = d.rscope; save('prefs'); return rsRefresh(); }
  if (d.rsaydel) { n.says.splice(+d.rsaydel, 1); save('prefs'); return rsRefresh(); }
  if (d.rsayadd != null) { const w = $('[data-rsw1]').value.trim(), x = $('[data-rsw2]').value.trim(); if (!w || !x) return toast('Type the word and how to say it'); n.says.push([w, x]); save('prefs'); return rsRefresh(); }
  if (d.rsug != null) { $('[data-rsw1]').value = b.textContent; return $('[data-rsw2]').focus(); }
  if (d.rhear != null) return toast('(sample of the pronunciation)');
  if (d.rexport != null) return toast('Saved FluidLibrary pronunciations.pls');
  if (d.rimport != null) {
    const ov2 = sheet('Import pronunciations', `<p class="sm"><b>fantasy-names.pls</b> · 26 words</p><div class="row"><span class="grow"><b>Aerith</b><small>said as “AIR-ith” · new</small></span><input type="checkbox" checked></div><div class="row"><span class="grow"><b>Caelum</b><small>said as “KAY-lum” · new</small></span><input type="checkbox" checked></div><div class="row"><span class="grow"><b>Saltmere</b><small>“SALT-mare” (you have “SALT-meer”) · changed</small></span><input type="checkbox"></div><p class="muted xs">…and 23 more new words</p>`, {center: true, foot: '<button class="btn pri" data-rimpok>Add 25 words</button>'});
    ov2.querySelector('[data-rimpok]').onclick = () => { n.says.push(['Aerith', 'AIR-ith'], ['Caelum', 'KAY-lum']); save('prefs'); closeOv(ov2); toast('Added 25 pronunciations'); rsRefresh(); };
    return;
  }
  if (d.act7 === 'savetweak') { voicesPage('create'); toast('Name it and save: it starts from these tweaks'); }
}, true);
/* ---------- round 7b: the Voices page redesigned: My voices, Discover, Create, Voice server ---------- */
// Simulated. Real app: Piper voices (light, 59 languages), Kokoro "Studio" voices (most natural,
// English first; one ~90 MB engine, then each voice is half a megabyte), custom voices made from a
// downloaded voice (a blend of Studio voices, or any voice with its own sound settings), and an
// optional self-hosted voice server (any OpenAI-compatible speech endpoint, e.g. one that clones voices).
const KVOICES = [
  ['af_heart','Heart','American English','F','A','Warm, close, storyteller'],['af_bella','Bella','American English','F','A-','Bright, expressive'],['af_nicole','Nicole','American English','F','B-','Soft, whispery, calm'],
  ['af_aoede','Aoede','American English','F','C+','Light, airy'],['af_sarah','Sarah','American English','F','C+','Clear, even'],['am_michael','Michael','American English','M','C+','Deep, steady narrator'],
  ['am_fenrir','Fenrir','American English','M','C+','Strong, dramatic'],['am_puck','Puck','American English','M','C+','Playful, quick'],['bf_emma','Emma','British English','F','B-','Polished, warm'],
  ['bf_isabella','Isabella','British English','F','C','Soft, elegant'],['bm_george','George','British English','M','C','Classic narrator'],['bm_fable','Fable','British English','M','C','Gentle storyteller'],
  ['ff_siwis','Siwis','French','F','B-','Clear, natural'],['jf_alpha','Alpha','Japanese','F','C+','Calm, bright'],['zf_xiaobei','Xiaobei','Mandarin Chinese','F','D','Light'],['ef_dora','Dora','Spanish','F','C','Friendly'],
  ['if_sara','Sara','Italian','F','C','Warm'],['pf_dora','Dora','Brazilian Portuguese','F','C','Warm'],['hf_alpha','Alpha','Hindi','F','C','Clear'],
].map(([key, name, language, g, grade, feel]) => ({key, name, language, g, grade, feel}));
if (!S.prefs.narr) S.prefs.narr = {clean: true, pauses: 'natural', dialogue: false, dvoice: 'k:af_bella', human: 30, master: true, room: 20, emph: true, says: [['Saltmere', 'SALT-meer'], ['Corrin', 'KOR-in']]};
if (!S.prefs.vs) S.prefs.vs = {studio: false, kIn: [], custom: [{id: 'c1', name: 'Bedtime', base: 'kokoro', mix: [['af_heart', 70], ['af_nicole', 30]], speed: .9, pitch: .96, expr: .55, warmth: 3, clarity: -2, dlg: 'p:en_US-lessac-medium'}], server: null};
const VS = S.prefs.vs;
const allMine = () => [
  ...S.prefs.pvIn.map(k => ({id: 'p:' + k, kind: 'Light', name: (PVOICES.find(v => v.key === k) || {}).name || k, sub: ((v => v ? v.language + ' · ' + v.country : '')(PVOICES.find(v => v.key === k)))})),
  ...VS.kIn.map(k => ({id: 'k:' + k, kind: 'Studio', name: KVOICES.find(v => v.key === k).name, sub: KVOICES.find(v => v.key === k).language + ' · ' + KVOICES.find(v => v.key === k).feel})),
  ...VS.custom.map(c => ({id: 'c:' + c.id, kind: 'Custom', name: c.name, sub: voiceBlurb(c) + (c.dlg && c.dlg !== 'none' ? ' · dialogue: ' + (c.dlg.startsWith('k:') ? (KVOICES.find(v => 'k:' + v.key === c.dlg) || {}).name : c.dlg.startsWith('p:') ? (PVOICES.find(v => 'p:' + v.key === c.dlg) || {}).name : (VS.custom.find(x => 'c:' + x.id === c.dlg) || {}).name) : '')})),
  ...(VS.server ? VS.server.voices.map(v => ({id: 's:' + v, kind: 'Server', name: v, sub: 'On ' + VS.server.url})) : []),
];
const KINDC = {Light: '', Studio: 'acc', Custom: 'ok', Server: ''};
/* round 8d: the voice editor follows how pro voice tools are laid out (pitch and formant shifters,
   channel strips, voice changers): the speech engine's own settings first, then pitch and formant,
   then a chain of effect modules in signal order. Every module has an on/off switch (bypass), the
   effects have a Mix (dry/wet), and every control uses its real unit: semitones and cents, Hz, ms,
   dB and ratio. Simple shows the handful most people need; Advanced shows every control.
   [key, label, help, min, max, step, unit, default, lightOnly, simple] */
const VPROPS = [
  ['Delivery', [
    ['speed', 'Rate', 'Speaking speed', .5, 3, .05, '×', 1, false, true],
    ['inton', 'Pitch range', 'How far the pitch moves: flat and calm, or lively', 0, 200, 5, '%', 100, false, true],
    ['stab', 'Stability', 'Higher is steadier and more even; lower is more varied from sentence to sentence', 0, 100, 1, '%', 70],
  ]],
  ['Pitch and formant', [
    ['pitch', 'Pitch', 'The note the voice speaks on. The voice stays the same person', -12, 12, .5, 'st', 0, false, true],
    ['cents', 'Fine tune', 'Hundredths of a semitone', -100, 100, 1, 'ct', 0],
    ['formant', 'Formant', 'The size of the voice: lower is deeper and bigger (more masculine), higher is lighter and smaller (more feminine)', -12, 12, .1, 'st', 0, false, true],
  ]],
  ['Voice quality', [
    ['breath', 'Breathiness', 'Clear, or soft and airy like a whisper', 0, 100, 1, '%', 0, false, true],
    ['rasp', 'Roughness', 'Smooth, or rough and gravelly', 0, 100, 1, '%', 0, false, true],
  ]],
  ['EQ', [
    ['lowcut', 'Low cut', 'Removes rumble below this', 20, 400, 5, 'Hz', 70],
    ['warmth', 'Low shelf', 'Bass: thinner or warmer', -12, 12, .5, 'dB', 0, false, true],
    ['warmf', 'Low shelf frequency', '', 60, 400, 5, 'Hz', 150],
    ['body', 'Low mid', 'Body: thin or full', -12, 12, .5, 'dB', 0],
    ['bodyf', 'Low mid frequency', '', 200, 1000, 10, 'Hz', 400],
    ['presence', 'High mid', 'Presence: further back or more upfront', -12, 12, .5, 'dB', 0],
    ['presf', 'High mid frequency', '', 1500, 6000, 50, 'Hz', 3000],
    ['clarity', 'High shelf', 'Air: softer or crisper', -12, 12, .5, 'dB', 0, false, true],
    ['clarf', 'High shelf frequency', '', 4000, 14000, 100, 'Hz', 8000],
    ['highcut', 'High cut', 'Removes hiss above this', 4000, 20000, 100, 'Hz', 20000],
  ]],
  ['Compressor', [
    ['thresh', 'Threshold', 'Words louder than this are turned down', -40, 0, .5, 'dB', -18],
    ['ratio', 'Ratio', 'How much they are turned down', 1, 10, .1, ':1', 3],
    ['attack', 'Attack', 'How quickly it reacts', 1, 100, 1, 'ms', 10],
    ['release', 'Release', 'How quickly it lets go', 20, 500, 5, 'ms', 120],
    ['makeup', 'Makeup gain', 'Brings the level back up', 0, 12, .5, 'dB', 3],
  ]],
  ['De-esser', [
    ['deessf', 'Frequency', 'Where the sharp "s" sounds are', 4000, 10000, 100, 'Hz', 6500],
    ['deess', 'Range', 'How much they can be turned down', 0, 12, .5, 'dB', 4],
  ]],
  ['Distortion', [
    ['drive', 'Drive', 'Clean to growling and overdriven', 0, 100, 1, '%', 30],
    ['tone', 'Tone', 'Darker or brighter distortion', 0, 100, 1, '%', 50],
    ['distmix', 'Mix', 'Dry voice to fully distorted', 0, 100, 1, '%', 100],
  ]],
  ['Ring modulator', [
    ['robnote', 'Frequency', 'Low for a buzzing machine voice, high for a metallic, alien one', 30, 400, 5, 'Hz', 90],
    ['robmix', 'Mix', '', 0, 100, 1, '%', 70],
  ]],
  ['Harmonizer', [
    ['iv1', 'Voice 1 interval', 'A second voice this far from the main one', -24, 24, 1, 'st', -12],
    ['under', 'Voice 1 level', '', 0, 100, 1, '%', 50],
    ['iv2', 'Voice 2 interval', '', -24, 24, 1, 'st', 12],
    ['over', 'Voice 2 level', '', 0, 100, 1, '%', 0],
  ]],
  ['Band-pass filter', [
    ['rlow', 'Low cut', 'Removes everything below: radios and phones lose the bass', 150, 1200, 10, 'Hz', 400],
    ['rhigh', 'High cut', 'Removes everything above', 1500, 6000, 50, 'Hz', 3400],
    ['static', 'Noise', 'Hiss and crackle behind the voice', 0, 100, 1, '%', 10],
  ]],
  ['Chorus', [
    ['chrate', 'Rate', 'How fast it shimmers', .1, 5, .1, 'Hz', .8],
    ['chdepth', 'Depth', 'How wide', 0, 100, 1, '%', 30],
    ['chmix', 'Mix', '', 0, 100, 1, '%', 40],
  ]],
  ['Vibrato', [
    ['vibrate', 'Rate', 'Wavering speed: ghostly or underwater', 1, 10, .1, 'Hz', 5],
    ['vibdepth', 'Depth', 'How far the pitch wavers', 0, 100, 1, 'ct', 25],
  ]],
  ['Delay', [
    ['echot', 'Time', 'Time between repeats', 50, 1000, 10, 'ms', 250],
    ['feedback', 'Feedback', 'How many repeats', 0, 90, 1, '%', 35],
    ['echomix', 'Mix', '', 0, 100, 1, '%', 25],
  ]],
  ['Reverb', [
    ['size', 'Size', 'Small booth to a cathedral', 0, 100, 1, '%', 30],
    ['decay', 'Decay', 'How long the room rings', .2, 8, .1, 's', 1.2],
    ['predelay', 'Pre-delay', 'Gap before the room answers', 0, 150, 1, 'ms', 20],
    ['revmix', 'Mix', 'Dry to roomy', 0, 100, 1, '%', 15, false, true],
  ]],
  ['Output', [
    ['volume', 'Output gain', 'Louder or quieter than other voices', -24, 12, .5, 'dB', 0, false, true],
  ]],
  ['Pauses', [
    ['psent', 'After sentences', 'Shorter or longer than Reading style sets', 0, 300, 5, '%', 100],
    ['pcomma', 'At commas and dashes', '', 0, 300, 5, '%', 100],
    ['ppara', 'Between paragraphs', '', 0, 300, 5, '%', 100],
  ]],
];
// Modules with an on/off switch, and whether they're on for a new voice (like a channel strip's defaults).
const VMOD = {EQ: ['eqOn', 1, 'Shape the tone, band by band'], Compressor: ['compOn', 1, 'Evens out loud and quiet words'], 'De-esser': ['deessOn', 1, 'Tames sharp "s" and "sh" sounds'],
  Distortion: ['distOn', 0, 'Overdrive and grit'], 'Ring modulator': ['robotOn', 0, 'Metallic, robotic tone'], Harmonizer: ['octOn', 0, 'Extra voices at other pitches'],
  'Band-pass filter': ['radioOn', 0, 'Only a band of frequencies: radio, phone, walkie-talkie'], Chorus: ['chorOn', 0, 'Several voices at once'], Vibrato: ['vibOn', 0, 'A wavering pitch'],
  Delay: ['delayOn', 0, 'Echoes'], Reverb: ['revOn', 1, 'The room the voice is in']};
const VMODHELP = {Delivery: 'How the speech engine reads', 'Pitch and formant': 'Lower or higher, and the size of the voice', 'Voice quality': 'Breath and grit in the voice', Output: 'Final level, with a limiter so it never clips', Pauses: 'Timing between sentences and paragraphs'};
const VDEF = Object.assign(Object.fromEntries(VPROPS.flatMap(([, ps]) => ps.map(x => [x[0], x[7]]))), Object.fromEntries(Object.values(VMOD).map(([k, on]) => [k, on])), {u9: 1});
const fmtV = (v, u) => u === '×' ? (+v).toFixed(2).replace(/0$/, '') + '×' : u === ':1' ? v + ':1' : (['dB', 'st', 'ct'].includes(u) || (u === '%' && v < 0) ? ((v > 0 ? '+' : '') + v) : v) + ({dB: ' dB', st: ' semitones', ct: ' cents', Hz: ' Hz', ms: ' ms', s: ' s', '%': '%'}[u] || '');
/* Characters: they set effect modules outright (switching others off), starting from the voice's own sound. */
const VFX = [
  ['none', 'None', {}],
  ['demon', 'Demon', {pitch: -7, formant: -4, inton: 70, octOn: 1, under: 70, distOn: 1, drive: 35, revOn: 1, revmix: 30, decay: 2.5}],
  ['robot', 'Robot', {robotOn: 1, robmix: 80, robnote: 90, inton: 0, stab: 100, chorOn: 1, chmix: 20}],
  ['radio', 'Radio', {radioOn: 1, rlow: 400, rhigh: 3400, static: 15, distOn: 1, drive: 20, revOn: 0}],
  ['phone', 'Telephone', {radioOn: 1, rlow: 500, rhigh: 3000, static: 0, distOn: 1, drive: 10, revOn: 0}],
  ['walkie', 'Walkie-talkie', {radioOn: 1, rlow: 600, rhigh: 2600, static: 40, distOn: 1, drive: 45, revOn: 0}],
  ['cave', 'Cave', {delayOn: 1, echot: 320, feedback: 45, echomix: 40, revOn: 1, revmix: 45, decay: 4, size: 90}],
  ['ghost', 'Ghost', {breath: 60, octOn: 1, under: 0, over: 30, vibOn: 1, vibdepth: 40, vibrate: 3, delayOn: 1, echot: 400, echomix: 30, revOn: 1, revmix: 45}],
  ['giant', 'Giant', {pitch: -5, formant: -5, speed: .85, octOn: 1, under: 40, revOn: 1, revmix: 30, size: 80}],
  ['tiny', 'Tiny', {pitch: 7, formant: 5, speed: 1.15}],
  ['alien', 'Alien', {formant: 3, robotOn: 1, robmix: 35, robnote: 220, vibOn: 1, vibdepth: 55, octOn: 1, under: 0, over: 25}],
  ['announcer', 'Stadium', {radioOn: 1, rlow: 250, rhigh: 6000, static: 0, delayOn: 1, echot: 180, echomix: 25, revOn: 1, revmix: 50, decay: 3, size: 95, compOn: 1, ratio: 6}],
];
const VOWN = ['speed', 'inton', 'stab', 'pitch', 'cents', 'formant', 'breath', 'rasp']; // the voice's own settings a character may change
const FXKEYS = Object.keys(VDEF).filter(k => !VOWN.includes(k) && !['psent', 'pcomma', 'ppara', 'volume', 'u9'].includes(k) && !VPROPS.find(([g]) => g === 'EQ')[1].some(x => x[0] === k) && !['eqOn', 'compOn', 'deessOn', 'thresh', 'ratio', 'attack', 'release', 'makeup', 'deessf', 'deess'].includes(k));
/* One-tap shapes: each nudges several controls, like a starting point you then fine-tune. */
const VSHAPES = [
  ['deeper', 'Deeper', {pitch: -3, formant: -1.5, warmth: 3}], ['lighter', 'Lighter', {pitch: 3, formant: 1.5, clarity: 2}],
  ['masc', 'More masculine', {pitch: -4, formant: -2.5, body: 2}], ['fem', 'More feminine', {pitch: 4, formant: 2.5, presence: 2}],
  ['older', 'Older', {speed: .9, pitch: -1, rasp: 30, stab: -15, breath: 10}], ['younger', 'Younger', {speed: 1.08, pitch: 2, formant: 1, inton: 25}],
  ['calm', 'Calmer', {speed: .92, inton: -30, breath: 15}], ['bright', 'Brighter', {inton: 30, presence: 3, clarity: 3}],
  ['whisper', 'Whisper', {breath: 85, volume: -3, inton: -40}], ['gravel', 'Gravelly', {rasp: 60, formant: -1, warmth: 2}],
];
// Earlier drafts: pitch as a ratio, expression as a fraction; round 8's depth (%) became the formant (semitones).
const fixVoice = c => {
  if (!c.u8 && !c.u9) { if (c.pitch != null) c.pitch = Math.round(12 * Math.log2(c.pitch) * 2) / 2; if (c.expr != null) c.expr = Math.round(c.expr * 100); }
  if (!c.u9 && c.depth != null) { c.formant = Math.round(c.depth / 3) / 2; delete c.depth; }
  if (c.vary != null) { c.stab = Math.max(0, 100 - c.vary); delete c.vary; } delete c.expr; delete c.rhythm;
  return Object.assign({}, VDEF, c, {u9: 1});
};
VS.custom = VS.custom.map(fixVoice);
const voiceBlurb = c => (c.base === 'kokoro' ? 'Blend of ' + c.mix.map(([k, w]) => (KVOICES.find(v => v.key === k) || {name: k}).name + ' ' + w + '%').join(', ') : 'Based on ' + ((PVOICES.find(v => 'p:' + v.key === c.base) || {}).name || c.base));
// A voice file: everything needed to rebuild the voice on another device. Base voices are named, not included.
const voiceFile = cs => JSON.stringify({fluidlibrary: 'voice', version: 1, voices: cs.map(c => { const o = Object.assign({}, c); delete o.id; delete o.u8; delete o.u9; delete o.pre; return o; })}, null, 2);

voicesPage = function voicesStudio(tab = 'mine', edit) {
  const ov = sheet('Voices', '<div id="vbody"></div>'); const sh = $('.sheet', ov); sh.classList.add('page');
  sh.querySelector('header').insertAdjacentHTML('afterbegin', `<button class="ib" data-vback aria-label="Back">${ico('chevl')}</button>`); sh.querySelector('[data-vback]').onclick = () => closeOv(ov);
  const body = $('#vbody', ov); const forBook = !!R.el; let busy = {}, q = '', fam = 'all';
  let draft = edit || null; const openG = {};
  const sel = () => forBook ? curPV() : (S.prefs.voiceId || 'en_US-lessac-medium');
  const tabs = () => `<div class="vtabs" role="tablist">${[['mine', 'My voices', 'user'], ['discover', 'Discover', 'search'], ['create', 'Create', 'wand'], ['server', 'Server', 'cloud']].map(([k, l, i]) => `<button role="tab" class="${tab === k ? 'on' : ''}" data-vtab="${k}" aria-selected="${tab === k}">${ico(i, 18)}<span>${l}</span></button>`).join('')}</div>`;
  const tryBox = () => `<div class="vtry"><input type="text" data-vtext value="It was a quiet night in Saltmere, and the lanterns were moving again."><span class="muted xs">Type anything to hear it in a voice</span></div>`;
  const mine = () => {
    const m = allMine(), using = sel();
    return `${tryBox()}<div class="vlist">${m.map(v => `<div class="vitem ${using === v.id || using === v.id.slice(2) ? 'on' : ''}"><button class="vplay" data-vhear="${v.id}" aria-label="Hear ${esc(v.name)}">${ico('play', 20)}</button>
      <span class="grow"><b>${esc(v.name)} <span class="pill ${KINDC[v.kind]}">${v.kind}</span>${using === v.id || using === v.id.slice(2) ? ' <span class="pill acc">In use</span>' : ''}</b><small>${esc(v.sub)}</small></span>
      <span class="vact">${v.kind === 'Custom' ? `<button class="ib" data-vedit="${v.id}" aria-label="Edit ${esc(v.name)}" title="Edit">${ico('edit', 18)}</button>` : ''}<button class="btn sm pri" data-vuse2="${v.id}">Use</button><button class="ib" data-vmore="${v.id}" aria-label="More">${ico('more', 18)}</button></span></div>`).join('') || '<p class="muted sm">No voices yet: find some in Discover.</p>'}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" data-vtab="discover">${ico('search', 16)}Get more voices</button><button class="btn" data-vtab="create">${ico('wand', 16)}Create a custom voice</button><button class="btn ghost" data-vimport>${ico('dl', 16)}Import</button>${VS.custom.length ? `<button class="btn ghost" data-vexportall>${ico('share', 16)}Export…</button>` : ''}</div>
      <p class="muted xs" style="margin-top:8px">Custom voices save as small .flvoice files you can back up, send to a friend or open on your other devices. The base voices they're made from download on the other device when needed.</p>`;
  };
  const discover = () => {
    const ql = q.toLowerCase();
    const studio = KVOICES.filter(v => !ql || (v.name + ' ' + v.language + ' ' + v.feel).toLowerCase().includes(ql));
    const light = PVOICES.filter(v => !S.prefs.pvIn.includes(v.key) && (!ql || (v.name + ' ' + v.language + ' ' + v.country).toLowerCase().includes(ql)));
    return `<div class="vfilters"><input type="search" placeholder="Search voices: a language, an accent, a feel (warm, deep…)" data-vq2 value="${esc(q)}">
      <div class="chips">${[['all', 'All'], ['studio', 'Studio'], ['light', 'Light']].map(([k, l]) => `<button class="chip ${fam === k ? 'on' : ''}" data-vfam="${k}">${l}</button>`).join('')}</div></div>
      ${fam !== 'light' ? `<div class="vsect"><div class="vsh"><div><h4>Studio voices <span class="pill acc">Most natural</span></h4><p class="muted sm">Expressive, close to a human narrator. Best for reading whole books. One download of the studio engine (${VS.studio ? 'installed' : '90 MB'}), then each voice is half a megabyte. Smooth on computers and recent phones.</p></div>${VS.studio ? '' : `<button class="btn sm pri" data-vstudio>${busy.studio != null ? Math.round(busy.studio) + '%' : ico('dl', 16) + 'Get studio engine'}</button>`}</div>
        <div class="vgrid">${studio.map(v => `<div class="vcard"><button class="vplay" data-vhear="k:${v.key}">${ico('play', 20)}</button><span class="grow"><b>${v.name}</b><small>${v.language} · ${v.g === 'F' ? 'female' : 'male'}</small><small class="muted">${v.feel}</small><span class="vtags"><span class="pill">Quality ${v.grade}</span></span></span>
          <span class="vact">${VS.kIn.includes(v.key) ? '<span class="pill ok">Added</span>' : `<button class="btn sm" data-vkget="${v.key}" ${VS.studio ? '' : 'disabled title="Get the studio engine first"'}>${ico('plus', 16)}Add</button>`}</span></div>`).join('')}</div></div>` : ''}
      ${fam !== 'studio' ? `<div class="vsect"><h4>Light voices</h4><p class="muted sm">59 languages and many accents. Small and fast, even on older phones; clear rather than dramatic. Each is 20 to 75 MB.</p>
        <div class="vgrid">${light.map(v => `<div class="vcard"><button class="vplay" data-vhear="p:${v.key}">${ico('play', 20)}</button><span class="grow"><b>${esc(v.name)}</b><small>${esc(v.language)} · ${esc(v.country)}</small><span class="vtags"><span class="pill">${PQ[v.quality]}</span>${v.speakers > 1 ? `<span class="pill">${v.speakers} voices</span>` : ''}<span class="pill">${v.mb} MB</span></span>${busy[v.key] != null ? `<span class="bar" style="margin-top:8px"><i style="width:${busy[v.key]}%"></i></span>` : ''}</span>
          <span class="vact"><button class="btn sm" data-vget2="${v.key}" ${busy[v.key] != null ? 'disabled' : ''}>${busy[v.key] != null ? Math.round(busy[v.key]) + '%' : ico('dl', 16) + 'Get'}</button></span></div>`).join('')}</div></div>` : ''}`;
  };
  const create = () => {
    const d = draft || (draft = Object.assign({}, VDEF, {id: 'c' + Date.now(), name: '', base: VS.kIn.length ? 'kokoro' : (S.prefs.pvIn[0] ? 'p:' + S.prefs.pvIn[0] : ''), mix: VS.kIn.length ? [[VS.kIn[0], 100]] : []}));
    const light = d.base !== 'kokoro';
    const adv = !!S.prefs.vadv;
    const row = ([k, label, sub, min, max, st, u, def, lightOnly, simple]) => (lightOnly && !light) || (!adv && !simple) ? '' : `<div class="vprop ${d[k] !== def ? 'changed' : ''}"><span class="vpl">${label}${sub ? `<small>${sub}</small>` : ''}</span>
      <input type="range" min="${min}" max="${max}" step="${st}" value="${d[k]}" data-cset="${k}" aria-label="${label}">
      <span class="vnum2"><input type="number" inputmode="decimal" min="${min}" max="${max}" step="${st}" value="${d[k]}" data-cnum="${k}" aria-label="${label} value"><i>${u}</i></span>
      <button class="ib vreset" data-creset="${k}" aria-label="Reset ${label}" title="Back to ${fmtV(def, u)}">${ico('undo', 16)}</button></div>`;
    const changed = ps => ps.filter(x => !(x[8] && !light) && d[x[0]] !== x[7]).length;
    const modOn = g => !VMOD[g] || !!d[VMOD[g][0]];
    const card = ([g, ps], gi) => { const m = VMOD[g], shown = ps.filter(x => !(x[8] && !light) && (adv || x[9])); if (!shown.length) return '';
      return `<details class="vgroup ${modOn(g) ? '' : 'off'}" ${openG[g] != null ? (openG[g] ? 'open' : '') : gi < 2 || !adv ? 'open' : ''} data-vg="${g}"><summary>${m ? `<label class="vbyp" title="On or off (bypass)"><input type="checkbox" data-cmod="${m[0]}" ${d[m[0]] ? 'checked' : ''} aria-label="${g} on"><span></span></label>` : ''}<span class="grow"><b>${g}</b><small>${m ? m[2] : VMODHELP[g] || ''}</small></span><span class="muted xs">${!modOn(g) ? 'Off' : changed(ps) ? changed(ps) + ' changed' : m ? 'On' : 'Default'}</span>${ico('chevr', 16)}</summary>
        ${shown.map(row).join('')}${changed(ps) ? `<button class="btn sm ghost" data-cresetg="${gi}">${ico('undo', 14)}Reset ${g.toLowerCase()}</button>` : ''}</details>`; };
    // Simple: the controls most people need, in one card
    const simpleCard = () => `<div class="vgroup vsimple">${VPROPS.flatMap(([g, ps]) => ps.map(x => x[1] === 'Mix' ? [x[0], g, 'How much of the ' + g.toLowerCase() + ' you hear', ...x.slice(3)] : x)).filter(x => x[9] && !(x[8] && !light)).map(row).join('')}<p class="muted xs" style="padding:8px 14px 12px;margin:0">Advanced shows every control: EQ bands, compressor, de-esser and each effect, with on/off switches and Mix.</p></div>`;
    const studioOK = VS.kIn.length > 0;
    const editing = VS.custom.some(c => c.id === d.id);
    return `<div class="vcreate">${editing ? `<div class="vediting">${ico('edit', 18)}<span class="grow"><b>Editing ${esc(VS.custom.find(c => c.id === d.id).name)}</b><small>Changes apply everywhere this voice is used once you save.</small></span><button class="btn sm ghost" data-cnew>New voice</button></div>` : `<div class="vimprow"><p class="muted sm" style="margin:0">Start from a voice you have, then shape it. ${studioOK ? 'Studio voices can also be blended: mix two or three to make a new one.' : 'Get a Studio voice to blend voices together.'}</p><button class="btn sm" data-vimport>${ico('dl', 16)}Import a voice file</button></div>`}
      <div class="vstep"><span class="vnum">1</span><label class="fld"><span>Name it</span><input type="text" data-cname value="${esc(d.name)}" placeholder="For example: Bedtime, Fast study, Gran"></label></div>
      <div class="vstep"><span class="vnum">2</span><div class="fld"><span>Start from</span><div class="vbases">${studioOK ? `<button class="vbase ${d.base === 'kokoro' ? 'on' : ''}" data-cbase="kokoro">${ico('layers', 18)}<span><b>Blend Studio voices</b><small>Mix up to three</small></span></button>` : ''}${S.prefs.pvIn.map(k => `<button class="vbase ${d.base === 'p:' + k ? 'on' : ''}" data-cbase="p:${k}">${ico('head', 18)}<span><b>${esc((PVOICES.find(v => v.key === k) || {}).name || k)}</b><small>Light voice</small></span></button>`).join('')}${VS.kIn.map(k => `<button class="vbase ${d.base === 'kokoro' && d.mix.length === 1 && d.mix[0][0] === k ? 'on' : ''}" data-cone="${k}">${ico('head', 18)}<span><b>${KVOICES.find(v => v.key === k).name}</b><small>Studio voice</small></span></button>`).join('')}
        <button class="vbase more" data-vtab="discover">${ico('plus', 18)}<span><b>Get more voices</b><small>Studio and Light</small></span></button></div></div></div>
      <div class="vstep"><span class="vnum">3</span><div class="fld"><span>Shape the sound</span></div></div>
      ${d.base === 'kokoro' ? `<div class="vmix">${d.mix.map(([k, w], i) => `<div class="vmixrow"><select data-cmixv="${i}">${VS.kIn.map(x => `<option value="${x}" ${x === k ? 'selected' : ''}>${KVOICES.find(v => v.key === x).name}</option>`).join('')}</select><input type="range" min="0" max="100" step="5" value="${w}" data-cmixw="${i}"><output>${w}%</output>${d.mix.length > 1 ? `<button class="ib" data-cmixdel="${i}" aria-label="Remove from the blend">${ico('x', 16)}</button>` : ''}</div>`).join('')}
        ${d.mix.length < 3 && VS.kIn.length > d.mix.length ? `<button class="btn sm ghost" data-cmixadd>${ico('plus', 16)}Blend in another voice</button>` : ''}</div>` : ''}
      <div class="vshapes"><span class="muted xs">Presets</span><div class="vfx">${VFX.map(([k, l]) => `<button class="vfxb ${(d.fx || 'none') === k ? 'on' : ''}" data-cfx="${k}"><span class="vfxi">${{none: '○', demon: '😈', robot: '🤖', radio: '📻', phone: '☎️', walkie: '📟', cave: '🏔️', ghost: '👻', giant: '🗿', tiny: '🐭', alien: '👽', announcer: '🏟️'}[k]}</span>${l}</button>`).join('')}</div></div>
      <div class="vshapes"><span class="muted xs">Quick changes: tap again to go further</span><div class="chips">${VSHAPES.map(([k, l]) => `<button class="chip" data-cshape="${k}">${l}</button>`).join('')}</div></div>
      <div class="vmodebar">${seg('vadv', [['simple', 'Simple'], ['adv', 'Advanced']], adv ? 'adv' : 'simple')}<span class="grow"></span><button class="btn sm ghost" data-cresetall title="Every control back to its default">${ico('undo', 16)}Reset all</button></div>
      ${adv ? VPROPS.map(card).join('') : simpleCard()}
      ${tryBox()}
      <div class="vstep"><span class="vnum">4</span><div class="fld"><span>Dialogue voice</span><small class="muted" style="display:block;margin:-4px 0 8px">The voice for words in quotes when this voice is reading. Pick one to pair with it, or leave it to the Narration setting.</small>
        <select data-cdlg><option value="">Use the Narration setting</option><option value="none" ${d.dlg === 'none' ? 'selected' : ''}>None: read dialogue in this voice</option>${allMine().filter(v => v.id !== 'c:' + d.id).map(v => `<option value="${v.id}" ${d.dlg === v.id ? 'selected' : ''}>${esc(v.name)} (${v.kind})</option>`).join('')}</select></div></div>
      <div class="vstep"><span class="vnum">5</span><div class="fld"><span>Try it, then save</span></div></div>
      <div class="vcfoot"><button class="btn" data-chear>${ico('play', 16)}Hear it</button><button class="btn ghost" data-corig>${ico('play', 16)}Hear the original</button>${editing ? `<button class="btn" data-csaveas>Save as a new voice</button>` : ''}<button class="btn pri" data-csave>${ico('check', 16)}${editing ? 'Save changes' : 'Save voice'}</button></div></div>`;
  };
  const narration = () => { const n = S.prefs.narr, row = (k, t, s) => `<div class="row"><span class="grow">${t}<small>${s}</small></span><label class="sw2"><input type="checkbox" data-nsw="${k}" ${n[k] ? 'checked' : ''}><span></span></label></div>`;
    return `<p class="muted sm">How audiobook studios make speech sound natural, applied to every voice${forBook ? ' (for this book)' : ''}.</p>
      ${group('Reading the text', row('clean', 'Smart reading', 'Says numbers, dates, money, abbreviations (Mr., St., e.g.), Roman numerals (Chapter IV → Chapter Four) and symbols the way a narrator would') + row('emph', 'Emphasis', 'Words in italics are read with a little stress, like a narrator does') +
        `<div class="row"><span class="grow">Pauses<small>Short at commas and dashes, longer at paragraphs, a beat at scene breaks, a breath before each chapter</small></span>${seg('npause', [['tight', 'Tight'], ['natural', 'Natural'], ['relaxed', 'Relaxed']], n.pauses)}</div>`)}
      ${group('Voices', row('dialogue', 'A different voice for dialogue', 'Words in quotes are read in a second voice, so conversations are easier to follow') + (n.dialogue ? `<div class="row"><span class="grow">Dialogue voice</span><select data-ndv style="width:auto">${allMine().map(v => `<option value="${v.id}" ${v.id === n.dvoice ? 'selected' : ''}>${esc(v.name)} (${v.kind})</option>`).join('')}</select></div>` : '') +
        `<label class="tslider"><span>Humanize<small>Tiny natural changes in pace and pitch from sentence to sentence, so it never sounds like a loop</small></span><input type="range" min="0" max="100" step="5" value="${n.human}" data-nrange="human"><output>${n.human}%</output></label>`)}
      ${group('Sound', row('master', 'Studio sound', 'Audiobook mastering: even loudness (to the ACX audiobook standard), no low rumble, softer harsh "s" sounds, a touch of presence') +
        `<label class="tslider"><span>Room<small>From a dry booth to a warm, quiet room</small></span><input type="range" min="0" max="100" step="5" value="${n.room}" data-nrange="room"><output>${n.room}%</output></label>`)}
      ${group('Pronunciations', `<p class="muted xs" style="margin:6px 0">Fix how names and words are said. Applies to every voice.</p>
        <div class="seg wide" role="group" style="margin:4px 0 8px">${[['all', 'All books'], ['book', forBook ? 'This book' : 'One book…']].map(([k, l]) => `<button type="button" data-nscope="${k}" class="${(S.prefs.narr.scope || 'all') === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px"><button class="btn sm" data-nimport>${ico('dl', 16)}Import a file</button><button class="btn sm ghost" data-nexport>${ico('share', 16)}Export</button></div>
        <p class="muted xs" style="margin:0 0 8px">Imports pronunciation lexicons (.pls, the W3C standard used by audiobook tools), spreadsheets (.csv or .tsv: word, then how to say it), and .json or .txt lists. You see what's new or changed before anything is added.</p>` + n.says.map(([w, s], i) => `<div class="row"><span class="grow"><b>${esc(w)}</b><small>said as “${esc(s)}”</small></span><button class="ib" data-vhear="say" aria-label="Hear it">${ico('play', 18)}</button><button class="ib" data-nsaydel="${i}" aria-label="Remove">${ico('trash', 18)}</button></div>`).join('') +
        `<div class="vsay"><input type="text" placeholder="Word" data-nsw1><input type="text" placeholder="Say it like" data-nsw2><button class="btn sm" data-nsayadd>Add</button></div>
        <p class="muted xs">Names found in this book: <button class="linkbtn" data-nsug>Saltmere</button> · <button class="linkbtn" data-nsug>Corrin</button> · <button class="linkbtn" data-nsug>Wren</button></p>`)}`; };
  const server = () => `<p class="muted sm">For voices beyond what a phone can run, like cloning a voice from a recording: connect a voice server you run yourself. Any server with an OpenAI-compatible speech API works (for example Kokoro-FastAPI, or a Chatterbox or XTTS server for cloned voices). Your book's text goes only to your server.</p>
    ${VS.server ? `<div class="vitem on"><span class="grow"><b>${esc(VS.server.url)}</b><small>Connected · ${VS.server.voices.length} voices</small></span><button class="btn sm ghost" data-vsrvoff>Disconnect</button></div>` : `<label class="fld"><span>Server address</span><input type="url" data-vsrv placeholder="https://voices.my-server.example"></label><label class="fld"><span>Key (if it needs one)</span><input type="password" placeholder="Optional"></label><button class="btn pri" data-vsrvgo>Connect</button>`}
    <p class="muted xs" style="margin-top:12px">How to set one up is in the guide: one Docker command next to your FluidLibrary server.</p>`;
  // Export: pick which custom voices, one file or one per voice, then where it goes
  // (the system's save dialog picks the folder; Share sends it to another app; or copy it as text).
  const exportVoices = pre => {
    const sel = new Set(pre.map(c => c.id)); let split = false, fname = '';
    const ov2 = sheet('Export voices', '<div id="vexp"></div>'); const box = $('#vexp', ov2);
    const picked = () => VS.custom.filter(c => sel.has(c.id));
    const defName = () => picked().length === 1 ? picked()[0].name : 'My voices';
    const files = () => !picked().length ? [] : split ? picked().map(c => c.name + '.flvoice') : [(fname.trim() || defName()) + '.flvoice'];
    const draw2 = () => {
      const n = picked().length, all = n === VS.custom.length;
      box.innerHTML = `<p class="muted sm" style="margin-top:0">A .flvoice file holds the blend, every setting and the dialogue voice. Open it in FluidLibrary on any device to add the voice.</p>
        <div class="vexphead"><b class="sm">${n} of ${VS.custom.length} selected</b><button class="linkbtn" data-xall>${all ? 'Select none' : 'Select all'}</button></div>
        <div class="vexplist">${VS.custom.map(c => `<label class="row vexprow"><input type="checkbox" data-xc="${c.id}" ${sel.has(c.id) ? 'checked' : ''}><span class="grow"><b>${esc(c.name)}</b><small>${esc(voiceBlurb(c))}</small></span></label>`).join('')}</div>
        ${n > 1 ? `<div class="row"><span class="grow">Files</span>${seg('xsplit', [['one', 'One file'], ['each', 'One per voice']], split ? 'each' : 'one')}</div>` : ''}
        ${n && !split ? `<label class="fld"><span>File name</span><span class="vfname"><input type="text" data-xname value="${esc(fname || defName())}"><i>.flvoice</i></span></label>` : ''}
        ${n ? `<p class="muted xs">${split ? n + ' files: ' + files().map(esc).join(', ') : esc(files()[0]) + ' · ' + (voiceFile(picked()).length / 1024).toFixed(1) + ' KB'}</p>` : '<p class="muted xs">Pick at least one voice.</p>'}
        <div class="foot vexpfoot"><button class="btn ghost" data-xcopy ${n ? '' : 'disabled'}>${ico('copy', 16)}Copy as text</button><button class="btn" data-xshare ${n ? '' : 'disabled'}>${ico('share', 16)}Share…</button><button class="btn pri" data-xsave ${n ? '' : 'disabled'}>${ico('dl', 16)}Save to…</button></div>`;
    };
    box.addEventListener('change', e => { const t = e.target; if (t.dataset.xc) { t.checked ? sel.add(t.dataset.xc) : sel.delete(t.dataset.xc); draw2(); } });
    box.addEventListener('input', e => { if (e.target.matches('[data-xname]')) { fname = e.target.value; const pv = box.querySelector('p.muted.xs'); if (pv) pv.textContent = files()[0] + ' · ' + (voiceFile(picked()).length / 1024).toFixed(1) + ' KB'; } });
    box.addEventListener('click', e => {
      const b2 = e.target.closest('button'); if (!b2) return; e.stopPropagation();
      if (b2.dataset.xall != null) { if (sel.size === VS.custom.length) sel.clear(); else VS.custom.forEach(c => sel.add(c.id)); return draw2(); }
      const sv = b2.closest('[data-seg="xsplit"]'); if (sv) { split = b2.dataset.v === 'each'; return draw2(); }
      if (b2.dataset.xsave != null) { closeOv(ov2); return toast(split ? 'Saved ' + files().length + ' voice files to the folder you picked' : 'Saved ' + files()[0] + ' where you picked'); }
      if (b2.dataset.xshare != null) { closeOv(ov2); return toast('Opened the share menu with ' + (split ? files().length + ' files' : files()[0])); }
      if (b2.dataset.xcopy != null) { closeOv(ov2); return toast('Copied. Paste it into Import on another device.'); }
    });
    draw2();
  };
  const importVoices = () => {
    const sample = [fixVoice({u9: 1, name: 'Storm Reader', base: 'kokoro', mix: [['am_michael', 60], ['bm_george', 40]], speed: 1.05, pitch: -1.5, formant: -1.5, rasp: 20, warmth: 4, presence: 2, room: 35, psent: 120}), fixVoice({u9: 1, name: 'Quick Study', base: 'p:en_US-lessac-medium', mix: [], speed: 1.6, pitch: 0, expr: 50, rhythm: 60, psent: 60, pcomma: 50})];
    const need = c => c.base === 'kokoro' ? c.mix.filter(([k]) => !VS.kIn.includes(k)).map(([k]) => KVOICES.find(v => v.key === k).name + ' (Studio)') : (S.prefs.pvIn.includes(c.base.slice(2)) ? [] : [((PVOICES.find(v => 'p:' + v.key === c.base) || {}).name || c.base) + ' (Light)']);
    const ov2 = sheet('Import voices', `<p class="sm"><b>friends-voices.flvoice</b> · 2 voices</p>
      ${sample.map((c, i) => `<div class="row"><span class="grow"><b>${esc(c.name)}</b><small>${esc(voiceBlurb(c))}</small>${need(c).length ? `<small class="vneed">${ico('dl', 14)}Needs ${need(c).join(' and ')}: downloaded when you add it</small>` : ''}${VS.custom.some(x => x.name === c.name) ? '<small class="vneed">You have a voice with this name: it will be added as a copy</small>' : ''}</span><input type="checkbox" checked data-vimpc="${i}" aria-label="Add ${esc(c.name)}"></div>`).join('')}
      <label class="fld" style="margin-top:10px"><span>Or paste a voice</span><textarea rows="2" placeholder='Paste the text from "Copy as text"'></textarea></label>
      <div class="foot" style="padding:12px 0 0;border:0"><button class="btn" data-vimpx>Cancel</button><button class="btn pri" data-vimpok>Add voices</button></div>`);
    ov2.querySelector('[data-vimpx]').onclick = () => closeOv(ov2);
    ov2.querySelector('[data-vimpok]').onclick = () => {
      const pick = sample.filter((c, i) => ov2.querySelector(`[data-vimpc="${i}"]`).checked);
      pick.forEach(c => { c.id = 'c' + Date.now() + Math.random().toString(36).slice(2, 5); if (c.base === 'kokoro') { VS.studio = true; c.mix.forEach(([k]) => VS.kIn.includes(k) || VS.kIn.push(k)); } else if (!S.prefs.pvIn.includes(c.base.slice(2))) S.prefs.pvIn.push(c.base.slice(2)); VS.custom.push(c); });
      save('prefs'); closeOv(ov2); toast('Added ' + pick.length + ' voice' + (pick.length === 1 ? '' : 's')); tab = 'mine'; draw();
    };
  };
  const draw = () => { body.innerHTML = `<div class="vhead2"><h3>${forBook ? 'Voice for this book' : 'Voices'}</h3></div><div class="vintro"><b>A voice is who reads.</b> Find voices, or create your own from one you have. <b>How</b> the book is read (speed, pauses, dialogue, pronunciations) is in Reading style, in the Listen panel and Settings. ${forBook ? '<b>Use</b> sets the voice for this book.' : '<b>Use</b> sets the voice for every book without its own.'}</div>${tabs()}<div class="vpane">${tab === 'mine' ? mine() : tab === 'discover' ? discover() : tab === 'create' ? create() : tab === 'narration' ? narration() : server()}</div>`; };
  draw();
  body.addEventListener('input', e => {
    const t = e.target, d = draft;
    if (t.matches('[data-vq2]')) { q = t.value; draw(); const i = $('[data-vq2]', body); i.focus(); i.setSelectionRange(q.length, q.length); }
    if (t.matches('[data-cname]')) d.name = t.value;
    if (t.matches('[data-cset]') || t.matches('[data-cnum]')) {
      const k = t.dataset.cset || t.dataset.cnum, pr = VPROPS.flatMap(([, ps]) => ps).find(x => x[0] === k); let v = +t.value;
      if (t.value === '' || isNaN(v)) return; if (t.dataset.cnum) { v = Math.min(pr[4], Math.max(pr[3], v)); }
      d[k] = v; const row = t.closest('.vprop'); row.classList.toggle('changed', v !== pr[7]);
      if (t.dataset.cset) row.querySelector('[data-cnum]').value = v; else row.querySelector('[data-cset]').value = v;
    }
    if (t.matches('[data-cmixw]')) { d.mix[+t.dataset.cmixw][1] = +t.value; t.parentElement.querySelector('output').textContent = t.value + '%'; }
  });
  body.addEventListener('change', e => { const t = e.target; if (t.matches('[data-cmod]')) { draft[t.dataset.cmod] = t.checked ? 1 : 0; draw(); } });
  body.addEventListener('click', e => { const sb = e.target.closest('[data-seg="vadv"] button'); if (sb) { e.stopPropagation(); S.prefs.vadv = sb.dataset.v === 'adv'; save('prefs'); draw(); } const by = e.target.closest('.vbyp'); if (by) e.stopPropagation(); }, true);
  body.addEventListener('toggle', e => { const g = e.target.closest && e.target.closest('[data-vg]'); if (g) openG[g.dataset.vg] = g.open; }, true);
  body.addEventListener('change', e => { const t = e.target; if (t.matches('[data-cmixv]')) draft.mix[+t.dataset.cmixv][0] = t.value; if (t.matches('[data-cdlg]')) draft.dlg = t.value;
    if (t.matches('[data-cnum]')) { const pr = VPROPS.flatMap(([, ps]) => ps).find(x => x[0] === t.dataset.cnum); const v = t.value === '' || isNaN(+t.value) ? draft[pr[0]] : Math.min(pr[4], Math.max(pr[3], +t.value)); if (+t.value !== v) toast(pr[1] + ' goes from ' + fmtV(pr[3], pr[6]) + ' to ' + fmtV(pr[4], pr[6])); draft[pr[0]] = v; t.value = v; t.closest('.vprop').querySelector('[data-cset]').value = v; draw(); }
    if (t.matches('[data-nsw]')) { S.prefs.narr[t.dataset.nsw] = t.checked; save('prefs'); draw(); }
    if (t.matches('[data-ndv]')) { S.prefs.narr.dvoice = t.value; save('prefs'); } });
  body.addEventListener('input', e => { const t = e.target; if (t.matches('[data-nrange]')) { S.prefs.narr[t.dataset.nrange] = +t.value; t.parentElement.querySelector('output').textContent = t.value + '%'; save('prefs'); } });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.vtab) { tab = d.vtab; return draw(); }
    if (d.vfam) { fam = d.vfam; return draw(); }
    if (d.vhear) { const c = d.vhear.startsWith('c:') && VS.custom.find(x => 'c:' + x.id === d.vhear); return vfxPlay(c ? Object.assign({}, VDEF, c) : null); }
    if (false) return toast('“' + ($('[data-vtext]', body) || {value: 'Marley was dead, to begin with.'}).value.slice(0, 50) + '…” (sample)');
    if (d.vuse2) { const id = d.vuse2; if (forBook) setT('voice', id, true); else { S.prefs.voiceId = id; save('prefs'); } toast('Voice changed'); draw(); if (R.el) refreshPanel(); return; }
    if (d.vedit) { draft = Object.assign({}, VS.custom.find(c => 'c:' + c.id === d.vedit)); draft.mix = draft.mix.map(x => [...x]); tab = 'create'; return draw(); }
    if (d.vmore) e.stopPropagation(); // the app's own click handler would close the menu at once
    if (d.vmore) return menu(b, mItems(d.vmore.startsWith('c:') ? [['cedit', 'Edit', 'edit'], ['copy', 'Duplicate', 'copy'], ['export', 'Export as a file', 'share'], ['default', 'Use for every book', 'book'], '-', ['rm', 'Remove', 'trash']] : [['edit', 'Make a custom voice from this', 'wand'], ['default', 'Use for every book', 'book'], '-', ['rm', 'Remove', 'trash']]), v => {
      const id = d.vmore, c = id.startsWith('c:') && VS.custom.find(x => 'c:' + x.id === id);
      if (v === 'cedit') { draft = Object.assign({}, c, {mix: c.mix.map(x => [...x])}); tab = 'create'; return draw(); }
      if (v === 'copy') { VS.custom.push(Object.assign({}, c, {id: 'c' + Date.now(), name: c.name + ' copy', mix: c.mix.map(x => [...x])})); save('prefs'); toast('Duplicated'); return draw(); }
      if (v === 'export') return exportVoices([c]);
      if (v === 'edit') { draft = Object.assign({}, VDEF, {id: 'c' + Date.now(), name: '', base: id.startsWith('k:') ? 'kokoro' : id, mix: id.startsWith('k:') ? [[id.slice(2), 100]] : []}); tab = 'create'; return draw(); }
      if (v === 'default') { S.prefs.voiceId = id; save('prefs'); return toast('Default voice changed'); }
      if (v === 'rm') { if (id.startsWith('p:')) S.prefs.pvIn = S.prefs.pvIn.filter(k => 'p:' + k !== id); if (id.startsWith('k:')) VS.kIn = VS.kIn.filter(k => 'k:' + k !== id); if (id.startsWith('c:')) VS.custom = VS.custom.filter(c => 'c:' + c.id !== id); save('prefs'); toast('Removed'); return draw(); }
    });
    if (d.vstudio != null) { busy.studio = 0; const tk = setInterval(() => { busy.studio += 8; if (busy.studio >= 100) { clearInterval(tk); delete busy.studio; VS.studio = true; save('prefs'); toast('Studio engine ready'); } draw(); }, 150); return; }
    if (d.vkget) { VS.kIn.push(d.vkget); save('prefs'); toast(KVOICES.find(v => v.key === d.vkget).name + ' added'); return draw(); }
    if (d.vget2) { busy[d.vget2] = 0; draw(); const k = d.vget2, tk = setInterval(() => { busy[k] += 12; if (busy[k] >= 100) { clearInterval(tk); delete busy[k]; S.prefs.pvIn.push(k); save('prefs'); toast('Voice ready'); } draw(); }, 150); return; }
    if (d.cone) { draft.base = 'kokoro'; draft.mix = [[d.cone, 100]]; return draw(); }
    if (d.cbase) { draft.base = d.cbase; if (d.cbase === 'kokoro' && !draft.mix.length) draft.mix = [[VS.kIn[0], 100]]; return draw(); }
    if (d.cmixadd != null) { const free = VS.kIn.find(k => !draft.mix.some(m => m[0] === k)); draft.mix.push([free, 30]); return draw(); }
    if (d.cmixdel) { draft.mix.splice(+d.cmixdel, 1); return draw(); }
    if (d.cfx) { const fx = VFX.find(x => x[0] === d.cfx); const base = Object.assign({}, VDEF);
      // a character replaces the effect modules (EQ, compressor and de-esser stay yours) ...
      if (!draft.pre) draft.pre = Object.fromEntries([...VOWN, ...FXKEYS].map(k => [k, draft[k]]));
      // ... and the voice's own settings from before any character come back when switching characters (or None)
      Object.assign(draft, draft.pre); if (d.cfx === 'none') delete draft.pre;
      if (d.cfx !== 'none') FXKEYS.forEach(k => { draft[k] = base[k]; });
      Object.assign(draft, fx[2], {fx: d.cfx}); if (d.cfx !== 'none') { S.prefs.vadv = true; Object.entries(VMOD).forEach(([g, [k]]) => { if (fx[2][k]) openG[g] = true; }); } draw(); vfxPlay(Object.assign({}, VDEF, draft)).catch(() => {}); return; }
    if (d.cshape) { const sh = VSHAPES.find(x => x[0] === d.cshape); const all = VPROPS.flatMap(([, ps]) => ps);
      Object.entries(sh[2]).forEach(([k, v]) => { const pr = all.find(x => x[0] === k); draft[k] = k === 'speed' ? Math.round(Math.min(pr[4], Math.max(pr[3], draft[k] * v)) * 100) / 100 : Math.round(Math.min(pr[4], Math.max(pr[3], draft[k] + v)) * 10) / 10; });
      VPROPS.forEach(([g, ps]) => { if (ps.some(x => sh[2][x[0]] != null)) openG[g] = true; }); draw(); vfxPlay(Object.assign({}, VDEF, draft)).catch(() => {}); return; }
    if (d.cresetall != null) { const keep = {id: draft.id, name: draft.name, base: draft.base, mix: draft.mix, dlg: draft.dlg}; draft = Object.assign({}, VDEF, keep); toast('Every control is back to its default'); return draw(); }
    if (d.cbypass != null) { Object.values(VMOD).forEach(([k]) => { if (!['eqOn', 'compOn', 'deessOn', 'revOn'].includes(k)) draft[k] = 0; }); draft.fx = 'none'; delete draft.pre; toast('Effects off. EQ, compressor, de-esser and reverb stay as they are.'); return draw(); }
    if (d.creset) { const pr = VPROPS.flatMap(([, ps]) => ps).find(x => x[0] === d.creset); draft[pr[0]] = pr[7]; return draw(); }
    if (d.cresetg != null) { VPROPS[+d.cresetg][1].forEach(x => { draft[x[0]] = x[7]; }); return draw(); }
    if (d.cnew != null) { draft = null; return draw(); }
    if (d.csaveas != null) { draft = Object.assign({}, draft, {id: 'c' + Date.now(), name: draft.name + ' 2', mix: draft.mix.map(x => [...x])}); VS.custom.push(draft); save('prefs'); toast(draft.name + ' saved as a new voice'); draft = null; tab = 'mine'; return draw(); }
    if (d.vimport != null) return importVoices();
    if (d.vexportall != null) return exportVoices([]);
    if (d.chear != null || d.corig != null) {
      const label = x => x.dataset.chear != null ? 'Hear it' : 'Hear the original';
      const idle = () => $$('[data-chear],[data-corig]', body).forEach(x => { x.disabled = false; x.classList.toggle('playing', false); x.innerHTML = ico('play', 16) + label(x); });
      if (b.classList.contains('playing')) { vfxStop(); return idle(); }
      vfxStop(); idle(); b.disabled = true; b.innerHTML = ico('timer', 16) + 'Making it…';
      const me = {}; VFXP.who = me;
      return vfxPlay(d.chear != null ? Object.assign({}, VDEF, draft) : null, () => { b.disabled = false; b.classList.add('playing'); b.innerHTML = ico('pause', 16) + 'Pause'; })
        .catch(e => toast('Couldn\'t play: ' + e.message)).finally(() => { if (VFXP.who === me) idle(); }); }
    if (false) return toast('Playing your voice: “' + $('[data-vtext]', body).value.slice(0, 40) + '…”');
    if (d.csave != null) { if (!draft.name.trim()) return toast('Give your voice a name'); const i = VS.custom.findIndex(c => c.id === draft.id); if (i >= 0) VS.custom[i] = draft; else VS.custom.push(draft); save('prefs'); toast(draft.name + (i >= 0 ? ' updated' : ' saved')); draft = null; tab = 'mine'; return draw(); }
    if (d.vsrvgo != null) { const u = ($('[data-vsrv]', body) || {}).value || 'https://voices.my-server.example'; VS.server = {url: u.replace(/^https?:\/\//, ''), voices: ['Narrator (cloned)', 'Grandpa (cloned)', 'af_heart']}; save('prefs'); toast('Connected'); return draw(); }
    if (d.vsrvoff != null) { VS.server = null; save('prefs'); return draw(); }
    if (d.seg === 'npause' || b.closest('[data-seg="npause"]')) { const v = b.dataset.v || b.value; if (v) { S.prefs.narr.pauses = v; save('prefs'); return draw(); } }
    if (d.nsaydel) { S.prefs.narr.says.splice(+d.nsaydel, 1); save('prefs'); return draw(); }
    if (d.nsayadd != null) { const w = $('[data-nsw1]', body).value.trim(), s2 = $('[data-nsw2]', body).value.trim(); if (!w || !s2) return toast('Type the word and how to say it'); S.prefs.narr.says.push([w, s2]); save('prefs'); return draw(); }
    if (d.nscope) { S.prefs.narr.scope = d.nscope; save('prefs'); return draw(); }
    if (d.nimport != null) {
      const ov2 = sheet('Import pronunciations', `<p class="sm"><b>fantasy-names.pls</b> · 26 words</p><div class="row"><span class="grow"><b>Aerith</b><small>said as “AIR-ith” · new</small></span><input type="checkbox" checked></div><div class="row"><span class="grow"><b>Caelum</b><small>said as “KAY-lum” · new</small></span><input type="checkbox" checked></div><div class="row"><span class="grow"><b>Saltmere</b><small>“SALT-mare” (you have “SALT-meer”) · changed</small></span><input type="checkbox"></div><p class="muted xs">…and 23 more new words</p>`, {center: true, foot: '<button class="btn ghost" data-sclose>Cancel</button><button class="btn pri" data-nimpok>Add 25 words</button>'});
      ov2.querySelector('[data-nimpok]').onclick = () => { S.prefs.narr.says.push(['Aerith', 'AIR-ith'], ['Caelum', 'KAY-lum']); save('prefs'); closeOv(ov2); toast('Added 25 pronunciations'); draw(); };
      return;
    }
    if (d.nexport != null) return toast('Saved FluidLibrary pronunciations.pls (also opens in other audiobook tools)');
    if (d.nsug != null) { $('[data-nsw1]', body).value = b.textContent; $('[data-nsw2]', body).focus(); }
  });
};
/* ---------- round 8e: the voice effects engine (real DSP, shared with the app) ----------
   renderVoiceFx(pcm, rate, s) → Promise<AudioBuffer>. Runs offline on a finished sentence.
   1. Pitch, formant, intonation, vibrato and speed: TD-PSOLA. The speech is cut into grains one
      pitch period apart (two periods long, Hann windowed) and laid back down at the new spacing,
      which changes the pitch but keeps the formants (so the voice stays the same person). The
      formant shift resamples first (moving formants and pitch together), then PSOLA puts the pitch
      back where it should be: what's left is the change in the size of the voice.
   2. Breathiness and rasp: shaped noise that follows the voice, and a rough amplitude flutter.
   3. The effect chain in signal order with Web Audio nodes in an OfflineAudioContext: EQ,
      de-esser, compressor, distortion, robot (ring modulator), octave doubler, radio filter,
      chorus, delay, reverb, output with a limiter. */
const VFX_ENGINE = (() => {
  // --- pitch tracking: normalised autocorrelation per 10 ms frame, 60-450 Hz ---
  function track(x0, rate0) {
    // work on a copy at about 8 kHz (plenty for 60-450 Hz): nine times less work on a phone
    const q = Math.max(1, Math.floor(rate0 / 8000)), rate = rate0 / q, x = new Float32Array(Math.floor(x0.length / q));
    for (let i = 0; i < x.length; i++) { let a = 0; for (let k = 0; k < q; k++) a += x0[i * q + k]; x[i] = a / q; }
    const hop = Math.round(rate * .01), win = Math.round(rate * .04), lo = Math.floor(rate / 450), hi = Math.ceil(rate / 60);
    const f0 = new Float32Array(Math.ceil(x.length / hop));
    for (let f = 0; f < f0.length; f++) {
      const st = f * hop; if (st + win + hi >= x.length) break;
      let e0 = 0; for (let i = 0; i < win; i++) e0 += x[st + i] * x[st + i];
      if (e0 < win * 1e-5) continue; // silence
      let best = 0, bl = 0;
      for (let l = lo; l <= hi; l++) {
        let c = 0, e1 = 0; for (let i = 0; i < win; i++) { c += x[st + i] * x[st + i + l]; e1 += x[st + i + l] * x[st + i + l]; }
        const r = c / Math.sqrt(e0 * e1 + 1e-12); if (r > best) { best = r; bl = l; }
      }
      if (best > .6) {
        // refine the period between samples (parabola through the neighbouring lags)
        const ac = l => { let c = 0; for (let i = 0; i < win; i++) c += x[st + i] * x[st + i + l]; return c; };
        const y0 = ac(bl - 1), y1 = ac(bl), y2 = ac(bl + 1), den = y0 - 2 * y1 + y2, off = den ? .5 * (y0 - y2) / den : 0;
        f0[f] = rate / (bl + Math.max(-.5, Math.min(.5, off)));
      }
    }
    for (let f = 1; f < f0.length - 1; f++) { if (!f0[f] && f0[f - 1] && f0[f + 1]) f0[f] = (f0[f - 1] + f0[f + 1]) / 2; if (f0[f] && f0[f - 1] && f0[f + 1] && Math.abs(Math.log2(f0[f] / f0[f - 1])) > .6 && Math.abs(Math.log2(f0[f] / f0[f + 1])) > .6) f0[f] = (f0[f - 1] + f0[f + 1]) / 2; }
    return {f0, hop: hop * q};
  }
  const f0At = (t, tr) => { const i = Math.min(tr.f0.length - 1, Math.max(0, Math.round(t / tr.hop))); return tr.f0[i]; };
  // --- analysis marks: one per period in voiced parts (on the waveform peak), every 5 ms elsewhere ---
  function marks(x, rate, tr) {
    const m = []; let t = 0;
    while (t < x.length) {
      const f = f0At(t, tr);
      if (f) { const P = rate / f, a = Math.max(0, Math.round(t - P / 4)), b = Math.min(x.length - 1, Math.round(t + P / 4)); let pk = a; for (let i = a; i <= b; i++) if (Math.abs(x[i]) > Math.abs(x[pk])) pk = i; m.push([pk, P]); t = pk + P; }
      else { m.push([Math.round(t), rate * .005]); t += rate * .005; }
    }
    return m;
  }
  function resample(x, k) { // k > 1: shorter (higher), k < 1: longer (lower); linear interpolation
    const n = Math.floor(x.length / k), y = new Float32Array(n);
    for (let i = 0; i < n; i++) { const p = i * k, j = Math.floor(p), fr = p - j; y[i] = (x[j] || 0) * (1 - fr) + (x[j + 1] || 0) * fr; }
    return y;
  }
  // --- TD-PSOLA. o: {pitch: semitones, formant: semitones, speed, inton: 0-2, vibRate, vibDepth: cents} ---
  function psola(x, rate, o) {
    const k = Math.pow(2, (o.formant || 0) / 12);
    const y = Math.abs(k - 1) > 1e-3 ? resample(x, k) : x;
    const trX = track(x, rate), trY = {f0: trX.f0.map(f => f * k), hop: trX.hop / k};
    const my = marks(y, rate, trY);
    const voiced = [...trX.f0].filter(Boolean).sort((a, b) => a - b), med = voiced.length ? voiced[voiced.length >> 1] : 150;
    const shift = Math.pow(2, ((o.pitch || 0) + (o.cents || 0) / 100) / 12), inton = o.inton == null ? 1 : o.inton, speed = o.speed || 1;
    const outLen = Math.round(x.length / speed), out = new Float32Array(outLen + rate), wsum = new Float32Array(outLen + rate);
    let ts = 0, mi = 0;
    while (ts < outLen) {
      const tx = ts * speed, ta = tx / k; // where we are in the original, and in the resampled signal
      while (mi < my.length - 1 && my[mi + 1][0] <= ta) mi++;
      const m = (my[mi + 1] && Math.abs(my[mi + 1][0] - ta) < Math.abs(my[mi][0] - ta)) ? my[mi + 1] : my[mi];
      const f = f0At(tx, trX);
      let P;
      if (f) {
        let ft = med * Math.pow(f / med, inton) * shift;
        if (o.vibDepth) ft *= Math.pow(2, o.vibDepth / 1200 * Math.sin(2 * Math.PI * (o.vibRate || 5) * ts / rate));
        P = rate / ft;
      } else P = rate * .005;
      const L = Math.round(Math.min(m[1], rate / 50)), c = m[0];
      for (let i = -L; i <= L; i++) {
        const si = c + i, di = Math.round(ts) + i; if (si < 0 || si >= y.length || di < 0 || di >= out.length) continue;
        const w = .5 + .5 * Math.cos(Math.PI * i / (L + 1)); out[di] += y[si] * w; wsum[di] += w;
      }
      ts += Math.max(P, rate / 1000);
    }
    for (let i = 0; i < outLen; i++) out[i] = wsum[i] > .15 ? out[i] / Math.max(wsum[i], 1) * Math.min(1, wsum[i] / .5) : out[i];
    return out.subarray(0, outLen);
  }
  // --- breath and rasp ---
  function texture(x, rate, breath, rasp) {
    if (!breath && !rasp) return x;
    const y = new Float32Array(x.length); let env = 0, hp = 0, prev = 0, fl = 0, flt = 0;
    const a = Math.exp(-1 / (rate * .015)), fa = Math.exp(-2 * Math.PI * 70 / rate);
    for (let i = 0; i < x.length; i++) {
      env = Math.max(Math.abs(x[i]), env * a);
      const n = Math.random() * 2 - 1; hp = .86 * (hp + n - prev); prev = n; // simple high-pass: airy, not rumbly
      flt = fa * flt + (1 - fa) * (Math.random() * 2 - 1); fl = flt * 6; // slow random flutter for rasp
      const v = x[i] * (1 - breath * .55) * (1 + rasp * .9 * fl);
      y[i] = v + hp * env * breath * .9 + (rasp ? Math.tanh(v * (1 + rasp * 4)) - v : 0) * rasp * .5;
    }
    return y;
  }
  function reverbIR(ctx, size, decay, pre) {
    const rate = ctx.sampleRate, len = Math.round(rate * (decay + pre)), ir = ctx.createBuffer(2, len, rate), p0 = Math.round(rate * pre);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = p0; i < len; i++) { const t = (i - p0) / rate; d[i] = (Math.random() * 2 - 1) * Math.pow(10, -3 * t / decay) * (t < .08 * (1 + size) ? .5 + size * .5 : 1); } }
    return ir;
  }
  const db = v => Math.pow(10, v / 20);
  async function render(pcm, rate, s) {
    const on = k => s[k] == null ? true : !!s[k];
    const neutral = !s.pitch && !s.cents && !s.formant && (s.speed || 1) === 1 && (s.inton == null || s.inton === 100) && !s.vibOn;
    let x = neutral ? Float32Array.from(pcm) : psola(pcm, rate, {pitch: s.pitch, cents: s.cents, formant: s.formant, speed: s.speed, inton: (s.inton == null ? 100 : s.inton) / 100, vibRate: on('vibOn') && s.vibOn ? s.vibrate : 0, vibDepth: s.vibOn ? s.vibdepth : 0});
    x = texture(x, rate, (s.breath || 0) / 100, (s.rasp || 0) / 100);
    const tail = (s.revOn ? (s.decay || 1.2) + (s.predelay || 20) / 1000 : 0) + (s.delayOn ? (s.echot || 250) / 1000 * 8 : 0) + .1;
    const ctx = new OfflineAudioContext(1, x.length + Math.round(tail * rate), rate);
    const buf = ctx.createBuffer(1, x.length, rate); buf.copyToChannel(x, 0);
    const src = ctx.createBufferSource(); src.buffer = buf; let node = src;
    const chain = n => { node.connect(n); node = n; return n; };
    const biq = (type, f, g = 0, q = .707) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = Math.min(f, rate / 2 - 100); b.gain.value = g; b.Q.value = q; return chain(b); };
    const wetDry = (wetIn, mix) => { const sum = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(); dry.gain.value = 1 - mix; wet.gain.value = mix; node.connect(dry); dry.connect(sum); wetIn(node, wet); wet.connect(sum); node = sum; };
    // harmonizer voices before the effects, so they treat both voices together
    if (s.octOn && (s.under || s.over)) {
      const mixIn = (ratio, lvl) => { if (!lvl) return; const d = psola(pcm, rate, {pitch: (s.pitch || 0) + 12 * Math.log2(ratio), cents: s.cents, formant: s.formant, speed: s.speed, inton: (s.inton == null ? 100 : s.inton) / 100}); for (let i = 0; i < x.length && i < d.length; i++) x[i] += d[i] * lvl / 100 * .8; };
      mixIn(Math.pow(2, (s.iv1 ?? -12) / 12), s.under); mixIn(Math.pow(2, (s.iv2 ?? 12) / 12), s.over); buf.copyToChannel(x, 0);
    }
    if (on('eqOn')) {
      biq('highpass', s.lowcut || 70); biq('lowshelf', s.warmf || 150, s.warmth || 0); biq('peaking', s.bodyf || 400, s.body || 0, .9);
      biq('peaking', s.presf || 3000, s.presence || 0, .9); biq('highshelf', s.clarf || 8000, s.clarity || 0); biq('lowpass', s.highcut || 20000);
    }
    if (on('deessOn') && s.deess) biq('peaking', s.deessf || 6500, -(s.deess || 0), 2.5);
    if (on('compOn')) { const c = ctx.createDynamicsCompressor(); c.threshold.value = s.thresh ?? -18; c.ratio.value = s.ratio || 3; c.attack.value = (s.attack || 10) / 1000; c.release.value = (s.release || 120) / 1000; c.knee.value = 6; chain(c); const g = ctx.createGain(); g.gain.value = db(s.makeup ?? 3); chain(g); }
    if (s.distOn && s.drive) {
      const amt = s.drive / 100 * 60 + 1, curve = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const v = i / 1023.5 - 1; curve[i] = Math.tanh(v * amt) / Math.tanh(amt); }
      wetDry((from, wet) => { const ws = ctx.createWaveShaper(); ws.curve = curve; ws.oversample = '4x'; const t = ctx.createBiquadFilter(); t.type = 'lowpass'; t.frequency.value = 1500 + (s.tone ?? 50) / 100 * 9000; const g = ctx.createGain(); g.gain.value = 1 / Math.sqrt(amt) * 1.6; from.connect(ws); ws.connect(t); t.connect(g); g.connect(wet); }, (s.distmix ?? 100) / 100);
    }
    if (s.robotOn) wetDry((from, wet) => { const ring = ctx.createGain(); ring.gain.value = 0; const osc = ctx.createOscillator(); osc.frequency.value = s.robnote || 90; osc.connect(ring.gain); osc.start(); from.connect(ring); const g = ctx.createGain(); g.gain.value = 1.5; ring.connect(g); g.connect(wet); }, (s.robmix ?? 70) / 100);
    if (s.radioOn) {
      biq('highpass', s.rlow || 400, 0, 1.2); biq('lowpass', s.rhigh || 3400, 0, 1.2);
      if (s.static) { const nb = ctx.createBuffer(1, ctx.length, rate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .002 ? 3 : 1); const ns = ctx.createBufferSource(); ns.buffer = nb; const ng = ctx.createGain(); ng.gain.value = s.static / 100 * .06; const sum = ctx.createGain(); node.connect(sum); ns.connect(ng); ng.connect(sum); ns.start(); node = sum; }
    }
    if (s.chorOn) wetDry((from, wet) => { [0, 1].forEach(v => { const dl = ctx.createDelay(.1); dl.delayTime.value = .018 + v * .007; const lfo = ctx.createOscillator(); lfo.frequency.value = (s.chrate || .8) * (1 + v * .3); const dep = ctx.createGain(); dep.gain.value = (s.chdepth ?? 30) / 100 * .006; lfo.connect(dep); dep.connect(dl.delayTime); lfo.start(); from.connect(dl); const g = ctx.createGain(); g.gain.value = .6; dl.connect(g); g.connect(wet); }); }, (s.chmix ?? 40) / 100);
    if (s.delayOn) wetDry((from, wet) => { const dl = ctx.createDelay(2); dl.delayTime.value = (s.echot || 250) / 1000; const fb = ctx.createGain(); fb.gain.value = (s.feedback ?? 35) / 100; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000; from.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); }, (s.echomix ?? 25) / 100 * .9);
    if (on('revOn') && (s.revmix ?? 15)) wetDry((from, wet) => { const cv = ctx.createConvolver(); cv.buffer = reverbIR(ctx, (s.size ?? 30) / 100, s.decay || 1.2, (s.predelay ?? 20) / 1000); from.connect(cv); cv.connect(wet); }, (s.revmix ?? 15) / 100);
    const out = ctx.createGain(); out.gain.value = db(s.volume || 0); chain(out);
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -1; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .05; lim.knee.value = 0; chain(lim);
    node.connect(ctx.destination); src.start();
    const r = await ctx.startRendering(), d = r.getChannelData(0); let pk = 0; for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i]));
    if (pk > .95) { const g = .95 / pk; for (let i = 0; i < d.length; i++) d[i] *= g; } // the limiter has no look-ahead: catch the odd peak
    return r;
  }
  return {render, psola, track};
})();

// Mockup playback: a short sample read by a Studio voice (Kokoro "Heart", Apache-2.0), then the real effects.
const VFXP = {ctx: null, dry: null, src: null};
async function vfxPlay(settings, onStart) {
  vfxStop();
  const ctx = VFXP.ctx || (VFXP.ctx = new AudioContext());
  if (ctx.state === 'suspended') await ctx.resume();
  if (!VFXP.dry) VFXP.dry = await fetch('sample-voice.wav').then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b));
  const dry = VFXP.dry.getChannelData(0);
  const buf = settings ? await VFX_ENGINE.render(dry, VFXP.dry.sampleRate, settings) : VFXP.dry;
  vfxStop(); const s = ctx.createBufferSource(); s.buffer = buf; s.connect(ctx.destination); s.start(); VFXP.src = s; onStart && onStart();
  return new Promise(r => { s.onended = () => { if (VFXP.src === s) VFXP.src = null; r(); }; });
}
function vfxStop() { if (VFXP.src) { try { VFXP.src.stop(); } catch {} VFXP.src = null; } }
/* ---------- round 10: set your place and your reading time by hand ---------- */
// Your place can move anywhere, back or forward (went too far, or started the book in print).
// Time spent reading can be added or taken off with − and +, typed exactly, and put on the day or days you read.
// Entries you add show in the book's reading history as "Added by you", where each one can be changed or removed.
S.pe = store.get('pe', {});
const PACE = 1.55; // minutes a page, the same estimate the book page uses
const isoDay = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
const dayOf = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); };
const todayIso = () => isoDay(new Date());
const agoIso = n => { const d = new Date(); d.setDate(d.getDate() - n); return isoDay(d); };
function dayLabel(iso) {
  if (iso === todayIso()) return 'Today'; if (iso === agoIso(1)) return 'Yesterday';
  const d = dayOf(iso); return d.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() ? {year: 'numeric'} : {})});
}
const fmtSigned = m => (m > 0 ? '+' : m < 0 ? '−' : '') + fmtMin(Math.abs(m));
const pageOf = b => Math.round(b.pages * b.prog);
// Saved places and history (the sample books start with made-up sessions on the book page).
books.forEach(b => { const s = S.pe[b.id]; if (s && s.prog != null) b.prog = s.prog; });
function logOf(b) {
  if (S.pe[b.id] && S.pe[b.id].log) return S.pe[b.id].log;
  if (S.imported.includes(b)) return []; // a book you just added has no history yet
  const lab = l => l === 'Today' ? todayIso() : l === 'Yesterday' ? agoIso(1) : isoDay(new Date(2026, 11, +l.split(' ')[1]));
  return sessions(b).map(([l, m, dev], i) => ({id: 'x' + i, d: lab(l), m, dev}));
}
function setLog(b, log) { S.pe[b.id] = Object.assign(S.pe[b.id] || {}, {log}); save('pe'); }
const totalOf = b => logOf(b).reduce((s, e) => s + e.m, 0);
const chaptersOf = b => { const n = Math.max(6, Math.round(b.pages / 28)); return Array.from({length: n}, (_, i) => [i + 1, Math.round(i * b.pages / n) + 1]); };
const chapterAt = (b, p) => { const c = chaptersOf(b).filter(([, s]) => s <= Math.max(1, p)).pop(); return c ? c[0] : 1; };

/* ----- the book page parts ----- */
function progBlock(b) {
  const pg = pageOf(b);
  return `<div class="peblock"><button class="pebar" data-act7="prog" data-id="${b.id}" aria-label="Change your place in the book. Now page ${pg} of ${b.pages}"><div class="bar" style="height:7px"><i style="width:${b.prog * 100}%"></i></div></button>
    <div class="pemeta"><span class="sm muted grow">${progLine(b)}${totalOf(b) ? ` · ${fmtMin(totalOf(b))} read` : ''}</span><button class="btn sm ghost" data-act7="prog" data-id="${b.id}">${ico('edit', 15)}${b.prog ? 'Edit progress' : 'Already started? Set your place'}</button></div></div>`;
}
function historyCard(b) {
  const log = logOf(b).slice().sort((x, y) => y.d.localeCompare(x.d));
  return `<div class="secthead"><h2>Reading history</h2><span class="muted sm">${log.length ? fmtMin(totalOf(b)) + ' in all' : ''}</span><span class="grow"></span><button class="btn sm ghost" data-act7="addtime" data-id="${b.id}">${ico('plus', 15)}Add time</button></div>
  <div class="card" style="padding:4px 16px">${log.length ? log.map(e => `<button class="row pehist" data-act7="entry" data-id="${b.id}" data-e="${e.id}"><span class="grow">${dayLabel(e.d)}<small>${e.you ? `<span class="pill ${e.m < 0 ? '' : 'acc'}">${e.m < 0 ? 'Taken off by you' : 'Added by you'}</span>${e.nc ? ' · not counted in goals' : ''}` : esc(e.dev)}</small></span><b>${fmtSigned(e.you ? e.m : Math.abs(e.m)).replace(/^\+/, e.you ? '+' : '')}</b>${ico('edit', 15)}</button>`).join('') : `<p class="muted sm" style="margin:12px 0">No reading yet. If you read some of this somewhere else, add the time so your stats and goals know.</p>`}</div>`;
}

/* ----- time amount control: − / typed number / + ----- */
// Signed amounts (a change, a day) are typed in minutes and may go below zero; totals are hours and minutes.
const amt = (key, v, label, signed) => `<div class="peamt" role="group" aria-label="${label}"><button class="ib" data-pstep="${key}" data-d="-5" aria-label="5 minutes less">−</button>
  <span class="pehm">${signed ? `<input type="number" inputmode="numeric" value="${v}" data-pnum="${key}:s" aria-label="${label} in minutes"><i>min</i>` : `<input type="number" inputmode="numeric" min="0" value="${Math.trunc(v / 60)}" data-pnum="${key}:h" aria-label="${label} hours"><i>h</i><input type="number" inputmode="numeric" min="0" value="${v % 60}" data-pnum="${key}:m" aria-label="${label} minutes"><i>min</i>`}</span>
  <button class="ib" data-pstep="${key}" data-d="5" aria-label="5 minutes more">+</button></div>`;
const amtVal = row => { const s = row.querySelector('[data-pnum$=":s"]'); if (s) return Math.round(+s.value || 0); return (+row.querySelector('[data-pnum$=":h"]').value || 0) * 60 + (+row.querySelector('[data-pnum$=":m"]').value || 0); };

/* ----- the days you read: one day, or several picked on a calendar ----- */
function daysPart(st) {
  const cal = () => {
    const [y, m] = st.cal, first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7, t = todayIso();
    const cells = Array(lead).fill('<i></i>').concat(Array.from({length: n}, (_, i) => { const iso = isoDay(new Date(y, m, i + 1)); return `<button data-pday="${iso}" class="${st.days[iso] != null ? 'on' : ''} ${iso === t ? 'today' : ''}" ${iso > t ? 'disabled' : ''} aria-pressed="${st.days[iso] != null}">${i + 1}</button>`; }));
    return `<div class="pecal"><div class="pecalh"><button class="ib" data-pcal="-1" aria-label="Previous month">${ico('chevl', 18)}</button><b>${first.toLocaleDateString('en-US', {month: 'long', year: 'numeric'})}</b><button class="ib" data-pcal="1" aria-label="Next month" ${y === new Date().getFullYear() && m === new Date().getMonth() ? 'disabled' : ''}>${ico('chevr', 18)}</button></div>
      <div class="pecalg">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(d => `<small>${d}</small>`).join('')}${cells.join('')}</div></div>`;
  };
  const picked = Object.keys(st.days).sort();
  return `<div class="pesub"><b>When did you read it?</b>${seg('pwhen', [['today','Today'],['day','One day'],['days','Several days']], st.when, true)}
    ${st.when === 'day' ? `<label class="fld" style="margin-top:10px"><span>Day</span><input type="date" value="${st.day}" max="${todayIso()}" data-pdate></label>` : ''}
    ${st.when === 'days' ? `${cal()}${picked.length ? `<div class="pedays">${picked.map(iso => `<div class="row"><span class="grow">${dayLabel(iso)}</span>${amt('d:' + iso, st.days[iso], dayLabel(iso), true)}<button class="ib" data-pday="${iso}" aria-label="Remove ${dayLabel(iso)}">${ico('x', 16)}</button></div>`).join('')}
      <div class="pesplit"><span class="sm muted grow">${st.split ? `Split evenly over ${picked.length} day${picked.length > 1 ? 's' : ''}` : 'Your own amount for each day'} · ${fmtSigned(st.chg)} in all</span>${st.split ? '' : `<button class="btn sm ghost" data-pact="split">Split evenly again</button>`}</div></div>` : '<p class="sm muted">Tap the days you read. The time is split evenly, and you can change any day.</p>'}` : ''}
    ${sw('pe.count', st.count, 'Count toward goals, streaks and stats', 'Turn off for time you only want on this book')}</div>`;
}
function splitDays(st) {
  const ks = Object.keys(st.days).sort(); if (!ks.length) return;
  const each = Math.trunc(st.chg / ks.length); let rest = st.chg - each * ks.length;
  ks.forEach((k, i) => { st.days[k] = each + (i === ks.length - 1 ? rest : 0); });
}

/* ----- Edit progress: your place, the time, and the days ----- */
function progressSheet(b, o = {}) {
  const T0 = totalOf(b), was = pageOf(b);
  const st = {page: o.start ? Math.max(1, was) : was, chg: o.timeOnly ? 30 : 0, touched: !!o.timeOnly, when: 'today', day: agoIso(1), days: {}, split: true, count: true, cal: [new Date().getFullYear(), new Date().getMonth()]};
  const chs = chaptersOf(b);
  const body = () => {
    const d = st.page - was, pct = Math.round(st.page / b.pages * 100);
    const suggest = Math.round(Math.max(0, d) * PACE);
    return `${o.start ? `<div class="pehint">${ico('book', 18)}<span>Started <b>${esc(b.t)}</b> in print or in another app? Set the page you're on, then add the time you've already spent.</span></div>` : ''}
    ${o.timeOnly ? '' : `<div class="pesec"><div class="pehead"><b>Where you are</b><span class="muted sm">Move anywhere, back or forward</span></div>
      <div class="peread"><b data-pr="page">${st.page ? `Page ${st.page} of ${b.pages}` : 'Not started'}</b><span class="muted sm" data-pr="sub">${pct}% · Chapter ${chapterAt(b, st.page)}${st.page >= b.pages ? ' · finished' : ''}</span></div>
      <div class="peslide" style="--was:${was / b.pages * 100}%"><input type="range" min="0" max="${b.pages}" step="1" value="${st.page}" data-pslide aria-label="Page"><span class="pewas" title="Where you were: page ${was}"></span></div>
      <div class="pectl"><div class="peamt"><button class="ib" data-ppage="-1" aria-label="One page back">−</button><span class="pehm"><input type="number" min="0" max="${b.pages}" value="${st.page}" data-pnum="page" aria-label="Page"><i>of ${b.pages}</i></span><button class="ib" data-ppage="1" aria-label="One page forward">+</button></div>
        <span class="vnum2 pepct"><input type="number" min="0" max="100" value="${pct}" data-pnum="pct" aria-label="Percent"><i>%</i></span></div>
      <div class="pequick"><button class="btn sm ghost" data-pgo="0">Beginning</button>${was > 0 && was < b.pages ? `<button class="btn sm ghost" data-pgo="${was}">${ico('undo', 14)}Where it was (p. ${was})</button>` : ''}<button class="btn sm ghost" data-pgo="${b.pages}">${ico('check', 14)}Finished</button>
        <select data-pch aria-label="Go to a chapter" style="width:auto;height:32px;padding:0 10px;font-size:13px"><option value="">Go to a chapter…</option>${chs.map(([n, p]) => `<option value="${p}">Chapter ${n} · page ${p}</option>`).join('')}</select></div>
      <p class="sm pedelta ${d < 0 ? 'back' : ''}" data-pr="delta">${d === 0 ? 'Same place as before.' : d > 0 ? `${d} page${d > 1 ? 's' : ''} ahead of where you were.` : `${-d} page${d < -1 ? 's' : ''} back. Your time stays as it is unless you take some off below.`}</p></div>`}
    <div class="pesec"><div class="pehead"><b>Time spent reading</b><span class="muted sm">${T0 ? fmtMin(T0) + ' so far' : 'None yet'}</span></div>
      <div class="pegrid"><span class="pel">${o.timeOnly ? 'Add' : 'Change'}<small>${st.chg > 0 ? 'Adds ' + fmtMin(st.chg) : st.chg < 0 ? 'Takes off ' + fmtMin(-st.chg) : 'No change'}</small></span>${amt('chg', st.chg, 'Change', true)}
        <span class="pel">New total<small>Type it if you know it</small></span>${amt('tot', Math.max(0, T0 + st.chg), 'New total')}</div>
      ${!o.timeOnly && d > 0 && suggest !== st.chg ? `<div class="pesug">${ico('clock', 16)}<span class="grow sm">${d} pages is about <b>${fmtMin(suggest)}</b> at your usual pace</span><button class="btn sm" data-pact="suggest">Use ${fmtMin(suggest)}</button></div>` : ''}
      ${st.chg ? daysPart(st) : ''}</div>`;
  };
  const ov = sheet(o.timeOnly ? 'Add reading time' : o.start ? 'Catch up on this book' : 'Edit progress', '<div id="peb"></div>', {center: true, foot: `<button class="btn ghost" data-pact="cancel">Cancel</button><button class="btn pri" data-pact="save">Save</button>`});
  ov.classList.add('peov');
  const box = $('#peb', ov);
  // Redraw everything but keep the field being typed in (same node, so the caret and typing carry on).
  const draw = () => { const a = document.activeElement, k = a && box.contains(a) && a.dataset && (a.dataset.pnum || (a.dataset.pslide != null && 'slide'));
    box.innerHTML = body();
    if (k) { const n = k === 'slide' ? box.querySelector('[data-pslide]') : box.querySelector(`[data-pnum="${k}"]`); if (n) { if (a.type === 'range') a.value = n.value; n.replaceWith(a); a.focus({preventScroll: true}); } } };
  // Moving forward suggests time at your pace until you set the time yourself; moving back never takes time off by itself.
  const setPage = p => { st.page = Math.max(0, Math.min(b.pages, Math.round(p))); if (!st.touched) { st.chg = Math.round(Math.max(0, st.page - was) * PACE); if (st.split) splitDays(st); } };
  const setChg = v => { st.chg = Math.round(v); if (!o.timeOnly) st.chg = Math.max(-T0, st.chg); st.touched = true; if (st.split) splitDays(st); };
  draw();
  ov.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.pslide != null) { setPage(+t.value); const pct = Math.round(st.page / b.pages * 100); $('[data-pr="page"]', box).textContent = st.page ? `Page ${st.page} of ${b.pages}` : 'Not started'; $('[data-pr="sub"]', box).textContent = `${pct}% · Chapter ${chapterAt(b, st.page)}${st.page >= b.pages ? ' · finished' : ''}`; $('[data-pnum="page"]', box).value = st.page; $('[data-pnum="pct"]', box).value = pct; return; }
    const k = t.dataset.pnum; if (!k || t.value === '' || t.value === '-') return;
    const v = +t.value, row = t.closest('.peamt'), hm = () => amtVal(row);
    if (k === 'page') setPage(v);
    else if (k === 'pct') setPage(v / 100 * b.pages);
    else if (k.startsWith('chg')) setChg(hm());
    else if (k.startsWith('tot')) setChg(Math.max(0, hm()) - T0);
    else if (k.startsWith('d:')) { st.days[k.slice(2, 12)] = hm(); st.split = false; st.chg = Object.values(st.days).reduce((s, x) => s + x, 0); st.touched = true; }
    draw();
  });
  ov.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.pslide != null) return draw();
    if (t.dataset.pnum === 'page') t.value = st.page; // tidy a typed number that went past the ends
    if (t.dataset.pnum === 'pct') t.value = Math.round(st.page / b.pages * 100);
    if (t.dataset.pch != null && t.value) { setPage(+t.value); draw(); }
    if (t.dataset.pdate != null) st.day = t.value || st.day;
    if (t.dataset.sw === 'pe.count') { e.stopPropagation(); st.count = t.checked; }
  });
  ov.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || !box.contains(t) && !t.dataset.pact) return;
    if (t.dataset.ppage) { setPage(st.page + +t.dataset.ppage); return draw(); }
    if (t.dataset.pgo != null) { setPage(+t.dataset.pgo); return draw(); }
    if (t.dataset.pstep) { const k = t.dataset.pstep, d = +t.dataset.d;
      if (k === 'chg') setChg(st.chg + d); else if (k === 'tot') setChg(Math.max(0, T0 + st.chg + d) - T0);
      else if (k.startsWith('d:')) { const iso = k.slice(2); st.days[iso] += d; st.split = false; st.chg = Object.values(st.days).reduce((s, x) => s + x, 0); st.touched = true; }
      return draw(); }
    if (t.closest('[data-seg="pwhen"]')) { st.when = t.dataset.v; if (st.when === 'days' && !Object.keys(st.days).length) { st.days[todayIso()] = 0; splitDays(st); } return draw(); }
    if (t.dataset.pcal) { let [y, m] = st.cal; m += +t.dataset.pcal; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } st.cal = [y, m]; return draw(); }
    if (t.dataset.pday) { const iso = t.dataset.pday; if (st.days[iso] != null) delete st.days[iso]; else st.days[iso] = 0; if (st.split) splitDays(st); else st.chg = Object.values(st.days).reduce((s, x) => s + x, 0); return draw(); }
    const a = t.dataset.pact;
    if (a === 'suggest') { st.chg = Math.round(Math.max(0, st.page - was) * PACE); st.touched = false; if (st.split) splitDays(st); return draw(); }
    if (a === 'split') { st.split = true; splitDays(st); return draw(); }
    if (a === 'cancel') return closeOv(ov);
    if (a === 'save') {
      const before = {prog: b.prog, last: b.last, log: S.pe[b.id] && S.pe[b.id].log, saved: S.pe[b.id] && S.pe[b.id].prog};
      if (!o.timeOnly) { b.prog = st.page / b.pages; if (st.page >= b.pages) b.last = new Date(); S.pe[b.id] = Object.assign(S.pe[b.id] || {}, {prog: b.prog}); }
      let parts = [];
      if (st.chg) {
        parts = st.when === 'today' ? [[todayIso(), st.chg]] : st.when === 'day' ? [[st.day, st.chg]] : Object.entries(st.days).filter(([, m]) => m);
        if (!parts.length) parts = [[todayIso(), st.chg]];
        setLog(b, logOf(b).concat(parts.map(([d, m], i) => ({id: 'u' + Date.now() + i, d, m, you: true, dev: 'Added by you', nc: !st.count}))));
      }
      save('pe'); closeOv(ov);
      const where = o.timeOnly || st.page === was ? '' : st.page >= b.pages ? 'Marked finished' : st.page ? `Now on page ${st.page}` : 'Back to not started';
      const time = st.chg ? `${fmtSigned(st.chg)}${parts.length > 1 ? ' over ' + parts.length + ' days' : ' on ' + dayLabel(parts[0][0]).replace(/^(Today|Yesterday)$/, s => s.toLowerCase())}` : '';
      render(true);
      if (o.after) o.after();
      toast([where, time].filter(Boolean).join(' · ') || 'Nothing changed', 'Undo', () => { b.prog = before.prog; b.last = before.last; S.pe[b.id] = S.pe[b.id] || {}; if (before.log) S.pe[b.id].log = before.log; else delete S.pe[b.id].log; if (before.saved != null) S.pe[b.id].prog = before.saved; else delete S.pe[b.id].prog; save('pe'); render(true); });
    }
  });
}

/* ----- change or remove one history entry ----- */
function entrySheet(b, id) {
  const log = logOf(b), e = log.find(x => x.id === id); if (!e) return;
  const st = {d: e.d, m: e.m, nc: !!e.nc};
  const ov = sheet('Reading time', '<div id="pee"></div>', {center: true, foot: `<button class="btn ghost danger" data-pact="del">${ico('trash', 16)}Remove</button><span class="grow"></span><button class="btn pri" data-pact="save">Save</button>`});
  ov.classList.add('peov');
  const draw = () => { $('#pee', ov).innerHTML = `<p class="sm muted" style="margin-top:0">${e.you ? 'You added this.' : `Read on your ${esc(e.dev.toLowerCase())}. Change it if the app counted wrong, for example when the book was left open.`}</p>
    <label class="fld"><span>Day</span><input type="date" value="${st.d}" max="${todayIso()}" data-pdate></label>
    <div class="pegrid" style="margin-top:12px"><span class="pel">Minutes<small>${st.m < 0 ? 'Takes time off' : 'Time read'}</small></span>${amt('m', st.m, 'Time', e.you)}</div>
    ${sw('pe.count', !st.nc, 'Count toward goals, streaks and stats')}`; };
  draw();
  ov.addEventListener('input', ev => { const t = ev.target; if (!t.dataset.pnum || t.value === '') return; st.m = amtVal(t.closest('.peamt')); if (!e.you) st.m = Math.max(0, st.m); });
  ov.addEventListener('change', ev => { const t = ev.target; if (t.dataset.pdate != null) st.d = t.value || st.d; if (t.dataset.sw === 'pe.count') { ev.stopPropagation(); st.nc = !t.checked; } });
  ov.addEventListener('click', ev => {
    const t = ev.target.closest('button'); if (!t) return;
    if (t.dataset.pstep) { st.m += +t.dataset.d; if (!e.you) st.m = Math.max(0, st.m); return draw(); }
    const a = t.dataset.pact; if (!a) return;
    const prev = log.map(x => Object.assign({}, x));
    if (a === 'del') setLog(b, log.filter(x => x.id !== id));
    if (a === 'save') setLog(b, log.map(x => x.id === id ? Object.assign({}, x, {d: st.d, m: st.m, nc: st.nc, edited: true}) : x));
    closeOv(ov); render(true);
    toast(a === 'del' ? 'Removed from the reading history' : 'Reading time updated', 'Undo', () => { setLog(b, prev); render(true); });
  });
}

/* ----- wiring ----- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act7]'); if (!t) return;
  const b = byId(+t.dataset.id) || byId(t.dataset.id); if (!b) return;
  const a = t.dataset.act7;
  if (a === 'prog') progressSheet(b);
  if (a === 'addtime') progressSheet(b, {timeOnly: true});
  if (a === 'entry') entrySheet(b, t.dataset.e);
});
/* ---------- round 11: scan a print book with the camera ---------- */
// Photograph the pages of a print book (one page, or both pages of an open book at once), drag the
// corners to the page edges, and FluidLibrary straightens and cleans up each page and saves them as a
// PDF book. Edges never snap by themselves: "Find edges" does it on request, only after a photo is taken.
// A scan in progress is saved on the device after every change and can be picked up later from Add books.
// Mockup: the camera shows a made-up page on a made-up table; "Use this device's camera" and
// "Import photos" work with real pictures, and the straightening, filters and PDF are real.
Object.assign(P, {
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  flash: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  flashoff: '<path d="M13 2l-2.2 3.3M9 8l-4 6h6l-1 8 3.6-5.4M15.3 12.4L19 10h-4.6M3 3l18 18"/>',
  rot: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
  photos: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
  corners: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="4" cy="4" r="1"/><circle cx="20" cy="20" r="1"/>',
  spread: '<path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"/>',
  page1: '<path d="M6 3h9l4 4v14H6zM15 3v4h4"/>',
  drag: '<circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/>',
  batch: '<rect x="8" y="3" width="12" height="15" rx="1.5"/><path d="M5 6v14a1 1 0 0 0 1 1h10"/>',
  filt: '<circle cx="9" cy="9" r="5.5"/><circle cx="15" cy="15" r="5.5"/>',
});

S.scans = [];
const SCN = {el: null, d: null, view: 'cam', two: false, k: 0, scene: null, stream: null, crop: null, cur: 0, ins: null, rep: null, batch: false, flash: 'auto', img: new Map(), px: new Map()};
const SCAN_FILTERS = [['orig', 'Original'], ['auto', 'Auto color'], ['clean', 'Clean page'], ['gray', 'Grayscale'], ['bw', 'Black & white']];

/* ---- saving scans in progress (IndexedDB, so photos fit) ---- */
const scanDB = (() => {
  let db = null;
  const open = () => db || (db = new Promise((res, rej) => { const r = indexedDB.open('fl2-scans', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = (m, f) => open().then(x => new Promise((res, rej) => { const t = x.transaction('d', m), q = f(t.objectStore('d')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  return {all: () => tx('readonly', s => s.getAll()), put: v => tx('readwrite', s => s.put(v, v.id)), del: id => tx('readwrite', s => s.delete(id))};
})();
try { scanDB.all().then(v => { S.scans = (v || []).filter(d => d.pages && d.pages.length); }).catch(() => {}); } catch {}
let scanSaveT = 0;
function scanSave() {
  const d = SCN.d; if (!d) return; d.at = Date.now();
  if (!S.scans.includes(d)) S.scans.push(d);
  scanStatus('Saving…'); clearTimeout(scanSaveT);
  scanSaveT = setTimeout(() => { try { scanDB.put(d).then(() => scanStatus('Saved on this device'), () => scanStatus('Kept until you close the app')); } catch { scanStatus('Kept until you close the app'); } }, 300);
}
function scanStatus(t) { const s = SCN.el && $('#scsaved', SCN.el); if (s) s.textContent = t; }
function scanDrop(d) { S.scans = S.scans.filter(x => x !== d); try { scanDB.del(d.id).catch(() => {}); } catch {} }
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };

/* ---- image helpers: load, pixels, perspective warp, filters ---- */
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function scImg(src) {
  if (SCN.img.has(src)) return SCN.img.get(src);
  const p = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); SCN.img.set(src, p); return p;
}
async function scPixels(pid) {
  if (SCN.px.has(pid)) return SCN.px.get(pid);
  const im = await scImg(SCN.d.photos[pid]), c = mkCanvas(im.naturalWidth, im.naturalHeight), x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const v = x.getImageData(0, 0, c.width, c.height); SCN.px.set(pid, v); return v;
}
// Unit square -> quad (tl, tr, br, bl), Heckbert's closed form. Returns [a,b,c,d,e,f,g,h].
function sqToQuad(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
}
function inv3(m) {
  const [a, b, c, d, e, f, g, h] = m, i = 1, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C || 1e-12;
  return [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d].map(v => v / det);
}
// Straighten: out pixel -> (u,v) -> source point, bilinear.
function warpOut(src, q, W, H) {
  const out = new ImageData(W, H), o = out.data, s = src.data, sw = src.width, sh = src.height, [a, b, c, d, e, f, g, h] = sqToQuad(q);
  for (let y = 0; y < H; y++) {
    const v = (y + .5) / H;
    for (let x = 0; x < W; x++) {
      const u = (x + .5) / W, w = g * u + h * v + 1, X = Math.min(sw - 1.001, Math.max(0, (a * u + b * v + c) / w - .5)), Y = Math.min(sh - 1.001, Math.max(0, (d * u + e * v + f) / w - .5));
      const x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, i0 = (y0 * sw + x0) * 4, i1 = i0 + sw * 4, k = (y * W + x) * 4;
      for (let ch = 0; ch < 3; ch++) o[k + ch] = (s[i0 + ch] * (1 - fx) + s[i0 + 4 + ch] * fx) * (1 - fy) + (s[i1 + ch] * (1 - fx) + s[i1 + 4 + ch] * fx) * fy;
      o[k + 3] = 255;
    }
  }
  return out;
}
// Draw a flat page into a quad of a canvas (used to make the mockup's pretend photos).
function warpInto(dst, page, q) {
  const xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.max(0, Math.floor(Math.min(...xs))), y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const x1 = Math.min(dst.width, Math.ceil(Math.max(...xs))), y1 = Math.min(dst.height, Math.ceil(Math.max(...ys))), W = x1 - x0, H = y1 - y0;
  const dx = dst.getContext('2d'), D = dx.getImageData(x0, y0, W, H), dd = D.data, sp = page.getContext('2d').getImageData(0, 0, page.width, page.height), s = sp.data, pw = page.width, ph = page.height;
  const [A, B, C, Dm, E, F, G, Hm, I] = inv3(sqToQuad(q));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + x0 + .5, Y = y + y0 + .5, w = G * X + Hm * Y + I, u = (A * X + B * Y + C) / w, v = (Dm * X + E * Y + F) / w;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
    const si = ((v * ph | 0) * pw + (u * pw | 0)) * 4, k = (y * W + x) * 4; dd[k] = s[si]; dd[k + 1] = s[si + 1]; dd[k + 2] = s[si + 2]; dd[k + 3] = 255;
  }
  dx.putImageData(D, x0, y0);
}
// Background light, estimated by shrinking the page (text disappears), then blown back up.
function bgLight(c) {
  const sm = mkCanvas(Math.max(2, c.width >> 5), Math.max(2, c.height >> 5)), sx = sm.getContext('2d'); sx.imageSmoothingQuality = 'high';
  // take the brightest of a few shifted copies so dark text doesn't pull the estimate down
  sx.drawImage(c, 0, 0, sm.width, sm.height); const big = mkCanvas(c.width, c.height), bx = big.getContext('2d'); bx.filter = 'blur(6px)'; bx.drawImage(sm, 0, 0, big.width, big.height);
  return bx.getImageData(0, 0, big.width, big.height).data;
}
function scFilter(c, f) {
  if (f === 'orig') return c;
  const x = c.getContext('2d'), im = x.getImageData(0, 0, c.width, c.height), p = im.data, n = p.length;
  if (f === 'auto') {
    for (let ch = 0; ch < 3; ch++) {
      const hst = new Uint32Array(256); for (let i = ch; i < n; i += 4) hst[p[i]]++;
      const tot = n / 4; let lo = 0, hi = 255, acc = 0; while (lo < 255 && (acc += hst[lo]) < tot * .01) lo++; acc = 0; while (hi > 0 && (acc += hst[hi]) < tot * .01) hi--;
      const sc = 255 / Math.max(1, hi - lo); for (let i = ch; i < n; i += 4) p[i] = Math.pow(Math.min(1, Math.max(0, (p[i] - lo) * sc / 255)), .92) * 255;
    }
  } else {
    const bg = bgLight(c);
    for (let i = 0; i < n; i += 4) {
      let r = Math.min(255, p[i] / Math.max(40, bg[i]) * 248), g = Math.min(255, p[i + 1] / Math.max(40, bg[i + 1]) * 248), b = Math.min(255, p[i + 2] / Math.max(40, bg[i + 2]) * 248);
      if (f !== 'clean') { const l = .3 * r + .59 * g + .11 * b; r = g = b = f === 'bw' ? (l > 175 ? 255 : 0) : Math.min(255, Math.max(0, (l - 128) * 1.15 + 140)); }
      else { r = Math.max(0, (r - 128) * 1.12 + 136); g = Math.max(0, (g - 128) * 1.12 + 136); b = Math.max(0, (b - 128) * 1.12 + 136); }
      p[i] = r; p[i + 1] = g; p[i + 2] = b;
    }
  }
  x.putImageData(im, 0, 0); return c;
}
function scRotate(c, rot) {
  if (!rot) return c; const o = rot % 180 ? mkCanvas(c.height, c.width) : mkCanvas(c.width, c.height), x = o.getContext('2d');
  x.translate(o.width / 2, o.height / 2); x.rotate(rot * Math.PI / 180); x.drawImage(c, -c.width / 2, -c.height / 2); return o;
}
// Straighten, clean up and turn one page. max limits the long side (small for filter previews).
async function scRender(p, filt, max = 1600) {
  const src = await scPixels(p.pid), W0 = src.width, H0 = src.height;
  // pull the corners in a hair, so the table at the very edge doesn't leave a dotted border
  const cx = p.q.reduce((s, v) => s + v[0], 0) / 4, cy = p.q.reduce((s, v) => s + v[1], 0) / 4, q = p.q.map(([x, y]) => [(x + (cx - x) * .012) * W0, (y + (cy - y) * .012) * H0]);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let w = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2, h = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2;
  const s = Math.min(1, max / Math.max(w, h)); w = Math.max(8, Math.round(w * s)); h = Math.max(8, Math.round(h * s));
  const c = mkCanvas(w, h); c.getContext('2d').putImageData(warpOut(src, q, w, h), 0, 0);
  return scRotate(scFilter(c, filt), p.rot || 0);
}
async function scProcess(p) {
  const c = await scRender(p, p.filt); p.out = c.toDataURL('image/jpeg', .85); p.ow = c.width; p.oh = c.height;
  if (SCN.el) { $$(`[data-scpg="${p.id}"]`, SCN.el).forEach(i => { i.src = p.out; }); }
  return p;
}

/* ---- finding the page edges, only when asked ---- */
async function scFindEdges(pid, two) {
  const im = await scImg(SCN.d.photos[pid]), k = 180 / Math.max(im.naturalWidth, im.naturalHeight), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
  const c = mkCanvas(w, h), x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); const p = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
  const hst = new Uint32Array(256); for (let i = 0; i < w * h; i++) { g[i] = .3 * p[i * 4] + .59 * p[i * 4 + 1] + .11 * p[i * 4 + 2]; hst[g[i]]++; }
  // Otsu threshold: paper is brighter than what it lies on
  let sum = 0; for (let i = 0; i < 256; i++) sum += i * hst[i]; let sB = 0, wB = 0, best = 0, th = 128;
  for (let t = 0; t < 256; t++) { wB += hst[t]; if (!wB) continue; const wF = w * h - wB; if (!wF) break; sB += t * hst[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; th = t; } }
  const seen = new Uint8Array(w * h); let bestSet = null;
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || g[s] <= th) continue; const st = [s], set = []; seen[s] = 1;
    while (st.length) { const i = st.pop(); set.push(i); const X = i % w, Y = (i / w) | 0; for (const j of [X > 0 ? i - 1 : -1, X < w - 1 ? i + 1 : -1, Y > 0 ? i - w : -1, Y < h - 1 ? i + w : -1]) if (j >= 0 && !seen[j] && g[j] > th) { seen[j] = 1; st.push(j); } }
    if (!bestSet || set.length > bestSet.length) bestSet = set;
  }
  if (!bestSet || bestSet.length < w * h * .08) return null;
  let tl, tr, br, bl, a = 1e9, b = -1e9, cc = -1e9, dd = 1e9;
  for (const i of bestSet) { const X = i % w, Y = (i / w) | 0; if (X + Y < a) { a = X + Y; tl = [X, Y]; } if (X + Y > b) { b = X + Y; br = [X, Y]; } if (X - Y > cc) { cc = X - Y; tr = [X, Y]; } if (X - Y < dd) { dd = X - Y; bl = [X, Y]; } }
  const n = ([X, Y]) => [(X + .5) / w, (Y + .5) / h], out = {tl: n(tl), tr: n(tr), br: n(br), bl: n(bl)};
  if (two) {
    // the fold is the darkest column in the middle third of the page
    const inSet = new Uint8Array(w * h); bestSet.forEach(i => { inSet[i] = 1; }); let gx = Math.round((tl[0] + tr[0]) / 2), low = 1e9;
    const x0 = Math.round(tl[0] + (tr[0] - tl[0]) / 3), x1 = Math.round(tl[0] + (tr[0] - tl[0]) * 2 / 3);
    for (let X = x0; X <= x1; X++) { let s2 = 0, m = 0; for (let Y = 0; Y < h; Y++) if (inSet[Y * w + X]) { s2 += g[Y * w + X]; m++; } if (m && s2 / m < low) { low = s2 / m; gx = X; } }
    let top = h, bot = 0; for (let Y = 0; Y < h; Y++) for (const X of [gx - 1, gx, gx + 1]) if (inSet[Y * w + X]) { top = Math.min(top, Y); bot = Math.max(bot, Y); }
    out.gt = n([gx, top]); out.gb = n([gx, bot]);
  }
  return out;
}

/* ---- the mockup's pretend camera: a page of the sample book on a table ---- */
let scWood = {};
function woodTex(W, H) {
  const key = W + 'x' + H; if (scWood[key]) return scWood[key];
  const c = mkCanvas(W, H), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#6f4b2e'); gr.addColorStop(1, '#4a301c'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 220; i++) { const y = hash(i + 3) * H, amp = 4 + hash(i + 9) * 14; x.strokeStyle = `rgba(${hash(i) > .5 ? '30,16,6' : '150,108,70'},${.05 + hash(i + 1) * .12})`; x.lineWidth = .6 + hash(i + 2) * 2.4; x.beginPath(); for (let X = 0; X <= W; X += 20) x.lineTo(X, y + Math.sin(X / (90 + hash(i + 4) * 160) + i) * amp); x.stroke(); }
  return scWood[key] = c;
}
function textPages() {
  const out = []; let cur = [], n = 0;
  CH.forEach(p => { if (Array.isArray(p)) { if (cur.length) out.push(cur); cur = [p]; n = 90; return; } const w = p.split(/\s+/).length; if (cur.length && n + w > 215) { out.push(cur); cur = []; n = 0; } cur.push(p); n += w; });
  if (cur.length) out.push(cur); return out;
}
function samplePage(k, side) {
  const W = 640, H = 900, c = mkCanvas(W, H), x = c.getContext('2d'), pages = textPages(), pg = pages[k % pages.length];
  x.fillStyle = '#f5efe1'; x.fillRect(0, 0, W, H); x.fillStyle = '#2b2721'; x.textBaseline = 'alphabetic';
  x.font = 'italic 14px "Libre Baskerville", Georgia, serif'; x.textAlign = 'center'; x.fillStyle = '#6d655a'; x.fillText(k % 2 ? 'The Lantern Cartographer' : 'Ilse Varrow', W / 2, 52);
  x.textAlign = 'left'; x.fillStyle = '#2b2721'; let y = 100; const L = 70, MW = W - 140;
  for (const it of pg) {
    if (Array.isArray(it)) { y += 90; x.font = 'bold 24px "Libre Baskerville", Georgia, serif'; x.textAlign = 'center'; x.fillText(it[1], W / 2, y); x.textAlign = 'left'; y += 50; continue; }
    x.font = '16.5px "Libre Baskerville", Georgia, serif'; const ws = it.split(' '); let line = [], first = true;
    const flush = last => { const ind = first ? 26 : 0, tw = line.reduce((s, w) => s + x.measureText(w).width, 0), gap = last || line.length < 2 ? x.measureText(' ').width : (MW - ind - tw) / (line.length - 1); let X = L + ind; line.forEach(w => { x.fillText(w, X, y); X += x.measureText(w).width + gap; }); y += 27; line = []; first = false; };
    for (const w of ws) { const t = [...line, w].join(' '); if (x.measureText(t).width > MW - (first ? 26 : 0) && line.length) flush(false); line.push(w); if (y > H - 90) break; }
    if (line.length && y <= H - 90) flush(true); y += 4; if (y > H - 90) break;
  }
  x.font = '14px "Libre Baskerville", Georgia, serif'; x.textAlign = 'center'; x.fillStyle = '#6d655a'; x.fillText(String(k + 23), W / 2, H - 40);
  // the shade a book's binding throws onto the page
  const gs = side === 'R' ? x.createLinearGradient(0, 0, 90, 0) : x.createLinearGradient(W, 0, W - 90, 0); gs.addColorStop(0, 'rgba(60,40,20,.42)'); gs.addColorStop(1, 'rgba(60,40,20,0)'); x.fillStyle = gs; side === 'R' ? x.fillRect(0, 0, 90, H) : x.fillRect(W - 90, 0, 90, H);
  return c;
}
function makeScene(two, k) {
  const W = two ? 1280 : 900, H = two ? 900 : 1200, c = mkCanvas(W, H), x = c.getContext('2d'), r = v => (Math.random() - .5) * v;
  x.drawImage(woodTex(W, H), 0, 0); let truth;
  const shadow = pts => { x.save(); x.filter = 'blur(14px)'; x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); pts.forEach(([X, Y], i) => x[i ? 'lineTo' : 'moveTo'](X + 10, Y + 14)); x.fill(); x.restore(); };
  if (!two) {
    const q = [[150 + r(60), 175 + r(60)], [755 + r(60), 150 + r(60)], [790 + r(50), 1040 + r(50)], [120 + r(50), 1055 + r(50)]];
    shadow(q); warpInto(c, samplePage(k, 'R'), q); truth = {tl: q[0], tr: q[1], br: q[2], bl: q[3]};
  } else {
    const tl = [170 + r(40), 130 + r(40)], gt = [640 + r(24), 160 + r(16)], tr = [1110 + r(40), 125 + r(40)], br = [1125 + r(30), 800 + r(30)], gb = [640 + r(24), 780 + r(16)], bl = [155 + r(30), 810 + r(30)];
    shadow([tl, gt, tr, br, gb, bl]); warpInto(c, samplePage(k, 'L'), [tl, gt, gb, bl]); warpInto(c, samplePage(k + 1, 'R'), [gt, tr, br, gb]); truth = {tl, tr, br, bl, gt, gb};
  }
  // uneven room light and a warm lamp, so the clean-up filters have something to fix
  x.globalCompositeOperation = 'multiply'; const lg = x.createRadialGradient(W * .25, H * .2, 50, W * .5, H * .55, Math.max(W, H) * .85); lg.addColorStop(0, '#fff6e6'); lg.addColorStop(1, '#8d7a66'); x.fillStyle = lg; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
  Object.keys(truth).forEach(kk => { truth[kk] = [truth[kk][0] / W, truth[kk][1] / H]; });
  return {c, truth};
}

/* ---- opening and closing ---- */
function scanStart(o = {}) {
  while ($('#layer > .ov')) closeOv();
  SCN.d = {id: uid(), name: '', target: o.target || null, pages: [], photos: {}, filt: 'clean', at: Date.now()};
  SCN.ins = null; SCN.rep = null; SCN.two = false; scanShell(); camView();
}
function scanOpen(id) {
  const d = S.scans.find(x => x.id === id); if (!d) return toast('That scan is gone');
  while ($('#layer > .ov')) closeOv();
  SCN.d = d; SCN.ins = null; SCN.rep = null; scanShell(); pagesView();
}
function scanShell() {
  if (SCN.el) SCN.el.remove();
  const el = document.createElement('div'); el.className = 'scan dark'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Scan a print book');
  app().appendChild(el); SCN.el = el;
  el.addEventListener('click', scClick); el.addEventListener('input', scInput); el.addEventListener('change', scChange);
}
function scanClose(msg = true) {
  stopCam(); const d = SCN.d;
  if (SCN.el) { SCN.el.remove(); SCN.el = null; }
  SCN.d = null; SCN.crop = null; SCN.px.clear();
  if (!d) return;
  if (!d.pages.length) { scanDrop(d); return; }
  if (msg) toast(`Scan saved: ${d.pages.length} page${d.pages.length > 1 ? 's' : ''}. Pick it up in Add books.`, 'Continue', () => scanOpen(d.id));
}
function stopCam() { if (SCN.stream) { SCN.stream.getTracks().forEach(t => t.stop()); SCN.stream = null; } }
const scName = d => d.name || (d.target ? 'Pages for “' + byId(d.target).t + '”' : 'Untitled scan');
const tool = (sc, i, l, o = '') => `<button class="sctool" data-sc="${sc}" ${o}>${ico(i, 22)}<span>${l}</span></button>`;

/* ---- 1. camera ---- */
function camView() {
  SCN.view = 'cam'; const d = SCN.d, n = d.pages.length, last = d.pages[SCN.ins != null ? Math.max(0, SCN.ins - 1) : n - 1];
  const desk = S.plat === 'desktop' || S.plat === 'web';
  SCN.el.className = 'scan dark';
  SCN.el.innerHTML = `<div class="scbar"><button class="ib" data-sc="close" aria-label="${SCN.rep != null || SCN.ins != null ? 'Back to pages' : 'Close'}">${ico(SCN.rep != null || SCN.ins != null ? 'chevl' : 'x')}</button>
      <h2>${SCN.rep != null ? 'Retake page ' + (SCN.rep + 1) : SCN.ins != null ? 'Add pages after page ' + SCN.ins : esc(d.target ? 'Add pages to “' + byId(d.target).t + '”' : 'Scan pages')}</h2>
      <button class="ib" data-sc="flash" aria-label="Flash: ${SCN.flash}" title="Flash: ${SCN.flash}">${ico(SCN.flash === 'off' ? 'flashoff' : 'flash')}${SCN.flash === 'auto' ? '<small class="scA">A</small>' : ''}</button>
      <button class="scpill ${SCN.batch ? 'on' : ''}" data-sc="batch" aria-pressed="${SCN.batch}" title="Keep shooting and check the edges at the end">${ico('batch', 16)}Batch</button></div>
    <div class="scvf"><div class="scfr ${SCN.two ? 'two' : ''}" id="scfr"><div class="scguide"><i></i><i></i><i></i><i></i>${SCN.two ? '<b></b>' : ''}</div><div class="scflash"></div></div></div>
    <p class="schint">${SCN.two ? 'Fit both pages of the open book in the frame. They are saved as two pages.' : 'Fit the whole page in the frame. You set the edges after each photo.'}${desk ? '<br>On a computer, use a webcam or import photos taken with your phone.' : ''}<br><span class="scmk">Mockup: the camera is pretend. <button data-sc="realcam">Use this device's camera</button></span></p>
    <div class="scmode" role="group" aria-label="What to photograph"><button data-sc="mode1" class="${SCN.two ? '' : 'on'}" aria-pressed="${!SCN.two}">${ico('page1', 16)}One page</button><button data-sc="mode2" class="${SCN.two ? 'on' : ''}" aria-pressed="${SCN.two}">${ico('spread', 16)}Two pages</button></div>
    <div class="scctl">
      <button class="scstack" data-sc="pages" ${n ? '' : 'disabled'} aria-label="Review ${n} pages">${last && last.out ? `<img src="${last.out}" data-scpg="${last.id}" alt="">` : last ? '<span class="spin"></span>' : ''}${n ? `<b>${n}</b>` : ''}</button>
      <button class="shutter" data-sc="shoot" aria-label="Take photo (Space)"><i></i></button>
      <label class="scimp" tabindex="0">${ico('photos', 22)}<span>Import</span><input type="file" accept="image/*" multiple hidden data-scfiles></label>
    </div>
    ${n && SCN.rep == null ? `<div class="scdone"><button class="btn pri" data-sc="pages">Done · ${n} page${n > 1 ? 's' : ''}</button></div>` : ''}`;
  const fr = $('#scfr', SCN.el);
  if (SCN.stream) { const v = document.createElement('video'); v.autoplay = v.muted = v.playsInline = true; v.srcObject = SCN.stream; fr.prepend(v); }
  else { if (!SCN.scene || SCN.scene.two !== SCN.two) newScene(); fr.prepend(SCN.scene.c); }
}
function newScene() { const k = SCN.d ? SCN.d.pages.length + (SCN.k++ % 3) : 0; SCN.scene = Object.assign(makeScene(SCN.two, k), {two: SCN.two}); }
async function realCam() {
  try {
    SCN.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment', width: {ideal: 1920}}, audio: false});
    camView(); toast('Using this device\'s camera');
  } catch { toast('The camera isn\'t available here. Import photos instead.'); }
}
function addPhoto(dataURL, w, h) { const pid = uid(); SCN.d.photos[pid] = dataURL; return pid; }
async function shoot() {
  const fl = $('.scflash', SCN.el); if (fl) { fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }
  let c, truth = null;
  if (SCN.stream) { const v = $('video', SCN.el); if (!v || !v.videoWidth) return; c = mkCanvas(v.videoWidth, v.videoHeight); c.getContext('2d').drawImage(v, 0, 0); }
  else { c = SCN.scene.c; truth = SCN.scene.truth; }
  const pid = addPhoto(c.toDataURL('image/jpeg', .88)); if (truth) (SCN.d.truths = SCN.d.truths || {})[pid] = truth;
  if (!SCN.stream) setTimeout(() => { newScene(); if (SCN.view === 'cam') { const fr = $('#scfr', SCN.el), old = $('canvas', fr); old ? old.replaceWith(SCN.scene.c) : fr.prepend(SCN.scene.c); } }, 380);
  const crop = {pid, two: SCN.two, pts: defPts(SCN.two), truth, isNew: true};
  if (SCN.batch && SCN.rep == null) { await commitCrop(crop, false); camView(); return; }
  SCN.crop = crop; setTimeout(cropView, animOn() ? 260 : 0);
}
async function scImportFiles(files) {
  files = [...files].filter(f => /^image\//.test(f.type)); if (!files.length) return;
  for (const f of files) {
    const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
    const im = await scImg(url).catch(() => null); if (!im) continue;
    const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = mkCanvas(Math.round(im.naturalWidth * k), Math.round(im.naturalHeight * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const pid = addPhoto(c.toDataURL('image/jpeg', .88)), crop = {pid, two: SCN.two, pts: defPts(SCN.two), truth: null, isNew: true};
    if (files.length === 1 && !SCN.batch) { SCN.crop = crop; return cropView(); }
    await commitCrop(crop, false);
  }
  toast(`${files.length} photos added. Check their edges before saving.`); pagesView();
}
const defPts = two => two ? {tl: [.06, .08], tr: [.94, .08], br: [.94, .92], bl: [.06, .92], gt: [.5, .08], gb: [.5, .92]} : {tl: [.08, .07], tr: [.92, .07], br: [.92, .93], bl: [.08, .93]};

/* ---- 2. set the edges by dragging the corners ---- */
async function cropView() {
  SCN.view = 'crop'; const c = SCN.crop, d = SCN.d, edit = c.edit != null, q = c.queue;
  SCN.el.className = 'scan dark';
  SCN.el.innerHTML = `<div class="scbar"><button class="ib" data-sc="cropback" aria-label="Back">${ico('chevl')}</button>
      <h2>${edit ? 'Edges of page ' + (c.edit + 1) : q ? `Check edges · page ${q[c.qi] + 1} (${c.qi + 1} of ${q.length})` : 'Set the page edges'}</h2>
      ${q ? `<button class="btn sm" data-sc="qskip">Skip</button>` : ''}</div>
    <div class="scvf" id="scbox"><div class="scstage" id="scst"><canvas id="sccv"></canvas><svg id="scsvg" role="group" aria-label="Page corners"></svg><div class="scloupe" hidden><canvas width="240" height="240"></canvas></div></div></div>
    <p class="schint" id="schint"></p>
    <div class="sctools">
      ${c.isNew ? tool('retake', 'cam', 'Retake') : ''}${tool('rotate', 'rot', 'Rotate')}${tool('snap', 'wand', 'Find edges')}${tool('whole', 'expand', 'Whole photo')}${tool('reset', 'corners', 'Start over')}
      ${c.isNew ? `<div class="scmode sm" role="group" aria-label="Pages in this photo"><button data-sc="cmode1" class="${c.two ? '' : 'on'}">One page</button><button data-sc="cmode2" class="${c.two ? 'on' : ''}">Two pages</button></div>` : ''}
    </div>
    <div class="scfoot dark"><button class="btn pri lg" data-sc="cropok" id="scok">${ico('check', 18)}${edit ? 'Done' : q ? (c.qi + 1 < q.length ? 'Next page' : 'Done') : c.two ? 'Keep both pages' : 'Keep page'}</button></div>`;
  const im = await scImg(d.photos[c.pid]); c.w = im.naturalWidth; c.h = im.naturalHeight; c.im = im;
  layoutCrop(); drawCrop(); bindCrop();
  if (!SCN.ro) { SCN.ro = new ResizeObserver(() => { if (SCN.view === 'crop' && SCN.crop && SCN.crop.im) { layoutCrop(); drawCrop(); } }); }
  SCN.ro.disconnect(); SCN.ro.observe($('#scbox', SCN.el));
}
function layoutCrop() {
  const c = SCN.crop, box = $('#scbox', SCN.el), st = $('#scst', SCN.el); if (!box) return;
  const bw = box.clientWidth - 40, bh = box.clientHeight - 40, s = Math.min(bw / c.w, bh / c.h);
  c.s = s; c.dw = Math.round(c.w * s); c.dh = Math.round(c.h * s); st.style.width = c.dw + 'px'; st.style.height = c.dh + 'px';
  const cv = $('#sccv', SCN.el), dpr = Math.min(2, devicePixelRatio || 1); cv.width = c.dw * dpr; cv.height = c.dh * dpr; cv.getContext('2d').drawImage(c.im, 0, 0, cv.width, cv.height);
  $('#scsvg', SCN.el).setAttribute('viewBox', `0 0 ${c.dw} ${c.dh}`);
}
const CK = {tl: 'Top left corner', tr: 'Top right corner', br: 'Bottom right corner', bl: 'Bottom left corner', gt: 'Top of the fold', gb: 'Bottom of the fold'};
function cropPoly(c) { const p = c.pts; return c.two ? [p.tl, p.gt, p.tr, p.br, p.gb, p.bl] : [p.tl, p.tr, p.br, p.bl]; }
function convex(poly) { let sg = 0; for (let i = 0; i < poly.length; i++) { const [a, b, c] = [poly[i], poly[(i + 1) % poly.length], poly[(i + 2) % poly.length]], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(z) < 1e-9) continue; const s = Math.sign(z); if (sg && s !== sg) return false; sg = s; } return true; }
function cropOk(c) { const p = c.pts; return c.two ? convex([p.tl, p.gt, p.gb, p.bl]) && convex([p.gt, p.tr, p.br, p.gb]) : convex(cropPoly(c)); }
function drawCrop() {
  const c = SCN.crop, svg = $('#scsvg', SCN.el); if (!svg) return;
  const D = ([x, y]) => [x * c.dw, y * c.dh], poly = cropPoly(c).map(D), ok = cropOk(c), pts = c.pts;
  const path = poly.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('') + 'Z';
  const handle = k => { const [x, y] = D(pts[k]); return `<g class="h ${c.drag === k ? 'on' : ''}" data-k="${k}" tabindex="0" role="slider" aria-label="${CK[k]}" aria-valuetext="${Math.round(pts[k][0] * 100)}% across, ${Math.round(pts[k][1] * 100)}% down" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="hit" r="24"/><circle class="v" r="${c.drag === k ? 13 : 11}"/></g>`; };
  let edges = '';
  if (!c.two) [['tl', 'tr'], ['tr', 'br'], ['br', 'bl'], ['bl', 'tl']].forEach(([a, b], i) => { const [x1, y1] = D(pts[a]), [x2, y2] = D(pts[b]), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI; edges += `<g class="eh ${c.drag === 'e' + i ? 'on' : ''}" data-k="e${i}" transform="translate(${((x1 + x2) / 2).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)}) rotate(${ang.toFixed(1)})"><rect class="hit" x="-26" y="-18" width="52" height="36"/><rect class="v" x="-14" y="-4" width="28" height="8" rx="4"/></g>`; });
  const fold = c.two ? (() => { const [a, b] = [D(pts.gt), D(pts.gb)]; return `<line class="fold" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`; })() : '';
  svg.innerHTML = `<path class="mask" fill-rule="evenodd" d="M-2 -2H${c.dw + 2}V${c.dh + 2}H-2Z${path}"/><path class="edge ${ok ? '' : 'bad'}" d="${path}"/>${fold}${edges}${Object.keys(CK).filter(k => pts[k]).map(handle).join('')}`;
  const hint = $('#schint', SCN.el);
  hint.className = 'schint' + (ok ? '' : ' bad');
  hint.textContent = !ok ? 'The corners cross over. Drag them so each page has four sides.' : c.two ? 'Drag the corners to the page edges and the middle line to the fold. Tap Find edges to have them found for you.' : 'Drag the corners or the sides to the page edges. Tap Find edges to have them found for you.';
  $('#scok', SCN.el).disabled = !ok;
}
function bindCrop() {
  const c = SCN.crop, svg = $('#scsvg', SCN.el), lp = $('.scloupe', SCN.el);
  const toN = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const clamp = v => Math.min(1, Math.max(0, v));
  let off = null, start = null;
  svg.addEventListener('pointerdown', e => {
    let g = e.target.closest('[data-k]'), k = g && g.dataset.k; const pn = toN(e);
    if (!k) { // grab the nearest corner within reach, so a slightly-off tap still works
      let best = 46 / Math.max(1, c.dw), bk = null; Object.keys(CK).forEach(kk => { if (!c.pts[kk]) return; const dd = Math.hypot((c.pts[kk][0] - pn[0]) * c.dw, (c.pts[kk][1] - pn[1]) * c.dh) / c.dw; if (dd < best) { best = dd; bk = kk; } }); k = bk;
    }
    if (!k) return; e.preventDefault(); svg.setPointerCapture(e.pointerId); c.drag = k; start = JSON.parse(JSON.stringify(c.pts)); off = k[0] === 'e' ? pn : [c.pts[k][0] - pn[0], c.pts[k][1] - pn[1]];
    drawCrop(); loupe(k);
  });
  svg.addEventListener('pointermove', e => {
    if (!c.drag) return; const pn = toN(e), k = c.drag;
    if (k[0] === 'e') { const pr = [['tl', 'tr'], ['tr', 'br'], ['br', 'bl'], ['bl', 'tl']][+k[1]], dx = pn[0] - off[0], dy = pn[1] - off[1]; pr.forEach(kk => { c.pts[kk] = [clamp(start[kk][0] + dx), clamp(start[kk][1] + dy)]; }); }
    else c.pts[k] = [clamp(pn[0] + off[0]), clamp(pn[1] + off[1])];
    if (c.two && (k === 'tl' || k === 'tr')) keepFold(c, 'gt', 'tl', 'tr'); if (c.two && (k === 'bl' || k === 'br')) keepFold(c, 'gb', 'bl', 'br');
    drawCrop(); loupe(k);
  });
  const up = () => { if (!c.drag) return; c.drag = null; lp.hidden = true; drawCrop(); };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.addEventListener('keydown', e => {
    const g = e.target.closest('[data-k]'); if (!g) return; const k = g.dataset.k, st = e.shiftKey ? .01 : .002, mv = {ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st]}[e.key]; if (!mv) return;
    e.preventDefault(); e.stopPropagation(); c.pts[k] = [clamp(c.pts[k][0] + mv[0]), clamp(c.pts[k][1] + mv[1])]; drawCrop(); const ng = $(`[data-k="${k}"]`, svg); ng && ng.focus();
  });
}
// in two-page mode the fold's ends stay on the top and bottom edges as the corners move
function keepFold(c, g, a, b) {
  const A = c.pts[a], B = c.pts[b], G = c.pts[g], t = Math.min(.9, Math.max(.1, (G[0] - A[0]) / ((B[0] - A[0]) || 1e-6)));
  c.pts[g] = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
}
function loupe(k) {
  const c = SCN.crop, lp = $('.scloupe', SCN.el); if (!lp || k[0] === 'e') { if (lp) lp.hidden = true; return; }
  const p = c.pts[k], left = p[0] > .5; lp.hidden = false; lp.style.left = left ? '8px' : ''; lp.style.right = left ? '' : '8px';
  const x = $('canvas', lp).getContext('2d'), r = 26 / c.s, sx = p[0] * c.w, sy = p[1] * c.h, z = 240 / (2 * r);
  x.fillStyle = '#000'; x.fillRect(0, 0, 240, 240); x.drawImage(c.im, sx - r, sy - r, 2 * r, 2 * r, 0, 0, 240, 240);
  x.strokeStyle = getComputedStyle(SCN.el).getPropertyValue('--acc') || '#2f5bea'; x.lineWidth = 3; x.beginPath();
  cropPoly(c).forEach((q, i) => x[i ? 'lineTo' : 'moveTo']((q[0] * c.w - sx) * z + 120, (q[1] * c.h - sy) * z + 120)); x.closePath(); x.stroke();
  x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(120, 104); x.lineTo(120, 136); x.moveTo(104, 120); x.lineTo(136, 120); x.stroke();
}
function tweenPts(to) {
  const c = SCN.crop, from = JSON.parse(JSON.stringify(c.pts)), t0 = performance.now(), dur = animOn() ? 260 : 0;
  const step = now => { const t = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - (1 - t) ** 3; Object.keys(to).forEach(k => { if (from[k]) c.pts[k] = [from[k][0] + (to[k][0] - from[k][0]) * e, from[k][1] + (to[k][1] - from[k][1]) * e]; }); drawCrop(); if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
async function snapEdges() {
  const c = SCN.crop, before = JSON.parse(JSON.stringify(c.pts));
  const spread = c.two || !!c.half;
  let f = c.truth ? JSON.parse(JSON.stringify(c.truth)) : await scFindEdges(c.pid, spread);
  if (!f) return toast('Couldn\'t find the page edges in this photo. Drag the corners instead.');
  if (spread && !f.gt) { f.gt = [(f.tl[0] + f.tr[0]) / 2, (f.tl[1] + f.tr[1]) / 2]; f.gb = [(f.bl[0] + f.br[0]) / 2, (f.bl[1] + f.br[1]) / 2]; }
  // one half of an open book: the fold becomes that page's inner edge
  if (c.half === 'L') f = {tl: f.tl, tr: f.gt, br: f.gb, bl: f.bl}; else if (c.half === 'R') f = {tl: f.gt, tr: f.tr, br: f.br, bl: f.gb};
  if (!c.two) { delete f.gt; delete f.gb; }
  tweenPts(f); toast('Edges found. Drag any corner to fine-tune.', 'Undo', () => { if (SCN.crop === c) tweenPts(before); });
}
async function rotatePhoto() {
  const c = SCN.crop, d = SCN.d, im = c.im, o = mkCanvas(im.naturalHeight, im.naturalWidth), x = o.getContext('2d');
  x.translate(o.width, 0); x.rotate(Math.PI / 2); x.drawImage(im, 0, 0);
  const pid = addPhoto(o.toDataURL('image/jpeg', .9)), rot = ([X, Y]) => [1 - Y, X];
  const sortQ = ps => { const s = (f) => ps.reduce((a, b) => f(b) < f(a) ? b : a); return {tl: s(p => p[0] + p[1]), br: s(p => -(p[0] + p[1])), tr: s(p => p[1] - p[0]), bl: s(p => p[0] - p[1])}; };
  const P4 = ['tl', 'tr', 'br', 'bl'].map(k => rot(c.pts[k])); c.pts = sortQ(P4);
  if (c.two) { c.pts.gt = [(c.pts.tl[0] + c.pts.tr[0]) / 2, (c.pts.tl[1] + c.pts.tr[1]) / 2]; c.pts.gb = [(c.pts.bl[0] + c.pts.br[0]) / 2, (c.pts.bl[1] + c.pts.br[1]) / 2]; }
  if (c.truth) { const t = sortQ(['tl', 'tr', 'br', 'bl'].map(k => rot(c.truth[k]))); if (c.truth.gt) { t.gt = rot(c.truth.gt); t.gb = rot(c.truth.gb); const [g1, g2] = [t.gt, t.gb].sort((a, b) => a[1] - b[1]); t.gt = g1; t.gb = g2; } c.truth = t; }
  c.pid = pid; c.im = null; c.half = null; if (c.truth && c.truth.gt && !c.two) c.truth = null; if (c.truth) (d.truths = d.truths || {})[pid] = c.truth; cropView();
}
// Turn the crop into page(s): one page, or two pages split at the fold.
async function commitCrop(c, set = true) {
  const d = SCN.d, p = c.pts, mk = (q, half) => ({id: uid(), pid: c.pid, q, half: half || null, set, filt: d.filt, rot: 0, out: null});
  const made = c.two ? [mk([p.tl, p.gt, p.gb, p.bl], 'L'), mk([p.gt, p.tr, p.br, p.gb], 'R')] : [mk([p.tl, p.tr, p.br, p.bl], c.half)];
  if (c.edit != null) { const pg = d.pages[c.edit]; pg.q = made[0].q; pg.pid = c.pid; pg.set = true; await scProcess(pg); }
  else if (c.queue) { const pg = d.pages[c.queue[c.qi]]; pg.q = made[0].q; pg.pid = c.pid; pg.set = true; await scProcess(pg); }
  else {
    const at = SCN.rep != null ? SCN.rep : SCN.ins != null ? SCN.ins : d.pages.length;
    d.pages.splice(at, SCN.rep != null ? 1 : 0, ...made); if (SCN.ins != null) SCN.ins += made.length;
    made.forEach(pg => scProcess(pg).then(() => { if (SCN.view === 'cam') { const st = $('.scstack', SCN.el); if (st && !$('img', st)) camView(); } }));
  }
  scanSave(); return made;
}
async function cropOk2() {
  const c = SCN.crop; if (!cropOk(c)) return;
  await commitCrop(c, true);
  if (c.edit != null) { SCN.cur = c.edit; SCN.crop = null; return editView(); }
  if (c.queue) { c.qi++; if (c.qi < c.queue.length) return startQueue(c.queue, c.qi); SCN.crop = null; toast('All edges checked'); return pagesView(); }
  SCN.crop = null;
  if (SCN.rep != null) { SCN.cur = SCN.rep; SCN.rep = null; toast('Page replaced'); return editView(); }
  camView();
}
function startQueue(list, qi = 0) {
  const d = SCN.d, pg = d.pages[list[qi]], [tl, tr, br, bl] = pg.q;
  SCN.crop = {pid: pg.pid, two: false, half: pg.half, pts: {tl, tr, br, bl}, truth: (d.truths || {})[pg.pid] || null, queue: list, qi};
  cropView();
}

/* ---- 3. pages: order, fix, add more ---- */
function pagesView() {
  stopCam(); SCN.view = 'pages'; const d = SCN.d, n = d.pages.length, unset = d.pages.map((p, i) => p.set ? -1 : i).filter(i => i >= 0), tb = d.target && byId(d.target);
  SCN.ins = null; SCN.rep = null;
  SCN.el.className = 'scan light';
  SCN.el.innerHTML = `<div class="scbar"><button class="ib" data-sc="close" aria-label="Close and keep the scan">${ico('x')}</button>
      <div class="scname"><input id="scnm" value="${esc(d.name)}" placeholder="${esc(scName(d))}" aria-label="Name of this scan"><small id="scsaved">Saved on this device</small></div>
      <button class="ib" data-sc="pmore" aria-label="More">${ico('more')}</button></div>
    <div class="scpages">
      ${tb ? `<div class="sctarget"><span class="sccv">${cover(tb)}</span><span class="grow"><b>Adding to “${esc(tb.t)}”</b><small>${esc(tb.a)} · you pick where the pages go when you save</small></span></div>` : ''}
      ${unset.length ? `<div class="scneed">${ico('corners', 20)}<span class="grow"><b>${unset.length} page${unset.length > 1 ? 's' : ''} still need${unset.length > 1 ? '' : 's'} edges</b><small>Batch photos start with the corners near the photo's edges.</small></span><button class="btn sm pri" data-sc="checkall">Check edges</button></div>` : ''}
      <div class="scgrid" id="scgrid">${d.pages.map((p, i) => `<div class="sct" data-sci="${i}"><button class="th" data-sc="open" data-sci="${i}" aria-label="Page ${i + 1}${p.set ? '' : ', edges not checked'}">${p.out ? `<img src="${p.out}" data-scpg="${p.id}" alt="">` : `<img data-scpg="${p.id}" alt=""><span class="spin"></span>`}${p.set ? '' : '<span class="need">Check edges</span>'}</button>
          <div class="lb"><span class="dragh" data-scdrag="${i}" title="Drag to move" aria-hidden="true">${ico('drag', 16)}</span><b>${i + 1}</b><button class="ib" data-sc="pmenu" data-sci="${i}" aria-label="Page ${i + 1} options">${ico('more', 18)}</button></div></div>`).join('')}
        <button class="scadd" data-sc="addmore">${ico('cam', 26)}<b>Add pages</b><small>Scan or import more</small></button></div>
      <p class="xs muted" style="margin-top:14px">Drag a page by ${ico('drag', 13)} to move it. Tap a page to fix its edges, turn it or change how it's cleaned up. Everything is saved on this device as you go, so you can stop and finish later.</p>
    </div>
    <div class="scfoot"><span class="grow muted sm">${n} page${n === 1 ? '' : 's'}</span><button class="btn ghost" data-sc="later">Finish later</button><button class="btn pri" data-sc="finish" ${n ? '' : 'disabled'}>${ico('book', 18)}${tb ? `Add ${n} page${n === 1 ? '' : 's'}` : 'Save as a book'}</button></div>`;
  d.pages.forEach(p => { if (!p.out) scProcess(p).then(() => { const t = $(`[data-scpg="${p.id}"]`, SCN.el); t && t.nextElementSibling && t.nextElementSibling.classList.contains('spin') && t.nextElementSibling.remove(); }); });
  bindReorder();
}
function bindReorder() {
  const grid = $('#scgrid', SCN.el); let from = null, to = null, ghost = null;
  grid.addEventListener('pointerdown', e => {
    const h = e.target.closest('[data-scdrag]'); if (!h) return; e.preventDefault(); from = +h.dataset.scdrag; to = from; grid.setPointerCapture(e.pointerId);
    const t = h.closest('.sct'); t.classList.add('dragging'); ghost = t.querySelector('.th').cloneNode(true); ghost.className = 'scghost'; SCN.el.appendChild(ghost); mv(e);
  });
  const mv = e => {
    if (from == null) return; const r = SCN.el.getBoundingClientRect(); ghost.style.left = e.clientX - r.left - 40 + 'px'; ghost.style.top = e.clientY - r.top - 54 + 'px';
    ghost.hidden = true; const el = document.elementFromPoint(e.clientX, e.clientY); ghost.hidden = false; const t = el && el.closest('.sct');
    $$('.sct', grid).forEach(x => x.classList.remove('before', 'after'));
    if (t) { const i = +t.dataset.sci, rr = t.getBoundingClientRect(), after = e.clientX > rr.left + rr.width / 2; to = after ? i + 1 : i; t.classList.add(after ? 'after' : 'before'); }
  };
  grid.addEventListener('pointermove', mv);
  const up = () => { if (from == null) return; ghost.remove(); const d = SCN.d; let t2 = to > from ? to - 1 : to; if (t2 !== from) { const [p] = d.pages.splice(from, 1); d.pages.splice(t2, 0, p); scanSave(); toast(`Moved to page ${t2 + 1}`); } from = null; pagesView(); };
  grid.addEventListener('pointerup', up); grid.addEventListener('pointercancel', up);
}
function movePage(i, j) { const d = SCN.d; if (j < 0 || j >= d.pages.length) return; const [p] = d.pages.splice(i, 1); d.pages.splice(j, 0, p); scanSave(); }
function delPage(i, back) {
  const d = SCN.d, [p] = d.pages.splice(i, 1); scanSave(); back();
  toast(`Page ${i + 1} removed`, 'Undo', () => { if (SCN.d !== d) return; d.pages.splice(i, 0, p); scanSave(); SCN.view === 'pages' ? pagesView() : back(); });
}

/* ---- 4. one page: edges, turn, clean up ---- */
async function editView() {
  SCN.view = 'edit'; const d = SCN.d, i = SCN.cur = Math.min(SCN.cur, d.pages.length - 1), p = d.pages[i];
  if (!p) return pagesView();
  SCN.el.className = 'scan dark';
  SCN.el.innerHTML = `<div class="scbar"><button class="ib" data-sc="topages" aria-label="All pages">${ico('chevl')}</button><h2>Page ${i + 1} of ${d.pages.length}</h2><button class="ib" data-sc="del" aria-label="Remove page">${ico('trash')}</button></div>
    <div class="scvf scview"><button class="ib scnav" data-sc="prev" ${i ? '' : 'disabled'} aria-label="Previous page">${ico('chevl')}</button><img id="scimg" data-scpg="${p.id}" ${p.out ? `src="${p.out}"` : ''} alt="Page ${i + 1}"><button class="ib scnav" data-sc="next" ${i < d.pages.length - 1 ? '' : 'disabled'} aria-label="Next page">${ico('chevr')}</button></div>
    ${p.set ? '' : `<p class="schint bad">The edges of this page haven't been checked yet.</p>`}
    <div class="sctools">${tool('edges', 'corners', 'Edges')}${tool('turn', 'rot', 'Turn')}${tool('retakep', 'cam', 'Retake')}${tool('mvl', 'chevl', 'Earlier', i ? '' : 'disabled')}${tool('mvr', 'chevr', 'Later', i < d.pages.length - 1 ? '' : 'disabled')}</div>
    <div class="scfilt" role="radiogroup" aria-label="Clean up">${SCAN_FILTERS.map(([v, l]) => `<button class="scf ${p.filt === v ? 'on' : ''}" data-sc="filt" data-scf="${v}" role="radio" aria-checked="${p.filt === v}"><span class="fi"><img data-scfp="${v}" alt=""></span>${l}</button>`).join('')}</div>
    <div class="scfoot dark"><button class="btn" data-sc="filtall">${ico('filt', 18)}Use this look on every page</button><button class="btn pri" data-sc="topages">${ico('check', 18)}Done</button></div>`;
  if (!p.out) await scProcess(p);
  // little previews of each clean-up look, made from this page
  for (const [v] of SCAN_FILTERS) { if (SCN.view !== 'edit' || SCN.d.pages[SCN.cur] !== p) return; const c = await scRender(p, v, 150), im = $(`[data-scfp="${v}"]`, SCN.el); if (im) im.src = c.toDataURL('image/jpeg', .8); }
}

/* ---- 5. save as a book (or add the pages to one) ---- */
function finishSheet() {
  const d = SCN.d, n = d.pages.length, tb = d.target && byId(d.target), genres = [...new Set(allBooks().map(b => b.genre))];
  const o = {cover: 0, title: d.name || '', author: '', genre: 'Nonfiction', ocr: true, size: 'scan', q: 'std', where: 'end', after: tb ? tb.pages : 1, copy: false};
  const bytes = d.pages.reduce((s, p) => s + (p.out ? p.out.length * .75 : 180000), 0), mb = f => (bytes * f / 1e6).toFixed(1) + ' MB';
  const body = () => tb ? `
      <div class="sctarget"><span class="sccv">${cover(tb)}</span><span class="grow"><b>${n} new page${n === 1 ? '' : 's'} for “${esc(tb.t)}”</b><small>${esc(tb.a)} · ${tb.fmt} · ${tb.pages} pages now</small></span></div>
      <h3 style="margin-top:16px">Where should they go?</h3>
      <div class="seg wide" data-scseg="where"><button data-v="start" class="${o.where === 'start' ? 'on' : ''}">At the start</button><button data-v="end" class="${o.where === 'end' ? 'on' : ''}">At the end</button><button data-v="after" class="${o.where === 'after' ? 'on' : ''}">After a page</button></div>
      ${o.where === 'after' ? `<label class="row"><span class="grow">After page</span><input type="number" min="1" max="${tb.pages}" value="${o.after}" data-sco="after" style="width:90px"></label>` : ''}
      ${scOcrRow(o)}` : `
      <div class="sccov"><div class="cvbig"><img src="${d.pages[o.cover].out || ''}" alt="Cover"></div><div class="grow">
        <label class="fl"><span>Title</span><input data-sco="title" value="${esc(o.title)}" placeholder="Book title" autofocus></label>
        <label class="fl"><span>Author</span><input data-sco="author" value="${esc(o.author)}" placeholder="Author"></label>
        <label class="fl"><span>Category</span><select data-sco="genre">${genres.map(g => `<option ${g === o.genre ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
      </div></div>
      <div class="row"><span class="grow">Cover<small>Page ${o.cover + 1} of your scan</small></span><button class="btn sm ghost" data-scx="cov-">${ico('chevl', 16)}</button><button class="btn sm ghost" data-scx="cov+">${ico('chevr', 16)}</button></div>
      <div class="row"><span class="grow">Fill in the rest online<small>Scan the barcode on the back cover, or search by title</small></span><button class="btn sm ghost" data-scx="isbn">Scan barcode</button><button class="btn sm ghost" data-scx="look">Search</button></div>
      ${scOcrRow(o)}
      <h3 style="margin-top:16px">Page size</h3>
      <div class="seg wide" data-scseg="size"><button data-v="scan" class="${o.size === 'scan' ? 'on' : ''}">As scanned</button><button data-v="a4" class="${o.size === 'a4' ? 'on' : ''}">A4</button><button data-v="letter" class="${o.size === 'letter' ? 'on' : ''}">Letter</button><button data-v="a5" class="${o.size === 'a5' ? 'on' : ''}">A5</button></div>
      <h3 style="margin-top:16px">Quality</h3>
      <div class="seg wide" data-scseg="q"><button data-v="hi" class="${o.q === 'hi' ? 'on' : ''}">Best · ${mb(1.6)}</button><button data-v="std" class="${o.q === 'std' ? 'on' : ''}">Standard · ${mb(1)}</button><button data-v="lo" class="${o.q === 'lo' ? 'on' : ''}">Smaller · ${mb(.45)}</button></div>
      <label class="row"><span class="grow">Also save a copy of the PDF<small>Pick a folder when it's ready</small></span><input type="checkbox" class="sw" data-sco="copy" ${o.copy ? 'checked' : ''}></label>
      <p class="xs muted">The PDF goes into its own folder in your library folder with an info file, like every book. Nothing leaves this device.</p>`;
  const ov = sheet(tb ? 'Add the pages' : 'Save as a book', '<div id="scfin"></div>', {foot: `<button class="btn ghost" data-scx="pdf">${ico('dl', 18)}Download PDF</button><button class="btn pri" data-scx="go">${tb ? `Add ${n} page${n === 1 ? '' : 's'}` : 'Add to library'}</button>`});
  const draw = () => { $('#scfin', ov).innerHTML = body(); };
  draw();
  ov.addEventListener('input', e => { const k = e.target.dataset.sco; if (!k) return; o[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? +e.target.value : e.target.value; });
  ov.addEventListener('change', e => { const k = e.target.dataset.sco; if (k) o[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? +e.target.value : e.target.value; });
  ov.addEventListener('click', e => {
    const sb = e.target.closest('[data-scseg] [data-v]'); if (sb) { e.stopPropagation(); o[sb.parentElement.dataset.scseg] = sb.dataset.v; return draw(); }
    const b = e.target.closest('[data-scx]'); if (!b) return; const x = b.dataset.scx;
    if (x === 'cov-' || x === 'cov+') { o.cover = (o.cover + (x === 'cov+' ? 1 : n - 1)) % n; return draw(); }
    if (x === 'isbn') return toast('Opens the camera to read the barcode, then fills in the details');
    if (x === 'look') { if (!o.title) o.title = 'Field Guide to Small Harbors'; if (!o.author) o.author = 'Annika Lowe'; draw(); return toast('Simulated: found a match on Open Library'); }
    if (x === 'pdf') return downloadPDF(d, o);
    if (x === 'go') { if (!tb && !o.title.trim()) { toast('Give the book a title first'); const t = $('[data-sco="title"]', ov); t && t.focus(); return; } closeOv(ov); makeBook(d, o); }
  });
}
const scOcrRow = o => `<label class="row"><span class="grow">Recognize the text<small>So you can search, listen, highlight and look up words. Runs on this device, nothing is uploaded.</small></span><input type="checkbox" class="sw" data-sco="ocr" ${o.ocr ? 'checked' : ''}></label>`;
const PAGE_PT = {a4: [595, 842], letter: [612, 792], a5: [420, 595]};
// A real PDF: each page is its JPEG, placed on the page size picked.
function buildPDF(pages, size, title) {
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, dict, stream) => { offs[n] = len; push(`${n} 0 obj\n${dict}\n`); if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); } push('endobj\n'); };
  const n = pages.length, total = 4 + n * 3, pe = s => String(s).replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e]/g, '');
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] /Count ${n} >>`);
  obj(3, `<< /Title (${pe(title)}) /Producer (FluidLibrary) /CreationDate (D:${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}) >>`);
  pages.forEach((p, i) => {
    const o = 4 + i * 3, bin = atob(p.out.split(',')[1]), jpg = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) jpg[k] = bin.charCodeAt(k);
    let [pw, ph] = size === 'scan' ? [595, Math.round(595 * p.oh / p.ow)] : PAGE_PT[size]; const s = Math.min(pw / p.ow, ph / p.oh), dw = p.ow * s, dh = p.oh * s, x = (pw - dw) / 2, y = (ph - dh) / 2;
    obj(o, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im${i} ${o + 2} 0 R >> >> /Contents ${o + 1} 0 R >>`);
    const cs = enc.encode(`q ${dw.toFixed(2)} 0 0 ${dh.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im${i} Do Q`); obj(o + 1, `<< /Length ${cs.length} >>`, cs);
    obj(o + 2, `<< /Type /XObject /Subtype /Image /Width ${p.ow} /Height ${p.oh} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
  });
  const xref = len; push(`xref\n0 ${total}\n0000000000 65535 f \n` + offs.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join(''));
  push(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, {type: 'application/pdf'});
}
async function downloadPDF(d, o) {
  await Promise.all(d.pages.filter(p => !p.out).map(scProcess));
  const name = safeName((o && o.title) || scName(d)) || 'Scan', url = URL.createObjectURL(buildPDF(d.pages, (o && o.size) || 'scan', name)), a = document.createElement('a');
  a.href = url; a.download = name + '.pdf'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast(`Saving “${name}.pdf”. In the app this opens Save to…`);
}
async function makeBook(d, o) {
  const n = d.pages.length, tb = d.target && byId(d.target);
  const steps = [['Straightening ' + n + ' page' + (n > 1 ? 's' : ''), 'Using the edges you set'], ['Cleaning up the pages', 'Evening out the light and the shadow of the binding'], ...(o.ocr ? [['Recognizing the text', 'On this device · page 1 of ' + n]] : []), ['Making the PDF', ''], [tb ? 'Updating “' + tb.t + '”' : 'Saving to your library folder', tb ? 'The old file is kept in Backups' : '']];
  const ov = sheet(tb ? 'Adding pages' : 'Making your book', `<div class="impsteps">${steps.map(([a, b]) => `<div class="st"><i></i><span><b>${esc(a)}</b><br><small class="muted">${esc(b)}</small></span></div>`).join('')}</div>`);
  await Promise.all(d.pages.filter(p => !p.out).map(scProcess));
  const blob = buildPDF(d.pages, o.size || 'scan', o.title || (tb && tb.t) || 'Scan'), els = $$('.impsteps .st', ov); let k = 0;
  const ocrIdx = o.ocr ? 2 : -1;
  await new Promise(res => { const tick = () => { if (!ov.isConnected) return res(); if (k > 0) els[k - 1].classList.replace('run', 'done'); if (k < els.length) { els[k].classList.add('run'); if (k === ocrIdx) { let pg = 1; const t = setInterval(() => { const sm = $('small', els[ocrIdx]); if (!ov.isConnected || ++pg > n) return clearInterval(t); sm.textContent = 'On this device · page ' + pg + ' of ' + n; }, 140); } if (k === steps.length - 2) $('small', els[k]).textContent = (blob.size / 1e6).toFixed(1) + ' MB · ' + n + ' pages'; k++; setTimeout(tick, (animOn() ? 520 : 150) + (k - 1 === ocrIdx ? Math.min(1200, n * 140) : 0)); } else res(); }; tick(); });
  closeOv(ov);
  const imgs = d.pages.map(p => ({img: p.out}));
  if (tb) {
    const list = tb.pagesList || textPages().slice(); const at = o.where === 'start' ? 0 : o.where === 'after' ? Math.max(0, Math.min(list.length, o.after)) : list.length;
    list.splice(at, 0, ...imgs); tb.pagesList = list; tb.pages += n; if (o.ocr) { S.ocr[tb.id] = true; store.set('ocr', S.ocr); }
    S.bview[tb.id] = 'orig'; store.set('bview', S.bview);
    scanDrop(d); scanClose(false); go('book-' + tb.id);
    toast(`${n} page${n > 1 ? 's' : ''} added to “${tb.t}”`, 'Open', () => goThen('book-' + tb.id, () => { openReader(tb); R.opage = at; buildReader(); }));
    return;
  }
  const id = 900 + S.imported.length, now = new Date(), title = o.title.trim();
  const b = Object.assign({}, books[0], {id, t: title, a: o.author.trim() || 'Unknown author', c: ['#e9e3d6', '#cfc6b3', '#2b2721'], pages: n, prog: 0, rating: 0, genre: o.genre, series: null, fmt: 'PDF', drm: false,
    pub: '', year: now.getFullYear(), moods: [], sf: 'Literata', blurb: 'Scanned from your print copy on ' + now.toLocaleDateString(undefined, {month: 'long', day: 'numeric', year: 'numeric'}) + '.', audio: false,
    size: (blob.size / 1e6).toFixed(1) + ' MB', words: o.ocr ? n * 270 : 0, added: now, last: null, tags: [o.genre.toLowerCase(), 'new', 'scanned'], path: '', src: 'Scanned with FluidLibrary', isbn: '', lang: 'English', isNew: true,
    scan: true, coverImg: d.pages[o.cover].out, pagesList: imgs});
  b.path = typeof bookPath === 'function' ? bookPath(b) : '~/Books/' + title + '.pdf';
  S.imported.push(b); if (o.ocr) { S.ocr[id] = true; store.set('ocr', S.ocr); } S.bview[id] = 'orig'; store.set('bview', S.bview);
  if (S.demo === 'empty') S.demo = 'normal'; mk();
  if (o.copy) downloadPDF(d, o);
  scanDrop(d); scanClose(false); go('book-' + id);
  toast(`“${b.t}” is in your library`, 'Read', () => goThen('book-' + id, () => openReader(b)));
}

/* ---- events ---- */
function scInput(e) { if (e.target.id === 'scnm') { SCN.d.name = e.target.value.trim(); scanSave(); } }
function scChange(e) { if (e.target.matches('[data-scfiles]')) { scImportFiles(e.target.files); e.target.value = ''; } }
function scBack() {
  const v = SCN.view;
  if (v === 'crop') return $('[data-sc="cropback"]', SCN.el).click();
  if (v === 'edit') return pagesView();
  if (v === 'cam' && (SCN.rep != null || SCN.ins != null)) { const r = SCN.rep; SCN.rep = SCN.ins = null; return r != null ? (SCN.cur = r, editView()) : pagesView(); }
  scanClose();
}
function scClick(e) {
  const b = e.target.closest('[data-sc]'); if (!b || b.disabled) return; e.stopPropagation(); if (menuEl) closeMenu();
  const a = b.dataset.sc, d = SCN.d, i = b.dataset.sci != null ? +b.dataset.sci : null;
  const A = {
    close: scBack, later: () => scanClose(), realcam: realCam, shoot, pages: pagesView, topages: pagesView,
    flash: () => { SCN.flash = {auto: 'on', on: 'off', off: 'auto'}[SCN.flash]; camView(); toast('Flash ' + SCN.flash); },
    batch: () => { SCN.batch = !SCN.batch; camView(); toast(SCN.batch ? 'Batch: keep shooting, check the edges at the end' : 'Set the edges after each photo'); },
    mode1: () => { SCN.two = false; camView(); }, mode2: () => { SCN.two = true; camView(); },
    cmode1: () => { const c = SCN.crop; if (!c.two) return; c.two = false; delete c.pts.gt; delete c.pts.gb; cropView(); },
    cmode2: () => { const c = SCN.crop; if (c.two) return; c.two = true; c.pts.gt = [(c.pts.tl[0] + c.pts.tr[0]) / 2, (c.pts.tl[1] + c.pts.tr[1]) / 2]; c.pts.gb = [(c.pts.bl[0] + c.pts.br[0]) / 2, (c.pts.bl[1] + c.pts.br[1]) / 2]; cropView(); },
    cropback: () => { const c = SCN.crop; SCN.crop = null; if (c.edit != null) { SCN.cur = c.edit; return editView(); } if (c.queue) return pagesView(); camView(); },
    retake: () => { SCN.crop = null; camView(); }, cropok: cropOk2, snap: snapEdges,
    whole: () => { const c = SCN.crop; tweenPts(c.two ? {tl: [0, 0], tr: [1, 0], br: [1, 1], bl: [0, 1], gt: [.5, 0], gb: [.5, 1]} : {tl: [0, 0], tr: [1, 0], br: [1, 1], bl: [0, 1]}); },
    reset: () => tweenPts(defPts(SCN.crop.two)), rotate: rotatePhoto,
    qskip: () => { const c = SCN.crop; c.qi++; if (c.qi < c.queue.length) return startQueue(c.queue, c.qi); SCN.crop = null; pagesView(); },
    checkall: () => startQueue(d.pages.map((p, k) => p.set ? -1 : k).filter(k => k >= 0)),
    addmore: () => { SCN.ins = null; camView(); },
    open: () => { SCN.cur = i; editView(); },
    pmenu: () => menu(b, mItems([['edit', 'Edit page', 'edit'], ['edges', 'Set edges', 'corners'], ['l', 'Move earlier', 'chevl'], ['r', 'Move later', 'chevr'], ['ins', 'Add pages after this one', 'plus'], ['retake', 'Retake', 'cam'], '-', ['del', 'Remove', 'trash']]), v => {
      if (v === 'edit') { SCN.cur = i; editView(); } if (v === 'edges') { SCN.cur = i; editEdges(i); } if (v === 'l') { movePage(i, i - 1); pagesView(); } if (v === 'r') { movePage(i, i + 1); pagesView(); }
      if (v === 'ins') { SCN.ins = i + 1; camView(); } if (v === 'retake') { SCN.rep = i; camView(); } if (v === 'del') delPage(i, pagesView); }),
    pmore: () => menu(b, mItems([['check', 'Check every page\'s edges', 'corners'], ['look', 'Same look on every page', 'filt'], ['pdf', 'Download as PDF', 'dl'], '-', ['del', 'Delete this scan', 'trash']]), v => {
      if (v === 'check') startQueue(d.pages.map((_, k) => k)); if (v === 'look') lookAll(d.pages[0] ? d.pages[0].filt : 'clean'); if (v === 'pdf') downloadPDF(d);
      if (v === 'del') { const dd = SCN.d; scanDrop(dd); scanClose(false); toast('Scan deleted', 'Undo', () => { S.scans.push(dd); try { scanDB.put(dd); } catch {} }); } }),
    finish: finishSheet,
    prev: () => { SCN.cur--; editView(); }, next: () => { SCN.cur++; editView(); },
    edges: () => editEdges(SCN.cur),
    turn: async () => { const p = d.pages[SCN.cur]; p.rot = ((p.rot || 0) + 90) % 360; await scProcess(p); scanSave(); editView(); },
    retakep: () => { SCN.rep = SCN.cur; camView(); },
    mvl: () => { movePage(SCN.cur, SCN.cur - 1); SCN.cur--; editView(); }, mvr: () => { movePage(SCN.cur, SCN.cur + 1); SCN.cur++; editView(); },
    del: () => delPage(SCN.cur, editView),
    filt: async () => { const p = d.pages[SCN.cur]; p.filt = d.filt = b.dataset.scf; $$('.scf', SCN.el).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); await scProcess(p); scanSave(); },
    filtall: () => lookAll(d.pages[SCN.cur].filt),
  };
  A[a] && A[a]();
}
function editEdges(i) { const p = SCN.d.pages[i], [tl, tr, br, bl] = p.q; SCN.crop = {pid: p.pid, two: false, half: p.half, pts: {tl, tr, br, bl}, truth: (SCN.d.truths || {})[p.pid] || null, edit: i}; cropView(); }
async function lookAll(f) {
  const d = SCN.d; d.filt = f; d.pages.forEach(p => { p.filt = f; }); scanSave();
  toast(`“${SCAN_FILTERS.find(x => x[0] === f)[1]}” on all ${d.pages.length} pages`);
  for (const p of d.pages) await scProcess(p); scanSave();
}
document.addEventListener('keydown', e => {
  if (!SCN.el || $('#layer > .ov') || menuEl) return;
  const typing = e.target.matches && e.target.matches('input, textarea, select');
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return scBack(); }
  if (typing) return;
  if (SCN.view === 'cam' && e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); return shoot(); }
  if (SCN.view === 'crop' && e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); return cropOk2(); }
  if (SCN.view === 'edit' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const n = SCN.cur + (e.key === 'ArrowRight' ? 1 : -1); if (n >= 0 && n < SCN.d.pages.length) { SCN.cur = n; editView(); } e.stopImmediatePropagation(); }
}, true);

/* ---- where scanning starts: Add books, Settings, search, and a PDF's ⋯ menu ---- */
function scanCard() {
  const ds = S.scans.filter(d => d.pages.length).sort((a, b) => b.at - a.at);
  return `<div class="scancard"><span class="scicon">${ico('cam', 24)}</span><span class="grow"><b>Scan a print book</b><small>Photograph the pages. They're straightened, cleaned up and saved as a PDF.</small></span><button class="btn sm pri" data-act="scan">Scan pages</button></div>
    ${ds.length ? `<h3 style="margin:14px 0 4px">Scans in progress</h3>${ds.map(d => `<div class="row"><span class="scdthumb">${d.pages[0].out ? `<img src="${d.pages[0].out}" alt="">` : ''}</span><span class="grow">${esc(scName(d))}<small>${d.pages.length} page${d.pages.length > 1 ? 's' : ''} · ${ago(d.at)}</small></span><button class="btn sm" data-act="scanresume" data-sid="${d.id}">Continue</button><button class="ib" data-act="scandel" data-sid="${d.id}" aria-label="Delete this scan">${ico('trash', 18)}</button></div>`).join('')}` : ''}`;
}
function scanDel(id) {
  const d = S.scans.find(x => x.id === id); if (!d) return; scanDrop(d); closeOv(); importSheet();
  toast('Scan deleted', 'Undo', () => { S.scans.push(d); try { scanDB.put(d); } catch {} });
}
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
/* ---------- round 14: reading reminders ---------- */
// You can have several reminders. Each one has a When (set times, random times inside a window, or
// around when you usually read), the days, and a What to read:
//  - auto: whatever fits. The book you're partway through; if you just finished one, the next in its
//    series or something unread that matches; if you haven't opened anything for a week, a short one.
//  - current: always the book you read last.   - book: one certain book, until you finish it.
//  - new: something you haven't started, from any category or one you pick.
// One switch turns every reminder off (Settings › Goals & reminders, Home and Goals & stats).
// Rules shared by all reminders: pause, quiet hours, skip once today's goal is met, streak nudge, tone.
// The random time is picked per day on the device and never shown, so it stays a surprise.
const RX_MODES = {fixed: 'Set times', random: 'Random', smart: 'Usual time'};
const DAYN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const RX_USUAL = '21:40'; // made up: when this reader usually opens a book
const rxNew = (o = {}) => Object.assign({id: 'r' + Date.now().toString(36), on: true, mode: 'fixed', times: ['21:00'], from: '09:00', to: '21:00', count: 1, days: [0, 1, 2, 3, 4, 5, 6], what: 'auto', book: null, cat: ''}, o);
// Older saved reminders were a single one: keep it as the first in the list.
if (!S.rem.items) {
  const o = S.rem;
  S.rem = {on: o.on, streak: o.streak, style: o.style, quietFrom: o.quietFrom, quietTo: o.quietTo, skip: true, pause: null, items: [
    rxNew({id: 'r1', mode: o.mode, times: o.times, from: o.from, to: o.to, count: o.count, days: o.days}),
    rxNew({id: 'r2', mode: 'random', from: '10:00', to: '18:00', days: [0, 6], what: 'new'}),
    rxNew({id: 'r3', on: false, times: ['07:45'], days: [1, 2, 3, 4, 5], what: 'book', book: 8})]};
}

/* ---- times (pure, so the app can reuse them) ---- */
const rxMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return h * 60 + (m || 0); };
const rxTime = t => new Date(2026, 0, 1, 0, rxMin(t)).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
const rxQuiet = (t, r = S.rem) => { const a = rxMin(r.quietFrom), b = rxMin(r.quietTo), m = rxMin(t); return a === b ? false : a < b ? m >= a && m < b : m >= a || m < b; };
const rxWinBad = i => rxMin(i.to) <= rxMin(i.from);
function rxDays(d) {
  const k = [...d].sort().join('');
  return k === '0123456' ? 'Every day' : k === '12345' ? 'Weekdays' : k === '06' ? 'Weekends' : k === '' ? 'No days' : [1, 2, 3, 4, 5, 6, 0].filter(x => d.includes(x)).map(x => DAYN[x].slice(0, 3)).join(', ');
}
const rxWhen = i => i.mode === 'fixed' ? [...i.times].sort().map(rxTime).join(', ') : i.mode === 'random' ? `${i.count === 1 ? 'Once' : i.count === 2 ? 'Twice' : i.count + ' times'} at random, ${rxTime(i.from)} to ${rxTime(i.to)}` : `Around ${rxTime(RX_USUAL)}, when you usually read`;
// The next day and time a reminder goes off, or null. Random ones only say the window.
function rxNext(i, now = new Date()) {
  if (!i.on || !i.days.length) return null;
  const nowM = now.getHours() * 60 + now.getMinutes();
  for (let n = 0; n < 15; n++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n);
    if (!i.days.includes(d.getDay()) || (S.rem.pause && d < new Date(S.rem.pause))) continue;
    if (i.mode === 'random') { if (!rxWinBad(i) && (n || nowM < rxMin(i.to))) return {d, m: n ? rxMin(i.from) : Math.max(nowM, rxMin(i.from)), rnd: true}; continue; }
    const t = (i.mode === 'smart' ? [RX_USUAL] : i.times).filter(x => x && !rxQuiet(x)).map(rxMin).sort((a, b) => a - b).find(m => n || m > nowM);
    if (t != null) return {d, m: t, rnd: false};
  }
  return null;
}
const rxDayName = d => { const n = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 7 ? DAYN[d.getDay()] : d.toLocaleDateString([], {month: 'short', day: 'numeric'}); };

/* ---- what to read ---- */
const rxUnread = cat => allBooks().filter(b => !b.prog && (!cat || b.genre === cat) && !(b.series && b.series[1] > 1 && allBooks().some(x => x.series && x.series[0] === b.series[0] && x.series[1] < b.series[1] && x.prog < 1)));
function rxBook(i, skip = 0) {
  if (i.what === 'book' && i.book) { const b = byId(i.book); if (b && b.prog < 1) return b; }
  if (i.what === 'new') { const l = rxUnread(i.cat); return l.length ? l[skip % l.length] : null; }
  return reading()[0] || rxUnread('')[0] || null;
}
const rxWhat = i => { const b = i.what === 'book' && byId(i.book); return i.what === 'auto' ? 'Whatever fits' : i.what === 'current' ? 'The book you\'re reading' : i.what === 'new' ? `A new book${i.cat ? ' · ' + i.cat : ''}` : b ? b.t : 'Pick a book'; };
function rxText(i, b, style = S.rem.style) {
  if (!b) return i.what === 'new' ? 'Nothing unread here. Time to add a book?' : 'Time to read. Pick anything you like.';
  const left = Math.max(1, Math.round((1 - b.prog) * 100));
  if (!b.prog) return {gentle: `Fancy something new? ${b.t} by ${b.a} is waiting on your shelf.`, coach: `Start ${b.t} today. ${S.goal.amount} ${S.goal.type === 'minutes' || S.goal.type === 'books' ? 'minutes' : S.goal.type} and your goal is done.`, book: `${b.t} · ${b.a} · not started`}[style];
  return {gentle: `A few pages of ${b.t}? You're ${Math.round(b.prog * 100)}% in and close to the end of the chapter.`, coach: `12 minutes left on today's goal. Pick up ${b.t} and keep your 12-day streak going.`, book: `${b.t} · ${left}% left`}[style];
}
const rxCard = (i, b) => `<div class="notif rxn">${b ? cover(b, 'xs') : `<span class="ic">${ico('bell', 18)}</span>`}<div class="grow"><b class="sm">FluidLibrary · now</b><div class="sm">${esc(rxText(i, b))}</div><small class="rxacts"><span>${b && b.prog ? 'Read now' : 'Start reading'}</span>${i.what === 'new' && b ? '<span>Another one</span>' : ''}<span>In an hour</span><span>Not today</span></small></div></div>`;

/* ---- summaries on Home, Goals & stats and Settings ---- */
nextReminder = function () {
  if (!S.rem.on) return 'Reminders are off';
  if (S.rem.pause && new Date(S.rem.pause) > new Date()) return `Reminders are paused until ${rxDayName(new Date(S.rem.pause)).replace('Tomorrow', 'tomorrow')}`;
  const l = S.rem.items.map(i => [i, rxNext(i)]).filter(x => x[1]).sort((a, b) => a[1].d - b[1].d || a[1].m - b[1].m);
  if (!l.length) return S.rem.items.length ? 'No reminders coming up' : 'No reminders yet';
  const [, n] = l[0], day = rxDayName(n.d);
  return n.rnd ? `${day}, at a random time` : `${day} at ${rxTime(Math.floor(n.m / 60) + ':' + n.m % 60)}`;
};
const rxSw = (f, on, label, sub = '', id = '') => `<label class="row"><span class="grow">${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" class="sw" data-rxf="${f}" ${id ? `data-id="${id}"` : ''} ${on ? 'checked' : ''}></label>`;
const rxRow = i => { const b = i.what === 'book' ? byId(i.book) : null, bad = i.mode === 'fixed' && i.times.every(t => rxQuiet(t));
  return `<div class="row rxrow ${i.on ? '' : 'off'}"><button class="rxmain" data-rx="edit" data-id="${i.id}" aria-label="Edit reminder: ${esc(rxWhen(i))}">${b ? cover(b, 'xs') : `<span class="rxic">${ico({auto: 'spark', current: 'book', new: 'plus', book: 'book'}[i.what], 18)}</span>`}<span class="grow"><b>${esc(rxWhen(i))}</b><small>${esc(rxDays(i.days))} · ${esc(rxWhat(i))}</small>${bad ? '<small class="errc">Inside quiet hours, so it won\'t go off</small>' : ''}</span></button><input type="checkbox" class="sw" data-rxf="item" data-id="${i.id}" ${i.on ? 'checked' : ''} aria-label="This reminder on or off"></div>`; };
function rxBody() {
  const r = S.rem, paused = r.pause && new Date(r.pause) > new Date();
  const top = group('', rxSw('on', r.on, '<b>Reading reminders</b>', r.on ? `Next: ${esc(nextReminder())}` : 'All reminders are off. Nothing will be sent.'));
  if (!r.on) return top;
  return top + group('Your reminders', (r.items.map(rxRow).join('') || '<p class="muted sm">No reminders yet. Add one to get a nudge to read.</p>') + `<div class="rxadd"><button class="btn sm" data-rx="add">${ico('plus', 16)}Add a reminder</button><button class="btn sm ghost" data-rx="${paused ? 'resume' : 'pause'}">${ico(paused ? 'play' : 'pause', 16)}${paused ? 'Resume now' : 'Pause'}</button></div>`) +
    group('For every reminder', rxSw('skip', r.skip, 'Skip once I hit today\'s goal') + rxSw('streak', r.streak, 'Streak at risk', 'One extra nudge at 8 PM if you haven\'t read that day') +
      `<div class="row"><span class="grow">Quiet hours<small>No reminders between these times</small></span><span class="rxq"><input type="time" value="${r.quietFrom}" data-rxf="quietFrom" aria-label="Quiet from"><span>to</span><input type="time" value="${r.quietTo}" data-rxf="quietTo" aria-label="Quiet until"></span></div>` +
      `<div class="row"><span class="grow">Tone</span>${seg('rxstyle', [['gentle', 'Gentle'], ['coach', 'Motivating'], ['book', 'Just the book']], r.style)}</div>`) +
    '<p class="muted sm">On Android, reminders come even when the app is closed. On a computer or in a browser, they show while FluidLibrary is open. Each device has its own reminders.</p>';
}
SETS.notifications = (old => () => { const h = old(), a = h.indexOf('<div class="group"><h3>Reminders</h3>'), z = h.indexOf('<div class="group"><h3>Other notifications</h3>');
  return h.slice(0, a) + `<div class="rxset">${rxBody()}</div>` + h.slice(z).replace(/<label class="row"><span class="grow">Streak at risk.*?<\/label>/, ''); })(SETS.notifications);
remSheet = function () {
  const ov = sheet('Reading reminders', `<div class="rxset">${rxBody()}</div>`, {onClose: () => render(true)});
  ov.classList.add('rxov'); return ov;
};
const rxRedraw = () => { $$('.rxset').forEach(e => { e.innerHTML = rxBody(); }); };
const rxSaved = () => { save('rem'); rxRedraw(); };

/* ---- add or change one reminder ---- */
function rxEdit(item, isNew) {
  const e = clone(item); let q = '', shown = 0;
  const cats = [...new Set(allBooks().filter(b => !b.prog).map(b => b.genre))].sort();
  const what = (v, ic, l, sub) => `<label class="rxopt ${e.what === v ? 'on' : ''}"><input type="radio" name="rxwhat" value="${v}" data-rxe="what" ${e.what === v ? 'checked' : ''}>${ico(ic, 20)}<span class="grow"><b>${l}</b><small>${sub}</small></span></label>`;
  const found = () => { const l = allBooks().filter(b => b.prog < 1 && (b.t + ' ' + b.a).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.prog - a.prog).slice(0, 5);
    return l.map(b => `<button class="rxbk" data-rx="pick" data-id="${b.id}">${cover(b, 'xs')}<span class="grow"><b>${esc(b.t)}</b><small>${esc(b.a)}${b.prog ? ' · ' + Math.round(b.prog * 100) + '%' : ' · not started'}</small></span></button>`).join('') || '<p class="muted sm">No unfinished book matches that.</p>'; };
  const problem = () => !e.days.length ? 'Pick at least one day.' : e.mode === 'fixed' && !e.times.filter(Boolean).length ? 'Add a time.' : e.mode === 'random' && rxWinBad(e) ? 'The window has to end later than it starts.' : e.what === 'book' && !e.book ? 'Pick a book.' : '';
  const quiet = () => e.mode === 'fixed' && e.times.some(t => t && rxQuiet(t)) ? `Quiet hours are ${rxTime(S.rem.quietFrom)} to ${rxTime(S.rem.quietTo)}, so a time inside them won't go off.` : '';
  const body = () => { const bk = e.what === 'book' && e.book && byId(e.book);
    return `<h3>When</h3>${seg('rxmode', [['fixed', 'Set times'], ['random', 'Random'], ['smart', 'When I usually read']], e.mode, true)}
    ${e.mode === 'fixed' ? `<div class="rxtimes">${e.times.map((t, n) => `<span><input type="time" value="${t}" data-rxe="time" data-n="${n}" aria-label="Time ${n + 1}">${e.times.length > 1 ? `<button class="ib" data-rx="deltime" data-n="${n}" aria-label="Remove ${rxTime(t)}">${ico('x', 16)}</button>` : ''}</span>`).join('')}<button class="btn sm ghost" data-rx="addtime">${ico('plus', 16)}Add a time</button></div>` : ''}
    ${e.mode === 'random' ? `<div class="rxwin"><label class="fld"><span>Between</span><input type="time" value="${e.from}" data-rxe="from"></label><label class="fld"><span>and</span><input type="time" value="${e.to}" data-rxe="to"></label></div><div class="row"><span class="grow">Times a day</span>${seg('rxcount', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], e.count)}</div><p class="muted sm">A different time every day, kept as a surprise.</p>` : ''}
    ${e.mode === 'smart' ? `<p class="muted sm" style="margin-top:10px">Right now that's around ${rxTime(RX_USUAL)}. It's worked out on your device from your reading history and moves when your habits do.</p>` : ''}
    <div class="goal-days" style="margin-top:14px">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button data-rx="day" data-n="${d}" class="${e.days.includes(d) ? 'on' : ''}" aria-pressed="${e.days.includes(d)}" aria-label="${DAYN[d]}">${DAYS[d]}</button>`).join('')}</div>
    <p class="errc sm" data-rxmsg>${esc(quiet())}</p>
    <h3>What to read</h3><div class="rxopts" role="radiogroup" aria-label="What to read">
      ${what('auto', 'spark', 'Whatever fits', 'Your current book, the next in a series you finished, or something new')}
      ${what('current', 'book', 'The book I\'m reading', 'Always the one you opened last')}
      ${what('book', 'bm', 'A certain book', 'Until you finish it, then it switches to Whatever fits')}
      ${e.what === 'book' ? `<div class="rxsub">${bk ? `<div class="rxbk sel">${cover(bk, 'xs')}<span class="grow"><b>${esc(bk.t)}</b><small>${esc(bk.a)}</small></span><button class="btn sm" data-rx="unpick">Change</button></div>` : `<input type="search" placeholder="Search your library" value="${esc(q)}" data-rxe="q" aria-label="Search your library"><div data-rxfound>${found()}</div>`}</div>` : ''}
      ${what('new', 'plus', 'A new book', 'Something you haven\'t started yet')}
      ${e.what === 'new' ? `<div class="rxsub"><label class="fld"><span>From</span><select data-rxe="cat"><option value="">Any category</option>${cats.map(c => `<option ${e.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label></div>` : ''}
    </div>
    <h3>Preview</h3><div data-rxprev>${rxCard(e, rxBook(e, shown))}</div>
    ${isNew ? '' : `<button class="btn sm ghost danger" data-rx="del" style="margin-top:12px">${ico('trash', 16)}Delete this reminder</button>`}`; };
  const ov = sheet(isNew ? 'New reminder' : 'Edit reminder', `<div data-rxbox>${body()}</div>`, {foot: `<button class="btn ghost" data-rx="test">Send a test</button><button class="btn pri" data-rx="save">Save</button>`});
  ov.classList.add('rxov');
  const box = $('[data-rxbox]', ov), draw = () => { const f = document.activeElement, v = f && box.contains(f) && f.dataset.rxe === 'what' ? f.value : '', st = ov.querySelector('.body').scrollTop; box.innerHTML = body(); ov.querySelector('.body').scrollTop = st; if (v) { const n = box.querySelector(`input[value="${v}"]`); n && n.focus({preventScroll: true}); } };
  const msg = (m = '') => { $('[data-rxmsg]', ov).textContent = m || quiet(); };
  ov._rx = {
    seg: (k, v) => { if (k === 'rxmode') e.mode = v; if (k === 'rxcount') e.count = +v; draw(); },
    input: t => { const f = t.dataset.rxe; if (f === 'q') { q = t.value; $('[data-rxfound]', ov).innerHTML = found(); return; }
      if (f === 'time') { e.times[+t.dataset.n] = t.value; return msg(); }
      if (f === 'from' || f === 'to') { e[f] = t.value; return msg(); }
      if (f === 'cat') { e.cat = t.value; $('[data-rxprev]', ov).innerHTML = rxCard(e, rxBook(e)); return; }
      if (f === 'what') { e.what = t.value; draw(); } },
    addtime: () => { e.times.push('12:30'); draw(); }, deltime: d => { e.times.splice(+d.n, 1); draw(); },
    day: d => { const n = +d.n; e.days = e.days.includes(n) ? e.days.filter(x => x !== n) : [...e.days, n]; draw(); },
    pick: d => { e.book = +d.id || d.id; draw(); }, unpick: () => { e.book = null; q = ''; draw(); $('[data-rxe="q"]', ov).focus(); },
    test: () => rxPush(e, 0),
    del: () => { const l = S.rem.items, at = l.findIndex(x => x.id === e.id), gone = l.splice(at, 1)[0]; closeOv(ov); rxSaved(); toast('Reminder deleted', 'Undo', () => { S.rem.items.splice(at, 0, gone); rxSaved(); }); },
    save: () => { const p = problem(); if (p) { msg(p); const sb = ov.querySelector('.body'), m = $('[data-rxmsg]', ov); sb.scrollTop += m.getBoundingClientRect().top - sb.getBoundingClientRect().top - sb.clientHeight / 2; return; }
      e.times = [...new Set(e.times.filter(Boolean))].sort(); if (!e.times.length) e.times = ['21:00']; e.on = true;
      const at = S.rem.items.findIndex(x => x.id === e.id); if (at < 0) S.rem.items.push(e); else S.rem.items[at] = e;
      const was = S.rem.on; S.rem.on = true; closeOv(ov); rxSaved(); if (!$('.rxov')) render(true);
      toast(was ? 'Reminder saved' : 'Reminder saved, and reminders are on again'); },
  };
  return ov;
}

/* ---- the notification itself (a stand-in for the system's) ---- */
function rxPush(i, n) {
  $$('.rxpush').forEach(x => x.remove());
  const b = rxBook(i, n), el = document.createElement('div'); el.className = 'rxpush'; el.setAttribute('role', 'alert');
  el.innerHTML = `<button class="rxpm" data-p="read">${b ? cover(b, 'xs') : ''}<span class="grow"><b>FluidLibrary</b><small>now</small><span>${esc(rxText(i, b))}</span></span></button><div class="rxpa">${b ? `<button data-p="read">${b.prog ? 'Read now' : 'Start reading'}</button>` : ''}${i.what === 'new' && b ? '<button data-p="next">Another one</button>' : ''}<button data-p="later">In an hour</button><button data-p="skip">Not today</button></div>`;
  app().appendChild(el);
  const h = setTimeout(() => el.remove(), 12000);
  el.onclick = ev => { const t = ev.target.closest('[data-p]'); if (!t) return; ev.stopPropagation(); clearTimeout(h); el.remove(); const p = t.dataset.p;
    if (p === 'next') return rxPush(i, n + 1);
    if (p === 'later') return toast('Reminding you again in an hour');
    if (p === 'skip') return toast('No more reminders today');
    while ($('#layer > .ov')) closeOv(); if (b) openRead(b.id); };
}

/* ---- events ---- */
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-rx], .seg button'); if (!t) return;
  const ov = t.closest('.ov'), sg = t.parentElement.dataset.seg || '';
  if (sg.startsWith('rx')) { ev.stopPropagation(); if (sg === 'rxstyle') { S.rem.style = t.dataset.v; return rxSaved(); } return ov._rx.seg(sg, t.dataset.v); }
  const a = t.dataset.rx; if (!a) return; ev.stopPropagation();
  if (a === 'add') return rxEdit(rxNew(), true);
  if (a === 'edit') return rxEdit(S.rem.items.find(i => i.id === t.dataset.id));
  if (a === 'resume') { S.rem.pause = null; rxSaved(); return toast('Reminders are back on'); }
  if (a === 'pause') return menu(t, mItems([['1', 'Until tomorrow'], ['3', 'For 3 days'], ['7', 'For a week'], ['14', 'For 2 weeks']]), v => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + +v); S.rem.pause = d.toISOString(); rxSaved(); toast(nextReminder()); });
  if (ov && ov._rx && ov._rx[a]) ov._rx[a](t.dataset);
}, true);
document.addEventListener('input', ev => { const t = ev.target; if (!t.dataset || !t.dataset.rxe) return; ev.stopPropagation(); if (t.type !== 'radio' && t.tagName !== 'SELECT') t.closest('.ov')._rx.input(t); }, true);
document.addEventListener('change', ev => {
  const t = ev.target; if (!t.dataset) return;
  if (t.dataset.rxe) { ev.stopPropagation(); if (t.type === 'radio' || t.tagName === 'SELECT') t.closest('.ov')._rx.input(t); return; }
  const f = t.dataset.rxf; if (!f) return; ev.stopPropagation();
  if (f === 'item') S.rem.items.find(i => i.id === t.dataset.id).on = t.checked;
  else if (t.type === 'time') { if (!t.value) return; S.rem[f] = t.value; }
  else S.rem[f] = t.checked;
  save('rem'); rxRedraw();
  const sel = `[data-rxf="${f}"]${t.dataset.id ? `[data-id="${t.dataset.id}"]` : ''}`, again = ($('.rxov') || document).querySelector(sel); again && again.focus({preventScroll: true});
}, true);

/* ---- from a book: "Remind me to read this" ---- */
function rxForBook(b) {
  const has = S.rem.items.find(i => i.what === 'book' && i.book == b.id);
  return has ? rxEdit(has) : rxEdit(rxNew({what: 'book', book: b.id}), true);
}
{ const old = menu; menu = function (anchor, html, onPick) {
  const id = anchor && anchor.dataset && anchor.dataset.act === 'bookmore' && anchor.dataset.id, b = id && byId(id);
  if (!b || b.prog >= 1) return old(anchor, html, onPick);
  const has = S.rem.items.some(i => i.what === 'book' && i.book == b.id);
  return old(anchor, mItems([['remind', has ? 'Change its reminder' : 'Remind me to read this', 'bell']]) + html, (v, el) => v === 'remind' ? void rxForBook(b) : onPick(v, el));
}; }
/* ---------- app icon concepts ----------
   The drawings behind every FluidLibrary icon option, as layered SVG on Apple's Big Sur grid:
   a 1024 canvas with an 824 squircle in the middle, the same for every icon.
   icoSvg(concept, scheme, o) returns a full SVG with named layers: tile, object, gloss.
   o.small: the simpler drawing for 16 to 32 px.  o.minimal: the simple drawing in two flat tones.
   Plain script, no imports: the mockup includes it as is and export-concepts.mjs runs it in Node. */
const ICO_SQ = (() => { // continuous-corner squircle, 824 wide, at 100,100
  const w = 824, r = 185.4, o = 100, f = n => +n.toFixed(2);
  const k = [1.528665, 1.08849296, .86840694, .63149379, .07491139, .37282383, .16905956].map(x => x * r);
  const q = (fx) => fx.map(([x, y]) => `${f(o + x)} ${f(o + y)}`).join(' ');
  const [a, b, c, d, e, g, h] = k;
  return `M${q([[a, 0]])}L${q([[w - a, 0]])}C${q([[w - b, 0], [w - c, 0], [w - d, e]])}C${q([[w - g, h], [w - h, g], [w - e, d]])}C${q([[w, c], [w, b], [w, a]])}` +
    `L${q([[w, w - a]])}C${q([[w, w - b], [w, w - c], [w - e, w - d]])}C${q([[w - h, w - g], [w - g, w - h], [w - d, w - e]])}C${q([[w - c, w], [w - b, w], [w - a, w]])}` +
    `L${q([[a, w]])}C${q([[b, w], [c, w], [d, w - e]])}C${q([[g, w - h], [h, w - g], [e, w - d]])}C${q([[0, w - c], [0, w - b], [0, w - a]])}` +
    `L${q([[0, a]])}C${q([[0, b], [0, c], [e, d]])}C${q([[h, g], [g, h], [d, e]])}C${q([[c, 0], [b, 0], [a, 0]])}Z`;
})();
// Tile colors, top to bottom.
const ICO_TILES = {
  walnut: ['#b98455', '#5a3219'], indigo: ['#5f7cf2', '#2634a8'], sand: ['#fbeed6', '#dfbd8c'], ruby: ['#f4586a', '#a3122f'],
  aqua: ['#56d8e4', '#0a74a8'], violet: ['#a878f5', '#5227b0'], midnight: ['#3a4684', '#0f1433'], coral: ['#ffa183', '#e0483f'],
  amber: ['#ffd25e', '#f0921b'], mint: ['#8ce8c4', '#17926f'], slate: ['#8fa6bd', '#3b4e66'], oak: ['#d9a469', '#94602f'],
  forest: ['#4fb274', '#135035'], ocean: ['#4fb0f5', '#0f4f9e'], plum: ['#c06fb4', '#5c1f5c'],
  dark: ['#43464f', '#121318'], light: ['#ffffff', '#dfe3ea'],
};
const icoLG = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
const ICO_SPINE = { // cloth spine colors: edge, light, middle, far edge
  cream: ['#e2d0b6', '#fffcf5', '#f6ead8', '#c9b190'], red: ['#a32431', '#ee6a6c', '#cf3b45', '#7d1722'], blue: ['#1d4f9c', '#6eaaf2', '#3576d0', '#163d7c'],
  green: ['#1c6b4b', '#62c396', '#2f9468', '#12503a'], gold: ['#c07f19', '#ffdc7c', '#eeb03c', '#9a6110'], plum: ['#5f2f86', '#b384dc', '#8650b4', '#472066'],
};
// One book spine standing up, lit from the top left. bands: [y, height, color]
function icoSpine(id, x, y, w, h, col, bands = [], tf = '') {
  const c = ICO_SPINE[col], r = Math.min(26, w * .2);
  return `<g ${tf ? `transform="${tf}"` : ''} filter="url(#obj)">
    <defs>${icoLG(id, [[0, c[0]], [.28, c[1]], [.62, c[2]], [1, c[3]]], 1, 0)}<clipPath id="${id}c"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath></defs>
    <g clip-path="url(#${id}c)"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>
      ${bands.map(([by, bh, bc]) => `<rect x="${x}" y="${y + by}" width="${w}" height="${bh}" fill="${bc}"/><rect x="${x}" y="${y + by + bh}" width="${w}" height="5" fill="#000" opacity=".16"/><rect x="${x}" y="${y + by}" width="${w}" height="4" fill="#fff" opacity=".45"/>`).join('')}
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#side)"/>
      <rect x="${x}" y="${y}" width="${w}" height="9" fill="#fff" opacity=".6"/><rect x="${x}" y="${y + h - 14}" width="${w}" height="14" fill="#000" opacity=".13"/></g></g>`;
}
// Open book seen from the front. y shifts it, k scales it around the middle.
function icoOpen(p, cover, o = {}) {
  const page = (d, m) => { const X = x => m ? 1024 - x : x; return `M512 ${352 + d}C${X(452)} ${300 + d} ${X(340)} ${292 + d} ${X(246)} ${318 + d}Q${X(232)} ${322 + d} ${X(232)} ${338 + d}V${664 + d}Q${X(232)} ${682 + d} ${X(250)} ${678 + d}C${X(344)} ${658 + d} ${X(452)} ${668 + d} 512 ${722 + d}Z`; };
  const both = (d, fill) => `<path d="${page(d)}" fill="${fill}"/><path d="${page(d, 1)}" fill="${fill}"/>`;
  return `<g ${o.tf ? `transform="${o.tf}"` : ''}>
    <defs>${icoLG('cov', [[0, cover[0]], [1, cover[1]]])}${icoLG('pgl', [[0, '#e9e3d8'], [.12, '#fffefb'], [.7, '#fbf7ef'], [.93, '#e0d6c6'], [1, '#b7a993']], 1, 0)}${icoLG('pgr', [[0, '#c4b7a2'], [.08, '#e8dfd1'], [.32, '#fffefb'], [.86, '#fdf9f1'], [1, '#e6ddcf']], 1, 0)}</defs>
    <path filter="url(#obj)" d="M228 344H796Q826 344 826 374V716Q826 746 796 746H574Q560 766 512 766T450 746H228Q198 746 198 716V374Q198 344 228 344Z" fill="url(#cov)"/>
    <path d="M228 346H796Q824 346 824 374" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4"/>
    ${both(34, '#b9ab95')}${both(26, '#efe6d8')}${both(18, '#c9bca7')}${both(10, '#f6efe3')}
    <path d="${page(0)}" fill="url(#pgl)"/><path d="${page(0, 1)}" fill="url(#pgr)"/>
    ${o.extra || ''}</g>`;
}
// Closed hardcover facing you.
function icoBook(id, x, y, w, h, c, o = {}) {
  const g = o.foil || ['#ffe9a8', '#d59a2c'];
  return `<g filter="url(#obj)"><defs>${icoLG(id, [[0, c[0]], [1, c[1]]], .35, 1)}${icoLG(id + 'f', [[0, g[0]], [1, g[1]]], .6, 1)}</defs>
    <rect x="${x}" y="${y + 26}" width="${w}" height="${h}" rx="30" fill="${c[2]}"/>
    <path d="M${x + 14} ${y + h - 30}h${w - 26}v38q0 10 -10 10H${x + 34}q-20 0 -20 -20z" fill="#f7efe0"/>
    <path d="M${x + 20} ${y + h + 1}h${w - 34}M${x + 26} ${y + h + 10}h${w - 40}" stroke="#cdbd9f" stroke-width="3.5" fill="none"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="url(#${id})"/>
    <rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="28" fill="none" stroke="url(#rim)" stroke-width="5"/>
    <rect x="${x + w * .13}" y="${y}" width="9" height="${h}" fill="#000" opacity=".22"/><rect x="${x + w * .13 + 9}" y="${y}" width="5" height="${h}" fill="#fff" opacity=".22"/>
    ${o.frame === false ? '' : `<rect x="${x + w * .24}" y="${y + h * .1}" width="${w * .66}" height="${h * .8}" rx="16" fill="none" stroke="url(#${id}f)" stroke-width="9"/>`}</g>`;
}
const ICO_SHELF = (x, y, w, h, c1, c2) => `<g filter="url(#obj)"><defs>${icoLG('shf', [[0, c1], [1, c2]])}</defs><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h * .32}" fill="url(#shf)"/><rect x="${x + 8}" y="${y + 3}" width="${w - 16}" height="5" rx="2.5" fill="#fff" opacity=".7"/></g>`;

/* Each concept: name, idea, tile, the full object, and the simple one. The simple drawing takes
   a main tone (m), a second tone (s) and an accent (a), so the minimal and one-color icons reuse it. */
const ICO_CONCEPTS = [
  {id: 'spines', n: 'Three spines', d: 'Your current icon, redrawn with real depth', tile: 'walnut', vars: ['ocean', 'forest', 'ruby', 'plum'],
    full: t => { const c = t === 'light' ? ['red', 'gold', 'blue'] : ['cream', 'cream', 'cream'], b = t === 'light' ? ['#ffe2a0', '#fff3d2', '#ffe2a0'] : ['#dd9d3b', '#c2503a', '#4c8a68'];
      return ICO_SHELF(222, 726, 580, 44, '#fff8ea', '#d5bd98') +
        icoSpine('a1', 262, 332, 146, 394, c[0], [[48, 24, b[0]], [318, 24, b[0]]]) + icoSpine('a2', 424, 258, 142, 468, c[1], [[56, 24, b[1]], [92, 10, b[1]], [390, 24, b[1]]]) +
        icoSpine('a3', 0, 0, 140, 400, c[2], [[52, 24, b[2]], [322, 24, b[2]]], 'translate(590 339) rotate(-13 0 0)'); },
    small: (m, s, a) => `<rect x="228" y="318" width="154" height="400" rx="30" fill="${m}"/><rect x="410" y="240" width="154" height="478" rx="30" fill="${m}"/><rect width="150" height="412" rx="30" transform="translate(588 326) rotate(-14)" fill="${s}"/><rect x="410" y="310" width="154" height="46" fill="${a}"/><rect x="228" y="388" width="154" height="46" fill="${a}"/><rect x="204" y="742" width="616" height="50" rx="25" fill="${m}"/>`},
  {id: 'shelf', n: 'Bookshelf', d: 'A lit oak nook with a row of colorful books', tile: 'oak', vars: ['walnut', 'slate', 'forest', 'plum'],
    full: t => `<defs>${icoLG('nk', t === 'light' ? [[0, '#aab3c0'], [1, '#dfe5ec']] : [[0, '#000', .62], [1, '#000', .3]])}<clipPath id="nkc"><rect x="196" y="236" width="632" height="552" rx="84"/></clipPath></defs>
      <rect x="196" y="239" width="632" height="553" rx="84" fill="#fff" opacity=".5"/><rect x="196" y="236" width="632" height="552" rx="84" fill="url(#nk)"/>
      <g clip-path="url(#nkc)">` +
        icoSpine('b1', 240, 384, 104, 334, 'red', [[42, 18, '#ffe2a0'], [270, 18, '#ffe2a0']]) + icoSpine('b2', 350, 322, 92, 396, 'gold', [[56, 14, '#fff3d2']]) + icoSpine('b3', 448, 362, 116, 356, 'cream', [[44, 20, '#c2503a'], [290, 20, '#c2503a']]) + icoSpine('b4', 570, 308, 94, 410, 'green', [[50, 16, '#ffe2a0'], [76, 8, '#ffe2a0']]) + icoSpine('b5', 0, 0, 96, 362, 'blue', [[46, 16, '#fff3d2'], [296, 16, '#fff3d2']], 'translate(676 364) rotate(-9)') +
      `<rect x="180" y="718" width="664" height="90" fill="url(#t)"/><rect x="180" y="718" width="664" height="7" fill="#fff" opacity=".55"/><rect x="196" y="236" width="632" height="70" fill="url(#nsh)"/></g><defs>${icoLG('nsh', [[0, '#000', .4], [1, '#000', 0]])}</defs>`,
    small: (m, s, a) => `<rect x="222" y="330" width="130" height="400" rx="24" fill="${s}"/><rect x="376" y="254" width="130" height="476" rx="24" fill="${a}"/><rect x="530" y="310" width="130" height="420" rx="24" fill="${m}"/><rect x="684" y="270" width="118" height="460" rx="24" fill="${s}"/><rect x="190" y="756" width="644" height="44" rx="22" fill="${m}"/>`,
    tones: ['#fff3dc', '#e2505a', '#ffd268']},
  {id: 'open', n: 'Open book', d: 'Bright pages with a red ribbon', tile: 'indigo', vars: ['ruby', 'forest', 'slate', 'violet'],
    full: t => `<g transform="translate(0 -14)">${icoOpen(0, t === 'light' ? ['#6d88f5', '#2c3bb4'] : ['#22307f', '#0e1650'], {extra: `<g filter="url(#con)"><path d="M600 306C628 300 656 297 680 297V560L640 528L600 566Z" fill="url(#rb)"/></g>`})}</g>`,
    small: (m, s, a) => `<path d="M494 356C420 296 300 284 200 306V712C300 690 420 700 494 760Z" fill="${m}"/><path d="M530 356C604 296 724 284 824 306V712C724 690 604 700 530 760Z" fill="${s}"/><path d="M620 306Q680 294 730 296V560L675 512L620 566Z" fill="${a}"/>`,
    tones: ['#ffffff', '#e9ecff', '#f0364a']},
  {id: 'hardcover', n: 'Hardcover', d: 'One emerald book with gold edging, on sand', tile: 'sand', vars: ['ruby', 'midnight', 'walnut', 'mint'],
    full: t => `<g filter="url(#con)"><path d="M590 740h74v92l-37 -30l-37 30z" fill="url(#rb)"/></g>` + icoBook('hc', 292, 232, 440, 530, ['#35a97b', '#0c5a40', '#083f2d']) +
      `<g fill="url(#hcf)"><path d="M543 397l26 74l74 26l-74 26l-26 74l-26 -74l-74 -26l74 -26z"/></g>`,
    small: (m, s, a) => `<rect x="272" y="220" width="480" height="584" rx="56" fill="${m}"/><rect x="272" y="706" width="480" height="56" fill="${s}"/><rect x="344" y="220" width="26" height="486" fill="${s}" opacity=".55"/><path d="M560 330l42 96l96 42l-96 42l-42 96l-42 -96l-96 -42l96 -42z" fill="${a}"/>`,
    tones: ['#0f7a56', '#fff6e2', '#ffd268'], mono: ['#ffffff', 'T', 'T']},
  {id: 'ribbon', n: 'Ribbon', d: 'A gold bookmark laid over fresh pages', tile: 'ruby', vars: ['ocean', 'plum', 'forest', 'midnight'],
    full: () => `<defs>${icoLG('pp', [[0, '#ffffff'], [1, '#ece4d8']])}${icoLG('gr', [[0, '#fff0b8'], [.45, '#f6c145'], [1, '#c9821a']], .5, 1)}${icoLG('gb', [[0, '#a96a10'], [1, '#e4a62f']])}</defs>
      <g filter="url(#obj)"><rect x="282" y="284" width="460" height="522" rx="44" fill="#cfc3b2"/></g><rect x="282" y="274" width="460" height="522" rx="44" fill="#f3ebdf"/><rect x="282" y="264" width="460" height="522" rx="44" fill="#d9cebd"/><rect x="282" y="252" width="460" height="522" rx="44" fill="url(#pp)"/>
      <g filter="url(#con)"><path d="M424 226Q424 210 440 210H584Q600 210 600 226V642L512 572L424 642Z" fill="url(#gr)"/></g><path d="M424 226Q424 210 440 210H584Q600 210 600 226V252H424Z" fill="url(#gb)"/>
      <path d="M430 256V630M594 256V630" stroke="#fff" stroke-opacity=".55" stroke-width="4"/><path d="M452 262V606M572 262V606" stroke="#a86a12" stroke-opacity=".45" stroke-width="4" stroke-dasharray="14 10"/>`,
    small: (m, s, a) => `<rect x="248" y="246" width="528" height="560" rx="70" fill="${m}"/><path d="M404 200H620V660L512 566L404 660Z" fill="${a}"/>`, tones: ['#ffffff', '#f1e6d8', '#f3b32f'], mono: ['#ffffff', '#ffffff', 'T']},
  {id: 'flow', n: 'Flowing pages', d: 'Pages that rise like waves, for the Fluid name', tile: 'aqua', vars: ['violet', 'coral', 'forest', 'midnight'],
    full: t => { const c = t === 'light' ? [['#2f8fbf', '#0a5b8f'], ['#4bb6d6', '#1579ab'], ['#8adbe8', '#2f9cc4'], ['#ffffff', '#d3f1f7']] : [['#6fd0e2', '#0f6f9f'], ['#a3e6f0', '#3a9fc4'], ['#d3f6fa', '#7bcbe0'], ['#ffffff', '#d3f1f7']];
      const wave = (i, m) => { const X = x => m ? 1024 - x : x, u = (3 - i) * 62, q = (3 - i) * 20; return `<path d="M512 ${430 - u}C${X(462)} ${366 - u} ${X(404)} ${372 - u} ${X(356)} ${408 - u}S${X(262)} ${438 - u} ${X(214 + q)} ${392 - u}V${668 - q}C${X(300)} ${706 - q} ${X(430)} ${664 - q} 512 ${748 - q}Z" fill="url(#fl${i}${m ? 'r' : ''})" filter="url(#con)"/><path d="M512 ${430 - u}C${X(462)} ${366 - u} ${X(404)} ${372 - u} ${X(356)} ${408 - u}S${X(262)} ${438 - u} ${X(214 + q)} ${392 - u}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="5"/>`; };
      return `<defs>${c.map((x, i) => icoLG('fl' + i, [[0, x[0]], [1, x[1]]], .5, 1) + icoLG('fl' + i + 'r', [[0, x[1]], [.35, x[0]], [1, x[1]]], 1, .6)).join('')}</defs><g transform="translate(0 30)">` + [0, 1, 2, 3].map(i => wave(i) + wave(i, 1)).join('') + `</g>`; },
    small: (m, s, a) => { const p = (dy, f) => `<path d="M512 ${470 + dy}C440 ${380 + dy} 370 ${470 + dy} 300 ${470 + dy}Q240 ${470 + dy} 200 ${420 + dy}V700C300 740 430 700 512 790C594 700 724 740 824 700V${420 + dy}Q784 ${470 + dy} 724 ${470 + dy}C654 ${470 + dy} 584 ${380 + dy} 512 ${470 + dy}Z" fill="${f}"/>`; return p(-180, a) + p(-80, s) + p(24, m); }, tones: ['#ffffff', '#b5ecf4', '#6accde'], mono: ['#ffffff', '#ffffff80', '#ffffff80']},
  {id: 'listen', n: 'Read aloud', d: 'A book wearing headphones', tile: 'violet', vars: ['coral', 'ocean', 'mint', 'slate'],
    full: () => `<defs>${icoLG('hp', [[0, '#ffffff'], [1, '#c3c7d6']])}${icoLG('ear', [[0, '#5a5f75'], [1, '#262a3a']], 1, 1)}</defs>` + icoBook('lb', 352, 340, 320, 412, ['#ffb648', '#ef6f2e', '#b3461a'], {foil: ['#fff6d8', '#ffdf9c']}) +
      `<g filter="url(#obj)"><path d="M286 560V500C286 350 382 240 512 240S738 350 738 500V560" fill="none" stroke="url(#hp)" stroke-width="44" stroke-linecap="round"/><path d="M276 520V500C276 345 378 230 512 230S748 345 748 500" fill="none" stroke="#fff" stroke-width="6" opacity=".8"/>
      <rect x="222" y="520" width="116" height="196" rx="54" fill="url(#hp)"/><rect x="686" y="520" width="116" height="196" rx="54" fill="url(#hp)"/><rect x="314" y="536" width="46" height="164" rx="23" fill="url(#ear)"/><rect x="664" y="536" width="46" height="164" rx="23" fill="url(#ear)"/></g>`,
    small: (m, s, a) => `<rect x="376" y="376" width="272" height="396" rx="44" fill="${a}"/><path d="M264 580V500C264 340 370 236 512 236S760 340 760 500V580" fill="none" stroke="${m}" stroke-width="66"/><rect x="194" y="520" width="146" height="236" rx="66" fill="${m}"/><rect x="684" y="520" width="146" height="236" rx="66" fill="${m}"/>`, tones: ['#ffffff', '#e4daff', '#ffa33c']},
  {id: 'lamp', n: 'Reading light', d: 'A brass lamp glowing over an open book', tile: 'midnight', vars: ['forest', 'plum', 'walnut', 'ocean'],
    full: t => `<defs>${icoLG('beam', [[0, t === 'light' ? '#ffc93c' : '#ffe9a6', .85], [1, '#ffd876', .05]])}${icoLG('br', [[0, '#a9660f'], [.3, '#ffe9a4'], [.62, '#eeb03c'], [1, '#8f560c']], 1, 0)}<radialGradient id="bulb"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffdf80"/></radialGradient></defs>
      <path d="M412 432H612L716 640H308Z" fill="url(#beam)"/>` + icoOpen(0, ['#c44a4f', '#7d1c2b'], {tf: 'translate(158 354) scale(.69 .6)'}) +
      `<ellipse cx="512" cy="430" rx="76" ry="34" fill="url(#bulb)"/><g filter="url(#obj)"><rect x="499" y="196" width="26" height="80" rx="12" fill="url(#br)"/><path d="M462 268Q462 256 474 256H550Q562 256 562 268C566 318 650 330 664 418Q666 432 652 432H372Q358 432 360 418C374 330 458 318 462 268Z" fill="url(#br)"/></g><path d="M368 422H656" stroke="#fff" stroke-opacity=".55" stroke-width="6" stroke-linecap="round"/>`,
    small: (m, s, a) => `<path d="M400 440H624L780 640H244Z" fill="${a}" opacity=".42"/><path d="M452 220H572C572 320 680 330 690 452H334C344 330 452 320 452 220Z" fill="${a}"/><path d="M494 640C420 592 310 590 214 606V776C310 760 420 766 494 814ZM530 640C604 592 714 590 810 606V776C714 760 604 766 530 814Z" fill="${m}"/>`, tones: ['#ffffff', '#e8ecff', '#ffc94d']},
  {id: 'stack', n: 'Book stack', d: 'Three books piled up, ready to read', tile: 'coral', vars: ['ocean', 'mint', 'violet', 'walnut'],
    full: () => { const bk = (id, x, y, w, h, c, flip) => { const px = flip ? x + 22 : x + 60, s = `<path d="M${px} ${y + 18}h${w - 82}v${h - 36}h-${w - 82}z" fill="url(#pe)"/>` + [1, 2, 3].map(i => `<path d="M${px} ${y + 18 + (h - 36) * i / 4}h${w - 82}" stroke="#c7b698" stroke-width="3.5"/>`).join('');
        return `<g filter="url(#obj)"><defs>${icoLG(id, [[0, c[1]], [.35, c[2]], [1, c[3]]])}</defs>${s}<path d="${flip ? `M${x} ${y + 12}q0 -12 12 -12H${x + w - 46}q46 0 46 46V${y + h - 46}q0 46 -46 46H${x + 12}q-12 0 -12 -12v-0q0 -10 12 -10H${x + w - 58}q-22 0 -22 -22V${y + 44}q0 -22 -22 -22H${x + 12}q-12 0 -12 -10z` : `M${x + w} ${y + 12}q0 -12 -12 -12H${x + 46}q-46 0 -46 46V${y + h - 46}q0 46 46 46H${x + w - 12}q12 0 12 -12v-0q0 -10 -12 -10H${x + 58 + 22}q-22 0 -22 -22V${y + 44}q0 -22 22 -22H${x + w - 12}q12 0 12 -10z`}" fill="url(#${id})"/><path d="M${x + 40} ${y + 5}H${x + w - 40}" stroke="#fff" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/></g>`; };
      return `<defs>${icoLG('pe', [[0, '#d9ccb4'], [.3, '#fffaf0'], [1, '#efe4d0']])}</defs>` + bk('k1', 226, 604, 572, 158, ICO_SPINE.blue) + bk('k2', 270, 448, 510, 150, ICO_SPINE.gold, 1) + bk('k3', 252, 304, 470, 138, ICO_SPINE.green); },
    small: (m, s, a) => `<rect x="208" y="596" width="608" height="170" rx="50" fill="${s}"/><rect x="256" y="412" width="540" height="160" rx="50" fill="${a}"/><rect x="232" y="238" width="500" height="150" rx="50" fill="${m}"/>`, tones: ['#ffffff', '#2f6fc9', '#ffd268']},
  {id: 'turn', n: 'Page turn', d: 'One crisp page curling to the next', tile: 'amber', vars: ['ocean', 'mint', 'ruby', 'slate'],
    full: () => `<defs>${icoLG('ps', [[0, '#ffffff'], [1, '#f1e9dc']])}${icoLG('cu', [[0, '#9c8f7c'], [.2, '#e4dccd'], [.5, '#ffffff'], [.8, '#dccfba'], [1, '#b9aa92']], 1, 1)}${icoLG('un', [[0, '#7fb2f6'], [1, '#2f6fc9']])}</defs>
      <g filter="url(#obj)"><rect x="276" y="228" width="472" height="578" rx="46" fill="#cdbfa9"/></g><rect x="276" y="220" width="472" height="578" rx="46" fill="#f5eddf"/><rect x="276" y="212" width="472" height="578" rx="46" fill="url(#un)"/>
      <path d="M322 212H702Q748 212 748 258V544C700 600 640 650 560 790H322Q276 790 276 744V258Q276 212 322 212Z" fill="url(#ps)"/><path d="M322 215H702Q745 215 745 258" stroke="#fff" stroke-width="6" fill="none"/>
      <g stroke="#d8cbb6" stroke-width="16" stroke-linecap="round"><path d="M352 322H672M352 386H672M352 450H620"/></g>
      <g filter="url(#con)"><path d="M748 544C716 566 640 574 584 560C606 632 592 726 560 790C640 730 716 640 748 544Z" fill="url(#cu)"/></g>`,
    small: (m, s, a) => `<path d="M296 206H728Q788 206 788 266V500H600Q500 500 500 600V818H296Q236 818 236 758V266Q236 206 296 206Z" fill="${m}"/><path d="M788 548L548 818V610Q548 548 610 548Z" fill="${a}"/>`, tones: ['#ffffff', '#ffffff', '#2f6fc9'], mono: ['#ffffff', '#ffffff', '#ffffff99']},
  {id: 'glasses', n: 'Reading glasses', d: 'Round tortoiseshell glasses resting on a page', tile: 'mint', vars: ['coral', 'indigo', 'plum', 'slate'],
    full: () => `<defs>${icoLG('gp', [[0, '#ffffff'], [1, '#ebe5da']])}${icoLG('fr', [[0, '#a8612c'], [.5, '#5e2f12'], [1, '#331606']], .4, 1)}${icoLG('ln', [[0, '#e2f7ff', .85], [.48, '#a6dcf2', .4], [.5, '#a6dcf2', .2], [1, '#d5f2ff', .5]], 1, 1)}</defs>
      <g filter="url(#obj)"><rect x="306" y="222" width="412" height="570" rx="44" fill="#cfc5b4"/></g><rect x="306" y="214" width="412" height="570" rx="44" fill="url(#gp)"/>
      <g stroke="#dcd3c3" stroke-width="16" stroke-linecap="round"><path d="M362 296H662M362 356H600M362 690H662M362 730H560"/></g>
      <g filter="url(#obj)" fill="none" stroke="url(#fr)" stroke-width="36"><circle cx="366" cy="530" r="122" fill="url(#ln)"/><circle cx="658" cy="530" r="122" fill="url(#ln)"/><path d="M482 506Q512 470 542 506" stroke-linecap="round"/></g>
      <g fill="none" stroke="#ffd9ae" stroke-opacity=".75" stroke-width="6" stroke-linecap="round"><path d="M262 466A122 122 0 0 1 400 404M554 466A122 122 0 0 1 692 404"/></g>`,
    small: (m, s, a) => `<rect x="296" y="206" width="432" height="612" rx="64" fill="${s}"/><g fill="${m}" stroke="${a}" stroke-width="58"><circle cx="340" cy="530" r="124"/><circle cx="684" cy="530" r="124"/><path d="M464 520H560"/></g>`, tones: ['#d8f3ff', '#ffffff', '#5e2f12'], mono: ['T', '#ffffff66', '#ffffff']},
  {id: 'temple', n: 'The library', d: 'A library front whose columns are book spines', tile: 'slate', vars: ['walnut', 'ocean', 'ruby', 'forest'],
    full: t => `<defs>${icoLG('st', [[0, '#ffffff'], [1, '#d9d2c4']])}${icoLG('st2', [[0, '#f7f1e5'], [1, '#bdb29c']])}</defs>` + [['red', 286], ['gold', 442], ['blue', 598]].map(([c, x], i) => icoSpine('t' + i, x, 424, 140, 280, c, [[34, 16, '#ffe9b8'], [230, 16, '#ffe9b8']])).join('') +
      `<g filter="url(#obj)"><path d="M494 226Q512 216 530 226L786 372Q800 382 796 398V404Q794 420 776 420H248Q230 420 228 404V398Q224 382 238 372Z" fill="url(#st)"/></g><path d="M512 274L692 376H332Z" fill="#c9bfab"/><path d="M512 282L682 378H342Z" fill="url(#st2)"/><circle cx="512" cy="342" r="24" fill="#d59a2c"/><circle cx="512" cy="339" r="22" fill="#ffd877"/>
      <g filter="url(#obj)"><rect x="248" y="704" width="528" height="38" rx="10" fill="url(#st)"/><rect x="214" y="742" width="596" height="44" rx="12" fill="url(#st)"/></g><path d="M220 744H804" stroke="#a79b85" stroke-width="4"/>`,
    small: (m, s, a) => `<path d="M512 200L820 388V430H204V388Z" fill="${m}"/><rect x="258" y="462" width="136" height="238" fill="${s}"/><rect x="444" y="462" width="136" height="238" fill="${a}"/><rect x="630" y="462" width="136" height="238" fill="${s}"/><rect x="204" y="732" width="616" height="70" rx="14" fill="${m}"/>`, tones: ['#ffffff', '#ffd268', '#f0525c']},
];
const icoBy = id => ICO_CONCEPTS.find(c => c.id === id) || ICO_CONCEPTS[0];
function icoSvg(id, tile, o = {}) {
  const c = icoBy(id), t = ICO_TILES[tile || c.tile], light = tile === 'light', simple = o.small || o.minimal;
  const defT = c.tones || ['#fffaf0', '#f3e2c8', '#d0683f'];
  let tones = defT;
  const flatT = light ? '#f1f3f6' : tile === 'sand' || !tile && c.tile === 'sand' ? '#b48447' : t[1];
  if (o.minimal) tones = (c.mono || ['#ffffff', '#ffffffa6', '#ffffff73']).map(x => x === 'T' ? flatT : light ? x.replace('#ffffff', '#3a3f4b') : x);
  else if (light && c.id === 'spines') tones = ['#cf3b45', '#3576d0', '#ffdf9a'];
  else if (light) tones = defT.map(x => lumOfHex(x) > .82 ? ICO_TILES[c.tile === 'sand' ? 'forest' : c.tile][1] : x);
  const obj = simple ? c.small(...tones) : c.full(tile);
  // o.part: 'tile' or 'object' for one layer alone (Android draws them separately). o.bleed: the tile
  // fills the whole canvas, for systems that cut the shape themselves. o.view: another viewBox.
  const shape = o.bleed || o.part === 'tile' ? 'M-600 -600H1624V1624H-600Z' : ICO_SQ;
  const flat = o.minimal ? `<path d="${shape}" fill="${flatT}"/>` : `<path d="${shape}" fill="url(#t)"/>${o.small ? '' : `<path d="${shape}" fill="url(#glow)"/>`}`;
  const bare = simple || o.bleed || o.part;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.view || (o.small ? '100 100 824 824' : '0 0 1024 1024')}" role="img"><defs><linearGradient id="t" gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="924"><stop offset="0" stop-color="${t[0]}"/><stop offset="1" stop-color="${t[1]}"/></linearGradient>${simple ? '' : `
    <radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="512" cy="100" r="618"><stop offset="0" stop-color="#fff" stop-opacity="${light ? 0 : tile === 'dark' ? .1 : .3}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    ${icoLG('rim', [[0, '#fff', .75], [.3, '#fff', .12], [1, '#000', .12]])}${icoLG('side', [[0, '#fff', 0], [.5, '#000', 0], [1, '#000', .12]])}${icoLG('rb', [[0, '#ff6b78'], [.5, '#e32c42'], [1, '#a60f28']], .4, 1)}
    <filter id="ts" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="12" stdDeviation="13" flood-opacity=".32"/></filter>
    <filter id="obj" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#0a0610" flood-opacity=".28"/><feDropShadow dx="0" dy="20" stdDeviation="20" flood-color="#0a0610" flood-opacity=".3"/></filter>
    <filter id="con" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#0a0610" flood-opacity=".32"/></filter>
    <clipPath id="sq"><path d="${ICO_SQ}"/></clipPath>`}</defs>
  ${o.part === 'object' ? '' : `<g id="tile"${bare ? '' : ' filter="url(#ts)"'}>${flat}</g>`}${o.part === 'tile' ? '' : `<g id="object"${bare ? '' : ' clip-path="url(#sq)"'}>${obj}</g>`}
  ${bare ? '' : `<g id="gloss" clip-path="url(#sq)"><path d="${ICO_SQ}" fill="none" stroke="url(#rim)" stroke-width="7"/></g>`}</svg>`;
}
function lumOfHex(h) { const n = parseInt(h.slice(1, 7), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; }
/* ---------- round 15: app icon options, the app icon setting, settings icon tiles ---------- */
// The drawings come from design/icons/concepts.js (build.sh puts it in just before this part).
// S.icon = {id: concept, v: variant}. The concept is Dan's choice for the app; the variant is what a
// person using the app can switch in Settings › Appearance › App icon.
S.icon = Object.assign({id: 'spines', v: 'default'}, store.get('icon', {}));
const AI_NAMES = {walnut: 'Walnut', indigo: 'Indigo', sand: 'Sand', ruby: 'Ruby', aqua: 'Aqua', violet: 'Violet', midnight: 'Midnight', coral: 'Coral', amber: 'Amber', mint: 'Mint', slate: 'Slate', oak: 'Oak', forest: 'Forest', ocean: 'Ocean', plum: 'Plum'};
const AI_CACHE = {};
// o: small (simple drawing), crop (no margin around the tile, for use inside the app)
function aiSrc(id, v = 'default', o = {}) {
  const k = [id, v, !!o.small, !!o.crop].join();
  if (AI_CACHE[k]) return AI_CACHE[k];
  let s = icoSvg(id, v === 'default' || v === 'minimal' ? undefined : v, {minimal: v === 'minimal', small: o.small && v !== 'minimal'});
  if (o.crop || o.small) s = s.replace('viewBox="0 0 1024 1024"', 'viewBox="92 92 840 840"');
  return AI_CACHE[k] = 'data:image/svg+xml,' + encodeURIComponent(s);
}
const aiImg = (id, v, px, o = {}) => `<img class="aimg" src="${aiSrc(id, v, Object.assign({small: px <= 32}, o))}" width="${px}" height="${px}" alt="">`;
const aiVars = c => [['default', 'Default'], ['dark', 'Dark'], ['light', 'Light'], ['minimal', 'Minimal'], ...c.vars.map(v => [v, AI_NAMES[v]])];
const aiNum = id => ICO_CONCEPTS.findIndex(c => c.id === id) + 1;
function aiApply(id, v) { S.icon = {id, v}; save('icon'); const b = $('.brand'); if (b) b.innerHTML = logo() + '<span>FluidLibrary</span>'; }

// A 3D picture for an empty screen: a concept's object without its tile.
const art = (id, view, s = 132) => `<img class="art" src="data:image/svg+xml,${encodeURIComponent(icoSvg(id, undefined, {part: 'object', view}))}" width="${s}" height="${s}" alt="">`;

/* ---- the options page (for choosing; not part of the app) ---- */
function aiGallery() {
  const ov = sheet('App icon options', `<p class="muted" style="margin:12px 0 4px">Twelve original ideas, all on the same grid with the same light. Open one to see it small, on different backgrounds and in its other colors. You picked number 1, Three spines.</p>
    <div class="aigrid">${ICO_CONCEPTS.map((c, i) => `<button class="aicard ${S.icon.id === c.id ? 'on' : ''}" data-ai="open" data-id="${c.id}">${aiImg(c.id, 'default', 150)}<b>${i + 1}. ${c.n}</b><small>${c.d}</small></button>`).join('')}</div>
    <h3 style="margin-top:26px">All together at home-screen size</h3>
    <div class="aibgs">${[['light', 'Light'], ['dark', 'Dark'], ['photo', 'Colorful']].map(([k, l]) => `<div class="aibg ${k}" aria-label="${l} background">${ICO_CONCEPTS.map(c => `<span>${aiImg(c.id, 'default', 60, {crop: true})}</span>`).join('')}</div>`).join('')}</div>`,
    {onClose: () => { if (S.view === 'icons') go('prefs-appearance'); }});
  ov.classList.add('aiov'); ov.querySelector('.sheet').classList.add('page');
}
function aiOne(id) {
  const c = icoBy(id), n = aiNum(id), at = (k) => ICO_CONCEPTS[(n - 1 + k + ICO_CONCEPTS.length) % ICO_CONCEPTS.length].id;
  const sizes = [128, 64, 48, 32, 24, 16];
  const ov = sheet(`${n}. ${c.n}`, `<div class="aihero">${aiImg(id, 'default', 256)}<div><p style="margin:0 0 14px">${c.d}.</p>
      <div class="airow"><button class="btn pri" data-ai="use" data-id="${id}">${S.icon.id === id ? 'In use in this mockup' : 'Try it in the mockup'}</button></div><p class="xs muted">Trying it changes the logo and Settings › Appearance › App icon here. To choose it for real, tell Claude “number ${n}”.</p></div></div>
    <h3>At real sizes</h3><div class="aibgs">${['light', 'dark', 'photo'].map(k => `<div class="aibg sz ${k}">${sizes.map(s => `<span>${aiImg(id, 'default', s, {crop: true})}<small>${s}</small></span>`).join('')}</div>`).join('')}</div>
    <p class="xs muted">32 px and smaller use a simpler drawing with the same shapes and colors.</p>
    <h3>Icons people could switch to</h3><div class="aivars">${aiVars(c).map(([v, l]) => `<span>${aiImg(id, v, 84)}<small>${l}</small></span>`).join('')}</div>`,
    {back: () => {}, foot: `<button class="btn" data-ai="open" data-id="${at(-1)}">${ico('chevl', 16)}Previous</button><button class="btn" data-ai="open" data-id="${at(1)}">Next${ico('chevr', 16)}</button>`});
  ov.classList.add('aione'); ov.querySelector('.sheet').classList.add('page');
}
views.icons = p => Object.assign({}, views.home(p), {after: () => setTimeout(() => { if (S.view === 'icons' && !$('.aiov')) aiGallery(); })});
{ const b = document.createElement('button'); b.id = 'mkIcons'; b.textContent = 'App icon options'; $('#mkWrap').before(b); b.onclick = () => go('icons'); }

/* ---- Settings › Appearance › App icon ---- */
const aiNote = () => ({
  phone: 'Your home screen can take a few seconds to show the new icon, and some launchers move it to the end of the app list. With themed icons turned on, Android colors it to match your wallpaper instead.',
  tablet: 'Your home screen can take a few seconds to show the new icon, and some launchers move it to the end of the app list.',
  desktop: 'Changes the window and taskbar icon. A shortcut you pinned earlier can keep the old one until you pin it again.',
  web: 'Browsers can\'t change the icon of an installed web app, so this changes the browser tab and the logo inside the app only.'}[S.plat]);
const aiGroup = () => { const c = icoBy(S.icon.id);
  return `<div class="group" id="aigroup"><h3>App icon</h3><div class="aipick" role="radiogroup" aria-label="App icon">${aiVars(c).map(([v, l]) => `<button role="radio" aria-checked="${S.icon.v === v}" class="${S.icon.v === v ? 'on' : ''}" data-ai="var" data-v="${v}">${aiImg(c.id, v, 72)}<span>${l}</span></button>`).join('')}</div><p class="xs muted" style="margin:2px 0 14px">${aiNote()}</p></div>`; };
{ const old = SETS.appearance; SETS.appearance = () => { const h = old(), at = h.indexOf('<div class="group"><h3>Color theme</h3>'); return h.slice(0, at) + aiGroup() + h.slice(at); }; }

document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-ai]'); if (!t) return; ev.stopPropagation();
  const a = t.dataset.ai, id = t.dataset.id;
  if (a === 'open') { $$('.aione').forEach(o => closeOv(o)); return aiOne(id); }
  if (a === 'use') { aiApply(id, 'default'); t.textContent = 'In use in this mockup'; $$('.aicard').forEach(x => x.classList.toggle('on', x.dataset.id === id)); return toast('The mockup now uses this icon'); }
  if (a === 'var') { aiApply(S.icon.id, t.dataset.v); $('#aigroup').outerHTML = aiGroup(); const f = $(`#aigroup [data-v="${S.icon.v}"]`); f && f.focus({preventScroll: true}); toast(S.plat === 'web' ? 'Tab icon changed' : 'App icon changed'); }
}, true);
document.addEventListener('keydown', ev => { // arrow keys move between icons, like any radio group
  const t = ev.target.closest && ev.target.closest('.aipick button'), d = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[ev.key]; if (!t || !d) return;
  ev.preventDefault(); ev.stopPropagation(); const l = $$('.aipick button'); l[(l.indexOf(t) + d + l.length) % l.length].click();
}, true);
/* ---------- mockup strip + start (last, so every part is loaded) ---------- */
$('#mkWrap').onclick = () => wrapped();
$('#mkKeys').onclick = () => keysSheet();
$('#mkReset').onclick = () => { store.clear(); location.hash = ''; location.reload(); };
S.shape = store.get('shape', 'fit');
app().innerHTML = shellHTML();
watchShape();
applyLibOpen(); mk(); applyLook(); route();
addEventListener('hashchange', route);

applyShapeFrame(); addEventListener('resize', applyShapeFrame);
}
