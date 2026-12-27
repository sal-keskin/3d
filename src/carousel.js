import { Matrix4 } from 'three';
import { Manifold, cyl, box, poly, circle, union, sideY } from './kit.js';
import { gearOutline } from './gears.js';
import { facet, engrave } from './inlay.js';

export const carousel = {
  id: 'carousel',
  title: 'Car carousel', tab: 'Car carousel',
  tagline: 'Turn the steering wheel: the cars circle and bob up and down.',
  colors: [['Roof and base', '#c9281d'], ['Platform and trim', '#f3ead6']],
  params: [
    { key: 'riders', label: 'Cars', unit: '', min: 3, max: 8, step: 1, value: 6, group: 'Shape' },
    { key: 'waves', label: 'Ups and downs per turn', unit: '', min: 1, max: 4, step: 1, value: 3, group: 'Shape' },
    { key: 'lift', label: 'Bob height', unit: 'mm', min: 4, max: 11, step: 1, value: 8, group: 'Shape' },
    { key: 'drive', label: 'Turned by', options: [['crank', 'Hand crank'], ['motor', 'N20 motor']], value: 'crank', group: 'Shape' },
    { key: 'slide', label: 'Gap for moving parts', unit: 'mm', min: 0.1, max: 0.4, step: 0.05, value: 0.2, group: 'Printer fit' },
    { key: 'press', label: 'Gap for tight parts', unit: 'mm', min: 0, max: 0.2, step: 0.05, value: 0.05, group: 'Printer fit' },
  ],
};

const MOD = 1.2, Z1 = 72, Z2 = 18, C = MOD * (Z1 + Z2) / 2 + 0.1;   // gears: ring 72 teeth, pinion 18 teeth
const RR = 33, FOOT = 2.4, RAIL = 3, GEAR_T = 5, FLOOR = 0.8;        // rider circle, foot radius, pole thickness, gear, raised floor
const POST = 4, DRUM = 12.5, CAR_H = 10.6;                           // centre post radius, middle drum apothem, car height
const SIDES = 12, AP = 45, RC = AP / Math.cos(Math.PI / SIDES), TENT = 17;   // roof: twelve sides, apothem, corner radius, tent height
const CROWN = 11;

export function carouselDims(p) {
  const zP = Math.max(p.lift + 10, p.drive === 'motor' ? 26 : 0);   // underside of the turning platform
  const hmin = zP - p.lift - 3.5;
  const h = a => hmin + p.lift / 2 * (1 + Math.cos(p.waves * a));   // height of the wavy track
  const footZ = a => {                                              // a round foot rides slightly above a curved track
    let z = 0;
    for (let i = -12; i <= 12; i++) { const u = i / 12 * FOOT; z = Math.max(z, h(a + u / RR) + Math.sqrt(FOOT * FOOT - u * u)); }
    return z - FOOT;
  };
  const seat = zP + GEAR_T + FLOOR + 1.2, shoulder = seat - hmin;   // lowest car position; pole length below the car
  const zC = seat + p.lift + CAR_H + 4;                             // underside of the roof
  return { zP, hmin, h, footZ, shoulder, zC, rail: zC + 3 - hmin, drum: Math.max(12, p.lift + 5.5), R: RC + 1.9 };
}

const wedge = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const ngon = (n, r, turn = 0) => poly(Array.from({ length: n }, (_, i) => wedge(r, turn + i * 2 * Math.PI / n)));
const add2 = list => list.reduce((a, b) => a.add(b));
const rect = (x0, x1, y0, y1) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const ringOf = (n, shape, turn = 0) => Array.from({ length: n }, (_, i) => shape.rotate(turn + i * 360 / n));   // copies of a 2D shape around the centre
const around = (n, solid, turn = 0) => union(Array.from({ length: n }, (_, i) => solid.rotate(0, 0, turn + i * 360 / n)));
const star = (r, n = 5) => poly(Array.from({ length: n * 2 }, (_, i) => wedge(i & 1 ? r * 0.45 : r, Math.PI / 2 + i * Math.PI / n)));
const both = f => union([f(1), f(-1)]);
const slabY = (cs, a, b, s) => sideY(cs, s > 0 ? a : -b, s > 0 ? b : -a);
const disc = (x, z, r, a, b, s) => slabY(circle(r).translate(x, z), a, b, s);

// Mini cars, 21 mm long. z = 0 is the road, x runs from tail to nose --------------------------------
const CARS = {
  beetle: () => {
    const low = poly([[0.4, 0.9], [20.6, 0.9], [20.8, 3.4], [19.6, 5.2], [15.6, 6.2], [4, 6.2], [0.8, 4.6]]).offset(-0.5, 'Round', 2, 16).offset(0.5, 'Round', 2, 16);
    const top = poly([[2.6, 5.6], [4.2, 8.4], [7.4, 10.2], [10.8, 10.6], [13.4, 9.6], [15.6, 6], [15.6, 5]]).offset(-0.8, 'Round', 2, 24).offset(0.8, 'Round', 2, 24);
    return { solids: [sideY(low, -3.7, 3.7), sideY(top, -3.1, 3.1), both(s => union([4.4, 16.6].map(x => disc(x, 2.6, 3.7, 3, 4.7, s).trimByPlane([0, 0, 1], 0.9))))],
      side: [poly([[5, 6.9], [9.4, 6.9], [9.4, 9.4], [7.6, 9.2], [5.8, 8.2]]), poly([[10.2, 6.9], [14.2, 6.9], [12.8, 9], [10.2, 9.5]])], glassY: 3.1,
      lines: [rect(9.6, 9.95, 1.5, 6.6), rect(14.3, 14.65, 2.4, 6)], bodyY: 3.7, wheel: 2.6, x: [4.4, 16.6], lampZ: 4.2, number: [12, 3.6] };
  },
  pickup: () => {
    const low = poly([[0.3, 0.9], [20.7, 0.9], [20.9, 5.4], [20.2, 6.2], [0.3, 6.6]]), cab = poly([[8.2, 5.6], [8.4, 10.2], [8.8, 10.6], [13.2, 10.6], [15.8, 6.2], [15.8, 5]]);
    return { solids: [sideY(low, -4, 4).subtract(box(1.3, 7.4, -3.1, 3.1, 4, 12)), sideY(cab, -3.5, 3.5), box(20.4, 21.2, -4.3, 4.3, 1.1, 2.4), box(-0.2, 0.6, -4.3, 4.3, 1.1, 2.4),
      both(s => slabY(poly([[7.6, 6], [8.3, 6], [8.3, 10], [7.6, 10]]), 2.2, 3.1, s))],
      side: [poly([[9.4, 6.9], [14, 6.9], [12.6, 9.7], [9.4, 9.7]])], glassY: 3.5, lines: [rect(8.4, 8.75, 1.6, 6.4), rect(14.6, 14.95, 1.6, 6.2), rect(1.4, 7.4, 5.2, 5.5)], bodyY: 4, wheel: 2.7, x: [4.4, 16.8], lampZ: 4.2, number: [11.6, 3.7] };
  },
  racer: () => {
    const nose = Manifold.hull([[0.6, 3, 0.9], [0.2, 3.2, 5], [9, 3.9, 0.9], [9, 3.9, 6.4], [15, 3.4, 5.6], [20.9, 2, 0.9], [20.9, 2, 2.8]].flatMap(([x, y, z]) => [[x, y, z], [x, -y, z]]));
    const cab = Manifold.hull([[4.6, 2.4, 5], [7.4, 1.9, 9.4], [11, 1.9, 9.4], [16.4, 2.4, 4.6]].flatMap(([x, y, z]) => [[x, y, z], [x, -y, z]]));
    return { solids: [nose, cab, sideY(poly([[0.2, 4], [1.6, 4], [1.4, 8.4], [-0.4, 9.6], [-0.4, 8.6], [0.4, 7.8]]), -3.8, 3.8).subtract(sideY(rect(-1, 1.2, 5.4, 7.6), -2.6, 2.6)),
      ...[3, 4.4].map(x => box(x, x + 0.8, -2.3, 2.3, 4.6, 6.9)), box(7, 9, -0.7, 0.7, 9.2, 10.6)],
      side: [], glassY: 1.9, lines: [], bodyY: 3.9, wheel: 3.1, x: [4.2, 16.6], lampZ: 2.2, lampY: 1.3, number: [10.4, 3.6], wide: 1 };
  },
};

function miniCar(name, p) {
  const c = CARS[name](), w = c.wide ? 5.4 : 5.2;
  let m = union([...c.solids, box(1.2, 19.8, -3.3, 3.3, 0, 1.6)]);
  for (const s of [1, -1]) for (const x of c.x) {
    m = m.add(disc(x, c.wheel, c.wheel, 1.6, w, s)).subtract(disc(x, c.wheel, c.wheel - 0.75, w - 0.5, w + 1, s)).add(disc(x, c.wheel, 0.8, w - 0.6, w, s))
      .add(slabY(add2([0, 60, 120].map(a => rect(-c.wheel + 0.5, c.wheel - 0.5, -0.28, 0.28).rotate(a))).translate(x, c.wheel), w - 0.6, w - 0.15, s));
  }
  for (const s of [1, -1]) {
    for (const g of c.side) m = m.subtract(slabY(g, c.glassY - 0.5, c.glassY + 3, s));
    if (c.lines.length) m = m.subtract(slabY(add2(c.lines), c.bodyY - 0.4, c.bodyY + 0.01, s));
    if (!c.wide) m = m.add(slabY(circle(1.5).translate(...c.number), c.bodyY - 0.2, c.bodyY + 0.35, s));
    m = m.add(cyl(1, 0.9, 0.7).rotate(0, 90, 0).translate(20.2, s * (c.lampY ?? 2.6), c.lampZ));
  }
  if (!c.wide) m = engrave(m, both(s => box(11, 18, s > 0 ? 0.35 : -2.4, s > 0 ? 2.4 : -0.35, 6.5, 9.9)), [Math.SQRT1_2, 0, Math.SQRT1_2], 0.5);   // split windscreen
  else m = engrave(m, both(s => box(9, 18, s > 0 ? 0.3 : -1.6, s > 0 ? 1.6 : -0.3, 6, 9)), [Math.SQRT1_2, 0, Math.SQRT1_2], 0.45);
  m = m.trimByPlane([0, 0, 1], 0).translate(-10.5, 0, 0);
  const q = RAIL / 2 + p.press;
  return m.subtract(box(-q, q, -q, q, -1, 30));
}

export function buildCarousel(p) {
  const d = carouselDims(p), { zP, zC, drum } = d, motor = p.drive === 'motor', g = p.slide;

  // Base: lobed plinth, arcade around the wavy track, centre post, crank post or motor box ---------------
  const apron = circle(40).add(circle(motor ? 13 : 10.5).translate(C, 0)).hull();
  const plinth = add2([circle(44.6), ...ringOf(36, circle(2.6).translate(43.8, 0), 5)]).add(apron);
  const holes = add2(ringOf(6, poly([wedge(12, -0.32), wedge(25, -0.4), wedge(25, 0.4), wedge(12, 0.32)]).offset(-1.5, 'Round', 2, 16).offset(1.5, 'Round', 2, 16)));
  const N = 288, wall = poly(Array.from({ length: N }, (_, i) => wedge(35.4 + 0.45 * Math.cos(i * Math.PI / 3), i * 2 * Math.PI / N))).subtract(circle(30.4));
  const track = wall.extrude(1).warp(v => { v[2] = v[2] > 0.5 ? d.h(Math.atan2(v[1], v[0])) : 1; });
  const rim = zP - 3, arch = poly([[-4.4, 3.4], [4.4, 3.4], [4.4, rim - 6.2], [2.6, rim - 3.2], [0, rim - 1.9], [-2.6, rim - 3.2], [-4.4, rim - 6.2]]);
  const arcade = circle(42).subtract(circle(40.4)).extrude(rim - 1).translate(0, 0, 1)
    .add(union([cyl(0.8, 42, 42.7).translate(0, 0, rim - 1.8), cyl(1, 42.7).translate(0, 0, rim - 1.01)]).subtract(cyl(rim + 5, 40.4)))
    .add(around(20, cyl(rim - 2, 1.1).translate(42, 0, 1), 9))
    .subtract(around(20, sideY(arch, 38, 46).rotate(0, 0, -90)));
  const solids = [plinth.subtract(holes).extrude(2.6), circle(43.2).subtract(circle(39)).extrude(3.4), track, arcade, cyl(zP, 7.5), cyl(zC + 6, POST)];
  let base = union(solids);
  if (motor) {
    const mt = zP - 0.5;                                                      // N20: 12 x 10 mm, 24 mm long, shaft up
    base = base.add(box(C - 8, C + 8, -7, 7, 0, mt - 2)).subtract(box(C - 6.2, C + 6.2, -5.2, 5.2, mt - 24.2, mt + 1)).subtract(box(C, C + 20, -2.5, 2.5, mt - 24.2, mt - 17));
  } else base = base.add(cyl(zP, 6.5).translate(C, 0, 0)).add(add2(ringOf(8, circle(1.1).translate(6.5, 0))).translate(C, 0).extrude(zP)).add(cyl(GEAR_T + 7, 3.4).translate(C, 0, zP));

  // Platform: gear with a checkered floor, and a hexagonal middle drum for the mirrors ------------------------
  const poles = (w, t) => add2(ringOf(p.riders, rect(RR - t / 2, RR + t / 2, -w / 2, w / 2)));
  const hexes = Math.PI / 6, hex = a => ngon(6, a / Math.cos(hexes), hexes);     // flat sides at 0, 60, 120 ... degrees
  const top = zC - 0.2 - zP, floor = GEAR_T + FLOOR;
  const rings = [17.5, 23, 28.5, 34, 39.4], tiles = [];
  for (let r = 0; r < 4; r++) for (let k = r & 1; k < 24; k += 2) { const a = k * Math.PI / 12, b = a + Math.PI / 12, m = (a + b) / 2; tiles.push(poly([wedge(rings[r] + 0.2, a), wedge(rings[r], m), wedge(rings[r] + 0.2, b), wedge(rings[r + 1] - 0.2, b), wedge(rings[r + 1], m), wedge(rings[r + 1] - 0.2, a)])); }
  const slab = (a, b, z0, z1) => Manifold.hull([hex(a).extrude(0.01).translate(0, 0, z0), hex(b).extrude(0.01).translate(0, 0, z1 - 0.01)]);
  let platform = union([gearOutline(MOD, Z1).extrude(GEAR_T), cyl(FLOOR, 40.4).subtract(add2(tiles).extrude(2).translate(0, 0, 0.3)).translate(0, 0, GEAR_T - 0.01),
    hex(DRUM).extrude(top), slab(DRUM + 2, DRUM + 2, floor - 0.1, floor + 1), slab(DRUM + 2, DRUM, floor + 1, floor + 2.4), slab(DRUM, DRUM + 2, top - 3.4, top - 1.4), slab(DRUM + 2, DRUM + 2, top - 1.4, top),
    around(6, cyl(top, 1.5).translate(DRUM / Math.cos(hexes), 0, 0), 30), hex(7).extrude(top + 8)]);
  const mh = top - floor - 7, mirror = poly([[-4.9, 0], [4.9, 0], [4.9, mh - 4], [3, mh - 1.2], [0, mh], [-3, mh - 1.2], [-4.9, mh - 4]]);
  const lattice = []; for (let i = -1; i <= 1; i++) for (let j = 0; j < 12; j++) lattice.push(ngon(4, 1.35).translate(i * 3 + (j & 1 ? 1.5 : 0), 1.8 + j * 1.7));
  const mirrorCut = add2(lattice).intersect(mirror.offset(-0.9, 'Miter', 2).intersect(rect(-6, 6, 0, mh - 6.4))).add(star(2.1).translate(0, mh - 3.9));
  const mirrors = Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return facet([DRUM * Math.cos(a), DRUM * Math.sin(a), floor + 3], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [Math.cos(a), Math.sin(a), 0]); });
  platform = platform.subtract(union(mirrors.map(m => m.pocket(mirror)))).subtract(poles(2 * FOOT + 2 * g, RAIL + 2 * g).extrude(20).translate(0, 0, -1)).subtract(cyl(top + 20, POST + g + 0.05).translate(0, 0, -1));

  // Roof: striped tent on a drum with checkered boards -----------------------------------------------------------
  const side = 2 * AP * Math.tan(Math.PI / SIDES), faceAt = k => (k + 0.5) * 2 * Math.PI / SIDES;
  const normal = a => [Math.cos(a), Math.sin(a), 0], along = a => [-Math.sin(a), Math.cos(a), 0];
  const ap0 = (RC - 0.6) * Math.cos(Math.PI / SIDES), ap1 = 5.2 * Math.cos(Math.PI / SIDES), run = ap0 - ap1, len = Math.hypot(run, TENT);
  const boards = Array.from({ length: SIDES }, (_, k) => { const a = faceAt(k); return facet([AP * Math.cos(a), AP * Math.sin(a), drum - 5], along(a), [0, 0, 1], normal(a)); });
  const gores = Array.from({ length: SIDES / 2 }, (_, k) => { const a = faceAt(2 * k), [x, y] = normal(a); return facet([ap0 * x, ap0 * y, drum], along(a), [-run * x, -run * y, TENT], [TENT * x, TENT * y, run]); });
  const board = rect(-9.4, 9.4, -2.9, 2.9), checks = [];
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) checks.push(rect(-0.68, 0.68, -0.68, 0.68).translate((i - 4.5) * 1.72, (j - 1) * 1.72));
  const wide = v => (ap0 - v * run / len) * Math.tan(Math.PI / SIDES) - 1.3;                                          // half width of a tent stripe
  const gore = poly([[-wide(1.3), 1.3], [wide(1.3), 1.3], [wide(len - 5), len - 5], [-wide(len - 5), len - 5]]);
  const goreCut = add2([star(3.1).translate(0, 8.6), ngon(4, 1.9).translate(0, 16.4), ngon(4, 1.4).translate(0, 21.4), ngon(4, 1.05).translate(0, 25.4), ...[-7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2].map(x => ngon(8, 0.7).translate(x, 3.1))]);
  const lobes = add2([-2, -1, 0, 1].map(i => poly([[-1.5, -1], [1.5, -1], [1.5, 0], [0, 2.2], [-1.5, 0]]).translate((i + 0.5) * side / 5, 0)));
  const band = (z, out) => union([Manifold.cylinder(out, RC, RC + out, SIDES).translate(0, 0, z), Manifold.cylinder(0.7, RC + out, RC + out, SIDES).translate(0, 0, z + out - 0.01)]);
  const ridge = Manifold.hull([box(RC - 1.6, RC - 0.2, -0.6, 0.6, drum - 0.5, drum + 0.5), box(4.6, 5.6, -0.45, 0.45, drum + TENT - 0.2, drum + TENT + 0.4)]);
  const zTop = drum + TENT;
  const roof = union([ngon(SIDES, RC).extrude(drum), band(2.6, 0.6), band(drum - 1.5, 0.8), Manifold.cylinder(TENT, RC - 0.6, 5.2, SIDES).translate(0, 0, drum - 0.01), around(SIDES, ridge),
    around(SIDES, cyl(drum + 0.6, 1.8).add(cyl(1.4, 1.8, 0.7).translate(0, 0, drum + 0.59)).translate(RC, 0, 0)),
    cyl(1.6, 6).translate(0, 0, zTop - 0.4), around(10, cyl(1.5, 0.95, 0.5).translate(4.8, 0, zTop + 1.1)), cyl(4, 3.6, 2.4).translate(0, 0, zTop + 1), Manifold.sphere(3.4, 40).translate(0, 0, zTop + 6.6)])
    .subtract(around(SIDES, sideY(lobes, AP - 2.4, AP + 4).rotate(0, 0, -90), 180 / SIDES))
    .subtract(union([...boards.map(m => m.pocket(board)), ...gores.map(m => m.pocket(gore))]))
    .subtract(poles(RAIL + 2 * g, RAIL + 2 * g).extrude(p.lift + 4.4).translate(0, 0, -0.001)).subtract(hex(7 + g).extrude(9).translate(0, 0, -0.001))
    .subtract(box(-1.15, 1.15, -0.95, 0.95, zTop + 4.4, zTop + CROWN + 4));
  const flag = add2([rect(-1, 1, 0, 19), poly([[0.5, 11], [13, 12.4], [10.4, 15], [13, 17.6], [0.5, 19]])]).subtract(add2([[3.2, 13], [6.2, 13.4], [4.7, 15], [7.7, 15], [3.2, 17], [6.2, 16.6]].map(([x, y]) => rect(-0.72, 0.72, -0.72, 0.72).translate(x, y)))).extrude(1.7);

  // Small gear with a steering wheel on top, or a plain one for the motor --------------------------------------------
  const gt = motor ? GEAR_T : GEAR_T + 1;                          // a taller gear keeps the steering wheel 1 mm above the big gear
  let pinion = gearOutline(MOD, Z2).extrude(gt);
  if (motor) pinion = pinion.add(cyl(3, 5).translate(0, 0, GEAR_T - 0.01)).subtract(cyl(20, 1.5 + p.press).translate(0, 0, -1).intersect(box(-3, 3, -3, 1 + p.press, -2, 20)));
  else pinion = union([pinion, circle(12.2).subtract(circle(9.6)).add(circle(5.6)).add(add2(ringOf(3, rect(0, 11, -1.6, 1.6), 60))).extrude(3.2).translate(0, 0, gt - 0.01),
    around(24, cyl(3.2, 0.5).translate(12.2, 0, gt)), cyl(9, 2.6, 2.1).translate(-10.6, 0, gt + 3), Manifold.sphere(2.9, 32).translate(-10.6, 0, gt + 12.4)]).subtract(cyl(30, 3.4 + g).translate(0, 0, -1));

  // Rider pole, drawn flat: X across, Y up. Notches give the turned look and still slide through the roof --------------------
  const up = d.shoulder, notches = [];
  for (let y = up + CAR_H + 1; y < d.rail - 2; y += 2.6) for (const s of [1, -1]) notches.push(poly([[s * 1.6, y - 0.9], [s * 1.6, y + 0.9], [s * 1.02, y]]));
  let pole = circle(FOOT).translate(0, FOOT).add(poly([[-FOOT, FOOT], [FOOT, FOOT], [FOOT, up], [1.5, up], [1.5, d.rail - 0.8], [0.8, d.rail], [-0.8, d.rail], [-1.5, d.rail - 0.8], [-1.5, up], [-FOOT, up]]));
  if (notches.length) pole = pole.subtract(add2(notches));
  const rail = pole.extrude(RAIL);

  // Six different riders: three cars, each in both colours -------------------------------------------------------------------
  const names = Object.keys(CARS), who = Array.from({ length: p.riders }, (_, i) => [names[i % 3], i & 1 ? 'b' : 'a']);
  const kinds = [...new Set(who.map(w => w.join('-')))], shapes = Object.fromEntries(names.map(n => [n, miniCar(n, p)]));

  const same = m => m, parts = [
    { id: 'roof', name: 'Roof', qty: 1, color: 'a', solid: roof, print: same },
    { id: 'base', name: motor ? 'Base with motor box' : 'Base', qty: 1, color: 'a', solid: base, print: same },
    { id: 'pinion', name: motor ? 'Motor gear' : 'Steering wheel gear', qty: 1, color: 'a', solid: pinion, print: same },
    { id: 'mirror', name: 'Mirror panel', qty: 6, color: 'a', solid: mirrors[0].plate(mirror.subtract(mirrorCut)), print: same, note: 'Glue into its pocket' },
    { id: 'platform', name: 'Platform with gear', qty: 1, color: 'b', solid: platform, print: same },
    { id: 'stripe', name: 'Tent stripe', qty: SIDES / 2, color: 'b', solid: gores[0].plate(gore.subtract(goreCut)), print: same, note: 'Glue into its pocket' },
    { id: 'board', name: 'Checkered board', qty: SIDES, color: 'b', solid: boards[0].plate(board.subtract(add2(checks))), print: same, note: 'Glue into its pocket' },
    { id: 'pole', name: 'Rider pole', qty: p.riders, color: 'b', solid: rail, print: same, note: 'Prints lying flat for strength' },
    { id: 'flag', name: 'Flag', qty: 1, color: 'b', solid: flag, print: same },
    ...kinds.map(k => { const [n, c] = k.split('-'); return { id: k.replace('-a', '-red').replace('-b', '-light'), key: k, name: `Mini ${n}`, qty: who.filter(w => w.join('-') === k).length, color: c, solid: shapes[n], print: same, note: 'Use a brim' }; }),
  ];

  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
  const rx = a => new Matrix4().makeRotationX(a), rz = a => new Matrix4().makeRotationZ(a);
  const mul = (...m) => m.reduce((a, b) => a.multiply(b), new Matrix4());
  const deck = s => mul(T(0, 0, zP), rz(s.a)), lid = s => mul(T(0, 0, zC), rz(s.a));
  const inst = [
    { part: 'base', at: () => T(0, 0, 0), away: [0, 0, 0] },
    { part: 'platform', at: deck, away: [0, 0, 24] },
    { part: 'roof', at: lid, away: [0, 0, 92] },
    { part: 'pinion', at: s => mul(T(C, 0, zP), rz(-s.a * Z1 / Z2 + Math.PI / Z2)), away: [22, 0, 20] },
    { part: 'flag', at: s => mul(lid(s), T(0, 0.85, zTop + 4.6), rx(Math.PI / 2)), away: [0, 0, 112] },
    ...mirrors.map((m, i) => ({ part: 'mirror', at: s => mul(deck(s), m.place), away: [14 * Math.cos(i * Math.PI / 3), 14 * Math.sin(i * Math.PI / 3), 24] })),
    ...boards.map((m, k) => ({ part: 'board', at: s => mul(lid(s), m.place), away: [14 * Math.cos(faceAt(k)), 14 * Math.sin(faceAt(k)), 92] })),
    ...gores.map((m, k) => ({ part: 'stripe', at: s => mul(lid(s), m.place), away: [9 * Math.cos(faceAt(2 * k)), 9 * Math.sin(faceAt(2 * k)), 104] })),
  ];
  for (let i = 0; i < p.riders; i++) {
    const a = i * 2 * Math.PI / p.riders, id = parts.find(q => q.key === who[i].join('-')).id;
    const seat = s => mul(rz(s.a + a), T(RR, 0, d.footZ(s.a + a)), rz(Math.PI / 2));   // X now points along the direction of travel
    inst.push({ part: 'pole', at: s => mul(seat(s), T(0, RAIL / 2, 0), rx(Math.PI / 2)), away: [0, 0, 44] });
    inst.push({ part: id, at: s => mul(seat(s), T(0, 0, d.shoulder)), away: [0, 0, 68] });
  }

  const shopping = motor
    ? [{ name: '1 N20 gear motor, 6 V, 50 RPM', detail: `Gives about ${(50 * Z2 / Z1).toFixed(0)} turns a minute`, tr: 'N20 6V 50 RPM redüktörlü motor', grams: 10 },
       { name: 'Battery holder, 4 × AA, with switch', detail: 'Sits beside the base; not included in the weight', tr: "4'lü AA pil yuvası anahtarlı", grams: 0 }]
    : [{ name: 'Only super glue', detail: 'Every part is printed', tr: 'japon yapıştırıcısı', grams: 0 }];
  const bought = motor ? [{ kind: 'n20', at: () => T(C, 0, zP - 0.5), away: [0, 0, 10] }] : [];
  const f = n => n.toFixed(0), steep = p.lift / 2 * p.waves / RR;
  const steps = [
    'Glue the six tent stripes and twelve checkered boards into the roof, and the six mirror panels onto the middle drum. Try each one dry first. Keep glue off everything that slides.',
    'Clean the slots and slide a pole through each one. It must drop under its own weight; sand it lightly if it does not.',
    'Lower the platform onto the centre post until it rests on the shoulder.',
    motor ? 'Push the motor into its box with the shaft up and the wires out of the side slot. Press the gear onto the shaft.' : 'Drop the steering wheel gear onto its post so the teeth mesh.',
    'Drop the poles through the platform slots, round end down, onto the wavy track.',
    'Press a car onto each pole until it sits on the step. All cars face the same way.',
    'Guide the pole tips into the roof slots and press the roof onto the hexagon. Push the flag into the top.',
    motor ? 'Connect the battery. If the cars drive backwards, swap the two motor wires.' : 'Turn the steering wheel. A little candle wax on the wavy track makes it smoother.',
  ];
  return { parts, inst, bought, shopping, steps, dims: d,
    motion: { duration: 24, start: 1.5, at: t => ({ a: t / 24 * 3 * 2 * Math.PI }), label: () => motor ? 'Motor running' : 'Cranking' },
    facts: () => [
      ['Size', `${f(46.4 + C + (motor ? 13 : 12.7))} × ${f(2 * d.R)} × ${f(zC + zTop + 23.6)} mm`],
      ['Gear ratio', `${(Z1 / Z2).toFixed(0)} ${motor ? 'motor' : 'wheel'} turns for one lap`],
      ['Track slope', `${f(Math.atan(steep) * 180 / Math.PI)}° at its steepest${steep > 0.47 ? ', steep: may stick' : ''}`],
      ['Car motion', `${p.lift} mm up and down, ${p.waves} times a lap`],
    ] };
}
