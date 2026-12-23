// Reading reminders. `plan` turns the reader's settings into the exact notifications for the next
// month (pure, tested in reminders.test.ts). The rest hands that plan to whatever can show it:
//  - Android: the system's alarm clock (flnative's Reminders.kt), so it works with the app closed.
//  - Windows and Linux: a small thread in the app (remind.rs), so only while the app is open.
//  - Web: a timer in the page, so only while the page is open.
// Nothing leaves the device.
import { invoke, isAndroid, isTauri } from "./platform";

export type Mode = "fixed" | "random" | "smart";
export type What = "auto" | "current" | "book" | "new";
export type Style = "gentle" | "coach" | "book";
export interface Item {
  id: string; on: boolean; mode: Mode; times: string[]; from: string; to: string; count: number;
  /** 0 is Sunday */
  days: number[];
  what: What; book: string | null; cat: string;
}
export interface Settings {
  on: boolean; skip: boolean; streak: boolean; style: Style; quietFrom: string; quietTo: string;
  /** Paused until this moment (ISO), or null */
  pause: string | null;
  items: Item[];
}
/** What the planner needs to know about a book (the UI's own shape). */
export interface Book { id: string; t: string; a: string; genre: string; series: [string, number] | null; status: string; prog: number; last?: unknown; finished?: unknown }
export interface Ctx {
  books: Book[];
  sessions: { start: number; minutes?: number }[];
  goal: { type: string; amount: number };
  todayMinutes: number;
  streak: number;
}
export interface Pick { book: string; title: string; body: string; go: string }
export interface Entry extends Pick {
  id: string;
  /** Milliseconds, and the same as local wall-clock time (Android recomputes it after a time-zone change) */
  at: number; local: string;
  /** A random time: the UI doesn't give it away */
  rnd: boolean;
  /** Other books to offer ("Another one") */
  alt: Pick[];
}

const DAYS_AHEAD = 30, MOST = 120, STREAK_AT = 20 * 60;
export const mins = (t: string): number => { const [h, m] = String(t || "0:0").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
export const hhmm = (m: number): string => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export function isQuiet(m: number, r: Pick2): boolean {
  const a = mins(r.quietFrom), b = mins(r.quietTo);
  return a === b ? false : a < b ? m >= a && m < b : m >= a || m < b;
}
type Pick2 = { quietFrom: string; quietTo: string };
const num = (x: unknown) => (x ? +(x as any) : 0) || 0;
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// A steady "random" number for a reminder on a day, so planning again doesn't move its time.
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}
/** The times (in minutes) a random reminder goes off on a day: one in each equal part of its window. */
export function randomTimes(i: Item, day: string, r: Pick2): number[] {
  const ok: number[] = [];
  for (let m = mins(i.from); m < mins(i.to); m++) if (!isQuiet(m, r)) ok.push(m);
  const n = Math.min(Math.max(1, i.count || 1), ok.length);
  return Array.from({ length: n }, (_, k) => {
    const a = Math.floor((k * ok.length) / n), b = Math.floor(((k + 1) * ok.length) / n);
    return ok[a + Math.floor(hash(`${i.id}|${day}|${k}`) * (b - a))];
  });
}

/** When this reader usually starts a book, in minutes, from the last 90 days. Null until there's enough to tell. */
export function usualTime(sessions: Ctx["sessions"], r: Pick2, now = Date.now()): number | null {
  const recent = sessions.filter((s) => s.start > now - 90 * 864e5 && s.start <= now);
  if (recent.length < 5) return null;
  const bins = new Array(48).fill(0);
  for (const s of recent) { const d = new Date(s.start); bins[d.getHours() * 2 + (d.getMinutes() >= 30 ? 1 : 0)]++; }
  let best = -1, top = 0;
  for (let i = 0; i < 48; i++) {
    if (isQuiet(i * 30, r)) continue;
    const v = bins[i] * 2 + bins[(i + 47) % 48] + bins[(i + 1) % 48];
    if (v > top) { top = v; best = i; }
  }
  return best < 0 ? null : best * 30;
}
export const USUAL_DEFAULT = 20 * 60 + 30;

/* ---- what to read ---- */
const isReading = (b: Book) => b.status === "reading" && b.prog < 1;
const isUnread = (b: Book) => b.status === "unread";
function current(books: Book[]): Book | undefined {
  return books.filter(isReading).sort((x, y) => num(y.last) - num(x.last))[0];
}
/** Books not started yet, skipping later parts of a series whose earlier parts aren't finished. */
export function unread(books: Book[], cat = ""): Book[] {
  return books.filter((b) => isUnread(b) && (!cat || b.genre === cat) &&
    !(b.series && books.some((x) => x.series && x.series[0] === b.series![0] && x.series[1] < b.series![1] && x.status !== "finished")));
}
/** The books a reminder can offer, best first. */
export function choices(i: Pick3, books: Book[]): Book[] {
  if (i.what === "book" && i.book) { const b = books.find((x) => x.id === i.book); if (b && b.status !== "finished" && b.prog < 1) return [b]; }
  if (i.what === "new") return unread(books, i.cat);
  const now = current(books);
  if (now) return [now];
  const done = books.filter((b) => b.status === "finished").sort((x, y) => num(y.finished) - num(x.finished))[0];
  const free = unread(books);
  const score = (b: Book) => (done ? (done.series && b.series && b.series[0] === done.series[0] ? 4 : 0) + (b.a === done.a ? 2 : 0) + (b.genre === done.genre ? 1 : 0) : 0);
  return free.map((b, k) => [b, score(b), k] as const).sort((x, y) => y[1] - x[1] || x[2] - y[2]).map((x) => x[0]);
}
type Pick3 = { what: What; book: string | null; cat: string };

/** The words of one notification. `left` is minutes to go on the goal that day; `streak` only when it's sure. */
export function words(b: Book | undefined, style: Style, o: { left?: number; streak?: number } = {}): Pick {
  if (!b) return { book: "", title: "Time to read", body: "Pick anything you like from your library.", go: "Open" };
  const pct = Math.round(b.prog * 100), started = b.prog > 0;
  const go = started ? "Read now" : "Start reading", who = b.a === "Unknown author" ? "" : b.a, by = who ? ` by ${who}` : "";
  if (style === "book") return { book: b.id, title: b.t, body: started ? `${pct}% read` : who ? `${who} · not started` : "Not started", go };
  if (style === "coach") {
    const goal = o.left ? `${o.left} minutes ${started ? "left on" : "for"} today's goal.` : "A few minutes is enough.";
    const st = o.streak && o.streak > 1 ? ` Keep your ${o.streak}-day streak going.` : "";
    return { book: b.id, title: started ? `Pick up ${b.t}` : `Start ${b.t}`, body: goal + st, go };
  }
  return started
    ? { book: b.id, title: "Time for a few pages?", body: `You're ${pct}% into ${b.t}.`, go }
    : { book: b.id, title: "Fancy something new?", body: `${b.t}${by} is waiting on your shelf.`, go };
}

/** Whether today's goal is met (a books-per-year goal has no daily part). */
export const goalMet = (c: Ctx): boolean => c.goal.type !== "books" && c.goal.amount > 0 && c.todayMinutes >= c.goal.amount;

/** Every notification for the next 30 days, soonest first. */
export function plan(r: Settings, c: Ctx, now = new Date()): Entry[] {
  if (!r.on) return [];
  const out: Entry[] = [], from = r.pause ? Math.max(+now, +new Date(r.pause)) : +now;
  const goalLeft = (n: number) => (c.goal.type !== "minutes" ? 0 : Math.max(0, Math.round(n === 0 ? c.goal.amount - c.todayMinutes : c.goal.amount)));
  const usual = usualTime(c.sessions, r, +now) ?? USUAL_DEFAULT;
  const add = (id: string, d: Date, m: number, rnd: boolean, p: Pick, alt: Pick[] = []) => {
    const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60);
    if (+at > from) out.push({ ...p, id: `${id}@${dayKey(d)}T${hhmm(m)}`, at: +at, local: `${dayKey(d)}T${hhmm(m)}`, rnd, alt });
  };
  for (let n = 0; n < DAYS_AHEAD; n++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n), key = dayKey(d);
    if (n === 0 && r.skip && goalMet(c)) continue;
    // How the streak stands is only sure for today, and for tomorrow if today counts already.
    const streak = n === 0 || (n === 1 && c.todayMinutes >= 1) ? c.streak : 0;
    r.items.forEach((i) => {
      if (!i.on || !i.days.includes(d.getDay())) return;
      const times = i.mode === "random" ? randomTimes(i, key, r) : (i.mode === "smart" ? [usual] : [...new Set(i.times.filter(Boolean).map(mins))]).filter((m) => !isQuiet(m, r));
      times.forEach((m, k) => {
        const l = choices(i, c.books), o = { left: goalLeft(n), streak };
        // A new book each time, going round the shelf.
        const at = i.what === "new" && l.length ? (Math.floor(+d / 864e5) + k) % l.length : 0;
        const rot = l.slice(at).concat(l.slice(0, at));
        if (i.what === "new" && !l.length) return add(i.id, d, m, i.mode === "random", { ...words(undefined, r.style), body: "Nothing unread in your library. Time to add a book?" });
        add(i.id, d, m, i.mode === "random", words(rot[0], r.style, o), i.what === "new" ? rot.slice(1, 6).map((b) => words(b, r.style, o)) : []);
      });
    });
    // Streak at risk: 8 PM on the day the streak would end, unless another reminder is close to it.
    const risky = r.streak && c.streak > 0 && (c.todayMinutes >= 1 ? n === 1 : n === 0);
    if (risky && !isQuiet(STREAK_AT, r) && !out.some((e) => e.local.startsWith(key) && Math.abs(mins(e.local.slice(11)) - STREAK_AT) <= 45)) {
      const p = words(choices({ what: "auto", book: null, cat: "" }, c.books)[0], r.style);
      add("streak", d, STREAK_AT, false, { ...p, title: "Your streak ends tonight", body: `Read for a minute to keep your ${c.streak}-day streak.` });
    }
  }
  return out.sort((x, y) => x.at - y.at).slice(0, MOST);
}

/* ---- showing them ---- */
export type Permission = "granted" | "prompt" | "denied" | "unsupported";
export interface Action { action: "read" | "next" | "later" | "skip"; id: string; book: string }
export const LABELS = { next: "Another one", later: "In an hour", skip: "Not today" };
/** Reminders come with the app closed only on Android. */
export const whileClosed = isAndroid && isTauri;

export async function permission(ask = false): Promise<Permission> {
  if (isTauri && isAndroid) return (await invoke<{ state: Permission }>("plugin:flnative|remind_permission", { ask })).state;
  if (isTauri) return "granted";
  if (typeof Notification === "undefined") return "unsupported";
  const p = ask && Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
  return p === "default" ? "prompt" : p;
}
/** Android: the system's notification settings for the app. */
export const openSettings = (): Promise<void> => invoke("plugin:flnative|remind_settings");

// Desktop and web keep "In an hour" and "Not today" here; Android's receiver keeps its own, because
// they're pressed while the app is closed.
const LKEY = "fl2-remLocal";
interface Local { skipDay: string; later: Entry[] }
const local = (): Local => { try { return { skipDay: "", later: [], ...JSON.parse(localStorage.getItem(LKEY) ?? "{}") }; } catch { return { skipDay: "", later: [] }; } };
const setLocal = (l: Local) => localStorage.setItem(LKEY, JSON.stringify(l));

let current_: Entry[] = [], timer: ReturnType<typeof setInterval> | undefined, onAction: (a: Action) => void = () => {};

/** Hand over a new plan. `clear` also drops "In an hour" ones (reminders off or paused, or the goal is met). */
export async function schedule(entries: Entry[], clear: boolean): Promise<void> {
  if (isTauri && isAndroid) return invoke("plugin:flnative|remind_plan", { plan: JSON.stringify(entries), clear });
  const l = local(), now = Date.now();
  l.later = clear ? [] : l.later.filter((e) => e.at > now - 3600e3);
  setLocal(l);
  current_ = entries.filter((e) => !e.local.startsWith(l.skipDay || "-")).concat(l.later).sort((a, b) => a.at - b.at);
  if (isTauri) return invoke("remind_plan", { plan: current_ });
  clearInterval(timer);
  if (current_.length) timer = setInterval(tick, 15_000);
}
function tick(): void {
  const now = Date.now(), due = current_.filter((e) => e.at <= now);
  if (!due.length) return;
  current_ = current_.filter((e) => e.at > now);
  const e = due[due.length - 1];
  dropLater(due);
  if (now - e.at < 30 * 60e3) void show(e);
}
function dropLater(due: Entry[]): void {
  const l = local(), n = l.later.length;
  l.later = l.later.filter((e) => !due.some((d) => d.id === e.id));
  if (l.later.length !== n) setLocal(l);
}

/** Show one now. */
export async function show(e: Entry): Promise<void> {
  if (isTauri && isAndroid) return invoke("plugin:flnative|remind_show", { entry: JSON.stringify(e) });
  shown.set(e.id, e);
  if (isTauri) return invoke("remind_show", { entry: e });
  // Browsers show two buttons at most; tapping the notification itself opens the book.
  const btn = (action: "next" | "later" | "skip") => ({ action, title: LABELS[action] });
  const actions = e.alt.length ? [btn("next"), btn("later")] : [btn("later"), btn("skip")];
  const o: any = { body: e.body, icon: "./icons/icon-192.png", tag: "fl-remind", renotify: true, data: { fl: "remind", id: e.id, book: e.book }, actions };
  const reg = await navigator.serviceWorker?.getRegistration();
  if (reg) return reg.showNotification(e.title, o);
  delete o.actions; delete o.renotify;
  const n = new Notification(e.title, o);
  n.onclick = () => { window.focus(); n.close(); act({ action: "read", id: e.id, book: e.book }); };
}
const shown = new Map<string, Entry>();

function act(a: Action): void {
  const e = shown.get(a.id);
  if (a.action === "next" && e?.alt.length) {
    const [p, ...rest] = e.alt;
    void show({ ...e, ...p, alt: rest });
    return;
  }
  if (a.action === "later" && e) {
    const l = local(), at = Date.now() + 3600e3, d = new Date(at);
    l.later.push({ ...e, id: "later@" + at, at, local: `${dayKey(d)}T${hhmm(d.getHours() * 60 + d.getMinutes())}` });
    setLocal(l);
  }
  if (a.action === "skip") setLocal({ skipDay: dayKey(new Date()), later: [] });
  onAction(a);
}

/** Listen for taps and buttons. Taps from before the app was open are delivered now. */
export async function start(f: (a: Action) => void): Promise<void> {
  onAction = f;
  if (isTauri && isAndroid) {
    const take = async () => { const a = await invoke<{ book: string; open: boolean }>("plugin:flnative|remind_take"); if (a.open) f({ action: "read", id: "", book: a.book }); };
    addEventListener("fl-remind", () => void take());
    return take();
  }
  if (isTauri) {
    const { listen } = await import("@tauri-apps/api/event");
    await listen<Action>("fl-remind", (e) => act(e.payload));
    await listen<string>("fl-remind-shown", (e) => { const x = current_.find((y) => y.id === e.payload); if (x) { shown.set(x.id, x); dropLater([x]); } });
    return;
  }
  navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data?.fl === "remind") act(e.data); });
}
