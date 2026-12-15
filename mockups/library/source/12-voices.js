/* ---------- round 7: built-in natural voices as a full page, per-book voice controls ---------- */
// Simulated: the real app downloads Piper voices (rhasspy/piper-voices) and a speech engine on
// demand. Here the list is a sample and downloads are pretend.
const PVOICES = [
  ['en_US-lessac-medium','Lessac','English','United States','medium',1,63],['en_US-amy-medium','Amy','English','United States','medium',1,63],['en_US-ryan-high','Ryan','English','United States','high',1,121],
  ['en_US-libritts-high','LibriTTS','English','United States','high',904,136],['en_US-kristin-medium','Kristin','English','United States','medium',1,63],['en_US-joe-medium','Joe','English','United States','medium',1,63],
  ['en_GB-alba-medium','Alba','English','Great Britain','medium',1,63],['en_GB-cori-high','Cori','English','Great Britain','high',1,114],['en_GB-northern_english_male-medium','Northern English male','English','Great Britain','medium',1,63],
  ['en_GB-southern_english_female-low','Southern English female','English','Great Britain','low',1,63],['en_GB-vctk-medium','VCTK','English','Great Britain','medium',109,76],
  ['es_ES-davefx-medium','Davefx','Spanish','Spain','medium',1,63],['es_MX-claude-high','Claude','Spanish','Mexico','high',1,63],['fr_FR-siwis-medium','Siwis','French','France','medium',1,63],
  ['de_DE-thorsten-high','Thorsten','German','Germany','high',1,114],['it_IT-paola-medium','Paola','Italian','Italy','medium',1,63],['pt_BR-faber-medium','Faber','Portuguese','Brazil','medium',1,63],
  ['nl_NL-mls-medium','MLS','Dutch','Netherlands','medium',52,76],['sv_SE-nst-medium','NST','Swedish','Sweden','medium',1,63],['zh_CN-huayan-medium','Huayan','Chinese','China','medium',1,63],
  ['ru_RU-irina-medium','Irina','Russian','Russia','medium',1,63],['pl_PL-gosia-medium','Gosia','Polish','Poland','medium',1,63],['uk_UA-ukrainian_tts-medium','Ukrainian TTS','Ukrainian','Ukraine','medium',3,76],
  ['ar_JO-kareem-medium','Kareem','Arabic','Jordan','medium',1,63],['hi_IN-pratham-medium','Pratham','Hindi','India','medium',1,63],['tr_TR-dfki-medium','DFKI','Turkish','Turkey','medium',1,63],
].map(([key, name, language, country, quality, speakers, mb]) => ({key, name, language, country, quality, speakers, mb}));
const PQ = {high: 'HD', medium: 'Natural', low: 'Light', x_low: 'Extra light'};
if (!S.prefs.pvIn) S.prefs.pvIn = ['en_US-lessac-medium'];
const TTS_D = {ttsSpeed: 1, ttsPitch: 1, ttsVol: 1, ttsGap: 0, ttsParaGap: .4, ttsExpr: .67, ttsVar: .8, ttsBass: 0, ttsTreble: 0};
// per book while a book is open (R.el), else the defaults for every book
const tOpt = k => (R.el && R.b && (S.prefs.bookVoice || {})[R.b.id] && S.prefs.bookVoice[R.b.id][k] != null ? S.prefs.bookVoice[R.b.id][k] : S.prefs[k] != null ? S.prefs[k] : TTS_D[k]);
const curPV = () => { const v = tOpt('voice') || S.prefs.voiceId || 'en_US-lessac-medium'; if (v === 'system' || /^[pkcs]:/.test(v) || PVOICES.some(x => x.key === v)) return v; return 'p:' + (S.prefs.pvIn[0] || 'en_US-lessac-medium'); };
const pvName = k => { if (/^[pkcs]:/.test(k)) { const m = allMine().find(x => x.id === k); return m ? `${m.name} · ${m.kind}` : k; } const v = PVOICES.find(x => x.key === k); return v ? `${v.name} · ${v.language} (${v.country})` : 'Your device\'s voice'; };
function setT(k, v, book) {
  if (book && R.b) { S.prefs.bookVoice = S.prefs.bookVoice || {}; S.prefs.bookVoice[R.b.id] = Object.assign({}, S.prefs.bookVoice[R.b.id], {[k]: v}); } else S.prefs[k] = v;
  save('prefs');
}
function voiceControls(book) {
  const sl = (k, label, min, max, st, fmt, sub) => `<label class="tslider"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="range" min="${min}" max="${max}" step="${st}" value="${book ? tOpt(k) : (S.prefs[k] ?? TTS_D[k])}" data-tset7="${k}" data-book="${book ? 1 : ''}"><output>${fmt(book ? tOpt(k) : (S.prefs[k] ?? TTS_D[k]))}</output></label>`;
  const sel = book ? curPV() : (S.prefs.voiceId || 'en_US-lessac-medium');
  const nat = sel !== 'system';
  return `<div class="tsel"><select data-vsel7 data-book="${book ? 1 : ''}" aria-label="Voice">${['Custom', 'Studio', 'Light', 'Server'].map(kind => { const vs = allMine().filter(v => v.kind === kind); return vs.length ? `<optgroup label="${{Custom: 'Your custom voices', Studio: 'Studio voices', Light: 'Light voices', Server: 'Your voice server'}[kind]}">${vs.map(v => `<option value="${v.id}" ${v.id === sel || v.id === 'p:' + sel ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</optgroup>` : ''; }).join('')}<optgroup label="This device's voices"><option value="system" ${sel === 'system' ? 'selected' : ''}>Your device's voice</option></optgroup></select><button class="btn sm" data-act7="voices">${ico('dl', 16)}Voices</button></div>
    ${sl('ttsSpeed', 'Speed', .5, 3, .05, x => (+x).toFixed(2).replace(/0$/, '') + '×')}
    ${sl('ttsPitch', 'Pitch', .7, 1.4, .02, x => (x >= 1 ? '+' : '') + Math.round((x - 1) * 100) + '%')}
    ${sl('ttsVol', 'Volume', .1, 1, .05, x => Math.round(x * 100) + '%')}
    ${sl('ttsGap', 'Pause between sentences', 0, 1.5, .1, x => (+x).toFixed(1) + ' s')}
    ${sl('ttsParaGap', 'Extra pause at a new paragraph', 0, 2, .1, x => (+x).toFixed(1) + ' s')}
    ${nat ? sl('ttsExpr', 'Expression', .2, 1.2, .02, x => Math.round(x * 100) + '%', 'Flatter or livelier') + sl('ttsVar', 'Rhythm', .2, 1.4, .02, x => Math.round(x * 100) + '%', 'Steady or more varied timing')
      + sl('ttsBass', 'Warmth', -8, 8, 1, x => (x > 0 ? '+' : '') + x + ' dB', 'Less or more bass') + sl('ttsTreble', 'Clarity', -8, 8, 1, x => (x > 0 ? '+' : '') + x + ' dB', 'Softer or crisper') : '<p class="muted xs">Natural voices also have expression, rhythm, warmth and clarity.</p>'}
    <button class="btn sm ghost" data-act7="ttsreset" data-book="${book ? 1 : ''}">Reset voice settings</button>`;
}
const TFMT = {ttsSpeed: x => x.toFixed(2).replace(/0$/, '') + '×', ttsPitch: x => (x >= 1 ? '+' : '') + Math.round((x - 1) * 100) + '%', ttsVol: x => Math.round(x * 100) + '%', ttsGap: x => x.toFixed(1) + ' s', ttsParaGap: x => x.toFixed(1) + ' s', ttsBass: x => (x > 0 ? '+' : '') + x + ' dB', ttsTreble: x => (x > 0 ? '+' : '') + x + ' dB'};
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset && t.dataset.tset7) { const k = t.dataset.tset7, v = +t.value; setT(k, v, !!t.dataset.book); const o = t.parentElement.querySelector('output'); if (o) o.textContent = (TFMT[k] || (x => Math.round(x * 100) + '%'))(v); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches && t.matches('[data-vsel7]')) { const book = !!t.dataset.book; if (book) setT('voice', t.value, true); else { S.prefs.voiceId = t.value; save('prefs'); } toast(book ? 'This book now reads in ' + pvName(t.value).split(' · ')[0] : 'Default voice changed'); if (R.el) refreshPanel(); else render(true); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act7]'); if (!b) return;
  if (b.dataset.act7 === 'voices') return voicesPage();
  if (b.dataset.act7 === 'ttsreset') { const book = !!b.dataset.book; if (book && R.b && S.prefs.bookVoice) delete S.prefs.bookVoice[R.b.id]; else Object.keys(TTS_D).forEach(k => delete S.prefs[k]); save('prefs'); toast('Voice settings reset'); if (R.el) refreshPanel(); else render(true); }
}, true);

function voicesPage() {
  const ov = sheet('Voices', '<div id="vbody"></div>'); const sh = $('.sheet', ov); sh.classList.add('page');
  sh.querySelector('header').insertAdjacentHTML('afterbegin', `<button class="ib" data-vback aria-label="Back">${ico('chevl')}</button>`); sh.querySelector('[data-vback]').onclick = () => closeOv(ov);
  const body = $('#vbody', ov); let q = '', lang = '', qual = '', busy = {}, engine = S.prefs.pvIn.length > 0;
  const forBook = !!R.el, pref = 'English';
  const draw = () => {
    const sel = forBook ? curPV() : (S.prefs.voiceId || 'en_US-lessac-medium');
    const card = (v, have) => { const using = v.key === sel;
      return `<div class="vcard ${using ? 'on' : ''}"><button class="vplay" data-vprev="${v.key}" aria-label="Hear ${esc(v.name)}">${ico('play', 20)}</button>
        <span class="grow"><b>${esc(v.name)}${using ? ' <span class="pill acc">In use</span>' : ''}</b><small>${esc(v.language)} · ${esc(v.country)}</small>
        <span class="vtags"><span class="pill">${PQ[v.quality]}</span>${v.speakers > 1 ? `<span class="pill">${v.speakers} voices</span>` : ''}<span class="pill">${v.mb} MB</span></span>
        ${busy[v.key] != null ? `<span class="bar" style="margin-top:8px"><i style="width:${busy[v.key]}%"></i></span>` : ''}</span>
        <span class="vact">${have ? `${using ? '' : `<button class="btn sm pri" data-vuse="${v.key}">Use</button>`}<button class="ib" data-vdel="${v.key}" aria-label="Remove ${esc(v.name)}">${ico('trash', 18)}</button>` : `<button class="btn sm" data-vget="${v.key}" ${busy[v.key] != null ? 'disabled' : ''}>${busy[v.key] != null ? Math.round(busy[v.key]) + '%' : ico('dl', 16) + 'Get'}</button>`}</span></div>`; };
    const ql = q.toLowerCase(), match = v => (!ql || (v.language + ' ' + v.country + ' ' + v.name).toLowerCase().includes(ql)) && (!lang || v.language === lang) && (!qual || v.quality === qual);
    const have = PVOICES.filter(v => S.prefs.pvIn.includes(v.key)), more = PVOICES.filter(v => !S.prefs.pvIn.includes(v.key) && match(v));
    const groups = {}; more.forEach(v => (groups[v.language] = groups[v.language] || []).push(v));
    const langs = [...new Set(PVOICES.map(v => v.language))].sort();
    body.innerHTML = `<div class="vhero"><div class="vhicon">${ico('head', 28)}</div><div><h3>Natural voices</h3><p class="sm muted">They run on this device, offline, on every platform, and sound like a person reading. Each voice downloads once (most are 20 to 75 MB); the first one also gets the speech engine (28 MB, once). ${forBook ? '<b>Use</b> sets the voice for <b>this book</b>.' : '<b>Use</b> sets the voice for every book that doesn\'t have its own.'}</p></div></div>
      <h4 class="vh">On this device ${have.length ? `<small>${have.reduce((n, v) => n + v.mb, 0) + (engine ? 28 : 0)} MB used</small>` : ''}</h4>
      ${have.length ? `<div class="vgrid">${have.map(v => card(v, true)).join('')}</div>` : '<p class="muted sm">No voices yet. Pick one below: try a few, they\'re easy to remove.</p>'}
      <h4 class="vh">Get more voices <small>193 in 59 languages (a sample here)</small></h4>
      <div class="vfilters"><input type="search" placeholder="Search by language, country or name" data-vq value="${esc(q)}">
        <select data-vlang aria-label="Language"><option value="">All languages</option>${langs.map(l => `<option ${l === lang ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select data-vqual aria-label="Quality"><option value="">Any quality</option>${Object.entries(PQ).map(([k, l]) => `<option value="${k}" ${k === qual ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      ${Object.entries(groups).sort((a, b) => (b[0] === pref) - (a[0] === pref) || a[0].localeCompare(b[0])).map(([l, vs]) => `<h5 class="vlang">${l} <small>${vs.length}</small></h5><div class="vgrid">${vs.map(v => card(v, false)).join('')}</div>`).join('') || '<p class="muted sm">No voices match.</p>'}
      <p class="muted xs" style="margin-top:18px">HD voices sound best and are the largest; Light voices are smaller and quicker on older phones. ${engine ? 'Speech engine installed. <button class="linkbtn" data-veng>Remove it</button>.' : ''} Voices are from the Piper project; each has its own licence.</p>`;
  };
  draw();
  body.addEventListener('input', e => { if (e.target.matches('[data-vq]')) { q = e.target.value; draw(); const i = $('[data-vq]', body); i.focus(); i.setSelectionRange(q.length, q.length); } });
  body.addEventListener('change', e => { if (e.target.matches('[data-vlang]')) { lang = e.target.value; draw(); } if (e.target.matches('[data-vqual]')) { qual = e.target.value; draw(); } });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.vget) { busy[d.vget] = 0; draw(); const tk = setInterval(() => { busy[d.vget] += 9 + Math.random() * 8; if (busy[d.vget] >= 100) { clearInterval(tk); delete busy[d.vget]; S.prefs.pvIn.push(d.vget); engine = true; save('prefs'); toast(`${PVOICES.find(v => v.key === d.vget).name} is ready`); } draw(); }, 160); return; }
    if (d.vuse) { if (forBook) setT('voice', d.vuse, true); else { S.prefs.voiceId = d.vuse; save('prefs'); } toast(forBook ? 'This book now reads in ' + pvName(d.vuse).split(' · ')[0] : 'Default voice changed'); draw(); if (R.el) refreshPanel(); return; }
    if (d.vdel) { S.prefs.pvIn = S.prefs.pvIn.filter(k => k !== d.vdel); save('prefs'); toast('Voice removed'); return draw(); }
    if (d.veng) { engine = false; toast('Speech engine removed'); return draw(); }
    if (d.vprev) return toast('“Marley was dead, to begin with.” (a sample of ' + PVOICES.find(v => v.key === d.vprev).name + ')');
  });
}

document.addEventListener('click', e => { const b = e.target.closest('[data-follow7]'); if (!b) return; S.prefs.follow = b.dataset.follow7; save('prefs'); if (R.el) { R.el.className = readerClasses(); refreshPanel(); } });

// Picture-in-picture and lock-screen previews (the real app uses Android's picture-in-picture and a
// media notification, and the Document Picture-in-Picture window on Windows, Linux and the web).
function curSentence() { const t = R.tts, ss = R.el ? $$('.s', R.el) : []; const s = ss[(t && t.s) || 0]; return s ? $$('.w', s).map((w, i) => `<span class="${t && i === t.w ? 'pw' : t && i < t.w ? 'pd' : ''}">${esc(w.textContent)}</span>`).join(' ') : 'The light did not fall where it should.'; }
function pipDemo() {
  $$('.pipwin').forEach(x => x.remove());
  const w = document.createElement('div'); w.className = 'pipwin'; w.innerHTML = `<div class="piph"><span class="grow">${esc(R.b ? R.b.t : 'Static Over Ardent')}<small>Chapter 2 · ${esc(pvName(curPV()).split(' · ')[0])}</small></span><button class="ib" data-pipx aria-label="Close">${ico('x', 16)}</button></div><p class="pipt">${curSentence()}</p><div class="pipc"><button class="ib" data-tts="back" aria-label="Previous sentence">${ico('undo', 18)}</button><button class="pipplay" data-tts="toggle" aria-label="Play or pause">${ico(R.tts && R.tts.on ? 'pause' : 'play', 20)}</button><button class="ib" data-tts="fwd" aria-label="Next sentence">${ico('redo', 18)}</button></div>`;
  document.body.appendChild(w); w.querySelector('[data-pipx]').onclick = () => { clearInterval(w._t); w.remove(); };
  w._t = setInterval(() => { if (!w.isConnected) return clearInterval(w._t); w.querySelector('.pipt').innerHTML = curSentence(); }, 250);
  toast('This floats over other apps while FluidLibrary reads');
}
function lockDemo() {
  const ov = sheet('Lock screen', `<div class="lockdemo"><div class="lkclock">9:41</div><div class="lkcard"><div class="lkart">${R.b ? cover(R.b, 'xs') : ''}</div><div class="grow"><b>${esc(R.b ? R.b.t : 'Static Over Ardent')}</b><small>FluidLibrary · Chapter 2</small><p class="lks">${curSentence()}</p><div class="lkbar"><i style="width:34%"></i></div></div><div class="lkc"><button class="ib">${ico('undo', 20)}</button><button class="ib">${ico(R.tts && R.tts.on ? 'pause' : 'play', 24)}</button><button class="ib">${ico('redo', 20)}</button></div></div></div><p class="muted sm">Play, pause and skip a sentence from the lock screen, the notification shade, headphones or a car. The sentence being read shows too.</p>`, {center: true});
}
document.addEventListener('click', e => { const b = e.target.closest('[data-act7]'); if (!b) return; if (b.dataset.act7 === 'pipdemo') pipDemo(); if (b.dataset.act7 === 'lockdemo') lockDemo(); }, true);

// The Listen panel, organized for phones: who's reading (a voice card), how fast (quick buttons),
// then everything else folded into sections that show their current values.
const OPEN_ACC = new Set();
const openAcc = k => OPEN_ACC.has(k) ? 'open' : '';
document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.lacc')) { if (d.open) OPEN_ACC.add(d.dataset.acc); else OPEN_ACC.delete(d.dataset.acc); } }, true);
function listenOrganized(book = true) {
  const gOpt = k => (S.prefs[k] != null ? S.prefs[k] : TTS_D[k]);
  const opt = book ? tOpt : gOpt, bk = book ? '1' : '';
  const gid = (v => (v === 'system' || /^[pkcs]:/.test(v)) ? v : 'p:' + v)(S.prefs.voiceId || 'p:' + (S.prefs.pvIn[0] || 'en_US-lessac-medium'));
  const id = book ? curPV() : gid, m = allMine().find(x => x.id === id || x.id === 'p:' + id), own = book && !!((S.prefs.bookVoice || {})[R.b.id] || {}).voice;
  const changed = book ? Object.keys((S.prefs.bookVoice || {})[R.b.id] || {}) : [];
  const name = m ? m.name : 'Your device\'s voice', kind = m ? m.kind : 'Device', sub = m ? m.sub : 'The voice built into this device';
  const sl = (k, label, min, max, st, fmt, sub2) => `<label class="tslider"><span>${label}${sub2 ? `<small>${sub2}</small>` : ''}</span><input type="range" min="${min}" max="${max}" step="${st}" value="${opt(k)}" data-tset7="${k}" data-book="${bk}"><output>${fmt(opt(k))}</output></label>`;
  const pct = x => Math.round(x * 100) + '%', db = x => (x > 0 ? '+' : '') + x + ' dB', sec = x => (+x).toFixed(1) + ' s', pitch = x => (x >= 1 ? '+' : '') + Math.round((x - 1) * 100) + '%';
  const sp = opt('ttsSpeed'), nat = id !== 'system';
  const acc = (k, icon, title, summary, body) => `<details class="lacc" data-acc="${k}" ${openAcc(k)}><summary><span>${ico(icon, 18)}${title}</span><small>${summary}</small></summary><div class="laccb">${body}</div></details>`;
  return `<div class="lvoice"><div class="lav">${esc(name[0])}</div><div class="grow"><b>${esc(name)} <span class="pill ${KINDC[kind] || ''}">${kind}</span></b><small>${esc(sub)}</small><small class="muted">${book ? (own ? 'Chosen for this book' : 'Same as your other books') : 'Every book reads with this unless you change it for that book'}</small></div><button class="btn sm pri" data-act7="voices">Change</button></div>
    ${book ? `<div class="lscope ${changed.length ? 'own' : ''}">${changed.length ? `${ico('book', 16)}<span class="grow">This book has its own voice settings<small>${changed.length} change${changed.length > 1 ? 's' : ''} from your defaults</small></span><button class="btn sm ghost" data-act7="ttsdefault">Use for all books</button><button class="btn sm ghost" data-act7="ttsreset" data-book="1">Reset</button>` : `${ico('book', 16)}<span class="grow">This book uses your read-aloud defaults<small>Change anything here and it's kept for this book only</small></span><button class="btn sm ghost" data-act7="ttsglobal">${ico('gear', 16)}Defaults</button>`}</div>` : ''}
    <div class="lspeed"><span>Speed</span><div class="lchips">${[.75, 1, 1.25, 1.5, 2].map(x => `<button class="chip ${Math.abs(sp - x) < .01 ? 'on' : ''}" data-lspeed="${x}" data-book="${bk}">${x}×</button>`).join('')}</div></div>
    ${acc('fine', 'sliders', 'Speed and volume', `${sp}× · ${pct(opt('ttsVol'))}`, sl('ttsSpeed', 'Exact speed', .5, 3, .05, x => (+x).toFixed(2).replace(/0$/, '') + '×') + sl('ttsVol', 'Volume', .1, 1, .05, pct))}
    ${nat ? acc('character', 'wand', 'Voice tweaks', `pitch ${pitch(opt('ttsPitch'))} · expression ${pct(opt('ttsExpr'))} · warmth ${db(opt('ttsBass'))}`, `<p class="rsnote">Adjust how this voice sounds${book ? ' in this book' : ''}. To keep a tweak as a voice of its own, save it as a custom voice.</p>` + sl('ttsPitch', 'Pitch', .7, 1.4, .02, pitch) + sl('ttsExpr', 'Expression', .2, 1.2, .02, pct, 'Flatter or livelier') + sl('ttsVar', 'Rhythm', .2, 1.4, .02, pct, 'Steady or more varied timing') + sl('ttsBass', 'Warmth', -8, 8, 1, db, 'Less or more bass') + sl('ttsTreble', 'Clarity', -8, 8, 1, db, 'Softer or crisper') + `<button class="btn sm" data-act7="savetweak">${ico('wand', 16)}Save as a custom voice</button>`) : ''}
    ${acc('style', 'book', 'Reading style', readingStyleSummary(), readingStyleHTML(book, sl, sec))}
    ${acc('says', 'aa', 'Pronunciations', `${S.prefs.narr.says.length} word${S.prefs.narr.says.length === 1 ? '' : 's'} fixed`, pronunciationsHTML(book))}
    ${acc('follow', 'eye', 'Follow along', `${{box: 'Word box', under: 'Underline', karaoke: 'Karaoke'}[S.prefs.follow || 'box']}${S.prefs.followTurn !== false ? ' · turns pages' : ''}`,
      `<div class="seg wide" role="group">${[['box', 'Word box'], ['under', 'Underline'], ['karaoke', 'Karaoke']].map(([v, l]) => `<button type="button" data-follow7="${v}" class="${(S.prefs.follow || 'box') === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="muted xs" style="margin:6px 0">${{box: 'The word being read gets a solid box; its sentence is softly tinted.', under: 'The word being read is underlined; nothing else changes.', karaoke: 'Words change colour as they are read, like song lyrics.'}[S.prefs.follow || 'box']}</p>
      ${sw('prefs.followTurn', S.prefs.followTurn !== false, 'Turn pages for me', 'Page away yourself and it waits, with a button back')}${sw('prefs.followDim', !!S.prefs.followDim, 'Dim the rest of the page')}`)}
    ${acc('leave', 'bell', 'When you leave the app', `${S.prefs.bgRead !== false ? 'keeps reading' : 'stops'}${S.prefs.pip !== false ? ' · floating window' : ''}`,
      `${sw('prefs.bgRead', S.prefs.bgRead !== false, 'Keep reading in the background', 'Lock screen, notification, headphone and car controls')}${sw('prefs.pip', S.prefs.pip !== false, 'Floating sentence window', 'Shows the sentence word by word over other apps')}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 2px"><button class="btn sm" data-act7="pipdemo">${ico('expand', 16)}Preview the window</button><button class="btn sm ghost" data-act7="lockdemo">${ico('bell', 16)}Preview the lock screen</button></div>`)}
    ${book ? '' : `<div class="lfoot"><button class="btn sm ghost" data-act7="ttsreset">Reset read-aloud defaults</button></div>`}`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lspeed],[data-act7="narr"]'); if (!b) return;
  e.stopPropagation();
  if (b.dataset.lspeed) { setT('ttsSpeed', +b.dataset.lspeed, !!b.dataset.book); if (R.el) refreshPanel(); else render(true); return; }
  voicesPage('narration');
}, true);
// the sleep timer sits right under the play button

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act7="ttsdefault"],[data-act7="ttsglobal"]'); if (!b) return;
  if (b.dataset.act7 === 'ttsdefault') { const own = (S.prefs.bookVoice || {})[R.b.id] || {}; Object.entries(own).forEach(([k, v]) => { if (k === 'voice') S.prefs.voiceId = v; else S.prefs[k] = v; }); delete S.prefs.bookVoice[R.b.id]; save('prefs'); toast('These are now your read-aloud defaults for every book'); return refreshPanel(); }
  if (b.dataset.act7 === 'ttsglobal') { closeReader && closeReader(); location.hash = '#prefs-listening'; }
}, true);
// Books with their own read-aloud settings (like the per-book display list)
function ownVoiceBooks() {
  const L = Object.entries(S.prefs.bookVoice || {}).filter(([id, o]) => Object.keys(o).length && byId(id));
  return group(`Books with their own voice settings ${L.length ? `<span class="pill">${L.length}</span>` : ''}`, L.length ? L.map(([id, o]) => { const b = byId(id); return `<div class="row">${cover(b, 'xs')}<span class="grow"><b>${esc(b.t)}</b><small>${Object.keys(o).map(k => k === 'voice' ? pvName(o[k]).split(' · ')[0] : k === 'ttsSpeed' ? o[k] + '×' : {ttsPitch: 'pitch', ttsVol: 'volume', ttsGap: 'pauses', ttsParaGap: 'pauses', ttsExpr: 'expression', ttsVar: 'rhythm', ttsBass: 'warmth', ttsTreble: 'clarity'}[k]).filter((x, i, a) => a.indexOf(x) === i).join(' · ')}</small></span><button class="btn sm ghost" data-ownv="${id}">Use defaults</button></div>`; }).join('') : '<p class="muted sm">None yet. Every book reads with your defaults.</p>');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-ownv]'); if (!b) return; delete S.prefs.bookVoice[b.dataset.ownv]; save('prefs'); toast('That book now reads with your defaults'); render(true); }, true);

// Reading style: how the book is read, whatever the voice.
function readingStyleSummary() { const n = S.prefs.narr; return [{tight: 'tight pauses', natural: 'natural pauses', relaxed: 'relaxed pauses'}[n.pauses], n.dialogue ? 'dialogue voice' : '', n.master ? 'studio sound' : ''].filter(Boolean).join(' · '); }
function readingStyleHTML(book, sl, sec) {
  const n = S.prefs.narr, row = (k, t, sub) => `<div class="row"><span class="grow">${t}<small>${sub}</small></span><label class="sw2"><input type="checkbox" data-rsw="${k}" ${n[k] ? 'checked' : ''}><span></span></label></div>`;
  return `<h5 class="vlang">Pauses</h5><div class="seg wide" role="group">${[['tight', 'Tight'], ['natural', 'Natural'], ['relaxed', 'Relaxed']].map(([k, l]) => `<button type="button" data-rpause="${k}" class="${n.pauses === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <p class="rsnote">Short at commas and dashes, longer at paragraphs, a beat at scene breaks, a breath before each chapter. Fine-tune:</p>
    ${sl('ttsGap', 'Extra between sentences', 0, 1.5, .1, sec)}${sl('ttsParaGap', 'Extra at a new paragraph', 0, 2, .1, sec)}
    <h5 class="vlang">Narration</h5>
    ${row('clean', 'Smart reading', 'Numbers, dates, money, abbreviations and Roman numerals read the way a narrator says them')}
    ${row('emph', 'Emphasis', 'Words in italics get a little stress')}
    ${row('dialogue', 'A different voice for dialogue', 'Words in quotes are read in a second voice')}
    ${n.dialogue ? `<div class="row"><span class="grow">Dialogue voice<small>A custom voice's own partner is used when it has one</small></span><select data-rdv style="width:auto;max-width:180px">${allMine().map(v => `<option value="${v.id}" ${v.id === n.dvoice ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>` : ''}
    <label class="tslider"><span>Humanize<small>Tiny natural changes in pace and pitch, so it never sounds like a loop</small></span><input type="range" min="0" max="100" step="5" value="${n.human}" data-rrange="human"><output>${n.human}%</output></label>
    <h5 class="vlang">Sound</h5>
    ${row('master', 'Studio sound', 'Audiobook mastering: even loudness, no rumble, softer harsh "s" sounds')}
    <label class="tslider"><span>Room<small>From a dry booth to a warm, quiet room</small></span><input type="range" min="0" max="100" step="5" value="${n.room}" data-rrange="room"><output>${n.room}%</output></label>`;
}
function pronunciationsHTML(book) {
  const n = S.prefs.narr;
  return `<p class="rsnote">Fix how names and words are said, for every voice.</p>
    <div class="seg wide" role="group" style="margin:0 0 8px">${[['all', 'All books'], ['book', book ? 'This book' : 'One book…']].map(([k, l]) => `<button type="button" data-rscope="${k}" class="${(n.scope || 'all') === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    ${n.says.map(([w, x], i) => `<div class="row"><span class="grow"><b>${esc(w)}</b><small>said as “${esc(x)}”</small></span><button class="ib" aria-label="Hear it" data-rhear>${ico('play', 18)}</button><button class="ib" data-rsaydel="${i}" aria-label="Remove">${ico('trash', 18)}</button></div>`).join('')}
    <div class="vsay"><input type="text" placeholder="Word" data-rsw1><input type="text" placeholder="Say it like" data-rsw2><button class="btn sm" data-rsayadd>Add</button></div>
    <p class="muted xs">Names found in this book: <button class="linkbtn" data-rsug>Saltmere</button> · <button class="linkbtn" data-rsug>Corrin</button> · <button class="linkbtn" data-rsug>Wren</button></p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0"><button class="btn sm" data-rimport>${ico('dl', 16)}Import a file</button><button class="btn sm ghost" data-rexport>${ico('share', 16)}Export</button></div>
    <p class="muted xs">Imports .pls (the W3C standard audiobook tools use), .csv or .tsv (word, then how to say it), .json and .txt. You review new and changed words first.</p>`;
}
const rsRefresh = () => { if (R.el) refreshPanel(); else render(true); };
document.addEventListener('change', e => { const t = e.target; if (!t.matches) return;
  if (t.matches('[data-rsw]')) { S.prefs.narr[t.dataset.rsw] = t.checked; save('prefs'); rsRefresh(); }
  if (t.matches('[data-rdv]')) { S.prefs.narr.dvoice = t.value; save('prefs'); } });
document.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('[data-rrange]')) { S.prefs.narr[t.dataset.rrange] = +t.value; t.parentElement.querySelector('output').textContent = t.value + '%'; save('prefs'); } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rpause],[data-rscope],[data-rsaydel],[data-rsayadd],[data-rsug],[data-rimport],[data-rexport],[data-rhear],[data-act7="savetweak"]'); if (!b) return; e.stopPropagation(); const d = b.dataset, n = S.prefs.narr;
  if (d.rpause) { n.pauses = d.rpause; save('prefs'); return rsRefresh(); }
  if (d.rscope) { n.scope = d.rscope; save('prefs'); return rsRefresh(); }
  if (d.rsaydel) { n.says.splice(+d.rsaydel, 1); save('prefs'); return rsRefresh(); }
  if (d.rsayadd != null) { const w = $('[data-rsw1]').value.trim(), x = $('[data-rsw2]').value.trim(); if (!w || !x) return toast('Type the word and how to say it'); n.says.push([w, x]); save('prefs'); return rsRefresh(); }
  if (d.rsug != null) { $('[data-rsw1]').value = b.textContent; return $('[data-rsw2]').focus(); }
  if (d.rhear != null) return toast('(sample of the pronunciation)');
  if (d.rexport != null) return toast('Saved FluidLibrary pronunciations.pls');
  if (d.rimport != null) {
    const ov2 = sheet('Import pronunciations', `<p class="sm"><b>fantasy-names.pls</b> · 26 words</p><div class="row"><span class="grow"><b>Aerith</b><small>said as “AIR-ith” · new</small></span><input type="checkbox" checked></div><div class="row"><span class="grow"><b>Caelum</b><small>said as “KAY-lum” · new</small></span><input type="checkbox" checked></div><div class="row"><span class="grow"><b>Saltmere</b><small>“SALT-mare” (you have “SALT-meer”) · changed</small></span><input type="checkbox"></div><p class="muted xs">…and 23 more new words</p>`, {center: true, foot: '<button class="btn pri" data-rimpok>Add 25 words</button>'});
    ov2.querySelector('[data-rimpok]').onclick = () => { n.says.push(['Aerith', 'AIR-ith'], ['Caelum', 'KAY-lum']); save('prefs'); closeOv(ov2); toast('Added 25 pronunciations'); rsRefresh(); };
    return;
  }
  if (d.act7 === 'savetweak') { voicesPage('create'); toast('Name it and save: it starts from these tweaks'); }
}, true);
