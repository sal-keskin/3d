import { hangs } from '../hang.mjs';
import { middle } from '../../src/hang.js';
export const variants = [{}, { motif: 'tulips', slide: 0.1, screw: 8 }, { screw: 12, slide: 0.3, press: 0 }, { screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2 }, { sizes: 'one', screw: 12, hourShaft: 4.8, minuteShaft: 2.8, slide: 0.1 }, { motif: 'tulips', slide: 0.3, hourShaft: 6.2, minuteShaft: 4.2 }];
export const most = 12, beds = 3;                                       // three rings of the dish, disc, big ring, second hand, two cones and four spare cones

export function extra(model, p, tools) {
  const { ok, name, slides, cyl, circle, box } = tools, d = model.dims, part = id => model.parts.find(q => q.id === id).solid, hit = (a, b) => a.intersect(b).volume(), still = ['dish', 'white', 'dots'], say = [];
  hangs(model, tools, { deep: d.DEEP, hook: d.hang, parts: still });

  // Ways in, all straight (in the room the wall lies at +y): both rings from behind, the hands from the front
  slides(name, model, 'white', [0, 1, 0], ['dish']);
  slides(name, model, 'dots', [0, 1, 0], ['dish', 'white'], { ks: [0.1, 0.15, 12, 16, 24, 40, 80] }); slides(name, model, 'dots', [0, 1, 0], ['white']);
  const soft = [0.5, 1, 1.5, 2, 2.5, 3, 4, 6, 9].map(k => hit(part('dots').translate(0, 0, -k), part('dish'))); ok(Math.max(...soft) < 18, `${name}: the click is too strong, ${Math.max(...soft).toFixed(1)} mm3`);
  ok(hit(part('dots').translate(0, 0, -0.9), part('dish')) > 0.5, `${name}: nothing holds the ring with the dots`);
  ok(hit(part('dots').translate(0, 0, 0.2), part('white')) > 1, `${name}: the ring with the dots does not press on the pattern`);
  const [t, l] = d.spring, strain = 12 * 0.45 * t / l ** 2; ok(strain < 0.012, `${name}: the springs bend by ${(strain * 100).toFixed(1)} %`);
  slides(name, model, 'hourplate', [0, -1, 0], ['hour', ...still]); slides(name, model, 'minuteplate', [0, -1, 0], ['minute', 'hour', 'hourplate', ...still]); slides(name, model, 'second', [0, -1, 0], ['minute', 'minuteplate']);
  // Six positions, all of them right
  for (const a of [60, 120, 180, 300]) ok(hit(part('white').rotate(0, 0, a), part('dish')) < 0.05 && hit(part('dots').rotate(0, 0, a), part('white')) < 0.05 && hit(part('dots').rotate(0, 0, a), part('dish')) < 0.05, `${name}: the rings do not fit when turned by ${a} degrees`);

  // The moment: where the heavy, wide sides point
  const ring = part('minuteplate').slice(model.parts.find(q => q.id === 'minuteplate').solid.boundingBox().max[2] - 0.5), disc = part('hourplate').slice(part('hourplate').boundingBox().max[2] - 0.5);
  const points = cs => { const g = middle([cs.extrude(1)]); return [Math.atan2(g.x, g.y) * 180 / Math.PI, Math.hypot(g.x, g.y)]; }, [am, em] = points(ring), [ah, eh] = points(disc), turned = (a, b) => Math.abs((a - b + 540) % 360 - 180);
  ok(Math.abs(am) < 1.5 && Math.abs(ah) < 1.5 && em > 4 && eh > 6, `${name}: the wide sides do not point, ring ${am.toFixed(1)} degrees ${em.toFixed(1)} mm, disc ${ah.toFixed(1)} degrees ${eh.toFixed(1)} mm`);
  const at = s => { const q = model.motion.at(s); return [(q.m + am + 360) % 360, (q.h + ah + 360) % 360]; }, top = at(0); ok(turned(top[0], 0) < 1.5 && turned(top[1], 0) < 1.5, `${name}: at 12:00 the wide sides are not on top`);
  let meets = 0; for (let k = 0; k < 11; k++) { const [m, h] = at(k * 43200 / 11); if (turned(m, h) < 2) meets++; } ok(meets === 11, `${name}: the wide sides meet ${meets} times`);
  const [m0, h0] = at(40800); ok(turned(m0, h0) > 100, `${name}: at 11:20 the two are only ${turned(m0, h0).toFixed(0)} degrees apart`);
  // There is always blue between disc and ring, and the ring is closed all around
  const inner = ring.add(circle(60)), free = circle(69).subtract(ring).decompose().map(c => ({ a: c.area(), b: c.bounds() })).sort((a, b) => b.a - a.a).slice(0, 2), low = Math.min(...free.map(q => q.b.min[1])), high = Math.max(...free.map(q => q.b.max[1]));
  const reach = disc.bounds().max[1]; ok(high - reach > 3, `${name}: only ${(high - reach).toFixed(1)} mm between disc and ring`); ok(69 + low > 5 && 69 - high > 13, `${name}: the ring is ${(69 + low).toFixed(1)} mm on one side and ${(69 - high).toFixed(1)} mm on the other`);
  ok(circle(68.5).subtract(circle(64.2)).subtract(ring).area() < 62, `${name}: the ring is open`);
  say.push(`ring ${(69 - high).toFixed(1)} mm wide on top, ${(69 + low).toFixed(1)} mm below, ${(high - reach).toFixed(1)} mm of blue between disc and ring`);

  // Weight of the big ring with its cone, balance of the second hand
  const mass = ids => { const g = middle(ids.map(part)); return [g.grams * 1.24, Math.hypot(g.x, g.y) * g.grams * 0.124]; }, [gm, om] = mass(['minuteplate', 'minute']), [, os] = mass(['second']);
  ok(gm < 5.7 && om < 3.2, `${name}: the minute ring has ${gm.toFixed(2)} g and ${om.toFixed(2)} g·cm`); ok(os < 0.03, `${name}: the second hand is ${os.toFixed(3)} g·cm off balance`);
  // Thin places: white between the holes for the dots and the edge of the white dots, blue between two slots
  const thin = (id, z, w, what) => { const cs = part(id).slice(z), lost = cs.subtract(cs.offset(-w / 2, 'Round', 2, 24).offset(w / 2 + 0.02, 'Round', 2, 24)).decompose().filter(c => c.area() > 0.25); ok(!lost.length, `${name}: ${what} is thinner than ${w} mm at ${lost.slice(0, 3).map(c => `${c.bounds().min.map(v => v.toFixed(0))} (${c.area().toFixed(2)})`).join(', ')}`); };
  thin('dish', -1, p.slide > 0.2 ? 0.8 : 1.1, 'the blue front'); thin('white', -3, 1.1, 'the white ring'); thin('dots', d.BACK + 0.9, 1.4, 'the ring with the dots'); thin('minuteplate', part('minuteplate').boundingBox().max[2] - 0.5, 1.2, 'the minute ring');
  const spot = part('white').slice(-0.5).decompose().filter(c => { const b = c.bounds(); return Math.abs(b.min[0] + b.max[0]) < 0.1 && b.min[1] > 80 && b.max[0] - b.min[0] > 9; }); ok(spot.length === 1, `${name}: no white dot at 12`);
  if (spot[0]) { const b = spot[0].bounds(), hole = circle(5.5).translate(0, (b.min[1] + b.max[1]) / 2).subtract(spot[0]).decompose().sort((x, y) => y.area() - x.area())[0].bounds(), web = Math.min(hole.min[1] - b.min[1], b.max[1] - hole.max[1]); ok(web > 1.1, `${name}: only ${web.toFixed(2)} mm of white beside a dot`); say.push(`${web.toFixed(2)} mm of white beside each dot`); }
  // All eighteen coral dots come up through the white ones and stand out of them
  const red = part('dots').slice(d.PROUD + 0.6).decompose(), cap = part('white').boundingBox().max[2]; ok(red.length === 18 && red.every(c => c.area() > 18), `${name}: ${red.length} coral dots stand out of the white ones`); ok(part('dots').boundingBox().max[2] < cap, `${name}: the dots are higher than the rim`);
  const under = part('hourplate').minGap(part('dish'), 5), between = part('minuteplate').minGap(part('hourplate'), 5); ok(under > 0.85 && between > 0.8, `${name}: the disc has ${under.toFixed(2)} mm of air behind it and ${between.toFixed(2)} mm in front`); say.push(`${under.toFixed(1)} mm behind the disc, ${between.toFixed(1)} mm in front of it`);
  const loose = ['minute', 'minute1', 'minute2'].filter(id => model.parts.some(q => q.id === id)).map(id => part('second').minGap(part(id), 5)); ok(Math.min(...loose) > 0.45, `${name}: only ${Math.min(...loose).toFixed(2)} mm of air under the second hand`);
  // Air between the ring and everything that stands still, all the way round
  const gap = part('minuteplate').minGap(part('dish').add(part('white')), 5); ok(gap > 1, `${name}: only ${gap.toFixed(2)} mm of air behind the ring`); say.push(`${gap.toFixed(1)} mm of air behind the ring`);
  const b = part('white').boundingBox(); ok(Math.abs(b.max[1] - b.min[1] - 208) < 0.2, `${name}: not 208 mm across`);
  console.log(`  ${say.join(', ')}, springs bend ${(strain * 100).toFixed(2)} %, ${mass(model.inst.map(i => i.part))[0].toFixed(0)} g if solid`);
}
