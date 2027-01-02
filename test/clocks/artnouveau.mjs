export const variants = [{}, { wings: 'bold', screw: 10.5 }, { size: 181, screw: 12, slide: 0.3, press: 0 }, { size: 181, wings: 'bold', screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2 }, { size: 193, screw: 12, hourShaft: 6.2, minuteShaft: 4.2, slide: 0.1, press: 0 }, { size: 197, screw: 7, hourShaft: 4.8, minuteShaft: 2.8, sizes: 'one', slide: 0.3, press: 0.2 },
  { size: 185, wings: 'bold', slide: 0.1 }, { size: 205, screw: 8 }, { size: 189, press: 0.2 }, { size: 201, wings: 'bold', slide: 0.3, press: 0 }, { screw: 7, hourShaft: 4.8, minuteShaft: 2.8 }];                  // every step of the size once, and the shortest grip of the hour hands
export const allow = { 'front+marks': 3, 'hour+hourlily': 0.6, 'minute+minutefly': 1 };                     // thin ribs that are squeezed on purpose
export const most = 12, beds = 4;                                                                          // green needs two beds: the frame fills one alone

const centre = solid => { const g = solid.getMesh(), n = g.numProp, q = g.vertProperties, t = g.triVerts, c = [0, 0, 0]; let v = 0;            // true center of mass from the triangles
  for (let i = 0; i < t.length; i += 3) { const [a, b, d] = [0, 1, 2].map(k => [0, 1, 2].map(j => q[t[i + k] * n + j])), w = (a[0] * (b[1] * d[2] - b[2] * d[1]) + a[1] * (b[2] * d[0] - b[0] * d[2]) + a[2] * (b[0] * d[1] - b[1] * d[0])) / 6; v += w; for (let j = 0; j < 3; j++) c[j] += w * (a[j] + b[j] + d[j]) / 4; }
  return [v, c.map(x => x / v)]; };

export function extra(model, p, { ok, place, slides, cyl, circle, box, union, name }) {
  const K = p.size / 209, rest = model.motion.at(0), solid = id => model.parts.find(q => q.id === id).solid, hit = (a, b) => a.intersect(b).volume(), log = [];       // solid(): in the dial's own coordinates, hands at 12
  const mv = model.bought.find(b => b.kind === 'movement').at(rest).elements, out = [mv[8], mv[9], mv[10]], back = out.map(v => -v), turn = (q, a) => q.rotate(0, 0, a);
  // The trick: eleven landings in twelve hours, all with both hands on one line. The wings then cover the flower, and nothing touches
  const fly = solid('minutefly').add(solid('minute')), lily = solid('hourlily'), stem = solid('hour');
  let worst = 0; for (let k = 0; k < 11; k++) { const s = model.motion.at(k * 43200 / 11); worst = Math.max(worst, Math.abs((s.h - s.m + 540) % 360 - 180)); }
  ok(worst < 0.01, `${name}: a landing is ${worst.toFixed(2)} degrees off`); const s0 = model.motion.at(7854.5); ok(Math.abs(s0.h - s0.m) < 0.01, `${name}: at 2:10:55 the hands are ${(s0.h - s0.m).toFixed(3)} degrees apart`);
  const shade = lily.project(), cover = dt => { const s = model.motion.at(7854.5 + dt); return turn(fly, s.h - s.m).project().intersect(shade).area() / shade.area(); };
  const over = [-900, -600, 0, 600, 900].map(cover); ok(over[2] > 0.3 && over[0] < 0.01 && over[4] < 0.01, `${name}: the dragonfly covers ${over.map(v => (v * 100).toFixed(0)).join(' ')} % of the lily`); log.push(`lily covered ${over.map(v => (v * 100).toFixed(0)).join(' / ')} % at -15, -10, 0, +10, +15 min`);
  // Air between the layers, for a whole turn: lower the upper one until it touches
  const air = (top, low, turns = [0]) => Math.min(...turns.map(a => { const q = turn(top, a); let u = 0, v = 8; while (v - u > 0.06) { const g = (u + v) / 2; hit(q.translate(0, 0, -g), low) > 0.001 ? v = g : u = g; } return u; })), steps = Array.from({ length: 12 }, (_, i) => i * 30 + 7), front = solid('front').add(solid('marks'));
  const gaps = [air(solid('minutefly'), lily), air(solid('minutefly'), stem, steps), air(stem.add(lily), front, steps), air(solid('minutefly'), front, steps)]; log.push(`air: dragonfly over lily ${gaps[0].toFixed(1)}, over stem ${gaps[1].toFixed(1)}, lily over pond ${gaps[2].toFixed(1)}, wings over drops ${gaps[3].toFixed(1)} mm`);
  ok(Math.min(...gaps) > 0.75, `${name}: too little air, ${gaps.map(g => g.toFixed(1))}`);
  // Everything goes on in a straight line
  slides(name, model, 'marks', back, ['front'], { snap: 3 }); slides(name, model, 'back', back, ['front', 'marks']); slides(name, model, 'lid', back, ['front', 'marks', 'back'], { ks: [10, 12, 16, 32, 64, 120] }); slides(name, model, 'hourlily', out, ['hour', 'front'], { snap: 0.6 }); slides(name, model, 'minutefly', out, ['minute', 'hour', 'hourlily', 'front', 'marks'], { snap: 1 });
  // Ring and legs lock each other: a small turn or shift must be stopped
  for (const a of [-1, 1]) { ok(hit(turn(solid('back'), a), solid('marks')) > 0.5, `${name}: the back can turn`); ok(hit(turn(solid('marks'), a), solid('front')) > 5, `${name}: the ring can turn`); } ok(hit(solid('marks').translate(0, 0, 0.3), solid('front')) > 100 && hit(solid('marks').translate(0, 0, -0.3), solid('back')) > 10, `${name}: the ring can fall out`);
  // Ribs: every one of the twelve drops holds the ring, the lower half too, where no arm of the back part reaches. Flower and dragonfly sit tight as well
  const tight = solid('marks').intersect(solid('front')), held = Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, x = Math.sin(a) * 78 * K, y = Math.cos(a) * 78 * K; return tight.intersect(box(x - 6, x + 6, y - 6, y + 6, -9, 9)).volume(); });
  ok(Math.min(...held) > 0.05 && Math.max(...held) < 0.3, `${name}: the drops do not hold the ring, ${held.map(v => v.toFixed(2))}`); const squeeze = [hit(lily, stem), hit(solid('minutefly'), solid('minute'))]; ok(Math.min(...squeeze) > 0.1, `${name}: flower or dragonfly is loose, ${squeeze.map(v => v.toFixed(2))}`);
  log.push(`squeezed plastic: drops ${held[0].toFixed(2)} each, flower ${squeeze[0].toFixed(2)}, dragonfly ${squeeze[1].toFixed(2)} mm3`);
  // The flower and the dragonfly cannot slide sideways off their posts
  for (const [a, b] of [['hourlily', 'hour'], ['minutefly', 'minute']]) for (const d of [[0.5, 0], [0, 0.5], [-0.5, 0]]) ok(hit(solid(a).translate(...d, 0), solid(b)) > 1, `${name}: ${a} is loose`);
  // Lid: clicks, in any position of the wheel, and the tongues bend little
  const lid = solid('lid'), body = solid('back'), click = Math.max(...[0.8, 1.2, 1.6].map(k => hit(lid.translate(0, 0, -k), body))), jam = hit(lid, body); ok(click > 0.3 && jam < 0.01, `${name}: lid click ${click.toFixed(2)}, jam ${jam.toFixed(2)}`); log.push(`lid click ${click.toFixed(2)} mm3`);
  const w = model.wall, motor = union([box(-28, 28, -28, 28, -w - 16, -w), cyl(1, 7.5).translate(0, 0, -w), cyl(0.8, 8.2).translate(19.9, 3.4, -w - 16.8)]);
  for (const a of [0, 30, 45, 90, 180, 200]) ok(hit(turn(lid, a), motor) < 0.01, `${name}: the lid hits the movement when it is turned by ${a}`);
  for (const k of [0, 0.5, 1, 3, 8, 16, 30]) ok(hit(motor.translate(0, 0, -k), body) < 0.02, `${name}: the movement is stuck ${k} mm before the end`); for (const a of [-4, 4]) ok(hit(turn(motor, a), body) > 0.05, `${name}: the movement can turn`);
  ok(hit(cyl(40, 7.8).translate(19.9, 3.4, -w - 16 - 41), lid.add(body)) < 0.01, `${name}: a finger does not reach the wheel`);
  // No thin places: what is left of the front after a cut of 1.2 mm from both sides, in the plane of the pond and in the free curls
  const thin = (cs, d) => cs.subtract(cs.offset(-d / 2, 'Round', 2, 16).offset(d / 2 + 0.06, 'Round', 2, 16)).decompose().filter(c => c.area() > 0.5).length;
  ok(thin(solid('front').slice(-1), 1.2) === 0, `${name}: thin place in the front`); ok(solid('front').slice(-1).offset(-1.95, 'Round', 2, 16).decompose().length === 1, `${name}: a stalk of the frame is thinner than 3.9 mm somewhere`); ok(thin(solid('minutefly').slice(model.parts.find(q => q.id === 'minutefly').solid.boundingBox().min[2] + 0.5), 1.15) === 0, `${name}: a wing line is thinner than 1.2 mm`);
  ok(solid('front').slice(1.9).subtract(circle(87.5 * K)).offset(-1.5, 'Round', 2, 16).decompose().length >= 2, `${name}: the frame is too flat`);                                     // still wide 4 mm above the bed
  // Tipping with the true center of mass
  let mass = 61; const c0 = [12, 13, 14].map((k, i) => mv[k] - mv[8 + i] * 8), m = c0.map(v => 61 * v); for (const i of model.inst) { const [v, c] = centre(place(model, i, rest).solid), g = v / 1000 * 1.1; mass += g; c.forEach((k, j) => { m[j] += g * k; }); }
  const [cx, cy, cz] = m.map(v => v / mass), [x0, x1, y0, y1] = model.foot, tilt = [cy - y0, y1 - cy, Math.min(x1 - cx, cx - x0)].map(v => Math.atan2(v, cz) * 180 / Math.PI);
  log.push(`tips over at ${tilt.map(v => v.toFixed(0)).join(' / ')} degrees (front, back, side), ${mass.toFixed(0)} g, center ${cz.toFixed(0)} mm high`); ok(Math.min(...tilt) > 15, `${name}: tips over at ${tilt.map(v => v.toFixed(0))}`);
  console.log('  ' + log.join('\n  '));
}
