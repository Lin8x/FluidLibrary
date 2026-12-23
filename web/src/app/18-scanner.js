/* ---------- scan a print book with the camera ---------- */
// Photograph the pages of a print book (one page, or both pages of an open book at once), drag the
// corners to the page edges, and the pages are straightened, cleaned up and saved as a PDF book (or
// added to a PDF already in the library). Edges never snap by themselves: "Find edges" does it on
// request, only after a photo is taken. A scan in progress is saved on the device after every change
// and can be picked up later from Add books. Everything runs on the device; nothing is uploaded.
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
S.scans = [];
const SCN = {el: null, d: null, view: 'cam', two: false, stream: null, camErr: null, torch: false, crop: null, cur: 0, ins: null, rep: null, batch: false, img: new Map(), px: new Map()};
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
const scName = d => d.name || (scTarget(d) ? 'Pages for “' + scTarget(d).t + '”' : 'Untitled scan');
const tool = (sc, i, l, o = '') => `<button class="sctool" data-sc="${sc}" ${o}>${ico(i, 22)}<span>${l}</span></button>`;

/* ---- 1. camera ---- */
function camView() {
  SCN.view = 'cam'; const d = SCN.d, n = d.pages.length, last = d.pages[SCN.ins != null ? Math.max(0, SCN.ins - 1) : n - 1], tb = scTarget(d);
  const back = SCN.rep != null || SCN.ins != null, live = !!SCN.stream;
  SCN.el.className = 'scan dark';
  SCN.el.innerHTML = `<div class="scbar"><button class="ib" data-sc="close" aria-label="${back ? 'Back to pages' : 'Close'}">${ico(back ? 'chevl' : 'x')}</button>
      <h2>${SCN.rep != null ? 'Retake page ' + (SCN.rep + 1) : SCN.ins != null ? 'Add pages after page ' + SCN.ins : esc(tb ? 'Add pages to “' + tb.t + '”' : 'Scan pages')}</h2>
      ${live && SCN.torchOk ? `<button class="ib" data-sc="torch" aria-label="Light ${SCN.torch ? 'on' : 'off'}" aria-pressed="${SCN.torch}">${ico(SCN.torch ? 'flash' : 'flashoff')}</button>` : ''}
      <button class="scpill ${SCN.batch ? 'on' : ''}" data-sc="batch" aria-pressed="${SCN.batch}" title="Keep shooting and check the edges at the end">${ico('batch', 16)}Batch</button></div>
    <div class="scvf"><div class="scfr ${SCN.two ? 'two' : ''}" id="scfr">${live ? `<div class="scguide"><i></i><i></i><i></i><i></i>${SCN.two ? '<b></b>' : ''}</div><div class="scflash"></div>` : SCN.camErr ? `<div class="scnocam">${ico('cam', 34)}<b>${esc(SCN.camErr)}</b><span>Take a photo with your camera app instead, or pick photos you already have.</span>
        <div class="scnob"><label class="btn pri">${ico('cam', 18)}Take a photo<input type="file" accept="image/*" capture="environment" hidden data-scfiles></label><label class="btn">${ico('photos', 18)}Choose photos<input type="file" accept="image/*" multiple hidden data-scfiles></label></div><button class="linkbtn" data-sc="camretry">Try the camera again</button></div>` : '<div class="scnocam"><span class="spin"></span><span>Starting the camera…</span></div>'}</div></div>
    <p class="schint">${SCN.two ? 'Fit both pages of the open book in the frame. They are saved as two pages.' : 'Fit the whole page in the frame. You set the edges after each photo.'}</p>
    <div class="scmode" role="group" aria-label="What to photograph"><button data-sc="mode1" class="${SCN.two ? '' : 'on'}" aria-pressed="${!SCN.two}">${ico('page1', 16)}One page</button><button data-sc="mode2" class="${SCN.two ? 'on' : ''}" aria-pressed="${SCN.two}">${ico('spread', 16)}Two pages</button></div>
    <div class="scctl">
      <button class="scstack" data-sc="pages" ${n ? '' : 'disabled'} aria-label="Review ${n} pages">${last && last.out ? `<img src="${last.out}" data-scpg="${last.id}" alt="">` : last ? '<span class="spin"></span>' : ''}${n ? `<b>${n}</b>` : ''}</button>
      <button class="shutter" data-sc="shoot" aria-label="Take photo (Space)" ${live ? '' : 'disabled'}><i></i></button>
      <label class="scimp" tabindex="0">${ico('photos', 22)}<span>Import</span><input type="file" accept="image/*" multiple hidden data-scfiles></label>
    </div>
    ${n && SCN.rep == null ? `<div class="scdone"><button class="btn pri" data-sc="pages">Done · ${n} page${n > 1 ? 's' : ''}</button></div>` : ''}`;
  if (live) {
    const v = document.createElement('video'), fr = $('#scfr', SCN.el); v.autoplay = v.muted = v.playsInline = true; v.setAttribute('playsinline', ''); v.srcObject = SCN.stream; fr.prepend(v); fr.classList.add('live');
    // the frame takes the camera's own shape, so what you see is exactly what the photo holds
    const fit = () => { const box = fr.parentElement; if (!v.videoWidth || !box) return; const bw = box.clientWidth - 28, bh = box.clientHeight - 16, s = Math.min(bw / v.videoWidth, bh / v.videoHeight); fr.style.width = Math.round(v.videoWidth * s) + 'px'; fr.style.height = Math.round(v.videoHeight * s) + 'px'; };
    v.addEventListener('loadedmetadata', fit); v.addEventListener('resize', fit); if (SCN.ro2) SCN.ro2.disconnect(); SCN.ro2 = new ResizeObserver(fit); SCN.ro2.observe(fr.parentElement);
    v.play().catch(() => {});
  }
  else if (!SCN.camErr) startCam();
}
// The back camera, as sharp as it offers. Without one (or without permission) the screen offers the camera app and photos instead.
async function startCam() {
  if (SCN.starting) return; SCN.starting = true;
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nocam');
    SCN.stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: 'environment'}, width: {ideal: 3840}, height: {ideal: 2160}}, audio: false});
    const tr = SCN.stream.getVideoTracks()[0], caps = tr && tr.getCapabilities ? tr.getCapabilities() : {};
    SCN.torchOk = !!caps.torch; SCN.torch = false;
    if (!SCN.el) return stopCam();
  } catch (e) {
    SCN.camErr = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'FluidLibrary isn\'t allowed to use the camera' : 'No camera is available here';
  } finally { SCN.starting = false; }
  if (SCN.el && SCN.view === 'cam') camView();
}
async function toggleTorch() {
  const tr = SCN.stream && SCN.stream.getVideoTracks()[0]; if (!tr) return;
  try { await tr.applyConstraints({advanced: [{torch: !SCN.torch}]}); SCN.torch = !SCN.torch; } catch { toast('The light can\'t be switched on here'); }
  camView();
}
function addPhoto(dataURL) { const pid = uid(); SCN.d.photos[pid] = dataURL; return pid; }
async function shoot() {
  const v = $('video', SCN.el); if (!v || !v.videoWidth) return;
  const fl = $('.scflash', SCN.el); if (fl) { fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); }
  const k = Math.min(1, 2600 / Math.max(v.videoWidth, v.videoHeight)), c = mkCanvas(Math.round(v.videoWidth * k), Math.round(v.videoHeight * k));
  c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
  const pid = addPhoto(c.toDataURL('image/jpeg', .9));
  const crop = {pid, two: SCN.two, pts: defPts(SCN.two), isNew: true};
  if (SCN.batch && SCN.rep == null) { await commitCrop(crop, false); camView(); return; }
  SCN.crop = crop; setTimeout(cropView, animOn() ? 200 : 0);
}

async function scImportFiles(files) {
  files = [...files].filter(f => /^image\//.test(f.type)); if (!files.length) return;
  for (const f of files) {
    const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
    const im = await scImg(url).catch(() => null); if (!im) continue;
    const k = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight)), c = mkCanvas(Math.round(im.naturalWidth * k), Math.round(im.naturalHeight * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const pid = addPhoto(c.toDataURL('image/jpeg', .88)), crop = {pid, two: SCN.two, pts: defPts(SCN.two), isNew: true};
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
  let f = await scFindEdges(c.pid, spread);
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
  c.pid = pid; c.im = null; c.half = null; cropView();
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
  SCN.crop = {pid: pg.pid, two: false, half: pg.half, pts: {tl, tr, br, bl}, queue: list, qi};
  cropView();
}

/* ---- 3. pages: order, fix, add more ---- */
function pagesView() {
  stopCam(); SCN.view = 'pages'; const d = SCN.d, n = d.pages.length, unset = d.pages.map((p, i) => p.set ? -1 : i).filter(i => i >= 0), tb = scTarget(d);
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
const scTarget = d => (d && d.target && byId(d.target)) || null;
const SCAN_Q = {hi: [2400, .92], std: [1700, .84], lo: [1150, .7]};
function finishSheet() {
  const d = SCN.d, n = d.pages.length, tb = scTarget(d), genres = [...new Set(['Nonfiction', 'Fiction', 'Cooking', 'Kids', 'Comics', ...allBooks().map(b => b.genre).filter(Boolean)])];
  const o = {cover: 0, title: d.name || '', author: '', genre: 'Nonfiction', size: 'scan', q: 'std', where: 'end', after: 1, copy: false};
  const bytes = d.pages.reduce((s, p) => s + (p.out ? p.out.length * .75 : 250000), 0), mb = f => fmtSize(bytes * f);
  const body = () => tb ? `
      <div class="sctarget"><span class="sccv">${cover(tb)}</span><span class="grow"><b>${n} new page${n === 1 ? '' : 's'} for “${esc(tb.t)}”</b><small>${esc(tb.a)} · ${tb.pages} pages now</small></span></div>
      <h3 style="margin-top:16px">Where should they go?</h3>
      <div class="seg wide" data-scseg="where"><button data-v="start" class="${o.where === 'start' ? 'on' : ''}">At the start</button><button data-v="end" class="${o.where === 'end' ? 'on' : ''}">At the end</button><button data-v="after" class="${o.where === 'after' ? 'on' : ''}">After a page</button></div>
      ${o.where === 'after' ? `<label class="row"><span class="grow">After page</span><input type="number" min="1" max="${tb.pages}" value="${o.after}" data-sco="after" style="width:90px"></label>` : ''}
      <p class="xs muted">The book's file is replaced by one with the new pages. Your place, highlights and notes stay with the book.</p>` : `
      <div class="sccov"><div class="cvbig"><img src="${d.pages[o.cover].out || ''}" alt="Cover"></div><div class="grow">
        <label class="fl"><span>Title</span><input type="text" data-sco="title" value="${esc(o.title)}" placeholder="Book title"></label>
        <label class="fl"><span>Author</span><input type="text" data-sco="author" value="${esc(o.author)}" placeholder="Author"></label>
        <label class="fl"><span>Category</span><select data-sco="genre">${genres.map(g => `<option ${g === o.genre ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
      </div></div>
      <div class="row"><span class="grow">Cover<small>Page ${o.cover + 1} of your scan</small></span><button class="btn sm ghost" data-scx="cov-" aria-label="Previous page as cover">${ico('chevl', 16)}</button><button class="btn sm ghost" data-scx="cov+" aria-label="Next page as cover">${ico('chevr', 16)}</button></div>
      <h3 style="margin-top:16px">Page size</h3>
      <div class="seg wide" data-scseg="size"><button data-v="scan" class="${o.size === 'scan' ? 'on' : ''}">As scanned</button><button data-v="a4" class="${o.size === 'a4' ? 'on' : ''}">A4</button><button data-v="letter" class="${o.size === 'letter' ? 'on' : ''}">Letter</button><button data-v="a5" class="${o.size === 'a5' ? 'on' : ''}">A5</button></div>
      <h3 style="margin-top:16px">Quality</h3>
      <div class="seg wide" data-scseg="q"><button data-v="hi" class="${o.q === 'hi' ? 'on' : ''}">Best · about ${mb(1.7)}</button><button data-v="std" class="${o.q === 'std' ? 'on' : ''}">Standard · about ${mb(1)}</button><button data-v="lo" class="${o.q === 'lo' ? 'on' : ''}">Smaller · about ${mb(.45)}</button></div>
      <label class="row"><span class="grow">Also save a copy of the PDF<small>You pick where it goes</small></span><input type="checkbox" class="sw" data-sco="copy" ${o.copy ? 'checked' : ''}></label>
      <p class="xs muted">Next you can check the details and look the book up online, like any book you add. Nothing leaves this device unless you search.</p>`;
  const ov = sheet(tb ? 'Add the pages' : 'Save as a book', '<div id="scfin"></div>', {foot: `${tb ? '' : `<button class="btn ghost" data-scx="pdf">${ico('dl', 18)}Save PDF only</button>`}<button class="btn pri" data-scx="go">${tb ? `Add ${n} page${n === 1 ? '' : 's'}` : 'Continue'}</button>`});
  const draw = () => { $('#scfin', ov).innerHTML = body(); };
  draw();
  const set = e => { const k = e.target.dataset.sco; if (k) o[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? +e.target.value : e.target.value; };
  ov.addEventListener('input', set); ov.addEventListener('change', set);
  ov.addEventListener('click', e => {
    const sb = e.target.closest('[data-scseg] [data-v]'); if (sb) { e.stopPropagation(); o[sb.parentElement.dataset.scseg] = sb.dataset.v; return draw(); }
    const b = e.target.closest('[data-scx]'); if (!b || b.disabled) return; const x = b.dataset.scx;
    if (x === 'cov-' || x === 'cov+') { o.cover = (o.cover + (x === 'cov+' ? 1 : n - 1)) % n; return draw(); }
    if (x === 'pdf') return savePdfCopy(d, o, b);
    if (x === 'go') { closeOv(ov); return tb ? addToBook(d, tb, o) : makeBook(d, o); }
  });
}
// The pages as JPEGs at the quality picked (the scanner keeps them a little larger).
async function scJpegs(d, q = 'std') {
  const [max, qual] = SCAN_Q[q] || SCAN_Q.std, out = [];
  for (const p of d.pages) {
    if (!p.out) await scProcess(p);
    const im = await scImg(p.out), k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = mkCanvas(Math.round(im.naturalWidth * k), Math.round(im.naturalHeight * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', qual));
    out.push({jpg: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height});
  }
  return out;
}
// A data: URL as a Blob, without fetch (the app's content policy doesn't let fetch read data: URLs).
function dataBlob(url) { const [h, b64] = url.split(','), bin = atob(b64), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], {type: (h.match(/data:([^;]+)/) || [, 'image/jpeg'])[1]}); }
const scFileName = (o, d) => (String((o && o.title) || scName(d)).replace(/[\\/:*?"<>|]+/g, '').trim() || 'Scan') + '.pdf';
async function savePdfCopy(d, o, btn) {
  if (btn) btn.disabled = true;
  try {
    const pdf = await API.scanPdf(await scJpegs(d, o && o.q), {size: (o && o.size) || 'scan', title: o && o.title, author: o && o.author});
    const n = await API.saveFiles([{name: scFileName(o, d), data: pdf, type: 'application/pdf'}]);
    if (n) toast('PDF saved');
  } catch (e) { toast('Couldn\'t make the PDF: ' + (e && e.message || e)); }
  finally { if (btn) btn.disabled = false; }
}
function scSteps(title, steps) {
  const ov = sheet(title, `<div class="impsteps">${steps.map(([a, b]) => `<div class="st"><i></i><span><b>${esc(a)}</b><br><small class="muted">${esc(b)}</small></span></div>`).join('')}</div>`);
  const els = $$('.impsteps .st', ov); return {ov, mark: (k, st, msg) => { if (!els[k]) return; els[k].className = 'st ' + st; if (msg != null) els[k].querySelector('small').textContent = msg; }};
}
async function makeBook(d, o) {
  const n = d.pages.length, title = o.title.trim();
  const {ov, mark} = scSteps('Making your book', [['Preparing ' + n + ' page' + (n > 1 ? 's' : ''), 'Straightened and cleaned up as you set them'], ['Making the PDF', ''], ['Reading it back', 'Cover and details']]);
  try {
    mark(0, 'run'); const jp = await scJpegs(d, o.q); mark(0, 'done'); mark(1, 'run');
    const pdf = await API.scanPdf(jp, {size: o.size, title, author: o.author.trim()}); mark(1, 'done', fmtSize(pdf.length) + ' · ' + n + ' pages'); mark(2, 'run');
    if (o.copy) await API.saveFiles([{name: scFileName(o, d), data: pdf, type: 'application/pdf'}]).catch(() => 0);
    const f = new File([pdf], scFileName(o, d), {type: 'application/pdf'}), imp = await API.readFile(f);
    if (!title) imp.meta.title = scName(d) === 'Untitled scan' ? 'Scanned book' : scName(d);
    const cov = await API.coverFrom(dataBlob(d.pages[o.cover].out)).catch(() => null);
    if (cov) { imp.cover = cov.url; imp.colors = cov.colors; }
    mark(2, 'done'); closeOv(ov);
    const dd = d; scanClose(false);
    // the usual review screen, so the details can be checked online like any book you add
    reviewImport(sheet('', ''), imp, {genre: o.genre, src: 'Scanned with FluidLibrary', onAdded: () => scanDrop(dd)});
  } catch (e) { mark(1, 'err', 'Couldn\'t make the PDF: ' + (e && e.message || e)); }
}
async function addToBook(d, tb, o) {
  const n = d.pages.length;
  const {ov, mark} = scSteps('Adding pages', [['Preparing ' + n + ' page' + (n > 1 ? 's' : ''), 'Straightened and cleaned up as you set them'], ['Adding them to “' + tb.t + '”', ''], ['Saving the book', '']]);
  try {
    mark(0, 'run'); const jp = await scJpegs(d, 'std'); mark(0, 'done'); mark(1, 'run');
    const old = await API.storage.loadBook(tb.hash); if (!old) throw new Error('This book\'s file isn\'t on this device');
    const at = o.where === 'start' ? 0 : o.where === 'after' ? Math.max(0, o.after | 0) : 1e9;
    const r = await API.insertScanPages(old, jp, at); mark(1, 'done', r.pages + ' pages now'); mark(2, 'run');
    const hash = await API.sha256(r.bytes), oldHash = tb.hash;
    await API.storage.saveBook(hash, r.bytes);
    API.call('put', {kind: 'book', id: tb.id, patch: {hash, size: r.bytes.length, pages: r.pages}}); API.flush && API.flush();
    // the old file goes once no book uses it
    if (!API.call('find_file', {hash: oldHash})) API.storage.saveBook(oldHash, undefined).catch(() => {});
    mark(2, 'done'); closeOv(ov); loadData();
    scanDrop(d); scanClose(false); go('book-' + tb.id);
    toast(`${n} page${n > 1 ? 's' : ''} added to “${tb.t}”`);
  } catch (e) { mark(1, 'err', String(e && e.message || e)); }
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
    close: scBack, later: () => scanClose(), camretry: () => { SCN.camErr = null; camView(); }, torch: toggleTorch, shoot, pages: pagesView, topages: pagesView,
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
    pmore: () => menu(b, mItems([['check', 'Check every page\'s edges', 'corners'], ['look', 'Same look on every page', 'filt'], ['pdf', 'Save as a PDF file', 'dl'], '-', ['del', 'Delete this scan', 'trash']]), v => {
      if (v === 'check') startQueue(d.pages.map((_, k) => k)); if (v === 'look') lookAll(d.pages[0] ? d.pages[0].filt : 'clean'); if (v === 'pdf') savePdfCopy(d);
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
function editEdges(i) { const p = SCN.d.pages[i], [tl, tr, br, bl] = p.q; SCN.crop = {pid: p.pid, two: false, half: p.half, pts: {tl, tr, br, bl}, edit: i}; cropView(); }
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
