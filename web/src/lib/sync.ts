// Sync with your own FluidLibrary server. The core seals every batch with the library's
// sync key before it leaves the device, so the server only ever stores scrambled data.
import { call, onWrite } from "./core";
import { kind } from "./platform";

export interface SyncState {
  on: boolean;
  server: string;
  last: number;
  pending: number;
  error: string;
  busy: boolean;
}
export const state: SyncState = { on: false, server: "", last: 0, pending: 0, error: "", busy: false };
let listeners: ((changed: boolean) => void)[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

function refreshState(): void {
  const i = call("sync_info");
  Object.assign(state, { on: i.on && i.registered, server: i.server, last: i.last_ok, pending: i.pending });
}

const base = () => state.server.replace(/\/+$/, "");
async function api(path: string, init: RequestInit = {}): Promise<any> {
  const token = call("sync_info").token;
  const r = await fetch(base() + path, { ...init, headers: { "content-type": "application/json", authorization: `Bearer ${token}`, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(30_000) });
  if (r.status === 401) throw new Error("This device was removed from the server. Link it again in Settings › Sync.");
  if (!r.ok) throw new Error(`The server answered ${r.status}${r.statusText ? " " + r.statusText : ""}`);
  return r.status === 204 ? null : r.json();
}

function deviceName(): string {
  const ua = navigator.userAgent;
  const os = /Android/i.test(ua) ? "Android" : /Windows/i.test(ua) ? "Windows" : /Linux/i.test(ua) ? "Linux" : /Mac/i.test(ua) ? "Mac" : "Device";
  return `${os} · ${kind === "web" ? "web app" : kind === "android" ? "app" : "desktop app"}`;
}

async function register(server: string, invite: string): Promise<void> {
  const r = await fetch(server.replace(/\/+$/, "") + "/v1/devices", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: deviceName(), invite }), signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(r.status === 403 ? (await r.text()) || "The server needs an invite code" : `Couldn't reach the server (${r.status})`);
  const j = await r.json();
  call("sync_registered", { device: j.id, token: j.token });
}

function normServer(s: string): string {
  let u = s.trim();
  if (!/^https?:\/\//i.test(u)) u = "https://" + u;
  const url = new URL(u);
  if (url.protocol !== "https:" && !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname) && !url.hostname.endsWith(".local")) throw new Error("Use https:// for a server that isn't on your own network");
  return url.origin + url.pathname.replace(/\/+$/, "");
}

/** First device: create the library's sync key and register. Returns the link code for other devices. */
export async function setup(server: string, invite = ""): Promise<string> {
  const s = normServer(server);
  const h = await fetch(s + "/healthz", { signal: AbortSignal.timeout(15_000) }).catch(() => null);
  if (!h || !h.ok) throw new Error("No FluidLibrary server answered at that address");
  const code = call("sync_create", { server: s }).code;
  try {
    await register(s, invite);
  } catch (e) {
    call("sync_leave");
    throw e;
  }
  refreshState();
  await syncNow();
  return code;
}

/** Another device: join with the link code from the first one. */
export async function join(code: string, invite = ""): Promise<void> {
  const { server } = call("sync_join", { code: code.trim() });
  try {
    await register(server, invite);
  } catch (e) {
    call("sync_leave");
    throw e;
  }
  refreshState();
  await syncNow();
}

export function linkCode(): string {
  return call("sync_code").code;
}

export function leave(): void {
  call("sync_leave");
  refreshState();
  listeners.forEach((f) => f(false));
}

export async function devices(): Promise<{ id: string; name: string; created: number; last_seen: number; current: boolean }[]> {
  return api("/v1/devices");
}
export async function removeDevice(id: string): Promise<void> {
  await api("/v1/devices/" + encodeURIComponent(id), { method: "DELETE" });
}

/** Push local changes, then pull everyone else's. Returns whether anything came in. */
export async function syncNow(): Promise<boolean> {
  refreshState();
  if (!state.on || state.busy) return false;
  if (!navigator.onLine) {
    state.error = "";
    return false;
  }
  state.busy = true;
  let changed = false;
  try {
    for (let i = 0; i < 50; i++) {
      const out = call("sync_outgoing");
      if (!out) break;
      await api("/v1/sync/push", { method: "POST", body: JSON.stringify({ batches: [{ id: out.id, data: out.data }] }) });
      call("sync_ack", { ids: out.ids });
    }
    for (let i = 0; i < 50; i++) {
      const cursor = call("sync_info").cursor;
      const r = await api(`/v1/sync/pull?after=${cursor}`);
      if (r.batches.length) {
        const res = call("sync_incoming", { batches: r.batches, cursor: r.cursor });
        if (res.applied) changed = true;
      } else if (r.cursor !== cursor) call("sync_incoming", { batches: [], cursor: r.cursor });
      if (!r.more) break;
    }
    state.error = "";
  } catch (e: any) {
    state.error = String(e?.message ?? e);
  } finally {
    state.busy = false;
    refreshState();
  }
  listeners.forEach((f) => f(changed));
  return changed;
}

/** Sync a few seconds after each change, every few minutes while open, and when back online. */
export function start(onChange: (changed: boolean) => void): void {
  listeners = [onChange];
  refreshState();
  const soon = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow().finally(() => soon(5 * 60_000)), ms);
  };
  onWrite(() => state.on && soon(4000));
  addEventListener("online", () => soon(500));
  document.addEventListener("visibilitychange", () => !document.hidden && state.on && soon(800));
  if (state.on) soon(1500);
}
