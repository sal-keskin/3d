import { hangs } from '../hang.mjs';
import { middle } from '../../src/hang.js';
export const variants = [{}, { size: 150, sheet: 'plain', slide: 0.3, press: 0 }, { screw: 12, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, slide: 0.1 }, { screw: 7, size: 154, hourShaft: 4.8, minuteShaft: 2.8, press: 0, sizes: 'one' }, { size: 158, sheet: 'plain', screw: 7, hourShaft: 6.2, minuteShaft: 4.2 }, { size: 162, screw: 12, slide: 0.3, press: 0.2 }, { size: 150, screw: 12, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, slide: 0.1 }, { slide: 0.3, press: 0, screw: 8 }];
export const most = 13, beds = 3;                                                                                                          // square, sheet, long bar, disc, hub, wedge, second hand, two dots, four spares

export function extra(model, p, tools) {
  const { ok, name, slides, cyl, box, circle, union } = tools, d = model.dims, { k, S, R, hang, DEEP, REAR, LOW } = d, part = id => model.parts.find(q => q.id === id).solid, hit = (a, b) => a.intersect(b).volume(), rest = model.motion.at(0), up = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0);
  const e = model.inst[0].at(rest).elements, out = [e[8], e[9], e[10]], back = out.map(v => -v), body = part('body'), sheet = part('sheet'), long = part('bar'), plate = part('hourplate'), hub = part('hour'), wedge = part('minute'), still = union([body, sheet, long]);
  hangs(model, tools, { deep: DEEP, hook: hang, parts: ['body', 'sheet', 'bar'], most: 1 });

  // Every part goes on in a straight line, only the tongues give way
  slides(name, model, 'sheet', back, ['body'], { snap: 45, ks: [0.5, 1, 2, 3, 3.8] }); slides(name, model, 'sheet', back, ['body'], { ks: [5, 7, 10, 20, 50] });
  slides(name, model, 'bar', out, ['body'], { snap: 8, ks: [0.5, 1, 1.4] }); slides(name, model, 'bar', out, ['body', 'sheet'], { ks: [1.8, 3, 6, 10, 20, 50] });
  slides(name, model, 'hour', out, ['hourplate']);
  // Tongues: how far they bend, and that they hold
  const reach = d.grip - d.hole, strain = 150 * 1.4 * reach / (REAR - 1.6) ** 2, spring = 150 * 1.2 * d.bite / (13.4 - 2) ** 2;
  ok(reach > 0.45 && strain < 0.6, `${name}: the tongues bend by ${reach.toFixed(2)} mm, ${strain.toFixed(2)} %`); ok(spring < 1, `${name}: the small tongues bend by ${spring.toFixed(2)} %`);
  ok(hit(sheet.translate(0, 0, -0.5), body) > 4, `${name}: nothing holds the sheet`); ok(hit(long.translate(0, 0, 0.7), body) > 0.8, `${name}: nothing holds the long bar`);
  for (const a of [30, 90, 180, 270]) ok(hit(sheet.rotate(0, 0, a), body) > 20, `${name}: the sheet also fits turned by ${a} degrees`);
  const mid = 94 * k, c = [mid * Math.sin(238 * Math.PI / 180), mid * Math.cos(238 * Math.PI / 180)];
  ok(hit(long.translate(-c[0], -c[1], 0).rotate(0, 0, 180).translate(c[0], c[1], 0), still.subtract(long)) < 0.1, `${name}: the long bar does not fit the other way round`);
  for (const a of [1, -1]) ok(hit(hub.rotate(0, 0, a), plate) > 0.02, `${name}: the hub can turn by one degree in the cut`);

  // From the side nobody sees the movement: square and sheet are a closed wall around it down to 3 mm above the wall of the room
  for (const z of [-3, -7, -11, 0.1 - LOW, -REAR + 0.1]) { const free = box(-150, 150, -150, 150, -1, 1).slice(0).subtract(body.add(sheet).slice(z).offset(0.3, 'Miter', 2)).decompose(), room = free.find(q => q.intersect(circle(50).subtract(circle(45))).area() > 50); ok(room && room.bounds().max[0] < S * 1.5, `${name}: one can look into the clock at ${z.toFixed(1)}`); }

  // All 60 marks reach the face, and on the sheet nothing shows through the front but them
  const face = body.slice(-0.2), seen = sheet.slice(0.2).decompose(); ok(seen.length === 60, `${name}: ${seen.length} marks`); ok(circle(S - 1).subtract(circle(d.mark - 11)).subtract(face).decompose().length === 60, `${name}: wrong number of slots`);
  const thin = face.intersect(circle(d.mark + 2).subtract(circle(d.mark - 12))); ok(thin.offset(-0.55, 'Round', 2, 16).offset(0.56, 'Round', 2, 16).decompose().length < 4, `${name}: the square is too thin between two slots`);
  // Walls of the box, its tongues and the hollow ring keep three printed lines
  for (const q of [body, sheet]) for (const z of [-6, -10, -12]) { const c = q.slice(z), weak = c.subtract(c.offset(-0.55, 'Miter', 2).offset(0.57, 'Miter', 2)).area(); ok(weak < 1.5, `${name}: a wall is under 1.1 mm, ${weak.toFixed(1)} mm2 at ${z}`); }
  // Thinnest place of the sheet under an engraved line
  for (const [y] of [[87.5], [-87.5]]) { const q = [4 * k - y * k * Math.sin(27 * Math.PI / 180), 7 * k + y * k * Math.cos(27 * Math.PI / 180)], floor = sheet.intersect(cyl(9, 0.3).translate(q[0], q[1], -REAR - 1)).volume() / circle(0.3).area(); ok(floor > 0.85, `${name}: only ${floor.toFixed(2)} mm of the sheet left under a line`); }

  // The moment: 11 times in 12 hours the wedge lies in the cut, with an even dark line around it, and it hides the pointer
  const at = model.motion.at, angle = s => ((s.m - s.h + 540) % 360) - 180, said = [], cs = (s, z) => s.slice(z), blade = wedge.project(), topZ = plate.boundingBox().max[2], rim = cs(plate, topZ - 0.1), white = plate.project(), pointer = white.subtract(circle(R + 0.5)).subtract(box(-9, 9, 0, R + 3 * k, -1, 1).slice(0));
  const view = t => { const s = at(t), a = blade.rotate(-s.m), w = rim.rotate(-s.h); let gap = 0; while (gap < 3 && a.offset(gap + 0.01, 'Round', 2, 32).intersect(w.intersect(circle(R + 0.1))).area() < 0.001) gap += 0.01; return { off: angle(s), gap, hole: circle(R).subtract(w.add(disc.rotate(-s.h))).subtract(a).area(), tip: pointer.rotate(-s.h).subtract(a).area() }; }, disc = cs(plate, d.low[0] - 0.05).subtract(cs(hub, d.low[0] + 0.1).offset(0.3, 'Miter', 2));
  const moments = [27490.9, ...Array.from({ length: 11 }, (_, i) => i * 43200 / 11)].map(view); for (const q of moments) { ok(Math.abs(q.off) < 0.02 && q.gap > 0.5 && q.gap < 0.7, `${name}: the wedge is ${q.off.toFixed(2)} degrees and ${q.gap.toFixed(2)} mm off at the moment`); ok(q.tip < 0.05, `${name}: the pointer can still be seen at the moment`); }
  const before = view(7 * 3600 + 600), later = view(27490.9 + 60); ok(before.gap === 0 && later.gap === 0 && before.hole > 4 * moments[0].hole, `${name}: the cut is not open before the moment`);
  const step = wedge.boundingBox().min[2] - topZ, air = plate.boundingBox().min[2]; ok(step > 0.7 && step < 1, `${name}: the wedge runs ${step.toFixed(2)} mm above the disc`); ok(air > 0.75, `${name}: only ${air.toFixed(2)} mm of air under the disc`);
  // The strips that hold disc and pointer do not show in the cut, and no white ears stick out beside the pointer
  const strips = cs(plate, d.low[0] - 0.05).subtract(cs(plate, topZ - 0.5)).subtract(hub.project()).subtract(circle(9)); ok(strips.offset(-0.18 - p.slide / 2, 'Miter', 2).isEmpty(), `${name}: ${strips.area().toFixed(2)} mm2 of a strip show in the cut`);
  // Wedge and marks: the tip ends on the ring of the marks, the long bar stays outside of all hands, and the highest mark stays under the wedge
  const far = Math.max(...blade.toPolygons().flat().map(q => Math.hypot(...q))); ok(far < d.mark && far > d.mark - 4, `${name}: the wedge ends at ${far.toFixed(1)}`); ok(hit(long, cyl(40, far + 4).translate(0, 0, -1)) < 0.02, `${name}: the long bar is in the way of the wedge`); ok(d.low[1] - sheet.boundingBox().max[2] > 1.5, `${name}: the wedge is too close to the marks`);
  // Weight and balance, air around every size of hub
  const h = middle([plate, hub]), s = middle([part('second'), part('dot')]), off = s.grams * 1.24 * Math.hypot(s.x, s.y) / 10; ok(h.grams * 1.24 < 6.5, `${name}: the hour hand weighs ${(h.grams * 1.24).toFixed(2)} g`); ok(off < 0.02 && s.grams * 1.24 < 1.5, `${name}: second hand ${(s.grams * 1.24).toFixed(2)} g, ${off.toFixed(3)} g·cm`);
  const clear = Math.min(...model.parts.filter(q => /^minute\d?$/.test(q.id)).map(q => part('second').minGap(q.solid, 2))); ok(clear > 0.5, `${name}: only ${clear.toFixed(2)} mm of air between second hand and wedge`);
  const grams = ['body', 'sheet', 'bar'].reduce((t, id) => t + part(id).volume() / 1000 * 1.24, 0);
  console.log(`  7:38:11: wedge ${moments[0].off.toFixed(3)} degrees off, ${moments[0].gap.toFixed(2)} mm of dark line, ${step.toFixed(2)} mm above the disc; one minute later ${later.off.toFixed(1)} degrees; tongues ${strain.toFixed(2)} %, small ones ${spring.toFixed(2)} %; hour hand ${(h.grams * 1.24).toFixed(2)} g, second hand ${(s.grams * 1.24).toFixed(2)} g, its round plate sits ${d.lean.toFixed(1)} mm off the middle, ${clear.toFixed(2)} mm of air; screw ${hang.x.toFixed(1)} mm beside the middle; body ${grams.toFixed(0)} g`);
}
