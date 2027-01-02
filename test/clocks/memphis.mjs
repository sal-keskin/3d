import { plasticVolume } from '../../src/mass.js';
import { memphis } from '../../src/memphis.js';
export const variants = [{}, { line: 'zigzag' }, { size: 146, screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, slide: 0.1 }, { screw: 12, hourShaft: 4.8, minuteShaft: 2.8, press: 0, slide: 0.3, sizes: 'one' }, { size: 146, line: 'zigzag', screw: 12, slide: 0.3 }, { size: 152, screw: 8 }, { size: 158, line: 'zigzag', screw: 7.5, press: 0 }, { line: 'zigzag', screw: 7, minuteShaft: 4.2, press: 0.2, slide: 0.3 }];
export const most = 11, beds = 3;                                       // three big parts, hour, minute, squiggle, its ball, four spare hands
export const allow = { 'front+ring': 12 };                              // the crush ribs on the twelve marks

const centre = solid => { const g = solid.getMesh(), n = g.numProp, q = g.vertProperties, t = g.triVerts, c = [0, 0, 0]; let v = 0;
  for (let i = 0; i < t.length; i += 3) { const [a, b, d] = [0, 1, 2].map(k => [0, 1, 2].map(j => q[t[i + k] * n + j])), w = (a[0] * (b[1] * d[2] - b[2] * d[1]) + a[1] * (b[2] * d[0] - b[0] * d[2]) + a[2] * (b[0] * d[1] - b[1] * d[0])) / 6; v += w; for (let j = 0; j < 3; j++) c[j] += w * (a[j] + b[j] + d[j]) / 4; }
  return c.map(x => x / v); };

export function extra(model, p, { ok, place, slides, cyl, circle, box, union, name }) {
  const part = id => model.parts.find(q => q.id === id).solid, hit = (a, b) => a.intersect(b).volume(), { f, low, desk, BACK } = model.dims, wall = model.wall, [front, back, ring, second, cap] = ['front', 'back', 'ring', 'second', 'cap'].map(part), all = k => model.parts.filter(q => new RegExp(`^${k}\\d?$`).test(q.id)).map(q => q.solid), still = [front, back, ring];

  // The trick: at 9:10:00 and 30 seconds later the squiggle lies exactly over its bed, at other times it does not
  const s = model.motion.at(33000), bed = model.dims.bed, live = second.project(), cover = t => live.rotate(-model.motion.at(t).s).intersect(bed).area() / bed.area(), [full, half, soon, early] = [33000, 33030, 33001.2, 32990].map(cover);
  ok(Math.abs(s.h - 275) < 0.01 && Math.abs(s.m - 60) < 0.01 && Math.abs(s.s % 360) < 0.01, `${name}: wrong time for the moment`);
  ok(full > 0.77 && Math.abs(full - half) < 0.005, `${name}: the squiggle covers only ${(full * 100).toFixed(0)} % and ${(half * 100).toFixed(0)} % of its bed`); ok(early < 0.35, `${name}: the bed is not empty ten seconds before, ${(early * 100).toFixed(0)} %`);
  ok(model.motion.label(memphis.moment.at) === '9:10', `${name}: the page shows ${model.motion.label(memphis.moment.at)} at the moment`);
  const over = live.subtract(bed.offset(0.01, 'Miter', 2)).subtract(circle(11)).area(); ok(over < 0.05, `${name}: the squiggle is wider than its bed by ${over.toFixed(2)} mm2`);
  const hides = all('hour')[0].rotate(0, 0, -s.h).project().add(all('minute')[0].rotate(0, 0, -s.m).project()).intersect(bed).area() / bed.area();

  // Ways in, all in one straight line (in the room +y is behind, -y in front). Only the small ribs touch
  slides(name, model, 'back', [0, 1, 0], ['front']); slides(name, model, 'ring', [0, 1, 0], ['back']); slides(name, model, 'ring', [0, 1, 0], ['front'], { snap: 12 }); slides(name, model, 'ring', [0, 1, 0], ['front', 'back'], { ks: [3, 5, 9, 12, 20, 25, 30, 35, 40, 50, 70] });
  const grip = hit(ring, front), pegs = ring.intersect(front).decompose().length; ok(grip > 1.5 && pegs === 32, `${name}: ${pegs} of 32 ribs hold, ${grip.toFixed(1)} mm3`);
  ok(hit(back.translate(0, 0, 0.2), front) > 500 && hit(ring.translate(0, 0, 0.2), back) > 20, `${name}: plate or ring has no stop`);
  slides(name, model, 'second', [0, -1, 0], ['minute', 'hour', 'front', 'back', 'ring']); slides(name, model, 'cap', [0, -1, 0], ['second', 'minute']); slides(name, model, 'minute', [0, -1, 0], ['hour', 'front', 'back', 'ring']); slides(name, model, 'hour', [0, -1, 0], ['front', 'back', 'ring']);
  const movement = union([box(-28, 28, -28, 28, -wall - 16, -wall), cyl(1, 7.5).translate(0, 0, -wall)]), fixed = union(still);
  for (const k of [0, 0.5, 1, 3, 8, 16, 30]) ok(hit(movement.translate(0, 0, -k), fixed) < 0.02, `${name}: the movement is stuck ${k} mm before the end`);
  for (const a of [-4, 4]) ok(hit(movement.rotate(0, 0, a), fixed) > 0.05, `${name}: the movement can turn while the nut is tightened`);
  ok(hit(box(-27, 27, -27, 27, -90, -wall - 16), fixed) < 0.02 && fixed.boundingBox().min[2] < -wall - 17.5, `${name}: battery or wheel is not free from behind`);

  // Air: hour hand over the lines, minute hand over hour hand and marks, squiggle over the minute hand, also when a hand sits 0.5 mm too high
  const lines = back.boundingBox(), flat = (q, r) => q.subtract(cyl(90, r).translate(0, 0, -5)).boundingBox(), air = [low[0] - 0.4, flat(all('minute')[0], 13).min[2] - flat(all('hour')[0], 13).max[2], low[1] - flat(ring.intersect(cyl(20, 68.4 * f + 0.8)), 50 * f).max[2], low[2] - all('minute')[0].intersect(cyl(40, 54.5 * f).subtract(cyl(40, 13))).boundingBox().max[2]];
  ok(air.every(v => v > 0.79), `${name}: air ${air.map(v => v.toFixed(2))}`); ok(flat(all('minute')[0], 12).min[2] > 0, name);
  const tight = Math.max(...all('minute').flatMap(m => [[0, 0, -0.5], [0.5, 0, 0], [-0.5, 0, 0], [0, 0.5, 0], [0, -0.5, 0]].map(d => hit(second.add(cap).translate(...d), m)))); ok(tight < 0.02, `${name}: less than 0.5 mm air between minute hand and squiggle (${tight.toFixed(2)} mm3)`);
  for (const t of [0, 7, 13, 30, 41]) ok(hit(second.rotate(0, 0, -t * 6), fixed) < 0.01, `${name}: the squiggle touches the clock`);

  // Nothing in the front is thinner than 1.5 mm between two slots
  const land = front.slice(-1.2), thin = land.subtract(land.offset(-0.75, 'Round', 2, 16).offset(0.78, 'Round', 2, 16)).decompose().reduce((m, c) => Math.max(m, c.area()), 0); ok(land.decompose().length === 1 && thin < 1, `${name}: thin place in the front, ${thin.toFixed(1)} mm2`);

  // The floor of the bed is narrower than the squiggle, so no slit shows beside it. It is made of bars. Each one is a straight bridge that lies on solid plastic at both ends, and the slits between them stay open
  const sunk = model.dims.sunk, floor = front.slice(-2.1), banks = floor.subtract(sunk), bars = floor.intersect(sunk.offset(-0.03, 'Miter', 2)).decompose().filter(c => c.area() > 0.5 && Math.abs((c.bounds().min[1] + c.bounds().max[1]) / 2) > 13.5), solid = bars.filter(c => c.offset(0.08, 'Miter', 2).intersect(banks).decompose().length === 2 && c.bounds().max[1] - c.bounds().min[1] < 1.45);
  ok(bars.length > 24 && solid.length >= bars.length - 2, `${name}: ${solid.length} of ${bars.length} bars in the bed lie on both sides`); ok(front.slice(-1.7).intersect(sunk).area() < 0.01 && sunk.subtract(live).subtract(circle(11)).area() < 0.01 && hit(front, back) < 0.02, `${name}: something lies in the bed`);
  // The plates of the column are hollow. Their walls keep three printed lines, and all of them stand on the print bed
  for (const [q, z, what] of [[ring, 15, 'column'], [ring, -12, 'column'], [back, 15, 'comb']]) { const c = q.slice(z).intersect(box(38 * f, 90 * f, desk - 1, (q === ring ? -84 : -82) * f, -1, 1).slice(0)), thin = c.subtract(c.offset(-0.55, 'Miter', 2).offset(0.57, 'Miter', 2)).area(); ok(thin < 1.5, `${name}: a wall of the ${what} is under 1.1 mm, ${thin.toFixed(1)} mm2 at ${z}`); }

  // Weight as it is printed, and the true outline of what stands on the desk
  const rest = model.motion.at(0); let mass = 61, mid = [0, 0, -wall - 8].map(v => v * 61);
  for (const i of model.inst) { const q = model.parts.find(x => x.id === i.part), g = plasticVolume(q.stats, 0.15) * 1.24 / 1000, c = centre(i.part === 'hour' ? q.solid.rotate(0, 0, -rest.h) : q.solid); mass += g; c.forEach((v, k) => { mid[k] += g * v; }); }
  const [cx, cy, cz] = mid.map(v => v / mass), high = cy - desk, feet = [front, ring, back].map(q => q.rotate(90, 0, 0).translate(0, 0, -desk)), low0 = feet.map(q => q.boundingBox().min[2]), hull = union(feet.map(q => q.trimByPlane([0, 0, -1], -0.3))).project().hull().toPolygons()[0];
  const edge = loop => Math.min(...loop.map(([x0, y0], i) => { const [x1, y1] = loop[(i + 1) % loop.length], l = Math.hypot(x1 - x0, y1 - y0); return l < 1e-6 ? 99 : ((x1 - x0) * (-cz - y0) - (y1 - y0) * (cx - x0)) / l; })), tilt = Math.atan2(edge([...hull]), high) * 180 / Math.PI;
  const own = edge([...feet[1].trimByPlane([0, 0, -1], -0.05).project().hull().toPolygons()[0]]);
  ok(Math.abs(low0[1]) < 0.01 && low0[0] > 0.15 && low0[0] < 0.3 && low0[2] > 0.15, `${name}: the feet are not level, ${low0.map(v => v.toFixed(2))}`); ok(own > 9, `${name}: ball and column alone do not carry the clock (${own.toFixed(1)} mm)`); ok(tilt > 17.5, `${name}: tips over at ${tilt.toFixed(1)} degrees`);
  const c2 = centre(second.add(cap)), g2 = second.add(cap).volume() * 1.24 / 1000; ok(Math.hypot(c2[0], c2[1]) * g2 / 10 < 0.02 && g2 < 1.31, `${name}: squiggle ${g2.toFixed(2)} g, ${(Math.hypot(c2[0], c2[1]) * g2 / 10).toFixed(3)} g·cm`);
  console.log(`  bed covered ${[full, half, soon, early].map(v => (v * 100).toFixed(0)).join(' / ')} % at 0, 30, 1.2 and -10 s, hands hide ${(hides * 100).toFixed(0)} %; squiggle ${low[2].toFixed(1)} mm over the front; air ${air.map(v => v.toFixed(2)).join(' ')}; ribs ${grip.toFixed(1)} mm3; second ${g2.toFixed(2)} g; ${mass.toFixed(0)} g, centre ${high.toFixed(0)} mm high and ${(-cz).toFixed(0)} mm back, tips at ${tilt.toFixed(1)} degrees, rests on ball and column with ${own.toFixed(0)} mm to spare`);
}
