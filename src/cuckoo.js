// Cuckoo house: a wooden house on the wall. The cuckoo has left it and flies one round a minute as the second hand, and the
// Mi monitor has moved in behind the attic window. The house hangs on its own gable: the screw slides up between the two slopes until
// it sits in the corner, so the clock finds its upright place by itself. The roof slides on from behind, and the carved board in front locks it.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, union, box, sideY } from './kit.js';
import { rect, add2, pair, heart } from './shapes.js';
import { MONITOR, SCREW, SHOP, rounded, monitorBought, screwBought } from './extras.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, handSet, handInst, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';

export const cuckoo = {
  id: 'cuckoo', family: 'clock',
  title: 'Cuckoo house', tab: 'Cuckoo',
  tagline: 'The cuckoo is out. It flies one silent round a minute, and a smiling monitor has moved into its attic.',
  colors: [['House', '#a93c2a'], ['Roof', '#2a2d30'], ['Trim, hands and bird', '#f4f0e4']],
  palettes: [['Falun', ['#a93c2a', '#2a2d30', '#f4f0e4']], ['Pine', ['#35523f', '#b4532f', '#f4f0e4']], ['Snow', ['#f4f0e4', '#a93c2a', '#2a2d30']]],
  params: [
    { key: 'mount', label: 'Where it goes', options: [['wall', 'Wall'], ['desk', 'Desk']], value: 'wall', group: 'Shape' },
    { key: 'monitor', label: 'Attic window', options: [['mi', 'Mi monitor'], ['none', 'Open doors']], value: 'mi', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Guguklu saat',
    parts: { ...HAND_WORDS, second: ['Kuşlu saniye ibresi', { layer: 0.12 }], house: 'Ev gövdesi', dial: 'Kadran plakası (12 işaretli, laleli)', window: 'Termometre yuvalı pencere', doors: 'Küçük kapılı pencere', room: 'Kapılı pencerenin arka bölmesi', roof: 'Kiremitli çatı', lace: 'Oymalı çatı süsü', base: 'Taş desenli raylı kaide' },
    notes: ['Ev gövdesinin ve oymalı çatı süsünün ön yüzü tablaya bakıyor. En çok o yüzler görünecek, bu yüzden temiz ve dokulu (textured) PEI tabla kullanın.', 'Çatı, arka kenarının üzerinde dik basılıyor. Kiremitler yan duvarlarda kaldığı için destek gerekmiyor.', 'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.', 'Akrep ve yelkovanların hepsini aynı anda basın, küçük parçalar arada soğusun.'],
    checks: p => [HAND_CHECK, 'Kadran plakasındaki işaretler ve laleler, arkadan elle bastırınca ev gövdesinin yarıklarına girmeli.', p.monitor === 'mi' ? 'Pencere, önden bastırınca ev gövdesine tık sesiyle oturmalı. Arkasındaki ince dilleri kırmayın.' : 'Arka bölme, kapılı pencerenin açıklığına arkadan elle ve sıkıca geçmeli. Pencerenin küçük kapılarını kırmayın.', 'Çatı, ev gövdesinin üstündeki iki çıkıntı boyunca arkadan öne kaymalı ve sonunda tık sesiyle oturmalı.', 'Oymalı çatı süsünün arkasındaki dört dil, elle bastırınca çatının ön kenarındaki yarıklara girmeli.', ...(p.mount === 'desk' ? ['Ev gövdesi, kaidenin iki rayında geriye doğru kaymalı ve sonunda tık sesiyle oturmalı.'] : []), 'Kuşun gagası, kanatları ve ince kolu kırılmadan gelsin. Lütfen kuşlu saniye ibresini küçük ve ayrı bir kutuya koyun.'],
  },
};

const S2 = Math.SQRT2, W = 70, B = 60, TOP = 149, SIDE = 2.2, FACE = 2, DISC = 1.2, WALL = FACE + DISC, DEEP = 28;                       // half width, base and ridge measured from the middle of the dial, wall thickness, front, plate behind it, depth
const OUT = 12, SLOPE = 110, SLAB = 5.8, EDGE = 3.2, LACE = 2.2, TILE = 10, CAP = 1.9;                                                   // how far the roof stands out in front, length and thickness of a roof side, inner part that carries the lace, thickness of the lace, size of a shingle, height of the ridge
const WIN = 84, HALF = 25, TUBE = MONITOR.pocket / 2 + 1.5, RIM = 10.5, PROUD = 2.2, SILL = [54.8, 58.8];                                   // window: middle, half width of its face and of the box behind it, depth of the red collar around the box, how far the face stands out; sill
const RIB = [55, 4, 2.6], STOP = 3, RAIL = [42, 2.7, 4, 2.7];                                                                          // ribs that carry the roof: place on the slope, width, height; how far they end before the back; rails of the base: place, half width below and above, height
const FRONT = 28, REAR = 16, STONE = 8, FEET = 2;                                                                                       // base for the desk: how far it reaches in front and behind, height, rubber feet
const slab = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0), both = s => s.add(s.mirror([1, 0, 0]));
// A point on the right roof side: s along the slope from the ridge, n away from it (n = 0 is the outside of the house)
const at = (s, n) => [(s + n) / S2, TOP + (n - s) / S2], band = (s0, s1, n0, n1) => poly([at(s0, n0), at(s1, n0), at(s1, n1), at(s0, n1)]);
const chevron = (n0, n1, s = SLOPE) => pair(band(-40, s, n0, n1).intersect(rect(0, 300, -300, 300)));
// Smooth closed line through some points
const spline = (q, n = 7) => poly(q.flatMap((b, i) => { const a = q.at(i - 1), c = q[(i + 1) % q.length], d = q[(i + 2) % q.length]; return Array.from({ length: n }, (_, k) => { const t = k / n; return [0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)); }); }));
const leaf = (l, w) => { const r = (l * l / 4 + w * w / 4) / w; return circle(r).translate(r - w / 2, l / 2).intersect(circle(r).translate(w / 2 - r, l / 2)); };   // pointed at both ends, from the origin up
const egg = k => spline([[0, 7], [3, 5.2], [5, 1.4], [5, -2], [3, -4.8], [0, -5.8], [-3, -4.8], [-5, -2], [-5, 1.4], [-3, 5.2]].map(q => q.map(v => v * k)));
// How much a solid pulls to the top (y times volume), for the counterweight of the second hand
const pull = solid => { const { vertProperties: v, triVerts: t, numProp: n } = solid.getMesh(); let sum = 0; for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => { const j = t[i + k] * n; return [v[j], v[j + 1], v[j + 2]]; }); sum += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) * (a[1] + b[1] + c[1]) / 24; } return sum; };

let grown = 0;                                                                                                                         // size of the egg, worked out once
// The second hand: the bird on a thin arm, and on the other side the egg it left behind, just heavy enough to keep the balance
function flight() {
  const body = spline([[15, 0.3], [11.4, 1.9], [8.6, 3.4], [5, 3.1], [-1, 2.2], [-8, 0.9], [-16.5, 1.9], [-18, -0.4], [-16.2, -2.6], [-8, -2.4], [0, -3.8], [6, -3.1], [10, -1.2]]);
  const up = spline([[5.5, 1.5], [3.4, 5.4], [-1, 8.4], [-8.4, 9.8], [-7, 7.6], [-7.8, 5.9], [-5.6, 4.7], [-5.2, 3], [-2, 1]]), low = spline([[4, -2], [1.6, -5.6], [-2.6, -8], [-8, -8.8], [-6.4, -6.6], [-6.8, -5.2], [-4.2, -4.4], [-3.4, -2]]);
  const shape = add2([body, up, low]).subtract(circle(0.75).translate(9.1, 1.1)), tilt = pull(shape.extrude(1).rotate(0, 0, 90)) / shape.area(), place = q => q.scale(0.8).translate(-tilt * 0.8, 43.8), bird = place(shape), relief = place(add2([up, low].map(q => q.subtract(body).offset(-0.55, 'Round', 2, 24))).add(body.offset(-0.55, 'Round', 2, 24).subtract(circle(1.2).translate(9.1, 1.1))));
  const flat = bird.add(poly([[-1.1, HUB.second], [1.1, HUB.second], [0.6, 41], [-0.6, 41]])), arm = poly([[-0.6, HUB.second], [0.6, HUB.second], [0.4, 40.5], [-0.4, 40.5]]);
  const front = slab(flat, 0, 0.6).add(slab(arm, 0.59, 1.2)).add(slab(relief, 0.59, 1.2)), load = pull(front);
  let k = grown || 0.9, back; for (let i = 0; i < (grown ? 1 : 12); i++) { const dome = Array.from({ length: 9 }, (_, j) => { const a = j / 8 * 1.35; return slab(egg(k * Math.cos(a)).translate(0, -25), 0.8 + 2.2 * Math.sin(a), 0.81 + 2.2 * Math.sin(a)); }); back = union([slab(rect(-1.2, 1.2, -22, -HUB.second), 0, 1.2), Manifold.hull([slab(egg(k * 0.94).translate(0, -25), 0, 0.01), ...dome])]); if (!grown) k *= (load / -pull(back)) ** 0.33; }
  grown = k;
  return { flat: flat.add(back.slice(0.4)), solid: front.add(back) };
}

export function buildCuckoo(p) {
  const desk = p.mount === 'desk', mi = p.monitor === 'mi', loose = p.slide;
  const outline = poly([[-W, -B], [W, -B], [W, TOP - W], [0, TOP], [-W, TOP - W]]), inner = n => outline.offset(-n, 'Miter', 3);

  // White things on the front. Each comes through its own slot from behind and stands out as far as it likes
  const marks = add2(Array.from({ length: 12 }, (_, i) => rect(-1.5, 1.5, i % 3 ? 40.5 : 36, 46).rotate(-30 * i))), sill = rect(-28, 28, ...SILL), brackets = pair(poly([[18, 55.5], [18, 50.8], [19, 49.8], [21, 49.8], [22, 50.8], [22, 55.5]]));
  const flower = add2([rect(-0.8, 0.8, 0, 17), ...[-1, 1].map(a => leaf(14, 3.8).rotate(-36 * a).translate(0, 0.4)), poly([[0, 14.6], [2.8, 15.6], [4.4, 18.4], [4.4, 24], [2.3, 21.6], [0, 25], [-2.3, 21.6], [-4.4, 24], [-4.4, 18.4], [-2.8, 15.6]])]), flowers = pair(flower.translate(54, 0.4 + SIDE + 0.3 - B));

  // House ----------------------------------------------------------------------------------------------------------------------------
  const vee = poly([[-0.65, 0.05], [0.65, 0.05], [0, -0.6]]).extrude(260).rotate(90, 0, 0).translate(0, 200, 0);
  const laps = union([...Array.from({ length: 14 }, (_, i) => vee.translate(i * 10 - 65, 0, 0)), ...[7, 14, 21].flatMap(z => [-1, 1].map(a => vee.rotate(0, a * 90, 0).translate(a * W, 0, -z)))]);
  const calm = add2([marks, sill, brackets, flowers, circle(8), rounded(2 * HALF, 2 * HALF, 2).translate(0, WIN), heart(5.2).translate(0, 118.6)]).offset(3, 'Round', 2, 24).offset(-1.2, 'Round', 2, 24);   // the grooves stop just before every white shape, else thin slivers stay between them
  const shell = Manifold.hull([slab(inner(0.6), -0.01, 0), slab(outline, -0.61, -0.6), slab(outline, -DEEP, -DEEP + 0.01)]);
  // The screw rests in the corner of this lip, its head behind it
  const thick = 1, reach = SIDE + 2.6, hookY = TOP - (reach + SCREW.r) * S2, lipCut = slab(inner(reach), -DEEP - 1, -DEEP + thick + 0.01).add(Manifold.hull([slab(inner(reach), -DEEP + thick, -DEEP + thick + 0.01), slab(inner(SIDE), -DEEP + thick + 2.6, -DEEP + thick + 2.61)]));
  const lip = slab(inner(1).intersect(poly([[0, TOP], [-26, TOP - 26], [-20, TOP - 32], [20, TOP - 32], [26, TOP - 26]])), -DEEP, -DEEP + thick + 2.6).subtract(lipCut).subtract(cyl(8, SCREW.head + 0.45).translate(0, hookY, -DEEP + SCREW.out - 0.4));
  // Two ribs carry the roof. They point in different directions, so it can only move straight along them: on from behind, until it stops at their ends with a click
  const half = RIB[1] / 2, ribAt = (n0, n1, g = 0) => band(RIB[0] - half - g, RIB[0] + half + g, n0, n1), rib = slab(ribAt(-1, RIB[2]), -DEEP + STOP, 0);
  const bump = grow => Manifold.hull([slab(ribAt(1, RIB[2], grow), -6 - grow, -4 + grow), slab(ribAt(1, RIB[2] + 0.3 + loose + grow, grow), -5.4 - grow, -4.6 + grow)]);
  // Window: a hole with a deep collar, open on top so the monitor gets its air
  const square = (h, r) => rounded(2 * h, 2 * h, r).translate(0, WIN), hole = square(TUBE + loose, 4), collar = slab(square(TUBE + loose + 1.8, 5.8).intersect(rect(-50, 50, SILL[1] + 0.2, 200)).subtract(rect(-8.5, 8.5, WIN, 200)), -RIM, -FACE + 0.1);
  // Rails under the floor for the base: their roof is a springy tongue with a bump
  const railCut = poly([[-RAIL[1], -1], [-RAIL[1], 0], [-RAIL[2], RAIL[3]], [RAIL[2], RAIL[3]], [RAIL[1], 0], [RAIL[1], -1]]).offset(loose + 0.05, 'Miter', 3), under = RAIL[3] + loose + 0.05;
  const boss = rect(-8.4, 8.4, 0.5, under + 1.4), nib = Manifold.hull([slab(rect(-3, 3, under - 0.01, under + 0.5), -DEEP + 1.9, -DEEP + 4.1), slab(rect(-3, 3, RAIL[3] - 0.35, under), -DEEP + 2.6, -DEEP + 3.4)]);
  const seat = [-1, 1].map(a => slab(boss, -DEEP, -FACE + 0.1).translate(a * RAIL[0], -B, 0)), track = [-1, 1].map(a => slab(railCut, -DEEP - 1, -FACE).add(slab(rect(-RAIL[2] - 1.5, -RAIL[2] - 0.5, under - 0.3, 9), -DEEP - 1, -DEEP + 15)).add(slab(rect(RAIL[2] + 0.5, RAIL[2] + 1.5, under - 0.3, 9), -DEEP - 1, -DEEP + 15)).translate(a * RAIL[0], -B, 0));
  const vents = add2([-24, -16, -8, 0, 8, 16, 24].map(x => rounded(3.4, 15, 1.6).translate(x, -14.5))).extrude(20).rotate(90, 0, 0).translate(0, -B + 10, 0);
  const house = shell.subtract(slab(inner(SIDE), -DEEP - 1, -FACE)).add(union([lip, collar, both(rib), both(bump(0)), ...seat]))
    .subtract(union([laps.subtract(slab(calm, -1, 1)), slab(hole, -DEEP, 1), slab(pair(rect(TUBE - 2, TUBE + loose + 0.8, WIN - 5.5, WIN + 5.5)), -DEEP, -FACE - 0.4), slab(add2([marks, sill, brackets, flowers]).offset(loose, 'Miter', 2), -FACE - 1, 1), slab(heart(5.2).translate(0, 118.6), -FACE - 1, 1), shaftHole(-FACE - 1, 1), vents, ...track]))
    .add(union([-1, 1].map(a => nib.translate(a * RAIL[0], -B, 0))));

  // Plate behind the front: marks, tulips and the sill come through it. The movement clamps it --------------------------------------------------------
  const plate = add2([circle(48), rect(-20, 20, 30, SILL[1] - 0.1), rect(-28.5, 28.5, 49.5, SILL[1] - 0.1).offset(-2, 'Round', 2, 24).offset(2, 'Round', 2, 24), pair(poly([[20, -44], [38, -24], [60, -30.4], [63.5, -36], [63.5, -57.5], [51.2, -57.5], [51.2, -55], [44, -53]]))]);
  const dial = union([slab(plate, -WALL, -FACE - 0.05), slab(marks.add(flowers), -WALL, 0.6), slab(sill, -WALL, 4), slab(brackets, -WALL, 2.4)]).subtract(collarHole(-WALL - 1, 0));

  // Window for the monitor, goes in from the front and prints on its face. Tongues left and right hold the monitor, tongues above and below hold the window in the collar.
  // A pad on these almost touches the monitor, so with the monitor inside they cannot bend any more. Behind the clips the collar is thinner: room to bend
  const mz = PROUD - 1.25, back = mz - MONITOR.d, hall = MONITOR.pocket / 2, end = back - 2, about = (q, a) => q.translate(0, -WIN, 0).rotate(0, 0, a).translate(0, WIN, 0);
  const strip = (q, w) => q.extrude(w).rotate(90, 0, 0).translate(0, w / 2 + WIN, 0), grab = [hall - 0.8, back - 0.05];                        // a profile in (x, z), w wide, at the right side of the window
  const clip = strip(poly([[hall, 0], [hall, grab[1] + 0.25], [grab[0], grab[1] - 0.6], [grab[0], grab[1] - 1], [hall, end], [hall + 1.2, end], [hall + 1.2, 0]]), 9);
  const barb = strip(poly([[TUBE, 0], [TUBE, -RIM - 0.05 + loose], [TUBE + loose + 0.45, -RIM - 0.5], [TUBE + loose + 0.45, -RIM - 0.9], [TUBE - 0.3, -RIM - 1.8], [hall, -RIM - 1.8], [hall, -RIM + 0.8], [TUBE - 1.2, -RIM + 1.2], [TUBE - 1.2, 0]]), 9);
  const joinery = r => square(22.7, 1.8).subtract(square(22, 1.8)).add(add2([45, 135, 225, 315].map(a => rect(r * S2, HALF * S2, -0.35, 0.35).rotate(a).translate(0, WIN))));                       // fine lines that make the face look like a frame of four boards
  const slits = union([...[0, 180].map(a => about(strip(rect(hall - 1, TUBE + 1, -30, -1.5), 14), a)), ...[90, 270].flatMap(a => [-13, 13].map(x => about(strip(rect(hall - 1, TUBE + 1, -30, -1.5), 11).translate(0, x, 0), a))), box(-8.5, 8.5, WIN, 200, -30, -1.5)]);
  const window_ = slab(square(TUBE, 4).subtract(square(hall, 3.5)), end, 0.1).subtract(slits).add(union([...[0, 180].map(a => about(clip, a)), ...[90, 270].flatMap(a => [-13, 13].map(x => about(barb.translate(0, x, 0), a)))]))
    .add(Manifold.hull([slab(square(HALF, 2), 0, PROUD - 0.5), slab(square(HALF - 0.5, 1.5), PROUD - 0.01, PROUD)]).subtract(union([slab(square(hall, 3.5), -1, PROUD - 1.2), slab(square(19.5, 2.5), -1, 5), slab(joinery(19.5), PROUD - 0.4, 5)])));

  // Without a monitor: two little doors stand open, and behind them it is dark. The little room is pushed into the opening from behind, so the house is held between the two
  const dw = 12, dh = 24, dy = WIN - 19, hatch = poly([[-dw, dy], [dw, dy], [dw, dy + dh], [0, dy + dh + dw * 0.7], [-dw, dy + dh]]);
  const door = poly([[0, 0], [dw - 0.3, 0], [dw - 0.3, dh + (dw - 0.3) * 0.7], [0, dh]]).subtract(heart(3.3).translate(dw / 2, 17)).extrude(1.4).rotate(0, -128, 0).translate(-dw, dy, 1.4);
  const nest = [[0, 0.6], [-5.8, -0.4], [5.8, -0.4]].map(([x, y]) => egg(0.86).translate(x, dy + 2.6 + y).intersect(rect(-20, 20, dy - 1, 200))), eggs = nest.map((q, i) => i ? slab(q.subtract(nest[0].offset(0.55, 'Round', 2, 24)), -FACE, -0.4) : slab(q, -FACE, 0.6));     // a dark line round the front egg keeps the three apart
  const doors = union([slab(square(TUBE, 4), -FACE, 0.01), Manifold.hull([slab(square(TUBE, 4), 0, 0.01), slab(square(TUBE + 0.95, 3), 0.95, PROUD - 0.4)])]).subtract(slab(hatch.add(joinery(20)), PROUD - 0.8, 5)).subtract(slab(hatch, -FACE - 1, 5)).add(union([...eggs, both(door)]));
  const inHatch = hatch.offset(-p.press, 'Miter', 3).subtract(hatch.offset(-1.3, 'Miter', 3)).subtract(rect(-10.4, 10.4, dy - 3, dy + 10)), pinch = add2([[-dw, dy + 12], [-dw, dy + 21], [dw, dy + 12], [dw, dy + 21]].map(([x, y]) => circle(0.4).translate(x - 0.26 * Math.sign(x), y)));
  const room = union([slab(square(TUBE + 1.4, 4), -RIM - 1.6, -RIM - 0.05), slab(hatch.offset(1.4, 'Miter', 3), -RIM - 1, -FACE - 0.1), slab(inHatch, -FACE - 0.2, 1), slab(pinch, -FACE - 0.1, 0.4)]).subtract(slab(hatch.offset(-1.3, 'Miter', 3), -RIM, 5));

  // Roof: stands on its back edge on the print bed, so the shingles are walls -----------------------------------------------------------------
  const tongue = circle(TILE / 2 - 0.3).translate(0, TILE / 2).add(rect(-TILE / 2 + 0.3, TILE / 2 - 0.3, -3, TILE / 2)), one = Manifold.hull([slab(tongue, -1.4, 0.1), slab(tongue.offset(-0.9, 'Round', 2, 24), 0.99, 1)]).translate(0, 0, -0.9).rotate(6.8, 0, 0);       // its lower end stands out, its upper end hides under the row above
  const slope = new Matrix4().makeBasis({ x: 0, y: 0, z: 1 }, { x: 1 / S2, y: -1 / S2, z: 0 }, { x: 1 / S2, y: 1 / S2, z: 0 }).setPosition(...at(0, SLAB), -DEEP), long = DEEP + OUT;
  const shingles = union(Array.from({ length: SLOPE / TILE }, (_, r) => Array.from({ length: 5 }, (_, k) => one.translate(k * TILE + (r % 2 ? 0 : TILE / 2), r * TILE, 0))).flat()).intersect(box(0, long, -4, SLOPE, -2, 4)).transform(slope.elements);
  const ridge = chevron(SLAB - 1, SLAB + CAP, 7).offset(-0.8, 'Round', 2, 32).offset(0.8, 'Round', 2, 32);
  const spots = [[20, 46], [66, 94]], inlay = EDGE - 1.6 - 2 * p.press, slots = union(spots.map(([a, b]) => slab(band(a - 0.3, b + 0.3, inlay, EDGE), OUT - LACE - 5, OUT)));
  const roof = union([slab(chevron(loose, SLAB), -DEEP, OUT), both(shingles), slab(ridge, -DEEP, OUT)]).subtract(union([slab(chevron(-60, EDGE), OUT - LACE - 0.05, OUT + 1), both(slab(ribAt(-1, RIB[2] + loose + 0.05, loose + 0.05), -DEEP + STOP - loose, OUT + 1)), both(slab(ribAt(-1, RIB[2] + 0.4 + 2 * loose, loose + 0.05), -3, OUT + 1)), both(bump(0.12)), both(slots)]));

  // Carved board for the front of the roof. Four tongues go into slots in the roof, thin ribs make them tight -------------------------------------------
  const n0 = -4, first = 18.4, count = 9, step = (SLOPE - 5.2 - first) / (count - 1), beads = Array.from({ length: count }, (_, i) => first + i * step);
  const swag = band(-40, SLOPE, n0, EDGE - p.press).intersect(rect(0, 200, -200, 400)).add(add2(beads.map(s => circle(step / 2 - 0.35).translate(...at(s, n0))))).subtract(add2(beads.map(s => circle(1.4).translate(...at(s, n0 - 0.5)))));
  const drop = spline([[0, 8], [5, 4], [6.6, -1], [4, -5.4], [1.4, -7.4], [0, -10], [-1.4, -7.4], [-4, -5.4], [-6.6, -1], [-5, 4]]).translate(0, 139.4), carved = pair(swag).add(drop).subtract(heart(3.5).translate(0, 138.6));
  const teeth = union(spots.flatMap(([a, b]) => { const n1 = EDGE - p.press; return [Manifold.hull([slab(band(a, b, n1 - 1.6, n1), -0.1, 3.8), slab(band(a + 0.6, b - 0.6, n1 - 1.3, n1 - 0.3), 4.5, 4.51)]), ...[a + 5, (a + b) / 2, b - 5].map(s => slab(band(s - 0.4, s + 0.4, n1 - 1.85, n1 - 1.5), 0, 3.4))]; }));
  const lace = slab(carved, OUT - LACE, OUT).add(both(teeth.mirror([0, 0, 1]).translate(0, 0, OUT - LACE)));

  // Base for the desk, drawn as it stands: the front of the house at y = 0. The house slides on from the front and clicks -------------------------------------
  const wide = 2 * W + 16, deepB = FRONT + DEEP + REAR, top = rounded(wide, deepB, 5).translate(0, deepB / 2 - FRONT);
  const joint = (x0, x1, y0, y1) => Manifold.hull([box(x0 - (x0 === x1 ? 0.6 : 0), x1 + (x0 === x1 ? 0.6 : 0), y0 - (y0 === y1 ? 0.6 : 0), y1 + (y0 === y1 ? 0.6 : 0), STONE, STONE + 0.1), box(x0 - 0.02, x1 + 0.02, y0 - 0.02, y1 + 0.02, STONE - 0.6, STONE)]);
  const paving = union([joint(-100, 100, -12, -12), ...[-52, -26, 0, 26, 52].map(x => joint(x, x, -40, -12)), ...[-65, -39, -13, 13, 39, 65].map(x => joint(x, x, -12, 1))]);
  const railOn = [-1, 1].map(a => sideY(poly([[-RAIL[1], -1], [-RAIL[1], 0], [-RAIL[2], RAIL[3]], [RAIL[2], RAIL[3]], [RAIL[1], 0], [RAIL[1], -1]]), FACE + 0.3, DEEP).subtract(union([Manifold.hull([box(-9, 9, DEEP - 4.2, DEEP - 1.8, RAIL[3], RAIL[3] + 0.01), box(-9, 9, DEEP - 3.6, DEEP - 2.4, RAIL[3] - 0.6, RAIL[3])]), Manifold.hull([box(-9, 9, FACE, FACE + 0.3, RAIL[3] - 1.2, 9), box(-9, 9, FACE, FACE + 1.5, RAIL[3], 9)])])).translate(a * RAIL[0], 0, STONE));
  const base = desk ? Manifold.hull([slab(top.offset(-0.6, 'Round', 2, 48), 0, 0.01), slab(top, 0.6, STONE - 1.2), slab(top.offset(-1.2, 'Round', 2, 48), STONE - 0.01, STONE)]).subtract(paving).add(union(railOn)) : null, feet = [-1, 1].flatMap(a => [-FRONT + 8, DEEP + REAR - 8].map(y => [a * (wide / 2 - 9), y]));

  // Hands ----------------------------------------------------------------------------------------------------------------------------------
  const fly = flight(), blade = heart(7.8).rotate(180).translate(0, 24.2).add(poly([[-1.8, 29], [1.8, 29], [0.7, 35], [-0.7, 35]])).subtract(heart(4).rotate(180).translate(0, 24.7)), spear = poly([[-2.2, HUB.minute], [2.2, HUB.minute], [1.1, 33], [-1.1, 33]]).add(leaf(18, 4.6).translate(0, 28.5)).intersect(rect(-9, 9, 0, 45.6));
  const hands = handSet(p, { wall: WALL, hour: { shape: rect(-2.2, 2.2, HUB.hour, 20).add(blade), color: 'c' }, minute: { shape: spear, color: 'c' }, second: { shape: fly.flat, color: 'c', bar: 0.6 } });
  const second = hands.parts.find(q => q.id === 'second'); second.solid = second.solid.add(fly.solid.translate(0, 0, hands.low[2]).subtract(cyl(60, HUB.second + 0.5)));

  // Where everything goes -------------------------------------------------------------------------------------------------------------------
  const lift = desk ? STONE + FEET : 0, stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, B + lift), out = (k, z = 0) => [0, -k, z], still = () => stand.clone(), on = (x, y, z) => () => stand.clone().multiply(new Matrix4().makeTranslation(x, y, z)), same = q => q;
  const parts = [
    { id: 'house', name: 'House', qty: 1, color: 'a', solid: house, print: q => q.rotate(180, 0, 0), note: 'Prints on its face' },
    { id: 'dial', name: 'Plate with marks and tulips', qty: 1, color: 'c', solid: dial, print: same },
    mi ? { id: 'window', name: 'Window for the monitor', qty: 1, color: 'c', solid: window_, print: q => q.rotate(180, 0, 0), note: 'Prints on its face' } : { id: 'doors', name: 'Window with open doors', qty: 1, color: 'c', solid: doors, print: same },
    ...(mi ? [] : [{ id: 'room', name: 'Little room behind the doors', qty: 1, color: 'b', solid: room, print: same }]),
    { id: 'roof', name: 'Roof', qty: 1, color: 'b', solid: roof, print: same, note: 'Stands on its back edge' },
    { id: 'lace', name: 'Carved board', qty: 1, color: 'c', solid: lace, print: q => q.rotate(180, 0, 0), note: 'Prints on its face' },
    ...(base ? [{ id: 'base', name: 'Base with two rails', qty: 1, color: 'b', solid: base, print: same }] : []),
    ...hands.parts,
  ];
  const inst = [
    { part: 'house', at: still, away: [0, 0, 0] }, { part: 'dial', at: still, away: out(-70) }, { part: mi ? 'window' : 'doors', at: still, away: out(34) }, ...(mi ? [] : [{ part: 'room', at: still, away: out(-60) }]),
    { part: 'roof', at: still, away: out(-90, 64) }, { part: 'lace', at: still, away: out(70, 64) }, ...(base ? [{ part: 'base', at: () => new Matrix4().makeTranslation(0, 0, FEET), away: [0, 0, -45] }] : []),
    ...handInst(hands, stand, out),
  ];
  const bought = [...movementBought(p, WALL, stand, out, -130), ...(mi ? [monitorBought(on(0, WIN, mz), out(-130))] : []),
    ...(desk ? feet.map(([x, y]) => ({ kind: 'foot', r: 4, len: FEET, at: () => new Matrix4().makeTranslation(x, y, 0), away: [0, 0, -45] })) : [screwBought(on(0, hookY, -DEEP + SCREW.out), [0, 0, 0])])];
  return { parts, inst, bought, motion: clockMotion(10 * 3600 + 8 * 60 + 58), wall: WALL, hookY, inside: false, foot: desk ? [-wide / 2 + 6, wide / 2 - 6, -FRONT + 5, DEEP + REAR - 5] : null,
    look: { assembled: [0.35, -1.3, 0.12], exploded: [1.25, -0.85, 0.35], ...(desk ? {} : { wall: DEEP }) },
    shopping: [BUY.movement, BUY.battery, ...(mi ? [SHOP.monitor, SHOP.coin] : []), desk ? { name: '4 clear rubber feet, 8 mm wide', detail: 'About 2 mm thick, self-adhesive', tr: '8x2 mm şeffaf yapışkanlı silikon tampon', grams: 0.4 } : SHOP.screw, BUY.glue],
    steps: [
      'Lay the house on its face on a soft cloth. Put the plate with the marks in from behind, so that the 12 marks, the sill and the two tulips come out in front.',
      HAND_STEPS.movement,
      mi ? 'Push the window into the attic from the front until it clicks.' : 'Push the window with the open doors into the attic from the front, and the little room into it from behind. The two hold each other. If they feel loose, add a drop of glue.',
      `Now lay the house on its back, that is easier for the hands. ${HAND_STEPS.hands}`,
      HAND_STEPS.middle,
      HAND_STEPS.set,
      'Slide the roof on from behind. Two ribs guide it, and it clicks at the end.',
      'Press the four tongues of the carved board into the front edge of the roof. Now the roof cannot slide off any more. If the board feels loose, add a drop of glue.',
      ...(mi ? ['Take the back cover off the monitor, put its battery in and close it again. Hold the window with one hand and push the monitor in from behind, face to the front, until both clips hold it. For a new battery, press on the rim of its front with both thumbs and it comes out again.'] : []),
      ...(desk ? ['Stick the four rubber feet under the base. Set the house in front of the two rails and push it back until it clicks. The back is open, so you reach battery and wheel from there. Without the base the same house also hangs on a screw.']
        : ['Put the screw into the wall and leave its head 3 mm out. Hold the clock flat on the wall, a little too high, and lower it: the gable finds the screw by itself. For a new battery, or to set the time, lift the clock off. The back is open.']),
    ],
    facts: () => [
      ['Size', `${(2 * at(SLOPE, SLAB)[0]).toFixed(0)} × ${(TOP + (SLAB + CAP) * S2 + B + lift).toFixed(0)} × ${desk ? deepB : (DEEP + Math.max(OUT, hands.top)).toFixed(0)} mm`],
      ['Pieces', `${inst.length} printed${p.sizes === 'three' ? ' and 4 spare hands' : ''}`],
      ['Second hand', 'A cuckoo, balanced by its egg'],
      desk ? ['Standing', 'Clicks onto a paved base'] : ['Hanging', 'One screw, the gable centers itself'],
      mi ? ['Monitor', `Gets air through the ${desk ? 'back' : 'floor'} and the heart`] : ['Attic', 'Two doors, three eggs, nobody home'],
    ] };
}
export default { ...cuckoo, build: buildCuckoo };
