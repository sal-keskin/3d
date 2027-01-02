import { hangs } from '../hang.mjs';
import { middle } from '../../src/hang.js';
export const variants = [{}, { size: 185, grid: 'diamonds', slide: 0.3, press: 0 }, { screw: 12, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, slide: 0.1 }, { screw: 7, size: 191, hourShaft: 4.8, minuteShaft: 2.8, press: 0, sizes: 'one' }, { size: 197, grid: 'diamonds', screw: 7, hourShaft: 6.2, minuteShaft: 4.2 }, { size: 203, screw: 12, slide: 0.3 }, { grid: 'diamonds', slide: 0.1, press: 0.2 }, { size: 185, screw: 12, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2 }];
export const most = 12, beds = 3, allow = { 'minute+minuteplate': 0.3, 'second+secondplate': 0.3 };                                       // three body parts, the hour hand, two hubs, two frames, four spares

export function extra(model, p, tools) {
  const { ok, name, slides, cyl, box, circle } = tools, d = model.dims, part = id => model.parts.find(q => q.id === id).solid, hit = (a, b) => a.intersect(b).volume(), rest = model.motion.at(0);
  const e = model.inst.find(q => q.part === 'back').at(rest).elements, out = [e[8], e[9], e[10]], back = part('back'), front = part('front'), hours = part('hours'), square = r => circle(r * 2).intersect(box(-r, r, -r, r, -1, 1).slice(0));
  hangs(model, tools, { deep: d.DEEP, hook: d.hang, parts: ['front', 'back', 'hours'] });

  // Every part goes on in a straight line. Only the eight bumps of the front and the small bumps of the two hubs give way
  slides(name, model, 'hours', out, ['back']); slides(name, model, 'front', out, ['hours']); slides(name, model, 'front', out, ['back'], { snap: 60, ks: [0.5, 1, 2, 4, 6, 8, 10, 12, 14] }); slides(name, model, 'front', out, ['back'], { ks: [16, 20, 40, 90] });
  slides(name, model, 'minuteplate', out, ['minute'], { snap: 2.5, ks: [0.2, 0.5, 1] }); slides(name, model, 'minuteplate', out, ['minute', 'hour', 'back', 'front', 'hours'], { ks: [2, 4, 8, 16, 40] });
  slides(name, model, 'secondplate', out, ['second'], { snap: 3, ks: [0.2, 0.5, 1] }); slides(name, model, 'secondplate', out, ['second', 'minute', 'minuteplate'], { ks: [2, 4, 8, 16, 40] });
  // Once they are on, the bumps hold the two frames, and the hub of the second hand keeps clear of every minute hub
  for (const [plate, hub] of [['minuteplate', 'minute'], ['secondplate', 'second']]) ok(hit(part(plate).translate(0, 0, 0.35 + p.press), part(hub)) > 0.7, `${name}: nothing holds the ${plate}`);
  const clear = Math.min(...model.parts.filter(q => /^minute\d?$/.test(q.id)).map(q => part('second').minGap(q.solid, 2))); ok(clear > 0.5, `${name}: only ${clear.toFixed(2)} mm of air between the second hub and a minute hub`);
  // A tongue of the front: bent by the height of its bump it passes the slot, at rest it holds, and its bump does not show outside
  const x = 0.6 * d.win, tongue = front.intersect(box(x - 9, x + 9, d.win, d.H, -40, -0.3)), b = tongue.boundingBox(), long = -b.min[2], bend = b.max[1] - d.tongue - p.slide + 0.02;
  for (const k of [0, 1, 3, 6, 9, 11, 13]) ok(hit(tongue.translate(0, -bend, k), back) < 0.02, `${name}: a tongue does not pass its slot ${k} mm before the end`);
  const strain = 150 * 1.2 * bend / d.CATCH ** 2; ok(strain < 0.8 && bend > 0.4, `${name}: the tongues bend by ${bend.toFixed(2)} mm, ${strain.toFixed(1)} %`);
  ok(hit(front.translate(0, 0, 0.5), back) > 3, `${name}: nothing holds the front`); ok(hit(front, back) < 0.05, `${name}: front and back overlap`);
  // The floors of the twelve pockets are printed as bridges: twelve short ones and not one long one along the groove, and with room below the gold for a sagging thread
  let roofs = []; for (let z = -1.5; z > -5; z -= 0.2) roofs.push(...back.slice(z - 0.2).subtract(back.slice(z).offset(0.25, 'Round', 2, 12)).intersect(square(d.H).subtract(square(d.C + 3))).decompose().filter(c => c.area() > 3)); const big = roofs.map(c => c.bounds()).map(b => [b.max[0] - b.min[0], b.max[1] - b.min[1]].sort((x, y) => x - y));
  ok(roofs.length === 12 && big.every(([u, v]) => u < 13 && v < 26), `${name}: ${roofs.length} bridges around the hours, up to ${big.map(b => b.map(v => v.toFixed(0)).join(' x ')).join(', ')} mm`);
  const pocket = square(d.H - 1.1).subtract(back.slice(-1.9)).subtract(square(d.C + 2)), span = [3, 4, 5, 6, 7].find(r => pocket.offset(-r, 'Miter', 4).isEmpty()); ok(span, `${name}: a pocket is wider than 14 mm`); ok(hit(hours.translate(0, 0, -0.25), back) < 0.05, `${name}: no room for a sagging bridge`);
  // The frame with the hours sits between front and back, and it fits into the back in one way only
  ok(hit(hours.translate(0, 0, 0.5), front) > 5 && hit(hours.translate(0, 0, -0.5), back) > 5, `${name}: the hours are loose`);
  for (const a of [90, 180, 270]) ok(hit(hours.rotate(0, 0, a), back) > 20, `${name}: the hours also fit turned by ${a} degrees`);
  for (const t of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) ok(hit(hours.translate(...t, 0), back) > 1, `${name}: the hours can move sideways`);
  // From the front nobody sees the thin line between the hours, its groove or the slots for the tongues
  const cover = front.project(), gold = hours.slice(1), thin = hours.project().subtract(gold.offset(p.slide + 0.02, 'Miter', 2)).subtract(cover).area(), holes = square(d.H - 1.2).subtract(back.slice(-0.7)).subtract(cover).subtract(hours.project()).subtract(circle(12)).offset(-0.2, 'Miter', 2).area();
  ok(thin < 0.05, `${name}: ${thin.toFixed(2)} mm2 of the line between the hours can be seen`); ok(holes < 0.05, `${name}: ${holes.toFixed(2)} mm2 of a slot can be seen`);
  // Webs and holes of the front that print cleanly
  const flat = front.slice(1).intersect(square(d.H)), openings = square(d.H).subtract(flat).decompose().filter(q => q.area() < 400), least = Math.min(...openings.map(q => Math.sqrt(q.area())));
  ok(flat.offset(-0.66, 'Round', 2, 32).decompose().length === 1, `${name}: a web of the front is thinner than 1.3 mm`); ok(least > 2.4, `${name}: a hole is only ${least.toFixed(2)} mm wide`);
  // The frames run in front of the front frame, so a bent one cannot get caught at the window
  const over = part('minuteplate').boundingBox().min[2] - d.FACE, air = d.win - part('minuteplate').boundingBox().max[1]; ok(over > 0.8 && air > 1.5, `${name}: the minute frame has ${over.toFixed(1)} mm of air in front of the window and ${air.toFixed(1)} mm inside it`);
  ok(part('second').boundingBox().min[2] - part('minuteplate').boundingBox().max[2] > 0.4 && part('secondplate').boundingBox().min[2] - part('minuteplate').boundingBox().max[2] > 0.8 && part('hour').slice(part('minuteplate').boundingBox().min[2] - 0.8).subtract(circle(11)).isEmpty(), `${name}: the frames are too close`);

  // The moment. Every frame is measured in the picture: the direction of its farthest points, and which of them is the filled corner
  const look = (id, k, t) => { const s = model.motion.at(t)[k], plan = part(id).project().rotate(-s), pts = plan.toPolygons().flatMap(l => [...l]), far = Math.max(...pts.map(q => Math.hypot(...q))), tips = pts.filter(q => Math.hypot(...q) > far - 0.2).map(q => Math.atan2(q[0], q[1]) * 180 / Math.PI);
    const at = a => plan.intersect(circle(2).translate((far - 5.5) * Math.sin(a * Math.PI / 180), (far - 5.5) * Math.cos(a * Math.PI / 180))).area(), full = tips.reduce((m, a) => at(a) > at(m) ? a : m); return { off: ((tips[0] + 405) % 90) - 45, tip: (full + 360.001) % 360 }; };
  const all = t => [['hour', 'h'], ['minuteplate', 'm'], ['secondplate', 's']].map(([id, k]) => look(id, k, t));
  const worst = t => Math.max(...all(t).map(q => Math.abs(q.off))), said = [];
  for (const [t, tip] of [[3 * 3600, 90], [0, 0], [6 * 3600, 180], [9 * 3600, 270]]) { const q = all(t); ok(worst(t) < 0.05, `${name}: the squares are ${worst(t).toFixed(2)} degrees off at ${t / 3600}:00`); ok([tip, 0, 0].every((a, i) => Math.abs(((q[i].tip - a + 540) % 360) - 180) < 0.1), `${name}: wrong corners at ${t / 3600}:00: ${q.map(v => v.tip.toFixed(0))}`); said.push(q.map(v => v.tip.toFixed(0)).join('/')); }
  ok(worst(3 * 3600 - 5) > 20 && worst(2.5 * 3600) > 10, `${name}: the squares are also in line before the moment`);
  // Balance and weight of the second hand
  const s = ['second', 'secondplate'].map(id => part(id)), g = middle([s[0].add(s[1])]), off = g.grams * 1.24 * Math.hypot(g.x, g.y) / 10; ok(off < 0.02 && g.grams * 1.24 < 1.36, `${name}: second hand ${(g.grams * 1.24).toFixed(2)} g, ${off.toFixed(3)} g·cm`);
  const grams = ['front', 'back', 'hours'].reduce((t, id) => t + part(id).volume() / 1000 * 1.24, 0);
  console.log(`  3:00 and the others: corners at ${said.join(', ')}; window ${(2 * d.win).toFixed(1)}, frames ${(2 * d.M).toFixed(1)}, ${(2 * d.K).toFixed(1)}, ${(2 * d.N).toFixed(1)} mm; minute corner ${air.toFixed(1)} mm inside the window, ${over.toFixed(1)} mm in front; ${openings.length} openings, smallest ${least.toFixed(2)} mm; bridges under ${2 * span} mm; tongues ${long.toFixed(1)} mm, ${strain.toFixed(2)} %; ${clear.toFixed(2)} mm of air around the minute hub; body ${grams.toFixed(0)} g`);
}
