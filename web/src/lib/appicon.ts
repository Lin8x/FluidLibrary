// Switching the app icon, each platform its own way: launcher aliases on Android, the window,
// taskbar and app-menu icon on the desktop, and the tab icon in a browser. The pictures are made by
// scripts/icons.sh. The choice belongs to this device, so it isn't synced.
import { invoke, kind } from "./platform";

/** Same list and order as design/icons/app.json (a test checks it). */
export const VARIANTS: [string, string][] = [["default", "Default"], ["dark", "Dark"], ["light", "Light"], ["minimal", "Minimal"], ["ocean", "Ocean"], ["forest", "Forest"], ["ruby", "Ruby"], ["plum", "Plum"]];
export const known = (id: unknown): string => (VARIANTS.some((v) => v[0] === id) ? (id as string) : "default");
/** Where the picture for a size is: a simpler drawing at 32 px and below. */
export const src = (id: string, px: number): string => `./icons/app/${known(id)}-${px <= 32 ? 32 : 256}.png`;

const linux = /Linux/i.test(navigator.userAgent) && kind === "desktop";
/** Linux app menus pick from fixed sizes; the other desktops scale the window icon themselves. */
const SIZES = linux ? [16, 22, 24, 32, 48, 64, 96, 128, 256] : [256];

async function drawn(id: string, size: number): Promise<{ size: number; data: string }> {
  const img = new Image();
  img.src = src(id, size);
  await img.decode();
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const x = c.getContext("2d")!;
  x.imageSmoothingQuality = "high";
  x.drawImage(img, 0, 0, size, size);
  return { size, data: c.toDataURL("image/png").split(",")[1] };
}

/** The icon the system shows now; undefined where only the page knows (a browser). */
export async function current(): Promise<string | undefined> {
  if (kind === "android") return known(await invoke<string>("plugin:flnative|app_icon", {}));
  if (kind === "desktop") return known(await invoke<string>("app_icon"));
  return undefined;
}

export async function set(id: string): Promise<void> {
  id = known(id);
  if (kind === "android") await invoke("plugin:flnative|app_icon", { id });
  else if (kind === "desktop") {
    const svg = linux ? await (await fetch(`./icons/app/${id}.svg`)).text() : "";
    await invoke("set_app_icon", { id, pngs: await Promise.all(SIZES.map((n) => drawn(id, n))), svg });
  } else tab(id);
}

/** The browser tab's icon. */
export function tab(id: string): void {
  if (kind !== "web") return;
  document.querySelectorAll('link[rel="icon"]').forEach((l) => l.remove());
  const add = (href: string, type: string) => document.head.append(Object.assign(document.createElement("link"), { rel: "icon", href, type }));
  if (known(id) === "default") {
    add("./icons/favicon.ico", "image/x-icon");
    add("./icons/favicon.svg", "image/svg+xml");
  } else add(src(id, 32), "image/png");
}
