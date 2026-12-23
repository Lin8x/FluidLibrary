import { expect, test } from "vitest";
import page from "../../index.html?raw";
import tauri from "../../../apps/desktop/src-tauri/tauri.conf.json";

// The desktop app applies both policies: its own and the page's. If the page's leaves out Tauri's
// IPC addresses, saving falls back to a channel that can't carry raw bytes, and the app can't start.
test("the page lets the desktop app reach Tauri", () => {
  const connect = (csp: string) => csp.match(/connect-src ([^;]+)/)![1].split(" ").sort();
  const meta = page.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)![1];
  expect(connect(meta)).toEqual(connect(tauri.app.security.csp));
});
