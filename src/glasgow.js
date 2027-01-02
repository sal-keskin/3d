// Glasgow School wall clock, tall like the back of a high chair. The twelve hours are domino stones, their dots are holes in a thin black panel over an ivory plate.
// The hour hand is a red sector that turns unseen between the two: on every full hour it covers all dots of one stone and no dot of any other.
// The body is taller than a print bed, because at 210 mm the dots would shrink to 2.5 mm and get dark. It is cut under the lower crossbar, where the slats begin anyway.
// The ivory back is the spine: two legs of it stand in the posts of the lower half.
// Order: movement and hour hand on the back. Frame on its face, panel into it, back into both from behind (four clicks). Then the foot piece onto the legs (two clicks) and the hands in front.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, box, union, sideY } from './kit.js';
import { rect, add2 } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, turned, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { SHOP, SCREW, screwBought } from './extras.js';
import { hook, seat } from './hang.js';

const FINE = { layer: 0.12 };
export const glasgow = {
  id: 'glasgow', family: 'school', school: 'Glasgow School, around 1900',
  title: 'Domino', tab: 'Domino',
  tagline: 'Twelve domino stones are the hours. A hidden hand turns behind them, and on the hour all dots of one stone are red.',
  moment: { label: 'Turn a stone red', at: 9 * 3600, from: 8 * 3600 },
  colors: [['Frame, panel and cap', '#1e1a1b'], ['Dots, squares and hands', '#f3e9d2'], ['Hidden hour hand', '#e02f1e']],
  palettes: [['Ebony', ['#1e1a1b', '#f3e9d2', '#e02f1e']], ['White room', ['#f3e9d2', '#1e1a1b', '#e02f1e']], ['Bottle green', ['#17492c', '#f3efe3', '#ee5a1e']]],
  params: [
    { key: 'light', label: 'Light squares in the lattice', options: [['pair', 'Six in the middle'], ['steps', 'Twelve in steps']], value: 'pair', group: 'Shape' },
    { key: 'ring', label: 'Small squares around the hands', options: [['all', 'Every minute'], ['hours', 'Twelve']], value: 'all', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Domino taşlı duvar saati',
    parts: { ...HAND_WORDS, frame: 'Dış çerçeve (iki direkli)', panel: 'Ön plaka (domino taşlı, kafesli)', base: 'Alt parça (çubuklu)', back: 'Arka plaka (iki bacaklı)', hour: ['Akrep (geniş dilim)', FINE], second: ['Saniye ibresinin külahı', FINE], secondplate: ['Saniye ibresi', FINE] },
    notes: [
      'Dış çerçeve, ön plaka, alt parça ve arka plaka dosyadaki yönde basılacak. Ön yüzleri tablaya bakıyor. Temiz ve dokulu (textured) PEI tabla kullanın.',
      'Ön plakanın zemininde ince dikey oluklar, her taşın çevresinde de bir oluk var. İlk katmanı yavaş basın, olukların ve yuvarlak deliklerin kenarı temiz çıksın.',
      'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.',
      'Akrep 0,8 mm kalınlığında geniş bir dilim. Tabla soğuyunca bükmeden alın, kenarında çapak kalmasın.',
      'Yelkovan ince bir merdivene benziyor. Aralarını temizlerken çıtaları kırmayın.',
      'Büyük parçaları iki karton arasında düz paketleyin. Arka plakanın iki bacağı ve alt parçanın çubukları boşta kalmasın.',
    ],
    checks: () => ['Domino noktalarında ve küçük kare deliklerde iplik veya çapak kalmasın. Saat bu deliklerden okunuyor.', 'Akrep düz olmalı, masaya koyunca hiçbir yeri havada kalmamalı.', 'Alt parça, arka plakanın iki bacağına elle geçmeli. Çerçeveyle arka plakayı birbirine bastırıp denemeyin, tık diye oturuyor ve zor ayrılıyor.', 'Çubuklardaki küçük kare delikler tasarımın parçası, arkaları boş.', HAND_CHECK],
  },
};

const DEG = Math.PI / 180, at = (a, r) => [r * Math.sin(a * DEG), r * Math.cos(a * DEG)];
// Depth, counted from the front of the ivory plate: 0.8 mm of air, the red sector, 0.8 mm of air, the panel. Every tenth here makes the dots darker
const AIR = 0.8, RED = 0.8, SKIN = 1.4, BACKSIDE = 2 * AIR + RED, P = BACKSIDE + SKIN, F = P + 3, WALL = 3, DEEP = WALL + MOVEMENT.d + 1.5, END = 3 - DEEP, PLATE = 1.4;   // P: front of the panel, F: front of the frame, END: where the sides stop, 3 mm from the wall
const IN = 66, SIDE = 72.9, OUT = 74.5, TOP = 125.5, LOW = -138, JOINT = -75, REACH = 72;                            // posts from IN to OUT, their outer wall starts at SIDE; the cut; how far the red sector reaches
// The stones. At 3 and 9 they stand a little further out than at 12 and 6: then a sector of 30 degrees covers every dot of a stone and none of its neighbours
const TW = 7.5, TH = 13.4, DOT = 1.6, QX = 4.5, QY = 4, FIRST = 2.75, LINE = 0.6, BEVEL = 0.7, MOAT = 1.3;
export const spot = k => { const a = (k % 12) * 30 * DEG, s = Math.sin(a), c = Math.cos(a), q = Math.abs(s) > Math.abs(c) ? 52.4 / Math.abs(s) : 50 / Math.abs(c); return [s * q, c * q]; };
const PIPS = [[], [[0, 0]], [[-1, 1], [1, -1]], [[-1, 1], [0, 0], [1, -1]], [[-1, 1], [1, 1], [-1, -1], [1, -1]], [[-1, 1], [1, 1], [-1, -1], [1, -1], [0, 0]], [[-1, 1], [1, 1], [-1, -1], [1, -1], [-1, 0], [1, 0]]];
const hours = Array.from({ length: 12 }, (_, i) => i + 1), spots = () => hours.map(spot), dots = hours.flatMap(k => { const [x, y] = spot(k), up = Math.ceil(k / 2), m = FIRST + QY; return [[up, 1], [k - up, -1]].flatMap(([n, s]) => PIPS[n].map(([u, v]) => [x + u * QX, y + s * m + v * QY])); });
const G = 13.2, CELL = 4.9, rows = [0, 1, 2].map(j => 80.3 + j * G), columns = Array.from({ length: 10 }, (_, i) => (i - 4.5) * G);

const slab = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0), thin = (cs, z) => slab(cs, z, z + 0.01), sq = (r, x = 0, y = 0) => rect(x - r, x + r, y - r, y + r), both = s => s.add(s.mirror([1, 0, 0]));
// A bar with a bevel along its front edges: b = [left, right, below, above]
const bar = (x0, x1, y0, y1, z0, z1, b) => { const d = Math.max(...b); return Manifold.hull([slab(rect(x0, x1, y0, y1), z0, z1 - d), thin(rect(x0 + b[0], x1 - b[1], y0 + b[2], y1 - b[3]), z1 - 0.01)]); };
const sink = (cs, big, z, d) => Manifold.hull([thin(cs, z - d), thin(big, z)]);                                     // opening that gets wider towards the front
const g12 = r => poly(Array.from({ length: 12 }, (_, i) => at(15 + i * 30, r)));
const pull = cs => cs.toPolygons().reduce((sum, l) => sum + l.reduce((m, [x0, y0], i) => { const [x1, y1] = l[(i + 1) % l.length]; return m + (y0 + y1) * (x0 * y1 - x1 * y0) / 6; }, 0), 0);

export function buildGlasgow(p) {
  const s = p.slide;

  // Frame: posts, two crossbars and the cornice, its front on the print bed --------------------------------------------------------------------------
  const STEP = JOINT + F - P, scarf = g => poly([[JOINT - 1, F + 1 + g * 1.41], [JOINT - 1, P - 0.001], [JOINT + F - P - g * 1.41, P - 0.001], [JOINT - 1 - g * 1.41, F + 1]]), wedge = (g, x) => scarf(g).extrude(2 * x).translate(0, 0, -x).rotate(90, 0, 90);      // the lower half reaches under the crossbar with a slope of 45 degrees. Behind the slope the sides of the posts belong to the lower half up to STEP, so the frame comes off forwards while the foot piece stays
  const TONGUE = [70.75, SIDE - s], HOLD = -10, FREE = 46, TIP = 66, ridge = both(sideY(poly([[SIDE + 0.5, HOLD + s], [SIDE, HOLD - 0.03 + s], [SIDE - s - 0.5, HOLD - 0.53], [SIDE - s - 0.5, HOLD - 0.9], [SIDE, HOLD - 1.4 - s], [SIDE + 0.5, HOLD - 1.4 - s]]), 55, 64));
  const quad = q => both(q.add(q.mirror([0, 1, 0])));
  const post = bar(IN, OUT, JOINT, 121.5, P, F, [1, 1, 0.5, 0]).add(box(SIDE, OUT, JOINT, 121.5, END, P + 0.1)).add(Manifold.hull([box(67.8, SIDE + 0.1, 108, 110, END + 2, P + 0.1), box(69.2, SIDE + 0.1, 108, 110, END, P)]));
  const block = Manifold.hull([box(66.6, SIDE + 0.1, 62, 68, 1.3, P + 0.1), box(67.4, SIDE + 0.1, 62.8, 67.2, 0, P)]).add(box(70, SIDE + 0.1, TIP + 0.2, 68, HOLD - 2, 0.1));        // finds the place of the panel, and the back stands on it
  const cornice = bar(-79, 79, 121, TOP, END, F, [0.8, 0.8, 0.6, 1]).subtract(union([-1, 1].flatMap(x => [0, 1].map(i => box(...[x * (i ? 39 : 1), x * (i ? 77.6 : 37.6)].sort((a, b) => a - b), 122.4, TOP - 1.4, END - 1, F - 1.6)))));
  const frame = union([both(post), ...[1, -1].map(y => bar(-IN - 0.5, IN + 0.5, y > 0 ? 70 : -75, y > 0 ? 75 : -70, P, F, [0, 0, y > 0 ? 1 : 0.5, 1])), cornice, quad(block), ridge, ridge.mirror([0, 1, 0])]).subtract(wedge(0, 80).add(both(box(SIDE - 0.1, 80, JOINT - 1, STEP, END - 1, P + 0.01))));

  // Panel with the stones and the lattice, one plate, face down ---------------------------------------------------------------------------------------------
  const lit = p.light === 'steps' ? rows.map((_, j) => j + 1) : [1, 1, 1], light = (r, grow = 0) => add2(rows.map((y, j) => { const n = lit[j]; return rect(-n * G - r, n * G + r, y - G / 2 - grow, y + G / 2 + r); }));
  const net = rect(-IN - 0.1, IN + 0.1, 74, 115.4).subtract(add2(rows.flatMap(y => columns.map(x => sq(CELL, x, y))))), edge = rect(IN - 0.1, 67.6, -71.8, 120.8), mark = (a, r) => sq(r).translate(0, 34).rotate(-a), HOUR = 1.5, MINUTE = 0.85;
  const ticks = add2([...hours.map(k => mark(k * 30, HOUR)), ...(p.ring === 'all' ? Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5).map(i => mark(i * 6, MINUTE)) : [])]);
  const stone = (x, y) => Manifold.hull([thin(rect(x - TW, x + TW, y - TH, y + TH), P - BEVEL - 0.01), slab(rect(x - TW + BEVEL, x + TW - BEVEL, y - TH + BEVEL, y + TH - BEVEL), P, P + 2)]);
  // Around every stone runs a groove with two slopes. Between two stones that stand one above the other a small ridge is left in the middle
  const grown = (x, y, g) => rect(x - TW - g, x + TW + g, y - TH - g, y + TH + g), moat = add2(spots().map(c => grown(...c, MOAT))), gaps = union(spots().map(c => Manifold.hull([thin(grown(...c, MOAT - BEVEL), P - BEVEL), slab(grown(...c, MOAT + 0.3), P + 0.3, P + 1)]))).subtract(union(spots().map(c => stone(...c))));
  const floor = p.ring === 'all' ? 0.8 : 0.2, groove = poly([[34 - floor, P - 0.8], [34 + floor, P - 0.8], [35.1 + floor, P + 0.3], [32.9 - floor, P + 0.3]]).revolve(160);      // the squares lie at the bottom of a groove, where the plate is thinnest: more light gets to them. The squares cut its floor into small bits, without them it is a point: nothing has to bridge along the ring
  // The ground is combed with fine upright lines, six in one step of the lattice. The stones and the round middle stay smooth and a shadow gap runs around every stone, so they stand out without a second color
  const comb = union(Array.from({ length: 60 }, (_, i) => (i - 29.5) * G / 6).map(x => sideY(poly([[x - 0.7, P + 0.1], [x + 0.7, P + 0.1], [x, P - 0.6]]), -73, 74))).subtract(slab(circle(37.2).add(moat.offset(0.95, 'Miter', 2)), 0, P + 2));
  const corners = rect(-65.5, 65.5, -71.6, 71.6).subtract(circle(SIDE + 0.3)).subtract(add2([-1, 1].map(i => rect(i * 66 - 3, i * 66 + 3, -46, 46)))).subtract(rect(-24, 24, -80, 80));          // behind the red sector the plate is thin. Its four corners are stiff, and they stand on the back
  const panel = union([slab(rect(-IN, IN, -71.8, 75), BACKSIDE, P), slab(net, 0.2, P), both(slab(edge, BACKSIDE, P)), both(box(66.1, 67.6, 75, 120.8, END, P)), both(box(13.5, 67, 73.3, 74.6, END, P)), slab(corners.subtract(corners.offset(-1.4, 'Miter', 3)), 0.05, BACKSIDE + 0.1)])
    .subtract(union([quad(box(66.6 - s, 70, 62 - s, 68 + s, -1, P + 1)), cyl(20, 9.6).translate(0, 0, -5), groove, comb, slab(ticks, 0, P + 1), gaps,
      ...dots.flatMap(([x, y]) => [cyl(9, DOT).translate(x, y, 0), cyl(0.25, DOT, DOT + 0.25).translate(x, y, P - 0.249)]), ...spots().map(([x, y]) => slab(rect(x - 4.9, x + 4.9, y - LINE, y + LINE), 0, P + 1)),
      ...rows.flatMap(y => columns.map(x => sink(sq(CELL, x, y), sq(CELL + 0.7, x, y), P + 0.001, 0.7)))]));

  // Foot piece: the rest of the posts, five slats and a bar. Two square windows in each post take the legs of the back -----------------------------------------------
  const top = JOINT - 0.15, LEG = [67.3 + s, 72.35], DROP = -12, CATCH = -90;
  const window = y => box(67.2, SIDE + 0.1, y - 1.6, y + 1.6, s, F - 1).add(box(67.2, SIDE + 0.1, y - 1.6, y + 1.6, DROP - s - 1.6, DROP - s));
  const stub = bar(IN, OUT, LOW, top, P, F, [1, 1, 1, 0.5]).subtract(box(67.3, SIDE, LOW + 1.4, JOINT, P - 1, F - 1.8)).add(box(IN, 67.3, LOW, top, END, P + 0.1)).add(box(SIDE, OUT, LOW, top, END, P + 0.1)).add(box(IN, OUT, LOW, LOW + 1.4, END, P + 0.1)).add(window(-79.5)).add(window(-92.6))
    .subtract(box(SIDE - 0.1, SIDE + 0.7, CATCH - 0.8, CATCH + 0.8, DROP - 1, 2));
  const slats = [-2, -1, 0, 1, 2].map(i => bar(i * G - 2.3, i * G + 2.3, -121, top - 1, P, F, [0.5, 0.5, 0, 0]).subtract(slab(add2([-82, -87.4, -92.8].map(y => sq(1.25, Math.abs(i) < 2 ? i * G : 200, y))), 0, F + 1)));          // the three in the middle are pierced
  const base = union([both(stub), ...slats, bar(-IN - 0.5, IN + 0.5, -126.5, -120.5, P - 1, F, [0, 0, 1, 1]), bar(-IN - 0.5, IN + 0.5, top - 1.8, top, P, F, [0, 0, 0.5, 0.5]), box(-IN - 0.5, IN + 0.5, top - 1.4, top, END, P + 0.1), wedge(s, OUT).intersect(box(-OUT, OUT, JOINT - 1, 0, P, F - 1.2)), both(box(SIDE, OUT, top - 0.1, STEP - 0.15, END, P + 0.01))]);

  // Back: flat ivory in front, behind it the movement, the hook, four tongues for the frame and two legs for the foot piece -------------------------------------------
  const hang = hook({ deep: DEEP, print: 'down', enter: 35, wall: 46 });
  const grip = union([box(...TONGUE, 38, TIP, HOLD, 0), ...[38, FREE - 1.6].map(y => box(67, TONGUE[1], y, y + 1.6, HOLD, 0))]).subtract(sideY(poly([[TONGUE[1] - 0.9, 0.1], [TONGUE[1] + 0.1, 0.1], [TONGUE[1] + 0.1, -0.9]]), 30, 70));          // the front edge is cut at a slope, so it finds its way over the ridge
  const tip = (x0, x1, y0, y1) => Manifold.hull([box(x0, x1, y0 + 0.9, y1, DROP, 0), box(x0 + 0.3, x1 - 0.3, y0, y1, DROP + 0.9, -0.9)]);
  const leg = union([tip(LEG[0], 69.85, -95, -58), tip(70.75, LEG[1], -94, -72), box(LEG[0], LEG[1], -74, -71, DROP, 0), slab(poly([[LEG[1] - 0.1, CATCH - 1.2], [SIDE + 0.45, CATCH - 0.25], [SIDE + 0.45, CATCH + 0.25], [LEG[1] - 0.1, CATCH + 1.2]]), DROP, 0)]);
  const back = union([slab(rect(-69.85, 69.85, -71.6, 71.5).add(rect(-SIDE + s, SIDE - s, -FREE, FREE)), -PLATE, 0), slab(sq(31), -WALL, 0), seat(WALL), slab(light(-0.4, 0.4).add(rect(-12.8, 12.8, 70, 80)).subtract(rect(-99, 99, 60, 70)), -2, 0), quad(grip), both(leg), both(box(68.45, 69.85, -60, 71.5, HOLD, 0)),
    box(-69, 69, -71.6, -70.2, HOLD, 0), both(box(4.4, 5.6, 71, 112, -7, 0)), box(-13, 13, 73.3, 74.6, END, 0), hang.plate, box(-14, 14, 46, 48, -DEEP, 0), both(Manifold.hull([box(12.6, 14, 46, 48, -DEEP, 0), box(12.6, 14, 46, 64, -PLATE, 0)])),
    ...[45, 135, 225, 315].map(a => box(-0.7, 0.7, 40, 92, -5, 0).rotate(0, 0, a))]).subtract(union([hang.cut, shaftHole(-WALL - 1, 1), collarHole(-WALL - 1, -WALL + 1.2)]));

  // Hands. The red sector is exactly one twelfth of the circle; the neck behind the small squares is narrow, so only three of them are red --------------------------------
  const sector = (a0, a1, r0, r1) => poly([...Array.from({ length: 33 }, (_, i) => at(a0 + (a1 - a0) * i / 32, r1)), ...Array.from({ length: 33 }, (_, i) => at(a1 - (a1 - a0) * i / 32, r0))]);
  const red = add2([sector(-15, 15, 36.6, 64), sector(-15, 15, 63, 67.8).add(sector(-9.5, 9.5, 63, REACH)).hull(), rect(-5.1, 5.1, 20, 37.5), poly([[-5.1, 25], [5.1, 25], [13, 0], [-13, 0]]), sector(90, 270, HUB.hour, 31.4)]);
  const rail = rect(1.5, 2.8, 12, 53.5).add(rect(1.5, 2.8, -26, -12)), ladder = add2([rail, rail.mirror([1, 0]), ...[17.5, 21.7, 25.9, 30.1].map(y => rect(-2, 2, y, y + 1.2)), rect(-2.8, 2.8, -27, -21.5), circle(14.5)]).subtract(circle(HUB.minute)), THICK = 1.8;
  const hands = handSet(p, { wall: WALL, gap: AIR, hour: { shape: red.subtract(circle(HUB.hour)), color: 'c', bar: RED }, minute: { shape: ladder, color: 'b', bar: THICK, up: 2.6, dotAt: 5 }, second: { shape: circle(HUB.rim), color: 'a' } });
  const [, low2, low3] = hands.low, get = id => hands.parts.find(q => q.id === id);
  const arrow = Manifold.hull([slab(poly([[-2.8, 52.5], [2.8, 52.5], [0.6, 64], [-0.6, 64]]), low2, low2 + 0.7), thin(rect(-0.3, 0.3, 53.6, 63.4), low2 + THICK)]);
  for (const q of hands.parts) if (/^minute/.test(q.id)) { q.solid = q.solid.add(arrow); q.note = q.note.replace(/(\. )?Use a brim/, ''); }
  // Cap: a cone with twelve sides, hollow, clear of every minute cone. It ends in a small square stud, and the square eye of the thin hand is pressed over it: that is the square in the middle of the dial
  const T = hands.top, NEEDLE = 1, R0 = 13.2, R2 = 4.7, EYE = 2.4, cone = (r0, z0, r1, z1) => Manifold.hull([thin(g12(r0), z0), thin(g12(r1), z1 - 0.01)]), nose = T - 1;
  // Inside: one printed wall thinner than the outside, then 45 degrees to the round seat for the metal middle
  const z1 = low3 + 1, k = (R0 - R2) * Math.cos(15 * DEG) / (T - z1), zs = Math.max(z1 + 0.5, nose - 2), rs = Math.max(3.4 + (nose - zs) * 8.35 / (nose - z1), Math.min(11.75 - k * (zs - z1), 3.4 + nose - zs));
  const inner = poly([[0, low3 - 1], [11.75, low3 - 1], [11.75, z1], [rs, zs], [3.4, nose], [0, nose]]).revolve(96);
  const cap = union([slab(g12(R0), low3, low3 + 1), cone(R0, low3 + 0.99, R2, T), slab(sq(EYE), T - 1, T + NEEDLE), Manifold.hull([slab(sq(EYE), T + NEEDLE - 0.1, T + NEEDLE + 0.2), thin(sq(EYE - 0.6), T + NEEDLE + 0.8)])]).subtract(inner);
  Object.assign(get('second'), { solid: cap, name: 'Cap of the second hand', crease: 0.2 });
  const fly = w => add2([sq(3.8), rect(-0.6, 0.6, 3, 37), rect(-0.6, 0.6, -18, -3), sq(w, 0, -17.5 - w).subtract(sq(Math.max(0.3, w - 1.2), 0, -17.5 - w))]).subtract(sq(EYE + p.press));
  let lo = 1.5, hi = 6; for (let i = 0; i < 24; i++) { const w = (lo + hi) / 2; pull(fly(w)) > 0 ? lo = w : hi = w; }                  // the open square weighs as much as the long arm pulls
  hands.parts.splice(hands.parts.findIndex(q => q.id === 'second'), 0, { id: 'secondplate', name: 'Second hand', qty: 1, color: 'b', solid: slab(fly(lo), T, T + NEEDLE), print: q => q });

  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, 160), e = stand.elements, out = k => [e[8] * k, e[9] * k, e[10] * k], still = () => stand.clone(), face = q => q.rotate(180, 0, 0), turn = (id, k, far) => ({ part: id, at: t => turned(stand, t[k]), away: out(far) });
  const parts = [
    { id: 'frame', name: 'Frame with two posts', qty: 1, color: 'a', solid: frame, print: face, note: 'Prints on its face' },
    { id: 'panel', name: 'Panel with the domino stones', qty: 1, color: 'a', solid: panel, print: q => q.rotate(180, 0, 0).rotate(0, 0, 90), note: 'Prints on its face' },
    { id: 'base', name: 'Foot piece with slats', qty: 1, color: 'a', solid: base, print: face, note: 'Prints on its face' },
    { id: 'back', name: 'Back plate with two legs', qty: 1, color: 'b', solid: back, print: face, note: 'Prints on its face' },
    ...hands.parts,
  ];
  for (const q of parts.slice(0, 4)) q.solid = q.solid.simplify(0.01);                                                // flat faces without needless little triangles
  const inst = [{ part: 'back', at: still, away: [0, 0, 0] }, turn('hour', 'h', 50), { part: 'panel', at: still, away: out(100), shell: true }, { part: 'frame', at: still, away: out(180), shell: true }, { part: 'base', at: still, away: [0, 0, -55] }, turn('minute', 'm', 215), turn('second', 's', 238), turn('secondplate', 's', 256)];
  const bought = [...movementBought(p, WALL, stand, out, -50), screwBought(() => stand.clone().multiply(new Matrix4().makeTranslation(0, hang.rest, -DEEP + SCREW.out)), out(-80))];
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, inside: true, dims: { P, F, BACKSIDE, DEEP, END, hang, low: hands.low, TIP, HOLD, FREE, CATCH, DROP, SIDE }, look: { assembled: [-0.3, -1.3, 0.12], exploded: [-1.2, -0.95, 0.4], inside: [-0.45, -1.25, 0.2], wall: DEEP },
    shopping: [BUY.movement, BUY.battery, SHOP.screw, BUY.glue],
    steps: [
      `The back plate is the part with two legs. Its long tongue is the top, its smooth side is the front. ${HAND_STEPS.movement}`,
      `You do not need the metal hour and minute hands that came with the movement. Push the hour hand, the flat slice, onto the thick shaft. Its narrow neck points to the long tongue, its half circle to the two legs. Later you see only its color.${p.sizes === 'three' ? ' Start with the one without a dot. If it is loose, take the one with one dot below. If it is too tight, take the one with two dots.' : ''}`,
      'The gap under the slice must be as thin as a bank card, all the way around. Turn the small wheel on the back of the movement through 12 hours and check that nothing touches. If the slice cannot go down that far, the thread of your movement is longer than the length set on this page. Then set the right length and order new hands.',
      'Lay the tall frame on its face over two thick books, so that its middle is free. Lay the panel with the domino stones into it, also on its face, with the lattice at the wide top bar.',
      'Turn the back plate over, so that the slice looks down and the long tongue points to the lattice, and lower it into the frame. The cone goes through the hole in the panel. Press on the left and right edge, high up and low down, until you have heard four clicks.',
      'Push the foot piece with the slats onto the two legs from below until it clicks on both sides. Now you can hold the clock upright.',
      `Turn the small wheel until all 12 dots of the stone at the top have changed their color${p.ring === 'all' ? ', and in the ring below it one big square with a small one on each side' : ', and the square below it too'}. That is exactly 12 o\'clock. Now push the minute hand, the one like a ladder, onto the thin shaft so it points at 12, and leave about 1 mm of air to the panel.${p.sizes === 'three' ? ' Its spare ones are marked with dots in the same way.' : ''}`,
      `${HAND_STEPS.middle.replace('the printed second hand', 'the pointed cap')} Then press the thin second hand with its square eye over the square on top of the cap. If it feels loose, a tiny drop of glue holds it.`,
      HAND_STEPS.set.replace('the second hand on', 'the cap on'),
      `Put the screw into the wall ${(Math.round(TOP - hang.rest) / 10).toFixed(1)} cm below the place for the top edge of the clock, in the middle, and leave its head 3 mm out. Hold the clock flat on the wall so that the head goes into the wide hole at the back, and let the clock slide down. It finds the middle by itself.`,
      'For a new battery, or to set the time, lift the clock off the screw. The back is open. To get to the hidden hand, pull off the cap and the minute hand, and then pull the frame forward, first at the top and then at the bottom. The foot piece can stay on.',
    ],
    facts: () => [['Size', `158 × ${(TOP - LOW).toFixed(0)} mm, ${(DEEP + T + NEEDLE + 0.8).toFixed(0)} mm deep with the hands`], ['Pieces', p.sizes === 'three' ? '8 printed and 4 spare hands' : '8 printed'], ['Red stone', 'Complete, and the only red one, for at least a minute before and after the hour'], ['Movement', 'Silent, 56 × 56 mm, one AA battery'], ['Good to know', 'The dots are small holes. For a dark room choose the color set "White room"']] };
}
export default { ...glasgow, build: buildGlasgow };
