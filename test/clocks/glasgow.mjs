import { hangs } from '../hang.mjs';
import { middle } from '../../src/hang.js';
import { spot } from '../../src/glasgow.js';
export const variants = [{}, { light: 'steps', ring: 'hours', slide: 0.3, press: 0 }, { screw: 12, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, slide: 0.1 }, { screw: 7, hourShaft: 4.8, minuteShaft: 2.8, press: 0, sizes: 'one' }, { screw: 7, hourShaft: 6.2, minuteShaft: 4.2, light: 'steps' }, { screw: 12, slide: 0.3, ring: 'hours' }];
export const most = 12, beds = 4;                                       // frame, panel, foot piece, back, hour and minute hand, cap and thin hand, four spares. The black body needs two beds

export function extra(model, p, tools) {
  const { ok, name, slides, cyl, box, circle, union } = tools, d = model.dims, part = id => model.parts.find(q => q.id === id).solid, hit = (a, b) => a.intersect(b).volume(), rest = model.motion.at(0), s = p.slide;
  const e = model.inst.find(q => q.part === 'back').at(rest).elements, out = [e[8], e[9], e[10]], into = out.map(v => -v), [back, frame, panel, base] = ['back', 'frame', 'panel', 'base'].map(part), red = part('hour');
  hangs(model, tools, { deep: d.DEEP, hook: d.hang, parts: ['frame', 'panel', 'base', 'back'] });

  // The way in of every part, in the order of the steps. Only the four ridges of the frame and the two bumps on the legs give way
  slides(name, model, 'hour', out, ['back']); slides(name, model, 'panel', out, ['back', 'hour']);
  slides(name, model, 'frame', out, ['panel', 'hour']); slides(name, model, 'frame', out, ['back'], { snap: 30, ks: [0.5, 1, 2, 4, 8, 10.5] }); slides(name, model, 'frame', out, ['back'], { ks: [12.5, 16, 30, 90] });
  slides(name, model, 'base', [0, 0, -1], ['frame', 'panel', 'hour']); slides(name, model, 'base', [0, 0, -1], ['back'], { snap: 14, ks: [0.5, 1, 2, 4, 6, 10, 14, 17] }); slides(name, model, 'base', [0, 0, -1], ['back'], { ks: [20, 25, 30, 60] });
  slides(name, model, 'frame', out, ['panel', 'hour', 'base']); slides(name, model, 'panel', out, ['back', 'hour', 'base']);        // the last step: the frame comes off while the foot piece stays
  slides(name, model, 'minute', out, ['hour', 'panel', 'frame', 'back']); slides(name, model, 'second', out, ['minute', 'hour', 'panel']); slides(name, model, 'secondplate', out, ['second', 'minute', 'panel', 'frame']);
  // Clicks: they hold, a tongue bent by the height of its ridge passes, and the plastic is bent by less than 0.6 %
  ok(hit(back.translate(0, 0, -0.5), frame) > 2, `${name}: nothing holds the back in the frame`); ok(hit(base.translate(0, -1, 0), back) > 2, `${name}: nothing holds the foot piece`);
  const grip = back.intersect(box(70.7, 80, d.FREE + 0.1, d.TIP + 1, -20, 1)), bend = 0.5, leg = back.intersect(box(70.7, 80, -96, -74.1, -20, 1)), bow = leg.boundingBox().max[0] - d.SIDE + 0.02;
  for (const k of [0, 0.5, 1, 2, 4, 8, 11, 14]) ok(hit(grip.translate(-bend - 0.02, 0, -k), frame) < 0.02, `${name}: a tongue does not pass its ridge ${k} mm before the end`);
  for (const k of [1, 2, 4, 8, 12, 16, 20, 24]) ok(hit(leg.translate(-bow, k, 0), base) < 0.02, `${name}: a leg does not pass its post ${k} mm before the end`);
  const strain = (t, l, b) => 150 * t * b / l ** 2, s1 = strain(2, d.TIP - d.FREE, bend), s2 = strain(1.6, 20, bow); ok(s1 < 0.6 && s2 < 0.6 && bow > 0.3, `${name}: tongues bend by ${s1.toFixed(2)} and ${s2.toFixed(2)} %, legs ${bow.toFixed(2)} mm`);
  // Nothing rattles: back, panel and foot piece cannot move sideways or along by more than about half a millimetre, and the foot piece cannot swing away from the wall or towards it
  for (const [a, b, moves] of [[panel, frame, [[0.7, 0, 0], [-0.7, 0, 0], [0, 0.7, 0], [0, -0.7, 0], [0, 0, 0.1]]], [back, frame, [[0.7, 0, 0], [-0.7, 0, 0], [0, 0.7, 0], [0, -0.7, 0], [0, 0, 0.1]]], [panel, back, [[0, 0, -0.15]]], [base, back, [[0.7, 0, 0], [-0.7, 0, 0], [0, 0, 0.5], [0, 0, -0.5]]], [base, frame, [[0, 0.5, 0]]]])
    for (const m of moves) ok(hit(a.translate(...m), b) > 0.05, `${name}: play of more than ${Math.hypot(...m).toFixed(1)} mm towards ${m}`);

  // The red sector: 0.8 mm of air behind and in front, and it stays clear of the posts
  const flat = red.intersect(cyl(50, 80).subtract(cyl(50, 20))), fb = flat.boundingBox(), below = fb.min[2], above = panel.slice(d.P - 0.9).isEmpty() ? 0 : panel.intersect(cyl(50, 60).subtract(cyl(50, 40))).boundingBox().min[2] - fb.max[2], reach = Math.max(...flat.project().toPolygons().flatMap(l => [...l]).map(q => Math.hypot(...q)));
  ok(below > 0.79 && above > 0.79 && reach < d.SIDE - 0.8, `${name}: the hidden hand has ${below.toFixed(2)} mm of air behind, ${above.toFixed(2)} in front, ${(d.SIDE - reach).toFixed(2)} beside it`);
  // The moment, measured in the real parts: the openings of each stone, and how much of them the red sector fills, at every full hour
  const face = panel.slice(2.6), stones = Array.from({ length: 12 }, (_, i) => { const [x, y] = spot(i + 1), b = box(x - 7, x + 7, y - 13, y + 13, -1, 1).slice(0); return b.subtract(face); }), plan = flat.project(), share = t => stones.map(c => c.intersect(plan.rotate(-model.motion.at(t).h)).area() / c.area());
  let least = 1, spill = 0; for (let h = 1; h <= 12; h++) { const q = share(h % 12 * 3600); q.forEach((v, i) => { if (i === h - 1) least = Math.min(least, v); else spill = Math.max(spill, v); }); }
  ok(least > 0.9999 && spill < 0.0001, `${name}: on the hour the stone is ${(100 * least).toFixed(2)} % red, another one up to ${(100 * spill).toFixed(2)} %`);
  const before = share(8 * 3600), half = share(8.5 * 3600), pips = stones.map(c => c.decompose().length - 1); ok(before[7] > 0.9999 && before[8] < 0.0001 && half[7] < 0.8 && half[8] > 0.2, `${name}: the run from 8 to 9 shows nothing`);
  ok(pips.every((n, i) => n === i + 1), `${name}: the stones have ${pips} dots`);
  // How exactly the hand has to be set: minutes before and after the hour in which the picture stays perfect
  const good = t => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].every(h => { const q = share((h * 3600 + t + 43200) % 43200); return q.every((v, i) => i === h - 1 ? v > 0.995 : v < 0.005); }); let slack = 0; while (slack < 300 && good(slack + 15) && good(-slack - 15)) slack += 15; ok(slack >= 45, `${name}: the hour must be set to ${slack} seconds`);
  // The ring: on the hour the square of the hour is red, with one small neighbour on each side
  const ring = circle(36).subtract(circle(32)).subtract(face).decompose(), lit = ring.filter(c => c.intersect(plan.rotate(-270)).area() > 0.98 * c.area()).length, touched = ring.filter(c => c.intersect(plan.rotate(-270)).area() > 0.01 * c.area()).length; ok(ring.length === (p.ring === 'all' ? 60 : 12) && lit === touched && lit === (p.ring === 'all' ? 3 : 1), `${name}: ${ring.length} squares in the ring, ${lit} or ${touched} of them red`);

  // Webs between the openings that print cleanly, and the plate under the lines and moats stays thick enough
  const web = a => face.intersect(circle(74)).offset(-a / 2, 'Round', 2, 24).decompose().filter(c => c.area() > 1).length; ok(web(0.75) === 1, `${name}: a web between two dots is thinner than 0.75 mm`);
  const solid = circle(31).subtract(circle(10)).add(box(-65, 65, -69, -66, 0, 1).slice(0.5)); for (const z of [2.5, 2.8]) ok(solid.subtract(panel.slice(z)).area() < 0.5, `${name}: the panel has holes at ${z}`);
  const inside = circle(74), low = panel.slice(d.BACKSIDE + 0.05).intersect(inside), thinnest = panel.slice(d.BACKSIDE + 0.55).intersect(inside), lost = low.subtract(thinnest).offset(-0.1, 'Miter', 2).area(); ok(lost < 0.5, `${name}: a groove leaves less than 0.55 mm of the panel, ${lost.toFixed(1)} mm2`);
  // From the front nobody can look through the joint between the two halves, and the ivory shows only where it should
  const front = frame.project().add(base.project()), strip = box(-74.4, 74.4, -76, -74, 0, 1).slice(0.5); ok(strip.subtract(front).area() < 0.05, `${name}: the joint is open`);
  const black = front.add(panel.project()), ivory = back.project().subtract(black).subtract(circle(10)).decompose().map(c => c.area()).filter(a => a > 90); ok(ivory.length === (p.light === 'steps' ? 12 : 6) && ivory.every(a => a < 97), `${name}: ${ivory.length} light squares: ${ivory.map(a => a.toFixed(0))}`);
  // Caps: every minute cone keeps clear of the cap. The thin hand is in balance and as light as it has to be
  const air = Math.min(...model.parts.filter(q => /^minute\d?$/.test(q.id)).map(q => part('second').minGap(q.solid, 2))), over = part('minute').boundingBox().min[2] - d.P, air2 = Math.min(...model.parts.filter(q => /^hour\d?$/.test(q.id)).map(q => panel.minGap(q.solid, 2)));
  ok(air > 0.5 && over > 1 && air2 > 0.59, `${name}: air around the minute cone ${air.toFixed(2)}, over the panel ${over.toFixed(2)}, around the hour cone ${air2.toFixed(2)}`);
  if (p.sizes === 'three') for (const id of ['hour', 'minute']) { const low = part(id).boundingBox().min[2] + 0.4, [h0, h1, h2] = ['', 1, 2].map(k => part(id + k).slice(low).toPolygons().length); ok(h1 === h0 + 1 && h2 === h0 + 2, `${name}: the spare ${id} hands show ${h1 - h0} and ${h2 - h0} dots`); }
  const g = middle([part('second').add(part('secondplate'))]), off = g.grams * 1.24 * Math.hypot(g.x, g.y) / 10; ok(off < 0.02 && g.grams * 1.24 < 1.36, `${name}: second hand ${(g.grams * 1.24).toFixed(2)} g, ${off.toFixed(3)} g·cm`);
  console.log(`  on every full hour ${(100 * least).toFixed(1)} % of the stone is red and ${(100 * spill).toFixed(1)} % of any other, perfect for ${slack} seconds before and after; at 8:30 stones 8 and 9 are ${(100 * half[7]).toFixed(0)} and ${(100 * half[8]).toFixed(0)} % red; tongues ${s1.toFixed(2)} and ${s2.toFixed(2)} %; cap ${air.toFixed(2)} mm from the minute cones; body ${(['frame', 'panel', 'base', 'back'].reduce((t, id) => t + part(id).volume(), 0) * 0.00124).toFixed(0)} g`);
}
