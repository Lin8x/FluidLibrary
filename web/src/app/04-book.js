/* ---------- book page ---------- */
const DEV = {desktop: 'Desktop', web: 'Web', phone: 'Phone', tablet: 'Tablet', android: 'Android'};
const dayLabel = ms => { const d = new Date(ms), t = new Date(); const diff = Math.round((new Date(t.toDateString()) - new Date(d.toDateString())) / 86400000); return diff === 0 ? 'Today' : diff === 1 ? 'Yesterday' : d.toLocaleDateString(undefined, {month: 'short', day: 'numeric'}); };
// Reading sessions of a book, newest first, merged per day: [label, minutes, devices].
function sessions(b) {
  const m = new Map();
  API.call('list', {kind: 'session', book: b.id}).sort((x, y) => y.start - x.start).forEach(x => { const k = dayLabel(x.start), v = m.get(k) || [k, 0, new Set()]; v[1] += x.minutes || 0; v[2].add(DEV[x.device] || 'This device'); m.set(k, v); });
  return [...m.values()].slice(0, 8).map(([k, mins, dev]) => [k, Math.max(1, Math.round(mins)), [...dev].join(', ')]);
}
const readMin = b => (b.words || b.pages * 275) / 250;
function seriesOf(b) { return b.series ? allBooks().filter(x => x.series && x.series[0] === b.series[0]).sort((x, y) => x.series[1] - y.series[1]) : []; }
function progLine(b) {
  if (b.status === 'finished') return `Finished${b.finished ? ' on ' + b.finished.toLocaleDateString(undefined, {month: 'long', day: 'numeric', year: 'numeric'}) : ''}`;
  if (!b.prog) return b.fmt === 'CBZ' ? `Not started · ${b.pages} pages` : `Not started · about ${fmtMin(readMin(b))} to read`;
  return `${Math.round(b.prog * 100)}%${b.fmt === 'CBZ' ? ` · page ${Math.max(1, Math.round(b.pages * b.prog))} of ${b.pages}` : ` · about ${fmtMin(readMin(b) * (1 - b.prog))} left`}${b.last ? ' · last read ' + ago(+b.last) : ''}`;
}
views.book = id => {
  const b = byId(id); if (!b) return views.library();
  const ser = seriesOf(b), by = allBooks().filter(x => x.a === b.a && x.id !== b.id), sim = allBooks().filter(x => x.genre === b.genre && x.a !== b.a).concat(allBooks().filter(x => x.moods.some(m => b.moods.includes(m)) && x.genre !== b.genre && x.id !== b.id)).slice(0, 8);
  const hls = S.hl.filter(h => h.book === b.id), bms = S.bms.filter(x => x.book === b.id);
  const fact = (l, v) => `<div class="fact"><small>${l}</small><b title="${esc(v)}">${esc(v)}</b></div>`;
  const st = status(b);
  return {title: b.t, tclass: 'hide-sm', back: 'library', search: false,
    actions: `<button class="ib" data-edit="${b.id}" aria-label="Edit details">${ico('edit')}</button><button class="ib" data-act="bookmore" data-id="${b.id}" aria-label="More">${ico('more')}</button>`,
    body: `<div class="bk">
    <div><div class="cvbox">${cover(b)}</div>
      <div class="acts"><button class="btn pri lg" data-read="${b.id}">${ico('book', 18)}${b.prog > 0 && b.prog < 1 ? 'Continue' : b.prog === 1 ? 'Read again' : 'Start reading'}</button>${b.fmt !== 'CBZ' && b.hasTextLayer ? `<button class="btn lg" data-listen="${b.id}" aria-label="Listen">${ico('head', 18)}<span class="hide-sm">Listen</span></button>` : ''}</div>
      <div class="acts" style="margin-top:8px"><button class="btn sm ghost" data-act="fav" data-id="${b.id}">${ico('star', 16)}${b.fav ? 'Favorite' : 'Add to favorites'}</button><button class="btn sm ghost" data-edit="${b.id}">${ico('edit', 16)}Edit details</button><button class="btn sm ghost" data-act="bookdesign" data-id="${b.id}">${ico('bm', 16)}Bookmark style</button></div></div>
    <div>
      <div class="head">${b.series ? `<a class="pill acc" href="#series" style="text-decoration:none">${esc(b.series[0])} · book ${b.series[1]} of ${ser.length}</a>` : `<span class="pill">${esc(b.genre)}</span>`}
      <h1 style="margin-top:10px">${esc(b.t)}</h1><div class="by">by <a data-author="${esc(b.a)}">${esc(b.a)}</a></div>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:6px"><span class="stars" role="group" aria-label="Your rating">${[1,2,3,4,5].map(i => `<button data-rate="${i}" data-id="${b.id}" aria-label="Rate ${i} star${i > 1 ? 's' : ''}">${i <= b.rating ? '★' : '☆'}</button>`).join('')}</span>
        <button class="btn sm ghost" data-act="statusmenu" data-id="${b.id}">${ico(st === 'Finished' ? 'check' : 'book', 16)}${st}${ico('chevd', 14)}</button></div></div>
      <div style="margin-top:14px"><div class="bar" style="height:7px"><i style="width:${b.prog * 100}%"></i></div><div class="sm muted" style="margin-top:6px">${progLine(b)}</div></div>
      ${b.incomplete ? `<div class="metacard warn">${ico('shield', 20)}<span class="grow"><b>This book's file is incomplete</b><small>It didn't fully download, so some chapters are missing. Download it again and add it to get the whole book.</small></span></div>` : ''}<div class="facts">${b.scan ? fact('Text', 'Scanned pages, no text layer') : ''}${b.incomplete ? fact('File', 'Incomplete: some of the book is missing') : ''}${fact('Opens in', S.bookR[b.id] ? rSummary(S.bookR[b.id]) + ' (this book)' : 'Your defaults')}${fact('Format', b.fmt + (b.size ? ' · ' + b.size : ''))}${fact('Length', b.pages + ' pages')}${b.fmt !== 'CBZ' ? fact('Reading time', fmtMin(readMin(b))) : ''}${b.year || b.pub ? fact('Published', [b.year, b.pub].filter(Boolean).join(' · ')) : ''}${b.lang ? fact('Language', b.lang) : ''}${fact('Added', b.added.toLocaleDateString(undefined, {month:'short', day:'numeric', year:'numeric'}))}</div>
      <h2>About this book</h2><p class="blurb">${b.blurb ? esc(b.blurb) : '<span class="muted">No description yet. Edit the details, or look it up online.</span>'}</p>
      <div class="sm muted" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${esc(b.src)}<button class="btn sm ghost" data-edit="${b.id}">Edit</button><button class="btn sm ghost" data-act="fetchmeta" data-id="${b.id}">Look up online</button></div>
      <div class="tags" style="margin-top:12px">${b.tags.map(t => `<span class="pill">${esc(t)}</span>`).join('')}<button class="pill" data-edit="${b.id}" style="cursor:pointer">${ico('plus', 12)}Tag</button></div>
      ${ser.length ? `<div class="secthead"><h2>${esc(b.series[0])}</h2><span class="muted sm">${ser.length} books · reading order</span></div><div class="series">${ser.map(x => `<button class="it ${x.id === b.id ? 'cur' : ''}" data-book="${x.id}"><span class="num">${x.series[1]}</span>${cover(x)}<span style="flex:1;min-width:0"><b>${esc(x.t)}</b><br><span class="muted sm">${[x.year, x.pages + ' pages'].filter(Boolean).join(' · ')}</span></span>${x.prog === 1 ? '<span class="pill ok">Read</span>' : x.prog > 0 ? `<span class="pill acc">${Math.round(x.prog * 100)}%</span>` : x.id === b.id ? '' : ser.some(y => y.series[1] === x.series[1] - 1 && y.prog > 0) ? '<span class="pill">Up next</span>' : ''}</button>`).join('')}</div>` : ''}
      <div class="secthead"><h2>Your notes</h2><span class="muted sm">${hls.length} highlight${hls.length !== 1 ? 's' : ''} · ${bms.length} bookmark${bms.length !== 1 ? 's' : ''}</span><span class="grow"></span>${hls.length ? `<button class="btn sm ghost" data-act="exportmd" data-id="${b.id}">Export Markdown</button>` : ''}</div>
      ${hls.length ? hls.slice(0, 3).map(h => `<div class="hlq" style="border-color:${{y:'#f5c400',g:'#3ca460',b:'#3d82f0',p:'#e8508f'}[h.color]}">${esc(hlText(h))}${h.note ? `<small>Note: ${esc(h.note)}</small>` : ''}</div>`).join('') : '<p class="muted">Highlights, notes and drawings you make while reading show up here.</p>'}
      ${bms.length ? `<div class="bmlist" style="margin-top:10px">${bms.map(bmItem).join('')}</div>` : ''}
      ${by.length ? `<div class="secthead"><h2>More by ${esc(b.a)}</h2></div><div class="hscroll">${by.map(mini).join('')}</div>` : ''}
      ${sim.length ? `<div class="secthead"><h2>Similar books</h2></div><div class="hscroll">${sim.map(mini).join('')}</div>` : ''}
      <div class="secthead"><h2>Details</h2></div>
      <dl class="meta"><dt>Title</dt><dd>${esc(b.t)}</dd><dt>Author</dt><dd>${esc(b.a)}</dd><dt>Series</dt><dd>${b.series ? esc(b.series[0]) + ', book ' + b.series[1] : '·'}</dd><dt>Publisher</dt><dd>${esc([b.pub, b.year].filter(Boolean).join(', ') || '·')}</dd><dt>ISBN</dt><dd>${esc(b.isbn || '·')}</dd><dt>Language</dt><dd>${esc(b.lang || '·')}</dd><dt>Pages and words</dt><dd>${b.pages} pages${b.words ? ` · about ${b.words.toLocaleString()} words` : ''}</dd><dt>File</dt><dd>${b.fmt}${b.size ? ', ' + b.size : ''}${b.path ? ' · ' + esc(b.path) : ''}</dd></dl>
      ${sessions(b).length ? `<div class="secthead"><h2>Reading history</h2></div><div class="card" style="padding:4px 16px">${sessions(b).map(([d, m, dev]) => `<div class="row"><span class="grow">${d}<small>${esc(dev)}</small></span><b>${m} min</b></div>`).join('')}</div>` : ''}
    </div></div>`};
};
const hlText = h => h.text || '';
function bmItem(m) {
  const b = byId(m.book), d = design(m.design); if (!b) return '';
  return `<button class="bmitem" data-gobm="${m.id}">${bmSvg(d, 60, 180)}<span style="width:44px;flex:none">${cover(b)}</span><span style="flex:1;min-width:0"><b>${esc(b.t)}</b><br><span class="sm muted">${esc(m.where)} · ${esc(typeof m.at === 'number' ? dayLabel(m.at) : m.at || '')}</span>${m.note ? `<br><span class="sm">${esc(m.note)}</span>` : ''}</span>${ico('chevr', 18)}</button>`;
}

/* ---------- lift: spine to book page ---------- */
function flyEl(b, W, H, D) {
  const f = document.createElement('div'); f.className = 'fly';
  f.style.cssText = `width:${W}px;height:${H}px;--w:${W}px;--d:${D}px`;
  f.innerHTML = `<div class="f front">${cover(b)}</div><div class="f sp" style="background:linear-gradient(90deg,${b.c[0]},${b.c[1]},${b.c[0]})"></div><div class="f pg"></div>`;
  app().appendChild(f); return f;
}
const pose = (x, y, ry, s, extra = '') => `translate(${x}px,${y}px) ${extra} rotateY(${ry}deg) scale(${s})`;
function openBook(id, from) {
  const b = byId(id);
  if (!from || !from.classList.contains('spine') || !animOn('lift')) return go('book-' + id);
  const pr = app().getBoundingClientRect(), sr = from.getBoundingClientRect();
  const W = phone() ? 150 : 300, H = W * 1.5, D = Math.max(14, Math.min(46, b.pages / 14)) * (W / 300);
  const cx = sr.left - pr.left + sr.width / 2 - W / 2, cy = sr.top - pr.top + sr.height / 2 - H / 2, s0 = sr.height / H;
  const f = flyEl(b, W, H, D); from.classList.add('lift');
  const k = turnSpeed() / .34;
  const a1 = f.animate([{transform: pose(cx, cy, 90, s0)}, {transform: pose(cx, cy - 46, 55, s0 * 1.15, 'translateZ(60px)')}], {duration: 260 * k, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards'});
  let started = false;
  const fin = () => { if (!f.isConnected) return; f.remove(); const t = $('.bk .cvbox .cv'); if (t) t.style.visibility = ''; };
  setTimeout(() => { a1.onfinish && a1.onfinish(); setTimeout(fin, 560 * k + 400); }, 260 * k + 300);
  a1.onfinish = () => {
    if (started) return; started = true;
    go('book-' + id);
    requestAnimationFrame(() => {
      const t = $('.bk .cvbox .cv'); if (!t) { f.remove(); return; }
      const tr = t.getBoundingClientRect(); t.style.visibility = 'hidden';
      const tx = tr.left - pr.left + tr.width / 2 - W / 2, ty = tr.top - pr.top + tr.height / 2 - H / 2, ts = tr.width / W;
      const a2 = f.animate([{transform: pose(cx, cy - 46, 55, s0 * 1.15, 'translateZ(60px)')}, {transform: pose((cx + tx) / 2, (cy + ty) / 2 - 40, 18, (s0 + ts) / 1.6, 'translateZ(120px)'), offset: .55}, {transform: pose(tx, ty, 0, ts)}], {duration: 560 * k, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards'});
      a2.onfinish = () => { t.style.visibility = ''; f.remove(); };
    });
  };
}

/* ---------- open: cover to full-size open book to reader ---------- */
function openRead(id, from, opts = {}) {
  const b = byId(id);
  if (!animOn('open') || !from) return openReader(b, opts);
  const pr = app().getBoundingClientRect(), sr = from.getBoundingClientRect();
  const aw = pr.width, ah = pr.height, ph = aw <= 760;
  let H = ah * .84, W = H * .66; if (!ph && W * 2 > aw * .94) { W = aw * .47; H = W / .66; } if (ph) { W = Math.min(aw * .78, W); H = W / .66; }
  const op = document.createElement('div'); op.className = 'opener';
  const first = `<h3 style="margin:0 0 10px;font-size:${W / 16}px">${esc(b.t)}</h3><p style="margin:0 0 8px;font-size:${W / 28}px;line-height:1.55;opacity:.7">${esc(b.a)}</p>`;
  op.innerHTML = `<div class="ob" style="width:${W}px;height:${H}px"><div class="pages" style="align-content:start;text-align:left;padding:9% 10%">${first}</div><span class="edge"></span><div class="hinge" style="--endp:${b.c[0]}"><div class="f">${cover(b)}</div><div class="f endp"></div></div></div>`;
  app().appendChild(op);
  const ob = op.querySelector('.ob'), hinge = op.querySelector('.hinge');
  const k = turnSpeed() / .34;
  const x0 = sr.left - pr.left + sr.width / 2 - W / 2, y0 = sr.top - pr.top + sr.height / 2 - H / 2, s0 = sr.width / W;
  const xc = aw / 2 - W / 2, yc = ah / 2 - H / 2;
  const xo = ph ? xc + W * .02 : xc + W / 2, so = ph ? Math.max(aw / W, ah / H) * 1.02 : 1.04;
  requestAnimationFrame(() => op.classList.add('dim'));
  const a1 = ob.animate([{transform: `translate(${x0}px,${y0}px) scale(${s0})`}, {transform: `translate(${xc}px,${yc}px) rotateY(-14deg) rotateX(4deg) scale(1)`, offset: .75}, {transform: `translate(${xc}px,${yc}px) rotateY(-6deg) scale(1)`}], {duration: 520 * k, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards'});
  let phase = 0;
  const step2 = () => {
    if (phase) return; phase = 1;
    hinge.animate([{transform: 'rotateY(0)'}, {transform: 'rotateY(-180deg)'}], {duration: 760 * k, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards'});
    const a2 = ob.animate([{transform: `translate(${xc}px,${yc}px) rotateY(-6deg) scale(1)`}, {transform: `translate(${xo}px,${yc}px) rotateY(0) scale(1)`, offset: .7}, {transform: `translate(${xo}px,${yc}px) scale(${so})`}], {duration: 980 * k, easing: 'cubic-bezier(.45,.05,.25,1)', fill: 'forwards'});
    a2.onfinish = done; setTimeout(done, 980 * k + 400);
  };
  const done = () => { if (phase === 2) return; phase = 2; openReader(b, opts); R.el.animate([{opacity: 0}, {opacity: 1}], {duration: 220, easing: 'ease-out'}); setTimeout(() => op.remove(), 230); };
  a1.onfinish = step2; setTimeout(step2, 520 * k + 300);
}

/* ---------- edit details ---------- */
function editSheet(id) {
  const b = byId(id);
  const ov = sheet('Edit details', `<div style="display:flex;gap:14px;align-items:flex-end;margin:10px 0 6px"><div style="width:90px" id="e-cv">${cover(b)}</div><div style="display:grid;gap:6px"><label class="btn sm">${ico('edit', 16)}Choose image<input type="file" accept="image/*" hidden data-coverpick="${b.id}"></label>${b.img ? `<button class="btn sm ghost" data-act="coverclear" data-id="${b.id}">Remove cover</button>` : ''}</div></div>
    <div style="display:grid;gap:12px;margin-top:12px">
    <label class="fld"><span>Title</span><input type="text" id="e-t" value="${esc(b.t)}"></label>
    <label class="fld"><span>Authors, separated by commas</span><input type="text" id="e-a" value="${esc(b.authors.join(', '))}"></label>
    <div style="display:grid;grid-template-columns:1fr 90px;gap:10px"><label class="fld"><span>Series</span><input type="text" id="e-s" value="${esc(b.series ? b.series[0] : '')}" placeholder="Not in a series"></label><label class="fld"><span>Number</span><input type="number" id="e-n" step="any" value="${b.series ? b.series[1] : ''}"></label></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="fld"><span>Publisher</span><input type="text" id="e-p" value="${esc(b.pub)}"></label><label class="fld"><span>Year</span><input type="number" id="e-y" value="${esc(b.year)}"></label></div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="fld"><span>ISBN</span><input type="text" id="e-i" value="${esc(b.isbn)}"></label><label class="fld"><span>Language</span><input type="text" id="e-l" value="${esc(b.lang)}"></label></div>
    <label class="fld"><span>Category</span><input type="text" id="e-g" value="${esc(b.genre)}" list="e-gl"><datalist id="e-gl">${[...new Set(allBooks().map(x => x.genre))].map(g => `<option value="${esc(g)}">`).join('')}</datalist></label>
    <label class="fld"><span>Tags, separated by commas</span><input type="text" id="e-tags" value="${esc(b.tags.join(', '))}"></label>
    <label class="fld"><span>Description</span><textarea id="e-bl" rows="6">${esc(b.blurb)}</textarea></label>
    ${S.shelves.length ? `<div class="fld"><span>Shelves</span><div class="chips">${S.shelves.map(x => `<label class="chip ${b.shelves.includes(x.id) ? 'on' : ''}"><input type="checkbox" hidden data-eshelf="${esc(x.id)}" ${b.shelves.includes(x.id) ? 'checked' : ''}>${esc(x.name)}</label>`).join('')}</div></div>` : ''}
    <div class="row" style="border:0">${ico('globe')}<span class="grow">Fill in blanks from Open Library<small>You'll see every change first. Anything you wrote stays unless you tick it.</small></span><button class="btn sm" data-act="fetchmeta" data-id="${b.id}">Look up</button></div></div>`,
    {foot: `<button class="btn ghost" data-sclose3>Cancel</button><button class="btn pri" data-savemeta="${b.id}">Save</button>`});
  ov.querySelector('[data-sclose3]').onclick = () => closeOv(ov);
  ov.addEventListener('change', e => { const c = e.target.closest('[data-eshelf]'); if (c) c.parentElement.classList.toggle('on', c.checked); });
}
function saveMeta(id) {
  const b = byId(id), v = s => ($(s) || {}).value ?? '';
  const ser = v('#e-s').trim();
  const patch = {title: v('#e-t').trim() || b.t, authors: v('#e-a').split(',').map(x => x.trim()).filter(Boolean), series: ser || null, series_index: ser ? +v('#e-n') || 1 : null,
    publisher: v('#e-p').trim(), year: +v('#e-y') || null, isbn: v('#e-i').replace(/[^\dXx]/g, ''), language: v('#e-l').trim(), genre: v('#e-g').trim() || 'Uncategorized',
    tags: v('#e-tags').split(',').map(x => x.trim().toLowerCase()).filter(Boolean), description: v('#e-bl'), src: 'Edited by you'};
  if ($('[data-eshelf]')) patch.shelves = $$('[data-eshelf]').filter(x => x.checked).map(x => x.dataset.eshelf);
  API.call('put', {kind: 'book', id, patch}); loadBooks(); closeOv(); render(true); toast('Details saved');
}
async function setCoverFile(id, file) {
  const c = await API.coverFrom(file); if (!c) return toast("That picture couldn't be read");
  API.call('put', {kind: 'book', id, patch: {cover: c.url, colors: c.colors}}); loadBooks();
  const el = $('#e-cv'); if (el) el.innerHTML = cover(byId(id)); render(true); toast('Cover changed');
}
/* ---------- sharing ---------- */
function qrSvg(seed) {
  let s = '';
  for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) {
    const fin = (x < 7 && y < 7) || (x > 17 && y < 7) || (x < 7 && y > 17);
    const fx = x > 17 ? x - 18 : x, fy = y > 17 ? y - 18 : y;
    const on = fin ? (fx === 0 || fy === 0 || fx === 6 || fy === 6 || (fx > 1 && fx < 5 && fy > 1 && fy < 5)) : hash(x * 31 + y * 7 + seed) > .52;
    if (on) s += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return `<svg class="qr" viewBox="0 0 25 25" fill="#000" role="img" aria-label="Share code">${s}</svg>`;
}
