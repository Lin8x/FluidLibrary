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
};

async function tauriLoad(name: string): Promise<Uint8Array | undefined> {
  if (!okName(name)) throw new Error("not allowed");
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

export function pickFiles(accept: string, multiple = true): Promise<File[]> {
  return new Promise((res) => {
    const i = Object.assign(document.createElement("input"), { type: "file", accept, multiple });
    i.onchange = () => res([...(i.files ?? [])]);
    i.click();
  });
}
