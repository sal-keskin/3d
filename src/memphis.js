// Desk clock in the manner of Memphis, Milan: a mint front full of black squiggles, and one of them is alive. It is the second hand. In the middle of the
// pattern lies its empty bed, and because the squiggle looks the same after half a turn, it covers that bed twice a minute.
// Three parts make the clock, one for each color, and each brings its own foot. They go together in one straight line from behind: the black lines through
// the mint front, then the twelve coral marks through both. Small ribs on the marks hold everything, without glue.
// Shapes are drawn for a front 164 mm wide, x right, y up, the shaft at 0, 0, and scaled by f.
import { Matrix4 } from 'three';
import { Manifold, CrossSection, cyl, poly, circle, union } from './kit.js';
import { rect, add2 } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, handInst, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';

export const memphis = {
  id: 'memphis', family: 'school', school: 'Memphis, Milan, 1981 to 1987',
  title: 'Squiggle', tab: 'Squiggle',
  tagline: 'One of the squiggles is alive: it is the second hand. Twice a minute it floats over its own empty bed and the pattern is complete.',
  moment: { label: 'Fill the bed', at: 9 * 3600 + 600, from: 9 * 3600 + 575 },
  stage: ['#bcaaea', '#2a2350'],                                       // the page is mint, like this front, so the clock gets a lavender wall
  colors: [['Front and stair', '#57cdb8'], ['Squiggles and stripes', '#17161a'], ['Marks, hands, ball and column', '#ff5b4d']],
  palettes: [['Mint', ['#57cdb8', '#17161a', '#ff5b4d']], ['Lemon', ['#f7cd3b', '#1a1a20', '#2f6fd6']], ['Bubblegum', ['#f4a7c3', '#1d2450', '#f2b21c']]],
  params: [
    { key: 'line', label: 'Pattern', options: [['round', 'Squiggles'], ['zigzag', 'Zigzags']], value: 'round', group: 'Shape' },
    { key: 'size', label: 'Width of the front', unit: 'mm', min: 146, max: 164, step: 6, value: 164, group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Kıvrımlı masa saati',
    parts: { ...HAND_WORDS, hour: ['Akrep (çizgili)', { layer: 0.12 }], second: ['Saniye ibresi (kıvrımlı)', { layer: 0.12 }], cap: ['Küçük yarım top', { layer: 0.12 }], front: 'Ön yüz (merdiven ayaklı)', back: 'Desen plakası (taraklı)', ring: ['Halka (iki top, bir sütun)', { layer: 0.16 }] },
    notes: [
      'Ön yüz, görünen tarafı tablaya bakacak şekilde basılıyor. Temiz ve dokulu (textured) PEI tabla kullanın.',
      'Halka sırtüstü basılıyor. Toplar bu yönde desteksiz çıkıyor, dosyadaki yönü değiştirmeyin.',
      'Topların yüzü düzgün görünsün diye halkada ince katman (0,16 mm) istiyorum.',
      'Halkadaki 12 işaretin yanlarında küçük çıkıntılar var. Parçaları sıkı tutuyorlar, temizlemeyin.',
      'Ön yüzün ortasındaki kıvrımlı çukurun dibi kısa köprülerle basılıyor, destek istemiyor. Dipteki ince yarıklar desenin parçası, açık kalsın.',
      'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.',
      'Saniye ibresi çok ince. Tabla soğuyunca bükmeden alın, balonlu naylona sarıp düz paketleyin.',
      'Halkanın sütununda ve desen plakasında dörder ince levha var, üstlerine ağırlık gelmesin.',
    ],
    checks: () => ['Desen plakasındaki bütün kıvrımlar, elle bastırınca ön yüzün yarıklarına oturmalı.', 'Halkanın sütunundaki dört levha, desen plakasındaki tarağın dişleri arasına elle girmeli. Aralarda çapak kalmasın.', 'Halkayı ön yüze takıp denemeyin. İşaretlerin yanındaki küçük çıkıntılar yalnızca ilk takışta sıkı oturuyor.', 'Saniye ibresi masaya koyunca düz durmalı.', HAND_CHECK],
  },
};

const MINT = 1.8, BLACK = 1.4, WALL = MINT + BLACK, BACK = -WALL - MOVEMENT.d - 1.8;                                // front plate, plate with the lines, back edge of the ring: 1.8 mm behind the movement for its setting wheel
const PROUD = 0.4, MARK = 2, GAP = 1.2, DESK = -120, LINE = 5, BED = 1.8, SKIN = 1.35;                                          // the lines stand a little out of the front, the marks more; air under the hands; desk; width of a squiggle; depth of the bed; hidden walls, three printed lines
const FRONT = [[-82, 46, -82, 82], [-82, 58, -82, 70], [-82, 70, -82, 58], [-82, 82, -82, 46]], STAIR = [[-16, 23, -94.7], [-3, 23, -107.3], [10, 23, DESK]], TOP = -75.8;
const RING = 73, TUBE = 0.8, BALL = [70, 70, 12], FOOT = -50;
// The pattern: [number of bends, angle, x, y]
const LAY = [[2, 75, -74, -61], [2, 135, 72, -53], [2, 30, -40, -3], [2, 15, 40, 14], [2, 90, -85, 69], [2, 90, -84, -25], [1, 20, 50, 66], [2, 135, 86, 37], [2, 135, -86, 28], [1, 173, 27, -88], [1, 11, -23, -72], [1, 30, 13, 85], [1, 14, -32, 33], [1, 30, 28, -22]];
const at = (a, r) => [Math.sin(a * Math.PI / 180) * r, Math.cos(a * Math.PI / 180) * r];

// One wave for all, cut off flat at a bend. Only the length changes. n = 3 is the living one
function wave(n, w, kind) {
  const E = (n + 0.5) * 15, k = Math.PI / 15, L = [], R = [];
  if (kind === 'zigzag') { const A = 6.2, q = w / 2 * Math.hypot(1, A / 7.5), pts = [-E, ...Array.from({ length: 2 * n }, (_, i) => -E + 15 * (i + 1)), E].map((y, i) => [A * (i + n & 1 ? 1 : -1), y]); return poly([...pts.map(([x, y]) => [x - q, y]), ...pts.reverse().map(([x, y]) => [x + q, y])]); }
  for (let i = 0, N = (2 * n + 1) * 12; i <= N; i++) { const y = -E + 2 * E * i / N, x = 6.6 * Math.sin(k * y), d = 6.6 * k * Math.cos(k * y), q = w / 2 / Math.hypot(1, d); L.push([x - q, y + q * d]); R.unshift([x + q, y - q * d]); }
  return poly([...L, ...R]);
}

export function buildMemphis(p) {
  const f = p.size / 164, s = cs => cs.scale(f), desk = DESK * f, T = p.screw - WALL, squiggle = (n, more = 0) => s(wave(n, LINE + more / f, p.line));
  const lift = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0);
  const slab = (list, z0, z1, c, dx = 0, dy = 0) => union(list.map(([x0, x1, y0, y1]) => { const q = s(rect(x0, x1, y0, y1)).translate(dx, dy); return Manifold.hull([lift(q, z0, z1 - c), lift(q.offset(-c, 'Miter', 3), z1 - 0.01, z1)]); }));
  const box2 = list => s(add2(list.map(r => rect(...r))));
  // A ball that prints with its back down: below its widest place it goes on as a 45 degree cone
  const ball = (r, x, y, z) => Manifold.sphere(r, 96).add(cyl(r * Math.SQRT1_2, 0.05, r * Math.SQRT1_2).translate(0, 0, -r * Math.SQRT2)).translate(x, y, z);
  // Hollow from behind, closed by a 45 degree roof
  const pocket = (cs, half, top) => Manifold.hull([lift(cs, BACK - 1, top - half), lift(cs.offset(-half + 0.1, 'Miter', 3), top - 0.02, top)]);

  // Front with the stair, prints on its face ---------------------------------------------------------------------------------------
  const face = box2(FRONT), stairs = STAIR.map(([x0, x1, y0]) => [x0, x1, y0 === DESK ? y0 + 0.25 / f : y0, TOP]), step = box2(stairs), deep = -48 * f;      // the stair ends 0.25 mm above the desk: the clock stands on ball and column and cannot rock
  const pegs = Array.from({ length: 12 }, (_, i) => i), peg = i => i % 3 ? s(circle(3.8).translate(...at(i * 30, RING))) : s(rect(-3.6, 3.6, RING - 6, RING + 6).rotate(-i * 30)), marks = add2(pegs.map(peg));
  const live = squiggle(3), bed = squiggle(3, 1.2).subtract(circle(9.6)), sunk = bed.offset(-1.35, 'Miter', 2), [bx, by, br] = BALL.map(v => v * f);
  const pattern = add2(LAY.map(([n, a, x, y]) => squiggle(n).rotate(a).translate(x * f, y * f))).intersect(face).subtract(s(rect(-18.4, 25.4, -99, TOP + 2.4))).decompose().filter(c => c.area() > 60).reduce((a, b) => a.add(b));
  const through = cs => lift(cs.offset(p.slide, 'Miter', 2), -MINT - 1, 1).add(lift(cs.offset(p.slide + 0.2, 'Miter', 2), -0.4, 1));       // the face lies on the print bed: 0.2 mm wider where the first layers spread
  // The bed is a trough: its sides run together, so the squiggle is wider than the floor. Slits in the floor show the plate behind, the empty bed looks like a shadow.
  // They go from side to side, so every bar between them is one straight bridge that lies on both banks
  const trough = union(Array.from({ length: 9 }, (_, i) => lift(bed.offset(-0.15 * i, 'Miter', 2), -0.2 * (i + 1), i ? -0.2 * i : 1)));
  const hatch = lift(add2(Array.from({ length: 51 }, (_, i) => (i - 25) * 2.4).filter(y => Math.abs(y) > 11.5 && Math.abs(y) < 52.5 * f - 1.9).map(y => rect(-20, 20, y - 0.5, y + 0.5))).intersect(sunk), -4, -1);
  const front = union([slab([...FRONT, ...stairs.map(([a, b, c]) => [a, b, c, -70])], -MINT, 0, 0.7), lift(step.subtract(step.offset(-SKIN, 'Miter', 3)), deep, -MINT + 0.1), lift(bed.offset(1.2, 'Miter', 2), -BED - 0.6, -MINT + 0.1)])
    .subtract(union([through(pattern), through(marks), trough, hatch, shaftHole(-MINT - 1, 1), lift(circle(br + 0.3).translate(bx, by), -MINT - 1, 1), lift(s(rect(-4.4, 4.4, -80, -70)), -99, -MINT - 0.01)]));   // the last one is the way in for the mark at 6

  const rf = 19 * f, fx = FOOT * f, fy = desk + rf - 1.5, fz = 13 * f;                                                // the ball under the clock: reaches up into a notch of the black edge, which it hides, and is cut 1.5 mm flat below
  // Black plate: moved like a shadow. Its lines come up through the front, and below hangs the comb that makes the stripes of the column --------
  const edge = (y, x) => [x + (-82 - y) * 12 / 38, y], para = (y0, y1, x0 = 40, x1 = 66) => s(poly([edge(y0, x0), edge(y0, x1), edge(y1, x1), edge(y1, x0)])), tip = 32.5 * f, H = 4.75;
  const column = (x0, x1) => Manifold.hull([lift(para(DESK, -82, x0, x1), BACK, tip - 0.8), lift(para(DESK, -82, x0, x1).offset(-0.8, 'Miter', 3), tip - 0.01, tip)]);
  const comb = union([...[1, 3, 5, 7].map(i => lift(i === 7 ? para(-87, -82.3, 40, 68.2) : para(DESK + i * H, DESK + i * H + H, 40, 68.2), -WALL, 99)), lift(para(DESK + 0.3 / f, -82.3, 66, 68.2), -WALL, 99)]).intersect(column(40, 68.2));
  const hollow = (y0, y1, x1) => { const q = para(y0 + SKIN / f, y1 - SKIN / f, 41.5, x1), half = (y1 - y0) * f / 2 - SKIN - 0.1; return Manifold.hull([lift(q, BACK - 1, tip - 1.6 - half), lift(q.offset(-half, 'Miter', 3), tip - 1.61, tip - 1.6)]); }, gap = p.slide / f, level = i => [DESK + i * H + (i ? gap : 0), (i === 6 ? -87 : DESK + i * H + H) - gap];      // all plates of the column are hollow from behind: solid they would weigh 15 g more
  const back = union([slab(FRONT, -WALL, -MINT, 0.4, 5 * f, -5 * f), lift(face.offset(-0.6, 'Miter', 3), -WALL, -MINT)])
    .subtract(union([lift(step.offset(0.3, 'Miter', 3).add(s(rect(-16, 23, -99, TOP)).offset(0.3, 'Miter', 3)), -WALL - 1, 0), lift(circle(br + 0.3).translate(bx, by), -WALL - 1, 0), lift(marks.offset(p.slide + 0.3, 'Miter', 2), -WALL - 1, 0), lift(bed.offset(1.4, 'Miter', 2), -WALL + 0.6, 0), lift(circle(rf + 0.4).translate(fx, fy), -WALL - 1, 0), collarHole(-WALL - 1, 0)]))
    .add(lift(pattern, -WALL, PROUD)).add(comb).subtract(union([...[1, 3, 5].map(i => hollow(DESK + i * H, DESK + i * H + H, 66.4)), hollow(-87, -82.3, 66.4)]));

  // Ring with the twelve marks, two balls and the column, prints with its back down ------------------------------------------------------
  const R = RING * f, tube = circle(R + TUBE).subtract(circle(R - TUBE)), hub = MOVEMENT.w / 2 + 0.35, out = circle(R);
  const hold = p.slide + 0.15 - 0.5;                     // crush ribs: they stand 0.15 mm into the plastic of the front
  const mark = i => { const a = -i * 30, r = 3.8 * f, w = 3.6 * f, h = 6 * f, root = (t, d) => lift(rect(-t, t, R - TUBE, R + TUBE).rotate(a), -WALL - d - 0.01, -WALL - d), q = peg(i);
    const ribs = i % 3 ? [0, 120, 240].map(b => circle(0.5).translate(0, r + hold).rotate(b).translate(...at(i * 30, R))) : [1, -1].map(k => circle(0.5).translate(k * (w + hold), R).rotate(a));
    return union([Manifold.hull([lift(q, -WALL - 0.01, -WALL), root(i % 3 ? r * 0.7 : w, (i % 3 ? r : h) - TUBE)]), lift(add2(ribs), -WALL, -0.5),
      i % 3 ? lift(q, -WALL, 0.01).add(Manifold.sphere(1, 48).scale([r, r, MARK]).translate(...at(i * 30, R), 0)) : Manifold.hull([lift(q, -WALL, MARK - 0.7), lift(q.offset(-0.7, 'Miter', 3), MARK - 0.01, MARK)])]); };
  const leg = 6.7 * f;
  const arm = s(poly([[40, -83], [66, -83], [60, -40], [44, -50]])).subtract(out), post = rect(fx - leg, fx + leg, desk, -40 * f).subtract(out);
  const ring = union([lift(tube, BACK, -WALL), ...[0, 90, 180, 270].map(a => lift(add2([rect(-0.8, 0.8, hub, R), rect(-6, 6, hub, hub + 1.6)]).rotate(a), BACK, -WALL - 0.1)), ...pegs.map(mark),
    lift(post, BACK, -WALL - 0.1).subtract(pocket(rect(fx - leg + 2, fx + leg - 2, desk + 2, -66 * f), leg - 2, -WALL - 2)), ball(rf, fx, fy, fz).trimByPlane([0, 1, 0], desk).trimByPlane([0, 0, 1], BACK),
    lift(arm, BACK, -WALL - 0.1), column(40, 66).intersect(lift(s(rect(0, 99, DESK, -82)), BACK, -WALL - 0.1)), ...[0, 2, 4, 6].map(i => column(40, 66 - gap).intersect(lift(para(...level(i), 30, 80), -WALL - 0.2, 99))),
    lift(rect(-4 * f, 4 * f, R, Math.hypot(bx, by)).rotate(-45).add(circle(4 * f).translate(bx, by)), BACK, -WALL - 0.1), ball(br, bx, by, 1)])
    .subtract(union([0, 2, 4, 6].flatMap(i => { const [y0, y1] = level(i), w = SKIN / f, web = k => DESK + (k + 0.5) * H, low = i ? web(i - 1) + w / 2 : y0 + w, high = i < 6 ? web(i + 1) - w / 2 : -84, end = -WALL - 1.6, slope = Math.max(y0 + w - low, high - y1 + w) * f;      // wide chambers behind, each runs together at 45 degrees into the hollow of its plate
      return [hollow(y0, y1, 64.4 - gap), Manifold.hull([lift(para(low, high, 41.5, 64.4 - gap), BACK - 1, end - slope), lift(para(y0 + w, y1 - w, 41.5, 64.4 - gap), end - 0.01, end)])]; })));

  // Hands -----------------------------------------------------------------------------------------------------------------------------
  const cone = poly([[-15, -4], [15, -4], [0, 52]]), half = circle(15).intersect(rect(-20, 20, -20, 0)).translate(0, -4), DOT = 62 * f, rd = 6.4 * f;
  const hands = handSet(p, { wall: WALL, gap: GAP, hour: { shape: s(cone.add(half)).subtract(circle(HUB.hour)), color: 'c' }, second: null,
    minute: { shape: s(add2([rect(-2.6, 2.6, -22, 62), rect(-6, 6, -28, -18), circle(6.4).translate(0, 62)])).subtract(circle(HUB.minute)), color: 'c' } }), [low1, low2, low3] = hands.low, BAR = 1.2;
  for (const q of hands.parts) if (/^minute/.test(q.id)) { const dome = (r, h) => Manifold.sphere(1, 64).scale([r, r, h]).trimByPlane([0, 0, 1], 0).translate(0, DOT, low2); q.solid = q.solid.add(dome(rd, rd)).subtract(dome(rd - 1.1, rd - 1.1).subtract(cyl(0.01, 1))); }
  // The squiggle lies low over the minute hand, climbs over the cone in the middle like a bridge and carries the ball. Under the ball sits the round middle of the metal second hand
  const top = T + MOVEMENT.minute[1] + 2, flat = 1, under = top - 1.4, RB = 4.2, tall = low3 + flat;
  let steep = 9; for (const q of hands.parts) if (/^minute/.test(q.id)) for (let z = low3 - 0.6; z < under; z += 0.25) { const c = q.solid.slice(z).intersect(circle(HUB.minute + 1.2)); if (c.isEmpty()) continue; const r = c.bounds().max[0] + 0.68; if (r > RB) steep = Math.min(steep, (under - z) / (r - RB)); }
  const bow = z => RB + (under - z) / steep, wide = 0.9 * Math.hypot(1, 1 / steep), plan = live.add(CrossSection.hull([circle(4.6), live.intersect(circle(7.4)).subtract(circle(6.4))]));
  const inner = poly([[0, low3 - 1], [bow(low3 - 1), low3 - 1], [RB, under], [3.4, under + 0.5], [0, under + 0.5]]).revolve(96), shell = poly([[bow(low3), low3], [bow(low3) + wide, low3], [RB + wide, under], [RB + wide, top - 0.5], [0, top - 0.5], [0, under], [RB, under]]).revolve(96);
  const lines = union([15, 20, 25, 30, 35, 40].map(y => poly([[y * f - 0.55, 0.01], [y * f, -0.55], [y * f + 0.55, 0.01]]).extrude(40).rotate(90, 0, 90).translate(-20, 0, low1 + BAR)));                // stripes like on the column, cut into the hour hand
  for (const q of hands.parts) if (/^hour/.test(q.id)) q.solid = q.solid.subtract(lines);
  const second = union([lift(live, low3, tall), shell.intersect(lift(plan, low3, top)), lift(circle(4.5), top - 1, top)]).subtract(inner).subtract(cyl(20, 3.4).translate(0, 0, under - 1));
  const cap = Manifold.sphere(1, 64).scale([6, 6, 3.8]).trimByPlane([0, 0, 1], 0).translate(0, 0, top - 0.5).subtract(cyl(0.5 + 0.01, 4.55 + p.press).translate(0, 0, top - 0.51));
  const same = q => q;
  hands.parts.splice(2, 0, { id: 'second', name: 'Second hand', qty: 1, color: 'b', solid: second, print: same, note: 'Use a brim' }, { id: 'cap', name: 'Ball for the middle', qty: 1, color: 'c', solid: cap, print: same });

  const sole = Math.sqrt(rf ** 2 - (rf - 1.5) ** 2), front0 = fz + sole + (tip - 0.8 - fz - sole) * -fx / (52 * f - fx);        // what stands on the desk: the flat of the ball, the column and behind them the stair. front0: the line from ball to column right below the shaft
  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, -desk), still = () => stand.clone(), away = k => [0, -k, 0];
  const parts = [
    { id: 'front', name: 'Front with stair', qty: 1, color: 'a', solid: front, print: q => q.rotate(180, 0, 0), note: 'Prints on its face' },
    { id: 'back', name: 'Plate with squiggles', qty: 1, color: 'b', solid: back, print: same },
    { id: 'ring', name: 'Ring with marks, balls and column', qty: 1, color: 'c', solid: ring, print: same, note: 'Prints on its back' },
    ...hands.parts,
  ];
  const inst = [{ part: 'front', at: still, away: away(0) }, { part: 'back', at: still, away: away(-70) }, { part: 'ring', at: still, away: away(-140) }, ...handInst(hands, stand, away)];
  inst.push({ ...inst.find(i => i.part === 'second'), part: 'cap', away: away(105) });
  const bought = movementBought(p, WALL, stand, away, -215);
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, foot: [fx - sole, 78 * f, -front0, -deep],
    dims: { f, low: hands.low, top, steep, desk, BACK, live, bed, sunk },
    look: { assembled: [0.1, -1.3, 0.07], exploded: [1.35, -0.85, 0.45] },
    shopping: [BUY.movement, BUY.battery, { ...BUY.glue, detail: 'Two small drops, only for the squiggle' }],
    steps: [
      'Lay the ring on its back at the edge of a table, so that its two feet, the big ball and the column, stick out over the edge. Put the plate with the squiggles on it from above, squiggles up. The marks go through its holes, and the plates of the column slide into each other.',
      'Put the front on from above, with the stair pointing down past the edge of the table. Press it down with both hands next to every mark, until it lies flat and all squiggles stand in their slots. Small ribs on the marks hold it without glue.',
      `${HAND_STEPS.movement} Four small pads on the ring keep the movement straight.`,
      `Stand the clock on its feet and hold it from behind with one hand. ${p.sizes === 'three' ? HAND_STEPS.hands : HAND_STEPS.hands.split(' Start with')[0]}`,
      'The loose squiggle is the second hand. In its middle stands a low ring. Put a little glue on it and press the small ball on, flat side down. Let it dry.',
      'Cut both arms off the metal second hand that came with the movement. Turn the squiggle over and glue the little round middle into the hole under the ball with one drop. Let it dry.',
      HAND_STEPS.set,
      'Now set the trick. Wait until the squiggle lies over its bed. In this moment turn the wheel a tiny bit, so that the minute hand points exactly at one of the marks.',
      'For a new battery, or to set the time, turn the clock around. The back is open.',
    ],
    facts: () => [['Size', `${(169 * f).toFixed(0)} × ${(202 * f).toFixed(0)} mm, ${(tip - deep).toFixed(0)} mm deep with the feet`], ['Pieces', p.sizes === 'three' ? '7 printed and 4 spare hands' : '7 printed'], ['Full bed', '120 times an hour'], ['Movement', 'Silent, 56 × 56 mm, one AA battery'], ['Stands on', 'A ball, a stair and a column']] };
}
export default { ...memphis, build: buildMemphis };
