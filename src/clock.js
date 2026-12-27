// Desk clock from the three basic Bauhaus shapes: a square front, a round dial and a triangle from the side.
// Dieter Rams' part of it: no numerals, no glass, no buttons, one yellow hand. The movement is a bought silent one.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, union } from './kit.js';
import { rect, add2 } from './shapes.js';
import { MONITOR, SHOP, monitorBought, rounded } from './extras.js';
import { goldenStep } from './step.js';
import { MOVEMENT, HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, handSet, handInst, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';

export const clock = {
  id: 'clock', family: 'clock',
  title: 'Desk clock', tab: 'Triangle',
  tagline: 'Square, circle, triangle. It runs without a tick, and here it shows your real time.',
  colors: [['Body', '#e8e5dc'], ['Marks, hands and back', '#2f3235'], ['Second hand', '#f2b91d']],
  palettes: [['Light', ['#e8e5dc', '#2f3235', '#f2b91d']], ['Black', ['#2b2d30', '#e8e5dc', '#f2b91d']], ['Bauhaus', ['#c5351f', '#efe9da', '#f2b91d']]],
  params: [
    { key: 'size', label: 'Front', unit: 'mm', min: 120, max: 150, step: 2, value: 120, group: 'Shape' },
    { key: 'marks', label: 'Minutes', options: [['lines', 'Lines'], ['dots', 'Dots']], value: 'lines', group: 'Shape' },
    { key: 'dock', label: 'Support frame with a place for the Mi monitor', options: [['none', 'None'], ['step', 'Below'], ['mi', 'Beside']], value: 'none', group: 'Extras' },
    { key: 'frame', label: 'Holder for the movement', options: [['none', 'None'], ['legs', 'Inside']], value: 'none', group: 'Extras' },
    ...FIT, PRESS, SLIDE,
  ],
};

const DEG = Math.PI / 180, LEAN = 18 * DEG, TOP = 36 * DEG, DESK = 72 * DEG, RIDGE = 1.6;                      // golden triangle: 36 degrees at the top, 72 at the desk, long side = base × 1.618
const FACE = 2, DISC = 1.2, FLOOR = 2.4, SIDE = 3.2, SKIN = 1.6;                                               // front plate, plate with the marks, base, side wall, side wall beside the groove
const SHADE = 1.4, BACK = 2, LOOSE = 0.35, FEET = 1.2, TRAY = 0.8, PLINTH = 6;                                       // how deep the back sits, its thickness, air in the groove, rubber feet, floor of the holder, stand

export function clockDims(p) {
  const S = p.size, u = S / 12, L = S + RIDGE / (2 * Math.sin(LEAN)), base = 2 * L * Math.sin(LEAN);             // u is one twelfth of the front, L the long side of the triangle
  const behind = (y, off) => (L - S / 2 - y) * Math.tan(TOP) - off / Math.cos(TOP);                              // depth at height y of the back, or of a plane `off` inside it
  const tray = p.frame !== 'legs' ? 0 : p.screw < 7.5 ? TRAY / 2 : TRAY, wall = FACE + DISC + tray;                // floor of the holder, thinner if the thread is very short; all plastic between the movement and the nut
  return { S, u, L, base, behind, tray, wall, high: L * Math.cos(LEAN) - RIDGE / 2 / Math.tan(LEAN), room: behind(MOVEMENT.w / 2, SHADE + BACK + LOOSE) - wall - MOVEMENT.d };
}

const SWAP = new Matrix4().makeBasis({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }).elements;
const prism = (pts, x) => poly(pts).extrude(2 * x).translate(0, 0, -x).transform(SWAP);                         // outline in (height, depth), 2x wide

export function buildClock(p) {
  const d = clockDims(p), { S, u, L, base, behind, wall } = d, h = S / 2, sin = Math.sin(LEAN), cos = Math.cos(LEAN);
  // Everything is drawn lying on its back: x to the right, y up the dial, z out of the dial, dial surface at z = 0
  const back = (off, y) => [y, -behind(y, off)], under = (t, along) => [-h + along * sin + t * cos, -along * cos + t * sin];                // a point on a plane inside the back; a point t above the desk

  // Marks: five units out, one unit long. The second color comes up through slots in the front, so nothing is painted
  const R = 5 * u, bar = (w, r0) => rect(-w / 2, w / 2, r0, R);
  const marks = add2(Array.from({ length: 60 }, (_, i) => (i % 5 === 0 ? bar(2.6, R - u) : p.marks === 'dots' ? circle(1).translate(0, R - 1) : bar(1, R - 0.45 * u)).rotate(-i * 6)));
  const hole = shaftHole(-FACE - DISC - 1, 1);

  // Body: prints on its face, the whole triangle rises from it --------------------------------------------------------------------
  const plan = i => rect(i - h, h - i, i - h, h - i).offset(-3, 'Round', 2, 48).offset(3, 'Round', 2, 48);
  const block = Manifold.hull([plan(0.6).extrude(0.01).translate(0, 0, -0.01), plan(0).extrude(0.01).translate(0, 0, -0.6), ...[0, RIDGE * sin].map(y => plan(0).extrude(100).translate(0, y, -100 - RIDGE * cos))]);
  const solid = prism([[-h, 0], [h, 0], [h + RIDGE * sin, -RIDGE * cos], under(0, base)], h).intersect(block);
  const low = -h - 5, hi = L - h, tip = off => [hi - (FACE + off / Math.cos(TOP)) / Math.tan(TOP), -FACE];     // where a plane inside the back meets the front plate
  const groove = SHADE + BACK + LOOSE;
  const room = prism([[hi, -FACE], under(FLOOR, (FACE + FLOOR * sin) / cos), under(FLOOR, base + 20), [hi, -140]], h - SIDE);
  // Two blocks for the feet of the holder. The shaft of the movement is 16 mm long and goes in dead straight, but the floor climbs towards the back: so the feet stay above the highest floor they pass on their way
  const inner = h - SIDE - 0.4, deep = 9, foot = FLOOR / cos + (wall + deep + 16) * Math.tan(LEAN) - h, ledge = rect(inner - 14, h, -h, foot - 0.15);
  const hollow = p.frame === 'legs' ? room.subtract(ledge.add(ledge.mirror([1, 0])).extrude(wall + deep).translate(0, 0, -wall - deep)) : room;
  const rail = prism([tip(SHADE), tip(groove), back(groove, low), back(SHADE, low)], h - SKIN), open = prism([back(SHADE + 0.01, hi), back(SHADE + 0.01, low), [low, -200], [hi, -200]], h - SIDE);
  const desk = new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: sin, z: -cos }, { x: 0, y: cos, z: sin }).setPosition(0, -h, 0).elements;                  // from the desk to the body
  const feet = [-1, 1].flatMap(a => [12, base - 14].map(q => [a * (h - 11), q]));
  const body = solid.subtract(union([hollow, rail, open, marks.offset(p.slide, 'Miter', 2).extrude(FACE + 1).translate(0, 0, -FACE - 0.5), hole, union(feet.map(([x, y]) => cyl(1.8, 4.2).translate(x, y, -1))).transform(desk)]));

  // Plate with the marks: sits behind the front, held by the nut of the movement --------------------------------------------------------
  const plate = circle(R + 0.8).extrude(DISC).add(marks.extrude(FACE + DISC - 0.15)).translate(0, 0, -FACE - DISC).subtract(collarHole(-FACE - DISC - 1, -FACE));                 // the raised ring around the shaft disappears in this hole

  // Back: slides up two grooves, and its holes are the handle. Drawn flat, outside down, y up the slope from the desk -----------------------
  const m = S / 8.8, r = 0.4 * m, from = (z, t = 0.3) => (t + (SHADE + z) * Math.cos(DESK)) / Math.sin(DESK), to = z => L - (FACE + 0.3 + (SHADE + z) * Math.cos(TOP)) / Math.sin(TOP);
  const grid = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) grid.push([i * m, (from(0) + to(0)) / 2 + j * m]);
  const click = from(BACK, FLOOR) + 0.4;                                                                            // a low ridge that snaps over the inner edge of the base
  const panel = prism([[from(0), 0], [to(0), 0], [to(BACK), BACK], [from(BACK), BACK]], h - SKIN - 0.25)
    .subtract(union([add2(grid.map(q => circle(r).translate(...q))).extrude(BACK + 1).translate(0, 0, -0.5), ...grid.map(q => cyl(0.61, r + 0.6, r).translate(...q, -0.01))]))
    .add(prism([[click, BACK - 0.1], [click, BACK], [click + 0.8, BACK + 0.8], [click + 1.6, BACK], [click + 1.6, BACK - 0.1]], 1.2 * m));
  const seat = new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: Math.cos(TOP), z: Math.sin(TOP) }, { x: 0, y: -Math.sin(TOP), z: Math.cos(TOP) })
    .setPosition(0, under(0, base)[0] - Math.sin(TOP) * SHADE, under(0, base)[1] + Math.cos(TOP) * SHADE);

  // Holder for the movement, if wanted: a tray on two legs. The movement cannot turn in it, and its weight no longer hangs on the front.
  const half = MOVEMENT.w / 2 + 0.3;
  const leg = poly([[half - 14, -half - 1], [half + 1.8, -half - 1], [inner, foot + 7], [inner, foot], [inner - 13, foot], [inner - 13, foot + 5]]), legs = leg.add(leg.mirror([1, 0])), beam = rect(-inner, inner, foot, foot + 5);
  const holder = p.frame !== 'legs' ? null : union([rounded(2 * half + 3.6, 2 * half + 3.6, 3).add(legs).add(beam).subtract(circle(MOVEMENT.collar[0] + 1)).subtract(add2([-1, 1].flatMap(a => [-1, 1].map(b => circle(8).translate(a * 18, b * 18))))).extrude(d.tray),
    rounded(2 * half + 3.6, 2 * half + 3.6, 3).subtract(rect(-half, half, -half, half)).subtract(rect(-half + 8, half - 8, half - 5, half + 5)).add(legs.subtract(legs.offset(-1.4, 'Miter', 2)).subtract(rect(-half, half, -half, half))).add(rect(-inner, inner, foot, foot + 1.4)).extrude(deep)]);

  // Stand, if wanted: a plinth for the clock with a leaning cradle for the Mi monitor and a tray for paper clips. The monitor drops in from above
  const GAP = 8, CR = 50, dockW = S + GAP + CR, mx = h + GAP + CR / 2, V0 = 5, IN = MONITOR.pocket / 2, lean = new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: sin, z: cos }, { x: 0, y: -cos, z: sin }).setPosition(mx, -base / 2, PLINTH);
  const dock = p.dock !== 'mi' ? null : (() => {
    const slab = rounded(dockW, base, 3).translate(dockW / 2 - h, 0), top = V0 + MONITOR.w, back = 1.7 + MONITOR.deep, side = rect(-CR / 2, CR / 2, -12, top).offset(-3, 'Round', 2, 48).offset(3, 'Round', 2, 48);
    const cradle = side.extrude(back + 2).translate(0, 0, -back - 2)
      .subtract(union([rect(-IN, IN, V0, 80).extrude(MONITOR.deep).translate(0, 0, -back), rounded(2 * IN - 6, 80, 3).translate(0, V0 + 3.5 + 40).extrude(4).translate(0, 0, -3), rect(-CR, CR, V0 + 27, 80).extrude(10).translate(0, 0, -back - 9.99), rounded(20, 40, 5).translate(0, V0 + 16 + 20).extrude(10).translate(0, 0, -back - 9)]));
    return slab.extrude(PLINTH - 0.8).translate(0, 0, 0.8).add(Manifold.hull([slab.offset(-0.6, 'Round', 2, 48).extrude(0.01), slab.extrude(0.01).translate(0, 0, 0.8)]))
      .add(cradle.transform(lean.elements).intersect(slab.extrude(80)))
      .subtract(union([...feet.map(([x, y]) => cyl(2, 4.4).translate(x, y - base / 2, PLINTH - 0.6)), rounded(CR - 7, base - 34, 4).translate(mx, base / 2 - 3.5 - (base - 34) / 2).extrude(9).translate(0, 0, PLINTH - 3.2)]));
  })();

  const step = p.dock === 'step' ? goldenStep(p, { S, L, base, feet }) : null;

  const tail = 1.4 * (25 * u * u - HUB.second ** 2) / ((2.75 * u) ** 2 - HUB.second ** 2);                      // as wide as it must be to balance the long end: a sweep movement has little force
  const hands = handSet(p, { wall, hour: { shape: rect(-2.5, 2.5, HUB.hour, 3 * u), color: 'b' }, minute: { shape: rect(-1.6, 1.6, HUB.minute, 4.45 * u), color: 'b' },
    second: { shape: rect(-0.7, 0.7, HUB.second, 5 * u).add(rect(-tail / 2, tail / 2, -2.75 * u, -HUB.second)), color: 'c' } });

  const over = q => q.rotate(180, 0, 0), same = q => q, parts = [
    { id: 'body', name: 'Body', qty: 1, color: 'a', solid: body, print: over, note: 'Prints on its face' },
    { id: 'marks', name: 'Plate with 60 marks', qty: 1, color: 'b', solid: plate, print: same },
    { id: 'back', name: 'Sliding back', qty: 1, color: 'b', solid: panel, print: same, note: 'Prints on its outside' },
    ...(holder ? [{ id: 'holder', name: 'Holder for the movement', qty: 1, color: 'b', solid: holder, print: same }] : []),
    ...(dock ? [{ id: 'dock', name: 'Stand with a place for the monitor', qty: 1, color: 'b', solid: dock, print: same }] : []),
    ...(step?.parts || []),
    ...hands.parts,
  ];

  // On the desk: the dial leans back 18 degrees
  const lift = step ? step.lift : dock ? PLINTH + FEET - 0.6 : 0;
  const stand = new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: sin, z: cos }, { x: 0, y: -cos, z: sin }).setPosition(0, -base / 2 + h * sin, FEET + lift + h * cos);
  const out = (k, y = 0) => [0, -cos * k + sin * y, sin * k + cos * y], still = () => stand;
  const inst = [
    { part: 'body', at: still, away: [0, 0, 0] },
    { part: 'marks', at: still, away: out(-75) },
    { part: 'back', at: () => stand.clone().multiply(seat), away: out(-155), shell: true },
    ...(holder ? [{ part: 'holder', at: () => stand.clone().multiply(new Matrix4().makeTranslation(0, 0, -FACE - DISC).multiply(new Matrix4().makeRotationY(Math.PI))), away: out(-95) }] : []),
    ...(dock ? [{ part: 'dock', at: () => new Matrix4().makeTranslation(0, 0, FEET), away: [0, 0, -45] }] : []),
    ...(step?.inst || []),
    ...handInst(hands, stand, out),
  ];
  const bought = [
    ...movementBought(p, wall, stand, out, holder ? -125 : -115),
    ...feet.map(([x, y]) => ({ kind: 'foot', r: 4, len: 2, at: () => new Matrix4().makeTranslation(x, y - base / 2, lift), away: [0, 0, 0] })),
    ...(dock ? [monitorBought(() => new Matrix4().makeTranslation(0, 0, FEET).multiply(lean).multiply(new Matrix4().makeTranslation(0, V0 + MONITOR.w / 2 + 0.1, -1.8)), [0, 25, 75])] : []),
    ...(dock ? [[-h + 10, -1], [-h + 10, 1], [h + GAP + CR - 10, -1], [h + GAP + CR - 10, 1]].map(([x, a]) => ({ kind: 'foot', r: 4, len: 1.2, at: () => new Matrix4().makeTranslation(x, a * (base / 2 - 10), 0), away: [0, 0, -45] })) : []),
    ...(step?.bought || []),
  ];

  const f = v => v.toFixed(0), motion = clockMotion();
  return { parts, inst, bought, dims: d, motion, wall, inside: true, look: { assembled: [0.5, -1.25, 0.3], exploded: [1.25, -0.85, 0.5], inside: [-0.75, 1.2, 0.5] },
    shopping: [
      BUY.movement,
      BUY.battery,
      { name: `${dock || step ? 8 : 4} clear rubber feet, 8 mm wide`, detail: 'About 2 mm thick, self-adhesive', tr: '8x2 mm şeffaf yapışkanlı silikon tampon', grams: dock || step ? 0.8 : 0.4 },
      step ? { ...BUY.glue, detail: 'For the second hand and the frame, a few drops' } : BUY.glue,
      ...(dock || step ? [SHOP.monitor, SHOP.coin] : []),
    ],
    steps: [
      'Lay the body on its face on a soft cloth. Press the plate with the marks in from behind until all 60 marks fill their slots.',
      ...(holder ? ['Take the rubber ring off the movement and set it into its holder, battery side out, with the shaft through the big hole.',
        'Lower the two together into the clock from behind, shaft first and straight down. The feet of the holder come to rest on two small blocks. Put the brass washer on from the front and tighten the nut.'] : [HAND_STEPS.movement]),
      HAND_STEPS.hands,
      HAND_STEPS.middle,
      HAND_STEPS.set,
      'Slide the back up from below until it clicks. For a new battery, or to set the time, take it off again: put a fingertip in the lowest holes and pull down.',
      'Stick the four rubber feet into their hollows.',
      ...(dock ? ['Stick the other four feet under the stand. Set the clock on top so its feet drop into the four dimples.', 'Take the back cover off the monitor, put its battery in and close it again. Let the monitor slide into its cradle from above. To take it out, push it up from behind.'] : []),
      ...(step?.steps || []),
    ],
    facts: () => [
      ['Size', `${f(dock ? dockW : S)} × ${f(d.high + FEET + lift)} × ${f(step ? L : base)} mm`],
      ['Pieces', `${inst.length} printed${p.sizes === 'three' ? ' and 4 spare hands' : ''}, one nut`],
      ['Movement', 'Silent, 56 × 56 mm, one AA battery'],
      ['Side', 'Golden triangle, 36° at the top'],
      ['Module', `${u.toFixed(1).replace('.0', '')} mm, one twelfth of the front`],
    ] };
}
