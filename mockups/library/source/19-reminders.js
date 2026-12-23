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
