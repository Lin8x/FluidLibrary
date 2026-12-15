// Built-in natural voices: Piper neural text-to-speech, running on this device on every platform
// (Android, Windows, Linux, the web app). Nothing is bundled with the app: the speech engine
// (~30 MB, once) and each voice (~20-75 MB) download only when the reader asks for them, and stay
// on the device for offline use.
//
// The engine is two pieces fetched from jsDelivr at pinned versions and checked against pinned
// SHA-256 hashes before they run: ONNX Runtime Web (MIT) runs the voice models, and the Piper
// phonemizer (espeak-ng, GPL-3.0) turns text into sounds. Neither is part of FluidLibrary's own
// code or downloads; they run inside a Web Worker. Voices come from rhasspy/piper-voices on
// Hugging Face (each voice has its own licence, shown in the voice list).

const CDN = "https://cdn.jsdelivr.net/npm/";
const ENGINE = {
  ort: { url: CDN + "onnxruntime-web@1.17.3/dist/ort.wasm.min.js", sha: "654435ead2d823e56d5893ec53be49f6ddb7e827096561aae63501071470cf23" },
  ortSimd: { url: CDN + "onnxruntime-web@1.17.3/dist/ort-wasm-simd.wasm", sha: "6783fcd6647ce1b426a527c31412a9c40894552faa609e9c931b3239a3438071" },
  ppJs: { url: CDN + "@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.js", sha: "fef0c2fc442d24fdef5c7c7cc37d5da2314407640fe11ab1bfe347c723dff19b" },
  ppWasm: { url: CDN + "@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm", sha: "b777cd107a91d2bcc6a1ea46f2c26a662a7407394fe84589198aeaa83dd7a9d6" },
  ppData: { url: CDN + "@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data", sha: "29f1025eb23a5b5c192cd14a6efbce4509402ff265405072ee6f7d1a09b78f8c" },
} as const;
type EngineKey = keyof typeof ENGINE;
export const ENGINE_BYTES = 29_500_000; // what installEngine downloads, for its progress bar
const HF = "https://huggingface.co/rhasspy/piper-voices/resolve/main/";

export interface Voice {
  key: string; // e.g. en_GB-alba-medium
  name: string; // alba
  lang: string; // en_GB
  family: string; // en
  language: string; // English
  country: string; // Great Britain
  quality: string; // x_low, low, medium, high
  speakers: string[]; // names of the speakers in a multi-speaker voice
  size: number; // bytes
  onnx: string; // path of the model on Hugging Face
}

// ---------- storage (IndexedDB: blobs survive restarts; nothing goes in the app's own files) ----------
let dbp: Promise<IDBDatabase> | undefined;
function db(): Promise<IDBDatabase> {
  dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open("fluidlibrary-voices", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function get<T = Blob>(k: string): Promise<T | undefined> {
  const d = await db();
  return new Promise((res, rej) => {
    const r = d.transaction("files").objectStore("files").get(k);
    r.onsuccess = () => res(r.result as T);
    r.onerror = () => rej(r.error);
  });
}
async function put(k: string, v: unknown): Promise<void> {
  const d = await db();
  return new Promise((res, rej) => {
    const tx = d.transaction("files", "readwrite");
    if (v === undefined) tx.objectStore("files").delete(k);
    else tx.objectStore("files").put(v, k);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

async function download(url: string, onBytes?: (n: number) => void): Promise<Blob> {
  const r = await fetch(url, { referrerPolicy: "no-referrer" });
  if (!r.ok || !r.body) throw new Error(`Download failed (${r.status})`);
  const reader = r.body.getReader();
  const parts: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    onBytes?.(value.length);
  }
  return new Blob(parts as BlobPart[]);
}
async function sha256(b: Blob): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", await b.arrayBuffer()));
  return Array.from(d, (x) => x.toString(16).padStart(2, "0")).join("");
}

// ---------- engine ----------
export async function engineReady(): Promise<boolean> {
  return (await get<string>("engine:ok")) === "1";
}
export async function installEngine(onProgress?: (pct: number) => void): Promise<void> {
  let got = 0;
  for (const k of Object.keys(ENGINE) as EngineKey[]) {
    if (await get("engine:" + k)) continue;
    const blob = await download(ENGINE[k].url, (n) => onProgress?.(Math.min(99, ((got += n) / ENGINE_BYTES) * 100)));
    if ((await sha256(blob)) !== ENGINE[k].sha) throw new Error("The speech engine download didn't match its checksum, so it wasn't used. Try again.");
    await put("engine:" + k, blob);
  }
  await put("engine:ok", "1");
  onProgress?.(100);
}
export async function removeEngine(): Promise<void> {
  for (const k of Object.keys(ENGINE)) await put("engine:" + k, undefined);
  await put("engine:ok", undefined);
  worker?.terminate();
  worker = undefined;
}

// ---------- voice list ----------
let catalogP: Promise<Voice[]> | undefined;
export function catalog(): Promise<Voice[]> {
  catalogP ??= (async () => {
    let raw = await get<string>("catalog");
    try {
      const fresh = await (await fetch(HF + "voices.json", { referrerPolicy: "no-referrer" })).text();
      JSON.parse(fresh);
      raw = fresh;
      await put("catalog", fresh);
    } catch {
      if (!raw) throw new Error("Couldn't load the list of voices. Check your connection and try again.");
    }
    const j = JSON.parse(raw!);
    return Object.values(j)
      .map((v: any): Voice => {
        const onnx = Object.keys(v.files).find((f) => f.endsWith(".onnx"))!;
        return {
          key: v.key, name: v.name, lang: v.language.code, family: v.language.family, language: v.language.name_english,
          country: v.language.country_english, quality: v.quality, speakers: Object.keys(v.speaker_id_map || {}),
          size: v.files[onnx].size_bytes, onnx,
        };
      })
      .sort((a, b) => a.language.localeCompare(b.language) || a.country.localeCompare(b.country) || a.name.localeCompare(b.name));
  })();
  catalogP.catch(() => (catalogP = undefined));
  return catalogP;
}
export async function installed(): Promise<string[]> {
  return (await get<string[]>("installed")) || [];
}
export async function downloadVoice(v: Voice, onProgress?: (pct: number) => void): Promise<void> {
  let got = 0;
  const model = await download(HF + v.onnx, (n) => onProgress?.(Math.min(99, ((got += n) / v.size) * 100)));
  if (Math.abs(model.size - v.size) > 1024) throw new Error("The voice didn't download completely. Try again.");
  const cfg = await download(HF + v.onnx + ".json");
  JSON.parse(await cfg.text());
  await put("voice:" + v.key, model);
  await put("voicecfg:" + v.key, await cfg.text());
  const list = await installed();
  if (!list.includes(v.key)) await put("installed", [...list, v.key]);
  onProgress?.(100);
}
export async function removeVoice(key: string): Promise<void> {
  await put("voice:" + key, undefined);
  await put("voicecfg:" + key, undefined);
  await put("installed", (await installed()).filter((k) => k !== key));
}

// ---------- speaking ----------
// The worker holds the engine; text in, audio samples out.
const WORKER_SRC = `
let session = null, sessionKey = '', cfg = null, pp = null;
ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false;
self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.type === 'init') { ort.env.wasm.wasmPaths = m.ortPaths; pp = { wasm: m.ppWasm, data: m.ppData }; self.postMessage({ id: m.id, ok: true }); return; }
    if (m.type === 'voice') {
      if (sessionKey !== m.key) { cfg = JSON.parse(m.cfg); session = await ort.InferenceSession.create(m.model, { executionProviders: ['wasm'] }); sessionKey = m.key; }
      self.postMessage({ id: m.id, ok: true, rate: cfg.audio.sample_rate }); return;
    }
    if (m.type === 'synth') {
      const ids = await new Promise((resolve, reject) => {
        createPiperPhonemize({
          noInitialRun: true, wasmBinary: pp.wasm,
          getPreloadedPackage: () => pp.data.slice(0),
          print: (d) => { try { resolve(JSON.parse(d).phoneme_ids); } catch (err) { reject(err); } },
          printErr: () => {},
        }).then((mod) => mod.callMain(['-l', cfg.espeak.voice, '--input', JSON.stringify([{ text: m.text }]), '--espeak_data', '/espeak-ng-data']), reject);
      });
      const inf = cfg.inference || {};
      const feeds = {
        input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]),
        input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)])),
        scales: new ort.Tensor('float32', Float32Array.from([m.noise ?? inf.noise_scale ?? 0.667, m.length ?? inf.length_scale ?? 1, m.noiseW ?? inf.noise_w ?? 0.8])),
      };
      if (cfg.num_speakers > 1) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([BigInt(m.speaker || 0)]));
      const out = await session.run(feeds);
      const pcm = out.output.data;
      self.postMessage({ id: m.id, ok: true, pcm, rate: cfg.audio.sample_rate }, [pcm.buffer]);
    }
  } catch (err) { self.postMessage({ id: m.id, ok: false, error: String(err && err.message || err) }); }
};`;

let worker: Worker | undefined;
let workerReady: Promise<void> | undefined;
let seq = 0;
const waiting = new Map<number, (m: any) => void>();
function call(msg: any, transfer: Transferable[] = []): Promise<any> {
  return new Promise((res, rej) => {
    const id = ++seq;
    waiting.set(id, (m) => (m.ok ? res(m) : rej(new Error(m.error))));
    worker!.postMessage({ ...msg, id }, transfer);
  });
}
async function startWorker(): Promise<void> {
  if (!(await engineReady())) throw new Error("engine-missing");
  const [ortJs, ppJs, simd, ppWasm, ppData] = await Promise.all((["ort", "ppJs", "ortSimd", "ppWasm", "ppData"] as EngineKey[]).map((k) => get("engine:" + k)));
  if (!ortJs || !ppJs || !simd || !ppWasm || !ppData) throw new Error("engine-missing");
  const src = new Blob([await ortJs.text(), ";\n", await ppJs.text(), ";\n", WORKER_SRC], { type: "text/javascript" });
  worker = new Worker(URL.createObjectURL(src));
  worker.onmessage = (e) => { const f = waiting.get(e.data.id); waiting.delete(e.data.id); f?.(e.data); };
  await call({
    type: "init",
    ortPaths: { "ort-wasm-simd.wasm": URL.createObjectURL(new Blob([simd], { type: "application/wasm" })) }, // every WebView FluidLibrary supports has WebAssembly SIMD
    ppWasm: await ppWasm.arrayBuffer(),
    ppData: await ppData.arrayBuffer(),
  });
}
let loadedVoice = "";
async function useVoice(key: string): Promise<void> {
  workerReady ??= startWorker().catch((e) => { workerReady = undefined; throw e; });
  await workerReady;
  if (loadedVoice === key) return;
  const [model, cfg] = await Promise.all([get("voice:" + key), get<string>("voicecfg:" + key)]);
  if (!model || !cfg) throw new Error("voice-missing");
  const buf = await model.arrayBuffer();
  await call({ type: "voice", key, cfg, model: buf }, [buf]);
  loadedVoice = key;
}

export interface SpeakOpts {
  speed?: number; // 0.5-3
  pitch?: number; // 0.7-1.4 (played faster/slower, then the speed is evened out)
  expression?: number; // how lively the voice is: 0.2 (flat) - 1.2 (very expressive)
  variation?: number; // how much the rhythm varies: 0.2 - 1.4
  speaker?: number;
}
/** Make the audio for one piece of text. */
export async function synth(voiceKey: string, text: string, o: SpeakOpts = {}): Promise<{ pcm: Float32Array; rate: number }> {
  await useVoice(voiceKey);
  const pitch = o.pitch || 1, speed = o.speed || 1;
  // Playing back `pitch` times faster raises the pitch and speeds it up; stretch the speech by the
  // same amount when making it so the reading speed stays what was asked for.
  const r = await call({ type: "synth", text, length: pitch / speed, noise: o.expression, noiseW: o.variation, speaker: o.speaker || 0 });
  return { pcm: r.pcm, rate: r.rate };
}

let ctx: AudioContext | undefined;
let current: { srcs: AudioBufferSourceNode[]; done: (ended: boolean) => void } | undefined;
let roomIR: AudioBuffer | undefined;
export interface Part { pcm: Float32Array; rate: number; pitch?: number }
export interface PlayOpts { volume?: number; bass?: number; treble?: number; master?: boolean; room?: number; onTime?: (frac: number) => void }
/** Turn audio file bytes (from a voice server) into samples. */
export async function decode(bytes: ArrayBuffer): Promise<Part> {
  ctx ??= new AudioContext();
  const b = await ctx.decodeAudioData(bytes);
  return { pcm: b.getChannelData(0).slice(), rate: b.sampleRate };
}
// A soft, short room: decaying noise, the way small studios add "room tone" to a dry voice.
function room(c: AudioContext): AudioBuffer {
  if (roomIR) return roomIR;
  const len = Math.floor(c.sampleRate * 0.45), b = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) * 0.5; }
  return (roomIR = b);
}
/** Play the parts of a sentence one after another; resolves true when it finished, false when stopped. */
export function play(parts: Part | Part[], o: PlayOpts & { pitch?: number } = {}): Promise<boolean> {
  stop();
  const list = Array.isArray(parts) ? parts : [Object.assign({}, parts, { pitch: o.pitch ?? parts.pitch })];
  ctx ??= new AudioContext();
  const c = ctx;
  // wait for the audio output to be running (it can be paused by the system); a stop() or a newer
  // play() meanwhile replaces the token, and this one then never starts
  const token = { srcs: [] as AudioBufferSourceNode[], done: (_e: boolean) => {} };
  current = token;
  const go = c.state === "running" ? Promise.resolve() : Promise.race([c.resume().catch(() => undefined), new Promise((r) => setTimeout(r, 1500))]);
  return go.then(() => current === token ? start(c, list, o) : false);
}
function start(c: AudioContext, list: Part[], o: PlayOpts & { pitch?: number }): Promise<boolean> {
  // The chain: warmth and clarity shelves, then (studio sound) a rumble filter, a de-esser, a little
  // presence and a gentle compressor, the loudness evened out, and a touch of room.
  const out = c.createGain();
  out.gain.value = o.volume ?? 1;
  let head: AudioNode = out;
  const low = c.createBiquadFilter(), high = c.createBiquadFilter();
  low.type = "lowshelf"; low.frequency.value = 220; low.gain.value = o.bass || 0;
  high.type = "highshelf"; high.frequency.value = 3200; high.gain.value = o.treble || 0;
  low.connect(high).connect(out);
  head = low;
  if (o.master) {
    const hp = c.createBiquadFilter(), ess = c.createBiquadFilter(), pres = c.createBiquadFilter(), comp = c.createDynamicsCompressor();
    hp.type = "highpass"; hp.frequency.value = 80;
    ess.type = "peaking"; ess.frequency.value = 6500; ess.Q.value = 2; ess.gain.value = -4;
    pres.type = "peaking"; pres.frequency.value = 3000; pres.Q.value = 1; pres.gain.value = 2;
    comp.threshold.value = -22; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.15; comp.knee.value = 8;
    hp.connect(ess).connect(pres).connect(comp).connect(low);
    head = hp;
  }
  out.connect(c.destination);
  if (o.room) {
    const conv = c.createConvolver(), wet = c.createGain();
    conv.buffer = room(c); wet.gain.value = o.room * 0.35;
    out.connect(conv).connect(wet).connect(c.destination);
  }
  // even loudness: bring each part to about -20 dBFS RMS (the ACX audiobook range is -23 to -18)
  const level = (p: Float32Array) => { let s = 0; for (let i = 0; i < p.length; i += 4) s += p[i] * p[i]; const rms = Math.sqrt(s / Math.max(1, p.length / 4)); return rms > 1e-4 ? Math.min(4, 0.1 / rms) : 1; };
  let t = c.currentTime + 0.03;
  const t0 = t, srcs: AudioBufferSourceNode[] = [];
  for (const p of list) {
    const buf = c.createBuffer(1, p.pcm.length, p.rate);
    buf.copyToChannel(p.pcm as Float32Array<ArrayBuffer>, 0);
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf; src.playbackRate.value = p.pitch || 1;
    g.gain.value = o.master ? level(p.pcm) : 1;
    src.connect(g).connect(head);
    src.start(t);
    t += buf.duration / (p.pitch || 1) + 0.04;
    srcs.push(src);
  }
  const dur = t - t0;
  return new Promise((res) => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const done = (ended: boolean) => { clearInterval(timer); if (current?.srcs === srcs) current = undefined; setTimeout(() => out.disconnect(), 600); res(ended); };
    current = { srcs, done };
    srcs[srcs.length - 1].onended = () => done(true);
    // if the "ended" event never comes (audio output paused by the system), don't hang the reading
    const guard = setTimeout(() => { if (current?.srcs === srcs) { srcs.forEach((s) => { s.onended = null; }); done(c.state === "running"); } }, (dur + 3) * 1000);
    srcs[srcs.length - 1].addEventListener("ended", () => clearTimeout(guard));
    if (o.onTime) timer = setInterval(() => o.onTime!(Math.max(0, Math.min(1, (c.currentTime - t0) / dur))), 80);
  });
}
export function stop(): void {
  const c = current;
  current = undefined;
  if (c) { c.srcs.forEach((s) => { s.onended = null; try { s.stop(); } catch { /* not started */ } }); c.done(false); }
}

// ---------- Studio voices (Kokoro) ----------
// Kokoro-82M (Apache-2.0) is the most natural voice model that runs well on a device. kokoro-js
// (Apache-2.0; it includes transformers.js and a phonemizer built from espeak-ng) is downloaded at
// a pinned version, checked against its SHA-256, and run in a module Worker. The model (~92 MB,
// 8-bit) and the voices (half a megabyte each) come from Hugging Face and are kept in the browser
// cache, so they work offline after the first time.
const KOKORO = { url: CDN + "kokoro-js@1.2.1/dist/kokoro.web.js", sha: "6067712fe4c43cdb36c762f860a5ab8d96ea1d9c8882466438eb9f3d0d20be8f" };
// ONNX Runtime's WebAssembly for transformers.js 3.5.1 (its JavaScript glue is already inside kokoro.web.js)
const KWASM = { url: CDN + "@huggingface/transformers@3.5.1/dist/ort-wasm-simd-threaded.jsep.wasm", sha: "c46655e8a94afc45338d4cb2b840475f88e5012d524509916e505079c00bfa39" };
export const STUDIO_BYTES = 116_000_000;
export interface StudioVoice { key: string; name: string; language: string; gender: string; grade: string; traits: string }
const KWORKER = `
let tts = null;
const custom = new Map(); // custom voice name -> language letter
const origValidate = Ef.prototype._validate_voice;
Ef.prototype._validate_voice = function (v) { return custom.has(v) ? custom.get(v) : origValidate.call(this, v); };
self.onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      // point ONNX Runtime at the checked WebAssembly file only, so it uses the glue code bundled in
      // this worker instead of importing a script from the internet
      Mf.wasmPaths = { wasm: m.wasm };
      if (!tts) tts = await Ef.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'wasm',
        progress_callback: (p) => { if (p.status === 'progress' && p.file && p.file.endsWith('.onnx')) self.postMessage({ id: m.id, progress: p.progress }); } });
      self.postMessage({ id: m.id, ok: true, voices: Object.entries(vf).map(([key, v]) => ({ key, name: v.name, language: v.language, gender: v.gender, grade: v.overallGrade, traits: v.traits || '' })) });
      return;
    }
    if (m.type === 'blend') {
      // a custom voice: the weighted average of up to three voices' style vectors
      let out = null, total = 0;
      for (const [k, w] of m.mix) { const d = await yf(k); if (!out) out = new Float32Array(d.length); for (let i = 0; i < d.length; i++) out[i] += d[i] * w; total += w; }
      for (let i = 0; i < out.length; i++) out[i] /= total || 1;
      Bf.set(m.name, out); custom.set(m.name, m.mix[0][0][0]);
      self.postMessage({ id: m.id, ok: true }); return;
    }
    if (m.type === 'prefetch') { await yf(m.voice); self.postMessage({ id: m.id, ok: true }); return; }
    if (m.type === 'synth') {
      const a = await tts.generate(m.text, { voice: m.voice, speed: m.speed || 1 });
      const pcm = a.audio; self.postMessage({ id: m.id, ok: true, pcm, rate: a.sampling_rate }, [pcm.buffer]);
    }
  } catch (err) { self.postMessage({ id: m.id, ok: false, error: String(err && err.message || err) }); }
};`;
// Kokoro runs single-threaded in a WebView (no SharedArrayBuffer), slower than real time on most
// devices, so a small pool of workers makes the next sentences in parallel while one plays.
// Each worker holds its own copy of the model (a few hundred MB once running), so phones with little
// memory get one: two could make the system stop a worker in the middle of a sentence.
const mem = (navigator as any).deviceMemory as number | undefined;
const POOL = Math.max(1, Math.min(3, /Android|iPhone|iPad/i.test(navigator.userAgent) ? (mem && mem <= 4 ? 1 : 2) : Math.floor((navigator.hardwareConcurrency || 4) / 3)));
interface KW { w: Worker; busy: number; ready: Promise<StudioVoice[]>; ids: Set<number> }
let pool: KW[] = [];
let kseq = 0;
const kwait = new Map<number, { res: (m: any) => void; prog?: (p: number) => void }>();
function kcall(k: KW, msg: any, prog?: (p: number) => void): Promise<any> {
  k.busy++;
  return new Promise<any>((res, rej) => {
    const id = ++kseq;
    // A sentence should never take minutes: if it does, the worker is stuck (or was stopped by the
    // system for memory). Start a fresh one, and let the caller try again, instead of waiting forever.
    const limit = msg.type === "synth" ? 45_000 + String(msg.text || "").length * 400 : msg.type === "init" ? 600_000 : 60_000;
    const t = setTimeout(() => { kdead(k, "The studio voice stopped responding"); }, limit);
    k.ids.add(id);
    kwait.set(id, { res: (m) => { clearTimeout(t); k.ids.delete(id); m.ok ? res(m) : rej(new Error(m.error)); }, prog });
    k.w.postMessage({ ...msg, id });
  }).finally(() => k.busy--);
}
// A worker that crashed or hung: fail what it was doing, take it out of the pool and end it.
function kdead(k: KW, why: string): void {
  pool = pool.filter((x) => x !== k);
  for (const id of k.ids) { const w = kwait.get(id); kwait.delete(id); w?.res({ ok: false, error: why }); }
  k.ids.clear();
  try { k.w?.terminate(); } catch { /* gone */ }
}
export async function studioReady(): Promise<boolean> {
  return (await get<string>("studio:ok")) === "1";
}
/** Download the Studio engine and model (once). */
export async function installStudio(onProgress?: (pct: number) => void): Promise<StudioVoice[]> {
  if (!(await get("studio:js"))) {
    const js = await download(KOKORO.url, (n) => onProgress?.(Math.min(3, (n / 2_135_146) * 3)));
    if ((await sha256(js)) !== KOKORO.sha) throw new Error("The studio engine download didn't match its checksum, so it wasn't used. Try again.");
    await put("studio:js", js);
  }
  if (!(await get("studio:wasm"))) {
    const w = await download(KWASM.url, (n) => onProgress?.(3 + Math.min(17, (n / 21_596_019) * 17)));
    if ((await sha256(w)) !== KWASM.sha) throw new Error("The studio engine download didn't match its checksum, so it wasn't used. Try again.");
    await put("studio:wasm", w);
  }
  const voices = await startOne((p) => onProgress?.(20 + p * 0.79));
  await put("studio:ok", "1");
  onProgress?.(100);
  return voices;
}
let srcP: Promise<{ src: string; wasm: string }> | undefined;
function workerSource() {
  srcP ??= (async () => {
    const js = await get("studio:js"), wasm = await get("studio:wasm");
    if (!js || !wasm) throw new Error("engine-missing");
    // kokoro.web.js is an ES module: drop its export line so this worker's own code can use its names
    const code = (await js.text()).replace(/export\{[^}]*\};?\s*$/, "") + "\n" + KWORKER;
    return { src: URL.createObjectURL(new Blob([code], { type: "text/javascript" })), wasm: URL.createObjectURL(new Blob([wasm], { type: "application/wasm" })) };
  })().catch((e) => { srcP = undefined; throw e; });
  return srcP;
}
function startOne(onProgress?: (pct: number) => void): Promise<StudioVoice[]> {
  const k = { w: undefined as unknown as Worker, busy: 0, ready: undefined as unknown as Promise<StudioVoice[]>, ids: new Set<number>() };
  k.ready = (async () => {
    const { src, wasm } = await workerSource();
    k.w = new Worker(src, { type: "module" });
    k.w.onmessage = (e) => { const w = kwait.get(e.data.id); if (!w) return; if (e.data.progress != null) return w.prog?.(e.data.progress); kwait.delete(e.data.id); w.res(e.data); };
    k.w.onerror = () => kdead(k as KW, "The studio voice stopped (the device may be low on memory)");
    const r = await kcall(k, { type: "init", wasm }, onProgress);
    for (const [name, mix] of blends) await kcall(k, { type: "blend", name, mix });
    return r.voices as StudioVoice[];
  })();
  k.ready.catch(() => { pool = pool.filter((x) => x !== k); k.w?.terminate(); });
  pool.push(k as KW);
  return k.ready;
}
async function studioPool(): Promise<KW[]> {
  if (!pool.length) startOne();
  await pool[0].ready.catch(() => undefined);
  if (!pool.length) startOne();
  await pool[0].ready;
  while (pool.length < POOL) startOne(); // the rest warm up in the background
  return pool;
}
export async function studioVoices(): Promise<StudioVoice[]> {
  return (await studioPool())[0].ready;
}
export async function removeStudio(): Promise<void> {
  pool.forEach((k) => k.w?.terminate()); pool = []; srcP = undefined; blends.clear(); blendDone.clear();
  await put("studio:js", undefined); await put("studio:wasm", undefined); await put("studio:ok", undefined);
  try { await caches.delete("transformers-cache"); await caches.delete("kokoro-voices"); } catch { /* no cache storage */ }
}
const blends = new Map<string, [string, number][]>();
const blendDone = new Map<string, Promise<void>>();
/** The least busy worker that has finished starting. */
async function freeWorker(): Promise<KW> {
  const p = await studioPool();
  const ready = await Promise.all(p.map((k) => Promise.race([k.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 0))])));
  const ok = p.filter((_, i) => ready[i]);
  const k = ok.sort((a, b) => a.busy - b.busy)[0] || p[0];
  k.busy++; // reserved now, so requests made at the same moment spread over the workers
  return k;
}
/** A Studio voice, or a blend of up to three ("mix" of [voice, weight]); returns the name to speak with. */
async function studioVoice(voice: string, mix?: [string, number][]): Promise<string> {
  if (!mix || mix.length < 2) return mix && mix.length === 1 ? mix[0][0] : voice;
  const name = "mix_" + mix.map(([k, w]) => k + w).join("_");
  if (!blendDone.has(name)) {
    blends.set(name, mix);
    // every worker learns the blend before anything is spoken with it (sentences are made in parallel)
    blendDone.set(name, studioPool().then((p) => Promise.all(p.map((k) => k.ready.then(() => kcall(k, { type: "blend", name, mix }), () => {})))).then(() => undefined));
  }
  await blendDone.get(name);
  return name;
}
export async function studioSynth(voice: string, text: string, o: SpeakOpts & { mix?: [string, number][] } = {}): Promise<{ pcm: Float32Array; rate: number }> {
  const v = await studioVoice(voice, o.mix);
  const k = await freeWorker();
  let r;
  try { r = await kcall(k, { type: "synth", voice: v, text, speed: (o.speed || 1) / (o.pitch || 1) }).finally(() => k.busy--); }
  catch (e) {
    // the worker died or hung: once more on a fresh one (it learns any blend first)
    if (!/stopped/.test(String((e as Error).message))) throw e;
    const k2 = await freeWorker();
    r = await kcall(k2, { type: "synth", voice: await studioVoice(voice, o.mix), text, speed: (o.speed || 1) / (o.pitch || 1) }).finally(() => k2.busy--);
  }
  return { pcm: r.pcm, rate: r.rate };
}
