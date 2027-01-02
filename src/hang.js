// One screw carries a wall clock. Same coordinates as in hands.js: x right, y up the dial, z out of the dial. The wall of the room is at z = -deep.
// The head of the screw goes in through a wide hole above the movement, then the clock slides down and the screw stands in a narrow slot.
// The sides of the hole run together at the top, so the clock finds its middle by itself when it is lowered.
import { Manifold, circle, union } from './kit.js';
import { rect, add2 } from './shapes.js';
import { MOVEMENT } from './hands.js';
import { SCREW } from './extras.js';

const HOLE = SCREW.head + 0.45, SLOT = SCREW.r + 0.25, EASE = 2, SLIDE = 6;
export const HOOK = { plate: 2.4, room: 6, side: HOLE + EASE + 3.2, first: MOVEMENT.w / 2 + 2.4 + HOLE };         // thickness of the plate with the hole, free depth in front of it, half its width, lowest place for the hole
// deep   distance from the dial surface to the wall
// x      where the screw sits. A clock that is heavier on one side hangs straight only with the screw above its center of mass
// enter  height of the wide hole above the shaft. The screw rests 6 mm higher, and the plate needs 5 mm more above that
// print  'up': the back of this part lies on the print bed. plate = a flat piece at the very back, keep `room` mm free in front of it
//        'down': the front lies on the bed and the back is printed last. plate grows out of a wall whose inner face is at y = `wall` (at least rest + 3, at most about 12 mm above the hole), under 45 degrees
//        Neither needs support
// Add `plate` to the part and subtract `cut`
export function hook({ deep, x = 0, enter = HOOK.first, print = 'up', wall }) {
  const rest = enter + SLIDE, low = enter - (print === 'up' ? HOLE + 2 : 1.5), back = -deep, wide = y => add2([-EASE, EASE].map(e => circle(HOLE).translate(e, y))).hull();
  const way = r => wide(enter).add(circle(r).translate(0, rest)).hull(), head = wide(enter).add(circle(HOLE).translate(0, rest)).hull();
  const thin = (cs, z) => cs.extrude(0.01).translate(0, 0, z);
  let plate, cut;
  if (print === 'up') { plate = rect(-HOOK.side, HOOK.side, low, rest + 5).extrude(HOOK.plate).translate(0, 0, back); cut = way(SLOT).extrude(HOOK.plate + 2).translate(0, 0, back - 1); }
  else {                                                                                                           // with the back up the plate would be a wide roof: it grows out of a wall instead
    const y1 = wall ?? rest + 5, tall = y1 - low; if (HOOK.plate + tall > deep - 1) throw new Error(`hook: a 45 degree slope of ${tall.toFixed(1)} mm does not fit into ${deep.toFixed(1)} mm`);
    plate = Manifold.hull([rect(-HOOK.side, HOOK.side, low, y1 + 0.5).extrude(HOOK.plate).translate(0, 0, back), rect(-HOOK.side, HOOK.side, y1, y1 + 0.5).extrude(HOOK.plate + tall).translate(0, 0, back)]);
    // From inside to outside: room for the head, a 45 degree cone under it, 0.8 mm of straight slot. Nothing has to bridge, and the wide hole is open downwards
    const open = rect(-HOLE - EASE, HOLE + EASE, low - 1, enter), cone = back + 0.8 + HOLE - SLOT;
    cut = union([way(SLOT).extrude(1.81).translate(0, 0, back - 1), Manifold.hull([thin(way(SLOT), back + 0.8), thin(head, cone - 0.01)]), head.extrude(HOOK.room).translate(0, 0, cone - 0.01), open.extrude(HOOK.room + 5).translate(0, 0, back - 1)]);
  }
  return { plate: plate.translate(x, 0, 0), cut: cut.translate(x, 0, 0), rest, enter, x };
}
// Four low bars around the movement: it drops in between them and cannot turn while its nut is tightened
export const seat = (wall, tall = 3) => add2([0, 90, 180, 270].map(a => rect(-9, 9, MOVEMENT.w / 2 + 0.6, MOVEMENT.w / 2 + 2.2).rotate(a))).extrude(tall + 0.1).translate(0, 0, -wall - tall);
// Gravity point of the fixed parts seen from the front, to choose x for hook()
export function middle(solids) {
  let m = 0, mx = 0, my = 0;
  for (const s of solids) { const { vertProperties: P, triVerts: T, numProp: n } = s.getMesh(); for (let t = 0; t < T.length; t += 3) { const [A, B, C] = [0, 1, 2].map(j => [0, 1, 2].map(c => P[T[t + j] * n + c])), d = (A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6; m += d; mx += d * (A[0] + B[0] + C[0]) / 4; my += d * (A[1] + B[1] + C[1]) / 4; } }
  return { grams: m / 1000, x: mx / m, y: my / m };
}
