/* ---------- settings ---------- */
const SECT = [
  ['App'],
  ['general','General','gear'],['appearance','Appearance','palette'],['animations','Animations','spark'],['notifications','Goals','target'],
  ['Reading'],
  ['reading','Reading defaults','book'],['listening','Listening','head'],
  ['Library'],
  ['library','Library & import','lib'],
  ['Devices and data'],
  ['sync','Sync','cloud'],['data','Your data','archive'],
  ['About'],
  ['accessibility','Accessibility','eye'],['about','About & updates','info'],
];
const group = (title, inner) => `<div class="group">${title ? `<h3>${title}</h3>` : ''}${inner}</div>`;
const selRow = (label, path, opts, sub = '') => `<div class="row"><span class="grow">${label}${sub ? `<small>${sub}</small>` : ''}</span><select data-set="${path}">${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(getPath(path)) === String(v) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select></div>`;
const btnRow = (label, sub, btn, act, cls = '') => `<div class="row"><span class="grow">${label}${sub ? `<small>${sub}</small>` : ''}</span><button class="btn sm ${cls}" data-act="${act}">${btn}</button></div>`;
const installType = () => ({desktop: 'Desktop app', android: 'Android app', web: matchMedia('(display-mode: standalone)').matches ? 'Installed web app' : 'Web app'}[API.kind]);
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
  bookr: () => {
    const L = bookRList();
    return `<div class="brtools"><label class="search">${ico('search', 18)}<input id="brq" type="search" placeholder="Search title, author or setting" aria-label="Search books with their own settings" value="${esc(S.brQ || '')}"></label>${seg('brf', [['all','All'],['book','Books'],['comic','Comics']], S.brF || 'all')}<select data-brsort aria-label="Sort">${[['title','Title A–Z'],['author','Author'],['most','Most changes']].map(([v, l]) => `<option value="${v}" ${(S.brSort || 'title') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <p class="sm muted" id="brcount"></p>
      ${L.length ? `<div class="group" id="brlist">${L.map(x => bookRRow(x, true)).join('')}</div><p class="sm muted" id="brempty" hidden>No books match. Try another word.</p>
      <div class="row" style="border:0"><span class="grow sm muted">Change a book's settings while reading it and it shows up here.${S.prefs.forceR ? ' Right now “Use these for every book” is on, so these are paused.' : ''}</span><button class="btn sm ghost" data-act="bookrall">Reset all to defaults</button></div>` : `<p class="sm muted">None yet. Every book opens with your defaults.</p>`}`;
  },
  general: () => group('', selRow('Open the app to', 'prefs.start', [['home','Home'],['library','Library'],['bookmarks','Bookmarks']])) +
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
  notifications: () => group('Goals', `<div class="row"><span class="grow">${esc(goalText())}<small>${S.goal.yearly} books this year</small></span><button class="btn sm" data-act="goal">Edit goals</button></div>`) +
    `<p class="muted sm">Reading reminders are coming in a later version.</p>`,
  reading: () => readDefaults() +
    group('Text and page', selRow('Font', 'r.font', FONTS) + `<label class="sl" style="grid-template-columns:8em 1fr 50px"><span>Text size</span><input type="range" min="13" max="32" value="${S.r.fs}" data-set="r.fs"><output>${S.r.fs}px</output></label>` + selRow('Page color', 'r.theme', RTHEMES.map(t => [t[0], t[3]]))) +
    group('Turning pages', `<p class="sm muted" style="margin:8px 0 2px">Works the same in books, PDFs, comics and manga.</p>` + selRow('Tap to turn', 'rd.tap', [['sides','Tap the sides'],['next','Tap anywhere for next'],['off','Off']]) + selRow('Tap area', 'rd.tz', [['s','Small (edges)'],['m','Medium'],['l','Large']]) + sw('rd.swipe', S.rd.swipe, 'Swipe to turn pages') + selRow('Arrow buttons', 'rd.arrows', [['always','Always show'],['pen','Only while using the pen'],['never','Never']]) + sw('r.vol', S.r.vol, 'Volume keys turn pages', 'Android') + sw('x.keepon', true, 'Keep the screen on while reading') + `<p class="sm muted">Animation settings are in <a href="#prefs-animations">Animations</a>.</p>`),
  listening: () => group('Read aloud', `<div class="row"><span class="grow">Voice<small>${ttsOK() ? 'Uses your device\'s own voices' : 'This device has no read-aloud voices'}</small></span><select data-voice style="width:auto;max-width:260px"><option value="">System default</option>${(ttsOK() ? speechSynthesis.getVoices() : []).map(v => `<option value="${esc(v.name)}" ${S.prefs.voice === v.name ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')}</select></div><div class="row"><span class="grow">Speed</span>${seg('ttsspeed', [[.75,'0.75×'],[1,'1×'],[1.25,'1.25×'],[1.5,'1.5×'],[2,'2×']], S.prefs.ttsSpeed)}</div>`) +
    `<p class="muted sm">${S.plat === 'desktop' ? 'On Linux, voices come from speech-dispatcher (espeak or piper). On Windows, add voices in Settings › Time & language › Speech.' : 'Add natural voices in your system settings, then pick them here.'}</p>`,
  library: () => group('When the library opens', selRow('View', 'prefs.libOpen.layout', [['last','The one I used last'],['shelf','Shelf'],['grid','Grid'],['list','List']]) + selRow('Shelf', 'prefs.libOpen.sv', [['last','The one I used last']].concat(SVIEWS)) + selRow('Sort by', 'prefs.libOpen.sort', [['last','The one I used last']].concat(SORTS)) + selRow('Group by', 'prefs.libOpen.group', [['last','The one I used last']].concat(GROUPS)) + `<p class="xs muted" style="margin:4px 0 12px">You can still switch any of these in the library. This is only where it starts.</p>`) +
    group('Details and covers', `<div class="row"><span class="grow">Look up details on</span>${seg('meta', [['openlibrary','Open Library'],['google','Google Books']], S.prefs.metaSrc)}</div><p class="muted sm">Lookups only send a title, author or ISBN, and only when you ask. You always see every change first.</p>`) +
    group('Adding books', `<p class="sm">Drop book files anywhere on the app, or use Add books in the library. EPUB, PDF, CBZ, FB2 and TXT open here. The same file is never added twice.</p><button class="btn sm pri" data-act="pick">${ico('plus', 16)}Choose files</button>`),
  sync: () => {
    const y = S.sync;
    if (!y.on) return `<div class="banner">${ico('cloud')}<div class="grow sm">Keep your library, reading positions, highlights, notes and bookmarks the same on all your devices, through your own FluidLibrary server. Everything is end-to-end encrypted: the server only stores scrambled data.</div></div>` +
      group('Start syncing', `<div style="display:grid;gap:10px;padding:10px 0"><label class="fld"><span>Server address</span><input type="url" id="syn-s" placeholder="https://library.example.net" autocomplete="url"></label><label class="fld"><span>Invite code <small class="muted">only if your server asks for one</small></span><input type="text" id="syn-i" autocomplete="off"></label><div><button class="btn pri" data-act="syncsetup">Set up sync</button></div></div>`) +
      group('Join from another device', `<div style="display:grid;gap:10px;padding:10px 0"><label class="fld"><span>Link code from your other device</span><input type="text" id="syn-c" placeholder="fluidlibrary:sync?…" autocomplete="off"></label><div><button class="btn" data-act="syncjoin">Join</button></div></div>`) +
      group('Run your own server', `<p class="sm muted">One small container (about 25 MB of RAM) serves sync and the web app. It runs on a Raspberry Pi, a NAS or a small VPS.</p><button class="btn sm ghost" data-act="selfhost">Setup guide</button>`);
    return group('Connection', `<div class="row"><span class="dot ${y.error ? 'err' : !navigator.onLine ? 'warn' : ''}"></span><span class="grow">${y.error ? 'Paused: ' + esc(y.error) : !navigator.onLine ? 'Offline' + (y.pending ? `: ${y.pending} changes waiting` : '') : y.last ? 'Synced ' + ago(y.last) : 'Not synced yet'}<small>${esc(y.server)}</small></span><button class="btn sm" data-act="syncnow">Sync now</button></div>
      <div class="row"><span class="grow">Encryption<small>End to end with XChaCha20-Poly1305. The key never leaves your devices.</small></span><span class="pill ok">${ico('lock', 12)}On</span></div>
      <p class="muted sm">Book files don't sync in this version: add the book file on each device, and its place, notes and highlights follow along.</p>`) +
      group('Link another device', `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;padding:10px 0"><div style="width:160px;background:#fff;padding:8px;border-radius:12px" id="synqr"></div><div style="flex:1 1 220px" class="sm"><p>On the other device, open Settings › Sync › Join, and paste this code. Anyone with it can read your library, so only share it with your own devices.</p><button class="btn sm" data-act="synccopy">Copy link code</button></div></div>`) +
      group('Devices', `<div id="syndev"><p class="muted sm">Loading…</p></div>`) +
      group('', btnRow('Stop syncing on this device', 'Your library stays here; it just stops syncing', 'Stop', 'syncleave', 'ghost'));
  },
  data: () => {
    const nb = allBooks().length, nh = S.hl.length;
    return group('Export', btnRow('All notes and highlights', `${nh} highlight${nh === 1 ? '' : 's'} as Markdown, one file per book`, 'Export', 'exportall') + btnRow('Library list', `${nb} book${nb === 1 ? '' : 's'} as a CSV spreadsheet`, 'Export', 'exportcsv')) +
      group('Storage', `<div class="row"><span class="grow">On this device<small id="stor">${nb} books</small></span></div><p class="muted sm">Your library file is encrypted with a key that stays on this device.</p>`) +
      group('Start over', btnRow('Erase everything on this device', 'Removes all books, notes and settings here. Synced devices keep their copy.', 'Erase', 'eraseall', 'danger'));
  },
  accessibility: () => group('', `<div class="row"><span class="grow">Screen readers<small>Buttons are labeled, and books read in order with TalkBack, Narrator and Orca</small></span></div>` + sw('prefs.hc', S.prefs.hc, 'High contrast') + sw('prefs.followMotion', S.prefs.followMotion, 'Follow Reduce motion') + `<div class="row"><span class="grow">Dyslexia-friendly font<small>Atkinson Hyperlegible, in the reader's Display panel</small></span><button class="btn sm ghost" data-act="dysfont">Use it</button></div>`) + group('Keyboard shortcuts', keysTable()),
  about: () => `<div style="display:flex;gap:16px;align-items:center;margin:8px 0 6px">${logo(64)}<div><h2 style="margin:0">FluidLibrary ${API.VERSION}</h2><div class="muted sm">${esc(installType())}</div></div></div>` +
    group('Updates', `<div class="row"><span class="grow" id="updst">${API.updates.ui.updateReady ? 'A new version is ready' : 'Check for a new version'}<small>${API.kind === 'web' ? 'The web app updates itself in the background' : 'Downloads are checked against the official release key before they install'}</small></span><button class="btn sm" data-act="checkupd">${API.updates.ui.updateReady ? 'Update now' : 'Check for updates'}</button></div>${API.kind !== 'web' ? `${selRow('Check automatically', 'prefs.autoCheck', [['daily','Every day'],['weekly','Every week'],['manual','Only when I ask']])}<div class="row"><span class="grow">Channel<small>Beta gets new versions first</small></span>${seg('channel', [['stable','Stable'],['beta','Beta']], S.prefs.channel)}</div>` : ''}`) +
    group('', btnRow('Release notes', 'What changed in this version', 'Open', 'notes', 'ghost') + btnRow('How to verify downloads', 'Check a download really comes from FluidLibrary', 'Open', 'verify', 'ghost') + btnRow('Source code and license', 'Apache-2.0', 'Open', 'licenses', 'ghost')),
};
function keysTable() {
  return `<table style="width:100%;font-size:14px;border-collapse:collapse">${[['Ctrl K','Search everything'],['← →  Space','Turn pages'],['+  −','Text size in the reader'],['H','Highlight the selection'],['N','Add a note to the selection'],['B','Bookmark the page'],['L','Listen / pause'],['F','Focus (hide the controls)'],['D','Display panel'],['Esc','Close a panel, then the book']].map(([k, d]) => `<tr><td style="padding:7px 0;width:40%">${k.split('  ').map(x => `<span class="kbd">${x}</span>`).join(' ')}</td><td>${d}</td></tr>`).join('')}</table>`;
}
views.prefs = sec => {
  const q = (S.setQ || '').toLowerCase();
  const items = SECT.filter(s => s.length === 1 || !q || s[1].toLowerCase().includes(q) || SETS[s[0]]().toLowerCase().replace(/<[^>]+>/g, ' ').includes(q));
  const cur = sec || (phone() ? null : 'general');
  const nav = `<nav class="setnav" aria-label="Settings sections"><label class="search">${ico('search', 18)}<input id="setq" type="search" placeholder="Search settings" value="${esc(S.setQ || '')}" aria-label="Search settings"></label>${items.map(s => s.length === 1 ? `<h5>${s[0]}</h5>` : `<button data-go="prefs-${s[0]}" class="${cur === s[0] || (cur === 'bookr' && s[0] === 'reading') ? 'on' : ''}">${ico(s[2], 19)}${s[1]}</button>`).join('')}</nav>`;
  const st = cur === 'bookr' ? ['bookr', 'Books with their own settings', 'book'] : SECT.find(s => s[0] === cur);
  return {title: phone() && st ? (cur === 'bookr' ? 'Per-book settings' : st[1]) : 'Settings', back: phone() && sec ? (sec === 'bookr' ? 'prefs-reading' : 'prefs') : null, search: false, after: cur === 'bookr' ? brFilter : cur === 'sync' ? syncAfter : cur === 'data' ? dataAfter : null,
    body: `<div class="set ${sec ? 'sub' : ''}">${nav}<div class="setbody">${st ? `${cur === 'bookr' ? `<button class="btn sm ghost hide-sm brback" data-go="prefs-reading">${ico('chevl', 16)}Reading defaults</button>` : ''}<h2 class="hide-sm">${st[1]}</h2>${SETS[cur]()}` : ''}</div></div>`};
};
