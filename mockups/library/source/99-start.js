/* ---------- mockup strip + start (last, so every part is loaded) ---------- */
$('#mkWrap').onclick = () => wrapped();
$('#mkKeys').onclick = () => keysSheet();
$('#mkReset').onclick = () => { store.clear(); location.hash = ''; location.reload(); };
S.shape = store.get('shape', 'fit');
app().innerHTML = shellHTML();
watchShape();
applyLibOpen(); mk(); applyLook(); route();
addEventListener('hashchange', route);

applyShapeFrame(); addEventListener('resize', applyShapeFrame);
