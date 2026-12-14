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
