/* ---------- custom voices: the editor (Create tab), presets, import and export ----------
   Laid out like pro voice tools: the speech engine's own settings first (Delivery), then Pitch and
   formant, Voice quality, and the effect chain in signal order. Each effect module has an on/off
   switch (bypass), effects have a Mix (dry/wet), and every control uses its real unit. Simple shows
   the handful most people need; Advanced shows every control (S.prefs.vadv).
   A custom voice: {id, name, base ('kokoro' or a Light voice id), mix, dlg, u9: 1, ...every key below}.
   The sound is made by the speech engine (rate, stability) and then 12-voicefx.js (everything else). */

// [key, label, help, min, max, step, unit, default, lightOnly, simple]
const VPROPS = [
  ['Delivery', [
    ['speed', 'Rate', 'Speaking speed', .5, 3, .05, '×', 1, false, true],
    ['inton', 'Pitch range', 'How far the pitch moves: flat and calm, or lively', 0, 200, 5, '%', 100, false, true],
    ['stab', 'Stability', 'Higher is steadier and more even; lower is more varied from sentence to sentence', 0, 100, 1, '%', 70, true],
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
    ['clarf', 'High shelf frequency', '', 3000, 14000, 100, 'Hz', 8000],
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
    ['distmix', 'Mix', '', 0, 100, 1, '%', 100],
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
    ['revmix', 'Mix', '', 0, 100, 1, '%', 10, false, true],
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
const VALL = VPROPS.flatMap(([, ps]) => ps);
const VDEF = Object.assign(Object.fromEntries(VALL.map(x => [x[0], x[7]])), Object.fromEntries(Object.values(VMOD).map(([k, on]) => [k, on])), {u9: 1});
const fmtV = (v, u) => u === '×' ? (+v).toFixed(2).replace(/0$/, '') + '×' : u === ':1' ? v + ':1' : (['dB', 'st', 'ct'].includes(u) || (u === '%' && v < 0) ? ((v > 0 ? '+' : '') + v) : v) + ({dB: ' dB', st: ' semitones', ct: ' cents', Hz: ' Hz', ms: ' ms', s: ' s', '%': '%'}[u] || '');
// Presets set effect modules outright (switching the others off), starting from the voice's own sound.
const VPRESETS = [
  ['none', 'None', '○', {}],
  ['demon', 'Demon', '😈', {pitch: -7, formant: -4, inton: 70, octOn: 1, under: 70, iv1: -12, distOn: 1, drive: 35, revOn: 1, revmix: 30, decay: 2.5}],
  ['robot', 'Robot', '🤖', {robotOn: 1, robmix: 80, robnote: 90, inton: 0, stab: 100, chorOn: 1, chmix: 20}],
  ['radio', 'Radio', '📻', {radioOn: 1, rlow: 400, rhigh: 3400, static: 15, distOn: 1, drive: 20, revOn: 0}],
  ['phone', 'Telephone', '☎️', {radioOn: 1, rlow: 500, rhigh: 3000, static: 0, distOn: 1, drive: 10, revOn: 0}],
  ['walkie', 'Walkie-talkie', '📟', {radioOn: 1, rlow: 600, rhigh: 2600, static: 40, distOn: 1, drive: 45, revOn: 0}],
  ['cave', 'Cave', '🏔️', {delayOn: 1, echot: 320, feedback: 45, echomix: 40, revOn: 1, revmix: 45, decay: 4, size: 90}],
  ['ghost', 'Ghost', '👻', {breath: 60, octOn: 1, under: 0, over: 30, iv2: 12, vibOn: 1, vibdepth: 40, vibrate: 3, delayOn: 1, echot: 400, echomix: 30, revOn: 1, revmix: 45}],
  ['giant', 'Giant', '🗿', {pitch: -5, formant: -5, speed: .85, octOn: 1, under: 40, iv1: -12, revOn: 1, revmix: 30, size: 80}],
  ['tiny', 'Tiny', '🐭', {pitch: 7, formant: 5, speed: 1.15}],
  ['alien', 'Alien', '👽', {formant: 3, robotOn: 1, robmix: 35, robnote: 220, vibOn: 1, vibdepth: 55, octOn: 1, under: 0, over: 25, iv2: 12}],
  ['stadium', 'Stadium', '🏟️', {radioOn: 1, rlow: 250, rhigh: 6000, static: 0, delayOn: 1, echot: 180, echomix: 25, revOn: 1, revmix: 50, decay: 3, size: 95, compOn: 1, ratio: 6}],
];
const VOWN = ['speed', 'inton', 'stab', 'pitch', 'cents', 'formant', 'breath', 'rasp']; // the voice's own settings a preset may change
const VMINE = new Set([...VOWN, ...VPROPS.find(([g]) => g === 'EQ')[1].map(x => x[0]), 'eqOn', 'compOn', 'deessOn', 'thresh', 'ratio', 'attack', 'release', 'makeup', 'deessf', 'deess', 'volume', 'psent', 'pcomma', 'ppara', 'u9']);
const VFXKEYS = Object.keys(VDEF).filter(k => !VMINE.has(k));
// Quick changes nudge several controls; tap again to go further.
const VSHAPES = [
  ['deeper', 'Deeper', {pitch: -3, formant: -1.5, warmth: 3}], ['lighter', 'Lighter', {pitch: 3, formant: 1.5, clarity: 2}],
  ['masc', 'More masculine', {pitch: -4, formant: -2.5, body: 2}], ['fem', 'More feminine', {pitch: 4, formant: 2.5, presence: 2}],
  ['older', 'Older', {speed: .9, pitch: -1, rasp: 30, stab: -15, breath: 10}], ['younger', 'Younger', {speed: 1.08, pitch: 2, formant: 1, inton: 25}],
  ['calm', 'Calmer', {speed: .92, inton: -30, breath: 15}], ['bright', 'Brighter', {inton: 30, presence: 3, clarity: 3}],
  ['whisper', 'Whisper', {breath: 85, volume: -3, inton: -40}], ['gravel', 'Gravelly', {rasp: 60, formant: -1, warmth: 2}],
];
// Custom voices made before this editor: pitch was a playback-speed ratio (which moved pitch and
// formants together), expression and rhythm were the Light engine's settings, warmth and clarity
// were shelves at 220 Hz and 3.2 kHz. Turned into the new controls so they sound the same.
function fixVoice(c) {
  if (c.u9) return Object.assign({}, VDEF, c);
  const o = Object.assign({}, VDEF, {id: c.id, name: c.name, base: c.base, mix: c.mix || [], dlg: c.dlg || ''});
  if (c.pitch && c.pitch !== 1) { const st = Math.round(12 * Math.log2(c.pitch) * 10) / 10; o.pitch = st; o.formant = st; }
  if (c.var != null) o.stab = Math.max(0, Math.min(100, Math.round(100 - (c.var - .2) / 2 * 100)));
  if (c.bass) { o.warmth = c.bass; o.warmf = 220; }
  if (c.treble) { o.clarity = c.treble; o.clarf = 3200; }
  return o;
}
function customVoicesFixed() {
  const cs = S.prefs.customVoices || [];
  if (cs.some(c => !c.u9)) { S.prefs.customVoices = cs.map(fixVoice); save('prefs'); }
  return S.prefs.customVoices || [];
}
// Does this voice change the engine's sound at all? (If not, the effects step is skipped.)
function voiceFxNeeded(c) { return !!(c && c.u9); }
// The Light engine's own settings from Stability (Piper's noise scale and noise width).
function voiceEngineOpts(c) { const v = (100 - (c.stab ?? 70)) / 100; return {expr: Math.min(1.2, .2 + v * 1.55), var: Math.min(1.4, .2 + v * 2)}; }

/* --- the editor (Create tab) --- */
function voiceEditorHTML(d, openG) {
  const light = d.base !== 'kokoro', adv = !!S.prefs.vadv;
  const row = ([k, label, sub, min, max, st, u, def, lightOnly, simple]) => (lightOnly && !light) || (!adv && !simple) ? '' : `<div class="vprop ${d[k] !== def ? 'changed' : ''}"><span class="vpl">${label}${sub ? `<small>${sub}</small>` : ''}</span>
      <input type="range" min="${min}" max="${max}" step="${st}" value="${d[k]}" data-cset="${k}" aria-label="${label}">
      <span class="vnum2"><input type="number" inputmode="decimal" min="${min}" max="${max}" step="${st}" value="${d[k]}" data-cnum="${k}" aria-label="${label} value"><i>${u}</i></span>
      <button class="ib vreset" data-creset="${k}" aria-label="Reset ${label}" title="Back to ${fmtV(def, u)}">${ico('undo', 16)}</button></div>`;
  const shown = ps => ps.filter(x => !(x[8] && !light) && (adv || x[9]));
  const changed = ps => ps.filter(x => !(x[8] && !light) && d[x[0]] !== x[7]).length;
  const modOn = g => !VMOD[g] || !!d[VMOD[g][0]];
  const card = ([g, ps], gi) => { const m = VMOD[g]; if (!shown(ps).length) return '';
    return `<details class="vgroup ${modOn(g) ? '' : 'off'}" ${openG[g] != null ? (openG[g] ? 'open' : '') : gi < 2 ? 'open' : ''} data-vg="${g}"><summary>${m ? `<label class="vbyp" title="On or off (bypass)"><input type="checkbox" data-cmod="${m[0]}" ${d[m[0]] ? 'checked' : ''} aria-label="${g} on"><span></span></label>` : ''}<span class="grow"><b>${g}</b><small>${m ? m[2] : VMODHELP[g] || ''}</small></span><span class="muted xs">${!modOn(g) ? 'Off' : changed(ps) ? changed(ps) + ' changed' : m ? 'On' : 'Default'}</span>${ico('chevr', 16)}</summary>
      ${shown(ps).map(row).join('')}${changed(ps) ? `<button class="btn sm ghost" data-cresetg="${gi}">${ico('undo', 14)}Reset ${g.toLowerCase()}</button>` : ''}</details>`; };
  const simple = () => `<div class="vgroup vsimple">${VPROPS.flatMap(([g, ps]) => ps.map(x => x[1] === 'Mix' ? [x[0], g, 'How much of the ' + g.toLowerCase() + ' you hear', ...x.slice(3)] : x)).filter(x => x[9] && !(x[8] && !light)).map(row).join('')}<p class="muted xs" style="padding:8px 14px 12px;margin:0">Advanced shows every control: EQ bands, compressor, de-esser and each effect, with on/off switches and Mix.</p></div>`;
  return `<div class="vshapes"><span class="muted xs">Presets</span><div class="vfx">${VPRESETS.map(([k, l, i]) => `<button class="vfxb ${(d.fx || 'none') === k ? 'on' : ''}" data-cfx="${k}"><span class="vfxi">${i}</span>${l}</button>`).join('')}</div></div>
    <div class="vshapes"><span class="muted xs">Quick changes: tap again to go further</span><div class="chips">${VSHAPES.map(([k, l]) => `<button class="chip" data-cshape="${k}">${l}</button>`).join('')}</div></div>
    <div class="vmodebar">${seg('vadv', [['simple', 'Simple'], ['adv', 'Advanced']], adv ? 'adv' : 'simple')}<span class="grow"></span><button class="btn sm ghost" data-cresetall title="Every control back to its default">${ico('undo', 16)}Reset all</button></div>
    ${adv ? VPROPS.map(card).join('') : simple()}`;
}
// Clicks and inputs in the editor. Returns true when it handled the event; `redraw` redraws the page,
// `hear` plays the draft.
function voiceEditorInput(t, d) {
  if (!t.matches('[data-cset],[data-cnum]')) return false;
  const k = t.dataset.cset || t.dataset.cnum, pr = VALL.find(x => x[0] === k); let v = +t.value;
  if (t.value === '' || isNaN(v)) return true;
  if (t.dataset.cnum) v = Math.min(pr[4], Math.max(pr[3], v));
  d[k] = v; const row = t.closest('.vprop'); row.classList.toggle('changed', v !== pr[7]);
  if (t.dataset.cset) row.querySelector('[data-cnum]').value = v; else row.querySelector('[data-cset]').value = v;
  return true;
}
function voiceEditorChange(t, d, redraw) {
  if (t.matches('[data-cmod]')) { d[t.dataset.cmod] = t.checked ? 1 : 0; redraw(); return true; }
  if (t.matches('[data-cnum]')) {
    const pr = VALL.find(x => x[0] === t.dataset.cnum); const v = t.value === '' || isNaN(+t.value) ? d[pr[0]] : Math.min(pr[4], Math.max(pr[3], +t.value));
    if (+t.value !== v) toast(pr[1] + ' goes from ' + fmtV(pr[3], pr[6]) + ' to ' + fmtV(pr[4], pr[6]));
    d[pr[0]] = v; redraw(); return true;
  }
  return false;
}
function voiceEditorClick(b, d, openG, redraw, hear) {
  const x = b.dataset;
  const segb = b.closest('[data-seg="vadv"]'); if (segb && x.v) { S.prefs.vadv = x.v === 'adv'; save('prefs'); redraw(); return true; }
  if (x.creset) { const pr = VALL.find(p => p[0] === x.creset); d[pr[0]] = pr[7]; redraw(); return true; }
  if (x.cresetg != null) { VPROPS[+x.cresetg][1].forEach(p => { d[p[0]] = p[7]; }); redraw(); return true; }
  if (x.cresetall != null) { const keep = {id: d.id, name: d.name, base: d.base, mix: d.mix, dlg: d.dlg}; Object.keys(d).forEach(k => delete d[k]); Object.assign(d, VDEF, keep); toast('Every control is back to its default'); redraw(); return true; }
  if (x.cfx) {
    const fx = VPRESETS.find(p => p[0] === x.cfx);
    if (!d.pre) d.pre = Object.fromEntries([...VOWN, ...VFXKEYS].map(k => [k, d[k]]));
    Object.assign(d, d.pre); if (x.cfx === 'none') delete d.pre; else VFXKEYS.forEach(k => { d[k] = VDEF[k]; });
    Object.assign(d, fx[3], {fx: x.cfx});
    if (x.cfx !== 'none') { S.prefs.vadv = true; Object.entries(VMOD).forEach(([g, [k]]) => { if (fx[3][k]) openG[g] = true; }); }
    redraw(); hear(); return true;
  }
  if (x.cshape) {
    const sh = VSHAPES.find(p => p[0] === x.cshape);
    Object.entries(sh[2]).forEach(([k, v]) => { const pr = VALL.find(p => p[0] === k); d[k] = k === 'speed' ? Math.round(Math.min(pr[4], Math.max(pr[3], d[k] * v)) * 100) / 100 : Math.round(Math.min(pr[4], Math.max(pr[3], d[k] + v)) * 10) / 10; });
    VPROPS.forEach(([g, ps]) => { if (ps.some(p => sh[2][p[0]] != null)) openG[g] = true; });
    redraw(); hear(); return true;
  }
  return false;
}

/* --- .flvoice files: everything needed to rebuild a voice on another device (base voices are named, not included) --- */
function voiceFile(cs) { return JSON.stringify({fluidlibrary: 'voice', version: 1, voices: cs.map(c => { const o = Object.assign({}, c); delete o.id; delete o.pre; delete o.u9; return o; })}, null, 2); }
function parseVoiceFile(text) {
  let j; try { j = JSON.parse(text); } catch { throw new Error("That isn't a voice file"); }
  const list = j && j.fluidlibrary === 'voice' && Array.isArray(j.voices) ? j.voices : Array.isArray(j) ? j : j && j.name && j.base ? [j] : null;
  if (!list || !list.length) throw new Error("That isn't a voice file");
  return list.filter(v => v && typeof v.name === 'string' && typeof v.base === 'string').map(v => {
    const o = Object.assign({}, VDEF);
    VALL.forEach(([k, , , min, max]) => { if (typeof v[k] === 'number' && isFinite(v[k])) o[k] = Math.min(max, Math.max(min, v[k])); });
    Object.values(VMOD).forEach(([k]) => { if (v[k] != null) o[k] = v[k] ? 1 : 0; });
    return Object.assign(o, {name: v.name.slice(0, 80), base: v.base === 'kokoro' || /^piper:[\w.-]+(#\d+)?$/.test(v.base) ? v.base : 'kokoro', mix: Array.isArray(v.mix) ? v.mix.filter(m => Array.isArray(m) && typeof m[0] === 'string' && /^[\w]+$/.test(m[0])).slice(0, 3).map(([k, w]) => [k, Math.min(100, Math.max(5, +w || 50))]) : [], dlg: typeof v.dlg === 'string' ? v.dlg : '', fx: typeof v.fx === 'string' ? v.fx : 'none'});
  });
}
// What a voice needs that this device doesn't have yet.
function voiceNeeds(c) {
  if (c.base === 'kokoro') { const have = (S.prefs.kv || []).map(v => v.key); return c.mix.filter(([k]) => !have.includes(k)).map(([k]) => kvMeta(k).name + ' (Studio)'); }
  return isPiper(c.base) && !(S.prefs.pv || {})[piperKey(c.base)] ? [voiceInfo(c.base).name + ' (Light)'] : [];
}

// Export: pick which custom voices, one file or one per voice, then where (the system's save dialog),
// share them to another app, or copy as text.
function exportVoicesSheet(preIds) {
  const all = customVoicesFixed(); if (!all.length) return toast('No custom voices to export yet');
  const sel = new Set(preIds && preIds.length ? preIds : []); let split = false, fname = '';
  const ov = sheet('Export voices', '<div id="vexp"></div>'); const box = $('#vexp', ov);
  const picked = () => all.filter(c => sel.has(c.id));
  const defName = () => picked().length === 1 ? picked()[0].name : 'My voices';
  const safe = n => n.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'Voice';
  const files = () => !picked().length ? [] : split ? picked().map(c => [safe(c.name) + '.flvoice', voiceFile([c])]) : [[safe(fname.trim() || defName()) + '.flvoice', voiceFile(picked())]];
  const canShare = API.canShareFiles();
  const draw = () => {
    const n = picked().length, every = n === all.length;
    box.innerHTML = `<p class="muted sm" style="margin-top:0">A .flvoice file holds the blend, every setting and the dialogue voice. Open it in FluidLibrary on any device to add the voice.</p>
      <div class="vexphead"><b class="sm">${n} of ${all.length} selected</b><button class="linkbtn" data-xall>${every ? 'Select none' : 'Select all'}</button></div>
      <div class="vexplist">${all.map(c => `<label class="row vexprow"><input type="checkbox" data-xc="${esc(c.id)}" ${sel.has(c.id) ? 'checked' : ''}><span class="grow"><b>${esc(c.name)}</b><small>${esc(customSub(c))}</small></span></label>`).join('')}</div>
      ${n > 1 ? `<div class="row"><span class="grow">Files</span>${seg('xsplit', [['one', 'One file'], ['each', 'One per voice']], split ? 'each' : 'one')}</div>` : ''}
      ${n && !split ? `<label class="fld"><span>File name</span><span class="vfname"><input type="text" data-xname value="${esc(fname || defName())}"><i>.flvoice</i></span></label>` : ''}
      <p class="muted xs" data-xinfo>${n ? (split ? n + ' files: ' + files().map(f => esc(f[0])).join(', ') : esc(files()[0][0]) + ' · ' + (files()[0][1].length / 1024).toFixed(1) + ' KB') : 'Pick at least one voice.'}</p>
      <div class="foot vexpfoot"><button class="btn ghost" data-xcopy ${n ? '' : 'disabled'}>${ico('copy', 16)}Copy as text</button>${canShare ? `<button class="btn" data-xshare ${n ? '' : 'disabled'}>${ico('share', 16)}Share…</button>` : ''}<button class="btn pri" data-xsave ${n ? '' : 'disabled'}>${ico('dl', 16)}Save to…</button></div>`;
  };
  box.addEventListener('change', e => { const t = e.target; if (t.dataset.xc) { t.checked ? sel.add(t.dataset.xc) : sel.delete(t.dataset.xc); draw(); } });
  box.addEventListener('input', e => { if (e.target.matches('[data-xname]')) { fname = e.target.value; const i = $('[data-xinfo]', box), f = files()[0]; if (i && f) i.textContent = f[0] + ' · ' + (f[1].length / 1024).toFixed(1) + ' KB'; } });
  box.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; e.stopPropagation();
    if (b.dataset.xall != null) { if (sel.size === all.length) sel.clear(); else all.forEach(c => sel.add(c.id)); return draw(); }
    if (b.closest('[data-seg="xsplit"]')) { split = b.dataset.v === 'each'; return draw(); }
    const fs = files(); if (!fs.length) return;
    try {
      if (b.dataset.xsave != null) { const n = await API.saveFiles(fs.map(([name, text]) => ({name, data: text, type: 'application/octet-stream'}))); if (!n) return; closeOv(ov); return toast(n === 1 ? 'Saved ' + fs[0][0] : 'Saved ' + n + ' voice files'); }
      if (b.dataset.xshare != null) { await API.shareFiles(fs.map(([name, text]) => ({name, data: text, type: 'application/octet-stream'}))); closeOv(ov); return; }
      if (b.dataset.xcopy != null) { await navigator.clipboard.writeText(voiceFile(picked())); closeOv(ov); return toast('Copied. Paste it into Import on another device.'); }
    } catch (err) { if (!/abort|cancel/i.test(String(err && (err.name || err.message || err)))) toast("Couldn't export: " + (err.message || err)); }
  });
  draw();
}
// Import from a file (or pasted text): see what's in it, and what will be downloaded, before adding.
function importVoicesSheet(text, fileName, done) {
  let list; try { list = parseVoiceFile(text); } catch (e) { return toast(e.message); }
  const names = new Set(customVoicesFixed().map(c => c.name));
  const ov = sheet('Import voices', `<p class="sm"><b>${esc(fileName || 'Pasted voice')}</b> · ${list.length} voice${list.length === 1 ? '' : 's'}</p>
    ${list.map((c, i) => `<label class="row vexprow"><input type="checkbox" checked data-vimpc="${i}"><span class="grow"><b>${esc(c.name)}</b><small>${esc(customSub(c))}</small>${voiceNeeds(c).length ? `<small class="vneed">${ico('dl', 14)}Needs ${esc(voiceNeeds(c).join(' and '))}: get ${voiceNeeds(c).length === 1 ? 'it' : 'them'} in Discover</small>` : ''}${names.has(c.name) ? '<small class="vneed">You have a voice with this name: this one is added as a copy</small>' : ''}</span></label>`).join('')}
    <div class="foot vexpfoot"><button class="btn" data-vimpx>Cancel</button><button class="btn pri" data-vimpok>Add voices</button></div>`);
  $('[data-vimpx]', ov).onclick = () => closeOv(ov);
  $('[data-vimpok]', ov).onclick = () => {
    const pick = list.filter((c, i) => $(`[data-vimpc="${i}"]`, ov).checked);
    pick.forEach(c => { c.id = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); if (names.has(c.name)) c.name += ' (imported)'; });
    S.prefs.customVoices = [...customVoicesFixed(), ...pick]; save('prefs'); closeOv(ov);
    toast('Added ' + pick.length + ' voice' + (pick.length === 1 ? '' : 's')); done && done();
  };
}
function importVoicesPick(done) {
  const ov = sheet('Import voices', `<p class="muted sm" style="margin-top:0">Open a .flvoice file, or paste a voice someone copied as text.</p>
    <button class="btn pri" data-vipf>${ico('dl', 16)}Open a file…</button>
    <label class="fld" style="margin-top:14px"><span>Or paste a voice</span><textarea rows="4" data-vipt placeholder='Paste the text from "Copy as text"'></textarea></label>
    <div class="foot vexpfoot"><button class="btn" data-vipx>Cancel</button><button class="btn" data-vipok>Add pasted voice</button></div>`);
  $('[data-vipx]', ov).onclick = () => closeOv(ov);
  $('[data-vipf]', ov).onclick = () => pickFile(API.isAndroid ? '' : '.flvoice,.json,application/json', async f => { closeOv(ov); importVoicesSheet(await f.text(), f.name, done); });
  $('[data-vipok]', ov).onclick = () => { const t = $('[data-vipt]', ov).value.trim(); if (!t) return toast('Paste a voice first'); closeOv(ov); importVoicesSheet(t, '', done); };
}
