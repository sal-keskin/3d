export const variants = [{}, { size: 240, hub: 'points', slide: 0.1 }, { screw: 12, slide: 0.3, press: 0 }, { screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, size: 268 }, { size: 240, screw: 12, hourShaft: 4.8, minuteShaft: 2.8, sizes: 'one', hub: 'points' }];
export const most = 10, beds = 3;                                       // three crosses, three hands, four spare hands, one bed for each color

export function extra(model, p, { ok, name, slides, box, cyl, circle, union }) {
  const part = id => model.parts.find(q => q.id === id).solid, d = model.dims, hub = part('hub'), hit = (a, b) => a.intersect(b).volume();
  // Everything goes on in a straight line from behind (in the room the wall lies at +y). Passing the four bumps costs a little force (0.45 mm for each tongue), nothing else is in the way
  for (const id of ['middle', 'long']) slides(name, model, id, [0, 1, 0], ['hub'], { snap: 17, ks: [0.5, 1, 1.5, 2, 3, 4, 6] });
  for (const id of ['middle', 'long']) slides(name, model, id, [0, 1, 0], ['hub'], { ks: [12, 20, 40, 90] });
  slides(name, model, 'long', [0, 1, 0], ['middle']);
  // The click holds: at rest there is no force, a push of 0.7 mm backwards already runs into the bumps
  ok(hit(part('long').translate(0, 0, -0.7), hub) > 1, `${name}: nothing holds the long cross`);
  // Each cross fits at its own hours only, and only with its own 12 on top: one rib is wider
  for (const id of ['middle', 'long']) for (const a of [2, -2, 30, -30, 45, 90, 180, 270]) ok(hit(part(id).rotate(0, 0, a), hub) > 2, `${name}: ${id} can be turned by ${a} degrees`);
  // The movement drops in from behind, and nothing covers its battery and its wheel
  const movement = union([box(-28, 28, -28, 28, -d.WALL - 16, -d.WALL), cyl(1, 7.5).translate(0, 0, -d.WALL)]);
  for (const k of [0, 1, 3, 8, 16, 30]) ok(hit(movement.translate(0, 0, -k), hub) < 0.02, `${name}: the movement is stuck ${k} mm before the end`);
  ok(hit(movement.rotate(0, 0, 2.5), hub) > 0.05 && hit(movement.rotate(0, 0, -2.5), hub) > 0.05, `${name}: the movement can turn`);
  // Hanging up: the head of the screw goes in below the hook, passes behind the movement's edge and rises into the hook. There it cannot come out
  const screw = (y, z) => cyl(3.2, 2).translate(0, 0, -3).add(cyl(2.6, 4)).translate(0, y, -d.DEEP + 3 + z), all = hub.add(movement);
  for (const z of [-12, -8, -6, -4, -2, 0, 0.8]) ok(hit(screw(d.ENTER, z), all) < 0.02, `${name}: the screw does not go in at ${z}`);
  for (let y = d.ENTER; y <= d.REST + 0.01; y += 0.5) ok(hit(screw(y, 0), all) < 0.02, `${name}: the screw is stuck at ${y.toFixed(1)}`);
  // Nobody sees the screw while hanging the clock up: it may be 2 mm to one side at the start, and the slopes bring it to the middle
  const beside = (x, y) => screw(y, 0).translate(x, 0, 0); for (const x of [-1.9, 1.9]) { ok(hit(beside(x, d.ENTER), all) < 0.02, `${name}: the screw must be hit too precisely`); ok(hit(beside(x, d.REST), hub) > 0.2, `${name}: the clock can hang ${x} mm beside its middle`); }
  ok(hit(screw(d.REST, 0), all) < 0.02 && hit(screw(d.REST + 0.5, 0), hub) > 0.2, `${name}: the clock does not rest on the screw`); ok(hit(screw(d.REST, -1.5), hub) > 8, `${name}: the clock falls off the screw`);
  ok(d.REST - d.ENTER > 3, `${name}: only ${(d.REST - d.ENTER).toFixed(1)} mm in the hook`);
  // It hangs straight: how far all hands together can pull it to one side when they point at 3
  let grams = 61, pull = 0; for (const i of model.inst) { const g = part(i.part).volume() / 1000 * 1.1; grams += g; if (/hour|minute|second/.test(i.part)) { const m = part(i.part), b = m.boundingBox(); pull += g * Math.max(0, (b.max[1] + b.min[1]) / 2); } }
  const tilt = Math.atan2(pull / grams, d.REST) * 180 / Math.PI; ok(tilt < 1.5, `${name}: hangs ${tilt.toFixed(1)} degrees out of true`);
  // The minute hand must stay readable when it lies on a ray of its own color: the wall can be seen through its window, left and right of the ray
  const ray = part('long').project(), hand = part('minute').project(), holes = box(-60, 60, -60, 200, -1, 1).slice(0).subtract(hand).decompose().filter(q => q.bounds().max[0] < 59 && q.bounds().min[1] > 20).reduce((a, b) => a.add(b), circle(0.01)); for (const a of [0, 90, 180, 270]) { const free = holes.rotate(a).subtract(ray).subtract(circle(d.RIM)).decompose().filter(q => q.area() > 12); ok(free.length >= 2, `${name}: the minute hand disappears on the ray at ${a} degrees`); }
  // The gem weighs as much as the thin line of the second hand
  const fly = part('second'), low = fly.boundingBox().min[2]; let tug = 0; for (let z = low + 0.05; z < low + 12; z += 0.1) for (const l of fly.slice(z).toPolygons()) l.forEach(([x0, y0], i) => { const [x1, y1] = l[(i + 1) % l.length]; tug += (y0 + y1) * (x0 * y1 - x1 * y0) / 6 * 0.1; });
  ok(Math.abs(tug) / 1e4 * 1.24 < 0.05, `${name}: the second hand is ${(tug / 1e4 * 1.24).toFixed(3)} g·cm off balance`);
  // Rays that survive the post: section of one ray along its length, and the force on its tip that would break it (45 N/mm2 for printed PLA)
  const section = cs => { let A = 0, S = 0, I = 0, lo = 1e9, hi = -1e9; for (const l of cs.toPolygons()) l.forEach(([x0, y0], i) => { const [x1, y1] = l[(i + 1) % l.length], c = x0 * y1 - x1 * y0; A += c / 2; S += c * (y0 + y1) / 6; I += c * (y0 * y0 + y0 * y1 + y1 * y1) / 12; lo = Math.min(lo, y0); hi = Math.max(hi, y0); }); const m = S / A; return { A, W: (I - A * m * m) / Math.max(hi - m, m - lo) }; };
  const report = [];
  for (const [id, turn, tip] of [['long', 0, d.far], ['hub', 30, d.near], ['middle', 60, d.near]]) {
    const up = part(id).rotate(0, 0, turn).rotate(90, 0, 0); let area = 1e9, force = 1e9, at = 0;
    for (let r = d.RIM + 1; r < tip * 0.88; r += 1.5) { const { A, W } = section(up.slice(r)); if (A < area) [area, at] = [A, r]; force = Math.min(force, 45 * W / (tip - r)); }
    report.push(`${id} ${area.toFixed(0)} mm2 at ${at.toFixed(0)}, ${force.toFixed(1)} N`);
    ok(area > 19, `${name}: a ray of ${id} has only ${area.toFixed(1)} mm2 at radius ${at}`); ok(force > 5, `${name}: a ray of ${id} breaks at ${force.toFixed(1)} N`);
  }
  const b = part('long').boundingBox(); ok(Math.abs(b.max[1] - b.min[1] - p.size) < 0.05, `${name}: not ${p.size} mm across`);
  console.log(`  slimmest place and force on the tip: ${report.join('; ')}\n  ${(grams - 61).toFixed(0)} g of plastic, tilt by the hands at most ${tilt.toFixed(1)} degrees`);
}
