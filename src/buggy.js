import { Matrix4, Vector3, Quaternion } from 'three';
import { Manifold, cyl, box, poly, circle, union, sideY } from './kit.js';
import { gearOutline } from './gears.js';

export const buggy = {
  id: 'buggy',
  title: 'Muscle buggy',
  tagline: 'Push it along the floor to spin up the steel flywheel, then let go.',
  params: [
    { key: 'drive', label: 'Drive', options: [['flywheel', 'Friction flywheel'], ['band', 'Pull-back band']], value: 'flywheel', group: 'Shape' },
    { key: 'tire', label: 'Tires', options: [['rings', 'O-rings'], ['tpu', 'Printed in TPU']], value: 'rings', group: 'Shape' },
    { key: 'wb', label: 'Wheelbase', unit: 'mm', min: 120, max: 130, step: 1, value: 120, group: 'Shape' },
    { key: 'washers', label: 'Flywheel washers', unit: '', min: 2, max: 8, step: 1, value: 6, group: 'Match your parts' },
    { key: 'washerT', label: 'Washer thickness', unit: 'mm', min: 2, max: 3, step: 0.1, value: 2.5, group: 'Match your parts' },
    { key: 'rod', label: 'Axle rod diameter', unit: 'mm', min: 2, max: 4, step: 0.1, value: 3, group: 'Match your parts' },
    { key: 'ringID', label: 'O-ring inside diameter', unit: 'mm', min: 37, max: 44, step: 0.5, value: 40, group: 'Match your parts' },
    { key: 'ringCS', label: 'O-ring thickness', unit: 'mm', min: 3.5, max: 5.5, step: 0.1, value: 5, group: 'Match your parts' },
    { key: 'springL', label: 'Spring length', unit: 'mm', min: 20, max: 28, step: 0.5, value: 25, group: 'Match your parts' },
    { key: 'springOD', label: 'Spring width', unit: 'mm', min: 4, max: 6.5, step: 0.1, value: 6, group: 'Match your parts' },
    { key: 'wire', label: 'Spring wire thickness', unit: 'mm', min: 0.25, max: 1, step: 0.01, value: 0.5, group: 'Match your parts' },
    { key: 'coils', label: 'Spring coils', unit: '', min: 5, max: 24, step: 1, value: 10, group: 'Match your parts' },
    { key: 'slide', label: 'Gap for moving parts', unit: 'mm', min: 0.1, max: 0.4, step: 0.05, value: 0.2, group: 'Printer fit' },
    { key: 'press', label: 'Gap for tight parts', unit: 'mm', min: 0, max: 0.2, step: 0.05, value: 0.05, group: 'Printer fit' },
  ],
};

const ARM = 48, SEAT = 34, Y0 = 19.3, ARM_W = 10, ARM_Y = Y0 + ARM_W / 2, ARM_H = 5.5;   // suspension arm: length, spring seat, inner face, width, centre, half height
const RISE = 5.5, DROOP = 4, BUMP = 6, DECK_T = 4, CUP = 3;        // pivot above axle, wheel travel down and up, deck, spring cup depth
const EAR = 4, EAR_R = 8, GAP = 0.5, SPOOL_R = 2.5;
// Friction drive: two 36:12 stages. Angles and positions are in the swing arm's own frame, pivot at the origin.
const Z_BIG = 36, Z_SMALL = 12, MESH = (Z_BIG + Z_SMALL) / 2 + 0.15, CLIMB = 40 * Math.PI / 180, FACE = Y0 - 2.2;
const LAY = [-ARM + MESH, 0], FLY = [LAY[0] + MESH * Math.cos(CLIMB), MESH * Math.sin(CLIMB)];
const WASHER = { r: 15, hole: 5.25 };                               // DIN 9021 M10: 30 mm outside, 10.5 mm hole
export const RATIO = (Z_BIG / Z_SMALL) ** 2;

export function buggyDims(p) {
  const grooveR = p.ringID / 2 * 1.04, R = grooveR + p.ringCS, lip = p.ringCS * 0.46;   // rings are stretched 4% so they grip
  const flat = p.ringCS * Math.tan(Math.PI / 8);                   // a ring touches floor and both 45 degree walls
  const pitch = Math.max(flat + 2 * lip + 0.8, p.ringCS + 0.3);
  const W = 3 * pitch + 0.8, Wf = 2 * pitch + 0.8;                 // three rings at the back, two at the front
  const pz = R + RISE, deck = pz + 8, top = deck + DECK_T;
  const a0 = Math.asin(RISE / ARM), aDroop = Math.asin((RISE + DROOP) / ARM);
  const seatZ = a => pz - SEAT * Math.sin(a) + (ARM_H - CUP) * Math.cos(a);
  const springTop = seatZ(aDroop) + p.springL - 1;                 // 1 mm preload when the wheel hangs free
  const cupD = p.springOD + 0.8;
  const y1 = Y0 + ARM_W, inner = y1 + GAP + EAR + 1.6;             // outer face of the arms, inner face of the wheels
  const hookX = p.wb - 8, slope = (pz - (R + SPOOL_R)) / ARM;
  const hookZ = R + SPOOL_R + slope * hookX;                       // band passes exactly through the arm pivot, so it does not load the springs
  return { R, grooveR, lip, flat, pitch, W, Wf, pz, deck, top, a0, aDroop, springTop, cupD, y1, inner, hookX, hookZ,
    xr: ARM, xf: p.wb - ARM, nose: p.wb + R + 8, tail: -36,
    axleL: 2 * (inner + W + 3), stubL: inner + Wf + 3 - Y0, pinR: EAR_R + GAP + ARM_W, pinF: 2 * EAR + 2 * GAP + ARM_W, layL: 2 * y1, flyL: 2 * (Y0 + 4.5) };
}

const alongX = (cs, x0, x1) => cs.extrude(x1 - x0).rotate(90, 0, 90).translate(x0, 0, 0);   // outline drawn in (y, z)
const xcyl = (x0, x1, y, z, r, r2 = r) => cyl(x1 - x0, r, r2).rotate(0, 90, 0).translate(x0, y, z);
const both = f => union([f(1), f(-1)]);
const ybox = (x0, x1, a, b, z0, z1, s) => box(x0, x1, s > 0 ? a : -b, s > 0 ? b : -a, z0, z1);
const octagon = (cx, cz, a) => poly(Array.from({ length: 8 }, (_, k) => { const t = (k + 0.5) * Math.PI / 4, r = a / Math.cos(Math.PI / 8); return [cx + r * Math.cos(t), cz + r * Math.sin(t)]; }));

const BELT = 17;   // height of the body sides above the deck

// Body, cab and everything bolted to them. z = 0 is the top of the deck. No part needs supports.
function buildBody(p, d) {
  const { R, nose, tail } = d, w = p.wb, WI = d.y1 + 0.2, WO = d.inner - 1.2;
  const zc = -(RISE + 8 + DECK_T) + BUMP, ap = R + 2, FT = Math.max(zc + ap + 3.2, BELT + 2);   // wheel centre at full bump, arch size, fender top
  const yr = d.inner + d.W + 1.5, yf = d.inner + d.Wf + 1.5, X = ap + 6, t = ap * Math.tan(Math.PI / 8);
  const lampY = (WO + yf) / 2;

  const fender = (cx, yo) => s => {
    const big = poly([[cx - X, 0], [cx + X, 0], [cx + X, 6], [cx + t + 9, FT], [cx - t - 9, FT], [cx - X, 6]]);
    const small = poly([[cx - X, 0], [cx + X, 0], [cx + X, 3.5], [cx + t + 7, FT - 3.5], [cx - t - 7, FT - 3.5], [cx - X, 3.5]]);
    const arm = (cs, a, b) => sideY(cs, s > 0 ? a : -b, s > 0 ? b : -a);
    const parts = [arm(big, WI + 0.5, yo - 5), arm(small, WI + 0.5, yo)];
    const arch = octagon(cx, zc, ap), trim = arm(octagon(cx, zc, ap + 3), yo - 2, yo + 1.4).trimByPlane([0, 0, 1], 0);
    const bolts = [];
    for (let k = 0; k < 5; k++) { const a = Math.PI / 4 * k, q = (ap + 1.5) / Math.cos(k % 2 ? 0 : 0);
      const z = zc + q * Math.sin(a); if (z > 1.5) bolts.push(cyl(2, 1, 0.8).rotate(s > 0 ? -90 : 90, 0, 0).translate(cx + q * Math.cos(a), s * (yo + 0.2), z)); }
    return Manifold.hull(parts).add(trim).add(union(bolts.length ? bolts : [trim])).subtract(arm(arch, WO, yo + 5));
  };
  const hood = x => BELT - (x - 108) * (BELT - 10.5) / (nose - 4 - 108);
  const tub = sideY(poly([[tail, 0], [tail, 13.5], [tail + 3.5, BELT], [108, BELT], [nose - 4, 10.5], [nose, 8], [nose, 0]]), -WO, WO);
  const sill = s => union([Manifold.hull([ybox(30, w - 30, 30, 46, 0, 5, s), ybox(33, w - 33, 30, 41, 5, 10, s)]),
    Manifold.hull([ybox(36, 60, 30, 46, 0, 7, s), ybox(34, 57, 30, 39, 7, BELT + 2, s)])]);   // air intake behind the cab
  const scoop = sideY(poly([[107, 12], [107, 19], [111, 22.5], [w + 10, 20.5], [w + 11, 19.5], [w + 11, 6]]).offset(-1, 'Round', 2, 16).offset(1, 'Round', 2, 16), -11.5, 11.5);
  let body = union([tub, both(fender(0, yr)), both(fender(w, yf)), both(sill), scoop,
    both(s => xcyl(w + ap + 1.5, nose + 1.6, s * lampY, 7, 5.9, 5.6))]);

  const cuts = [box(-20.5, 61, -WI, WI, -1, 40), box(63.5, 100.2, -24, 24, 2.5, 40), box(-21.5, 61, -WI - 2.1, WI + 2.1, BELT - 2, 40)];
  const capTop = d.springTop + 1.4 - d.top;
  for (const s of [1, -1]) {
    cuts.push(cyl(Math.max(3, capTop + 1.2) + 1, d.cupD / 2 + 2.2).translate(w - ARM + SEAT, s * ARM_Y, -1));   // room for the front shocks
    cuts.push(xcyl(nose - 1.4, nose + 3, s * lampY, 7, 4.5 + p.press), xcyl(tail - 1, tail + 3, s * 24, 7, 4.5 + p.press));   // lamps
    cuts.push(xcyl(nose - 4.6, nose + 1, s * 20, 4.2, 2.5 + p.press));                                        // bumper pegs
    cuts.push(ybox(-31.5 - p.press, -22.5 + p.press, 16 - p.press, 20 + p.press, BELT - 8, BELT + 1, s));                 // wing struts
    for (const x of [-26, w + 18]) cuts.push(cyl(5.6, 2.5 + p.press + 0.05).translate(x, s * 11.5, -0.5));                // body pegs
    for (let k = 0; k < 5; k++) { const x = 113 + k * 5.4; cuts.push(ybox(x, x + 2.4, 15.5, 28, hood(x + 1.2) - 1.3, 40, s)); }   // hood vents
    for (let k = 0; k < 3; k++) cuts.push(ybox(57, 64, 32.5 + k * 4.4, 35.7 + k * 4.4, 2, 8.6 - k * 0.9, s));     // intake slots
    for (const x of [66, 82]) cuts.push(ybox(x, x + 0.8, 40, 60, 1.2, 20, s));                                   // panel lines
    cuts.push(ybox(w + 5, w + 13, 1, 9.3, 14.5, 18, s));                                                        // hood scoop mouth
    for (let k = 0; k < 4; k++) cuts.push(ybox(tail - 1, tail + 1.4, 1.2 + k * 4.4, 4.4 + k * 4.4, 3, 11, s));     // rear mesh
  }
  body = body.subtract(union(cuts));

  // Engine cover: supercharged V8 on a plate that drops into the engine bay ---------
  const fly = p.drive === 'flywheel', PY = WI + 1.9;
  let plate = box(-21.3, 60.8, -PY, PY, 0, 2);
  if (fly) plate = plate.subtract(box(25.8, 70, -18.3, 18.3, -1, 3));
  const bank = s => {
    const cs = poly([[5, 1.5], [13, 1.5], [21, 9.5], [15.5, 15], [5, 8]].map(([y, z]) => [s * y, z]));
    const slots = []; for (let k = 0; k < 9; k++) if (k !== 4) slots.push(ybox(-13.6 + k * 3.7, -12.1 + k * 3.7, 14.6, 40, 3, 30, s));
    return alongX(cs, -16, 18.5).subtract(union(slots));
  };
  const pipes = s => union([0, 1, 2, 3].map(k => cyl(15, 2.1).subtract(cyl(5, 1.3).translate(0, 0, 11)).rotate(-s * 22, -32, 0).translate(-8 + k * 8.4, s * 23.5, 1)));
  const blower = union([box(-12, 14, -5.5, 5.5, 1.5, 13), ...[0, 1, 2, 3, 4].map(k => box(-10 + k * 5, -8 + k * 5, -6.4, 6.4, 8, 13)),
    Manifold.hull([box(-7, 9, -6, 6, 12.9, 14), box(-9, 12, -8, 8, 17, 20.5), box(-9, 9, -7, 7, 20.5, 22)])])
    .subtract(union([-5, 0, 5].map(y => xcyl(8, 14, y, 18.2, 1.9))));
  const pulley = xcyl(14, 17, 0, 8.6, 4.2);
  const extra = fly
    ? [both(s => sideY(poly([[24, 0.5], [27.5, 0.5], [34.5, 7.5], [52, 7.5], [57, 2], [57, 0.5], [60.8, 0.5], [60.8, 3], [54, 10.5], [33, 10.5], [24, 1.5]]), s > 0 ? 18.6 : -22, s > 0 ? 22 : -18.6)),
       box(35, 38.5, -20, 20, 8, 10.5), box(48, 51.5, -20, 20, 8, 10.5)]                                       // cage over the spinning flywheel
    : [0, 1, 2, 3, 4].map(k => sideY(poly([[28 + k * 6, 1.5], [32.5 + k * 6, 1.5], [28 + k * 6, 6]]), -20, 20));   // louvres
  const engine = union([plate, box(-17, 20, -9, 9, 1.5, 8), both(bank), blower, pulley, both(pipes), ...extra]).trimByPlane([0, 0, 1], 0);

  // Cab: printed roof down, so the windows need no supports --------------------------
  const H = 27, frustum = (a, b) => Manifold.hull([box(a[0], a[1], -a[2], a[2], a[3], a[3] + 0.01), box(b[0], b[1], -b[2], b[2], b[3] - 0.01, b[3])]);
  const sideWin = poly([[66.8, 4.5], [96.5, 4.5], [87.8, 22.2], [70.6, 22.2]]).subtract(poly([[78.5, 0], [82, 0], [81, 27], [77.5, 27]]));
  const win = (a, b) => poly([[-a, 4.5], [a, 4.5], [b, 22.2], [-b, 22.2]]);
  const seg = { 0: 'abcdef', 7: 'abc' }, digit = (n, y) => [...seg[n]].map(c => ({ a: [0, 9, 0, 1.8], b: [0, 1.8, 0, 5.6], c: [0, 1.8, 0, 5.6], d: [0, 9, 0, 1.8], e: 0, f: 0 }[c] && c));
  const stroke = (y0, segs2) => segs2.map(([u0, u1, v0, v1]) => box(72 + v0, 72 + v1, y0 - u1, y0 - u0, H - 0.6, H + 1));   // number seen from behind the car
  const roofNo = union([...stroke(11, [[0, 9, 0, 1.8], [0, 9, 11.2, 13], [0, 1.8, 0, 13], [7.2, 9, 0, 13]]), ...stroke(-2, [[0, 9, 11.2, 13], [7.2, 9, 0, 13]])]);
  const cab = union([frustum([61.2, 104, 27.5, 0], [67, 91, 21, H]), box(63.7, 100, -23.8, 23.8, -2, 0.5)])
    .subtract(frustum([65.8, 98.4, 22.4, -2.5], [70, 88.4, 18, H - 2.4]))
    .subtract(union([sideY(sideWin, -40, 40), alongX(win(20.5, 16.8), 86, 110), alongX(win(19, 15.5), 55, 72), roofNo]));

  const lightbar = union([box(-2.6, 0, -18, 18, 0, 5.5), box(-2.6, 2, -18, 18, 0, 1.6), ...[-13.2, -4.4, 4.4, 13.2].map(y => xcyl(-2.6, 3, y, 4.4, 4).subtract(xcyl(2.2, 4, y, 4.4, 3.1)))]);
  const lamp = cyl(3, 4.5).add(cyl(1.6, 5.4, 4.4).translate(0, 0, 3)).subtract(union([0, 90].map(a => box(-3.6, 3.6, -0.4, 0.4, 4.1, 6).rotate(0, 0, a))));

  // Driver and seat ------------------------------------------------------------------
  const ball = (x, y, z, r) => Manifold.sphere(r, 28).translate(x, y, z);
  const driver = union([
    Manifold.hull([box(69, 90, -8, 8, 0, 3), box(69, 87, -9, 9, 0, 5)]),
    Manifold.hull([box(67, 71, -9, 9, 0, 16), box(67, 70, -5, 5, 16, 26)]),
    Manifold.hull([cyl(1, 5.6).translate(75.5, 0, 4), cyl(1, 6.6).translate(75, 0, 15.5), cyl(1, 4).translate(75, 0, 18.5)]),
    cyl(4, 3).translate(75.2, 0, 18), Manifold.hull([ball(75.2, 0, 26, 6), ball(77.4, 0, 24, 4.6)]),
    Manifold.hull([box(86, 88.2, -1.6, 1.6, 2, 3), box(86, 88.2, -6.5, 6.5, 8, 14)]),
    both(s => Manifold.hull([ball(75, s * 6.6, 14.8, 2.5), ball(86.4, s * 4.4, 11.8, 2)])),
  ]).subtract(box(79.6, 90, -3.6, 3.6, 24.6, 27.4)).trimByPlane([0, 0, 1], 0);

  // Front bumper, back face on the bed ---------------------------------------------------
  const hoop = poly([[-21, 4], [21, 4], [15, 22], [-15, 22]]);
  const bumper = union([alongX(poly([[-36, -4], [-27, -9], [-18, -14], [18, -14], [27, -9], [36, -4], [36, 0], [30, 8.5], [-30, 8.5], [-36, 0]]), 0, 7),
    alongX(hoop.subtract(hoop.offset(-3.6, 'Miter', 3)), 0, 4.5), alongX(poly([[-1.8, 5], [1.8, 5], [1.8, 20], [-1.8, 20]]), 0, 4.5),
    both(s => xcyl(6, 9.4, s * 26, 0.5, 5.2, 4.8).subtract(xcyl(8.4, 10, s * 26, 0.5, 3.8)))])
    .subtract(union([-2, -1, 0, 1, 2].map(k => box(4.6, 8, k * 6.6 - 1.9, k * 6.6 + 1.9, -10.5, 4.5))))
    .subtract(both(s => xcyl(-1, 4.6, s * 20, 4.2, 2.5 + p.press)));

  // Wing: top face on the bed. z = 0 is the top of the tail ------------------------------------
  const WZ = 24, blade = poly([[-41, WZ], [-15, WZ], [-13, WZ - 1.2], [-15, WZ - 3], [-38, WZ - 2.4], [-41, WZ - 1.2]]);
  const end = poly([[-44, WZ], [-13, WZ], [-13, WZ - 5], [-19, WZ - 13], [-38, WZ - 13], [-44, WZ - 7]]);
  const wing = union([sideY(blade, -50, 50),
    both(s => sideY(end.subtract(union2([[-36, -29], [-27, -20]].map(([a, b]) => poly([[a, WZ - 10], [b, WZ - 10], [b, WZ - 6], [a, WZ - 6]])))), s > 0 ? 49 : -52, s > 0 ? 52 : -49)),
    both(s => Manifold.hull([ybox(-31.5, -22.5, 16, 20, 0, 1, s), ybox(-36, -21, 16, 20, WZ - 3, WZ - 2, s)])),
    both(s => ybox(-31.5, -22.5, 16, 20, -7.5, 0.5, s))]);
  return { body, engine, cab, lightbar, lamp, driver, bumper, wing, lampY };
}
const union2 = list => list.reduce((a, b) => a.add(b));

export function buildBuggy(p) {
  const d = buggyDims(p), { R, W, Wf, y1 } = d, fly = p.drive === 'flywheel';
  const tight = p.rod / 2 + p.press, loose = p.rod / 2 + p.slide;

  // Chassis: flat deck, printed upside down --------------------------------------
  const half = [[-31, 26], [-28, 33], [R + 3.5, 33], [R + 8, 44], [p.wb - R - 8, 44], [p.wb - R - 3.5, 33], [p.wb + 24, 33], [p.wb + 30, 24]];
  let deck2 = poly([...half.map(([x, y]) => [x, -y]), ...half.slice().reverse()]);
  deck2 = deck2.offset(-2, 'Round', 2, 32).offset(2, 'Round', 2, 32);
  const rect = (x0, x1, h) => poly([[x0, -h], [x1, -h], [x1, h], [x0, h]]);
  const capR = d.cupD / 2 + 1.2, spots = [[ARM - SEAT, 1], [ARM - SEAT, -1], [p.wb - ARM + SEAT, 1], [p.wb - ARM + SEAT, -1]];
  const open = fly ? [rect(-20.5, 61, 17.9), rect(24, 53, 24.6), rect(67, p.wb - 20, 10).offset(2, 'Round', 2, 24)] : [rect(-16, 61, 14), rect(67, p.wb - 20, 10).offset(2, 'Round', 2, 24)];
  for (const c of open) deck2 = deck2.subtract(c);
  for (const [x, s] of spots) deck2 = deck2.subtract(circle(capR + p.slide).translate(x, s * ARM_Y));
  for (const x of [-26, p.wb + 18]) for (const s of [1, -1]) deck2 = deck2.subtract(circle(2.5 + p.press).translate(x, s * 11.5));
  const solids = [deck2.extrude(DECK_T).translate(0, 0, d.deck)];
  const ears = [[d.xr, y1 + GAP, y1 + GAP + EAR_R], [d.xf, Y0 - GAP - EAR, Y0 - GAP], [d.xf, y1 + GAP, y1 + GAP + EAR]];
  for (const [x, a, b] of ears) for (const s of [1, -1]) {
    const prof = circle(4.6).translate(x, d.pz).add(poly([[x - 8, d.deck + 0.5], [x - 4.4, d.pz - 0.5], [x + 4.4, d.pz - 0.5], [x + 8, d.deck + 0.5]]));
    solids.push(sideY(prof.subtract(circle(tight).translate(x, d.pz)), s > 0 ? a : -b, s > 0 ? b : -a));
  }
  const hx = d.hookX, hz = d.hookZ;
  if (!fly) solids.push(sideY(poly([[hx - 3, d.deck + 0.5], [hx - 3, hz - 4], [hx + 2, hz - 4], [hx + 2, hz - 2.4], [hx, hz - 0.8], [hx, hz + 0.8], [hx + 1.2, hz + 1.6], [hx + 1.2, d.deck + 0.5]]), -4, 4));
  const chassis = union(solids);

  // Arms: pivot at the origin, axle at x = -ARM -------------------------------------
  const tx = 10, th = (d.deck - d.pz - tx * Math.sin(d.aDroop)) / Math.cos(d.aDroop);
  const armProfile = holeR => circle(ARM_H).translate(-ARM, 0)
    .add(poly([[-ARM, -ARM_H], [tx - 2, -ARM_H], [tx, -ARM_H + 2], [tx, th - 0.4], [tx - 0.4, th], [tx - 3, th], [2, ARM_H], [-ARM, ARM_H]]))
    .subtract(circle(holeR).translate(-ARM, 0)).subtract(circle(loose));
  const cup = y => cyl(CUP + 1, d.cupD / 2).translate(-SEAT, y, ARM_H - CUP);
  const y0 = Y0, truss = union2([[-29, -20, 1], [-16, -7, 1]].map(([a, b]) => poly([[a, -2.2], [b, -2.2], [b - 1, 2.2], [a + 1, 2.2]])));
  let rearArm;
  if (fly) {
    const prof = armProfile(loose).subtract(circle(tight).translate(...LAY));
    const post = circle(4.6).translate(...FLY).add(poly([[-15, 3], [FLY[0] - 4.6, FLY[1]], [FLY[0] + 4.6, FLY[1]], [3, 3]])).subtract(circle(tight).translate(...FLY));
    const boss = (at, s) => sideY(circle(p.rod / 2 + 1.9).translate(...at).subtract(circle(tight).translate(...at)), s > 0 ? Y0 - 2 : -Y0 - 0.1, s > 0 ? Y0 + 0.1 : -Y0 + 2);
    const side = s => union([sideY(prof, s > 0 ? y0 : -y1, s > 0 ? y1 : -y0), sideY(post, s > 0 ? y0 : -y0 - 4.5, s > 0 ? y0 + 4.5 : -y0), boss(LAY, s), boss(FLY, s)]);
    rearArm = union([both(side), box(-3, tx, -y0 - 1, y0 + 1, -ARM_H, -1.8)]);
  } else rearArm = union([both(s => sideY(armProfile(loose).subtract(truss), s > 0 ? y0 : -y1, s > 0 ? y1 : -y0)), box(-31, -19, -y0 - 1, y0 + 1, -ARM_H, -2.2)]);
  rearArm = rearArm.subtract(cup(ARM_Y)).subtract(cup(-ARM_Y));
  const frontArm = sideY(armProfile(tight).subtract(truss), -ARM_W / 2, ARM_W / 2).subtract(cup(0));

  // Friction drive ---------------------------------------------------------------------
  const big = gearOutline(1, Z_BIG, { pressure: 25, thin: 0.2 }), small = gearOutline(1, Z_SMALL, { pressure: 25, thin: 0.2 });
  const span = 2 * FACE, stack = p.washers * p.washerT;
  const web = union2([0, 1, 2, 3, 4, 5].map(i => circle(3.6).translate(11.2, 0).rotate(i * 60)));
  const drive = fly ? {
    axleGear: union([big.subtract(web).extrude(5), cyl(18.5, 5)]).subtract(cyl(30, tight).translate(0, 0, -1)),
    midGear: union([big.subtract(web).extrude(5), small.extrude(7.1).translate(0, 0, 4.99), cyl(span, 3.7)]).subtract(cyl(span + 2, loose).translate(0, 0, -1)),
    hub: union([small.extrude(6.2), cyl(span, WASHER.hole - 0.05 - p.press)]).subtract(cyl(span + 2, loose).translate(0, 0, -1)),
    collar: circle(9).subtract(circle(WASHER.hole - 0.05)).subtract(union2([0, 1, 2, 3, 4, 5].map(i => circle(1.7).translate(9.2, 0).rotate(i * 60)))).extrude(4),
  } : null;

  // Wheel: axis Z, outer face at z = 0 ------------------------------------------------
  const { grooveR: g, lip, flat } = d, rim = g + lip, spacer = d.inner - y1 - 0.4, inR = g - 2.2;
  const at = [0, 1, 2].map(i => 0.4 + d.pitch * (i + 0.5));
  const rimOf = n => { const w = n * d.pitch + 0.8;
    const low = g + lip * 0.55;                                       // lower outside lip, so the tire shows
    return poly([[0, 0], [low, 0], ...at.slice(0, n).flatMap((c, i) => [i ? [rim, c - flat / 2 - lip] : [low, c - flat / 2 - lip * 0.55], [g, c - flat / 2], [g, c + flat / 2], [rim, c + flat / 2 + lip]]), [rim, w], [0, w]]).revolve(96); };
  const wedge = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  const spokeGap = poly([wedge(7.4, -0.2), wedge(inR - 1.6, -0.36), wedge(inR - 0.8, 0), wedge(inR - 1.6, 0.36), wedge(7.4, 0.2)]).offset(-0.8, 'Round', 2, 16).offset(0.8, 'Round', 2, 16);
  const gaps = union2([0, 1, 2, 3, 4, 5].map(i => spokeGap.rotate(i * 60))).extrude(6).translate(0, 0, -1);
  const bolts = union(Array.from({ length: 12 }, (_, i) => cyl(1.7, 1.1).translate((inR + g + lip * 0.55) / 2, 0, -1).rotate(0, 0, i * 30 + 15)));
  const blank = n => { const w = n * d.pitch + 0.8; return rimOf(n).subtract(cyl(w, inR).translate(0, 0, 4)).add(cyl(w + spacer, 5)).subtract(gaps).subtract(bolts); };
  const bore = r => cyl(W + spacer + 2, r).translate(0, 0, -1);
  const rearWheel = blank(3).subtract(bore(tight)), frontWheel = blank(2).subtract(bore(loose));

  // Optional printed tires: same outside size as the rings, with chunky lugs
  const tireOf = (n, w) => { const lugs = []; for (let i = 0; i < 20; i++) for (const s of [0, 1])
      lugs.push(box(R - 2.8, R, -2, 2, s * w / 2, (s + 1) * w / 2).rotate(0, 0, (i + s / 2) * 18));
    return cyl(w, R - 2).add(union(lugs).intersect(cyl(w, R))).subtract(rimOf(n)); };
  const tpu = p.tire === 'tpu', tireR = tpu ? tireOf(3, W) : null, tireF = tpu ? tireOf(2, Wf) : null;

  // Spool: hourglass on the rear axle with a catch for the band; axis Z ----------------
  const sl = 2 * y0 - 0.6, m = sl / 2;
  const spool = fly ? null : poly([[0, 0], [4.5, 0], [4.5, m - 6], [SPOOL_R, m - 4], [SPOOL_R, m + 4], [4.5, m + 6], [4.5, sl], [0, sl]]).revolve(48)
    .add(sideY(poly([[0, m - 5.2], [2.2, m - 5.2], [5.6, m - 1.6], [5.6, m + 0.6], [0, m + 0.6]]), -1.1, 1.1))
    .subtract(cyl(sl + 2, tight).translate(0, 0, -1));

  // Shock cap: flange stays under the deck, spring pushes up into the closed end
  const capH = d.springTop - d.deck, winA = DECK_T + 0.8, winB = capH - 1;
  let cap = union([cyl(capH + 1.4, capR), cyl(1.2, capR + 1.6).translate(0, 0, -1.2)]).subtract(cyl(capH + 1.2, d.cupD / 2).translate(0, 0, -1.2));
  if (winB - winA > 2) cap = cap.subtract(union([0, 90].map(a => box(-2, 2, -10, 10, winA, winB).rotate(0, 0, a))));   // windows show the spring working
  const nut = r => poly(Array.from({ length: 6 }, (_, i) => wedge(r, i * Math.PI / 3)));
  const hubcap = nut(6).extrude(5).intersect(cyl(5, 6.6, 5)).subtract(cyl(3.4, tight).translate(0, 0, -0.001));   // open end at z = 0
  const peg = cyl(8.4, 2.5).intersect(union([cyl(0.6, 2.1, 2.5), cyl(7.2, 2.5).translate(0, 0, 0.6), cyl(0.6, 2.5, 2.1).translate(0, 0, 7.8)]));
  const B = buildBody(p, d);

  const same = q => q, flip = q => q.rotate(180, 0, 0), onBack = q => q.rotate(0, -90, 0);
  const parts = [
    { id: 'body', name: 'Body with fenders', qty: 1, color: 'main', solid: B.body, print: same },
    { id: 'cab', name: 'Cab', qty: 1, color: 'dark', solid: B.cab, print: flip, note: 'Prints roof down' },
    { id: 'engine', name: 'Engine cover', qty: 1, color: 'steel', solid: B.engine, print: same },
    { id: 'wing', name: 'Rear wing', qty: 1, color: 'accent', solid: B.wing, print: flip, note: 'Prints upside down' },
    { id: 'bumper', name: 'Front bumper', qty: 1, color: 'dark', solid: B.bumper, print: onBack, note: 'Prints on its back' },
    { id: 'driver', name: 'Driver and seat', qty: 1, color: 'light', solid: B.driver, print: same },
    { id: 'lightbar', name: 'Roof light bar', qty: 1, color: 'light', solid: B.lightbar, print: onBack, note: 'Prints on its back' },
    { id: 'lamp', name: 'Lamp', qty: 4, color: 'light', solid: B.lamp, print: flip },
    { id: 'chassis', name: 'Chassis', qty: 1, color: 'dark', solid: chassis, print: flip, note: 'Prints upside down' },
    { id: 'reararm', name: fly ? 'Rear arm and gearbox' : 'Rear swing arm', qty: 1, color: 'accent', solid: rearArm, print: same },
    { id: 'frontarm', name: 'Front arm', qty: 2, color: 'accent', solid: frontArm, print: q => q.rotate(90, 0, 0), note: 'Prints on its side' },
    ...(fly ? [
      { id: 'axlegear', name: 'Axle gear, 36 teeth', qty: 1, color: 'light', solid: drive.axleGear, print: same },
      { id: 'midgear', name: 'Middle gear, 36 and 12 teeth', qty: 1, color: 'main', solid: drive.midGear, print: same, note: 'Print slowly' },
      { id: 'hub', name: 'Flywheel hub, 12 teeth', qty: 1, color: 'light', solid: drive.hub, print: same, note: 'Print slowly, use a brim' },
      { id: 'collar', name: 'Flywheel collar', qty: 1, color: 'accent', solid: drive.collar, print: same },
    ] : [{ id: 'spool', name: 'Band spool', qty: 1, color: 'main', solid: spool, print: same, note: 'Use a brim' }]),
    { id: 'rearwheel', name: 'Rear wheel, wide (tight hole)', qty: 2, color: 'steel', solid: rearWheel, print: same },
    { id: 'frontwheel', name: 'Front wheel (loose hole)', qty: 2, color: 'steel', solid: frontWheel, print: same },
    ...(tpu ? [{ id: 'reartire', name: 'Rear tire', qty: 2, color: 'rubber', solid: tireR, print: same, material: 'TPU', note: 'Print in TPU' },
      { id: 'fronttire', name: 'Front tire', qty: 2, color: 'rubber', solid: tireF, print: same, material: 'TPU', note: 'Print in TPU' }] : []),
    { id: 'cap', name: 'Shock cap', qty: 4, color: 'accent', solid: cap, print: same, note: 'Use a brim' },
    { id: 'hubcap', name: 'Wheel nut', qty: 4, color: 'accent', solid: hubcap, print: flip },
    { id: 'peg', name: 'Peg', qty: 6, color: 'dark', solid: peg, print: same, note: 'Use a brim' },
  ];

  // Where everything sits. s = motion state --------------------------------------------
  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
  const ry = a => new Matrix4().makeRotationY(a), rx = a => new Matrix4().makeRotationX(a), rz = a => new Matrix4().makeRotationZ(a);
  const mul = (...q) => q.reduce((a, b) => a.multiply(b), new Matrix4());
  const car = s => mul(T(0, 0, s.zr), T(0, 0, R), ry(-Math.atan2(s.zf - s.zr, p.wb)), rx(s.roll), T(0, 0, -R));
  const rear = s => mul(car(s), T(d.xr, 0, d.pz), ry(-s.ar));
  const front = (s, side) => mul(car(s), T(d.xf, side * ARM_Y, d.pz), ry(side > 0 ? s.afl : s.afr), rz(Math.PI));
  const wheelTo = side => rx(side > 0 ? Math.PI / 2 : -Math.PI / 2);          // wheel axis Z -> inward along Y
  const onDeck = (x, y, z, away, part, turn) => ({ part, away, shell: true, at: s => turn ? mul(car(s), T(x, y, d.top + z), turn) : mul(car(s), T(x, y, d.top + z)) });
  const inst = [
    { part: 'chassis', at: car, away: [0, 0, 0] },
    onDeck(0, 0, 0, [0, 0, 58], 'body'),
    onDeck(0, 0, BELT - 2, [0, 0, 96], 'engine'),
    onDeck(0, 0, BELT, [0, 0, 128], 'cab'),
    onDeck(86, 0, BELT + 27, [0, 0, 146], 'lightbar'),
    onDeck(0, 0, 2.5, [0, 0, 92], 'driver'),
    onDeck(0, 0, BELT, [-34, 0, 104], 'wing'),
    onDeck(d.nose, 0, 0, [38, 0, 58], 'bumper'),
    { part: 'reararm', at: rear, away: [-34, 0, -46] },
  ];
  for (const s of [1, -1]) {
    inst.push(onDeck(d.nose - 1.4, s * B.lampY, 7, [24, 0, 58], 'lamp', ry(Math.PI / 2)), onDeck(d.tail + 3, s * 24, 7, [-24, 0, 58], 'lamp', ry(-Math.PI / 2)));
    inst.push(onDeck(d.nose - 4.3, s * 20, 4.2, [22, 0, 58], 'peg', ry(Math.PI / 2)));
    for (const x of [-26, p.wb + 18]) inst.push(onDeck(x, s * 11.5, -DECK_T, [0, 0, 28], 'peg'));
  }
  // Gear angles: a tooth of the driving gear always faces a gap of the driven one
  const mid = s => -s.spin * 3, wheelUp = s => s.spin * 9;
  const follow = (dir, drawn) => dir + Math.PI - Math.PI / Z_SMALL - (drawn - dir) * Z_BIG / Z_SMALL;
  const aMid0 = follow(0, 0), aFly0 = follow(CLIMB, aMid0);
  const midAt = s => mul(rear(s), T(LAY[0], FACE, LAY[1]), ry(mid(s) - aMid0), rx(Math.PI / 2));
  const flyAt = s => mul(rear(s), T(FLY[0], FACE, FLY[1]), ry(wheelUp(s) - aFly0), rx(Math.PI / 2));
  const lay6 = 6.2;
  if (fly) inst.push(
    { part: 'axlegear', at: s => mul(rear(s), T(-ARM, FACE - 6.4, 0), ry(s.spin), rx(Math.PI / 2)), away: [-80, 0, -46] },
    { part: 'midgear', at: midAt, away: [-58, 0, -6] },
    { part: 'hub', at: flyAt, away: [-34, 0, 14] },
    { part: 'collar', at: s => mul(flyAt(s), T(0, 0, lay6 + stack)), away: [-34, -52, 14] });
  else inst.push({ part: 'spool', at: s => mul(rear(s), T(-ARM, -sl / 2, 0), ry(s.spin), rx(-Math.PI / 2)), away: [-70, 0, -46] });
  for (const [x, side] of spots) inst.push({ part: 'cap', at: s => mul(car(s), T(x, side * ARM_Y, d.deck)), away: [0, 0, 24] });
  const outR = d.inner + W, outF = d.inner + Wf;
  for (const side of [1, -1]) {
    const rw = s => mul(rear(s), T(-ARM, side * outR, 0), ry(s.spin), wheelTo(side));
    const fw = s => mul(front(s, side), T(-ARM, -side * (outF - ARM_Y), 0), rz(Math.PI), ry(s.spinF), wheelTo(side));
    const ra = [-80, side * 34, -46], fa = [24, side * 42, -46];
    inst.push({ part: 'frontarm', at: s => front(s, side), away: [24, side * 6, -46] });
    inst.push({ part: 'rearwheel', at: rw, away: ra }, { part: 'frontwheel', at: fw, away: fa });
    if (tpu) inst.push({ part: 'reartire', at: rw, away: [ra[0], side * 66, ra[2]] }, { part: 'fronttire', at: fw, away: [fa[0], side * 66, fa[2]] });
    inst.push({ part: 'hubcap', at: s => mul(rw(s), rx(Math.PI)), away: [ra[0], side * 92, ra[2]] }, { part: 'hubcap', at: s => mul(fw(s), rx(Math.PI)), away: [fa[0], side * 88, fa[2]] });
  }

  // Bought parts, drawn but never exported ----------------------------------------------
  const bought = [];
  const rod = (len, where, away) => bought.push({ kind: 'rod', r: p.rod / 2, len, at: where, away });
  rod(d.axleL, s => mul(rear(s), T(-ARM, 0, 0)), [-80, 0, -46]);
  if (fly) {
    rod(d.layL, s => mul(rear(s), T(LAY[0], 0, LAY[1])), [-58, 0, -6]);
    rod(d.flyL, s => mul(rear(s), T(FLY[0], 0, FLY[1])), [-34, 0, 14]);
    for (let i = 0; i < p.washers; i++) bought.push({ kind: 'washer', r: WASHER.r, hole: WASHER.hole, t: p.washerT,
      at: s => mul(flyAt(s), T(0, 0, lay6 + i * p.washerT)), away: [-34, -10 - i * 5, 14] });
  }
  for (const side of [1, -1]) {
    rod(d.stubL, s => mul(front(s, side), T(-ARM, -side * (y0 + d.stubL / 2 - ARM_Y), 0)), [24, side * 24, -46]);
    rod(d.pinR, s => mul(car(s), T(d.xr, side * (y0 + d.pinR / 2), d.pz)), [0, side * 34, 0]);
    rod(d.pinF, s => mul(car(s), T(d.xf, side * ARM_Y, d.pz)), [0, side * 34, 0]);
    if (!tpu) at.forEach((c, i) => {
      const ring = { kind: 'ring', r: R - p.ringCS / 2, tube: p.ringCS / 2 };
      const yr = side * (outR - c), yf = side * (outF - c);
      bought.push({ ...ring, at: s => mul(rear(s), T(-ARM, yr, 0), ry(s.spin)), away: [-80, side * (76 - i * 7), -46] });
      if (i < 2) bought.push({ ...ring, at: s => mul(front(s, side), T(-ARM, -yf + side * ARM_Y, 0), ry(-s.spinF)), away: [24, side * (74 - i * 7), -46] });
    });
  }
  const up = new Vector3(0, 0, 1);
  for (const [x, side] of spots) {
    const isRear = x < p.wb / 2;
    bought.push({ kind: 'spring', r: (p.springOD - p.wire) / 2, wire: p.wire / 2, coils: p.coils, away: [0, 0, 6],
      at: s => {
        const arm = isRear ? rear(s) : front(s, side);
        const a = new Vector3(-SEAT, isRear ? side * ARM_Y : 0, ARM_H - CUP).applyMatrix4(arm);
        const b = new Vector3(x, side * ARM_Y, d.springTop).applyMatrix4(car(s));
        const v = b.clone().sub(a), len = v.length();
        return new Matrix4().compose(a, new Quaternion().setFromUnitVectors(up, v.normalize()), new Vector3(1, 1, len));
      } });
  }
  if (!fly) bought.push({ kind: 'band', away: [0, 0, -14], at: s => {
    const c = car(s), hook = new Vector3(d.hookX + 1, 0, d.hookZ).applyMatrix4(c);
    const grip = SPOOL_R + 0.8 + s.turns * 0.35;
    const axle = new Vector3(-ARM, 0, 0).applyMatrix4(rear(s));
    const end = s.turns > 0.02 ? axle.clone().add(new Vector3(0, 0, grip)) : hook.clone().lerp(axle.clone().add(new Vector3(0, 0, 2)), 0.72);
    return { hook, end, axle, grip, wound: s.turns > 0.02 };
  } });

  // Bill of materials ------------------------------------------------------------------
  const steel = 0.00785, f = n => n.toFixed(0);
  const cutList = [[1, d.axleL], ...(fly ? [[1, d.layL], [1, d.flyL]] : []), [2, d.stubL], [2, d.pinR], [2, d.pinF]];
  const rodLen = cutList.reduce((a, [n, l]) => a + n * l, 0);
  const ringV = 2 * Math.PI * (R - p.ringCS / 2) * Math.PI * (p.ringCS / 2) ** 2;
  const springV = p.coils * Math.PI * (p.springOD - p.wire) * Math.PI * (p.wire / 2) ** 2;
  const washerG = Math.PI * (WASHER.r ** 2 - WASHER.hole ** 2) * p.washerT * steel;
  const shopping = [
    ...(fly ? [{ name: `${p.washers} steel washers, M10 wide (DIN 9021)`, detail: `30 mm outside, 10.5 mm hole, ${p.washerT} mm thick`, tr: 'M10 kaporta pulu DIN 9021', grams: p.washers * washerG }] : []),
    { name: `Rod, ${p.rod} mm`, detail: `Cut ${cutList.map(([n, l]) => `${n} × ${f(l)} mm`).join(', ')} (${f(rodLen)} mm in total)`, tr: `${p.rod} mm çelik mil`, grams: rodLen * Math.PI * (p.rod / 2) ** 2 * steel },
    ...(tpu ? [] : [{ name: `10 O-rings, ${p.ringID} × ${p.ringCS} mm`, detail: 'Three on each rear wheel, two on each front wheel', tr: `o-ring ${p.ringID}x${p.ringCS}`, grams: 10 * ringV * 0.0013 }]),
    { name: '4 small compression springs', detail: `About ${p.springL} mm long, ${p.springOD} mm wide, ${p.wire} mm wire`, tr: `baskı yayı ${p.wire}x${p.springOD}x${p.springL}`, grams: 4 * springV * steel },
    ...(fly ? [] : [{ name: '1 rubber band', detail: `About ${Math.round(d.hookX / 10) * 10 - 10} mm long lying flat`, tr: `${Math.round(d.hookX / 10) - 1} cm paket lastiği`, grams: 0.8 }]),
    { name: 'Super glue and a little grease', detail: fly ? 'Grease the gears and both inner rods' : 'Grease the axle holes', tr: 'japon yapıştırıcısı', grams: 0 },
  ];

  const motion = buggyMotion(p, d);
  const k = springRate(p), inertia = p.washers * washerG / 1000 / 2 * (WASHER.r ** 2 + WASHER.hole ** 2) * 1e-6;   // kg m2
  const steps = [
    'Cut the rod to the lengths in the parts list and smooth the ends.',
    ...(fly ? [
      'Flywheel: push the washers onto the hub and centre them, then press and glue the collar tight against them. It must spin without wobbling.',
      'Gearbox: hold the flywheel between the two posts of the rear arm and push its rod through. Do the same with the middle gear. The rods stay still and the gears spin on them, so keep glue away and add a little grease.',
      'Slide the long rod through the arm and the axle gear. Line the axle gear up with the small teeth of the middle gear and glue it to the rod. Turn the rod: the flywheel must spin nine times faster.',
    ] : ['Slide the long rod through the rear arm and the spool. Add a drop of super glue to the spool: it must turn with the rod.']),
    `${tpu ? 'Stretch the TPU tires' : 'Stretch three O-rings over each wide wheel and two over each narrow one'}${tpu ? ' over the wheels' : ''}. Glue the wide wheels to the long rod, then add the wheel nuts.`,
    'Push the four shock caps up through the deck from below, so each flange sits under the deck, and drop a spring into each.',
    'Set the springs into the cups on the arms, hold each arm in place and push the short pins in from the outside.',
    'Press the two medium rods into the front arms. Slide on the narrow wheels, then press on the wheel nuts. The wheels must spin freely.',
    ...(fly ? [] : ['Loop the band around the front hook, pull it back and catch the other end on the spool tooth.']),
    'Body: glue in the driver, then the cab, light bar, engine cover, wing and lamps. Fix the bumper with two pegs.',
    'Push the other four pegs into the deck and press the body on.',
    fly ? 'Press the car down lightly, push it forward two or three times to spin up the flywheel, and let go.' : 'Pull the car backwards to wind the band, then let go.',
  ];
  return { parts, inst, bought, shopping, motion, steps, dims: d, inside: true,
    facts: grams => {
      const load = grams / 1000 * 9.81 / 2, perSpring = load * (ARM / SEAT) / 2;   // half the car on each axle, two springs, lever ARM:SEAT
      const sink = Math.max(0, (perSpring / k - 1) * (ARM / SEAT)), travel = DROOP + BUMP;
      const feel = sink >= travel ? 'Too soft: the car sits on its stops' : sink < 0.3 ? 'Too stiff: the springs will hardly move' : 'Good match for this car';
      const extra = inertia * (RATIO / (R / 1000)) ** 2;                              // flywheel energy, seen as extra moving mass
      return [
        ['Size', `${f(d.nose + 9.4 + 44)} × ${f(2 * (outR + 5))} × ${f(d.top + BELT + 36)} mm`],
        ...(fly ? [['Flywheel', `${f(p.washers * washerG)} g of steel, ${RATIO} turns per wheel turn`],
          ['Push and go', `keeps rolling like a ${(extra + grams / 1000).toFixed(1)} kg car`]] : [['Band power', `about ${(motion.power / 1000).toFixed(1)} m, then it coasts`]]),
        ['Spring stiffness', `${k.toFixed(2)} N/mm`],
        ['Suspension', sink >= travel || sink < 0.3 ? feel : `${feel} (sinks ${sink.toFixed(1)} of ${travel} mm)`],
      ];
    } };
}

export const springRate = p => 77000 * p.wire ** 4 / (8 * (p.springOD - p.wire) ** 3 * p.coils);

// The test track repeats every PERIOD mm: [position, height, which wheels]
export const TRACK = { period: 420, radius: 14, bumps: [[200, 5, 0], [285, 6, 1], [365, 6, -1]] };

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
  const turnsMax = 120 / (Math.PI * 2 * (SPOOL_R + 1)), power = turnsMax * 2 * Math.PI * R;  // 120 mm of band wound in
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
    const rl = lift(x, 1), rrr = lift(x, -1), fl = lift(x + p.wb, 1), fr = lift(x + p.wb, -1);
    const roll = Math.atan((rl - rrr) / (2 * y));                       // the one-piece rear arm carries roll into the car
    const tr = (rl + rrr) / 2, tf = (fl + fr) / 2, w = 26, c = 0.45;
    vr += (w * w * (tr - zr) - 2 * c * w * vr) * h; zr += vr * h;
    vf += (w * w * (tf - zf) - 2 * c * w * vf) * h; zf += vf * h;
    zr = clamp(zr, tr - BUMP + 0.5, tr + DROOP);
    const lo = Math.max(fl - y * Math.sin(roll), fr + y * Math.sin(roll)) - BUMP + 0.5, hi = Math.min(fl - y * Math.sin(roll), fr + y * Math.sin(roll)) + DROOP;
    zf = lo < hi ? clamp(zf, lo, hi) : (lo + hi) / 2;
    const ang = rel => Math.asin(clamp((RISE - clamp(rel, -DROOP, BUMP)) / ARM, -1, 1));
    const turns = fly ? 0 : t < hold ? -x / power * turnsMax : Math.max(0, -x / power * turnsMax);
    rows.push({ x, zr, zf, roll, ar: ang(tr - zr), afl: ang(fl - zf - y * Math.sin(roll)), afr: ang(fr - zf + y * Math.sin(roll)), spin: x / R, spinF: x / R, turns });
  }
  const labels = t => fly ? (t < hold ? 'Ready' : t < hold + 2 ? 'Push: flywheel spins up' : 'Flywheel drives the car') : t < back ? 'Pulling back, band winds up' : t < hold ? 'Ready' : rows[Math.round(t * 240)].turns > 0 ? 'Band power' : 'Coasting';
  return { duration: T, power, at: t => rows[Math.min(N, Math.max(0, Math.round(t * 240)))], label: labels, start: 5.2 };
}

export const buggyRest = d => ({ x: 0, zr: 0, zf: 0, roll: 0, ar: d.a0, afl: d.a0, afr: d.a0, spin: 0, spinF: 0, turns: 0 });
export const LIMITS = { ARM, RISE, DROOP, BUMP };
