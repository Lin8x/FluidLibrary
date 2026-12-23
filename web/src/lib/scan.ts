// PDFs made from scanned pages: a new book, or pages added to a PDF already in the library.
// Each page is a JPEG (already straightened and cleaned up in the scanner) placed on a PDF page.
// pdf-lib is loaded only when a scan is saved.

export interface ScanPage {
  jpg: Uint8Array;
  w: number;
  h: number;
}
export type PageSize = "scan" | "a4" | "letter" | "a5";

const PT: Record<Exclude<PageSize, "scan">, [number, number]> = { a4: [595.28, 841.89], letter: [612, 792], a5: [419.53, 595.28] };

/** Where a w×h picture goes on a page: the page size and the picture's box, centred and fitted. */
export function placePage(w: number, h: number, size: PageSize | [number, number]): { pw: number; ph: number; x: number; y: number; dw: number; dh: number } {
  const [pw, ph] = Array.isArray(size) ? size : size === "scan" ? [595.28, Math.round((595.28 * h) / w * 100) / 100] : PT[size];
  const s = Math.min(pw / w, ph / h), dw = w * s, dh = h * s;
  return { pw, ph, x: (pw - dw) / 2, y: (ph - dh) / 2, dw, dh };
}

async function lib() {
  return import("pdf-lib");
}

/** A new PDF from scanned pages. */
export async function scanPdf(pages: ScanPage[], o: { size: PageSize; title?: string; author?: string }): Promise<Uint8Array> {
  if (!pages.length) throw new Error("No pages to save");
  const { PDFDocument } = await lib();
  const doc = await PDFDocument.create();
  if (o.title) doc.setTitle(o.title);
  if (o.author) doc.setAuthor(o.author);
  doc.setProducer("FluidLibrary");
  doc.setCreator("FluidLibrary scanner");
  for (const p of pages) {
    const img = await doc.embedJpg(p.jpg), b = placePage(p.w, p.h, o.size);
    doc.addPage([b.pw, b.ph]).drawImage(img, { x: b.x, y: b.y, width: b.dw, height: b.dh });
  }
  return doc.save();
}

/** The same PDF with scanned pages put in before page index `at` (0 = the start, page count = the end).
 * New pages take the size of the page next to them, so they match the book. */
export async function insertPages(pdf: Uint8Array, pages: ScanPage[], at: number): Promise<{ bytes: Uint8Array; pages: number }> {
  const { PDFDocument } = await lib();
  const doc = await PDFDocument.load(pdf);
  const n = doc.getPageCount();
  at = Math.max(0, Math.min(n, Math.round(at)));
  let ref: [number, number] = [595.28, 841.89];
  if (n) {
    const { width, height } = doc.getPage(Math.min(n - 1, Math.max(0, at - 1))).getSize();
    ref = [width, height];
  }
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i], img = await doc.embedJpg(p.jpg), b = placePage(p.w, p.h, ref);
    doc.insertPage(at + i, [b.pw, b.ph]).drawImage(img, { x: b.x, y: b.y, width: b.dw, height: b.dh });
  }
  return { bytes: await doc.save(), pages: doc.getPageCount() };
}
