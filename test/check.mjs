// Geometry checks: every part is a closed solid that fits the bed, and nothing collides while it moves.
import { initKit, freeAll, cyl, circle, box, union, Manifold } from '../src/kit.js';
import { MODELS, defaults, buildModel, arrange, onBed } from '../src/models.js';
import { orderOf } from '../src/order.js';
import { score } from '../src/sound.js';
import { clockDims, MOVEMENT, HANDS } from '../src/clock.js';
import { buggyDims, buggyRest, LIMITS } from '../src/buggy.js';

await initKit();
let bad = 0;
const ok = (c, msg) => { if (!c) { bad++; console.log('  FAIL', msg); } };
const byId = id => MODELS.find(m => m.id === id);
const place = (model, i, s) => { const q = model.parts.find(p => p.id === i.part), solid = (q.placed || q.solid).transform(i.at(s).elements); return { solid, box: solid.boundingBox() }; };
const near = (a, b) => [0, 1, 2].every(k => a.box.min[k] < b.box.max[k] && b.box.min[k] < a.box.max[k]);
function collisions(name, model, states, allow) {
  const worst = {};
  for (const [label, s] of states) {
    const at = model.inst.map(i => place(model, i, s));
    for (let i = 0; i < at.length; i++) for (let j = i + 1; j < at.length; j++) {
      if (!near(at[i], at[j])) continue;
      const key = [model.inst[i].part, model.inst[j].part].sort().join('+'), v = at[i].solid.intersect(at[j].solid).volume();
      if (v > (allow[key] ?? 0.02) && v > (worst[key]?.v ?? 0)) worst[key] = { v, label };
    }
  }
  for (const [k, w] of Object.entries(worst)) ok(false, `${name}: ${k} overlap ${w.v.toFixed(2)} mm3 at ${w.label}`);
}
// Bought parts must not run into printed ones either. A ring may press lightly into its own wheel.
const boughtSolid = b => b.kind === 'rod' ? cyl(b.len, b.r).translate(0, 0, -b.len / 2).rotate(90, 0, 0)
  : b.kind === 'ring' ? circle(b.tube).translate(b.r, 0).revolve(64).rotate(90, 0, 0)
  : b.kind === 'washer' ? circle(b.r).subtract(circle(b.hole)).extrude(b.t)
  : b.kind === 'spring' ? cyl(1, b.r + b.wire)
  : b.kind === 'pencil' || b.kind === 'foot' ? cyl(b.len, b.r)
  : b.kind === 'musicbox' ? box(-b.size[0] / 2, b.size[0] / 2, -b.size[1] / 2, b.size[1] / 2, 0, b.size[2])
  : b.kind === 'nut' ? cyl(b.t, b.r).subtract(cyl(b.t, b.hole))
  : b.kind === 'movement' ? union([box(-b.w / 2, b.w / 2, -b.w / 2, b.w / 2, -b.d, 0), cyl(b.len, b.thread), cyl(b.collar[1], b.collar[0]), cyl(b.hour[1], b.hourR).translate(0, 0, b.len), cyl(b.minute[1], b.minuteR).translate(0, 0, b.len)])
  : b.kind === 'cord' ? union(b.path.slice(1).map((q, i) => Manifold.hull([b.path[i], q].map(c => Manifold.sphere(b.r, 12).translate(...c)))))
  : b.kind === 'n20' ? box(-6, 6, -5, 5, -24, 0).add(cyl(10, 1.5)) : null;
function boughtCollisions(name, model, states) {
  const worst = {};
  for (const b of model.bought) {
    const solid = boughtSolid(b); if (!solid) continue;
    for (const [label, s] of states) {
      const placed = solid.transform(b.at(s).elements), box = placed.boundingBox();
      for (const i of model.inst) {
        const q = place(model, i, s); if (!near({ box }, q)) continue;
        const v = placed.intersect(q.solid).volume(), key = `${b.kind}+${i.part}`;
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
    if (p.placed) ok(p.placed.decompose().length === 1 && Math.abs(p.placed.volume() / p.solid.volume() - 1) < 0.02, `${name}/${p.id} changes when it is folded: ${p.solid.volume().toFixed(0)} to ${p.placed.volume().toFixed(0)} mm3`);
    ok(p.stats.volume > 5, `${name}/${p.id} is empty`);
    ok(p.size[0] <= bed && p.size[1] <= bed && p.size[2] <= 220, `${name}/${p.id} does not fit the bed: ${p.size}`);
  }
  const t0 = performance.now(), plates = arrange(model.parts), n = plates.flatMap(q => q.items).length;
  const colours = new Set(model.parts.map(q => q.color)).size, most = { buggy: 19, music: 14, carousel: 20, pencil: 5, clock: 10 }[name.split(' ')[0]] ?? 99;
  ok(colours <= 3, `${name}: more than three colours`);
  ok(plates.length <= colours + (model.parts.some(q => q.material) || /"size":1[3-5]/.test(name) ? 1 : 0), `${name}: needs ${plates.length} beds`);
  ok(n <= most + (/"riders":[78]/.test(name) ? 2 * (model.parts.find(q => q.id === 'pole')?.qty - 6 || 0) : 0), `${name}: ${n} pieces to put together`);
  ok(n === model.parts.reduce((s, p) => s + p.qty, 0), `${name}: plate is missing parts`);
  console.log(`  ${n} pieces, ${plates.length} beds, laid out in ${(performance.now() - t0).toFixed(0)} ms`);
  const flat = model.parts.map(q => onBed(q).project().offset(0.9, 'Round', 2, 12));                          // at least 1.8 mm between neighbours
  for (const { items } of plates) {
    const placed = items.map(i => flat[i.index].rotate(i.turn * 90).translate(i.x, i.y)), box = placed.map(c => c.bounds());
    box.forEach((b, i) => {
      ok(b.min[0] > 3.5 && b.min[1] > 3.5 && b.max[0] < bed - 3.5 && b.max[1] < bed - 3.5, `${name}: ${model.parts[items[i].index].id} hangs over the bed`);
      for (let j = i + 1; j < placed.length; j++) if (b.min[0] < box[j].max[0] && box[j].min[0] < b.max[0] && b.min[1] < box[j].max[1] && box[j].min[1] < b.max[1]) ok(placed[i].intersect(placed[j]).area() < 0.01, `${name}: ${model.parts[items[i].index].id} and ${model.parts[items[j].index].id} touch on the bed`);
    });
  }
};

// The order form for a print shop must name every part, count every copy and give each file its own safe name
function ordering(name, def, model, p) {
  const o = orderOf(def, model, p, def.colors.map(c => c[1]), { material: 'PLA', walls: 3, infill: 15 }), rows = o.groups.flatMap(g => g.rows), files = o.groups.flatMap(g => g.rows.map(r => `${g.folder}/${r.file}`));
  ok(rows.length === model.parts.length && new Set(rows.map(r => r.part)).size === rows.length, `${name}: order form lists ${rows.length} of ${model.parts.length} parts`);
  ok(o.pieces === model.parts.reduce((n, q) => n + q.qty, 0), `${name}: order form counts ${o.pieces} pieces`);
  ok(new Set(files).size === files.length && files.every(f => /^[A-Za-z0-9-]+\/\d\d-[a-z0-9-]+-\d+-adet\.stl$/.test(f)), `${name}: bad file name in ${files}`);
  ok(rows.every(r => r.brim === /brim/i.test(r.part.note || '') && o.message.includes(`${r.no}. ${r.name}: ${r.qty} adet`)), `${name}: message is missing a part`);
  ok(!/undefined|NaN|null|[\u2013\u2014]/.test(o.message), `${name}: gap in the message`);
}
function tune(name, model) {
  const s = score(model); if (!s) return ok(!model.sound, `${name}: no tune`);
  ok(s.events.length > 20 && s.events.every((e, i, a) => e.t >= 0 && e.t < model.motion.duration && e.f > 60 && (!i || a[i - 1].t <= e.t)), `${name}: notes outside the motion`);
}

// The clock must open, stand firmly, and take a movement with a longer thread or thicker shafts
function clockworks(name, model, p) {
  const d = clockDims(p), at = (id, s, move = [0, 0, 0]) => { const i = model.inst.find(q => q.part === id.replace(/\d/, '')); return model.parts.find(q => q.id === id).solid.transform(i.at(s).elements).translate(...move); };
  ok(Math.abs(d.L / d.base - (1 + Math.sqrt(5)) / 2) < 1e-6 && d.room > 0.5, `${name}: ${d.room.toFixed(2)} mm of room behind the movement`);
  const rest = model.motion.at(0), body = at('body', rest), slope = Math.PI / 180 * 72, slip = k => [0, Math.cos(slope) * k, -Math.sin(slope) * k];
  for (const k of [1, 2, 6, 20, 60, 110]) { const v = body.intersect(at('back', rest, slip(k))).volume(); ok(v < (k < 6 ? 20 : 0.02), `${name}: the back is stuck ${k} mm down, ${v.toFixed(2)} mm3`); }
  ok(body.intersect(at('back', rest, slip(1.2))).volume() > 0.5, `${name}: nothing holds the back`);
  const high = 3, lift = [0, -Math.cos(Math.PI / 10) * high, Math.sin(Math.PI / 10) * high];
  const all = k => model.parts.map(q => q.id).filter(q => q.startsWith(k)), pairs = all('hour').flatMap(h => all('minute').map(m => [h, m]));     // any hour hand must go with any minute hand
  for (const k of ['hour', 'minute']) for (const id of all(k)) {                                                       // length of the straight hole that really sits on the shaft
    const s = model.parts.find(q => q.id === id).solid, end = p.screw - 3.2 + MOVEMENT[k][1], b = p[k + 'Shaft'] / 2 + p.press + { '': 0, 1: HANDS[k][1], 2: HANDS[k][2] }[id.replace(k, '')] / 2;
    let grip = 0; for (let z = end - 0.25; z > 0 && s.slice(z).intersect(circle(b + 0.15)).area() > 0.3 * b; z -= 0.1) grip += 0.1;
    ok(grip > 0.95, `${name}: ${id} holds on to only ${grip.toFixed(1)} mm`); if (id === k) console.log(`  ${k} hand: ${grip.toFixed(1)} mm on the shaft`);
  }
  for (const [h, m] of pairs) for (const move of [[0, 0, 0], lift]) {
    const a = at(h, rest, move), b = at(m, rest, move), c = at('second', rest, move); ok(a.intersect(b).volume() + b.intersect(c).volume() + a.intersect(body).volume() < 0.02, `${name}: ${h} touches ${m}`);
  }
  let mass = 0, y = 0, z = 0; const add = (g, cy, cz) => { mass += g; y += g * cy; z += g * cz; };                 // centre of mass, against tipping over
  for (const i of model.inst) { const s = at(i.part, rest), b = s.boundingBox(); add(s.volume() / 1000 * 1.1, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2); }
  const mv = model.bought.find(b => b.kind === 'movement').at(rest).elements; add(61, mv[13] + 8 * Math.cos(Math.PI / 10), mv[14]);
  const lean = Math.atan2(d.base / 2 - Math.abs(y / mass), z / mass) * 180 / Math.PI; ok(lean > 25, `${name}: tips over at ${lean.toFixed(0)} degrees`);
}

const variants = {
  buggy: [{}, { drive: 'band' }, { tire: 'tpu' }, { drive: 'band', tire: 'tpu' }, { ringID: 38, ringCS: 3.5 }, { ringID: 34, ringCS: 2.5 }, { springL: 27, springOD: 5.2 }, { springL: 20, springOD: 3.6 }, { washers: 7, washerT: 2.2 }, { rod: 3.5, slide: 0.4 }, { rod: 2, washers: 2 }],
  carousel: [{}, { drive: 'motor' }, { riders: 8, lift: 11 }, { riders: 3, waves: 1, lift: 4 }, { riders: 7, waves: 4 }, { slide: 0.1 }],
  music: [{}, { side: 'wide', hole: 16, lift: 6, boxH: 38, stripes: 'relief' }, { riders: 3, waves: 1, lift: 10, cord: 500, boxL: 57, boxW: 52 }, { riders: 5, waves: 4, cord: 150, boxL: 50, boxW: 44, boxH: 24 }, { slide: 0.1 }, { side: 'wide', boxW: 44 }],
  pencil: [{}, { rows: 4, hole: 10, height: 56 }, { rows: 6, hole: 12, height: 80, slide: 0.2 }, { rows: 4, hole: 12, pin: 'dark' }, { slide: 0.5, press: 0 }],
  clock: [{}, { size: 150, marks: 'dots' }, { screw: 7, hourShaft: 6.2, minuteShaft: 4.2 }, { screw: 12, hourShaft: 4.8, minuteShaft: 2.8, sizes: 'one' }, { slide: 0.3, press: 0 }, { size: 130, slide: 0.1, press: 0.2 }],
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
    solids(name, model); ordering(name, def, model, p); tune(name, model);
    let states = [];
    if (id === 'buggy') {
      const d = buggyDims(p), rest = buggyRest(d), ang = r => Math.asin((LIMITS.RISE - r) / LIMITS.ARM);
      for (const [l, r] of [['hanging', -LIMITS.DROOP], ['rest', 0], ['mid', 4], ['full bump', LIMITS.BUMP]])
        states.push([l, { ...rest, ar: ang(r), af: ang(r), spin: r }]);
      if (!Object.keys(v).length || Object.keys(v).join() === 'drive') for (let k = 0; k < 24; k++) { const t = k / 24 * model.motion.duration; states.push([`t=${t.toFixed(1)}`, model.motion.at(t)]); }
    } else if (id === 'carousel') for (let k = 0; k < (Object.keys(v).length ? 5 : 16); k++) states.push([`step ${k}`, { a: k * 0.0131 * 7.3 }]);
    else if (id === 'music') for (let k = 0; k < (Object.keys(v).length ? 5 : 16); k++) states.push([`step ${k}`, { a: k * 0.0131 * 13.7 }]);
    else if (id === 'pencil') for (let k = 0; k < (Object.keys(v).length ? 5 : 16); k++) { const t = k / (Object.keys(v).length ? 5 : 16) * 8; states.push([`t=${t.toFixed(1)}`, model.motion.at(t)]); }
    else if (id === 'clock') { for (let k = 0; k < (Object.keys(v).length ? 6 : 16); k++) states.push([`step ${k}`, model.motion.at(k * 2717.3)]); clockworks(name, model, p); }
    if (id === 'pencil') for (const a of [-4, 304]) {                       // the dial must stop at both ends before the lift can push the base off
      const at = i => model.parts.find(q => q.id === i).solid.transform(model.inst.find(q => q.part === i).at({ a, take: 0 }).elements), hit = at('dial').intersect(at('housing')).volume();
      ok(hit > 0.1, `${name}: no end stop at ${a} degrees`); ok(a > 0 || at('lift').intersect(at('base')).volume() < 0.02 || hit > 0.1, `${name}: the lift reaches the base first`);
    }
    collisions(name, model, states, { 'base+pole': 0.6, 'deck+horse-gold': 0.6, 'deck+horse-light': 0.6, 'chassis+reararm': 0.4, 'chassis+frontarm': 0.4 });
    if (id !== 'fittest') boughtCollisions(name, model, id === 'pencil' ? states : states.slice(0, 6));
    console.log(name, `built in ${ms.toFixed(0)} ms,`, model.parts.length, 'parts,', states.length, 'poses');
    freeAll();
  }
}
console.log(bad ? `${bad} problems` : 'All checks passed');
process.exit(bad ? 1 : 0);
