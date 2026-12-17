/* ---------- round 11: scan a print book with the camera ---------- */
// Photograph the pages of a print book (one page, or both pages of an open book at once), drag the
// corners to the page edges, and FluidLibrary straightens and cleans up each page and saves them as a
// PDF book. Edges never snap by themselves: "Find edges" does it on request, only after a photo is taken.
// A scan in progress is saved on the device after every change and can be picked up later from Add books.
// Mockup: the camera shows a made-up page on a made-up table; "Use this device's camera" and
// "Import photos" work with real pictures, and the straightening, filters and PDF are real.
Object.assign(P, {
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  flash: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  flashoff: '<path d="M13 2l-2.2 3.3M9 8l-4 6h6l-1 8 3.6-5.4M15.3 12.4L19 10h-4.6M3 3l18 18"/>',
  rot: '<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>',
  photos: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
  corners: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><circle cx="4" cy="4" r="1"/><circle cx="20" cy="20" r="1"/>',
  spread: '<path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14"/>',
  page1: '<path d="M6 3h9l4 4v14H6zM15 3v4h4"/>',
  drag: '<circle cx="9" cy="6" r="1.3"/><circle cx="15" cy="6" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="18" r="1.3"/><circle cx="15" cy="18" r="1.3"/>',
  batch: '<rect x="8" y="3" width="12" height="15" rx="1.5"/><path d="M5 6v14a1 1 0 0 0 1 1h10"/>',
  filt: '<circle cx="9" cy="9" r="5.5"/><circle cx="15" cy="15" r="5.5"/>',
});

S.scans = [];
const SCN = {el: null, d: null, view: 'cam', two: false, k: 0, scene: null, stream: null, crop: null, cur: 0, ins: null, rep: null, batch: false, flash: 'auto', img: new Map(), px: new Map()};
const SCAN_FILTERS = [['orig', 'Original'], ['auto', 'Auto color'], ['clean', 'Clean page'], ['gray', 'Grayscale'], ['bw', 'Black & white']];

/* ---- saving scans in progress (IndexedDB, so photos fit) ---- */
const scanDB = (() => {
  let db = null;
  const open = () => db || (db = new Promise((res, rej) => { const r = indexedDB.open('fl2-scans', 1); r.onupgradeneeded = () => r.result.createObjectStore('d'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = (m, f) => open().then(x => new Promise((res, rej) => { const t = x.transaction('d', m), q = f(t.objectStore('d')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  return {all: () => tx('readonly', s => s.getAll()), put: v => tx('readwrite', s => s.put(v, v.id)), del: id => tx('readwrite', s => s.delete(id))};
})();
try { scanDB.all().then(v => { S.scans = (v || []).filter(d => d.pages && d.pages.length); }).catch(() => {}); } catch {}
let scanSaveT = 0;
function scanSave() {
  const d = SCN.d; if (!d) return; d.at = Date.now();
  if (!S.scans.includes(d)) S.scans.push(d);
  scanStatus('Saving…'); clearTimeout(scanSaveT);
  scanSaveT = setTimeout(() => { try { scanDB.put(d).then(() => scanStatus('Saved on this device'), () => scanStatus('Kept until you close the app')); } catch { scanStatus('Kept until you close the app'); } }, 300);
}
function scanStatus(t) { const s = SCN.el && $('#scsaved', SCN.el); if (s) s.textContent = t; }
function scanDrop(d) { S.scans = S.scans.filter(x => x !== d); try { scanDB.del(d.id).catch(() => {}); } catch {} }
const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };

/* ---- image helpers: load, pixels, perspective warp, filters ---- */
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function scImg(src) {
  if (SCN.img.has(src)) return SCN.img.get(src);
  const p = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); SCN.img.set(src, p); return p;
}
async function scPixels(pid) {
  if (SCN.px.has(pid)) return SCN.px.get(pid);
  const im = await scImg(SCN.d.photos[pid]), c = mkCanvas(im.naturalWidth, im.naturalHeight), x = c.getContext('2d'); x.drawImage(im, 0, 0);
  const v = x.getImageData(0, 0, c.width, c.height); SCN.px.set(pid, v); return v;
}
// Unit square -> quad (tl, tr, br, bl), Heckbert's closed form. Returns [a,b,c,d,e,f,g,h].
function sqToQuad(q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
}
function inv3(m) {
  const [a, b, c, d, e, f, g, h] = m, i = 1, A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C || 1e-12;
  return [A, -(b * i - c * h), b * f - c * e, B, a * i - c * g, -(a * f - c * d), C, -(a * h - b * g), a * e - b * d].map(v => v / det);
}
// Straighten: out pixel -> (u,v) -> source point, bilinear.
function warpOut(src, q, W, H) {
  const out = new ImageData(W, H), o = out.data, s = src.data, sw = src.width, sh = src.height, [a, b, c, d, e, f, g, h] = sqToQuad(q);
  for (let y = 0; y < H; y++) {
    const v = (y + .5) / H;
    for (let x = 0; x < W; x++) {
      const u = (x + .5) / W, w = g * u + h * v + 1, X = Math.min(sw - 1.001, Math.max(0, (a * u + b * v + c) / w - .5)), Y = Math.min(sh - 1.001, Math.max(0, (d * u + e * v + f) / w - .5));
      const x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, i0 = (y0 * sw + x0) * 4, i1 = i0 + sw * 4, k = (y * W + x) * 4;
      for (let ch = 0; ch < 3; ch++) o[k + ch] = (s[i0 + ch] * (1 - fx) + s[i0 + 4 + ch] * fx) * (1 - fy) + (s[i1 + ch] * (1 - fx) + s[i1 + 4 + ch] * fx) * fy;
      o[k + 3] = 255;
    }
  }
  return out;
}
// Draw a flat page into a quad of a canvas (used to make the mockup's pretend photos).
function warpInto(dst, page, q) {
  const xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.max(0, Math.floor(Math.min(...xs))), y0 = Math.max(0, Math.floor(Math.min(...ys)));
  const x1 = Math.min(dst.width, Math.ceil(Math.max(...xs))), y1 = Math.min(dst.height, Math.ceil(Math.max(...ys))), W = x1 - x0, H = y1 - y0;
  const dx = dst.getContext('2d'), D = dx.getImageData(x0, y0, W, H), dd = D.data, sp = page.getContext('2d').getImageData(0, 0, page.width, page.height), s = sp.data, pw = page.width, ph = page.height;
  const [A, B, C, Dm, E, F, G, Hm, I] = inv3(sqToQuad(q));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const X = x + x0 + .5, Y = y + y0 + .5, w = G * X + Hm * Y + I, u = (A * X + B * Y + C) / w, v = (Dm * X + E * Y + F) / w;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
    const si = ((v * ph | 0) * pw + (u * pw | 0)) * 4, k = (y * W + x) * 4; dd[k] = s[si]; dd[k + 1] = s[si + 1]; dd[k + 2] = s[si + 2]; dd[k + 3] = 255;
  }
  dx.putImageData(D, x0, y0);
}
// Background light, estimated by shrinking the page (text disappears), then blown back up.
function bgLight(c) {
  const sm = mkCanvas(Math.max(2, c.width >> 5), Math.max(2, c.height >> 5)), sx = sm.getContext('2d'); sx.imageSmoothingQuality = 'high';
  // take the brightest of a few shifted copies so dark text doesn't pull the estimate down
  sx.drawImage(c, 0, 0, sm.width, sm.height); const big = mkCanvas(c.width, c.height), bx = big.getContext('2d'); bx.filter = 'blur(6px)'; bx.drawImage(sm, 0, 0, big.width, big.height);
  return bx.getImageData(0, 0, big.width, big.height).data;
}
function scFilter(c, f) {
  if (f === 'orig') return c;
  const x = c.getContext('2d'), im = x.getImageData(0, 0, c.width, c.height), p = im.data, n = p.length;
  if (f === 'auto') {
    for (let ch = 0; ch < 3; ch++) {
      const hst = new Uint32Array(256); for (let i = ch; i < n; i += 4) hst[p[i]]++;
      const tot = n / 4; let lo = 0, hi = 255, acc = 0; while (lo < 255 && (acc += hst[lo]) < tot * .01) lo++; acc = 0; while (hi > 0 && (acc += hst[hi]) < tot * .01) hi--;
      const sc = 255 / Math.max(1, hi - lo); for (let i = ch; i < n; i += 4) p[i] = Math.pow(Math.min(1, Math.max(0, (p[i] - lo) * sc / 255)), .92) * 255;
    }
  } else {
    const bg = bgLight(c);
    for (let i = 0; i < n; i += 4) {
      let r = Math.min(255, p[i] / Math.max(40, bg[i]) * 248), g = Math.min(255, p[i + 1] / Math.max(40, bg[i + 1]) * 248), b = Math.min(255, p[i + 2] / Math.max(40, bg[i + 2]) * 248);
      if (f !== 'clean') { const l = .3 * r + .59 * g + .11 * b; r = g = b = f === 'bw' ? (l > 175 ? 255 : 0) : Math.min(255, Math.max(0, (l - 128) * 1.15 + 140)); }
      else { r = Math.max(0, (r - 128) * 1.12 + 136); g = Math.max(0, (g - 128) * 1.12 + 136); b = Math.max(0, (b - 128) * 1.12 + 136); }
      p[i] = r; p[i + 1] = g; p[i + 2] = b;
    }
  }
  x.putImageData(im, 0, 0); return c;
}
function scRotate(c, rot) {
  if (!rot) return c; const o = rot % 180 ? mkCanvas(c.height, c.width) : mkCanvas(c.width, c.height), x = o.getContext('2d');
  x.translate(o.width / 2, o.height / 2); x.rotate(rot * Math.PI / 180); x.drawImage(c, -c.width / 2, -c.height / 2); return o;
}
// Straighten, clean up and turn one page. max limits the long side (small for filter previews).
async function scRender(p, filt, max = 1600) {
  const src = await scPixels(p.pid), W0 = src.width, H0 = src.height;
  // pull the corners in a hair, so the table at the very edge doesn't leave a dotted border
  const cx = p.q.reduce((s, v) => s + v[0], 0) / 4, cy = p.q.reduce((s, v) => s + v[1], 0) / 4, q = p.q.map(([x, y]) => [(x + (cx - x) * .012) * W0, (y + (cy - y) * .012) * H0]);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let w = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2, h = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2;
  const s = Math.min(1, max / Math.max(w, h)); w = Math.max(8, Math.round(w * s)); h = Math.max(8, Math.round(h * s));
  const c = mkCanvas(w, h); c.getContext('2d').putImageData(warpOut(src, q, w, h), 0, 0);
  return scRotate(scFilter(c, filt), p.rot || 0);
}
async function scProcess(p) {
  const c = await scRender(p, p.filt); p.out = c.toDataURL('image/jpeg', .85); p.ow = c.width; p.oh = c.height;
  if (SCN.el) { $$(`[data-scpg="${p.id}"]`, SCN.el).forEach(i => { i.src = p.out; }); }
  return p;
}

/* ---- finding the page edges, only when asked ---- */
async function scFindEdges(pid, two) {
  const im = await scImg(SCN.d.photos[pid]), k = 180 / Math.max(im.naturalWidth, im.naturalHeight), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k);
  const c = mkCanvas(w, h), x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); const p = x.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
  const hst = new Uint32Array(256); for (let i = 0; i < w * h; i++) { g[i] = .3 * p[i * 4] + .59 * p[i * 4 + 1] + .11 * p[i * 4 + 2]; hst[g[i]]++; }
  // Otsu threshold: paper is brighter than what it lies on
  let sum = 0; for (let i = 0; i < 256; i++) sum += i * hst[i]; let sB = 0, wB = 0, best = 0, th = 128;
  for (let t = 0; t < 256; t++) { wB += hst[t]; if (!wB) continue; const wF = w * h - wB; if (!wF) break; sB += t * hst[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) ** 2; if (v > best) { best = v; th = t; } }
  const seen = new Uint8Array(w * h); let bestSet = null;
  for (let s = 0; s < w * h; s++) {
    if (seen[s] || g[s] <= th) continue; const st = [s], set = []; seen[s] = 1;
    while (st.length) { const i = st.pop(); set.push(i); const X = i % w, Y = (i / w) | 0; for (const j of [X > 0 ? i - 1 : -1, X < w - 1 ? i + 1 : -1, Y > 0 ? i - w : -1, Y < h - 1 ? i + w : -1]) if (j >= 0 && !seen[j] && g[j] > th) { seen[j] = 1; st.push(j); } }
    if (!bestSet || set.length > bestSet.length) bestSet = set;
  }
  if (!bestSet || bestSet.length < w * h * .08) return null;
  let tl, tr, br, bl, a = 1e9, b = -1e9, cc = -1e9, dd = 1e9;
  for (const i of bestSet) { const X = i % w, Y = (i / w) | 0; if (X + Y < a) { a = X + Y; tl = [X, Y]; } if (X + Y > b) { b = X + Y; br = [X, Y]; } if (X - Y > cc) { cc = X - Y; tr = [X, Y]; } if (X - Y < dd) { dd = X - Y; bl = [X, Y]; } }
  const n = ([X, Y]) => [(X + .5) / w, (Y + .5) / h], out = {tl: n(tl), tr: n(tr), br: n(br), bl: n(bl)};
  if (two) {
    // the fold is the darkest column in the middle third of the page
    const inSet = new Uint8Array(w * h); bestSet.forEach(i => { inSet[i] = 1; }); let gx = Math.round((tl[0] + tr[0]) / 2), low = 1e9;
    const x0 = Math.round(tl[0] + (tr[0] - tl[0]) / 3), x1 = Math.round(tl[0] + (tr[0] - tl[0]) * 2 / 3);
    for (let X = x0; X <= x1; X++) { let s2 = 0, m = 0; for (let Y = 0; Y < h; Y++) if (inSet[Y * w + X]) { s2 += g[Y * w + X]; m++; } if (m && s2 / m < low) { low = s2 / m; gx = X; } }
    let top = h, bot = 0; for (let Y = 0; Y < h; Y++) for (const X of [gx - 1, gx, gx + 1]) if (inSet[Y * w + X]) { top = Math.min(top, Y); bot = Math.max(bot, Y); }
    out.gt = n([gx, top]); out.gb = n([gx, bot]);
  }
  return out;
}

/* ---- the mockup's pretend camera: a page of the sample book on a table ---- */
let scWood = {};
function woodTex(W, H) {
  const key = W + 'x' + H; if (scWood[key]) return scWood[key];
  const c = mkCanvas(W, H), x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#6f4b2e'); gr.addColorStop(1, '#4a301c'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 220; i++) { const y = hash(i + 3) * H, amp = 4 + hash(i + 9) * 14; x.strokeStyle = `rgba(${hash(i) > .5 ? '30,16,6' : '150,108,70'},${.05 + hash(i + 1) * .12})`; x.lineWidth = .6 + hash(i + 2) * 2.4; x.beginPath(); for (let X = 0; X <= W; X += 20) x.lineTo(X, y + Math.sin(X / (90 + hash(i + 4) * 160) + i) * amp); x.stroke(); }
  return scWood[key] = c;
}
function textPages() {
  const out = []; let cur = [], n = 0;
  CH.forEach(p => { if (Array.isArray(p)) { if (cur.length) out.push(cur); cur = [p]; n = 90; return; } const w = p.split(/\s+/).length; if (cur.length && n + w > 215) { out.push(cur); cur = []; n = 0; } cur.push(p); n += w; });
  if (cur.length) out.push(cur); return out;
}
function samplePage(k, side) {
  const W = 640, H = 900, c = mkCanvas(W, H), x = c.getContext('2d'), pages = textPages(), pg = pages[k % pages.length];
  x.fillStyle = '#f5efe1'; x.fillRect(0, 0, W, H); x.fillStyle = '#2b2721'; x.textBaseline = 'alphabetic';
  x.font = 'italic 14px "Libre Baskerville", Georgia, serif'; x.textAlign = 'center'; x.fillStyle = '#6d655a'; x.fillText(k % 2 ? 'The Lantern Cartographer' : 'Ilse Varrow', W / 2, 52);
  x.textAlign = 'left'; x.fillStyle = '#2b2721'; let y = 100; const L = 70, MW = W - 140;
  for (const it of pg) {
    if (Array.isArray(it)) { y += 90; x.font = 'bold 24px "Libre Baskerville", Georgia, serif'; x.textAlign = 'center'; x.fillText(it[1], W / 2, y); x.textAlign = 'left'; y += 50; continue; }
    x.font = '16.5px "Libre Baskerville", Georgia, serif'; const ws = it.split(' '); let line = [], first = true;
    const flush = last => { const ind = first ? 26 : 0, tw = line.reduce((s, w) => s + x.measureText(w).width, 0), gap = last || line.length < 2 ? x.measureText(' ').width : (MW - ind - tw) / (line.length - 1); let X = L + ind; line.forEach(w => { x.fillText(w, X, y); X += x.measureText(w).width + gap; }); y += 27; line = []; first = false; };
    for (const w of ws) { const t = [...line, w].join(' '); if (x.measureText(t).width > MW - (first ? 26 : 0) && line.length) flush(false); line.push(w); if (y > H - 90) break; }
    if (line.length && y <= H - 90) flush(true); y += 4; if (y > H - 90) break;
  }
  x.font = '14px "Libre Baskerville", Georgia, serif'; x.textAlign = 'center'; x.fillStyle = '#6d655a'; x.fillText(String(k + 23), W / 2, H - 40);
  // the shade a book's binding throws onto the page
  const gs = side === 'R' ? x.createLinearGradient(0, 0, 90, 0) : x.createLinearGradient(W, 0, W - 90, 0); gs.addColorStop(0, 'rgba(60,40,20,.42)'); gs.addColorStop(1, 'rgba(60,40,20,0)'); x.fillStyle = gs; side === 'R' ? x.fillRect(0, 0, 90, H) : x.fillRect(W - 90, 0, 90, H);
  return c;
}
function makeScene(two, k) {
  const W = two ? 1280 : 900, H = two ? 900 : 1200, c = mkCanvas(W, H), x = c.getContext('2d'), r = v => (Math.random() - .5) * v;
  x.drawImage(woodTex(W, H), 0, 0); let truth;
  const shadow = pts => { x.save(); x.filter = 'blur(14px)'; x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); pts.forEach(([X, Y], i) => x[i ? 'lineTo' : 'moveTo'](X + 10, Y + 14)); x.fill(); x.restore(); };
  if (!two) {
    const q = [[150 + r(60), 175 + r(60)], [755 + r(60), 150 + r(60)], [790 + r(50), 1040 + r(50)], [120 + r(50), 1055 + r(50)]];
    shadow(q); warpInto(c, samplePage(k, 'R'), q); truth = {tl: q[0], tr: q[1], br: q[2], bl: q[3]};
  } else {
    const tl = [170 + r(40), 130 + r(40)], gt = [640 + r(24), 160 + r(16)], tr = [1110 + r(40), 125 + r(40)], br = [1125 + r(30), 800 + r(30)], gb = [640 + r(24), 780 + r(16)], bl = [155 + r(30), 810 + r(30)];
    shadow([tl, gt, tr, br, gb, bl]); warpInto(c, samplePage(k, 'L'), [tl, gt, gb, bl]); warpInto(c, samplePage(k + 1, 'R'), [gt, tr, br, gb]); truth = {tl, tr, br, bl, gt, gb};
  }
  // uneven room light and a warm lamp, so the clean-up filters have something to fix
  x.globalCompositeOperation = 'multiply'; const lg = x.createRadialGradient(W * .25, H * .2, 50, W * .5, H * .55, Math.max(W, H) * .85); lg.addColorStop(0, '#fff6e6'); lg.addColorStop(1, '#8d7a66'); x.fillStyle = lg; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
  Object.keys(truth).forEach(kk => { truth[kk] = [truth[kk][0] / W, truth[kk][1] / H]; });
  return {c, truth};
}

/* ---- opening and closing ---- */
function scanStart(o = {}) {
  while ($('#layer > .ov')) closeOv();
  SCN.d = {id: uid(), name: '', target: o.target || null, pages: [], photos: {}, filt: 'clean', at: Date.now()};
  SCN.ins = null; SCN.rep = null; SCN.two = false; scanShell(); camView();
}
function scanOpen(id) {
  const d = S.scans.find(x => x.id === id); if (!d) return toast('That scan is gone');
  while ($('#layer > .ov')) closeOv();
  SCN.d = d; SCN.ins = null; SCN.rep = null; scanShell(); pagesView();
}
function scanShell() {
  if (SCN.el) SCN.el.remove();
  const el = document.createElement('div'); el.className = 'scan dark'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Scan a print book');
  app().appendChild(el); SCN.el = el;
  el.addEventListener('click', scClick); el.addEventListener('input', scInput); el.addEventListener('change', scChange);
}
function scanClose(msg = true) {
  stopCam(); const d = SCN.d;
  if (SCN.el) { SCN.el.remove(); SCN.el = null; }
  SCN.d = null; SCN.crop = null; SCN.px.clear();
  if (!d) return;
  if (!d.pages.length) { scanDrop(d); return; }
  if (msg) toast(`Scan saved: ${d.pages.length} page${d.pages.length > 1 ? 's' : ''}. Pick it up in Add books.`, 'Continue', () => scanOpen(d.id));
}
function stopCam() { if (SCN.stream) { SCN.stream.getTracks().forEach(t => t.stop()); SCN.stream = null; } }
const scName = d => d.name || (d.target ? 'Pages for “' + byId(d.target).t + '”' : 'Untitled scan');
const tool = (sc, i, l, o = '') => `<button class="sctool" data-sc="${sc}" ${o}>${ico(i, 22)}<span>${l}</span></button>`;

/* ---- 1. camera ---- */
function camView() {
  SCN.view = 'cam'; const d = SCN.d, n = d.pages.length, last = d.pages[SCN.ins != null ? Math.max(0, SCN.ins - 1) : n - 1];
  const desk = S.plat === 'desktop' || S.plat === 'web';
  SCN.el.className = 'scan dark';
  SCN.el.innerHTML = `<div class="scbar"><button class="ib" data-sc="close" aria-label="${SCN.rep != null || SCN.ins != null ? 'Back to pages' : 'Close'}">${ico(SCN.rep != null || SCN.ins != null ? 'chevl' : 'x')}</button>
      <h2>${SCN.rep != null ? 'Retake page ' + (SCN.rep + 1) : SCN.ins != null ? 'Add pages after page ' + SCN.ins : esc(d.target ? 'Add pages to “' + byId(d.target).t + '”' : 'Scan pages')}</h2>
      <button class="ib" data-sc="flash" aria-label="Flash: ${SCN.flash}" title="Flash: ${SCN.flash}">${ico(SCN.flash === 'off' ? 'flashoff' : 'flash')}${SCN.flash === 'auto' ? '<small class="scA">A</small>' : ''}</button>
      <button class="scpill ${SCN.batch ? 'on' : ''}" data-sc="batch" aria-pressed="${SCN.batch}" title="Keep shooting and check the edges at the end">${ico('batch', 16)}Batch</button></div>
    <div class="scvf"><div class="scfr ${SCN.two ? 'two' : ''}" id="scfr"><div class="scguide"><i></i><i></i><i></i><i></i>${SCN.two ? '<b></b>' : ''}</div><div class="scflash"></div></div></div>
    <p class="schint">${SCN.two ? 'Fit both pages of the open book in the frame. They are saved as two pages.' : 'Fit the whole page in the frame. You set the edges after each photo.'}${desk ? '<br>On a computer, use a webcam or import photos taken with your phone.' : ''}<br><span class="scmk">Mockup: the camera is pretend. <button data-sc="realcam">Use this device's camera</button></span></p>
    <div class="scmode" role="group" aria-label="What to photograph"><button data-sc="mode1" class="${SCN.two ? '' : 'on'}" aria-pressed="${!SCN.two}">${ico('page1', 16)}One page</button><button data-sc="mode2" class="${SCN.two ? 'on' : ''}" aria-pressed="${SCN.two}">${ico('spread', 16)}Two pages</button></div>
    <div class="scctl">
      <button class="scstack" data-sc="pages" ${n ? '' : 'disabled'} aria-label="Review ${n} pages">${last && last.out ? `<img src="${last.out}" data-scpg="${last.id}" alt="">` : last ? '<span class="spin"></span>' : ''}${n ? `<b>${n}</b>` : ''}</button>
      <button class="shutter" data-sc="shoot" aria-label="Take photo (Space)"><i></i></button>
      <label class="scimp" tabindex="0">${ico('photos', 22)}<span>Import</span><input type="file" accept="image/*" multiple hidden data-scfiles></label>
    </div>
    ${n && SCN.rep == null ? `<div class="scdone"><button class="btn pri" data-sc="pages">Done · ${n} page${n > 1 ? 's' : ''}</button></div>` : ''}`;
  const fr = $('#scfr', SCN.el);
  if (SCN.stream) { const v = document.createElement('video'); v.autoplay = v.muted = v.playsInline = true; v.srcObject = SCN.stream; fr.prepend(v); }
  else { if (!SCN.scene || SCN.scene.two !== SCN.two) newScene(); fr.prepend(SCN.scene.c); }
}
function newScene() { const k = SCN.d ? SCN.d.pages.length + (SCN.k++ % 3) : 0; SCN.scene = Object.assign(makeScene(SCN.two, k), {two: SCN.two}); }
async function realCam() {
  try {
    SCN.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment', width: {ideal: 1920}}, audio: false});
    camView(); toast('Using this device\'s camera');
  } catch { toast('The camera isn\'t available here. Import photos instead.'); }
}
function addPhoto(dataURL, w, h) { const pid = uid(); SCN.d.photos[pid] = dataURL; return pid; }
async function shoot() {
  const fl = $('.scflash', SCN.el); if (fl) { fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }
  let c, truth = null;
  if (SCN.stream) { const v = $('video', SCN.el); if (!v || !v.videoWidth) return; c = mkCanvas(v.videoWidth, v.videoHeight); c.getContext('2d').drawImage(v, 0, 0); }
  else { c = SCN.scene.c; truth = SCN.scene.truth; }
  const pid = addPhoto(c.toDataURL('image/jpeg', .88)); if (truth) (SCN.d.truths = SCN.d.truths || {})[pid] = truth;
  if (!SCN.stream) setTimeout(() => { newScene(); if (SCN.view === 'cam') { const fr = $('#scfr', SCN.el), old = $('canvas', fr); old ? old.replaceWith(SCN.scene.c) : fr.prepend(SCN.scene.c); } }, 380);
  const crop = {pid, two: SCN.two, pts: defPts(SCN.two), truth, isNew: true};
  if (SCN.batch && SCN.rep == null) { await commitCrop(crop, false); camView(); return; }
  SCN.crop = crop; setTimeout(cropView, animOn() ? 260 : 0);
}
async function scImportFiles(files) {
  files = [...files].filter(f => /^image\//.test(f.type)); if (!files.length) return;
  for (const f of files) {
    const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
    const im = await scImg(url).catch(() => null); if (!im) continue;
    const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = mkCanvas(Math.round(im.naturalWidth * k), Math.round(im.naturalHeight * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const pid = addPhoto(c.toDataURL('image/jpeg', .88)), crop = {pid, two: SCN.two, pts: defPts(SCN.two), truth: null, isNew: true};
    if (files.length === 1 && !SCN.batch) { SCN.crop = crop; return cropView(); }
    await commitCrop(crop, false);
  }
  toast(`${files.length} photos added. Check their edges before saving.`); pagesView();
}
const defPts = two => two ? {tl: [.06, .08], tr: [.94, .08], br: [.94, .92], bl: [.06, .92], gt: [.5, .08], gb: [.5, .92]} : {tl: [.08, .07], tr: [.92, .07], br: [.92, .93], bl: [.08, .93]};

/* ---- 2. set the edges by dragging the corners ---- */
async function cropView() {
  SCN.view = 'crop'; const c = SCN.crop, d = SCN.d, edit = c.edit != null, q = c.queue;
  SCN.el.className = 'scan dark';
  SCN.el.innerHTML = `<div class="scbar"><button class="ib" data-sc="cropback" aria-label="Back">${ico('chevl')}</button>
      <h2>${edit ? 'Edges of page ' + (c.edit + 1) : q ? `Check edges · page ${q[c.qi] + 1} (${c.qi + 1} of ${q.length})` : 'Set the page edges'}</h2>
      ${q ? `<button class="btn sm" data-sc="qskip">Skip</button>` : ''}</div>
    <div class="scvf" id="scbox"><div class="scstage" id="scst"><canvas id="sccv"></canvas><svg id="scsvg" role="group" aria-label="Page corners"></svg><div class="scloupe" hidden><canvas width="240" height="240"></canvas></div></div></div>
    <p class="schint" id="schint"></p>
    <div class="sctools">
      ${c.isNew ? tool('retake', 'cam', 'Retake') : ''}${tool('rotate', 'rot', 'Rotate')}${tool('snap', 'wand', 'Find edges')}${tool('whole', 'expand', 'Whole photo')}${tool('reset', 'corners', 'Start over')}
      ${c.isNew ? `<div class="scmode sm" role="group" aria-label="Pages in this photo"><button data-sc="cmode1" class="${c.two ? '' : 'on'}">One page</button><button data-sc="cmode2" class="${c.two ? 'on' : ''}">Two pages</button></div>` : ''}
    </div>
    <div class="scfoot dark"><button class="btn pri lg" data-sc="cropok" id="scok">${ico('check', 18)}${edit ? 'Done' : q ? (c.qi + 1 < q.length ? 'Next page' : 'Done') : c.two ? 'Keep both pages' : 'Keep page'}</button></div>`;
  const im = await scImg(d.photos[c.pid]); c.w = im.naturalWidth; c.h = im.naturalHeight; c.im = im;
  layoutCrop(); drawCrop(); bindCrop();
  if (!SCN.ro) { SCN.ro = new ResizeObserver(() => { if (SCN.view === 'crop' && SCN.crop && SCN.crop.im) { layoutCrop(); drawCrop(); } }); }
  SCN.ro.disconnect(); SCN.ro.observe($('#scbox', SCN.el));
}
function layoutCrop() {
  const c = SCN.crop, box = $('#scbox', SCN.el), st = $('#scst', SCN.el); if (!box) return;
  const bw = box.clientWidth - 40, bh = box.clientHeight - 40, s = Math.min(bw / c.w, bh / c.h);
  c.s = s; c.dw = Math.round(c.w * s); c.dh = Math.round(c.h * s); st.style.width = c.dw + 'px'; st.style.height = c.dh + 'px';
  const cv = $('#sccv', SCN.el), dpr = Math.min(2, devicePixelRatio || 1); cv.width = c.dw * dpr; cv.height = c.dh * dpr; cv.getContext('2d').drawImage(c.im, 0, 0, cv.width, cv.height);
  $('#scsvg', SCN.el).setAttribute('viewBox', `0 0 ${c.dw} ${c.dh}`);
}
const CK = {tl: 'Top left corner', tr: 'Top right corner', br: 'Bottom right corner', bl: 'Bottom left corner', gt: 'Top of the fold', gb: 'Bottom of the fold'};
function cropPoly(c) { const p = c.pts; return c.two ? [p.tl, p.gt, p.tr, p.br, p.gb, p.bl] : [p.tl, p.tr, p.br, p.bl]; }
function convex(poly) { let sg = 0; for (let i = 0; i < poly.length; i++) { const [a, b, c] = [poly[i], poly[(i + 1) % poly.length], poly[(i + 2) % poly.length]], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (Math.abs(z) < 1e-9) continue; const s = Math.sign(z); if (sg && s !== sg) return false; sg = s; } return true; }
function cropOk(c) { const p = c.pts; return c.two ? convex([p.tl, p.gt, p.gb, p.bl]) && convex([p.gt, p.tr, p.br, p.gb]) : convex(cropPoly(c)); }
function drawCrop() {
  const c = SCN.crop, svg = $('#scsvg', SCN.el); if (!svg) return;
  const D = ([x, y]) => [x * c.dw, y * c.dh], poly = cropPoly(c).map(D), ok = cropOk(c), pts = c.pts;
  const path = poly.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('') + 'Z';
  const handle = k => { const [x, y] = D(pts[k]); return `<g class="h ${c.drag === k ? 'on' : ''}" data-k="${k}" tabindex="0" role="slider" aria-label="${CK[k]}" aria-valuetext="${Math.round(pts[k][0] * 100)}% across, ${Math.round(pts[k][1] * 100)}% down" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="hit" r="24"/><circle class="v" r="${c.drag === k ? 13 : 11}"/></g>`; };
  let edges = '';
  if (!c.two) [['tl', 'tr'], ['tr', 'br'], ['br', 'bl'], ['bl', 'tl']].forEach(([a, b], i) => { const [x1, y1] = D(pts[a]), [x2, y2] = D(pts[b]), ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI; edges += `<g class="eh ${c.drag === 'e' + i ? 'on' : ''}" data-k="e${i}" transform="translate(${((x1 + x2) / 2).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)}) rotate(${ang.toFixed(1)})"><rect class="hit" x="-26" y="-18" width="52" height="36"/><rect class="v" x="-14" y="-4" width="28" height="8" rx="4"/></g>`; });
  const fold = c.two ? (() => { const [a, b] = [D(pts.gt), D(pts.gb)]; return `<line class="fold" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`; })() : '';
  svg.innerHTML = `<path class="mask" fill-rule="evenodd" d="M-2 -2H${c.dw + 2}V${c.dh + 2}H-2Z${path}"/><path class="edge ${ok ? '' : 'bad'}" d="${path}"/>${fold}${edges}${Object.keys(CK).filter(k => pts[k]).map(handle).join('')}`;
  const hint = $('#schint', SCN.el);
  hint.className = 'schint' + (ok ? '' : ' bad');
  hint.textContent = !ok ? 'The corners cross over. Drag them so each page has four sides.' : c.two ? 'Drag the corners to the page edges and the middle line to the fold. Tap Find edges to have them found for you.' : 'Drag the corners or the sides to the page edges. Tap Find edges to have them found for you.';
  $('#scok', SCN.el).disabled = !ok;
}
function bindCrop() {
  const c = SCN.crop, svg = $('#scsvg', SCN.el), lp = $('.scloupe', SCN.el);
  const toN = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  const clamp = v => Math.min(1, Math.max(0, v));
  let off = null, start = null;
  svg.addEventListener('pointerdown', e => {
    let g = e.target.closest('[data-k]'), k = g && g.dataset.k; const pn = toN(e);
    if (!k) { // grab the nearest corner within reach, so a slightly-off tap still works
      let best = 46 / Math.max(1, c.dw), bk = null; Object.keys(CK).forEach(kk => { if (!c.pts[kk]) return; const dd = Math.hypot((c.pts[kk][0] - pn[0]) * c.dw, (c.pts[kk][1] - pn[1]) * c.dh) / c.dw; if (dd < best) { best = dd; bk = kk; } }); k = bk;
    }
    if (!k) return; e.preventDefault(); svg.setPointerCapture(e.pointerId); c.drag = k; start = JSON.parse(JSON.stringify(c.pts)); off = k[0] === 'e' ? pn : [c.pts[k][0] - pn[0], c.pts[k][1] - pn[1]];
    drawCrop(); loupe(k);
  });
  svg.addEventListener('pointermove', e => {
    if (!c.drag) return; const pn = toN(e), k = c.drag;
    if (k[0] === 'e') { const pr = [['tl', 'tr'], ['tr', 'br'], ['br', 'bl'], ['bl', 'tl']][+k[1]], dx = pn[0] - off[0], dy = pn[1] - off[1]; pr.forEach(kk => { c.pts[kk] = [clamp(start[kk][0] + dx), clamp(start[kk][1] + dy)]; }); }
    else c.pts[k] = [clamp(pn[0] + off[0]), clamp(pn[1] + off[1])];
    if (c.two && (k === 'tl' || k === 'tr')) keepFold(c, 'gt', 'tl', 'tr'); if (c.two && (k === 'bl' || k === 'br')) keepFold(c, 'gb', 'bl', 'br');
    drawCrop(); loupe(k);
  });
  const up = () => { if (!c.drag) return; c.drag = null; lp.hidden = true; drawCrop(); };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  svg.addEventListener('keydown', e => {
    const g = e.target.closest('[data-k]'); if (!g) return; const k = g.dataset.k, st = e.shiftKey ? .01 : .002, mv = {ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st]}[e.key]; if (!mv) return;
    e.preventDefault(); e.stopPropagation(); c.pts[k] = [clamp(c.pts[k][0] + mv[0]), clamp(c.pts[k][1] + mv[1])]; drawCrop(); const ng = $(`[data-k="${k}"]`, svg); ng && ng.focus();
  });
}
// in two-page mode the fold's ends stay on the top and bottom edges as the corners move
function keepFold(c, g, a, b) {
  const A = c.pts[a], B = c.pts[b], G = c.pts[g], t = Math.min(.9, Math.max(.1, (G[0] - A[0]) / ((B[0] - A[0]) || 1e-6)));
  c.pts[g] = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
}
function loupe(k) {
  const c = SCN.crop, lp = $('.scloupe', SCN.el); if (!lp || k[0] === 'e') { if (lp) lp.hidden = true; return; }
  const p = c.pts[k], left = p[0] > .5; lp.hidden = false; lp.style.left = left ? '8px' : ''; lp.style.right = left ? '' : '8px';
  const x = $('canvas', lp).getContext('2d'), r = 26 / c.s, sx = p[0] * c.w, sy = p[1] * c.h, z = 240 / (2 * r);
  x.fillStyle = '#000'; x.fillRect(0, 0, 240, 240); x.drawImage(c.im, sx - r, sy - r, 2 * r, 2 * r, 0, 0, 240, 240);
  x.strokeStyle = getComputedStyle(SCN.el).getPropertyValue('--acc') || '#2f5bea'; x.lineWidth = 3; x.beginPath();
  cropPoly(c).forEach((q, i) => x[i ? 'lineTo' : 'moveTo']((q[0] * c.w - sx) * z + 120, (q[1] * c.h - sy) * z + 120)); x.closePath(); x.stroke();
  x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(120, 104); x.lineTo(120, 136); x.moveTo(104, 120); x.lineTo(136, 120); x.stroke();
}
function tweenPts(to) {
  const c = SCN.crop, from = JSON.parse(JSON.stringify(c.pts)), t0 = performance.now(), dur = animOn() ? 260 : 0;
  const step = now => { const t = dur ? Math.min(1, (now - t0) / dur) : 1, e = 1 - (1 - t) ** 3; Object.keys(to).forEach(k => { if (from[k]) c.pts[k] = [from[k][0] + (to[k][0] - from[k][0]) * e, from[k][1] + (to[k][1] - from[k][1]) * e]; }); drawCrop(); if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
async function snapEdges() {
  const c = SCN.crop, before = JSON.parse(JSON.stringify(c.pts));
  const spread = c.two || !!c.half;
  let f = c.truth ? JSON.parse(JSON.stringify(c.truth)) : await scFindEdges(c.pid, spread);
  if (!f) return toast('Couldn\'t find the page edges in this photo. Drag the corners instead.');
  if (spread && !f.gt) { f.gt = [(f.tl[0] + f.tr[0]) / 2, (f.tl[1] + f.tr[1]) / 2]; f.gb = [(f.bl[0] + f.br[0]) / 2, (f.bl[1] + f.br[1]) / 2]; }
  // one half of an open book: the fold becomes that page's inner edge
  if (c.half === 'L') f = {tl: f.tl, tr: f.gt, br: f.gb, bl: f.bl}; else if (c.half === 'R') f = {tl: f.gt, tr: f.tr, br: f.br, bl: f.gb};
  if (!c.two) { delete f.gt; delete f.gb; }
  tweenPts(f); toast('Edges found. Drag any corner to fine-tune.', 'Undo', () => { if (SCN.crop === c) tweenPts(before); });
}
async function rotatePhoto() {
  const c = SCN.crop, d = SCN.d, im = c.im, o = mkCanvas(im.naturalHeight, im.naturalWidth), x = o.getContext('2d');
  x.translate(o.width, 0); x.rotate(Math.PI / 2); x.drawImage(im, 0, 0);
  const pid = addPhoto(o.toDataURL('image/jpeg', .9)), rot = ([X, Y]) => [1 - Y, X];
  const sortQ = ps => { const s = (f) => ps.reduce((a, b) => f(b) < f(a) ? b : a); return {tl: s(p => p[0] + p[1]), br: s(p => -(p[0] + p[1])), tr: s(p => p[1] - p[0]), bl: s(p => p[0] - p[1])}; };
  const P4 = ['tl', 'tr', 'br', 'bl'].map(k => rot(c.pts[k])); c.pts = sortQ(P4);
  if (c.two) { c.pts.gt = [(c.pts.tl[0] + c.pts.tr[0]) / 2, (c.pts.tl[1] + c.pts.tr[1]) / 2]; c.pts.gb = [(c.pts.bl[0] + c.pts.br[0]) / 2, (c.pts.bl[1] + c.pts.br[1]) / 2]; }
  if (c.truth) { const t = sortQ(['tl', 'tr', 'br', 'bl'].map(k => rot(c.truth[k]))); if (c.truth.gt) { t.gt = rot(c.truth.gt); t.gb = rot(c.truth.gb); const [g1, g2] = [t.gt, t.gb].sort((a, b) => a[1] - b[1]); t.gt = g1; t.gb = g2; } c.truth = t; }
  c.pid = pid; c.im = null; c.half = null; if (c.truth && c.truth.gt && !c.two) c.truth = null; if (c.truth) (d.truths = d.truths || {})[pid] = c.truth; cropView();
}
// Turn the crop into page(s): one page, or two pages split at the fold.
async function commitCrop(c, set = true) {
  const d = SCN.d, p = c.pts, mk = (q, half) => ({id: uid(), pid: c.pid, q, half: half || null, set, filt: d.filt, rot: 0, out: null});
  const made = c.two ? [mk([p.tl, p.gt, p.gb, p.bl], 'L'), mk([p.gt, p.tr, p.br, p.gb], 'R')] : [mk([p.tl, p.tr, p.br, p.bl], c.half)];
  if (c.edit != null) { const pg = d.pages[c.edit]; pg.q = made[0].q; pg.pid = c.pid; pg.set = true; await scProcess(pg); }
  else if (c.queue) { const pg = d.pages[c.queue[c.qi]]; pg.q = made[0].q; pg.pid = c.pid; pg.set = true; await scProcess(pg); }
  else {
    const at = SCN.rep != null ? SCN.rep : SCN.ins != null ? SCN.ins : d.pages.length;
    d.pages.splice(at, SCN.rep != null ? 1 : 0, ...made); if (SCN.ins != null) SCN.ins += made.length;
    made.forEach(pg => scProcess(pg).then(() => { if (SCN.view === 'cam') { const st = $('.scstack', SCN.el); if (st && !$('img', st)) camView(); } }));
  }
  scanSave(); return made;
}
async function cropOk2() {
  const c = SCN.crop; if (!cropOk(c)) return;
  await commitCrop(c, true);
  if (c.edit != null) { SCN.cur = c.edit; SCN.crop = null; return editView(); }
  if (c.queue) { c.qi++; if (c.qi < c.queue.length) return startQueue(c.queue, c.qi); SCN.crop = null; toast('All edges checked'); return pagesView(); }
  SCN.crop = null;
  if (SCN.rep != null) { SCN.cur = SCN.rep; SCN.rep = null; toast('Page replaced'); return editView(); }
  camView();
}
function startQueue(list, qi = 0) {
  const d = SCN.d, pg = d.pages[list[qi]], [tl, tr, br, bl] = pg.q;
  SCN.crop = {pid: pg.pid, two: false, half: pg.half, pts: {tl, tr, br, bl}, truth: (d.truths || {})[pg.pid] || null, queue: list, qi};
  cropView();
}

/* ---- 3. pages: order, fix, add more ---- */
function pagesView() {
  stopCam(); SCN.view = 'pages'; const d = SCN.d, n = d.pages.length, unset = d.pages.map((p, i) => p.set ? -1 : i).filter(i => i >= 0), tb = d.target && byId(d.target);
  SCN.ins = null; SCN.rep = null;
  SCN.el.className = 'scan light';
  SCN.el.innerHTML = `<div class="scbar"><button class="ib" data-sc="close" aria-label="Close and keep the scan">${ico('x')}</button>
      <div class="scname"><input id="scnm" value="${esc(d.name)}" placeholder="${esc(scName(d))}" aria-label="Name of this scan"><small id="scsaved">Saved on this device</small></div>
      <button class="ib" data-sc="pmore" aria-label="More">${ico('more')}</button></div>
    <div class="scpages">
      ${tb ? `<div class="sctarget"><span class="sccv">${cover(tb)}</span><span class="grow"><b>Adding to “${esc(tb.t)}”</b><small>${esc(tb.a)} · you pick where the pages go when you save</small></span></div>` : ''}
      ${unset.length ? `<div class="scneed">${ico('corners', 20)}<span class="grow"><b>${unset.length} page${unset.length > 1 ? 's' : ''} still need${unset.length > 1 ? '' : 's'} edges</b><small>Batch photos start with the corners near the photo's edges.</small></span><button class="btn sm pri" data-sc="checkall">Check edges</button></div>` : ''}
      <div class="scgrid" id="scgrid">${d.pages.map((p, i) => `<div class="sct" data-sci="${i}"><button class="th" data-sc="open" data-sci="${i}" aria-label="Page ${i + 1}${p.set ? '' : ', edges not checked'}">${p.out ? `<img src="${p.out}" data-scpg="${p.id}" alt="">` : `<img data-scpg="${p.id}" alt=""><span class="spin"></span>`}${p.set ? '' : '<span class="need">Check edges</span>'}</button>
          <div class="lb"><span class="dragh" data-scdrag="${i}" title="Drag to move" aria-hidden="true">${ico('drag', 16)}</span><b>${i + 1}</b><button class="ib" data-sc="pmenu" data-sci="${i}" aria-label="Page ${i + 1} options">${ico('more', 18)}</button></div></div>`).join('')}
        <button class="scadd" data-sc="addmore">${ico('cam', 26)}<b>Add pages</b><small>Scan or import more</small></button></div>
      <p class="xs muted" style="margin-top:14px">Drag a page by ${ico('drag', 13)} to move it. Tap a page to fix its edges, turn it or change how it's cleaned up. Everything is saved on this device as you go, so you can stop and finish later.</p>
    </div>
    <div class="scfoot"><span class="grow muted sm">${n} page${n === 1 ? '' : 's'}</span><button class="btn ghost" data-sc="later">Finish later</button><button class="btn pri" data-sc="finish" ${n ? '' : 'disabled'}>${ico('book', 18)}${tb ? `Add ${n} page${n === 1 ? '' : 's'}` : 'Save as a book'}</button></div>`;
  d.pages.forEach(p => { if (!p.out) scProcess(p).then(() => { const t = $(`[data-scpg="${p.id}"]`, SCN.el); t && t.nextElementSibling && t.nextElementSibling.classList.contains('spin') && t.nextElementSibling.remove(); }); });
  bindReorder();
}
function bindReorder() {
  const grid = $('#scgrid', SCN.el); let from = null, to = null, ghost = null;
  grid.addEventListener('pointerdown', e => {
    const h = e.target.closest('[data-scdrag]'); if (!h) return; e.preventDefault(); from = +h.dataset.scdrag; to = from; grid.setPointerCapture(e.pointerId);
    const t = h.closest('.sct'); t.classList.add('dragging'); ghost = t.querySelector('.th').cloneNode(true); ghost.className = 'scghost'; SCN.el.appendChild(ghost); mv(e);
  });
  const mv = e => {
    if (from == null) return; const r = SCN.el.getBoundingClientRect(); ghost.style.left = e.clientX - r.left - 40 + 'px'; ghost.style.top = e.clientY - r.top - 54 + 'px';
    ghost.hidden = true; const el = document.elementFromPoint(e.clientX, e.clientY); ghost.hidden = false; const t = el && el.closest('.sct');
    $$('.sct', grid).forEach(x => x.classList.remove('before', 'after'));
    if (t) { const i = +t.dataset.sci, rr = t.getBoundingClientRect(), after = e.clientX > rr.left + rr.width / 2; to = after ? i + 1 : i; t.classList.add(after ? 'after' : 'before'); }
  };
  grid.addEventListener('pointermove', mv);
  const up = () => { if (from == null) return; ghost.remove(); const d = SCN.d; let t2 = to > from ? to - 1 : to; if (t2 !== from) { const [p] = d.pages.splice(from, 1); d.pages.splice(t2, 0, p); scanSave(); toast(`Moved to page ${t2 + 1}`); } from = null; pagesView(); };
  grid.addEventListener('pointerup', up); grid.addEventListener('pointercancel', up);
}
function movePage(i, j) { const d = SCN.d; if (j < 0 || j >= d.pages.length) return; const [p] = d.pages.splice(i, 1); d.pages.splice(j, 0, p); scanSave(); }
function delPage(i, back) {
  const d = SCN.d, [p] = d.pages.splice(i, 1); scanSave(); back();
  toast(`Page ${i + 1} removed`, 'Undo', () => { if (SCN.d !== d) return; d.pages.splice(i, 0, p); scanSave(); SCN.view === 'pages' ? pagesView() : back(); });
}

/* ---- 4. one page: edges, turn, clean up ---- */
async function editView() {
  SCN.view = 'edit'; const d = SCN.d, i = SCN.cur = Math.min(SCN.cur, d.pages.length - 1), p = d.pages[i];
  if (!p) return pagesView();
  SCN.el.className = 'scan dark';
  SCN.el.innerHTML = `<div class="scbar"><button class="ib" data-sc="topages" aria-label="All pages">${ico('chevl')}</button><h2>Page ${i + 1} of ${d.pages.length}</h2><button class="ib" data-sc="del" aria-label="Remove page">${ico('trash')}</button></div>
    <div class="scvf scview"><button class="ib scnav" data-sc="prev" ${i ? '' : 'disabled'} aria-label="Previous page">${ico('chevl')}</button><img id="scimg" data-scpg="${p.id}" ${p.out ? `src="${p.out}"` : ''} alt="Page ${i + 1}"><button class="ib scnav" data-sc="next" ${i < d.pages.length - 1 ? '' : 'disabled'} aria-label="Next page">${ico('chevr')}</button></div>
    ${p.set ? '' : `<p class="schint bad">The edges of this page haven't been checked yet.</p>`}
    <div class="sctools">${tool('edges', 'corners', 'Edges')}${tool('turn', 'rot', 'Turn')}${tool('retakep', 'cam', 'Retake')}${tool('mvl', 'chevl', 'Earlier', i ? '' : 'disabled')}${tool('mvr', 'chevr', 'Later', i < d.pages.length - 1 ? '' : 'disabled')}</div>
    <div class="scfilt" role="radiogroup" aria-label="Clean up">${SCAN_FILTERS.map(([v, l]) => `<button class="scf ${p.filt === v ? 'on' : ''}" data-sc="filt" data-scf="${v}" role="radio" aria-checked="${p.filt === v}"><span class="fi"><img data-scfp="${v}" alt=""></span>${l}</button>`).join('')}</div>
    <div class="scfoot dark"><button class="btn" data-sc="filtall">${ico('filt', 18)}Use this look on every page</button><button class="btn pri" data-sc="topages">${ico('check', 18)}Done</button></div>`;
  if (!p.out) await scProcess(p);
  // little previews of each clean-up look, made from this page
  for (const [v] of SCAN_FILTERS) { if (SCN.view !== 'edit' || SCN.d.pages[SCN.cur] !== p) return; const c = await scRender(p, v, 150), im = $(`[data-scfp="${v}"]`, SCN.el); if (im) im.src = c.toDataURL('image/jpeg', .8); }
}

/* ---- 5. save as a book (or add the pages to one) ---- */
function finishSheet() {
  const d = SCN.d, n = d.pages.length, tb = d.target && byId(d.target), genres = [...new Set(allBooks().map(b => b.genre))];
  const o = {cover: 0, title: d.name || '', author: '', genre: 'Nonfiction', ocr: true, size: 'scan', q: 'std', where: 'end', after: tb ? tb.pages : 1, copy: false};
  const bytes = d.pages.reduce((s, p) => s + (p.out ? p.out.length * .75 : 180000), 0), mb = f => (bytes * f / 1e6).toFixed(1) + ' MB';
  const body = () => tb ? `
      <div class="sctarget"><span class="sccv">${cover(tb)}</span><span class="grow"><b>${n} new page${n === 1 ? '' : 's'} for “${esc(tb.t)}”</b><small>${esc(tb.a)} · ${tb.fmt} · ${tb.pages} pages now</small></span></div>
      <h3 style="margin-top:16px">Where should they go?</h3>
      <div class="seg wide" data-scseg="where"><button data-v="start" class="${o.where === 'start' ? 'on' : ''}">At the start</button><button data-v="end" class="${o.where === 'end' ? 'on' : ''}">At the end</button><button data-v="after" class="${o.where === 'after' ? 'on' : ''}">After a page</button></div>
      ${o.where === 'after' ? `<label class="row"><span class="grow">After page</span><input type="number" min="1" max="${tb.pages}" value="${o.after}" data-sco="after" style="width:90px"></label>` : ''}
      ${scOcrRow(o)}` : `
      <div class="sccov"><div class="cvbig"><img src="${d.pages[o.cover].out || ''}" alt="Cover"></div><div class="grow">
        <label class="fl"><span>Title</span><input data-sco="title" value="${esc(o.title)}" placeholder="Book title" autofocus></label>
        <label class="fl"><span>Author</span><input data-sco="author" value="${esc(o.author)}" placeholder="Author"></label>
        <label class="fl"><span>Category</span><select data-sco="genre">${genres.map(g => `<option ${g === o.genre ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
      </div></div>
      <div class="row"><span class="grow">Cover<small>Page ${o.cover + 1} of your scan</small></span><button class="btn sm ghost" data-scx="cov-">${ico('chevl', 16)}</button><button class="btn sm ghost" data-scx="cov+">${ico('chevr', 16)}</button></div>
      <div class="row"><span class="grow">Fill in the rest online<small>Scan the barcode on the back cover, or search by title</small></span><button class="btn sm ghost" data-scx="isbn">Scan barcode</button><button class="btn sm ghost" data-scx="look">Search</button></div>
      ${scOcrRow(o)}
      <h3 style="margin-top:16px">Page size</h3>
      <div class="seg wide" data-scseg="size"><button data-v="scan" class="${o.size === 'scan' ? 'on' : ''}">As scanned</button><button data-v="a4" class="${o.size === 'a4' ? 'on' : ''}">A4</button><button data-v="letter" class="${o.size === 'letter' ? 'on' : ''}">Letter</button><button data-v="a5" class="${o.size === 'a5' ? 'on' : ''}">A5</button></div>
      <h3 style="margin-top:16px">Quality</h3>
      <div class="seg wide" data-scseg="q"><button data-v="hi" class="${o.q === 'hi' ? 'on' : ''}">Best · ${mb(1.6)}</button><button data-v="std" class="${o.q === 'std' ? 'on' : ''}">Standard · ${mb(1)}</button><button data-v="lo" class="${o.q === 'lo' ? 'on' : ''}">Smaller · ${mb(.45)}</button></div>
      <label class="row"><span class="grow">Also save a copy of the PDF<small>Pick a folder when it's ready</small></span><input type="checkbox" class="sw" data-sco="copy" ${o.copy ? 'checked' : ''}></label>
      <p class="xs muted">The PDF goes into its own folder in your library folder with an info file, like every book. Nothing leaves this device.</p>`;
  const ov = sheet(tb ? 'Add the pages' : 'Save as a book', '<div id="scfin"></div>', {foot: `<button class="btn ghost" data-scx="pdf">${ico('dl', 18)}Download PDF</button><button class="btn pri" data-scx="go">${tb ? `Add ${n} page${n === 1 ? '' : 's'}` : 'Add to library'}</button>`});
  const draw = () => { $('#scfin', ov).innerHTML = body(); };
  draw();
  ov.addEventListener('input', e => { const k = e.target.dataset.sco; if (!k) return; o[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? +e.target.value : e.target.value; });
  ov.addEventListener('change', e => { const k = e.target.dataset.sco; if (k) o[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? +e.target.value : e.target.value; });
  ov.addEventListener('click', e => {
    const sb = e.target.closest('[data-scseg] [data-v]'); if (sb) { e.stopPropagation(); o[sb.parentElement.dataset.scseg] = sb.dataset.v; return draw(); }
    const b = e.target.closest('[data-scx]'); if (!b) return; const x = b.dataset.scx;
    if (x === 'cov-' || x === 'cov+') { o.cover = (o.cover + (x === 'cov+' ? 1 : n - 1)) % n; return draw(); }
    if (x === 'isbn') return toast('Opens the camera to read the barcode, then fills in the details');
    if (x === 'look') { if (!o.title) o.title = 'Field Guide to Small Harbors'; if (!o.author) o.author = 'Annika Lowe'; draw(); return toast('Simulated: found a match on Open Library'); }
    if (x === 'pdf') return downloadPDF(d, o);
    if (x === 'go') { if (!tb && !o.title.trim()) { toast('Give the book a title first'); const t = $('[data-sco="title"]', ov); t && t.focus(); return; } closeOv(ov); makeBook(d, o); }
  });
}
const scOcrRow = o => `<label class="row"><span class="grow">Recognize the text<small>So you can search, listen, highlight and look up words. Runs on this device, nothing is uploaded.</small></span><input type="checkbox" class="sw" data-sco="ocr" ${o.ocr ? 'checked' : ''}></label>`;
const PAGE_PT = {a4: [595, 842], letter: [612, 792], a5: [420, 595]};
// A real PDF: each page is its JPEG, placed on the page size picked.
function buildPDF(pages, size, title) {
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, dict, stream) => { offs[n] = len; push(`${n} 0 obj\n${dict}\n`); if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); } push('endobj\n'); };
  const n = pages.length, total = 4 + n * 3, pe = s => String(s).replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e]/g, '');
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] /Count ${n} >>`);
  obj(3, `<< /Title (${pe(title)}) /Producer (FluidLibrary) /CreationDate (D:${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}) >>`);
  pages.forEach((p, i) => {
    const o = 4 + i * 3, bin = atob(p.out.split(',')[1]), jpg = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) jpg[k] = bin.charCodeAt(k);
    let [pw, ph] = size === 'scan' ? [595, Math.round(595 * p.oh / p.ow)] : PAGE_PT[size]; const s = Math.min(pw / p.ow, ph / p.oh), dw = p.ow * s, dh = p.oh * s, x = (pw - dw) / 2, y = (ph - dh) / 2;
    obj(o, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im${i} ${o + 2} 0 R >> >> /Contents ${o + 1} 0 R >>`);
    const cs = enc.encode(`q ${dw.toFixed(2)} 0 0 ${dh.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)} cm /Im${i} Do Q`); obj(o + 1, `<< /Length ${cs.length} >>`, cs);
    obj(o + 2, `<< /Type /XObject /Subtype /Image /Width ${p.ow} /Height ${p.oh} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
  });
  const xref = len; push(`xref\n0 ${total}\n0000000000 65535 f \n` + offs.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join(''));
  push(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, {type: 'application/pdf'});
}
async function downloadPDF(d, o) {
  await Promise.all(d.pages.filter(p => !p.out).map(scProcess));
  const name = safeName((o && o.title) || scName(d)) || 'Scan', url = URL.createObjectURL(buildPDF(d.pages, (o && o.size) || 'scan', name)), a = document.createElement('a');
  a.href = url; a.download = name + '.pdf'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast(`Saving “${name}.pdf”. In the app this opens Save to…`);
}
async function makeBook(d, o) {
  const n = d.pages.length, tb = d.target && byId(d.target);
  const steps = [['Straightening ' + n + ' page' + (n > 1 ? 's' : ''), 'Using the edges you set'], ['Cleaning up the pages', 'Evening out the light and the shadow of the binding'], ...(o.ocr ? [['Recognizing the text', 'On this device · page 1 of ' + n]] : []), ['Making the PDF', ''], [tb ? 'Updating “' + tb.t + '”' : 'Saving to your library folder', tb ? 'The old file is kept in Backups' : '']];
  const ov = sheet(tb ? 'Adding pages' : 'Making your book', `<div class="impsteps">${steps.map(([a, b]) => `<div class="st"><i></i><span><b>${esc(a)}</b><br><small class="muted">${esc(b)}</small></span></div>`).join('')}</div>`);
  await Promise.all(d.pages.filter(p => !p.out).map(scProcess));
  const blob = buildPDF(d.pages, o.size || 'scan', o.title || (tb && tb.t) || 'Scan'), els = $$('.impsteps .st', ov); let k = 0;
  const ocrIdx = o.ocr ? 2 : -1;
  await new Promise(res => { const tick = () => { if (!ov.isConnected) return res(); if (k > 0) els[k - 1].classList.replace('run', 'done'); if (k < els.length) { els[k].classList.add('run'); if (k === ocrIdx) { let pg = 1; const t = setInterval(() => { const sm = $('small', els[ocrIdx]); if (!ov.isConnected || ++pg > n) return clearInterval(t); sm.textContent = 'On this device · page ' + pg + ' of ' + n; }, 140); } if (k === steps.length - 2) $('small', els[k]).textContent = (blob.size / 1e6).toFixed(1) + ' MB · ' + n + ' pages'; k++; setTimeout(tick, (animOn() ? 520 : 150) + (k - 1 === ocrIdx ? Math.min(1200, n * 140) : 0)); } else res(); }; tick(); });
  closeOv(ov);
  const imgs = d.pages.map(p => ({img: p.out}));
  if (tb) {
    const list = tb.pagesList || textPages().slice(); const at = o.where === 'start' ? 0 : o.where === 'after' ? Math.max(0, Math.min(list.length, o.after)) : list.length;
    list.splice(at, 0, ...imgs); tb.pagesList = list; tb.pages += n; if (o.ocr) { S.ocr[tb.id] = true; store.set('ocr', S.ocr); }
    S.bview[tb.id] = 'orig'; store.set('bview', S.bview);
    scanDrop(d); scanClose(false); go('book-' + tb.id);
    toast(`${n} page${n > 1 ? 's' : ''} added to “${tb.t}”`, 'Open', () => goThen('book-' + tb.id, () => { openReader(tb); R.opage = at; buildReader(); }));
    return;
  }
  const id = 900 + S.imported.length, now = new Date(), title = o.title.trim();
  const b = Object.assign({}, books[0], {id, t: title, a: o.author.trim() || 'Unknown author', c: ['#e9e3d6', '#cfc6b3', '#2b2721'], pages: n, prog: 0, rating: 0, genre: o.genre, series: null, fmt: 'PDF', drm: false,
    pub: '', year: now.getFullYear(), moods: [], sf: 'Literata', blurb: 'Scanned from your print copy on ' + now.toLocaleDateString(undefined, {month: 'long', day: 'numeric', year: 'numeric'}) + '.', audio: false,
    size: (blob.size / 1e6).toFixed(1) + ' MB', words: o.ocr ? n * 270 : 0, added: now, last: null, tags: [o.genre.toLowerCase(), 'new', 'scanned'], path: '', src: 'Scanned with FluidLibrary', isbn: '', lang: 'English', isNew: true,
    scan: true, coverImg: d.pages[o.cover].out, pagesList: imgs});
  b.path = typeof bookPath === 'function' ? bookPath(b) : '~/Books/' + title + '.pdf';
  S.imported.push(b); if (o.ocr) { S.ocr[id] = true; store.set('ocr', S.ocr); } S.bview[id] = 'orig'; store.set('bview', S.bview);
  if (S.demo === 'empty') S.demo = 'normal'; mk();
  if (o.copy) downloadPDF(d, o);
  scanDrop(d); scanClose(false); go('book-' + id);
  toast(`“${b.t}” is in your library`, 'Read', () => goThen('book-' + id, () => openReader(b)));
}

/* ---- events ---- */
function scInput(e) { if (e.target.id === 'scnm') { SCN.d.name = e.target.value.trim(); scanSave(); } }
function scChange(e) { if (e.target.matches('[data-scfiles]')) { scImportFiles(e.target.files); e.target.value = ''; } }
function scBack() {
  const v = SCN.view;
  if (v === 'crop') return $('[data-sc="cropback"]', SCN.el).click();
  if (v === 'edit') return pagesView();
  if (v === 'cam' && (SCN.rep != null || SCN.ins != null)) { const r = SCN.rep; SCN.rep = SCN.ins = null; return r != null ? (SCN.cur = r, editView()) : pagesView(); }
  scanClose();
}
function scClick(e) {
  const b = e.target.closest('[data-sc]'); if (!b || b.disabled) return; e.stopPropagation(); if (menuEl) closeMenu();
  const a = b.dataset.sc, d = SCN.d, i = b.dataset.sci != null ? +b.dataset.sci : null;
  const A = {
    close: scBack, later: () => scanClose(), realcam: realCam, shoot, pages: pagesView, topages: pagesView,
    flash: () => { SCN.flash = {auto: 'on', on: 'off', off: 'auto'}[SCN.flash]; camView(); toast('Flash ' + SCN.flash); },
    batch: () => { SCN.batch = !SCN.batch; camView(); toast(SCN.batch ? 'Batch: keep shooting, check the edges at the end' : 'Set the edges after each photo'); },
    mode1: () => { SCN.two = false; camView(); }, mode2: () => { SCN.two = true; camView(); },
    cmode1: () => { const c = SCN.crop; if (!c.two) return; c.two = false; delete c.pts.gt; delete c.pts.gb; cropView(); },
    cmode2: () => { const c = SCN.crop; if (c.two) return; c.two = true; c.pts.gt = [(c.pts.tl[0] + c.pts.tr[0]) / 2, (c.pts.tl[1] + c.pts.tr[1]) / 2]; c.pts.gb = [(c.pts.bl[0] + c.pts.br[0]) / 2, (c.pts.bl[1] + c.pts.br[1]) / 2]; cropView(); },
    cropback: () => { const c = SCN.crop; SCN.crop = null; if (c.edit != null) { SCN.cur = c.edit; return editView(); } if (c.queue) return pagesView(); camView(); },
    retake: () => { SCN.crop = null; camView(); }, cropok: cropOk2, snap: snapEdges,
    whole: () => { const c = SCN.crop; tweenPts(c.two ? {tl: [0, 0], tr: [1, 0], br: [1, 1], bl: [0, 1], gt: [.5, 0], gb: [.5, 1]} : {tl: [0, 0], tr: [1, 0], br: [1, 1], bl: [0, 1]}); },
    reset: () => tweenPts(defPts(SCN.crop.two)), rotate: rotatePhoto,
    qskip: () => { const c = SCN.crop; c.qi++; if (c.qi < c.queue.length) return startQueue(c.queue, c.qi); SCN.crop = null; pagesView(); },
    checkall: () => startQueue(d.pages.map((p, k) => p.set ? -1 : k).filter(k => k >= 0)),
    addmore: () => { SCN.ins = null; camView(); },
    open: () => { SCN.cur = i; editView(); },
    pmenu: () => menu(b, mItems([['edit', 'Edit page', 'edit'], ['edges', 'Set edges', 'corners'], ['l', 'Move earlier', 'chevl'], ['r', 'Move later', 'chevr'], ['ins', 'Add pages after this one', 'plus'], ['retake', 'Retake', 'cam'], '-', ['del', 'Remove', 'trash']]), v => {
      if (v === 'edit') { SCN.cur = i; editView(); } if (v === 'edges') { SCN.cur = i; editEdges(i); } if (v === 'l') { movePage(i, i - 1); pagesView(); } if (v === 'r') { movePage(i, i + 1); pagesView(); }
      if (v === 'ins') { SCN.ins = i + 1; camView(); } if (v === 'retake') { SCN.rep = i; camView(); } if (v === 'del') delPage(i, pagesView); }),
    pmore: () => menu(b, mItems([['check', 'Check every page\'s edges', 'corners'], ['look', 'Same look on every page', 'filt'], ['pdf', 'Download as PDF', 'dl'], '-', ['del', 'Delete this scan', 'trash']]), v => {
      if (v === 'check') startQueue(d.pages.map((_, k) => k)); if (v === 'look') lookAll(d.pages[0] ? d.pages[0].filt : 'clean'); if (v === 'pdf') downloadPDF(d);
      if (v === 'del') { const dd = SCN.d; scanDrop(dd); scanClose(false); toast('Scan deleted', 'Undo', () => { S.scans.push(dd); try { scanDB.put(dd); } catch {} }); } }),
    finish: finishSheet,
    prev: () => { SCN.cur--; editView(); }, next: () => { SCN.cur++; editView(); },
    edges: () => editEdges(SCN.cur),
    turn: async () => { const p = d.pages[SCN.cur]; p.rot = ((p.rot || 0) + 90) % 360; await scProcess(p); scanSave(); editView(); },
    retakep: () => { SCN.rep = SCN.cur; camView(); },
    mvl: () => { movePage(SCN.cur, SCN.cur - 1); SCN.cur--; editView(); }, mvr: () => { movePage(SCN.cur, SCN.cur + 1); SCN.cur++; editView(); },
    del: () => delPage(SCN.cur, editView),
    filt: async () => { const p = d.pages[SCN.cur]; p.filt = d.filt = b.dataset.scf; $$('.scf', SCN.el).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); await scProcess(p); scanSave(); },
    filtall: () => lookAll(d.pages[SCN.cur].filt),
  };
  A[a] && A[a]();
}
function editEdges(i) { const p = SCN.d.pages[i], [tl, tr, br, bl] = p.q; SCN.crop = {pid: p.pid, two: false, half: p.half, pts: {tl, tr, br, bl}, truth: (SCN.d.truths || {})[p.pid] || null, edit: i}; cropView(); }
async function lookAll(f) {
  const d = SCN.d; d.filt = f; d.pages.forEach(p => { p.filt = f; }); scanSave();
  toast(`“${SCAN_FILTERS.find(x => x[0] === f)[1]}” on all ${d.pages.length} pages`);
  for (const p of d.pages) await scProcess(p); scanSave();
}
document.addEventListener('keydown', e => {
  if (!SCN.el || $('#layer > .ov') || menuEl) return;
  const typing = e.target.matches && e.target.matches('input, textarea, select');
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return scBack(); }
  if (typing) return;
  if (SCN.view === 'cam' && e.key === ' ') { e.preventDefault(); e.stopImmediatePropagation(); return shoot(); }
  if (SCN.view === 'crop' && e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); return cropOk2(); }
  if (SCN.view === 'edit' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { const n = SCN.cur + (e.key === 'ArrowRight' ? 1 : -1); if (n >= 0 && n < SCN.d.pages.length) { SCN.cur = n; editView(); } e.stopImmediatePropagation(); }
}, true);

/* ---- where scanning starts: Add books, Settings, search, and a PDF's ⋯ menu ---- */
function scanCard() {
  const ds = S.scans.filter(d => d.pages.length).sort((a, b) => b.at - a.at);
  return `<div class="scancard"><span class="scicon">${ico('cam', 24)}</span><span class="grow"><b>Scan a print book</b><small>Photograph the pages. They're straightened, cleaned up and saved as a PDF.</small></span><button class="btn sm pri" data-act="scan">Scan pages</button></div>
    ${ds.length ? `<h3 style="margin:14px 0 4px">Scans in progress</h3>${ds.map(d => `<div class="row"><span class="scdthumb">${d.pages[0].out ? `<img src="${d.pages[0].out}" alt="">` : ''}</span><span class="grow">${esc(scName(d))}<small>${d.pages.length} page${d.pages.length > 1 ? 's' : ''} · ${ago(d.at)}</small></span><button class="btn sm" data-act="scanresume" data-sid="${d.id}">Continue</button><button class="ib" data-act="scandel" data-sid="${d.id}" aria-label="Delete this scan">${ico('trash', 18)}</button></div>`).join('')}` : ''}`;
}
function scanDel(id) {
  const d = S.scans.find(x => x.id === id); if (!d) return; scanDrop(d); closeOv(); importSheet();
  toast('Scan deleted', 'Undo', () => { S.scans.push(d); try { scanDB.put(d); } catch {} });
}
