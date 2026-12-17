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
