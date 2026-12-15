// Everything the UI (src/app/*.js) uses from the platform and the core, in one place.
export { call, flush, bookFile, onWrite } from "./core";
export { readFile, addImported, coverFrom, colorsFor, ACCEPT, guessGenre } from "./books";
export { openPdf, renderPage, pageText, reflow } from "./pdf";
export { storage, kind, isTauri, isAndroid, invoke, getJSON, openExternal, download, pickFiles, saveFiles, shareFiles, canShareFiles } from "./platform";
export * as sync from "./sync";
export * as updates from "./updates";
export * as voices from "./voices";
export const VERSION: string = __APP_VERSION__;
import qrcode from "qrcode-generator";
/** A QR code as an SVG string (black on white). */
export function qrSvg(text: string): string {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
