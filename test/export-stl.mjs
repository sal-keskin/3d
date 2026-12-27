// Writes the default version of every part to stl/, ready to print, with a weight table.
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { initKit } from '../src/kit.js';
import { MODELS, defaults, buildModel } from '../src/models.js';
import { stl } from '../src/export.js';
import { plasticVolume, grams } from '../src/mass.js';

await initKit();
const [, , out = 'stl', list, only] = process.argv, table = [];
if (only && !MODELS.some(m => m.id === only)) MODELS.push((await import(`../src/${only}.js`)).default);       // a draft that is not in src/list.js yet
for (const def of MODELS.filter(m => !only || m.id === only)) {
  const model = await buildModel(def, defaults(def)), dir = `${out}/${def.id}`;
  rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
  for (const p of model.parts) {
    writeFileSync(`${dir}/${p.id}_x${p.qty}.stl`, stl([{ mesh: p.bed }]));
    table.push({ file: `${def.id}/${p.id}_x${p.qty}.stl`, qty: p.qty, cm3: p.stats.volume / 1000, g: grams(plasticVolume(p.stats, 0.15), 'PLA') });
  }
}
if (list) writeFileSync(list, JSON.stringify(table));
console.log(table.map(r => `${r.file.padEnd(34)} ${r.cm3.toFixed(2).padStart(7)} cm3 ${r.g.toFixed(1).padStart(6)} g`).join('\n'));
