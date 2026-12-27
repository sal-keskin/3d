// A galloping carousel horse, sculpted from soft capsules. It prints lying flat in one piece with its pole:
// the outer side is fully rounded, the side towards the middle is flat with engraved lines.
import { Manifold, Mesh, keep, toMesh, poly, circle } from './kit.js';
import { emboss, engrave } from './inlay.js';
import { add2, line, heart } from './shapes.js';
import { lying } from './canopy.js';

const S = 0.9;                                                         // overall scale; the numbers below are for a 38 mm horse
export const HORSE = { top: 28.6 * S, back: 18.4 * S, belly: 9.2 * S };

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

const LEGS = {                                                        // near and far side differ, so all four legs show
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

// One horse for printing lying flat. y is the height above the middle plane, in the direction the viewer sees.
// Above the plane it is fully rounded; below it goes straight down to the bed with a small bevel, so nothing overhangs.
const MID = 2.6 / S;                                                   // middle plane above the bed
function field(x, h, z) {
  const near = LEGS.left, far = LEGS.right, y = Math.max(0, h), w = y * 1.08;
  let d = blend(limb(x, w, z, BARREL[0], BARREL[1]), limb(x, w, z, BARREL[1], BARREL[2]), 2);
  d = blend(d, chain(x, y, z, NECK), 2);
  if (x > 8 && z > 17) {
    let head = Math.min(blend(limb(x, y, z, HEAD[0], HEAD[1]), limb(x, y, z, HEAD[1], HEAD[2]), 1), limb(x, y, z, EAR[0], EAR[1], 0.9));
    if (y > 0) head += 0.55 * soft(1.4 - len(x - 14.1, z - 23.5) / 0.75) + 0.4 * soft(1.4 - len(x - 17.7, z - 20.6) / 0.6)         // eye and nostril
      - 0.36 * soft((0.75 - Math.min(seg(x, z, 16.2, 22.8, 14.4, 19.4), seg(x, z, 11.4, 25.6, 15, 20.6))) / 0.45);                 // bridle
    d = blend(d, head, 1.2);
  }
  if (z < 17) {
    d = Math.min(blend(d, blend(chain(x, y, z, near.fore, 1.2), chain(x, y, z, near.hind, 1.2), 0.5), 1.4), chain(x, y, z, near.foreHoof, 1.5), chain(x, y, z, near.hindHoof, 1.5));
    const q = Math.max(0, h + 1.5);                                                                                                // the far legs lie deeper
    d = Math.min(d, chain(x, q, z, far.fore), chain(x, q, z, far.hind), chain(x, q, z, far.foreHoof), chain(x, q, z, far.hindHoof));
  }
  const ridge = clamp(y / 1.2);                                                                                                    // grooves between locks of hair
  if (x < -8) d = Math.min(d, chain(x, y, z, TAIL, 0.4) + 0.34 * ridge * Math.sin((x + z * 0.25) * 3.1));
  else if (z > 14) d = Math.min(d, chain(x, y, z, MANE, 0.9) + 0.36 * ridge * Math.sin((z - x * 0.45) * 2.7));
  if (y > 1) d -= 0.4 * soft((0.85 - Math.min(seg(x, z, 3.6, 12, 9.6, 16.4), seg(x, z, -3.6, 15.6, -11.4, 16.6))) / 0.45) * soft(y - 1);   // harness straps
  if (z > 15) d = Math.min(d, limb(x, y, z, SADDLE[0], SADDLE[1], 1.2), limb(x, y, z, SADDLE[2], SADDLE[3], 0.6));                // saddle, back and front
  return d + Math.max(0, 0.55 - MID - h);
}

// The sculpture never changes, so it is made once and kept
let made = null;
function sculpt(grain = 0.36) {
  if (!made) {
    const solid = Manifold.levelSet(([x, y, z]) => -field(x / S, z / S - MID, y / S) * S, { min: [-20.6 * S - 1, -0.6, -0.5], max: [19.6 * S, 30 * S, 8] }, grain).trimByPlane([0, 0, 1], 0);
    const { pos, tri } = toMesh(solid.decompose().sort((a, b) => b.volume() - a.volume())[0].simplify(0.015));
    made = { numProp: 3, vertProperties: pos, triVerts: tri };
  }
  return keep(new Manifold(new Mesh(made)));
}

// Horse and pole in one piece. On the bed: x forward, y up, z outwards. `pole` is the pole's outline, `up` the height of the lowest hoof on it.
export function rider(pole, thick, up) {
  const cloth = poly([[-4.8, 5.9], [4.4, 5.9], [5.2, 1.6], [4.4, 0], [3, -0.9], [1.6, 0], [0, -1.2], [-1.6, 0], [-3, -0.9], [-4.4, 0], [-5.4, 1.6]]).offset(-0.4, 'Round', 2, 16).offset(0.4, 'Round', 2, 16).translate(-0.4, 9.3);
  let horse = emboss(sculpt(), cloth.extrude(9).translate(0, 0, 4), [0, 0, 1], 0.6);
  horse = engrave(horse, cloth.offset(-0.75, 'Round', 2, 16).subtract(cloth.offset(-1.3, 'Round', 2, 16)).add(heart(1.8).translate(-0.4, 12)).extrude(9).translate(0, 0, 4), [0, 0, 1], 0.5);
  const at = pts => pts.map(([x, z]) => [x * S, z * S]);                                                                           // lines for the flat side, in sculpture units
  const back = add2([cloth.subtract(cloth.offset(-0.7, 'Round', 2, 16)), heart(1.7).translate(-0.4, 12), circle(0.5).translate(14.1 * S, 23.4 * S),
    line(at([[16.2, 22.4], [14.6, 19.8]]), 0.7), line(at([[11.6, 25], [14.8, 21]]), 0.7), ...[[11, 24.2, 8.2, 23.2], [9.8, 21.6, 6.4, 20.6], [7.8, 19.2, 4.6, 18.2]].map(([a, b, c, e]) => line(at([[a, b], [c, e]]), 0.7)),
    ...[[-12, 17.4, -14.6, 15.6], [-14.6, 17.4, -16.6, 13.6], [-16.4, 14.4, -17.6, 9.6]].map(([a, b, c, e]) => line(at([[a, b], [c, e]]), 0.7))]);
  return horse.subtract(back.extrude(0.9).translate(0, 0, -0.45)).translate(0, up, 0).add(lying(pole, thick));
}
