// A tent roof in two colours without glue. Six light stripes hang on one flat star that prints lying down.
// Thin fold lines let it bend over the twelve-sided tent; hooks inside the crested roof ring hold the ends down.
import { Matrix4, Vector3 } from 'three';
import { Manifold, cyl, poly, circle, union, sideY } from './kit.js';
import { ngon, around, rect } from './shapes.js';

const T = 1.2, SUNK = 0.9, HINGE = 0.4, FOLD = 4, T15 = Math.tan(Math.PI / 12), SEC = 1 / Math.cos(Math.PI / 12);

// ap0, ap1: flat-to-flat radius of the tent at the bottom and at the terrace on top; drum: height where the tent starts;
// turn: direction of the first stripe; hole: radius of the opening for the cupola; pattern: holes in a stripe, v = 0 at its lower end
export function canopy({ ap0, ap1, tent, drum, turn = 0, hole, pattern, pearl = 1.05 }) {
  const slope = Math.atan(tent / (ap0 - ap1)), cos = Math.cos(slope), sin = Math.sin(slope), zt = drum + tent;
  const fold = ap1 - SUNK / sin, S = (ap0 + 0.1 - fold) / cos;                                    // apothem of the fold line, length of a stripe
  const half = v => (fold + (S - v) * cos) * T15 - 0.9 - 0.4 * Math.max(0, 1 - v / S);
  const gore = poly([[-half(0), 0], [half(0), 0], [half(S), S + 0.5], [-half(S), S + 0.5]]);
  const stripe = gore.subtract(pattern).extrude(T).subtract(rect(-20, 20, S - FOLD, S).extrude(T).translate(0, 0, HINGE));
  const ring = ngon(6, fold / Math.cos(Math.PI / 6), turn + Math.PI / 6).subtract(circle(hole)).extrude(T);
  const studs = around(12, union([cyl(1, pearl).translate(0, 0, T - 0.01), cyl(0.8, pearl, 0.45).translate(0, 0, T + 0.98)]).translate((hole + fold) / 2 + 0.05, 0, 0), turn * 180 / Math.PI);
  const at = f => Array.from({ length: 6 }, (_, k) => {
    const a = turn + k * Math.PI / 3, d = new Vector3(Math.cos(a), Math.sin(a), 0), u = new Vector3(-d.y, d.x, 0), v = d.clone().multiplyScalar(-(f ? cos : 1)), n = d.clone().multiplyScalar(f ? sin : 0);
    v.z = f ? sin : 0; n.z = f ? cos : 1;
    const o = d.multiplyScalar(fold + S * (f ? cos : 1)); if (f) o.z = zt - S * sin;
    return new Matrix4().makeBasis(u, v, n).setPosition(o).elements;
  });
  const folded = at(true), long = poly([[-half(0) - 1, -3], [half(0) + 1, -3], [half(S), S + 4], [-half(S), S + 4]]).intersect(rect(-half(0), half(0), -3, S + 4));
  return {
    zt, slope,
    flat: union([ring, studs, ...at(false).map(m => stripe.transform(m))]),
    onRoof: union([ring.add(studs).translate(0, 0, zt), ...folded.map(m => stripe.transform(m))]),
    pockets: union(folded.map(m => long.offset(0.2, 'Miter', 2).extrude(8).transform(m))),
  };
}

// Hooks on the inside of a twelve-sided ring that sits around the tent: they reach over the lower ends of the stripes.
// They are on all twelve sides, so the ring fits in any position. `wall` is the ring's inner apothem, `z` the height where the tent starts.
export const hooks = (wall, z, turn = 0) => around(12, sideY(poly([[wall + 0.5, z - 0.4], [wall - 1.6, z + 1.7], [wall - 1.6, z + 2.1], [wall + 0.5, z + 2.1]]), -4.5, 4.5), turn * 180 / Math.PI);

// A blind bore that rests on the rounded tip of a post, so a turning part hardly rubs. Both start at z = 0; `top` is where they touch.
export function pivot(r, gap, top) {
  const R = r + gap, tip = 1.1;
  return {
    bore: union([cyl(top - (R - 0.9) + 1, R).translate(0, 0, -1), cyl(R - 0.9, R, 0.9).translate(0, 0, top - (R - 0.9))]),
    post: union([cyl(top - 5.4, r), Manifold.hull([cyl(0.01, r).translate(0, 0, top - 5.42), Manifold.sphere(tip, 32).translate(0, 0, top - tip)])]),
  };
}

// First layers bulge a little on the print bed. This widens the bottom of an opening so sliding parts are not caught by it.
export const lead = opening => opening.offset(0.35, 'Miter', 2).extrude(0.5).translate(0, 0, -0.01);

// A sliding pole or foot that prints lying flat, a little narrower at the bed for the same reason
export const lying = (outline, thick) => outline.offset(-0.3, 'Miter', 2).extrude(0.41).add(outline.extrude(thick - 0.4).translate(0, 0, 0.4));

// ---- Riders on a wavy track -----------------------------------------------------------------------------------------------------------
// A wide curved foot rolls over the steps between printed layers; a small round tip has to climb each one.
export const FOOT = { half: 3.6, r: 8 };
export const footDrop = u => FOOT.r - Math.sqrt(FOOT.r ** 2 - u * u);
export const footPoints = Array.from({ length: 17 }, (_, i) => { const u = (i / 8 - 1) * FOOT.half; return [u, footDrop(u)]; });
export const footHeight = (h, a, radius) => { let z = 0; for (let i = -16; i <= 16; i++) { const u = i / 16 * FOOT.half; z = Math.max(z, h(a + u / radius) - footDrop(u)); } return z; };

// Sideways push that all riders together ask for, in weights of one rider: the hardest moment of a turn.
// slopeAt(a) = slope of the track, below = height of the platform guide over the foot, apart = distance to the guide in the roof
export function trackDrag(slopeAt, riders, below, apart, layer = 0.2) {
  const MU = 0.3, phi = Math.atan(MU), step = Math.atan(Math.sqrt(2 * FOOT.r * layer) / FOOT.r), k = MU * (1 + 2 * below / apart);
  let worst = 0;
  for (let i = 0; i < 120; i++) {
    let sum = 0;
    for (let r = 0; r < riders; r++) { const s = Math.atan(slopeAt(i / 120 * 2 * Math.PI + r * 2 * Math.PI / riders)), q = Math.tan(s >= 0 ? Math.max(s, Math.min(step, s * 3)) + phi : phi + s); sum += q / (1 - k * q); }
    worst = Math.max(worst, sum);
  }
  return worst;
}
