// Desk clock from the three basic Bauhaus shapes: a square front, a round dial and a triangle from the side.
// Dieter Rams' part of it: no numerals, no glass, no buttons, one yellow hand. The movement is a bought silent one.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, union } from './kit.js';
import { rect, add2 } from './shapes.js';

export const clock = {
  id: 'clock',
  title: 'Desk clock', tab: 'Clock',
  tagline: 'Square, circle, triangle. It runs without a tick, and here it shows your real time.',
  colors: [['Body', '#e8e5dc'], ['Marks, hands and back', '#2f3235'], ['Second hand', '#f2b91d']],
  palettes: [['Light', ['#e8e5dc', '#2f3235', '#f2b91d']], ['Black', ['#2b2d30', '#e8e5dc', '#f2b91d']], ['Bauhaus', ['#c5351f', '#efe9da', '#f2b91d']]],
  params: [
    { key: 'size', label: 'Front', unit: 'mm', min: 120, max: 150, step: 2, value: 120, group: 'Shape' },
    { key: 'marks', label: 'Minutes', options: [['lines', 'Lines'], ['dots', 'Dots']], value: 'lines', group: 'Shape' },
    { key: 'screw', label: 'Thread length', unit: 'mm', min: 7, max: 12, step: 0.5, value: 9, group: 'Your movement' },
    { key: 'hourShaft', label: 'Hour shaft', unit: 'mm', min: 4.8, max: 6.2, step: 0.1, value: 5.5, group: 'Your movement' },
    { key: 'minuteShaft', label: 'Minute shaft', unit: 'mm', min: 2.8, max: 4.2, step: 0.1, value: 3.5, group: 'Your movement' },
    { key: 'sizes', label: 'Hands', options: [['three', 'Three sizes'], ['one', 'One size']], value: 'three', group: 'Your movement' },
    { key: 'press', label: 'Gap for tight parts', unit: 'mm', min: 0, max: 0.2, step: 0.05, value: 0.05, group: 'Printer fit' },
    { key: 'slide', label: 'Gap for loose parts', unit: 'mm', min: 0.1, max: 0.3, step: 0.05, value: 0.15, group: 'Printer fit' },
  ],
};

const DEG = Math.PI / 180, LEAN = 18 * DEG, TOP = 36 * DEG, DESK = 72 * DEG, RIDGE = 1.6;                      // golden triangle: 36 degrees at the top, 72 at the desk, long side = base × 1.618
const FACE = 2, DISC = 1.2, FLOOR = 2.4, SIDE = 3.2, SKIN = 1.6;                                               // front plate, plate with the marks, base, side wall, side wall beside the groove
const SHADE = 1.4, BACK = 2, LOOSE = 0.35, FEET = 1.2;                                                           // how deep the back sits, its thickness, air in the groove, rubber feet
// Silent sweep movement with a 16 mm shaft (EXİZ, "askısız 16 mm akar sessiz"). Case, thread and tip are from the seller's pictures, the steps
// of the tip measured in them; nut and wheel are from the drawing of the TruMotion DM-2016. The shafts are counted from the end of the thread
export const MOVEMENT = { w: 56, d: 16, thread: 4, collar: [7.5, 1], nut: 2.5, washer: 0.5, nutR: 6.6, hour: [0.4, 3.5], minute: [3.9, 7], wheel: [19.9, 3.4] };
// Every hand is printed for the shaft itself, for a thinner one (one dot below) and for a thicker one (two dots)
export const HANDS = { hour: [0, -0.4, 0.4], minute: [0, -0.3, 0.3] };

export function clockDims(p) {
  const S = p.size, u = S / 12, L = S + RIDGE / (2 * Math.sin(LEAN)), base = 2 * L * Math.sin(LEAN);             // u is one twelfth of the front, L the long side of the triangle
  const behind = (y, off) => (L - S / 2 - y) * Math.tan(TOP) - off / Math.cos(TOP);                              // depth at height y of the back, or of a plane `off` inside it
  return { S, u, L, base, behind, T: p.screw - FACE - DISC, high: L * Math.cos(LEAN) - RIDGE / 2 / Math.tan(LEAN), room: behind(MOVEMENT.w / 2, SHADE + BACK + LOOSE) - FACE - DISC - MOVEMENT.d };
}

const SWAP = new Matrix4().makeBasis({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }).elements;
const prism = (pts, x) => poly(pts).extrude(2 * x).translate(0, 0, -x).transform(SWAP);                         // outline in (height, depth), 2x wide

export function buildClock(p) {
  const d = clockDims(p), { S, u, L, T, base, behind } = d, h = S / 2, sin = Math.sin(LEAN), cos = Math.cos(LEAN);
  // Everything is drawn lying on its back: x to the right, y up the dial, z out of the dial, dial surface at z = 0
  const back = (off, y) => [y, -behind(y, off)], under = (t, along) => [-h + along * sin + t * cos, -along * cos + t * sin];                // a point on a plane inside the back; a point t above the desk

  // Marks: five units out, one unit long. The second color comes up through slots in the front, so nothing is painted
  const R = 5 * u, bar = (w, r0) => rect(-w / 2, w / 2, r0, R);
  const marks = add2(Array.from({ length: 60 }, (_, i) => (i % 5 === 0 ? bar(2.6, R - u) : p.marks === 'dots' ? circle(1).translate(0, R - 1) : bar(1, R - 0.45 * u)).rotate(-i * 6)));
  const hole = cyl(FACE + DISC + 2, MOVEMENT.thread + 0.25).translate(0, 0, -FACE - DISC - 1);

  // Body: prints on its face, the whole triangle rises from it --------------------------------------------------------------------
  const plan = i => rect(i - h, h - i, i - h, h - i).offset(-3, 'Round', 2, 48).offset(3, 'Round', 2, 48);
  const block = Manifold.hull([plan(0.6).extrude(0.01).translate(0, 0, -0.01), plan(0).extrude(0.01).translate(0, 0, -0.6), ...[0, RIDGE * sin].map(y => plan(0).extrude(100).translate(0, y, -100 - RIDGE * cos))]);
  const solid = prism([[-h, 0], [h, 0], [h + RIDGE * sin, -RIDGE * cos], under(0, base)], h).intersect(block);
  const low = -h - 5, hi = L - h, tip = off => [hi - (FACE + off / Math.cos(TOP)) / Math.tan(TOP), -FACE];     // where a plane inside the back meets the front plate
  const groove = SHADE + BACK + LOOSE;
  const hollow = prism([[hi, -FACE], under(FLOOR, (FACE + FLOOR * sin) / cos), under(FLOOR, base + 20), [hi, -140]], h - SIDE);
  const rail = prism([tip(SHADE), tip(groove), back(groove, low), back(SHADE, low)], h - SKIN), open = prism([back(SHADE + 0.01, hi), back(SHADE + 0.01, low), [low, -200], [hi, -200]], h - SIDE);
  const desk = new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: sin, z: -cos }, { x: 0, y: cos, z: sin }).setPosition(0, -h, 0).elements;                  // from the desk to the body
  const feet = [-1, 1].flatMap(a => [12, base - 14].map(q => [a * (h - 11), q]));
  const body = solid.subtract(union([hollow, rail, open, marks.offset(p.slide, 'Miter', 2).extrude(FACE + 1).translate(0, 0, -FACE - 0.5), hole, union(feet.map(([x, y]) => cyl(1.8, 4.2).translate(x, y, -1))).transform(desk)]));

  // Plate with the marks: sits behind the front, held by the nut of the movement --------------------------------------------------------
  const plate = circle(R + 0.8).extrude(DISC).add(marks.extrude(FACE + DISC - 0.15)).translate(0, 0, -FACE - DISC).subtract(cyl(DISC + 1, MOVEMENT.collar[0] + 1).translate(0, 0, -FACE - DISC - 1));                 // the raised ring around the shaft disappears in this hole

  // Back: slides up two grooves, and its holes are the handle. Drawn flat, outside down, y up the slope from the desk -----------------------
  const m = S / 8.8, r = 0.4 * m, from = (z, t = 0.3) => (t + (SHADE + z) * Math.cos(DESK)) / Math.sin(DESK), to = z => L - (FACE + 0.3 + (SHADE + z) * Math.cos(TOP)) / Math.sin(TOP);
  const grid = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) grid.push([i * m, (from(0) + to(0)) / 2 + j * m]);
  const click = from(BACK, FLOOR) + 0.4;                                                                            // a low ridge that snaps over the inner edge of the base
  const panel = prism([[from(0), 0], [to(0), 0], [to(BACK), BACK], [from(BACK), BACK]], h - SKIN - 0.25)
    .subtract(union([add2(grid.map(q => circle(r).translate(...q))).extrude(BACK + 1).translate(0, 0, -0.5), ...grid.map(q => cyl(0.61, r + 0.6, r).translate(...q, -0.01))]))
    .add(prism([[click, BACK - 0.1], [click, BACK], [click + 0.8, BACK + 0.8], [click + 1.6, BACK], [click + 1.6, BACK - 0.1]], 1.2 * m));
  const seat = new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: Math.cos(TOP), z: Math.sin(TOP) }, { x: 0, y: -Math.sin(TOP), z: Math.cos(TOP) })
    .setPosition(0, under(0, base)[0] - Math.sin(TOP) * SHADE, under(0, base)[1] + Math.cos(TOP) * SHADE);

  // Hands: three hollow cones, one inside the other. They hide the nut and bring the bars close to the dial, and they print without supports ----
  // They are drawn for the given thread. On a longer one they just sit a little higher
  const WALL = 0.95, AIR = 0.55, BAR = 1.2, CAP = 4.4, bore = (s, extra) => (s + extra) / 2 + p.press, layer = (z0, z1) => rect(0, 60, z0, z1), grow = (cs, g) => cs.offset(g, 'Miter', 3);
  const funnel = (r0, z0, r1, z1) => poly([[0, z0 - 30], [r0, z0 - 30], [r0, z0], [r1, z1], [r1, z1 + 60], [0, z1 + 60]]);                  // a cylinder that narrows to a bore
  const cone = (r0, z0, r1, z1) => poly([[0, z0], [r0, z0], [r0, z0 + BAR], [r1, z1], [0, z1]]);
  const steep = (r0, z0, r1, top) => z0 + (r0 - r1) * Math.min(0.95, Math.max(0.7, (top - 1.2 - z0) / (r0 - r1)));                      // where the bore starts: at least 1.2 mm of grip, never flatter than 35 degrees
  const wide = MOVEMENT.nutR + 0.4, up = MOVEMENT.nut + (p.screw < 8 ? 0 : MOVEMENT.washer) + 0.2, hourTop = T + MOVEMENT.hour[1] - 0.2, minuteTop = T + MOVEMENT.minute[1], low1 = 0.8, low2 = low1 + BAR + 0.8, low3 = low2 + BAR + 0.8, top3 = minuteTop + 3;
  const r2 = wide + WALL + AIR, r3 = r2 + WALL + AIR, rim = r3 + WALL;
  const hours = p.sizes === 'three' ? HANDS.hour : [0], minutes = p.sizes === 'three' ? HANDS.minute : [0], thick = Math.max(...hours);
  const hourIn = extra => { const b = bore(p.hourShaft, extra); return funnel(wide, up, b, steep(wide, up, b, hourTop)).add(funnel(MOVEMENT.thread + 0.5, T + 0.2, b, T + 0.2 + MOVEMENT.thread + 0.5 - b).intersect(layer(-30, hourTop))); };
  const hourOut = extra => grow(hourIn(extra), WALL).intersect(layer(low1, hourTop)), widest = grow(hours.map(hourOut).reduce((a, b) => a.add(b)), AIR), neck = bore(p.hourShaft, thick) + WALL + AIR;
  const minuteIn = extra => { const b = bore(p.minuteShaft, extra), z = hourTop + AIR; return widest.add(rect(0, r2, -30, low2)).add(funnel(neck, z, b, steep(neck, z, b, minuteTop))); };
  const minuteOut = extra => grow(minuteIn(extra), WALL).intersect(layer(low2, minuteTop));
  const hand = (inside, outside, z0, from0, shape, dots = 0) => outside.revolve(96).add(shape.extrude(BAR).translate(0, 0, z0)).subtract(union([inside.intersect(layer(-5, 40)).revolve(96), ...[5, 8].slice(0, dots).map(y => cyl(0.5, 0.8).translate(0, from0 + y, z0 - 0.01))]));
  const dots = extra => extra < 0 ? 1 : extra > 0 ? 2 : 0;
  const hour = extra => hand(hourIn(extra), hourOut(extra), low1, wide, rect(-2.5, 2.5, wide, 3 * u), dots(extra));
  const minute = extra => hand(minuteIn(extra), minuteOut(extra), low2, r2, rect(-1.6, 1.6, r2, 4.45 * u), dots(extra));
  // The yellow cone is closed on top. Inside sits the small round middle of the metal second hand that comes with the movement
  const nose = top3 - 1, free = [[r3, low3 + BAR], ...minutes.flatMap(e => [...minuteOut(e).toPolygons()[0]]).filter(q => q[1] > low3 + BAR).map(q => [q[0] + AIR, q[1] + 0.2])];
  const reach = Math.max(...free.slice(1).map(([r, z]) => (z - low3 - BAR) / (r3 - r)).filter(k => k > 0 && k < 9), (nose - low3 - BAR) / (r3 - CAP + 1));          // steepness that clears the minute hand everywhere
  const second = hand(poly([[0, low3 - 5], [r3, low3 - 5], [r3, low3 + BAR], [Math.max(CAP - 1, r3 - (nose - low3 - BAR) / reach), nose], [0, nose]]), cone(rim, low3, CAP, top3 - 0.5).add(cone(CAP, top3 - 0.5 - BAR, CAP - 0.6, top3)), low3, r3, rect(-0.7, 0.7, r3, 5 * u).add(rect(-2, 2, -2 * u, -r3)));

  const over = q => q.rotate(180, 0, 0), same = q => q, parts = [
    { id: 'body', name: 'Body', qty: 1, color: 'a', solid: body, print: over, note: 'Prints on its face' },
    { id: 'marks', name: 'Plate with 60 marks', qty: 1, color: 'b', solid: plate, print: same },
    { id: 'back', name: 'Sliding back', qty: 1, color: 'b', solid: panel, print: same, note: 'Prints on its outside' },
    { id: 'hour', name: 'Hour hand', qty: 1, color: 'b', solid: hour(0), print: same, note: 'Use a brim' },
    { id: 'minute', name: 'Minute hand', qty: 1, color: 'b', solid: minute(0), print: same, note: 'Use a brim' },
    ...hours.slice(1).map((e, i) => ({ id: `hour${i + 1}`, name: `Spare hour hand, ${e < 0 ? 'narrow' : 'wide'} hole`, qty: 1, color: 'b', solid: hour(e), print: same, note: `${e < 0 ? 'One dot' : 'Two dots'} below. Use a brim` })),
    ...minutes.slice(1).map((e, i) => ({ id: `minute${i + 1}`, name: `Spare minute hand, ${e < 0 ? 'narrow' : 'wide'} hole`, qty: 1, color: 'b', solid: minute(e), print: same, note: `${e < 0 ? 'One dot' : 'Two dots'} below. Use a brim` })),
    { id: 'second', name: 'Second hand', qty: 1, color: 'c', solid: second, print: same, note: 'Use a brim' },
  ];

  // On the desk: the dial leans back 18 degrees
  const stand = new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: sin, z: cos }, { x: 0, y: -cos, z: sin }).setPosition(0, -base / 2 + h * sin, FEET + h * cos);
  const out = (k, y = 0) => [0, -cos * k + sin * y, sin * k + cos * y], turned = a => stand.clone().multiply(new Matrix4().makeRotationZ(-a * DEG)), still = () => stand;
  const inst = [
    { part: 'body', at: still, away: [0, 0, 0] },
    { part: 'marks', at: still, away: out(-75) },
    { part: 'back', at: () => stand.clone().multiply(seat), away: out(-155), shell: true },
    { part: 'hour', at: s => turned(s.h), away: out(30) },
    { part: 'minute', at: s => turned(s.m), away: out(55) },
    { part: 'second', at: s => turned(s.s), away: out(80) },
  ];
  const bought = [
    { kind: 'movement', ...MOVEMENT, len: p.screw, hourR: p.hourShaft / 2, minuteR: p.minuteShaft / 2, at: () => stand.clone().multiply(new Matrix4().makeTranslation(0, 0, -FACE - DISC)), away: out(-115) },
    { kind: 'nut', r: MOVEMENT.nutR, hole: MOVEMENT.thread, t: MOVEMENT.nut, at: still, away: out(12) },
    ...feet.map(([x, y]) => ({ kind: 'foot', r: 4, len: 2, at: () => new Matrix4().makeTranslation(x, y - base / 2, 0), away: [0, 0, 0] })),
  ];

  // The slider sets the time like the wheel on the movement does. Playing means: go back to the real time and stay there
  const DAY = 12 * 3600, two = n => String(Math.floor(n)).padStart(2, '0');
  const motion = { duration: DAY, start: 10 * 3600 + 8 * 60 + 37, step: 60, at: t => ({ h: t / 120, m: t / 10 % 360, s: t * 6 % 360 }),
    sync: () => { const n = new Date(); return (n.getHours() % 12) * 3600 + n.getMinutes() * 60 + n.getSeconds() + n.getMilliseconds() / 1000; },
    label: t => `${Math.floor(t / 3600) || 12}:${two(t / 60 % 60)}` };

  const f = v => v.toFixed(0);
  return { parts, inst, bought, dims: d, motion, inside: true, look: { assembled: [0.5, -1.25, 0.3], exploded: [1.25, -0.85, 0.5], inside: [-0.75, 1.2, 0.5] },
    shopping: [
      { name: '1 silent clock movement', detail: 'Continuous sweep, 56 × 56 × 16 mm, without hanger, with nut and hands. Shaft 16 mm long, 9 mm of it is thread. The version with a 10 mm shaft is probably too short', tr: 'askısız 16 mm akar sessiz saat mekanizması akrep yelkovan saniye', grams: 38 },
      { name: '1 AA battery', detail: 'A normal alkaline one, 1.5 V', tr: 'AA kalem pil', grams: 23 },
      { name: '4 clear rubber feet, 8 mm wide', detail: 'About 2 mm thick, self-adhesive', tr: '8 mm yapışkanlı silikon tampon', grams: 0.4 },
      { name: 'Super glue', detail: 'One drop, only for the second hand', tr: 'süper yapıştırıcı', grams: 0 },
    ],
    steps: [
      'Lay the body on its face on a soft cloth. Press the plate with the marks in from behind until all 60 marks fill their slots.',
      'Take the rubber ring off the movement. Push its shaft through from behind, battery side up. Put the brass washer on from the front and tighten the nut.',
      'Push the hour hand on so it points at 12, then the minute hand, also at 12. Press straight and gently, and leave a gap as thin as a bank card between them. Start with the hands without a dot. If one is loose, take the one with one dot below. If it is too tight, take the one with two dots.',
      'Cut both arms off the metal second hand that came with the movement. Glue its little round middle into the hollow of the yellow hand with one drop, and let it dry.',
      'Push the yellow hand on, again with a thin gap. Turn the wheel through 12 hours and check that no hand touches another. Then put the battery in and set the time.',
      'Slide the back up from below until it clicks. To take it off again, put a fingertip in the lowest holes and pull down.',
      'Stick the four rubber feet into their hollows.',
    ],
    facts: () => [
      ['Size', `${f(S)} × ${f(d.high + FEET)} × ${f(base)} mm`],
      ['Pieces', `${inst.length} printed, one nut, no screws`],
      ['Movement', 'Silent, 56 × 56 mm, one AA battery'],
      ['Side', 'Golden triangle, 36° at the top'],
      ['Module', `${u.toFixed(1).replace('.0', '')} mm, one twelfth of the front`],
    ] };
}
