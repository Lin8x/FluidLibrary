// Writes the icon concepts as layered SVG files next to this script: concepts/<id>.svg (full drawing)
// and concepts/<id>-small.svg (the simpler one for 16 to 32 px). Run: node design/icons/export-concepts.mjs
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url));
const {ICO_CONCEPTS, icoSvg} = new Function(readFileSync(here + 'concepts.js', 'utf8') + '\nreturn {ICO_CONCEPTS, icoSvg};')();
mkdirSync(here + 'concepts', {recursive: true});
for (const c of ICO_CONCEPTS) {
  writeFileSync(`${here}concepts/${c.id}.svg`, icoSvg(c.id) + '\n');
  writeFileSync(`${here}concepts/${c.id}-small.svg`, icoSvg(c.id, c.tile, {small: true}) + '\n');
}
console.log(`${ICO_CONCEPTS.length} concepts written`);
