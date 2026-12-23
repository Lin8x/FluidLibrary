// Draws and exports FluidLibrary's icons. Run it through scripts/icons.sh.
//  1. design/icons/concepts.js (the drawings) -> layered SVG sources in design/icons/app/
//  2. those SVGs -> every platform's files. Nothing is resized from a bitmap; each size is drawn.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
process.chdir(root);
const { chromium } = createRequire(root + "web/package.json")("playwright-core");
const { icoSvg } = new Function(readFileSync("design/icons/concepts.js", "utf8") + "\nreturn { icoSvg };")();

const { icon: ICON, variants } = JSON.parse(readFileSync("design/icons/app.json", "utf8"));
const out = (path, data) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, data); };

// ---------- 1. sources ----------
const CROP = "92 92 840 840"; // no margin around the tile, for systems that don't add their own
const ADAPT = "-145.5 -143.5 1315 1315"; // Android: the object stays inside the 66dp safe circle
const src = {};
const source = (name, svg) => { src[name] = svg; out(`design/icons/app/${name}.svg`, svg.replace(/^ +$/gm, "").trimEnd() + "\n"); };
rmSync("design/icons/app", { recursive: true, force: true });
for (const { id, tile } of variants) {
  const t = tile === "default" ? undefined : tile, m = id === "minimal", o = { minimal: m };
  source(id, icoSvg(ICON, t, o));
  source(`${id}-small`, icoSvg(ICON, t, { ...o, small: true }));
  source(`${id}-full`, icoSvg(ICON, t, { ...o, bleed: true, view: "80 80 864 864" }));
  source(`${id}-background`, icoSvg(ICON, t, { ...o, part: "tile", view: "-106 -106 1236 1236" }));
  source(`${id}-foreground`, icoSvg(ICON, t, { ...o, part: "object", view: ADAPT }));
}
const glyph = (view) => icoSvg(ICON, undefined, { minimal: true, part: "object", view });
source("monochrome", glyph(ADAPT));
source("symbolic", glyph("192 196 640 640").replace(/#ffffff(a6|73)?/g, (_, a) => (a ? `#2e3436" fill-opacity="${a === "a6" ? ".65" : ".45"}` : "#2e3436")));
source("dark-object", icoSvg(ICON, "dark", { part: "object", view: "80 80 864 864" }));
source("tinted", icoSvg(ICON, undefined, { minimal: true, part: "object", view: "80 80 864 864" }));
// Pictures for empty screens, in the same style, without a tile.
const ART = { shelf: ["shelf", "168 208 688 612"], open: ["open", "170 270 684 520"], ribbon: ["ribbon", "250 180 524 660"], glasses: ["glasses", "200 190 624 640"], lamp: ["lamp", "250 176 524 664"] };
for (const [n, [id, view]] of Object.entries(ART)) source(`art-${n}`, icoSvg(id, undefined, { part: "object", view }));

// Wide art: the icon beside the name.
const wide = (w, h, k, tag) => {
  const s = h * k, x = w * 0.09, fs = Math.min(h * 0.17, w * 0.085);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs><linearGradient id="wbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98455"/><stop offset="1" stop-color="#5a3219"/></linearGradient><radialGradient id="wgl" cx=".3" cy="0" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#wbg)"/><rect width="${w}" height="${h}" fill="url(#wgl)"/>
  ${icoSvg(ICON, undefined, { part: "object", view: "200 230 624 584" }).replace("<svg ", `<svg x="${x}" y="${(h - s) / 2}" width="${s}" height="${s}" `)}
  <g fill="#fffaf0" font-family="Inter, sans-serif"><text x="${x + s + w * 0.04}" y="${h / 2 + (tag ? 0 : fs * 0.36)}" font-size="${fs}" font-weight="700" letter-spacing="${-fs * 0.02}">FluidLibrary</text>${tag ? `<text x="${x + s + w * 0.043}" y="${h / 2 + fs * 0.85}" font-size="${fs * 0.42}" font-weight="500" opacity=".85">${tag}</text>` : ""}</g></svg>`;
};
source("tv-banner", wide(320, 180, 0.5));
source("feature-graphic", wide(1024, 500, 0.6, "Your books, your shelf"));
source("social-preview", wide(1280, 640, 0.6, "Your books, your shelf"));

// ---------- 2. exports ----------
const browser = await chromium.launch({ channel: process.env.FL_CHROME_CHANNEL ?? "chrome" }).catch(() => chromium.launch());
const page = await browser.newPage();
const face = (w) => `@font-face{font-family:Inter;font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(`web/node_modules/@fontsource/inter/files/inter-latin-${w}-normal.woff2`, "base64")})}`;
const fonts = `<style>${face(500)}${face(700)}</style>`;
const cache = new Map();
async function png(name, w, h = w, opaque = false) {
  const key = [name, w, h, opaque].join();
  if (!cache.has(key)) {
    const svg = src[name].replace(/(<svg [^>]*?) width="[\d.]+" height="[\d.]+"/, "$1").replace("<svg ", `<svg width="${w}" height="${h}" `).replace("<defs>", (src[name].includes("<text") ? fonts : "") + "<defs>");
    const url = await page.evaluate(async ([svg, w, h, opaque]) => {
      const img = new Image();
      img.src = "data:image/svg+xml," + encodeURIComponent(svg);
      await img.decode();
      const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
      c.getContext("2d", { alpha: !opaque }).drawImage(img, 0, 0, w, h);
      return c.toDataURL("image/png");
    }, [svg, w, h, opaque]);
    cache.set(key, Buffer.from(url.split(",")[1], "base64"));
  }
  return cache.get(key);
}
// The icon at a size, with the simpler drawing at 32 px and below. margin: keep Big Sur's space around the tile.
for (const { id } of variants) src[`${id}-crop`] = src[id].replace('viewBox="0 0 1024 1024"', `viewBox="${CROP}"`);
const icon = (n, id = "default", margin = false) => png(n <= 32 && !margin ? `${id}-small` : margin && n > 32 ? id : n <= 32 ? `${id}-small` : `${id}-crop`, n);

function ico(list) {
  const head = Buffer.alloc(6 + 16 * list.length);
  head.writeUInt16LE(1, 2); head.writeUInt16LE(list.length, 4);
  let at = head.length;
  list.forEach(([n, b], i) => {
    const o = 6 + 16 * i;
    head[o] = head[o + 1] = n === 256 ? 0 : n;
    head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(b.length, o + 8); head.writeUInt32LE(at, o + 12);
    at += b.length;
  });
  return Buffer.concat([head, ...list.map((x) => x[1])]);
}
function icns(list) {
  const parts = list.map(([type, b]) => { const h = Buffer.alloc(8); h.write(type, 0, "latin1"); h.writeUInt32BE(b.length + 8, 4); return Buffer.concat([h, b]); });
  const h = Buffer.alloc(8); h.write("icns", 0, "latin1"); h.writeUInt32BE(8 + parts.reduce((a, p) => a + p.length, 0), 4);
  return Buffer.concat([h, ...parts]);
}

const T = "apps/desktop/src-tauri/icons/";
// Windows: every size in one .ico, plus the Start menu tiles
const icoOf = async (sizes) => ico(await Promise.all(sizes.map(async (n) => [n, await icon(n)])));
out(T + "icon.ico", await icoOf([32, 16, 20, 24, 40, 48, 64, 96, 128, 256])); // 32 first: Tauri uses the first as the window icon
for (const n of [30, 44, 71, 89, 107, 142, 150, 284, 310]) out(`${T}Square${n}x${n}Logo.png`, await icon(n));
out(T + "StoreLogo.png", await icon(50));
// macOS: Big Sur grid, every size up to 1024
const MAC = { icp4: 16, ic11: 32, icp5: 32, ic12: 64, ic07: 128, ic13: 256, ic08: 256, ic14: 512, ic09: 512, ic10: 1024 };
out(T + "icon.icns", icns(await Promise.all(Object.entries(MAC).map(async ([t, n]) => [t, await icon(n, "default", true)]))));
// Tauri's shared PNGs (Linux packages and the window icon)
out(T + "32x32.png", await icon(32)); out(T + "64x64.png", await icon(64)); out(T + "128x128.png", await icon(128));
out(T + "128x128@2x.png", await icon(256)); out(T + "icon.png", await icon(512));
// Linux: hicolor sizes, a scalable one (the simple drawing: some desktops' SVG support has no filters) and a symbolic one
const APP = "io.github.lin8x.fluidlibrary", H = T + "linux/hicolor/";
rmSync(T + "linux", { recursive: true, force: true });
for (const n of [16, 22, 24, 32, 48, 64, 96, 128, 256]) out(`${H}${n}x${n}/apps/${APP}.png`, await icon(n));
out(`${H}scalable/apps/${APP}.svg`, src["default-small"] + "\n");
out(`${H}symbolic/apps/${APP}-symbolic.svg`, src.symbolic + "\n");

// Android: adaptive icons (background, foreground, monochrome), round, one alias icon per variant, and the TV banner
const A = T + "android/", DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
rmSync(A, { recursive: true, force: true });
const adaptive = (bg, fg) => `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@mipmap/${bg}"/>
  <foreground android:drawable="@mipmap/${fg}"/>
  <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`;
for (const [d, k] of Object.entries(DENS)) {
  out(`${A}mipmap-${d}/ic_launcher_background.png`, await png("default-background", 108 * k, 108 * k, true));
  out(`${A}mipmap-${d}/ic_launcher_foreground.png`, await png("default-foreground", 108 * k));
  out(`${A}mipmap-${d}/ic_launcher_monochrome.png`, await png("monochrome", 108 * k));
  out(`${A}mipmap-${d}/ic_launcher.png`, await icon(48 * k)); // for tools that don't read adaptive icons
  out(`${A}mipmap-${d}/ic_launcher_round.png`, await icon(48 * k));
}
for (const n of ["ic_launcher", "ic_launcher_round"]) out(`${A}mipmap-anydpi-v26/${n}.xml`, adaptive("ic_launcher_background", "ic_launcher_foreground"));
const fgOf = {}; // variants that share the drawing share the file
for (const { id } of variants.slice(1)) {
  const fg = await png(`${id}-foreground`, 324), key = fg.toString("base64"), base = await png("default-foreground", 324);
  if (key === base.toString("base64")) fgOf[id] = "ic_launcher_foreground";
  else { fgOf[id] = `ic_app_${id}_foreground`; out(`${A}mipmap-xxhdpi/${fgOf[id]}.png`, fg); }
  out(`${A}mipmap-xxhdpi/ic_app_${id}_background.png`, await png(`${id}-background`, 324, 324, true));
  out(`${A}mipmap-anydpi-v26/ic_app_${id}.xml`, adaptive(`ic_app_${id}_background`, fgOf[id]));
}
out(`${A}drawable-xhdpi/fl_tv_banner.png`, await png("tv-banner", 320, 180, true));

// iOS and iPadOS: square and opaque (the system rounds it), with dark and tinted versions, plus the alternates
const IOS = { "20x20@1x": 20, "20x20@2x-1": 40, "20x20@2x": 40, "20x20@3x": 60, "29x29@1x": 29, "29x29@2x-1": 58, "29x29@2x": 58, "29x29@3x": 87, "40x40@1x": 40, "40x40@2x-1": 80, "40x40@2x": 80, "40x40@3x": 120, "512@2x": 1024, "60x60@2x": 120, "60x60@3x": 180, "76x76@1x": 76, "76x76@2x": 152, "83.5x83.5@2x": 167 };
for (const [n, px] of Object.entries(IOS)) out(`${T}ios/AppIcon-${n}.png`, await png("default-full", px, px, true));
const X = T + "ios/Assets.xcassets/", info = { info: { author: "xcode", version: 1 } }, json = (o) => JSON.stringify(o, null, 2) + "\n";
rmSync(X, { recursive: true, force: true });
out(X + "Contents.json", json(info));
for (const { id } of variants) {
  const dir = `${X}AppIcon${id === "default" ? "" : "-" + id}.appiconset/`, im = { idiom: "universal", platform: "ios", size: "1024x1024" };
  const images = [{ ...im, filename: "light.png" }];
  out(dir + "light.png", await png(`${id}-full`, 1024, 1024, true));
  if (id === "default") {
    out(dir + "dark.png", await png("dark-object", 1024));
    out(dir + "tinted.png", await png("tinted", 1024));
    images.push({ ...im, filename: "dark.png", appearances: [{ appearance: "luminosity", value: "dark" }] }, { ...im, filename: "tinted.png", appearances: [{ appearance: "luminosity", value: "tinted" }] });
  }
  out(dir + "Contents.json", json({ images, ...info }));
}

// Web app
const W = "web/public/icons/";
rmSync(W, { recursive: true, force: true });
out(W + "favicon.ico", await icoOf([16, 32, 48]));
out(W + "favicon.svg", src["default-small"] + "\n");
out(W + "icon.svg", src["default-crop"] + "\n");
for (const n of [32, 192, 512]) out(`${W}icon-${n}.png`, await icon(n));
out(W + "icon-180.png", await png("default-full", 180, 180, true));
src.maskable = icoSvg(ICON, undefined, { bleed: true, view: "-3 -3 1030 1030" });
for (const n of [192, 512]) out(`${W}maskable-${n}.png`, await png("maskable", n, n, true));
out(W + "monochrome-512.png", await png("monochrome", 512));
for (const { id } of variants) { out(`${W}app/${id}-32.png`, await icon(32, id)); out(`${W}app/${id}-256.png`, await icon(256, id)); out(`${W}app/${id}.svg`, src[`${id}-small`] + "\n"); }
for (const n of Object.keys(ART)) out(`${W}art/${n}.svg`, src[`art-${n}`] + "\n");

// README, stores and link previews
out("docs/images/logo.svg", src["default-crop"] + "\n");
out("docs/images/logo.png", await icon(512));
out("docs/images/social-preview.png", await png("social-preview", 1280, 640, true));
const F = "fastlane/metadata/android/en-US/images/";
out(F + "icon.png", await png("default-full", 512, 512, true));
out(F + "featureGraphic.png", await png("feature-graphic", 1024, 500, true));
out(F + "tvBanner.png", await png("tv-banner", 1280, 720, true));
await browser.close();
