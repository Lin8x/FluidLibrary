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
