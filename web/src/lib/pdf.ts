// PDFs, through pdf.js (loaded only when a PDF is opened or imported).
// The legacy build: the modern one needs a very new browser engine (Promise.try and friends), so on
// an older Android System WebView it couldn't start its worker and pages came out blank or black.
let lib: Promise<typeof import("pdfjs-dist")> | undefined;

export function pdfjs() {
  lib ??= import("pdfjs-dist/legacy/build/pdf.mjs").then((m: any) => {
    m.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).href;
    return m;
  });
  return lib;
}

// Android's WebView turns images with see-through parts black when pdf.js builds them on an
// OffscreenCanvas in its worker, or decodes them with ImageDecoder; draw them the plain way there.
const isAndroid = /Android/i.test(navigator.userAgent);
const DOC_OPTS = {
  enableXfa: false,
  ...(isAndroid ? { isOffscreenCanvasSupported: false, isImageDecoderSupported: false } : {}),
};

const docs = new Map<string, Promise<any>>();
/** Open a PDF from its bytes (cached by hash). */
export async function openPdf(hash: string, bytes: () => Promise<Uint8Array>): Promise<any> {
  let d = docs.get(hash);
  if (!d) {
    d = pdfjs().then(async (m) => m.getDocument({ data: await bytes(), ...DOC_OPTS } as any).promise);
    docs.set(hash, d);
    if (docs.size > 2) {
      const [k, v] = docs.entries().next().value!;
      docs.delete(k);
      v.then((x: any) => (x.loadingTask ?? x).destroy()).catch(() => {});
    }
  }
  return d;
}

/** Draw page `n` (1-based) into a canvas `width` CSS pixels wide. */
export async function renderPage(doc: any, n: number, canvas: HTMLCanvasElement, width: number): Promise<void> {
  const page = await doc.getPage(n);
  const vp1 = page.getViewport({ scale: 1 });
  const dpr = Math.min(devicePixelRatio || 1, 2.5);
  const scale = (width / vp1.width) * dpr;
  const vp = page.getViewport({ scale });
  canvas.width = Math.floor(vp.width);
  canvas.height = Math.floor(vp.height);
  canvas.style.width = width + "px";
  canvas.style.height = vp.height / dpr + "px";
  await page.render({ canvasContext: canvas.getContext("2d")!, viewport: vp, canvas }).promise;
}

/** The page's text as paragraphs (empty for scanned pages with no text layer). */
export async function pageText(doc: any, n: number): Promise<string[]> {
  const page = await doc.getPage(n);
  const tc = await page.getTextContent();
  const paras: string[] = [];
  let cur = "";
  let lastY: number | null = null;
  let lastH = 10;
  for (const it of tc.items as any[]) {
    if (typeof it.str !== "string") continue;
    const y = it.transform?.[5] ?? 0;
    const h = Math.abs(it.transform?.[3] ?? 10) || 10;
    if (lastY !== null && Math.abs(lastY - y) > h * 1.9 && cur.trim()) {
      paras.push(cur.trim());
      cur = "";
    }
    cur += it.str + (it.hasEOL ? " " : "");
    if (it.str.trim()) {
      lastY = y;
      lastH = h;
    }
  }
  void lastH;
  if (cur.trim()) paras.push(cur.trim());
  return paras.map((p) => p.replace(/(\w)- (\w)/g, "$1$2").replace(/\s+/g, " "));
}

/** Title, author, page count, whether it has text, and a cover picture. */
export async function pdfInfo(bytes: Uint8Array): Promise<{ title: string; authors: string[]; pages: number; hasText: boolean; cover: Blob | null; words: number; year?: number; subjects: string[] }> {
  const m = await pdfjs();
  const task = m.getDocument({ data: bytes.slice(), ...DOC_OPTS } as any);
  const doc = await task.promise;
  try {
    const meta: any = await doc.getMetadata().catch(() => ({}));
    const info = meta?.info ?? {};
    let words = 0;
    let textPages = 0;
    const probe = Math.min(doc.numPages, 4);
    for (let i = 1; i <= probe; i++) {
      const t = (await pageText(doc, i)).join(" ");
      const w = t.split(/\s+/).filter(Boolean).length;
      words += w;
      if (w > 20) textPages++;
    }
    const canvas = document.createElement("canvas");
    await renderPage(doc, 1, canvas, 360);
    const cover = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    const d = String(info.CreationDate ?? "");
    return {
      title: String(info.Title ?? "").trim(),
      authors: String(info.Author ?? "").split(/[;&]| and /).map((s) => s.trim()).filter(Boolean),
      pages: doc.numPages,
      hasText: textPages > 0,
      cover,
      words: Math.round((words / probe) * doc.numPages),
      year: /D:(\d{4})/.test(d) ? Number(d.slice(2, 6)) : undefined,
      subjects: String(info.Keywords ?? "").split(/[,;]/).map((s) => s.trim()).filter(Boolean).slice(0, 8),
    };
  } finally {
    void task.destroy();
  }
}

// ---------- reflow ----------
// Turns PDF pages into readable text blocks: lines are rebuilt from the text items, running
// headers, footers and page numbers are dropped, larger type becomes headings, and a paragraph
// that runs on over a page break (or a line-end hyphen) is joined back together.

export interface Block {
  /** heading, paragraph, centred line(s) as set by the author, list item, scene break, footnote */
  kind: "h" | "p" | "c" | "li" | "hr" | "note";
  text: string;
  /** 1-based page the block starts on. */
  page: number;
}

interface Line {
  text: string;
  y: number;
  x0: number;
  x1: number;
  size: number;
}

async function pageLines(doc: any, n: number): Promise<{ lines: Line[]; h: number; w: number }> {
  const page = await doc.getPage(n);
  const vp = page.getViewport({ scale: 1 });
  const tc = await page.getTextContent();
  const lines: Line[] = [];
  let cur: Line | null = null;
  for (const it of tc.items as any[]) {
    if (typeof it.str !== "string") continue;
    const t = it.transform || [1, 0, 0, 10, 0, 0];
    const size = Math.hypot(t[2], t[3]) || 10;
    const x = t[4], y = t[5], w = it.width || 0;
    if (!it.str.trim()) {
      if (cur && it.hasEOL) cur.text += " ";
      else if (cur && it.str) cur.text += " ";
      continue;
    }
    if (cur && Math.abs(cur.y - y) < size * 0.5 && x >= cur.x0 - 2) {
      // same line: add a space when there's a visible gap between the pieces
      if (x - cur.x1 > size * 0.15 && !/\s$/.test(cur.text)) cur.text += " ";
      cur.text += it.str;
      cur.x1 = Math.max(cur.x1, x + w);
      cur.size = Math.max(cur.size, size);
    } else {
      if (cur) lines.push(cur);
      cur = { text: it.str, y, x0: x, x1: x + w, size };
    }
  }
  if (cur) lines.push(cur);
  lines.forEach((l) => (l.text = l.text.replace(/\s+/g, " ").trim()));
  return { lines: lines.filter((l) => l.text), h: vp.height, w: vp.width };
}

const norm = (s: string) => s.toLowerCase().replace(/\d+/g, "#").replace(/\s+/g, " ").trim();
const isPageNo = (s: string) => /^(page\s*)?[\divxlcm]{1,6}(\s*(of|\/)\s*\d+)?$/i.test(s.trim()) || /^[-–—\s]*\d{1,4}[-–—\s]*$/.test(s);

export async function reflow(doc: any, from: number, to: number): Promise<Block[]> {
  // Look a little beyond the range so repeated headers are recognised even in short ranges.
  const lo = Math.max(1, from - 2), hi = Math.min(doc.numPages, to + 2);
  const pages = new Map<number, { lines: Line[]; h: number; w: number }>();
  for (let n = lo; n <= hi; n++) pages.set(n, await pageLines(doc, n).catch(() => ({ lines: [], h: 792, w: 612 })));
  // Running headers and footers: the same text (numbers aside) at the top or bottom of several pages.
  const edgeCount = new Map<string, number>();
  for (const { lines, h } of pages.values()) {
    for (const l of lines) if (l.y > h * 0.9 || l.y < h * 0.1) edgeCount.set(norm(l.text), (edgeCount.get(norm(l.text)) || 0) + 1);
  }
  const repeat = Math.min(3, Math.max(2, Math.floor(pages.size / 2)));
  const sizes: number[] = [];
  const kept = new Map<number, { lines: Line[]; h: number; w: number }>();
  for (let n = from; n <= to; n++) {
    const pg = pages.get(n)!;
    const lines = pg.lines.filter((l) => {
      const edge = l.y > pg.h * 0.9 || l.y < pg.h * 0.1;
      return !(edge && (isPageNo(l.text) || (edgeCount.get(norm(l.text)) || 0) >= repeat));
    });
    lines.forEach((l) => { for (let i = 0; i < Math.min(l.text.length, 200); i += 20) sizes.push(l.size); });
    kept.set(n, { ...pg, lines });
  }
  sizes.sort((a, b) => a - b);
  const body = sizes[Math.floor(sizes.length / 2)] || 10;

  const out: Block[] = [];
  let open: Block | null = null; // the paragraph being built (may continue onto the next page)
  const endsSentence = (s: string) => /[.!?…:;"”’)\]]$/.test(s);
  const add = (b: Block, text: string) => {
    if (/[A-Za-z]-$/.test(b.text) && /^[a-z]/.test(text)) b.text = b.text.slice(0, -1) + text; // re-join a hyphenated word
    else b.text += (b.text ? " " : "") + text;
  };
  const notes: Block[] = []; // footnotes, gathered and set after the text of their page range
  const SCENE = /^(\*\s*){1,5}$|^[#~•·◆◇❧⁂✱✦*]+(\s*[#~•·◆◇❧⁂✱✦*]+)*$/;
  const BULLET = /^([•●▪◦‣–—-]|\(?\d{1,3}[.)]|\(?[a-z][.)])\s+\S/;
  for (let n = from; n <= to; n++) {
    const { lines } = kept.get(n)!;
    if (!lines.length) continue;
    const left = Math.min(...lines.filter((l) => l.size <= body * 1.1).map((l) => l.x0).concat([lines[0].x0]));
    const right = Math.max(...lines.map((l) => l.x1));
    const mid = (left + right) / 2, width = right - left;
    const gaps = lines.slice(1).map((l, i) => lines[i].y - l.y).filter((g) => g > 0).sort((a, b) => a - b);
    const lead = gaps[Math.floor(gaps.length / 2)] || body * 1.3;
    // Footnotes: small type below the last body-size line of the page.
    const lastBody = Math.max(-1, ...lines.map((l, i) => (l.size > body * 0.88 ? i : -1)));
    let prev: Line | null = null;
    lines.forEach((l, i) => {
      const t = l.text;
      if (i > lastBody && lastBody >= 0 && l.size < body * 0.88) {
        const last = notes[notes.length - 1];
        if (last && last.page === n && !/^(\d{1,3}|[*†‡§])\s/.test(t)) add(last, t);
        else notes.push({ kind: "note", text: t, page: n });
        return;
      }
      if (SCENE.test(t)) { open = null; out.push({ kind: "hr", text: "*", page: n }); prev = l; return; }
      const heading = l.size >= body * 1.22 && t.length < 140;
      if (heading) {
        if (out.length && out[out.length - 1].kind === "h" && prev && prev.size >= body * 1.22 && prev.y - l.y < l.size * 2.2) add(out[out.length - 1], t);
        else { open = null; out.push({ kind: "h", text: t, page: n }); }
        prev = l;
        return;
      }
      // A short line set in the middle of the measure (title pages, epigraphs, dedications, verse
      // attributions) stays centred and on its own line, as the author set it.
      const lw = l.x1 - l.x0;
      const centred = lw < width * 0.75 && Math.abs((l.x0 + l.x1) / 2 - mid) < width * 0.06 && l.x0 > left + body * 1.5;
      if (centred) {
        const last = out[out.length - 1];
        if (last && last.kind === "c" && prev && prev.y - l.y < lead * 1.45 && open === last) add(last, "\n" + t);
        else { open = { kind: "c", text: t, page: n }; out.push(open); }
        prev = l;
        return;
      }
      if (BULLET.test(t) && l.x0 < left + width * 0.3) { open = { kind: "li", text: t, page: n }; out.push(open); prev = l; return; }
      let newPara = !open || open.kind === "c";
      if (open && open.kind !== "c" && prev) {
        const gap = prev.y - l.y;
        // a first-line indent: further in than the line before (so a whole indented block, like a list, isn't split line by line)
        const indented = l.x0 > prev.x0 + body * 0.8 && l.x0 < left + width * 0.3;
        // the line before stopped short: the end of a paragraph, or one line of a contents list or verse
        const shortPrev = (prev.x1 < right - width * 0.15 && endsSentence(prev.text)) || prev.x1 < right - width * 0.35;
        if (prev.size >= body * 1.22 || gap > lead * 1.45 || gap < -lead || indented || shortPrev) newPara = true;
        // a list item's wrapped lines hang under its text: keep them in the item
        if (open.kind === "li" && gap <= lead * 1.45) newPara = false;
      } else if (open && open.kind !== "c" && !prev) {
        // first line of a new page: carry on the paragraph unless the last one clearly ended
        const startsNew = /^[A-Z“"‘'(]/.test(t) && endsSentence(open.text) && l.x0 > left + body * 0.8;
        newPara = startsNew;
      }
      if (newPara) { open = { kind: "p", text: "", page: n }; out.push(open); }
      add(open!, t);
      prev = l;
    });
  }
  out.push(...notes);
  const smart = (s: string) =>
    s
      .replace(/(^|[\s(\[{\u2014\u2013-])"/g, "$1\u201c").replace(/"/g, "\u201d")
      .replace(/(^|[\s(\[{\u2014\u2013-])'/g, "$1\u2018").replace(/'/g, "\u2019")
      .replace(/\s?---?\s?/g, "\u2014").replace(/\.\s?\.\s?\./g, "\u2026");
  out.forEach((b) => (b.text = smart(b.text)));
  return out.filter((b) => b.text.trim());
}
