import { beforeAll, expect, test, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import app from "../../../design/icons/app.json";

let icons: typeof import("./appicon");
beforeAll(async () => {
  vi.stubGlobal("navigator", { userAgent: "", platform: "", maxTouchPoints: 0 });
  icons = await import("./appicon");
});
const pub = (p: string) => new URL("../../public/" + p.replace(/^\.\//, ""), import.meta.url);

test("the picker offers exactly the icons scripts/icons.sh exports", () => {
  expect(icons.VARIANTS).toEqual(app.variants.map((v) => [v.id, v.name]));
  for (const [id] of icons.VARIANTS)
    for (const px of [16, 256]) expect(existsSync(pub(icons.src(id, px))), icons.src(id, px)).toBe(true);
});

test("an icon this version doesn't know falls back to the default", () => {
  expect(icons.known("gone")).toBe("default");
  expect(icons.known(undefined)).toBe("default");
});

test("every Android icon has its files", () => {
  const res = new URL("../../../apps/desktop/src-tauri/icons/android/", import.meta.url);
  for (const [id] of icons.VARIANTS) {
    const xml = readFileSync(new URL(`mipmap-anydpi-v26/${id === "default" ? "ic_launcher" : "ic_app_" + id}.xml`, res), "utf8");
    const used = [...xml.matchAll(/@mipmap\/(\w+)/g)].map((m) => m[1]);
    expect(used).toHaveLength(3);
    for (const f of used) expect(existsSync(new URL(`mipmap-xxhdpi/${f}.png`, res)), f).toBe(true);
  }
});
