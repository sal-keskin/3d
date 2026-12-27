export const variants = [{}, { dial: 'minutes' }, { size: 156, screw: 12, slide: 0.3, press: 0 }, { size: 132, screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2 }, { size: 132, dial: 'minutes', slide: 0.3, sizes: 'one' }, { size: 156, dial: 'minutes', slide: 0.1, screw: 7 }];
export const most = 11, beds = 3;
export const allow = { 'rays+tower': 1 };                                                                   // twelve tiny crush ribs on the piers

const centre = solid => { const g = solid.getMesh(), n = g.numProp, q = g.vertProperties, t = g.triVerts, c = [0, 0, 0]; let v = 0;            // true centre of mass from the triangles
  for (let i = 0; i < t.length; i += 3) { const [a, b, d] = [0, 1, 2].map(k => [0, 1, 2].map(j => q[t[i + k] * n + j])), w = (a[0] * (b[1] * d[2] - b[2] * d[1]) + a[1] * (b[2] * d[0] - b[0] * d[2]) + a[2] * (b[0] * d[1] - b[1] * d[0])) / 6; v += w; for (let j = 0; j < 3; j++) c[j] += w * (a[j] + b[j] + d[j]) / 4; }
  return [v, c.map(x => x / v)]; };

export function extra(model, p, { ok, place, slides, cyl, box, name }) {
  const rest = model.motion.at(0), at = (id, move = [0, 0, 0]) => place(model, model.inst.find(i => i.part === id), rest).solid.translate(...move), hit = (a, b) => a.intersect(b).volume(), far = [6, 8, 12, 16, 24, 32, 48, 64, 80, 96, 110, 118, 124, 128, 130, 132, 134, 136, 138, 140, 142, 144, 146, 148, 150, 152, 154, 156, 160, 170];
  // Building up: the rays go in from behind, the inner wings go down into the outer ones, the tower goes down into both. Only the clicks touch, in the last millimetres
  slides(name, model, 'rays', [0, 1, 0], ['tower'], { snap: 1 }); const pinch = hit(at('rays'), at('tower'));
  ok(pinch > 0.1 && hit(at('rays', [0, 2.5, 0]), at('tower')) < 0.01, `${name}: the ribs on the piers do not work, ${pinch.toFixed(2)} mm3`); ok(hit(at('rays', [0, -0.3, 0]), at('tower')) > 500, `${name}: the rays fall out in front`);
  for (const [id, others] of [['inner', ['outer']], ['tower', ['inner', 'outer']]]) {
    slides(name, model, id, [0, 0, 1], others, { ks: far }); slides(name, model, id, [0, 0, 1], others, { ks: [0.1, 1, 2, 3, 4], snap: 9 });
    const hold = Math.max(...[0.8, 1.2, 1.6].map(k => others.reduce((s, o) => s + hit(at(id, [0, 0, k]), at(o)), 0))), jam = Math.max(...others.map(o => hit(at(id), at(o))));
    console.log(`  ${id}: click ${hold.toFixed(2)} mm3`); ok(hold > 0.5 && jam < 0.01, `${name}: ${id} does not click (${hold.toFixed(2)} mm3, ${jam.toFixed(2)} at rest)`);
  }
  // On the rails nothing can come off forwards or backwards
  for (const y of [-1, 1]) { ok(hit(at('tower', [0, y, 0]), at('inner')) > 5, `${name}: the tower falls off its rails`); ok(hit(at('outer', [0, y, 0]), at('inner')) > 5, `${name}: the outer wings fall off their rails`); }
  // Battery and wheel are free through the window, straight back
  const mv = model.bought.find(b => b.kind === 'movement').at(rest).elements, [x, y, z] = [mv[12], mv[13], mv[14]], open = model.inst.filter(i => !/^(hour|minute|second)/.test(i.part)).map(i => at(i.part));
  const battery = box(-26, 26, y + 16, y + 70, z + 13, z + 28), finger = s => cyl(54, 10).rotate(-90, 0, 0).translate(x + s * 19.9, y + 16.2, z + 3.4);
  for (const q of open) ok(hit(q, battery) < 0.01 && hit(q, finger(1)) < 0.01 && hit(q, finger(-1)) < 0.01, `${name}: battery or wheel is not free`);
  // Lands between the slots of the dial, and walls that were cut from both sides
  const face = at('tower').transform([1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1]), front = face.boundingBox().min[2], land = face.slice(front + 1.4).intersect(cyl(1, 42).slice(0.5).translate(0, z)), thin = w => land.subtract(land.offset(-w / 2, 'Round', 2, 16).offset(w / 2 + 0.05, 'Round', 2, 16)).decompose().filter(c => c.area() > 0.3).length;
  ok(land.decompose().length === 1 && thin(p.slide > 0.2 ? 0.6 : 0.8) === 0, `${name}: thin bridge between two rays`);
  // Tipping with the true centre of mass, on the outer edges of the feet, to the front, back and side
  let mass = 61; const m = [0, 61 * (y + 8), 61 * z]; for (const i of model.inst) { const [v, c] = centre(place(model, i, rest).solid), g = v / 1000 * 1.15; mass += g; c.forEach((k, j) => { m[j] += g * k; }); }
  const [cx, cy, cz] = m.map(v => v / mass), [x0, x1, y0, y1] = model.foot, deg = v => Math.atan2(v, cz) * 180 / Math.PI, tilt = [cy - y0, y1 - cy, x1 - Math.abs(cx)].map(deg);
  console.log(`  tips over at ${tilt.map(v => v.toFixed(1)).join(' / ')} degrees (front, back, side), ${mass.toFixed(0)} g, centre ${cz.toFixed(0)} mm high`); ok(Math.min(...tilt) > 16, `${name}: tips over at ${tilt.map(v => v.toFixed(0))}`);
}
