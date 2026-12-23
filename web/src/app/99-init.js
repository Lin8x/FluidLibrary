/* ---------- shelves, scrubbing, settings actions, sync, startup ---------- */
function shelfSheet(edit) {
  const sh = edit ? S.shelves.find(x => x.id === edit) : null;
  const ov = sheet(sh ? 'Edit shelf' : 'New shelf', `<label class="fld"><span>Name</span><input type="text" id="shn" autofocus placeholder="Summer reads" value="${esc(sh ? sh.name : '')}" maxlength="60"></label>
    <h3 style="margin-top:16px">Books on it</h3><input type="search" placeholder="Search your library" id="shq" style="margin-bottom:10px">
    <div class="sbgrid" id="shg">${allBooks().map(b => `<button class="sbbook ${sh && b.shelves.includes(sh.id) ? 'on' : ''}" data-shb="${b.id}" data-sbt="${esc((b.t + ' ' + b.a).toLowerCase())}">${cover(b)}<b>${esc(b.t)}</b><small>${esc(b.a)}</small></button>`).join('')}</div>`,
    {foot: `${sh ? '<button class="btn ghost" data-shdel>Delete shelf</button>' : ''}<button class="btn pri" data-shsave>${sh ? 'Save' : 'Create shelf'}</button>`});
  $('#shq', ov).oninput = e => { const v = e.target.value.toLowerCase(); $$('.sbbook', ov).forEach(x => x.hidden = !x.dataset.sbt.includes(v)); };
  ov.addEventListener('click', e => {
    const b = e.target.closest('[data-shb]'); if (b) return b.classList.toggle('on');
    if (e.target.closest('[data-shdel]')) { books.filter(x => x.shelves.includes(sh.id)).forEach(x => API.call('put', {kind: 'book', id: x.id, patch: {shelves: x.shelves.filter(s => s !== sh.id)}})); API.call('delete', {kind: 'shelf', id: sh.id}); loadData(); closeOv(ov); if (S.lib.sv === 's:' + sh.id) { S.lib.sv = 'all'; save('lib'); } render(true); return toast('Shelf deleted'); }
    if (e.target.closest('[data-shsave]')) {
      const name = $('#shn', ov).value.trim(); if (!name) return toast('Give the shelf a name');
      const id = sh ? sh.id : API.call('put', {kind: 'shelf', patch: {name, order: S.shelves.length}}).id;
      if (sh) API.call('put', {kind: 'shelf', id, patch: {name}});
      const on = new Set($$('[data-shb].on', ov).map(x => x.dataset.shb));
      books.forEach(x => { const has = x.shelves.includes(id), want = on.has(x.id); if (has !== want) API.call('put', {kind: 'book', id: x.id, patch: {shelves: want ? x.shelves.concat(id) : x.shelves.filter(s => s !== id)}}); });
      loadData(); closeOv(ov); S.lib.sv = 's:' + id; save('lib'); go('library'); toast(sh ? 'Shelf saved' : `Shelf “${name}” created`);
    }
  });
}

// The position slider at the bottom of the reader: jump anywhere in the book.
async function scrubTo(f) {
  if (!R.el) return;
  if (R.b.fmt === 'CBZ') { R.cpage = Math.round(f * (R.npages - 1)); buildReader(); return savePos(); }
  if (isOrig()) { R.opage = Math.round(f * (R.npages - 1)); buildReader(); return savePos(); }
  const cw = chWords(), tot = cw.reduce((a, x) => a + x, 0) || 1; let acc = 0, ch = 0;
  while (ch < cw.length - 1 && acc + cw[ch] < f * tot) { acc += cw[ch]; ch++; }
  const within = cw[ch] ? Math.max(0, Math.min(1, (f * tot - acc) / cw[ch])) : 0;
  if (ch !== R.ch) { stopTTS(); await loadChapter(ch); }
  R.anchor = Math.round(within * (R.words || 0)); R.page = 0; buildReader(); savePos();
}

// Sync status shown in the sidebar and Settings, refreshed after every sync.
function syncState() { const y = API.sync.state; S.sync = {on: y.on, server: y.server, last: y.last, pending: y.pending, error: y.error}; }
async function syncNow(loud) {
  if (!S.sync.on) return go('prefs-sync');
  if (loud) toast('Syncing…');
  const changed = await API.sync.syncNow(); syncState();
  if (loud) toast(S.sync.error ? 'Sync failed: ' + S.sync.error : changed ? 'Synced. Changes from your other devices are in.' : 'Everything is up to date');
}
function afterSync(changed) {
  syncState();
  if (changed) { loadData(); if (!R.el) render(true); }
  else { const f = $('#syncfoot'); if (f) f.innerHTML = syncFoot(); }
}
function syncAfter() {
  if (!S.sync.on) return;
  const box = $('#synqr'); if (box) try { box.innerHTML = API.qrSvg(API.sync.linkCode()); } catch {}
  API.sync.devices().then(ds => { const el = $('#syndev'); if (!el) return; el.innerHTML = ds.map(d => `<div class="devrow"><span class="ic">${ico(/Android/.test(d.name) ? 'phone' : /web/.test(d.name) ? 'globe' : 'key')}</span><span style="flex:1"><b>${esc(d.name)}</b><br><span class="muted sm">Added ${new Date(d.created).toLocaleDateString()} · last seen ${ago(d.last_seen)}</span></span>${d.current ? '<span class="pill acc">This device</span>' : `<button class="btn sm ghost" data-devrm="${esc(d.id)}">Remove</button>`}</div>`).join(''); }).catch(e => { const el = $('#syndev'); if (el) el.innerHTML = `<p class="muted sm">Couldn't load the device list: ${esc(e.message)}</p>`; });
}
function dataAfter() { API.storage.estimate().then(e => { const el = $('#stor'); if (el && e) el.textContent = `${allBooks().length} books · ${fmtSize(e.usage)} used`; }); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-devrm]'); if (!b) return;
  API.sync.removeDevice(b.dataset.devrm).then(() => { toast('Device removed. It can no longer sync.'); syncAfter(); }, err => toast(err.message));
});

function csvCell(v) { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
function SETTINGS_ACTS(t) {
  return {
    syncsetup: async () => { const sv = ($('#syn-s') || {}).value || ''; if (!sv.trim()) return toast('Type your server address first'); toast('Connecting…'); try { await API.sync.setup(sv, ($('#syn-i') || {}).value || ''); syncState(); render(true); toast('Sync is on. Link your other devices with the code below.'); } catch (e) { toast(String(e.message || e)); } },
    syncjoin: async () => { const c = ($('#syn-c') || {}).value || ''; if (!c.trim()) return toast('Paste the link code from your other device'); toast('Joining…'); try { await API.sync.join(c, ''); syncState(); loadData(); render(true); toast('Joined. Your library is syncing.'); } catch (e) { toast(String(e.message || e)); } },
    synccopy: () => { const code = API.sync.linkCode(); (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(() => toast('Link code copied'), () => sheet('Link code', `<pre>${esc(code)}</pre>`, {center: true})); },
    syncleave: () => { const ov = sheet('Stop syncing on this device?', '<p>Your library stays on this device. It just stops sending and receiving changes. You can join again any time with a link code.</p>', {center: true, foot: '<button class="btn ghost" data-sno>Keep syncing</button><button class="btn danger" data-syes>Stop syncing</button>'}); ov.querySelector('[data-sno]').onclick = () => closeOv(ov); ov.querySelector('[data-syes]').onclick = () => { API.sync.leave(); syncState(); closeOv(ov); render(true); toast('Sync is off on this device'); }; },
    selfhost: () => sheet('Run your own server', `<p class="sm">One small container serves sync and the web app.</p><pre id="dk">docker run -d --name fluidlibrary \\\n  -p 8080:8080 -v fluidlibrary:/data \\\n  ghcr.io/lin8x/fluidlibrary:latest</pre><p class="muted sm">Put it behind HTTPS (Caddy, Traefik or nginx; examples are in the repository's deploy folder), then type its address in Settings › Sync. compose.yaml, Portainer, Unraid, TrueNAS and CasaOS templates are in the repository too.</p>`, {center: true, foot: '<button class="btn ghost" data-copy="dk">Copy</button>'}),
    exportall: () => { const hs = new Set(S.hl.map(h => h.book)); if (!hs.size) return toast('No highlights yet'); const md = [...hs].filter(byId).map(id => API.call('export_notes', {book: id})).join('\n\n---\n\n'); API.download('FluidLibrary notes.md', md, 'text/markdown'); },
    exportcsv: () => { const rows = [['Title', 'Authors', 'Series', 'Number', 'Status', 'Progress', 'Rating', 'Format', 'Year', 'Publisher', 'ISBN', 'Category', 'Tags', 'Added']].concat(allBooks().map(b => [b.t, b.a, b.series ? b.series[0] : '', b.series ? b.series[1] : '', b.status, Math.round(b.prog * 100) + '%', b.rating || '', b.fmt, b.year, b.pub, b.isbn, b.genre, b.tags.join('; '), b.added.toISOString().slice(0, 10)])); API.download('FluidLibrary library.csv', rows.map(r => r.map(csvCell).join(',')).join('\n'), 'text/csv'); },
    eraseall: () => { const ov = sheet('Erase everything on this device?', `<p>This removes all ${allBooks().length} books, their files, notes, highlights and settings from this device. It can't be undone.${S.sync.on ? ' Your other devices keep their copy.' : ''}</p><label class="fld"><span>Type ERASE to confirm</span><input type="text" id="erc" autocomplete="off"></label>`, {center: true, foot: '<button class="btn ghost" data-eno>Cancel</button><button class="btn danger" data-eyes>Erase</button>'}); ov.querySelector('[data-eno]').onclick = () => closeOv(ov); ov.querySelector('[data-eyes]').onclick = async () => { if ($('#erc', ov).value.trim() !== 'ERASE') return toast('Type ERASE to confirm'); for (const b of allBooks()) await API.storage.saveBook(b.hash, undefined); if (S.sync.on) API.sync.leave(); API.call('erase'); await API.flush(); store.clear(); location.hash = ''; location.reload(); }; },
    checkupd: () => { if (API.updates.ui.updateReady) return API.updates.install(); if (UPD.info) return updPrompt(UPD.info); updCheck(true); },
    notes: () => API.openExternal('https://github.com/Lin8x/FluidLibrary/releases'),
    verify: () => API.openExternal('https://github.com/Lin8x/FluidLibrary/blob/main/docs/verify.md'),
    licenses: () => API.openExternal('https://github.com/Lin8x/FluidLibrary'),
    dysfont: () => { S.rd.font = 'Atkinson Hyperlegible'; save('rd'); toast('Reader font set to Atkinson Hyperlegible'); },
  };
}

/* ---------- updates ----------
   Like FluidMessages: check once a day while the app is open, ask once per new version in one
   clear "Update available" sheet, download with a progress bar, verify, then install. Store and
   package-manager installs are pointed at their store or command instead. */
const UPD = {busy: false, status: '', info: null};
const STORES = {play: 'Google Play', fdroid: 'F-Droid', obtainium: 'Obtainium'};
function updSet(msg, loud) { UPD.status = msg; const el = $('#updst'); if (el) el.firstChild.textContent = msg; else if (loud) toast(msg); }
async function updCheck(manual) {
  if (UPD.busy || (!API.isTauri && !manual)) return;
  if (!manual) {
    const every = S.prefs.autoCheck === 'weekly' ? 7 * 864e5 : S.prefs.autoCheck === 'manual' ? Infinity : 864e5;
    if (Date.now() - (S.prefs.updLast || 0) < every) return;
  }
  UPD.busy = true; if (manual) updSet('Checking for updates…', true);
  let i; try { i = (await API.updates.check()) || {error: "no answer"}; } catch (e) { i = {error: String(e.message || e)}; }
  UPD.busy = false; S.prefs.updLast = Date.now(); save('prefs');
  if (!API.isTauri) return updSet(i.available ? 'A new version is ready' : 'You have the latest version', manual);
  if (i.error) return updSet("Couldn't check for updates. Try again when you're online.", manual);
  if (!i.available) { UPD.info = null; return updSet('You have the latest version · checked ' + new Date().toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'}), manual); }
  UPD.info = i; updSet(`Version ${i.version} is available`, false);
  if (manual || S.prefs.updPrompted !== i.version) updPrompt(i);
}
function updPrompt(i) {
  S.prefs.updPrompted = i.version; save('prefs');
  const store = STORES[i.method], cmd = !store && i.command;
  const notes = (i.notes || '').replace(/\r/g, '').trim().slice(0, 1200);
  const ov = sheet('Update available', `<p>FluidLibrary ${esc(i.version)} is available. You have ${esc(i.current)}.</p>
    ${store ? `<p class="muted sm">You installed FluidLibrary from ${store}, so the update comes from there.</p>`
      : cmd ? `<p class="muted sm">You installed FluidLibrary with a package manager, so it updates with:</p><pre>${esc(cmd)}</pre>`
      : `<p class="muted sm">It's checked against the official release key before anything changes, and your library is backed up first.${API.isAndroid ? ' Android will ask you to confirm the install.' : ' The app restarts when it\'s done.'}</p>`}
    ${notes ? `<details><summary class="sm">What's new</summary><pre style="white-space:pre-wrap;max-height:240px;overflow:auto">${esc(notes)}</pre></details>` : ''}
    <div id="updprog" hidden><div class="bar"><i style="width:0%"></i></div><p class="muted sm" id="updpt">Downloading…</p></div>`,
    {center: true, foot: `<button class="btn ghost" data-ulater>Later</button><button class="btn pri" data-ugo>${store ? 'Open ' + store : cmd ? 'Update now' : 'Download update'}</button>`});
  ov.querySelector('[data-ulater]').onclick = () => closeOv(ov);
  ov.querySelector('[data-ugo]').onclick = async e => {
    if (store) { closeOv(ov); return API.updates.install().catch(err => toast(String(err.message || err))); }
    const go = e.currentTarget; go.disabled = true; ov.querySelector('[data-ulater]').textContent = 'Hide';
    const prog = $('#updprog', ov), bar = $('#updprog i', ov), pt = $('#updpt', ov); prog.hidden = false;
    if (cmd) pt.textContent = 'Running the update…';
    updSet('Downloading version ' + i.version + '…', false);
    try {
      await API.updates.install(p => { bar.style.width = Math.round(p) + '%'; pt.textContent = p >= 100 ? 'Checking the download…' : `Downloading… ${Math.round(p)}%`; });
      bar.style.width = '100%'; pt.textContent = API.isAndroid ? 'Verified. Confirm the install in the window Android shows.' : 'Done';
      updSet('Update verified and ready to install', false);
      go.disabled = false; go.textContent = API.isAndroid ? 'Install' : 'Close'; go.onclick = () => API.isAndroid ? API.updates.install().catch(err => toast(String(err.message || err))) : closeOv(ov);
    } catch (err) {
      const m = String(err.message || err);
      go.disabled = false; go.textContent = 'Try again';
      if (/Allow FluidLibrary to install/.test(m)) { pt.textContent = 'Allow FluidLibrary to install apps on the screen Android opened, then come back. The install continues on its own.'; UPD.resume = () => go.click(); }
      else { pt.textContent = "Couldn't update: " + m; updSet("Couldn't update: " + m, false); }
    }
  };
}
document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (UPD.resume) { const f = UPD.resume; UPD.resume = null; setTimeout(f, 400); } else updCheck(false); });
setInterval(() => updCheck(false), 3600e3);

/* ---------- start ---------- */
app().innerHTML = shellHTML();
watchShape();
loadData();
applyLibOpen(); applyLook(); syncState(); route();
addEventListener('hashchange', route);
API.sync.start(afterSync);
API.updates.registerServiceWorker();
rxStart();
setTimeout(() => updCheck(false), 8000);
API.updates.savePrefs({channel: S.prefs.channel});
API.updates.ui.onReady = () => toast('A new version of FluidLibrary is ready', 'Reload', () => API.updates.install());
// Files opened with the app (PWA file handler).
if ('launchQueue' in window) window.launchQueue.setConsumer(async p => { if (p.files && p.files.length) importFiles(await Promise.all(p.files.map(h => h.getFile()))); });
