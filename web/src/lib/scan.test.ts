import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { insertPages, placePage, scanPdf } from "./scan";

// The smallest valid baseline JPEG: one 1×1 grey pixel.
const JPG = Uint8Array.from(atob(
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgICAgMCAgIDAwMDBAYEBAQEBAgGBgUGCQgKCgkICQkKDA8MCgsOCwkJDRENDg8QEBEQCgwSExIQEw8QEBD/yQALCAABAAEBAREA/8wABgAQEAX/2gAIAQEAAD8A0s8g/9k=",
), (c) => c.charCodeAt(0));
const page = (w: number, h: number) => ({ jpg: JPG, w, h });

describe("scanned PDFs", () => {
  it("fits a picture inside the page, centred", () => {
    const b = placePage(1000, 2000, "a4");
    expect(b.pw).toBeCloseTo(595.28);
    expect(b.dh).toBeCloseTo(841.89);
    expect(b.dw).toBeCloseTo(420.95, 1);
    expect(b.x).toBeCloseTo((595.28 - b.dw) / 2);
    const s = placePage(1000, 1500, "scan");
    expect(s.ph / s.pw).toBeCloseTo(1.5, 2);
    expect(s.x).toBeCloseTo(0);
  });

  it("makes a PDF with one page per scan, title and author", async () => {
    const bytes = await scanPdf([page(10, 14), page(10, 14), page(14, 10)], { size: "letter", title: "My book", author: "A. Writer" });
    const doc = await PDFDocument.load(bytes);
    expect(doc.getPageCount()).toBe(3);
    expect(doc.getTitle()).toBe("My book");
    expect(doc.getAuthor()).toBe("A. Writer");
    expect(doc.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
  });

  it("refuses to make an empty PDF", async () => {
    await expect(scanPdf([], { size: "scan" })).rejects.toThrow();
  });

  it("puts new pages at the start, the middle or the end, sized like their neighbour", async () => {
    const base = await PDFDocument.create();
    base.addPage([300, 400]);
    base.addPage([300, 400]);
    const orig = await base.save();
    for (const [at, want] of [[0, 0], [1, 1], [2, 2], [99, 2], [-5, 0]] as const) {
      const r = await insertPages(orig, [page(10, 10)], at);
      expect(r.pages).toBe(3);
      const doc = await PDFDocument.load(r.bytes);
      expect(doc.getPage(want).getSize()).toEqual({ width: 300, height: 400 });
    }
  });
});
