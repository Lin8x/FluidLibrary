/* ---------- set your place and your reading time by hand (mockup round 10) ---------- */
// Your place can move anywhere, back or forward: pages you skipped past, or a book started in print.
// Time spent reading can be added or taken off with − and +, typed exactly, and put on the day or days you read.
// Time you add is a reading session marked manual; counted: false keeps it on the book only, out of goals and stats.
const PE_PACE = b => b.fmt === 'CBZ' ? .4 : readMin(b) / Math.max(1, b.pages); // minutes a page at a usual pace
const isoDay = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const isoNoon = iso => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, 12).getTime(); };
const todayIso = () => isoDay(Date.now());
const agoIso = n => { const d = new Date(); d.setDate(d.getDate() - n); return isoDay(d.getTime()); };
const peDay = iso => { if (iso === todayIso()) return 'Today'; if (iso === agoIso(1)) return 'Yesterday'; const d = new Date(isoNoon(iso)); return d.toLocaleDateString(undefined, {weekday: 'short', month: 'short', day: 'numeric', ...(d.getFullYear() !== new Date().getFullYear() ? {year: 'numeric'} : {})}); };
const fmtSigned = m => (m > 0 ? '+' : m < 0 ? '−' : '') + fmtMin(Math.abs(m));
const peSessions = b => API.call('list', {kind: 'session', book: b.id});
const peTotal = b => peSessions(b).reduce((s, x) => s + (x.minutes || 0), 0);
const pePage = b => Math.round(b.pages * b.prog);
// Chapters to jump to, as [name, fraction where it starts]. Text books only (by words); none for comics.
function peChapters(b) {
  if (b.fmt === 'CBZ' || !b.chapters.length) return [];
  const tot = b.chapters.reduce((a, x) => a + (x || 0), 0); if (!tot) return [];
  const before = i => b.chapters.slice(0, i).reduce((a, x) => a + (x || 0), 0) / tot;
  const named = (b.toc || []).filter(x => (x.depth || 0) === 0 && x.chapter != null && !x.page);
  const list = named.length ? named.map(x => [x.title || 'Chapter ' + (x.chapter + 1), before(x.chapter)]) : b.chapters.map((_, i) => ['Part ' + (i + 1), before(i)]);
  return list.filter((x, i, a) => i === 0 || x[1] > a[i - 1][1]).slice(0, 300);
}
// The reader's place for a fraction of the book: a page for comics and original pages, a chapter and word for text.
function peLocator(b, f) {
  const loc = {};
  if (b.fmt === 'CBZ') return {page: Math.round(f * Math.max(0, b.pages - 1))};
  if (b.fmt === 'PDF') { loc.opage = Math.round(f * Math.max(0, b.pages - 1)); loc.ch = Math.floor(loc.opage / 10); }
  const cw = b.chapters, tot = cw.reduce((a, x) => a + (x || 0), 0);
  if (tot) { let want = f * tot, i = 0; while (i < cw.length - 1 && want >= (cw[i] || 0)) { want -= cw[i] || 0; i++; } loc.ch = i; loc.w = Math.max(0, Math.floor(want)); }
  return loc;
}

/* ----- the book page parts ----- */
function progBlock(b) {
  const tot = peTotal(b);
  return `<div class="peblock"><button class="pebar" data-act7="prog" data-id="${b.id}" aria-label="Change your place in the book. Now ${Math.round(b.prog * 100)}%"><div class="bar" style="height:7px"><i style="width:${b.prog * 100}%"></i></div></button>
    <div class="pemeta"><span class="sm muted grow">${progLine(b)}${tot > 0 ? ` · ${fmtMin(tot)} read` : ''}</span><button class="btn sm ghost" data-act7="prog" data-id="${b.id}">${ico('edit', 15)}${b.prog ? 'Edit progress' : 'Already started? Set your place'}</button></div></div>`;
}
const peShown = {};
function historyCard(b) {
  const log = peSessions(b).sort((x, y) => y.start - x.start), tot = log.reduce((s, x) => s + (x.minutes || 0), 0), all = peShown[b.id], list = all ? log : log.slice(0, 10);
  const row = x => `<button class="row pehist" data-act7="entry" data-id="${b.id}" data-e="${esc(x.id)}"><span class="grow">${peDay(isoDay(x.start))}<small>${x.manual ? `<span class="pill ${x.minutes < 0 ? '' : 'acc'}">${x.minutes < 0 ? 'Taken off by you' : 'Added by you'}</span>` : esc(DEV[x.device] || 'This device')}${x.counted === false ? ' · not counted in goals' : ''}</small></span><b>${x.manual ? fmtSigned(Math.round(x.minutes || 0)) : fmtMin(Math.max(1, Math.round(x.minutes || 0)))}</b>${ico('edit', 15)}</button>`;
  return `<div class="secthead"><h2>Reading history</h2><span class="muted sm">${log.length ? fmtMin(Math.max(0, tot)) + ' in all' : ''}</span><span class="grow"></span><button class="btn sm ghost" data-act7="addtime" data-id="${b.id}">${ico('plus', 15)}Add time</button></div>
  <div class="card" style="padding:4px 16px">${log.length ? list.map(row).join('') + (log.length > list.length ? `<button class="btn sm ghost" data-act7="allhist" data-id="${b.id}" style="margin:10px 0">Show all ${log.length}</button>` : '') : `<p class="muted sm" style="margin:12px 0">No reading yet. If you read some of this somewhere else, add the time so your stats and goals know.</p>`}</div>`;
}

/* ----- time amount control: − / typed number / + ----- */
// Signed amounts (a change, a day) are typed in minutes and may go below zero; totals are hours and minutes.
const peAmt = (key, v, label, signed) => `<div class="peamt" role="group" aria-label="${label}"><button class="ib" data-pstep="${key}" data-d="-5" aria-label="5 minutes less">−</button>
  <span class="pehm">${signed ? `<input type="number" inputmode="numeric" value="${v}" data-pnum="${key}:s" aria-label="${label} in minutes"><i>min</i>` : `<input type="number" inputmode="numeric" min="0" value="${Math.trunc(v / 60)}" data-pnum="${key}:h" aria-label="${label} hours"><i>h</i><input type="number" inputmode="numeric" min="0" value="${v % 60}" data-pnum="${key}:m" aria-label="${label} minutes"><i>min</i>`}</span>
  <button class="ib" data-pstep="${key}" data-d="5" aria-label="5 minutes more">+</button></div>`;
const peVal = row => { const s = row.querySelector('[data-pnum$=":s"]'); if (s) return Math.round(+s.value || 0); return (+row.querySelector('[data-pnum$=":h"]').value || 0) * 60 + (+row.querySelector('[data-pnum$=":m"]').value || 0); };

/* ----- the days you read: one day, or several picked on a calendar ----- */
function peDays(st) {
  const cal = () => {
    const [y, m] = st.cal, first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), lead = (first.getDay() + 6) % 7, t = todayIso(), now = new Date();
    const cells = Array(lead).fill('<i></i>').concat(Array.from({length: n}, (_, i) => { const iso = isoDay(new Date(y, m, i + 1).getTime()); return `<button data-pday="${iso}" class="${st.days[iso] != null ? 'on' : ''} ${iso === t ? 'today' : ''}" ${iso > t ? 'disabled' : ''} aria-pressed="${st.days[iso] != null}" aria-label="${peDay(iso)}">${i + 1}</button>`; }));
    return `<div class="pecal"><div class="pecalh"><button class="ib" data-pcal="-1" aria-label="Previous month">${ico('chevl', 18)}</button><b>${first.toLocaleDateString(undefined, {month: 'long', year: 'numeric'})}</b><button class="ib" data-pcal="1" aria-label="Next month" ${y === now.getFullYear() && m === now.getMonth() ? 'disabled' : ''}>${ico('chevr', 18)}</button></div>
      <div class="pecalg">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(d => `<small>${d}</small>`).join('')}${cells.join('')}</div></div>`;
  };
  const picked = Object.keys(st.days).sort();
  return `<div class="pesub"><b>When did you read it?</b>${seg('pwhen', [['today','Today'],['day','One day'],['days','Several days']], st.when, true)}
    ${st.when === 'day' ? `<label class="fld" style="margin-top:10px"><span>Day</span><input type="date" value="${st.day}" max="${todayIso()}" data-pdate></label>` : ''}
    ${st.when === 'days' ? `${cal()}${picked.length ? `<div class="pedays">${picked.map(iso => `<div class="row"><span class="grow">${peDay(iso)}</span>${peAmt('d:' + iso, st.days[iso], peDay(iso), true)}<button class="ib" data-pday="${iso}" aria-label="Remove ${peDay(iso)}">${ico('x', 16)}</button></div>`).join('')}
      <div class="pesplit"><span class="sm muted grow">${st.split ? `Split evenly over ${picked.length} day${picked.length > 1 ? 's' : ''}` : 'Your own amount for each day'} · ${fmtSigned(st.chg)} in all</span>${st.split ? '' : `<button class="btn sm ghost" data-pact="split">Split evenly again</button>`}</div></div>` : '<p class="sm muted">Tap the days you read. The time is split evenly, and you can change any day.</p>'}` : ''}
    ${sw('pe.count', st.count, 'Count toward goals, streaks and stats', 'Turn off for time you only want on this book')}</div>`;
}
function peSplit(st) {
  const ks = Object.keys(st.days).sort(); if (!ks.length) return;
  const each = Math.trunc(st.chg / ks.length), rest = st.chg - each * ks.length;
  ks.forEach((k, i) => { st.days[k] = each + (i === ks.length - 1 ? rest : 0); });
}

/* ----- Edit progress: your place, the time, and the days ----- */
function progressSheet(b, o = {}) {
  const T0 = Math.round(peTotal(b)), was = pePage(b), pace = PE_PACE(b), chs = peChapters(b);
  const st = {page: was, chg: o.timeOnly ? 30 : 0, touched: !!o.timeOnly, when: 'today', day: agoIso(1), days: {}, split: true, count: true, cal: [new Date().getFullYear(), new Date().getMonth()]};
  const sub = () => `${Math.round(st.page / b.pages * 100)}%${st.page >= b.pages ? ' · finished' : ''}`;
  const head = () => st.page ? `Page ${st.page} of ${b.pages}` : 'Not started';
  const body = () => {
    const d = st.page - was, suggest = Math.round(Math.max(0, d) * pace);
    return `${o.start ? `<div class="pehint">${ico('book', 18)}<span>Started <b>${esc(b.t)}</b> in print or in another app? Set the page you're on, then add the time you've already spent.</span></div>` : ''}
    ${o.timeOnly ? '' : `<div class="pesec"><div class="pehead"><b>Where you are</b><span class="muted sm">Move anywhere, back or forward</span></div>
      <div class="peread"><b data-pr="page">${head()}</b><span class="muted sm" data-pr="sub">${sub()}</span></div>
      <div class="peslide" style="--was:${was / b.pages * 100}%"><input type="range" min="0" max="${b.pages}" step="1" value="${st.page}" data-pslide aria-label="Page"><span class="pewas" title="Where you were: page ${was}"></span></div>
      <div class="pectl"><div class="peamt"><button class="ib" data-ppage="-1" aria-label="One page back">−</button><span class="pehm"><input type="number" min="0" max="${b.pages}" value="${st.page}" data-pnum="page" aria-label="Page"><i>of ${b.pages}</i></span><button class="ib" data-ppage="1" aria-label="One page forward">+</button></div>
        <span class="vnum2 pepct"><input type="number" min="0" max="100" value="${Math.round(st.page / b.pages * 100)}" data-pnum="pct" aria-label="Percent"><i>%</i></span></div>
      <div class="pequick"><button class="btn sm ghost" data-pgo="0">Beginning</button>${was > 0 && was < b.pages ? `<button class="btn sm ghost" data-pgo="${was}">${ico('undo', 14)}Where it was (p. ${was})</button>` : ''}<button class="btn sm ghost" data-pgo="${b.pages}">${ico('check', 14)}Finished</button>
        ${chs.length > 1 ? `<select data-pch aria-label="Go to a chapter" style="width:auto;max-width:100%;height:32px;padding:0 10px;font-size:13px"><option value="">Go to a chapter…</option>${chs.map(([n, f]) => `<option value="${f}">${esc(n.length > 60 ? n.slice(0, 58) + '…' : n)}</option>`).join('')}</select>` : ''}</div>
      <p class="sm pedelta ${d < 0 ? 'back' : ''}" data-pr="delta">${d === 0 ? 'Same place as before.' : d > 0 ? `${d} page${d > 1 ? 's' : ''} ahead of where you were.` : `${-d} page${d < -1 ? 's' : ''} back. Your time stays as it is unless you take some off below.`}</p></div>`}
    <div class="pesec"><div class="pehead"><b>Time spent reading</b><span class="muted sm">${T0 > 0 ? fmtMin(T0) + ' so far' : 'None yet'}</span></div>
      <div class="pegrid"><span class="pel">${o.timeOnly ? 'Add' : 'Change'}<small>${st.chg > 0 ? 'Adds ' + fmtMin(st.chg) : st.chg < 0 ? 'Takes off ' + fmtMin(-st.chg) : 'No change'}</small></span>${peAmt('chg', st.chg, 'Change', true)}
        <span class="pel">New total<small>Type it if you know it</small></span>${peAmt('tot', Math.max(0, T0 + st.chg), 'New total')}</div>
      ${!o.timeOnly && d > 0 && suggest !== st.chg ? `<div class="pesug">${ico('timer', 16)}<span class="grow sm">${d} pages is about <b>${fmtMin(suggest)}</b> at a usual pace</span><button class="btn sm" data-pact="suggest">Use ${fmtMin(suggest)}</button></div>` : ''}
      ${st.chg ? peDays(st) : ''}</div>`;
  };
  const ov = sheet(o.timeOnly ? 'Add reading time' : o.start ? 'Catch up on this book' : 'Edit progress', '<div id="peb"></div>', {center: true, foot: `<button class="btn ghost" data-pact="cancel">${o.start ? 'Skip' : 'Cancel'}</button><button class="btn pri" data-pact="save">Save</button>`, onClose: () => { if (o.after && !ov._saved) o.after(); }});
  ov.classList.add('peov');
  const box = ov.querySelector('#peb');
  // Redraw everything but keep the field being typed in (the same node, so the caret and typing carry on).
  const draw = () => { const a = document.activeElement, k = a && box.contains(a) && a.dataset && (a.dataset.pnum || (a.dataset.pslide != null && 'slide'));
    box.innerHTML = body();
    if (k) { const n = k === 'slide' ? box.querySelector('[data-pslide]') : box.querySelector(`[data-pnum="${k}"]`); if (n) { n.replaceWith(a); a.focus({preventScroll: true}); } } };
  // Moving forward suggests time at a usual pace until you set the time yourself; moving back never takes time off by itself.
  const setPage = p => { st.page = Math.max(0, Math.min(b.pages, Math.round(p))); if (!st.touched) { st.chg = Math.round(Math.max(0, st.page - was) * pace); if (st.split) peSplit(st); } };
  const setChg = v => { st.chg = Math.round(v); if (!o.timeOnly) st.chg = Math.max(-Math.max(0, T0), st.chg); st.touched = true; if (st.split) peSplit(st); };
  const sumDays = () => { st.chg = Object.values(st.days).reduce((s, x) => s + x, 0); st.touched = true; };
  draw();
  ov.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.pslide != null) { setPage(+t.value); box.querySelector('[data-pr="page"]').textContent = head(); box.querySelector('[data-pr="sub"]').textContent = sub(); box.querySelector('[data-pnum="page"]').value = st.page; box.querySelector('[data-pnum="pct"]').value = Math.round(st.page / b.pages * 100); return; }
    const k = t.dataset.pnum; if (!k || t.value === '' || t.value === '-') return;
    const v = +t.value, row = t.closest('.peamt');
    if (k === 'page') setPage(v);
    else if (k === 'pct') setPage(v / 100 * b.pages);
    else if (k.startsWith('chg')) setChg(peVal(row));
    else if (k.startsWith('tot')) setChg(Math.max(0, peVal(row)) - T0);
    else if (k.startsWith('d:')) { st.days[k.slice(2, 12)] = peVal(row); st.split = false; sumDays(); }
    draw();
  });
  ov.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.pslide != null) return draw();
    if (t.dataset.pnum === 'page') t.value = st.page; // tidy a typed number that went past the ends
    if (t.dataset.pnum === 'pct') t.value = Math.round(st.page / b.pages * 100);
    if (t.dataset.pch != null && t.value) { setPage(+t.value * b.pages); draw(); }
    if (t.dataset.pdate != null) st.day = t.value && t.value <= todayIso() ? t.value : st.day;
    if (t.dataset.sw === 'pe.count') { e.stopPropagation(); st.count = t.checked; }
  });
  ov.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || (!box.contains(t) && !t.dataset.pact)) return;
    if (t.dataset.ppage) { setPage(st.page + +t.dataset.ppage); return draw(); }
    if (t.dataset.pgo != null) { setPage(+t.dataset.pgo); return draw(); }
    if (t.dataset.pstep) { const k = t.dataset.pstep, d = +t.dataset.d;
      if (k === 'chg') setChg(st.chg + d); else if (k === 'tot') setChg(Math.max(0, T0 + st.chg + d) - T0);
      else if (k.startsWith('d:')) { st.days[k.slice(2)] += d; st.split = false; sumDays(); }
      return draw(); }
    if (t.closest('[data-seg="pwhen"]')) { st.when = t.dataset.v; if (st.when === 'days' && !Object.keys(st.days).length) { st.days[todayIso()] = 0; peSplit(st); } return draw(); }
    if (t.dataset.pcal) { let [y, m] = st.cal; m += +t.dataset.pcal; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } st.cal = [y, m]; return draw(); }
    if (t.dataset.pday) { const iso = t.dataset.pday; if (st.days[iso] != null) delete st.days[iso]; else st.days[iso] = 0; if (st.split) peSplit(st); else sumDays(); return draw(); }
    const a = t.dataset.pact;
    if (a === 'suggest') { st.chg = Math.round(Math.max(0, st.page - was) * pace); st.touched = false; if (st.split) peSplit(st); return draw(); }
    if (a === 'split') { st.split = true; peSplit(st); return draw(); }
    if (a === 'cancel') return closeOv(ov);
    if (a === 'save') save1();
  });
  function save1() {
    const before = {progress: b.status === 'finished' ? 1 : b.prog, locator: b.locator, status: b.status, finished: b.finished ? +b.finished : null, last: b.last ? +b.last : null};
    const moved = !o.timeOnly && st.page !== was;
    try {
      if (moved) { const f = st.page / b.pages; API.call('set_place', {id: b.id, fraction: f, locator: peLocator(b, f)}); }
      var parts = [];
      if (st.chg) {
        parts = st.when === 'today' ? [[todayIso(), st.chg]] : st.when === 'day' ? [[st.day, st.chg]] : Object.entries(st.days).filter(([, m]) => m);
        if (!parts.length) parts = [[todayIso(), st.chg]];
        parts = parts.map(([d, m]) => [d, m, API.call('put', {kind: 'session', patch: Object.assign({book: b.id, start: isoNoon(d), minutes: m, device: S.plat, manual: true}, st.count ? {} : {counted: false})}).id]);
      }
    } catch (err) { return toast(friendlyErr(err)); }
    ov._saved = true; closeOv(ov); loadBooks();
    const where = !moved ? '' : st.page >= b.pages ? 'Marked finished' : st.page ? `Now on page ${st.page}` : 'Back to not started';
    const time = st.chg ? `${fmtSigned(st.chg)}${parts.length > 1 ? ' over ' + parts.length + ' days' : ' ' + peDay(parts[0][0]).replace(/^(Today|Yesterday)$/, s => s.toLowerCase()).replace(/^(?!today|yesterday)/, 'on ')}` : '';
    if (o.after) o.after(); else if (!R.el) render(true);
    if (!moved && !st.chg) return;
    toast([where, time].filter(Boolean).join(' · '), 'Undo', () => {
      parts.forEach(p => API.call('delete', {kind: 'session', id: p[2]}));
      if (moved) API.call('put', {kind: 'book', id: b.id, patch: before});
      loadBooks(); if (!R.el) render(true);
    });
  }
}

/* ----- change or remove one history entry ----- */
function entrySheet(b, id) {
  const e = peSessions(b).find(x => x.id === id); if (!e) return;
  const st = {d: isoDay(e.start), m: Math.round(e.minutes || 0), nc: e.counted === false};
  const ov = sheet('Reading time', '<div id="pee"></div>', {center: true, foot: `<button class="btn ghost danger" data-pact="del">${ico('trash', 16)}Remove</button><span class="grow"></span><button class="btn pri" data-pact="save">Save</button>`});
  ov.classList.add('peov');
  const draw = () => { ov.querySelector('#pee').innerHTML = `<p class="sm muted" style="margin-top:0">${e.manual ? 'You added this.' : `Read on ${esc(DEV[e.device] ? 'your ' + DEV[e.device].toLowerCase() : 'this device')}. Change it if the time is wrong, for example when the book was left open.`}</p>
    <label class="fld"><span>Day</span><input type="date" value="${st.d}" max="${todayIso()}" data-pdate></label>
    <div class="pegrid" style="margin-top:12px"><span class="pel">Time<small>${st.m < 0 ? 'Takes time off' : 'Time read'}</small></span>${peAmt('m', st.m, 'Time', !!e.manual)}</div>
    ${sw('pe.count', !st.nc, 'Count toward goals, streaks and stats')}`; };
  draw();
  ov.addEventListener('input', ev => { const t = ev.target; if (!t.dataset.pnum || t.value === '') return; st.m = peVal(t.closest('.peamt')); if (!e.manual) st.m = Math.max(0, st.m); });
  ov.addEventListener('change', ev => { const t = ev.target; if (t.dataset.pdate != null && t.value && t.value <= todayIso()) st.d = t.value; if (t.dataset.sw === 'pe.count') { ev.stopPropagation(); st.nc = !t.checked; } });
  ov.addEventListener('click', ev => {
    const t = ev.target.closest('button'); if (!t) return;
    if (t.dataset.pstep) { st.m += +t.dataset.d; if (!e.manual) st.m = Math.max(0, st.m); return draw(); }
    const a = t.dataset.pact; if (!a) return;
    const prev = {start: e.start, minutes: e.minutes, counted: e.counted === false ? false : null};
    try {
      if (a === 'del') API.call('delete', {kind: 'session', id});
      // A different day keeps the time of day the session started.
      if (a === 'save') { const s0 = new Date(e.start), [y, m, d] = st.d.split('-').map(Number); API.call('put', {kind: 'session', id, patch: {start: st.d === isoDay(e.start) ? e.start : new Date(y, m - 1, d, s0.getHours(), s0.getMinutes()).getTime(), minutes: st.m, counted: st.nc ? false : null}}); }
    } catch (err) { return toast(friendlyErr(err)); }
    closeOv(ov); render(true);
    toast(a === 'del' ? 'Removed from the reading history' : 'Reading time updated', 'Undo', () => { if (a === 'del') API.call('restore', {kind: 'session', id}); else API.call('put', {kind: 'session', id, patch: prev}); render(true); });
  });
}

/* ----- wiring ----- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act7]'); if (!t) return;
  const b = byId(t.dataset.id); if (!b) return;
  const a = t.dataset.act7;
  if (a === 'prog') progressSheet(b);
  if (a === 'addtime') progressSheet(b, {timeOnly: true});
  if (a === 'entry') entrySheet(b, t.dataset.e);
  if (a === 'allhist') { peShown[b.id] = true; render(true); }
});
// From the reader: close it (which saves the current place and session), set the place, then open it again there.
function readerProgress() {
  const id = R.b.id; closeReader(true);
  progressSheet(byId(id), {after: () => { const b = byId(id); if (b) openReader(b, b.locator ? {loc: b.locator, msg: 'Moved to your new place'} : {}); }});
}
