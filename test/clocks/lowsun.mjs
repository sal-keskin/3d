export const variants = [
  {}, { room: 40 }, { room: 46, wide: 201, high: 291, slide: 0.3 }, { room: 40, wide: 197, high: 287, screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2 },
  { room: 42, screw: 12, press: 0, sizes: 'one', hourShaft: 4.8, minuteShaft: 2.8 }, { room: 46, screw: 12, hourShaft: 5, minuteShaft: 3, slide: 0.1 }, { room: 46, screw: 7, press: 0.2 }, { room: 40, screw: 10, high: 291 },
];
export const most = 15, beds = 4;                                                                                    // 11 in the clock, 4 spare hands and stars; the light sky fills a bed of its own

export function extra(model, p, { ok, place, near, slides, box, cyl, name }) {
  const d = model.stack, part = id => model.parts.find(q => q.id === id), size = id => part(id).solid.boundingBox(), out = [0, -1, 0], rest = model.motion.at(0), at = (id, s = rest) => place(model, model.inst.find(i => i.part === id), s);
  // The stack from the back board to the pane, as numbers. wheel and hub are the two bought ends
  const wheel = -model.wall - 16 - d.board, hub = d.pane - size('second').max[2];
  console.log(`  board ${d.board.toFixed(1)}, ${wheel.toFixed(1)} mm behind the movement, sky 0, air at the sea ${d.air.toFixed(1)}, sun to ${size('hourplate').max[2].toFixed(1)}, sea ${d.sea}, moon ${size('minuteplate').min[2].toFixed(1)} to ${size('minuteplate').max[2].toFixed(1)}, hub ${size('second').max[2].toFixed(1)}, pane ${d.pane.toFixed(1)}: ${hub.toFixed(1)} mm of air, needs ${d.need.toFixed(1)} of ${p.room}`);
  ok(d.need <= p.room + 1e-6, `${name}: needs ${d.need} mm, the frame has ${p.room}`); ok(wheel > 1.49 && hub > 1.99, `${name}: movement ${wheel.toFixed(2)} mm from the board, hub ${hub.toFixed(2)} mm from the pane`);
  ok(Math.abs(d.pane - d.board - p.room) < 1e-6 && Math.abs(size('sky').min[2] - d.board - 1) < 0.01, `${name}: the feet do not end 1 mm before the board`);
  for (const id of ['hill', 'mist']) ok(Math.abs(size(id).max[2] - d.pane) < 0.01, `${name}: ${id} does not reach the pane`);
  ok(Math.abs(size('second').max[2] - d.hub) < 0.01, `${name}: the hub ends at ${size('second').max[2]}, the stack counts with ${d.hub}`);
  const low = id => size(id).min[2], high = id => size(id).max[2];                                                   // sea and hill have pins, so their own planes count: d.sea, and 2 mm behind the pane
  for (const [what, g, air] of [['sky and sun', low('hourplate'), 0.75], ['sun and sea', d.sea[0] - high('hourplate'), 0.99], ['sea and minute arm', low('minute') - d.sea[1], 0.99], ['sea and moon', low('minuteplate') - d.sea[1], 0.99], ['moon and second arm', low('second') - high('minuteplate'), 0.75], ['star and pines', d.pane - 2 - high('secondstar'), 2]]) ok(g > air, `${name}: only ${g.toFixed(2)} mm of air between ${what}`);
  // Everything fits the opening of the inner frame with half a millimetre on every side
  const all = model.inst.filter(i => !/hour|minute|second/.test(i.part)).map(i => size(i.part)), lim = (k, f, g) => f(...all.map(b => b[g][k]));
  ok(lim(0, Math.max, 'max') - lim(0, Math.min, 'min') <= p.wide - 0.99 && lim(1, Math.max, 'max') - lim(1, Math.min, 'min') <= p.high - 0.99, `${name}: wider than the opening`);
  // Twelve hours in small steps: hands against sea, sky, hill and mist, with 0.4 mm more height up and down than drawn
  const still = ['sky', 'sea', 'hill', 'mist'].map(id => [id, at(id)]), steps = name.endsWith('{}') ? 180 : 60;
  for (const [hands, turns] of [[['hour', 'hourplate'], 12 * 3600], [['minute', 'minuteplate'], 3600], [['second', 'secondstar'], 60]]) for (let k = 0; k < steps; k++) {
    const s = model.motion.at(k / steps * turns + 0.01); for (const id of hands) for (const lift of [-0.4, 0.4]) { const q = at(id, s).solid.translate(0, -lift, 0), b = { box: q.boundingBox() }; for (const [n, r] of still) if (near(b, r)) { const v = q.intersect(r.solid).volume(); ok(v < 0.02, `${name}: ${id} touches ${n} at ${model.motion.label(k / steps * turns)} (${v.toFixed(2)} mm3)`); } }
  }
  // Every part comes to its place in a straight line, in the order of the steps
  slides(name, model, 'hour', out, ['sky']); slides(name, model, 'sea', out, ['sky', 'hour', 'hourplate']); slides(name, model, 'minute', out, ['sky', 'sea', 'hour', 'hourplate']); slides(name, model, 'second', out, ['sky', 'sea', 'hour', 'hourplate', 'minute', 'minuteplate']);
  slides(name, model, 'secondstar', out, ['second']); slides(name, model, 'mist', out, ['sky', 'second', 'secondstar', 'minute', 'minuteplate', 'hour', 'hourplate']); slides(name, model, 'hill', out, ['sky', 'sea', 'second', 'secondstar', 'minute', 'minuteplate', 'hour', 'hourplate']);
  for (const [disc, arm] of [['hourplate', 'hour'], ['minuteplate', 'minute']]) {                                    // up the arm it is free, down the arm it wedges, and it cannot fall off to the front or the back
    slides(name, model, disc, [0, 0, 1], [arm], { ks: [0.5, 1, 2, 4, 8, 16, 32, 64] }); const hit = (x, y, z) => at(disc).solid.translate(x, y, z).intersect(at(arm).solid).volume();
    ok(hit(0, 0, -4) > 0.5, `${name}: ${disc} does not get tight on its arm`); ok(hit(0, -0.7, 0) > 1 && hit(0, 0.7, 0) > 1, `${name}: ${disc} falls off its arm`);
  }
  // Pins: every pin sits in its hole, tight ones at the press gap
  for (const [a, b] of [['sea', 'sky'], ['mist', 'sky'], ['hill', 'sea']]) { const v = at(a).solid.translate(0.6, 0, 0.6).intersect(at(b).solid).volume(); ok(v > 4, `${name}: ${a} is not held by ${b}`); }
  // The way to the battery: nothing printed behind the movement
  for (const id of ['sky', 'sea', 'hill', 'mist']) ok(box(-30, 30, -30, 30, d.board, -model.wall - 0.01).intersect(part(id).solid).volume() < 0.01, `${name}: ${id} stands in the way of the battery`);
  // No gap: looked at straight on and from 34 degrees above and below and 25 degrees left and right, only the hour marks may show the paper behind
  const W = (p.wide - 1) / 2, deep = d.pane;
  for (const [ax, ay] of [[0, 0], [0, 34], [0, -34], [25, 0], [-25, 0], [18, 18]]) {
    const [kx, ky] = [ax, ay].map(a => Math.tan(a * Math.PI / 180)), flat = [...['sky', 'sea', 'hill', 'mist', 'hour', 'minute', 'second'].map(id => part(id).solid), cyl(12, 4).translate(0, 0, -4)].map(q => q.transform([1, 0, 0, 0, 0, 1, 0, 0, -kx, -ky, 1, 0, deep * kx, deep * ky, 0, 1]).project()).reduce((a, b) => a.add(b));
    // a ray that has moved sideways by more than the opening ends on the white inner frame
    const lo = [0, 1].map(i => [-W, d.bottom][i] + 0.6 + Math.max(0, [kx, ky][i] * deep)), hi = [0, 1].map(i => [W, d.top][i] - 0.6 + Math.min(0, [kx, ky][i] * deep)), hole = box(lo[0], hi[0], lo[1], hi[1], 0, 1).project().subtract(flat), big = hole.decompose().map(c => c.area());
    ok(Math.max(0, ...big) < 17 && big.length <= 12, `${name}: gap of ${Math.max(0, ...big).toFixed(1)} mm2 (${big.length}) seen from ${ax}, ${ay} degrees`);
  }
  // Balance of the hands with their discs on, in g·cm. The shared check does not see the discs of a clock that hangs
  const moment = s => { const b = s.boundingBox(), h = 0.2; let mx = 0, my = 0; for (let z = b.min[2] + h / 2; z < b.max[2]; z += h) for (const l of s.slice(z).toPolygons()) for (let i = 0; i < l.length; i++) { const [x0, y0] = l[i], [x1, y1] = l[(i + 1) % l.length], c = x0 * y1 - x1 * y0; mx += (x0 + x1) * c / 6 * h; my += (y0 + y1) * c / 6 * h; } return Math.hypot(mx, my) * 1.24e-4; };
  for (const [a, b, g, tilt] of [['hour', 'hourplate', 7, 9], ['minute', 'minuteplate', 6, 6], ['second', 'secondstar', 1.6, 0.05]]) { const s = part(a).solid.add(part(b).solid), m = moment(s), w = s.volume() * 1.24e-3; console.log(`  ${a} with ${b}: ${w.toFixed(2)} g, ${m.toFixed(2)} g·cm`); ok(w < g && m < tilt, `${name}: ${a} hand ${w.toFixed(2)} g, ${m.toFixed(2)} g·cm off balance`); }
  // Water: no strip of plastic thinner than 1.2 mm between two waves
  const cutAt = part('sea').solid.slice((d.sea[0] + d.sea[1]) / 2), thin = cutAt.subtract(cutAt.offset(-0.59, 'Round', 2, 16).offset(0.62, 'Round', 2, 16)).decompose().filter(c => c.area() > 1.2);
  ok(!thin.length, `${name}: ${thin.length} thin places in the sea, ${thin.slice(0, 4).map(c => { const b = c.bounds(); return `${b.min.map(v => v.toFixed(0))}`; }).join(' | ')}`);
}
