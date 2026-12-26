import { Matrix4, Vector3, Quaternion } from 'three';
import { Manifold, cyl, box, poly, circle, union, sideY } from './kit.js';

export const buggy = {
  id: 'buggy',
  title: 'Spring buggy',
  tagline: 'Pull it back to wind the rubber band, then let go.',
  params: [
    { key: 'rod', label: 'Axle rod diameter', unit: 'mm', min: 2, max: 4, step: 0.1, value: 3, group: 'Match your parts' },
    { key: 'ringID', label: 'O-ring inside diameter', unit: 'mm', min: 20, max: 36, step: 0.5, value: 25, group: 'Match your parts' },
    { key: 'ringCS', label: 'O-ring thickness', unit: 'mm', min: 2.5, max: 5, step: 0.1, value: 3.5, group: 'Match your parts' },
    { key: 'springL', label: 'Spring length', unit: 'mm', min: 19, max: 34, step: 0.5, value: 25, group: 'Match your parts' },
    { key: 'springOD', label: 'Spring width', unit: 'mm', min: 3.5, max: 6, step: 0.1, value: 4.4, group: 'Match your parts' },
    { key: 'wire', label: 'Spring wire thickness', unit: 'mm', min: 0.25, max: 1, step: 0.01, value: 0.36, group: 'Match your parts' },
    { key: 'coils', label: 'Spring coils', unit: '', min: 5, max: 24, step: 1, value: 12, group: 'Match your parts' },
    { key: 'tire', label: 'Tires', options: [['rings', 'O-rings'], ['tpu', 'Printed in TPU']], value: 'rings', group: 'Shape' },
    { key: 'wb', label: 'Wheelbase', unit: 'mm', min: 120, max: 140, step: 1, value: 120, group: 'Shape' },
    { key: 'slide', label: 'Gap for moving parts', unit: 'mm', min: 0.1, max: 0.4, step: 0.05, value: 0.2, group: 'Printer fit' },
    { key: 'press', label: 'Gap for tight parts', unit: 'mm', min: 0, max: 0.2, step: 0.05, value: 0.05, group: 'Printer fit' },
  ],
};

const ARM = 48, SEAT = 24, ARM_Y = 20, ARM_W = 8.4, ARM_H = 4.5;   // suspension arm: length, spring seat, side offset, width, half height
const RISE = 5.5, DROOP = 4, BUMP = 8, DECK_T = 3, CUP = 3;        // pivot above axle, wheel travel down and up, deck, spring cup depth
const EAR = 4, GAP = 0.5, SPOOL_R = 2.5;

export function buggyDims(p) {
  const R = p.ringID / 2 * 1.04 + p.ringCS;                        // rings are stretched 4% so they grip
  const grooveR = p.ringID / 2 * 1.04, lip = p.ringCS * 0.46;
  const flat = p.ringCS * Math.tan(Math.PI / 8);                   // a ring touches floor and both 45 degree walls
  const pitch = Math.max(flat + 2 * lip + 0.8, p.ringCS + 0.3);
  const W = 2 * pitch + 0.8;
  const pz = R + RISE, deck = pz + 8, top = deck + DECK_T;
  const a0 = Math.asin(RISE / ARM), aDroop = Math.asin((RISE + DROOP) / ARM);
  const seatZ = a => pz - SEAT * Math.sin(a) + (ARM_H - CUP) * Math.cos(a);
  const springTop = seatZ(aDroop) + p.springL - 1;                 // 1 mm preload when the wheel hangs free
  const cupD = p.springOD + 0.8;
  const inner = ARM_Y + ARM_W / 2 + GAP + EAR + 1.6;               // inner face of the wheels
  const hookX = p.wb - 8, slope = (pz - (R + SPOOL_R)) / ARM;
  const hookZ = R + SPOOL_R + slope * hookX;                       // band passes exactly through the arm pivot, so it does not load the springs
  return { R, grooveR, lip, flat, pitch, W, pz, deck, top, a0, aDroop, seatZ, springTop, cupD, inner, hookX, hookZ,
    xr: ARM, xf: p.wb - ARM, axleL: 2 * (inner + W), stubL: inner + W + 3 - (ARM_Y - ARM_W / 2), pinL: 2 * EAR + 2 * GAP + ARM_W };
}

export function buildBuggy(p) {
  const d = buggyDims(p), { R, W } = d;
  const tight = p.rod / 2 + p.press, loose = p.rod / 2 + p.slide;

  // Chassis -------------------------------------------------------------
  const half = [[13, 26], [28, 29], [p.wb - 28, 29], [p.wb - 13, 26], [p.wb - 4, 12]];
  let deck2 = poly([...half.map(([x, y]) => [x, -y]), ...half.slice().reverse()]);
  deck2 = deck2.offset(-2, 'Round', 2, 32).offset(2, 'Round', 2, 32);
  const capR = d.cupD / 2 + 1.2, spots = [[ARM - SEAT, 1], [ARM - SEAT, -1], [p.wb - ARM + SEAT, 1], [p.wb - ARM + SEAT, -1]];
  for (const [x, s] of spots) deck2 = deck2.subtract(circle(capR + p.slide).translate(x, s * ARM_Y));
  for (const x of [20, p.wb - 20]) deck2 = deck2.subtract(circle(2.5 + p.press).translate(x, 0));
  deck2 = deck2.subtract(poly([[34, -7], [p.wb - 34, -7], [p.wb - 34, 7], [34, 7]]).offset(2, 'Round', 2, 24));
  const solids = [deck2.extrude(DECK_T).translate(0, 0, d.deck)];
  const yIn = ARM_Y - ARM_W / 2 - GAP, yOut = ARM_Y + ARM_W / 2 + GAP;
  for (const x of [d.xr, d.xf]) for (const s of [1, -1]) for (const [a, b] of [[yIn - EAR, yIn], [yOut, yOut + EAR]]) {
    const prof = circle(4.4).translate(x, d.pz).add(poly([[x - 7, d.deck + 0.5], [x - 4.2, d.pz - 0.5], [x + 4.2, d.pz - 0.5], [x + 7, d.deck + 0.5]]));
    solids.push(sideY(prof.subtract(circle(tight).translate(x, d.pz)), s > 0 ? a : -b, s > 0 ? b : -a));
  }
  const hx = d.hookX, hz = d.hookZ;
  solids.push(sideY(poly([[hx - 3, d.deck + 0.5], [hx - 3, hz - 4], [hx + 2, hz - 4], [hx + 2, hz - 2.4], [hx, hz - 0.8], [hx, hz + 0.8], [hx + 1.2, hz + 1.6], [hx + 1.2, d.deck + 0.5]]), -4, 4));
  const chassis = union(solids);

  // Arms: pivot at the origin, axle at x = -ARM ---------------------------
  const tx = 10, th = (d.deck - d.pz - tx * Math.sin(d.aDroop)) / Math.cos(d.aDroop);
  const armProfile = holeR => circle(ARM_H).translate(-ARM, 0)
    .add(poly([[-ARM, -ARM_H], [tx - 2, -ARM_H], [tx, -ARM_H + 2], [tx, th - 0.4], [tx - 0.4, th], [tx - 3, th], [2, ARM_H], [-ARM, ARM_H]]))
    .subtract(circle(holeR).translate(-ARM, 0)).subtract(circle(loose));
  const cup = y => cyl(CUP + 1, d.cupD / 2).translate(-SEAT, y, ARM_H - CUP);
  const y0 = ARM_Y - ARM_W / 2, y1 = ARM_Y + ARM_W / 2;
  const slot = poly([[-17, -1.6], [-7, -1.6], [-7, 1.6], [-17, 1.6]]).add(circle(1.6).translate(-17, 0)).add(circle(1.6).translate(-7, 0));
  const slot2 = slot.translate(-22.5, 0);
  const rearProfile = armProfile(loose).subtract(slot).subtract(slot2);
  const rearArm = union([sideY(rearProfile, y0, y1), sideY(rearProfile, -y1, -y0), box(-31, -19, -y0 - 1, y0 + 1, -ARM_H, -1.2)])
    .subtract(cup(ARM_Y)).subtract(cup(-ARM_Y));
  const frontArm = sideY(armProfile(tight).subtract(slot).subtract(slot2), -ARM_W / 2, ARM_W / 2).subtract(cup(0));

  // Wheel: axis Z, outer face at z = 0 ------------------------------------
  const { grooveR: g, lip, flat } = d, rim = g + lip, spacer = d.inner - y1 - 0.4;
  const groove = c => [[rim, c - flat / 2 - lip], [g, c - flat / 2], [g, c + flat / 2], [rim, c + flat / 2 + lip]];
  const c1 = 0.4 + d.pitch / 2, c2 = c1 + d.pitch;
  const rimOutline = [[0, 0], [rim, 0], ...groove(c1), ...groove(c2), [rim, W], [0, W]];
  const rimSolid = poly(rimOutline).revolve(96);
  const inR = g - 2.2, holeAt = (4.6 + inR) / 2, holeR = Math.min(2.6, (inR - 4.6) / 2 - 0.5);
  const holes = []; for (let i = 0; i < 6; i++) holes.push(cyl(W, holeR).translate(holeAt * Math.cos(i * Math.PI / 3), holeAt * Math.sin(i * Math.PI / 3), -1));
  const wheelBlank = rimSolid.subtract(cyl(W, inR).translate(0, 0, 3)).add(cyl(W + spacer, 4.4)).subtract(union(holes));
  const bore = r => cyl(W + spacer + 2, r).translate(0, 0, -1);
  const rearWheel = wheelBlank.subtract(bore(tight)), frontWheel = wheelBlank.subtract(bore(loose));

  // Optional printed tire: same outside size as the rings, with lugs
  let tire = null;
  if (p.tire === 'tpu') {
    const lugs = []; for (let i = 0; i < 18; i++) for (const s of [0, 1])
      lugs.push(box(R - 2.4, R, -1.5, 1.5, s * W / 2, (s + 1) * W / 2).rotate(0, 0, (i + s / 2) * 20));
    tire = cyl(W, R - 1.6).add(union(lugs).intersect(cyl(W, R))).subtract(rimSolid);
  }

  // Spool: hourglass on the rear axle with a catch for the band; axis Z ------
  const sl = 2 * y0 - 0.6, m = sl / 2;
  const spool = poly([[0, 0], [4.5, 0], [4.5, m - 6], [SPOOL_R, m - 4], [SPOOL_R, m + 4], [4.5, m + 6], [4.5, sl], [0, sl]]).revolve(48)
    .add(sideY(poly([[0, m - 5.2], [2.2, m - 5.2], [5.6, m - 1.6], [5.6, m + 0.6], [0, m + 0.6]]), -1.1, 1.1))
    .subtract(cyl(sl + 2, tight).translate(0, 0, -1));

  // Shock cap: flange stays under the deck, spring pushes up into the closed end
  const capH = d.springTop - d.deck;
  const winA = DECK_T + 0.8, winB = capH - 1;                       // side windows show the spring working
  const windows = winB - winA > 2 ? union([0, 90].map(a => box(-1.5, 1.5, -10, 10, winA, winB).rotate(0, 0, a))) : box(20, 21, 20, 21, 0, 1);
  const cap = union([cyl(capH + 1.4, capR), cyl(1.2, capR + 1.6).translate(0, 0, -1.2)]).subtract(cyl(capH + 1.2, d.cupD / 2).translate(0, 0, -1.2))
    .subtract(windows);
  const hubcap = cyl(4, 4.6, 3.8).subtract(cyl(3, tight).translate(0, 0, -0.001)); // open end at z = 0
  const peg = cyl(8.4, 2.5).intersect(union([cyl(0.6, 2.1, 2.5), cyl(7.2, 2.5).translate(0, 0, 0.6), cyl(0.6, 2.5, 2.1).translate(0, 0, 7.8)]));

  // Body: hollow cab with a driver ------------------------------------------
  const w = p.wb, cabA = 40, cabB = w - 44;
  const shell = sideY(poly([[5, 0], [w + 7, 0], [w + 9, 3], [w + 6, 8], [w - 27, 14], [cabB + 2, 28], [cabA - 1, 28], [26, 14.5], [7, 12.5], [3, 8]]).offset(-1, 'Round', 2, 24).offset(1, 'Round', 2, 24), -14, 14);
  const pod = sideY(poly([[34, 0], [w - 34, 0], [w - 38, 6], [w - 46, 9], [43, 9], [38, 6]]), -25, 25);
  const cabin = box(cabA, cabB, -11.6, 11.6, 5, 26);
  const side = sideY(poly([[cabA - 5, 15.5], [cabB + 6, 15.5], [cabB - 0.5, 25.5], [cabA + 1, 25.5]]), -30, 30);
  const pillar = sideY(poly([[cabA + 12, 14], [cabA + 15.5, 14], [cabA + 15.5, 27], [cabA + 12, 27]]), -14, -11.6)
    .add(sideY(poly([[cabA + 12, 14], [cabA + 15.5, 14], [cabA + 15.5, 27], [cabA + 12, 27]]), 11.6, 14));
  const glass = box(cabB - 1, w - 20, -11.2, 11.2, 15.5, 25.5), back = box(20, cabA + 1, -11.2, 11.2, 16, 25);
  const driverX = (cabA + cabB) / 2 - 1;
  const driver = union([cyl(9, 5.2, 4.2).translate(driverX, 0, 4.5), Manifold.sphere(4.3, 40).translate(driverX, 0, 16.2)]);
  const extras = [driver, pillar];
  for (const s of [1, -1]) {
    extras.push(cyl(2, 3.2, 2.6).rotate(0, 90, 0).translate(w + 6.4, s * 8.6, 5.2));
    for (const x of [11, 17]) extras.push(cyl(7, 2.4, 2.4).add(cyl(2, 2.4, 3.1).translate(0, 0, 6)).translate(x, s * 6, 12));
  }
  const pegHole = x => cyl(6, 2.5 + p.press + 0.05).translate(x, 0, -0.5);
  const body = shell.add(pod).subtract(cabin).subtract(side).subtract(glass).subtract(back).add(union(extras)).subtract(pegHole(20)).subtract(pegHole(w - 20));

  const flip = m => m.rotate(180, 0, 0);
  const parts = [
    { id: 'body', name: 'Body with driver', qty: 1, color: 'main', solid: body, print: m => m },
    { id: 'chassis', name: 'Chassis', qty: 1, color: 'dark', solid: chassis, print: flip, note: 'Prints upside down' },
    { id: 'reararm', name: 'Rear swing arm', qty: 1, color: 'accent', solid: rearArm, print: m => m },
    { id: 'frontarm', name: 'Front arm', qty: 2, color: 'accent', solid: frontArm, print: m => m.rotate(90, 0, 0), note: 'Prints on its side' },
    { id: 'rearwheel', name: 'Rear wheel (tight hole)', qty: 2, color: 'light', solid: rearWheel, print: m => m },
    { id: 'frontwheel', name: 'Front wheel (loose hole)', qty: 2, color: 'light', solid: frontWheel, print: m => m },
    ...(tire ? [{ id: 'tire', name: 'Tire', qty: 4, color: 'rubber', solid: tire, print: m => m, material: 'TPU', note: 'Print in TPU' }] : []),
    { id: 'spool', name: 'Band spool', qty: 1, color: 'main', solid: spool, print: m => m, note: 'Use a brim' },
    { id: 'cap', name: 'Shock cap', qty: 4, color: 'accent', solid: cap, print: m => m, note: 'Use a brim' },
    { id: 'hubcap', name: 'Front hub cap', qty: 2, color: 'main', solid: hubcap, print: m => m.rotate(180, 0, 0) },
    { id: 'peg', name: 'Body peg', qty: 2, color: 'dark', solid: peg, print: m => m, note: 'Use a brim' },
  ];

  // Where everything sits. s = motion state ---------------------------------
  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
  const ry = a => new Matrix4().makeRotationY(a), rx = a => new Matrix4().makeRotationX(a), rz = a => new Matrix4().makeRotationZ(a);
  const mul = (...m) => m.reduce((a, b) => a.multiply(b), new Matrix4());
  const car = s => mul(T(0, 0, s.zr), T(0, 0, R), ry(-Math.atan2(s.zf - s.zr, p.wb)), rx(s.roll), T(0, 0, -R));
  const rear = s => mul(car(s), T(d.xr, 0, d.pz), ry(-s.ar));
  const front = (s, side) => mul(car(s), T(d.xf, side * ARM_Y, d.pz), ry(side > 0 ? s.afl : s.afr), rz(Math.PI));
  const wheelTo = side => rx(side > 0 ? Math.PI / 2 : -Math.PI / 2);          // wheel axis Z -> inward along Y
  const outer = d.inner + W;
  const inst = [
    { part: 'chassis', at: car, away: [0, 0, 0] },
    { part: 'body', at: s => mul(car(s), T(0, 0, d.top)), away: [0, 0, 62] },
    { part: 'reararm', at: rear, away: [-14, 0, -34] },
    { part: 'spool', at: s => mul(rear(s), T(-ARM, -sl / 2, 0), ry(s.spin), rx(-Math.PI / 2)), away: [-52, 0, -34] },
  ];
  for (const x of [20, p.wb - 20]) inst.push({ part: 'peg', at: s => mul(car(s), T(x, 0, d.deck)), away: [0, 0, 28] });
  for (const [x, side] of spots) inst.push({ part: 'cap', at: s => mul(car(s), T(x, side * ARM_Y, d.deck)), away: [0, 0, 24] });
  for (const side of [1, -1]) {
    const rw = s => mul(rear(s), T(-ARM, side * outer, 0), ry(s.spin), wheelTo(side));
    const fw = s => mul(front(s, side), T(-ARM, -side * (outer - ARM_Y), 0), rz(Math.PI), ry(s.spinF), wheelTo(side));
    const ra = [-14, side * 34, -34], fa = [14, side * 42, -34];
    inst.push({ part: 'frontarm', at: s => front(s, side), away: [14, side * 6, -34] });
    inst.push({ part: 'rearwheel', at: rw, away: ra }, { part: 'frontwheel', at: fw, away: fa });
    if (tire) inst.push({ part: 'tire', at: rw, away: [ra[0], side * 56, ra[2]] }, { part: 'tire', at: fw, away: [fa[0], side * 64, fa[2]] });
    inst.push({ part: 'hubcap', at: s => mul(fw(s), rx(Math.PI)), away: [14, side * (tire ? 82 : 78), -34] });
  }

  // Bought parts, drawn but never exported -----------------------------------
  const bought = [];
  const rod = (len, at, away) => bought.push({ kind: 'rod', r: p.rod / 2, len, at, away });
  rod(d.axleL, s => mul(rear(s), T(-ARM, 0, 0)), [-52, 0, -34]);
  for (const side of [1, -1]) {
    rod(d.stubL, s => mul(front(s, side), T(-ARM, -side * (y0 + d.stubL / 2 - ARM_Y), 0)), [14, side * 24, -34]);
    for (const x of [d.xr, d.xf]) rod(d.pinL, s => mul(car(s), T(x, side * ARM_Y, d.pz)), [0, side * 30, 0]);
    if (!tire) for (const c of [c1, c2]) {
      const ring = { kind: 'ring', r: R - p.ringCS / 2, tube: p.ringCS / 2 };
      const y = side * (outer - c);
      bought.push({ ...ring, at: s => mul(rear(s), T(-ARM, y, 0), ry(s.spin)), away: [-14, side * (c === c1 ? 62 : 54), -34] });
      bought.push({ ...ring, at: s => mul(front(s, side), T(-ARM, -y + side * ARM_Y, 0), ry(-s.spinF)), away: [14, side * (c === c1 ? 68 : 60), -34] });
    }
  }
  const up = new Vector3(0, 0, 1);
  for (const [x, side] of spots) {
    const isRear = x < p.wb / 2;
    bought.push({ kind: 'spring', r: (p.springOD - p.wire) / 2, wire: p.wire / 2, coils: p.coils, away: [0, 0, 8],
      at: s => {
        const arm = isRear ? rear(s) : front(s, side);
        const a = new Vector3(-SEAT, isRear ? side * ARM_Y : 0, ARM_H - CUP).applyMatrix4(arm);
        const b = new Vector3(x, side * ARM_Y, d.springTop).applyMatrix4(car(s));
        const v = b.clone().sub(a), len = v.length();
        return new Matrix4().compose(a, new Quaternion().setFromUnitVectors(up, v.normalize()), new Vector3(1, 1, len));
      } });
  }
  bought.push({ kind: 'band', away: [0, 0, -14], at: s => {
    const c = car(s), hook = new Vector3(d.hookX + 1, 0, d.hookZ).applyMatrix4(c);
    const grip = SPOOL_R + 0.8 + s.turns * 0.35;
    const axle = new Vector3(-ARM, 0, 0).applyMatrix4(rear(s));
    const end = s.turns > 0.02 ? axle.clone().add(new Vector3(0, 0, grip)) : hook.clone().lerp(axle.clone().add(new Vector3(0, 0, 2)), 0.72);
    return { hook, end, axle, grip, wound: s.turns > 0.02 };
  } });

  // Bill of materials -----------------------------------------------------
  const rodLen = d.axleL + 2 * d.stubL + 4 * d.pinL, steel = 0.00785;
  const ringV = 2 * Math.PI * (R - p.ringCS / 2) * Math.PI * (p.ringCS / 2) ** 2;
  const springV = p.coils * Math.PI * (p.springOD - p.wire) * Math.PI * (p.wire / 2) ** 2;
  const f = n => n.toFixed(0);
  const shopping = [
    { name: `Rod, ${p.rod} mm`, detail: `Cut 1 × ${f(d.axleL)} mm, 2 × ${f(d.stubL)} mm, 4 × ${f(d.pinL)} mm (${f(rodLen)} mm in total)`, tr: `${p.rod} mm çelik mil`, grams: rodLen * Math.PI * (p.rod / 2) ** 2 * steel },
    ...(tire ? [] : [{ name: `8 O-rings, ${p.ringID} × ${p.ringCS} mm`, detail: 'Two on each wheel', tr: `o-ring ${p.ringID}x${p.ringCS}`, grams: 8 * ringV * 0.0013 }]),
    { name: '4 soft springs', detail: `About ${p.springL} mm long and ${p.springOD} mm wide, from click pens`, tr: 'tükenmez kalem yayı', grams: 4 * springV * steel },
    { name: '1 rubber band', detail: `About ${Math.round(d.hookX / 10) * 10 - 10} mm long lying flat`, tr: `${Math.round(d.hookX / 10) - 1} cm paket lastiği`, grams: 0.8 },
  ];

  const motion = buggyMotion(p, d);
  const k = springRate(p);
  const steps = [
    'Cut the rod to the lengths in the parts list and smooth the ends.',
    'Push the four shock caps up through the deck from below, so each flange sits under the deck.',
    'Drop a spring into each cap and into the matching cup on the arm. Hold the arm in place and push a short pin through from the outside.',
    'Slide the long rod through the rear arm and the spool. Add a drop of super glue to the spool: it must turn with the rod.',
    `${tire ? 'Stretch a TPU tire' : 'Stretch two O-rings'} over each wheel. Press and glue the tight-hole wheels onto the rear rod.`,
    'Press the two medium rods into the front arms. Slide on the loose-hole wheels, then press on the hub caps. The wheels must spin freely.',
    'Loop the band around the front hook, pull it back and catch the other end on the spool tooth.',
    'Push the two pegs into the deck and press the body on.',
    'Pull the car backwards to wind the band, then let go.',
  ];
  return { parts, inst, bought, shopping, motion, steps, dims: d,
    facts: grams => {
      const load = grams / 1000 * 9.81 / 2, perSpring = load * (ARM / SEAT) / 2;   // half the car on each axle, lever 2:1, two springs
      const sink = Math.max(0, (perSpring / k - 1) * (ARM / SEAT)), travel = DROOP + BUMP;
      const feel = sink >= travel ? 'Too soft: the car sits on its stops' : sink < 0.3 ? 'Too stiff: the springs will hardly move' : 'Good match for this car';
      return [
        ['Size', `${f(p.wb + 2 * R)} × ${f(2 * outer)} × ${f(d.top + 28)} mm`],
        ['Band power', `about ${(motion.power / 1000).toFixed(1)} m, then it coasts`],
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
  const T = 14, back = 3, hold = 3.6, end = period * 5;
  const N = T * 240, rows = [], ease = u => u * u * (3 - 2 * u);
  // Speed profile after release: quick launch, long coast. Integrated, then scaled to finish on a whole track period.
  const speed = u => u <= 0 ? 0 : (1 - Math.exp(-u * 3)) * Math.max(0, 1 - u / (T - hold - 0.4)) ** 0.8;
  let area = 0; const cum = new Float32Array(N + 1);
  for (let i = 1; i <= N; i++) { area += speed(i / 240 - hold) / 240; cum[i] = area; }
  let zr = 0, zf = 0, vr = 0, vf = 0;
  const y = d.inner + d.W / 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), h = 1 / 240;
  for (let i = 0; i <= N; i++) {
    const t = i / 240;
    const x = t < back ? -power * ease(t / back) : t < hold ? -power : -power + (end + power) * cum[i] / area;
    const rl = lift(x, 1), rrr = lift(x, -1), fl = lift(x + p.wb, 1), fr = lift(x + p.wb, -1);
    const roll = Math.atan((rl - rrr) / (2 * y));                       // the one-piece rear arm carries roll into the car
    const tr = (rl + rrr) / 2, tf = (fl + fr) / 2, w = 26, c = 0.45;
    vr += (w * w * (tr - zr) - 2 * c * w * vr) * h; zr += vr * h;
    vf += (w * w * (tf - zf) - 2 * c * w * vf) * h; zf += vf * h;
    zr = clamp(zr, tr - BUMP + 0.5, tr + DROOP);
    const lo = Math.max(fl - y * Math.sin(roll), fr + y * Math.sin(roll)) - BUMP + 0.5, hi = Math.min(fl - y * Math.sin(roll), fr + y * Math.sin(roll)) + DROOP;
    zf = lo < hi ? clamp(zf, lo, hi) : (lo + hi) / 2;
    const ang = rel => Math.asin(clamp((RISE - clamp(rel, -DROOP, BUMP)) / ARM, -1, 1));
    const turns = t < hold ? -x / power * turnsMax : Math.max(0, -x / power * turnsMax);
    rows.push({ x, zr, zf, roll, ar: ang(tr - zr), afl: ang(fl - zf - y * Math.sin(roll)), afr: ang(fr - zf + y * Math.sin(roll)), spin: x / R, spinF: x / R, turns });
  }
  const labels = t => t < back ? 'Pulling back, band winds up' : t < hold ? 'Ready' : rows[Math.round(t * 240)].turns > 0 ? 'Band power' : 'Coasting';
  return { duration: T, power, at: t => rows[Math.min(N, Math.max(0, Math.round(t * 240)))], label: labels, start: 5.2 };
}

export const buggyRest = d => ({ x: 0, zr: 0, zf: 0, roll: 0, ar: d.a0, afl: d.a0, afr: d.a0, spin: 0, spinF: 0, turns: 0 });
export const LIMITS = { ARM, RISE, DROOP, BUMP };
