import { Matrix4 } from 'three';
import { circle } from '../../src/kit.js';
import { rect } from '../../src/shapes.js';
export const variants = [{}, { pose: 'straight' }, { size: 172, screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2 }, { size: 172, pose: 'straight', screw: 12, slide: 0.3, press: 0 }, { size: 180, screw: 12, slide: 0.1 }, { size: 188, sizes: 'one', hourShaft: 4.8, minuteShaft: 2.8, slide: 0.3 }];
export const most = 13, beds = 3;
export const allow = { 'minute+minuteplate': 0.3 };                                                                    // four tiny crush ribs

const centre = solid => { const g = solid.getMesh(), n = g.numProp, q = g.vertProperties, t = g.triVerts, c = [0, 0, 0]; let v = 0;            // true centre of mass from the triangles
  for (let i = 0; i < t.length; i += 3) { const [a, b, d] = [0, 1, 2].map(k => [0, 1, 2].map(j => q[t[i + k] * n + j])), w = (a[0] * (b[1] * d[2] - b[2] * d[1]) + a[1] * (b[2] * d[0] - b[0] * d[2]) + a[2] * (b[0] * d[1] - b[1] * d[0])) / 6; v += w; for (let j = 0; j < 3; j++) c[j] += w * (a[j] + b[j] + d[j]) / 4; }
  return [v, c.map(x => x / v)]; };

export function extra(model, p, { ok, place, slides, cyl, box, name }) {
  const d = model.dims, part = id => model.parts.find(q => q.id === id).solid, rest = model.motion.at(0), E = model.inst[0].at(rest).elements, out = [E[8], E[9], E[10]], back = out.map(v => -v), tan = v => Math.tan(v * Math.PI / 180);
  const at = (id, move = [0, 0, 0]) => place(model, model.inst.find(i => i.part === id), rest).solid.translate(...move), hit = (a, b) => a.intersect(b).volume(), step = (v, k) => v.map(x => x * k);

  // The moment: at all eleven eclipses the moon stands inside the sun and leaves the same bright ring all around. Measured on the real outlines
  const H = part('hour').project(), P = part('minuteplate').project(), M = part('minute').project(), S = part('second').project().add(part('dot').project()), here = circle(d.sun + 0.02).translate(0, d.R), sun = H.intersect(here), moon = P.intersect(circle(d.moon + 0.02).translate(0, d.R)), cover = P.add(M);
  // Sun and moon are true circles around the same point: nothing is missing just inside their edge and nothing stands out just outside. Below R - 5 come the arms
  for (const [what, cs, r] of [['sun', H, d.sun], ['moon', P, d.moon]]) { const band = (a, b) => circle(b).subtract(circle(a)).translate(0, d.R).intersect(rect(-99, 99, d.R - 5, 99)); ok(band(r - 0.5, r - 0.08).subtract(cs).area() < 0.1 && band(r + 0.08, r + 0.5).intersect(cs).area() < 0.1, `${name}: the ${what} is not where it should be`); }
  const turn = (cs, a) => cs.rotate(-a), pose = t => { const s = model.motion.at(t); return { sun: turn(sun, s.h), moon: turn(moon, s.m), cover: turn(cover, s.m), second: turn(S, s.s) }; };
  for (let i = 0; i < 11; i++) { const q = pose(i * 43200 / 11); ok(q.moon.offset(1.25, 'Round', 2, 64).subtract(q.sun).area() < 0.2 && q.moon.offset(1.4, 'Round', 2, 64).subtract(q.sun).area() > 3, `${name}: eclipse ${i} is not in the middle`); }
  const q = pose(43200 / 11), left = q.sun.subtract(q.cover), arcs = left.decompose().filter(c => c.area() > 1).length, pct = a => (100 * a / sun.area()).toFixed(0);
  console.log(`  1:05:27: ${pct(left.area())} % of the sun left in ${arcs} arcs, second dot ${(pose(3927.27).second.intersect(q.sun).area()).toFixed(1)} mm2 in front of it`);
  ok(left.area() < 0.17 * sun.area() && arcs === 2 && q.second.intersect(q.sun).area() < 0.01, `${name}: no clean eclipse at 1:05:27`);
  const free = t => { const r = pose(t); return r.sun.intersect(r.cover).area(); };
  ok(free(48 * 60) < 0.3, `${name}: the moon already touches the sun at 0:48`); for (let t = 0; t < 43200; t += 421) { const near = t % (43200 / 11), gap = Math.min(near, 43200 / 11 - near); ok(gap < 600 || free(t) < 0.3, `${name}: something covers the sun at ${(t / 60).toFixed(0)} min`); }
  // Nothing but sun, dash and dot: what shows of the other orange and white plastic from right in front. The arm of the sun may show 0.4 mm, it lies 1.4 mm lower, in the shade of the disc
  for (const a of [0, 77, 180, 301]) { const nib = H.subtract(sun).subtract(turn(P, a)).subtract(circle(10.9)).subtract(turn(M, a)).area(); ok(nib < 2.5, `${name}: ${nib.toFixed(1)} mm2 of the sun's arm shows`); }
  const white = M.subtract(P).subtract(circle(10.9)); ok(white.subtract(rect(-1.45, 1.45, 0, 99)).area() < 0.5 + 25 * p.press && white.decompose().filter(c => c.area() > 1).length === 2, `${name}: more of the minute hand shows than the dash`);

  // The ring from above and from the side: everything in front of the dial throws its outline on it
  const look = (x, y) => part('body').subtract(box(-200, 200, -200, 200, -90, 0.6)).transform([1, 0, 0, 0, 0, 1, 0, 0, -tan(x), -tan(y), 1, 0, 0, 0, 0, 1]).project(), twelve = circle(3.3 * d.k).translate(0, d.mark), seen = (cs, v) => 100 - 100 * cs.intersect(v).area() / cs.area(), face = circle(d.IN), high = look(0, 25 - d.lean), side = look(35, 0);
  console.log(`  from 25 degrees above ${seen(face, high).toFixed(0)} % of the dial and ${seen(twelve, high).toFixed(0)} % of the big dot, from 35 degrees beside ${seen(face, side).toFixed(0)} %`);
  ok(seen(face, high) > 88 && seen(face, side) > 80 && seen(circle(d.tip), high) > 95, `${name}: the dial lies too deep`);
  ok(part('second').boundingBox().max[2] < 24 - 2.5, `${name}: the hands stand out of the ring`);

  // Dial from the front, over the dots, with four clicks. Nothing else touches, and it cannot fall out to either side
  slides(name, model, 'dial', out, ['body'], { snap: 0.02, ks: [14.5, 15, 18, 24, 40, 80] }); slides(name, model, 'dial', out, ['body'], { snap: 22, ks: [0.5, 1, 2, 4, 7, 10, 13] });
  const hold = hit(at('dial', step(out, 0.8)), at('body')), rub = hit(at('dial'), at('body')); console.log(`  dial: click ${hold.toFixed(1)} mm3`); ok(hold > 4 && rub < 0.01, `${name}: the dial does not click (${hold.toFixed(1)} mm3, ${rub.toFixed(2)} at rest)`); ok(hit(at('dial', step(out, -0.3)), at('body')) > 500, `${name}: the dial falls through`);
  // Foot from below
  slides(name, model, 'foot', [0, 0, -1], ['body'], { snap: 0.02, ks: [16, 17, 20, 30, 60] }); slides(name, model, 'foot', [0, 0, -1], ['body'], { snap: 8, ks: [0.3, 1, 2, 4, 8, 12, 15] });
  const grip = hit(at('foot', [0, 0, -0.9]), at('body')), sit = hit(at('foot'), at('body')); console.log(`  foot: click ${grip.toFixed(1)} mm3`); ok(grip > 1 && sit < 0.01, `${name}: the foot does not click (${grip.toFixed(1)} mm3, ${sit.toFixed(2)} at rest)`);
  for (const v of [[0.6, 0, 0], [0, 0.6, 0], [0, -0.6, 0], [0, 0, 0.3]]) ok(hit(at('foot', v), at('body')) > 3, `${name}: the foot is loose`);
  ok(part('body').genus() === 2, `${name}: the socket for the foot breaks through the body`);
  // Hands, plate and dot from the front
  slides(name, model, 'hour', out, ['dial', 'body']); slides(name, model, 'minute', out, ['hour', 'dial', 'body']); slides(name, model, 'minuteplate', out, ['minute', 'hour', 'dial', 'body'], { snap: 0.3 }); slides(name, model, 'second', out, ['minute', 'minuteplate', 'hour', 'dial', 'body']); slides(name, model, 'dot', out, ['second', 'body']);
  ok(hit(at('minute'), at('minuteplate')) > 0.01, `${name}: nothing holds the moon on the minute hand`);
  // Movement, battery and wheel straight from behind, with the clock complete
  const e = new Matrix4().fromArray(E).elements, still = ['body', 'dial', 'foot'].map(id => at(id)), put = s => s.transform(e);
  for (const k of [0, 1, 3, 6, 12, 30]) for (const s of still) ok(hit(put(box(-28, 28, -28, 28, -19.2 - k, -3.2 - k)), s) < 0.02, `${name}: the movement does not go in, ${k} mm before the end`);
  const mess = [box(-27, 27, 9, 34, -60, -12), cyl(60, 11).translate(19.9, 3.4, -73), cyl(60, 11).translate(-19.9, 3.4, -73)]; for (const s of still) for (const m of mess) ok(hit(put(m), s) < 0.02, `${name}: battery or wheel is not free`);
  ok(put(box(-28, 28, -28, 28, -20.1, -19)).boundingBox().max[1] < at('body').boundingBox().max[1] - 2, `${name}: the movement stands out behind`);
  // Tipping with the true centre of mass, on the round foot
  let mass = 61; const mv = [0, 0, -3.2 - 8], m = [0, 0, 0].map((_, i) => 61 * (E[i] * mv[0] + E[4 + i] * mv[1] + E[8 + i] * mv[2] + E[12 + i]));
  for (const i of model.inst) { const [v, c] = centre(place(model, i, rest).solid), g = Math.min(v / 1000 * 1.24, { body: 153, foot: 25 }[i.part] * d.k ** 2 || 99); mass += g; c.forEach((x, j) => { m[j] += g * x; }); }
  const [cx, cy, cz] = m.map(v => v / mass), [x0, x1, y0, y1] = model.foot, tilt = [cy - y0, y1 - cy, x1 - Math.abs(cx)].map(v => Math.atan2(v, cz) * 180 / Math.PI);
  console.log(`  tips over at ${tilt.map(v => v.toFixed(1)).join(' / ')} degrees (front, back, side), ${mass.toFixed(0)} g, centre ${cz.toFixed(0)} mm high`); ok(Math.min(...tilt) > 18, `${name}: tips over at ${tilt.map(v => v.toFixed(0))}`);
}
