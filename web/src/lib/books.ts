// Importing book files: read, identify, pull out metadata and a cover, store the file.
import { fileHash, parseBook, sniff, call } from "./core";
import { storage } from "./platform";
import { pdfInfo } from "./pdf";

export interface Imported {
  name: string;
  size: number;
  hash: string;
  format: string;
  bytes: Uint8Array;
  duplicate: string | null;
  meta: {
    title: string;
    authors: string[];
    series: string | null;
    series_index: number | null;
    publisher: string;
    year: number | null;
    language: string;
    isbn: string;
    description: string;
    subjects: string[];
    words: number;
    pages: number;
    chapters: number[];
    toc: { title: string; chapter: number; anchor: string; depth: number }[];
    rtl: boolean;
    fixed: boolean;
    hasText: boolean;
    /** Damaged or cut-short file: parts of the book are missing. */
    incomplete?: boolean;
  };
  cover: string | null;
  colors: [string, string, string];
}

export const ACCEPT = ".flbook,.epub,.pdf,.docx,.doc,.cbz,.fb2,.zip,.txt,.md,.kepub,application/epub+zip,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword,application/octet-stream";

/** A small cover picture (data URL) and three colours for the spine, from image bytes. */
export async function coverFrom(blob: Blob): Promise<{ url: string; colors: [string, string, string] } | null> {
  try {
    const bmp = await createImageBitmap(blob);
    const h = Math.min(480, bmp.height);
    const w = Math.round((bmp.width / bmp.height) * h);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d")!;
    x.drawImage(bmp, 0, 0, w, h);
    bmp.close();
    const url = c.toDataURL("image/webp", 0.8).startsWith("data:image/webp") ? c.toDataURL("image/webp", 0.8) : c.toDataURL("image/jpeg", 0.82);
    return { url, colors: palette(x, w, h) };
  } catch {
    return null;
  }
}

const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
function lum(r: number, g: number, b: number) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Dominant dark and mid colours plus a readable text colour, for spines and placeholders. */
function palette(x: CanvasRenderingContext2D, w: number, h: number): [string, string, string] {
  const d = x.getImageData(0, 0, w, h).data;
  const buckets = new Map<number, [number, number, number, number]>();
  const step = Math.max(4, Math.floor((w * h) / 6000)) * 4;
  for (let i = 0; i < d.length; i += step) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const k = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const v = buckets.get(k) ?? [0, 0, 0, 0];
    v[0] += r; v[1] += g; v[2] += b; v[3]++;
    buckets.set(k, v);
  }
  const cols = [...buckets.values()].sort((a, b) => b[3] - a[3]).map((v) => [v[0] / v[3], v[1] / v[3], v[2] / v[3]] as [number, number, number]);
  const sat = (c: number[]) => Math.max(...c) - Math.min(...c);
  const main = cols.slice(0, 6).sort((a, b) => sat(b) - sat(a))[0] ?? [60, 70, 90];
  const dark = main.map((v) => v * (lum(...main) > 140 ? 0.55 : 0.8)) as [number, number, number];
  const mid = main;
  const text = lum(...dark) > 120 ? "#1a1a1a" : cols.find((c) => Math.abs(lum(...c) - lum(...dark)) > 110) ?? [245, 240, 230];
  return [hex(...dark), hex(...mid), typeof text === "string" ? text : hex(...text)];
}

/** Colours from a title, for books without a cover. */
export function colorsFor(seed: string): [string, string, string] {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = h % 360;
  const hsl = (l: number, s = 45) => `hsl(${hue} ${s}% ${l}%)`;
  return [hsl(24), hsl(38), hsl(88, 60)];
}

/** Read a file and work out what it is, without adding it yet. */
export async function sha256(bytes: Uint8Array): Promise<string> {
  if (!globalThis.crypto?.subtle) return fileHash(bytes); // plain-http web app: no WebCrypto there
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes as BufferSource));
  return Array.from(d, (x) => x.toString(16).padStart(2, "0")).join("");
}

export async function readFile(f: File): Promise<Imported> {
  const bytes = new Uint8Array(await f.arrayBuffer());
  // Hash and sniff a PDF outside WebAssembly: handing a big file to the core copies all of it
  // into WASM memory, which never shrinks again (and a 200 MB PDF doesn't need the core).
  const hash = await sha256(bytes);
  const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
  const kind = isPdf ? "pdf" : sniff(bytes, f.name);
  const duplicate = call<string | null>("find_file", { hash });
  let meta: Imported["meta"];
  let coverBlob: Blob | null = null;
  if (kind === "pdf") {
    const p = await pdfInfo(bytes);
    meta = {
      title: p.title || f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
      authors: p.authors,
      series: null,
      series_index: null,
      publisher: "",
      year: p.year ?? null,
      language: "",
      isbn: "",
      description: "",
      subjects: p.subjects,
      words: p.words,
      pages: p.pages,
      chapters: [],
      toc: [],
      rtl: false,
      fixed: true,
      hasText: p.hasText,
    };
    coverBlob = p.cover;
  } else {
    const { file, info } = parseBook(f.name, bytes);
    try {
      meta = {
        title: info.title,
        authors: info.authors,
        series: info.series ?? null,
        series_index: info.series_index ?? null,
        publisher: info.publisher,
        year: info.year ?? null,
        language: info.language,
        isbn: info.isbn,
        description: info.description,
        subjects: info.subjects,
        words: info.words,
        pages: info.format === "CBZ" ? info.chapters.length : Math.max(1, Math.round(info.words / 275)),
        chapters: info.chapters.map((c: any) => c.words),
        toc: info.toc,
        rtl: info.rtl,
        fixed: info.fixed_layout,
        hasText: info.format !== "CBZ",
        incomplete: !!info.incomplete,
      };
      if (info.cover) {
        try {
          coverBlob = new Blob([file.resource(info.cover) as BlobPart], { type: file.resourceType(info.cover) });
        } catch {
          coverBlob = null;
        }
      }
    } finally {
      file.free();
    }
  }
  const cov = coverBlob ? await coverFrom(coverBlob) : null;
  return {
    name: f.name,
    size: f.size,
    hash,
    format: kind === "pdf" ? "PDF" : kind.toUpperCase(),
    bytes,
    duplicate,
    meta,
    cover: cov?.url ?? null,
    colors: cov?.colors ?? colorsFor(meta.title + meta.authors.join()),
  };
}

/** Store the file and add the book. Returns its id. */
export async function addImported(imp: Imported, edits: Record<string, unknown> = {}): Promise<string> {
  await storage.saveBook(imp.hash, imp.bytes);
  const m = imp.meta;
  const book: Record<string, unknown> = {
    title: m.title,
    authors: m.authors,
    series: m.series,
    series_index: m.series_index,
    publisher: m.publisher,
    year: m.year,
    language: m.language,
    isbn: m.isbn,
    description: m.description,
    tags: m.subjects.map((s) => s.toLowerCase()).slice(0, 8),
    genre: guessGenre(m.subjects, imp.format),
    words: m.words,
    pages: m.pages,
    chapters: m.chapters,
    toc: m.toc,
    rtl: m.rtl,
    fixed: m.fixed,
    has_text: m.hasText,
    ...(m.incomplete ? { incomplete: true } : {}),
    format: imp.format,
    size: imp.size,
    name: imp.name,
    cover: imp.cover,
    colors: imp.colors,
    src: "From the book file",
    ...edits,
  };
  const r = call<{ id: string; duplicate: boolean }>("add_book", { hash: imp.hash, book });
  return r.id;
}

const GENRES: [RegExp, string][] = [
  [/manga|comic|graphic/i, "Comics"],
  [/fantasy/i, "Fantasy"],
  [/science fiction|sci-fi|sf\b/i, "Science fiction"],
  [/mystery|crime|detective|thriller/i, "Mystery"],
  [/romance|love/i, "Romance"],
  [/cook|recipe|baking|food/i, "Cooking"],
  [/child|juvenile|kids/i, "Kids"],
  [/poetry|poems/i, "Poetry"],
  [/history|biography|memoir|science|essay|nonfiction|non-fiction/i, "Nonfiction"],
  [/fiction|literary|novel/i, "Fiction"],
];
export function guessGenre(subjects: string[], format: string): string {
  if (format === "CBZ") return "Comics";
  const s = subjects.join(" ");
  return GENRES.find(([r]) => r.test(s))?.[1] ?? "Uncategorized";
}
