// Support frame for the triangle clock. A golden triangle keeps its shape when it grows by the golden ratio, so the frame is the next step of the same triangle:
// its legs are as long as the clock is deep, and its foot is as deep as the clock is high along the slope. Two sides and two shelves, no screws.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, union, circle } from './kit.js';
import { rect, add2 } from './shapes.js';
import { MONITOR, monitorBought } from './extras.js';

const DEG = Math.PI / 180, LEAN = 18 * DEG, SIDE = 6, LEG = 8, BEAM = 12, PLATE = 2.4, RIB = 3, FEET = 1.2;
const YZ = new Matrix4().makeBasis({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }).elements;
const across = (cs, x0, x1) => cs.extrude(x1 - x0).translate(0, 0, x0).transform(YZ);                             // outline in (depth, height), from x0 to x1

export function goldenStep(p, { S, L, base, feet }) {
  const wide = L, high = base * Math.cos(LEAN), h = S / 2, half = h - SIDE, tight = p.press + 0.05, sin = Math.sin(LEAN), cos = Math.cos(LEAN);
  const outline = poly([[-wide / 2, 0], [wide / 2, 0], [base / 2, high], [-base / 2, high]]), leg = LEG / cos;
  const hole = poly([[-wide / 2 + leg + BEAM * Math.tan(LEAN), BEAM], [wide / 2 - leg - BEAM * Math.tan(LEAN), BEAM], [base / 2 - leg + BEAM * Math.tan(LEAN), high - BEAM], [-base / 2 + leg - BEAM * Math.tan(LEAN), high - BEAM]]).offset(-4, 'Round', 2, 48).offset(4, 'Round', 2, 48);
  // Every shelf ends in four flat tongues that go through the sides. Front and back are alike, so one side turned round is the other side, and both show their smooth face
  const topY = base / 2 - 14, rear = wide / 2 - 17.3, front = -rear, tongues = [[-topY, high - 9.5, 9.5], [topY, high - 9.5, 9.5], [front, 2.4, 7.5], [rear, 2.4, 7.5]];                         // they start on the print bed, so nothing hangs in the air
  const slot = add2(tongues.map(([y, z, tall], i) => rect(y - RIB / 2 - tight, y + RIB / 2 + tight, z - tight, i < 2 ? high + 1 : z + tall + tight)));
  const side = outline.offset(-2, 'Round', 2, 48).offset(2, 'Round', 2, 48).subtract(hole).subtract(slot);
  const NIP = 0.4, tongue = ([y, z, tall], i) => {                                                                   // the first layer always spreads a little, so tongues have no edge on that side. Their tips are slimmer
    const w = RIB / 2, [low, up] = i < 2 ? [0, NIP] : [NIP, 0], cut = rect(y - w, y + w, z + low, z + tall - up).add(rect(y - w + NIP, y + w - NIP, z, z + tall)).hull(), end = (g, x) => across(cut.offset(-g, 'Miter', 2), x, x + 0.01);
    return union([across(cut, -h + 1.4, h - 1.4), Manifold.hull([end(0, h - 1.41), end(0.25, h - 0.41)]), Manifold.hull([end(0, 1.4 - h), end(0.25, 0.4 - h)])]);
  };
  const rib = (y, z0, z1) => across(rect(y - RIB / 2, y + RIB / 2, z0, z1), -half + 0.15, half - 0.15), slab = (y0, y1, z0, z1) => across(rect(y0, y1, z0, z1), -half + 0.15, half - 0.15);

  const top = union([slab(-base / 2 + 3, base / 2 - 3, high - PLATE, high), rib(-topY, high - 11, high), rib(topY, high - 11, high), tongue(tongues[0], 0), tongue(tongues[1], 1)])
    .subtract(union(feet.map(([x, y]) => cyl(2, 4.4).translate(x, y - base / 2, high - 0.6))));
  // The lower shelf is a tray. In front, a sloping seat holds the monitor at the same angle as the dial
  const zP = 2.4, on = zP + PLATE, y0 = front + RIB / 2 + 0.3, t = MONITOR.d + 0.3, W = MONITOR.w / 2 + 0.3;
  const seat = poly([[y0 - 0.5, on - 1], [y0 - 0.5, on + t * sin + 0.2], [y0, on + t * sin + 0.2], [y0 + t * cos, on + 0.2], [y0 + t * cos + 26 * sin, on + 0.2 + 26 * cos], [y0 + t * cos + 26 * sin + 2, on + 0.2 + 26 * cos], [y0 + t * cos + 22, on - 1]]);
  const cheek = poly([[y0 - 0.5, on - 1], [y0 - 0.5, on + 8], [y0 + 6, on + 16], [y0 + t * cos + 5, on + 16], [y0 + t * cos + 10, on - 1]]);
  const low = union([slab(front - RIB / 2, rear + RIB / 2, zP, on), rib(front, zP, 11), rib(rear, zP, 11), tongue(tongues[2], 2), tongue(tongues[3], 3), across(seat, -W, -9), across(seat, 9, W), across(cheek, -W - 2, -W), across(cheek, W, W + 2)]);

  const lean = new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: sin, z: cos }, { x: 0, y: -cos, z: sin }), up = z => new Matrix4().makeTranslation(0, 0, FEET + z), same = q => q;
  const at = [0, y0 + 0.1, FEET + on + t * sin + 0.35];
  return {
    lift: FEET + high - 0.6, size: [S, wide, high],
    parts: [
      { id: 'side', name: 'Side of the frame', qty: 2, color: 'b', solid: side.extrude(SIDE), print: same },
      { id: 'top', name: 'Upper shelf', qty: 1, color: 'a', solid: top, print: q => q.rotate(180, 0, 0) },
      { id: 'low', name: 'Lower shelf with a seat for the monitor', qty: 1, color: 'b', solid: low, print: same },
    ],
    inst: [
      ...[-1, 1].map(a => ({ part: 'side', at: () => up(0).multiply(new Matrix4().makeRotationZ(a > 0 ? Math.PI : 0)).multiply(new Matrix4().makeTranslation(-h, 0, 0)).multiply(new Matrix4().fromArray(YZ)), away: [a * 45, 0, -70] })),
      { part: 'top', at: () => up(0), away: [0, 0, -50] }, { part: 'low', at: () => up(0), away: [0, 0, -90] },
    ],
    bought: [
      monitorBought(() => new Matrix4().makeTranslation(...at).multiply(lean).multiply(new Matrix4().makeTranslation(0, MONITOR.w / 2, 0)), [0, -70, -60]),
      ...[-1, 1].flatMap(a => [-1, 1].map(b => ({ kind: 'foot', r: 4, len: FEET, at: () => new Matrix4().makeTranslation(a * (h - 4), b * (wide / 2 - 9), 0), away: [a * 45, 0, -70] }))),
    ],
    steps: ['For the frame, push the four tongues of the lower shelf into the two sides. Then drop the upper shelf into the open slots on top. When all sits straight, let a drop of glue run into each slot.', 'Stick four rubber feet under the legs, level with the outside. Set the clock on top so its own feet drop into the four dimples.', 'Take the back cover off the monitor, put its battery in and close it again. Lean the monitor into its seat. To take it out, tip it forward over the low edge.'],
  };
}
