/* ---------- round 15: app icon options, the app icon setting, settings icon tiles ---------- */
// The drawings come from design/icons/concepts.js (build.sh puts it in just before this part).
// S.icon = {id: concept, v: variant}. The concept is Dan's choice for the app; the variant is what a
// person using the app can switch in Settings › Appearance › App icon.
S.icon = Object.assign({id: 'spines', v: 'default'}, store.get('icon', {}));
const AI_NAMES = {walnut: 'Walnut', indigo: 'Indigo', sand: 'Sand', ruby: 'Ruby', aqua: 'Aqua', violet: 'Violet', midnight: 'Midnight', coral: 'Coral', amber: 'Amber', mint: 'Mint', slate: 'Slate', oak: 'Oak', forest: 'Forest', ocean: 'Ocean', plum: 'Plum'};
const AI_CACHE = {};
// o: small (simple drawing), crop (no margin around the tile, for use inside the app)
function aiSrc(id, v = 'default', o = {}) {
  const k = [id, v, !!o.small, !!o.crop].join();
  if (AI_CACHE[k]) return AI_CACHE[k];
  let s = icoSvg(id, v === 'default' || v === 'minimal' ? undefined : v, {minimal: v === 'minimal', small: o.small && v !== 'minimal'});
  if (o.crop || o.small) s = s.replace('viewBox="0 0 1024 1024"', 'viewBox="92 92 840 840"');
  return AI_CACHE[k] = 'data:image/svg+xml,' + encodeURIComponent(s);
}
const aiImg = (id, v, px, o = {}) => `<img class="aimg" src="${aiSrc(id, v, Object.assign({small: px <= 32}, o))}" width="${px}" height="${px}" alt="">`;
const aiVars = c => [['default', 'Default'], ['dark', 'Dark'], ['light', 'Light'], ['minimal', 'Minimal'], ...c.vars.map(v => [v, AI_NAMES[v]])];
const aiNum = id => ICO_CONCEPTS.findIndex(c => c.id === id) + 1;
function aiApply(id, v) { S.icon = {id, v}; save('icon'); const b = $('.brand'); if (b) b.innerHTML = logo() + '<span>FluidLibrary</span>'; }

// A 3D picture for an empty screen: a concept's object without its tile.
const art = (id, view, s = 132) => `<img class="art" src="data:image/svg+xml,${encodeURIComponent(icoSvg(id, undefined, {part: 'object', view}))}" width="${s}" height="${s}" alt="">`;

/* ---- the options page (for choosing; not part of the app) ---- */
function aiGallery() {
  const ov = sheet('App icon options', `<p class="muted" style="margin:12px 0 4px">Twelve original ideas, all on the same grid with the same light. Open one to see it small, on different backgrounds and in its other colors. You picked number 1, Three spines.</p>
    <div class="aigrid">${ICO_CONCEPTS.map((c, i) => `<button class="aicard ${S.icon.id === c.id ? 'on' : ''}" data-ai="open" data-id="${c.id}">${aiImg(c.id, 'default', 150)}<b>${i + 1}. ${c.n}</b><small>${c.d}</small></button>`).join('')}</div>
    <h3 style="margin-top:26px">All together at home-screen size</h3>
    <div class="aibgs">${[['light', 'Light'], ['dark', 'Dark'], ['photo', 'Colorful']].map(([k, l]) => `<div class="aibg ${k}" aria-label="${l} background">${ICO_CONCEPTS.map(c => `<span>${aiImg(c.id, 'default', 60, {crop: true})}</span>`).join('')}</div>`).join('')}</div>`,
    {onClose: () => { if (S.view === 'icons') go('prefs-appearance'); }});
  ov.classList.add('aiov'); ov.querySelector('.sheet').classList.add('page');
}
function aiOne(id) {
  const c = icoBy(id), n = aiNum(id), at = (k) => ICO_CONCEPTS[(n - 1 + k + ICO_CONCEPTS.length) % ICO_CONCEPTS.length].id;
  const sizes = [128, 64, 48, 32, 24, 16];
  const ov = sheet(`${n}. ${c.n}`, `<div class="aihero">${aiImg(id, 'default', 256)}<div><p style="margin:0 0 14px">${c.d}.</p>
      <div class="airow"><button class="btn pri" data-ai="use" data-id="${id}">${S.icon.id === id ? 'In use in this mockup' : 'Try it in the mockup'}</button></div><p class="xs muted">Trying it changes the logo and Settings › Appearance › App icon here. To choose it for real, tell Claude “number ${n}”.</p></div></div>
    <h3>At real sizes</h3><div class="aibgs">${['light', 'dark', 'photo'].map(k => `<div class="aibg sz ${k}">${sizes.map(s => `<span>${aiImg(id, 'default', s, {crop: true})}<small>${s}</small></span>`).join('')}</div>`).join('')}</div>
    <p class="xs muted">32 px and smaller use a simpler drawing with the same shapes and colors.</p>
    <h3>Icons people could switch to</h3><div class="aivars">${aiVars(c).map(([v, l]) => `<span>${aiImg(id, v, 84)}<small>${l}</small></span>`).join('')}</div>`,
    {back: () => {}, foot: `<button class="btn" data-ai="open" data-id="${at(-1)}">${ico('chevl', 16)}Previous</button><button class="btn" data-ai="open" data-id="${at(1)}">Next${ico('chevr', 16)}</button>`});
  ov.classList.add('aione'); ov.querySelector('.sheet').classList.add('page');
}
views.icons = p => Object.assign({}, views.home(p), {after: () => setTimeout(() => { if (S.view === 'icons' && !$('.aiov')) aiGallery(); })});
{ const b = document.createElement('button'); b.id = 'mkIcons'; b.textContent = 'App icon options'; $('#mkWrap').before(b); b.onclick = () => go('icons'); }

/* ---- Settings › Appearance › App icon ---- */
const aiNote = () => ({
  phone: 'Your home screen can take a few seconds to show the new icon, and some launchers move it to the end of the app list. With themed icons turned on, Android colors it to match your wallpaper instead.',
  tablet: 'Your home screen can take a few seconds to show the new icon, and some launchers move it to the end of the app list.',
  desktop: 'Changes the window and taskbar icon. A shortcut you pinned earlier can keep the old one until you pin it again.',
  web: 'Browsers can\'t change the icon of an installed web app, so this changes the browser tab and the logo inside the app only.'}[S.plat]);
const aiGroup = () => { const c = icoBy(S.icon.id);
  return `<div class="group" id="aigroup"><h3>App icon</h3><div class="aipick" role="radiogroup" aria-label="App icon">${aiVars(c).map(([v, l]) => `<button role="radio" aria-checked="${S.icon.v === v}" class="${S.icon.v === v ? 'on' : ''}" data-ai="var" data-v="${v}">${aiImg(c.id, v, 72)}<span>${l}</span></button>`).join('')}</div><p class="xs muted" style="margin:2px 0 14px">${aiNote()}</p></div>`; };
{ const old = SETS.appearance; SETS.appearance = () => { const h = old(), at = h.indexOf('<div class="group"><h3>Color theme</h3>'); return h.slice(0, at) + aiGroup() + h.slice(at); }; }

document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-ai]'); if (!t) return; ev.stopPropagation();
  const a = t.dataset.ai, id = t.dataset.id;
  if (a === 'open') { $$('.aione').forEach(o => closeOv(o)); return aiOne(id); }
  if (a === 'use') { aiApply(id, 'default'); t.textContent = 'In use in this mockup'; $$('.aicard').forEach(x => x.classList.toggle('on', x.dataset.id === id)); return toast('The mockup now uses this icon'); }
  if (a === 'var') { aiApply(S.icon.id, t.dataset.v); $('#aigroup').outerHTML = aiGroup(); const f = $(`#aigroup [data-v="${S.icon.v}"]`); f && f.focus({preventScroll: true}); toast(S.plat === 'web' ? 'Tab icon changed' : 'App icon changed'); }
}, true);
document.addEventListener('keydown', ev => { // arrow keys move between icons, like any radio group
  const t = ev.target.closest && ev.target.closest('.aipick button'), d = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[ev.key]; if (!t || !d) return;
  ev.preventDefault(); ev.stopPropagation(); const l = $$('.aipick button'); l[(l.indexOf(t) + d + l.length) % l.length].click();
}, true);
