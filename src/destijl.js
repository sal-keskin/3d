// De Stijl wall clock, built like a house: a white field, a grid of black bars, a second white plane and a red one float one behind the other at four depths.
// The bars run past each other at four heights. The two lines through the middle are missing, and the hands are these lines: at 12, 3, 6 and 9 o'clock the picture is complete.
// The fixed bars climb in steps just outside the reach of each hand, so there a hand and the next bar end at the same height and the line also closes when it is seen from the side.
// The white field carries a box behind it. Grid, second plane and red plane go over this box from behind, one click holds the planes and the nut of the movement holds the grid.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, union } from './kit.js';
import { rect, add2 } from './shapes.js';
import { HUB, HANDS, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HUB_WORDS, HAND_CHECK, MOVEMENT, handSet, handInst, movementBought, shaftHole, clockMotion } from './hands.js';
import { hook, middle } from './hang.js';
import { SHOP, SCREW, screwBought } from './extras.js';

export const destijl = {
  id: 'destijl', family: 'school', school: 'De Stijl, Netherlands, 1917 to 1931',
  title: 'Missing line', tab: 'Missing line',
  tagline: 'The two lines through the middle are missing. The hands are these lines, and at 12, 3, 6 and 9 o\'clock they complete the picture.',
  moment: { label: 'Complete the picture', at: 3 * 3600, from: 2.5 * 3600 },
  colors: [['Front field and L-shaped plane', '#f3efe4'], ['Bars and hands', '#1c1a1b'], ['Back plane, tips and second hand', '#d0281b']],
  palettes: [['Red', ['#f3efe4', '#1c1a1b', '#d0281b']], ['Blue', ['#f1efe8', '#17181c', '#1f57a8']], ['Yellow', ['#f2f0ea', '#1d1c1e', '#eeb211']]],
  params: [
    { key: 'size', label: 'Width', unit: 'mm', min: 176, max: 208, step: 8, value: 208, group: 'Shape' },
    { key: 'marks', label: 'Hour marks', options: [['on', 'With'], ['off', 'Without']], value: 'on', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Eksik çizgili duvar saati',
    parts: { ...HUB_WORDS, field: 'Ön plaka (arkası kutulu)', low: 'L biçimli plaka', grid: 'Izgara (çubuklu)', plane: 'Arka plaka (çerçeveli)', hour: ['Akrep göbeği (ince şeritli)', { layer: 0.12 }], minute: ['Yelkovan göbeği (ince şeritli)', { layer: 0.12 }], hourplate: ['Akrep çubuğu (dört kollu)', { layer: 0.12 }], minuteplate: ['Yelkovan çubuğu', { layer: 0.12 }], second: ['Saniye ibresi', { layer: 0.12 }] },
    notes: [
      'Ön plaka, L biçimli plaka ve arka plaka yüzüstü basılıyor, görünen yüzleri tablaya bakıyor. Temiz ve dokulu (textured) PEI tabla kullanın.',
      'Izgara sırtüstü basılıyor ve tablanın neredeyse tamamını kaplıyor. Tam ortaya yerleştirin.',
      'Üç tabla yetiyor. L biçimli plaka ön plakanın yanına, akrep ve yelkovan çubukları ızgaranın boşluklarına yerleşiyor.',
      'Ön plakanın arkasındaki sekiz ince tırnak kırılgan. Parçayı tabladan alırken onlardan tutmayın.',
      'Izgaranın iç kenarlarında ve göbeklerin ince şeritlerinde küçük çıkıntılar var. Parçaları onlar sıkı tutuyor, lütfen temizlemeyin.',
      'Akrep ve yelkovan göbeklerinin şeritleri çok ince. Tabla iyice soğuyunca bükmeden alın.',
      'Büyük parçaları iki karton arasında düz paketleyin. Izgaranın çubuk uçları boşta kalmasın.',
      'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.',
    ],
    checks: () => ['Ön plaka ızgaranın çubukları arasına elle bastırınca düz oturmalı.', 'Arka plakayı ön plakanın kutusuna tık sesine kadar itmeyin, geri çıkarmak zor.', 'Akrep ve yelkovan çubukları göbeklerinin üstüne elle, sıkıca geçmeli. Geri ayırırken ince şeritleri bükmeyin.', HAND_CHECK.replace('yelkovanların', 'yelkovan göbeklerinin')],
  },
};

const WHITE = 1.8, WALL = 3.2, DEEP = WALL + MOVEMENT.d + 2, LOW = -7.2, BACK = -13.4, PLANE = 2.2;             // white field, field and grid together (between movement and nut), distance to the wall, fronts of the second white plane and of the color plane, their thickness
const IN = MOVEMENT.w / 2 + 0.6, TOP = 45.8, SKIN = 1.6, X = IN + SKIN, Y0 = -X, Y1 = TOP + SKIN, AIR = 0.8;       // the box: room for the movement, higher at the top for the hook
const STUB = 1.4, GAP = 21, T = 1.8, STRIP = 0.8, EDGE = 0.4, CATCH = BACK - PLANE - 0.1;                        // lowest bars, half the gap in the middle, thickness of the hands, strip of the color part inside them, chamfer, where the click holds

// A bar or a plane: [x0, x1, y0, y1] from z0 to z1, with a fine chamfer around its front
const slab = ([x0, x1, y0, y1], z0, z1, c = EDGE) => Manifold.hull([[x0, y0, z0], [x1, y0, z0], [x0, y1, z0], [x1, y1, z0], [x0, y0, z1 - c], [x1, y0, z1 - c], [x0, y1, z1 - c], [x1, y1, z1 - c], [x0 + c, y0 + c, z1], [x1 - c, y0 + c, z1], [x0 + c, y1 - c, z1], [x1 - c, y1 - c, z1]]);
const grow = ([x0, x1, y0, y1], g) => [x0 - g, x1 + g, y0 - g, y1 + g], flat = list => add2(list.map(r => rect(...r))), block = (r, z0, z1) => slab(r, z0, z1, 0);

export function buildDestijl(p) {
  const f = p.size / 216, W = [7, 5, 3.6];                                                                        // widths of the bars stay the same in every size
  const same = q => q, over = q => q.rotate(180, 0, 0);
  const H = (y, x0, x1, w) => [x0 * f, x1 * f, y * f - w / 2, y * f + w / 2], V = (x, y0, y1, w) => [x * f - w / 2, x * f + w / 2, y0 * f, y1 * f], R = (...r) => r.map(v => v * f);
  const HR = 58 * f - W[0] / 2 - AIR - 0.07, TIP = 82 * f;                                                               // tips of the hour hand (it ends just before the thick upright bar) and of the minute hand
  // Four storeys: under the hour hand, level with it, just under the minute hand, level with it. Outside the reach of the hands some bars stand higher. Short threads leave less room for the third one
  const low1 = STUB + AIR, one = low1 + T, up = Math.min(2 + 0.6 * Math.max(0, p.screw - 10), p.screw - WALL + 4.8 - one - T - 2 * AIR), two = one + up, low2 = two + AIR, three = low2 + T;

  // Grid. [bar, height of its front] -------------------------------------------------------------------------------------------------
  const open = Math.hypot(HR, 2.5) + AIR, far = Math.hypot(TIP, 2.5) + AIR, long = [[H(-66, -104, 106, W[1]), 2.4], [H(88, -72, 106, W[2]), one], [V(-58, -107, 104, W[0]), two], [V(88, -82, 102, W[2]), two + 1.2], [V(-94, -46, 24, W[2]), three + 1.6]];
  const mid = [[[GAP, open + 1, -2.5, 2.5], STUB], [[open, 108 * f, -2.5, 2.5], one], [[-open - 1, -GAP, -2.5, 2.5], STUB], [[-108 * f, -58 * f, -2.5, 2.5], one], [[-2.5, 2.5, -open - 1, -GAP], STUB], [[-2.5, 2.5, -106 * f, -open], one], [[-2.5, 2.5, TIP - 2, far + 1], STUB], [[-2.5, 2.5, far, 108 * f], three]];
  const marks = p.marks === 'on' ? [V(44.5, 71.5, 88, 3.5), V(-44.5, 71.5, 88, 3.5), H(44.5, 71.5, 88, 3.5), H(-44.5, 71.5, 88, 3.5), V(-44.5, -82.5, -66, 3.5), H(-44.5, -82.5, -58, 3.5), H(44.5, -82.5, -58, 3.5)].map(r => [r, STUB + 0.4]) : [];
  const bars = [...long, ...mid, ...marks], five = V(44.5, -83, -71.5, 3.5), dark = R(28, 66, -102, -66);
  const fx0 = -58 * f + W[0] / 2 + p.slide, fx1 = 88 * f - W[2] / 2 - p.slide, fy0 = -66 * f + 2.5 + p.slide, fy1 = fx1, win = 58 * f, face = [[fx0, fx1, fy0, win], [fx0, win, fy0, fy1]];
  // Behind the edges of the white field every bar has a foot, so the field rests on it
  const tube = [-X, X, Y0, Y1], feet = flat(bars.map(([r]) => grow(r, 3.5))).intersect(flat(face)).subtract(rect(...grow(tube, 3.6))).subtract(rect(win - 4, 200, win - 4, 200));
  const B = 0.6, nubs = [[fx0 + 0.12 - B, fy0 * 0.62], [fx0 + 0.12 - B, win * 0.5], [fx1 - 0.12 + B, fy0 * 0.35], [fx1 - 0.12 + B, win * 0.45], [fx0 * 0.6, fy0 + 0.12 - B], [fx1 * 0.6, fy0 + 0.12 - B], [fx0 * 0.45, fy1 - 0.12 + B], [win * 0.45, fy1 - 0.12 + B]];          // thin ribs that hold the field without glue
  const grid = union([...bars.map(([r, z]) => slab(r, -WALL, z)), slab(dark, -WALL, -1), feet.extrude(WALL - WHITE - 0.05).translate(0, 0, -WALL), rect(-GAP - 1, GAP + 1, -GAP - 1, 17).extrude(WALL - WHITE - 0.05).translate(0, 0, -WALL), ...nubs.map(([x, y]) => cyl(WHITE - 0.5, B).add(cyl(0.3, B, B - 0.3).translate(0, 0, WHITE - 0.5)).translate(x, y, -WHITE - 0.06))])
    .subtract(union([cyl(4, MOVEMENT.collar[0] + 1).translate(0, 0, -WALL - 1), ...(marks.length ? [block(five, -WALL - 1, 1)] : [])]));

  // White field with the box for the movement behind it. It prints on its face --------------------------------------------------------------
  const arm = 2.5 + p.slide + 0.1, slot = r => block(grow(r, p.slide), -WHITE - 1, 1).add(Manifold.hull([[r, 0, -0.45], [r, 0.25, 0.01]].flatMap(([q, g, z]) => { const [a, b, c, d] = grow(q, p.slide + g); return [[a, c, z], [b, c, z], [a, d, z], [b, d, z]]; })));
  const sides = [[0, Y1, [-20, 20]], [-90, X, [-17, 17]], [180, X, [-17, 17]], [90, X, [-17, 17]]], bump = 0.45 + p.slide, tip = CATCH - 0.5 - 1.5 * bump;      // turn, distance and places of the eight tongues
  const around = fn => union(sides.flatMap(([a, d, at]) => at.map(c => fn(c, d).rotate(0, 0, a))));
  const tongue = (c, d) => { const pts = l => Manifold.hull(l.flatMap(([y, z]) => [[c - 4.5, y, z], [c + 4.5, y, z]]));
    return union([pts([[d - 1.2, -WHITE + 0.1], [d, -WHITE + 0.1], [d - 1.2, tip], [d, tip]]), pts([[d - SKIN, -WHITE + 0.1], [d, -WHITE + 0.1], [d - 1.2, -WHITE - 2.5], [d, -WHITE - 2.5]]), pts([[d - 0.5, CATCH], [d + bump, CATCH], [d + bump, CATCH - 0.5], [d, tip], [d - 0.5, tip]])]); };
  const L2 = Math.max(X + 3.5, 106 * f - 60), pegs = [[fx0 + 9, (fy0 + Y0) / 2 + 0.5], [fx1 * 0.72, (fy0 + Y0) / 2 + 0.5], [(L2 + fx1) / 2 + 2, 16 * f]], ring = [-X - 7, L2 + 6, Y0 - 7, Y1 + 7];          // left edge of the upright leg of the second white plane, pegs that carry this plane, frame of the color plane
  const shellOf = () => union([...face.map(r => slab(r, -WHITE, 0)),
    rect(...tube).subtract(rect(-IN, IN, -IN, TOP)).extrude(DEEP - WHITE + 0.1).translate(0, 0, -DEEP), block([-9, 9, IN, IN + SKIN], -WALL - 3, -WHITE + 0.1),
    rect(-X - 3, X, -X, Y1 + 3).subtract(rect(-X + 0.5, X, -X, Y1 - 0.5)).extrude(-BACK - WHITE + 0.1).translate(0, 0, BACK), block([-X, X, Y0 - 3, Y0 + 0.5], LOW, -WHITE + 0.1), block([-X - 1.5, -X + 0.5, 30, 34], -DEEP, BACK + 1)])
    .subtract(union([...[...mid, ...marks].map(([r]) => slot(r)), block([-60, 1 - IN, -arm, arm], -DEEP - 1, -WHITE), block([IN - 1, 60, -arm, arm], -DEEP - 1, -WHITE), block([-arm, arm, -60, 1 - IN], -DEEP - 1, -WHITE), around((c, d) => block([c - 5.7, c + 5.7, d - SKIN - 0.1, d + 3.1], -DEEP - 1, -WHITE)), shaftHole(-WHITE - 1, 1)]))
    .add(around(tongue)).add(union(pegs.map(([x, y]) => cyl(-LOW - WHITE + 0.1, 4.2).translate(x, y, LOW).add(cyl(PLANE + 1, 1.9, 2.5).translate(x, y, LOW - PLANE - 0.8)))));

  // Second white plane: an L that lies around the box, so it fits on the bed next to the field. The low walls on its back keep the color plane at its distance ----
  const LB = LOW - PLANE, lows = [R(-96, -12, -100, -30), [-13 * f, 78 * f, -66 * f, Y0 - 1], [L2, 78 * f, -66 * f, 34 * f], [L2, 88 * f, -24 * f, 34 * f], R(86, 106, -24, 34), ...(marks.length ? [[36 * f, 53 * f, -88 * f, -60 * f]] : [])];
  const low = union([...lows.map(r => slab(r, LB, LOW)), block([-26, 26, Y0 - 2.8, Y0 - 1], BACK + 0.1, LB + 0.1), block([L2, L2 + 1.8, -28, 30 * f], BACK + 0.1, LB + 0.1),
    ...[[-93 * f, 50 * f, -72 * f, -72 * f + 1.6], [-62 * f, -62 * f + 1.6, -97 * f, -34 * f], [76 * f, 76 * f + 1.6, -64 * f, 32 * f], [L2, 103 * f, 6 * f - 4, 6 * f - 2.4]].map(r => block(r, LB - 3, LB + 0.1))])
    .subtract(union([block([-X - 4, X + 1, Y0 - 1, 60], -30, 0), ...pegs.map(([x, y]) => cyl(20, 2.6 + p.slide).add(cyl(0.5, 2.6 + p.slide, 3.1 + p.slide).translate(0, 0, 19.5)).translate(x, y, LOW - 20))]));

  // Color plane: farthest back. Its frame goes over the box and clicks behind eight tongues. Its upper right corner ends behind the thick bar, so that no edge of it peeks out from the left or from the right -------------------------------------------------
  const plane = union([slab([-106 * f, -58 * f + W[0] / 2 - 4.4, 8 * f, 94 * f], BACK - PLANE, BACK), block(R(-61, -46, 8, 86), BACK - PLANE, BACK), block([-60 * f, -X - 2, 8 * f, ring[3]], BACK - PLANE, BACK), block(ring, BACK - PLANE, BACK),
    ...[[-103 * f, -X - 4, 42 * f, 42 * f + 1.6], [-84 * f, -84 * f + 1.6, 11 * f, 91 * f]].map(r => block(r, BACK - PLANE - 3, BACK - PLANE + 0.1))])
    .subtract(block(grow(tube, p.slide), -40, 0).add(block(grow(tube, p.slide + 0.2), BACK - 0.4, 0)).add(block(grow([-X - 1.5, -X + 1, 30, 34], p.slide), -40, 0)));
  const g = middle([shellOf(), grid, low, plane]), x = g.x * g.grams / (g.grams + 65), hang = hook({ deep: DEEP, x, print: 'down', wall: TOP }), white = shellOf().add(hang.plate).subtract(hang.cut);

  // Hands. Each is a black bar over a strip in the third color. The strip comes with the cone for the shaft and ends in the colored tip; the bar has a groove for it below and is pressed over the cone ---
  const Hx = GAP + 1, SQ = 9.7, tipH = 14 * f, tipM = 7 * f, strip = (len, t) => rect(-1.5, 1.5, 0, len - t + 1).add(rect(-2.5, 2.5, len - t, len)), hourC = strip(HR, tipH), minuteC = strip(TIP, tipM), fly = 68 * f, low3 = three + AIR;
  const hands = handSet(p, { wall: WALL, gap: low1, hour: { shape: hourC, color: 'c', bar: STRIP }, minute: { shape: minuteC, color: 'c', bar: STRIP, up: low2 - 2 * low1 - STRIP }, second: { shape: rect(-0.6, 0.6, HUB.second, fly), color: 'c', bar: 1, up: low3 - low2 - STRIP - low1 } });
  const cores = key => hands.parts.filter(q => new RegExp(`^${key}\\d?$`).test(q.id)), sizes = ['hour', 'minute'].map(key => cores(key).map(q => q.solid)), wide = (list, z) => Math.max(0, ...list.map(s => s.slice(z).intersect(circle(10.5)).bounds().max[0]));          // the thickest cone at the height z
  // Above the hour hand the minute cone is already narrower, so its rim can be cut smaller, and with it the black square in the middle
  const rimM = Math.max(6, wide(sizes[1], low2 + 1.1) + 0.5), ease = 0.1 + p.press; cores('minute').forEach((q, i) => { sizes[1][i] = q.solid = q.solid.subtract(cyl(2, 10.2).subtract(cyl(2, rimM)).translate(0, 0, low2 - 1)).add(block([-1.5, 1.5, rimM - 0.3, 10.4], low2, low2 + STRIP)); });
  const dress = (key, k, name, z, len, t, shape, arms, middle) => {
    for (const q of cores(key)) { q.solid = union([q.solid, slab([-2.5, 2.5, len - t, len], z, z + T), ...[0.3, 0.6, 0.9].flatMap(k => [-1, 1].map(s => cyl(STRIP, 0.5).translate(s * (1.1 + ease), 12 + (len - t - 12) * k, z)))]); q.name = q.name.replace('hand', 'cone with strip'); }
    const hs = Array.from({ length: 11 }, (_, i) => z + 0.02 + (T + 0.2) * i / 10), well = poly([[0, z - 1], [wide(sizes[k], hs[0]) + 0.05 + p.press, z - 1], ...hs.map((h, i) => [wide(sizes[k], Math.max(hs[0], h - 0.1)) + (i < 3 ? 0.05 : 0.15) + p.press, h]), [0, hs[10]]]).revolve(96);
    hands.parts.push({ id: `${key}plate`, name, qty: 1, color: 'b', solid: union([...arms.map(a => slab(a, z, z + T)), middle.translate(0, 0, z)]).subtract(union([shape.offset(ease, 'Miter', 2).extrude(STRIP + 0.06).translate(0, 0, z - 0.01), well])), print: over, note: 'Prints on its face' });
  };
  dress('hour', 0, 'Hour bar', low1, HR, tipH, hourC, [[-2.5, 2.5, -Hx, HR - tipH - 0.1], [-Hx, Hx, -2.5, 2.5]], cyl(T - EDGE, SQ).add(cyl(EDGE, SQ, SQ - EDGE).translate(0, 0, T - EDGE)));
  dress('minute', 1, 'Minute bar', low2, TIP, tipM, minuteC, [[-2.5, 2.5, -Hx, TIP - tipM - 0.1]], slab([-SQ, SQ, -SQ, SQ], 0, T));

  // Second hand: a thin line that grows out of a hollow block. The block hides the cone in the middle of the long bar, and it reaches a little farther to the other side, so it weighs as much as the line
  const second = hands.parts.find(q => q.id === 'second'), end = p.screw - WALL + MOVEMENT.minute[1], nose = end + 2, top = hands.top;
  const free = z => wide(sizes[1], z) + 0.6, zs = Array.from({ length: 12 }, (_, i) => low3 + (end - 0.05 - low3) * i / 11), pin = Math.max(3.4, free(end - 0.05));
  const inner = g => poly([[0, low3 - 1], [free(zs[0] - 0.5) + g, low3 - 1], ...zs.map(z => [Math.max(pin, free(z - 0.5)) + g, z]), [pin + g, end + 0.5], [pin + g, nose + (g && 0.9)], [0, nose + (g && 0.9)]]).revolve(64), hollow = inner(0), pipe = inner(0.85);
  const bw = Math.max(6.6, free(low3 + 0.5) + 0.85, wide(sizes[1], low2 + T - 0.1) + p.press + 0.25), fine = slab([-0.7, 0.7, 0, fly], low3, low3 + 1, 0.2);
  const made = t => { const b = [-bw, bw, -t, bw], box = slab(b, low3, top); return union([fine, box.subtract(block(grow(b, -0.85), low3 - 1, top - 1.1)), pipe.intersect(block(b, low3, top - 0.5))]).subtract(hollow); };
  let t0 = bw, t1 = 30; for (let i = 0; i < 14; i++) { const t = (t0 + t1) / 2; middle([made(t)]).y > 0 ? t0 = t : t1 = t; }
  second.solid = made(t0);

  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, 125), e = stand.elements, out = d => [e[8] * d, e[9] * d, e[10] * d], rest = () => stand.clone();
  const parts = [
    { id: 'field', name: 'Front field with box', qty: 1, color: 'a', solid: white.simplify(0.01), print: over, note: 'Prints on its face' },
    { id: 'low', name: 'L-shaped plane', qty: 1, color: 'a', solid: low.simplify(0.01), print: over, note: 'Prints on its face' },
    { id: 'grid', name: 'Grid of bars', qty: 1, color: 'b', solid: grid.simplify(0.01), print: same, note: 'Prints on its back' },
    { id: 'plane', name: 'Back plane with frame', qty: 1, color: 'c', solid: plane.simplify(0.01), print: over, note: 'Prints on its face' },
    ...hands.parts,
  ];
  const inst = [{ part: 'field', at: rest, away: [0, 0, 0] }, { part: 'grid', at: rest, away: out(-55) }, { part: 'low', at: rest, away: out(-100) }, { part: 'plane', at: rest, away: out(-145) }, ...handInst(hands, stand, out)];
  const bought = [...movementBought(p, WALL, stand, out, -200), screwBought(() => stand.clone().multiply(new Matrix4().makeTranslation(hang.x, hang.rest, -DEEP + SCREW.out)), out(-240))];
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, dims: { f, HR, TIP, one, two, three, low2, low3, open, far, hang, DEEP, CATCH, bump },
    look: { assembled: [0.3, -1.3, 0.14], exploded: [1.45, -0.8, 0.42], wall: DEEP },
    shopping: [BUY.movement, BUY.battery, SHOP.screw, BUY.glue],
    steps: [
      'Lay the grid on its flat back over two thick books, so that its middle is free. Put the front field on from above: its box goes down through the grid, its slots go over the bars. Press all around until it lies flat.',
      'Turn both over onto a folded towel. Lay the L-shaped plane around the box, with its ribs up, so that the three pegs go into its holes.',
      'Push the back plane with its frame over the box, also with its ribs up. It fits in one way only. Press close to the box until the eight tongues click. Now all the planes are held.',
      `The end of the box with the wide hole for the screw is the top. ${HAND_STEPS.movement}`,
      `Lay the clock on its back. ${p.sizes === 'three' ? HAND_STEPS.hubs : 'You do not need the metal hour and minute hands that came with the movement.'} The cone with the short strip goes on the thick shaft, the one with the long strip on the thin shaft.`,
      `${p.sizes === 'three' ? 'Take both cones off again and lay them' : 'Lay both cones'} on the table, flat side down. Press the hour bar, the one with four arms, over the cone with the short strip, and the minute bar over the cone with the long strip, until they lie flat. The strip disappears in the groove of the bar, and its tip closes the end. If a bar feels loose, a tiny drop of glue holds it.`,
      `Push the short hand on so that it points at 12, about ${low1.toFixed(0)} mm above the front field. Then push the long hand on, also at 12, about ${(low2 - one).toFixed(0)} mm above the short one. Both must lie exactly in the line of the fixed bars, and the tip of the long hand should be as high as the end of the bar in front of it. Press in the middle only.`,
      HAND_STEPS.middle,
      HAND_STEPS.set.replace('again with a thin gap', 'and leave a gap as thin as a bank card under it'),
      `Put the screw into the wall, ${hang.rest.toFixed(0)} mm above the place for the middle of the clock, and leave its head 3 mm out. Hold the clock flat on the wall so that the head goes into the wide hole above the movement, then let the clock slide down 6 mm. It finds the middle by itself.`,
      'For a new battery, or to set the time, lift the clock off the screw. The movement is open at the back.',
    ],
    facts: () => [['Size', `${p.size} × ${(215 * f).toFixed(0)} mm, ${(DEEP + top).toFixed(0)} mm deep with the hands`], ['Picture complete', 'At 12, 3, 6 and 9 o\'clock'], ['Pieces', p.sizes === 'three' ? '9 printed and 4 spare cones' : '9 printed'], ['Movement', 'Silent, 56 × 56 mm, one AA battery'], ['Hangs on', 'One screw behind the field']] };
}
export default { ...destijl, build: buildDestijl };
