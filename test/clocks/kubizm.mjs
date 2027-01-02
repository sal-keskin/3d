import { hangs } from '../hang.mjs';
import { middle } from '../../src/hang.js';
export const variants = [{}, { size: 180, cut: 'regular', screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, slide: 0.1 }, { screw: 12, hourShaft: 4.8, minuteShaft: 2.8, press: 0, slide: 0.3, sizes: 'one' }, { size: 180, screw: 12, slide: 0.3 }, { cut: 'regular', screw: 8 }, { size: 186, screw: 7.5, sizes: 'one' }, { size: 192, cut: 'regular', screw: 9.5, minuteShaft: 4.2, press: 0.2 }, { screw: 7, press: 0, slide: 0.1 }, { size: 180, screw: 9.5 }, { size: 192, cut: 'regular', screw: 10.5, minuteShaft: 3.6, press: 0.2, slide: 0.2 }];
export const most = 10, beds = 3;                                       // stone, star, dial, three hands, four spare hands, one bed for each color

export function extra(model, p, tools) {
  const { ok, name, slides, cyl, box } = tools, part = id => model.parts.find(q => q.id === id).solid, d = model.dims, hit = (a, b) => a.intersect(b).volume(), body = part('body'), star = part('star'), dial = part('dial');
  hangs(model, tools, { deep: d.DEEP, hook: d.hang, parts: ['body', 'dial', 'star'] });
  // Ways in, all from behind (in the room that is +y). Only the six tongues are in the way of the star, for the last 3 mm of its ring, and they bend
  slides(name, model, 'dial', [0, 1, 0], ['body']);
  slides(name, model, 'star', [0, 1, 0], ['dial']); slides(name, model, 'star', [0, 1, 0], ['body'], { ks: [5, 8, 16, 32, 64] }); slides(name, model, 'star', [0, 1, 0], ['body'], { ks: [0.2, 0.5, 1, 2, 3], snap: 40 });
  ok(hit(star.translate(0, 0, -0.5), body) > 2, `${name}: nothing holds the star`); ok(hit(dial.translate(0, 0, 0.3), body) > 20, `${name}: the dial falls through to the front`); ok(hit(dial.translate(0, 0, -0.3), star) > 20, `${name}: nothing holds the dial from behind`);
  for (const a of [30, 60, 90, 120, 180, 240, 300]) ok(hit(dial.rotate(0, 0, a), body) > 2, `${name}: the dial fits with its hook turned by ${a} degrees`);
  // The star fits in two ways, and both look the same. In any other the long crystals do not enter the short slots
  ok(hit(star.rotate(0, 0, 180), body.add(dial)) < 0.05 && [30, 60, 90, 120].every(a => hit(star.rotate(0, 0, a), body) > 100), `${name}: the star fits in a wrong way`);
  // The tongues bend 0.45 mm + slide over 13 mm: strain of a 1.2 mm thick tongue. They stand on the print bed and bend across the layers, so they get less than others
  const strain = 1.5 * 1.2 * (0.45 + p.slide) / (d.ROOT + d.CATCH) ** 2; ok(d.ROOT + d.CATCH > 12.5 && Math.abs(hit(body, box(-4, 4, d.RS + 0.1, d.RS + 1.1, -d.ROOT + 1, d.CATCH - 1).rotate(0, 0, -15)) / (8 * (d.ROOT + d.CATCH - 2)) - 1) < 0.1, `${name}: the tongues have another length`); ok(strain < 0.01, `${name}: the tongues break`);
  // The trick: at 10:10:00 minute hand and crystal stand end to end, with the same width and the same ridge, close together but never touching
  const s = model.motion.at(36600), minute = part('minute').rotate(0, 0, -s.m), turnBack = q => q.rotate(0, 0, s.m), hand = turnBack(minute), gem = turnBack(star);
  ok(Math.abs(s.m - 60) < 1e-6 && Math.abs(s.h - 305) < 1e-6, `${name}: wrong time`);
  const section = (q, y) => q.intersect(box(-8, 8, 0, 100, -1, 90)).rotate(90, 0, 0).slice(y).bounds(), a = section(hand, d.TIP - 0.1), b = section(gem, d.J + 0.1);
  const width = [a, b].map(q => q.max[0] - q.min[0]), high = [a, b].map(q => -q.min[1]), gap = d.J - d.TIP;
  ok(Math.abs(width[0] - width[1]) < 0.3 && Math.abs(a.min[0] + a.max[0]) < 0.1 && Math.abs(b.min[0] + b.max[0]) < 0.3, `${name}: hand ${width[0].toFixed(2)} and crystal ${width[1].toFixed(2)} mm are not in one line`);
  ok(Math.abs(high[0] - high[1]) < 0.3, `${name}: the ridges are ${(high[0] - high[1]).toFixed(2)} mm apart in height`); ok(gap < 2, `${name}: gap of ${gap} mm`);
  const near = sec => Math.abs(d.J * Math.sin(sec / 10 * Math.PI / 180)); ok(near(4) < 0.5, `${name}: the crystal is open again after 4 seconds`);
  // The tip runs past every crystal and every stone. All the way round it must keep its distance
  let reach = 0; for (const l of hand.project().toPolygons()) for (const [x, y] of l) reach = Math.max(reach, Math.hypot(x, y));
  const ring = cyl(30, reach + 0.85).translate(0, 0, 0.1); for (const [id, q] of [['stone', body], ['star', star.trimByPlane([0, 0, 1], 1)]]) ok(hit(ring, q) < 0.02, `${name}: the minute hand passes less than 0.85 mm from the ${id}`);
  // Air between the folded hands, for this thread: every hand turns under the next one with 0.8 mm
  const top = (id, r) => part(id).intersect(cyl(60, 80).subtract(cyl(60, r))).boundingBox(), floor = id => top(id, 13).min[2];
  const air = [floor('hour') - 0, floor('minute') - top('hour', 13).max[2], floor('second') - part('minute').intersect(cyl(60, d.FLY).subtract(cyl(60, 13))).boundingBox().max[2]];
  ok(air.every(v => v > 0.77), `${name}: air under the hands ${air.map(v => v.toFixed(2))}`);
  // No fold of the stone is so flat that it prints as a staircase
  const flat = d.stone.map(([n]) => Math.acos(n[2]) * 180 / Math.PI), least = Math.min(...flat); ok(least > 28, `${name}: a facet lies at only ${least.toFixed(0)} degrees`);
  ok(part('second').intersect(cyl(0.1, 3).translate(0, 0, d.nose - 0.15)).volume() < 0.02 && part('second').intersect(cyl(0.6, d.pin).translate(0, 0, d.nose + 0.02)).volume() > 1, `${name}: the roof over the metal middle sits at the wrong height`);
  // The cap is solid between its crystal and the hollow for the cone: no slit that a printer cannot fill
  let slits = 0; for (let z = part('second').boundingBox().min[2] + 0.06; z < d.peak; z += 0.2) { const q = part('second').slice(z); if (q.offset(0.25, 'Round', 2, 16).offset(-0.26, 'Round', 2, 16).subtract(q).decompose().some(c => c.area() > 1)) slits++; }
  ok(slits < 3, `${name}: thin slits inside the cap in ${slits} layers`);                 // one or two are the place where the small tube inside meets the sloping roof: 0.3 mm high, it fills up
  for (const id of ['minute', 'minute1', 'minute2']) if (model.parts.some(q => q.id === id)) ok(hit(part(id).translate(0, 0, 0.5), part('second')) < 0.02, `${name}: ${id} touches the second hand when it sits 0.5 mm too high`);
  const w = middle([part('second')]); ok(Math.hypot(w.x, w.y) * w.grams * 0.124 < 0.03, `${name}: the second hand is not in balance`);
  // Skin: nothing in the stone is thinner than 1 mm, and the whole fits the bed
  for (let z = -19; z < 24; z += 3) { const s = body.slice(z), lost = s.subtract(s.offset(-0.5, 'Round', 2, 16).offset(0.52, 'Round', 2, 16)).decompose().reduce((m, c) => Math.max(m, c.area()), 0); ok(lost < 1.5, `${name}: the stone is thinner than 1 mm at height ${z}`); }
  const size = body.boundingBox(); ok(size.max[0] - size.min[0] <= p.size + 0.05 && size.max[1] - size.min[1] <= 209.6, `${name}: too big for the bed`);
  console.log(`  slope of the ridges ${(Math.atan(d.k) * 180 / Math.PI).toFixed(1)} degrees, air ${air.map(v => v.toFixed(2)).join(' ')}, joint ${gap.toFixed(2)} mm, widths ${width.map(v => v.toFixed(2)).join(' ')}, ridges ${high.map(v => v.toFixed(2)).join(' ')}, flattest facet ${least.toFixed(0)}, strain ${(strain * 100).toFixed(2)} %`);
}
