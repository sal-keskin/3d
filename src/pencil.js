// Pencil holder after Dieter Rams' T3 pocket radio: a square of round holes and one dial.
// The holes hold pencils, and the dial is a real control: it lifts all of them.
import { Matrix4 } from 'three';
import { Manifold, cyl, box, poly, circle, union } from './kit.js';
import { rect, add2, wedge, line } from './shapes.js';

export const pencil = {
  id: 'pencil',
  title: 'Pencil holder', tab: 'Pencils',
  tagline: 'A desk radio for pencils: each speaker hole holds one, and the dial lifts them all.',
  colors: [['Housing and dial', '#e8e5dc'], ['Base and lift', '#2f3235'], ['Finger pin', '#e8702a']],
  palettes: [['Light', ['#e8e5dc', '#2f3235', '#e8702a']], ['Black', ['#2f3235', '#191b1d', '#f2b91d']], ['Gray', ['#b7babb', '#2f3235', '#2f8f57']]],
  params: [
    { key: 'rows', label: 'Rows of holes', unit: '', min: 4, max: 6, step: 1, value: 5, group: 'Shape' },
    { key: 'hole', label: 'Hole size', unit: 'mm', min: 10, max: 12, step: 0.5, value: 11, group: 'Shape' },
    { key: 'height', label: 'Height', unit: 'mm', min: 56, max: 80, step: 1, value: 61, group: 'Shape' },
    { key: 'pin', label: 'Finger pin', options: [['signal', 'Signal color'], ['dark', 'Same as base']], value: 'signal', group: 'Shape' },
    { key: 'slide', label: 'Gap for moving parts', unit: 'mm', min: 0.2, max: 0.5, step: 0.05, value: 0.3, group: 'Printer fit' },
    { key: 'press', label: 'Gap for tight parts', unit: 'mm', min: 0, max: 0.2, step: 0.05, value: 0.05, group: 'Printer fit' },
  ],
};

const WEB = 2.6, WALL = 2.4, FACE = 3, LIP = 1.3;            // plastic between two holes, side wall, top plate, thin edge of the wall that grips the base
const EDGE = 3.2, LEDGE = 5.8, FLOOR = 2.6, RIM = 7;         // lower edge of the housing, where it stands on the base, lift floor, stiffening rim of the lift
const SCREW = 10.7, WAVE = 1.3, STARTS = 4, BORE = 6;        // screw: middle radius, wave height, number of threads, hollow core
const SWEEP = 300, DISC = 5.6, LOOSE = 0.4, STEM = 4;        // dial: travel in degrees, thickness, air under it, pin stem radius
const NUB = 1.4, TRENCH = 1.8;                                // end stop: a nub under the dial runs in a groove that the dial hides
const FEET = 1.2, DOTS = 11, START = 240;                    // where the pin points when the lift is down

// One module sets every size: it is the distance between two holes, and also every margin around the holes and the dial
export function pencilDims(p) {
  const m = p.hole + WEB, n = p.rows, H = p.height, L = (2 * n + 1) * m, W = (n + 1) * m, R = (n - 1) / 2 * m;
  const crate = Math.round(H * 0.325), low = LEDGE + 0.3 + FLOOR, stroke = H - FACE - crate - 0.6 - low;      // guide walls under the top plate; top of the lift when it is down
  const holes = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) holes.push([(i + 1) * m - L / 2, W / 2 - (j + 1) * m]);
  return { m, n, H, L, W, R, crate, low, stroke, holes, dial: L / 2 - m - R, lead: stroke * 360 / SWEEP, pinAt: R - 0.75 * m, cup: Math.min(1.6, FLOOR - 1) };
}
const cupR = (d, z) => (d.m - 1.2) / 2 - z * ((d.m - 1.2) / 2 - 2.6) / d.cup;                                 // the cups are cones, so a pencil of any thickness stands in the middle
export const seat = (d, r) => d.cup * ((d.m - 1.2) / 2 - r) / ((d.m - 1.2) / 2 - 2.6);                        // how deep a flat pencil end sinks in

export function buildPencil(p) {
  const d = pencilDims(p), { m, n, H, L, W, R, crate, low, stroke, holes, dial, lead } = d, g = p.slide;
  const corner = m / 2, plan = inset => { const r = Math.max(0.6, corner - inset), x = L / 2 - inset, y = W / 2 - inset; return rect(-x, x, -y, y).offset(-r, 'Round', 2, 64).offset(r, 'Round', 2, 64); };
  const flat = (inset, z) => plan(inset).extrude(0.01).translate(0, 0, z), stack = list => Manifold.hull(list.map(([i, z]) => flat(i, z)));   // a soft box from outlines at several heights
  const grid = r => add2(holes.map(([x, y]) => circle(r).translate(x, y)));
  const cones = (r0, r1, z, h) => union(holes.map(([x, y]) => cyl(h, r0, r1).translate(x, y, z)));

  // Screw: four waves wound round a post. Every flank is steeper than 45 degrees, so it prints standing up without supports
  const waves = poly(Array.from({ length: 160 }, (_, i) => { const a = i / 80 * Math.PI; return wedge(SCREW + WAVE * Math.cos(STARTS * a), a); }));
  const thread = (grow, z0, z1) => (grow ? waves.offset(grow, 'Round', 2, 32) : waves).rotate(z0 / lead * 360).extrude(z1 - z0, Math.ceil((z1 - z0) / 0.8), (z1 - z0) / lead * 360).translate(0, 0, z0);
  const groove = (r, z, deep) => Manifold.hull([cyl(0.01, r).translate(0, 0, z - deep), cyl(0.01, r + deep).translate(0, 0, z), cyl(0.01, r).translate(0, 0, z + deep)]), CLICK = 21;

  // Housing: prints on its face, so the visible side gets the finish of the bed ----------------------------------------
  const big = SCREW + WAVE, crateAt = H - FACE - crate, lines = [];
  for (let i = 0; i <= n; i++) { const x = (i + 0.5) * m - L / 2, y = W / 2 - (i + 0.5) * m, a = (0.5 * m) - L / 2, b = (n + 0.5) * m - L / 2, c = W / 2 - 0.5 * m; lines.push(rect(x - 0.45, x + 0.45, -c - 0.45, c + 0.45), rect(a - 0.45, b + 0.45, y - 0.45, y + 0.45)); }
  const dots = add2(Array.from({ length: DOTS }, (_, i) => circle(0.9 + i * 0.13).translate(...wedge(R + 0.33 * m, (START - i * SWEEP / (DOTS - 1)) * Math.PI / 180)).translate(dial, 0)));
  const stopAt = (big + g + 0.1 + R - 2.2) / 2, opposite = a => (START + 180 - a) * Math.PI / 180;
  const trench = line(Array.from({ length: 77 }, (_, i) => wedge(stopAt, opposite(-1.5 + i / 76 * (SWEEP + 3)))), 2 * NUB + 0.6).translate(dial, 0);
  const housing = stack([[0, EDGE], [0, H - 2.4], [0.4, H - 1.3], [1.6, H - 0.01]])
    .subtract(plan(WALL).extrude(H - FACE - EDGE + 1).translate(0, 0, EDGE - 1)).subtract(plan(LIP).extrude(LEDGE - EDGE + 1).translate(0, 0, EDGE - 1))
    .subtract(stack([[LIP, EDGE + 0.95], [LIP - 0.45, EDGE + 1.4], [LIP, EDGE + 1.85]]))
    .add(add2(lines).extrude(crate + 0.5).translate(0, 0, crateAt))
    .subtract(grid(p.hole / 2).extrude(FACE + 1).translate(0, 0, H - FACE - 0.5)).subtract(cones(p.hole / 2, p.hole / 2 + 0.8, H - 0.79, 0.8)).subtract(cones(m / 2 - 0.45, p.hole / 2 - 0.01, H - FACE - 0.01, m / 2 - 0.45 - p.hole / 2 + 0.01))
    .subtract(cyl(FACE + 2, big + g + 0.1).translate(dial, 0, H - FACE - 1)).subtract(dots.extrude(FACE + 1).translate(0, 0, H - FACE - 0.5)).subtract(trench.extrude(TRENCH + 1).translate(0, 0, H - TRENCH));

  // Dial and screw in one piece, printed on its face -----------------------------------------------------------------------
  const under = H + LOOSE, top = under + DISC, end = LEDGE + 0.6, ribs = Math.round(2 * Math.PI * R / 1.9);
  const ribbed = poly(Array.from({ length: ribs * 6 }, (_, i) => { const a = i / (ribs * 6) * 2 * Math.PI; return wedge(R - 0.35 + 0.35 * Math.cos(ribs * a), a); }));
  const pinSpot = wedge(d.pinAt, START * Math.PI / 180), head = p.hole / 2;
  const knob = union([ribbed.extrude(DISC).translate(0, 0, under).intersect(Manifold.hull([cyl(0.01, R - 0.6).translate(0, 0, under), cyl(DISC - 1.6, R).translate(0, 0, under + 0.6), cyl(0.01, R - 1).translate(0, 0, top - 0.01)])),
    circle(R - 1).subtract(circle(R - 2.2)).extrude(LOOSE + 0.1).translate(0, 0, H), cyl(LOOSE + TRENCH - 0.5, NUB).translate(...wedge(stopAt, opposite(0)), H - TRENCH + 0.6), cyl(FACE + LOOSE + 0.1, big).translate(0, 0, H - FACE), thread(0, end, H - FACE + 0.1)])
    .subtract(cyl(top - 2.4 - end + 1, BORE).translate(0, 0, end - 1)).subtract(cyl(0.8, BORE + 0.8, BORE).translate(0, 0, end - 0.01)).subtract(groove(BORE, CLICK, 0.7))
    .subtract(poly([[0, -0.05], [STEM + p.press, -0.05], [STEM + p.press, DISC - head + STEM], [head + p.press, DISC], [head + p.press, DISC + 0.1], [0, DISC + 0.1]]).revolve(96).translate(0, 0, under).translate(...pinSpot, 0));

  // Lift: a floor with a cup under every hole and a long nut -------------------------------------------------------------------
  const lift0 = low - FLOOR, nutTop = low + crate + 0.1, out = plan(WALL + 0.5);
  const lift = union([out.extrude(FLOOR), out.subtract(plan(WALL + 1.8)).extrude(FLOOR + RIM), union([cyl(nutTop - lift0, big + 3), cyl(5, big + 7, big + 3).translate(0, 0, FLOOR - 0.01)]).translate(dial, 0, 0)]).translate(0, 0, lift0)
    .subtract(union(holes.map(([x, y]) => cyl(d.cup + 0.01, cupR(d, d.cup), cupR(d, 0)).translate(x, y, low - d.cup))))
    .subtract(union([thread(g, lift0 - 0.5, nutTop + 0.5), cyl(1.4, big + g + 0.4, big + g - 1).translate(0, 0, lift0 - 0.01), cyl(1.4, big + g - 1, big + g + 0.4).translate(0, 0, nutTop - 1.39)]).translate(dial, 0, 0));

  // Base: clicks into the housing and into the hollow screw, so nothing is glued -------------------------------------------------
  const fit = LIP + 0.1 + p.press, plate = LEDGE - 0.05, tall = 20;
  const ridge = stack([[fit, EDGE + 1], [fit - 0.35, EDGE + 1.35], [fit, EDGE + 1.7]]).intersect(union([box(-L * 0.36, -L * 0.18, -W, W, 0, 9), box(L * 0.18, L * 0.36, -W, W, 0, 9), box(-L, L, -W * 0.18, W * 0.18, 0, 9)]));
  const post = union([cyl(tall, BORE - 0.3), groove(BORE - 0.3, CLICK - plate, 0.65)]).subtract(cyl(tall + 1, 3.7)).subtract(union([0, 90].map(a => box(-10, 10, -0.8, 0.8, 2, tall + 1).rotate(0, 0, a))))
    .intersect(Manifold.hull([cyl(tall - 3, BORE + 1), cyl(0.01, BORE - 1.2).translate(0, 0, tall)]));
  const feet = [-1, 1].flatMap(a => [-1, 1].map(b => [a * (L / 2 - m), b * (W / 2 - m)]));
  const base = union([stack([[fit + EDGE, 0], [fit, EDGE], [fit, plate - 0.01]]), ridge, post.translate(dial, 0, plate - 0.02)]).subtract(union(feet.map(([x, y]) => cyl(0.8, 4.2).translate(x, y, -0.001)))).subtract(box(-6, 6, W / 2 - fit - 1.6, W, -1, plate - 1.2));      // the notch at the back opens the box again with a coin

  // Finger pin: as wide as a hole, with the domed top of a calculator key ---------------------------------------------------------
  const neck = DISC - 0.3 - (head - STEM), rise = 4, dome = Array.from({ length: 13 }, (_, i) => { const x = head * (1 - i / 12), r = head * 3; return [x, neck + head - STEM + rise + Math.sqrt(r * r - x * x) - Math.sqrt(r * r - head * head)]; });
  const pin = poly([[0, 0], [STEM - 0.5, 0], [STEM, 0.5], [STEM, neck], [head, neck + head - STEM], ...dome]).revolve(96);

  const same = q => q, over = q => q.rotate(180, 0, 0), parts = [
    { id: 'housing', name: 'Housing', qty: 1, color: 'a', solid: housing, print: over, note: 'Prints on its face' },
    { id: 'dial', name: 'Dial with screw', qty: 1, color: 'a', solid: knob, print: over, note: 'Prints on its face' },
    { id: 'lift', name: 'Lift with 25 cups'.replace('25', n * n), qty: 1, color: 'b', solid: lift, print: same },
    { id: 'base', name: 'Base', qty: 1, color: 'b', solid: base, print: same },
    { id: 'pin', name: 'Finger pin', qty: 1, color: p.pin === 'dark' ? 'b' : 'c', solid: pin, print: same, note: 'Use a brim' },
  ];

  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z), turn = s => new Matrix4().makeRotationZ(-s.a * Math.PI / 180), still = () => T(0, 0, FEET);
  const spin = s => T(dial, 0, FEET).multiply(turn(s)), up = s => s.a / SWEEP * stroke;
  const inst = [
    { part: 'base', at: still, away: [0, 0, 0] },
    { part: 'lift', at: s => T(0, 0, FEET + up(s)), away: [0, 0, 30] },
    { part: 'housing', at: still, away: [0, 0, 78], shell: true },
    { part: 'dial', at: spin, away: [0, 0, 152] },
    { part: 'pin', at: s => spin(s).multiply(T(...pinSpot, top - neck - head + STEM)), away: [0, 0, 176] },
  ];

  // Pencils, only to look at. One short stub shows what the lift is for: it can only be reached when the lift is up
  const INK = '#33363a', WHITE = '#f3f1ea', WOOD = '#d8b584', lengths = [[0, 172, INK], [1, 158, WHITE], [3, 174, WOOD], [4, 121, INK], [6, 150, WOOD], [8, 166, INK], [10, 139, WHITE], [11, 175, INK], [14, 146, WOOD], [16, 112, WHITE], [17, 163, WHITE], [20, 131, WOOD], [22, 170, INK]];
  const stub = Math.min(18, n * n - 1), stubLen = Math.round(H - low + 3), r = 3.6;
  const stand = lengths.filter(([i]) => i < n * n && i !== stub).concat([[stub, stubLen, WOOD]]);
  const bought = [
    ...stand.map(([i, len, color]) => ({ kind: 'pencil', r, len, color, frame: true, together: true, away: [0, 0, 0], at: s => T(holes[i][0], holes[i][1], FEET + low - seat(d, r) + 0.02 + up(s) + (i === stub ? s.take * 70 : 0)) })),
    ...feet.map(([x, y]) => ({ kind: 'foot', r: 4, len: 2, at: () => T(x, y, 0), away: [0, 0, 0] })),
  ];
  const ease = u => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };
  const motion = { duration: 12, start: 4.7, at: t => ({ a: SWEEP * (ease((t - 1) / 3) - ease((t - 8.2) / 3)), take: ease((t - 5) / 1.1) - ease((t - 6.7) / 1.1) }),
    label: t => t < 1 || t > 11.2 ? 'Pencils down' : t < 4 ? 'The dial lifts the pencils' : t < 5 || t > 7.8 && t < 8.2 ? 'Pencils up' : t <= 7.8 ? 'Take the short one' : 'Back down' };

  const f = v => v.toFixed(0);
  return { parts, inst, bought, dims: d, motion, inside: true, look: { assembled: [0.36, -1.1, 0.98], exploded: [0.62, -1.25, 0.36], inside: [0.7, -1.2, 0.42] },
    shopping: [{ name: '4 clear rubber feet, 8 mm wide', detail: 'About 2 mm thick, self-adhesive, so it does not slide on the desk', tr: '8x2 mm şeffaf yapışkanlı silikon tampon', grams: 0.4 }],
    steps: [
      'Press the finger pin into the dial.',
      'Push the screw of the dial through the large hole, from the outside. Hold the housing upside down.',
      'Set the lift on the end of the screw, cups facing the holes, and turn the dial until the lift is pulled in and stops. The dial has an end stop: let it hang down 2 mm to turn past it.',
      'The pin must now point to the biggest dot. If it does not, wind the lift out, turn the dial a quarter turn and start again.',
      'Press the base in: first the split post clicks into the screw, then the edges click all around.',
      'Stick the four rubber feet into their hollows.',
      'Use no oil or wax: friction keeps the pencils up where you leave them. To open the box again, twist a coin in the notch at the back.',
    ],
    facts: () => [
      ['Size', `${f(L)} × ${f(W)} × ${f(top + FEET + rise + 1)} mm`],
      ['Pieces', `${parts.length}, no glue, no screws`],
      ['Holds', `${n * n} pens, up to ${(p.hole - 0.5).toFixed(1).replace('.0', '')} mm thick`],
      ['Lift', `${f(stroke)} mm in less than one turn of the dial`],
      ['Module', `${m.toFixed(1)} mm sets every gap and size`],
    ] };
}
