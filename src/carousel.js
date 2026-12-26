import { Matrix4 } from 'three';
import { Manifold, cyl, box, poly, circle, union, sideY } from './kit.js';
import { gearOutline } from './gears.js';

export const carousel = {
  id: 'carousel',
  title: 'Car carousel',
  tagline: 'Turn the crank: the cars circle and bob up and down.',
  params: [
    { key: 'riders', label: 'Cars', unit: '', min: 3, max: 8, step: 1, value: 6, group: 'Shape' },
    { key: 'waves', label: 'Ups and downs per turn', unit: '', min: 1, max: 4, step: 1, value: 3, group: 'Shape' },
    { key: 'lift', label: 'Bob height', unit: 'mm', min: 4, max: 14, step: 1, value: 10, group: 'Shape' },
    { key: 'drive', label: 'Turned by', options: [['crank', 'Hand crank'], ['motor', 'N20 motor']], value: 'crank', group: 'Shape' },
    { key: 'slide', label: 'Gap for moving parts', unit: 'mm', min: 0.1, max: 0.4, step: 0.05, value: 0.2, group: 'Printer fit' },
    { key: 'press', label: 'Gap for tight parts', unit: 'mm', min: 0, max: 0.2, step: 0.05, value: 0.05, group: 'Printer fit' },
  ],
};

const MOD = 1.5, Z1 = 80, Z2 = 24, C = MOD * (Z1 + Z2) / 2;   // gears: ring 80 teeth, pinion 24 teeth
const RR = 48, FOOT = 3, GEAR_T = 6;                           // rider circle, foot radius, gear thickness
const RAIL = 4;                                                // rider rail is RAIL thick, 6 wide below the car, 4 above

export function carouselDims(p) {
  const zP = Math.max(p.lift + 12, p.drive === 'motor' ? 26 : 0);   // underside of the turning platform
  const hmin = zP - p.lift - 4;
  const h = a => hmin + p.lift / 2 * (1 + Math.cos(p.waves * a));   // height of the wavy track
  const footZ = a => {                                              // a round foot rides slightly above a curved track
    let z = 0;
    for (let i = -12; i <= 12; i++) { const u = i / 12 * FOOT; z = Math.max(z, h(a + u / RR) + Math.sqrt(FOOT * FOOT - u * u)); }
    return z - FOOT;
  };
  const shoulder = zP + GEAR_T + 2 - hmin;                          // rail length below the car
  const zC = zP + GEAR_T + 2 + p.lift + 13 + 8;                     // underside of the roof
  const rail = zC + 3 - hmin;
  return { zP, hmin, h, footZ, shoulder, zC, rail, drum: p.lift + 4, R: 62 };
}

const CARS = [
  { name: 'beetle', color: 'main', side: [[0, 1.2], [26, 1.2], [26, 5], [24.5, 6.6], [18.5, 8], [15.5, 12], [9, 12.6], [4, 9.5], [0.5, 6]], win: [[8, 8.2], [15.8, 8.2], [14.4, 11], [9.4, 11.4]] },
  { name: 'pickup', color: 'accent', side: [[0, 1.2], [26, 1.2], [26, 6.4], [20, 7.4], [17.6, 12.6], [9.5, 12.6], [9.3, 7.4], [0, 7.4]], win: [[11.2, 8.2], [17.9, 8.2], [16.6, 11.4], [11.2, 11.4]] },
  { name: 'racer', color: 'light', side: [[0, 1.2], [26, 1.2], [26, 3], [17.5, 6.6], [15, 10], [10.5, 10.4], [8, 7.6], [3, 7], [2, 10], [0, 10]], win: [[10.8, 7.6], [15, 7.2], [14.2, 9], [11.2, 9.2]] },
];

export function buildCarousel(p) {
  const d = carouselDims(p), { zP, zC } = d;
  const motor = p.drive === 'motor', g = p.slide;
  const ringOf = (n, shape) => Array.from({ length: n }, (_, i) => shape.rotate(i * 360 / n));   // copies of a 2D shape around the centre

  // Base: plate, centre post, wavy track, crank post or motor box ---------------
  const plate = circle(58).add(circle(motor ? 15 : 13).translate(C, 0)).hull()
    .subtract(union2(ringOf(6, circle(10).translate(26.5, 0))));
  const N = 240, ring = poly(arc(52, N)).subtract(poly(arc(44, N)));
  const track = ring.extrude(1).warp(v => { v[2] = v[2] > 0.5 ? d.h(Math.atan2(v[1], v[0])) : 1; });
  const postTop = zC + 7;
  const solids = [plate.extrude(3), track, cyl(zP, 9), cyl(zP + 4, 5).add(cyl(postTop - zP - 3, 5).translate(0, 0, zP + 3))];
  let base = union(solids);
  if (motor) {
    const mt = zP - 0.5;                                                      // N20: 12 x 10 mm, 24 mm long, shaft up
    base = base.add(box(C - 8, C + 8, -7, 7, 0, mt - 2)).subtract(box(C - 6.2, C + 6.2, -5.2, 5.2, mt - 24.2, mt + 1)).subtract(box(C, C + 20, -2.5, 2.5, mt - 24.2, mt - 17));
  } else base = base.add(cyl(zP, 7).translate(C, 0, 0)).add(cyl(GEAR_T + 9.5, 4).translate(C, 0, zP));

  // Platform: gear, guides, hollow column with a hex top ----------------------------
  const rails = (w, t) => ringOf(p.riders, poly([[RR - t / 2, -w / 2], [RR + t / 2, -w / 2], [RR + t / 2, w / 2], [RR - t / 2, w / 2]]));
  const disc = gearOutline(MOD, Z1).subtract(union2(rails(6 + 2 * g, RAIL + 2 * g))).subtract(union2(ringOf(6, circle(9).translate(25, 0).rotate(30))));
  const hex = r => poly(Array.from({ length: 6 }, (_, i) => [r * Math.cos(i * Math.PI / 3), r * Math.sin(i * Math.PI / 3)]));
  const platform = union([disc.extrude(GEAR_T), cyl(zC - zP - 0.2, 10), hex(8).extrude(zC - zP + 9)])
    .subtract(cyl(zC - zP + 20, 5 + g + 0.05).translate(0, 0, -1));

  // Roof: tent on a scalloped drum -------------------------------------------------------
  const scallops = [circle(d.R - 2)]; for (let i = 0; i < 24; i++) scallops.push(circle(4.6).translate((d.R - 3.6) * Math.cos(i * Math.PI / 12), (d.R - 3.6) * Math.sin(i * Math.PI / 12)));
  const tent = Manifold.cylinder(22, d.R - 3, 5, 12);
  const roof = union([union2(scallops).extrude(d.drum), tent.translate(0, 0, d.drum - 0.01), cyl(5, 5, 3).translate(0, 0, d.drum + 21.9), Manifold.sphere(4.5, 40).translate(0, 0, d.drum + 29)])
    .subtract(union2(rails(4 + 2 * g, RAIL + 2 * g)).extrude(p.lift + 4.8).translate(0, 0, -0.001))
    .subtract(hex(8 + 2 * g).extrude(10).translate(0, 0, -0.001));

  // Pinion ---------------------------------------------------------------------------------
  let pinion = gearOutline(MOD, Z2).extrude(GEAR_T);
  if (motor) pinion = pinion.add(cyl(3, 6).translate(0, 0, GEAR_T - 0.01))
    .subtract(cyl(20, 1.5 + p.press).translate(0, 0, -1).intersect(box(-3, 3, -3, 1 + p.press, -2, 20)));
  else pinion = union([pinion, cyl(4, 16).translate(0, 0, GEAR_T - 0.01), cyl(14, 4, 3.4).translate(12 * Math.cos(1), 12 * Math.sin(1), GEAR_T + 3), Manifold.sphere(4.2, 32).translate(12 * Math.cos(1), 12 * Math.sin(1), GEAR_T + 18)])
    .subtract(cyl(30, 4 + g).translate(0, 0, -1));

  // Rider rail, drawn flat: X across, Y up ------------------------------------------------------
  const rail = circle(FOOT).translate(0, FOOT).add(poly([[-3, FOOT], [3, FOOT], [3, d.shoulder], [2, d.shoulder], [2, d.rail - 0.8], [1.2, d.rail], [-1.2, d.rail], [-2, d.rail - 0.8], [-2, d.shoulder], [-3, d.shoulder]])).extrude(RAIL);

  // Mini cars ---------------------------------------------------------------------------------------
  const used = CARS.map((c, i) => ({ ...c, qty: Math.floor((p.riders + 2 - i) / 3) })).filter(c => c.qty);
  const cars = used.map(c => {
    let m = sideY(poly(c.side.map(([x, z]) => [x, z])).offset(-0.5, 'Round', 2, 16).offset(0.5, 'Round', 2, 16), -5.5, 5.5);
    m = m.add(box(1, 25, -4.5, 4.5, 0, 2));
    for (const x of [5.6, 20.4]) for (const s of [1, -1]) {
      const w = cyl(1.9, 3.7, 3.4).rotate(s > 0 ? -90 : 90, 0, 0).translate(x, s * 5, 3.2).subtract(cyl(1, 1.6).rotate(s > 0 ? -90 : 90, 0, 0).translate(x, s * 6.4, 3.2));
      m = m.add(w);
    }
    const win = poly(c.win);
    m = m.subtract(sideY(win, 4.9, 6)).subtract(sideY(win, -6, -4.9));
    m = m.trimByPlane([0, 0, 1], 0).translate(-13, 0, 0);
    return m.subtract(box(-2 - p.press, 2 + p.press, -RAIL / 2 - p.press, RAIL / 2 + p.press, -1, 30));
  });

  const parts = [
    { id: 'roof', name: 'Roof', qty: 1, color: 'main', solid: roof, print: m => m },
    { id: 'platform', name: 'Platform with gear', qty: 1, color: 'light', solid: platform, print: m => m },
    { id: 'base', name: motor ? 'Base with motor box' : 'Base', qty: 1, color: 'dark', solid: base, print: m => m },
    { id: 'pinion', name: motor ? 'Motor gear' : 'Crank gear', qty: 1, color: 'accent', solid: pinion, print: m => m },
    { id: 'rail', name: 'Rider rail', qty: p.riders, color: 'accent', solid: rail, print: m => m, note: 'Prints lying flat for strength' },
    ...used.map((c, i) => ({ id: c.name, name: `Mini ${c.name}`, qty: c.qty, color: c.color, solid: cars[i], print: m => m, note: 'Use a brim' })),
  ];

  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
  const rx = a => new Matrix4().makeRotationX(a), rz = a => new Matrix4().makeRotationZ(a);
  const mul = (...m) => m.reduce((a, b) => a.multiply(b), new Matrix4());
  const inst = [
    { part: 'base', at: () => T(0, 0, 0), away: [0, 0, 0] },
    { part: 'platform', at: s => mul(T(0, 0, zP), rz(s.a)), away: [0, 0, 30] },
    { part: 'roof', at: s => mul(T(0, 0, zC), rz(s.a)), away: [0, 0, 118] },
    { part: 'pinion', at: s => mul(T(C, 0, zP), rz(-s.a * Z1 / Z2 + Math.PI / Z2)), away: [30, 0, 24] },
  ];
  for (let i = 0; i < p.riders; i++) {
    const a = i * 2 * Math.PI / p.riders;
    const seat = s => mul(rz(s.a + a), T(RR, 0, d.footZ(s.a + a)), rz(Math.PI / 2));   // X now points along the direction of travel
    inst.push({ part: 'rail', at: s => mul(seat(s), T(0, RAIL / 2, 0), rx(Math.PI / 2)), away: [0, 0, 56] });
    inst.push({ part: used[i % used.length].name, at: s => mul(seat(s), T(0, 0, d.shoulder)), away: [0, 0, 86] });
  }

  const shopping = motor
    ? [{ name: '1 N20 gear motor, 6 V, 50 RPM', detail: `Gives about ${(50 * Z2 / Z1).toFixed(0)} turns a minute`, tr: 'N20 6V 50 RPM redüktörlü motor', grams: 10 },
       { name: 'Battery holder, 4 × AA, with switch', detail: 'Sits beside the base; not included in the weight', tr: "4'lü AA pil yuvası anahtarlı", grams: 0 }]
    : [{ name: 'Nothing to buy', detail: 'Every part is printed', tr: '', grams: 0 }];
  const bought = motor ? [{ kind: 'n20', at: () => T(C, 0, zP - 0.5), away: [0, 0, 12] }] : [];
  const f = n => n.toFixed(0);
  const steps = [
    'Clean the slots and slide a rail through each one. It must drop under its own weight; sand it lightly if it does not.',
    'Lower the platform onto the centre post until it rests on the shoulder.',
    motor ? 'Push the motor into its box with the shaft up and the wires out of the side slot. Press the gear onto the shaft.' : 'Drop the crank gear onto its post so the teeth mesh.',
    'Drop the rails through the platform slots, round end down, onto the wavy track.',
    'Press a car onto each rail until it sits on the step. All cars face the same way.',
    'Guide the rail tips into the roof slots and press the roof onto the hexagon.',
    motor ? 'Connect the battery. If the cars drive backwards, swap the two motor wires.' : 'Turn the crank. A little candle wax on the wavy track makes it smoother.',
  ];
  return { parts, inst, bought, shopping, steps, dims: d,
    motion: { duration: 24, start: 1.5, at: t => ({ a: t / 24 * 3 * 2 * Math.PI }), label: () => motor ? 'Motor running' : 'Cranking' },
    facts: () => [
      ['Size', `${f(58 + C + (motor ? 15 : 13))} × ${f(2 * (d.R + 1))} × ${f(zC + d.drum + 33.5)} mm`],
      ['Gear ratio', `${(Z1 / Z2).toFixed(2)} ${motor ? 'motor' : 'crank'} turns for one lap`],
      ['Track slope', `${f(Math.atan(p.lift / 2 * p.waves / RR) * 180 / Math.PI)}° at its steepest${p.lift / 2 * p.waves / RR > 0.47 ? ', steep: may stick' : ''}`],
      ['Car motion', `${p.lift} mm up and down, ${p.waves} times a lap`],
    ] };
}

const arc = (r, n) => Array.from({ length: n }, (_, i) => [r * Math.cos(i * 2 * Math.PI / n), r * Math.sin(i * 2 * Math.PI / n)]);
const union2 = list => list.reduce((a, b) => a.add(b));
