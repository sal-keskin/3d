// Geometry checks: every part is a closed solid that fits the bed, and nothing collides while it moves.
import { initKit, freeAll, cyl, circle, box } from '../src/kit.js';
import { MODELS, defaults, buildModel, arrange } from '../src/models.js';
import { buggyDims, buggyRest, LIMITS } from '../src/buggy.js';

await initKit();
let bad = 0;
const ok = (c, msg) => { if (!c) { bad++; console.log('  FAIL', msg); } };
const byId = id => MODELS.find(m => m.id === id);
const overlap = (model, a, b, s) => {
  const solid = i => model.parts.find(p => p.id === i.part).solid.transform(i.at(s).elements);
  return solid(a).intersect(solid(b)).volume();
};
function collisions(name, model, states, allow) {
  const worst = {};
  for (const [label, s] of states) for (let i = 0; i < model.inst.length; i++) for (let j = i + 1; j < model.inst.length; j++) {
    const a = model.inst[i], b = model.inst[j], key = [a.part, b.part].sort().join('+');
    const v = overlap(model, a, b, s);
    if (v > (allow[key] ?? 0.02) && v > (worst[key]?.v ?? 0)) worst[key] = { v, label };
  }
  for (const [k, w] of Object.entries(worst)) ok(false, `${name}: ${k} overlap ${w.v.toFixed(2)} mm3 at ${w.label}`);
}
// Bought parts must not run into printed ones either. A ring may press lightly into its own wheel.
const boughtSolid = b => b.kind === 'rod' ? cyl(b.len, b.r).translate(0, 0, -b.len / 2).rotate(90, 0, 0)
  : b.kind === 'ring' ? circle(b.tube).translate(b.r, 0).revolve(64).rotate(90, 0, 0)
  : b.kind === 'washer' ? circle(b.r).subtract(circle(b.hole)).extrude(b.t)
  : b.kind === 'spring' ? cyl(1, b.r + b.wire)
  : b.kind === 'n20' ? box(-6, 6, -5, 5, -24, 0).add(cyl(10, 1.5)) : null;
function boughtCollisions(name, model, states) {
  const worst = {};
  for (const b of model.bought) {
    const solid = boughtSolid(b); if (!solid) continue;
    for (const [label, s] of states) {
      const placed = solid.transform(b.at(s).elements);
      for (const i of model.inst) {
        const v = placed.intersect(model.parts.find(p => p.id === i.part).solid.transform(i.at(s).elements)).volume(), key = `${b.kind}+${i.part}`;
        const allowed = b.kind === 'ring' && /wheel/.test(i.part) ? 12 : b.kind === 'n20' && i.part === 'pinion' ? 9 
          : b.kind === 'spring' && /arm/.test(i.part) ? 2 / 3 * (b.r + b.wire) ** 3 * 0.21 + 0.4   // a rigid flat spring end in a cup tilted 11 degrees; a real spring flexes
          : 0.3;
        if (v > allowed && v > (worst[key]?.v ?? 0)) worst[key] = { v, label };
      }
    }
  }
  for (const [k, w] of Object.entries(worst)) ok(false, `${name}: ${k} overlap ${w.v.toFixed(2)} mm3 at ${w.label}`);
}
const solids = (name, model, bed = 220) => {
  for (const p of model.parts) {
    ok(p.solid.decompose().length === 1, `${name}/${p.id} is in ${p.solid.decompose().length} pieces`);
    ok(p.stats.volume > 5, `${name}/${p.id} is empty`);
    ok(p.size[0] <= bed && p.size[1] <= bed && p.size[2] <= 220, `${name}/${p.id} does not fit the bed: ${p.size}`);
  }
  const plates = arrange(model.parts), n = plates.flatMap(q => q.items).length;
  ok(plates.length <= (model.parts.some(q => q.material) ? 3 : 2), `${name}: needs ${plates.length} beds`);
  ok(new Set(model.parts.map(q => q.color)).size <= 2, `${name}: more than two colours`);
  ok(n === model.parts.reduce((s, p) => s + p.qty, 0), `${name}: plate is missing parts`);
};

const variants = {
  buggy: [{}, { drive: 'band' }, { tire: 'tpu' }, { drive: 'band', tire: 'tpu' }, { ringID: 38, ringCS: 3.5 }, { ringID: 34, ringCS: 2.5 }, { springL: 27, springOD: 5.2 }, { springL: 20, springOD: 3.6 }, { washers: 7, washerT: 2.2 }, { rod: 3.5, slide: 0.4 }, { rod: 2, washers: 2 }],
  carousel: [{}, { drive: 'motor' }, { riders: 8, lift: 11 }, { riders: 3, waves: 1, lift: 4 }, { riders: 7, waves: 4 }, { slide: 0.1 }],
  fittest: [{}, { rod: 4 }],
};
const only = process.argv[2], [share, of] = (process.argv[3] || '0/1').split('/').map(Number);   // e.g. "buggy 0/4" runs a quarter of the size variants
for (const [id, list] of Object.entries(variants)) {
  if (only && only !== id) continue;
  const def = byId(id);
  for (const v of list.filter((_, i) => i % of === share)) {
    const p = { ...defaults(def), ...v }, name = `${id} ${JSON.stringify(v)}`, t0 = performance.now();
    const model = await buildModel(def, p, { keep: true });
    const ms = performance.now() - t0;
    solids(name, model);
    let states = [];
    if (id === 'buggy') {
      const d = buggyDims(p), rest = buggyRest(d), ang = r => Math.asin((LIMITS.RISE - r) / LIMITS.ARM);
      for (const [l, r] of [['hanging', -LIMITS.DROOP], ['rest', 0], ['mid', 4], ['full bump', LIMITS.BUMP]])
        states.push([l, { ...rest, ar: ang(r), afl: ang(r), afr: ang(r), spin: r, spinF: r }]);
      if (!Object.keys(v).length || Object.keys(v).join() === 'drive') for (let k = 0; k < 24; k++) { const t = k / 24 * model.motion.duration; states.push([`t=${t.toFixed(1)}`, model.motion.at(t)]); }
    } else if (id === 'carousel') for (let k = 0; k < (Object.keys(v).length ? 5 : 16); k++) states.push([`step ${k}`, { a: k * 0.0131 * 7.3 }]);
    collisions(name, model, states, { 'base+pole': 0.6, 'chassis+reararm': 0.4, 'chassis+frontarm': 0.4 });
    if (id !== 'fittest') boughtCollisions(name, model, states.slice(0, 6));
    console.log(name, `built in ${ms.toFixed(0)} ms,`, model.parts.length, 'parts,', states.length, 'poses');
    freeAll();
  }
}
console.log(bad ? `${bad} problems` : 'All checks passed');
process.exit(bad ? 1 : 0);
