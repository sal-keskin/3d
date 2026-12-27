// A galloping carousel horse, sculpted from soft capsules. It prints as a left and a right half lying flat,
// glued together around the pole, so both sides are rounded and nothing needs supports.
import { Manifold, Mesh, keep, toMesh } from './kit.js';

const S = 0.9;                                                         // overall scale; the numbers below are for a 38 mm horse
export const HORSE = { top: 28.6 * S, hoof: 0, back: 18.4 * S, belly: 9.2 * S, flat: 3.45, front: 18.6 * S, tail: 19.8 * S };

const len = (a, b, c = 0) => Math.sqrt(a * a + b * b + c * c);
const soft = t => { const c = clamp(t); return c * c * (3 - 2 * c); };
const clamp = t => t < 0 ? 0 : t > 1 ? 1 : t;
const blend = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4; };   // melts two shapes together
// Distance to a tapered capsule from a to b. Its core sits c mm off the middle plane and it always reaches down to that plane.
const limb = (x, y, z, [ax, az, ra], [bx, bz, rb], c = 0) => {
  const ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1)), q = Math.max(0, y - c);
  return len(x - ax - ux * t, z - az - uz * t, q) - ra - (rb - ra) * t;
};
const chain = (x, y, z, pts, c) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, limb(x, y, z, pts[i - 1], pts[i], c)); return d; };
const seg = (x, z, ax, az, bx, bz) => { const ux = bx - ax, uz = bz - az, t = clamp(((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz)); return len(x - ax - ux * t, z - az - uz * t); };

const LEGS = {                                                        // the two sides differ, so all four legs show
  left: { fore: [[6.8, 12.4, 2.7], [12.2, 10.6, 1.75], [10.6, 5.6, 1.15]], foreHoof: [[10.5, 5.4, 1.2], [9.2, 3.7, 1.65]],
    hind: [[-8, 12.6, 3.7], [-10.6, 9.2, 2.2], [-14, 7.6, 1.5], [-14.8, 3.6, 1.15]], hindHoof: [[-14.9, 3.4, 1.2], [-16, 1.9, 1.7]] },
  right: { fore: [[6.6, 12, 2.7], [11, 8, 1.75], [7, 5, 1.15]], foreHoof: [[6.9, 4.9, 1.2], [5.2, 4.3, 1.65]],
    hind: [[-7.6, 12.4, 3.7], [-8.6, 8.8, 2.2], [-11.4, 6.6, 1.5], [-11, 2.8, 1.15]], hindHoof: [[-11, 2.6, 1.2], [-11.6, 1.3, 1.7]] },
};
const TAIL = [[-10.6, 17.2, 1.2], [-13.6, 18, 1.7], [-16.4, 15.6, 2.1], [-17.2, 11.8, 2], [-18.4, 8.4, 1.4], [-19.4, 6.4, 0.5]];
const MANE = [[12.2, 26.4, 1], [9.4, 25.4, 1.9], [6.6, 22, 2.3], [4.2, 18.6, 1.9], [2.6, 17.2, 0.8]];

const BARREL = [[-7, 14, 4.7], [0, 13.2, 4.1], [5.4, 14, 4.7]], NECK = [[6.2, 16, 4], [9.6, 20.4, 3], [11.4, 23.6, 2.6]];
const HEAD = [[12, 23.9, 2.6], [15.2, 21.6, 1.9], [17.2, 20.2, 1.6]], EAR = [[11.4, 25.4, 1], [11.6, 28.2, 0.35]];
const SADDLE = [[-3.6, 17.4, 1.3], [-5.2, 19.6, 0.9], [3, 17.4, 1.1], [3.8, 19.4, 0.8]];

function field(side) {
  const { fore, foreHoof, hind, hindHoof } = LEGS[side];
  return (X, Y, Z) => {
    const x = X / S, y = Y / S, z = Z / S, w = y * 1.08;
    let d = blend(limb(x, w, z, BARREL[0], BARREL[1]), limb(x, w, z, BARREL[1], BARREL[2]), 2);
    d = blend(d, chain(x, y, z, NECK), 2);
    if (x > 8 && z > 17) {
      let head = Math.min(blend(limb(x, y, z, HEAD[0], HEAD[1]), limb(x, y, z, HEAD[1], HEAD[2]), 1), limb(x, y, z, EAR[0], EAR[1], 0.9));
      head -= 0.36 * soft((0.75 - Math.min(seg(x, z, 16.2, 22.8, 14.4, 19.4), seg(x, z, 11.4, 25.6, 15, 20.6))) / 0.45);   // bridle
      head += 0.55 * soft(1.4 - len(x - 14.1, z - 23.5) / 0.75) + 0.4 * soft(1.4 - len(x - 17.7, z - 20.6) / 0.6);         // eye and nostril
      d = blend(d, head, 1.2);
    }
    if (z < 17) d = Math.min(blend(d, blend(chain(x, y, z, fore, 1.2), chain(x, y, z, hind, 1.2), 0.5), 1.4), chain(x, y, z, foreHoof, 1.5), chain(x, y, z, hindHoof, 1.5));
    const ridge = clamp(y / 1.2);                                                                                            // grooves between locks of hair
    if (x < -8) d = Math.min(d, chain(x, y, z, TAIL, 0.4) + 0.34 * ridge * Math.sin((x + z * 0.25) * 3.1));
    else if (z > 14) d = Math.min(d, chain(x, y, z, MANE, 0.9) + 0.36 * ridge * Math.sin((z - x * 0.45) * 2.7));
    if (y > 1) d -= 0.4 * soft((0.85 - Math.min(seg(x, z, 3.6, 12, 9.6, 16.4), seg(x, z, -3.6, 15.6, -11.4, 16.6))) / 0.45) * soft(y - 1);   // harness straps
    if (z > 15) d = Math.min(d, limb(x, y, z, SADDLE[0], SADDLE[1], 1.2), limb(x, y, z, SADDLE[2], SADDLE[3], 0.6));        // saddle, back and front
    return -d * S;
  };
}

// The sculpted halves never change, so each is made once and kept
const made = {};
function sculpt(side, grain = 0.36) {
  if (!made[side]) {
    const f = field(side), solid = Manifold.levelSet(([x, y, z]) => f(x, z, y), { min: [-20.6 * S - 1, -0.6, -0.5], max: [19.6 * S, 30 * S, 5.4] }, grain);
    const cut = solid.trimByPlane([0, 0, 1], 0).trimByPlane([0, 0, -1], -HORSE.flat);                             // flat back, and a flat side for the saddle cloth
    const { pos, tri } = toMesh(cut.decompose().sort((a, b) => b.volume() - a.volume())[0].simplify(0.015));
    made[side] = { numProp: 3, vertProperties: pos, triVerts: tri };
  }
  return keep(new Manifold(new Mesh(made[side])));
}

// Half a horse on the bed: x forward, y up from the hooves, z away from the middle plane
export const horseHalf = (side, channel) => sculpt(side).subtract(Manifold.cube([channel * 2, 60, channel * 2], true).translate(0, 20, 0));
