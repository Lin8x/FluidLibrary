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
    return {title: 'Bookmarks', body: head + `<div class="pad">${list.length ? [...g].filter(([id]) => byId(id)).map(([id, ms]) => `<div class="secthead" style="margin-top:8px"><h2>${esc(byId(id).t)}</h2><span class="muted sm">${ms.length}</span></div><div class="bmlist">${ms.map(m => `<div style="display:flex;gap:6px;align-items:center">${bmItem(m)}<button class="ib" data-bmmore="${m.id}" aria-label="Bookmark options">${ico('more')}</button></div>`).join('')}</div>`).join('') : `<div class="empty">${ico('bm', 40)}<h2>No bookmarks yet</h2><p class="muted">Tap the bookmark at the top of any page. It shows up here and as a ribbon on your shelf.</p></div>`}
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
    ${sw('draft.hole', d.hole, 'Tassel hole', 'Adds a cut guide on the print file')}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="savedesign">Save design</button><button class="btn" data-act="printbm">Print or export</button><button class="btn ghost" data-act="defdraft">Save and make default</button></div></div></div></div>`};
};
function printSheet(d) {
  d = d || S.draft || design(S.defDesign);
  const ov = sheet('Print or export', `<div class="row"><span class="grow">Paper</span>${seg('paper', [['letter','US Letter'],['a4','A4']], 'letter')}</div>
    <div class="row"><span class="grow">How many</span>${seg('per', [['1','1'],['4','4 per sheet'],['8','8 per sheet']], '4')}</div>
    
    <div class="printsheet" aria-label="Print preview">${[0, 1, 2, 3].map(() => bmSvg(d, 200, 600)).join('')}</div>
    <p class="muted sm">Save the design as an SVG for a print shop, or print it (choose “Save as PDF” in the print dialog for a PDF).</p>
    <pre id="svgsrc" hidden>${esc(bmSvg(d))}</pre>`, {center: true, foot: `<button class="btn ghost" data-svgsave>Save SVG</button><button class="btn pri" data-act="fakeprint">Print</button>`});
  ov.querySelector('[data-svgsave]').onclick = () => API.download((d.name || 'bookmark') + '.svg', bmSvg(d), 'image/svg+xml');
}

/* ---------- goals & stats ---------- */
const DAYS = ['S','M','T','W','T','F','S'];
views.stats = per => {
  per = per || 'week';
  const st = stats(), g = S.goal.type === 'minutes' ? S.goal.amount : 30;
  const sess = API.call('list', {kind: 'session'});
  const dayKey = ms => new Date(ms).toDateString();
  const perDay = new Map(); sess.forEach(x => perDay.set(dayKey(x.start), (perDay.get(dayKey(x.start)) || 0) + (x.minutes || 0)));
  const now = new Date(), days = Array.from({length: 7}, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + i));
  const mins = days.map(d => Math.round(perDay.get(d.toDateString()) || 0)), mx = Math.max(...mins, g) * 1.15 || 1;
  const since = {week: 7, month: 30, year: 365, all: 1e5}[per], cut = Date.now() - since * 86400000;
  const inPer = sess.filter(x => x.start >= cut), perMin = inPer.reduce((a, x) => a + (x.minutes || 0), 0);
  const heat = Array.from({length: 182}, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 181 + i), m = perDay.get(d.toDateString()) || 0; return m >= 45 ? 'l3' : m >= 20 ? 'l2' : m >= 1 ? 'l1' : ''; });
  const hours = Array(24).fill(0); inPer.forEach(x => { hours[new Date(x.start).getHours()] += x.minutes || 0; }); const hmx = Math.max(...hours, 1);
  const byGenre = new Map(); inPer.forEach(x => { const b = byId(x.book); if (b) byGenre.set(b.genre, (byGenre.get(b.genre) || 0) + (x.minutes || 0)); });
  const genres = [...byGenre].sort((a, b) => b[1] - a[1]).slice(0, 6), gtot = genres.reduce((a, x) => a + x[1], 0) || 1;
  const yearDone = st.finished_this_year || 0;
  const top = [...inPer.reduce((m, x) => m.set(x.book, (m.get(x.book) || 0) + (x.minutes || 0)), new Map())].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id]) => byId(id)).filter(Boolean);
  const today = Math.round(st.today_minutes || 0);
  return {title: 'Goals & stats', body: `<div class="ltool">${seg('per', [['week','Week'],['month','Month'],['year','Year'],['all','All time']], per)}<span class="grow"></span><button class="btn sm" data-act="goal">${ico('target', 16)}Goals</button></div>
  <div class="pad">
    <div class="cards">
      <div class="card"><div class="ringw">${ring(today / g, today + ' min', 'of ' + g)}<div><b>Today</b><div class="muted sm">${esc(goalText())}</div><div class="sm" style="margin-top:4px">${today >= g ? 'Goal reached. Nice!' : (g - today) + ' min to go'}</div></div></div></div>
      <div class="card"><div class="muted sm">Streak</div><div class="big">${ico('flame', 26)} ${st.streak} day${st.streak === 1 ? '' : 's'}</div><div class="muted sm" style="margin-top:6px">Best: ${st.best_streak} day${st.best_streak === 1 ? '' : 's'}</div></div>
      <div class="card"><div class="muted sm">${now.getFullYear()} books</div><div class="big">${yearDone} / ${S.goal.yearly}</div><div class="bar" style="margin-top:10px;height:7px"><i style="width:${Math.min(100, yearDone / S.goal.yearly * 100)}%"></i></div><div class="muted sm" style="margin-top:6px">${Math.max(0, S.goal.yearly - yearDone)} to go</div></div>
      <div class="card"><div class="muted sm">${per === 'all' ? 'All time' : 'This ' + per}</div><div class="big">${fmtMin(perMin)}</div><div class="muted sm" style="margin-top:6px">${inPer.length} reading session${inPer.length === 1 ? '' : 's'} · ${st.reading} book${st.reading === 1 ? '' : 's'} in progress</div></div>
    </div>
    ${sess.length ? `<div class="cards" style="margin-top:14px;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr))">
      <div class="card"><h2>Minutes per day</h2><div class="cols" role="img" aria-label="Minutes read each day this week">${mins.map((m, i) => `<div><i class="${m >= g ? 'met' : ''}" style="height:${m / mx * 100}%"></i>${days[i].toLocaleDateString(undefined, {weekday: 'short'})}</div>`).join('')}<span class="goal-line" style="bottom:${g / mx * 100}%"></span></div></div>
      ${genres.length ? `<div class="card"><h2>What you read</h2>${genres.map(([n, v]) => `<div class="hbar"><span>${esc(n)}</span><span class="tr"><i style="width:${v / genres[0][1] * 100}%"></i></span><span>${Math.round(v / gtot * 100)}%</span></div>`).join('')}</div>` : ''}
      <div class="card"><h2>When you read</h2><div class="cols" style="height:110px">${hours.map((v, i) => `<div><i style="height:${v / hmx * 100}%;max-width:10px"></i>${i % 6 === 0 ? (i ? i + 'h' : '12a') : ''}</div>`).join('')}</div></div>
      <div class="card"><h2>Reading calendar</h2><div class="heat" role="img" aria-label="Days you read over the last six months">${heat.map(c => `<i class="${c}"></i>`).join('')}</div><p class="muted sm" style="margin-top:8px">Last 26 weeks · darker means longer</p></div>
    </div>
    ${top.length ? `<div class="secthead"><h2>Most read</h2></div><div class="hscroll">${top.map(mini).join('')}</div>` : ''}` : `<div class="empty" style="margin-top:20px"><h2>No reading time yet</h2><p class="muted">Open a book and read for a bit. Your minutes, streaks and charts show up here.</p></div>`}
  </div>`};
};
function goalSheet() {
  const g = clone(S.goal);
  const draw = () => `<h3>Daily goal</h3>${seg('gtype', [['minutes','Minutes'],['pages','Pages'],['chapters','Chapters']], g.type === 'books' ? 'minutes' : g.type, true)}
    <label class="sl" style="grid-template-columns:auto 1fr 64px;margin-top:12px"><span>Each day</span><input type="range" min="${g.type === 'chapters' ? 1 : 5}" max="${g.type === 'pages' ? 150 : g.type === 'chapters' ? 6 : 180}" step="${g.type === 'chapters' ? 1 : 5}" value="${g.amount}" data-g="amount"><output>${g.amount} ${g.type === 'minutes' ? 'min' : g.type}</output></label>
    <h3 style="margin-top:16px">On these days</h3><div class="goal-days">${DAYS.map((d, i) => `<button data-gday="${i}" class="${g.days.includes(i) ? 'on' : ''}" aria-pressed="${g.days.includes(i)}" aria-label="${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][i]}">${d}</button>`).join('')}</div>
    <h3 style="margin-top:18px">Yearly goal</h3><label class="sl" style="grid-template-columns:auto 1fr 64px"><span>Books this year</span><input type="range" min="1" max="100" value="${g.yearly}" data-g="yearly"><output>${g.yearly}</output></label>
`;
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

