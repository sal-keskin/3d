// Printability without supports: walks up every part layer by layer.
// An island that starts in mid-air fails. Wide unsupported areas are listed: they must be bridges, held at both ends.
import { initKit, freeAll, CrossSection } from '../src/kit.js';
import { MODELS, defaults, buildModel, onBed } from '../src/models.js';
await initKit();
const [, , only, extra] = process.argv, H = 0.2;
let bad = 0;
if (only && !MODELS.some(m => m.id === only)) MODELS.push((await import(`../src/${only}.js`)).default);       // a draft that is not in src/list.js yet
for (const def of MODELS) {
  if (only && only !== def.id) continue;
  const model = await buildModel(def, { ...defaults(def), ...JSON.parse(extra || '{}') }, { keep: true });
  for (const part of model.parts) {
    const solid = onBed(part), top = solid.boundingBox().max[2], notes = [];
    let prev = solid.slice(H / 2);
    for (let z = H * 1.5; z < top; z += H) {
      const now = solid.slice(z), held = prev.offset(0.25, 'Round', 2, 12);
      for (const isle of now.decompose()) {
        if (isle.area() > 0.3 && isle.intersect(prev).area() < 0.01) { bad++; const b = isle.bounds(); console.log(`  FAIL ${def.id}/${part.id}: island in mid-air at z ${z.toFixed(1)}, x ${b.min[0].toFixed(0)}..${b.max[0].toFixed(0)}, y ${b.min[1].toFixed(0)}..${b.max[1].toFixed(0)}, ${isle.area().toFixed(1)} mm2`); }
      }
      for (const c of now.subtract(held).decompose()) {
        if (c.area() < 3 || c.offset(-0.9, 'Round', 2, 12).isEmpty()) continue;
        const b = c.bounds(), touch = c.offset(0.35, 'Round', 2, 12).intersect(held).decompose().length;
        const size = [b.max[0] - b.min[0], b.max[1] - b.min[1]];
        notes.push(`z ${z.toFixed(1)}: ${size.map(n => n.toFixed(1)).join(' x ')} at (${b.min[0].toFixed(0)}, ${b.min[1].toFixed(0)}), touches ${touch}`);
      }
      prev = now;
    }
    console.log(`${def.id}/${part.id}: ${notes.length ? `${notes.length} wide overhangs or bridges` : 'clean'}`);
    if (process.env.LIST) for (const n of notes) console.log('    ' + n);
  }
  freeAll();
}
console.log(bad ? `${bad} problems` : 'No part starts in mid-air');
process.exit(bad ? 1 : 0);
