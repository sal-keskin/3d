import { hangs } from '../hang.mjs';
import { middle } from '../../src/hang.js';
export const variants = [{}, { step: 2, face: 'panels', screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, slide: 0.1 }, { screw: 12, hourShaft: 4.8, minuteShaft: 2.8, press: 0, slide: 0.3, sizes: 'one' }, { face: 'panels' }, { step: 2.5, screw: 7.5 }, { step: 2, screw: 9.5, press: 0, slide: 0.3 }, { step: 2.5, face: 'panels', screw: 12, slide: 0.1, press: 0.2 }];
export const most = 11, beds = 3;                                       // stair, court, two hands, second hand in three parts, four spare hands, one bed for each color

// Longest line that a bridge has to cross when it takes the best direction
const span = loops => { let best = 1e9; for (let a = 0; a < 180; a += 6) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), q = loops.map(l => Array.from(l, ([x, y]) => [x * c + y * s, y * c - x * s])), ys = q.flat().map(v => v[1]); let worst = 0;
  for (let y = Math.min(...ys) + 0.5; y < Math.max(...ys); y += 1) { const cut = q.flatMap(l => l.flatMap(([x0, y0], i) => { const [x1, y1] = l[(i + 1) % l.length]; return y0 <= y !== y1 <= y ? [x0 + (y - y0) / (y1 - y0) * (x1 - x0)] : []; })).sort((u, v) => u - v); for (let i = 0; i + 1 < cut.length; i += 2) worst = Math.max(worst, cut[i + 1] - cut[i]); } best = Math.min(best, worst); } return best; };

export function extra(model, p, tools) {
  const { ok, name, slides, cyl, box, circle, union } = tools, part = id => model.parts.find(q => q.id === id).solid, d = model.dims, hit = (a, b) => a.intersect(b).volume(), stair = part('stair'), court = part('court'), K = Array.from({ length: 12 }, (_, i) => i + 1);
  // hangs() takes every part for three quarters full, but these walls are solid. The true numbers (checked with a slicer: stair 1.24 g/cm3, court 0.84 of that) come right after it
  hangs(model, tools, { deep: d.DEEP, hook: d.hang, parts: ['stair', 'court'], most: 3.5 });
  const list = [[stair, 1.24], [court, 1.04]].map(([s, k]) => { const m = middle([s]); return [m.grams * k, m.x, m.y]; }).concat([[61, 0, 3], [4, 0, 0]]), mass = list.reduce((s, q) => s + q[0], 0), [cx, cy] = [1, 2].map(j => list.reduce((s, q) => s + q[0] * q[j], 0) / mass), lean = Math.atan2(cx - d.hang.x, d.hang.rest - cy) * 180 / Math.PI;
  ok(Math.abs(lean) < 0.25 && d.hang.rest - cy > 30, `${name}: hangs ${lean.toFixed(2)} degrees out of true`);
  // The court drops in from the front (in the room that is -y). Every mark finds its notch, and it cannot turn, fall through or go in with the wrong hour at the top
  slides(name, model, 'court', [0, -1, 0], ['stair']);
  ok(hit(court.translate(0, 0, -0.4), stair) > 5, `${name}: nothing stops the court from behind`); for (const a of [1, -1]) ok(hit(court.rotate(0, 0, a), stair) > 1, `${name}: the court can turn`);
  for (const k of [1, 2, 3, 6, 9, 11]) ok(hit(court.rotate(0, 0, 30 * k), stair) > 20, `${name}: the court goes in ${30 * k} degrees wrong`);
  // The movement is pulled against the four corner plates of the stair, so one nut holds both parts
  const mv = box(-28, 28, -28, 28, -model.wall - 16, -model.wall); ok(hit(mv, court) < 0.02 && hit(mv.translate(0, 0, 0.3), stair) > 60, `${name}: the nut does not hold the stair`); ok(hit(mv.translate(0, 0, 0.3), court) > 300, `${name}: the nut does not hold the court`);
  // Twelve equal steps: each one exactly one step higher and 2.2 mm longer, and a cliff of 11 steps at 12 o'clock. Heights are measured with a thin needle beside every riser
  const height = (a, r) => cyl(200, 0.05).translate(0, 0, -100).translate(Math.sin(a * Math.PI / 180) * r, Math.cos(a * Math.PI / 180) * r, 0).intersect(stair).boundingBox().max[2];
  for (const k of K) for (const a of [30 * k - 28.4, 30 * k - 1]) { const z = height(a, 69.4); ok(Math.abs(z - k * p.step) < 0.05, `${name}: step ${k} is ${z.toFixed(2)} mm high at ${a} degrees`); }
  const cliff = height(-1.5, 75) - height(0.5, 75); ok(Math.abs(cliff - 11 * p.step) < 0.05, `${name}: the cliff is ${cliff.toFixed(2)} mm high`);
  for (const k of K) ok(Math.abs(d.size(k) - d.size(1) - 2.2 * (k - 1)) < 1e-9, `${name}: step ${k} has another length`);
  // The moment: at 12:00:00 all three hands stand at the cliff. At every full hour the hour hand points at the riser behind the step of that hour
  const noon = model.motion.at(0); ok(noon.h % 360 === 0 && noon.m % 360 === 0 && noon.s % 360 === 0, `${name}: the hands are not at the cliff at 12`);
  for (const k of K) { const h = model.motion.at(k * 3600 % 43200).h; ok(Math.abs((h - 30 * k) % 360) < 1e-6 && height(h - 1.5, 75) > height(h + 1.5, 75) === (k === 12), `${name}: no riser at ${k} o'clock`); }
  // The mark of 12 stands exactly at 12, half of it beyond the edge of the cliff, and it is carried by the rim below it
  const at12 = court.slice(d.top(12) - 0.8).intersect(box(-5, 5, 62, 70, -1, 1).slice(0)).bounds(), under = court.slice(d.top(12) - 5).intersect(box(0.2, 5, 55, 62, -1, 1).slice(0)).bounds(); ok(Math.abs(at12.min[0] + 1.5) < 0.02 && Math.abs(at12.max[0] - 1.5) < 0.02, `${name}: the mark at 12 goes from ${at12.min[0].toFixed(2)} to ${at12.max[0].toFixed(2)}`); ok(under.max[0] > 1.45, `${name}: half of the mark at 12 hangs in the air`);
  const tip = id => part(id).boundingBox(); for (const id of ['hour', 'minute', 'secondplate']) ok(Math.abs(tip(id).max[0] + tip(id).min[0]) < 0.05, `${name}: ${id} is not straight`);
  // No edge of a hand starts beside the layer below it, not even by half a millimeter: a slicer calls that loose extrusions
  for (const id of ['hour', 'minute', 'secondplate']) { const q = part(id), { min, max } = q.boundingBox(); for (let z = min[2] + 0.1; z < max[2] - 0.2; z += 0.2) { const out = q.slice(z + 0.2).subtract(q.slice(z).offset(0.4, 'Round', 2, 16)).area(); ok(out < 0.5, `${name}: ${id} has ${out.toFixed(1)} mm2 in mid-air at ${(z - min[2]).toFixed(1)} mm`); } }
  // Air between the turning hands and the wall of the court, all the way round and at every height of the wall
  let reach = 0; for (const id of ['hour', 'minute', 'secondplate', 'seconddot']) for (const l of part(id).project().toPolygons()) for (const [x, y] of l) reach = Math.max(reach, Math.hypot(x, y));
  let free = 99; for (let z = 0.3; z < 12 * p.step; z += 1.5) for (const l of court.slice(z).add(stair.slice(z)).toPolygons()) for (const [x, y] of l) free = Math.min(free, Math.hypot(x, y));
  ok(free - reach > 2, `${name}: only ${(free - reach).toFixed(2)} mm of air beside the hands`);
  const floor = Math.min(...['hour', 'minute', 'secondplate'].map(id => part(id).boundingBox().min[2])); ok(floor > 0.75, `${name}: a hand scrapes over the court`);
  // Seen 30 and 45 degrees from the left, the high side hides the end of a hand that points to 10. Most of it stays in sight
  const wallTop = height(302, 75), seen = a => { const q = part('minute'), lost = Math.max(0, (wallTop - q.boundingBox().max[2] + 2) * Math.tan(a * Math.PI / 180) - (free - d.TIP)); return 1 - lost / (d.TIP - 11); };
  ok(seen(30) > 0.65 && seen(45) > 0.4, `${name}: from the left only ${(seen(30) * 100).toFixed(0)} % of the minute hand can be seen`);
  // Roofs: what is open just below a roof has to be bridged. Every cell needs a short way across
  let long = 0, cells = 0; for (const k of K) { const z = d.top(k) - d.ROOF, sector = [-30, -15, 0].map(a => [30 * k + a, 170]).map(([a, r]) => [Math.sin(a * Math.PI / 180) * r, Math.cos(a * Math.PI / 180) * r]), tri = tools.Manifold.hull([[0, 0, -90], ...sector.map(q => [...q, -90]), [0, 0, 90], ...sector.map(q => [...q, 90])]);
    const gaps = stair.slice(z + 0.5).subtract(stair.slice(z - 0.1)).intersect(tri.slice(0)).offset(-0.2, 'Miter', 2).decompose().filter(c => c.area() > 20); for (const c of gaps) { cells++; long = Math.max(long, span(c.toPolygons()) + 0.4); } }
  ok(cells === 36 && long < 23, `${name}: ${cells} cells, a bridge of ${long.toFixed(1)} mm`);
  // No sliver anywhere: what gets lost when a slice is made 0.45 mm thinner on both sides and then thicker again
  const thin = (q, z, lim) => { const s = q.slice(z), lost = s.subtract(s.offset(-lim / 2, 'Round', 2, 16).offset(lim / 2 + 0.03, 'Round', 2, 16)).decompose().reduce((m, c) => Math.max(m, c.area()), 0); return lost; };
  for (let z = -d.DEEP + 0.3; z < 12 * p.step - 1; z += 1.37) ok(thin(stair, z, 0.9) < 1.6, `${name}: the stair has a sliver of ${thin(stair, z, 0.9).toFixed(1)} mm2 at ${z.toFixed(1)}`);
  for (let z = -2.9; z < 12 * p.step - 1; z += 1.37) ok(thin(court, z, 0.8) < 1, `${name}: the court has a sliver of ${thin(court, z, 0.8).toFixed(1)} mm2 at ${z.toFixed(1)}`);
  // The second hand: ring lies on its step, dot sits on its peg, and everything together is in balance
  const cap = part('second'), arm = part('secondplate'), dot = part('seconddot'); ok(hit(cap, arm) < 0.02 && hit(cap, arm.translate(0, 0, -0.1)) > 1, `${name}: the arm does not lie on the cap`); ok(hit(dot, arm) < 0.02 && hit(dot, arm.translate(0, 0, 0.1)) > 0.2, `${name}: the dot does not lie on the arm`);
  // From the front the middle is one round disc in the color of the hands with a dark edge: the ring covers the whole step it lies on
  const step = cap.project(), free2 = step.subtract(arm.project()).decompose(); ok(free2.length === 1 && Math.abs(free2[0].area() - Math.PI * (9 + p.press) ** 2) < 3, `${name}: the ring of the arm does not cover its step (${free2.length} pieces, ${free2[0].area().toFixed(0)} mm2)`); ok(arm.slice(arm.boundingBox().min[2] + 0.5).intersect(circle(9.9)).area() > 25, `${name}: the ring of the arm is too thin`);
  for (const k of [0.3, 1, 2, 5, 9]) ok(hit(cap, arm.translate(0, 0, k)) < 0.02, `${name}: the ring of the arm is stuck ${k} mm before the end`);
  const w = middle([cap, arm, dot]), pull = Math.hypot(w.x, w.y) * w.grams * 0.124; ok(pull < 0.03 && w.grams * 1.24 < 1.5, `${name}: the second hand weighs ${(w.grams * 1.24).toFixed(2)} g and is ${pull.toFixed(3)} g·cm off balance`);
  for (const id of ['minute', 'minute1', 'minute2']) if (model.parts.some(q => q.id === id)) ok(hit(part(id).translate(0, 0, 0.45), cap.add(arm)) < 0.02, `${name}: ${id} touches the second hand when it sits 0.45 mm too high`);
  const b = stair.boundingBox(); ok(b.max[0] - b.min[0] < 191.5 && b.max[1] - b.min[1] < 200.1, `${name}: the stair has another size`);
  console.log(`  true lean ${lean.toFixed(2)} degrees, screw ${(-d.hang.x).toFixed(1)} mm left, air beside the hands ${(free - reach).toFixed(2)} mm, longest bridge ${long.toFixed(1)} mm, minute hand seen from 30 / 45 degrees left ${(seen(30) * 100).toFixed(0)} / ${(seen(45) * 100).toFixed(0)} %, second hand ${(w.grams * 1.24).toFixed(2)} g, ${pull.toFixed(3)} g·cm`);
}
