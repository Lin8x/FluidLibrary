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
  ...VS.custom.map(c => ({id: 'c:' + c.id, kind: 'Custom', name: c.name, sub: voiceBlurb(c) + (c.dlg && c.dlg !== 'none' ? ' · dialogue: ' + (c.dlg.startsWith('k:') ? (KVOICES.find(v => 'k:' + v.key === c.dlg) || {}).name : c.dlg.startsWith('p:') ? (PVOICES.find(v => 'p:' + v.key === c.dlg) || {}).name : (VS.custom.find(x => 'c:' + x.id === c.dlg) || {}).name) : '')})),
  ...(VS.server ? VS.server.voices.map(v => ({id: 's:' + v, kind: 'Server', name: v, sub: 'On ' + VS.server.url})) : []),
];
const KINDC = {Light: '', Studio: 'acc', Custom: 'ok', Server: ''};
/* round 8d: the voice editor follows how pro voice tools are laid out (pitch and formant shifters,
   channel strips, voice changers): the speech engine's own settings first, then pitch and formant,
   then a chain of effect modules in signal order. Every module has an on/off switch (bypass), the
   effects have a Mix (dry/wet), and every control uses its real unit: semitones and cents, Hz, ms,
   dB and ratio. Simple shows the handful most people need; Advanced shows every control.
   [key, label, help, min, max, step, unit, default, lightOnly, simple] */
const VPROPS = [
  ['Delivery', [
    ['speed', 'Rate', 'Speaking speed', .5, 3, .05, '×', 1, false, true],
    ['inton', 'Pitch range', 'How far the pitch moves: flat and calm, or lively', 0, 200, 5, '%', 100, false, true],
    ['stab', 'Stability', 'Higher is steadier and more even; lower is more varied from sentence to sentence', 0, 100, 1, '%', 70],
  ]],
  ['Pitch and formant', [
    ['pitch', 'Pitch', 'The note the voice speaks on. The voice stays the same person', -12, 12, .5, 'st', 0, false, true],
    ['cents', 'Fine tune', 'Hundredths of a semitone', -100, 100, 1, 'ct', 0],
    ['formant', 'Formant', 'The size of the voice: lower is deeper and bigger (more masculine), higher is lighter and smaller (more feminine)', -12, 12, .1, 'st', 0, false, true],
  ]],
  ['Voice quality', [
    ['breath', 'Breathiness', 'Clear, or soft and airy like a whisper', 0, 100, 1, '%', 0, false, true],
    ['rasp', 'Roughness', 'Smooth, or rough and gravelly', 0, 100, 1, '%', 0, false, true],
  ]],
  ['EQ', [
    ['lowcut', 'Low cut', 'Removes rumble below this', 20, 400, 5, 'Hz', 70],
    ['warmth', 'Low shelf', 'Bass: thinner or warmer', -12, 12, .5, 'dB', 0, false, true],
    ['warmf', 'Low shelf frequency', '', 60, 400, 5, 'Hz', 150],
    ['body', 'Low mid', 'Body: thin or full', -12, 12, .5, 'dB', 0],
    ['bodyf', 'Low mid frequency', '', 200, 1000, 10, 'Hz', 400],
    ['presence', 'High mid', 'Presence: further back or more upfront', -12, 12, .5, 'dB', 0],
    ['presf', 'High mid frequency', '', 1500, 6000, 50, 'Hz', 3000],
    ['clarity', 'High shelf', 'Air: softer or crisper', -12, 12, .5, 'dB', 0, false, true],
    ['clarf', 'High shelf frequency', '', 4000, 14000, 100, 'Hz', 8000],
    ['highcut', 'High cut', 'Removes hiss above this', 4000, 20000, 100, 'Hz', 20000],
  ]],
  ['Compressor', [
    ['thresh', 'Threshold', 'Words louder than this are turned down', -40, 0, .5, 'dB', -18],
    ['ratio', 'Ratio', 'How much they are turned down', 1, 10, .1, ':1', 3],
    ['attack', 'Attack', 'How quickly it reacts', 1, 100, 1, 'ms', 10],
    ['release', 'Release', 'How quickly it lets go', 20, 500, 5, 'ms', 120],
    ['makeup', 'Makeup gain', 'Brings the level back up', 0, 12, .5, 'dB', 3],
  ]],
  ['De-esser', [
    ['deessf', 'Frequency', 'Where the sharp "s" sounds are', 4000, 10000, 100, 'Hz', 6500],
    ['deess', 'Range', 'How much they can be turned down', 0, 12, .5, 'dB', 4],
  ]],
  ['Distortion', [
    ['drive', 'Drive', 'Clean to growling and overdriven', 0, 100, 1, '%', 30],
    ['tone', 'Tone', 'Darker or brighter distortion', 0, 100, 1, '%', 50],
    ['distmix', 'Mix', 'Dry voice to fully distorted', 0, 100, 1, '%', 100],
  ]],
  ['Ring modulator', [
    ['robnote', 'Frequency', 'Low for a buzzing machine voice, high for a metallic, alien one', 30, 400, 5, 'Hz', 90],
    ['robmix', 'Mix', '', 0, 100, 1, '%', 70],
  ]],
  ['Harmonizer', [
    ['iv1', 'Voice 1 interval', 'A second voice this far from the main one', -24, 24, 1, 'st', -12],
    ['under', 'Voice 1 level', '', 0, 100, 1, '%', 50],
    ['iv2', 'Voice 2 interval', '', -24, 24, 1, 'st', 12],
    ['over', 'Voice 2 level', '', 0, 100, 1, '%', 0],
  ]],
  ['Band-pass filter', [
    ['rlow', 'Low cut', 'Removes everything below: radios and phones lose the bass', 150, 1200, 10, 'Hz', 400],
    ['rhigh', 'High cut', 'Removes everything above', 1500, 6000, 50, 'Hz', 3400],
    ['static', 'Noise', 'Hiss and crackle behind the voice', 0, 100, 1, '%', 10],
  ]],
  ['Chorus', [
    ['chrate', 'Rate', 'How fast it shimmers', .1, 5, .1, 'Hz', .8],
    ['chdepth', 'Depth', 'How wide', 0, 100, 1, '%', 30],
    ['chmix', 'Mix', '', 0, 100, 1, '%', 40],
  ]],
  ['Vibrato', [
    ['vibrate', 'Rate', 'Wavering speed: ghostly or underwater', 1, 10, .1, 'Hz', 5],
    ['vibdepth', 'Depth', 'How far the pitch wavers', 0, 100, 1, 'ct', 25],
  ]],
  ['Delay', [
    ['echot', 'Time', 'Time between repeats', 50, 1000, 10, 'ms', 250],
    ['feedback', 'Feedback', 'How many repeats', 0, 90, 1, '%', 35],
    ['echomix', 'Mix', '', 0, 100, 1, '%', 25],
  ]],
  ['Reverb', [
    ['size', 'Size', 'Small booth to a cathedral', 0, 100, 1, '%', 30],
    ['decay', 'Decay', 'How long the room rings', .2, 8, .1, 's', 1.2],
    ['predelay', 'Pre-delay', 'Gap before the room answers', 0, 150, 1, 'ms', 20],
    ['revmix', 'Mix', 'Dry to roomy', 0, 100, 1, '%', 15, false, true],
  ]],
  ['Output', [
    ['volume', 'Output gain', 'Louder or quieter than other voices', -24, 12, .5, 'dB', 0, false, true],
  ]],
  ['Pauses', [
    ['psent', 'After sentences', 'Shorter or longer than Reading style sets', 0, 300, 5, '%', 100],
    ['pcomma', 'At commas and dashes', '', 0, 300, 5, '%', 100],
    ['ppara', 'Between paragraphs', '', 0, 300, 5, '%', 100],
  ]],
];
// Modules with an on/off switch, and whether they're on for a new voice (like a channel strip's defaults).
const VMOD = {EQ: ['eqOn', 1, 'Shape the tone, band by band'], Compressor: ['compOn', 1, 'Evens out loud and quiet words'], 'De-esser': ['deessOn', 1, 'Tames sharp "s" and "sh" sounds'],
  Distortion: ['distOn', 0, 'Overdrive and grit'], 'Ring modulator': ['robotOn', 0, 'Metallic, robotic tone'], Harmonizer: ['octOn', 0, 'Extra voices at other pitches'],
  'Band-pass filter': ['radioOn', 0, 'Only a band of frequencies: radio, phone, walkie-talkie'], Chorus: ['chorOn', 0, 'Several voices at once'], Vibrato: ['vibOn', 0, 'A wavering pitch'],
  Delay: ['delayOn', 0, 'Echoes'], Reverb: ['revOn', 1, 'The room the voice is in']};
const VMODHELP = {Delivery: 'How the speech engine reads', 'Pitch and formant': 'Lower or higher, and the size of the voice', 'Voice quality': 'Breath and grit in the voice', Output: 'Final level, with a limiter so it never clips', Pauses: 'Timing between sentences and paragraphs'};
const VDEF = Object.assign(Object.fromEntries(VPROPS.flatMap(([, ps]) => ps.map(x => [x[0], x[7]]))), Object.fromEntries(Object.values(VMOD).map(([k, on]) => [k, on])), {u9: 1});
const fmtV = (v, u) => u === '×' ? (+v).toFixed(2).replace(/0$/, '') + '×' : u === ':1' ? v + ':1' : (['dB', 'st', 'ct'].includes(u) || (u === '%' && v < 0) ? ((v > 0 ? '+' : '') + v) : v) + ({dB: ' dB', st: ' semitones', ct: ' cents', Hz: ' Hz', ms: ' ms', s: ' s', '%': '%'}[u] || '');
/* Characters: they set effect modules outright (switching others off), starting from the voice's own sound. */
const VFX = [
  ['none', 'None', {}],
  ['demon', 'Demon', {pitch: -7, formant: -4, inton: 70, octOn: 1, under: 70, distOn: 1, drive: 35, revOn: 1, revmix: 30, decay: 2.5}],
  ['robot', 'Robot', {robotOn: 1, robmix: 80, robnote: 90, inton: 0, stab: 100, chorOn: 1, chmix: 20}],
  ['radio', 'Radio', {radioOn: 1, rlow: 400, rhigh: 3400, static: 15, distOn: 1, drive: 20, revOn: 0}],
  ['phone', 'Telephone', {radioOn: 1, rlow: 500, rhigh: 3000, static: 0, distOn: 1, drive: 10, revOn: 0}],
  ['walkie', 'Walkie-talkie', {radioOn: 1, rlow: 600, rhigh: 2600, static: 40, distOn: 1, drive: 45, revOn: 0}],
  ['cave', 'Cave', {delayOn: 1, echot: 320, feedback: 45, echomix: 40, revOn: 1, revmix: 45, decay: 4, size: 90}],
  ['ghost', 'Ghost', {breath: 60, octOn: 1, under: 0, over: 30, vibOn: 1, vibdepth: 40, vibrate: 3, delayOn: 1, echot: 400, echomix: 30, revOn: 1, revmix: 45}],
  ['giant', 'Giant', {pitch: -5, formant: -5, speed: .85, octOn: 1, under: 40, revOn: 1, revmix: 30, size: 80}],
  ['tiny', 'Tiny', {pitch: 7, formant: 5, speed: 1.15}],
  ['alien', 'Alien', {formant: 3, robotOn: 1, robmix: 35, robnote: 220, vibOn: 1, vibdepth: 55, octOn: 1, under: 0, over: 25}],
  ['announcer', 'Stadium', {radioOn: 1, rlow: 250, rhigh: 6000, static: 0, delayOn: 1, echot: 180, echomix: 25, revOn: 1, revmix: 50, decay: 3, size: 95, compOn: 1, ratio: 6}],
];
const VOWN = ['speed', 'inton', 'stab', 'pitch', 'cents', 'formant', 'breath', 'rasp']; // the voice's own settings a character may change
const FXKEYS = Object.keys(VDEF).filter(k => !VOWN.includes(k) && !['psent', 'pcomma', 'ppara', 'volume', 'u9'].includes(k) && !VPROPS.find(([g]) => g === 'EQ')[1].some(x => x[0] === k) && !['eqOn', 'compOn', 'deessOn', 'thresh', 'ratio', 'attack', 'release', 'makeup', 'deessf', 'deess'].includes(k));
/* One-tap shapes: each nudges several controls, like a starting point you then fine-tune. */
const VSHAPES = [
  ['deeper', 'Deeper', {pitch: -3, formant: -1.5, warmth: 3}], ['lighter', 'Lighter', {pitch: 3, formant: 1.5, clarity: 2}],
  ['masc', 'More masculine', {pitch: -4, formant: -2.5, body: 2}], ['fem', 'More feminine', {pitch: 4, formant: 2.5, presence: 2}],
  ['older', 'Older', {speed: .9, pitch: -1, rasp: 30, stab: -15, breath: 10}], ['younger', 'Younger', {speed: 1.08, pitch: 2, formant: 1, inton: 25}],
  ['calm', 'Calmer', {speed: .92, inton: -30, breath: 15}], ['bright', 'Brighter', {inton: 30, presence: 3, clarity: 3}],
  ['whisper', 'Whisper', {breath: 85, volume: -3, inton: -40}], ['gravel', 'Gravelly', {rasp: 60, formant: -1, warmth: 2}],
];
// Earlier drafts: pitch as a ratio, expression as a fraction; round 8's depth (%) became the formant (semitones).
const fixVoice = c => {
  if (!c.u8 && !c.u9) { if (c.pitch != null) c.pitch = Math.round(12 * Math.log2(c.pitch) * 2) / 2; if (c.expr != null) c.expr = Math.round(c.expr * 100); }
  if (!c.u9 && c.depth != null) { c.formant = Math.round(c.depth / 3) / 2; delete c.depth; }
  if (c.vary != null) { c.stab = Math.max(0, 100 - c.vary); delete c.vary; } delete c.expr; delete c.rhythm;
  return Object.assign({}, VDEF, c, {u9: 1});
};
VS.custom = VS.custom.map(fixVoice);
const voiceBlurb = c => (c.base === 'kokoro' ? 'Blend of ' + c.mix.map(([k, w]) => (KVOICES.find(v => v.key === k) || {name: k}).name + ' ' + w + '%').join(', ') : 'Based on ' + ((PVOICES.find(v => 'p:' + v.key === c.base) || {}).name || c.base));
// A voice file: everything needed to rebuild the voice on another device. Base voices are named, not included.
const voiceFile = cs => JSON.stringify({fluidlibrary: 'voice', version: 1, voices: cs.map(c => { const o = Object.assign({}, c); delete o.id; delete o.u8; delete o.u9; delete o.pre; return o; })}, null, 2);

voicesPage = function voicesStudio(tab = 'mine', edit) {
  const ov = sheet('Voices', '<div id="vbody"></div>'); const sh = $('.sheet', ov); sh.classList.add('page');
  sh.querySelector('header').insertAdjacentHTML('afterbegin', `<button class="ib" data-vback aria-label="Back">${ico('chevl')}</button>`); sh.querySelector('[data-vback]').onclick = () => closeOv(ov);
  const body = $('#vbody', ov); const forBook = !!R.el; let busy = {}, q = '', fam = 'all';
  let draft = edit || null; const openG = {};
  const sel = () => forBook ? curPV() : (S.prefs.voiceId || 'en_US-lessac-medium');
  const tabs = () => `<div class="vtabs" role="tablist">${[['mine', 'My voices', 'user'], ['discover', 'Discover', 'search'], ['create', 'Create', 'wand'], ['server', 'Server', 'cloud']].map(([k, l, i]) => `<button role="tab" class="${tab === k ? 'on' : ''}" data-vtab="${k}" aria-selected="${tab === k}">${ico(i, 18)}<span>${l}</span></button>`).join('')}</div>`;
  const tryBox = () => `<div class="vtry"><input type="text" data-vtext value="It was a quiet night in Saltmere, and the lanterns were moving again."><span class="muted xs">Type anything to hear it in a voice</span></div>`;
  const mine = () => {
    const m = allMine(), using = sel();
    return `${tryBox()}<div class="vlist">${m.map(v => `<div class="vitem ${using === v.id || using === v.id.slice(2) ? 'on' : ''}"><button class="vplay" data-vhear="${v.id}" aria-label="Hear ${esc(v.name)}">${ico('play', 20)}</button>
      <span class="grow"><b>${esc(v.name)} <span class="pill ${KINDC[v.kind]}">${v.kind}</span>${using === v.id || using === v.id.slice(2) ? ' <span class="pill acc">In use</span>' : ''}</b><small>${esc(v.sub)}</small></span>
      <span class="vact">${v.kind === 'Custom' ? `<button class="ib" data-vedit="${v.id}" aria-label="Edit ${esc(v.name)}" title="Edit">${ico('edit', 18)}</button>` : ''}<button class="btn sm pri" data-vuse2="${v.id}">Use</button><button class="ib" data-vmore="${v.id}" aria-label="More">${ico('more', 18)}</button></span></div>`).join('') || '<p class="muted sm">No voices yet: find some in Discover.</p>'}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" data-vtab="discover">${ico('search', 16)}Get more voices</button><button class="btn" data-vtab="create">${ico('wand', 16)}Create a custom voice</button><button class="btn ghost" data-vimport>${ico('dl', 16)}Import</button>${VS.custom.length ? `<button class="btn ghost" data-vexportall>${ico('share', 16)}Export…</button>` : ''}</div>
      <p class="muted xs" style="margin-top:8px">Custom voices save as small .flvoice files you can back up, send to a friend or open on your other devices. The base voices they're made from download on the other device when needed.</p>`;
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
    const d = draft || (draft = Object.assign({}, VDEF, {id: 'c' + Date.now(), name: '', base: VS.kIn.length ? 'kokoro' : (S.prefs.pvIn[0] ? 'p:' + S.prefs.pvIn[0] : ''), mix: VS.kIn.length ? [[VS.kIn[0], 100]] : []}));
    const light = d.base !== 'kokoro';
    const adv = !!S.prefs.vadv;
    const row = ([k, label, sub, min, max, st, u, def, lightOnly, simple]) => (lightOnly && !light) || (!adv && !simple) ? '' : `<div class="vprop ${d[k] !== def ? 'changed' : ''}"><span class="vpl">${label}${sub ? `<small>${sub}</small>` : ''}</span>
      <input type="range" min="${min}" max="${max}" step="${st}" value="${d[k]}" data-cset="${k}" aria-label="${label}">
      <span class="vnum2"><input type="number" inputmode="decimal" min="${min}" max="${max}" step="${st}" value="${d[k]}" data-cnum="${k}" aria-label="${label} value"><i>${u}</i></span>
      <button class="ib vreset" data-creset="${k}" aria-label="Reset ${label}" title="Back to ${fmtV(def, u)}">${ico('undo', 16)}</button></div>`;
    const changed = ps => ps.filter(x => !(x[8] && !light) && d[x[0]] !== x[7]).length;
    const modOn = g => !VMOD[g] || !!d[VMOD[g][0]];
    const card = ([g, ps], gi) => { const m = VMOD[g], shown = ps.filter(x => !(x[8] && !light) && (adv || x[9])); if (!shown.length) return '';
      return `<details class="vgroup ${modOn(g) ? '' : 'off'}" ${openG[g] != null ? (openG[g] ? 'open' : '') : gi < 2 || !adv ? 'open' : ''} data-vg="${g}"><summary>${m ? `<label class="vbyp" title="On or off (bypass)"><input type="checkbox" data-cmod="${m[0]}" ${d[m[0]] ? 'checked' : ''} aria-label="${g} on"><span></span></label>` : ''}<span class="grow"><b>${g}</b><small>${m ? m[2] : VMODHELP[g] || ''}</small></span><span class="muted xs">${!modOn(g) ? 'Off' : changed(ps) ? changed(ps) + ' changed' : m ? 'On' : 'Default'}</span>${ico('chevr', 16)}</summary>
        ${shown.map(row).join('')}${changed(ps) ? `<button class="btn sm ghost" data-cresetg="${gi}">${ico('undo', 14)}Reset ${g.toLowerCase()}</button>` : ''}</details>`; };
    // Simple: the controls most people need, in one card
    const simpleCard = () => `<div class="vgroup vsimple">${VPROPS.flatMap(([g, ps]) => ps.map(x => x[1] === 'Mix' ? [x[0], g, 'How much of the ' + g.toLowerCase() + ' you hear', ...x.slice(3)] : x)).filter(x => x[9] && !(x[8] && !light)).map(row).join('')}<p class="muted xs" style="padding:8px 14px 12px;margin:0">Advanced shows every control: EQ bands, compressor, de-esser and each effect, with on/off switches and Mix.</p></div>`;
    const studioOK = VS.kIn.length > 0;
    const editing = VS.custom.some(c => c.id === d.id);
    return `<div class="vcreate">${editing ? `<div class="vediting">${ico('edit', 18)}<span class="grow"><b>Editing ${esc(VS.custom.find(c => c.id === d.id).name)}</b><small>Changes apply everywhere this voice is used once you save.</small></span><button class="btn sm ghost" data-cnew>New voice</button></div>` : `<div class="vimprow"><p class="muted sm" style="margin:0">Start from a voice you have, then shape it. ${studioOK ? 'Studio voices can also be blended: mix two or three to make a new one.' : 'Get a Studio voice to blend voices together.'}</p><button class="btn sm" data-vimport>${ico('dl', 16)}Import a voice file</button></div>`}
      <div class="vstep"><span class="vnum">1</span><label class="fld"><span>Name it</span><input type="text" data-cname value="${esc(d.name)}" placeholder="For example: Bedtime, Fast study, Gran"></label></div>
      <div class="vstep"><span class="vnum">2</span><div class="fld"><span>Start from</span><div class="vbases">${studioOK ? `<button class="vbase ${d.base === 'kokoro' ? 'on' : ''}" data-cbase="kokoro">${ico('layers', 18)}<span><b>Blend Studio voices</b><small>Mix up to three</small></span></button>` : ''}${S.prefs.pvIn.map(k => `<button class="vbase ${d.base === 'p:' + k ? 'on' : ''}" data-cbase="p:${k}">${ico('head', 18)}<span><b>${esc((PVOICES.find(v => v.key === k) || {}).name || k)}</b><small>Light voice</small></span></button>`).join('')}${VS.kIn.map(k => `<button class="vbase ${d.base === 'kokoro' && d.mix.length === 1 && d.mix[0][0] === k ? 'on' : ''}" data-cone="${k}">${ico('head', 18)}<span><b>${KVOICES.find(v => v.key === k).name}</b><small>Studio voice</small></span></button>`).join('')}
        <button class="vbase more" data-vtab="discover">${ico('plus', 18)}<span><b>Get more voices</b><small>Studio and Light</small></span></button></div></div></div>
      <div class="vstep"><span class="vnum">3</span><div class="fld"><span>Shape the sound</span></div></div>
      ${d.base === 'kokoro' ? `<div class="vmix">${d.mix.map(([k, w], i) => `<div class="vmixrow"><select data-cmixv="${i}">${VS.kIn.map(x => `<option value="${x}" ${x === k ? 'selected' : ''}>${KVOICES.find(v => v.key === x).name}</option>`).join('')}</select><input type="range" min="0" max="100" step="5" value="${w}" data-cmixw="${i}"><output>${w}%</output>${d.mix.length > 1 ? `<button class="ib" data-cmixdel="${i}" aria-label="Remove from the blend">${ico('x', 16)}</button>` : ''}</div>`).join('')}
        ${d.mix.length < 3 && VS.kIn.length > d.mix.length ? `<button class="btn sm ghost" data-cmixadd>${ico('plus', 16)}Blend in another voice</button>` : ''}</div>` : ''}
      <div class="vshapes"><span class="muted xs">Presets</span><div class="vfx">${VFX.map(([k, l]) => `<button class="vfxb ${(d.fx || 'none') === k ? 'on' : ''}" data-cfx="${k}"><span class="vfxi">${{none: '○', demon: '😈', robot: '🤖', radio: '📻', phone: '☎️', walkie: '📟', cave: '🏔️', ghost: '👻', giant: '🗿', tiny: '🐭', alien: '👽', announcer: '🏟️'}[k]}</span>${l}</button>`).join('')}</div></div>
      <div class="vshapes"><span class="muted xs">Quick changes: tap again to go further</span><div class="chips">${VSHAPES.map(([k, l]) => `<button class="chip" data-cshape="${k}">${l}</button>`).join('')}</div></div>
      <div class="vmodebar">${seg('vadv', [['simple', 'Simple'], ['adv', 'Advanced']], adv ? 'adv' : 'simple')}<span class="grow"></span><button class="btn sm ghost" data-cresetall title="Every control back to its default">${ico('undo', 16)}Reset all</button></div>
      ${adv ? VPROPS.map(card).join('') : simpleCard()}
      ${tryBox()}
      <div class="vstep"><span class="vnum">4</span><div class="fld"><span>Dialogue voice</span><small class="muted" style="display:block;margin:-4px 0 8px">The voice for words in quotes when this voice is reading. Pick one to pair with it, or leave it to the Narration setting.</small>
        <select data-cdlg><option value="">Use the Narration setting</option><option value="none" ${d.dlg === 'none' ? 'selected' : ''}>None: read dialogue in this voice</option>${allMine().filter(v => v.id !== 'c:' + d.id).map(v => `<option value="${v.id}" ${d.dlg === v.id ? 'selected' : ''}>${esc(v.name)} (${v.kind})</option>`).join('')}</select></div></div>
      <div class="vstep"><span class="vnum">5</span><div class="fld"><span>Try it, then save</span></div></div>
      <div class="vcfoot"><button class="btn" data-chear>${ico('play', 16)}Hear it</button><button class="btn ghost" data-corig>${ico('play', 16)}Hear the original</button>${editing ? `<button class="btn" data-csaveas>Save as a new voice</button>` : ''}<button class="btn pri" data-csave>${ico('check', 16)}${editing ? 'Save changes' : 'Save voice'}</button></div></div>`;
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
  // Export: pick which custom voices, one file or one per voice, then where it goes
  // (the system's save dialog picks the folder; Share sends it to another app; or copy it as text).
  const exportVoices = pre => {
    const sel = new Set(pre.map(c => c.id)); let split = false, fname = '';
    const ov2 = sheet('Export voices', '<div id="vexp"></div>'); const box = $('#vexp', ov2);
    const picked = () => VS.custom.filter(c => sel.has(c.id));
    const defName = () => picked().length === 1 ? picked()[0].name : 'My voices';
    const files = () => !picked().length ? [] : split ? picked().map(c => c.name + '.flvoice') : [(fname.trim() || defName()) + '.flvoice'];
    const draw2 = () => {
      const n = picked().length, all = n === VS.custom.length;
      box.innerHTML = `<p class="muted sm" style="margin-top:0">A .flvoice file holds the blend, every setting and the dialogue voice. Open it in FluidLibrary on any device to add the voice.</p>
        <div class="vexphead"><b class="sm">${n} of ${VS.custom.length} selected</b><button class="linkbtn" data-xall>${all ? 'Select none' : 'Select all'}</button></div>
        <div class="vexplist">${VS.custom.map(c => `<label class="row vexprow"><input type="checkbox" data-xc="${c.id}" ${sel.has(c.id) ? 'checked' : ''}><span class="grow"><b>${esc(c.name)}</b><small>${esc(voiceBlurb(c))}</small></span></label>`).join('')}</div>
        ${n > 1 ? `<div class="row"><span class="grow">Files</span>${seg('xsplit', [['one', 'One file'], ['each', 'One per voice']], split ? 'each' : 'one')}</div>` : ''}
        ${n && !split ? `<label class="fld"><span>File name</span><span class="vfname"><input type="text" data-xname value="${esc(fname || defName())}"><i>.flvoice</i></span></label>` : ''}
        ${n ? `<p class="muted xs">${split ? n + ' files: ' + files().map(esc).join(', ') : esc(files()[0]) + ' · ' + (voiceFile(picked()).length / 1024).toFixed(1) + ' KB'}</p>` : '<p class="muted xs">Pick at least one voice.</p>'}
        <div class="foot vexpfoot"><button class="btn ghost" data-xcopy ${n ? '' : 'disabled'}>${ico('copy', 16)}Copy as text</button><button class="btn" data-xshare ${n ? '' : 'disabled'}>${ico('share', 16)}Share…</button><button class="btn pri" data-xsave ${n ? '' : 'disabled'}>${ico('dl', 16)}Save to…</button></div>`;
    };
    box.addEventListener('change', e => { const t = e.target; if (t.dataset.xc) { t.checked ? sel.add(t.dataset.xc) : sel.delete(t.dataset.xc); draw2(); } });
    box.addEventListener('input', e => { if (e.target.matches('[data-xname]')) { fname = e.target.value; const pv = box.querySelector('p.muted.xs'); if (pv) pv.textContent = files()[0] + ' · ' + (voiceFile(picked()).length / 1024).toFixed(1) + ' KB'; } });
    box.addEventListener('click', e => {
      const b2 = e.target.closest('button'); if (!b2) return; e.stopPropagation();
      if (b2.dataset.xall != null) { if (sel.size === VS.custom.length) sel.clear(); else VS.custom.forEach(c => sel.add(c.id)); return draw2(); }
      const sv = b2.closest('[data-seg="xsplit"]'); if (sv) { split = b2.dataset.v === 'each'; return draw2(); }
      if (b2.dataset.xsave != null) { closeOv(ov2); return toast(split ? 'Saved ' + files().length + ' voice files to the folder you picked' : 'Saved ' + files()[0] + ' where you picked'); }
      if (b2.dataset.xshare != null) { closeOv(ov2); return toast('Opened the share menu with ' + (split ? files().length + ' files' : files()[0])); }
      if (b2.dataset.xcopy != null) { closeOv(ov2); return toast('Copied. Paste it into Import on another device.'); }
    });
    draw2();
  };
  const importVoices = () => {
    const sample = [fixVoice({u9: 1, name: 'Storm Reader', base: 'kokoro', mix: [['am_michael', 60], ['bm_george', 40]], speed: 1.05, pitch: -1.5, formant: -1.5, rasp: 20, warmth: 4, presence: 2, room: 35, psent: 120}), fixVoice({u9: 1, name: 'Quick Study', base: 'p:en_US-lessac-medium', mix: [], speed: 1.6, pitch: 0, expr: 50, rhythm: 60, psent: 60, pcomma: 50})];
    const need = c => c.base === 'kokoro' ? c.mix.filter(([k]) => !VS.kIn.includes(k)).map(([k]) => KVOICES.find(v => v.key === k).name + ' (Studio)') : (S.prefs.pvIn.includes(c.base.slice(2)) ? [] : [((PVOICES.find(v => 'p:' + v.key === c.base) || {}).name || c.base) + ' (Light)']);
    const ov2 = sheet('Import voices', `<p class="sm"><b>friends-voices.flvoice</b> · 2 voices</p>
      ${sample.map((c, i) => `<div class="row"><span class="grow"><b>${esc(c.name)}</b><small>${esc(voiceBlurb(c))}</small>${need(c).length ? `<small class="vneed">${ico('dl', 14)}Needs ${need(c).join(' and ')}: downloaded when you add it</small>` : ''}${VS.custom.some(x => x.name === c.name) ? '<small class="vneed">You have a voice with this name: it will be added as a copy</small>' : ''}</span><input type="checkbox" checked data-vimpc="${i}" aria-label="Add ${esc(c.name)}"></div>`).join('')}
      <label class="fld" style="margin-top:10px"><span>Or paste a voice</span><textarea rows="2" placeholder='Paste the text from "Copy as text"'></textarea></label>
      <div class="foot" style="padding:12px 0 0;border:0"><button class="btn" data-vimpx>Cancel</button><button class="btn pri" data-vimpok>Add voices</button></div>`);
    ov2.querySelector('[data-vimpx]').onclick = () => closeOv(ov2);
    ov2.querySelector('[data-vimpok]').onclick = () => {
      const pick = sample.filter((c, i) => ov2.querySelector(`[data-vimpc="${i}"]`).checked);
      pick.forEach(c => { c.id = 'c' + Date.now() + Math.random().toString(36).slice(2, 5); if (c.base === 'kokoro') { VS.studio = true; c.mix.forEach(([k]) => VS.kIn.includes(k) || VS.kIn.push(k)); } else if (!S.prefs.pvIn.includes(c.base.slice(2))) S.prefs.pvIn.push(c.base.slice(2)); VS.custom.push(c); });
      save('prefs'); closeOv(ov2); toast('Added ' + pick.length + ' voice' + (pick.length === 1 ? '' : 's')); tab = 'mine'; draw();
    };
  };
  const draw = () => { body.innerHTML = `<div class="vhead2"><h3>${forBook ? 'Voice for this book' : 'Voices'}</h3></div><div class="vintro"><b>A voice is who reads.</b> Find voices, or create your own from one you have. <b>How</b> the book is read (speed, pauses, dialogue, pronunciations) is in Reading style, in the Listen panel and Settings. ${forBook ? '<b>Use</b> sets the voice for this book.' : '<b>Use</b> sets the voice for every book without its own.'}</div>${tabs()}<div class="vpane">${tab === 'mine' ? mine() : tab === 'discover' ? discover() : tab === 'create' ? create() : tab === 'narration' ? narration() : server()}</div>`; };
  draw();
  body.addEventListener('input', e => {
    const t = e.target, d = draft;
    if (t.matches('[data-vq2]')) { q = t.value; draw(); const i = $('[data-vq2]', body); i.focus(); i.setSelectionRange(q.length, q.length); }
    if (t.matches('[data-cname]')) d.name = t.value;
    if (t.matches('[data-cset]') || t.matches('[data-cnum]')) {
      const k = t.dataset.cset || t.dataset.cnum, pr = VPROPS.flatMap(([, ps]) => ps).find(x => x[0] === k); let v = +t.value;
      if (t.value === '' || isNaN(v)) return; if (t.dataset.cnum) { v = Math.min(pr[4], Math.max(pr[3], v)); }
      d[k] = v; const row = t.closest('.vprop'); row.classList.toggle('changed', v !== pr[7]);
      if (t.dataset.cset) row.querySelector('[data-cnum]').value = v; else row.querySelector('[data-cset]').value = v;
    }
    if (t.matches('[data-cmixw]')) { d.mix[+t.dataset.cmixw][1] = +t.value; t.parentElement.querySelector('output').textContent = t.value + '%'; }
  });
  body.addEventListener('change', e => { const t = e.target; if (t.matches('[data-cmod]')) { draft[t.dataset.cmod] = t.checked ? 1 : 0; draw(); } });
  body.addEventListener('click', e => { const sb = e.target.closest('[data-seg="vadv"] button'); if (sb) { e.stopPropagation(); S.prefs.vadv = sb.dataset.v === 'adv'; save('prefs'); draw(); } const by = e.target.closest('.vbyp'); if (by) e.stopPropagation(); }, true);
  body.addEventListener('toggle', e => { const g = e.target.closest && e.target.closest('[data-vg]'); if (g) openG[g.dataset.vg] = g.open; }, true);
  body.addEventListener('change', e => { const t = e.target; if (t.matches('[data-cmixv]')) draft.mix[+t.dataset.cmixv][0] = t.value; if (t.matches('[data-cdlg]')) draft.dlg = t.value;
    if (t.matches('[data-cnum]')) { const pr = VPROPS.flatMap(([, ps]) => ps).find(x => x[0] === t.dataset.cnum); const v = t.value === '' || isNaN(+t.value) ? draft[pr[0]] : Math.min(pr[4], Math.max(pr[3], +t.value)); if (+t.value !== v) toast(pr[1] + ' goes from ' + fmtV(pr[3], pr[6]) + ' to ' + fmtV(pr[4], pr[6])); draft[pr[0]] = v; t.value = v; t.closest('.vprop').querySelector('[data-cset]').value = v; draw(); }
    if (t.matches('[data-nsw]')) { S.prefs.narr[t.dataset.nsw] = t.checked; save('prefs'); draw(); }
    if (t.matches('[data-ndv]')) { S.prefs.narr.dvoice = t.value; save('prefs'); } });
  body.addEventListener('input', e => { const t = e.target; if (t.matches('[data-nrange]')) { S.prefs.narr[t.dataset.nrange] = +t.value; t.parentElement.querySelector('output').textContent = t.value + '%'; save('prefs'); } });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.vtab) { tab = d.vtab; return draw(); }
    if (d.vfam) { fam = d.vfam; return draw(); }
    if (d.vhear) { const c = d.vhear.startsWith('c:') && VS.custom.find(x => 'c:' + x.id === d.vhear); return vfxPlay(c ? Object.assign({}, VDEF, c) : null); }
    if (false) return toast('“' + ($('[data-vtext]', body) || {value: 'Marley was dead, to begin with.'}).value.slice(0, 50) + '…” (sample)');
    if (d.vuse2) { const id = d.vuse2; if (forBook) setT('voice', id, true); else { S.prefs.voiceId = id; save('prefs'); } toast('Voice changed'); draw(); if (R.el) refreshPanel(); return; }
    if (d.vedit) { draft = Object.assign({}, VS.custom.find(c => 'c:' + c.id === d.vedit)); draft.mix = draft.mix.map(x => [...x]); tab = 'create'; return draw(); }
    if (d.vmore) e.stopPropagation(); // the app's own click handler would close the menu at once
    if (d.vmore) return menu(b, mItems(d.vmore.startsWith('c:') ? [['cedit', 'Edit', 'edit'], ['copy', 'Duplicate', 'copy'], ['export', 'Export as a file', 'share'], ['default', 'Use for every book', 'book'], '-', ['rm', 'Remove', 'trash']] : [['edit', 'Make a custom voice from this', 'wand'], ['default', 'Use for every book', 'book'], '-', ['rm', 'Remove', 'trash']]), v => {
      const id = d.vmore, c = id.startsWith('c:') && VS.custom.find(x => 'c:' + x.id === id);
      if (v === 'cedit') { draft = Object.assign({}, c, {mix: c.mix.map(x => [...x])}); tab = 'create'; return draw(); }
      if (v === 'copy') { VS.custom.push(Object.assign({}, c, {id: 'c' + Date.now(), name: c.name + ' copy', mix: c.mix.map(x => [...x])})); save('prefs'); toast('Duplicated'); return draw(); }
      if (v === 'export') return exportVoices([c]);
      if (v === 'edit') { draft = Object.assign({}, VDEF, {id: 'c' + Date.now(), name: '', base: id.startsWith('k:') ? 'kokoro' : id, mix: id.startsWith('k:') ? [[id.slice(2), 100]] : []}); tab = 'create'; return draw(); }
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
    if (d.cfx) { const fx = VFX.find(x => x[0] === d.cfx); const base = Object.assign({}, VDEF);
      // a character replaces the effect modules (EQ, compressor and de-esser stay yours) ...
      if (!draft.pre) draft.pre = Object.fromEntries([...VOWN, ...FXKEYS].map(k => [k, draft[k]]));
      // ... and the voice's own settings from before any character come back when switching characters (or None)
      Object.assign(draft, draft.pre); if (d.cfx === 'none') delete draft.pre;
      if (d.cfx !== 'none') FXKEYS.forEach(k => { draft[k] = base[k]; });
      Object.assign(draft, fx[2], {fx: d.cfx}); if (d.cfx !== 'none') { S.prefs.vadv = true; Object.entries(VMOD).forEach(([g, [k]]) => { if (fx[2][k]) openG[g] = true; }); } draw(); vfxPlay(Object.assign({}, VDEF, draft)).catch(() => {}); return; }
    if (d.cshape) { const sh = VSHAPES.find(x => x[0] === d.cshape); const all = VPROPS.flatMap(([, ps]) => ps);
      Object.entries(sh[2]).forEach(([k, v]) => { const pr = all.find(x => x[0] === k); draft[k] = k === 'speed' ? Math.round(Math.min(pr[4], Math.max(pr[3], draft[k] * v)) * 100) / 100 : Math.round(Math.min(pr[4], Math.max(pr[3], draft[k] + v)) * 10) / 10; });
      VPROPS.forEach(([g, ps]) => { if (ps.some(x => sh[2][x[0]] != null)) openG[g] = true; }); draw(); vfxPlay(Object.assign({}, VDEF, draft)).catch(() => {}); return; }
    if (d.cresetall != null) { const keep = {id: draft.id, name: draft.name, base: draft.base, mix: draft.mix, dlg: draft.dlg}; draft = Object.assign({}, VDEF, keep); toast('Every control is back to its default'); return draw(); }
    if (d.cbypass != null) { Object.values(VMOD).forEach(([k]) => { if (!['eqOn', 'compOn', 'deessOn', 'revOn'].includes(k)) draft[k] = 0; }); draft.fx = 'none'; delete draft.pre; toast('Effects off. EQ, compressor, de-esser and reverb stay as they are.'); return draw(); }
    if (d.creset) { const pr = VPROPS.flatMap(([, ps]) => ps).find(x => x[0] === d.creset); draft[pr[0]] = pr[7]; return draw(); }
    if (d.cresetg != null) { VPROPS[+d.cresetg][1].forEach(x => { draft[x[0]] = x[7]; }); return draw(); }
    if (d.cnew != null) { draft = null; return draw(); }
    if (d.csaveas != null) { draft = Object.assign({}, draft, {id: 'c' + Date.now(), name: draft.name + ' 2', mix: draft.mix.map(x => [...x])}); VS.custom.push(draft); save('prefs'); toast(draft.name + ' saved as a new voice'); draft = null; tab = 'mine'; return draw(); }
    if (d.vimport != null) return importVoices();
    if (d.vexportall != null) return exportVoices([]);
    if (d.chear != null || d.corig != null) {
      const label = x => x.dataset.chear != null ? 'Hear it' : 'Hear the original';
      const idle = () => $$('[data-chear],[data-corig]', body).forEach(x => { x.disabled = false; x.classList.toggle('playing', false); x.innerHTML = ico('play', 16) + label(x); });
      if (b.classList.contains('playing')) { vfxStop(); return idle(); }
      vfxStop(); idle(); b.disabled = true; b.innerHTML = ico('timer', 16) + 'Making it…';
      const me = {}; VFXP.who = me;
      return vfxPlay(d.chear != null ? Object.assign({}, VDEF, draft) : null, () => { b.disabled = false; b.classList.add('playing'); b.innerHTML = ico('pause', 16) + 'Pause'; })
        .catch(e => toast('Couldn\'t play: ' + e.message)).finally(() => { if (VFXP.who === me) idle(); }); }
    if (false) return toast('Playing your voice: “' + $('[data-vtext]', body).value.slice(0, 40) + '…”');
    if (d.csave != null) { if (!draft.name.trim()) return toast('Give your voice a name'); const i = VS.custom.findIndex(c => c.id === draft.id); if (i >= 0) VS.custom[i] = draft; else VS.custom.push(draft); save('prefs'); toast(draft.name + (i >= 0 ? ' updated' : ' saved')); draft = null; tab = 'mine'; return draw(); }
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
