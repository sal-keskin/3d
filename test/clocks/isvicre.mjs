import { hangs } from '../hang.mjs';
import { middle } from '../../src/hang.js';
export const variants = [{}, { size: 180, grid: 'fine', slide: 0.3, press: 0 }, { screw: 12, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, slide: 0.1 }, { screw: 7, size: 185, grid: 'none', hourShaft: 4.8, minuteShaft: 2.8, press: 0, sizes: 'one' }, { size: 190, screw: 7, hourShaft: 6.2, minuteShaft: 4.2, grid: 'fine' }, { size: 195, screw: 12, slide: 0.3 }, { grid: 'fine', slide: 0.1, press: 0.2 }, { size: 180, screw: 12, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2 }, { size: 185, screw: 7, hourShaft: 4.8, minuteShaft: 3.6, press: 0.1 }];
export const most = 10, beds = 3;                                                                                     // page, plate, two arcs, cap, line and four spare hands

export function extra(model, p, tools) {
  const { ok, name, slides, cyl, box, circle } = tools, d = model.dims, { S, H, M, near, top, far, edge, FACE, DEEP, SPRING: spring } = d, part = id => model.parts.find(q => q.id === id).solid, hit = (a, b) => a.intersect(b).volume(), rest = model.motion.at(0), flat = (r0, r1) => circle(r1).subtract(circle(r0));
  const e = model.inst[0].at(rest).elements, out = [e[8], e[9], e[10]], page = part('page'), arcs = part('arcs'), sq = (a, b) => box(-a, b, -b, a, 0, 1).slice(0.5), R = Math.PI / 180;
  hangs(model, tools, { deep: DEEP, hook: d.hang, parts: ['page', 'arcs'] });
  // hangs() takes every print for three quarters full. With the weights from a slicer (page 0.99, plate 0.86 of solid) the screw stands exactly above the center of mass
  const load = [[page, 1.23], [arcs, 1.07]].map(([s, k]) => { const m = middle([s]); return [m.grams * k, m.x, m.y]; }).concat([[61, 0, 3]]), mass = load.reduce((s, q) => s + q[0], 0), [cx, cy] = [1, 2].map(j => load.reduce((s, q) => s + q[0] * q[j], 0) / mass), lean = Math.atan2(cx - d.hang.x, d.hang.rest - cy) / R; ok(Math.abs(lean) < 0.1, `${name}: hangs ${lean.toFixed(2)} degrees out of true`);

  // Held up to 2.5 mm too far to one side, the clock still slides onto its screw: the notch leads it to the middle
  for (const way of [-1, 1]) for (const [u, v] of [[2.5, 2.2], [1.25, 0.95], [0.3, 0.1]]) ok(hit(cyl(8, 2).translate(d.hang.x + way * u, d.hang.rest - v, -DEEP - 2), page) < 0.02, `${name}: the notch for the screw is too narrow`);

  // Every part goes on in a straight line. Only the eight tongues give way
  slides(name, model, 'arcs', out.map(v => -v), ['page'], { snap: 25, ks: [0.3, 0.6, 1, 1.5, 2, 2.5] }); slides(name, model, 'arcs', out.map(v => -v), ['page'], { ks: [3.2, 4, 6, 10, 16, 24, 60] });
  slides(name, model, 'line', out, ['second']); slides(name, model, 'minute', out, ['hour', 'page', 'arcs']); slides(name, model, 'second', out, ['minute', 'hour']);
  ok(hit(part('line').translate(0, 0, -0.1), part('second')) > 0.1, `${name}: the small line falls through its slot`);
  // A tongue: bent by its bite it passes the ledge, at rest the slope of the ledge holds it without play, and nothing black hangs on it
  const back = arcs.slice(-FACE - 0.7), ink = arcs.slice(-1), strain = 150 * spring.wide * (spring.bite + 0.05) / spring.long ** 2, wall = (k, s) => s.rotate(0, 0, -90 * k);
  ok(strain < 0.8, `${name}: the tongues bend by ${strain.toFixed(1)} %`);
  for (const [k, w, u] of d.spots) {
    const s = Math.sign(u), zone = wall(k, box(Math.min(u, u - s * 7), Math.max(u, u - s * 7), w - spring.play - spring.wide - 0.1, w + 1, -9, 1)), tip = arcs.intersect(zone), move = v => { const [x, y] = [[0, -1], [-1, 0], [0, 1], [1, 0]][k]; return tip.translate(x * v, y * v, 0); };
    ok(tip.volume() > 15 && hit(tip.translate(0, 0, -0.1), page) > 0.005 && hit(tip.translate(0, 0, -0.3), page) > 0.15, `${name}: the tongue at ${k}/${u.toFixed(0)} holds nothing`);
    for (const z of [0.2, 0.5, 0.8, 1.2, 1.8, 2.4]) ok(hit(move(spring.bite + 0.02).translate(0, 0, -z), page) < 0.005, `${name}: the tongue at ${k}/${u.toFixed(0)} does not pass its ledge`);
    const long = wall(k, box(Math.min(u, u - s * spring.long), Math.max(u, u - s * spring.long), w - spring.play - spring.wide - spring.slit + 0.01, w, -9, 1)).slice(-1); ok(long.intersect(ink).area() < 0.01, `${name}: a tongue or its slit cuts into an arc`);
  }
  // One surface: page and arcs are level, no slot shows a way through, and the gaps between black and white stay fine
  const level = Math.abs(arcs.boundingBox().max[2] - page.boundingBox().max[2]); ok(level < 0.1 && page.boundingBox().max[2] < 0.011, `${name}: page and arcs are ${level.toFixed(2)} mm apart`);
  const open = sq(far - 1.1, edge - 1.1).subtract(page.slice(-1)).subtract(ink).subtract(circle(6)), hole = open.subtract(back).area(), slit = open.offset(-(p.slide + 0.02) / 2, 'Miter', 2).area(); ok(hole < 0.05, `${name}: ${hole.toFixed(2)} mm2 of daylight`); ok(slit < 0.3, `${name}: a gap beside an arc is wider than ${p.slide} mm (${slit.toFixed(2)} mm2)`);
  ok(page.slice(-1).offset(-0.6, 'Round', 2, 32).decompose().length === 1, `${name}: a web of the page is thinner than 1.2 mm`); ok(ink.decompose().every(q => !q.offset(-0.45, 'Miter', 2).isEmpty()), `${name}: an arc or tick is thinner than 0.9 mm`);

  // The picture of the hands, seen from straight in front, at any time
  const red = (id, k, t) => part(id).project().rotate(-model.motion.at(t)[k]), left = (t, id, k, [a, b]) => flat(a + 0.03, b - 0.03).subtract(ink).subtract(red(id, k, t)).area() / flat(a, b).area() * 100;
  const shown = t => [left(t, 'hour', 'h', H), left(t, 'minute', 'm', M)], noon = shown(0), eve = shown(11.5 * 3600), five = shown(5 * 3600);
  ok(Math.max(...noon) < 0.02, `${name}: at 12:00 ${noon.map(v => v.toFixed(2)).join(' and ')} % of the rings are open`); ok(eve[0] > 3 && eve[1] > 20 && five[0] > 12 && five[1] < 0.02, `${name}: open at 11:30 ${eve.map(v => v.toFixed(1))}, at 5:00 ${five.map(v => v.toFixed(1))}`);
  // Ends of the red and the black arcs as clock angles, measured on a thin ring where nothing else is in the way, and both radii
  const ends = (cs, r) => { const a = cs.intersect(flat(r - 0.05, r + 0.05)).toPolygons().flatMap(l => [...l]).map(([x, y]) => Math.atan2(x, y) / R); return [Math.min(...a), Math.max(...a)]; }, half = (cs, w) => cs.intersect(box(-99, 0, -99, 99, 0, 1).slice(0.5)).subtract(box(-w, w, -1, 99, 0, 1).slice(0.5)), gaps = [];
  for (const [id, [a, b], span] of [['hour', H, d.HOUR], ['minute', M, d.MINUTE]]) {
    const r = (a + b) / 2, piece = half(part(id).project().intersect(flat(a - 2, b + 1)), 2), tail = ends(piece, r)[0], hollow = flat(a, b).intersect(box(-99, -0.001, -40, 99, 0, 1).slice(0.5)).subtract(ink), from = ends(hollow, r)[0], far2 = piece.toPolygons().flatMap(l => [...l]).map(q => Math.hypot(...q)), rim = ink.intersect(flat(a - 2, b + 1)).toPolygons().flatMap(l => [...l]).map(q => Math.hypot(...q));
    const seam = Math.abs(tail - from) * R * r; gaps.push(seam.toFixed(3)); ok(Math.abs(tail + span) < 0.05 && seam < 0.05, `${name}: the ${id} arc ends at ${tail.toFixed(2)}, its gap at ${from.toFixed(2)} degrees`);
    ok(Math.abs(Math.max(...far2) - b) < 0.02 && Math.abs(Math.max(...rim) - b) < 0.02 && Math.abs(Math.min(...rim) - a) < 0.02, `${name}: the ${id} arc and its ring have different sizes`);
  }
  // The fine marks of the empty places disappear at 12:00, and the cap hides everything that carries the arcs
  const face = page.slice(-0.05), marks = flat(H[0], M[1]).subtract(ink.offset(p.slide + 0.25, 'Miter', 2)).subtract(face), all = [red('hour', 'h', 0), red('minute', 'm', 0)].reduce((a, b) => a.add(b)); ok(marks.area() > 20 && marks.subtract(all).offset(-0.02, 'Miter', 2).area() < 0.05, `${name}: a mark shows at 12:00 (${marks.subtract(all).area().toFixed(2)} mm2)`);
  const bare = all.subtract(circle(d.C)).intersect(circle(H[0] - 0.01)), line = box(-1.32, 1.32, 0, 99, 0, 1).slice(0.5); ok(bare.subtract(line).area() < 0.02, `${name}: a hub shows beside the cap`);
  // No edge of a hand starts beside the layer below it, a slicer calls that loose extrusions
  for (const id of ['hour', 'minute', 'line']) { const q = model.parts.find(q => q.id === id).print(part(id)), { min, max } = q.boundingBox(); for (let z = min[2] + 0.1; z < max[2] - 0.2; z += 0.2) { const over = q.slice(z + 0.2).subtract(q.slice(z).offset(0.4, 'Round', 2, 16)).area(); ok(over < 0.5, `${name}: ${id} has ${over.toFixed(1)} mm2 in mid-air at ${(z - min[2]).toFixed(1)} mm`); } }
  // Air between everything that turns, for every spare hand
  const any = k => model.parts.filter(q => new RegExp(`^${k}\\d?$`).test(q.id)).map(q => q.solid), air = Math.min(...any('minute').map(m => m.minGap(part('second'), 3))), low = part('hour').boundingBox().min[2];
  const between = Math.min(...any('hour').flatMap(h => any('minute').map(m => h.minGap(m, 3)))); ok(low > 0.79 && air > 0.5 && between > 0.5, `${name}: ${low.toFixed(2)} mm over the page, ${between.toFixed(2)} mm between the hands, ${air.toFixed(2)} mm under the cap`);
  const s = middle([part('second').add(part('line'))]), off = s.grams * 1.24 * Math.hypot(s.x, s.y) / 10; ok(off < 0.02 && s.grams * 1.24 < 1.31, `${name}: second ${(s.grams * 1.24).toFixed(2)} g, ${off.toFixed(3)} g·cm`);
  const grams = ['page', 'arcs'].reduce((t, id) => t + part(id).volume() / 1000 * 1.24, 0); ok(grams < 195, `${name}: body ${grams.toFixed(0)} g`);
  console.log(`  true lean ${lean.toFixed(2)} degrees, screw ${(d.hang.x + 17 * S).toFixed(1)} mm right of the middle, open at 12:00 ${noon.map(v => v.toFixed(2)).join('/')} %, 11:30 ${eve.map(v => v.toFixed(1)).join('/')} %, 5:00 ${five.map(v => v.toFixed(1)).join('/')} %; seams ${gaps.join('/')} mm; red ${low.toFixed(1)} and ${part('minute').boundingBox().min[2].toFixed(1)} mm over the page; tongues ${strain.toFixed(2)} %; air ${between.toFixed(2)}/${air.toFixed(2)} mm; second ${(s.grams * 1.24).toFixed(2)} g ${off.toFixed(3)} g·cm; body ${grams.toFixed(0)} g`);
}
