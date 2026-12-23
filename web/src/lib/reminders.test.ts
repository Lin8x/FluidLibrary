import { describe, expect, it } from "vitest";
import { choices, goalMet, isQuiet, mins, plan, randomTimes, usualTime, words, type Book, type Ctx, type Item, type Settings } from "./reminders";

const book = (id: string, o: Partial<Book> = {}): Book => ({ id, t: "Book " + id, a: "Author " + id, genre: "Fantasy", series: null, status: "unread", prog: 0, ...o });
const item = (o: Partial<Item> = {}): Item => ({ id: "r1", on: true, mode: "fixed", times: ["21:30"], from: "09:00", to: "21:00", count: 1, days: [0, 1, 2, 3, 4, 5, 6], what: "auto", book: null, cat: "", ...o });
const set = (items: Item[], o: Partial<Settings> = {}): Settings => ({ on: true, skip: true, streak: false, style: "gentle", quietFrom: "23:00", quietTo: "07:00", pause: null, items, ...o });
const ctx = (o: Partial<Ctx> = {}): Ctx => ({ books: [book("a", { status: "reading", prog: 0.4, last: 5 })], sessions: [], goal: { type: "minutes", amount: 30 }, todayMinutes: 0, streak: 0, ...o });
const now = new Date(2026, 11, 23, 12, 0); // a Wednesday

describe("reminder plan", () => {
  it("is empty when everything is off", () => {
    expect(plan(set([item()], { on: false }), ctx(), now)).toEqual([]);
    expect(plan(set([item({ on: false })]), ctx(), now)).toEqual([]);
  });
  it("goes off at the set times on the chosen days", () => {
    const p = plan(set([item({ times: ["21:30", "08:00", "21:30"], days: [3, 4] })]), ctx(), now);
    expect(p.slice(0, 3).map((e) => e.local)).toEqual(["2026-12-23T21:30", "2026-12-24T08:00", "2026-12-24T21:30"]);
    expect(p[3].local).toBe("2026-12-30T08:00");
    expect(+new Date(p[0].local)).toBe(p[0].at);
    expect(new Set(p.map((e) => e.id)).size).toBe(p.length);
  });
  it("never goes off in quiet hours", () => {
    expect(isQuiet(mins("23:30"), set([]))).toBe(true);
    expect(isQuiet(mins("06:59"), set([]))).toBe(true);
    expect(isQuiet(mins("07:00"), set([]))).toBe(false);
    expect(plan(set([item({ times: ["23:30"] })]), ctx(), now)).toEqual([]);
    const r = set([], { quietFrom: "12:00", quietTo: "20:00" });
    for (let d = 1; d < 29; d++) for (const m of randomTimes(item({ mode: "random", count: 3 }), "2026-11-" + d, r)) expect(isQuiet(m, r)).toBe(false);
  });
  it("random times stay in the window, spread out, and don't move when planned again", () => {
    const i = item({ mode: "random", count: 3, from: "10:00", to: "16:00" });
    const seen = new Set<number>();
    for (let d = 1; d < 29; d++) {
      const t = randomTimes(i, "2026-11-" + d, set([]));
      expect(t).toEqual(randomTimes(i, "2026-11-" + d, set([])));
      t.forEach((m, k) => { expect(m).toBeGreaterThanOrEqual(600 + k * 120); expect(m).toBeLessThan(720 + k * 120); seen.add(m); });
    }
    expect(seen.size).toBeGreaterThan(50);
    expect(plan(set([i]), ctx(), now).every((e) => e.rnd)).toBe(true);
    expect(randomTimes(item({ mode: "random", from: "10:00", to: "10:00" }), "x", set([]))).toEqual([]);
  });
  it("skips the rest of today once the goal is met, not tomorrow", () => {
    const p = plan(set([item()]), ctx({ todayMinutes: 31 }), now);
    expect(p[0].local).toBe("2026-12-24T21:30");
    expect(plan(set([item()], { skip: false }), ctx({ todayMinutes: 31 }), now)[0].local).toBe("2026-12-23T21:30");
    expect(goalMet(ctx({ goal: { type: "books", amount: 1 }, todayMinutes: 99 }))).toBe(false);
  });
  it("waits while paused", () => {
    const p = plan(set([item()], { pause: new Date(2026, 11, 26).toISOString() }), ctx(), now);
    expect(p[0].local).toBe("2026-12-26T21:30");
  });
  it("warns about a streak on the day it would end", () => {
    const late = item({ times: ["09:00"] });
    const at = (o: Partial<Ctx>, i = [late]) => plan(set(i, { streak: true }), ctx({ streak: 5, ...o }), now).filter((e) => e.id.startsWith("streak")).map((e) => e.local);
    expect(at({})).toEqual(["2026-12-23T20:00"]);
    expect(at({ todayMinutes: 5 })).toEqual(["2026-12-24T20:00"]);
    expect(at({ streak: 0 })).toEqual([]);
    expect(at({}, [item({ times: ["20:15"] })])).toEqual([]);
  });
});

describe("what to read", () => {
  const books = [
    book("a", { status: "finished", prog: 1, series: ["S", 1], finished: 9 }), book("b", { genre: "Mystery" }),
    book("c", { series: ["S", 2] }), book("d", { series: ["S", 3] }),
  ];
  it("offers the next in the series just finished, never one out of order", () => {
    expect(choices(item(), books).map((b) => b.id)).toEqual(["c", "b"]);
    expect(choices(item({ what: "new" }), books).map((b) => b.id)).toEqual(["b", "c"]);
    expect(choices(item({ what: "new", cat: "Mystery" }), books).map((b) => b.id)).toEqual(["b"]);
  });
  it("prefers the book read last, and leaves a certain book once it's finished or gone", () => {
    const two = books.concat(book("x", { status: "reading", prog: 0.1, last: 1 }), book("y", { status: "reading", prog: 0.2, last: 2 }));
    expect(choices(item(), two)[0].id).toBe("y");
    expect(choices(item({ what: "book", book: "b" }), two)[0].id).toBe("b");
    expect(choices(item({ what: "book", book: "a" }), two)[0].id).toBe("y");
    expect(choices(item({ what: "book", book: "gone" }), two)[0].id).toBe("y");
  });
  it("offers a different new book each day, with others to swap to", () => {
    const p = plan(set([item({ what: "new" })]), ctx({ books }), now);
    expect(p[0].book).not.toBe(p[1].book);
    expect(p[0].alt.map((x) => x.book)).toEqual([p[1].book]);
    expect(plan(set([item({ what: "new" })]), ctx({ books: [] }), now)[0].body).toMatch(/Nothing unread/);
  });
  it("only says true things about goals and streaks", () => {
    const p = plan(set([item()], { style: "coach" }), ctx({ streak: 4, todayMinutes: 12 }), now);
    expect(p[0].body).toBe("18 minutes left on today's goal. Keep your 4-day streak going.");
    expect(p[1].body).toContain("30 minutes left"); expect(p[1].body).toContain("4-day");
    expect(p[2].body).not.toContain("streak");
    expect(words(undefined, "gentle").book).toBe("");
  });
  it("learns the usual time", () => {
    const at = (h: number, m: number, d: number) => ({ start: +new Date(2026, 11, d, h, m) });
    expect(usualTime([at(21, 40, 1)], set([]), +now)).toBe(null);
    const s = [at(21, 40, 1), at(21, 45, 2), at(21, 35, 3), at(21, 50, 4), at(8, 0, 5), at(2, 0, 6), at(2, 1, 7), at(2, 2, 8), at(2, 3, 9), at(2, 5, 10)];
    expect(usualTime(s, set([]), +now)).toBe(21 * 60 + 30);
  });
});
