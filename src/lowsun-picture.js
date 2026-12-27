// The picture of the low sun clock as flat outlines: waves, islands, boat, hill, pines, mist. Origin = middle of the hands, x right, y up.
import { poly, circle, union, keep, Manifold, Mesh } from './kit.js';
import { rect, add2 } from './shapes.js';

export const HORIZON = -32, WAVES = -86;                                                                           // sea level, lowest wave

const smooth = (pts, n = 10) => pts.slice(1).flatMap((q, i) => { const a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[Math.min(pts.length - 1, i + 2)]; return Array.from({ length: n }, (_, k) => { const t = k / n; return [0, 1].map(j => 0.5 * (2 * b[j] + (q[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * q[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * q[j] + d[j]) * t ** 3)); }); }).concat([pts.at(-1)]);
// A cut of the woodcarver's gouge: follows a line, full in the middle, thin at both ends
export const cut = (line, x0, x1, w, blunt = 0.45) => {
  const n = Math.max(8, Math.ceil((x1 - x0) / 2)), at = Array.from({ length: n + 1 }, (_, i) => { const u = 0.5 - Math.cos(Math.PI * i / n) / 2, x = x0 + u * (x1 - x0); return [x, line(x), w / 2 * Math.max(0.12, (1 - Math.abs(2 * u - 1) ** (2 / blunt)) ** 0.5)]; });
  return poly([...at.map(([x, y, h]) => [x, y - h]), ...at.reverse().map(([x, y, h]) => [x, y + h])]);
};

// The same cut as a V groove in a face that looks along +z: its slopes catch the light, and it prints cleanly on the bed
export function groove(line, x0, x1, w, face, blunt = 0.8) {
  const n = Math.max(8, Math.ceil((x1 - x0) / 3)), pos = [], tri = [], quad = (a, b, c, d) => tri.push(a, b, c, a, c, d);
  for (let i = 0; i <= n; i++) {
    const u = 0.5 - Math.cos(Math.PI * i / n) / 2, x = x0 + u * (x1 - x0), y = line(x), h = w / 2 * Math.max(0.08, (1 - Math.abs(2 * u - 1) ** (2 / blunt)) ** 0.5), k = (line(x + 0.1) - line(x - 0.1)) / 0.2, l = Math.hypot(1, k), at = (t, z) => pos.push(x - k / l * t, y + t / l, z);
    at(-h - 0.05, face + 0.05); at(h + 0.05, face + 0.05); at(0, face - h);
    if (i) { const a = 3 * i - 3, b = 3 * i; quad(a, b, b + 1, a + 1); quad(a + 1, b + 1, b + 2, a + 2); quad(a + 2, b + 2, b, a); }
  }
  const e = 3 * n; tri.push(0, 1, 2, e, e + 2, e + 1);
  return keep(new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(pos), triVerts: new Uint32Array(tri) })));
}

// Rows of cuts grow towards the viewer. Bridges between the cuts keep every strip shorter than 50 mm and stand in another place in every row.
// In the third and the ninth row a bridge is wide enough for the hour marks 4 and 8, 5 and 7
const ROWS = [
  [-94, -52, -13, 30, 68, 94], [-94, -56, -30, 10, 50, 94], [-94, -76.2, -44, -4, 37, 76.2, 94], [-94, -60, -22, 20, 57, 94], [-94, -40, 4, 45, 94],
  [-94, -62, -20, 26, 68, 94], [-94, -46, -4, 40, 94], [-94, -64, -26, 18, 58, 94], [-94, -44, 1, 44, 94], [-94, -68, -22, 24, 62, 94],
], WIDE = { 2: 76.2, 8: 44 };
export const swell = (x, y) => (0.25 + (HORIZON - y) * 0.016) * Math.sin(x * 0.082 + y * 0.21) + (HORIZON - y) * 0.008 * Math.sin(x * 0.031 - y * 0.11 + 1);
export function waves(half) {
  const list = []; let y = HORIZON - 3.4;
  ROWS.forEach((row, k) => {
    const h = 2.05 + k * 0.14, tie = x => (Math.abs(x) === WIDE[k] ? 7.4 : 3 + k * 0.1) / 2, y0 = y;
    row.slice(1).forEach((x1, i) => list.push(cut(x => y0 + swell(x, y0), Math.max(row[i] + tie(row[i]), 4.5 - half), Math.min(x1 - tie(x1), half - 4.5), h * 1.08, 0.6)));
    y -= h + 1.85 + k * 0.18;
  });
  return add2(list);
}

// Land on the horizon: two humps on the left, a low island with a lighthouse on the right, a boat on the open sea
const LEFT = [[-110, -24], [-99, -21.5], [-90, -19], [-81, -20.5], [-73, -25.5], [-66, -27.2], [-59, -25.6], [-52, -28], [-45, -31], [-38, -32.6]];
const RIGHT = [[44, -32.6], [52, -30.8], [61, -28], [70, -24.6], [78, -22.8], [87, -23], [99, -25], [110, -27]];
const down = (pts, y) => poly([...pts, [pts.at(-1)[0], y], [pts[0][0], y]]);
export function land() {
  const tower = poly([[-2.1, 0], [2.1, 0], [1.6, 7.4], [-1.6, 7.4]]).add(rect(-2.4, 2.4, 7.2, 8.4)).add(rect(-1.3, 1.3, 8.2, 10.4)).add(poly([[-2.1, 10.2], [2.1, 10.2], [0, 12.6]]));
  const hull = poly(smooth([[-7.6, 3.6], [-5.6, 0.9], [-3.5, -0.8], [4.5, -0.8], [7.4, 1.2], [9.2, 4.3]], 6)), sails = poly([[-6.4, 4.9], ...smooth([[-6.4, 4.9], [-3.4, 10], [0.4, 17.4]], 6), [0.4, 4.9]]).add(poly([[1.3, 4.9], [1.3, 15], ...smooth([[1.3, 15], [4.6, 10], [7.4, 4.9]], 6)])).add(rect(-1.4, 1.4, 2, 6.4));
  return down(smooth(LEFT), HORIZON - 1).add(down(smooth(RIGHT), HORIZON - 1)).add(tower.translate(79, -25)).add(hull.add(sails).translate(35, HORIZON));
}
export const ridges = face => union([groove(x => -23.4 - 0.007 * (x + 86) ** 2, -95, -78, 1.5, face), groove(x => -28 + 1.2 * Math.sin((x + 97) / 11), -95, -64, 1.5, face), groove(x => -27.6 - 0.008 * (x - 82) ** 2, 72, 95, 1.5, face)]);

export const crest = x => -96 - 5 * Math.cos((x - 14) / 32) + 1.6 * Math.sin((x + 20) / 15);
// Furrows follow the ground and get wider and calmer towards the viewer
const FURROWS = [[-99, -30, -14, 99], [-99, 12, 26, 99], [-99, -52, -38, 64, 78, 99], [-99, -8, 6, 99], [-99, 40, 54, 99], [-99, -34, -20, 99], [-99, 18, 32, 99], [-99, -60, -46, 99]];
export const furrow = (k, room) => { const t = (k + 0.7) / FURROWS.length, sink = room * t ** 1.12; return x => crest(x) * (1 - t * 0.75) + (-96) * t * 0.75 - sink + 2.4 * t * Math.sin((x - 60 * t) / 26) ; };
export function furrows(half, bottom, face) {
  const room = -103 - bottom - 3; return union(FURROWS.flatMap((row, k) => { const f = furrow(k, room), out = []; for (let i = 0; i < row.length; i += 2) out.push(groove(f, row[i] === -99 ? 1.5 - half : row[i], row[i + 1] === 99 ? half - 1.5 : row[i + 1], 1.7 + k * 0.1, face, 0.6)); return out; }));
}
const along = (f, x0, x1, n) => Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n; return [x, f(x)]; });
export const below = (f, half, bottom) => poly([...along(f, -half, half, 72), [half, bottom], [-half, bottom]]);

// Umbrella pine: a bent trunk, two forks, and a flat crown of clouds
export function pine(h, side = 1) {
  const puff = (x, y, r, q = 0.62) => circle(r).scale([1, q]).translate(side * x * h, y * h), limb = (pts, w0, w1) => { const s = smooth(pts.map(([x, y]) => [side * x * h, y * h]), 8); return add2(s.slice(1).map((b, i) => circle(w0 + (w1 - w0) * i / s.length).translate(...s[i]).add(circle(w0 + (w1 - w0) * (i + 1) / s.length).translate(...b)).hull())); };
  const crown = add2([puff(-0.33, 0.76, 0.17 * h), puff(-0.14, 0.84, 0.2 * h), puff(0.1, 0.87, 0.21 * h), puff(0.33, 0.8, 0.17 * h), puff(0, 0.76, 0.42 * h, 0.16)]);
  const lower = add2([puff(0.36, 0.56, 0.13 * h, 0.5), puff(0.5, 0.54, 0.1 * h, 0.5)]);
  const trunk = limb([[-0.02, -0.1], [0.02, 0.2], [-0.03, 0.46], [0.02, 0.76]], 1.7, 1.2), forks = limb([[-0.02, 0.44], [-0.12, 0.6], [-0.26, 0.74]], 1, 0.8).add(limb([[-0.02, 0.4], [0.14, 0.5], [0.36, 0.55]], 1, 0.8)).add(limb([[0, 0.6], [0.12, 0.68], [0.26, 0.76]], 0.9, 0.8));
  const leaf = (x, y, w) => (dx, dy, face) => groove(q => dy + y * h + 0.9 * Math.cos((q - dx - side * x * h) / (w * h) * 2.4), dx + side * x * h - w * h / 2, dx + side * x * h + w * h / 2, 1.5, face);
  return { shape: crown.add(lower).add(trunk).add(forks), trunk, cuts: [leaf(-0.31, 0.775, 0.2), leaf(-0.1, 0.875, 0.22), leaf(0.18, 0.86, 0.22), leaf(0.02, 0.77, 0.32), leaf(0.36, 0.785, 0.16)] };
}
export const PINES = [[-80, 33, 1], [-57, 23.5, -1], [69, 31, -1]];

// Mist in the way the old prints draw it: bars with round ends, one under the other
const bar = (x0, x1, y0, y1) => { const r = (y1 - y0) / 2; return circle(r).translate(x0 + r, y0 + r).add(circle(r).translate(x1 - r, y0 + r)).hull(); };
export const mist = (half, top) => add2([bar(-half - 20, half + 20, top - 6.4, top + 2), bar(-half - 20, 22, top - 12.6, top - 5.6), bar(-half - 20, -30, top - 18.8, top - 11.8), bar(-half - 20, -62, top - 25, top - 18), bar(52, half + 20, top - 12.6, top - 5.6), bar(74, half + 20, top - 18.8, top - 11.8)])
  .offset(1.6, 'Round', 2, 40).offset(-1.6, 'Round', 2, 40).intersect(rect(-half, half, 0, top));
export const wisps = (half, top, face) => union([[-half + 6, 14, 5.6], [-half + 6, -38, 12.2], [-half + 6, -70, 18.4], [60, half - 6, 5.6], [80, half - 6, 12.2]].map(([a, b, y]) => groove(() => top - y, a, b, 1.5, face, 0.6)));
