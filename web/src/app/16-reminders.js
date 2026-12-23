/* ---------- reading reminders ---------- */
// Any number of reminders, each with a When (set times, random times inside a window, or around when
// you usually read), the days, and a What to read. The rules for which book and which moment, and the
// notifications themselves, are in lib/reminders.ts; this is the settings screen, the editor, and the
// moments the plan is worked out again. Settings are per device, so each device has its own reminders.
const RM = API.reminders;
const DAYN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const rxNew = (o = {}) => Object.assign({id: 'r' + uid(), on: true, mode: 'fixed', times: ['21:00'], from: '09:00', to: '21:00', count: 1, days: [0, 1, 2, 3, 4, 5, 6], what: 'auto', book: null, cat: ''}, o);
// Earlier versions could save one reminder, though it was never sent: keep it as the first in the list.
if (!S.rem.items) {
  const o = S.rem;
  S.rem = {on: !!o.on, skip: true, streak: o.streak !== false, style: o.style || 'gentle', quietFrom: o.quietFrom || '23:00', quietTo: o.quietTo || '07:00', pause: null,
    items: [rxNew({id: 'r1', mode: o.mode || 'fixed', times: o.times || ['21:30'], from: o.from || '09:00', to: o.to || '21:00', count: o.count || 1, days: o.days || [0, 1, 2, 3, 4, 5, 6]})]};
}
const RX = {perm: 'granted', soon: null, started: false};

const rxMin = t => RM.mins(t);
const rxTime = t => new Date(2026, 0, 1, 0, rxMin(t)).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
const rxQuiet = t => RM.isQuiet(rxMin(t), S.rem);
const rxWinBad = i => rxMin(i.to) <= rxMin(i.from);
const rxCtx = () => { const st = stats(); return {books: allBooks(), sessions: API.call('list', {kind: 'session'}).filter(x => x.counted !== false), goal: S.goal, todayMinutes: Math.round(st.today_minutes || 0), streak: st.streak || 0}; };
const rxUsual = () => { const u = RM.usualTime(API.call('list', {kind: 'session'}).filter(x => !x.manual), S.rem); return {known: u != null, t: RM.hhmm(u ?? RM.USUAL_DEFAULT)}; };
const rxPaused = () => !!S.rem.pause && new Date(S.rem.pause) > new Date();
function rxDays(d) {
  const k = [...d].sort().join('');
  return k === '0123456' ? 'Every day' : k === '12345' ? 'Weekdays' : k === '06' ? 'Weekends' : k === '' ? 'No days' : [1, 2, 3, 4, 5, 6, 0].filter(x => d.includes(x)).map(x => DAYN[x].slice(0, 3)).join(', ');
}
const rxWhen = i => i.mode === 'fixed' ? [...i.times].sort().map(rxTime).join(', ') : i.mode === 'random' ? `${i.count === 1 ? 'Once' : i.count === 2 ? 'Twice' : i.count + ' times'} at random, ${rxTime(i.from)} to ${rxTime(i.to)}` : `Around ${rxTime(rxUsual().t)}, when you usually read`;
const rxDayName = d => { const n = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 7 ? DAYN[d.getDay()] : d.toLocaleDateString([], {month: 'short', day: 'numeric'}); };

const rxWhat = i => { const b = i.what === 'book' && byId(i.book); return i.what === 'auto' ? 'Whatever fits' : i.what === 'current' ? 'The book you\'re reading' : i.what === 'new' ? `A new book${i.cat ? ' · ' + i.cat : ''}` : b ? b.t + (b.status === 'finished' ? ' (finished, so whatever fits)' : '') : 'Whatever fits (that book is gone)'; };
// The notification a reminder would show right now, for the preview and Send a test.
function rxEntry(i) {
  const c = rxCtx(), l = RM.choices(i, c.books), o = {left: S.goal.type === 'minutes' ? Math.max(0, S.goal.amount - c.todayMinutes) : 0, streak: c.streak};
  const p = i.what === 'new' && !l.length ? Object.assign(RM.words(undefined, S.rem.style), {body: 'Nothing unread in your library. Time to add a book?'}) : RM.words(l[0], S.rem.style, o);
  return Object.assign(p, {id: 'test@' + Date.now(), at: Date.now(), local: '', rnd: false, alt: i.what === 'new' ? l.slice(1, 6).map(b => RM.words(b, S.rem.style, o)) : []});
}
const rxCard = i => { const e = rxEntry(i), b = e.book && byId(e.book);
  return `<div class="notif rxn">${b ? cover(b, 'xs') : `<span class="ic">${ico('bell', 18)}</span>`}<div class="grow"><b class="sm">${esc(e.title)}</b><div class="sm">${esc(e.body)}</div><small class="rxacts"><span>${esc(e.go)}</span>${e.alt.length ? '<span>Another one</span>' : ''}<span>In an hour</span><span>Not today</span></small></div></div>`; };

/* ---- the plan: worked out again whenever something it depends on changes ---- */
function rxPlanNow() {
  clearTimeout(RX.soon); RX.soon = null;
  const c = rxCtx(), r = S.rem, clear = !r.on || rxPaused() || (r.skip && RM.goalMet(c));
  RM.schedule(RM.plan(r, c), clear).catch(e => console.warn('reminders', e));
}
function rxPlan() { if (RX.started && !RX.soon) RX.soon = setTimeout(rxPlanNow, 1500); }
API.onWrite(rxPlan); // reading, finishing or removing a book
document.addEventListener('visibilitychange', () => { if (!RX.started) return; if (document.hidden) return rxPlanNow(); rxPlan(); rxPerm(); });
setInterval(rxPlan, 3600e3); // a new day, with the app left open
async function rxPerm(ask) {
  let p; try { p = await RM.permission(ask); } catch { p = 'granted'; }
  if (p !== RX.perm) { RX.perm = p; rxRedraw(); }
  return p;
}
// Turning reminders on asks for permission right then, not when the app starts.
async function rxAsk() { if (await rxPerm(true) === 'denied') toast('Notifications are blocked, so reminders can\'t show'); }
function rxStart() {
  RX.started = true;
  RM.start(a => {
    if (a.action === 'read') { while ($('#layer > .ov')) closeOv(); const b = a.book && byId(a.book); if (b && !(R.el && R.b && R.b.id === b.id)) { if (R.el) closeReader(true); openRead(b.id); } else if (!b) go('library'); return; }
    if (a.action === 'later') toast('Reminding you again in an hour');
    if (a.action === 'skip') toast('No more reminders today');
    rxPlanNow();
  }).catch(e => console.warn('reminders', e));
  rxPerm(); rxPlan();
}

/* ---- summaries on Home, Goals & stats and Settings ---- */
function nextReminder() {
  if (!S.rem.on) return 'Reminders are off';
  if (rxPaused()) return `Reminders are paused until ${rxDayName(new Date(S.rem.pause)).replace('Tomorrow', 'tomorrow')}`;
  const n = RM.plan(S.rem, rxCtx())[0];
  if (!n) return S.rem.items.length ? 'No reminders coming up' : 'No reminders yet';
  const day = rxDayName(new Date(n.at));
  return n.rnd ? `${day}, at a random time` : `${day} at ${rxTime(n.local.slice(11))}`;
}
const rxSw = (f, on, label, sub = '', id = '') => `<label class="row"><span class="grow">${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" class="sw" data-rxf="${f}" ${id ? `data-id="${id}"` : ''} ${on ? 'checked' : ''}></label>`;
const rxRow = i => { const b = i.what === 'book' ? byId(i.book) : null, bad = i.mode === 'fixed' && i.times.every(t => rxQuiet(t));
  return `<div class="row rxrow ${i.on ? '' : 'off'}"><button class="rxmain" data-rx="edit" data-id="${i.id}" aria-label="Edit reminder: ${esc(rxWhen(i))}">${b ? cover(b, 'xs') : `<span class="rxic">${ico({auto: 'spark', current: 'book', new: 'plus', book: 'book'}[i.what], 18)}</span>`}<span class="grow"><b>${esc(rxWhen(i))}</b><small>${esc(rxDays(i.days))} · ${esc(rxWhat(i))}</small>${bad ? '<small class="errc">Inside quiet hours, so it won\'t go off</small>' : ''}</span></button><input type="checkbox" class="sw" data-rxf="item" data-id="${i.id}" ${i.on ? 'checked' : ''} aria-label="This reminder on or off"></div>`; };
const rxNote = () => RX.perm === 'denied' ? `<div class="banner rxban">${ico('bell')}<div class="grow sm">Notifications are blocked for FluidLibrary, so reminders can't show. ${API.isAndroid && API.isTauri ? 'Allow them in your phone\'s settings.' : 'Allow them in your browser\'s settings for this site.'}</div>${API.isAndroid && API.isTauri ? '<button class="btn sm" data-rx="syset">Open settings</button>' : ''}</div>`
  : RX.perm === 'prompt' ? `<div class="banner rxban">${ico('bell')}<div class="grow sm">FluidLibrary needs your permission to send notifications.</div><button class="btn sm" data-rx="allow">Allow</button></div>`
  : RX.perm === 'unsupported' ? `<div class="banner rxban">${ico('bell')}<div class="grow sm">This browser can't show notifications. On an iPhone or iPad, add FluidLibrary to your Home Screen first.</div></div>` : '';
function rxBody() {
  const r = S.rem, paused = r.pause && new Date(r.pause) > new Date();
  const top = group('', rxSw('on', r.on, '<b>Reading reminders</b>', r.on ? `Next: ${esc(nextReminder())}` : 'All reminders are off. Nothing will be sent.'));
  if (!r.on) return top;
  return top + rxNote() + group('Your reminders', (r.items.map(rxRow).join('') || '<p class="muted sm">No reminders yet. Add one to get a nudge to read.</p>') + `<div class="rxadd"><button class="btn sm" data-rx="add">${ico('plus', 16)}Add a reminder</button><button class="btn sm ghost" data-rx="${paused ? 'resume' : 'pause'}">${ico(paused ? 'play' : 'pause', 16)}${paused ? 'Resume now' : 'Pause'}</button></div>`) +
    group('For every reminder', rxSw('skip', r.skip, 'Skip once I hit today\'s goal') + rxSw('streak', r.streak, 'Streak at risk', 'One extra nudge at 8 PM if you haven\'t read that day') +
      `<div class="row"><span class="grow">Quiet hours<small>No reminders between these times</small></span><span class="rxq"><input type="time" value="${r.quietFrom}" data-rxf="quietFrom" aria-label="Quiet from"><span>to</span><input type="time" value="${r.quietTo}" data-rxf="quietTo" aria-label="Quiet until"></span></div>` +
      `<div class="row"><span class="grow">Tone</span>${seg('rxstyle', [['gentle', 'Gentle'], ['coach', 'Motivating'], ['book', 'Just the book']], r.style)}</div>`) +
    `<p class="muted sm">${RM.whileClosed ? 'Reminders come even when the app is closed. Android may send one a few minutes late to save battery.' : API.isTauri ? 'On a computer, reminders show while FluidLibrary is open, minimized or not.' : 'In a browser, reminders show while FluidLibrary is open in a tab. The Android app can remind you any time.'} Each device has its own reminders.</p>`;
}
function remSheet() {
  const ov = sheet('Reading reminders', `<div class="rxset">${rxBody()}</div>`, {onClose: () => render(true)});
  ov.classList.add('rxov'); rxPerm(); return ov;
}
const rxRedraw = () => { $$('.rxset').forEach(e => { e.innerHTML = rxBody(); }); };
const rxSaved = () => { save('rem'); rxRedraw(); rxPlanNow(); };

/* ---- add or change one reminder ---- */
function rxEdit(item, isNew) {
  const e = clone(item); let q = '';
  const cats = [...new Set(allBooks().filter(b => b.status === 'unread').map(b => b.genre))].sort();
  const what = (v, ic, l, sub) => `<label class="rxopt ${e.what === v ? 'on' : ''}"><input type="radio" name="rxwhat" value="${v}" data-rxe="what" ${e.what === v ? 'checked' : ''}>${ico(ic, 20)}<span class="grow"><b>${l}</b><small>${sub}</small></span></label>`;
  const found = () => { const l = allBooks().filter(b => b.status !== 'finished' && b.prog < 1 && (b.t + ' ' + b.a).toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.prog - a.prog).slice(0, 5);
    return l.map(b => `<button class="rxbk" data-rx="pick" data-id="${b.id}">${cover(b, 'xs')}<span class="grow"><b>${esc(b.t)}</b><small>${esc(b.a)}${b.prog ? ' · ' + Math.round(b.prog * 100) + '%' : ' · not started'}</small></span></button>`).join('') || '<p class="muted sm">No unfinished book matches that.</p>'; };
  const problem = () => !e.days.length ? 'Pick at least one day.' : e.mode === 'fixed' && !e.times.filter(Boolean).length ? 'Add a time.' : e.mode === 'random' && rxWinBad(e) ? 'The window has to end later than it starts.' : e.what === 'book' && !e.book ? 'Pick a book.' : '';
  const quiet = () => e.mode === 'fixed' && e.times.some(t => t && rxQuiet(t)) ? `Quiet hours are ${rxTime(S.rem.quietFrom)} to ${rxTime(S.rem.quietTo)}, so a time inside them won't go off.` : '';
  const body = () => { const bk = e.what === 'book' && e.book && byId(e.book);
    return `<h3>When</h3>${seg('rxmode', [['fixed', 'Set times'], ['random', 'Random'], ['smart', 'When I usually read']], e.mode, true)}
    ${e.mode === 'fixed' ? `<div class="rxtimes">${e.times.map((t, n) => `<span><input type="time" value="${t}" data-rxe="time" data-n="${n}" aria-label="Time ${n + 1}">${e.times.length > 1 ? `<button class="ib" data-rx="deltime" data-n="${n}" aria-label="Remove ${rxTime(t)}">${ico('x', 16)}</button>` : ''}</span>`).join('')}<button class="btn sm ghost" data-rx="addtime">${ico('plus', 16)}Add a time</button></div>` : ''}
    ${e.mode === 'random' ? `<div class="rxwin"><label class="fld"><span>Between</span><input type="time" value="${e.from}" data-rxe="from"></label><label class="fld"><span>and</span><input type="time" value="${e.to}" data-rxe="to"></label></div><div class="row"><span class="grow">Times a day</span>${seg('rxcount', [[1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']], e.count)}</div><p class="muted sm">A different time every day, kept as a surprise.</p>` : ''}
    ${e.mode === 'smart' ? `<p class="muted sm" style="margin-top:10px">${rxUsual().known ? `Right now that's around ${rxTime(rxUsual().t)}.` : `Until there's enough reading to go by, that's ${rxTime(rxUsual().t)}.`} It's worked out on your device from your reading history and moves when your habits do.</p>` : ''}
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
    <h3>Preview</h3><div data-rxprev>${rxCard(e)}</div>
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
      if (f === 'cat') { e.cat = t.value; $('[data-rxprev]', ov).innerHTML = rxCard(e); return; }
      if (f === 'what') { e.what = t.value; draw(); } },
    addtime: () => { e.times.push('12:30'); draw(); }, deltime: d => { e.times.splice(+d.n, 1); draw(); },
    day: d => { const n = +d.n; e.days = e.days.includes(n) ? e.days.filter(x => x !== n) : [...e.days, n]; draw(); },
    pick: d => { e.book = d.id; draw(); }, unpick: () => { e.book = null; q = ''; draw(); $('[data-rxe="q"]', ov).focus(); },
    test: async () => { if (await rxPerm(true) !== 'granted') return toast('Notifications are blocked, so the test can\'t show'); try { await RM.show(rxEntry(e)); } catch (x) { toast("Couldn't show it: " + (x.message || x)); } },
    del: () => { const l = S.rem.items, at = l.findIndex(x => x.id === e.id), gone = l.splice(at, 1)[0]; closeOv(ov); rxSaved(); toast('Reminder deleted', 'Undo', () => { S.rem.items.splice(at, 0, gone); rxSaved(); }); },
    save: () => { const p = problem(); if (p) { msg(p); const sb = ov.querySelector('.body'), m = $('[data-rxmsg]', ov); sb.scrollTop += m.getBoundingClientRect().top - sb.getBoundingClientRect().top - sb.clientHeight / 2; return; }
      e.times = [...new Set(e.times.filter(Boolean))].sort(); if (!e.times.length) e.times = ['21:00']; e.on = true;
      const at = S.rem.items.findIndex(x => x.id === e.id); if (at < 0) S.rem.items.push(e); else S.rem.items[at] = e;
      const was = S.rem.on; S.rem.on = true; closeOv(ov); rxSaved(); if (!$('.rxov')) render(true); rxAsk();
      toast(was ? 'Reminder saved' : 'Reminder saved, and reminders are on again'); },
  };
  return ov;
}

/* ---- events ---- */
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-rx], .seg button'); if (!t) return;
  const ov = t.closest('.ov'), sg = t.parentElement.dataset.seg || '';
  if (sg.startsWith('rx')) { ev.stopPropagation(); if (sg === 'rxstyle') { S.rem.style = t.dataset.v; return rxSaved(); } return ov._rx.seg(sg, t.dataset.v); }
  const a = t.dataset.rx; if (!a) return; ev.stopPropagation();
  if (a === 'add') return rxEdit(rxNew(), true);
  if (a === 'edit') return rxEdit(S.rem.items.find(i => i.id === t.dataset.id));
  if (a === 'allow') return rxAsk();
  if (a === 'syset') return RM.openSettings();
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
  rxSaved(); if (f === 'on' && t.checked) rxAsk();
  const sel = `[data-rxf="${f}"]${t.dataset.id ? `[data-id="${t.dataset.id}"]` : ''}`, again = ($('.rxov') || document).querySelector(sel); again && again.focus({preventScroll: true});
}, true);


/* ---- from a book: "Remind me to read this" ---- */
const rxHas = b => S.rem.items.find(i => i.what === 'book' && i.book === b.id);
const rxForBook = b => rxHas(b) ? rxEdit(rxHas(b)) : rxEdit(rxNew({what: 'book', book: b.id}), true);
