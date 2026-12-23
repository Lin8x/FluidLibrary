// Everything the UI (src/app/*.js) uses from the platform and the core, in one place.
export { call, flush, bookFile, onWrite } from "./core";
export { readFile, addImported, coverFrom, colorsFor, ACCEPT, guessGenre, sha256 } from "./books";
export { openPdf, renderPage, pageText, reflow } from "./pdf";
export { storage, kind, isTauri, isAndroid, invoke, getJSON, openExternal, download, pickFiles, saveFiles, shareFiles, canShareFiles } from "./platform";
export * as sync from "./sync";
export * as updates from "./updates";
export * as voices from "./voices";
export * as translate from "./translate";
export * as reminders from "./reminders";
export * as online from "./online";
export * as appicon from "./appicon";
export const VERSION: string = __APP_VERSION__;
import qrcode from "qrcode-generator";
/** A QR code as an SVG string (black on white). */
export function qrSvg(text: string): string {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

/** A book in another format (EPUB, PDF, TXT, HTML), made on the device. Loaded only when used. */
export async function convertBook(b: import("./convert").ExportBook, f: import("./convert").ExportFormat): Promise<Uint8Array> {
  return (await import("./convert")).convert(b, f);
}
/** The reader's own PDF with their drawings, comments and bookmarks added (a copy). */
export async function annotatePdf(bytes: Uint8Array, o: Parameters<typeof import("./convert").annotatePdf>[1]): Promise<Uint8Array> {
  return (await import("./convert")).annotatePdf(bytes, o);
}
/** A stored-only zip, for .flbook files. */
export async function zipFiles(files: [string, Uint8Array][]): Promise<Uint8Array> {
  return (await import("./convert")).zip(files);
}
/** A PDF made from scanned pages (the scanner). Loaded only when used. */
export async function scanPdf(...a: Parameters<typeof import("./scan").scanPdf>): ReturnType<typeof import("./scan").scanPdf> {
  return (await import("./scan")).scanPdf(...a);
}
/** A PDF with scanned pages put in at a place. */
export async function insertScanPages(...a: Parameters<typeof import("./scan").insertPages>): ReturnType<typeof import("./scan").insertPages> {
  return (await import("./scan")).insertPages(...a);
}
