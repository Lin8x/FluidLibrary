/* ---------- round 7b: the Voices page redesigned: My voices, Discover, Create, Voice server ---------- */
// Simulated. Real app: Piper voices (light, 59 languages), Kokoro "Studio" voices (most natural,
// English first; one ~90 MB engine, then each voice is half a megabyte), custom voices made from a
// downloaded voice (a blend of Studio voices, or any voice with its own sound settings), and an
// optional self-hosted voice server (any OpenAI-compatible speech endpoint, e.g. one that clones voices).
const KVOICES = [
  ['af_heart','Heart','American English','F','A','Warm, close, storyteller'],['af_bella','Bella','American English','F','A-','Bright, expressive'],['af_nicole','Nicole','American English','F','B-','Soft, whispery, calm'],
  ['af_aoede','Aoede','American English','F','C+','Light, airy'],['af_sarah','Sarah','American English','F','C+','Clear, even'],['am_michael','Michael','American English','M','C+','Deep, steady narrator'],
  ['am_fenrir','Fenrir','American English','M','C+','Strong, dramatic'],['am_puck','Puck','American English','M','C+','Playful, quick'],['bf_emma','Emma','British English','F','B-','Polished, warm'],
  ['bf_isabella','Isabella','British English','F','C','Soft, elegant'],['bm_george','George','British English','M','C','Classic narrator'],['bm_fable','Fable','British English','M','C','Gentle storyteller'],
  ['ff_siwis','Siwis','French','F','B-','Clear, natural'],['jf_alpha','Alpha','Japanese','F','C+','Calm, bright'],['zf_xiaobei','Xiaobei','Mandarin Chinese','F','D','Light'],['ef_dora','Dora','Spanish','F','C','Friendly'],
  ['if_sara','Sara','Italian','F','C','Warm'],['pf_dora','Dora','Brazilian Portuguese','F','C','Warm'],['hf_alpha','Alpha','Hindi','F','C','Clear'],
].map(([key, name, language, g, grade, feel]) => ({key, name, language, g, grade, feel}));
if (!S.prefs.narr) S.prefs.narr = {clean: true, pauses: 'natural', dialogue: false, dvoice: 'k:af_bella', human: 30, master: true, room: 20, emph: true, says: [['Saltmere', 'SALT-meer'], ['Corrin', 'KOR-in']]};
if (!S.prefs.vs) S.prefs.vs = {studio: false, kIn: [], custom: [{id: 'c1', name: 'Bedtime', base: 'kokoro', mix: [['af_heart', 70], ['af_nicole', 30]], speed: .9, pitch: .96, expr: .55, warmth: 3, clarity: -2, dlg: 'p:en_US-lessac-medium'}], server: null};
const VS = S.prefs.vs;
const allMine = () => [
  ...S.prefs.pvIn.map(k => ({id: 'p:' + k, kind: 'Light', name: (PVOICES.find(v => v.key === k) || {}).name || k, sub: ((v => v ? v.language + ' · ' + v.country : '')(PVOICES.find(v => v.key === k)))})),
  ...VS.kIn.map(k => ({id: 'k:' + k, kind: 'Studio', name: KVOICES.find(v => v.key === k).name, sub: KVOICES.find(v => v.key === k).language + ' · ' + KVOICES.find(v => v.key === k).feel})),
  ...VS.custom.map(c => ({id: 'c:' + c.id, kind: 'Custom', name: c.name, sub: (c.base === 'kokoro' ? 'Blend of ' + c.mix.map(([k, w]) => KVOICES.find(v => v.key === k).name + ' ' + w + '%').join(', ') : 'Based on ' + c.base) + (c.dlg && c.dlg !== 'none' ? ' · dialogue: ' + (c.dlg.startsWith('k:') ? (KVOICES.find(v => 'k:' + v.key === c.dlg) || {}).name : c.dlg.startsWith('p:') ? (PVOICES.find(v => 'p:' + v.key === c.dlg) || {}).name : (VS.custom.find(x => 'c:' + x.id === c.dlg) || {}).name) : '')})),
  ...(VS.server ? VS.server.voices.map(v => ({id: 's:' + v, kind: 'Server', name: v, sub: 'On ' + VS.server.url})) : []),
];
const KINDC = {Light: '', Studio: 'acc', Custom: 'ok', Server: ''};

voicesPage = function voicesStudio(tab = 'mine', edit) {
  const ov = sheet('Voices', '<div id="vbody"></div>'); const sh = $('.sheet', ov); sh.classList.add('page');
  sh.querySelector('header').insertAdjacentHTML('afterbegin', `<button class="ib" data-vback aria-label="Back">${ico('chevl')}</button>`); sh.querySelector('[data-vback]').onclick = () => closeOv(ov);
  const body = $('#vbody', ov); const forBook = !!R.el; let busy = {}, q = '', fam = 'all';
  let draft = edit || null;
  const sel = () => forBook ? curPV() : (S.prefs.voiceId || 'en_US-lessac-medium');
  const tabs = () => `<div class="vtabs" role="tablist">${[['mine', 'My voices', 'user'], ['discover', 'Discover', 'search'], ['create', 'Create', 'wand'], ['server', 'Server', 'cloud']].map(([k, l, i]) => `<button role="tab" class="${tab === k ? 'on' : ''}" data-vtab="${k}" aria-selected="${tab === k}">${ico(i, 18)}<span>${l}</span></button>`).join('')}</div>`;
  const tryBox = () => `<div class="vtry"><input type="text" data-vtext value="It was a quiet night in Saltmere, and the lanterns were moving again."><span class="muted xs">Type anything to hear it in a voice</span></div>`;
  const mine = () => {
    const m = allMine(), using = sel();
    return `${tryBox()}<div class="vlist">${m.map(v => `<div class="vitem ${using === v.id || using === v.id.slice(2) ? 'on' : ''}"><button class="vplay" data-vhear="${v.id}" aria-label="Hear ${esc(v.name)}">${ico('play', 20)}</button>
      <span class="grow"><b>${esc(v.name)} <span class="pill ${KINDC[v.kind]}">${v.kind}</span>${using === v.id || using === v.id.slice(2) ? ' <span class="pill acc">In use</span>' : ''}</b><small>${esc(v.sub)}</small></span>
      <span class="vact"><button class="btn sm pri" data-vuse2="${v.id}">Use</button><button class="ib" data-vmore="${v.id}" aria-label="More">${ico('more', 18)}</button></span></div>`).join('') || '<p class="muted sm">No voices yet: find some in Discover.</p>'}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" data-vtab="discover">${ico('search', 16)}Get more voices</button><button class="btn" data-vtab="create">${ico('wand', 16)}Create a custom voice</button></div>`;
  };
  const discover = () => {
    const ql = q.toLowerCase();
    const studio = KVOICES.filter(v => !ql || (v.name + ' ' + v.language + ' ' + v.feel).toLowerCase().includes(ql));
    const light = PVOICES.filter(v => !S.prefs.pvIn.includes(v.key) && (!ql || (v.name + ' ' + v.language + ' ' + v.country).toLowerCase().includes(ql)));
    return `<div class="vfilters"><input type="search" placeholder="Search voices: a language, an accent, a feel (warm, deep…)" data-vq2 value="${esc(q)}">
      <div class="chips">${[['all', 'All'], ['studio', 'Studio'], ['light', 'Light']].map(([k, l]) => `<button class="chip ${fam === k ? 'on' : ''}" data-vfam="${k}">${l}</button>`).join('')}</div></div>
      ${fam !== 'light' ? `<div class="vsect"><div class="vsh"><div><h4>Studio voices <span class="pill acc">Most natural</span></h4><p class="muted sm">Expressive, close to a human narrator. Best for reading whole books. One download of the studio engine (${VS.studio ? 'installed' : '90 MB'}), then each voice is half a megabyte. Smooth on computers and recent phones.</p></div>${VS.studio ? '' : `<button class="btn sm pri" data-vstudio>${busy.studio != null ? Math.round(busy.studio) + '%' : ico('dl', 16) + 'Get studio engine'}</button>`}</div>
        <div class="vgrid">${studio.map(v => `<div class="vcard"><button class="vplay" data-vhear="k:${v.key}">${ico('play', 20)}</button><span class="grow"><b>${v.name}</b><small>${v.language} · ${v.g === 'F' ? 'female' : 'male'}</small><small class="muted">${v.feel}</small><span class="vtags"><span class="pill">Quality ${v.grade}</span></span></span>
          <span class="vact">${VS.kIn.includes(v.key) ? '<span class="pill ok">Added</span>' : `<button class="btn sm" data-vkget="${v.key}" ${VS.studio ? '' : 'disabled title="Get the studio engine first"'}>${ico('plus', 16)}Add</button>`}</span></div>`).join('')}</div></div>` : ''}
      ${fam !== 'studio' ? `<div class="vsect"><h4>Light voices</h4><p class="muted sm">59 languages and many accents. Small and fast, even on older phones; clear rather than dramatic. Each is 20 to 75 MB.</p>
        <div class="vgrid">${light.map(v => `<div class="vcard"><button class="vplay" data-vhear="p:${v.key}">${ico('play', 20)}</button><span class="grow"><b>${esc(v.name)}</b><small>${esc(v.language)} · ${esc(v.country)}</small><span class="vtags"><span class="pill">${PQ[v.quality]}</span>${v.speakers > 1 ? `<span class="pill">${v.speakers} voices</span>` : ''}<span class="pill">${v.mb} MB</span></span>${busy[v.key] != null ? `<span class="bar" style="margin-top:8px"><i style="width:${busy[v.key]}%"></i></span>` : ''}</span>
          <span class="vact"><button class="btn sm" data-vget2="${v.key}" ${busy[v.key] != null ? 'disabled' : ''}>${busy[v.key] != null ? Math.round(busy[v.key]) + '%' : ico('dl', 16) + 'Get'}</button></span></div>`).join('')}</div></div>` : ''}`;
  };
  const create = () => {
    const d = draft || (draft = {id: 'c' + Date.now(), name: '', base: VS.kIn.length ? 'kokoro' : (S.prefs.pvIn[0] ? 'p:' + S.prefs.pvIn[0] : ''), mix: VS.kIn.length ? [[VS.kIn[0], 100]] : [], speed: 1, pitch: 1, expr: .67, warmth: 0, clarity: 0});
    const sl = (k, label, min, max, st, fmt, sub) => `<label class="tslider"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="range" min="${min}" max="${max}" step="${st}" value="${d[k]}" data-cset="${k}"><output>${fmt(d[k])}</output></label>`;
    const studioOK = VS.kIn.length > 0;
    return `<div class="vcreate"><p class="muted sm">Start from a voice you have, then shape it. ${studioOK ? 'Studio voices can also be blended: mix two or three to make a new one.' : 'Get a Studio voice to blend voices together.'}</p>
      <div class="vstep"><span class="vnum">1</span><label class="fld"><span>Name it</span><input type="text" data-cname value="${esc(d.name)}" placeholder="For example: Bedtime, Fast study, Gran"></label></div>
      <div class="vstep"><span class="vnum">2</span><div class="fld"><span>Start from</span><div class="vbases">${studioOK ? `<button class="vbase ${d.base === 'kokoro' ? 'on' : ''}" data-cbase="kokoro">${ico('layers', 18)}<span><b>Blend Studio voices</b><small>Mix up to three</small></span></button>` : ''}${S.prefs.pvIn.map(k => `<button class="vbase ${d.base === 'p:' + k ? 'on' : ''}" data-cbase="p:${k}">${ico('head', 18)}<span><b>${esc((PVOICES.find(v => v.key === k) || {}).name || k)}</b><small>Light voice</small></span></button>`).join('')}${VS.kIn.map(k => `<button class="vbase ${d.base === 'kokoro' && d.mix.length === 1 && d.mix[0][0] === k ? 'on' : ''}" data-cone="${k}">${ico('head', 18)}<span><b>${KVOICES.find(v => v.key === k).name}</b><small>Studio voice</small></span></button>`).join('')}
        <button class="vbase more" data-vtab="discover">${ico('plus', 18)}<span><b>Get more voices</b><small>Studio and Light</small></span></button></div></div></div>
      <div class="vstep"><span class="vnum">3</span><div class="fld"><span>Shape the sound</span></div></div>
      ${d.base === 'kokoro' ? `<div class="vmix">${d.mix.map(([k, w], i) => `<div class="vmixrow"><select data-cmixv="${i}">${VS.kIn.map(x => `<option value="${x}" ${x === k ? 'selected' : ''}>${KVOICES.find(v => v.key === x).name}</option>`).join('')}</select><input type="range" min="0" max="100" step="5" value="${w}" data-cmixw="${i}"><output>${w}%</output>${d.mix.length > 1 ? `<button class="ib" data-cmixdel="${i}" aria-label="Remove from the blend">${ico('x', 16)}</button>` : ''}</div>`).join('')}
        ${d.mix.length < 3 && VS.kIn.length > d.mix.length ? `<button class="btn sm ghost" data-cmixadd>${ico('plus', 16)}Blend in another voice</button>` : ''}</div>` : ''}
      ${sl('speed', 'Speed', .5, 3, .05, x => (+x).toFixed(2).replace(/0$/, '') + '×')}${sl('pitch', 'Pitch', .7, 1.4, .02, x => (x >= 1 ? '+' : '') + Math.round((x - 1) * 100) + '%')}
      ${sl('expr', 'Expression', .2, 1.2, .02, x => Math.round(x * 100) + '%', 'Flatter or livelier')}${sl('warmth', 'Warmth', -8, 8, 1, x => (x > 0 ? '+' : '') + x + ' dB', 'Less or more bass')}${sl('clarity', 'Clarity', -8, 8, 1, x => (x > 0 ? '+' : '') + x + ' dB', 'Softer or crisper')}
      ${tryBox()}
      <div class="vstep"><span class="vnum">4</span><div class="fld"><span>Dialogue voice</span><small class="muted" style="display:block;margin:-4px 0 8px">The voice for words in quotes when this voice is reading. Pick one to pair with it, or leave it to the Narration setting.</small>
        <select data-cdlg><option value="">Use the Narration setting</option><option value="none" ${d.dlg === 'none' ? 'selected' : ''}>None: read dialogue in this voice</option>${allMine().filter(v => v.id !== 'c:' + d.id).map(v => `<option value="${v.id}" ${d.dlg === v.id ? 'selected' : ''}>${esc(v.name)} (${v.kind})</option>`).join('')}</select></div></div>
      <div class="vstep"><span class="vnum">5</span><div class="fld"><span>Try it, then save</span></div></div>
      <div class="vcfoot"><button class="btn" data-chear>${ico('play', 16)}Hear it</button><button class="btn pri" data-csave>${ico('check', 16)}Save voice</button></div></div>`;
  };
  const narration = () => { const n = S.prefs.narr, row = (k, t, s) => `<div class="row"><span class="grow">${t}<small>${s}</small></span><label class="sw2"><input type="checkbox" data-nsw="${k}" ${n[k] ? 'checked' : ''}><span></span></label></div>`;
    return `<p class="muted sm">How audiobook studios make speech sound natural, applied to every voice${forBook ? ' (for this book)' : ''}.</p>
      ${group('Reading the text', row('clean', 'Smart reading', 'Says numbers, dates, money, abbreviations (Mr., St., e.g.), Roman numerals (Chapter IV → Chapter Four) and symbols the way a narrator would') + row('emph', 'Emphasis', 'Words in italics are read with a little stress, like a narrator does') +
        `<div class="row"><span class="grow">Pauses<small>Short at commas and dashes, longer at paragraphs, a beat at scene breaks, a breath before each chapter</small></span>${seg('npause', [['tight', 'Tight'], ['natural', 'Natural'], ['relaxed', 'Relaxed']], n.pauses)}</div>`)}
      ${group('Voices', row('dialogue', 'A different voice for dialogue', 'Words in quotes are read in a second voice, so conversations are easier to follow') + (n.dialogue ? `<div class="row"><span class="grow">Dialogue voice</span><select data-ndv style="width:auto">${allMine().map(v => `<option value="${v.id}" ${v.id === n.dvoice ? 'selected' : ''}>${esc(v.name)} (${v.kind})</option>`).join('')}</select></div>` : '') +
        `<label class="tslider"><span>Humanize<small>Tiny natural changes in pace and pitch from sentence to sentence, so it never sounds like a loop</small></span><input type="range" min="0" max="100" step="5" value="${n.human}" data-nrange="human"><output>${n.human}%</output></label>`)}
      ${group('Sound', row('master', 'Studio sound', 'Audiobook mastering: even loudness (to the ACX audiobook standard), no low rumble, softer harsh "s" sounds, a touch of presence') +
        `<label class="tslider"><span>Room<small>From a dry booth to a warm, quiet room</small></span><input type="range" min="0" max="100" step="5" value="${n.room}" data-nrange="room"><output>${n.room}%</output></label>`)}
      ${group('Pronunciations', `<p class="muted xs" style="margin:6px 0">Fix how names and words are said. Applies to every voice.</p>
        <div class="seg wide" role="group" style="margin:4px 0 8px">${[['all', 'All books'], ['book', forBook ? 'This book' : 'One book…']].map(([k, l]) => `<button type="button" data-nscope="${k}" class="${(S.prefs.narr.scope || 'all') === k ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px"><button class="btn sm" data-nimport>${ico('dl', 16)}Import a file</button><button class="btn sm ghost" data-nexport>${ico('share', 16)}Export</button></div>
        <p class="muted xs" style="margin:0 0 8px">Imports pronunciation lexicons (.pls, the W3C standard used by audiobook tools), spreadsheets (.csv or .tsv: word, then how to say it), and .json or .txt lists. You see what's new or changed before anything is added.</p>` + n.says.map(([w, s], i) => `<div class="row"><span class="grow"><b>${esc(w)}</b><small>said as “${esc(s)}”</small></span><button class="ib" data-vhear="say" aria-label="Hear it">${ico('play', 18)}</button><button class="ib" data-nsaydel="${i}" aria-label="Remove">${ico('trash', 18)}</button></div>`).join('') +
        `<div class="vsay"><input type="text" placeholder="Word" data-nsw1><input type="text" placeholder="Say it like" data-nsw2><button class="btn sm" data-nsayadd>Add</button></div>
        <p class="muted xs">Names found in this book: <button class="linkbtn" data-nsug>Saltmere</button> · <button class="linkbtn" data-nsug>Corrin</button> · <button class="linkbtn" data-nsug>Wren</button></p>`)}`; };
  const server = () => `<p class="muted sm">For voices beyond what a phone can run, like cloning a voice from a recording: connect a voice server you run yourself. Any server with an OpenAI-compatible speech API works (for example Kokoro-FastAPI, or a Chatterbox or XTTS server for cloned voices). Your book's text goes only to your server.</p>
    ${VS.server ? `<div class="vitem on"><span class="grow"><b>${esc(VS.server.url)}</b><small>Connected · ${VS.server.voices.length} voices</small></span><button class="btn sm ghost" data-vsrvoff>Disconnect</button></div>` : `<label class="fld"><span>Server address</span><input type="url" data-vsrv placeholder="https://voices.my-server.example"></label><label class="fld"><span>Key (if it needs one)</span><input type="password" placeholder="Optional"></label><button class="btn pri" data-vsrvgo>Connect</button>`}
    <p class="muted xs" style="margin-top:12px">How to set one up is in the guide: one Docker command next to your FluidLibrary server.</p>`;
  const draw = () => { body.innerHTML = `<div class="vhead2"><h3>${forBook ? 'Voice for this book' : 'Voices'}</h3></div><div class="vintro"><b>A voice is who reads.</b> Find voices, or create your own from one you have. <b>How</b> the book is read (speed, pauses, dialogue, pronunciations) is in Reading style, in the Listen panel and Settings. ${forBook ? '<b>Use</b> sets the voice for this book.' : '<b>Use</b> sets the voice for every book without its own.'}</div>${tabs()}<div class="vpane">${tab === 'mine' ? mine() : tab === 'discover' ? discover() : tab === 'create' ? create() : tab === 'narration' ? narration() : server()}</div>`; };
  draw();
  body.addEventListener('input', e => {
    const t = e.target, d = draft;
    if (t.matches('[data-vq2]')) { q = t.value; draw(); const i = $('[data-vq2]', body); i.focus(); i.setSelectionRange(q.length, q.length); }
    if (t.matches('[data-cname]')) d.name = t.value;
    if (t.matches('[data-cset]')) { d[t.dataset.cset] = +t.value; t.parentElement.querySelector('output').textContent = ({speed: x => x.toFixed(2).replace(/0$/, '') + '×', pitch: x => (x >= 1 ? '+' : '') + Math.round((x - 1) * 100) + '%', warmth: x => (x > 0 ? '+' : '') + x + ' dB', clarity: x => (x > 0 ? '+' : '') + x + ' dB'}[t.dataset.cset] || (x => Math.round(x * 100) + '%'))(+t.value); }
    if (t.matches('[data-cmixw]')) { d.mix[+t.dataset.cmixw][1] = +t.value; t.parentElement.querySelector('output').textContent = t.value + '%'; }
  });
  body.addEventListener('change', e => { const t = e.target; if (t.matches('[data-cmixv]')) draft.mix[+t.dataset.cmixv][0] = t.value; if (t.matches('[data-cdlg]')) draft.dlg = t.value;
    if (t.matches('[data-nsw]')) { S.prefs.narr[t.dataset.nsw] = t.checked; save('prefs'); draw(); }
    if (t.matches('[data-ndv]')) { S.prefs.narr.dvoice = t.value; save('prefs'); } });
  body.addEventListener('input', e => { const t = e.target; if (t.matches('[data-nrange]')) { S.prefs.narr[t.dataset.nrange] = +t.value; t.parentElement.querySelector('output').textContent = t.value + '%'; save('prefs'); } });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.vtab) { tab = d.vtab; return draw(); }
    if (d.vfam) { fam = d.vfam; return draw(); }
    if (d.vhear) return toast('“' + ($('[data-vtext]', body) || {value: 'Marley was dead, to begin with.'}).value.slice(0, 50) + '…” (sample)');
    if (d.vuse2) { const id = d.vuse2; if (forBook) setT('voice', id, true); else { S.prefs.voiceId = id; save('prefs'); } toast('Voice changed'); draw(); if (R.el) refreshPanel(); return; }
    if (d.vmore) return menu(b, mItems([['edit', 'Make a custom voice from this', 'edit'], ['default', 'Use for every book', 'book'], '-', ['rm', 'Remove', 'trash']]), v => {
      const id = d.vmore;
      if (v === 'edit') { draft = {id: 'c' + Date.now(), name: '', base: id.startsWith('k:') ? 'kokoro' : id, mix: id.startsWith('k:') ? [[id.slice(2), 100]] : [], speed: 1, pitch: 1, expr: .67, warmth: 0, clarity: 0}; tab = 'create'; return draw(); }
      if (v === 'default') { S.prefs.voiceId = id; save('prefs'); return toast('Default voice changed'); }
      if (v === 'rm') { if (id.startsWith('p:')) S.prefs.pvIn = S.prefs.pvIn.filter(k => 'p:' + k !== id); if (id.startsWith('k:')) VS.kIn = VS.kIn.filter(k => 'k:' + k !== id); if (id.startsWith('c:')) VS.custom = VS.custom.filter(c => 'c:' + c.id !== id); save('prefs'); toast('Removed'); return draw(); }
    });
    if (d.vstudio != null) { busy.studio = 0; const tk = setInterval(() => { busy.studio += 8; if (busy.studio >= 100) { clearInterval(tk); delete busy.studio; VS.studio = true; save('prefs'); toast('Studio engine ready'); } draw(); }, 150); return; }
    if (d.vkget) { VS.kIn.push(d.vkget); save('prefs'); toast(KVOICES.find(v => v.key === d.vkget).name + ' added'); return draw(); }
    if (d.vget2) { busy[d.vget2] = 0; draw(); const k = d.vget2, tk = setInterval(() => { busy[k] += 12; if (busy[k] >= 100) { clearInterval(tk); delete busy[k]; S.prefs.pvIn.push(k); save('prefs'); toast('Voice ready'); } draw(); }, 150); return; }
    if (d.cone) { draft.base = 'kokoro'; draft.mix = [[d.cone, 100]]; return draw(); }
    if (d.cbase) { draft.base = d.cbase; if (d.cbase === 'kokoro' && !draft.mix.length) draft.mix = [[VS.kIn[0], 100]]; return draw(); }
    if (d.cmixadd != null) { const free = VS.kIn.find(k => !draft.mix.some(m => m[0] === k)); draft.mix.push([free, 30]); return draw(); }
    if (d.cmixdel) { draft.mix.splice(+d.cmixdel, 1); return draw(); }
    if (d.chear != null) return toast('Playing your voice: “' + $('[data-vtext]', body).value.slice(0, 40) + '…”');
    if (d.csave != null) { if (!draft.name.trim()) return toast('Give your voice a name'); VS.custom = VS.custom.filter(c => c.id !== draft.id).concat([draft]); save('prefs'); toast(draft.name + ' saved'); draft = null; tab = 'mine'; return draw(); }
    if (d.vsrvgo != null) { const u = ($('[data-vsrv]', body) || {}).value || 'https://voices.my-server.example'; VS.server = {url: u.replace(/^https?:\/\//, ''), voices: ['Narrator (cloned)', 'Grandpa (cloned)', 'af_heart']}; save('prefs'); toast('Connected'); return draw(); }
    if (d.vsrvoff != null) { VS.server = null; save('prefs'); return draw(); }
    if (d.seg === 'npause' || b.closest('[data-seg="npause"]')) { const v = b.dataset.v || b.value; if (v) { S.prefs.narr.pauses = v; save('prefs'); return draw(); } }
    if (d.nsaydel) { S.prefs.narr.says.splice(+d.nsaydel, 1); save('prefs'); return draw(); }
    if (d.nsayadd != null) { const w = $('[data-nsw1]', body).value.trim(), s2 = $('[data-nsw2]', body).value.trim(); if (!w || !s2) return toast('Type the word and how to say it'); S.prefs.narr.says.push([w, s2]); save('prefs'); return draw(); }
    if (d.nscope) { S.prefs.narr.scope = d.nscope; save('prefs'); return draw(); }
    if (d.nimport != null) {
      const ov2 = sheet('Import pronunciations', `<p class="sm"><b>fantasy-names.pls</b> · 26 words</p><div class="row"><span class="grow"><b>Aerith</b><small>said as “AIR-ith” · new</small></span><input type="checkbox" checked></div><div class="row"><span class="grow"><b>Caelum</b><small>said as “KAY-lum” · new</small></span><input type="checkbox" checked></div><div class="row"><span class="grow"><b>Saltmere</b><small>“SALT-mare” (you have “SALT-meer”) · changed</small></span><input type="checkbox"></div><p class="muted xs">…and 23 more new words</p>`, {center: true, foot: '<button class="btn ghost" data-sclose>Cancel</button><button class="btn pri" data-nimpok>Add 25 words</button>'});
      ov2.querySelector('[data-nimpok]').onclick = () => { S.prefs.narr.says.push(['Aerith', 'AIR-ith'], ['Caelum', 'KAY-lum']); save('prefs'); closeOv(ov2); toast('Added 25 pronunciations'); draw(); };
      return;
    }
    if (d.nexport != null) return toast('Saved FluidLibrary pronunciations.pls (also opens in other audiobook tools)');
    if (d.nsug != null) { $('[data-nsw1]', body).value = b.textContent; $('[data-nsw2]', body).focus(); }
  });
};
