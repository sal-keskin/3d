import { Matrix4, Vector3, Quaternion } from 'three';
import { Manifold, cyl, box, poly, circle, union, sideY } from './kit.js';
import { gearOutline } from './gears.js';
import { facet, facet3, engrave, emboss } from './inlay.js';

export const buggy = {
  id: 'buggy',
  title: 'Muscle buggy', tab: 'Buggy',
  tagline: 'Push it along the floor to spin up the steel flywheel, then let go.',
  colors: [['Body', '#d3271b'], ['Chassis and patterns', '#2a2d33']],
  params: [
    { key: 'drive', label: 'Drive', options: [['flywheel', 'Friction flywheel'], ['band', 'Pull-back band']], value: 'flywheel', group: 'Shape' },
    { key: 'tire', label: 'Tires', options: [['rings', 'Hard, with O-rings'], ['tpu', 'Soft TPU']], value: 'rings', group: 'Shape' },
    { key: 'washers', label: 'Flywheel washers', unit: '', min: 2, max: 8, step: 1, value: 8, group: 'Match your parts' },
    { key: 'washerT', label: 'Washer thickness', unit: 'mm', min: 1.5, max: 2.2, step: 0.1, value: 2, group: 'Match your parts' },
    { key: 'rod', label: 'Axle rod diameter', unit: 'mm', min: 2, max: 3.5, step: 0.1, value: 3, group: 'Match your parts' },
    { key: 'ringID', label: 'O-ring inside diameter', unit: 'mm', min: 34, max: 38, step: 0.5, value: 36, group: 'Match your parts' },
    { key: 'ringCS', label: 'O-ring thickness', unit: 'mm', min: 2.5, max: 3.5, step: 0.1, value: 3, group: 'Match your parts' },
    { key: 'springL', label: 'Spring length', unit: 'mm', min: 20, max: 27, step: 0.5, value: 25, group: 'Match your parts' },
    { key: 'springOD', label: 'Spring width', unit: 'mm', min: 3.6, max: 5.2, step: 0.1, value: 4.4, group: 'Match your parts' },
    { key: 'wire', label: 'Spring wire thickness', unit: 'mm', min: 0.25, max: 0.8, step: 0.01, value: 0.36, group: 'Match your parts' },
    { key: 'coils', label: 'Spring coils', unit: '', min: 5, max: 24, step: 1, value: 12, group: 'Match your parts' },
    { key: 'slide', label: 'Gap for moving parts', unit: 'mm', min: 0.1, max: 0.4, step: 0.05, value: 0.2, group: 'Printer fit' },
    { key: 'press', label: 'Gap for tight parts', unit: 'mm', min: 0, max: 0.2, step: 0.05, value: 0.05, group: 'Printer fit' },
  ],
};

const WB = 100, ARM = 39.5, SEAT = 29, Y0 = 14.4, ARM_W = 8, ARM_Y = Y0 + ARM_W / 2, Y1 = Y0 + ARM_W, ARM_H = 4.5;   // wheelbase; arm length, spring seat, inner face, width, centre, outer face, half height
const RISE = 4.5, DROOP = 3, BUMP = 5, CLEAR = 6.5, DECK_T = 3, CUP = 2.5;   // pivot above axle, wheel travel down and up, deck above pivot, deck, spring cup depth
const GAP = 0.5, EAR = 3.5, SKIN = 26.6, INNER = Y1 + 2.6, SPOOL_R = 2.5;      // pivot ears, body side, inner face of the tires
const NOSE = 122, TAIL = -25, ROOF = 25, GUN_X = 46;
// Friction drive: two 36:12 stages. Angles and positions are in the swing arm's own frame, pivot at the origin.
const MOD = 0.8, Z_BIG = 36, Z_SMALL = 12, MESH = MOD * (Z_BIG + Z_SMALL) / 2 + 0.12, CLIMB = 40 * Math.PI / 180, FACE = 12;
const LAY = [-ARM + MESH, 0], FLY = [LAY[0] + MESH * Math.cos(CLIMB), MESH * Math.sin(CLIMB)];
const WASHER = { r: 12, hole: 4.2 };                                // DIN 9021 M8: 24 mm outside, 8.4 mm hole
const HUB_T = 5;                                                    // length of the flywheel's own small gear
export const RATIO = (Z_BIG / Z_SMALL) ** 2;

export function buggyDims(p) {
  const g = p.ringID / 2 * 1.03, R = g + p.ringCS, c = p.ringCS / 2, h = p.ringCS - 0.6;   // rings are stretched 3%, and stand 0.6 mm proud of the lugs
  const pz = R + RISE, deck = pz + CLEAR, top = deck + DECK_T;
  const a0 = Math.asin(RISE / ARM), aDroop = Math.asin((RISE + DROOP) / ARM);
  const seatZ = a => pz - SEAT * Math.sin(a) + (ARM_H - CUP) * Math.cos(a);
  const springTop = seatZ(aDroop) + p.springL - 1;                  // 1 mm preload when the wheel hangs free
  // Tread, from the outside in: lugs, a ring, more lugs ... A ring sits against a flat wall and a 45 degree wall, so it prints clean
  const rowsOf = widths => { const rows = [], rings = []; let z = 0;
    widths.forEach((w, i) => { const start = z, slope = i ? h : 0; z += slope + w; rows.push([start, z, slope]); if (i < widths.length - 1) { rings.push(z + c); z += c + c * 0.414; } });
    return { rows, rings, W: z }; };
  const wideTread = rowsOf([4.2, 2.4, 3.2]), slimTread = rowsOf([5.4, 3.4]);
  const hookX = WB - 6, slope = (pz - (R + SPOOL_R)) / ARM;
  const stack = Math.min(p.washers, Math.floor((2 * FACE - HUB_T - 3 + 0.001) / p.washerT));
  return { R, g, h, pz, deck, top, a0, aDroop, springTop, wideTread, slimTread, inner: INNER, W: wideTread.W, Wf: slimTread.W, rimR: g - 3.9,
    cupD: p.springOD + 0.8, hookX, hookZ: R + SPOOL_R + slope * hookX, xr: ARM, xf: WB - ARM, washers: stack,
    axleL: 2 * (INNER + wideTread.W + 2.6), stubL: INNER + slimTread.W + 2.6 - Y0, pinR: 15, pinF: 19, layL: 2 * Y1, flyL: 2 * (Y0 + 4) };
}

const alongX = (cs, x0, x1) => cs.extrude(x1 - x0).rotate(90, 0, 90).translate(x0, 0, 0);   // outline drawn in (y, z)
const xcyl = (x0, x1, y, z, r, r2 = r) => cyl(x1 - x0, r, r2).rotate(0, 90, 0).translate(x0, y, z);
const ycyl = (y0, y1, x, z, r) => cyl(y1 - y0, r).rotate(-90, 0, 0).translate(x, y0, z);
const both = f => union([f(1), f(-1)]);
const ybox = (x0, x1, a, b, z0, z1, s) => box(x0, x1, s > 0 ? a : -b, s > 0 ? b : -a, z0, z1);
const yside = (cs, a, b, s) => sideY(cs, s > 0 ? a : -b, s > 0 ? b : -a);
const add2 = list => list.reduce((a, b) => a.add(b));
const wedge = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const ngon = (n, r, turn = 0) => poly(Array.from({ length: n }, (_, i) => wedge(r, turn + i * 2 * Math.PI / n)));
const octagon = (cx, cz, a) => ngon(8, a / Math.cos(Math.PI / 8), Math.PI / 8).translate(cx, cz);
const hull = (...pts) => Manifold.hull(pts.flatMap(([x, y, z]) => [[x, y, z], [x, -y, z]]));      // symmetrical, angular volumes
const line = (x0, y0, x1, y1, w = 0.55) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w / 2, ny = (x1 - x0) / l * w / 2;
  return poly([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]]); };
const mirrored = cs => cs.add(cs.mirror([0, 1]));
const UP = [0, 0, 1];

// Body and everything bolted to it. x = 0 is the rear axle, z = 0 the top of the deck. No part needs supports.
function buildBody(p, d) {
  const fly = p.drive === 'flywheel', peg = 2 + p.press;
  const shockX = [ARM - SEAT, WB - ARM + SEAT];
  let body = union([
    hull([TAIL, 14, 0], [TAIL, 16, 2.5], [TAIL, 13.5, 8], [-20, 21, 0], [-20, 22.5, 3], [-19, 20, 8.5], [-16, 12.5, 13], [26, 23, 0], [26, 23.8, 6], [26, 14, 14.5]),   // rear hips
    hull([24, 22, 0], [24, 23.4, 8], [27, SKIN, 0], [27, SKIN, 9], [73, SKIN, 0], [73, SKIN, 9], [77, 21, 0], [77, 21.5, 10], [30, 23, 12.8], [68, 23, 12.4], [76, 19, 11]),   // waist
    hull([22, 12.5, 14.6], [36, 12.5, ROOF], [56, 12.5, ROOF], [38, 22.5, 13], [64, 22.5, 13], [80, 12.5, 11.4], [22, 12.5, 8], [38, 22.5, 8], [64, 22.5, 8], [80, 12.5, 7]),   // cabin
    hull([NOSE, 9, 0], [NOSE, 10, 2.2], [NOSE, 8.5, 6], [118, 13, 0], [WB, 22, 0], [WB, 22.5, 4], [74, 24, 0], [74, 24.3, 7], [80, 14, 12], [76, 19, 11.5]),   // hood and nose
    hull([TAIL + 0.1, 13.4, 8.2], [-19.6, 13.5, 11], [-19.6, 13, 13], [-26.6, 13, 14.6], [-25.2, 13, 15]),   // ducktail
    cyl(4.6, 2).translate(GUN_X, 0, ROOF - 0.1),                                                    // the gun turns on this pin
  ]);

  // Windows and patterns: flat plates in the second colour ------------------------------
  const plates = {};
  const inlay = (id, name, outline, spots, cuts) => {              // cuts show the body colour through the plate
    const shape = cuts ? outline.subtract(cuts) : outline;
    plates[id] = { name, solid: spots[0].plate(shape), at: spots.map(s => s.place) };
    body = body.subtract(union(spots.map(s => s.pocket(outline))));
  };
  const slope = Math.hypot(24, 13.6);
  inlay('windscreen', 'Windscreen', poly([[-11, 1.8], [11, 1.8], [11, 17.5], [6.5, 24], [-6.5, 24], [-11, 17.5]]),
    [facet([56, 0, ROOF], [0, 1, 0], [24, 0, -13.6], [13.6, 0, 24])], poly([[-0.45, 9], [0.45, 9], [0.45, 30], [-0.45, 30]]));
  const sideOf = s => facet([0, s * 22.5, 13], [1, 0, 0], [0, -s * 10, 12], [0, s * 12, 10]);
  inlay('sidewindow', 'Side window', poly([[40.5, 1.9], [60.6, 1.9], [54.4, 13.8], [44.5, 13.8], [38.4, 7.4]]), [sideOf(1), sideOf(-1)],
    line(51.6, 4.2, 48.6, 16, 0.9));
  const corner = s => facet3([56, s * 12.5, ROOF], [80, s * 12.5, 11.4], [64, s * 22.5, 13], [50, 0, 0]);
  inlay('corner', 'Corner window', poly(corner(1).corners).offset(-1.5, 'Miter', 1.2), [corner(1), corner(-1)]);
  inlay('louvre', 'Rear louvre', poly([[-9.8, 1.8], [9.8, 1.8], [9.8, 11], [7.4, 14.2], [-7.4, 14.2], [-9.8, 11]]),
    [facet([36, 0, ROOF], [0, 1, 0], [-14, 0, -10.4], [-10.4, 0, 14])], add2([3.6, 6.4, 9.2, 12].map((y, i) => poly([[-8 + i * 0.6, y - 0.65], [8 - i * 0.6, y - 0.65], [8 - i * 0.6, y + 0.65], [-8 + i * 0.6, y + 0.65]]))));
  // Hood: hexagon mesh around a lightning badge
  const hood = poly([[-11, -9.6], [-11, 9.6], [6, 7.2], [10.5, 3.6], [10.5, -3.6], [6, -7.2]]), mesh = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const x = i * 3.3, y = j * 3.8 + (i & 1 ? 1.9 : 0); if (Math.hypot(x + 1, y) > 6.2) mesh.push(ngon(6, 1.55).translate(x, y)); }
  const bolt = poly([[-5.2, 1.6], [0, -2.4], [-0.6, 0], [3.2, -0.8], [-2.2, 3], [-1.4, 0.8]]);
  inlay('hood', 'Hood mesh with badge', hood, [facet([98.5, 0, 12 - 18.5 / 7], [42, 0, -6], [0, 1, 0], [6, 0, 42])],
    add2(mesh).intersect(hood.offset(-0.9, 'Miter', 2)).add(bolt));

  // Surface details ----------------------------------------------------------------------
  const flat = cs => cs.extrude(60).translate(0, 0, -10);
  const grooves = mirrored(add2([line(79.5, 15.2, 119, 9.9), line(-17, 13.6, 22, 13.6), line(26.5, 14, 26.5, 26), line(31, 21.6, 36, 14), line(104, 11.8, 104, 23), line(112, 10.8, 112, 18)]));
  const vents = mirrored(add2([-13, -9.6, -6.2, -2.8].map(x => line(x, 14.8, x + 2, 19.6, 1.3)).concat([line(114.5, 2.4, 119, 2.2, 1.6), line(114.5, 5.4, 119, 5, 1.6)])));
  const studs = mirrored(add2([[-22, 11.5], [31, 24.4], [36, 24.7], [66, 24.6], [71, 24.4], [38.2, 10.6], [54, 10.6], [38.2, 5], [54, 5], [82, 16.8], [99, 16.5], [107, 14]].map(([x, y]) => ngon(8, 0.75).translate(x, y))));
  body = engrave(body, flat(grooves), UP, 0.5);
  body = engrave(body, flat(vents), UP, 0.9);
  body = emboss(body, flat(studs), UP, 0.5);

  const cuts = [box(-17, 50, -12.5, 12.5, -1, 7.6), box(23, 44.5, -19.4, 19.4, -1, 8), box(-19, 21.8, -11.5, 11.5, 9.5, 40)];
  if (fly) cuts.push(sideY(octagon(ARM + FLY[0] + 1, FLY[1] - CLEAR - DECK_T, WASHER.r + 1.4), -12.5, 12.5));
  for (const s of [1, -1]) {
    for (const x of shockX) cuts.push(ybox(x - 5.6, x + 5.6, 13.9, 40, -1, 40, s));                          // the shocks stand in open bays
    for (const [x, y] of [[-21, 9.5], [112, 6]]) cuts.push(cyl(5.2, peg + 0.05).translate(x, s * y, -1));
    for (const x of [33, 67]) cuts.push(ycyl(s > 0 ? 22.4 : -30, s > 0 ? 30 : -22.4, x, 4.5, peg));
    cuts.push(xcyl(NOSE - 4.9, NOSE + 1, s * 5, 3, peg), xcyl(TAIL - 1, TAIL + 4.9, s * 4.5, 4, peg));
  }
  body = body.subtract(union(cuts));

  // Side panels: printed lying down, so the relief comes out sharp ---------------------------
  const Y = SKIN + 0.2, face = 32.6;
  const slash = add2([0, 1, 2].map(k => poly([[47.5 + k * 5.6, -9], [50.5 + k * 5.6, -9], [56.3 + k * 5.6, 0.8], [53.3 + k * 5.6, 0.8]]))).add(poly([[47.5, -9], [61.7, -9], [62.4, -7.8], [48.2, -7.8]]));
  const panelOf = s => {
    let q = Manifold.hull([[26, 8.6], [29, -7], [36, -14], [67, -14], [74.5, -5], [75.5, 8.6]].map(([x, z]) => [x, s * Y, z])
      .concat([[31, 4.4], [32.5, -6.5], [38, -11.4], [65.5, -11.4], [70.5, -4.5], [71.5, 4.4]].map(([x, z]) => [x, s * face, z])));
    const out = [0, s, 0], through = cs => yside(cs, 20, 40, s);
    const intake = poly([[34.5, 2.6], [47, 2.6], [42.6, -8.6], [36.6, -8.6]]);
    q = q.subtract(yside(intake, face - 2.6, 40, s))
      .add(union([0, 1, 2].map(k => yside(poly([[33, -0.6 - k * 3], [48, 1.8 - k * 3], [48, 0.6 - k * 3], [33, -1.8 - k * 3]]).intersect(intake.offset(0.4, 'Miter', 2)), Y + 1, face - 0.7, s))));
    q = engrave(q, through(add2([line(49.6, 9, 45, -14), line(68.4, 6, 64.6, -14), line(26, 3.2, 34, 3.2), line(48.6, 2.9, 75, 2.9)])), out, 0.5);
    q = emboss(q, through(add2([[33, 0.4], [34.6, -8], [39.6, -10.3], [64, -10.3], [69, -4.4], [69.6, 1.2], [52, 3.7], [60, 3.7], [68, 3.7]].map(([x, z]) => ngon(8, 0.7).translate(x, z)))), out, 0.5);
    const holes = [ycyl(0, 3, 33, 4.5, peg), ycyl(0, 3, 67, 4.5, peg), ycyl(0, 3, ARM, -CLEAR - DECK_T, p.rod / 2 + p.press + 0.1), ycyl(0, 3, WB - ARM, -CLEAR - DECK_T, p.rod / 2 + p.press + 0.1)];
    return q.subtract(union(holes.map(o => s > 0 ? o.translate(0, Y - 0.01, 0) : o.translate(0, -Y - 2.99, 0)))).subtract(stripe(s).pocket(slash));
  };
  const stripe = s => facet([0, s * face, 0], [1, 0, 0], [0, 0, 1], [0, s, 0]);
  const sideR = panelOf(1), sideL = panelOf(-1);
  plates.slash = { name: 'Claw stripes', solid: stripe(1).plate(slash), at: [stripe(1).place, stripe(-1).place] };

  // Engine: supercharged V8, drops into the bay behind the cab ----------------------------------
  const EX = [-18.8, 21.6];
  let plate = box(...EX, -11.3, 11.3, 0, 1.4);
  const treadPlate = []; for (let i = 0; i < 14; i++) for (const s of [1, -1]) treadPlate.push(line(-17.5 + i * 2.8, s * 9.2, -16 + i * 2.8, s * (i & 1 ? 10.6 : 7.9), 0.7));
  plate = plate.add(add2(treadPlate).extrude(0.5).translate(0, 0, 1.39));
  const bank = s => {
    const cs = poly([[3, 1], [7.4, 1], [13.4, 7], [9.8, 10.6], [3, 6]].map(([y, z]) => [s * y, z])), slots = [];
    for (let k = 0; k < 9; k++) if (k !== 4) slots.push(ybox(-10.9 + k * 2.7, -9.7 + k * 2.7, 9.3, 30, 2.5, 20, s));
    return alongX(cs, -12, 13).subtract(union(slots));
  };
  const pipes = s => union([0, 1, 2, 3].map(k => cyl(9.5, 1.55).subtract(cyl(4, 0.85).translate(0, 0, 6.5)).rotate(-s * 24, -36, 0).translate(-6.5 + k * 5.6, s * 7.4, 1)));
  const blower = union([box(-8, 9, -3.6, 3.6, 1, 9.6), ...[0, 1, 2, 3, 4, 5].map(k => box(-7 + k * 2.7, -5.6 + k * 2.7, -4.3, 4.3, 5, 9.6)),
    Manifold.hull([box(-5, 6, -4, 4, 9.5, 10), box(-6.4, 8, -5.6, 5.6, 12, 14), box(-6, 5.5, -4.6, 4.6, 14, 15)])]).subtract(union([-3.5, 0, 3.5].map(y => xcyl(5.6, 10, y, 12.6, 1.25))));
  const belt = alongX(add2([circle(3.3).translate(0, 7.6), circle(2.4).translate(-1.6, 2.6)]).hull(), 13, 14.8).subtract(alongX(add2([circle(2).translate(0, 7.6), circle(1.2).translate(-1.6, 2.6)]), 14.2, 16));
  const engine = union([plate, box(-13, 14, -5, 5, 1, 6), both(bank), blower, belt, both(pipes), union([16.5, 18.6].map(x => cyl(3.4, 0.9).translate(x, 6.5, 1)).concat([box(15.6, 20.4, -8, -3, 1, 4.6)]))])
    .trimByPlane([0, 0, 1], 0);

  // Turret and gun ------------------------------------------------------------------------------------
  const pivot = 8.2, notch = Array.from({ length: 16 }, (_, i) => circle(0.8).translate(8.4, 0).rotate(i * 22.5));
  const turret = union([circle(8.2).subtract(add2(notch)).extrude(2), cyl(1.2, 7, 6.4).translate(0, 0, 1.99),
    both(s => yside(poly([[-4.6, 2], [4.6, 2], [3, 10.6], [-3, 10.6]]), 4.3, 6.2, s)),
    Manifold.hull([box(-3.6, 3.6, 5.8, 6.2, 2, 8.6), box(-4.6, 4.2, 6.2, 10, 5.4, 9.6)]), box(-3.8, -1.4, 6.4, 9.6, 9.5, 10.2), box(1, 3.4, 6.4, 9.6, 9.5, 10.2)])
    .subtract(cyl(5, 2 + p.press + 0.05).translate(0, 0, -0.01)).subtract(ycyl(-8, 6.4, 0, pivot, p.rod / 2 + p.press));
  const tube = (a, x0, x1) => alongX(octagon(0, a, a), x0, x1);
  const gun = union([box(-9, 8, -3.5, 3.5, 0, 5.4), Manifold.hull([box(-8, 6, -2.6, 2.6, 5, 6.6), box(-9, 8, -3.5, 3.5, 5, 5.4)]), box(-3, 0, -1, 1, 6, 8), both(s => ybox(-13, -8.5, 1.2, 2.8, 0, 4.6, s)), box(-13, -11.6, -2.8, 2.8, 0, 1.6),
    tube(2.2, 7.9, 22), tube(1.6, 21.9, 33), tube(2.2, 32.9, 38), box(20, 21.6, -0.6, 0.6, 3.6, 6)])
    .subtract(ycyl(-6, 6, 0, 3.2, p.rod / 2 + p.slide)).subtract(union([10.5, 13.5, 16.5, 19.3].map(x => ycyl(-4, 4, x, 2.2, 0.75))))
    .subtract(xcyl(34, 40, 0, 2.2, 0.9)).subtract(union([34.2, 36.2].map(x => box(x, x + 0.9, -4, 4, 1.4, 6))));
  const gunOff = pivot - 3.2;

  // Bumper and tail: printed on their backs, so the teeth can be any shape -------------------------------
  const tusk = y => Manifold.hull([box(0, 3.4, y - 1.25, y + 1.25, -13.4, 4.6), box(0, 7.4, y - 1, y + 1, -7.5, -1.5)]);
  const wingOut = poly([[-12, 5], [12, 5], [21.5, 1.6], [23.5, -4], [17.5, -11], [9, -14], [-9, -14], [-17.5, -11], [-23.5, -4], [-21.5, 1.6]]);
  const bumper = union([alongX(wingOut, 0, 3), alongX(wingOut.subtract(wingOut.offset(-1.5, 'Miter', 2)), 0, 4), union([-9, -4.5, 0, 4.5, 9].map(tusk)),
    both(s => xcyl(0, 5, s * 17, -3.6, 4.1, 3.7)), both(s => alongX(poly([[s * 12, 0.4], [s * 20, -0.4], [s * 20, 0.6], [s * 12, 1.8]]), 0, 4))])
    .subtract(both(s => xcyl(-1, 2.4, s * 5, 3, peg))).subtract(both(s => xcyl(3.4, 6, s * 17, -3.6, 3 + p.press)))
    .subtract(union([-6.75, -2.25, 2.25, 6.75].map(y => box(1.6, 4, y - 0.6, y + 0.6, -11, 0.4))));
  const tailOut = poly([[-13, 7.6], [13, 7.6], [15.6, 2.4], [15.6, -3], [11, -9], [-11, -9], [-15.6, -3], [-15.6, 2.4]]), grid = [];
  for (let i = -5; i <= 5; i++) for (let j = -2; j <= 2; j++) if ((i + j) % 2 === 0) grid.push(ngon(4, 1.25).translate(i * 1.35, 3.2 + j * 1.35));
  const tail = union([alongX(tailOut, 0, 3.6), alongX(tailOut.subtract(tailOut.offset(-1.4, 'Miter', 2)), 0, 4.4), both(s => xcyl(0, 5.2, s * 11, 1.2, 4, 3.6)),
    both(s => xcyl(0, 7, s * 6.4, -5.2, 2.3)), Manifold.hull([box(0, 3, -2, 2, -7.4, -2.6), box(0, 6.6, -1.2, 1.2, -6.4, -3.6)])])
    .subtract(both(s => xcyl(-1, 2.4, s * 4.5, 4, peg))).subtract(both(s => xcyl(3.6, 6, s * 11, 1.2, 3 + p.press))).subtract(both(s => xcyl(3, 8, s * 6.4, -5.2, 1.4)))
    .subtract(alongX(add2(grid), 3, 6)).subtract(ycyl(-3, 3, 4.6, -5, 0.8));
  const lamp = cyl(1.8, 3).add(cyl(1, 3, 2.2).translate(0, 0, 1.79)).subtract(union([0, 60, 120].map(a => box(-4, 4, -0.3, 0.3, 2.3, 4).rotate(0, 0, a))));
  return { body, sideR, sideL, plates, engine, turret, gun, gunOff, pivot, bumper, tail, lamp, slope };
}

export function buildBuggy(p) {
  const d = buggyDims(p), { R, W, Wf } = d, fly = p.drive === 'flywheel';
  const tight = p.rod / 2 + p.press, loose = p.rod / 2 + p.slide;

  // Chassis: flat deck, printed upside down --------------------------------------
  const half = [[TAIL, 14], [-22, 21], [-10, 24], [24, 24], [28, SKIN], [72, SKIN], [77, 24], [104, 24], [118, 13.5], [NOSE - 0.5, 9]];
  let deck2 = poly([...half.map(([x, y]) => [x, -y]), ...half.slice().reverse()]);
  const rect = (x0, x1, h) => poly([[x0, -h], [x1, -h], [x1, h], [x0, h]]);
  const capR = d.cupD / 2 + 1.1, spots = [[ARM - SEAT, 1], [ARM - SEAT, -1], [WB - ARM + SEAT, 1], [WB - ARM + SEAT, -1]];
  const open = fly ? [rect(-16.8, 49.5, 12.8), rect(22, 44, 19)] : [rect(-13, 49.5, 11)];
  for (const c of [...open, rect(71, fly ? 104 : 84, 6.5).offset(2, 'Round', 2, 24)]) deck2 = deck2.subtract(c);
  for (const [x, s] of spots) deck2 = deck2.subtract(circle(capR + p.slide).translate(x, s * ARM_Y));
  for (const [x, y] of [[-21, 9.5], [112, 6]]) for (const s of [1, -1]) deck2 = deck2.subtract(circle(2 + p.press).translate(x, s * y));
  const solids = [deck2.extrude(DECK_T).translate(0, 0, d.deck)];
  const ears = [[d.xr, Y1 + GAP, SKIN], [d.xf, Y0 - GAP - EAR, Y0 - GAP], [d.xf, Y1 + GAP, SKIN]];
  for (const [x, a, b] of ears) for (const s of [1, -1]) {
    const prof = circle(4).translate(x, d.pz).add(poly([[x - 7, d.deck + 0.5], [x - 3.8, d.pz - 0.5], [x + 3.8, d.pz - 0.5], [x + 7, d.deck + 0.5]]));
    solids.push(yside(prof.subtract(circle(tight).translate(x, d.pz)), a, b, s));
  }
  const hx = d.hookX, hz = d.hookZ;
  if (!fly) solids.push(sideY(poly([[hx - 3, d.deck + 0.5], [hx - 3, hz - 4], [hx + 2, hz - 4], [hx + 2, hz - 2.4], [hx, hz - 0.8], [hx, hz + 0.8], [hx + 1.2, hz + 1.6], [hx + 1.2, d.deck + 0.5]]), -4, 4));
  const chassis = union(solids);

  // Arms: pivot at the origin, axle at x = -ARM -------------------------------------
  const tx = 8, th = (d.deck - d.pz - tx * Math.sin(d.aDroop)) / Math.cos(d.aDroop);
  const armProfile = holeR => circle(ARM_H).translate(-ARM, 0)
    .add(poly([[-ARM, -ARM_H], [tx - 2, -ARM_H], [tx, -ARM_H + 2], [tx, th - 0.4], [tx - 0.4, th], [tx - 3, th], [1.5, ARM_H], [-ARM, ARM_H]]))
    .subtract(circle(holeR).translate(-ARM, 0)).subtract(circle(loose));
  const cup = y => cyl(CUP + 1, d.cupD / 2).translate(-SEAT, y, ARM_H - CUP);
  const truss = add2([[-24.5, -16], [-14, -5.5]].map(([a, b]) => poly([[a, -2], [b, -2], [b - 1, 2], [a + 1, 2]])));
  let rearArm;
  if (fly) {
    const post = circle(4).translate(...FLY).add(poly([[-13, 2], [FLY[0] - 4, FLY[1]], [FLY[0] + 4, FLY[1]], [3, 2]])).subtract(circle(tight).translate(...FLY));
    const boss = (at, s) => yside(circle(p.rod / 2 + 1.7).translate(...at).subtract(circle(tight).translate(...at)), FACE, Y0 + 0.1, s);
    rearArm = union([both(s => union([yside(armProfile(loose).subtract(circle(tight).translate(...LAY)), Y0, Y1, s), yside(post, Y0, Y0 + 4, s), boss(LAY, s), boss(FLY, s)])),
      box(-3, tx, -Y0 - 1, Y0 + 1, -ARM_H, -1.7)]);
  } else rearArm = union([both(s => yside(armProfile(loose).subtract(truss), Y0, Y1, s)), box(-26, -16, -Y0 - 1, Y0 + 1, -ARM_H, -2)]);
  rearArm = rearArm.subtract(cup(ARM_Y)).subtract(cup(-ARM_Y));
  const frontArm = sideY(armProfile(tight).subtract(truss), -ARM_W / 2, ARM_W / 2).subtract(cup(0));

  // Friction drive ---------------------------------------------------------------------
  const teeth = { pressure: 25, thin: 0.15 }, big = gearOutline(MOD, Z_BIG, teeth), small = gearOutline(MOD, Z_SMALL, teeth);
  const span = 2 * FACE, stack = d.washers * p.washerT;
  const web = add2([0, 1, 2, 3, 4, 5].map(i => circle(2.6).translate(8.8, 0).rotate(i * 60)));
  const drive = fly ? {
    axleGear: union([big.subtract(web).extrude(4), cyl(14.6, 4)]).subtract(cyl(30, tight).translate(0, 0, -1)),
    midGear: union([big.subtract(web).extrude(4), small.extrude(5.6).translate(0, 0, 3.99), cyl(span, 3.2)]).subtract(cyl(span + 2, loose).translate(0, 0, -1)),
    hub: union([small.extrude(HUB_T), cyl(span, WASHER.hole - 0.05 - p.press)]).subtract(cyl(span + 2, loose).translate(0, 0, -1)),
    collar: circle(7.4).subtract(circle(WASHER.hole - 0.05)).subtract(add2([0, 1, 2, 3, 4, 5].map(i => circle(1.4).translate(7.6, 0).rotate(i * 60)))).extrude(2.8),
  } : null;

  // Wheels: a rigid rim in the body colour inside a chunky tire. Axis Z, outer face at z = 0 ----------
  const { rimR, g, h } = d, spacer = INNER - Y1 - 0.2, hubR = Math.max(3.6, p.rod / 2 + 1.9), tpu = p.tire === 'tpu', ro = rimR - 1.9;
  const windows = add2([0, 1, 2, 3, 4, 5].map(i => poly([wedge(hubR + 2.6, -0.3), wedge(ro - 1, -0.38), wedge(ro - 0.5, 0), wedge(ro - 1, 0.38), wedge(hubR + 2.6, 0.3)]).offset(-0.6, 'Round', 2, 12).offset(0.6, 'Round', 2, 12).rotate(i * 60)));
  const spokes = add2([0, 1, 2, 3, 4, 5].map(i => poly([[hubR, -1.1], [ro + 0.2, -0.7], [ro + 0.2, 0.7], [hubR, 1.1]]).rotate(i * 60 + 30)));
  const dish = circle(ro).subtract(circle(hubR + 1.4)).subtract(spokes), marks = add2(Array.from({ length: 12 }, (_, i) => circle(0.6).translate((ro + rimR) / 2, 0).rotate(i * 30 + 15)));
  const rimOf = (w, hole) => cyl(w, rimR).subtract(cyl(w, ro).translate(0, 0, 3.4)).add(cyl(w + spacer, hubR)).subtract(windows.extrude(9).translate(0, 0, -1))
    .subtract(dish.extrude(2).translate(0, 0, -1)).subtract(marks.extrude(1.7).translate(0, 0, -1)).subtract(cyl(w + 9, hole).translate(0, 0, -1));
  const tireOf = ({ rows, W: w }) => {
    const a = rimR + p.press, N = 18, lr = tpu ? R : g + h, lugs = [];
    const carcass = poly([[a, 0], [a + 1.2, 0], [a + 1.5, 0.8], [g, 0.8], [g, w - 0.8], [g - 0.8, w], [a, w]]).revolve(96);
    const bands = tpu ? [[0, w * 0.46, 0], [w * 0.46, w, R - g]] : rows;
    bands.forEach(([z0, z1, sl], i) => {
      const top = i === bands.length - 1 ? 0.9 : 0, prof = i ? [[g - 1, z0], [g, z0], [lr, z0 + sl], [lr, z1 - top], [lr - top, z1], [g - 1, z1]] : [[g - 2.4, 0], [lr - 0.9, 0], [lr, 0.9], [lr, z1], [g - 2.4, z1]];
      for (let k = 0; k < N; k++) lugs.push(poly(prof).revolve(128, 11.5).rotate(0, 0, (k + (i % 2) / 2) * 360 / N));
    });
    const mid = w / 2, chevron = union(lugs).warp(v => { const t = 0.022 * Math.abs(v[2] - mid), x = v[0], y = v[1]; v[0] = x * Math.cos(t) - y * Math.sin(t); v[1] = x * Math.sin(t) + y * Math.cos(t); });
    return carcass.add(chevron).subtract(cyl(w + 2, a).translate(0, 0, -1));
  };
  const nut = ngon(6, 4.3).extrude(3.8).intersect(cyl(3.8, 4.8, 3.5)).subtract(cyl(2.9, tight).translate(0, 0, -0.001));   // open end at z = 0

  // Spool: hourglass on the rear axle with a catch for the band; axis Z ----------------
  const sl = 2 * Y0 - 0.6, m = sl / 2;
  const spool = fly ? null : poly([[0, 0], [4.2, 0], [4.2, m - 6], [SPOOL_R, m - 4.2], [SPOOL_R, m + 4.2], [4.2, m + 6], [4.2, sl], [0, sl]]).revolve(48)
    .add(sideY(poly([[0, m - 5.2], [2.2, m - 5.2], [5.4, m - 2], [5.4, m + 0.4], [0, m + 0.4]]), -1.1, 1.1))
    .subtract(cyl(sl + 2, tight).translate(0, 0, -1));

  // Shock: two ears under the deck hold it, the spring pushes up into the closed end
  const capH = d.springTop - d.deck, winA = DECK_T + 1, winB = capH - 1;
  let cap = union([cyl(capH + 1.2, capR), ngon(6, capR - 0.6).extrude(1.2).translate(0, 0, capH + 1.19), cyl(1, capR + 1.4).translate(0, 0, -1).intersect(box(-9, 9, -capR, capR, -2, 1))])
    .subtract(cyl(capH + 1, d.cupD / 2).translate(0, 0, -1));
  if (winB - winA > 2) cap = cap.subtract(union([45, 135].map(a => box(-1.7, 1.7, -10, 10, winA, winB).rotate(0, 0, a))));   // windows show the spring working
  const pin = cyl(7, 2).intersect(union([cyl(0.5, 1.6, 2), cyl(6, 2).translate(0, 0, 0.5), cyl(0.5, 2, 1.6).translate(0, 0, 6.5)]));
  const B = buildBody(p, d);

  const same = q => q, flip = q => q.rotate(180, 0, 0), onBack = q => q.rotate(0, -90, 0);
  const rear = d.wideTread, slim = d.slimTread, soft = tpu ? { material: 'TPU', note: 'Print in TPU' } : {};
  const parts = [
    { id: 'body', name: 'Body', qty: 1, color: 'a', solid: B.body, print: same },
    { id: 'panel-right', name: 'Side panel, right', qty: 1, color: 'a', solid: B.sideR, print: q => q.rotate(90, 0, 0) },
    { id: 'panel-left', name: 'Side panel, left', qty: 1, color: 'a', solid: B.sideL, print: q => q.rotate(-90, 0, 0) },
    { id: 'rearrim', name: 'Rear rim (tight hole)', qty: 2, color: 'a', solid: rimOf(W, tight), print: same },
    { id: 'frontrim', name: 'Front rim (loose hole)', qty: 2, color: 'a', solid: rimOf(Wf, loose), print: same },
    { id: 'shock', name: 'Shock', qty: 4, color: 'a', solid: cap, print: same, note: 'Use a brim' },
    { id: 'lamp', name: 'Lamp', qty: 4, color: 'a', solid: B.lamp, print: same },
    ...(fly ? [
      { id: 'axlegear', name: 'Axle gear, 36 teeth', qty: 1, color: 'a', solid: drive.axleGear, print: same, note: 'Print slowly' },
      { id: 'midgear', name: 'Middle gear, 36 and 12 teeth', qty: 1, color: 'a', solid: drive.midGear, print: same, note: 'Print slowly' },
      { id: 'hub', name: 'Flywheel hub, 12 teeth', qty: 1, color: 'a', solid: drive.hub, print: same, note: 'Print slowly, use a brim' },
      { id: 'collar', name: 'Flywheel collar', qty: 1, color: 'a', solid: drive.collar, print: same },
    ] : [{ id: 'spool', name: 'Band spool', qty: 1, color: 'a', solid: spool, print: same, note: 'Use a brim' }]),
    { id: 'chassis', name: 'Chassis', qty: 1, color: 'b', solid: chassis, print: flip, note: 'Prints upside down' },
    { id: 'reararm', name: fly ? 'Rear arm and gearbox' : 'Rear swing arm', qty: 1, color: 'b', solid: rearArm, print: same },
    { id: 'frontarm', name: 'Front arm', qty: 2, color: 'b', solid: frontArm, print: q => q.rotate(90, 0, 0), note: 'Prints on its side' },
    { id: 'reartire', name: 'Rear tire', qty: 2, color: 'b', solid: tireOf(rear), print: same, ...soft },
    { id: 'fronttire', name: 'Front tire', qty: 2, color: 'b', solid: tireOf(slim), print: same, ...soft },
    { id: 'engine', name: 'Engine', qty: 1, color: 'b', solid: B.engine, print: same },
    { id: 'bumper', name: 'Front bumper', qty: 1, color: 'b', solid: B.bumper, print: onBack, note: 'Prints on its back' },
    { id: 'tail', name: 'Tail plate', qty: 1, color: 'b', solid: B.tail, print: onBack, note: 'Prints on its back' },
    { id: 'turret', name: 'Turret', qty: 1, color: 'b', solid: B.turret, print: same },
    { id: 'gun', name: 'Gun', qty: 1, color: 'b', solid: B.gun, print: same },
    ...Object.entries(B.plates).map(([id, q]) => ({ id, name: q.name, qty: q.at.length, color: 'b', solid: q.solid, print: same, note: 'Glue into its pocket' })),
    { id: 'nut', name: 'Wheel nut', qty: 4, color: 'b', solid: nut, print: flip },
    { id: 'peg', name: 'Peg', qty: 12, color: 'b', solid: pin, print: same, note: 'Use a brim' },
  ];

  // Where everything sits. s = motion state --------------------------------------------
  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
  const ry = a => new Matrix4().makeRotationY(a), rx = a => new Matrix4().makeRotationX(a), rz = a => new Matrix4().makeRotationZ(a);
  const mul = (...q) => q.reduce((a, b) => a.multiply(b), new Matrix4());
  const car = s => mul(T(0, 0, s.zr), T(0, 0, R), ry(-Math.atan2(s.zf - s.zr, WB)), rx(s.roll), T(0, 0, -R));
  const rearAt = s => mul(car(s), T(d.xr, 0, d.pz), ry(-s.ar));
  const front = (s, side) => mul(car(s), T(d.xf, side * ARM_Y, d.pz), ry(side > 0 ? s.afl : s.afr), rz(Math.PI));
  const wheelTo = side => rx(side > 0 ? Math.PI / 2 : -Math.PI / 2);          // wheel axis Z -> inward along Y
  const onDeck = (part, away, ...place) => ({ part, away, shell: true, at: s => mul(car(s), T(0, 0, d.top), ...place.map(q => typeof q === 'function' ? q(s) : q)) });
  const inst = [
    { part: 'chassis', at: car, away: [0, 0, 0] },
    onDeck('body', [0, 0, 46]),
    onDeck('panel-right', [0, 30, 34]), onDeck('panel-left', [0, -30, 34]),
    onDeck('engine', [-6, 0, 74], T(0, 0, 9.5)),
    onDeck('turret', [0, 0, 84], T(GUN_X, 0, ROOF), s => rz(s.turret)),
    onDeck('gun', [0, 0, 100], T(GUN_X, 0, ROOF), s => rz(s.turret), T(0, 0, B.gunOff)),
    onDeck('bumper', [30, 0, 40], T(NOSE, 0, 0)), onDeck('tail', [-28, 0, 40], T(TAIL, 0, 0), rz(Math.PI)),
    { part: 'reararm', at: rearAt, away: [-28, 0, -36] },
  ];
  const lift = { windscreen: [10, 0, 62], sidewindow: [0, 14, 60], corner: [8, 12, 60], louvre: [-4, 0, 62], hood: [6, 0, 62], slash: [0, 42, 34] };
  for (const [id, q] of Object.entries(B.plates)) q.at.forEach((m, i) => inst.push(onDeck(id, lift[id].map((v, k) => k === 1 && i ? -v : v), m)));
  for (const s of [1, -1]) {
    inst.push(onDeck('lamp', [40, 0, 40], T(NOSE + 3.4, s * 17, -3.6), ry(Math.PI / 2)), onDeck('lamp', [-38, 0, 40], T(TAIL - 3.6, s * 11, 1.2), ry(-Math.PI / 2)));
    inst.push(onDeck('peg', [18, 0, 42], T(NOSE - 4.75, s * 5, 3), ry(Math.PI / 2)), onDeck('peg', [-14, 0, 42], T(TAIL + 4.75, s * 4.5, 4), ry(-Math.PI / 2)));
    for (const x of [33, 67]) inst.push(onDeck('peg', [0, s * 16, 38], T(x, s * 22.7, 4.5), rx(-s * Math.PI / 2)));
    for (const [x, y] of [[-21, 9.5], [112, 6]]) inst.push(onDeck('peg', [0, 0, 20], T(x, s * y, -DECK_T)));
  }
  // Gear angles: a tooth of the driving gear always faces a gap of the driven one
  const follow = (dir, drawn) => dir + Math.PI - Math.PI / Z_SMALL - (drawn - dir) * Z_BIG / Z_SMALL;
  const aMid0 = follow(0, 0), aFly0 = follow(CLIMB, aMid0);
  const midAt = s => mul(rearAt(s), T(LAY[0], FACE, LAY[1]), ry(-s.spin * 3 - aMid0), rx(Math.PI / 2));
  const flyAt = s => mul(rearAt(s), T(FLY[0], FACE, FLY[1]), ry(s.spin * RATIO - aFly0), rx(Math.PI / 2));
  if (fly) inst.push(
    { part: 'axlegear', at: s => mul(rearAt(s), T(-ARM, FACE - 5.2, 0), ry(s.spin), rx(Math.PI / 2)), away: [-64, 0, -36] },
    { part: 'midgear', at: midAt, away: [-46, 0, -4] },
    { part: 'hub', at: flyAt, away: [-28, 0, 12] },
    { part: 'collar', at: s => mul(flyAt(s), T(0, 0, HUB_T + stack)), away: [-28, -46, 12] });
  else inst.push({ part: 'spool', at: s => mul(rearAt(s), T(-ARM, -sl / 2, 0), ry(s.spin), rx(-Math.PI / 2)), away: [-56, 0, -36] });
  for (const [x, side] of spots) inst.push({ part: 'shock', at: s => mul(car(s), T(x, side * ARM_Y, d.deck)), away: [0, side * 4, 20] });
  const outR = INNER + W, outF = INNER + Wf;
  for (const side of [1, -1]) {
    const rw = s => mul(rearAt(s), T(-ARM, side * outR, 0), ry(s.spin), wheelTo(side));
    const fw = s => mul(front(s, side), T(-ARM, -side * (outF - ARM_Y), 0), rz(Math.PI), ry(s.spinF), wheelTo(side));
    const ra = y => [-64, side * y, -36], fa = y => [22, side * y, -36];
    inst.push({ part: 'frontarm', at: s => front(s, side), away: fa(5) }, { part: 'rearrim', at: rw, away: ra(28) }, { part: 'frontrim', at: fw, away: fa(32) },
      { part: 'reartire', at: rw, away: ra(52) }, { part: 'fronttire', at: fw, away: fa(50) },
      { part: 'nut', at: s => mul(rw(s), rx(Math.PI)), away: ra(74) }, { part: 'nut', at: s => mul(fw(s), rx(Math.PI)), away: fa(70) });
  }

  // Bought parts, drawn but never exported ----------------------------------------------
  const bought = [];
  const rod = (len, where, away, shell) => bought.push({ kind: 'rod', r: p.rod / 2, len, at: where, away, shell });
  rod(d.axleL, s => mul(rearAt(s), T(-ARM, 0, 0)), [-64, 0, -36]);
  rod(12, s => mul(car(s), T(GUN_X, 0, d.top + ROOF + B.pivot), rz(s.turret)), [0, 0, 92], true);
  if (fly) {
    rod(d.layL, s => mul(rearAt(s), T(LAY[0], 0, LAY[1])), [-46, 0, -4]);
    rod(d.flyL, s => mul(rearAt(s), T(FLY[0], 0, FLY[1])), [-28, 0, 12]);
    for (let i = 0; i < d.washers; i++) bought.push({ kind: 'washer', r: WASHER.r, hole: WASHER.hole, t: p.washerT,
      at: s => mul(flyAt(s), T(0, 0, HUB_T + i * p.washerT)), away: [-28, -8 - i * 4, 12] });
  }
  for (const side of [1, -1]) {
    rod(d.stubL, s => mul(front(s, side), T(-ARM, -side * (Y0 + d.stubL / 2 - ARM_Y), 0)), [22, side * 18, -36]);
    rod(d.pinR, s => mul(car(s), T(d.xr, side * (Y0 + d.pinR / 2), d.pz)), [0, side * 26, 0]);
    rod(d.pinF, s => mul(car(s), T(d.xf, side * (Y0 - GAP - EAR + d.pinF / 2), d.pz)), [0, side * 26, 0]);
    const ring = { kind: 'ring', r: g + p.ringCS / 2, tube: p.ringCS / 2 };
    if (!tpu) {
      rear.rings.forEach((c, i) => bought.push({ ...ring, at: s => mul(rearAt(s), T(-ARM, side * (outR - c), 0), ry(s.spin)), away: [-64, side * (66 - i * 5), -36] }));
      slim.rings.forEach(c => bought.push({ ...ring, at: s => mul(front(s, side), T(-ARM, -side * (outF - c - ARM_Y), 0), ry(-s.spinF)), away: [22, side * 62, -36] }));
    }
  }
  const up = new Vector3(0, 0, 1);
  for (const [x, side] of spots) {
    const isRear = x < WB / 2;
    bought.push({ kind: 'spring', r: (p.springOD - p.wire) / 2, wire: p.wire / 2, coils: p.coils, away: [0, 0, 5],
      at: s => {
        const arm = isRear ? rearAt(s) : front(s, side);
        const a = new Vector3(-SEAT, isRear ? side * ARM_Y : 0, ARM_H - CUP).applyMatrix4(arm);
        const b = new Vector3(x, side * ARM_Y, d.springTop).applyMatrix4(car(s));
        const v = b.clone().sub(a), len = v.length();
        return new Matrix4().compose(a, new Quaternion().setFromUnitVectors(up, v.normalize()), new Vector3(1, 1, len));
      } });
  }
  if (!fly) bought.push({ kind: 'band', away: [0, 0, -14], at: s => {
    const c = car(s), hook = new Vector3(d.hookX + 1, 0, d.hookZ).applyMatrix4(c);
    const grip = SPOOL_R + 0.8 + s.turns * 0.35;
    const axle = new Vector3(-ARM, 0, 0).applyMatrix4(rearAt(s));
    const end = s.turns > 0.02 ? axle.clone().add(new Vector3(0, 0, grip)) : hook.clone().lerp(axle.clone().add(new Vector3(0, 0, 2)), 0.72);
    return { hook, end, axle, grip, wound: s.turns > 0.02 };
  } });

  // Bill of materials ------------------------------------------------------------------
  const steel = 0.00785, f = n => n.toFixed(0);
  const cutList = [[1, d.axleL], ...(fly ? [[1, d.layL], [1, d.flyL]] : []), [2, d.stubL], [2, d.pinF], [2, d.pinR], [1, 12]];
  const rodLen = cutList.reduce((a, [n, l]) => a + n * l, 0);
  const ringV = 2 * Math.PI * (g + p.ringCS / 2) * Math.PI * (p.ringCS / 2) ** 2;
  const springV = p.coils * Math.PI * (p.springOD - p.wire) * Math.PI * (p.wire / 2) ** 2;
  const washerG = Math.PI * (WASHER.r ** 2 - WASHER.hole ** 2) * p.washerT * steel;
  const shopping = [
    ...(fly ? [{ name: `${d.washers} steel washers, M8 wide (DIN 9021)`, detail: `24 mm outside, 8.4 mm hole, ${p.washerT} mm thick`, tr: 'M8 kaporta pulu DIN 9021', grams: d.washers * washerG }] : []),
    { name: `Rod, ${p.rod} mm`, detail: `Cut ${cutList.map(([n, l]) => `${n} × ${f(l)} mm`).join(', ')} (${f(rodLen)} mm in total)`, tr: `${p.rod} mm çelik mil`, grams: rodLen * Math.PI * (p.rod / 2) ** 2 * steel },
    ...(tpu ? [] : [{ name: `6 O-rings, ${p.ringID} × ${p.ringCS} mm`, detail: 'Two on each rear tire, one on each front tire', tr: `o-ring ${p.ringID}x${p.ringCS}`, grams: 6 * ringV * 0.0013 }]),
    { name: '4 springs from click pens', detail: `About ${p.springL} mm long, ${p.springOD} mm wide`, tr: 'tükenmez kalem yayı', grams: 4 * springV * steel },
    ...(fly ? [] : [{ name: '1 rubber band', detail: `About ${Math.round(d.hookX / 10) * 10 - 10} mm long lying flat`, tr: `${Math.round(d.hookX / 10) - 1} cm paket lastiği`, grams: 0.8 }]),
    { name: 'Super glue and a little grease', detail: fly ? 'Grease the gears and both inner rods' : 'Grease the axle holes', tr: 'japon yapıştırıcısı', grams: 0 },
  ];

  const motion = buggyMotion(p, d);
  const k = springRate(p), inertia = d.washers * washerG / 1000 / 2 * (WASHER.r ** 2 + WASHER.hole ** 2) * 1e-6;   // kg m2
  const steps = [
    'Cut the rod to the lengths in the parts list and smooth the ends.',
    ...(fly ? [
      'Flywheel: push the washers onto the hub and centre them, then press and glue the collar tight against them. It must spin without wobbling.',
      'Gearbox: hold the flywheel between the two posts of the rear arm and push its rod through. Do the same with the middle gear. The rods stay still and the gears spin on them, so keep glue away and add a little grease.',
      'Slide the long rod through the arm and the axle gear. Line the axle gear up with the small teeth of the middle gear and glue it to the rod. Turn the rod: the flywheel must spin nine times faster.',
    ] : ['Slide the long rod through the rear arm and the spool. Add a drop of super glue to the spool: it must turn with the rod.']),
    `Wheels: glue each rim into its tire, outer faces level.${tpu ? '' : ' Stretch two O-rings into the grooves of the wide tires and one into the narrow ones.'}`,
    'Glue the wide wheels to the long rod, then add the wheel nuts.',
    'Push the four shocks up through the deck from below and drop a pen spring into each.',
    'Set the springs into the cups on the arms, hold each arm in place and push the short pins in from the outside.',
    'Press the two medium rods into the front arms. Slide on the narrow wheels, then press on the wheel nuts. The wheels must spin freely.',
    ...(fly ? [] : ['Loop the band around the front hook, pull it back and catch the other end on the spool tooth.']),
    'Glue the dark plates into their pockets on the body and side panels. Try each one dry first.',
    'Press four pegs into the deck and push the body on. Fix the side panels, bumper and tail plate with two pegs each; the side panels also cover the pins.',
    'Drop in the engine and the lamps. Hang the gun in the turret on the shortest rod, and press the turret onto the roof pin. You can turn and tilt it by hand.',
    fly ? 'Press the car down lightly, push it forward two or three times to spin up the flywheel, and let go.' : 'Pull the car backwards to wind the band, then let go.',
  ];
  return { parts, inst, bought, shopping, motion, steps, dims: d, inside: true, sound: { kind: 'car', from: fly ? 2.9 : 3.8, wind: fly ? 0 : 3 },
    facts: grams => {
      const load = grams / 1000 * 9.81 / 2, perSpring = load * (ARM / SEAT) / 2;   // half the car on each axle, two springs, lever ARM:SEAT
      const sink = Math.max(0, (perSpring / k - 1) * (ARM / SEAT)), travel = DROOP + BUMP;
      const feel = sink >= travel ? 'Too soft: the car sits on its stops' : sink < 0.3 ? 'Too stiff: the springs will hardly move' : 'Good match for this car';
      const extra = inertia * (RATIO / (R / 1000)) ** 2;                              // flywheel energy, seen as extra moving mass
      return [
        ['Size', `${f(NOSE + 7.4 - TAIL + 7)} × ${f(2 * (outR + 3.8))} × ${f(d.top + ROOF + 13)} mm`],
        ...(fly ? [['Flywheel', `${f(d.washers * washerG)} g of steel, ${RATIO} turns per wheel turn`],
          ['Push and go', `keeps rolling like a ${(extra + grams / 1000).toFixed(1)} kg car`]] : [['Band power', `about ${(motion.power / 1000).toFixed(1)} m, then it coasts`]]),
        ['Spring stiffness', `${k.toFixed(2)} N/mm`],
        ['Suspension', sink >= travel || sink < 0.3 ? feel : `${feel} (sinks ${sink.toFixed(1)} of ${travel} mm)`],
      ];
    } };
}

export const springRate = p => 77000 * p.wire ** 4 / (8 * (p.springOD - p.wire) ** 3 * p.coils);

// The test track repeats every PERIOD mm: [position, height, which wheels]
export const TRACK = { period: 330, radius: 11, bumps: [[155, 3.5, 0], [225, 4.4, 1], [288, 4.4, -1]] };

export function buggyMotion(p, d) {
  const { period, radius: rb, bumps } = TRACK, R = d.R;
  const lift = (x, side) => {
    let z = 0;
    for (const [bx, h, w] of bumps) if (w === 0 || w === side) {
      let dx = ((x - bx) % period + period) % period; if (dx > period / 2) dx -= period;
      const r = R + rb; if (Math.abs(dx) < r) z = Math.max(z, Math.sqrt(r * r - dx * dx) - (rb - h) - R);
    }
    return z;
  };
  const turnsMax = 100 / (Math.PI * 2 * (SPOOL_R + 1)), power = turnsMax * 2 * Math.PI * R;  // 100 mm of band wound in
  const fly = p.drive === 'flywheel';
  const T = 14, back = fly ? 0 : 3, hold = fly ? 0.6 : 3.6, end = period * 5;   // the flywheel car is pushed for 2 s, the band car is pulled back first
  const N = T * 240, rows = [], ease = u => u * u * (3 - 2 * u);
  // Speed profile after release: quick launch, long coast. Integrated, then scaled to finish on a whole track period.
  const speed = u => u <= 0 ? 0 : fly ? Math.min(ease(Math.min(1, u / 2)), Math.max(0, (T - hold - 0.4 - u) / (T - hold - 2.4))) : (1 - Math.exp(-u * 3)) * Math.max(0, 1 - u / (T - hold - 0.4)) ** 0.8;
  let area = 0; const cum = new Float32Array(N + 1);
  for (let i = 1; i <= N; i++) { area += speed(i / 240 - hold) / 240; cum[i] = area; }
  let zr = 0, zf = 0, vr = 0, vf = 0;
  const y = d.inner + d.W / 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), h = 1 / 240;
  for (let i = 0; i <= N; i++) {
    const t = i / 240;
    const x = fly ? end * cum[i] / area : t < back ? -power * ease(t / back) : t < hold ? -power : -power + (end + power) * cum[i] / area;
    const rl = lift(x, 1), rrr = lift(x, -1), fl = lift(x + WB, 1), fr = lift(x + WB, -1);
    const roll = Math.atan((rl - rrr) / (2 * y));                       // the one-piece rear arm carries roll into the car
    const tr = (rl + rrr) / 2, tf = (fl + fr) / 2, w = 26, c = 0.45;
    vr += (w * w * (tr - zr) - 2 * c * w * vr) * h; zr += vr * h;
    vf += (w * w * (tf - zf) - 2 * c * w * vf) * h; zf += vf * h;
    zr = clamp(zr, tr - BUMP + 0.5, tr + DROOP);
    const lo = Math.max(fl - y * Math.sin(roll), fr + y * Math.sin(roll)) - BUMP + 0.5, hi = Math.min(fl - y * Math.sin(roll), fr + y * Math.sin(roll)) + DROOP;
    zf = lo < hi ? clamp(zf, lo, hi) : (lo + hi) / 2;
    const ang = rel => Math.asin(clamp((RISE - clamp(rel, -DROOP, BUMP)) / ARM, -1, 1));
    const turns = fly ? 0 : t < hold ? -x / power * turnsMax : Math.max(0, -x / power * turnsMax);
    rows.push({ x, zr, zf, roll, ar: ang(tr - zr), afl: ang(fl - zf - y * Math.sin(roll)), afr: ang(fr - zf + y * Math.sin(roll)), spin: x / R, spinF: x / R, turns, turret: 0.55 * Math.sin(t / T * 4 * Math.PI) });
  }
  const labels = t => fly ? (t < hold ? 'Ready' : t < hold + 2 ? 'Push: flywheel spins up' : 'Flywheel drives the car') : t < back ? 'Pulling back, band winds up' : t < hold ? 'Ready' : rows[Math.round(t * 240)].turns > 0 ? 'Band power' : 'Coasting';
  return { duration: T, power, at: t => rows[Math.min(N, Math.max(0, Math.round(t * 240)))], label: labels, start: 5.2 };
}

export const buggyRest = d => ({ x: 0, zr: 0, zf: 0, roll: 0, ar: d.a0, afl: d.a0, afr: d.a0, spin: 0, spinF: 0, turns: 0, turret: 0 });
export const LIMITS = { ARM, RISE, DROOP, BUMP };
