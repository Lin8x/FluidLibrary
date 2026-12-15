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
let current: { src: AudioBufferSourceNode; done: (ended: boolean) => void } | undefined;
/** Play audio from synth(); resolves true when it finished, false when stopped. */
export function play(a: { pcm: Float32Array; rate: number }, o: { pitch?: number; volume?: number; bass?: number; treble?: number; onTime?: (frac: number) => void } = {}): Promise<boolean> {
  stop();
  ctx ??= new AudioContext();
  void ctx.resume();
  const buf = ctx.createBuffer(1, a.pcm.length, a.rate);
  buf.copyToChannel(a.pcm as Float32Array<ArrayBuffer>, 0);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = o.pitch || 1;
  const gain = ctx.createGain();
  gain.gain.value = o.volume ?? 1;
  // warmth and clarity: a gentle low shelf and high shelf, in decibels
  const low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter();
  low.type = "lowshelf"; low.frequency.value = 220; low.gain.value = o.bass || 0;
  high.type = "highshelf"; high.frequency.value = 3200; high.gain.value = o.treble || 0;
  src.connect(low).connect(high).connect(gain).connect(ctx.destination);
  const dur = buf.duration / (o.pitch || 1), t0 = ctx.currentTime;
  return new Promise((res) => {
    let timer: ReturnType<typeof setInterval> | undefined;
    const done = (ended: boolean) => { clearInterval(timer); if (current?.src === src) current = undefined; res(ended); };
    current = { src, done };
    src.onended = () => done(true);
    if (o.onTime) timer = setInterval(() => o.onTime!(Math.min(1, (ctx!.currentTime - t0) / dur)), 80);
    src.start();
  });
}
export function stop(): void {
  const c = current;
  current = undefined;
  if (c) { c.src.onended = null; try { c.src.stop(); } catch { /* not started */ } c.done(false); }
}
