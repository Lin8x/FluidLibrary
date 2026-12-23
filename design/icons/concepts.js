/* ---------- app icon concepts ----------
   The drawings behind every FluidLibrary icon option, as layered SVG on Apple's Big Sur grid:
   a 1024 canvas with an 824 squircle in the middle, the same for every icon.
   icoSvg(concept, scheme, o) returns a full SVG with named layers: tile, object, gloss.
   o.small: the simpler drawing for 16 to 32 px.  o.minimal: the simple drawing in two flat tones.
   Plain script, no imports: the mockup includes it as is and export-concepts.mjs runs it in Node. */
const ICO_SQ = (() => { // continuous-corner squircle, 824 wide, at 100,100
  const w = 824, r = 185.4, o = 100, f = n => +n.toFixed(2);
  const k = [1.528665, 1.08849296, .86840694, .63149379, .07491139, .37282383, .16905956].map(x => x * r);
  const q = (fx) => fx.map(([x, y]) => `${f(o + x)} ${f(o + y)}`).join(' ');
  const [a, b, c, d, e, g, h] = k;
  return `M${q([[a, 0]])}L${q([[w - a, 0]])}C${q([[w - b, 0], [w - c, 0], [w - d, e]])}C${q([[w - g, h], [w - h, g], [w - e, d]])}C${q([[w, c], [w, b], [w, a]])}` +
    `L${q([[w, w - a]])}C${q([[w, w - b], [w, w - c], [w - e, w - d]])}C${q([[w - h, w - g], [w - g, w - h], [w - d, w - e]])}C${q([[w - c, w], [w - b, w], [w - a, w]])}` +
    `L${q([[a, w]])}C${q([[b, w], [c, w], [d, w - e]])}C${q([[g, w - h], [h, w - g], [e, w - d]])}C${q([[0, w - c], [0, w - b], [0, w - a]])}` +
    `L${q([[0, a]])}C${q([[0, b], [0, c], [e, d]])}C${q([[h, g], [g, h], [d, e]])}C${q([[c, 0], [b, 0], [a, 0]])}Z`;
})();
// Tile colors, top to bottom.
const ICO_TILES = {
  walnut: ['#b98455', '#5a3219'], indigo: ['#5f7cf2', '#2634a8'], sand: ['#fbeed6', '#dfbd8c'], ruby: ['#f4586a', '#a3122f'],
  aqua: ['#56d8e4', '#0a74a8'], violet: ['#a878f5', '#5227b0'], midnight: ['#3a4684', '#0f1433'], coral: ['#ffa183', '#e0483f'],
  amber: ['#ffd25e', '#f0921b'], mint: ['#8ce8c4', '#17926f'], slate: ['#8fa6bd', '#3b4e66'], oak: ['#d9a469', '#94602f'],
  forest: ['#4fb274', '#135035'], ocean: ['#4fb0f5', '#0f4f9e'], plum: ['#c06fb4', '#5c1f5c'],
  dark: ['#43464f', '#121318'], light: ['#ffffff', '#dfe3ea'],
};
const icoLG = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
const ICO_SPINE = { // cloth spine colors: edge, light, middle, far edge
  cream: ['#e2d0b6', '#fffcf5', '#f6ead8', '#c9b190'], red: ['#a32431', '#ee6a6c', '#cf3b45', '#7d1722'], blue: ['#1d4f9c', '#6eaaf2', '#3576d0', '#163d7c'],
  green: ['#1c6b4b', '#62c396', '#2f9468', '#12503a'], gold: ['#c07f19', '#ffdc7c', '#eeb03c', '#9a6110'], plum: ['#5f2f86', '#b384dc', '#8650b4', '#472066'],
};
// One book spine standing up, lit from the top left. bands: [y, height, color]
function icoSpine(id, x, y, w, h, col, bands = [], tf = '') {
  const c = ICO_SPINE[col], r = Math.min(26, w * .2);
  return `<g ${tf ? `transform="${tf}"` : ''} filter="url(#obj)">
    <defs>${icoLG(id, [[0, c[0]], [.28, c[1]], [.62, c[2]], [1, c[3]]], 1, 0)}<clipPath id="${id}c"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath></defs>
    <g clip-path="url(#${id}c)"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>
      ${bands.map(([by, bh, bc]) => `<rect x="${x}" y="${y + by}" width="${w}" height="${bh}" fill="${bc}"/><rect x="${x}" y="${y + by + bh}" width="${w}" height="5" fill="#000" opacity=".16"/><rect x="${x}" y="${y + by}" width="${w}" height="4" fill="#fff" opacity=".45"/>`).join('')}
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#side)"/>
      <rect x="${x}" y="${y}" width="${w}" height="9" fill="#fff" opacity=".6"/><rect x="${x}" y="${y + h - 14}" width="${w}" height="14" fill="#000" opacity=".13"/></g></g>`;
}
// Open book seen from the front. y shifts it, k scales it around the middle.
function icoOpen(p, cover, o = {}) {
  const page = (d, m) => { const X = x => m ? 1024 - x : x; return `M512 ${352 + d}C${X(452)} ${300 + d} ${X(340)} ${292 + d} ${X(246)} ${318 + d}Q${X(232)} ${322 + d} ${X(232)} ${338 + d}V${664 + d}Q${X(232)} ${682 + d} ${X(250)} ${678 + d}C${X(344)} ${658 + d} ${X(452)} ${668 + d} 512 ${722 + d}Z`; };
  const both = (d, fill) => `<path d="${page(d)}" fill="${fill}"/><path d="${page(d, 1)}" fill="${fill}"/>`;
  return `<g ${o.tf ? `transform="${o.tf}"` : ''}>
    <defs>${icoLG('cov', [[0, cover[0]], [1, cover[1]]])}${icoLG('pgl', [[0, '#e9e3d8'], [.12, '#fffefb'], [.7, '#fbf7ef'], [.93, '#e0d6c6'], [1, '#b7a993']], 1, 0)}${icoLG('pgr', [[0, '#c4b7a2'], [.08, '#e8dfd1'], [.32, '#fffefb'], [.86, '#fdf9f1'], [1, '#e6ddcf']], 1, 0)}</defs>
    <path filter="url(#obj)" d="M228 344H796Q826 344 826 374V716Q826 746 796 746H574Q560 766 512 766T450 746H228Q198 746 198 716V374Q198 344 228 344Z" fill="url(#cov)"/>
    <path d="M228 346H796Q824 346 824 374" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4"/>
    ${both(34, '#b9ab95')}${both(26, '#efe6d8')}${both(18, '#c9bca7')}${both(10, '#f6efe3')}
    <path d="${page(0)}" fill="url(#pgl)"/><path d="${page(0, 1)}" fill="url(#pgr)"/>
    ${o.extra || ''}</g>`;
}
// Closed hardcover facing you.
function icoBook(id, x, y, w, h, c, o = {}) {
  const g = o.foil || ['#ffe9a8', '#d59a2c'];
  return `<g filter="url(#obj)"><defs>${icoLG(id, [[0, c[0]], [1, c[1]]], .35, 1)}${icoLG(id + 'f', [[0, g[0]], [1, g[1]]], .6, 1)}</defs>
    <rect x="${x}" y="${y + 26}" width="${w}" height="${h}" rx="30" fill="${c[2]}"/>
    <path d="M${x + 14} ${y + h - 30}h${w - 26}v38q0 10 -10 10H${x + 34}q-20 0 -20 -20z" fill="#f7efe0"/>
    <path d="M${x + 20} ${y + h + 1}h${w - 34}M${x + 26} ${y + h + 10}h${w - 40}" stroke="#cdbd9f" stroke-width="3.5" fill="none"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="30" fill="url(#${id})"/>
    <rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="28" fill="none" stroke="url(#rim)" stroke-width="5"/>
    <rect x="${x + w * .13}" y="${y}" width="9" height="${h}" fill="#000" opacity=".22"/><rect x="${x + w * .13 + 9}" y="${y}" width="5" height="${h}" fill="#fff" opacity=".22"/>
    ${o.frame === false ? '' : `<rect x="${x + w * .24}" y="${y + h * .1}" width="${w * .66}" height="${h * .8}" rx="16" fill="none" stroke="url(#${id}f)" stroke-width="9"/>`}</g>`;
}
const ICO_SHELF = (x, y, w, h, c1, c2) => `<g filter="url(#obj)"><defs>${icoLG('shf', [[0, c1], [1, c2]])}</defs><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h * .32}" fill="url(#shf)"/><rect x="${x + 8}" y="${y + 3}" width="${w - 16}" height="5" rx="2.5" fill="#fff" opacity=".7"/></g>`;

/* Each concept: name, idea, tile, the full object, and the simple one. The simple drawing takes
   a main tone (m), a second tone (s) and an accent (a), so the minimal and one-color icons reuse it. */
const ICO_CONCEPTS = [
  {id: 'spines', n: 'Three spines', d: 'Your current icon, redrawn with real depth', tile: 'walnut', vars: ['ocean', 'forest', 'ruby', 'plum'],
    full: t => { const c = t === 'light' ? ['red', 'gold', 'blue'] : ['cream', 'cream', 'cream'], b = t === 'light' ? ['#ffe2a0', '#fff3d2', '#ffe2a0'] : ['#dd9d3b', '#c2503a', '#4c8a68'];
      return ICO_SHELF(222, 726, 580, 44, '#fff8ea', '#d5bd98') +
        icoSpine('a1', 262, 332, 146, 394, c[0], [[48, 24, b[0]], [318, 24, b[0]]]) + icoSpine('a2', 424, 258, 142, 468, c[1], [[56, 24, b[1]], [92, 10, b[1]], [390, 24, b[1]]]) +
        icoSpine('a3', 0, 0, 140, 400, c[2], [[52, 24, b[2]], [322, 24, b[2]]], 'translate(590 339) rotate(-13 0 0)'); },
    small: (m, s, a) => `<rect x="228" y="318" width="154" height="400" rx="30" fill="${m}"/><rect x="410" y="240" width="154" height="478" rx="30" fill="${m}"/><rect width="150" height="412" rx="30" transform="translate(588 326) rotate(-14)" fill="${s}"/><rect x="410" y="310" width="154" height="46" fill="${a}"/><rect x="228" y="388" width="154" height="46" fill="${a}"/><rect x="204" y="742" width="616" height="50" rx="25" fill="${m}"/>`},
  {id: 'shelf', n: 'Bookshelf', d: 'A lit oak nook with a row of colorful books', tile: 'oak', vars: ['walnut', 'slate', 'forest', 'plum'],
    full: t => `<defs>${icoLG('nk', t === 'light' ? [[0, '#aab3c0'], [1, '#dfe5ec']] : [[0, '#000', .62], [1, '#000', .3]])}<clipPath id="nkc"><rect x="196" y="236" width="632" height="552" rx="84"/></clipPath></defs>
      <rect x="196" y="239" width="632" height="553" rx="84" fill="#fff" opacity=".5"/><rect x="196" y="236" width="632" height="552" rx="84" fill="url(#nk)"/>
      <g clip-path="url(#nkc)">` +
        icoSpine('b1', 240, 384, 104, 334, 'red', [[42, 18, '#ffe2a0'], [270, 18, '#ffe2a0']]) + icoSpine('b2', 350, 322, 92, 396, 'gold', [[56, 14, '#fff3d2']]) + icoSpine('b3', 448, 362, 116, 356, 'cream', [[44, 20, '#c2503a'], [290, 20, '#c2503a']]) + icoSpine('b4', 570, 308, 94, 410, 'green', [[50, 16, '#ffe2a0'], [76, 8, '#ffe2a0']]) + icoSpine('b5', 0, 0, 96, 362, 'blue', [[46, 16, '#fff3d2'], [296, 16, '#fff3d2']], 'translate(676 364) rotate(-9)') +
      `<rect x="180" y="718" width="664" height="90" fill="url(#t)"/><rect x="180" y="718" width="664" height="7" fill="#fff" opacity=".55"/><rect x="196" y="236" width="632" height="70" fill="url(#nsh)"/></g><defs>${icoLG('nsh', [[0, '#000', .4], [1, '#000', 0]])}</defs>`,
    small: (m, s, a) => `<rect x="222" y="330" width="130" height="400" rx="24" fill="${s}"/><rect x="376" y="254" width="130" height="476" rx="24" fill="${a}"/><rect x="530" y="310" width="130" height="420" rx="24" fill="${m}"/><rect x="684" y="270" width="118" height="460" rx="24" fill="${s}"/><rect x="190" y="756" width="644" height="44" rx="22" fill="${m}"/>`,
    tones: ['#fff3dc', '#e2505a', '#ffd268']},
  {id: 'open', n: 'Open book', d: 'Bright pages with a red ribbon', tile: 'indigo', vars: ['ruby', 'forest', 'slate', 'violet'],
    full: t => `<g transform="translate(0 -14)">${icoOpen(0, t === 'light' ? ['#6d88f5', '#2c3bb4'] : ['#22307f', '#0e1650'], {extra: `<g filter="url(#con)"><path d="M600 306C628 300 656 297 680 297V560L640 528L600 566Z" fill="url(#rb)"/></g>`})}</g>`,
    small: (m, s, a) => `<path d="M494 356C420 296 300 284 200 306V712C300 690 420 700 494 760Z" fill="${m}"/><path d="M530 356C604 296 724 284 824 306V712C724 690 604 700 530 760Z" fill="${s}"/><path d="M620 306Q680 294 730 296V560L675 512L620 566Z" fill="${a}"/>`,
    tones: ['#ffffff', '#e9ecff', '#f0364a']},
  {id: 'hardcover', n: 'Hardcover', d: 'One emerald book with gold edging, on sand', tile: 'sand', vars: ['ruby', 'midnight', 'walnut', 'mint'],
    full: t => `<g filter="url(#con)"><path d="M590 740h74v92l-37 -30l-37 30z" fill="url(#rb)"/></g>` + icoBook('hc', 292, 232, 440, 530, ['#35a97b', '#0c5a40', '#083f2d']) +
      `<g fill="url(#hcf)"><path d="M543 397l26 74l74 26l-74 26l-26 74l-26 -74l-74 -26l74 -26z"/></g>`,
    small: (m, s, a) => `<rect x="272" y="220" width="480" height="584" rx="56" fill="${m}"/><rect x="272" y="706" width="480" height="56" fill="${s}"/><rect x="344" y="220" width="26" height="486" fill="${s}" opacity=".55"/><path d="M560 330l42 96l96 42l-96 42l-42 96l-42 -96l-96 -42l96 -42z" fill="${a}"/>`,
    tones: ['#0f7a56', '#fff6e2', '#ffd268'], mono: ['#ffffff', 'T', 'T']},
  {id: 'ribbon', n: 'Ribbon', d: 'A gold bookmark laid over fresh pages', tile: 'ruby', vars: ['ocean', 'plum', 'forest', 'midnight'],
    full: () => `<defs>${icoLG('pp', [[0, '#ffffff'], [1, '#ece4d8']])}${icoLG('gr', [[0, '#fff0b8'], [.45, '#f6c145'], [1, '#c9821a']], .5, 1)}${icoLG('gb', [[0, '#a96a10'], [1, '#e4a62f']])}</defs>
      <g filter="url(#obj)"><rect x="282" y="284" width="460" height="522" rx="44" fill="#cfc3b2"/></g><rect x="282" y="274" width="460" height="522" rx="44" fill="#f3ebdf"/><rect x="282" y="264" width="460" height="522" rx="44" fill="#d9cebd"/><rect x="282" y="252" width="460" height="522" rx="44" fill="url(#pp)"/>
      <g filter="url(#con)"><path d="M424 226Q424 210 440 210H584Q600 210 600 226V642L512 572L424 642Z" fill="url(#gr)"/></g><path d="M424 226Q424 210 440 210H584Q600 210 600 226V252H424Z" fill="url(#gb)"/>
      <path d="M430 256V630M594 256V630" stroke="#fff" stroke-opacity=".55" stroke-width="4"/><path d="M452 262V606M572 262V606" stroke="#a86a12" stroke-opacity=".45" stroke-width="4" stroke-dasharray="14 10"/>`,
    small: (m, s, a) => `<rect x="248" y="246" width="528" height="560" rx="70" fill="${m}"/><path d="M404 200H620V660L512 566L404 660Z" fill="${a}"/>`, tones: ['#ffffff', '#f1e6d8', '#f3b32f'], mono: ['#ffffff', '#ffffff', 'T']},
  {id: 'flow', n: 'Flowing pages', d: 'Pages that rise like waves, for the Fluid name', tile: 'aqua', vars: ['violet', 'coral', 'forest', 'midnight'],
    full: t => { const c = t === 'light' ? [['#2f8fbf', '#0a5b8f'], ['#4bb6d6', '#1579ab'], ['#8adbe8', '#2f9cc4'], ['#ffffff', '#d3f1f7']] : [['#6fd0e2', '#0f6f9f'], ['#a3e6f0', '#3a9fc4'], ['#d3f6fa', '#7bcbe0'], ['#ffffff', '#d3f1f7']];
      const wave = (i, m) => { const X = x => m ? 1024 - x : x, u = (3 - i) * 62, q = (3 - i) * 20; return `<path d="M512 ${430 - u}C${X(462)} ${366 - u} ${X(404)} ${372 - u} ${X(356)} ${408 - u}S${X(262)} ${438 - u} ${X(214 + q)} ${392 - u}V${668 - q}C${X(300)} ${706 - q} ${X(430)} ${664 - q} 512 ${748 - q}Z" fill="url(#fl${i}${m ? 'r' : ''})" filter="url(#con)"/><path d="M512 ${430 - u}C${X(462)} ${366 - u} ${X(404)} ${372 - u} ${X(356)} ${408 - u}S${X(262)} ${438 - u} ${X(214 + q)} ${392 - u}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="5"/>`; };
      return `<defs>${c.map((x, i) => icoLG('fl' + i, [[0, x[0]], [1, x[1]]], .5, 1) + icoLG('fl' + i + 'r', [[0, x[1]], [.35, x[0]], [1, x[1]]], 1, .6)).join('')}</defs><g transform="translate(0 30)">` + [0, 1, 2, 3].map(i => wave(i) + wave(i, 1)).join('') + `</g>`; },
    small: (m, s, a) => { const p = (dy, f) => `<path d="M512 ${470 + dy}C440 ${380 + dy} 370 ${470 + dy} 300 ${470 + dy}Q240 ${470 + dy} 200 ${420 + dy}V700C300 740 430 700 512 790C594 700 724 740 824 700V${420 + dy}Q784 ${470 + dy} 724 ${470 + dy}C654 ${470 + dy} 584 ${380 + dy} 512 ${470 + dy}Z" fill="${f}"/>`; return p(-180, a) + p(-80, s) + p(24, m); }, tones: ['#ffffff', '#b5ecf4', '#6accde'], mono: ['#ffffff', '#ffffff80', '#ffffff80']},
  {id: 'listen', n: 'Read aloud', d: 'A book wearing headphones', tile: 'violet', vars: ['coral', 'ocean', 'mint', 'slate'],
    full: () => `<defs>${icoLG('hp', [[0, '#ffffff'], [1, '#c3c7d6']])}${icoLG('ear', [[0, '#5a5f75'], [1, '#262a3a']], 1, 1)}</defs>` + icoBook('lb', 352, 340, 320, 412, ['#ffb648', '#ef6f2e', '#b3461a'], {foil: ['#fff6d8', '#ffdf9c']}) +
      `<g filter="url(#obj)"><path d="M286 560V500C286 350 382 240 512 240S738 350 738 500V560" fill="none" stroke="url(#hp)" stroke-width="44" stroke-linecap="round"/><path d="M276 520V500C276 345 378 230 512 230S748 345 748 500" fill="none" stroke="#fff" stroke-width="6" opacity=".8"/>
      <rect x="222" y="520" width="116" height="196" rx="54" fill="url(#hp)"/><rect x="686" y="520" width="116" height="196" rx="54" fill="url(#hp)"/><rect x="314" y="536" width="46" height="164" rx="23" fill="url(#ear)"/><rect x="664" y="536" width="46" height="164" rx="23" fill="url(#ear)"/></g>`,
    small: (m, s, a) => `<rect x="376" y="376" width="272" height="396" rx="44" fill="${a}"/><path d="M264 580V500C264 340 370 236 512 236S760 340 760 500V580" fill="none" stroke="${m}" stroke-width="66"/><rect x="194" y="520" width="146" height="236" rx="66" fill="${m}"/><rect x="684" y="520" width="146" height="236" rx="66" fill="${m}"/>`, tones: ['#ffffff', '#e4daff', '#ffa33c']},
  {id: 'lamp', n: 'Reading light', d: 'A brass lamp glowing over an open book', tile: 'midnight', vars: ['forest', 'plum', 'walnut', 'ocean'],
    full: t => `<defs>${icoLG('beam', [[0, t === 'light' ? '#ffc93c' : '#ffe9a6', .85], [1, '#ffd876', .05]])}${icoLG('br', [[0, '#a9660f'], [.3, '#ffe9a4'], [.62, '#eeb03c'], [1, '#8f560c']], 1, 0)}<radialGradient id="bulb"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#ffdf80"/></radialGradient></defs>
      <path d="M412 432H612L716 640H308Z" fill="url(#beam)"/>` + icoOpen(0, ['#c44a4f', '#7d1c2b'], {tf: 'translate(158 354) scale(.69 .6)'}) +
      `<ellipse cx="512" cy="430" rx="76" ry="34" fill="url(#bulb)"/><g filter="url(#obj)"><rect x="499" y="196" width="26" height="80" rx="12" fill="url(#br)"/><path d="M462 268Q462 256 474 256H550Q562 256 562 268C566 318 650 330 664 418Q666 432 652 432H372Q358 432 360 418C374 330 458 318 462 268Z" fill="url(#br)"/></g><path d="M368 422H656" stroke="#fff" stroke-opacity=".55" stroke-width="6" stroke-linecap="round"/>`,
    small: (m, s, a) => `<path d="M400 440H624L780 640H244Z" fill="${a}" opacity=".42"/><path d="M452 220H572C572 320 680 330 690 452H334C344 330 452 320 452 220Z" fill="${a}"/><path d="M494 640C420 592 310 590 214 606V776C310 760 420 766 494 814ZM530 640C604 592 714 590 810 606V776C714 760 604 766 530 814Z" fill="${m}"/>`, tones: ['#ffffff', '#e8ecff', '#ffc94d']},
  {id: 'stack', n: 'Book stack', d: 'Three books piled up, ready to read', tile: 'coral', vars: ['ocean', 'mint', 'violet', 'walnut'],
    full: () => { const bk = (id, x, y, w, h, c, flip) => { const px = flip ? x + 22 : x + 60, s = `<path d="M${px} ${y + 18}h${w - 82}v${h - 36}h-${w - 82}z" fill="url(#pe)"/>` + [1, 2, 3].map(i => `<path d="M${px} ${y + 18 + (h - 36) * i / 4}h${w - 82}" stroke="#c7b698" stroke-width="3.5"/>`).join('');
        return `<g filter="url(#obj)"><defs>${icoLG(id, [[0, c[1]], [.35, c[2]], [1, c[3]]])}</defs>${s}<path d="${flip ? `M${x} ${y + 12}q0 -12 12 -12H${x + w - 46}q46 0 46 46V${y + h - 46}q0 46 -46 46H${x + 12}q-12 0 -12 -12v-0q0 -10 12 -10H${x + w - 58}q-22 0 -22 -22V${y + 44}q0 -22 -22 -22H${x + 12}q-12 0 -12 -10z` : `M${x + w} ${y + 12}q0 -12 -12 -12H${x + 46}q-46 0 -46 46V${y + h - 46}q0 46 46 46H${x + w - 12}q12 0 12 -12v-0q0 -10 -12 -10H${x + 58 + 22}q-22 0 -22 -22V${y + 44}q0 -22 22 -22H${x + w - 12}q12 0 12 -10z`}" fill="url(#${id})"/><path d="M${x + 40} ${y + 5}H${x + w - 40}" stroke="#fff" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/></g>`; };
      return `<defs>${icoLG('pe', [[0, '#d9ccb4'], [.3, '#fffaf0'], [1, '#efe4d0']])}</defs>` + bk('k1', 226, 604, 572, 158, ICO_SPINE.blue) + bk('k2', 270, 448, 510, 150, ICO_SPINE.gold, 1) + bk('k3', 252, 304, 470, 138, ICO_SPINE.green); },
    small: (m, s, a) => `<rect x="208" y="596" width="608" height="170" rx="50" fill="${s}"/><rect x="256" y="412" width="540" height="160" rx="50" fill="${a}"/><rect x="232" y="238" width="500" height="150" rx="50" fill="${m}"/>`, tones: ['#ffffff', '#2f6fc9', '#ffd268']},
  {id: 'turn', n: 'Page turn', d: 'One crisp page curling to the next', tile: 'amber', vars: ['ocean', 'mint', 'ruby', 'slate'],
    full: () => `<defs>${icoLG('ps', [[0, '#ffffff'], [1, '#f1e9dc']])}${icoLG('cu', [[0, '#9c8f7c'], [.2, '#e4dccd'], [.5, '#ffffff'], [.8, '#dccfba'], [1, '#b9aa92']], 1, 1)}${icoLG('un', [[0, '#7fb2f6'], [1, '#2f6fc9']])}</defs>
      <g filter="url(#obj)"><rect x="276" y="228" width="472" height="578" rx="46" fill="#cdbfa9"/></g><rect x="276" y="220" width="472" height="578" rx="46" fill="#f5eddf"/><rect x="276" y="212" width="472" height="578" rx="46" fill="url(#un)"/>
      <path d="M322 212H702Q748 212 748 258V544C700 600 640 650 560 790H322Q276 790 276 744V258Q276 212 322 212Z" fill="url(#ps)"/><path d="M322 215H702Q745 215 745 258" stroke="#fff" stroke-width="6" fill="none"/>
      <g stroke="#d8cbb6" stroke-width="16" stroke-linecap="round"><path d="M352 322H672M352 386H672M352 450H620"/></g>
      <g filter="url(#con)"><path d="M748 544C716 566 640 574 584 560C606 632 592 726 560 790C640 730 716 640 748 544Z" fill="url(#cu)"/></g>`,
    small: (m, s, a) => `<path d="M296 206H728Q788 206 788 266V500H600Q500 500 500 600V818H296Q236 818 236 758V266Q236 206 296 206Z" fill="${m}"/><path d="M788 548L548 818V610Q548 548 610 548Z" fill="${a}"/>`, tones: ['#ffffff', '#ffffff', '#2f6fc9'], mono: ['#ffffff', '#ffffff', '#ffffff99']},
  {id: 'glasses', n: 'Reading glasses', d: 'Round tortoiseshell glasses resting on a page', tile: 'mint', vars: ['coral', 'indigo', 'plum', 'slate'],
    full: () => `<defs>${icoLG('gp', [[0, '#ffffff'], [1, '#ebe5da']])}${icoLG('fr', [[0, '#a8612c'], [.5, '#5e2f12'], [1, '#331606']], .4, 1)}${icoLG('ln', [[0, '#e2f7ff', .85], [.48, '#a6dcf2', .4], [.5, '#a6dcf2', .2], [1, '#d5f2ff', .5]], 1, 1)}</defs>
      <g filter="url(#obj)"><rect x="306" y="222" width="412" height="570" rx="44" fill="#cfc5b4"/></g><rect x="306" y="214" width="412" height="570" rx="44" fill="url(#gp)"/>
      <g stroke="#dcd3c3" stroke-width="16" stroke-linecap="round"><path d="M362 296H662M362 356H600M362 690H662M362 730H560"/></g>
      <g filter="url(#obj)" fill="none" stroke="url(#fr)" stroke-width="36"><circle cx="366" cy="530" r="122" fill="url(#ln)"/><circle cx="658" cy="530" r="122" fill="url(#ln)"/><path d="M482 506Q512 470 542 506" stroke-linecap="round"/></g>
      <g fill="none" stroke="#ffd9ae" stroke-opacity=".75" stroke-width="6" stroke-linecap="round"><path d="M262 466A122 122 0 0 1 400 404M554 466A122 122 0 0 1 692 404"/></g>`,
    small: (m, s, a) => `<rect x="296" y="206" width="432" height="612" rx="64" fill="${s}"/><g fill="${m}" stroke="${a}" stroke-width="58"><circle cx="340" cy="530" r="124"/><circle cx="684" cy="530" r="124"/><path d="M464 520H560"/></g>`, tones: ['#d8f3ff', '#ffffff', '#5e2f12'], mono: ['T', '#ffffff66', '#ffffff']},
  {id: 'temple', n: 'The library', d: 'A library front whose columns are book spines', tile: 'slate', vars: ['walnut', 'ocean', 'ruby', 'forest'],
    full: t => `<defs>${icoLG('st', [[0, '#ffffff'], [1, '#d9d2c4']])}${icoLG('st2', [[0, '#f7f1e5'], [1, '#bdb29c']])}</defs>` + [['red', 286], ['gold', 442], ['blue', 598]].map(([c, x], i) => icoSpine('t' + i, x, 424, 140, 280, c, [[34, 16, '#ffe9b8'], [230, 16, '#ffe9b8']])).join('') +
      `<g filter="url(#obj)"><path d="M494 226Q512 216 530 226L786 372Q800 382 796 398V404Q794 420 776 420H248Q230 420 228 404V398Q224 382 238 372Z" fill="url(#st)"/></g><path d="M512 274L692 376H332Z" fill="#c9bfab"/><path d="M512 282L682 378H342Z" fill="url(#st2)"/><circle cx="512" cy="342" r="24" fill="#d59a2c"/><circle cx="512" cy="339" r="22" fill="#ffd877"/>
      <g filter="url(#obj)"><rect x="248" y="704" width="528" height="38" rx="10" fill="url(#st)"/><rect x="214" y="742" width="596" height="44" rx="12" fill="url(#st)"/></g><path d="M220 744H804" stroke="#a79b85" stroke-width="4"/>`,
    small: (m, s, a) => `<path d="M512 200L820 388V430H204V388Z" fill="${m}"/><rect x="258" y="462" width="136" height="238" fill="${s}"/><rect x="444" y="462" width="136" height="238" fill="${a}"/><rect x="630" y="462" width="136" height="238" fill="${s}"/><rect x="204" y="732" width="616" height="70" rx="14" fill="${m}"/>`, tones: ['#ffffff', '#ffd268', '#f0525c']},
];
const icoBy = id => ICO_CONCEPTS.find(c => c.id === id) || ICO_CONCEPTS[0];
function icoSvg(id, tile, o = {}) {
  const c = icoBy(id), t = ICO_TILES[tile || c.tile], light = tile === 'light', simple = o.small || o.minimal;
  const defT = c.tones || ['#fffaf0', '#f3e2c8', '#d0683f'];
  let tones = defT;
  const flatT = light ? '#f1f3f6' : tile === 'sand' || !tile && c.tile === 'sand' ? '#b48447' : t[1];
  if (o.minimal) tones = (c.mono || ['#ffffff', '#ffffffa6', '#ffffff73']).map(x => x === 'T' ? flatT : light ? x.replace('#ffffff', '#3a3f4b') : x);
  else if (light && c.id === 'spines') tones = ['#cf3b45', '#3576d0', '#ffdf9a'];
  else if (light) tones = defT.map(x => lumOfHex(x) > .82 ? ICO_TILES[c.tile === 'sand' ? 'forest' : c.tile][1] : x);
  const obj = simple ? c.small(...tones) : c.full(tile);
  // o.part: 'tile' or 'object' for one layer alone (Android draws them separately). o.bleed: the tile
  // fills the whole canvas, for systems that cut the shape themselves. o.view: another viewBox.
  const shape = o.bleed || o.part === 'tile' ? 'M-600 -600H1624V1624H-600Z' : ICO_SQ;
  const flat = o.minimal ? `<path d="${shape}" fill="${flatT}"/>` : `<path d="${shape}" fill="url(#t)"/>${o.small ? '' : `<path d="${shape}" fill="url(#glow)"/>`}`;
  const bare = simple || o.bleed || o.part;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.view || (o.small ? '100 100 824 824' : '0 0 1024 1024')}" role="img"><defs><linearGradient id="t" gradientUnits="userSpaceOnUse" x1="0" y1="100" x2="0" y2="924"><stop offset="0" stop-color="${t[0]}"/><stop offset="1" stop-color="${t[1]}"/></linearGradient>${simple ? '' : `
    <radialGradient id="glow" gradientUnits="userSpaceOnUse" cx="512" cy="100" r="618"><stop offset="0" stop-color="#fff" stop-opacity="${light ? 0 : tile === 'dark' ? .1 : .3}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    ${icoLG('rim', [[0, '#fff', .75], [.3, '#fff', .12], [1, '#000', .12]])}${icoLG('side', [[0, '#fff', 0], [.5, '#000', 0], [1, '#000', .12]])}${icoLG('rb', [[0, '#ff6b78'], [.5, '#e32c42'], [1, '#a60f28']], .4, 1)}
    <filter id="ts" x="-10%" y="-10%" width="120%" height="125%"><feDropShadow dx="0" dy="12" stdDeviation="13" flood-opacity=".32"/></filter>
    <filter id="obj" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#0a0610" flood-opacity=".28"/><feDropShadow dx="0" dy="20" stdDeviation="20" flood-color="#0a0610" flood-opacity=".3"/></filter>
    <filter id="con" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#0a0610" flood-opacity=".32"/></filter>
    <clipPath id="sq"><path d="${ICO_SQ}"/></clipPath>`}</defs>
  ${o.part === 'object' ? '' : `<g id="tile"${bare ? '' : ' filter="url(#ts)"'}>${flat}</g>`}${o.part === 'tile' ? '' : `<g id="object"${bare ? '' : ' clip-path="url(#sq)"'}>${obj}</g>`}
  ${bare ? '' : `<g id="gloss" clip-path="url(#sq)"><path d="${ICO_SQ}" fill="none" stroke="url(#rim)" stroke-width="7"/></g>`}</svg>`;
}
function lumOfHex(h) { const n = parseInt(h.slice(1, 7), 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255; }
