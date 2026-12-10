/* ---------- mockup strip + start (last, so every part is loaded) ---------- */
$('#mkWrap').onclick = () => wrapped();
$('#mkKeys').onclick = () => keysSheet();
$('#mkReset').onclick = () => { store.clear(); location.hash = ''; location.reload(); };
app().innerHTML = shellHTML();
applyLibOpen(); mk(); applyLook(); route();
addEventListener('hashchange', route);
