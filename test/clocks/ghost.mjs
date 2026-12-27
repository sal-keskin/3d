import { circle } from '../../src/kit.js';
export const variants = [{}, { mount: 'desk' }, { screw: 12, slide: 0.3, press: 0 }, { screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, mount: 'desk' }];
export const most = 12;
// The glow must stand where a second hand would: weigh the color that shows between the slats, by direction, from right in front of the dial
export function extra(model, p, { name, ok }) {
  const part = id => model.parts.find(q => q.id === id).solid, zone = circle(63).subtract(circle(44.5)), lines = part('glow').slice(1).intersect(zone), ring = part('minuteplate'), z = ring.boundingBox(), slats = ring.slice((z.min[2] + z.max[2]) / 2).intersect(circle(63.5));
  for (const [minute, second] of [[0, 0], [0, 15], [8, 37], [31, 5], [59, 50]]) {
    const seen = lines.subtract(slats.rotate(-(minute * 6 + second / 10))); let x = 0, y = 0;
    for (const q of seen.decompose()) { const b = q.bounds(), a = q.area(), u = (b.min[0] + b.max[0]) / 2, v = (b.min[1] + b.max[1]) / 2, r = Math.hypot(u, v); x += a * u / r; y += a * v / r; }
    const at = (Math.atan2(x, y) * 180 / Math.PI + 360) % 360, off = Math.abs((at - second * 6 + 540) % 360 - 180);
    ok(off < 4, `${name}: at ${minute}:${second} the glow stands ${off.toFixed(0)} degrees beside the second`);
  }
}
