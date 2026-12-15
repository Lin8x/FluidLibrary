/* ---------- round 8e: the voice effects engine (real DSP, shared with the app) ----------
   renderVoiceFx(pcm, rate, s) → Promise<AudioBuffer>. Runs offline on a finished sentence.
   1. Pitch, formant, intonation, vibrato and speed: TD-PSOLA. The speech is cut into grains one
      pitch period apart (two periods long, Hann windowed) and laid back down at the new spacing,
      which changes the pitch but keeps the formants (so the voice stays the same person). The
      formant shift resamples first (moving formants and pitch together), then PSOLA puts the pitch
      back where it should be: what's left is the change in the size of the voice.
   2. Breathiness and rasp: shaped noise that follows the voice, and a rough amplitude flutter.
   3. The effect chain in signal order with Web Audio nodes in an OfflineAudioContext: EQ,
      de-esser, compressor, distortion, robot (ring modulator), octave doubler, radio filter,
      chorus, delay, reverb, output with a limiter. */
const VFX_ENGINE = (() => {
  // --- pitch tracking: normalised autocorrelation per 10 ms frame, 60-450 Hz ---
  function track(x0, rate0) {
    // work on a copy at about 8 kHz (plenty for 60-450 Hz): nine times less work on a phone
    const q = Math.max(1, Math.floor(rate0 / 8000)), rate = rate0 / q, x = new Float32Array(Math.floor(x0.length / q));
    for (let i = 0; i < x.length; i++) { let a = 0; for (let k = 0; k < q; k++) a += x0[i * q + k]; x[i] = a / q; }
    const hop = Math.round(rate * .01), win = Math.round(rate * .04), lo = Math.floor(rate / 450), hi = Math.ceil(rate / 60);
    const f0 = new Float32Array(Math.ceil(x.length / hop));
    for (let f = 0; f < f0.length; f++) {
      const st = f * hop; if (st + win + hi >= x.length) break;
      let e0 = 0; for (let i = 0; i < win; i++) e0 += x[st + i] * x[st + i];
      if (e0 < win * 1e-5) continue; // silence
      let best = 0, bl = 0;
      for (let l = lo; l <= hi; l++) {
        let c = 0, e1 = 0; for (let i = 0; i < win; i++) { c += x[st + i] * x[st + i + l]; e1 += x[st + i + l] * x[st + i + l]; }
        const r = c / Math.sqrt(e0 * e1 + 1e-12); if (r > best) { best = r; bl = l; }
      }
      if (best > .6) {
        // refine the period between samples (parabola through the neighbouring lags)
        const ac = l => { let c = 0; for (let i = 0; i < win; i++) c += x[st + i] * x[st + i + l]; return c; };
        const y0 = ac(bl - 1), y1 = ac(bl), y2 = ac(bl + 1), den = y0 - 2 * y1 + y2, off = den ? .5 * (y0 - y2) / den : 0;
        f0[f] = rate / (bl + Math.max(-.5, Math.min(.5, off)));
      }
    }
    for (let f = 1; f < f0.length - 1; f++) { if (!f0[f] && f0[f - 1] && f0[f + 1]) f0[f] = (f0[f - 1] + f0[f + 1]) / 2; if (f0[f] && f0[f - 1] && f0[f + 1] && Math.abs(Math.log2(f0[f] / f0[f - 1])) > .6 && Math.abs(Math.log2(f0[f] / f0[f + 1])) > .6) f0[f] = (f0[f - 1] + f0[f + 1]) / 2; }
    return {f0, hop: hop * q};
  }
  const f0At = (t, tr) => { const i = Math.min(tr.f0.length - 1, Math.max(0, Math.round(t / tr.hop))); return tr.f0[i]; };
  // --- analysis marks: one per period in voiced parts (on the waveform peak), every 5 ms elsewhere ---
  function marks(x, rate, tr) {
    const m = []; let t = 0;
    while (t < x.length) {
      const f = f0At(t, tr);
      if (f) { const P = rate / f, a = Math.max(0, Math.round(t - P / 4)), b = Math.min(x.length - 1, Math.round(t + P / 4)); let pk = a; for (let i = a; i <= b; i++) if (Math.abs(x[i]) > Math.abs(x[pk])) pk = i; m.push([pk, P]); t = pk + P; }
      else { m.push([Math.round(t), rate * .005]); t += rate * .005; }
    }
    return m;
  }
  function resample(x, k) { // k > 1: shorter (higher), k < 1: longer (lower); linear interpolation
    const n = Math.floor(x.length / k), y = new Float32Array(n);
    for (let i = 0; i < n; i++) { const p = i * k, j = Math.floor(p), fr = p - j; y[i] = (x[j] || 0) * (1 - fr) + (x[j + 1] || 0) * fr; }
    return y;
  }
  // --- TD-PSOLA. o: {pitch: semitones, formant: semitones, speed, inton: 0-2, vibRate, vibDepth: cents} ---
  function psola(x, rate, o) {
    const k = Math.pow(2, (o.formant || 0) / 12);
    const y = Math.abs(k - 1) > 1e-3 ? resample(x, k) : x;
    const trX = track(x, rate), trY = {f0: trX.f0.map(f => f * k), hop: trX.hop / k};
    const my = marks(y, rate, trY);
    const voiced = [...trX.f0].filter(Boolean).sort((a, b) => a - b), med = voiced.length ? voiced[voiced.length >> 1] : 150;
    const shift = Math.pow(2, ((o.pitch || 0) + (o.cents || 0) / 100) / 12), inton = o.inton == null ? 1 : o.inton, speed = o.speed || 1;
    const outLen = Math.round(x.length / speed), out = new Float32Array(outLen + rate), wsum = new Float32Array(outLen + rate);
    let ts = 0, mi = 0;
    while (ts < outLen) {
      const tx = ts * speed, ta = tx / k; // where we are in the original, and in the resampled signal
      while (mi < my.length - 1 && my[mi + 1][0] <= ta) mi++;
      const m = (my[mi + 1] && Math.abs(my[mi + 1][0] - ta) < Math.abs(my[mi][0] - ta)) ? my[mi + 1] : my[mi];
      const f = f0At(tx, trX);
      let P;
      if (f) {
        let ft = med * Math.pow(f / med, inton) * shift;
        if (o.vibDepth) ft *= Math.pow(2, o.vibDepth / 1200 * Math.sin(2 * Math.PI * (o.vibRate || 5) * ts / rate));
        P = rate / ft;
      } else P = rate * .005;
      const L = Math.round(Math.min(m[1], rate / 50)), c = m[0];
      for (let i = -L; i <= L; i++) {
        const si = c + i, di = Math.round(ts) + i; if (si < 0 || si >= y.length || di < 0 || di >= out.length) continue;
        const w = .5 + .5 * Math.cos(Math.PI * i / (L + 1)); out[di] += y[si] * w; wsum[di] += w;
      }
      ts += Math.max(P, rate / 1000);
    }
    for (let i = 0; i < outLen; i++) out[i] = wsum[i] > .15 ? out[i] / Math.max(wsum[i], 1) * Math.min(1, wsum[i] / .5) : out[i];
    return out.subarray(0, outLen);
  }
  // --- breath and rasp ---
  function texture(x, rate, breath, rasp) {
    if (!breath && !rasp) return x;
    const y = new Float32Array(x.length); let env = 0, hp = 0, prev = 0, fl = 0, flt = 0;
    const a = Math.exp(-1 / (rate * .015)), fa = Math.exp(-2 * Math.PI * 70 / rate);
    for (let i = 0; i < x.length; i++) {
      env = Math.max(Math.abs(x[i]), env * a);
      const n = Math.random() * 2 - 1; hp = .86 * (hp + n - prev); prev = n; // simple high-pass: airy, not rumbly
      flt = fa * flt + (1 - fa) * (Math.random() * 2 - 1); fl = flt * 6; // slow random flutter for rasp
      const v = x[i] * (1 - breath * .55) * (1 + rasp * .9 * fl);
      y[i] = v + hp * env * breath * .9 + (rasp ? Math.tanh(v * (1 + rasp * 4)) - v : 0) * rasp * .5;
    }
    return y;
  }
  function reverbIR(ctx, size, decay, pre) {
    const rate = ctx.sampleRate, len = Math.round(rate * (decay + pre)), ir = ctx.createBuffer(2, len, rate), p0 = Math.round(rate * pre);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = p0; i < len; i++) { const t = (i - p0) / rate; d[i] = (Math.random() * 2 - 1) * Math.pow(10, -3 * t / decay) * (t < .08 * (1 + size) ? .5 + size * .5 : 1); } }
    return ir;
  }
  const db = v => Math.pow(10, v / 20);
  async function render(pcm, rate, s) {
    const on = k => s[k] == null ? true : !!s[k];
    const neutral = !s.pitch && !s.cents && !s.formant && (s.speed || 1) === 1 && (s.inton == null || s.inton === 100) && !s.vibOn;
    let x = neutral ? Float32Array.from(pcm) : psola(pcm, rate, {pitch: s.pitch, cents: s.cents, formant: s.formant, speed: s.speed, inton: (s.inton == null ? 100 : s.inton) / 100, vibRate: on('vibOn') && s.vibOn ? s.vibrate : 0, vibDepth: s.vibOn ? s.vibdepth : 0});
    x = texture(x, rate, (s.breath || 0) / 100, (s.rasp || 0) / 100);
    const tail = (s.revOn ? (s.decay || 1.2) + (s.predelay || 20) / 1000 : 0) + (s.delayOn ? (s.echot || 250) / 1000 * 8 : 0) + .1;
    const ctx = new OfflineAudioContext(1, x.length + Math.round(tail * rate), rate);
    const buf = ctx.createBuffer(1, x.length, rate); buf.copyToChannel(x, 0);
    const src = ctx.createBufferSource(); src.buffer = buf; let node = src;
    const chain = n => { node.connect(n); node = n; return n; };
    const biq = (type, f, g = 0, q = .707) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = Math.min(f, rate / 2 - 100); b.gain.value = g; b.Q.value = q; return chain(b); };
    const wetDry = (wetIn, mix) => { const sum = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(); dry.gain.value = 1 - mix; wet.gain.value = mix; node.connect(dry); dry.connect(sum); wetIn(node, wet); wet.connect(sum); node = sum; };
    // harmonizer voices before the effects, so they treat both voices together
    if (s.octOn && (s.under || s.over)) {
      const mixIn = (ratio, lvl) => { if (!lvl) return; const d = psola(pcm, rate, {pitch: (s.pitch || 0) + 12 * Math.log2(ratio), cents: s.cents, formant: s.formant, speed: s.speed, inton: (s.inton == null ? 100 : s.inton) / 100}); for (let i = 0; i < x.length && i < d.length; i++) x[i] += d[i] * lvl / 100 * .8; };
      mixIn(Math.pow(2, (s.iv1 ?? -12) / 12), s.under); mixIn(Math.pow(2, (s.iv2 ?? 12) / 12), s.over); buf.copyToChannel(x, 0);
    }
    if (on('eqOn')) {
      biq('highpass', s.lowcut || 70); biq('lowshelf', s.warmf || 150, s.warmth || 0); biq('peaking', s.bodyf || 400, s.body || 0, .9);
      biq('peaking', s.presf || 3000, s.presence || 0, .9); biq('highshelf', s.clarf || 8000, s.clarity || 0); biq('lowpass', s.highcut || 20000);
    }
    if (on('deessOn') && s.deess) biq('peaking', s.deessf || 6500, -(s.deess || 0), 2.5);
    if (on('compOn')) { const c = ctx.createDynamicsCompressor(); c.threshold.value = s.thresh ?? -18; c.ratio.value = s.ratio || 3; c.attack.value = (s.attack || 10) / 1000; c.release.value = (s.release || 120) / 1000; c.knee.value = 6; chain(c); const g = ctx.createGain(); g.gain.value = db(s.makeup ?? 3); chain(g); }
    if (s.distOn && s.drive) {
      const amt = s.drive / 100 * 60 + 1, curve = new Float32Array(2048); for (let i = 0; i < 2048; i++) { const v = i / 1023.5 - 1; curve[i] = Math.tanh(v * amt) / Math.tanh(amt); }
      wetDry((from, wet) => { const ws = ctx.createWaveShaper(); ws.curve = curve; ws.oversample = '4x'; const t = ctx.createBiquadFilter(); t.type = 'lowpass'; t.frequency.value = 1500 + (s.tone ?? 50) / 100 * 9000; const g = ctx.createGain(); g.gain.value = 1 / Math.sqrt(amt) * 1.6; from.connect(ws); ws.connect(t); t.connect(g); g.connect(wet); }, (s.distmix ?? 100) / 100);
    }
    if (s.robotOn) wetDry((from, wet) => { const ring = ctx.createGain(); ring.gain.value = 0; const osc = ctx.createOscillator(); osc.frequency.value = s.robnote || 90; osc.connect(ring.gain); osc.start(); from.connect(ring); const g = ctx.createGain(); g.gain.value = 1.5; ring.connect(g); g.connect(wet); }, (s.robmix ?? 70) / 100);
    if (s.radioOn) {
      biq('highpass', s.rlow || 400, 0, 1.2); biq('lowpass', s.rhigh || 3400, 0, 1.2);
      if (s.static) { const nb = ctx.createBuffer(1, ctx.length, rate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .002 ? 3 : 1); const ns = ctx.createBufferSource(); ns.buffer = nb; const ng = ctx.createGain(); ng.gain.value = s.static / 100 * .06; const sum = ctx.createGain(); node.connect(sum); ns.connect(ng); ng.connect(sum); ns.start(); node = sum; }
    }
    if (s.chorOn) wetDry((from, wet) => { [0, 1].forEach(v => { const dl = ctx.createDelay(.1); dl.delayTime.value = .018 + v * .007; const lfo = ctx.createOscillator(); lfo.frequency.value = (s.chrate || .8) * (1 + v * .3); const dep = ctx.createGain(); dep.gain.value = (s.chdepth ?? 30) / 100 * .006; lfo.connect(dep); dep.connect(dl.delayTime); lfo.start(); from.connect(dl); const g = ctx.createGain(); g.gain.value = .6; dl.connect(g); g.connect(wet); }); }, (s.chmix ?? 40) / 100);
    if (s.delayOn) wetDry((from, wet) => { const dl = ctx.createDelay(2); dl.delayTime.value = (s.echot || 250) / 1000; const fb = ctx.createGain(); fb.gain.value = (s.feedback ?? 35) / 100; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000; from.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(wet); }, (s.echomix ?? 25) / 100 * .9);
    if (on('revOn') && (s.revmix ?? 15)) wetDry((from, wet) => { const cv = ctx.createConvolver(); cv.buffer = reverbIR(ctx, (s.size ?? 30) / 100, s.decay || 1.2, (s.predelay ?? 20) / 1000); from.connect(cv); cv.connect(wet); }, (s.revmix ?? 15) / 100);
    const out = ctx.createGain(); out.gain.value = db(s.volume || 0); chain(out);
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -1; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .05; lim.knee.value = 0; chain(lim);
    node.connect(ctx.destination); src.start();
    const r = await ctx.startRendering(), d = r.getChannelData(0); let pk = 0; for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i]));
    if (pk > .95) { const g = .95 / pk; for (let i = 0; i < d.length; i++) d[i] *= g; } // the limiter has no look-ahead: catch the odd peak
    return r;
  }
  return {render, psola, track};
})();

// Mockup playback: a short sample read by a Studio voice (Kokoro "Heart", Apache-2.0), then the real effects.
const VFXP = {ctx: null, dry: null, src: null};
async function vfxPlay(settings, onStart) {
  vfxStop();
  const ctx = VFXP.ctx || (VFXP.ctx = new AudioContext());
  if (ctx.state === 'suspended') await ctx.resume();
  if (!VFXP.dry) VFXP.dry = await fetch('sample-voice.wav').then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b));
  const dry = VFXP.dry.getChannelData(0);
  const buf = settings ? await VFX_ENGINE.render(dry, VFXP.dry.sampleRate, settings) : VFXP.dry;
  vfxStop(); const s = ctx.createBufferSource(); s.buffer = buf; s.connect(ctx.destination); s.start(); VFXP.src = s; onStart && onStart();
  return new Promise(r => { s.onended = () => { if (VFXP.src === s) VFXP.src = null; r(); }; });
}
function vfxStop() { if (VFXP.src) { try { VFXP.src.stop(); } catch {} VFXP.src = null; } }
