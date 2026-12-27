// Small shape helpers shared by the carousels
import { Manifold, poly, circle, union } from './kit.js';

export const wedge = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
export const ngon = (n, r, turn = 0) => poly(Array.from({ length: n }, (_, i) => wedge(r, turn + i * 2 * Math.PI / n)));
export const add2 = list => list.reduce((a, b) => a.add(b));
export const rect = (x0, x1, y0, y1) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
export const ringOf = (n, shape, turn = 0) => Array.from({ length: n }, (_, i) => shape.rotate(turn + i * 360 / n));                    // copies of a 2D shape around the centre
export const around = (n, solid, turn = 0) => union(Array.from({ length: n }, (_, i) => solid.rotate(0, 0, turn + i * 360 / n)));
export const pair = s => s.add(s.mirror([1, 0]));                                                                                       // a shape and its mirror image
export const line = (pts, w) => add2(pts.slice(1).map((q, i) => circle(w / 2).translate(...pts[i]).add(circle(w / 2).translate(...q)).hull()));
export const heart = s => poly(Array.from({ length: 36 }, (_, i) => { const t = i * Math.PI / 18; return [s * Math.sin(t) ** 3, s / 16 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + s * 0.1]; }));
// The same heart for holes in standing walls: flatter on top, so the point between the lobes joins its neighbours within a layer or two
export const standingHeart = s => { const flat = s * 0.42 + 0.55; return poly(heart(s).toPolygons()[0].map(([x, y]) => [x, y > flat ? flat + (y - flat) * 0.4 : y])); };
export const scroll = (r, from, turns, w) => line(Array.from({ length: 19 }, (_, i) => wedge(r * (1 - 0.8 * i / 18), from + turns * 2 * Math.PI * i / 18)), w);
// Pointed arch: two arcs that meet steeply enough to print standing up
export const gothic = (w, h) => { const top = w * Math.sqrt(3), arc = Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 3; return [2 * w * Math.cos(a) - w, h - top + 2 * w * Math.sin(a)]; }); return poly([[-w, 0], [w, 0], ...arc, ...arc.slice(0, -1).reverse().map(([x, y]) => [-x, y])]); };
export const hexSlab = (hex, a, b, z0, z1) => Manifold.hull([hex(a).extrude(0.01).translate(0, 0, z0), hex(b).extrude(0.01).translate(0, 0, z1 - 0.01)]);
