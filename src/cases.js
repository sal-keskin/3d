// A foot that holds a round case on a desk. Same coordinates as in hands.js: x right, y up the dial, z out of the dial, dial surface at z = 0
import { Matrix4 } from 'three';
import { cyl, box } from './kit.js';
import { rounded } from './extras.js';

// Foot for a drum of radius R and depth `deep` that leans back by `lean` degrees. Returned in desk coordinates, x = 0 in the middle, front edge at y = 0.
// The back edge of a leaning drum is its lowest point, so `floor` mm of plastic are counted from there; the sides reach `grip` mm up the drum
export function footFor({ R, deep, lean = 12, width = R * 1.15, floor = 2, grip = 11, lip = 3, tail = 12, gap = 0.3 }) {
  const a = lean * Math.PI / 180, sin = Math.sin(a), cos = Math.cos(a), low = floor + (deep + gap) * sin, high = low + grip, y0 = lip + 1.5, long = y0 + deep * cos + tail;
  const center = [0, y0 + (R + gap) * sin, low + (R + gap) * cos];
  const m = new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: sin, z: cos }, { x: 0, y: -cos, z: sin }).setPosition(...center);
  const slab = rounded(width, long, 4).translate(0, long / 2), solid = slab.offset(-0.6, 'Round', 2, 48).extrude(0.6).add(slab.extrude(high - 0.6).translate(0, 0, 0.6)).subtract(cyl(deep + 2 * gap, R + gap).translate(0, 0, -deep - gap).add(box(-200, 200, 2.6 - R, 200, -0.1, 60)).transform(m.elements));     // the front lip stays low, so no hand can touch it
  return { solid, stand: m, long, width, feet: [[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([x, y]) => [x * (width / 2 - 8), y ? long - 8 : 8]) };
}
