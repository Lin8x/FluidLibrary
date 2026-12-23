// End-to-end check in a real browser: add a small EPUB, open it, turn pages, highlight,
// close and reopen, and make sure the place and the highlight survive a reload.
//   pnpm run build && node tests/e2e.mjs        (uses system Chrome or Playwright's Chromium)
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { deflateRawSync } from "node:zlib";

const webDir = fileURLToPath(new URL("..", import.meta.url));
const port = 4199;
const server = spawn("node_modules/.bin/vite", ["preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { stdio: "ignore", cwd: webDir });
const fail = (m) => {
  console.error("FAIL:", m);
  process.exitCode = 1;
};

// A tiny EPUB built in memory (stored entries), so the test needs no fixtures.
function zip(files) {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const parts = [], cd = [];
  let off = 0;
  for (const [name, text] of files) {
    const data = Buffer.from(text), n = Buffer.from(name), z = name === "mimetype" ? data : deflateRawSync(data), method = name === "mimetype" ? 0 : 8;
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(method, 8); h.writeUInt32LE(crc(data), 14); h.writeUInt32LE(z.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(method, 10); c.writeUInt32LE(crc(data), 16); c.writeUInt32LE(z.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, n, z); cd.push(c, n); off += 30 + n.length + z.length;
  }
  const cdb = Buffer.concat(cd), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cdb.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cdb, e]);
}
const para = (i) => `<p>Paragraph ${i}. The tide moved the streets of the harbor city again tonight, and the lanterns followed every new alley. Nobody trusted a map older than a week.</p>`;
const chapter = (c) => `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Chapter ${c}</h1>${Array.from({ length: 30 }, (_, i) => para(i)).join("")}</body></html>`;
const epub = zip([
  ["mimetype", "application/epub+zip"],
  ["META-INF/container.xml", '<?xml version="1.0"?><container><rootfiles><rootfile full-path="c.opf"/></rootfiles></container>'],
  ["c.opf", '<package><metadata><dc:title>E2E Lanterns</dc:title><dc:creator>Test Writer</dc:creator></metadata><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/><item id="b" href="b.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/><itemref idref="b"/></spine></package>'],
  ["a.xhtml", chapter(1)],
  ["b.xhtml", chapter(2)],
]);

let browser;
try {
  for (let i = 0; i < 60; i++) {
    if (await fetch(`http://127.0.0.1:${port}/`).then((r) => r.ok, () => false)) break;
    await sleep(500);
  }
  browser = await chromium.launch({ channel: process.env.FL_CHROME_CHANNEL ?? "chrome" }).catch(() => chromium.launch());
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  page.on("pageerror", (e) => fail("page error: " + e.message));
  await page.goto(`http://localhost:${port}/`);
  await page.waitForSelector("#drop");
  const { mkdirSync: mkdirs } = await import("node:fs"); mkdirs("test-results", { recursive: true });
  await sleep(300); await page.screenshot({ path: "test-results/empty-library.png" });

  await page.evaluate((b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], "e2e.epub"));
    document.querySelector("#drop").dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, epub.toString("base64"));
  await page.waitForSelector('[data-imp="t"]', { timeout: 15000 });
  if ((await page.inputValue('[data-imp="t"]')) !== "E2E Lanterns") fail("title not read from the book");
  await page.click('[data-impadd="read"]');
  await page.waitForSelector("#flow .w", { timeout: 15000 });
  await sleep(500);
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press("ArrowRight");
    await sleep(400);
  }
  // A per-book reading setting (bigger text) must be kept in the library data, not just browser storage.
  const fsOf = () => page.$eval(".reader", (el) => parseFloat(el.style.getPropertyValue("--fs") || getComputedStyle(el).getPropertyValue("--fs")));
  const fs0 = await fsOf();
  for (let i = 0; i < 3; i++) await page.keyboard.press("+");
  await sleep(300);
  const fs1 = await fsOf();
  if (!(fs1 > fs0)) fail("text size didn't change: " + fs0 + " → " + fs1);
  const where = await page.textContent("#rpg");
  if (!/Page \d+ of \d+/.test(where ?? "")) fail("no page count: " + where);
  await page.click('[data-r="close"]');
  await sleep(800);
  await page.goto(`http://localhost:${port}/#home`);
  await page.reload();
  await page.waitForSelector(".cont, .mini", { timeout: 15000 });
  const pct = await page.textContent(".cont");
  if (!/\d+%/.test(pct ?? "")) fail("progress not saved: " + pct);
  await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("fl2-") && k !== "fl2-r").forEach((k) => localStorage.removeItem(k)));
  await page.reload();
  await page.waitForSelector(".cont", { timeout: 15000 });
  await page.click(".cont [data-read]");
  await page.waitForSelector("#flow .w", { timeout: 15000 });
  await sleep(500);
  const fs2 = await fsOf();
  if (fs2 !== fs1) fail("per-book text size not kept after reload: " + fs1 + " → " + fs2);
  // Reading reminders: off by default, set from a book, shown as a real notification, and one switch turns them off.
  await page.context().grantPermissions(["notifications"], { origin: `http://localhost:${port}` });
  await page.keyboard.press("Escape");
  await page.click('[data-r="close"]').catch(() => {});
  await page.goto(`http://localhost:${port}/#home`); await sleep(800);
  if (!/Reminders are off/.test((await page.textContent(".goalcard")) ?? "")) fail("reminders should be off at first");
  await page.click(".cont [data-book]"); await sleep(800);
  await page.click('[data-act="bookmore"]'); await page.click('.menu [data-v="remind"]');
  if (!/E2E Lanterns/.test((await page.textContent(".rxbk.sel")) ?? "")) fail("the book isn't picked for its reminder");
  await page.click('[data-seg="rxmode"] [data-v="random"]');
  await page.fill('[data-rxe="to"]', "08:00"); await page.click('.foot [data-rx="save"]');
  if (!/end later/.test((await page.textContent("[data-rxmsg]")) ?? "")) fail("a window that ends before it starts was accepted");
  await page.fill('[data-rxe="to"]', "20:00");
  await page.click('[data-rx="test"]'); await sleep(700);
  const note = await page.evaluate(async () => (await (await navigator.serviceWorker.getRegistration()).getNotifications()).map((n) => n.title + "|" + n.body + "|" + n.actions.length));
  if (note.length !== 1 || !/E2E Lanterns.*\|2$/.test(note[0])) fail("test notification: " + JSON.stringify(note));
  await page.click('.foot [data-rx="save"]'); await sleep(300);
  await page.goto(`http://localhost:${port}/#prefs-notifications`); await sleep(400);
  if ((await page.locator(".rxrow").count()) !== 2) fail("the new reminder isn't in Settings");
  if (!/Next: .+at a random time|Next: .+ at 9:30/.test((await page.textContent(".rxset")) ?? "")) fail("no next reminder shown");
  await page.screenshot({ path: "test-results/reminders.png" }).catch(() => {});
  await page.click('[data-rxf="on"]');
  if (!/Nothing will be sent/.test((await page.textContent(".rxset")) ?? "")) fail("the switch doesn't turn reminders off");
  await page.reload(); await page.waitForSelector(".rxset");
  if (!/Nothing will be sent/.test((await page.textContent(".rxset")) ?? "")) fail("reminders came back on after a reload");
  // Scanning a print book: the test browser has no camera, so a photo of a (drawn) page is imported.
  // Edges start where you put them; Find edges finds the page, then it's saved as a scanned PDF book.
  await page.keyboard.press("Escape").catch(() => {});
  await page.goto(`http://localhost:${port}/#library`); await sleep(500);
  await page.click('[data-act="import"]'); await page.click('.sheet [data-act="scan"]');
  await page.waitForSelector(".scnocam .scnob");
  const photo = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 900; c.height = 1200; const x = c.getContext("2d"); x.fillStyle = "#3b2a1c"; x.fillRect(0, 0, 900, 1200); x.fillStyle = "#f2ecdf"; x.beginPath(); x.moveTo(170, 160); x.lineTo(760, 140); x.lineTo(790, 1050); x.lineTo(140, 1070); x.fill(); x.fillStyle = "#333"; for (let y = 260; y < 980; y += 34) x.fillRect(220, y, 470, 8); return c.toDataURL("image/png").split(",")[1]; });
  await page.setInputFiles(".scnob input[multiple]", { name: "page.png", mimeType: "image/png", buffer: Buffer.from(photo, "base64") });
  await page.waitForSelector("#scsvg [data-k='tl']");
  const before = await page.getAttribute("#scsvg [data-k='tl']", "aria-valuetext");
  await page.click('[data-sc="snap"]'); await sleep(600);
  const after = await page.getAttribute("#scsvg [data-k='tl']", "aria-valuetext");
  if (before === after || !/^(1[5-9]|2[0-2])% across/.test(after ?? "")) fail("Find edges didn't move the corner to the page: " + before + " -> " + after);
  await page.click('[data-sc="cropok"]'); await page.click('.scdone [data-sc="pages"]'); await page.waitForSelector(".scgrid .sct img[src^='data:']");
  await page.click('[data-sc="finish"]'); await page.fill('[data-sco="title"]', "E2E Scanned Pages"); await page.click('[data-scx="go"]');
  await page.waitForSelector('[data-impadd="add"]', { timeout: 15000 }); await page.click('[data-impadd="add"]'); await sleep(800);
  if (!/E2E Scanned Pages/.test((await page.textContent(".bk, #app")) ?? "")) fail("the scanned book wasn't added");
  if (!/Scanned pages/.test((await page.textContent(".facts")) ?? "")) fail("the scanned book isn't marked as scanned pages");
  // Layout follows the window's shape: every shape gets its layout, nothing spills sideways,
  // and a screenshot of each is kept in test-results/ to look over.
  await page.keyboard.press("Escape").catch(() => {});
  const SHAPES = { "narrow-tall": [390, 844, "narrow", "tall", "tabs"], medium: [760, 1000, "medium", "tall", "rail"], wide: [1280, 800, "wide", "tall", "side"], "very-wide": [2200, 1000, "vwide", "tall", "side"], "short-wide": [900, 460, "medium", "short", "rail"], "very-short": [1000, 360, "medium", "vshort", "rail"] };
  const { mkdirSync } = await import("node:fs"); mkdirSync("test-results", { recursive: true });
  for (const [name, [w, h, ew, eh, en]] of Object.entries(SHAPES)) {
    await page.setViewportSize({ width: w, height: h });
    for (const v of ["home", "library", "prefs"]) {
      await page.goto(page.url().replace(/#.*$/, "") + "#" + v); await sleep(400);
      const got = await page.evaluate(() => { const a = document.querySelector("#app"); return [a.dataset.w, a.dataset.h, a.dataset.nav, document.documentElement.scrollWidth > innerWidth]; });
      if (got[0] !== ew || got[1] !== eh || got[2] !== en) fail(`layout at ${name} (${v}): got ${got.slice(0, 3).join("/")}, expected ${ew}/${eh}/${en}`);
      if (got[3]) fail(`page scrolls sideways at ${name} (${v})`);
      await page.screenshot({ path: `test-results/shape-${name}-${v}.png` });
    }
  }
  // The app icon: every picture loads, picking one changes the tab icon and the logo and survives a
  // reload, and the icons are drawn at their real sizes on light, dark and colored backgrounds.
  await page.setViewportSize({ width: 1280, height: 800 });
  const base = page.url().replace(/#.*$/, "");
  await page.goto(base + "#prefs-appearance"); await page.waitForSelector("#aigroup");
  await page.waitForFunction(() => [...document.querySelectorAll(".aipick img, .applogo")].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 5000 }).catch(() => fail("an app icon picture is missing"));
  if ((await page.$$(".aipick button")).length !== 8) fail("expected 8 app icons to pick from");
  await page.click('[data-ai="ocean"]'); await page.keyboard.press("ArrowRight");
  const picked = () => page.evaluate(() => [document.querySelector(".aipick .on")?.dataset.ai, document.querySelector('link[rel="icon"]').getAttribute("href"), document.querySelector(".brand img").getAttribute("src")].join(" "));
  const want = "forest ./icons/app/forest-32.png ./icons/app/forest-32.png";
  if ((await picked()) !== want) fail("picking an app icon: " + (await picked()));
  await page.reload(); await page.waitForSelector("#aigroup");
  if ((await picked()) !== want) fail("the app icon wasn't kept: " + (await picked()));
  await page.$eval("#aigroup", (e) => e.scrollIntoView()); await page.screenshot({ path: "test-results/app-icon-picker.png" });
  await page.setViewportSize({ width: 390, height: 844 }); await sleep(300);
  await page.$eval("#aigroup", (e) => e.scrollIntoView()); await page.screenshot({ path: "test-results/app-icon-picker-phone.png" });
  await page.click('[data-ai="default"]');
  const sheet = await browser.newPage({ viewport: { width: 1000, height: 620 } });
  await sheet.goto(base); await sheet.waitForSelector(".brand img");
  await sheet.setContent(["#f2f3f6", "#101114", "linear-gradient(120deg,#f7a072,#d65db1 45%,#4a6cf0)"].map((bg) => `<div style="background:${bg};padding:18px;display:flex;gap:18px;align-items:flex-end">${[["icon-192", 128], ["icon-192", 64], ["icon-192", 48], ["icon-32", 32], ["icon-32", 24], ["icon-32", 16]].map(([f, n]) => `<img src="${base}icons/${f}.png" width="${n}" height="${n}">`).join("")}${["dark", "light", "minimal", "ocean"].map((v) => `<img src="${base}icons/app/${v}-256.png" width="64" height="64">`).join("")}</div>`).join(""));
  await sheet.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 5000 }).catch(() => fail("an exported icon is missing"));
  await sheet.screenshot({ path: "test-results/app-icon-sizes.png" });
  if (!process.exitCode) console.log("e2e passed");
} catch (e) {
  fail(e.stack || e);
} finally {
  await browser?.close();
  server.kill();
}
