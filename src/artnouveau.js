// Art Nouveau desk clock: a pond in a frame of whiplash lines. The hour is a water lily, the minute is a dragonfly with open wings.
// Every 65 min 27 s the dragonfly comes to the lily and sits on it. The nut of the movement clamps front, gold ring and back part together, without glue:
// the 60 marks of the ring come up through the pond, and the arms of the back part drop into notches of the ring, so nothing can turn.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, union, segs } from './kit.js';
import { rect, add2, pair, ringOf } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, handInst, turned, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { seat } from './hang.js';

const FINE = { layer: 0.12 };
export const artnouveau = {
  id: 'artnouveau', family: 'school', school: 'Art Nouveau, 1890 to 1910',
  title: 'Dragonfly', tab: 'Dragonfly',
  tagline: 'A small pond for your desk. The hour is a water lily, the minute is a dragonfly, and every 65 minutes it lands on the flower.',
  moment: { label: 'Land on the lily', at: 7854.5, from: 6300 },
  colors: [['Pond, frame and stand', '#2f6656'], ['Dragonfly and marks', '#dfa94c'], ['Water lily', '#f6e3d6']],
  palettes: [['Pond', ['#2f6656', '#dfa94c', '#f6e3d6']], ['Evening', ['#47386d', '#dba544', '#f4c3c6']], ['Ivory', ['#ebe2cf', '#9c6a34', '#d9808c']]],
  params: [
    { key: 'size', label: 'Size', unit: 'mm', min: 181, max: 209, step: 4, value: 209, group: 'Shape' },
    { key: 'wings', label: 'Wings', options: [['net', 'Fine net'], ['bold', 'Fewer, stronger lines']], value: 'net', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Yusufçuklu masa saati',
    parts: { ...HAND_WORDS, front: 'Ön yüz (göl ve çerçeve)', back: 'Arka gövde (ayaklı)', marks: 'İşaret halkası', lid: 'Arka kapak (nilüfer biçimli)', hour: ['Akrep (nilüfer sapı)', FINE], hourlily: ['Nilüfer çiçeği', FINE],
      minutefly: ['Yusufçuk (yelkovan)', FINE], minute: ['Yusufçuk göbeği', FINE], minute1: ['Yedek yusufçuk göbeği, dar delikli', FINE], minute2: ['Yedek yusufçuk göbeği, geniş delikli', FINE] },
    notes: [
      'Ön yüz tablanın neredeyse tamamını kaplıyor, brim eklemeyin. Kabartmalı yüzü yukarı bakacak şekilde, desteksiz basın.',
      'Ön yüzün üstü en çok görünen yer. Üst katman desenini tek yönlü (monotonic) seçin, ütüleme (ironing) yapmayın.',
      'Yusufçuğun kanatları ince ve delikli. Tabla soğumadan sökmeyin, kanatlardan çekmeyin.',
      'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.',
      'Ön yüzü ve yusufçuğu iki düz karton arasında paketleyin.',
    ],
    checks: () => ['İşaret halkasındaki 60 işaret, ön yüzün yarıklarına arkadan girmeli. Denerken yarıya kadar itmeniz yeterli. Yarıklarda iplik veya çapak kalmasın.', 'Damla biçimli 12 işaretin yanlarında ince çıkıntılar var. Halkayı onlar sıkı tutuyor, temizlemeyin.', 'Arka kapak, arka gövdedeki yuvarlak kutuya elle bastırınca hafif bir tık sesiyle geçmeli.', 'Yusufçuk, kendi göbeğinin yuvarlak çıkıntısına elle ve sıkıca geçmeli.', HAND_CHECK.replace('Akrep ve yelkovanların', 'Akreplerin ve yusufçuk göbeklerinin')],
  },
};

const DEG = Math.PI / 180, LEAN = 12, FACE = 2, DISC = 1.2, FLOOR = 1.6, WALL = FACE + FLOOR;                        // thickness of the pond, of the gold ring, of the plate behind them
const R = 86, DESK = 112.6, DR = 78;                                                                               // pond, height of the shaft above the desk, radius of the minute marks (all at full size)
const TUBE = 44, SKIN = 2, DEEP = FLOOR + MOVEMENT.d + 1.5, LID = 2.2, CLICK = 9;                              // box of the movement: outside, wall, depth behind the pond
const at = (a, r) => [Math.sin(a * DEG) * r, Math.cos(a * DEG) * r];
const bez = (a, b, c, d, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); });
const chain = (...b) => b.flatMap((q, i) => i ? q.slice(1) : q);
const normals = pts => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
// A line with a shaped cross section. prof(t, point) = [[half width, z], ...] from the bed up, t runs from 0 to 1. Both ends are round
const sweep = (pts, prof) => {
  const n = pts.length - 1, N = normals(pts), P = pts.map((q, i) => prof(i / n, q)), cut = pts.map(([x, y], i) => P[i].flatMap(([r, z]) => [[x + N[i][0] * r, y + N[i][1] * r, z], [x - N[i][0] * r, y - N[i][1] * r, z]]));
  const end = i => Manifold.hull(P[i].flatMap(([r, z]) => Array.from({ length: 16 }, (_, k) => [pts[i][0] + r * Math.cos(k * Math.PI / 8), pts[i][1] + r * Math.sin(k * Math.PI / 8), z])));
  return union([...cut.slice(1).map((c, i) => Manifold.hull([...cut[i], ...c])), end(0), end(n)]);
};
const flat = (pts, w) => add2(pts.slice(1).map((q, i) => circle(w / 2).translate(...pts[i]).add(circle(w / 2).translate(...q)).hull()));
const raise = (...rings) => Manifold.hull(rings.flatMap(([pts, z]) => pts.map(([x, y]) => [x, y, z])));              // outlines at several heights, for petals, drops and eyes
const crush = (r, z0, z1, n, turn = 90, R = 0.35) => union(Array.from({ length: n }, (_, i) => cyl(z1 - z0, R).translate(...at(turn + i * 360 / n, r - 0.1 + R), z0)));          // thin ribs in a round hole: 0.1 mm of each is squeezed, so a part sits tight although no two printers are alike
const grow = (a, b, p, f) => t => (b + (a - b) * (1 - t) ** p) * (t < f ? 0.57 + 0.43 * Math.sin(t / f * Math.PI / 2) : 1);
const oval = (x, y, a, b, n = 24) => Array.from({ length: n }, (_, i) => [x + a * Math.cos(i / n * 2 * Math.PI), y + b * Math.sin(i / n * 2 * Math.PI)]);

// The frame: one line grows out of each foot, gets thinner, swings up and curls
const low = p => p.map(([x, y]) => [x, y < -60 ? -60 + (y + 60) * 0.86 : y]);
const LINES = [
  [low(chain(bez([-97, -120], [-80, -118], [-69, -100], [-75, -74]), bez([-75, -74], [-82, -44], [-89.5, -18], [-87, 8]), bez([-87, 8], [-84, 42], [-54, 85], [-6, 90], 20), bez([-6, 90], [20, 92.5], [42, 96], [58, 83], 18), bez([58, 83], [68, 74], [63, 60], [53.5, 65.5], 22))), grow(12, 4.4, 0.9, 0.09)],
  [low(chain(bez([97, -120], [80, -118], [69, -100], [75, -74]), bez([75, -74], [82, -44], [92, -22], [88, 8]), bez([88, 8], [85, 30], [78, 42], [86, 57], 16), bez([86, 57], [92, 67.5], [105, 65], [102, 53], 24), bez([102, 53], [100, 46], [91.5, 48], [93.8, 55.5], 16))), grow(12, 4.4, 0.9, 0.1)],
];
const ROOTS = [low(chain(bez([-90, -119], [-60, -120], [-24, -117], [-9, -94]), bez([-9, -94], [6, -62], [46, -70], [44, -36], 20))), low(chain(bez([90, -119], [60, -120], [24, -117], [9, -94]), bez([9, -94], [-4, -70], [-34, -76], [-32, -48], 20)))];
// The same line once more behind the pond: from the box of the movement out to the rim, then down behind the frame
const LEG = low(chain(bez([38, 0], [54, 3], [67, 1], [75.5, -13], 10), bez([75.5, -13], [82, -23.5], [85, -33], [82, -44], 10), bez([82, -44], [79.5, -54], [75.4, -60], [75, -74], 8), bez([75, -74], [73.8, -92], [77, -106], [85, -122], 24)));
const PADS = [                                                                                                     // lily pads: radius, place, direction of the notch
  [16.5, -47.5, 25, 130], [10.5, -30, 51, 215], [13.5, 51, 25, 250], [8, 37, 50, 170], [8, -61, -3, 60], [18, -32, -41, 65], [13.5, 44, -31, 300], [8, 57, -9, 200]];
// Wings: outline, long vein, cross veins, the solid spot near the tip
const FORE = [chain(bez([1.5, 61], [12, 67], [28, 72.5], [37, 70]), bez([37, 70], [42, 68], [39, 62], [33, 60], 8), bez([33, 60], [22, 57], [10, 58], [1.5, 57])), bez([1, 59.3], [12, 62.5], [24, 65.5], [39, 66]),
  [[[9, 56], [10.5, 66]], [[15.5, 56], [17, 69]], [[22, 56], [23.5, 71]], [[28.3, 57], [29.5, 73]], [[34, 58], [34.4, 66]]], [[30, 74], [30, 66.2], [34.5, 66.3], [34.5, 74]]];
const HIND = [chain(bez([1.5, 56], [12, 56.5], [27, 56.5], [34.5, 51]), bez([34.5, 51], [38, 47], [33, 41.5], [26, 41], 9), bez([26, 41], [14, 40], [6, 46], [1.5, 51])), bez([1, 53.6], [11, 52], [22, 50.5], [36, 48]),
  [[[8, 42], [8.6, 58]], [[14.5, 39], [14.5, 58]], [[21, 39], [20.5, 58]], [[27, 39], [26, 58]]], [[27.5, 60], [27.3, 49.8], [31.5, 49.1], [31.5, 60]]];

export function buildArtnouveau(p) {
  const K = p.size / 209, S = pts => pts.map(([x, y]) => [x * K, y * K]), desk = [[0, Math.cos(LEAN * DEG), Math.sin(LEAN * DEG)], -DESK * K * Math.cos(LEAN * DEG)], r0 = (DR - 7) * K, r1 = (DR + 6) * K;
  const lift = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0), behind = q => q.rotate(0, 180, 0).translate(0, 0, -FACE);                     // behind: drawn with the front side on the bed, x mirrored

  // Front: pond, water rings, lily pads and the frame, all in relief ---------------------------------------------------------------------
  const thick = w => t => { const q = Math.max(4.4, w(t) * K), side = 0.9 + 0.13 * q; return [[q / 2 - 0.4, -FACE], [q / 2, -FACE + 0.4], [q / 2, side], [0.4, side + q * 0.42]]; };                        // a roof with a sharp ridge: one side catches the light, the other stays dark
  const root = t => { const k = Math.min(1, Math.max(0, (t - 0.34) / 0.14)), q = (5.6 - 2.6 * k) * K + 0.4, top = 3.4 - 1.5 * k; return [[q / 2, -FACE], [q / 2, top * 0.35], [0.4, top]]; };
  const vein = (a, b, v, w, z) => Manifold.hull([[a, v], [b, w]].flatMap(([y, q]) => [[-q / 2, y, z + 0.01], [q / 2, y, z + 0.01], [0, y, z - q / 2]]));                                // a V groove along y that gets thinner, its upper edge at height z
  const pad = (r, h, n) => poly([[0, -0.1], [r, -0.1], [r, h - 1], [r - 1, h], [0, h]]).revolve(72).subtract(union([lift(poly([[0, r * 0.06], at(-18, r * 1.3), at(18, r * 1.3)]).offset(0.5, 'Round', 2, 16), -1, h + 1),
    ...Array.from({ length: n }, (_, i) => union([vein(r * 0.17, r * 0.84, 1.5, 0.7, h), ...(r > 11 ? [-1, 1].map(k => vein(0, r * 0.3, 0.9, 0.6, h).rotate(0, 0, k * 32).translate(0, r * 0.52, 0)) : [])]).rotate(0, 0, -42 - i * 276 / (n - 1)))]));   // a lily pad with forked veins
  const drop = bez([0, DR - 7.5], [-3.6, DR - 2], [-4, DR + 3.6], [0, DR + 3.8], 14), drops = S([...drop, ...drop.slice(1, -1).reverse().map(([x, y]) => [-x, y])]), gem = S([[0, DR - 2], [1.4, DR], [0, DR + 2], [-1.4, DR]]);
  const hour = poly(drops), minute = poly(gem), ALL = Array.from({ length: 60 }, (_, i) => i), slots = add2(ALL.map(i => (i % 5 ? minute : hour).rotate(-6 * i))).offset(p.slide, 'Miter', 2);
  const face = union([poly([[0, -FACE], [R * K - 0.4, -FACE], [R * K, 0.4 - FACE], [R * K, -0.7], [R * K - 0.7, 0], [0, 0]]).revolve(160),
    ...[26.5, 41.5, 57, 69.5].map(r => poly([[r * K - 0.9, -0.1], [r * K - 0.9, 0], [r * K - 0.3, 0.6], [r * K + 0.3, 0.6], [r * K + 0.9, 0], [r * K + 0.9, -0.1]]).revolve(128)),
    ...PADS.map(([r, x, y, d]) => pad(r * K, 2, r > 11 ? 7 : 6).rotate(0, 0, -d).translate(x * K, y * K, 0)),
    ...LINES.map(([pts, w]) => sweep(S(pts), thick(w))), ...ROOTS.map(pts => sweep(S(pts), root)),
    lift(rect(-88 * K, 88 * K, -DESK * K - 3, -DESK * K + 4.8), -FACE, 1.8)]);
  const front = face.subtract(union([lift(slots, -FACE - 1, 9), lift(slots.offset(0.2, 'Miter', 2), -FACE - 1, 0.4 - FACE), shaftHole(-FACE - 1, 1), lift(rect(-62 * K, 62 * K, -DESK * K - 9, -DESK * K + 0.5), -9, 9)])).trimByPlane(...desk);      // the slots are wider on the bed side, so the first layer cannot close them. The bar between the feet stays off the desk

  // Back: box for the movement with two legs and two leaves ---------------------------------------------------------------------------------
  const FOOT = [[0, 62], [17.5, 62], [19.3, 55], [23, 46], [29.5, 36.5], [39, 28], [53, 20.5], [70, 15.5], [90, 12.8], [112, 12]], sole = y => { const h = y / K + DESK, i = FOOT.findIndex(q => q[0] >= h), [a, u] = FOOT[Math.max(0, i - 1)], [b, v] = FOOT[i < 0 ? 9 : i]; return K * (b > a ? u + (v - u) * (h - a) / (b - a) : v); };      // how far the leg reaches back, by its height above the desk
  const leg = sweep(S(LEG), (t, [, y]) => { const w = 2.7, h = sole(y); return [[w - 0.4, 0], [w, 0.4], [w, h - 1.5], [w - 1.5, h]]; });
  const bud = sweep(bez(at(22, TUBE - 2), at(26, (TUBE + r0) / 2 + 2), at(44, r0 - 8 * K), at(45, 84.5 * K), 16), t => { const k = Math.max(0, (t - 0.5) / 0.5), w = 2.3 + 3.6 * Math.sin(Math.PI * k ** 0.9) ** 1.2 - 1.1 * k; return [[w - 0.4, 0], [w, 0.4], [w, 4.4], [0.4, 4.4 + w * 0.9]]; });
  // The gold ring has a narrow waist under every arm: short bridges for the printer, and legs and ring cannot turn against each other
  const both = q => q.add(q.mirror([1, 0, 0])), W = [(DR - 3.3) * K, (DR + 3.3) * K], belt = poly([[W[0] - 0.3, -1], [W[1] + 0.3, -1], [W[1] + 0.3, DISC + 0.2], [W[0] - 0.3, DISC + 0.2]]).revolve(160);
  const box = poly([[0, 0], [TUBE - 0.4, 0], [TUBE, 0.4], [TUBE, DEEP - 0.8], [TUBE - 0.8, DEEP], [TUBE - SKIN, DEEP], [TUBE - SKIN, DEEP - CLICK + 0.7], [TUBE - SKIN + 0.7, DEEP - CLICK], [TUBE - SKIN, DEEP - CLICK - 0.7], [TUBE - SKIN, FLOOR], [0, FLOOR]]).revolve(160);
  const legs = both(leg), arms = union([legs, both(bud)]).subtract(union([cyl(99, TUBE - 1).translate(0, 0, -1), belt])), under = both(bud).add(legs).project();
  const back = union([behind(union([box, arms])), seat(WALL)]).subtract(union([shaftHole(-WALL - 1, 1), collarHole(-WALL - 1, -WALL + 1.1)])).trimByPlane(...desk);

  // Gold ring with all 60 marks ---------------------------------------------------------------------------------------------------------------
  const ring = circle(r1).subtract(circle(r0)).subtract(under.offset(p.slide, 'Round', 2, 16).subtract(circle(W[1]).subtract(circle(W[0])))).offset(-0.9, 'Round', 2, 16).offset(0.9, 'Round', 2, 16);
  // The back part holds the ring only in its upper half. So every drop has two thin ribs that are squeezed in its slot: without them the lower half hangs loose
  const side = drops.reduce((a, q) => (q[0] > a[0] ? q : a)), rib = cyl(FACE - 0.6, 0.4).translate(0, 0, -FACE - 0.1).add(cyl(0.45, 0.4, 0.1).translate(0, 0, -0.71)), ribs = union([-1, 1].map(k => rib.translate(k * (side[0] + p.slide + 0.1 - 0.4), side[1], 0)));
  const marks = union([lift(ring, -FACE - DISC, -FACE), ...ALL.map(i => (i % 5
    ? union([lift(minute, -FACE - 0.1, 0.4), raise([gem, 0.4], [[[0, DR * K]], 1.5])]) : union([ribs, lift(hour, -FACE - 0.1, 0.9), raise([drops, 0.9], [[[0, (DR - 4) * K]], 2], [[[0, (DR + 1) * K]], 2.7])])).rotate(0, 0, -6 * i))]);

  // Lid: the same lily once more, as big as the box ---------------------------------------------------------------------------------------
  const petal = (L, W, r = 0) => { const c = bez([0, r], [W, r + (L - r) * 0.3], [W * 0.95, r + (L - r) * 0.72], [0, L], 12); return [...c, ...c.slice(1, -1).reverse().map(([x, y]) => [-x, y])]; }, spin = (n, pts, turn) => ringOf(n, poly(pts), turn);
  const back0 = -FACE - DEEP, WHEEL = -Math.atan2(MOVEMENT.wheel[0], MOVEMENT.wheel[1]) / DEG, rows = [[6, petal(33, 13.6, 5), 0], [6, petal(42.5, 17, 5), 30], [12, petal(50, 12.5, 5), 15]], cut = ([r, z]) => [r, z - LID];
  const rowOf = ([n, pts, t]) => add2(spin(n, pts, WHEEL + t)), groove = pts => sweep(pts, () => [[1, -0.1], [0.9, 0], [0.1, 0.8]].map(cut)), lines = [sweep(oval(0, 0, 6.5, 6.5), () => [[1, -0.1], [0.9, 0], [0.1, 0.8]].map(cut))];      // V grooves on the face that lies on the bed: three rows of petals
  rows.reduce((inner, q, i) => { const [n, pts, t] = q, one = union([groove(pts), ...(i < 2 ? [vein(...[[12, 27], [35.5, 40]][i], 1.8, 0.8, 0).rotate(0, 180, 0).translate(0, 0, -LID)] : [])]); lines.push(union(Array.from({ length: n }, (_, k) => one.rotate(0, 0, WHEEL + t + k * 360 / n))).subtract(lift(inner, -9, 9))); return inner.add(rowOf(q)); }, circle(6.5));
  const leaf = circle(TUBE - 0.5).add(rowOf(rows[2])), I = TUBE - SKIN - 0.2, tongue = poly([[I - 1.2, -0.1], [I, -0.1], [I, CLICK - 0.8], [I + 0.65, CLICK - 0.1], [I + 0.65, CLICK + 0.1], [I, CLICK + 0.75], [I - 0.4, CLICK + 2], [I - 1.2, CLICK + 2]]).revolve(160).intersect(lift(add2(ringOf(4, poly([[0, 0], [60, -7.5], [60, 7.5]]), 20)), -1, 20));
  const lid = union([lift(leaf.offset(-0.5, 'Round', 2, 16), -LID, 0), lift(leaf, 0.5 - LID, 0), tongue]).subtract(union([...lines, lift(circle(10.4).translate(0, Math.hypot(...MOVEMENT.wheel)).add(circle(0.8).translate(0, 37)).hull().rotate(WHEEL), -9, 1)])).translate(0, 0, back0);

  // Hands ------------------------------------------------------------------------------------------------------------------------------
  const FY = 45 * K, G = 2.8, hourBar = 1.2, high = 5.2, up = 1.5, lily = [0, FY], RIM = HUB.minute + 0.95, POST = 6.7;      // high: height of the flower, up: more air for the dragonfly above it, RIM and POST: edge and round post of the minute hub
  const stemLine = S(bez([0, 0], [-9, 10], [-7, 24], [0, 45])), stem = flat(stemLine, 3.4), disc = circle(4.2).translate(...lily);
  const tail = S(bez([0, 51], [-1.8, 38], [2.2, 22], [0, 8], 28)), curl = S(chain(bez([0, -5], [-1.6, -14], [-13.5, -20], [-10.5, -31.5], 18), bez([-10.5, -31.5], [-7.5, -42.5], [7.5, -43], [9, -32], 22), bez([9, -32], [9.5, -24], [-1.5, -22.5], [-2, -30], 18)));
  const bold = p.wings === 'bold', LINE = bold ? 1.6 : 1.25, wing = ([c, mid, cross, spot]) => {
    const O = poly(S(c)), net = add2([flat(S(mid), LINE), ...cross.filter((_, i) => !bold || i % 2).map(q => flat(S(q), LINE))]), holes = O.offset(-LINE - 0.1, 'Round', 2, 24).subtract(net.add(poly(S(spot)))).offset(-0.35, 'Round', 2, 16).offset(0.35, 'Round', 2, 16);
    return O.subtract(add2(holes.decompose().filter(h => h.area() > 1.5)));
  };
  const wings = pair(wing(FORE).add(wing(HIND)));
  const hands = handSet(p, { wall: WALL, gap: G, hour: { shape: stem.add(disc).add(rect(-3, 3, -20 * K, -5)).subtract(circle(HUB.hour + 0.4)), color: 'a', bar: hourBar, dotAt: 99 }, minute: { shape: circle(RIM), color: 'b', bar: 1, closed: true, dotAt: 99, up }, second: null });
  const [low1, low2] = hands.low, parts = hands.parts, core = (r, z) => cyl(99, r).translate(0, 0, z);
  // Hour: green stem with a leaf on the other side as a counterweight. The cream flower is pressed on its round peg, the stem runs in a slot under it
  const ridge = (pts, w, h, side = 0.45) => sweep(pts, t => [[w(t) / 2, 0], [w(t) / 2, h(t) * side], [0.4, h(t)]]), stemTop = ridge(stemLine.filter(([x, y]) => Math.hypot(x, y - FY) > 15 * K), () => 3.4, t => t < 0.75 ? 2.6 : 2.6 - 5.4 * (t - 0.75));
  const hourTop = union([stemTop, pad(15 * K, 3.4, 7).intersect(core(99, 0)).rotate(0, 0, 180).translate(0, -23 * K, 0)]).subtract(core(HUB.hour + 0.4, -1)).add(lift(disc, 0, 2.5)).add(lift(circle(3.8).translate(...lily), 0, 3)).translate(0, 0, low1);
  const row = (L, W, z0, z1, turn) => union(Array.from({ length: 8 }, (_, i) => { const q = petal(L * K, W * K); return raise([q, 0], [q, z0], [[[-0.4, L * K * 0.3], [0.4, L * K * 0.3], [0.4, L * K * 0.84], [-0.4, L * K * 0.84]], z1]).rotate(0, 0, turn + i * 45); }));
  const flower = union([row(17.5, 6.3, 1.1, 2.9, -16), row(12.5, 4.6, 2.6, 4.2, 6.5), raise([oval(0, 0, 4.6, 4.6), 0], [oval(0, 0, 4.6, 4.6), 3.6], [oval(0, 0, 1.4, 1.4), 4.6]), ...Array.from({ length: 10 }, (_, i) => raise([oval(0, 3.6, 1.15, 1.3, 10), 3], [oval(0, 3.6, 1.1, 1.2, 10), 4.4], [oval(0, 3.5, 0.4, 0.4, 10), high]).rotate(0, 0, i * 36))]).translate(0, FY, 0)                                       // one petal lies over the stem
    .subtract(union([lift(stem.offset(p.slide, 'Round', 2, 16), -1, hourBar + 0.2), lift(circle(4.2 + p.press).translate(...lily), -1, 3.2)])).add(crush(4.2, 0, 3.2, 3, 0).translate(...lily, 0)).translate(0, 0, low1);
  // Minute: a small hub sits on the shaft, the dragonfly is pressed over its post. So the three sizes are tried without touching the wings.
  // The curl is thick on purpose, it is the counterweight of the wings
  const along = (pts, t) => { const i = t * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(i)); return pts[j].map((v, k) => v + (pts[j + 1][k] - v) * (i - j)); }, B = 7;
  const bead = (a, b) => sweep([0, 0.16, 0.84, 1].map(t => along(tail, a + (b - a) * t)), t => { const k = t > 0 && t < 1 ? 1 : 0.62, w = k * (2 - 0.3 * a); return [[w, 0], [w, 0.9 * k], [0.4, 2.6 * k]]; });
  const egg = (x, y, a, b, h) => raise([oval(x, y, a, b), 0], [oval(x, y, a, b), h * 0.35], [oval(x, y, a * 0.75, b * 0.78), h * 0.8], [oval(x, y, a * 0.3, b * 0.4), h]), spot = petal(RIM + 1, 3.1, 5.5);
  const fly = union([lift(wings, 0, 1), ...Array.from({ length: B }, (_, i) => bead(i / B, (i + 1) / B)), egg(0, 56.5 * K, 3.9, 7.6 * K, 2.9), egg(0, 65.3 * K, 2.4, 2.6, 2.2), ...[-1, 1].map(s => egg(s * 2.6, 67 * K, 2.8, 2.9, 2.7)), ridge(curl, t => 4.8 - 1.2 * t, t => 4.8 - 0.8 * t, 0.62),
    lift(circle(8), 0, 3.2), ...Array.from({ length: 12 }, (_, i) => raise([spot, 0], [spot, 0.8], [[[-0.4, 7.7], [0.4, 7.7]], 3.2], [[[0, RIM]], 1.6]).rotate(0, 0, i * 30))]).subtract(core(POST + p.press, -1)).add(crush(POST, 0, 3.2, 6, 30)).subtract(cyl(0.7, POST + p.press + 0.7, POST + p.press)).translate(0, 0, low2 + 1);
  const cap = Math.max(hands.top, low2 + 5.2);
  for (const q of parts) {
    if (q.id.startsWith('hour')) { q.solid = q.solid.add(hourTop).subtract(union([-11, -14].slice(0, +q.id.slice(4)).map(y => cyl(0.5, 0.8).translate(0, y, low1 - 0.01)))); continue; }          // dots below the spares
    const hollow = union(cyl(30, HUB.minute + 0.1).translate(0, 0, low2 - 0.1).subtract(q.solid).decompose().filter(c => c.boundingBox().min[2] < low2)), ringAt = (r, z) => [oval(0, 0, r, r, segs(POST)), z];                    // the hollow for the shaft stays free
    q.solid = q.solid.add(raise(ringAt(POST, low2), ringAt(POST, low2 + 3.6), ringAt(POST - 0.5, low2 + 4.2), ringAt(4.4, (low2 + 4.2 + cap * 2) / 3), ringAt(2.2, cap)).subtract(hollow)).subtract(union([-15, 15].slice(0, +q.id.slice(6)).map(a => cyl(0.5, 0.8).translate(0, 7.9, low2 - 0.01).rotate(0, 0, a))));
    q.name = q.id === 'minute' ? 'Hub of the dragonfly' : q.name.replace('minute hand', 'hub');
  }

  const stand = new Matrix4().makeBasis({ x: 1, y: 0, z: 0 }, { x: 0, y: Math.sin(LEAN * DEG), z: Math.cos(LEAN * DEG) }, { x: 0, y: -Math.cos(LEAN * DEG), z: Math.sin(LEAN * DEG) }).setPosition(0, DESK * K * Math.sin(LEAN * DEG) - 28, DESK * K * Math.cos(LEAN * DEG));
  const e = stand.elements, out = k => [e[8] * k, e[9] * k, e[10] * k], still = () => stand.clone(), same = q => q;
  const all = [
    { id: 'front', name: 'Front with pond and frame', qty: 1, color: 'a', solid: front, print: same, note: 'Prints with the picture up' },
    { id: 'back', name: 'Back with legs', qty: 1, color: 'a', solid: back, print: q => q.rotate(0, 180, 0), note: 'Use a brim' },
    { id: 'marks', name: 'Ring with 60 marks', qty: 1, color: 'b', solid: marks, print: same },
    { id: 'lid', name: 'Lily lid', qty: 1, color: 'c', solid: lid, print: same },
    { id: 'hourlily', name: 'Water lily', qty: 1, color: 'c', solid: flower, print: same },
    { id: 'minutefly', name: 'Dragonfly', qty: 1, color: 'b', solid: fly, print: same },
    ...parts,
  ];
  const inst = [{ part: 'front', at: still, away: [0, 0, 0] }, { part: 'marks', at: still, away: out(-40) }, { part: 'back', at: still, away: out(-90) }, { part: 'lid', at: still, away: out(-170), shell: true }, ...handInst(hands, stand, out, 45), { part: 'hourlily', at: s => turned(stand, s.h), away: out(52) }, { part: 'minutefly', at: s => turned(stand, s.m), away: out(108) }];
  const placed = union([front, back]).transform(e), foot = placed.slice(0.1).bounds(), size = placed.boundingBox(), w0 = size.max[0] - size.min[0], tall = [size.min[2], size.max[2]], three = p.sizes === 'three';
  return { parts: all, inst, bought: [...movementBought(p, WALL, stand, out, -130)], motion: clockMotion(), wall: WALL, inside: true, foot: [foot.min[0], foot.max[0], foot.min[1], foot.max[1]],
    look: { assembled: [0.35, -1.3, 0.25], exploded: [1.3, -0.95, 0.4], inside: [-0.7, 1.2, 0.5] },
    shopping: [BUY.movement, BUY.battery],
    steps: [
      'Lay the front on its face on a thick folded towel. Put the ring with the 60 marks on it, marks down, the long side without notches next to the feet. Press on the back of every drop until all marks stand out in front.',
      'Put the back part on top. Its two legs and two leaves drop into the four notches of the ring.',
      `${HAND_STEPS.movement.replace('Put the brass', 'Now hold all parts together and stand the clock on its feet. Put the brass')} This nut holds the whole clock together, so make it firm.`,
      `Leave the metal hands in the bag.${three ? ' Try the hour hand on the shaft, still without its flower. If it is loose, take the one with one dot below. If it is too tight, take the one with two dots. Then pull it off again.' : ' This clock has no second hand.'}`,
      `Press the water lily onto the round peg of the hour hand, so that the stem lies in the slot under the flower. Then push the hand on with the flower at 12. Leave about 3 mm between the stem and the flat pond, so that the flower passes over the lily leaves. Do not press the hand down to the stop.`,
      `${three ? 'Find the small round hub that fits the thin shaft in the same way. Press the dragonfly over it on a table' : 'Put the small round hub on a table and press the dragonfly over it'}, then push both on with the head at 12. Press on the middle, never on the wings.`,
      'Turn the small wheel on the back of the movement through 12 hours and check that nothing touches. Then put the battery in and set the time.',
      'Click the lily lid onto the box behind, with its opening over the small wheel. So you can set the time without taking it off. For a new battery, pull the lid off at the tips of its petals.',
    ],
    facts: () => [['Size', `${w0.toFixed(0)} × ${(tall[1] - tall[0]).toFixed(0)} × ${(size.max[1] - size.min[1]).toFixed(0)} mm`], ['Landings', '11 in 12 hours, one every 65 minutes'], ['Pieces', `8 for the clock${p.sizes === 'three' ? ', 4 spare sizes' : ''}`], ['Movement', 'Silent, 56 × 56 mm, one AA battery']] };
}
export default { ...artnouveau, build: buildArtnouveau };
