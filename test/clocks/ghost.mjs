import { circle } from '../../src/kit.js';
export const variants = [{}, { mount: 'desk' }, { screw: 12, slide: 0.3, press: 0 }, { screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, slide: 0.1, mount: 'desk' }, { sizes: 'one', screw: 8 }];
export const most = 12, beds = 4;                                                                                    // case and ring have the same color but do not fit on one bed
export function extra(model, p, { name, ok, place, slides, cyl, box }) {
  const part = id => model.parts.find(q => q.id === id).solid, rest = model.motion.at(0), up = model.inst.find(q => q.part === 'body').at(rest).elements, out = [up[8], up[9], up[10]];
  // The glow must stand where a second hand would: weigh the color that shows between the slats, by direction, from right in front of the dial
  const zone = circle(63).subtract(circle(44.5)), lines = part('glow').slice(1).intersect(zone), ring = part('minuteplate'), z = ring.boundingBox(), slats = ring.slice((z.min[2] + z.max[2]) / 2).intersect(circle(63.5));
  for (const [minute, second] of [[0, 0], [0, 15], [8, 37], [31, 5], [59, 50]]) {
    const seen = lines.subtract(slats.rotate(-(minute * 6 + second / 10))), piece = [0, 0, 0, 0]; let x = 0, y = 0;
    for (const q of seen.decompose()) { const b = q.bounds(), a = q.area(), u = (b.min[0] + b.max[0]) / 2, v = (b.min[1] + b.max[1]) / 2, r = Math.hypot(u, v); x += a * u / r; y += a * v / r; piece[Math.floor(((Math.atan2(u, v) * 180 / Math.PI - second * 6 + 765) % 360) / 90)] += a; }
    const at = (Math.atan2(x, y) * 180 / Math.PI + 360) % 360, off = Math.abs((at - second * 6 + 540) % 360 - 180);
    ok(off < 4, `${name}: at ${minute}:${second} the glow stands ${off.toFixed(0)} degrees beside the second`);
    ok(piece[2] < 0.06 * piece[0], `${name}: across from the glow ${(100 * piece[2] / piece[0]).toFixed(0)} % of the color still shows`);
  }
  ok(z.min[2] - part('glow').boundingBox().max[2] > 0.95, `${name}: only ${(z.min[2] - part('glow').boundingBox().max[2]).toFixed(2)} mm of air between lines and slats`);
  // Ways in: plate and movement from behind, ring and hands from the front
  slides(name, model, 'glow', out.map(v => -v), ['body']); slides(name, model, 'minuteplate', out, ['minute', 'hour', 'glow', 'body']); slides(name, model, 'minute', out, ['hour', 'glow', 'body']);
  // Ring and hand in balance, or the play in the gears shows in the glow
  let mx = 0, my = 0;
  for (const id of ['minuteplate', 'minute']) { const { vertProperties: P, triVerts: T, numProp: n } = part(id).getMesh(); for (let t = 0; t < T.length; t += 3) { const [a, b, c] = [0, 1, 2].map(j => [0, 1, 2].map(k => P[T[t + j] * n + k])), v = (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; mx += v * (a[0] + b[0] + c[0]) / 4; my += v * (a[1] + b[1] + c[1]) / 4; } }
  const off = Math.hypot(mx, my) / 10000 * 1.24; ok(off < 0.06, `${name}: ring and minute hand are ${off.toFixed(2)} g·cm off balance`);
  // On the wall: the head of the screw goes in below the rim, the rim comes down behind it, and then the clock cannot be pulled off
  const screw = model.bought.find(b => b.kind === 'screw');
  if (screw) {
    const head = cyl(screw.t, screw.head).add(cyl(screw.out + 0.2, screw.r).translate(0, 0, -screw.out)).transform(screw.at(rest).elements), wall = place(model, model.inst[0], rest).solid, hit = (dy, dz) => wall.intersect(head.translate(...out.map(v => v * dy)).translate(0, 0, dz)).volume();
    for (const k of [-14, -10, -6, -3, -1, 0]) ok(hit(0, k) < 0.02, `${name}: the screw hits the rim ${-k} mm before it is home`);
    for (const k of [20, 10, 3, 1]) ok(hit(-k, -14) < 0.02, `${name}: the head of the screw does not fit into the case`);
    ok(hit(-1.5, 0) > 0.5, `${name}: nothing keeps the clock on its screw`); ok(hit(0, 1) > 0.5, `${name}: the rim does not rest on the screw`);
  }
  // The foot has a floor everywhere under the drum
  const foot = model.inst.find(q => q.part === 'foot');
  if (foot) { const s = place(model, foot, rest), b = s.box, hole = box(b.min[0] + 6, b.max[0] - 6, b.min[1] + 6, b.max[1] - 6, b.min[2] + 0.5, b.min[2] + 1.8).subtract(s.solid).volume(); ok(hole < 0.02, `${name}: the foot is thinner than 1.8 mm under the clock`); }
}
