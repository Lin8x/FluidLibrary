// Translating books. Three ways, picked in Settings › Translation:
//  - "device" (the default): Mozilla's Firefox Translations models, run on this device by the
//    Bergamot translator (WebAssembly, in a Web Worker). Nothing leaves the device. Each language
//    pair is a pack of three files (about 20-30 MB) from Mozilla's model registry, downloaded once
//    and kept for offline use. Pairs that don't involve English go through English.
//  - "server": a LibreTranslate server of the reader's own. Only the text being translated is sent.
//  - "deepl": DeepL's API with the reader's key.
// The engine (bergamot-translator 0.4.9, MPL-2.0) is three files fetched from jsDelivr at a pinned
// version and checked against pinned SHA-256 hashes before it runs; it isn't part of FluidLibrary.
// Mozilla's model bucket doesn't allow browsers to fetch it directly, so the apps download through
// their native side, and the web app through the FluidLibrary server it came from (/v1/translate/).

import { isTauri, invoke } from "./platform";

const CDN = "https://cdn.jsdelivr.net/npm/@browsermt/bergamot-translator@0.4.9/worker/";
const ENGINE = {
  wrapper: { url: CDN + "translator-worker.js", sha: "90257af9ee0758983501bdce77ca7ec168cd7360d4689298c20a81b0251d6b62" },
  glue: { url: CDN + "bergamot-translator-worker.js", sha: "748b2418418a2ffc6e70721aeb10098d8e6fb589ea156b91f4ae8bc3490d8f7a" },
  wasm: { url: CDN + "bergamot-translator-worker.wasm", sha: "95a2b58dd6773bf1b3f345d71f9149928b9f75f4ec9c9064c0b3e42c298671b2" },
} as const;
type EngineKey = keyof typeof ENGINE;
export const ENGINE_BYTES = 5_272_000;
const BUCKET = "https://storage.googleapis.com/moz-fx-translations-data--303e-prod-translations-data/";
/** Lets tests point the downloads somewhere else. */
export const urls = { bucket: BUCKET, engine: "" };

// ---------- storage (IndexedDB) ----------
let dbp: Promise<IDBDatabase> | undefined;
function db(): Promise<IDBDatabase> {
  dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open("fluidlibrary-translate", 1);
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
async function keys(prefix: string): Promise<string[]> {
  const d = await db();
  return new Promise((res, rej) => {
    const r = d.transaction("files").objectStore("files").getAllKeys(IDBKeyRange.bound(prefix, prefix + "\uffff"));
    r.onsuccess = () => res(r.result as string[]);
    r.onerror = () => rej(r.error);
  });
}
async function sha256(b: ArrayBuffer | Blob): Promise<string> {
  const buf = b instanceof Blob ? await b.arrayBuffer() : b;
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
  return Array.from(d, (x) => x.toString(16).padStart(2, "0")).join("");
}

// ---------- downloads ----------
const STEP = 4 * 1024 * 1024;
async function fetchNative(url: string, onBytes?: (n: number) => void): Promise<Blob> {
  // The apps download in pieces through their native side (no CORS there), so the progress bar moves.
  const parts: Uint8Array[] = [];
  let at = 0, total = Infinity;
  while (at < total) {
    const r = await invoke<{ status: number; total: number; data: string }>("http_get_range", { url, start: at, len: STEP });
    if (r.status >= 400) throw new Error(`Download failed (${r.status})`);
    const bin = atob(r.data), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    parts.push(u); at += u.length; onBytes?.(u.length);
    total = r.total > 0 ? r.total : at;
    if (!u.length) break;
  }
  return new Blob(parts as BlobPart[]);
}
async function fetchWeb(url: string, onBytes?: (n: number) => void): Promise<Blob> {
  const r = await fetch(url, { referrerPolicy: "no-referrer", credentials: "omit" });
  if (!r.ok || !r.body) throw new Error(`Download failed (${r.status})`);
  const reader = r.body.getReader(), parts: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); onBytes?.(value.length);
  }
  return new Blob(parts as BlobPart[]);
}
/** A file from Mozilla's model bucket (path relative to it). */
async function fromBucket(path: string, onBytes?: (n: number) => void): Promise<Blob> {
  if (isTauri) return fetchNative(urls.bucket + path, onBytes);
  try { return await fetchWeb(urls.bucket + path, onBytes); } catch (direct) {
    // Browsers: Mozilla's bucket has no CORS, so go through the FluidLibrary server this app came from.
    try { return await fetchWeb(new URL("v1/translate/" + path, location.href).href, onBytes); }
    catch { throw new Error("This browser can't download language packs here. Use the FluidLibrary app, open the web app from your FluidLibrary server, or pick My server in Settings › Translation."); }
  }
}
async function gunzip(b: Blob): Promise<ArrayBuffer> {
  return new Response(b.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

// ---------- the list of language pairs ----------
export interface PairInfo { pair: string; from: string; to: string; size: number; files: Record<string, string>; hash?: string }
let regP: Promise<Map<string, PairInfo>> | undefined;
function pickEntry(list: any[]): any {
  const want = /Android/i.test(navigator.userAgent) ? "Release Android" : "Release Desktop";
  return list.find((e) => e.releaseStatus === want) || list.find((e) => e.releaseStatus === "Release") || list.find((e) => String(e.releaseStatus || "").startsWith("Release"));
}
export function registry(): Promise<Map<string, PairInfo>> {
  regP ??= (async () => {
    let raw = await get<string>("registry");
    try {
      const fresh = await (await fromBucket("db/models.json")).text();
      JSON.parse(fresh);
      raw = fresh;
      await put("registry", fresh);
    } catch (e) {
      if (!raw) { regP = undefined; throw e; }
    }
    const j = JSON.parse(raw!), out = new Map<string, PairInfo>();
    for (const [pair, list] of Object.entries<any[]>(j.models || {})) {
      const e = pickEntry(list); if (!e) continue;
      const f = e.files, files: Record<string, string> = { model: f.model.path, shortlist: f.lexicalShortlist.path };
      if (f.vocab) files.vocab = f.vocab.path; else { files.srcvocab = f.srcVocab.path; files.trgvocab = f.trgVocab.path; }
      out.set(pair, { pair, from: e.sourceLanguage, to: e.targetLanguage, size: Math.round((f.model.uncompressedSize || 30e6) * 0.75), files, hash: f.model.uncompressedHash });
    }
    return out;
  })();
  return regP;
}
/** The packs that make up from → to: one direct pack, or two through English. */
export async function route(from: string, to: string): Promise<string[]> {
  const r = await registry();
  if (r.has(from + "-" + to)) return [from + "-" + to];
  if (r.has(from + "-en") && r.has("en-" + to)) return [from + "-en", "en-" + to];
  throw new Error("There's no translation from " + from + " into " + to + " yet.");
}
export async function languages(): Promise<string[]> {
  const r = await registry();
  return [...new Set([...r.values()].flatMap((p) => [p.from, p.to]))];
}

// ---------- installed packs ----------
export interface Pack { pair: string; size: number; at: number }
export async function packs(): Promise<Pack[]> {
  const ks = await keys("pack:");
  return (await Promise.all(ks.map((k) => get<Pack>(k)))).filter(Boolean) as Pack[];
}
export async function hasPack(pair: string): Promise<boolean> { return !!(await get("pack:" + pair)); }
export async function installPack(pair: string, onProgress?: (pct: number) => void): Promise<void> {
  if (await hasPack(pair)) return;
  const info = (await registry()).get(pair);
  if (!info) throw new Error("No language pack for " + pair);
  let got = 0; const total = info.size || 25e6;
  for (const [part, path] of Object.entries(info.files)) {
    const gz = await fromBucket(path, (n) => onProgress?.(Math.min(99, ((got += n) / total) * 100)));
    const raw = await gunzip(gz);
    if (part === "model" && info.hash && (await sha256(raw)) !== info.hash) throw new Error("The language pack didn't match its checksum, so it wasn't used. Try again.");
    await put(`file:${pair}:${part}`, new Blob([raw]));
  }
  await put("pack:" + pair, { pair, size: got, at: Date.now() } satisfies Pack);
  onProgress?.(100);
}
export async function removePack(pair: string): Promise<void> {
  for (const k of await keys(`file:${pair}:`)) await put(k, undefined);
  await put("pack:" + pair, undefined);
  if (loaded.has(pair)) { loaded.delete(pair); try { await call("freeTranslationModel", pairArg(pair)); } catch {} }
}

// ---------- the engine ----------
export async function engineReady(): Promise<boolean> { return (await get<string>("engine:ok")) === "1"; }
export async function installEngine(onProgress?: (pct: number) => void): Promise<void> {
  let got = 0;
  for (const k of Object.keys(ENGINE) as EngineKey[]) {
    if (await get("engine:" + k)) continue;
    const blob = await fetchWeb((urls.engine || CDN) + ENGINE[k].url.slice(CDN.length), (n) => onProgress?.(Math.min(99, ((got += n) / ENGINE_BYTES) * 100)));
    if ((await sha256(blob)) !== ENGINE[k].sha) throw new Error("The translation engine download didn't match its checksum, so it wasn't used. Try again.");
    await put("engine:" + k, blob);
  }
  await put("engine:ok", "1");
  onProgress?.(100);
}
export async function removeEngine(): Promise<void> {
  for (const k of Object.keys(ENGINE)) await put("engine:" + k, undefined);
  await put("engine:ok", undefined);
  worker?.terminate(); worker = undefined; workerReady = undefined; loaded.clear();
}

let worker: Worker | undefined;
let workerReady: Promise<void> | undefined;
let seq = 0;
const waiting = new Map<number, [(v: any) => void, (e: Error) => void]>();
const loaded = new Set<string>();
function call(name: string, ...args: any[]): Promise<any> {
  return new Promise((res, rej) => {
    const id = ++seq;
    waiting.set(id, [res, rej]);
    worker!.postMessage({ id, name, args });
  });
}
async function startWorker(): Promise<void> {
  if (!(await engineReady())) throw new Error("engine-missing");
  const [wrapper, glue, wasm] = await Promise.all((["wrapper", "glue", "wasm"] as EngineKey[]).map((k) => get("engine:" + k)));
  if (!wrapper || !glue || !wasm) throw new Error("engine-missing");
  const wasmUrl = URL.createObjectURL(new Blob([wasm], { type: "application/wasm" }));
  // The wrapper finds its two files next to itself; a worker made from a blob has no "next to".
  // The wasm is pointed at a blob. The glue script goes into the worker itself, as a function run
  // where the wrapper would have loaded it: the app's security policy doesn't let a worker load
  // more scripts from blobs. `Module` is passed in, so the glue's `var Module` keeps that object.
  const src = (await wrapper.text())
    .replace("new URL('./bergamot-translator-worker.wasm', self.location)", JSON.stringify(wasmUrl))
    .replace("self.importScripts('bergamot-translator-worker.js')", "__flGlue(self.Module)")
    + "\nfunction __flGlue(Module) {\n" + (await glue.text()) + "\n}\n";
  worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
  worker.onmessage = (e) => {
    const w = waiting.get(e.data.id); if (!w) return;
    waiting.delete(e.data.id);
    if (e.data.error) w[1](new Error(e.data.error.message)); else w[0](e.data.result);
  };
  worker.onerror = (e) => { waiting.forEach(([, rej]) => rej(new Error(e.message || "The translation engine stopped"))); waiting.clear(); worker?.terminate(); worker = undefined; workerReady = undefined; loaded.clear(); };
  await call("initialize", { cacheSize: 0, useNativeIntGemm: false });
}
const pairArg = (pair: string) => { const [from, to] = pair.split("-"); return { from, to }; };
async function usePack(pair: string): Promise<void> {
  if (loaded.has(pair)) return;
  const part = (p: string) => get(`file:${pair}:${p}`).then((b) => b && b.arrayBuffer());
  const [model, shortlist, vocab, srcvocab, trgvocab] = await Promise.all(["model", "shortlist", "vocab", "srcvocab", "trgvocab"].map(part));
  if (!model || !shortlist || !(vocab || (srcvocab && trgvocab))) throw new Error("pack-missing");
  const info = (await registry()).get(pair);
  const config: Record<string, string> = {};
  if (info && /intgemm8\.bin/.test(info.files.model)) config["gemm-precision"] = "int8shiftAll";
  await call("loadTranslationModel", pairArg(pair), { model, shortlist, vocabs: vocab ? [vocab] : [srcvocab, trgvocab], config });
  loaded.add(pair);
}

/** Translate pieces of HTML (inline markup is kept) from one language into another on this device. */
async function translateDevice(from: string, to: string, html: string[]): Promise<string[]> {
  const prs = await route(from, to);
  for (const p of prs) if (!(await hasPack(p))) throw new Error("pack-missing:" + p);
  workerReady ??= startWorker().catch((e) => { workerReady = undefined; throw e; });
  await workerReady;
  for (const p of prs) await usePack(p);
  const out: string[] = [];
  // Small batches keep the worker responsive to other requests (like a selected sentence).
  for (let i = 0; i < html.length; i += 16) {
    const texts = html.slice(i, i + 16).map((text) => ({ text, html: true }));
    const r = await call("translate", { models: prs.map(pairArg), texts });
    out.push(...r.map((x: any) => x.target.text));
  }
  return out;
}

// ---------- other engines ----------
async function post(url: string, body: unknown, headers: Record<string, string> = {}): Promise<any> {
  const h = { "content-type": "application/json", ...headers };
  if (isTauri) {
    const r = await invoke<{ status: number; body: string }>("http_request", { req: { url, method: "POST", headers: h, body: JSON.stringify(body) } });
    if (r.status >= 400) throw new Error(`The translation service said no (${r.status})`);
    return JSON.parse(r.body);
  }
  const r = await fetch(url, { method: "POST", headers: h, body: JSON.stringify(body), referrerPolicy: "no-referrer", credentials: "omit" });
  if (!r.ok) throw new Error(`The translation service said no (${r.status})`);
  return r.json();
}
async function translateServer(server: string, key: string, from: string, to: string, html: string[]): Promise<string[]> {
  const base = server.replace(/\/+$/, "");
  if (!/^https?:\/\//.test(base)) throw new Error("Set your translation server's address first.");
  const out: string[] = [];
  for (let i = 0; i < html.length; i += 25) {
    const q = html.slice(i, i + 25);
    const r = await post(base + "/translate", { q, source: from, target: to, format: "html", ...(key ? { api_key: key } : {}) });
    const t = r.translatedText;
    out.push(...(Array.isArray(t) ? t : [t]));
  }
  return out;
}
const DEEPL_TARGET: Record<string, string> = { en: "EN-US", pt: "PT-PT", zh: "ZH-HANS", zh_hant: "ZH-HANT" };
async function translateDeepL(key: string, from: string, to: string, html: string[]): Promise<string[]> {
  if (!key) throw new Error("Add your DeepL key first.");
  const url = key.endsWith(":fx") ? "https://api-free.deepl.com/v2/translate" : "https://api.deepl.com/v2/translate";
  const out: string[] = [];
  for (let i = 0; i < html.length; i += 40) {
    const r = await post(url, { text: html.slice(i, i + 40), source_lang: from.split("_")[0].toUpperCase(), target_lang: DEEPL_TARGET[to] || to.toUpperCase(), tag_handling: "html" }, { authorization: "DeepL-Auth-Key " + key });
    out.push(...r.translations.map((x: any) => x.text));
  }
  return out;
}

export interface Engine { kind: "device" | "server" | "deepl"; server?: string; key?: string }
export async function translate(e: Engine, from: string, to: string, html: string[]): Promise<string[]> {
  if (!html.length) return [];
  if (e.kind === "server") return translateServer(e.server || "", e.key || "", from, to, html);
  if (e.kind === "deepl") return translateDeepL(e.key || "", from, to, html);
  return translateDevice(from, to, html);
}

// ---------- translated chapters, kept so each is only translated once ----------
export async function cached(k: string): Promise<string[] | undefined> { return get<string[]>("cache:" + k); }
export async function keep(k: string, v: string[]): Promise<void> { return put("cache:" + k, v); }
export async function clearCache(prefix = ""): Promise<void> { for (const k of await keys("cache:" + prefix)) await put(k, undefined); }
