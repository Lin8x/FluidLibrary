import { defineConfig, type Plugin } from "vite";
import { readFileSync, readdirSync } from "node:fs";

// The one place the version lives: [workspace.package] in the root Cargo.toml.
const version = /\[workspace\.package\][^[]*?version\s*=\s*"([^"]+)"/.exec(readFileSync(new URL("../Cargo.toml", import.meta.url), "utf8"))![1];

/** Emits sw.js with the list of built files to precache, so the app works offline. */
function serviceWorker(): Plugin {
  return {
    name: "fl-service-worker",
    apply: "build",
    generateBundle(_, bundle) {
      const files = Object.keys(bundle).filter((f) => !f.endsWith(".map"));
      // The pictures the app itself shows, so they work offline too.
      for (const d of ["icons/app", "icons/art"]) files.push(...readdirSync(new URL(`./public/${d}/`, import.meta.url)).map((f) => `${d}/${f}`));
      const src = readFileSync(new URL("./src/sw.js", import.meta.url), "utf8")
        .replace("__VERSION__", version)
        .replace("__FILES__", JSON.stringify(["./", ...files.map((f) => "./" + f)]));
      this.emitFile({ type: "asset", fileName: "sw.js", source: src });
    },
  };
}

/**
 * The UI lives in src/app/NN-*.js, plain script parts that share one scope (the same
 * structure as the approved mockup). This joins them into one module with a start() function.
 */
function appParts(): Plugin {
  const dir = new URL("./src/app/", import.meta.url);
  const id = "virtual:fl-app";
  return {
    name: "fl-app-parts",
    resolveId: (s) => (s === id ? "\0" + id : undefined),
    load(s) {
      if (s !== "\0" + id) return;
      const parts = readdirSync(dir).filter((f) => /^\d\d-.*\.js$/.test(f)).sort();
      parts.forEach((f) => this.addWatchFile(new URL(f, dir).pathname));
      const body = parts.map((f) => `// ---- ${f} ----\n` + readFileSync(new URL(f, dir), "utf8")).join("\n");
      return `import * as API from "/src/lib/api.ts";\nexport function start() {\n${body}\n}\n`;
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [appParts(), serviceWorker()],
  define: { __APP_VERSION__: JSON.stringify(version) },
  clearScreen: false,
  server: { port: 5173, strictPort: true },
  build: { target: "es2022", sourcemap: false, assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
  test: { environment: "node" },
} as any);
