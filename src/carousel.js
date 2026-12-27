import { Matrix4 } from 'three';
import { Manifold, cyl, box, poly, circle, union, sideY } from './kit.js';
import { wedge, ngon, add2, rect, ringOf, around } from './shapes.js';
import { gearOutline } from './gears.js';
import { facet, engrave } from './inlay.js';
import { canopy, hooks, lead, lying, footPoints, footHeight, FOOT } from './canopy.js';

export const carousel = {
  id: 'carousel',
  title: 'Car carousel', tab: 'Car carousel',
  tagline: 'Turn the steering wheel: the cars circle and bob up and down.',
  colors: [['Roof and base', '#c9281d'], ['Platform and poles', '#f3ead6'], ['Roof ring and wheel', '#e0a52e']],
  palettes: [['Circus', ['#c9281d', '#f3ead6', '#e0a52e']], ['Retro', ['#1f4e5f', '#f3ead6', '#e2703a']], ['Racing', ['#24304f', '#f3ead6', '#d63a2a']]],
  params: [
    { key: 'riders', label: 'Cars', unit: '', min: 3, max: 8, step: 1, value: 6, group: 'Shape' },
    { key: 'waves', label: 'Ups and downs per turn', unit: '', min: 1, max: 4, step: 1, value: 3, group: 'Shape' },
    { key: 'lift', label: 'Bob height', unit: 'mm', min: 4, max: 11, step: 1, value: 8, group: 'Shape' },
    { key: 'drive', label: 'Turned by', options: [['crank', 'Hand crank'], ['motor', 'N20 motor']], value: 'crank', group: 'Shape' },
    { key: 'slide', label: 'Gap for moving parts', unit: 'mm', min: 0.1, max: 0.5, step: 0.05, value: 0.3, group: 'Printer fit' },
    { key: 'press', label: 'Gap for tight parts', unit: 'mm', min: 0, max: 0.2, step: 0.05, value: 0.05, group: 'Printer fit' },
  ],
};

const MOD = 1.2, Z1 = 72, Z2 = 18, C = MOD * (Z1 + Z2) / 2 + 0.1;   // gears: ring 72 teeth, pinion 18 teeth
const RR = 33, RAIL = 3, GEAR_T = 5, FLOOR = 0.8;                    // rider circle, pole thickness, gear, raised floor
const POST = 4, DRUM = 12.5, SHELL = 1.8, CAR_H = 10.6;                           // centre post radius, middle drum apothem, car height
const SIDES = 12, STEP = 2 * Math.PI / SIDES, SEC = 1 / Math.cos(STEP / 2);
const AP = 45, RC = AP * SEC, TENT = 16.5, TOP = 13.5, LEDGE = 3, RING = 1.5;   // roof: apothem, corner radius, tent height, apothem of the terrace on top, ledge under the roof ring, wall of that ring

export function carouselDims(p) {
  const zP = Math.max(p.lift + 10, p.drive === 'motor' ? 26 : 0);   // underside of the turning platform
  const hmin = zP - p.lift - 3.5;
  const h = a => hmin + p.lift / 2 * (1 + Math.cos(p.waves * a));   // height of the wavy track
  const footZ = a => footHeight(h, a, RR);
  const seat = zP + GEAR_T + FLOOR + 1.2, shoulder = seat - hmin;   // lowest car position; pole length below the car
  const zC = seat + p.lift + CAR_H + 4;                             // underside of the roof
  return { zP, hmin, h, footZ, shoulder, zC, rail: zC + 3 - hmin, drum: Math.max(12, p.lift + 5.5) };
}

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
  const poles = (w, t) => add2(ringOf(p.riders, rect(RR - t / 2, RR + t / 2, -w / 2, w / 2))), slots = poles(2 * FOOT.half + 2 * g, RAIL + 2 * g);
  const hexes = Math.PI / 6, hex = a => ngon(6, a / Math.cos(hexes), hexes);     // flat sides at 0, 60, 120 ... degrees
  const top = zC - 0.2 - zP, floor = GEAR_T + FLOOR;
  const rings = [17.5, 23, 28.5, 34, 39.4], tiles = [];
  for (let r = 0; r < 4; r++) for (let k = r & 1; k < 24; k += 2) { const a = k * Math.PI / 12, b = a + Math.PI / 12, m = (a + b) / 2; tiles.push(poly([wedge(rings[r] + 0.2, a), wedge(rings[r], m), wedge(rings[r] + 0.2, b), wedge(rings[r + 1] - 0.2, b), wedge(rings[r + 1], m), wedge(rings[r + 1] - 0.2, a)])); }
  const slab = (a, b, z0, z1) => Manifold.hull([hex(a).extrude(0.01).translate(0, 0, z0), hex(b).extrude(0.01).translate(0, 0, z1 - 0.01)]);
  let platform = union([gearOutline(MOD, Z1).extrude(GEAR_T), cyl(FLOOR, 40.4).subtract(add2(tiles).extrude(2).translate(0, 0, 0.3)).translate(0, 0, GEAR_T - 0.01),
    hex(DRUM - SHELL).extrude(top), hex(7).extrude(top + 8)]);
  const mh = top - floor - 7, mirror = poly([[-4.9, 0], [4.9, 0], [4.9, mh - 4], [3, mh - 1.2], [0, mh], [-3, mh - 1.2], [-4.9, mh - 4]]);
  const lattice = []; for (let i = -1; i <= 1; i++) for (let j = 0; j < 12; j++) lattice.push(ngon(4, 1.35).translate(i * 3 + (j & 1 ? 1.5 : 0), 1.8 + j * 1.7));
  const mirrorCut = add2(lattice).intersect(mirror.offset(-0.9, 'Miter', 2).intersect(rect(-6, 6, 0, mh - 6.4))).add(star(2.1).translate(0, mh - 3.9));
  const panel = i => { const a = i * Math.PI / 3; return facet([DRUM * Math.cos(a), DRUM * Math.sin(a), 3], [-Math.sin(a), Math.cos(a), 0], [0, 0, 1], [Math.cos(a), Math.sin(a), 0]).place.elements; }, sh = top - floor - 0.3, edge = mirror.subtract(mirror.offset(-0.55, 'Miter', 2));
  // Sleeve over the light column: the column shows through its patterns
  const sleeve = union([hex(DRUM).extrude(sh), slab(DRUM + 2, DRUM + 2, 0, 1), slab(DRUM + 2, DRUM, 0.99, 2.4), slab(DRUM, DRUM + 2, sh - 3.4, sh - 1.4), slab(DRUM + 2, DRUM + 2, sh - 1.41, sh), around(6, cyl(sh, 1.5).translate(DRUM / Math.cos(hexes), 0, 0), 30)])
    .subtract(hex(DRUM - SHELL + 0.25).extrude(sh + 2).translate(0, 0, -1)).subtract(lead(hex(DRUM - SHELL + 0.25)))
    .subtract(union(Array.from({ length: 6 }, (_, i) => mirrorCut.extrude(9).translate(0, 0, -5).add(edge.extrude(5).translate(0, 0, 0.4)).transform(panel(i)))));
  platform = platform.subtract(slots.extrude(20).translate(0, 0, -1)).subtract(lead(slots)).subtract(cyl(top + 20, POST + g + 0.05).translate(0, 0, -1)).subtract(lead(circle(POST + g + 0.05)));

  // Roof: striped tent on a drum with checkered boards -----------------------------------------------------------
  const ro = AP + 0.25 + RING, side = 2 * (ro + 0.8) * Math.tan(STEP / 2), faceAt = k => (k + 0.5) * STEP;
  const sided = (a0, a1, h, z) => Manifold.cylinder(h, a0 * SEC, a1 * SEC, SIDES).translate(0, 0, z);                                  // twelve-sided, measured across the flats
  const normal = a => [Math.cos(a), Math.sin(a), 0], along = a => [-Math.sin(a), Math.cos(a), 0];
  const stripes = add2([star(3.3).translate(0, 13.4), ngon(4, 1.9).translate(0, 20.2), ngon(4, 1.4).translate(0, 25), ngon(4, 1.05).translate(0, 29), ...[-7.2, -4.8, -2.4, 0, 2.4, 4.8, 7.2].map(x => ngon(8, 0.7).translate(x, 7))]);
  const tent = canopy({ ap0: AP - 0.6, ap1: TOP, tent: TENT, drum, turn: STEP / 2, hole: 8.3, pattern: stripes }), zt = tent.zt;
  const lobes = add2([-2, -1, 0, 1].map(i => poly([[-1.5, -1], [1.5, -1], [1.5, 0], [0, 2.2], [-1.5, 0]]).translate((i + 0.5) * side / 5, 0)));
  const ridge = Manifold.hull([box(RC - 1.6, RC - 0.3, -0.65, 0.65, drum - 0.5, drum + 0.5), box(TOP * SEC - 1.1, TOP * SEC - 0.1, -0.5, 0.5, zt - 0.4, zt + 0.2)]);
  const cap = poly([[0, 0], [7, 0], [7, 5.4], [7.8, 6.2], [7.8, 7], [6.4, 7], [5.6, 8.6], [4.2, 10], [3.4, 10.6], [2.4, 12.2], [0, 12.2]]).revolve(72).add(Manifold.sphere(3.4, 40).translate(0, 0, 14.6));
  const flags = union([0, 1, 2].map(j => around(12, box(6.55, 8, -0.9, 0.9, 0, 1.55).translate(0, 0, 0.5 + j * 1.6), j * 15)));                       // checkered band round the cupola
  const bores = poles(RAIL + 2 * g, RAIL + 2 * g), socket = hex(7 + 0.2);
  const roof = union([sided(AP, AP, drum, 0), sided(ro + 0.8, ro + 0.8, LEDGE - 0.01, 0), sided(AP - 0.6, TOP, TENT, drum - 0.01), around(SIDES, ridge), cap.subtract(flags).translate(0, 0, zt - 0.01)])
    .subtract(around(SIDES, sideY(lobes, ro - 1.6, AP + 5).rotate(0, 0, -90), 180 / SIDES)).subtract(tent.pockets)
    .subtract(union([bores.extrude(p.lift + 4.4).translate(0, 0, -0.001), lead(bores), socket.extrude(9).translate(0, 0, -0.001), lead(socket)]))
    .subtract(box(-1.15, 1.15, -0.95, 0.95, zt + 12.4, zt + 25));

  // Roof ring: checkered boards in one piece. It drops over the roof and holds the ends of the star ------------------------------
  const bh = drum - LEDGE, hw = side / 2, crest = u => bh - 0.4 + 5.2 * Math.cos(u * Math.PI / 2) ** 2.4;
  const board = poly([[-hw, 0], [hw, 0], ...Array.from({ length: 41 }, (_, i) => { const u = 1 - i / 20; return [hw * u, crest(u)]; })]), checks = [star(2.1).translate(0, bh + 1.6)];
  for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) checks.push(rect(-0.95, 0.95, -0.95, 0.95).translate((i - 3.5) * 2.5, bh / 2 - 0.2 + (j - 1) * 2.5));
  const boardCut = board.subtract(add2(checks)), rc = (ro + 0.15) * SEC;
  const roofRing = union([...Array.from({ length: SIDES }, (_, k) => { const a = faceAt(k); return boardCut.extrude(RING).transform(facet([(ro - RING) * Math.cos(a), (ro - RING) * Math.sin(a), 0], along(a), [0, 0, 1], normal(a)).place.elements).translate(0.9 * Math.cos(a), 0.9 * Math.sin(a), 0); }),
    around(SIDES, union([cyl(bh + 0.6, 1.7), Manifold.sphere(2.1, 24).translate(0, 0, bh + 2)]).translate(rc, 0, 0))]).subtract(sided(AP + 0.25, AP + 0.25, 60, -20)).add(hooks(AP + 0.25, drum - LEDGE - 0.05, STEP / 2));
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
  let pole = poly([...footPoints, [FOOT.half, up], [1.5, up], [1.5, d.rail - 0.8], [0.8, d.rail], [-0.8, d.rail], [-1.5, d.rail - 0.8], [-1.5, up], [-FOOT.half, up]]);
  if (notches.length) pole = pole.subtract(add2(notches));
  const rail = lying(pole, RAIL);

  // Six different riders: three cars, each in both colours -------------------------------------------------------------------
  const names = Object.keys(CARS), who = Array.from({ length: p.riders }, (_, i) => [names[i % 3], i & 1 ? 'c' : 'a']);
  const kinds = [...new Set(who.map(w => w.join('-')))], shapes = Object.fromEntries(names.map(n => [n, miniCar(n, p)]));

  const same = m => m, parts = [
    { id: 'roof', name: 'Roof', qty: 1, color: 'a', solid: roof, print: same },
    { id: 'base', name: motor ? 'Base with motor box' : 'Base', qty: 1, color: 'a', solid: base, print: same },
    { id: 'pinion', name: motor ? 'Motor gear' : 'Steering wheel gear', qty: 1, color: 'c', solid: pinion, print: same },
    { id: 'sleeve', name: 'Column sleeve', qty: 1, color: 'c', solid: sleeve, print: same },
    { id: 'platform', name: 'Platform with gear', qty: 1, color: 'b', solid: platform, print: same },
    { id: 'star', name: 'Roof star', qty: 1, color: 'b', solid: tent.flat, placed: tent.onRoof, print: same, note: 'Prints flat, folds over the roof' },
    { id: 'roofring', name: 'Roof ring', qty: 1, color: 'c', solid: roofRing, print: same, note: 'Use a brim' },
    { id: 'pole', name: 'Rider pole', qty: p.riders, color: 'b', solid: rail, print: same, note: 'Prints lying flat for strength' },
    { id: 'flag', name: 'Flag', qty: 1, color: 'c', solid: flag, print: same },
    ...kinds.map(k => { const [n, c] = k.split('-'); return { id: k.replace('-a', '-red').replace('-c', '-yellow'), key: k, name: `Mini ${n}`, qty: who.filter(w => w.join('-') === k).length, color: c, solid: shapes[n], print: same, note: 'Use a brim' }; }),
  ];

  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
  const rx = a => new Matrix4().makeRotationX(a), rz = a => new Matrix4().makeRotationZ(a);
  const mul = (...m) => m.reduce((a, b) => a.multiply(b), new Matrix4());
  const deck = s => mul(T(0, 0, zP), rz(s.a)), lid = s => mul(T(0, 0, zC), rz(s.a));
  const inst = [
    { part: 'base', at: () => T(0, 0, 0), away: [0, 0, 0] },
    { part: 'platform', at: deck, away: [0, 0, 24] },
    { part: 'sleeve', at: s => mul(T(0, 0, zP + floor + 0.1), rz(s.a)), away: [0, 0, 56] },
    { part: 'roof', at: lid, away: [0, 0, 104] },
    { part: 'star', at: lid, away: [0, 0, 126] },
    { part: 'roofring', at: s => mul(T(0, 0, zC + LEDGE + 0.05), rz(s.a)), away: [0, 0, 146] },
    { part: 'pinion', at: s => mul(T(C, 0, zP), rz(-s.a * Z1 / Z2 + Math.PI / Z2)), away: [22, 0, 20] },
    { part: 'flag', at: s => mul(lid(s), T(0, 0.85, zt + 12.6), rx(Math.PI / 2)), away: [0, 0, 158] },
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
    : [{ name: 'Only a candle', detail: 'Rub a little wax on the wavy track. Every part is printed and nothing is glued', tr: 'mum', grams: 0 }];
  const bought = motor ? [{ kind: 'n20', at: () => T(C, 0, zP - 0.5), away: [0, 0, 10] }] : [];
  const f = n => n.toFixed(0), count = parts.reduce((n, q) => n + q.qty, 0), bb = base.boundingBox(), rb = roofRing.boundingBox(), hand = C + (motor ? 13 : 12.7), steep = p.lift / 2 * p.waves / RR;
  const steps = [
    'Slide a pole through each slot of the platform and take it out again. It must drop under its own weight; rub it with fine sandpaper if it does not.',
    'Lower the platform onto the centre post until it rests on the shoulder.',
    motor ? 'Push the motor into its box with the shaft up and the wires out of the side slot. Press the gear onto the shaft.' : 'Drop the steering wheel gear onto its post so the teeth mesh.',
    'Slide the sleeve over the middle column. Drop the poles through the platform slots, foot first, onto the wavy track.',
    'Press a car onto each pole until it sits on the step. All cars face the same way. A loose car may get a drop of glue.',
    'Fold the six arms of the star gently downwards, lay it over the roof so each arm lies in its hollow, and push the checkered ring over the roof to hold the arms down.',
    'Guide the pole tips into the roof slots and press the roof onto the hexagon. Push the flag into the top.',
    motor ? 'Connect the battery. If the cars drive backwards, swap the two motor wires.' : 'Turn the steering wheel. A little candle wax on the wavy track makes it smoother.',
  ];
  return { parts, inst, bought, shopping, steps, dims: d, sound: { kind: 'organ' },
    motion: { duration: 24, start: 1.5, at: t => ({ a: t / 24 * 3 * 2 * Math.PI }), label: () => motor ? 'Motor running' : 'Cranking' },
    facts: () => [
      ['Size', `${f(Math.max(bb.max[0], rb.max[0], hand) - Math.min(bb.min[0], rb.min[0]))} × ${f(rb.max[1] - rb.min[1])} × ${f(zC + zt + 31.6)} mm`],
      ['Pieces', `${count}, no glue`],
      ['Gear ratio', `${(Z1 / Z2).toFixed(0)} ${motor ? 'motor' : 'wheel'} turns for one lap`],
      ['Track slope', `${f(Math.atan(steep) * 180 / Math.PI)}° at its steepest${steep > 0.47 ? ', steep: may stick' : ''}`],
      ['Car motion', `${p.lift} mm up and down, ${p.waves} times a lap`],
    ] };
}
