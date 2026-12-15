// Loads the shared Rust core (WebAssembly), keeps the library file saved, and opens books.
import init, { FluidCore, BookFile, fileHash, sniff } from "../wasm/pkg/fluidlibrary_wasm.js";
import { storage } from "./platform";

let core: FluidCore | undefined;
let saving = Promise.resolve();
let saveTimer: ReturnType<typeof setTimeout> | undefined;
const listeners: (() => void)[] = [];

function nodeId(): number {
  // A random per-device id (53 bits, safe as a JS number).
  let id = Number(localStorage.getItem("fl.node"));
  if (!id) {
    const b = crypto.getRandomValues(new Uint32Array(2));
    id = (b[0] & 0x1fffff) * 2 ** 32 + b[1];
    localStorage.setItem("fl.node", String(id));
  }
  return id;
}

export async function boot(): Promise<void> {
  await init();
  let key = await storage.load("device.key");
  if (!key || key.length !== 32) {
    key = crypto.getRandomValues(new Uint8Array(32));
    await storage.save("device.key", key);
  }
  const data = await storage.load("library.fll");
  core = new FluidCore(data, key, nodeId());
  addEventListener("pagehide", () => void flush());
  document.addEventListener("visibilitychange", () => document.hidden && void flush());
}

/** Save now (also runs a moment after every change). */
export function flush(): Promise<void> {
  clearTimeout(saveTimer);
  const c = core!;
  saving = saving.then(async () => {
    const d = c.takeData();
    if (d) await storage.save("library.fll", d);
  });
  return saving;
}

const READS = new Set(["version", "list", "get", "settings", "stats", "export_notes", "conflicts", "sync_info", "sync_code", "find_file", "sync_outgoing"]);

/** Run a core command. Throws with the core's message on failure. */
export function call<T = any>(cmd: string, args: Record<string, unknown> = {}): T {
  const r = JSON.parse(core!.call(cmd, JSON.stringify({ now: Date.now(), ...args })));
  if (r && typeof r === "object" && !Array.isArray(r) && typeof r.error === "string") throw new Error(r.error);
  if (!READS.has(cmd)) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void flush(), 400);
    // Sync's own bookkeeping isn't a change worth syncing again.
    if (!cmd.startsWith("sync_")) listeners.forEach((f) => f());
  }
  return r as T;
}

/** Called after every change (sync uses it to push soon). */
export function onWrite(f: () => void): void {
  listeners.push(f);
}

// ---------- book files ----------

export { fileHash, sniff };

const open = new Map<string, BookFile>();
/** Open a stored book (EPUB, CBZ, FB2, TXT, DOCX, DOC). Keeps the last few open. */
export async function bookFile(hash: string, name = "book"): Promise<BookFile> {
  const hit = open.get(hash);
  if (hit) {
    open.delete(hash);
    open.set(hash, hit);
    return hit;
  }
  const bytes = await storage.loadBook(hash);
  if (!bytes) throw new Error("This book's file isn't on this device yet. Import it again, or sync files from another device.");
  const b = new BookFile(name, bytes);
  open.set(hash, b);
  while (open.size > 3) {
    const [k, v] = open.entries().next().value!;
    v.free();
    open.delete(k);
  }
  return b;
}

export function parseBook(name: string, bytes: Uint8Array): { file: BookFile; info: any } {
  const file = new BookFile(name, bytes);
  return { file, info: JSON.parse(file.info()) };
}
