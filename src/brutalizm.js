// Brutalist wall clock: twelve concrete blocks climb around a dark round court like a stair, one step for every hour, and fall down a cliff at 12.
// The stair is a hollow shell with an open back. Inside, thin ribs in the shape of a pointed arch hold every step, so all roofs are short bridges. It also has the hook and the seat of the movement.
// The court is a dark cup that drops in from the front. Its 60 marks are little brackets that lie in notches of the stair. The nut of the movement then holds stair and court together.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, box, union, sideY } from './kit.js';
import { rect, add2, around } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, handInst, movementBought, turned, clockMotion } from './hands.js';
import { hook, middle, HOOK } from './hang.js';
import { SHOP, SCREW, screwBought } from './extras.js';

const FINE = { layer: 0.12 };
export const brutalizm = {
  id: 'brutalizm', family: 'school', school: 'Brutalism, 1950s to 1970s',
  title: 'Twelve steps', tab: 'Twelve steps',
  tagline: 'A concrete stair climbs around the clock, one step higher every hour. At twelve it ends at a cliff, and the climb starts again at the bottom.',
  moment: { label: 'Reach the cliff', at: 0, from: 11 * 3600 },
  colors: [['Concrete stair', '#a6a8a5'], ['Court and second hand', '#303236'], ['Hands and dot', '#f2641c']],
  palettes: [['Concrete', ['#a6a8a5', '#303236', '#f2641c']], ['White cement', ['#e2ded3', '#24384a', '#efb021']], ['Red concrete', ['#b4644c', '#2c2728', '#f1e7d2']]],
  params: [
    { key: 'step', label: 'Height of one step', unit: 'mm', min: 2, max: 3, step: 0.5, value: 3, group: 'Shape' },
    { key: 'face', label: 'Concrete', options: [['boards', 'Boards'], ['panels', 'Panels']], value: 'boards', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Basamaklı duvar saati',
    parts: { ...HAND_WORDS, stair: 'Basamaklı gövde', court: 'Kadran (kenarı basamaklı)', second: ['Saniye başlığı (basamaklı)', FINE], secondplate: ['Saniye kolu', FINE], seconddot: ['Saniye noktası', FINE] },
    notes: [
      'Gövde, açık arkası tablaya bakacak şekilde basılıyor. İçi bilerek boş: ince duvarlar ve kemer biçimli kaburgalar basamakları taşıyor. Destek gerekmiyor, en uzun köprü 22 mm.',
      'Gövdenin tablaya değen yüzü dar bir çerçeve. Köşeleri kalkmasın diye tablayı iyi temizleyin. Gerekirse 5 mm brim ekleyin, bu yüz arkada kalıyor.',
      'Gövde uzun süren bir baskı. Süreyi kısaltmak isterseniz bu parçayı 0,28 mm katmanla basabilirsiniz, yüzeyi zaten beton gibi dokulu.',
      'Gövdedeki ince oluklar, derz çizgileri ve küçük yuvarlak çukurlar tasarımın parçası.',
      'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.',
      'Saniye kolu çok ince, tabladan alırken bükmeyin. Saniye noktası çok küçük, ayrı poşete koyun.',
      'Kadranın kenarındaki küçük çıkıntılar ile gövdenin iç kenarı darbe almasın. İki parçayı ayrı ayrı sarın.',
    ],
    checks: () => ['Kadran, gövdeye önden zorlamadan girmeli. Kenarındaki 60 küçük çıkıntı gövdedeki çentiklere oturuyor.', 'Gövdedeki 60 çentiğin içinde iplik veya çapak kalmasın.', 'Gövdenin ortasındaki dört küçük köşe plakası düzgün ve sarkmamış olsun, saat mekanizması onlara dayanıyor.', HAND_CHECK],
  },
};

const RAD = Math.PI / 180, K = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const RC = 61, WALL = 3, LEDGE = 1.4, DEEP = WALL + MOVEMENT.d + 1.6;                                            // radius of the court, its floor, the corner plates the movement is pulled against, distance from the floor to the wall
const SIDE = 1.68, INNER = 1.26, RISER = 1.68, ROOF = 1.8, RIB = 1.26, EDGE = 0.8, FLARE = 1.6;     // walls of the stair: outside, around the court, between two steps (3 or 4 printed lines); roofs; ribs; chamfer; wider rib below a roof
const LINER = 1.3, LOW = 1, SUNK = 0.4, SEAT = MOVEMENT.w / 2 + 0.6, TIP = 57;                                  // wall of the court, how far its rim and its marks lie below the steps, tip of the minute hand
const size = k => 78 + 2.2 * k, at = (a, r) => [Math.sin(a * RAD) * r, Math.cos(a * RAD) * r], sq = r => rect(-r, r, -r, r);
const sector = (k, r = 170) => poly([[0, 0], at(30 * k - 30, r), at(30 * k - 15, r), at(30 * k, r)]), full = k => sq(size(k)).intersect(sector(k));
const reach = (k, a) => size(k) / Math.max(Math.abs(Math.sin(a * RAD)), Math.abs(Math.cos(a * RAD)));             // from the middle to the outside of step k at the angle a
const thin = (cs, z) => cs.extrude(0.01).translate(0, 0, z);
const spoke = (profile, a, y0, y1) => sideY(profile, y0, y1).rotate(0, 0, 90 - a);                                // a slab that stands along a ray: profile in (distance from the middle, height), y > 0 lies before the angle a

export function buildBrutalizm(p) {
  const top = k => p.step * k, UNDER = -DEEP - 1;

  // Stair: twelve blocks, each one 2.2 mm longer and one step higher than the one before. The wall between two blocks belongs to the higher one ------------------------
  const shift = (cs, k, d) => { const a = 30 * k - 30; let s = k > 1 ? cs.intersect(cs.translate(at(a + 90, d))) : cs; if (k === 12) s = s.intersect(cs.translate(at(a - 60, d))); return s; };              // draws the edge above a riser back by d mm
  const block = k => Manifold.hull([thin(full(k), -DEEP), thin(full(k), top(k) - EDGE - 0.01), thin(shift(full(k), k, EDGE).intersect(sq(size(k) - EDGE)), top(k) - 0.01)])
    .subtract(poly([[0, -60], [RC, -60], [RC, top(k) - EDGE], [RC + EDGE + 1, top(k) + 1], [0, top(k) + 1]]).revolve(128));
  const blocks = K.map(block), arch = (k, a, r1) => { const r0 = RC + INNER, zt = top(k) - ROOF - FLARE - 1, m = (r1 - r0) / 2; return poly([[r0, -70], [r1, -70], [r1, zt - m], [r0 + m, zt], [r0, zt - m]]); };
  // Every cell below a roof gets narrower for the last 1.6 mm. That gives the bridges a real edge to lie on, and a slicer sees three short bridges instead of one long one
  const cavity = k => {
    const ribs = [-20, -10].map(d => 30 * k + d), h = top(k) - ROOF + DEEP + 1, cells = shift(sector(k), k, RISER).intersect(sq(size(k) - SIDE)).subtract(circle(RC + INNER)).subtract(add2(ribs.map(a => rect(-RIB / 2, RIB / 2, 0, 170).rotate(-a))));
    return union([cells.extrude(h - FLARE).translate(0, 0, UNDER), ...Array.from({ length: 8 }, (_, i) => cells.offset(-FLARE * (i + 1) / 8, 'Miter', 2).extrude(FLARE / 8 + 0.001).translate(0, 0, UNDER + h - FLARE + FLARE * i / 8)), union(ribs.map(a => spoke(arch(k, a, reach(k, a) - SIDE), a, -RIB, RIB))).intersect(box(-150, 150, -150, 150, UNDER, 60))]);
  };
  const doors = union(K.slice(0, 11).map(k => spoke(arch(k, 30 * k, reach(k, 30 * k) - SIDE), 30 * k, -RISER - 0.05, 0.05))).intersect(box(-150, 150, -150, 150, UNDER, 60));
  const outline = add2(K.map(full)).subtract(circle(RC)), sole = outline.subtract(outline.offset(-SIDE - 3.5, 'Miter', 2)).extrude(1.2).translate(0, 0, -DEEP);                       // a flat rim inside keeps the thin walls on the print bed

  // Marks: brackets on the rim of the court. An hour mark stands half on each side of its riser. The one at 12 stands on top of the cliff and its second half hangs over the edge, so it is exactly at 12. `g` = gap around it, `skin` = more plastic around its notch
  const spots = K.flatMap(k => [1, 2, 3, 4].map(i => [k, 30 * k - 30 + 6 * i, 64.2, -0.6, 0.6]).concat(k > 1 ? [[k, 30 * k - 30, 68, -1.5, 0]] : [], [[k, 30 * k, 68, k < 12 ? 0 : -1.5, 1.5]]));
  const marks = (g, skin = 0) => spots.map(([k, a, r, y0, y1]) => { const t = top(k) - SUNK, tip = r + g + skin, lid = g ? 40 : t, b = t - 1.2 - (g ? 0.25 : 0) - 1.4 * skin, wide = y => y && Math.sign(y) * (g + skin) || Math.sign(y0 + y1) * -skin, last = y1 - y0 > 2;
    return { k, solid: spoke(poly([[RC - 1.4, lid], [tip, lid], [tip, b], [RC - 1, b - (tip - RC + 1)], [RC - 1.4, b - (tip - RC + 1)]]), a, y0 + wide(y0), y1 + wide(y1) + (skin && last ? 3.5 : 0)) }; });
  const gap = p.slide + 0.05, lining = union(marks(gap, 1.2).map(({ k, solid }) => solid.intersect(blocks[k - 1])));

  // Seat of the movement: four posts with a small plate in front of the corners of the box, each on a web to the wall of the court
  const corner = poly([[SEAT + 1.6, SEAT + 1.6], [SEAT - 13, SEAT + 1.6], [SEAT + 1.6, SEAT - 13]]), post = corner.subtract(rect(-SEAT, SEAT, -SEAT, SEAT)).extrude(DEEP - WALL + LEDGE).add(corner.extrude(LEDGE).translate(0, 0, DEEP - WALL)).add(rect(-0.8, 0.8, 41.4, RC + 0.5).rotate(-45).extrude(DEEP - WALL - 0.1)).translate(0, 0, -DEEP);
  // Board marks: V grooves, so they print without support on roofs and on walls. The boards of every step lie across those of its neighbours, and the grooves run on down the walls.
  // `f` = frame of a face: a point on it, direction along the groove, direction across, outward normal
  const at3 = ([o, u, v, n], a, c, d) => [0, 1, 2].map(i => o[i] + u[i] * a + v[i] * c + n[i] * d);
  const groove = (f, a, b, c, w = 1.5, d = 0.75) => Manifold.hull([[a, w / 2], [a, -w / 2], [b, w / 2], [b, -w / 2]].flatMap(([q, e]) => [at3(f, q, c + e, 0), at3(f, q, c + e, 0.1)]).concat([at3(f, a + Math.min(w / 2, (b - a) / 3), c, -d), at3(f, b - Math.min(w / 2, (b - a) / 3), c, -d)]));
  const tie = (f, a, c) => { const q = (r, d) => circle(r).toPolygons()[0].map(([x, y]) => at3(f, a + x, c + y, d)); return Manifold.hull([...q(2.4, 0), ...q(2.4, 0.1), ...q(1.7, -0.7)]); };                       // cone hole, where the ties of the formwork were
  const panels = p.face === 'panels', PITCH = 4.4, SHEET = 22, ys = [1, 1, 0, 0, -1, -1, -1, -1, 0, 0, 1, 1], xs = [0, 1, 1, 1, 1, 0, 0, -1, -1, -1, -1, 0];
  // Places of the seams (shift 0) along x or y. Boards run through everywhere, the big sheets of the other pattern are counted from the outer edges of each block, and the cone holes lie in the middle of them (shift 11)
  const steps = (k, along, shift = 0) => { const side = (along ? ys : xs)[k - 1]; return !panels ? Array.from({ length: 49 }, (_, i) => PITCH * (i - 24)) : side ? [0, 1].map(i => side * (size(k) - SHEET * (i + 1) + shift)) : [-2, -1, 0, 1, 2].concat(shift ? [-3] : []).map(i => SHEET * i + shift); }, W = panels ? [1.2, 0.6] : [1.6, 0.8], V = [1, 0.45];
  const lines = (k, cs, along) => steps(k, along).flatMap(c => cs.intersect(along ? rect(-120, 120, c - 0.02, c + 0.02) : rect(c - 0.02, c + 0.02, -120, 120)).decompose().map(q => { const { min, max } = q.bounds(), j = along ? 0 : 1; return [min[j], max[j], c]; })).filter(([a, b]) => b - a > (panels ? 12 : 3));
  const quiet = circle(65.6).add(add2(spots.filter(q => q[2] > 65).map(([, a, r]) => rect(-3.4, 3.4, RC, r + 1.4).rotate(-a))));
  const face = (k, f, x0, x1, upright, from = () => x0) => {                                                                       // one wall of step k, from x0 to x1
    const z = top(k), seams = s => steps(k, !f[3][1], s).filter(c => c > x0 + (panels ? 4 : 0) && c < x1 - (panels ? 4 : 0)), low = 2 - DEEP, mid = z - PITCH * (Math.round((z - low) / 2 / PITCH - 0.5) + 0.5), q = (x1 - x0) / 4;
    if (panels) return seams().map(c => groove([f[0], [0, 0, 1], f[1], f[3]], low, z - 1.7, c, ...W)).concat(z - SHEET > low + 5 ? [groove(f, x0, x1, z - SHEET, ...W)] : [], seams(11).map(c => tie(f, c, z - 11)));
    return upright ? seams().map(c => groove([f[0], [0, 0, 1], f[1], f[3]], low, z - 1.7, c, ...V))
      : Array.from({ length: 13 }, (_, i) => z - PITCH * (i + 1)).filter(c => c > low).map(c => groove(f, from(c), x1, c, ...V)).concat([x0 + q, x1 - q].map(x => tie(f, x, mid)));
  };
  const relief = K.flatMap(k => {
    const along = k % 2 === 1, z = top(k), s = size(k), edge = full(k).offset(-1.7, 'Miter', 2).subtract(quiet), roof = along => [[0, 0, z], along ? [1, 0, 0] : [0, 1, 0], along ? [0, 1, 0] : [1, 0, 0], [0, 0, 1]];
    const walls = [[0, 1], [1, 0], [0, -1], [-1, 0]].flatMap(([nx, ny]) => {
      const q = full(k).intersect(rect(...[nx, ny].flatMap(n => n > 0 ? [s - 0.1, s] : n < 0 ? [-s, 0.1 - s] : [-s, s]))); if (q.area() < 1) return [];
      const { min, max } = q.bounds(), j = nx ? 1 : 0; return face(k, [[nx * s, ny * s, 0], nx ? [0, 1, 0] : [1, 0, 0], [0, 0, 1], [nx, ny, 0]], min[j] + 1.7, max[j] - 1.7, !!nx === along);
    });
    // every board ends somewhere: short seams across, at places that look random
    const ends = panels ? [] : lines(k, edge, along).flatMap(([a, b, c], i) => { const q = (a + b) / 2 + Math.sin(i * 7.3 + k * 2.1) * (b - a) * 0.34; return b - a > 9 ? [groove([[0, 0, z], along ? [0, 1, 0] : [1, 0, 0], along ? [1, 0, 0] : [0, 1, 0], [0, 0, 1]], c + 0.3, c + PITCH - 0.3, q, 0.9, 0.45)] : []; });
    return (panels ? [true, false] : [along]).flatMap(d => lines(k, edge, d).map(([a, b, c]) => groove(roof(d), a, b, c, ...W))).concat(walls, ends, panels ? steps(k, false, 11).flatMap(x => steps(k, true, 11).map(y => [x, y])).filter(([x, y]) => circle(3.4).translate(x, y).subtract(edge).isEmpty()).map(([x, y]) => tie(roof(true), x, y)) : []);
  }).concat(face(12, [[0, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]], 70.5, size(12) - 1.7, false, z => z > top(1) + 1.5 ? 70.5 : size(1) + 1.7));             // the cliff
  const shell = union(blocks).subtract(union([...K.map(cavity), doors])).add(union([sole, lining, around(4, post)])).subtract(union(marks(gap).map(q => q.solid).concat(relief)));

  // Court: floor, rim that follows the stair, and the marks
  const RO = RC - gap - 0.1, dish = Manifold.hull([thin(circle(RO - 0.5), -WALL), thin(circle(RO), 0.5 - WALL), thin(circle(RO), -0.01)]);              // the lower edge is cut off: it leads the court into the stair, and a wide first layer does no harm
  const liner = circle(RO).subtract(circle(RO - LINER)).subtract(add2(Array.from({ length: 60 }, (_, i) => rect(-0.3, 0.3, -0.3, 0.3).rotate(45).translate(0, RO - LINER).rotate(6 * i))));               // a fine seam leads from every mark down to the floor
  const paving = poly([[39.45, 0], [40, -0.55], [40.55, 0], [40.55, 0.1], [39.45, 0.1]]).revolve(128).add(union(Array.from({ length: 12 }, (_, i) => groove([[0, 0, 0], [...at(30 * i, 1), 0], [...at(30 * i + 90, 1), 0], [0, 0, 1]], 40, RO - LINER - 1, 0, 1.1, 0.55))));
  const rim = union(K.map(k => liner.intersect(k < 12 ? sector(k) : sector(k).add(rect(-1, 1.5, 50, RC))).extrude(top(k) - LOW + WALL - 0.5).translate(0, 0, 0.5 - WALL)));       // at 12 the rim goes 1.5 mm further and carries the mark
  const bed = -WALL, hole = MOVEMENT.thread + 0.25, ring = MOVEMENT.collar[0] + 1;
  const collar = union([cyl(1.06, ring).translate(0, 0, bed - 0.01), circle(ring).intersect(rect(-hole, hole, -9, 9)).extrude(1.25).translate(0, 0, bed), sq(hole).extrude(1.45).translate(0, 0, bed), cyl(10, hole).translate(0, 0, -5)]);        // the recess for the ring of the movement closes in two steps of short bridges
  const court = union([dish, rim, union(marks(0).map(q => q.solid)).trimByPlane([0, 0, 1], -WALL)]).subtract(union([collar, around(4, corner.offset(0.4, 'Miter', 2).extrude(LEDGE + 0.2).translate(0, 0, bed - 0.01)), paving]));

  // The left side is much heavier than the right one. The screw stands above the center of mass of everything together: stair, court (not quite solid inside), movement with battery
  const wide = HOOK.side, tongue = x => rect(x - wide, x + wide, 28.4, RC + 0.5).extrude(HOOK.plate).add(rect(x - wide, x + wide, 28.9, RC + 0.5).subtract(rect(x - wide + 1.8, x + wide - 1.8, 0, 99)).extrude(8)).translate(0, 0, -DEEP);          // the hook lies on a tongue with two ribs that grows out of the wall of the court
  const A = middle([shell]), B = middle([court]), hung = x => { const C = middle([tongue(x)]); return 1.24 * (A.grams * A.x + 0.84 * B.grams * B.x + C.grams * C.x) / (1.24 * (A.grams + 0.84 * B.grams + C.grams) + 65); }, x = hung(hung(-11));
  const hang = hook({ deep: DEEP, x, print: 'up' }), stair = shell.add(union([hang.plate, tongue(x)])).subtract(hang.cut);

  // Hands: two bars, each a small stair of three steps
  const BAR = 1, TREAD = 1.1, flight = (w, r0, ends, z) => ends.map((y, i) => { const lo = i ? z + BAR + (i - 1) * TREAD - 0.01 : z, hi = z + BAR + i * TREAD, c = 0.7; const step = Manifold.hull([thin(rect(-w / 2, w / 2, r0, y), lo), thin(rect(-w / 2, w / 2, r0, y), hi - c - 0.01), thin(rect(c - w / 2, w / 2 - c, r0, y - c), hi - 0.01)]);
    return i + 1 < ends.length ? step.add(rect(-w / 2, w / 2, r0, ends[i + 1]).extrude(hi - lo).translate(0, 0, lo)) : step; });                                  // under the next step the edges stay full, or its sides would be printed in mid-air
  const hour = [40, 31, 22], minute = [TIP, 44, 30.5];
  const hands = handSet(p, { wall: WALL, bar: BAR, hour: { shape: rect(-6, 6, HUB.hour, 40), color: 'c' }, minute: { shape: rect(-3.2, 3.2, HUB.minute, TIP), color: 'c', up: 2 * TREAD }, second: { shape: circle(HUB.rim).subtract(circle(HUB.second)), color: 'c', up: 2 * TREAD } });
  for (const q of hands.parts) {
    const i = /^hour/.test(q.id) ? 0 : /^minute/.test(q.id) ? 1 : 2; if (i === 2) continue;
    const r = i ? HUB.minute : HUB.hour, [first, ...rest] = flight(i ? 6.4 : 12, r + 0.3, i ? minute : hour, hands.low[i]);
    const foot = (i ? minute : hour).slice(1).map((y, j) => groove([[0, 0, hands.low[i] + BAR + j * TREAD], [1, 0, 0], [0, 1, 0], [0, 0, 1]], -9, 9, y + 0.35, 0.8, 0.4));                         // a fine shadow line at the foot of every step
    q.solid = q.solid.intersect(first.add(cyl(40, r + 1))).add(union(rest)).subtract(union(foot));
  }
  // The cap of the second hand is a small round stair too, with one step more when the thread makes it tall: that is lighter. Its arm is another color: a ring that lies on the lowest step and covers it, so from the front it looks like the shadow around the cap, and the dot seems to walk alone. The dot sits on a peg, and the tail weighs as much as arm and dot
  const second = hands.parts.find(q => q.id === 'second'), low3 = hands.low[2], full3 = Manifold.hull([second.solid]), hollow = full3.subtract(second.solid).decompose().reduce((a, b) => a.volume() > b.volume() ? a : b), inside = z => hollow.slice(z).isEmpty() ? 0 : hollow.slice(z).bounds().max[0];
  const ARM = 1, HOLD = 9, R = [HUB.rim, HOLD, ...(hands.top - low3 > 8.5 ? [7.6, 6.2, 4.8] : hands.top - low3 > 5.5 ? [7.1, 5.2] : [5.2])], above = r => { let z = low3 + 0.5; while (inside(z) > r) z += 0.05; return z; }, rise = R.slice(1).map(r => Math.max(above(r) + 0.8, above(r - 0.9))).concat(hands.top);
  second.name = 'Cap of the second hand'; second.solid = union(R.map((r, i) => cyl(rise[i] - 0.4 - low3, r).add(cyl(0.4, r, r - 0.4).translate(0, 0, rise[i] - 0.4 - low3)).translate(0, 0, low3))).subtract(hollow);
  const z1 = rise[R.indexOf(HOLD) - 1], flat = cs => cs.extrude(ARM).translate(0, 0, z1), disc = (r, y) => circle(r).translate(0, y), FAR = 50, tail = l => rect(-0.9, 0.9, -l, -14);
  const needle = flat(add2([disc(HUB.rim, 0), rect(-0.6, 0.6, HOLD + 1, FAR), disc(1.8, FAR), rect(-0.8, 0.8, -15, -9)]).subtract(circle(HOLD + p.press))).add(cyl(1, 0.9).translate(0, FAR, z1 + ARM - 0.1));
  const dot = cyl(1.2, 3).add(cyl(0.4, 3, 2.6).translate(0, 0, 1.2)).translate(0, FAR, z1 + ARM).subtract(cyl(1.01, 0.95 + p.press).translate(0, FAR, z1 + ARM - 0.01));
  const beam = l => tail(l).extrude(3).translate(0, 0, z1), tilt = l => { const m = middle([needle.add(beam(l)).add(dot)]); return m.grams * m.y; };
  let w = 20, far = 48; for (let i = 0; i < 14; i++) { const l = (w + far) / 2; tilt(l) > 0 ? w = l : far = l; }
  hands.parts.push({ id: 'secondplate', name: 'Arm of the second hand', qty: 1, color: 'b', solid: needle.add(beam(w)), print: q => q, note: '' }, { id: 'seconddot', name: 'Dot of the second hand', qty: 1, color: 'c', solid: dot, print: q => q, note: '' });
  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, 125), e = stand.elements, out = d => [e[8] * d, e[9] * d, e[10] * d], rest = () => stand.clone(), same = q => q;
  const parts = [
    { id: 'stair', name: 'Concrete stair', qty: 1, color: 'a', solid: stair, print: same, note: 'Prints with its open back down. Hollow inside, with short bridges' },
    { id: 'court', name: 'Court', qty: 1, color: 'b', solid: court, print: same, note: 'Prints with its flat back down' },
    ...hands.parts,
  ];
  const inst = [{ part: 'stair', at: rest, away: [0, 0, 0] }, { part: 'court', at: rest, away: out(55) }, ...handInst(hands, stand, d => out(d + 70), 20), { part: 'seconddot', at: s => turned(stand, s.s), away: out(180) }];
  const bought = [...movementBought(p, WALL, stand, out, -60), screwBought(() => stand.clone().multiply(new Matrix4().makeTranslation(hang.x, hang.rest, -DEEP + SCREW.out)), out(-100))];
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, inside: true, dims: { DEEP, hang, x, rise, low: hands.low, tail: w, TIP, RC, ROOF, FLARE, top, size, post: -WALL + LEDGE }, look: { assembled: [0.3, -1.3, 0.14], exploded: [1.25, -0.95, 0.4], inside: [-0.5, 1.3, 0.35], wall: DEEP },
    shopping: [BUY.movement, BUY.battery, SHOP.screw, { ...BUY.glue, detail: 'Three tiny drops, all for the second hand' }],
    steps: [
      'Lay the stair on its back. Lower the court, the round dish with the marks, into it from the front. The rim of the court is a small stair too: turn it until both stairs climb together and all marks drop into their notches.',
      'Hold both parts together and stand them upright on a folded towel. The flat tongue with the hole for the screw is at the top.',
      `${HAND_STEPS.movement} The movement sits between the four posts of the stair. Its nut now holds stair, court and movement together.`,
      `Lay the clock on its back. 12 is at the cliff, where the highest step ends. ${p.sizes === 'three' ? HAND_STEPS.hands : HAND_STEPS.hands.split(' Start with')[0]}`,
      'The second hand has three parts. Push the ring of the thin arm over the round cap, with the small peg up, until it lies flat on the lowest step. Push the small dot onto the peg at the end of the arm. Fix each with one tiny drop of glue and let it dry.',
      HAND_STEPS.middle.replace('the printed second hand', 'the round cap'),
      `${HAND_STEPS.set} Hold the second hand by its cap, never by the thin arm.`,
      `The screw sits ${hang.rest.toFixed(0)} mm above and ${(-x).toFixed(0)} mm to the left of the middle of the hands, because the left side of the clock is heavier. Without a ruler: lay a sheet of paper on the back of the clock, level with its highest edge, and push a pencil through it at the narrow upper end of the hole. Hold the paper on the wall with the side that touched the clock towards you, and mark the hole.`,
      'Put the screw into the wall and leave its head 3 mm out. Hold the clock flat on the wall so that the head goes into the wide hole, then let the clock slide down 6 mm. It finds its place by itself and hangs straight.',
      'For a new battery, or to set the time, lift the clock off the screw. The movement is open at the back.',
    ],
    facts: () => [['Size', `191 × 200 mm, ${(DEEP + top(12)).toFixed(0)} mm deep`], ['Stair', `12 steps of ${p.step} mm, then a cliff of ${11 * p.step} mm`], ['Pieces', p.sizes === 'three' ? '7 printed and 4 spare hands' : '7 printed'], ['Movement', 'Silent, 56 × 56 mm, one AA battery'], ['Hangs on', 'One screw, hidden behind the court'], ['Good to know', 'The stair is a long print, about a day on a slow printer. Ask for the price first']] };
}
export default { ...brutalizm, build: buildBrutalizm };
