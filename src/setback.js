// Art Deco desk clock: a skyscraper that steps back. Everything is counted in one module m (4 mm at the usual size):
// seen from the top the setbacks drop 1, 1, 2, 3, 5 and 8 m, the big ones go 3 m in, the wings stand 2 m behind each other.
// Four parts make the building: two pairs of wings, each on its own floor, stand inside each other, and the tower goes down between them on two rails.
import { Matrix4 } from 'three';
import { Manifold, CrossSection, cyl, poly, circle, union } from './kit.js';
import { rect, add2, pair } from './shapes.js';
import { MOVEMENT, HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, handSet, handInst, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';

export const setback = {
  id: 'setback', family: 'clock',
  title: 'Skyscraper clock', tab: 'Skyscraper',
  tagline: 'A small Art Deco tower for your desk. Its steps get bigger on the way down: 1, 1, 2, 3, 5, 8. The dial is a sun with rays.',
  colors: [['Tower and outer wings', '#efe6d2'], ['Rays and inner wings', '#1d2f4a'], ['Hands', '#d9542f']],
  palettes: [['Ivory', ['#efe6d2', '#1d2f4a', '#d9542f']], ['Jade', ['#1f2124', '#3f9b7d', '#ee6a50']], ['Midnight', ['#1f2f4a', '#c9a24a', '#efe8d8']]],
  params: [
    { key: 'size', label: 'Width', unit: 'mm', min: 132, max: 156, step: 6, value: 144, group: 'Shape' },
    { key: 'dial', label: 'Dial', options: [['rays', '24 rays'], ['minutes', 'Every minute']], value: 'rays', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Gökdelen biçimli masa saati',
    parts: { ...HAND_WORDS, tower: 'Kule gövdesi', rays: 'Işınlı kadran plakası', inner: 'İç kanatlar (arka duvarlı)', outer: 'Dış kanatlar (tabanlı)' },
    notes: ['Kule gövdesi, kadran yüzü tablaya bakacak şekilde basılıyor. En çok o yüz görünecek, bu yüzden temiz ve dokulu (textured) PEI tabla kullanın.', 'İki kanat parçası dik basılıyor ve yüksek. Oluklu yüzeyler düzgün çıksın diye yavaş basın.', 'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.', 'Akrep ve yelkovanların hepsini aynı anda basın, küçük parçalar arada soğusun.'],
    checks: () => ['Kadran plakasındaki bütün ışınlar, elle bastırınca kule gövdesinin yarıklarına oturmalı.', 'Kule gövdesi, iç kanatların arasına yukarıdan elle kaymalı ve sonunda hafif bir tık sesiyle oturmalı. İç kanatlar da dış kanatların arasına aynı şekilde girmeli.', HAND_CHECK],
  },
};

const FACE = 2, DISC = 1.2, WALL = FACE + DISC, SIDE = 2, SKIN = 2.4, PANEL = 2.6, BACK = 2;                       // front of the tower, plate with the rays, tower walls, wing sides, wing fronts, back
const STEP = 3, FEET = 2, RISE = 0.4, CUT = 0.6, TONGUE = 1.2, GAP = 0.2;                                          // height of a floor, rubber feet, raised middle of rays and piers, engraved lines, rails

export function setbackDims(p) {
  const m = p.size / 36, half = [6, 9, 12, 15, 18].map(k => k * m), high = [39, 37, 34, 29, 21].map(k => k * m), top = [[3 * m, 40 * m], [1.1 * m, 41 * m]];       // half widths and heights of the five masses
  return { m, half, high, top, back: 2 * m, porch: 1.5 * m, Z: 11 * m, D: 11 * m - BACK - GAP, C: 19.5 * m, lift: FEET + 2 * STEP };  // back: from one front to the next, porch: how far a floor reaches out in front, Z: whole depth, C: height of the dial
}

export function buildSetback(p) {
  const d = setbackDims(p), { m, half: [w0, w1, w2, w3, w4], high: [h0, h1, h2, h3, h4], top: crest, back: s, porch: t, Z, D, C } = d, gap = p.slide, rear2 = [Z - 2.7, Z - 1.4];          // rear2: the rail near the back
  // Tower and rays are drawn like every dial: x right, y up from the shaft, z out. The wings are drawn standing: x right, y to the back, z up from the foot of the tower
  const face = (cs, d0, d1) => cs.extrude(d1 - d0).translate(0, 0, -d1), up = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0), plan = (cs, z0, z1) => up(cs, z0, z1).rotate(-90, 0, 0).translate(0, -C, 0);
  const both = q => q.add(q.mirror([1, 0, 0]));
  const masses = i => [[w2, h2], [w1, h1], [w0, h0], ...crest].map(([w, h]) => rect(-w + i, w - i, i - C, h - i - C)), shape = i => add2(masses(i));

  // Dial: rays and three piers in the second color come up through slots in the front. Their middle stands one step higher
  const R = 10.25 * m, ring = 11.25 * m, lens = circle(R), ray = (r0, a, r1, b) => poly([[-a / 2, r0], [a / 2, r0], [b / 2 * (r1 + 1) / r1, r1 + 1], [-b / 2 * (r1 + 1) / r1, r1 + 1]]).intersect(lens), fan = (n, q, skip) => add2(Array.from({ length: n }, (_, i) => i).filter(i => !skip || i % skip).map(i => q.rotate(-360 / n * i)));
  const fine = p.dial === 'minutes', hours = fan(12, fine ? ray(5 * m, 2, R, 1.1 * m) : ray(5 * m, 2, R, 2 * m)), small = fine ? fan(60, ray(9.2 * m, 0.9, R, 1), 5) : fan(24, ray(7.5 * m, 1.2, R, 0.7 * m), 2);
  const piers = add2([-3, 0, 3].map(k => rect((k - 0.5) * m, (k + 0.5) * m, SIDE + 0.15 + gap - C, (k ? h0 : crest[1][1]) - SIDE - 0.15 - gap - C))).subtract(circle(ring));
  const pattern = hours.add(small).add(piers), spine = hours.add(piers).offset(-0.25 * m, 'Miter', 3);
  const rays = face(circle(R + 1.8).add(rect(-3.5 * m - 2, 3.5 * m + 2, SIDE + 0.2 - C, h0 - SIDE - 0.2 - C)).add(rect(-crest[0][0] + SIDE + 0.3, crest[0][0] - SIDE - 0.3, 0, crest[0][1] - SIDE - 0.2 - C)), FACE, WALL).add(face(pattern, 0, WALL)).add(face(spine, -RISE, WALL)).subtract(collarHole(-WALL - 1, -FACE))
    .add(face(add2([-3, 0, 3].flatMap(k => [9 - C, (k ? h0 : crest[1][1]) - 9 - C].flatMap(y => [-1, 1].map(a => circle(0.35).translate(k * m + a * (m / 2 + gap - 0.27), y))))), 0.7, FACE + 0.1));   // tiny ribs near the ends of the piers, out of sight in the slots: they keep the plate in place

  // Rails: the front of a wing ends in a tongue that runs in a groove of the mass in front of it. In the tower the groove has a 45 degree roof, because the tower prints on its face
  const railIn = pair(poly([[w2 + 4, s + 0.5], [w2 - TONGUE, s + 0.5], [w2 - TONGUE, s + PANEL - TONGUE], [w2 + 4, s + PANEL + 4]])), railOut = pair(rect(w3 - TONGUE, w3 + 1, 2 * s + 0.9, 2 * s + 2.2).add(rect(w3 - TONGUE, w3 + 1, ...rear2)));
  const lines = pair(rect(w0, w0 + 1.6, 0, h1 + 1).add(rect(w1, w1 + 1.6, 0, h2 + 1))).add(add2([-3, 0, 3].map(k => rect((k - 0.5) * m, (k + 0.5) * m, 0, h0 + 9))));               // every setback and pier goes on as a line down the back,
  const vee = both(union([[w0, h1], [w1, h2]].map(([x, h]) => plan(poly([[x - 1, -1], [x + 2.6, -1], [x + 0.8, 0.8]]), -1, h + 1)))).subtract(cyl(9, 10.75 * m).translate(0, 0, -4))   // and as a sharp groove down the front that runs into the ring round the dial
    .add(poly([[10.75 * m - 1.8, 1], [10.75 * m, -0.8], [10.75 * m + 1.8, 1]]).revolve(128));

  // Tower ------------------------------------------------------------------------------------------------------------------------------
  const shell = union(masses(0).map((q, i) => Manifold.hull([face(masses(1.2)[i], 0, 0.01), face(q, 1.2, D)])));
  const thick = both(plan(poly([[w2 - 2.9, FACE - 1], [w2, FACE - 1], [w2, s + 7], [w2 - SIDE, s + 7], [w2 - 2.9, s + 6]]), 0, h3 + 2));   // more plastic behind the grooves
  const hook = h1 - 4.4, bar = (pts, x0, x1) => both(poly(pts).extrude(x1 - x0).rotate(90, 0, 90).translate(x0, 0, 0));                          // the back wall of the inner wings clicks in here. bar: outline in (depth, height)
  const lug = bar([[D, h1 - 1], [D, h1 - 7.4], [D - 1.2, h1 - 7.4], [D - 7.6, h1 - 1]], w0 + 2, w1 - 1).transform(FLIP(C)), notch = bar([[D + 1, hook - 1.1], [D, hook - 1.1], [D - 0.75, hook], [D, hook + 1.1], [D + 1, hook + 1.1]], w0 + 3, w1 - 2).transform(FLIP(C));
  // Fine lines around the upper floors: they go on where the edges of the flutes end
  const mid = [4, 5, 6].map(k => k * m), trim = union(mid.map(y => face(shape(-1).intersect(rect(-99, 99, h3 - C, 200)), y - 0.7, y + 0.7).subtract(union(masses(0).flatMap((q, i) => [-0.7, 0.7].map(e => Manifold.hull([face(q, y + e - 0.005, y + e + 0.005), face(masses(0.7)[i], y - 0.005, y + 0.005)])))))));
  const tower = shell.subtract(face(shape(SIDE).add(rect(-m / 2 - 2 * gap, m / 2 + 2 * gap, -C + 9 * m, crest[1][1] - SIDE - C)), FACE, D + 1).subtract(thick).subtract(lug)).subtract(union([
    notch, face(pair(rect(w0 + 1, w1, -1 - C, SIDE + 0.5 - C)), D - 1, D + 1), plan(railIn.offset(gap, 'Miter', 3), -1, h3 + 0.2), plan(railIn.offset(gap + 0.4, 'Miter', 3), -1, 1.5),
    face(pattern.offset(gap, 'Miter', 2), -1, FACE + 0.5), shaftHole(-FACE - 1, 1), vee, trim]));

  // Wings ------------------------------------------------------------------------------------------------------------------------------
  const flute = CrossSection.circle(0.425 * m, 48).translate(0, 0.16 * m), along = (n, a, b) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));                     // about 3 mm wide and 1 mm deep, a little further from the corner so that it stays strong
  const inFront = (x0, y) => add2(along(3, x0 + 0.5 * m, x0 + 2.375 * m).map(x => flute.mirror([0, 1]).translate(x, y))), onSide = (x, y0, i, j) => add2(along(Math.round((Z - y0) / m), y0 + 0.625 * m, Z - 0.5 * m).slice(i, j).map(y => flute.rotate(-90).translate(x, y)));
  // One wing: fluted front, side, 45 degree gusset under its flat roof. x0 is the wall it leans on, x1 its own side, y0 its front
  const wing = (x0, x1, y0, top) => up(rect(x0 + gap, x1, y0, y0 + PANEL).add(rect(x1 - SKIN, x1, y0, Z)), -0.01, top).add(poly([[x0 + gap, top], [x1, top], [x1, top - 1.2 - (x1 - x0)], [x0 + gap, top - 1.2]]).extrude(Z - y0).rotate(90, 0, 0).translate(0, Z, 0));
  const floor = (list, z) => union(list.map(([w, y]) => poly([[y, z - STEP], [y, z - 0.6], [y + 0.6, z], [Z, z], [Z, z - STEP]]).extrude(2 * w).rotate(90, 0, 90).translate(-w, 0, 0)));

  const arch = pair(poly([[0, C - 31], [31, C - 31], [31, C + 26], [24, C + 33], [24, C + 37], [8, C + 53], [0, C + 53]]));           // window for battery and wheel. Its top climbs at 45 degrees, so it prints standing
  const rear = add2([rect(-w3, w3, -0.01, h3), rect(-w2 + 0.3, w2 - 0.3, 0, h2 - 0.3), rect(-w1 + 0.3, w1 - 0.3, 0, h1 - 0.3), ...[[w0, h0], ...crest].map(([w, h]) => rect(-w + 0.3, w - 0.3, 0, h - 0.3))]).subtract(arch);
  const upright = (cs, y0, y1) => cs.extrude(y1 - y0).rotate(90, 0, 0).translate(0, y1, 0);                                  // drawn in (x, height), from y0 to y1
  const click = bar([[Z - BACK + 0.5, hook - 0.95], [Z - BACK, hook - 0.95], [Z - BACK - 0.7, hook - 0.1], [Z - BACK - 0.7, hook + 0.1], [Z - BACK, hook + 0.95], [Z - BACK + 0.5, hook + 0.95]], w0 + 3.5, w1 - 2.5);
  const behind = rect(w3 - 4, w3, 2 * s - 0.6, 2 * s + 3.8).add(rect(w3 - 4.5, w3, Z - 4.5, Z));                              // more plastic behind the grooves for the outer wings
  const bumpAt = 30 - STEP, ridge = (x, k, y0, y1, z, tall) => poly([[x + 1, z - tall], [x, z - tall], [x - k, z], [x, z + tall], [x + 1, z + tall]]).extrude(y1 - y0).rotate(90, 0, 0).translate(0, y1, 0);
  const grooves = up(railOut.offset(gap, 'Miter', 3).add(pair(rect(w3 - TONGUE - 0.65, w3 + 1, 2 * s + 0.9 - gap, 2 * s + 2.2 + gap).add(rect(w3 - TONGUE - 0.65, w3 + 1, rear2[0] - gap, rear2[1] + gap)))), -STEP - 1, h4 + 0.2);
  // Low bar across each groove. A bump on the outer tongue snaps over it in the last millimetres
  const bars = both(union([[2 * s + 0.4, 2 * s + 2.7], [rear2[0] - 0.5, rear2[1] + 0.5]].map(([a, b]) => poly([[w3 - TONGUE - 1, bumpAt - 1.85], [w3 - TONGUE - 0.65, bumpAt - 1.85], [w3 - TONGUE - 0.1, bumpAt - 0.95], [w3 - TONGUE - 0.1, bumpAt - 0.85], [w3 - TONGUE - 0.65, bumpAt + 0.05], [w3 - TONGUE - 1, bumpAt + 0.05]]).extrude(b - a).rotate(90, 0, 0).translate(0, b, 0))));
  const inner = union([floor([[w3, s - t], [w2, -t]], 0), both(wing(w2, w3, s, h3)), up(railIn.intersect(rect(-w2 - 1, w2 + 1, 0, Z)), -0.01, h3), both(up(behind, -0.01, h4 + 2)), upright(rear, Z - BACK, Z), click])
    .subtract(union([grooves, both(up(inFront(w2, s), 0, h3 + 1)), both(up(onSide(w3, s, 0, 2), 0, h3 + 1)), both(up(onSide(w3, s, 2), h4 + 0.01, h3 + 1)), upright(lines.subtract(arch.offset(4, 'Miter', 2)), Z - CUT, Z + 1)])).add(bars);
  const outer = union([floor([[w4, 2 * s - 2 * t], [w3, s - 2 * t], [w2, -2 * t]], -STEP), both(up(rect(w3 + gap, w4, 2 * s, 2 * s + PANEL).add(rect(w4 - SKIN, w4, 2 * s, Z)).add(rect(w3 + gap, w4, rear2[0] - 0.2, Z)), -STEP - 0.01, h4)), both(wing(w3, w4, 2 * s, h4)), up(railOut, -STEP - 0.01, h4),
    ...[[2 * s + 0.9, 2 * s + 2.2], rear2].map(([a, b]) => both(ridge(w3 - TONGUE, 0.5, a, b, bumpAt, 0.9)))])
    .subtract(union([both(up(inFront(w3, 2 * s), -STEP, h4 + 1)), both(up(onSide(w4, 2 * s), -STEP, h4 + 1))]));

  // Hands: lances, stepped like the rays -------------------------------------------------------------------------------------------------
  const lance = (r0, a, b, r1) => { const q = r0 + (r1 - r0) * 0.5; return poly([[-a, r0], [a, r0], [b, q], [0.35, r1], [-0.35, r1], [-b, q]]); };
  const hourShape = lance(HUB.hour, 1.9, 1.1 * m, 7.6 * m), minuteShape = lance(HUB.minute, 1.5, 0.72 * m, R);
  // The counterweight of the second hand is a small tower with three steps. It ends where the rays begin, so nobody takes it for a hand
  const r0 = HUB.second, L = (5 * m - r0) / 3, floors = [0, 1, 2].map(i => [3 - i, r0 + i * L, r0 + (i + 1) * L]), unit = 1.2 * (R ** 2 - r0 ** 2) / floors.reduce((sum, [w, a, b]) => sum + w * (b ** 2 - a ** 2), 0);   // unit: width of one step that balances the long end
  const secondShape = add2([rect(-0.6, 0.6, r0, R), ...floors.map(([w, a, b]) => rect(-w * unit / 2, w * unit / 2, -b, -a + 0.01))]);
  const hands = handSet(p, { wall: WALL, gap: 1.2, hour: { shape: hourShape, color: 'c' }, minute: { shape: minuteShape, color: 'c' }, second: { shape: secondShape, color: 'c' } });
  for (const [k, q, r, i] of [['hour', hourShape, 9.4, 0], ['minute', minuteShape, 10.9, 1]]) for (const part of hands.parts.filter(x => x.id.startsWith(k))) part.solid = part.solid.subtract(q.offset(1, 'Miter', 2).subtract(q.offset(-0.9, 'Miter', 3)).subtract(circle(r)).extrude(1).translate(0, 0, hands.low[i] + 0.8));

  const same = q => q, y0 = t - Z / 2, stand = new Matrix4().makeTranslation(0, y0, d.lift + C).multiply(new Matrix4().makeRotationX(Math.PI / 2)), still = () => stand.clone(), UP = 62, out = k => [0, -k, UP], ground = () => new Matrix4().makeTranslation(0, y0, d.lift);
  const parts = [
    { id: 'tower', name: 'Tower', qty: 1, color: 'a', solid: tower, print: q => q.rotate(180, 0, 0), note: 'Prints on its face' },
    { id: 'outer', name: 'Outer wings with floor', qty: 1, color: 'a', solid: outer, print: same, note: 'Prints standing' },
    { id: 'rays', name: 'Plate with rays and piers', qty: 1, color: 'b', solid: rays, print: same },
    { id: 'inner', name: 'Inner wings with floor and back', qty: 1, color: 'b', solid: inner, print: same, note: 'Prints standing' },
    ...hands.parts,
  ];
  const feet = [[-w2 + 6, 6 - 2 * t], [w2 - 6, 6 - 2 * t], [-w4 + 7, Z - 6], [w4 - 7, Z - 6]], under = [0, 190, 0];
  const inst = [
    { part: 'tower', at: still, away: out(0) },
    { part: 'rays', at: still, away: out(-75) },
    { part: 'inner', at: ground, away: [0, 190, 62], shell: true },
    { part: 'outer', at: ground, away: under, shell: true },
    ...handInst(hands, stand, out),
  ];
  const bought = [...movementBought(p, WALL, stand, out, -125), ...feet.map(([x, y]) => ({ kind: 'foot', r: 4, len: FEET, at: () => new Matrix4().makeTranslation(x, y + y0, 0), away: under, shell: true }))];
  const f = v => v.toFixed(0), g = v => String(+v.toFixed(1));
  return { parts, inst, bought, dims: d, motion: clockMotion(), wall: WALL, inside: true, foot: [-w2 + 2, w2 - 2, y0 + 2 - 2 * t, y0 + Z - 2],
    look: { assembled: [0.62, -1.3, 0.42], exploded: [1.35, -0.85, 0.5], inside: [-0.75, 1.2, 0.5] },
    shopping: [BUY.movement, BUY.battery, { name: '4 clear rubber feet, 8 mm wide', detail: 'About 2 mm thick, self-adhesive', tr: '8x2 mm şeffaf yapışkanlı silikon tampon', grams: 0.4 }, BUY.glue],
    steps: [
      'Lay the tower on its face on a soft cloth. Press the plate with the rays in from behind until every ray fills its slot.',
      HAND_STEPS.movement,
      `Now lay the tower on its back, that is easier for the hands. ${HAND_STEPS.hands}`, HAND_STEPS.middle, HAND_STEPS.set,
      'Stick the four rubber feet under the floor of the outer wings, close to the corners. Put the inner wings between the outer wings from above, steps to the front. They slide down on rails and click.',
      'Hold the tower at its sides and let it slide down between the inner wings in the same way, until it clicks too. Battery and wheel stay in reach through the window in the back. To take the clock apart again, hold the wings and pull the tower up.',
    ],
    facts: () => [['Size', `${f(p.size)} × ${f(d.lift + crest[1][1])} × ${f(Z + Math.max(2 * t, hands.top))} mm`], ['Setbacks', `1, 1, 2, 3, 5 and 8 units of ${g(m)} mm`], ['Flutes', `${2 * (3 + 9 + 3 + 7)}, about ${g(m)} mm apart`], ['Pieces', `4 for the building, 3 hands${p.sizes === 'three' ? ', 4 spare hands' : ''}`], ['Movement', 'Silent, 56 × 56 mm, one AA battery']] };
}
// from (x, y to the back, z up) to the dial: x right, y up from the shaft, z out
const FLIP = C => new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 0, y: 1, z: 0 }).setPosition(0, -C, 0).elements;

export default { ...setback, build: buildSetback };
