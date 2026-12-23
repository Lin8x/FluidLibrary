// Platform layer: the only place that knows whether we run in a browser (PWA, the server's
// web app) or inside the Tauri shell (Windows, Linux, Android). Everything else is shared.

export type Kind = "web" | "desktop" | "android";

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

export const isTauri = typeof window !== "undefined" && !!window.__TAURI_INTERNALS__;
export const isAndroid = /Android/i.test(navigator.userAgent);
export const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const kind: Kind = isTauri ? (isAndroid ? "android" : "desktop") : "web";

export async function invoke<T>(cmd: string, args?: any, options?: any): Promise<T> {
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(cmd, args, options);
}

// ---------- storage ----------
// Browser: IndexedDB ("kv" for the library file and device key, "books" for book files).
// Tauri: files in the app's private data folder (library.fll, device.key, books/<hash>).

const DB = "fluidlibrary";
let dbp: Promise<IDBDatabase> | undefined;
function idb(): Promise<IDBDatabase> {
  dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("kv");
      r.result.createObjectStore("books");
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function idbGet<T>(store: string, k: string): Promise<T | undefined> {
  const db = await idb();
  return new Promise((res, rej) => {
    const r = db.transaction(store).objectStore(store).get(k);
    r.onsuccess = () => res(r.result as T);
    r.onerror = () => rej(r.error);
  });
}
async function idbPut(store: string, k: string, v: unknown): Promise<void> {
  const db = await idb();
  return new Promise((res, rej) => {
    const tx = db.transaction(store, "readwrite");
    if (v === undefined) tx.objectStore(store).delete(k);
    else tx.objectStore(store).put(v, k);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

const okName = (n: string) => /^(library\.fll|device\.key|books\/[0-9a-f]{64})$/.test(n);

// Android's IPC can't carry raw bytes, so files go over as base64 there.
const b64 = {
  enc(b: Uint8Array): string {
    let s = "";
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return btoa(s);
  },
  dec: (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)),
  decInto(s: string, out: Uint8Array, at: number): void {
    const bin = atob(s);
    for (let i = 0; i < bin.length; i++) out[at + i] = bin.charCodeAt(i);
  },
};

// Books can be hundreds of MB: move them in pieces so there's never more than one extra piece
// in memory (one big IPC message, or a 260 MB base64 string on Android, crashes the webview).
const PIECE = isAndroid ? 3 * 1024 * 1024 : 16 * 1024 * 1024; // a multiple of 3, so base64 pieces join cleanly
async function tauriSaveBig(name: string, data: Uint8Array): Promise<void> {
  await invoke("file_begin", { name });
  for (let i = 0; i < data.length; i += PIECE) {
    const part = data.subarray(i, Math.min(i + PIECE, data.length));
    if (isAndroid) await invoke("file_append_b64", { name, data: b64.enc(part) });
    else await invoke("file_append", part.slice(), { headers: { "x-name": name } });
  }
  await invoke("file_commit", { name });
}
async function tauriLoadBig(name: string): Promise<Uint8Array | undefined> {
  const size = await invoke<number>("file_size", { name });
  if (!size) return undefined;
  const out = new Uint8Array(size);
  for (let off = 0; off < size; off += PIECE) {
    const len = Math.min(PIECE, size - off);
    if (isAndroid) b64.decInto(await invoke<string>("file_read_b64", { name, offset: off, len }), out, off);
    else {
      const b = await invoke<ArrayBuffer | number[]>("file_read", { name, offset: off, len });
      out.set(b instanceof ArrayBuffer ? new Uint8Array(b) : Uint8Array.from(b as number[]), off);
    }
  }
  return out;
}

async function tauriLoad(name: string): Promise<Uint8Array | undefined> {
  if (!okName(name)) throw new Error("not allowed");
  if (name.startsWith("books/")) return tauriLoadBig(name);
  if (isAndroid) {
    const s = await invoke<string>("load_file_b64", { name });
    return s ? b64.dec(s) : undefined;
  }
  const b = await invoke<ArrayBuffer | number[] | null>("load_file", { name });
  if (!b || (b as any).byteLength === 0) return undefined;
  return b instanceof ArrayBuffer ? new Uint8Array(b) : new Uint8Array(b as number[]);
}
async function tauriSave(name: string, data: Uint8Array | undefined): Promise<void> {
  if (!okName(name)) throw new Error("not allowed");
  if (!data) return invoke("delete_file", { name });
  if (name.startsWith("books/") || data.length > PIECE) return tauriSaveBig(name, data);
  if (isAndroid) return invoke("save_file_b64", { name, data: b64.enc(data) });
  return invoke("save_file", data, { headers: { "x-name": name } });
}

export const storage = {
  async load(name: "library.fll" | "device.key"): Promise<Uint8Array | undefined> {
    if (isTauri) return tauriLoad(name);
    return idbGet<Uint8Array>("kv", name);
  },
  async save(name: "library.fll" | "device.key", b: Uint8Array | undefined): Promise<void> {
    if (isTauri) return tauriSave(name, b);
    navigator.storage?.persist?.();
    return idbPut("kv", name, b);
  },
  async loadBook(hash: string): Promise<Uint8Array | undefined> {
    if (isTauri) return tauriLoad("books/" + hash);
    const v = await idbGet<Uint8Array | Blob>("books", hash);
    if (v instanceof Blob) return new Uint8Array(await v.arrayBuffer());
    return v;
  },
  async saveBook(hash: string, b: Uint8Array | undefined): Promise<void> {
    if (isTauri) return tauriSave("books/" + hash, b);
    return idbPut("books", hash, b ? new Blob([b as BlobPart]) : undefined);
  },
  async estimate(): Promise<{ usage: number; quota: number } | undefined> {
    if (isTauri) return undefined;
    const e = await navigator.storage?.estimate?.();
    return e ? { usage: e.usage ?? 0, quota: e.quota ?? 0 } : undefined;
  },
};

// ---------- network ----------
// Open Library and Google Books allow browsers (CORS). Native apps go straight out too.

export async function getJSON(url: string): Promise<any> {
  if (!/^https:\/\//.test(url)) throw new Error("Only https:// is allowed");
  if (isTauri) {
    const r = await invoke<{ status: number; body: string }>("http_request", { req: { url } });
    if (r.status >= 400) throw new Error(`HTTP ${r.status}`);
    return JSON.parse(r.body);
  }
  const r = await fetch(url, { signal: AbortSignal.timeout(20_000), referrerPolicy: "no-referrer" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.json();
}

export async function openExternal(url: string): Promise<void> {
  if (!/^https:\/\//.test(url)) throw new Error("Only https:// links can be opened");
  if (isTauri) {
    const { openUrl } = await import("@tauri-apps/plugin-opener");
    return openUrl(url);
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

// ---------- files ----------

export function download(name: string, data: BlobPart, type = "application/octet-stream"): void {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export interface OutFile { name: string; data: string | Uint8Array; type?: string }
const bytesOf = (d: string | Uint8Array) => (typeof d === "string" ? new TextEncoder().encode(d) : d);
/**
 * Save files where the reader picks: the system's save dialog for one file, a folder for several.
 * Resolves with how many were saved (0 if they cancelled). The web app uses the File System
 * Access API where the browser has it, and downloads otherwise.
 */
export async function saveFiles(files: OutFile[]): Promise<number> {
  const enc = () => files.map((f) => ({ name: f.name, mime: f.type || "application/octet-stream", data: b64.enc(bytesOf(f.data)) }));
  if (isAndroid) return ((await invoke<{ saved: number }>("plugin:flnative|export_files", { files: enc() })) || { saved: 0 }).saved;
  if (isTauri) return invoke<number>("export_files", { files: enc() });
  const w = window as any;
  try {
    if (files.length === 1 && w.showSaveFilePicker) {
      const ext = files[0].name.split(".").pop() || "";
      const h = await w.showSaveFilePicker({ suggestedName: files[0].name, types: ext ? [{ description: ext.toUpperCase() + " file", accept: { [files[0].type || "application/octet-stream"]: ["." + ext] } }] : undefined });
      const st = await h.createWritable(); await st.write(bytesOf(files[0].data) as BlobPart); await st.close(); return 1;
    }
    if (files.length > 1 && w.showDirectoryPicker) {
      const dir = await w.showDirectoryPicker({ mode: "readwrite" });
      for (const f of files) { const h = await dir.getFileHandle(f.name, { create: true }); const st = await h.createWritable(); await st.write(bytesOf(f.data) as BlobPart); await st.close(); }
      return files.length;
    }
  } catch (e: any) {
    if (e && e.name === "AbortError") return 0;
    throw e;
  }
  files.forEach((f) => download(f.name, bytesOf(f.data) as BlobPart, f.type));
  return files.length;
}
/** Whether files can be handed to another app here (Android's share sheet, or the browser's). */
export function canShareFiles(): boolean {
  if (isAndroid) return true;
  if (isTauri) return false;
  try { return !!(navigator.canShare && navigator.canShare({ files: [new File(["{}"], "a.json", { type: "application/json" })] })); } catch { return false; }
}
export async function shareFiles(files: OutFile[]): Promise<void> {
  if (isAndroid) return invoke("plugin:flnative|share_files", { files: files.map((f) => ({ name: f.name, mime: f.type || "application/octet-stream", data: b64.enc(bytesOf(f.data)) })) });
  await navigator.share({ files: files.map((f) => new File([bytesOf(f.data) as BlobPart], f.name, { type: f.type || "application/octet-stream" })) });
}

export function pickFiles(accept: string, multiple = true): Promise<File[]> {
  return new Promise((res) => {
    const i = Object.assign(document.createElement("input"), { type: "file", accept, multiple });
    const done = () => { res([...(i.files ?? [])]); i.remove(); };
    i.onchange = i.oncancel = done;
    // It has to be on the page: on Linux the webview never reports the choice of a detached input.
    i.style.display = "none";
    document.body.append(i);
    i.click();
  });
}
