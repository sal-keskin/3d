// Geometry checks: every part is a closed solid that fits the bed, and nothing collides while it moves.
import { initKit, freeAll, cyl, circle, box, union, Manifold } from '../src/kit.js';
import { MODELS, defaults, buildModel, arrange, onBed } from '../src/models.js';
import { orderOf } from '../src/order.js';
import { score } from '../src/sound.js';
import { clockDims } from '../src/clock.js';
import { MOVEMENT, HANDS } from '../src/hands.js';
import { EXTRA_SOLID } from '../src/extras.js';
import { readdirSync } from 'node:fs';
import { buggyDims, buggyRest, LIMITS } from '../src/buggy.js';

await initKit();
let bad = 0;
const ok = (c, msg) => { if (!c) { bad++; console.log('  FAIL', msg); } };
const only = process.argv[2]; if (only && !MODELS.some(m => m.id === only)) MODELS.push((await import(`../src/${only}.js`)).default);       // a draft that is not in src/list.js yet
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
const boughtSolid = b => b.solid ? b.solid : EXTRA_SOLID[b.kind] ? EXTRA_SOLID[b.kind](b) : b.kind === 'rod' ? cyl(b.len, b.r).translate(0, 0, -b.len / 2).rotate(90, 0, 0)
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
  const mine = own[name.split(' ')[0]], colours = new Set(model.parts.map(q => q.color)).size, most = mine?.most ?? { buggy: 19, music: 14, carousel: 20, pencil: 5, clock: 15 }[name.split(' ')[0]] ?? 99;
  ok(colours <= 3, `${name}: more than three colours`);
  ok(plates.length <= (mine?.beds ?? colours) + (model.parts.some(q => q.material) || /"size":1[3-5]|"dock":"(mi|step)"/.test(name) ? 1 : 0) + (/"dock":"(mi|step)","size":1[3-5]/.test(name) ? (/step/.test(name) ? 3 : 1) : 0), `${name}: needs ${plates.length} beds`);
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

// Every clock: the hands hold on to their shafts, any hour hand goes with any minute hand, and a movement with a longer thread or thicker shafts still fits
function handsOf(name, model, p) {
  const mv = model.bought.find(b => b.kind === 'movement'); if (!mv) return;
  const rest = model.motion.at(0), stand = mv.at(rest).elements, out = [stand[8], stand[9], stand[10]], has = id => model.parts.some(q => q.id === id), wall = model.wall;
  ok(wall > 1.9, `${name}: model.wall is missing`); if (!(wall > 0)) return;
  const at = (id, move = [0, 0, 0]) => { const i = model.inst.find(q => q.part === id.replace(/\d/, '')); return model.parts.find(q => q.id === id).solid.transform(i.at(rest).elements).translate(...move); };
  const all = k => model.parts.map(q => q.id).filter(q => new RegExp(`^${k}\\d?$`).test(q)), still = model.inst.filter(i => !/^(hour|minute|second)/.test(i.part) && !i.shell).map(i => at(i.part));
  // The sizes of a hand look the same, only the small holes below tell them apart. And with the brass washer under it the nut stands 0.5 mm higher than drawn
  const pips = id => { const s = model.parts.find(q => q.id === id).solid; return s.slice(s.boundingBox().min[2] + 0.2).toPolygons().filter(l => { const a = l.reduce((n, [x0, y0], i) => { const [x1, y1] = l[(i + 1) % l.length]; return n + (x0 * y1 - x1 * y0) / 2; }, 0); return a < -0.3 && a > -2.3; }).length; };
  for (const k of ['hour', 'minute']) for (const id of all(k)) ok(pips(id) - pips(k) === (+id.slice(-1) || 0), `${name}: ${id} has ${pips(id) - pips(k)} dots below`);
  for (const id of all('hour')) ok(model.parts.find(q => q.id === id).solid.intersect(cyl(3.05, 6.6)).volume() < 0.01, `${name}: ${id} touches the nut when the brass washer lies under it`);
  for (const k of ['hour', 'minute']) for (const id of all(k)) {                                                       // length of the straight hole that really sits on the shaft
    const s = model.parts.find(q => q.id === id).solid, end = p.screw - wall + MOVEMENT[k][1], b = p[k + 'Shaft'] / 2 + p.press + { '': 0, 1: HANDS[k][1], 2: HANDS[k][2] }[id.replace(k, '')] / 2;
    let grip = 0; for (let z = end - 0.25; z > 0 && s.slice(z).intersect(circle(b + 0.15)).area() > 0.3 * b; z -= 0.1) grip += 0.1;
    ok(grip > 0.95, `${name}: ${id} holds on to only ${grip.toFixed(1)} mm`); if (id === k) console.log(`  ${k} hand: ${grip.toFixed(1)} mm on the shaft, ${model.parts.find(q => q.id === (has(k + 'plate') ? k + 'plate' : k)).size.slice(0, 2).map(v => v.toFixed(0)).join(' × ')} mm`);
  }
  const with_ = (list, k) => has(`${k}plate`) ? list.add(at(`${k}plate`)) : list;                                      // a hub carries its disc along
  for (const move of [[0, 0, 0], out.map(v => v * 3)]) {
    const lift = s => s.translate(...move), H = all('hour').map(id => lift(with_(at(id), 'hour'))), M = all('minute').map(id => lift(with_(at(id), 'minute'))), S = has('second') ? at('second', move) : null;
    H.forEach((h, i) => { M.forEach((m, j) => ok(h.intersect(m).volume() < 0.02, `${name}: hour hand ${i} touches minute hand ${j}`)); still.forEach(b => ok(h.intersect(b).volume() < 0.02, `${name}: hour hand ${i} touches the clock`)); });
    if (S) M.forEach((m, j) => ok(S.intersect(m).volume() < 0.02, `${name}: second hand touches minute hand ${j}`));
  }
  // What a cheap sweep movement can turn: 6 g for the hour and minute hand, about 1.5 g for the second hand, and the second hand has to be balanced
  const later = model.motion.at(11832), spot = (i, st) => i.at(st), rides = (i, hand) => {                             // whatever turns with a hand (a disc, a sun, a star) is part of its load
    const rel = st => spot(hand, st).clone().invert().multiply(spot(i, st)), [r0, r1] = [rest, later].map(st => rel(st).elements), [w0, w1] = [rest, later].map(st => spot(i, st).elements);
    return r0.every((v, j) => Math.abs(v - r1[j]) < 1e-3) && w0.some((v, j) => Math.abs(v - w1[j]) > 1e-3) ? rel(rest) : null;
  };
  for (const [k, most, tilt] of [['hour', 7, 9], ['minute', 6, 6], ['second', 1.6, 0.3]]) {
    if (!has(k)) continue;
    const hand = model.inst.find(i => i.part === k), load = [model.parts.find(q => q.id === k).solid];
    for (const i of model.inst) { const rel = i !== hand && !/^(hour|minute|second)\d?$/.test(i.part) && rides(i, hand); if (rel) load.push(model.parts.find(q => q.id === i.part).solid.transform(rel.elements)); }
    let v = 0, mx = 0, my = 0;
    for (const s of load) { const { vertProperties: P, triVerts: T, numProp: n } = s.getMesh(); for (let t = 0; t < T.length; t += 3) { const [A, B, C] = [0, 1, 2].map(j => [0, 1, 2].map(c => P[T[t + j] * n + c])), d = (A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6; v += d; mx += d * (A[0] + B[0] + C[0]) / 4; my += d * (A[1] + B[1] + C[1]) / 4; } }
    const g = v / 1000 * 1.24, off = Math.hypot(mx, my) / 1000 * 1.24 / 10; console.log(`  ${k}: ${g.toFixed(2)} g with ${load.length - 1} riders, ${off.toFixed(2)} g·cm off balance`);
    ok(g < most && off < tilt, `${name}: the ${k} hand is ${g.toFixed(2)} g and ${off.toFixed(2)} g·cm off balance`);
  }
}
// Standing clocks must not tip over: foot = [x0, x1, y0, y1] on the desk
function stands(name, model) {
  const foot = model.foot; if (!foot) return;
  const rest = model.motion.at(0); let mass = 0; const m = [0, 0, 0], add = (g, c) => { mass += g; c.forEach((v, k) => { m[k] += g * v; }); };
  for (const i of model.inst) { const b = place(model, i, rest).box, g = place(model, i, rest).solid.volume() / 1000 * 1.0; add(g, [0, 1, 2].map(k => (b.min[k] + b.max[k]) / 2)); ok(b.min[2] > -0.3, `${name}: ${i.part} is ${(-b.min[2]).toFixed(1)} mm below the desk`); }
  for (const b of model.bought) { const g = { movement: 61, monitor: 21, magnet: 1.8 }[b.kind], e = b.at(rest).elements, back = { movement: 8, monitor: 6 }[b.kind] || 0; if (g) add(g, [12, 13, 14].map((k, i) => e[k] - e[8 + i] * back)); }
  const [x, y, z] = m.map(v => v / mass), lean = Math.min(x - foot[0], foot[1] - x, y - foot[2], foot[3] - y), deg = Math.atan2(lean, z) * 180 / Math.PI;
  console.log(`  stands firm up to ${deg.toFixed(0)} degrees, ${mass.toFixed(0)} g`); ok(deg > 12, `${name}: tips over at ${deg.toFixed(0)} degrees`);
}

// The desk clock must open, stand firmly, and hold its back
function clockworks(name, model, p) {
  const d = clockDims(p), at = (id, s, move = [0, 0, 0]) => { const i = model.inst.find(q => q.part === id.replace(/\d/, '')); return model.parts.find(q => q.id === id).solid.transform(i.at(s).elements).translate(...move); };
  ok(Math.abs(d.L / d.base - (1 + Math.sqrt(5)) / 2) < 1e-6 && d.room > 0.45, `${name}: ${d.room.toFixed(2)} mm of room behind the movement`);
  const rest = model.motion.at(0), body = at('body', rest), slope = Math.PI / 180 * 72, slip = k => [0, Math.cos(slope) * k, -Math.sin(slope) * k];
  for (const k of [1, 2, 6, 20, 60, 110]) { const v = body.intersect(at('back', rest, slip(k))).volume(); ok(v < (k < 6 ? 20 : 0.02), `${name}: the back is stuck ${k} mm down, ${v.toFixed(2)} mm3`); }
  ok(body.intersect(at('back', rest, slip(1.2))).volume() > 0.5, `${name}: nothing holds the back`);
  let mass = 0, y = 0, z = 0; const add = (g, cy, cz) => { mass += g; y += g * cy; z += g * cz; };                 // centre of mass, against tipping over
  for (const i of model.inst) { const s = at(i.part, rest), b = s.boundingBox(); add(s.volume() / 1000 * 1.1, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2); }
  const mv = model.bought.find(b => b.kind === 'movement').at(rest).elements; add(61, mv[13] + 8 * Math.cos(Math.PI / 10), mv[14]);
  if (p.frame === 'legs') for (const k of [1, 2, 4, 8, 12, 16]) ok(body.intersect(at('holder', rest, [8, 9, 10].map(j => -mv[j] * k))).volume() < 0.02, `${name}: the holder hits the clock ${k} mm before it is in place`);
  const lean = Math.atan2((p.dock === 'step' ? d.L : d.base) / 2 - Math.abs(y / mass), z / mass) * 180 / Math.PI; ok(lean > 25, `${name}: tips over at ${lean.toFixed(0)} degrees`);
}

const variants = {
  buggy: [{}, { drive: 'band' }, { tire: 'tpu' }, { drive: 'band', tire: 'tpu' }, { ringID: 38, ringCS: 3.5 }, { ringID: 34, ringCS: 2.5 }, { springL: 27, springOD: 5.2 }, { springL: 20, springOD: 3.6 }, { washers: 7, washerT: 2.2 }, { rod: 3.5, slide: 0.4 }, { rod: 2, washers: 2 }],
  carousel: [{}, { drive: 'motor' }, { riders: 8, lift: 11 }, { riders: 3, waves: 1, lift: 4 }, { riders: 7, waves: 4 }, { slide: 0.1 }],
  music: [{}, { side: 'wide', hole: 16, lift: 6, boxH: 38, stripes: 'relief' }, { riders: 3, waves: 1, lift: 10, cord: 500, boxL: 57, boxW: 52 }, { riders: 5, waves: 4, cord: 150, boxL: 50, boxW: 44, boxH: 24 }, { slide: 0.1 }, { side: 'wide', boxW: 44 }],
  pencil: [{}, { rows: 4, hole: 10, height: 56 }, { rows: 6, hole: 12, height: 80, slide: 0.2 }, { rows: 4, hole: 12, pin: 'dark' }, { slide: 0.5, press: 0 }],
  clock: [{}, { size: 150, marks: 'dots' }, { screw: 7, hourShaft: 6.2, minuteShaft: 4.2 }, { screw: 12, hourShaft: 4.8, minuteShaft: 2.8, sizes: 'one' }, { slide: 0.3, press: 0 }, { size: 130, slide: 0.1, press: 0.2 }, { frame: 'legs', dock: 'mi' }, { frame: 'legs', dock: 'mi', size: 144, screw: 12 }, { frame: 'legs', screw: 8 }, { dock: 'step' }, { dock: 'step', size: 150, frame: 'legs', press: 0.2 }],
  fittest: [{}, { rod: 4 }],
};
// Newer clocks keep their own list next to this file: export { variants, most, beds, allow, extra(model, p, tools) }
const own = {};
for (const f of readdirSync(new URL('./clocks/', import.meta.url)).filter(f => f.endsWith('.mjs') && (!only || f === `${only}.mjs`))) { const id = f.slice(0, -4); own[id] = await import(`./clocks/${f}`); if (byId(id)) variants[id] = own[id].variants; }
const tools = { ok, place, near, cyl, circle, box, union, Manifold,
  // A part must reach its place in a straight line: list of distances along dir at which it may not touch the others by more than `snap` mm3
  slides(name, model, id, dir, others, { snap = 0.05, ks = [0.5, 1, 2, 4, 8, 16, 32, 64, 120], state = model.motion.at(0) } = {}) {
    const me = model.inst.filter(i => i.part === id).map(i => place(model, i, state)), rest = model.inst.filter(i => others.includes(i.part)).map(i => [i.part, place(model, i, state)]);
    for (const k of ks) for (const q of me) { const moved = q.solid.translate(...dir.map(v => v * k)), b = { box: moved.boundingBox() }; for (const [n, r] of rest) if (near(b, r)) { const v = moved.intersect(r.solid).volume(); ok(v < snap, `${name}: ${id} hits ${n} on its way in, ${k} mm before the end (${v.toFixed(2)} mm3)`); } }
  } };
const [share, of] = (process.argv[3] || '0/1').split('/').map(Number);   // e.g. "buggy 0/4" runs a quarter of the size variants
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
    else if (own[id]) for (let k = 0, n = Object.keys(v).length ? 6 : 16; k < n; k++) states.push([`step ${k}`, model.motion.at((k * 0.0629 + 0.004) % 1 * model.motion.duration)]);
    if (['clock', 'school'].includes(def.family)) { handsOf(name, model, p); stands(name, model); }
    if (own[id]?.extra) own[id].extra(model, p, { ...tools, name });
    if (id === 'pencil') for (const a of [-4, 304]) {                       // the dial must stop at both ends before the lift can push the base off
      const at = i => model.parts.find(q => q.id === i).solid.transform(model.inst.find(q => q.part === i).at({ a, take: 0 }).elements), hit = at('dial').intersect(at('housing')).volume();
      ok(hit > 0.1, `${name}: no end stop at ${a} degrees`); ok(a > 0 || at('lift').intersect(at('base')).volume() < 0.02 || hit > 0.1, `${name}: the lift reaches the base first`);
    }
    collisions(name, model, states, { ...own[id]?.allow, 'base+pole': 0.6, 'deck+horse-gold': 0.6, 'deck+horse-light': 0.6, 'chassis+reararm': 0.4, 'chassis+frontarm': 0.4 });
    if (id !== 'fittest') boughtCollisions(name, model, id === 'pencil' ? states : states.slice(0, 6));
    console.log(name, `built in ${ms.toFixed(0)} ms,`, model.parts.length, 'parts,', states.length, 'poses');
    freeAll();
  }
}
console.log(bad ? `${bad} problems` : 'All checks passed');
process.exit(bad ? 1 : 0);
