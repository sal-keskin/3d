// What round clocks share: a back that clicks in, a foot that holds the drum, and three ways to put it up (desk, wall, fridge).
// Same coordinates as in hands.js: x right, y up the dial, z out of the dial, dial surface at z = 0
import { Matrix4 } from 'three';
import { cyl, box, circle, poly, union } from './kit.js';
import { rect } from './shapes.js';
import { MAGNET, SCREW, SHOP, keyhole, magnetHole, magnetBought, screwBought, rounded } from './extras.js';

export const MOUNT = (value = 'desk') => ({ key: 'mount', label: 'Where it goes', options: [['desk', 'Desk'], ['wall', 'Wall'], ['magnet', 'Fridge']], value, group: 'Shape' });

// Back for a round case. `r` is the inside radius of the wall, the outside of the back lies at z = -deep, flush with the edge of the wall.
// It clicks into a groove with four springy tongues, turns freely, and carries the keyhole or the magnets. Prints flat, outside down
const LID = 2, TONGUE = [10.5, 1.2, 0.45], BUMP = 8.6;                                                             // plate, tongue (height, thickness, bump), height of the bump
export function roundBack(p, { r, deep, mount = p.mount, hole = null }) {
  const R = r - p.slide, turn = [45, 135, 225, 315], at = r - MAGNET.r - 4.5, spots = mount === 'magnet' ? [[0, at], [at, 0], [0, -at], [-at, 0]] : [];
  const bead = (extra, r0) => poly([[r0, BUMP - 1.4 - extra], [R + TONGUE[2] + extra, BUMP - extra * 0.5 - 0.3], [R + TONGUE[2] + extra, BUMP + extra * 0.5 + 0.3], [r0, BUMP + 1.4 + extra]]).revolve(128);
  const slice = poly([[0, 0], [2 * r, 2 * r * Math.tan(Math.PI / 12)], [2 * r, -2 * r * Math.tan(Math.PI / 12)]]), sector = turn.map(a => slice.rotate(a)).reduce((a, b) => a.add(b));
  const ring = circle(R).subtract(circle(R - TONGUE[1])).extrude(TONGUE[0]).add(bead(0, R - 0.6)).intersect(sector.extrude(TONGUE[0]));
  let solid = circle(R).extrude(LID).add(circle(R).subtract(circle(R - 2.4)).extrude(LID + 1)).subtract(sector.subtract(circle(R - 2.5)).extrude(LID).translate(0, 0, LID - 0.4).subtract(cyl(20, R - TONGUE[1] + 0.01).translate(0, 0, -5).subtract(cyl(20, R - 2.5).translate(0, 0, -5)))).add(ring);
  solid = solid.add(union([cyl(LID, R - 1).translate(0, 0, 0), ...spots.map(([x, y]) => cyl(MAGNET.t + 1, MAGNET.r + 2).translate(x, y, 0))]));
  const top = r - 13, cuts = [rounded(14, 5, 2).translate(0, -r + 1).extrude(LID + 1.6).translate(0, 0, -0.5)];                                                                        // notch for a coin or a fingernail
  if (mount === 'wall') cuts.push(keyhole().translate(0, top).extrude(20).translate(0, 0, -5));
  for (const [x, y] of spots) cuts.push(magnetHole(p.press).extrude(MAGNET.t + 0.05).translate(x, y, -0.05));
  if (hole) cuts.push(hole.extrude(20).translate(0, 0, -5));
  return { solid: solid.subtract(union(cuts)).translate(0, 0, -deep), groove: bead(0.15, R - 0.6).translate(0, 0, -deep), spots, screw: mount === 'wall' ? [0, top] : null, deep };
}
// Things to buy for the chosen way of hanging, placed in the back
export function mountBought(back, stand, out) {
  const at = (x, y, z) => () => stand().multiply(new Matrix4().makeTranslation(x, y, z));
  return [...back.spots.map(([x, y]) => magnetBought(at(x, y, -back.deep), out(-190))), ...(back.screw ? [screwBought(() => stand().multiply(new Matrix4().makeTranslation(...back.screw, -back.deep + 2)), [0, 0, 0])] : [])];
}
export const mountShopping = mount => mount === 'magnet' ? [SHOP.magnets(4), SHOP.grip] : mount === 'wall' ? [SHOP.screw] : [{ name: '4 clear rubber feet, 8 mm wide', detail: 'About 2 mm thick, self-adhesive', tr: '8 mm yapışkanlı silikon tampon', grams: 0.4 }];
export const mountStep = mount => mount === 'magnet' ? 'Glue the four magnets into the back. Check first with a second magnet that they all face the same way. Stick thin silicone over them, then put the clock on the fridge.'
  : mount === 'wall' ? 'Put the screw into the wall and leave its head 3 mm out. Hang the clock on it and turn it until the 12 is on top.' : 'Stick the four rubber feet under the foot and set the clock into it.';

// Foot for a drum of radius R and depth `deep` that leans back by `lean` degrees. Returned in desk coordinates, x = 0 in the middle, front edge at y = 0
export function footFor({ R, deep, lean = 12, width = R * 1.15, high = 14, lip = 3, tail = 12, gap = 0.3 }) {
  const a = lean * Math.PI / 180, sin = Math.sin(a), cos = Math.cos(a), low = 3.2, y0 = lip + 1.5, long = y0 + deep * cos + tail;
  const center = [0, y0 + (R + gap) * sin, low + (R + gap) * cos];
  const m = new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: sin, z: cos }, { x: 0, y: -cos, z: sin }).setPosition(...center);
  const slab = rounded(width, long, 4).translate(0, long / 2), solid = slab.offset(-0.6, 'Round', 2, 48).extrude(0.6).add(slab.extrude(high - 0.6).translate(0, 0, 0.6)).subtract(cyl(deep + 2 * gap, R + gap).translate(0, 0, -deep - gap).add(box(-200, 200, 2.6 - R, 200, -0.1, 60)).transform(m.elements));     // the front lip stays low, so no hand can touch it
  return { solid, stand: m, long, width, feet: [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([x, y]) => [x * (width / 2 - 8), y ? long - 8 : 8]) };
}
