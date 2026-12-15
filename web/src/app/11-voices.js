/* ---------- voices: who reads (Voices page) and how it's read (Listen panel, Settings) ----------
   Voice ids, kept in S.prefs.voice (every book) or S.r.voice (one book):
     piper:<key>[#speaker]   a Light voice (lib/voices.ts, Piper)
     kokoro:<key>            a Studio voice (lib/voices.ts, Kokoro)
     custom:<id>             a custom voice made in Create (S.prefs.customVoices)
     server:<name>           a voice on the reader's own voice server (S.prefs.vserver)
     anything else           one of this device's own voices ('' = the system default) */

function isPiper(v) { return /^piper:/.test(v || ''); }
function piperKey(v) { return String(v).slice(6).split('#')[0]; }
function piperSpk(v) { return +(String(v).split('#')[1] || 0); }
function isBuiltin(v) { return /^(piper|kokoro|custom|server):/.test(v || ''); }
function cap(s) { return String(s).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()); }
function fmtMB(n) { return Math.round(n / 1048576) + ' MB'; }
function customVoice(id) { return customVoicesFixed().find(c => c.id === id); }
function kvMeta(k) { return (S.prefs.kv || []).find(v => v.key === k) || {key: k, name: cap(k.split('_')[1] || k), language: k[0] === 'b' ? 'en-gb' : 'en-us', gender: k[1] === 'm' ? 'Male' : 'Female'}; }
const KLANG = {'en-us': 'American English', 'en-gb': 'British English'};

// What to show for a voice: a name and a short line about it.
function voiceInfo(v) {
  v = v || '';
  if (isPiper(v)) {
    const k = piperKey(v), m = (S.prefs.pv || {})[k], [lang, name, q] = k.split('-');
    const spk = m && m.speakers && m.speakers.length > 1 ? ` · voice ${piperSpk(v) + 1} of ${m.speakers.length}` : '';
    return {name: cap(m ? m.name : name || k), kind: 'Light', sub: (m ? `${m.language} · ${m.country}` : lang) + spk + (q === 'high' ? ' · HD' : '')};
  }
  if (/^kokoro:/.test(v)) { const m = kvMeta(v.slice(7)); return {name: m.name, kind: 'Studio', sub: `${KLANG[m.language] || m.language} · ${String(m.gender || '').toLowerCase()}`}; }
  if (/^custom:/.test(v)) { const c = customVoice(v.slice(7)); return c ? {name: c.name, kind: 'Custom', sub: customSub(c)} : {name: 'A removed custom voice', kind: 'Custom', sub: ''}; }
  if (/^server:/.test(v)) return {name: v.slice(7), kind: 'Server', sub: 'On ' + ((S.prefs.vserver || {}).url || 'your voice server').replace(/^https?:\/\//, '')};
  if (!v) return {name: "Your device's voice", kind: 'Device', sub: 'The default voice of this device'};
  const sv = ttsVoices().find(x => x.name === v);
  return {name: sv ? voiceLabel(sv).split(' (')[0] : v, kind: 'Device', sub: sv && sv.lang ? sv.lang : 'A voice of this device'};
}
function customSub(c) {
  const base = c.base === 'kokoro' ? 'Blend of ' + c.mix.map(([k, w]) => kvMeta(k).name + ' ' + Math.round(w / c.mix.reduce((n, m) => n + m[1], 0) * 100) + '%').join(', ') : 'Based on ' + voiceInfo(c.base).name;
  return base + (c.dlg && c.dlg !== 'none' ? ' · dialogue: ' + voiceInfo(c.dlg).name : '');
}
function voiceName(v) { return voiceInfo(v).name; }
function curVoiceName() { return voiceInfo(ttsVoiceSel()).name; }
// Every voice the reader has, newest kinds first, for pickers.
function myVoices() {
  const out = [];
  customVoicesFixed().forEach(c => out.push('custom:' + c.id));
  (S.prefs.kv || []).forEach(v => out.push('kokoro:' + v.key));
  Object.keys(S.prefs.pv || {}).forEach(k => { const spk = (S.prefs.pv[k].speakers || []); if (spk.length > 1) spk.slice(0, 12).forEach((s, i) => out.push('piper:' + k + '#' + i)); else out.push('piper:' + k); });
  ((S.prefs.vserver || {}).voices || []).forEach(v => out.push('server:' + v));
  return out;
}
function voiceOpts(sel = ttsVoiceSel()) {
  const groups = {Custom: 'Your custom voices', Studio: 'Studio voices', Light: 'Light voices', Server: 'Your voice server'};
  const mine = myVoices().map(v => [v, voiceInfo(v)]);
  const sys = ttsVoices().map(v => `<option value="${esc(v.name)}" ${sel === v.name ? 'selected' : ''}>${esc(voiceLabel(v))}</option>`).join('');
  const missing = isBuiltin(sel) && !mine.some(([v]) => v === sel) ? `<option value="${esc(sel)}" selected>${esc(voiceInfo(sel).name)} (not on this device)</option>` : '';
  return missing + Object.entries(groups).map(([k, l]) => { const vs = mine.filter(([, i]) => i.kind === k); return vs.length ? `<optgroup label="${l}">${vs.map(([v, i]) => `<option value="${esc(v)}" ${v === sel ? 'selected' : ''}>${esc(i.name)}${i.kind === 'Light' && /#/.test(v) ? ' ' + (piperSpk(v) + 1) : ''}</option>`).join('')}</optgroup>` : ''; }).join('')
    + `<optgroup label="This device's voices"><option value="" ${!sel ? 'selected' : ''}>Default voice</option>${sys}</optgroup>`;
}

/* ---------- settings: per book, or every book ---------- */
const CDEF = {pitch: 1, expr: .667, var: .8, bass: 0, treble: 0};
const TTS_DEF = {ttsSpeed: 1, ttsPitch: 1, ttsVol: 1, ttsExpr: .667, ttsVar: .8, ttsGap: 0, ttsParaGap: 0, ttsBass: 0, ttsTreble: 0,
  ttsPause: 'natural', ttsClean: true, ttsEmph: true, ttsDlg: false, ttsDlgVoice: '', ttsHuman: 25, ttsMaster: true, ttsRoom: 15};
function ttsOpt(k) { return R.el && S.r[k] != null ? S.r[k] : S.prefs[k] != null ? S.prefs[k] : TTS_DEF[k]; }
function gOpt(k) { return S.prefs[k] != null ? S.prefs[k] : TTS_DEF[k]; }
function setTts(k, v, book) { if (book && R.el) { S.r[k] = v; save('r'); } else { S.prefs[k] = v; save('prefs'); } PCACHE.clear(); }
const PAUSES = {tight: [0, .15], natural: [.12, .45], relaxed: [.3, .9]};
// Seconds to wait after sentence i: the style's pause plus the reader's extra, more at a new paragraph.
function ttsPause(i) {
  const a = sentSpans(i).pop(), b = sentSpans(i + 1)[0], [sp, pp] = PAUSES[ttsOpt('ttsPause')] || PAUSES.natural;
  const blk = el => el && el.closest('p,li,h1,h2,h3,h4,h5,h6,blockquote,div');
  const para = a && b && blk(a) !== blk(b);
  const heading = b && b.closest('h1,h2,h3');
  const c = (r => r && r.u9 ? r : null)(resolveVoice(ttsVoiceSel()).tw);
  return sp * (c ? c.psent / 100 : 1) + ttsOpt('ttsGap') + (para ? pp * (c ? c.ppara / 100 : 1) + ttsOpt('ttsParaGap') : 0) + (heading ? .5 : 0);
}

/* ---------- the Listen panel and Settings › Read aloud (same layout) ---------- */
const OPEN_ACC = new Set();
document.addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details.lacc')) { if (d.open) OPEN_ACC.add(d.dataset.acc); else OPEN_ACC.delete(d.dataset.acc); } }, true);
function listenSections(book) {
  const opt = book ? ttsOpt : gOpt, bk = book ? '1' : '';
  const sel = book ? ttsVoiceSel() : S.prefs.voice, vi = voiceInfo(sel), nat = isBuiltin(sel);
  const ownKeys = book ? Object.keys(S.bookR[R.b.id] || {}).filter(k => k === 'voice' || k === 'ttsSays' || k in TTS_DEF) : [];
  const pct = x => Math.round(x * 100) + '%', db = x => (x > 0 ? '+' : '') + x + ' dB', sec = x => (+x).toFixed(1) + ' s', pitch = x => (x >= 1 ? '+' : '') + Math.round((x - 1) * 100) + '%';
  const sl = (k, label, min, max, st, fmt, sub) => `<label class="tslider"><span>${label}${sub ? `<small>${sub}</small>` : ''}</span><input type="range" min="${min}" max="${max}" step="${st}" value="${opt(k)}" data-def="${TTS_DEF[k]}" data-tset="${k}" data-book="${bk}" data-fmt="${fmt === pct ? 'pct' : fmt === db ? 'db' : fmt === sec ? 'sec' : fmt === pitch ? 'pitch' : 'x'}"><output>${fmt(opt(k))}</output></label>`;
  const sw2 = (k, title, sub) => `<div class="row"><span class="grow">${title}<small>${sub}</small></span><input type="checkbox" class="sw" data-tsw="${k}" data-book="${bk}" ${opt(k) ? 'checked' : ''}></div>`;
  const acc = (k, icon, title, summary, body) => `<details class="lacc" data-acc="${k}" ${OPEN_ACC.has(k) ? 'open' : ''}><summary><span>${ico(icon, 18)}${title}</span><small>${summary}</small></summary><div class="laccb">${body}</div></details>`;
  const sp = opt('ttsSpeed'), says = book ? (S.r.ttsSays || []) : (S.prefs.ttsSays || []);
  const follow = gOpt('ttsFollow') || 'box';
  return `<div class="lvoice"><div class="lav">${esc((vi.name || '?')[0])}</div><div class="grow"><b>${esc(vi.name)} <span class="pill ${{Studio: 'acc', Custom: 'ok'}[vi.kind] || ''}">${vi.kind}</span></b><small>${esc(vi.sub)}</small>
      <small class="muted">${book ? (ownKeys.includes('voice') ? 'Chosen for this book' : 'Same as your other books') : 'Every book reads with this unless you change it in that book'}</small></div><button class="btn sm pri" data-act="voices">Change</button></div>
    ${book ? `<div class="lscope ${ownKeys.length ? 'own' : ''}">${ico('book', 16)}${ownKeys.length ? `<span class="grow">This book has its own voice settings<small>${ownKeys.length} change${ownKeys.length > 1 ? 's' : ''} from your defaults</small></span><button class="btn sm ghost" data-act="ttsdefault">Use for all books</button><button class="btn sm ghost" data-act="ttsreset">Reset</button>`
      : `<span class="grow">This book uses your read-aloud defaults<small>Change anything here and it's kept for this book only</small></span><button class="btn sm ghost" data-act="ttsglobal">${ico('gear', 16)}Defaults</button>`}</div>` : ''}
    <div class="lspeed"><span>Speed</span><div class="lchips">${[.75, 1, 1.25, 1.5, 2].map(x => `<button class="chip ${Math.abs(sp - x) < .01 ? 'on' : ''}" data-lspeed="${x}" data-book="${bk}">${x}×</button>`).join('')}</div></div>
    ${acc('fine', 'sliders', 'Speed and volume', `${sp}× · ${pct(opt('ttsVol'))}`, sl('ttsSpeed', 'Exact speed', .5, 3, .05, x => (+x).toFixed(2).replace(/0$/, '') + '×') + sl('ttsVol', 'Volume', .1, 1, .05, pct))}
    ${acc('character', 'wand', 'Voice tweaks', `pitch ${pitch(opt('ttsPitch'))}${nat ? ` · expression ${pct(opt('ttsExpr'))} · warmth ${db(opt('ttsBass'))}` : ''}`,
      `<p class="rsnote">Adjust how the voice sounds${book ? ' in this book' : ''}. To keep a tweak as a voice of its own, save it as a custom voice.</p>` + sl('ttsPitch', 'Pitch', .7, 1.4, .02, pitch)
      + (nat ? sl('ttsExpr', 'Expression', .2, 1.2, .02, pct, 'Flatter or livelier (Light voices)') + sl('ttsVar', 'Rhythm', .2, 1.4, .02, pct, 'Steady or more varied timing (Light voices)') + sl('ttsBass', 'Warmth', -8, 8, 1, db, 'Less or more bass') + sl('ttsTreble', 'Clarity', -8, 8, 1, db, 'Softer or crisper')
        + `<button class="btn sm" data-act="savetweak" data-book="${bk}">${ico('wand', 16)}Save as a custom voice</button>` : '<p class="muted xs">Built-in voices also have expression, rhythm, warmth and clarity.</p>'))}
    ${acc('style', 'book', 'Reading style', [{tight: 'tight pauses', natural: 'natural pauses', relaxed: 'relaxed pauses'}[opt('ttsPause')], opt('ttsDlg') ? 'dialogue voice' : '', nat && opt('ttsMaster') ? 'studio sound' : ''].filter(Boolean).join(' · '),
      `<h5 class="vlang">Pauses</h5><div class="seg wide" role="group">${[['tight', 'Tight'], ['natural', 'Natural'], ['relaxed', 'Relaxed']].map(([k, l]) => `<button type="button" data-tpause="${k}" data-book="${bk}" class="${opt('ttsPause') === k ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="rsnote">Longer at paragraphs, a beat before headings. Add more:</p>${sl('ttsGap', 'Extra between sentences', 0, 1.5, .1, sec)}${sl('ttsParaGap', 'Extra at a new paragraph', 0, 2, .1, sec)}
      <h5 class="vlang">Narration</h5>
      ${sw2('ttsClean', 'Smart reading', 'Numbers, dates, money, abbreviations (Mr., St., e.g.) and Roman numerals (Chapter IV) read the way a narrator says them')}
      ${nat ? sw2('ttsEmph', 'Emphasis', 'Words in italics get a little stress') : ''}
      ${nat ? sw2('ttsDlg', 'A different voice for dialogue', 'Words in quotes are read in a second voice') : ''}
      ${nat && opt('ttsDlg') ? `<div class="row"><span class="grow">Dialogue voice<small>A custom voice's own partner is used when it has one</small></span><select data-tdlg data-book="${bk}" style="width:auto;max-width:180px">${myVoices().filter(v => !/^server:/.test(v) || true).map(v => `<option value="${esc(v)}" ${v === opt('ttsDlgVoice') ? 'selected' : ''}>${esc(voiceInfo(v).name)}</option>`).join('')}</select></div>` : ''}
      ${nat ? sl('ttsHuman', 'Humanize', 0, 100, 5, x => x + '%', 'Tiny natural changes in pace and pitch, so it never sounds like a loop') : ''}
      ${nat ? `<h5 class="vlang">Sound</h5>${sw2('ttsMaster', 'Studio sound', 'Audiobook mastering: even loudness, no rumble, softer harsh "s" sounds')}${sl('ttsRoom', 'Room', 0, 100, 5, x => x + '%', 'From a dry booth to a warm, quiet room')}` : ''}`)}
    ${acc('says', 'aa', 'Pronunciations', `${(S.prefs.ttsSays || []).length + (book ? says.length : 0)} word${(S.prefs.ttsSays || []).length + (book ? says.length : 0) === 1 ? '' : 's'} fixed`, saysHTML(book))}
    ${acc('follow', 'eye', 'Follow along', `${{box: 'Word box', under: 'Underline', karaoke: 'Karaoke'}[follow]}${gOpt('ttsTurn') !== false ? ' · turns pages' : ''}`,
      `<div class="seg wide" role="group">${[['box', 'Word box'], ['under', 'Underline'], ['karaoke', 'Karaoke']].map(([v, l]) => `<button type="button" data-tfollow="${v}" class="${follow === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      <p class="rsnote">${{box: 'The word being read gets a solid box; its sentence is softly tinted.', under: 'The word being read is underlined; nothing else changes.', karaoke: 'Words change colour as they are read, like song lyrics.'}[follow]}</p>
      ${sw('prefs.ttsTurn', gOpt('ttsTurn') !== false, 'Turn pages for me', 'Page away yourself and it waits, with a button back')}${sw('prefs.ttsDim', !!gOpt('ttsDim'), 'Dim the rest of the page', 'Only the sentence being read stays bright')}`)}
    ${acc('leave', 'bell', 'When you leave the app', `${gOpt('ttsBg') !== false ? 'keeps reading' : 'pauses'}${pipAvailable() && gOpt('ttsPip') !== false ? ' · floating window' : ''}`,
      `${sw('prefs.ttsBg', gOpt('ttsBg') !== false, 'Keep reading in the background', 'Play, pause and skip from the lock screen, the notification, headphones or a car')}
      ${pipAvailable() ? sw('prefs.ttsPip', gOpt('ttsPip') !== false, 'Floating sentence window', 'When you leave the app while it reads, a small window shows the sentence word by word') : '<p class="muted xs">A floating sentence window needs Android or a Chromium browser on a computer.</p>'}`)}
    <div class="lfoot">${book ? '' : `<button class="btn sm ghost" data-act="ttsreset">Reset read-aloud defaults</button>`}</div>`;
}
function saysHTML(book) {
  const list = (book ? (S.r.ttsSays || []) : []).map(x => [...x, 'book']).concat((S.prefs.ttsSays || []).map(x => [...x, 'all']));
  return `<p class="rsnote">Fix how names and words are said, for every voice.</p>
    ${list.length ? list.map(([w, x, sc], i) => `<div class="row"><span class="grow"><b>${esc(w)}</b><small>said as “${esc(x)}” · ${sc === 'book' ? 'this book' : 'all books'}</small></span><button class="ib" data-sayhear="${esc(x)}" aria-label="Hear it">${ico('play', 18)}</button><button class="ib" data-saydel="${sc}:${esc(w)}" aria-label="Remove">${ico('trash', 18)}</button></div>`).join('') : '<p class="muted sm">None yet.</p>'}
    <div class="vsay"><input type="text" placeholder="Word" data-say1><input type="text" placeholder="Say it like" data-say2><button class="btn sm" data-sayadd data-book="${book ? '1' : ''}">Add</button></div>
    ${book ? `<div class="seg wide" role="group" style="margin:2px 0 8px">${[['book', 'For this book'], ['all', 'For all books']].map(([k, l]) => `<button type="button" data-sayscope="${k}" class="${(R.sayScope || 'book') === k ? 'on' : ''}">${l}</button>`).join('')}</div>` : ''}
    ${book ? nameSuggestions() : ''}
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0"><button class="btn sm" data-sayimport data-book="${book ? '1' : ''}">${ico('dl', 16)}Import a file</button><button class="btn sm ghost" data-sayexport data-book="${book ? '1' : ''}">${ico('share', 16)}Export</button></div>
    <p class="muted xs">Imports .pls (the W3C standard audiobook tools use), .csv or .tsv (word, then how to say it), .json and .txt. You review new and changed words first.</p>`;
}
// Names the book uses a lot (capitalised words that aren't at a sentence start), to fix their pronunciation.
function nameSuggestions() {
  if (!R.el) return '';
  const cnt = new Map(), have = new Set([...(S.r.ttsSays || []), ...(S.prefs.ttsSays || [])].map(x => x[0].toLowerCase()));
  $$('.s', R.el).forEach(s => $$('.w', s).slice(1).forEach(w => { const t = w.textContent.replace(/[^\p{L}'-]/gu, ''); if (/^\p{Lu}\p{Ll}{2,}$/u.test(t) && !have.has(t.toLowerCase())) cnt.set(t, (cnt.get(t) || 0) + 1); }));
  const top = [...cnt].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w]) => w);
  return top.length ? `<p class="muted xs">Names in this book: ${top.map(w => `<button class="linkbtn" data-saysug="${esc(w)}">${esc(w)}</button>`).join(' · ')}</p>` : '';
}
// Books with their own voice settings, in Settings (like Display's list)
function ownVoiceBooks() {
  const L = Object.entries(S.bookR).map(([id, o]) => [id, Object.keys(o).filter(k => k === 'voice' || k === 'ttsSays' || k in TTS_DEF)]).filter(([id, ks]) => ks.length && byId(id));
  return group(`Books with their own voice settings ${L.length ? `<span class="pill">${L.length}</span>` : ''}`, L.length ? L.map(([id, ks]) => { const b = byId(id), o = S.bookR[id]; return `<div class="row">${cover(b, 'xs')}<span class="grow"><b>${esc(b.t)}</b><small>${[...new Set(ks.map(k => k === 'voice' ? voiceInfo(o.voice).name : k === 'ttsSpeed' ? o[k] + '×' : k === 'ttsSays' ? 'pronunciations' : ({ttsPitch: 'pitch', ttsVol: 'volume', ttsGap: 'pauses', ttsParaGap: 'pauses', ttsPause: 'pauses', ttsExpr: 'expression', ttsVar: 'rhythm', ttsBass: 'warmth', ttsTreble: 'clarity', ttsDlg: 'dialogue', ttsDlgVoice: 'dialogue', ttsHuman: 'humanize', ttsMaster: 'sound', ttsRoom: 'sound', ttsClean: 'smart reading', ttsEmph: 'emphasis'})[k]))].join(' · ')}</small></span><button class="btn sm ghost" data-ownv="${id}">Use defaults</button></div>`; }).join('') : '<p class="muted sm">None yet. Every book reads with your defaults.</p>');
}

/* ---------- the Voices page: who reads ---------- */
async function voicesPage(tab = 'mine', draft) {
  const forBook = !!R.el;
  const ov = sheet(forBook ? 'Voice for this book' : 'Voices', '<div id="vbody"><p class="muted sm">Loading…</p></div>', {page: true, onClose: stopPreview});
  const body = $('#vbody', ov); let cat = null, kcat = S.prefs.kv ? null : null, q = '', fam = 'all', lang = '', busy = {}, engine = false, studio = false;
  if (draft && !draft.u9) draft = fixVoice(draft);
  const openG = {}; // which editor sections are open
  const QL = {high: 'HD', medium: 'Natural', low: 'Light', x_low: 'Extra light'};
  const pref = String((R.b && R.b.lang) || navigator.language || 'en').slice(0, 2).toLowerCase();
  const using = () => forBook ? ttsVoiceSel() : S.prefs.voice;
  const tabs = () => `<div class="vtabs" role="tablist">${[['mine', 'My voices', 'user'], ['discover', 'Discover', 'search'], ['create', 'Create', 'wand'], ['server', 'Server', 'cloud']].map(([k, l, i]) => `<button role="tab" class="${tab === k ? 'on' : ''}" data-vtab="${k}" aria-selected="${tab === k}">${ico(i, 18)}<span>${l}</span></button>`).join('')}</div>`;
  const tryBox = () => `<div class="vtry"><input type="text" data-vtext value="${esc(R.vtext || 'It was a quiet night, and the lanterns were moving again.')}"><span class="muted xs">Type anything, then press play on a voice to hear it</span></div>`;
  const mine = () => {
    const vs = myVoices().filter(v => !/#([1-9]|1[01])$/.test(v)), u = using();
    return `${tryBox()}<div class="vlist">${vs.map(v => { const i = voiceInfo(v), on = u === v || (isPiper(u) && isPiper(v) && piperKey(u) === piperKey(v));
      return `<div class="vitem ${on ? 'on' : ''}"><button class="vplay" data-vhear="${esc(v)}" data-name="${esc(i.name)}" aria-label="Hear ${esc(i.name)}">${ico('play', 20)}</button><span class="grow"><b>${esc(i.name)} <span class="pill ${{Studio: 'acc', Custom: 'ok'}[i.kind] || ''}">${i.kind}</span>${on ? ' <span class="pill acc">In use</span>' : ''}</b><small>${esc(i.sub)}</small></span>
        <span class="vact">${i.kind === 'Custom' ? `<button class="ib" data-vedit="${esc(v)}" aria-label="Edit ${esc(i.name)}" title="Edit">${ico('edit', 18)}</button>` : ''}${on ? '' : `<button class="btn sm pri" data-vuse="${esc(v)}">Use</button>`}<button class="ib" data-vmore="${esc(v)}" aria-label="More for ${esc(i.name)}">${ico('more', 18)}</button></span></div>`; }).join('') || '<p class="muted sm">No voices yet: get some in Discover. Until then your device\'s own voice reads.</p>'}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" data-vtab="discover">${ico('search', 16)}Get more voices</button><button class="btn" data-vtab="create">${ico('wand', 16)}Create a custom voice</button><button class="btn ghost" data-vimport>${ico('dl', 16)}Import</button>${customVoicesFixed().length ? `<button class="btn ghost" data-vexport>${ico('share', 16)}Export…</button>` : ''}${u ? `<button class="btn ghost" data-vuse="">Use the device's voice</button>` : ''}</div>
      <p class="muted xs" style="margin-top:8px">Custom voices save as small .flvoice files you can back up, send to someone or open on your other devices. The voices they're made from are downloaded there when needed.</p>`;
  };
  const discover = () => {
    const ql = q.toLowerCase(), have = Object.keys(S.prefs.pv || {}), kHave = (S.prefs.kv || []).map(v => v.key);
    const kv = (kcat || []).filter(v => !ql || (v.name + ' ' + (KLANG[v.language] || '') + ' ' + v.gender).toLowerCase().includes(ql));
    const lv = (cat || []).filter(v => !have.includes(v.key) && (!ql || (v.language + ' ' + v.country + ' ' + v.name + ' ' + v.lang).toLowerCase().includes(ql)) && (!lang || v.language === lang));
    const groups = {}; lv.forEach(v => (groups[v.language] = groups[v.language] || []).push(v));
    const langs = cat ? [...new Set(cat.map(v => v.language))] : [];
    const speed = S.prefs.studioSpeed;
    return `<div class="vfilters"><input type="search" placeholder="Search: a language, an accent, a name" data-vq value="${esc(q)}">
      <div class="chips">${[['all', 'All'], ['studio', 'Studio'], ['light', 'Light']].map(([k, l]) => `<button class="chip ${fam === k ? 'on' : ''}" data-vfam="${k}">${l}</button>`).join('')}</div></div>
      ${fam !== 'light' ? `<div class="vsect"><div class="vsh"><div><h4>Studio voices <span class="pill acc">Most natural</span></h4><p class="muted sm">Expressive and close to a human narrator, best for whole books. English (American and British). One download of the studio engine (${studio ? 'installed' : fmtMB(API.voices.STUDIO_BYTES)}), then every voice is ready.${speed ? ` On this device they're made at ${speed.toFixed(1)}× the speed they're read${speed < 1 ? ', so there may be short pauses between sentences; Light voices are smoother here' : ': smooth'}.` : ' They need a recent phone or a computer.'}</p></div>${studio ? '' : `<button class="btn sm pri" data-vstudio ${busy.studio != null ? 'disabled' : ''}>${busy.studio != null ? Math.round(busy.studio) + '%' : ico('dl', 16) + 'Get studio engine'}</button>`}</div>
        ${busy.studio != null ? `<span class="bar" style="margin:0 0 10px"><i style="width:${busy.studio}%"></i></span>` : ''}
        ${studio ? `<div class="vgrid">${kv.map(v => `<div class="vcard"><button class="vplay" data-vhear="kokoro:${esc(v.key)}" data-name="${esc(v.name)}" aria-label="Hear ${esc(v.name)}">${ico('play', 20)}</button><span class="grow"><b>${esc(v.name)}</b><small>${esc(KLANG[v.language] || v.language)} · ${esc(String(v.gender).toLowerCase())}</small><span class="vtags"><span class="pill">Quality ${esc(v.grade)}</span></span></span>
          <span class="vact">${kHave.includes(v.key) ? '<span class="pill ok">Added</span>' : `<button class="btn sm" data-vkadd="${esc(v.key)}">${ico('plus', 16)}Add</button>`}</span></div>`).join('')}</div>` : ''}</div>` : ''}
      ${fam !== 'studio' ? `<div class="vsect"><h4>Light voices</h4><p class="muted sm">${cat ? cat.length + ' voices in ' + langs.length + ' languages and many accents' : 'Many languages and accents'}. Small and quick, even on older phones; clear rather than dramatic. Each is 20 to 75 MB${engine ? '' : ', plus the light engine once (' + fmtMB(API.voices.ENGINE_BYTES) + ')'}.</p>
        ${cat ? `<select data-vlang aria-label="Language" style="margin:0 0 8px"><option value="">All languages</option>${langs.map(l => `<option ${l === lang ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
        ${Object.entries(groups).sort((a, b) => (b[1][0].family === pref) - (a[1][0].family === pref)).map(([l, vs]) => `<h5 class="vlang">${esc(l)} <small>${vs.length}</small></h5><div class="vgrid">${vs.map(v => `<div class="vcard"><button class="vplay" data-vsample="${esc(v.key)}" data-name="${esc(cap(v.name))}" aria-label="Hear ${esc(cap(v.name))}">${ico('play', 20)}</button><span class="grow"><b>${esc(cap(v.name))}</b><small>${esc(v.language)} · ${esc(v.country)}</small><span class="vtags"><span class="pill">${QL[v.quality] || v.quality}</span>${v.speakers.length > 1 ? `<span class="pill">${v.speakers.length} voices</span>` : ''}<span class="pill">${fmtMB(v.size)}</span></span>${busy[v.key] != null ? `<span class="bar" style="margin-top:8px"><i style="width:${busy[v.key]}%"></i></span>` : ''}</span>
          <span class="vact"><button class="btn sm" data-vget="${esc(v.key)}" ${busy[v.key] != null ? 'disabled' : ''}>${busy[v.key] != null ? Math.round(busy[v.key]) + '%' : ico('dl', 16) + 'Get'}</button></span></div>`).join('')}</div>`).join('') || '<p class="muted sm">No voices match.</p>'}` : '<p class="muted sm">Loading the list…</p>'}</div>` : ''}
      <p class="muted xs" style="margin-top:18px">${engine ? `Light engine installed. <button class="linkbtn" data-veng>Remove it</button>. ` : ''}${studio ? `Studio engine installed. <button class="linkbtn" data-vstudiorm>Remove it</button>. ` : ''}Light voices are from the Piper project and Studio voices from Kokoro; each has its own licence.</p>`;
  };
  const create = () => {
    const kv = S.prefs.kv || [], lights = myVoices().filter(isPiper);
    const d = draft || (draft = Object.assign({}, VDEF, {id: 'c' + Date.now().toString(36), name: '', base: kv.length ? 'kokoro' : (lights[0] || ''), mix: kv.length ? [[kv[0].key, 100]] : [], dlg: ''}));
    if (!kv.length && !lights.length) return `<p class="muted sm">Custom voices start from a voice you have. Get one first, or import a voice file.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-vtab="discover">${ico('search', 16)}Get voices</button><button class="btn" data-vimport>${ico('dl', 16)}Import a voice file</button></div>`;
    const editing = customVoicesFixed().some(c => c.id === d.id);
    const fb = (k, l) => `<button class="btn ${k === 'corig' ? 'ghost' : ''}" data-${k} data-label="${l}">${ico('play', 16)}${l}</button>`;
    return `<div class="vcreate">${editing ? `<div class="vediting">${ico('edit', 18)}<span class="grow"><b>Editing ${esc(customVoice(d.id).name)}</b><small>Changes apply everywhere this voice is used once you save.</small></span><button class="btn sm ghost" data-cnew>New voice</button></div>`
        : `<div class="vimprow"><p class="muted sm" style="margin:0">Start from a voice you have, then shape it.${kv.length ? ' Studio voices can also be blended: mix two or three to make a new one.' : ''}</p><button class="btn sm" data-vimport>${ico('dl', 16)}Import a voice file</button></div>`}
      <div class="vstep"><span class="vnum">1</span><label class="fld"><span>Name it</span><input type="text" data-cname value="${esc(d.name)}" placeholder="For example: Bedtime, Fast study, Gran"></label></div>
      <div class="vstep"><span class="vnum">2</span><div class="fld"><span>Start from</span><div class="vbases">${kv.length > 1 ? `<button class="vbase ${d.base === 'kokoro' && d.mix.length > 1 ? 'on' : ''}" data-cblend>${ico('layers', 18)}<span><b>Blend Studio voices</b><small>Mix up to three</small></span></button>` : ''}${kv.map(v => `<button class="vbase ${d.base === 'kokoro' && d.mix.length === 1 && d.mix[0][0] === v.key ? 'on' : ''}" data-cone="${esc(v.key)}">${ico('head', 18)}<span><b>${esc(v.name)}</b><small>Studio voice</small></span></button>`).join('')}${lights.map(v => `<button class="vbase ${d.base === v ? 'on' : ''}" data-cbase="${esc(v)}">${ico('head', 18)}<span><b>${esc(voiceInfo(v).name)}${/#/.test(v) ? ' ' + (piperSpk(v) + 1) : ''}</b><small>Light voice</small></span></button>`).join('')}
        <button class="vbase more" data-vtab="discover">${ico('plus', 18)}<span><b>Get more voices</b><small>Studio and Light</small></span></button></div></div></div>
      ${d.base === 'kokoro' && d.mix.length > 1 ? `<div class="vmix">${d.mix.map(([k, w], i) => `<div class="vmixrow"><select data-cmixv="${i}">${kv.map(x => `<option value="${esc(x.key)}" ${x.key === k ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select><input type="range" min="5" max="100" step="5" value="${w}" data-cmixw="${i}" aria-label="How much of this voice"><output>${w}%</output>${d.mix.length > 2 ? `<button class="ib" data-cmixdel="${i}" aria-label="Take out of the blend">${ico('x', 16)}</button>` : '<span></span>'}</div>`).join('')}
        ${d.mix.length < 3 && kv.length > d.mix.length ? `<button class="btn sm ghost" data-cmixadd>${ico('plus', 16)}Blend in another voice</button>` : ''}</div>` : ''}
      <div class="vstep"><span class="vnum">3</span><div class="fld"><span>Shape the sound</span></div></div>
      ${voiceEditorHTML(d, openG)}
      ${tryBox()}
      <div class="vstep"><span class="vnum">4</span><div class="fld"><span>Dialogue voice</span><small class="muted" style="display:block;margin:-4px 0 8px">The voice for words in quotes when this voice reads (when dialogue voices are on in Reading style).</small>
        <select data-cdlg><option value="">Use the Reading style setting</option><option value="none" ${d.dlg === 'none' ? 'selected' : ''}>None: read dialogue in this voice</option>${myVoices().filter(v => v !== 'custom:' + d.id).map(v => `<option value="${esc(v)}" ${d.dlg === v ? 'selected' : ''}>${esc(voiceInfo(v).name)}${/#/.test(v) ? ' ' + (piperSpk(v) + 1) : ''} (${voiceInfo(v).kind})</option>`).join('')}</select></div></div>
      <div class="vstep"><span class="vnum">5</span><div class="fld"><span>Try it, then save</span></div></div>
      <div class="vcfoot">${fb('chear', 'Hear it')}${fb('corig', 'Hear the original')}${editing ? '<button class="btn" data-csaveas>Save as a new voice</button>' : ''}<button class="btn pri" data-csave>${ico('check', 16)}${editing ? 'Save changes' : 'Save voice'}</button></div></div>`;
  };
  const server = () => {
    const sv = S.prefs.vserver;
    return `<p class="muted sm">For voices a phone can't run, like a voice cloned from a recording: connect a voice server you run yourself. Any server with an OpenAI-compatible speech API works, for example Kokoro-FastAPI, or a Chatterbox or XTTS server for cloned voices. The text being read goes only to your server.</p>
      ${sv ? `<div class="vitem on"><span class="grow"><b>${esc(sv.url.replace(/^https?:\/\//, ''))}</b><small>Connected · ${sv.voices.length} voice${sv.voices.length === 1 ? '' : 's'}</small></span><button class="btn sm ghost" data-vsrvoff>Disconnect</button></div>
        <label class="fld" style="margin-top:10px"><span>Voices on this server</span><input type="text" data-vsrvv value="${esc(sv.voices.join(', '))}"><small class="muted">Separated by commas. Found automatically when the server lists them.</small></label><button class="btn sm" data-vsrvsave>Save voices</button>`
      : `<label class="fld"><span>Server address</span><input type="url" data-vsrv placeholder="https://voices.example.com" autocomplete="off"></label><label class="fld"><span>Key (if it needs one)</span><input type="password" data-vsrvk placeholder="Optional" autocomplete="off"></label><button class="btn pri" data-vsrvgo>Connect</button>`}
      <p class="muted xs" style="margin-top:12px">It must be HTTPS. The key stays on this device.</p>`;
  };
  const draw = () => { const st = body.closest('.body') ? body.closest('.body').scrollTop : 0; const playingKey = preview && preview.btn && (preview.btn.dataset.vhear || preview.btn.dataset.vsample); body.innerHTML = `<div class="vintro"><b>A voice is who reads.</b> Find voices, or create your own from one you have. <b>How</b> it's read (speed, pauses, dialogue, pronunciations) is in the Listen panel and Settings › Read aloud. ${forBook ? '<b>Use</b> sets the voice for this book.' : '<b>Use</b> sets the voice for every book without its own.'}</div>${tabs()}<div class="vpane">${tab === 'mine' ? mine() : tab === 'discover' ? discover() : tab === 'create' ? create() : server()}</div>`; if (body.closest('.body')) body.closest('.body').scrollTop = st;
    if (playingKey) { const nb = $(`[data-vhear="${CSS.escape(playingKey)}"],[data-vsample="${CSS.escape(playingKey)}"]`, body); if (nb) { preview.btn = nb; previewIcon(nb, true); } } };
  engine = await API.voices.engineReady(); studio = await API.voices.studioReady();
  draw();
  API.voices.catalog().then(c => { cat = c; if (tab === 'discover') draw(); }, e => { if (tab === 'discover') toast(String(e.message || e)); });
  if (studio) API.voices.studioVoices().then(v => { kcat = v; if (tab === 'discover') draw(); }, () => {});
  const keepFocus = sel => { const i = $(sel, body); if (i) { i.focus(); const n = i.value.length; try { i.setSelectionRange(n, n); } catch {} } };
  let qt;
  body.addEventListener('input', e => {
    const t = e.target, d = draft;
    if (t.matches('[data-vq]')) { q = t.value; clearTimeout(qt); qt = setTimeout(() => { draw(); keepFocus('[data-vq]'); }, 200); }
    if (t.matches('[data-vtext]')) R.vtext = t.value;
    if (t.matches('[data-cname]')) d.name = t.value;
    if (d && voiceEditorInput(t, d)) return;
    if (t.matches('[data-cmixw]')) { d.mix[+t.dataset.cmixw][1] = +t.value; t.parentElement.querySelector('output').textContent = t.value + '%'; }
  });
  body.addEventListener('toggle', e => { const g = e.target.closest && e.target.closest('[data-vg]'); if (g) openG[g.dataset.vg] = g.open; }, true);
  body.addEventListener('change', e => { const t = e.target; if (draft && voiceEditorChange(t, draft, draw)) return; if (t.matches('[data-cmixv]')) draft.mix[+t.dataset.cmixv][0] = t.value; if (t.matches('[data-cdlg]')) draft.dlg = t.value; if (t.matches('[data-vlang]')) { lang = t.value; draw(); } });
  body.addEventListener('click', async e => {
    if (e.target.closest('.vbyp')) return; // the on/off switches in the editor's section headers
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    const hearDraft = () => { const fbtn = $('[data-chear]', body); hearVoice({custom: draft}, ($('[data-vtext]', body) || {}).value, fbtn); };
    if (draft && tab === 'create' && voiceEditorClick(b, draft, openG, draw, hearDraft)) return;
    if (d.vimport != null) return importVoicesPick(() => { tab = 'mine'; draw(); });
    if (d.vexport != null) return exportVoicesSheet([]);
    if (d.vedit) { const c = customVoice(d.vedit.slice(7)); draft = Object.assign({}, c, {mix: c.mix.map(x => [...x])}); tab = 'create'; draw(); body.closest('.body') && (body.closest('.body').scrollTop = 0); return; }
    if (d.vtab) { tab = d.vtab; if (tab === 'create' && !draft) draft = null; draw(); body.closest('.body') && (body.closest('.body').scrollTop = 0); return; }
    if (d.vfam) { fam = d.vfam; return draw(); }
    if (d.vhear) return hearVoice(d.vhear, ($('[data-vtext]', body) || {}).value, b);
    if (d.vsample) return lightSample(cat.find(x => x.key === d.vsample), b);
    if (d.vuse != null) { useVoice(d.vuse); return draw(); }
    if (d.vmore) { e.stopPropagation(); return menu(b, mItems(/^custom:/.test(d.vmore) ? [['cedit', 'Edit', 'edit'], ['copy', 'Duplicate', 'copy'], ['export', 'Export as a file', 'share'], ['default', 'Use for every book', 'book'], '-', ['rm', 'Remove', 'trash']] : [['edit', 'Make a custom voice from this', 'wand'], ['default', 'Use for every book', 'book'], '-', ['rm', 'Remove', 'trash']]), async v => {
      const id = d.vmore, c = /^custom:/.test(id) && customVoice(id.slice(7));
      if (v === 'cedit') { draft = Object.assign({}, c, {mix: c.mix.map(x => [...x])}); tab = 'create'; return draw(); }
      if (v === 'copy') { S.prefs.customVoices = [...customVoicesFixed(), Object.assign({}, c, {id: 'c' + Date.now().toString(36), name: c.name + ' copy', mix: c.mix.map(x => [...x])})]; save('prefs'); toast('Duplicated'); return draw(); }
      if (v === 'export') return exportVoicesSheet([c.id]);
      if (v === 'edit') { draft = Object.assign({}, VDEF, {id: 'c' + Date.now().toString(36), name: '', base: /^kokoro:/.test(id) ? 'kokoro' : id, mix: /^kokoro:/.test(id) ? [[id.slice(7), 100]] : [], dlg: ''}); tab = 'create'; return draw(); }
      if (v === 'default') { S.prefs.voice = id; save('prefs'); PCACHE.clear(); toast('Every book without its own voice now reads in ' + voiceInfo(id).name); return draw(); }
      if (v === 'rm') {
        if (isPiper(id)) { await API.voices.removeVoice(piperKey(id)); const pv = Object.assign({}, S.prefs.pv); delete pv[piperKey(id)]; S.prefs.pv = pv; }
        if (/^kokoro:/.test(id)) S.prefs.kv = (S.prefs.kv || []).filter(x => 'kokoro:' + x.key !== id);
        if (/^custom:/.test(id)) S.prefs.customVoices = (S.prefs.customVoices || []).filter(x => 'custom:' + x.id !== id);
        if (/^server:/.test(id) && S.prefs.vserver) S.prefs.vserver = Object.assign({}, S.prefs.vserver, {voices: S.prefs.vserver.voices.filter(x => 'server:' + x !== id)});
        save('prefs'); toast('Removed'); return draw();
      }
    }); }
    if (d.vstudio != null) {
      busy.studio = 0; draw();
      try {
        const vs = await API.voices.installStudio(p => { busy.studio = p; const btn = $('[data-vstudio]', body), bar = $('.vsect .bar i', body); if (btn) btn.textContent = Math.round(p) + '%'; if (bar) bar.style.width = p + '%'; });
        kcat = vs; studio = true; delete busy.studio;
        if (!(S.prefs.kv || []).length) S.prefs.kv = vs.filter(v => v.key === 'af_heart' || v.key === 'bf_emma');
        save('prefs'); draw(); toast('Studio voices are ready: Heart and Emma are added');
        measureStudio();
      } catch (err) { delete busy.studio; draw(); toast(String(err.message || err)); }
      return;
    }
    if (d.vkadd) { const v = kcat.find(x => x.key === d.vkadd); S.prefs.kv = [...(S.prefs.kv || []), v]; save('prefs'); toast(v.name + ' added'); return draw(); }
    if (d.vget) {
      const v = cat.find(x => x.key === d.vget); busy[v.key] = 0; draw();
      const tick = p => { busy[v.key] = p; const btn = $(`[data-vget="${CSS.escape(v.key)}"]`, body); if (btn) { btn.textContent = Math.round(p) + '%'; const i = btn.closest('.vcard').querySelector('.bar i'); if (i) i.style.width = p + '%'; } };
      try {
        if (!(await API.voices.engineReady())) await API.voices.installEngine(p => tick(p * .3));
        engine = true;
        await API.voices.downloadVoice(v, p => tick(30 + p * .7));
        S.prefs.pv = Object.assign({}, S.prefs.pv, {[v.key]: {name: v.name, language: v.language, country: v.country, quality: v.quality, speakers: v.speakers}}); save('prefs');
        toast(`${cap(v.name)} is ready`, 'Use it', () => { useVoice('piper:' + v.key); draw(); });
      } catch (err) { toast(String(err.message || err)); }
      delete busy[v.key]; return draw();
    }
    if (d.veng != null) { await API.voices.removeEngine(); engine = false; toast('Light engine removed'); return draw(); }
    if (d.vstudiorm != null) { await API.voices.removeStudio(); studio = false; S.prefs.kv = []; save('prefs'); toast('Studio engine removed'); return draw(); }
    // Create
    if (d.cone) { draft.base = 'kokoro'; draft.mix = [[d.cone, 100]]; return draw(); }
    if (d.cblend != null) { const kv = S.prefs.kv || []; draft.base = 'kokoro'; draft.mix = [[kv[0].key, 60], [kv[1].key, 40]]; return draw(); }
    if (d.cbase) { draft.base = d.cbase; draft.mix = []; return draw(); }
    if (d.cmixadd != null) { const free = (S.prefs.kv || []).find(k => !draft.mix.some(m => m[0] === k.key)); draft.mix.push([free.key, 30]); return draw(); }
    if (d.cmixdel) { draft.mix.splice(+d.cmixdel, 1); return draw(); }
    if (d.chear != null) return hearVoice({custom: draft}, ($('[data-vtext]', body) || {}).value, b);
    if (d.corig != null) { return hearVoice(draft.base === 'kokoro' ? {custom: {base: 'kokoro', mix: draft.mix}} : draft.base, ($('[data-vtext]', body) || {}).value, b); }
    if (d.cnew != null) { draft = null; return draw(); }
    if (d.csave != null || d.csaveas != null) {
      if (!draft.name.trim()) { toast('Give your voice a name'); return keepFocus('[data-cname]'); }
      const all = customVoicesFixed(), c = Object.assign({}, draft, {name: draft.name.trim(), mix: draft.mix.map(x => [...x])}); delete c.pre;
      if (d.csaveas != null) { c.id = 'c' + Date.now().toString(36); if (all.some(x => x.name === c.name)) c.name += ' 2'; }
      const i = all.findIndex(x => x.id === c.id);
      S.prefs.customVoices = i >= 0 ? all.map(x => x.id === c.id ? c : x) : [...all, c]; save('prefs'); PCACHE.clear();
      toast(c.name + (i >= 0 ? ' updated' : ' saved'), i >= 0 ? null : 'Use it', () => useVoice('custom:' + c.id)); draft = null; tab = 'mine'; draw(); return c.id;
    }
    // Server
    if (d.vsrvgo != null) {
      let url = (($('[data-vsrv]', body) || {}).value || '').trim().replace(/\/+$/, ''); const key = (($('[data-vsrvk]', body) || {}).value || '').trim();
      if (!/^https:\/\//.test(url)) return toast('Use the server\'s https:// address');
      b.disabled = true; b.textContent = 'Connecting…';
      let voices = [];
      try { const r = await fetch(url + '/v1/audio/voices', {headers: key ? {Authorization: 'Bearer ' + key} : {}, referrerPolicy: 'no-referrer'}); if (r.ok) { const j = await r.json(); voices = (j.voices || j.data || j || []).map(v => typeof v === 'string' ? v : v.id || v.name).filter(Boolean).slice(0, 200); } } catch {}
      S.prefs.vserver = {url, key, voices: voices.length ? voices : ['default']}; save('prefs');
      toast(voices.length ? `Connected: ${voices.length} voices` : 'Connected. Type its voice names below if they aren\'t found.'); return draw();
    }
    if (d.vsrvsave != null) { S.prefs.vserver = Object.assign({}, S.prefs.vserver, {voices: $('[data-vsrvv]', body).value.split(',').map(x => x.trim()).filter(Boolean)}); save('prefs'); toast('Saved'); return draw(); }
    if (d.vsrvoff != null) { S.prefs.vserver = null; save('prefs'); return draw(); }
  });
}
function voicesSheet() { return voicesPage(); }
function useVoice(v) {
  if (R.el) { S.r.voice = v; save('r'); updateTTSUI(); refreshPanel(); } else { S.prefs.voice = v; save('prefs'); if (S.view === 'settings') render(true); }
  PCACHE.clear(); toast(R.el ? 'This book now reads in ' + voiceInfo(v).name : 'Every book without its own voice now reads in ' + voiceInfo(v).name);
}
// How fast Studio voices are made here, for the note in Discover.
async function measureStudio() {
  try { const t = performance.now(); const a = await API.voices.studioSynth('af_heart', 'This is how fast studio voices are made on this device.'); S.prefs.studioSpeed = (a.pcm.length / a.rate) / ((performance.now() - t) / 1000); save('prefs'); } catch {}
}
// A Light voice's own sample from the Piper project, before downloading it.
// Previews: one at a time. The play button turns into a stop button while its preview plays;
// tapping it stops, and starting another preview stops the one playing.
let preview = null; // {btn, stop}
function previewIcon(b, playing) { if (!b || !b.isConnected) return; b.classList.toggle('playing', playing); b.innerHTML = b.matches('.btn') ? ico(playing ? 'pause' : 'play', 16) + (playing ? 'Pause' : b.dataset.label || 'Hear it') : ico(playing ? 'stop' : 'play', b.matches('.vplay') ? 20 : 18); b.setAttribute('aria-label', (playing ? 'Stop ' : 'Hear ') + (b.dataset.name || 'this voice')); }
function stopPreview() { const p = preview; preview = null; if (p) { try { p.stop(); } catch {} previewIcon(p.btn, false); } }
function startPreview(b, stop) { stopPreview(); preview = {btn: b, stop}; previewIcon(b, true); }
function endPreview(b) { if (preview && preview.btn === b) { preview = null; previewIcon(b, false); } }
async function lightSample(v, b) {
  if (preview && preview.btn === b) return stopPreview();
  const a = new Audio(); let gone = false;
  startPreview(b, () => { gone = true; a.pause(); });
  const dir = v.onnx.slice(0, v.onnx.lastIndexOf('/'));
  try {
    const r = await fetch(`https://huggingface.co/rhasspy/piper-voices/resolve/main/${dir}/samples/speaker_0.mp3`, {referrerPolicy: 'no-referrer'}); if (!r.ok) throw 0;
    const blob = await r.blob(); if (gone) return;
    a.src = URL.createObjectURL(blob); a.onended = () => endPreview(b); await a.play();
  } catch { if (!gone) { toast("Couldn't play a sample of that voice"); endPreview(b); } }
}
async function hearVoice(v, text, b) {
  if (b && preview && preview.btn === b) return stopPreview();
  text = (text || '').trim() || 'It was a quiet night, and the lanterns were moving again.';
  if (R.tts && R.tts.on) readerClick(document.body, {tts: 'toggle'}); // a preview pauses reading aloud
  let gone = false;
  if (b) startPreview(b, () => { gone = true; API.voices.stop(); if ('speechSynthesis' in window) speechSynthesis.cancel(); });
  try {
    if (typeof v === 'string' && !isBuiltin(v)) {
      const u = new SpeechSynthesisUtterance(text); const sv = ttsVoices().find(x => x.name === v); if (sv) u.voice = sv;
      u.onend = u.onerror = () => endPreview(b); speechSynthesis.cancel(); speechSynthesis.speak(u);
    } else {
      const parts = await synthLine(v, text, {}); if (gone) return;
      await API.voices.play(parts, audioOpts(v)); endPreview(b);
    }
  } catch (e) { if (!gone) { toast(friendlyVoiceErr(e)); endPreview(b); } }
}
function friendlyVoiceErr(e) { const m = String(e && e.message || e); return /engine-missing|voice-missing/.test(m) ? "That voice isn't on this device yet" : /Failed to fetch|NetworkError/.test(m) ? "Couldn't reach the voice server" : m; }

/* ---------- making the speech ---------- */
const PCACHE = new Map();
// Resolve a voice (or {custom}) to what the engine needs: engine, voice, blend and the voice's own sound.
function resolveVoice(v) {
  const c = typeof v === 'object' ? v.custom : /^custom:/.test(v) ? customVoice(v.slice(7)) : null;
  if (c) return c.base === 'kokoro' ? {eng: 'kokoro', voice: c.mix[0] && c.mix[0][0], mix: c.mix, tw: c} : Object.assign(resolveVoice(c.base), {tw: c});
  if (isPiper(v)) return {eng: 'piper', voice: piperKey(v), speaker: piperSpk(v), tw: null};
  if (/^kokoro:/.test(v)) return {eng: 'kokoro', voice: v.slice(7), tw: null};
  if (/^server:/.test(v)) return {eng: 'server', voice: v.slice(7), tw: null};
  return {eng: 'system', voice: v, tw: null};
}
// Words → speech text: the reader's pronunciations, then smart reading.
function prepText(text) {
  const says = [...(R.el ? S.r.ttsSays || [] : []), ...(S.prefs.ttsSays || [])];
  for (const [w, x] of says) text = text.replace(new RegExp('(^|[^\\p{L}])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^\\p{L}])', 'giu'), '$1' + x);
  return ttsOpt('ttsClean') ? smartRead(text) : text;
}
// One sentence → audio parts (narration and dialogue can be different voices; italics a touch slower and higher).
async function synthLine(v, text, o) {
  const r = resolveVoice(v), segs = [];
  const dlgOn = o.sentence ? ttsOpt('ttsDlg') : false, dlgV = r.tw && r.tw.dlg ? (r.tw.dlg === 'none' ? '' : r.tw.dlg) : ttsOpt('ttsDlgVoice');
  // split into quoted and unquoted parts
  const re = /([“"][^”"]+[”"])/g; let last = 0, m;
  const parts = [];
  if (dlgOn && dlgV) { while ((m = re.exec(text))) { if (m.index > last) parts.push([text.slice(last, m.index), false]); parts.push([m[1], true]); last = m.index + m[1].length; } }
  if (last < text.length) parts.push([text.slice(last), false]);
  const emph = o.sentence && ttsOpt('ttsEmph') ? o.emph || [] : [];
  for (const [p, isDlg] of parts) {
    if (!p.trim()) continue;
    const vv = isDlg ? dlgV : v;
    // italic words, read a little slower and higher for stress
    const chunks = emph.length ? splitEmph(p, emph) : [[p, false]];
    for (const [c, em] of chunks) if (c.trim()) segs.push(await synthOne(vv, prepText(c), Object.assign({}, o, em ? {stress: true} : {})));
  }
  return segs;
}
function splitEmph(text, words) {
  const set = new Set(words.map(w => w.toLowerCase())), toks = text.split(/(\s+)/), out = [];
  for (const t of toks) { const em = set.has(t.replace(/[^\p{L}'-]/gu, '').toLowerCase()) && t.trim(); const lastc = out[out.length - 1]; if (lastc && lastc[1] === !!em) lastc[0] += t; else out.push([t, !!em]); }
  return out;
}
async function synthOne(v, text, o) {
  const r = resolveVoice(v), tw = r.tw || {};
  // Humanize: a small change of pace and pitch per sentence. Seeded by the text, so a sentence made
  // ahead of time is the same one found in the cache when its turn comes.
  let seed = 0; for (let i = 0; i < text.length; i++) seed = (seed * 31 + text.charCodeAt(i)) | 0;
  const rnd = () => { seed = (seed * 1103515245 + 12345) | 0; return ((seed >>> 8) & 0xffff) / 0xffff; };
  const human = o.sentence ? ttsOpt('ttsHuman') / 100 : 0, jit = () => 1 + (rnd() * 2 - 1) * human * .035;
  // A custom voice (u9) is made in two steps: the engine reads at the voice's rate and stability,
  // then the effects engine (12-voicefx.js) does pitch, formant and the whole effect chain.
  const fx = voiceFxNeeded(tw), eo = fx ? voiceEngineOpts(tw) : null;
  const speed = ttsOpt('ttsSpeed') * (fx ? tw.speed || 1 : 1) * (o.stress ? .93 : 1) * jit(), pitch = ttsOpt('ttsPitch') * (fx ? 1 : tw.pitch || 1) * (o.stress ? 1.03 : 1) * jit();
  const key = [v && v.custom ? JSON.stringify(v.custom) : v, fx ? JSON.stringify(tw) : '', text, speed.toFixed(3), pitch.toFixed(3), ttsOpt('ttsExpr'), ttsOpt('ttsVar')].join('|');
  if (PCACHE.has(key)) return PCACHE.get(key);
  let p;
  if (r.eng === 'piper') p = API.voices.synth(r.voice, text, {speed, pitch, expression: eo ? eo.expr : tw.expr != null && !r.mix ? tw.expr : ttsOpt('ttsExpr'), variation: eo ? eo.var : tw.var != null ? tw.var : ttsOpt('ttsVar'), speaker: r.speaker});
  else if (r.eng === 'kokoro') p = API.voices.studioSynth(r.voice, text, {speed, pitch, mix: r.mix});
  else if (r.eng === 'server') p = serverSynth(r.voice, text, speed);
  else throw new Error('Pick a built-in voice to use this');
  if (fx) p = p.then(async a => { const buf = await VFX_ENGINE.render(a.pcm, a.rate, Object.assign({}, tw, {speed: 1})); return {pcm: buf.getChannelData(0), rate: buf.sampleRate}; });
  p = p.then(a => Object.assign(a, {pitch}));
  PCACHE.set(key, p); p.catch(() => PCACHE.delete(key));
  while (PCACHE.size > 12) PCACHE.delete(PCACHE.keys().next().value);
  return p;
}
async function serverSynth(voice, text, speed) {
  const sv = S.prefs.vserver; if (!sv) throw new Error("The voice server isn't connected");
  const r = await fetch(sv.url + '/v1/audio/speech', {method: 'POST', referrerPolicy: 'no-referrer', headers: Object.assign({'Content-Type': 'application/json'}, sv.key ? {Authorization: 'Bearer ' + sv.key} : {}), body: JSON.stringify({model: 'tts-1', voice, input: text, speed, response_format: 'wav'})});
  if (!r.ok) throw new Error('The voice server answered ' + r.status);
  return API.voices.decode(await r.arrayBuffer());
}
// The sound settings for playing (the custom voice's own tone adds to the book's).
function audioOpts(v) {
  const tw = resolveVoice(v).tw || {};
  return {volume: ttsOpt('ttsVol'), bass: ttsOpt('ttsBass') + (tw.bass || 0), treble: ttsOpt('ttsTreble') + (tw.treble || 0), master: ttsOpt('ttsMaster'), room: ttsOpt('ttsRoom') / 100};
}
function sentenceText(i) { return sentSpans(i).flatMap(s => $$('.w', s)).map(w => w.textContent).join(' '); }
function sentenceEmph(i) { return sentSpans(i).flatMap(s => $$('em .w, i .w', s)).map(w => w.textContent.replace(/[^\p{L}'-]/gu, '')); }
// Read sentence t.s with a built-in voice: make it (and the next ones meanwhile), play it, follow the words.
// Long sentences are read in pieces (split at commas, semicolons and dashes): the first piece starts
// playing while the rest are still being made, and the pieces are made on several workers at once,
// so a long sentence no longer means a long silence first.
function speechPieces(text) {
  // the first piece is short, so the voice starts quickly even on a slow phone
  const out = []; let cur = '';
  const max = () => out.length ? 120 : 60;
  for (const bit of text.split(/(?<=[,;:—–])\s+/)) {
    if (cur && (cur + ' ' + bit).length > max()) { out.push(cur); cur = bit; } else cur = cur ? cur + ' ' + bit : bit;
    while (cur.length > max() * 1.6) { const cut = cur.lastIndexOf(' ', max()); if (cut < 30) break; out.push(cur.slice(0, cut)); cur = cur.slice(cut + 1); }
  }
  if (cur) out.push(cur);
  return out;
}
function voiceSpeak(t, text, ws, starts) {
  const gen = t.gen = (t.gen || 0) + 1, v = ttsVoiceSel();
  t.w = 0; showTTSPos(false); touchSess();
  const piecesOf = i => { const tx = sentenceText(i), emph = sentenceEmph(i); return speechPieces(tx).map(p => ({p, make: () => synthLine(v, p, {sentence: true, emph})})); };
  const mine = piecesOf(t.s);
  const made = mine.map(x => x.make()); // all pieces of this sentence at once, in order
  for (let k = 1; k <= 2; k++) if (sentenceText(t.s + k)) piecesOf(t.s + k).slice(0, 2).forEach(x => x.make().catch(() => {})); // the next ones meanwhile
  const stopped = e => { if (gen !== t.gen) return; t.on = false; updateTTSUI(); const m = friendlyVoiceErr(e); if (/isn't on this device/.test(m)) toast(m, 'Voices', () => voicesPage()); else toast('Reading aloud stopped: ' + m); };
  let off = 0;
  const next = async j => {
    if (gen !== t.gen || !t.on) return;
    if (j >= mine.length) { t.s++; t.w = 0; setTimeout(() => { if (gen === t.gen && t.on) { ttsSpeak(); savePos(); } }, ttsPause(t.s - 1) * 1000); return; }
    const parts = await made[j]; if (gen !== t.gen || !t.on) return;
    const o0 = off, len = mine[j].p.length + 1; off += len;
    const ended = await API.voices.play(parts, Object.assign(audioOpts(v), {onTime: f => {
      if (gen !== t.gen) return; const c = o0 + f * len; let i = starts.findIndex((s, q) => c >= s && (q === starts.length - 1 || c < starts[q + 1])); if (i < 0) i = 0;
      if (i !== t.w) { t.w = i; markWord(ws, i); pipWord(i); }
    }}));
    if (!ended) return;
    const cv = resolveVoice(v).tw, extra = cv && cv.u9 && /[,;:—–]$/.test(mine[j].p) ? Math.max(0, (cv.pcomma - 100) / 100) * .25 : 0; // a custom voice's longer comma pauses
    if (extra) await new Promise(r => setTimeout(r, extra * 1000));
    return next(j + 1);
  };
  next(0).catch(stopped);
}

/* ---------- smart reading: say numbers, money, dates and abbreviations like a narrator ---------- */
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = 'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
function numWords(n) {
  n = Math.floor(n); if (n < 0) return 'minus ' + numWords(-n);
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + numWords(n % 100) : '');
  for (const [v, w] of [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]) if (n >= v) return numWords(n / v) + ' ' + w + (n % v ? (n % v < 100 ? ' and ' : ' ') + numWords(n % v) : '');
  return String(n);
}
function yearWords(n) { if (n % 1000 < 10 && n % 1000 > 0 && n >= 2000) return numWords(n); if (n % 100 === 0) return numWords(n / 100) + ' hundred'; return numWords(Math.floor(n / 100)) + ' ' + (n % 100 < 10 ? 'oh ' + ONES[n % 100] : numWords(n % 100)); }
function ordWords(n) { const w = numWords(n); return w.replace(/(one|two|three|five|eight|nine|twelve|y|t)$/, m => ({one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth', y: 'ieth', t: 'th'})[m]).replace(/([^h])$/, '$1th').replace(/thth$/, 'th'); }
function romanVal(r) { const v = {I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000}; let n = 0; for (let i = 0; i < r.length; i++) { const a = v[r[i]], b = v[r[i + 1]] || 0; n += a < b ? -a : a; } return n; }
const ABBR = {'Mr.': 'Mister', 'Mrs.': 'Missus', 'Ms.': 'Miz', 'Dr.': 'Doctor', 'St.': 'Saint', 'Mt.': 'Mount', 'Jr.': 'Junior', 'Sr.': 'Senior', 'Prof.': 'Professor', 'Capt.': 'Captain', 'Lt.': 'Lieutenant', 'Gen.': 'General', 'Col.': 'Colonel', 'Sgt.': 'Sergeant', 'Rev.': 'Reverend', 'Hon.': 'Honourable', 'vs.': 'versus', 'etc.': 'et cetera', 'e.g.': 'for example', 'i.e.': 'that is', 'approx.': 'approximately', 'No.': 'number', 'p.': 'page', 'pp.': 'pages', 'ch.': 'chapter', 'Ch.': 'Chapter', 'vol.': 'volume', 'Vol.': 'Volume'};
function smartRead(s) {
  s = s.replace(/(^|\s)(Mr\.|Mrs\.|Ms\.|Dr\.|St\.|Mt\.|Jr\.|Sr\.|Prof\.|Capt\.|Lt\.|Gen\.|Col\.|Sgt\.|Rev\.|Hon\.|vs\.|etc\.|e\.g\.|i\.e\.|approx\.|No\.(?=\s*\d)|pp?\.(?=\s*\d)|[Cc]h\.(?=\s*\d)|[Vv]ol\.(?=\s*\d))/g, (m, a, b) => a + ABBR[b]);
  s = s.replace(/\b(Chapter|Book|Part|Volume|Act|Scene|Stave|Canto|Section|Appendix)\s+([IVXLCDM]{1,7})\b/g, (m, w, r) => w + ' ' + cap(numWords(romanVal(r))));
  s = s.replace(/\b([A-Z][a-z]+)\s+(I{2,3}|IV|VI{0,3}|IX|XI{0,3}|XIV|XV)\b/g, (m, w, r) => w + ' the ' + cap(ordWords(romanVal(r))));
  s = s.replace(/([$£€])\s?(\d[\d,]*)(?:\.(\d{2}))?\b/g, (m, c, a, b) => { const n = +a.replace(/,/g, ''), u = {'$': ['dollar', 'cent'], '£': ['pound', 'penny'], '€': ['euro', 'cent']}[c]; return numWords(n) + ' ' + u[0] + (n === 1 ? '' : 's') + (b && +b ? ' and ' + numWords(+b) + ' ' + (u[1] === 'penny' ? (+b === 1 ? 'penny' : 'pence') : u[1] + (+b === 1 ? '' : 's')) : ''); });
  s = s.replace(/\b(\d+)(st|nd|rd|th)\b/g, (m, n) => ordWords(+n));
  s = s.replace(/\b(\d+(?:\.\d+)?)\s?%/g, (m, n) => n + ' percent');
  s = s.replace(/\b(1[0-9]|20)(\d\d)s\b/g, (m, a, b) => yearWords(+(a + b)).replace(/y$/, 'ie') + 's');
  s = s.replace(/\b(1[1-9]\d\d|20\d\d)\b(?![.,]\d)/g, (m, y) => yearWords(+y));
  s = s.replace(/\b\d{1,3}(,\d{3})+\b|\b\d{1,9}\b(?![.,]\d)/g, m => numWords(+m.replace(/,/g, '')));
  return s.replace(/&/g, ' and ').replace(/\s+/g, ' ');
}

/* ---------- following along ---------- */
function markWord(ws, i) {
  $$('.speakw', R.el).forEach(x => x.classList.remove('speakw'));
  if (gOpt('ttsFollow') === 'karaoke') ws.forEach((w, j) => w.classList.toggle('spoken', j < i));
  if (ws[i]) { ws[i].classList.add('speakw'); followTo(ws[i], false); }
}
// The page turns when the word being read moves onto the next page; if you paged away yourself it
// waits, with a button back to the words being read.
function followTo(el, jump) {
  const t = R.tts; if (!t || !R.el) return;
  const back = $('.rback', R.el);
  if (S.r.layout === 'scroll' || !R.W) { if (jump || gOpt('ttsTurn') !== false) { const r = el.getBoundingClientRect(); if (jump || r.top < 60 || r.bottom > innerHeight - 120) el.scrollIntoView({block: 'center', behavior: jump || !animOn() ? 'auto' : 'smooth'}); } return; }
  const pg = Math.floor(el.offsetLeft / step());
  const away = !jump && t.pg != null && R.page !== t.pg && R.page !== pg;
  if (jump || (!away && gOpt('ttsTurn') !== false)) {
    if (pg !== R.page) { if (jump || Math.abs(pg - R.page) > 1) { setPage(pg); drawInk(); } else turn(pg > R.page ? 1 : -1); }
    t.pg = pg; if (back) back.remove(); return;
  }
  t.pg = pg;
  if (away && !back) R.el.insertAdjacentHTML('beforeend', `<button class="rback" data-rback>${ico('head', 16)}Back to the words being read</button>`);
}

/* ---------- when you leave the app: lock screen controls and a floating sentence window ---------- */
function mediaUpdate(text) {
  if (!R.b) return;
  if ('mediaSession' in navigator) try {
    navigator.mediaSession.metadata = new MediaMetadata({title: text.length > 120 ? text.slice(0, 117) + '…' : text, artist: R.b.t, album: chTitle(R.ch) || '', artwork: R.b.img ? [{src: R.b.img, sizes: '512x512'}] : []});
    navigator.mediaSession.playbackState = R.tts && R.tts.on ? 'playing' : 'paused';
  } catch {}
  pipText(text);
  if (API.isAndroid && API.isTauri) API.invoke('plugin:flnative|media_update', {title: R.b.t, text, playing: !!(R.tts && R.tts.on), bg: gOpt('ttsBg') !== false, pip: gOpt('ttsPip') !== false}).catch(() => {});
}
if ('mediaSession' in navigator) {
  const act = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch {} };
  act('play', () => { if (R.el && (!R.tts || !R.tts.on)) { startTTS(); updateTTSUI(); } });
  act('pause', () => { if (R.tts && R.tts.on) { readerClick(document.body, {tts: 'toggle'}); } });
  act('nexttrack', () => R.tts && readerClick(document.body, {tts: 'fwd'}));
  act('previoustrack', () => R.tts && readerClick(document.body, {tts: 'back'}));
}
// Leaving the app without "keep reading": pause.
document.addEventListener('visibilitychange', () => { if (document.hidden && R.tts && R.tts.on && gOpt('ttsBg') === false) readerClick(document.body, {tts: 'toggle'}); if (document.hidden && R.tts && R.tts.on && gOpt('ttsPip') !== false) pipOpen(); });
// Android: buttons pressed in the notification come back here.
if (API.isAndroid && API.isTauri) setInterval(() => { if (!R.tts) return; API.invoke('plugin:flnative|media_poll').then(r => { if (r && !!r.pip !== R.inPip) { R.inPip = !!r.pip; pipViewCheck(); } const a = r && r.action; if (!a) return; if (a === 'toggle') readerClick(document.body, {tts: 'toggle'}); if (a === 'next') readerClick(document.body, {tts: 'fwd'}); if (a === 'prev') readerClick(document.body, {tts: 'back'}); if (a === 'stop') readerClick(document.body, {tts: 'stop'}); }).catch(() => {}); }, 700);
function pipAvailable() { return (API.isAndroid && API.isTauri) || 'documentPictureInPicture' in window; }
let pipWin = null;
async function pipOpen() {
  if (!('documentPictureInPicture' in window) || pipWin || !R.tts) return; // Android does this itself (picture-in-picture of the whole app)
  try {
    pipWin = await documentPictureInPicture.requestWindow({width: 340, height: 220});
    pipWin.document.body.innerHTML = `<style>body{margin:0;background:#14151a;color:#f3f1ec;font:15px Inter,system-ui,sans-serif;padding:12px 14px}#t{font:17px/1.45 Literata,Georgia,serif;margin:8px 0}#t .pw{background:${getComputedStyle(document.documentElement).getPropertyValue('--acc') || '#5b7cff'};color:#fff;border-radius:4px;padding:0 2px}#t .pd{opacity:.6}small{opacity:.65}button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer;padding:4px 10px}</style><div><b>${esc(R.b.t)}</b><br><small>${esc(chTitle(R.ch) || '')}</small></div><p id="t"></p><div style="text-align:center"><button id="pb" aria-label="Previous sentence">⟲</button><button id="pp" aria-label="Play or pause">⏯</button><button id="pf" aria-label="Next sentence">⟳</button></div>`;
    const d = pipWin.document; d.getElementById('pb').onclick = () => readerClick(document.body, {tts: 'back'}); d.getElementById('pp').onclick = () => readerClick(document.body, {tts: 'toggle'}); d.getElementById('pf').onclick = () => readerClick(document.body, {tts: 'fwd'});
    pipWin.addEventListener('pagehide', () => { pipWin = null; });
    pipText(sentenceText(R.tts.s));
  } catch { pipWin = null; }
}
function pipText(text) {
  if (document.body.classList.contains('pipmode')) pipViewCheck();
  const el = pipWin && pipWin.document.getElementById('t'); if (!el) return;
  el.innerHTML = text.split(' ').map((w, i) => `<span data-i="${i}">${esc(w)}</span>`).join(' ');
}
function pipWord(i) {
  const pv = document.getElementById('pipt'); if (pv) [...pv.children].forEach((x, j) => { x.className = j === i ? 'pw' : j < i ? 'pd' : ''; });
  const el = pipWin && pipWin.document.getElementById('t'); if (!el) return;
  [...el.children].forEach((s, j) => { s.className = j === i ? 'pw' : j < i ? 'pd' : ''; });
}

/* ---------- pronunciation files: import (.pls, .csv, .tsv, .json, .txt) and export (.pls) ---------- */
function parseSays(name, text) {
  const out = [];
  if (/<lexicon/i.test(text)) {
    // W3C Pronunciation Lexicon: <lexeme><grapheme>word</grapheme><alias>say as</alias></lexeme>
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    $$('lexeme', doc).forEach(l => { const g = l.querySelector('grapheme'), a = l.querySelector('alias') || l.querySelector('phoneme'); if (g && a && g.textContent.trim() && a.textContent.trim()) out.push([g.textContent.trim(), a.textContent.trim()]); });
  } else if (/^\s*[[{]/.test(text)) {
    const j = JSON.parse(text);
    (Array.isArray(j) ? j : Object.entries(j)).forEach(x => { const [w, s] = Array.isArray(x) ? x : [x.word || x.grapheme, x.say || x.alias || x.as]; if (w && s) out.push([String(w).trim(), String(s).trim()]); });
  } else {
    text.split(/\r?\n/).forEach(line => {
      if (!line.trim() || /^\s*#/.test(line)) return;
      const m = line.split(/\t|\s*[,;=]\s*|\s+->\s+|\s+=>\s+/).map(x => x.trim().replace(/^"(.*)"$/, '$1'));
      if (m.length >= 2 && m[0] && m[1] && !/^(word|grapheme)$/i.test(m[0])) out.push([m[0], m[1]]);
    });
  }
  return out.slice(0, 5000);
}
function importSays(book) {
  pickFile('.pls,.xml,.csv,.tsv,.json,.txt,text/plain,application/pls+xml', async f => {
    let rows; try { rows = parseSays(f.name, await f.text()); } catch { return toast("That file couldn't be read"); }
    if (!rows.length) return toast('No words found in that file');
    const scopeBook = book && (R.sayScope || 'book') === 'book', cur = (scopeBook ? S.r.ttsSays : S.prefs.ttsSays) || [];
    const curMap = new Map(cur.map(([w, x]) => [w.toLowerCase(), x]));
    const items = rows.map(([w, x]) => ({w, x, old: curMap.get(w.toLowerCase())})).filter(i => i.old !== i.x);
    if (!items.length) return toast('Nothing new: you already have all of these');
    const ov = sheet('Import pronunciations', `<p class="sm"><b>${esc(f.name)}</b> · ${rows.length} word${rows.length === 1 ? '' : 's'}, ${items.length} new or changed. They go to ${scopeBook ? 'this book' : 'all books'}.</p>
      <div class="implist">${items.slice(0, 300).map((i, n) => `<label class="row"><span class="grow"><b>${esc(i.w)}</b><small>said as “${esc(i.x)}”${i.old ? ` (you have “${esc(i.old)}”) · changed` : ' · new'}</small></span><input type="checkbox" data-impw="${n}" ${i.old ? '' : 'checked'}></label>`).join('')}${items.length > 300 ? `<p class="muted xs">…and ${items.length - 300} more, all added.</p>` : ''}</div>`,
      {center: true, foot: `<button class="btn ghost" data-impno>Cancel</button><button class="btn pri" data-impok>Add them</button>`});
    ov.querySelector('[data-impno]').onclick = () => closeOv(ov);
    ov.querySelector('[data-impok]').onclick = () => {
      const pick = items.filter((i, n) => n >= 300 || ($(`[data-impw="${n}"]`, ov) || {}).checked);
      const map = new Map(cur.map(([w, x]) => [w.toLowerCase(), [w, x]])); pick.forEach(i => map.set(i.w.toLowerCase(), [i.w, i.x]));
      const next = [...map.values()];
      if (scopeBook) { S.r.ttsSays = next; save('r'); } else { S.prefs.ttsSays = next; save('prefs'); }
      PCACHE.clear(); closeOv(ov); toast(`Added ${pick.length} pronunciation${pick.length === 1 ? '' : 's'}`); if (R.el) refreshPanel(); else render(true);
    };
  });
}
function exportSays(book) {
  const list = [...(book ? S.r.ttsSays || [] : []), ...(S.prefs.ttsSays || [])];
  if (!list.length) return toast('No pronunciations to export yet');
  const x = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const pls = `<?xml version="1.0" encoding="UTF-8"?>\n<lexicon version="1.0" xmlns="http://www.w3.org/2005/01/pronunciation-lexicon" alphabet="x-sampa" xml:lang="${esc(R.el ? bookLang() : 'en')}">\n${list.map(([w, s]) => `  <lexeme><grapheme>${x(w)}</grapheme><alias>${x(s)}</alias></lexeme>`).join('\n')}\n</lexicon>\n`;
  API.download('FluidLibrary pronunciations.pls', pls, 'application/pls+xml');
}
function pickFile(accept, cb) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.style.display = 'none';
  i.onchange = () => { if (i.files[0]) cb(i.files[0]); i.parentNode.removeChild(i); }; document.body.appendChild(i); i.click();
}

// Stop whatever voice is speaking right now (the position stays where it is).
function pauseVoices() {
  API.voices.stop();
  if (NTTS) API.invoke('plugin:flnative|tts_stop').catch(() => {}); else if ('speechSynthesis' in window) speechSynthesis.cancel();
  if ('mediaSession' in navigator) try { navigator.mediaSession.playbackState = 'paused'; } catch {}
}
function mediaStop() {
  if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; } catch {}
  if (API.isAndroid && API.isTauri) API.invoke('plugin:flnative|media_stop').catch(() => {});
  if (pipWin) { try { pipWin.close(); } catch {} pipWin = null; }
}
// Android's picture-in-picture shrinks the whole app: show just the book and the sentence being read.
function pipViewCheck() {
  const small = (R.inPip || (innerWidth < 520 && innerHeight < 420)) && R.el && R.tts;
  document.body.classList.toggle('pipmode', !!small);
  let v = document.getElementById('pipview');
  if (small && !v) { v = document.createElement('div'); v.id = 'pipview'; document.body.appendChild(v); }
  if (small) { v.innerHTML = `<b>${esc(R.b.t)}</b><p id="pipt"></p>`; const t = R.tts; const words = sentenceText(t.s).split(' '); v.querySelector('#pipt').innerHTML = words.map((w, j) => `<span class="${j === t.w ? 'pw' : j < t.w ? 'pd' : ''}">${esc(w)}</span>`).join(' '); }
  else if (v) v.parentNode.removeChild(v);
}
addEventListener('resize', pipViewCheck);
