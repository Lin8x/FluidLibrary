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
