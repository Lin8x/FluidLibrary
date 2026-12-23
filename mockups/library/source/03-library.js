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
