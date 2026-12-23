/* ---------- app icon setting, and the 3D pictures on empty screens ---------- */
// S.icon is this device's choice (not synced). Pictures: public/icons, made by scripts/icons.sh.
S.icon = API.appicon.known(store.get('icon', 'default'));
const aiNote = () => API.kind === 'android' ? 'Your home screen can take a few seconds to show the new icon, and some launchers move it to the end of the app list. With themed icons turned on, Android colors it to match your wallpaper instead.'
  : API.kind === 'desktop' ? (/Windows/.test(navigator.userAgent) ? 'Changes the window and taskbar icon while the app is open. A pinned shortcut and the Start menu keep the default one.' : 'Changes the window, taskbar and app menu icon. Some desktops show the new one in the menu only after you sign in again, and in a Flatpak or Snap the menu keeps the default.')
  : 'Browsers can\'t change the icon of an installed web app, so this changes the browser tab and the logo inside the app only.';
const aiGroup = () => `<div class="group" id="aigroup"><h3>App icon</h3><div class="aipick" role="radiogroup" aria-label="App icon">${API.appicon.VARIANTS.map(([v, l]) => `<button role="radio" aria-checked="${S.icon === v}" tabindex="${S.icon === v ? 0 : -1}" class="${S.icon === v ? 'on' : ''}" data-ai="${v}"><img class="aimg" src="${API.appicon.src(v, 72)}" width="66" height="66" alt=""><span>${l}</span></button>`).join('')}</div><p class="xs muted" style="margin:2px 0 14px">${aiNote()}</p></div>`;
{ const old = SETS.appearance; SETS.appearance = () => { const h = old(), at = h.indexOf('<div class="group"><h3>Color theme</h3>'); return h.slice(0, at) + aiGroup() + h.slice(at); }; }
function aiShow(v) {
  S.icon = v; save('icon');
  $$('img.applogo').forEach(i => { i.src = API.appicon.src(v, i.width); });
  const g = $('#aigroup'); if (g) { const had = g.contains(document.activeElement); g.outerHTML = aiGroup(); if (had) $('#aigroup .on').focus({preventScroll: true}); }
}
let aiBusy = false;
async function aiPick(v) {
  if (aiBusy || v === S.icon) return;
  const was = S.icon; aiBusy = true; aiShow(v);
  try { await API.appicon.set(v); toast(API.kind === 'web' ? 'Tab icon changed' : 'App icon changed'); }
  catch (e) { aiShow(was); toast('Couldn\'t change the icon: ' + (e.message || e)); }
  aiBusy = false;
}
document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('[data-ai]'); if (t) { ev.stopPropagation(); aiPick(t.dataset.ai); } }, true);
document.addEventListener('keydown', ev => { // arrow keys move between icons, like any radio group
  const t = ev.target.closest && ev.target.closest('.aipick button'), d = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[ev.key]; if (!t || !d) return;
  ev.preventDefault(); ev.stopPropagation(); const l = $$('.aipick button'); l[(l.indexOf(t) + d + l.length) % l.length].click();
}, true);
API.appicon.tab(S.icon);
// The system is what counts: after "Erase everything" or a restored backup the two could differ.
API.appicon.current().then(v => { if (v && v !== S.icon) aiShow(v); }, () => {});
