import { Matrix4, Vector3, Quaternion } from 'three';
import { Manifold, cyl, box, poly, circle, union, sideY } from './kit.js';
import { gearOutline } from './gears.js';
import { facet, facet3, engrave, emboss } from './inlay.js';

export const buggy = {
  id: 'buggy',
  title: 'Muscle buggy', tab: 'Buggy',
  tagline: 'Push it along the floor to spin up the steel flywheel, then let go.',
  colors: [['Body', '#d3271b'], ['Chassis and cabin', '#2a2d33'], ['Rims and bumper', '#b9bec4']],
  palettes: [['Red', ['#d3271b', '#2a2d33', '#b9bec4']], ['Desert', ['#d9b98a', '#2a2d33', '#e2703a']], ['Night', ['#1f4e5f', '#2a2d33', '#d9a441']], ['Army', ['#6f6b45', '#2a2d33', '#d9c3a0']]],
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
const GAP = 0.5, SKIN = 26.6, FLANK = 32.6, INNER = Y1 + 2.6, SPOOL_R = 2.5;   // side play of the arms, body side, outer face of the flanks, inner face of the tires
const NOSE = 122, TAIL = -25, ROOF = 25, GUN_X = 46, TONGUE = 7, REACH = 3.2, LIP = 3.4;   // the bumper and the tail plate slide over tongues on body and deck: half width, length, height above the deck
// Friction drive: two 36:12 stages. Angles and positions are in the swing arm's own frame, pivot at the origin.
const MOD = 0.8, Z_BIG = 36, Z_SMALL = 12, MESH = MOD * (Z_BIG + Z_SMALL) / 2 + 0.12, CLIMB = 40 * Math.PI / 180, FACE = 10.7;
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
  const stack = Math.min(p.washers, Math.floor((2 * FACE - HUB_T - 0.4 + 0.001) / p.washerT));
  return { R, g, h, pz, deck, top, a0, aDroop, springTop, wideTread, slimTread, inner: INNER, W: wideTread.W, Wf: slimTread.W, rimR: g - 3.9,
    cupD: p.springOD + 0.8, hookX, hookZ: R + SPOOL_R + slope * hookX, xr: ARM, xf: WB - ARM, washers: stack,
    axleR: 2 * (INNER + wideTread.W) - 1, axleF: 2 * (INNER + slimTread.W) - 1, pinL: 16, gearL: 2 * (Y0 + 4) };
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

// Body, the dark core that fills it, bumper, tail plate and gun. x = 0 is the rear axle, z = 0 the top of the deck. No part needs supports.
function buildBody(p, d) {
  const shockX = [ARM - SEAT, WB - ARM + SEAT], flat = cs => cs.extrude(60).translate(0, 0, -10), g = 0.25;
  const rect = (x0, x1, h) => poly([[x0, -h], [x1, -h], [x1, h], [x0, h]]);

  // Core: engine, cabin and hood panel in one piece. It stands on the deck and comes up through one long opening in the body ----------------------
  const WALL = 12.7, SIDE = 21.4, BACK = -18.9;
  const panel = poly([[78, -10], [87, -10], [103, -7.4], [108, -3.8], [108, 3.8], [103, 7.4], [87, 10], [78, 10]]);
  const outline = add2([rect(BACK, 24, WALL), poly([[22, -14], [28, -SIDE], [64, -SIDE], [80, -12.5], [80, 12.5], [64, SIDE], [28, SIDE], [22, 14]]), panel]);
  const foot = poly([[20, 0], [23, 0], [SIDE - 0.1, 1.7], [20, 1.7]]), feet = (grow, x0, x1) => both(s => { const f = alongX(foot.offset(grow, 'Miter', 3), x0, x1); return s > 0 ? f : f.mirror([0, 1, 0]); });
  let cabin = hull([22, 14, 0], [28, SIDE, 0], [64, SIDE, 0], [80, 12.5, 0], [22, 14, 14.6], [28, SIDE, 13], [64, SIDE, 13], [80, 12.5, 11.4], [36, 12.5, ROOF], [56, 12.5, ROOF]);
  const panes = [];
  const pane = (at, shape, bars) => panes.push(at.pocket(bars ? shape.subtract(bars) : shape, 0));               // sunk glass; the bars stay level with the frame
  const slats = (xs, h) => add2(xs.map(y => poly([[-h, y - 0.65], [h, y - 0.65], [h, y + 0.65], [-h, y + 0.65]])));
  pane(facet([56, 0, ROOF], [0, 1, 0], [24, 0, -13.6], [13.6, 0, 24]), poly([[-10.6, 1.8], [10.6, 1.8], [10.6, 25], [-10.6, 25]]), add2([poly([[-0.6, 0], [0.6, 0], [0.6, 30], [-0.6, 30]]), line(3, 20, 8, 5, 0.8), line(5, 20, 10, 5, 0.8)]));
  for (const s of [1, -1]) {
    pane(facet([0, s * SIDE, 13], [1, 0, 0], [0, -s * 8.9, 12], [0, s * 12, 8.9]), poly([[31.6, 1.7], [61.4, 1.7], [55.2, 13.2], [37.2, 13.2]]), add2([line(47.2, 0, 47.2, 16, 1.4), line(54, 0, 50, 16, 0.8), line(56.4, 0, 52.4, 16, 0.8)]));
    const front = facet3([56, s * 12.5, ROOF], [80, s * 12.5, 11.4], [64, s * SIDE, 13], [50, 0, 0]), rear = facet3([36, s * 12.5, ROOF], [22, s * 14, 14.6], [28, s * SIDE, 13], [50, 0, 0]);
    pane(front, poly(front.corners).offset(-1.4, 'Miter', 1.2));
    pane(rear, poly(rear.corners).offset(-1.4, 'Miter', 1.2));
  }
  pane(facet([36, 0, ROOF], [0, 1, 0], [-14, 0, -10.4], [-10.4, 0, 14]), poly([[-10.4, 1.8], [10.4, 1.8], [11, 15.4], [-11, 15.4]]), slats([4, 6.8, 9.6, 12.4], 12));
  cabin = cabin.subtract(union(panes));

  // Hood panel: hexagon mesh and an air scoop with a lightning badge
  const mesh = [];
  for (let i = -5; i <= 4; i++) for (let j = -4; j <= 4; j++) mesh.push(ngon(6, 1.55).translate(94 + i * 3.3, j * 3.8 + (i & 1 ? 1.9 : 0)));
  const bolt = poly([[-5.2, 1.6], [0, -2.4], [-0.6, 0], [3.2, -0.8], [-2.2, 3], [-1.4, 0.8]]).translate(0.8, -0.2);
  let hood = panel.extrude(30).trimByPlane([-1 / 7, 0, -1], -(23.43 + 0.5) / Math.hypot(1 / 7, 1));
  hood = engrave(hood, flat(add2(mesh).intersect(panel.offset(-1.1, 'Miter', 2)).intersect(poly([[82, -12], [120, -12], [120, 12], [82, 12]]))), UP, 0.9);
  const scoop = hull([83, 6.4, 8], [84, 5.4, 15.8], [96, 4.8, 14.8], [97.6, 5.8, 8]).subtract(both(s => ybox(92, 100, 0.6, 3.9, 11, 13.6, s)));
  hood = hood.add(emboss(scoop, flat(bolt.translate(90, 0)), UP, 0.6));

  // Engine: supercharged V8 behind the cab
  const treadPlate = []; for (let i = 0; i < 14; i++) for (const s of [1, -1]) treadPlate.push(line(-17.5 + i * 2.8, s * 9.2, -16 + i * 2.8, s * (i & 1 ? 10.6 : 7.9), 0.7));
  const bank = s => {
    const cs = poly([[3, 1], [7.4, 1], [12.6, 6.2], [9, 9.8], [3, 6]].map(([y, z]) => [s * y, z])), slots = [];
    for (let k = 0; k < 9; k++) if (k !== 4) slots.push(ybox(-10.9 + k * 2.7, -9.7 + k * 2.7, 9, 30, 2.5, 20, s));
    return alongX(cs, -12, 13).subtract(union(slots));
  };
  const pipes = s => union([0, 1, 2, 3].map(k => cyl(9.5, 1.55).subtract(cyl(4, 0.85).translate(0, 0, 6.5)).rotate(-s * 24, -36, 0).translate(-6.5 + k * 5.6, s * 6.8, 1)));
  const blower = union([box(-8, 9, -3.6, 3.6, 1, 9.6), ...[0, 1, 2, 3, 4, 5].map(k => box(-7 + k * 2.7, -5.6 + k * 2.7, -4.3, 4.3, 5, 9.6)),
    Manifold.hull([box(-5, 6, -4, 4, 9.5, 10), box(-6.4, 8, -5.6, 5.6, 12, 14), box(-6, 5.5, -4.6, 4.6, 14, 15)])]).subtract(union([-3.5, 0, 3.5].map(y => xcyl(5.6, 10, y, 12.6, 1.25))));
  const belt = alongX(add2([circle(3.3).translate(0, 7.6), circle(2.4).translate(-1.6, 2.6)]).hull(), 13, 14.8).subtract(alongX(add2([circle(2).translate(0, 7.6), circle(1.2).translate(-1.6, 2.6)]), 14.2, 16));
  const engine = union([add2(treadPlate).extrude(0.6).translate(0, 0, 1.29), box(-13, 14, -5, 5, 1, 6), both(bank), blower, belt, both(pipes), union([16.5, 18.6].map(x => cyl(3.4, 0.9).translate(x, 6.5, 1)).concat([box(15.6, 20.4, -8, -3, 1, 4.6)]))])
    .intersect(box(BACK, 22, -WALL + 0.1, WALL - 0.1, 1, 40)).translate(0, 0, 9.5);

  // Room for the gears, the flywheel and the two posts of the rear arm; sloped ceilings, so it prints without supports
  const half = FACE + 0.5, fx = ARM + FLY[0] + 1, fz = FLY[1] - CLEAR - DECK_T;
  const room = union([
    box(-17.2, 24, -half, half, -1, 7.6).subtract(box(-18, 17, -0.8, 0.4, -2, 9)),                        // a rib between the gears holds up the engine floor
    sideY(octagon(fx, fz, WASHER.r + 1.4), -half, half), box(fx - WASHER.r - 1.4, fx + WASHER.r + 1.4, -half, half, -1, fz),
    alongX(poly([[-18.9, -1], [18.9, -1], [18.9, 7.8], [half - 0.1, 15.6], [0.1 - half, 15.6], [-18.9, 7.8]]), 26.6, 42),
  ]);
  const studsOn = list => flat(mirrored(add2(list.map(([x, y]) => ngon(8, 0.75).translate(x, y)))));
  let core = union([box(BACK, 24, -WALL, WALL, 0, 10.9), engine, emboss(cabin, studsOn([[38.2, 10.6], [53.8, 10.6]]), UP, 0.5), hood, feet(0, 44, 62), feet(0, 28.5, 32)]).subtract(room);
  core = core.add(cyl(4.6, 2).translate(GUN_X, 0, ROOF - 0.1));                                       // the gun turns on this pin

  // Body: a wide, angular shell around the core, with the four shock towers built in ---------------------------------------------------------------
  let body = union([
    hull([TAIL, 14, 0], [TAIL, 16, 2.5], [TAIL, 13.5, 8], [-20, 21, 0], [-20, 22.5, 3], [-19, 20, 8.5], [-16, 12.5, 13], [26, 23, 0], [26, 23.8, 6], [26, 14, 14.5]),   // rear hips
    hull([24, 22, 0], [24, 23.4, 8], [27, SKIN, 0], [27, SKIN, 9], [73, SKIN, 0], [73, SKIN, 9], [77, 21, 0], [77, 21.5, 10], [30, 23, 12.8], [68, 23, 12.4], [76, 19, 11]),   // waist
    hull([27, SKIN, 9.4], [28.6, SKIN, 0], [31.4, FLANK, 4.8], [32, FLANK, 0], [71, FLANK, 4.8], [70.6, FLANK, 0], [75, SKIN, 9.4], [73.6, SKIN, 0]),                       // flanks
    hull([NOSE, 9, 0], [NOSE, 10, 2.2], [NOSE, 8.5, 6], [118, 13, 0], [WB, 22, 0], [WB, 22.5, 4], [74, 24, 0], [74, 24.3, 7], [80, 14, 12], [76, 19, 11.5]),   // hood and nose
    hull([TAIL + 0.1, 13.4, 8.2], [-19.6, 13.5, 11], [-19.6, 13, 13], [-26.6, 13, 14.6], [-25.2, 13, 15]),   // ducktail
  ]);
  const grooves = mirrored(add2([line(82, 16.4, 119, 11), line(26, 15, 26, 40), line(75.4, 12, 75.4, 26), line(104, 11.8, 104, 23), line(112, 8, 112, 18), line(-19.5, 14, -19.5, 24)]));
  const vents = mirrored(add2([-13, -9.6, -6.2, -2.8].map(x => line(x, 15.6, x + 2, 20, 1.3)).concat([line(114.5, 2.4, 119, 2.2, 1.6), line(114.5, 5.4, 119, 5, 1.6)])));
  body = engrave(body, flat(grooves), UP, 0.5);
  body = engrave(body, flat(vents), UP, 0.9);
  body = emboss(body, studsOn([[-22.4, 11], [31, 24.4], [36, 24.7], [66, 24.6], [71, 24.4], [99, 17], [108, 13.4], [19.5, 17.5]]), UP, 0.5);
  const claws = add2([0, 1, 2, 3].map(k => poly([[37 + k * 6.4, 1.4], [40.4 + k * 6.4, 1.4], [44.6 + k * 6.4, 8.4], [41.2 + k * 6.4, 8.4]])));
  for (const s of [1, -1]) {
    body = engrave(body, yside(add2([line(26, 4.8, 80, 4.8, 0.5)]), 25, 40, s), [0, s, 0], 0.5);
    body = body.subtract(yside(claws, FLANK - 3.6, 50, s));                                              // four claw marks in each flank
    body = emboss(body, yside(add2([[34, 2.4], [67.4, 2.4]].map(([x, z]) => ngon(8, 0.75).translate(x, z))), 25, 50, s), [0, s, 0], 0.5);
  }
  const inner = d.cupD / 2, outer = inner + 1.1, tall = d.springTop - d.top, BAY = 14.9;                     // shock tower: closed on top, the spring pushes up into it
  const towers = [], bays = [], bores = [];
  for (const x of shockX) for (const s of [1, -1]) {
    const at = q => q.translate(x, s * ARM_Y, 0);
    bays.push(ybox(x - 5.6, x + 5.6, BAY, 40, 3, 40, s));
    towers.push(at(cyl(tall + 1.2, outer)), at(ngon(6, outer - 0.6).extrude(1.2).translate(0, 0, tall + 1.19)), ybox(x - 1.4, x + 1.4, BAY - 0.5, ARM_Y - outer + 0.6, 0, tall + 1.2, s));
    bores.push(at(cyl(tall + 1, inner).translate(0, 0, -1)));
    if (tall - 5 > 2) bores.push(at(union([45, 135].map(a => box(-1.7, 1.7, -10, 10, 4, tall - 1).rotate(0, 0, a)))).intersect(ybox(x - 9, x + 9, BAY, 40, 0, 40, s)));   // windows show the spring working
  }
  const tongue = (at, dir, z0, z1) => union([box(Math.min(at - dir, at + dir * REACH), Math.max(at - dir, at + dir * REACH), -TONGUE, TONGUE, z0, z1),
    both(s => cyl(z1 - z0, 0.4).translate(at + dir * REACH * 0.55, s * (TONGUE - 0.15), z0))]);          // the small ribs click into the bumper
  const tongues = (z0, z1) => tongue(NOSE, 1, z0, z1).add(tongue(TAIL, -1, z0, z1));
  body = body.subtract(union(bays)).add(union(towers)).subtract(union(bores)).subtract(outline.offset(g, 'Miter', 2).extrude(60).translate(0, 0, -1)).subtract(feet(g, 43, 63).add(feet(g, 27.5, 33))).add(tongues(0, LIP));

  // Gun: turns on the pin in the roof. Printed upside down on its flat top --------------------------------------------------------------------------
  const TOP = 11.6, notch = Array.from({ length: 16 }, (_, i) => circle(0.8).translate(8.4, 0).rotate(i * 22.5)), tube = (a, x0, x1) => alongX(octagon(0, TOP - a, a), x0, x1);
  const gun = union([circle(8.2).subtract(add2(notch)).extrude(2.2), cyl(3.6, 7.5, 3.9).translate(0, 0, 2.19), box(-9, 8, -3.5, 3.5, 5.4, TOP),
    both(s => yside(poly([[-4.6, 2], [4.6, 2], [3, TOP], [-3, TOP]]), 3.4, 5.4, s)), both(s => ycyl(s > 0 ? 5.3 : -6.2, s > 0 ? 6.2 : -5.3, 0, 8.4, 1.7)),
    Manifold.hull([box(-4, 4, 5.3, 5.5, 6, TOP), box(-4.6, 4.2, 6.4, 10, 7, TOP)]), both(s => ybox(-13, -8.5, 1.2, 2.8, 7, TOP, s)), box(-13, -11.6, -2.8, 2.8, TOP - 1.6, TOP),
    tube(2.3, 7.9, 22), tube(1.7, 21.9, 33), tube(2.3, 32.9, 38)])
    .subtract(cyl(5, 2 + p.press + 0.05).translate(0, 0, -0.01)).subtract(union([10.5, 13.5, 16.5, 19.3].map(x => ycyl(-4, 4, x, TOP - 2.3, 0.75))))
    .subtract(xcyl(34, 40, 0, TOP - 2.3, 0.9)).subtract(union([34.2, 36.2].map(x => box(x, x + 0.9, -4, 4, TOP - 3.1, 20))))
    .subtract(union([-6, -3.6, -1.2, 1.2, 3.6].map(x => box(x, x + 1, -2.3, 2.3, TOP - 0.6, 20))).add(box(-2.8, 2.4, 6.9, 9.4, TOP - 0.6, 20)));

  // Bumper and tail: they slide over the tongues of body and deck and hold both together. Printed on their backs -------------------------------------
  const PLATE = 5, k = p.press + 0.05;
  const socket = box(-1, REACH + 0.2, -TONGUE - k, TONGUE + k, -DECK_T - k, LIP + k).add(both(s => cyl(DECK_T + LIP + 2 * k, 0.5).translate(REACH * 0.55, s * (TONGUE - 0.05), -DECK_T - k)));
  const lamp = (y, z, x, rr) => [xcyl(0, x, y, z, rr, rr - 0.4), xcyl(x - 1.4, x + 1, y, z, rr - 1.1), xcyl(x - 1.6, x + 0.2, y, z, rr - 1.9, rr - 2.7)];   // housing, recess, lens
  const tusk = y => Manifold.hull([box(1, PLATE + 0.6, y - 1.25, y + 1.25, -13.4, 4.6), box(1, PLATE + 4.4, y - 1, y + 1, -7.5, -1.5)]);
  const wingOut = poly([[-12, 5], [12, 5], [21.5, 1.6], [23.5, -4], [17.5, -11], [9, -14], [-9, -14], [-17.5, -11], [-23.5, -4], [-21.5, 1.6]]), front = [1, -1].map(s => lamp(s * 17, -3.6, PLATE + 2.2, 4.2));
  const bumper = union([alongX(wingOut, 0, PLATE - 1), alongX(wingOut.intersect(rect(-11, 11, 30).offset(0.01)).add(wingOut.subtract(wingOut.offset(-1.5, 'Miter', 2))), 0, PLATE), union([-9, -4.5, 0, 4.5, 9].map(tusk)), ...front.map(l => l[0]),
    both(s => alongX(poly([[s * 12, 0.4], [s * 20, -0.4], [s * 20, 0.6], [s * 12, 1.8]]), 0, PLATE))]).subtract(union(front.map(l => l[1]))).add(union(front.map(l => l[2]))).subtract(socket)
    .subtract(union([-6.75, -2.25, 2.25, 6.75].map(y => alongX(poly([[y - 1, -5], [y + 1, -5], [y + 1, -11.4], [y, -12.4], [y - 1, -11.4]]), -1, 20)))).subtract(union([-6.75, -2.25, 2.25, 6.75].map(y => box(PLATE - 1, 20, y - 0.9, y + 0.9, -5.1, 3.4))));
  const tailOut = poly([[-13, 7.6], [13, 7.6], [15.6, 2.4], [15.6, -3], [11, -9], [-11, -9], [-15.6, -3], [-15.6, 2.4]]), grid = [], back = [1, -1].map(s => lamp(s * 11, 1.2, PLATE + 1.8, 3.8));
  for (let i = -5; i <= 5; i++) for (let j = -2; j <= 2; j++) if ((i + j) % 2 === 0) grid.push(ngon(4, 1.25).translate(i * 1.25, 3 + j * 1.25));
  const tail = union([alongX(tailOut, 0, PLATE), alongX(tailOut.subtract(tailOut.offset(-1.4, 'Miter', 2)), 0, PLATE + 0.8), ...back.map(l => l[0]),
    both(s => xcyl(0, PLATE + 3, s * 6.6, -5.6, 2.3)), Manifold.hull([box(0, PLATE, -2, 2, -8, -3.2), box(0, PLATE + 3, -1.2, 1.2, -7, -4.2)])])
    .subtract(both(s => xcyl(4, 12, s * 6.6, -5.6, 1.4))).subtract(union(back.map(l => l[1]))).add(union(back.map(l => l[2])))
    .subtract(alongX(add2(grid), PLATE - 0.8, 9)).subtract(ycyl(-3, 3, PLATE + 1.4, -5.6, 0.8)).subtract(socket);
  return { body, core, gun, bumper, tail, tongues, gunTop: TOP };
}

export function buildBuggy(p) {
  const d = buggyDims(p), { R, W, Wf } = d, fly = p.drive === 'flywheel';
  const tight = p.rod / 2 + p.press, loose = p.rod / 2 + p.slide;

  // Chassis: flat deck with side sills that carry both arms, printed upside down --------------------------------------
  const B = buildBody(p, d), half = [[TAIL, 14], [-22, 21], [-10, 24], [24, 24], [28, SKIN], [72, SKIN], [77, 24], [104, 24], [118, 13.5], [NOSE - 0.5, 9]];
  let deck2 = poly([...half.map(([x, y]) => [x, -y]), ...half.slice().reverse()]);
  const rect = (x0, x1, h) => poly([[x0, -h], [x1, -h], [x1, h], [x0, h]]);
  const spots = [[ARM - SEAT, 1], [ARM - SEAT, -1], [WB - ARM + SEAT, 1], [WB - ARM + SEAT, -1]];
  const open = fly ? [rect(-16.8, 49.5, FACE + 0.5), rect(22, 44, 19)] : [rect(-13, 49.5, FACE)];
  for (const c of [...open, rect(74, fly ? 102 : 84, 5).offset(2, 'Round', 2, 24)]) deck2 = deck2.subtract(c);
  for (const [x, s] of spots) deck2 = deck2.subtract(circle(d.cupD / 2 + 0.1).translate(x, s * ARM_Y));
  const sill = s => {
    let q = Manifold.hull([[29, 23, 0], [74, 23, 0], [28.6, SKIN, 0], [73.6, SKIN, 0], [32, FLANK, 0], [70.6, FLANK, 0], [32.6, FLANK, -3.6], [70, FLANK, -3.6], [37.4, 30.8, -12], [65.4, 30.8, -12], [36, SKIN, -14], [67, SKIN, -14], [36, Y1 + GAP, -14], [67, Y1 + GAP, -14], [29, Y1 + GAP, 0], [74, Y1 + GAP, 0]].map(([x, y, z]) => [x, s * y, z]));
    const out = [0, s, 0], through = cs => yside(cs, 20, 40, s);
    q = engrave(q, through(add2([line(20, -3.6, 80, -3.6), line(46, -3.6, 48.6, -15), line(54, -3.6, 51.4, -15), poly([[48.4, -5.4], [51.6, -5.4], [50.9, -12], [49.1, -12]])])), out, 0.5);
    return emboss(q, through(add2([[35.4, -2], [42.5, -2], [50, -2], [57.5, -2], [67, -2]].map(([x, z]) => ngon(8, 0.7).translate(x, z)))), out, 0.5);
  };
  let chassis = union([deck2.extrude(DECK_T).translate(0, 0, -DECK_T), both(sill), B.tongues(-DECK_T, 0)]).translate(0, 0, d.top);
  if (!fly) { const hx = d.hookX, hz = d.hookZ; chassis = chassis.add(sideY(poly([[hx - 3, d.deck + 0.5], [hx - 3, hz - 4], [hx + 2, hz - 4], [hx + 2, hz - 2.4], [hx, hz - 0.8], [hx, hz + 0.8], [hx + 1.2, hz + 1.6], [hx + 1.2, d.deck + 0.5]]), -4, 4)); }
  chassis = chassis.subtract(union([d.xr, d.xf].flatMap(x => [1, -1].map(s => yside(circle(tight).translate(x, d.pz), Y1, 40, s)))));

  // Arms: pivot at the origin, axle at x = -ARM -------------------------------------
  const tx = 8, th = (d.deck - d.pz - tx * Math.sin(d.aDroop)) / Math.cos(d.aDroop);
  const armProfile = holeR => circle(ARM_H).translate(-ARM, 0)
    .add(poly([[-ARM, -ARM_H], [tx - 2, -ARM_H], [tx, -ARM_H + 2], [tx, th - 0.4], [tx - 0.4, th], [tx - 3, th], [1.5, ARM_H], [-ARM, ARM_H]]))
    .subtract(circle(holeR).translate(-ARM, 0)).subtract(circle(loose));
  const cup = y => cyl(CUP + 1, d.cupD / 2).translate(-SEAT, y, ARM_H - CUP);
  const truss = add2([[-24.5, -16], [-14, -5.5]].map(([a, b]) => poly([[a, -2], [b, -2], [b - 1, 2], [a + 1, 2]])));
  const plainArm = union([both(s => yside(armProfile(loose).subtract(truss), Y0, Y1, s)), box(-26, -16, -Y0 - 1, Y0 + 1, -ARM_H, -2)]).subtract(cup(ARM_Y)).subtract(cup(-ARM_Y));
  let rearArm = plainArm;
  if (fly) {
    const post = circle(4).translate(...FLY).add(poly([[-13, 2], [FLY[0] - 4, FLY[1]], [FLY[0] + 4, FLY[1]], [3, 2]])).subtract(circle(tight).translate(...FLY));
    const boss = (at, s) => yside(circle(p.rod / 2 + 1.7).translate(...at).subtract(circle(tight).translate(...at)), FACE, Y0 + 0.1, s);
    rearArm = union([both(s => union([yside(armProfile(loose).subtract(circle(tight).translate(...LAY)), Y0, Y1, s), yside(post, Y0, Y0 + 4, s), boss(LAY, s), boss(FLY, s)])),
      box(-3, tx, -Y0 - 1, Y0 + 1, -ARM_H, -1.7)]).subtract(cup(ARM_Y)).subtract(cup(-ARM_Y));
  }

  // Friction drive ---------------------------------------------------------------------
  const teeth = { pressure: 25, thin: 0.15 }, big = gearOutline(MOD, Z_BIG, teeth), small = gearOutline(MOD, Z_SMALL, teeth);
  const span = 2 * FACE, stack = d.washers * p.washerT;
  const web = add2([0, 1, 2, 3, 4, 5].map(i => circle(2.6).translate(8.8, 0).rotate(i * 60)));
  const drive = fly ? {
    axleGear: union([big.subtract(web).extrude(4), cyl(14.6, 4)]).subtract(cyl(30, tight).translate(0, 0, -1)),
    midGear: union([big.subtract(web).extrude(4), small.extrude(5.6).translate(0, 0, 3.99), cyl(span, 3.2)]).subtract(cyl(span + 2, loose).translate(0, 0, -1)),
    hub: union([small.extrude(HUB_T), cyl(span, WASHER.hole - 0.05 - p.press)]).subtract(cyl(span + 2, loose).translate(0, 0, -1)),
  } : null;

  // Wheels: a rigid rim with a moulded wheel nut inside a chunky tire. Axis Z, outer face at z = 0 ----------
  const { rimR, g, h } = d, spacer = INNER - Y1 - 0.2, hubR = Math.max(3.6, p.rod / 2 + 1.9), tpu = p.tire === 'tpu', ro = rimR - 1.9;
  const windows = add2([0, 1, 2, 3, 4, 5].map(i => poly([wedge(hubR + 2.6, -0.3), wedge(ro - 1, -0.38), wedge(ro - 0.5, 0), wedge(ro - 1, 0.38), wedge(hubR + 2.6, 0.3)]).offset(-0.6, 'Round', 2, 12).offset(0.6, 'Round', 2, 12).rotate(i * 60)));
  const spokes = add2([0, 1, 2, 3, 4, 5].map(i => poly([[hubR, -1.1], [ro + 0.2, -0.7], [ro + 0.2, 0.7], [hubR, 1.1]]).rotate(i * 60 + 30)));
  const dish = circle(ro).subtract(ngon(6, hubR + 2.1)).subtract(spokes), marks = add2(Array.from({ length: 12 }, (_, i) => circle(0.6).translate((ro + rimR) / 2, 0).rotate(i * 30 + 15)));
  const rimOf = (w, hole) => cyl(w, rimR).subtract(cyl(w, ro).translate(0, 0, 3.4)).add(cyl(w + spacer, hubR)).subtract(windows.extrude(9).translate(0, 0, -1))
    .subtract(dish.extrude(2.4).translate(0, 0, -1)).subtract(ngon(6, hubR + 2.1).subtract(ngon(6, hubR + 1.3)).extrude(1.7).translate(0, 0, -1)).subtract(marks.extrude(1.7).translate(0, 0, -1)).subtract(cyl(w + 9, hole).translate(0, 0, -1));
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

  // Spool: hourglass on the rear axle with a catch for the band; axis Z ----------------
  const sl = 2 * Y0 - 0.6, m = sl / 2;
  const spool = fly ? null : poly([[0, 0], [4.2, 0], [4.2, m - 6], [SPOOL_R, m - 4.2], [SPOOL_R, m + 4.2], [4.2, m + 6], [4.2, sl], [0, sl]]).revolve(48)
    .add(sideY(poly([[0, m - 5.2], [2.2, m - 5.2], [5.4, m - 2], [5.4, m + 0.4], [0, m + 0.4]]), -1.1, 1.1))
    .subtract(cyl(sl + 2, tight).translate(0, 0, -1));

  const same = q => q, flip = q => q.rotate(180, 0, 0), onBack = q => q.rotate(0, -90, 0);
  const rear = d.wideTread, slim = d.slimTread, soft = tpu ? { material: 'TPU', note: 'Print in TPU' } : {};
  const parts = [
    { id: 'body', name: 'Body with shock towers', qty: 1, color: 'a', solid: B.body, print: same },
    { id: 'chassis', name: 'Chassis', qty: 1, color: 'b', solid: chassis, print: flip, note: 'Prints upside down' },
    { id: 'core', name: 'Cabin with engine and hood panel', qty: 1, color: 'b', solid: B.core, print: same },
    { id: 'reararm', name: fly ? 'Rear arm and gearbox' : 'Rear arm', qty: 1, color: 'b', solid: rearArm, print: same },
    { id: 'frontarm', name: 'Front arm', qty: 1, color: 'b', solid: plainArm, print: same },
    { id: 'reartire', name: 'Rear tire', qty: 2, color: 'b', solid: tireOf(rear), print: same, ...soft },
    { id: 'fronttire', name: 'Front tire', qty: 2, color: 'b', solid: tireOf(slim), print: same, ...soft },
    { id: 'bumper', name: 'Front bumper', qty: 1, color: 'c', solid: B.bumper, print: onBack, note: 'Prints on its back' },
    { id: 'tail', name: 'Tail plate', qty: 1, color: 'c', solid: B.tail, print: onBack, note: 'Prints on its back' },
    { id: 'gun', name: 'Gun', qty: 1, color: 'c', solid: B.gun, print: flip, note: 'Prints upside down, use a brim' },
    { id: 'rearrim', name: 'Rear rim', qty: 2, color: 'c', solid: rimOf(W, tight), print: same },
    { id: 'frontrim', name: 'Front rim', qty: 2, color: 'c', solid: rimOf(Wf, tight), print: same },
    ...(fly ? [
      { id: 'axlegear', name: 'Axle gear, 36 teeth', qty: 1, color: 'c', solid: drive.axleGear, print: same, note: 'Print slowly' },
      { id: 'midgear', name: 'Middle gear, 36 and 12 teeth', qty: 1, color: 'c', solid: drive.midGear, print: same, note: 'Print slowly' },
      { id: 'hub', name: 'Flywheel hub, 12 teeth', qty: 1, color: 'c', solid: drive.hub, print: same, note: 'Print slowly, use a brim' },
    ] : [{ id: 'spool', name: 'Band spool', qty: 1, color: 'c', solid: spool, print: same, note: 'Use a brim' }]),
  ];

  // Where everything sits. s = motion state --------------------------------------------
  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
  const ry = a => new Matrix4().makeRotationY(a), rx = a => new Matrix4().makeRotationX(a), rz = a => new Matrix4().makeRotationZ(a);
  const mul = (...q) => q.reduce((a, b) => a.multiply(b), new Matrix4());
  const car = s => mul(T(0, 0, s.zr), T(0, 0, R), ry(-Math.atan2(s.zf - s.zr, WB)), T(0, 0, -R));
  const rearAt = s => mul(car(s), T(d.xr, 0, d.pz), ry(-s.ar));
  const frontAt = s => mul(car(s), T(d.xf, 0, d.pz), ry(s.af), rz(Math.PI));
  const wheelTo = side => rx(side > 0 ? Math.PI / 2 : -Math.PI / 2);          // wheel axis Z -> inward along Y
  const onDeck = (part, away, ...place) => ({ part, away, shell: true, at: s => mul(car(s), T(0, 0, d.top), ...place.map(q => typeof q === 'function' ? q(s) : q)) });
  const inst = [
    { part: 'chassis', at: car, away: [0, 0, 0] },
    onDeck('core', [0, 0, 34]), onDeck('body', [0, 0, 82]),
    onDeck('gun', [0, 0, 112], T(GUN_X, 0, ROOF), s => rz(s.turret)),
    onDeck('bumper', [34, 0, 40], T(NOSE, 0, 0)), onDeck('tail', [-32, 0, 40], T(TAIL, 0, 0), rz(Math.PI)),
    { part: 'reararm', at: rearAt, away: [-28, 0, -36] }, { part: 'frontarm', at: frontAt, away: [22, 0, -36] },
  ];
  // Gear angles: a tooth of the driving gear always faces a gap of the driven one
  const follow = (dir, drawn) => dir + Math.PI - Math.PI / Z_SMALL - (drawn - dir) * Z_BIG / Z_SMALL;
  const aMid0 = follow(0, 0), aFly0 = follow(CLIMB, aMid0);
  const midAt = s => mul(rearAt(s), T(LAY[0], FACE, LAY[1]), ry(-s.spin * 3 - aMid0), rx(Math.PI / 2));
  const flyAt = s => mul(rearAt(s), T(FLY[0], FACE, FLY[1]), ry(s.spin * RATIO - aFly0), rx(Math.PI / 2));
  if (fly) inst.push(
    { part: 'axlegear', at: s => mul(rearAt(s), T(-ARM, FACE - 5.2, 0), ry(s.spin), rx(Math.PI / 2)), away: [-64, 0, -36] },
    { part: 'midgear', at: midAt, away: [-46, 0, -4] },
    { part: 'hub', at: flyAt, away: [-28, 0, 12] });
  else inst.push({ part: 'spool', at: s => mul(rearAt(s), T(-ARM, -sl / 2, 0), ry(s.spin), rx(-Math.PI / 2)), away: [-56, 0, -36] });
  const outR = INNER + W, outF = INNER + Wf;
  for (const side of [1, -1]) {
    const rw = s => mul(rearAt(s), T(-ARM, side * outR, 0), ry(s.spin), wheelTo(side));
    const fw = s => mul(frontAt(s), T(-ARM, -side * outF, 0), rz(Math.PI), ry(s.spin), wheelTo(side));
    const ra = y => [-64, side * y, -36], fa = y => [60, side * y, -36];
    inst.push({ part: 'rearrim', at: rw, away: ra(28) }, { part: 'frontrim', at: fw, away: fa(28) }, { part: 'reartire', at: rw, away: ra(52) }, { part: 'fronttire', at: fw, away: fa(48) });
  }

  // Bought parts, drawn but never exported ----------------------------------------------
  const bought = [];
  const rod = (len, where, away, shell) => bought.push({ kind: 'rod', r: p.rod / 2, len, at: where, away, shell });
  rod(d.axleR, s => mul(rearAt(s), T(-ARM, 0, 0)), [-64, 0, -36]);
  rod(d.axleF, s => mul(frontAt(s), T(-ARM, 0, 0)), [60, 0, -36]);
  if (fly) {
    rod(d.gearL, s => mul(rearAt(s), T(LAY[0], 0, LAY[1])), [-46, 0, -4]);
    rod(d.gearL, s => mul(rearAt(s), T(FLY[0], 0, FLY[1])), [-28, 0, 12]);
    for (let i = 0; i < d.washers; i++) bought.push({ kind: 'washer', r: WASHER.r, hole: WASHER.hole, t: p.washerT,
      at: s => mul(flyAt(s), T(0, 0, HUB_T + i * p.washerT)), away: [-28, -8 - i * 4, 12] });
  }
  for (const side of [1, -1]) {
    for (const x of [d.xr, d.xf]) rod(d.pinL, s => mul(car(s), T(x, side * (Y0 + 0.2 + d.pinL / 2), d.pz)), [0, side * 26, 0]);
    const ring = { kind: 'ring', r: g + p.ringCS / 2, tube: p.ringCS / 2 };
    if (!tpu) {
      rear.rings.forEach((c, i) => bought.push({ ...ring, at: s => mul(rearAt(s), T(-ARM, side * (outR - c), 0), ry(s.spin)), away: [-64, side * (66 - i * 5), -36] }));
      slim.rings.forEach(c => bought.push({ ...ring, at: s => mul(frontAt(s), T(-ARM, -side * (outF - c), 0), ry(-s.spin)), away: [60, side * 58, -36] }));
    }
  }
  const up = new Vector3(0, 0, 1);
  for (const [x, side] of spots) {
    const isRear = x < WB / 2;
    bought.push({ kind: 'spring', r: (p.springOD - p.wire) / 2, wire: p.wire / 2, coils: p.coils, away: [0, 0, 5],
      at: s => {
        const arm = isRear ? rearAt(s) : frontAt(s);
        const a = new Vector3(-SEAT, isRear ? side * ARM_Y : -side * ARM_Y, ARM_H - CUP).applyMatrix4(arm);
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
  const cutList = [[1, d.axleR], [1, d.axleF], ...(fly ? [[2, d.gearL]] : []), [4, d.pinL]];
  const rodLen = cutList.reduce((a, [n, l]) => a + n * l, 0);
  const ringV = 2 * Math.PI * (g + p.ringCS / 2) * Math.PI * (p.ringCS / 2) ** 2;
  const springV = p.coils * Math.PI * (p.springOD - p.wire) * Math.PI * (p.wire / 2) ** 2;
  const washerG = Math.PI * (WASHER.r ** 2 - WASHER.hole ** 2) * p.washerT * steel;
  const shopping = [
    ...(fly ? [{ name: `${d.washers} steel washers, M8 wide (DIN 9021)`, detail: `24 mm outside, 8.4 mm hole, ${p.washerT} mm thick`, tr: 'M8 geniş pul DIN 9021 24 mm', grams: d.washers * washerG }] : []),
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
      'Flywheel: push the washers onto the hub against the small gear, with a drop of super glue between them. It must spin without wobbling.',
      'Gearbox: hold the flywheel between the two posts of the rear arm and push a 37 mm rod through. Do the same with the middle gear. The rods stay still and the gears spin on them, so keep glue away and add a little grease.',
      'Slide the rear axle through the arm and the axle gear. Line the axle gear up with the small teeth of the middle gear and glue it to the rod. Turn the rod: the flywheel must spin nine times faster.',
    ] : ['Slide the rear axle through the rear arm and the spool. Add a drop of super glue to the spool: it must turn with the rod.']),
    `Wheels: press each rim into its tire, outer faces level, with a drop of glue.${tpu ? '' : ' Stretch two O-rings into the grooves of the wide tires and one into the narrow ones.'}`,
    'Put the front axle through the front arm. Glue the wheels to the ends of both axles. Axles and wheels must turn freely in the arms.',
    'Stand the cabin on the chassis and lower the body over it. Slide the bumper and the tail plate over the tongues at both ends until they click. They hold everything together.',
    'Turn the car over and drop a pen spring into each shock tower. Set the springs into the cups on the arms, hold each arm in place and push the short pins in through the holes in the side sills.',
    ...(fly ? [] : ['Loop the band around the front hook, pull it back and catch the other end on the spool tooth.']),
    'Press the gun onto the pin on the roof. It turns by hand.',
    fly ? 'Press the car down lightly, push it forward two or three times to spin up the flywheel, and let go.' : 'Pull the car backwards to wind the band, then let go.',
  ];
  return { parts, inst, bought, shopping, motion, steps, dims: d, inside: true, sound: { kind: 'car', from: fly ? 2.9 : 3.8, wind: fly ? 0 : 3 },
    facts: grams => {
      const load = grams / 1000 * 9.81 / 2, perSpring = load * (ARM / SEAT) / 2;   // half the car on each axle, two springs, lever ARM:SEAT
      const sink = Math.max(0, (perSpring / k - 1) * (ARM / SEAT)), travel = DROOP + BUMP;
      const feel = sink >= travel ? 'Too soft: the car sits on its stops' : sink < 0.3 ? 'Too stiff: the springs will hardly move' : 'Good match for this car';
      const extra = inertia * (RATIO / (R / 1000)) ** 2;                              // flywheel energy, seen as extra moving mass
      return [
        ['Size', `${f(NOSE + 9.4 - TAIL + 8)} × ${f(2 * outR)} × ${f(d.top + ROOF + B.gunTop)} mm`],
        ['Pieces', `${parts.reduce((n, q) => n + q.qty, 0)} to print`],
        ...(fly ? [['Flywheel', `${f(d.washers * washerG)} g of steel, ${RATIO} turns per wheel turn`],
          ['Push and go', `keeps rolling like a ${(extra + grams / 1000).toFixed(1)} kg car`]] : [['Band power', `about ${(motion.power / 1000).toFixed(1)} m, then it coasts`]]),
        ['Spring stiffness', `${k.toFixed(2)} N/mm`],
        ['Suspension', sink >= travel || sink < 0.3 ? feel : `${feel} (sinks ${sink.toFixed(1)} of ${travel} mm)`],
      ];
    } };
}

export const springRate = p => 77000 * p.wire ** 4 / (8 * (p.springOD - p.wire) ** 3 * p.coils);

// The test track repeats every PERIOD mm: [position, height]
export const TRACK = { period: 330, radius: 11, bumps: [[155, 3.4], [205, 4.6], [292, 4]] };

export function buggyMotion(p, d) {
  const { period, radius: rb, bumps } = TRACK, R = d.R;
  const lift = x => {
    let z = 0;
    for (const [bx, h] of bumps) {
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
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), h = 1 / 240;
  for (let i = 0; i <= N; i++) {
    const t = i / 240;
    const x = fly ? end * cum[i] / area : t < back ? -power * ease(t / back) : t < hold ? -power : -power + (end + power) * cum[i] / area;
    const tr = lift(x), tf = lift(x + WB), w = 26, c = 0.45;
    vr += (w * w * (tr - zr) - 2 * c * w * vr) * h; zr += vr * h;
    vf += (w * w * (tf - zf) - 2 * c * w * vf) * h; zf += vf * h;
    zr = clamp(zr, tr - BUMP + 0.5, tr + DROOP);
    zf = clamp(zf, tf - BUMP + 0.5, tf + DROOP);
    const ang = rel => Math.asin(clamp((RISE - clamp(rel, -DROOP, BUMP)) / ARM, -1, 1));
    const turns = fly ? 0 : t < hold ? -x / power * turnsMax : Math.max(0, -x / power * turnsMax);
    rows.push({ x, zr, zf, ar: ang(tr - zr), af: ang(tf - zf), spin: x / R, turns, turret: 0.55 * Math.sin(t / T * 4 * Math.PI) });
  }
  const labels = t => fly ? (t < hold ? 'Ready' : t < hold + 2 ? 'Push: flywheel spins up' : 'Flywheel drives the car') : t < back ? 'Pulling back, band winds up' : t < hold ? 'Ready' : rows[Math.round(t * 240)].turns > 0 ? 'Band power' : 'Coasting';
  return { duration: T, power, at: t => rows[Math.min(N, Math.max(0, Math.round(t * 240)))], label: labels, start: 5.2 };
}

export const buggyRest = d => ({ x: 0, zr: 0, zf: 0, ar: d.a0, af: d.a0, spin: 0, turns: 0, turret: 0 });
export const LIMITS = { ARM, RISE, DROOP, BUMP };
