// Wall clock with Anatolian Seljuk star geometry. One endless net of 12-pointed stars covers the square. The net inside the circle is the minute hand:
// it meets the fixed net at 12 places only, so every 5 minutes all lines run through without a break.
// The fixed net is not a loose lattice, it is one piece with the walnut frame. The cream front goes in from behind, its panels come up between the lines.
// Then the turquoise back clicks into the frame and holds everything. Frame, front and back look the same in all four directions, so nothing can go in the wrong way.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, union } from './kit.js';
import { rect, add2, around } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, handInst, turned, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { SHOP, SCREW, screwBought } from './extras.js';
import { hook } from './hang.js';

const FINE = { layer: 0.12 };
export const selcuklu = {
  id: 'selcuklu', family: 'school', school: 'Anatolian Seljuk geometry, 12th to 13th century',
  title: 'Closing star', tab: 'Closing star',
  tagline: 'One endless net of 12-pointed stars. Its round middle is the minute hand, and every 5 minutes all lines meet again.',
  moment: { label: 'Close the net', at: 36000, from: 35100 },
  colors: [['Frame, net and minute hand', '#4e2a12'], ['Panels and second hand', '#ecdfc3'], ['Hour star and corner stars', '#14a3a6']],
  palettes: [['Walnut', ['#4e2a12', '#ecdfc3', '#14a3a6']], ['Ebony', ['#26221f', '#e9dcc0', '#b8442a']], ['Cobalt', ['#1f3f78', '#f1ede2', '#dca13a']]],
  params: [
    { key: 'panels', label: 'Panels between the lines', options: [['framed', 'Carved frame'], ['plain', 'Plain']], value: 'framed', group: 'Shape' },
    { key: 'marks', label: 'Minute marks', options: [['all', 'Every minute'], ['none', 'None']], value: 'all', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Selçuklu yıldızlı duvar saati',
    parts: {
      ...HAND_WORDS, net: 'Yıldız ağlı çerçeve', front: 'Ön plaka (kabartma panelli)', back: 'Arka taşıyıcı (dört kollu)', hourplate: ['Akrep yıldızı', FINE], minuteplate: ['Yelkovan ağı', FINE], second: ['Saniye yıldızı', FINE], secondcap: ['Saniye yıldızının külahı', FINE],
      hour: ['Akrep göbeği', FINE], minute: ['Yelkovan göbeği', FINE], hour1: ['Yedek akrep göbeği, dar delikli', FINE], hour2: ['Yedek akrep göbeği, geniş delikli', FINE], minute1: ['Yedek yelkovan göbeği, dar delikli', FINE], minute2: ['Yedek yelkovan göbeği, geniş delikli', FINE],
    },
    notes: [
      'Yıldız ağlı çerçeve, ön yüzü tablaya bakacak şekilde basılıyor. En çok o yüz görünecek, bu yüzden temiz ve dokulu (textured) PEI tabla kullanın.',
      'Çerçevedeki ağın çizgileri tablaya yalnızca 1 mm genişlikte değiyor. İlk katmanı yavaş basın.',
      'Ön plakanın panelleri üstte kalıyor. Üst katman desenini tek yönlü (monotonic) seçin, ütüleme (ironing) yapmayın.',
      'Üç tabla yetiyor. Hazır tabla dosyalarında yelkovan ağı çerçevenin ortasındaki boşlukta, saniye yıldızı ön plakanın deliğinde duruyor.',
      'Yelkovan ağı geniş ve ince. Tabla soğuyunca bükmeden alın, iki karton arasında düz paketleyin.',
      'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.',
    ],
    checks: () => ['Yelkovan ağı düz olmalı, masaya koyunca hiçbir yeri havada kalmamalı.', 'Ön plaka çerçeveye arkadan elle girmeli, paneller ağın gözlerine oturmalı.', 'Arka taşıyıcıyı denemek için çerçeveye bastırmayın. Tık diye oturuyor ve geri çıkması zor.', HAND_CHECK.replace('yelkovanların', 'yelkovan göbeklerinin')],
  },
};

const DEG = Math.PI / 180, R = 75, H = 104, W = 2.2, SPLIT = 0.6, AIR = 0.7;                                       // circle of contact points, half the square, width of a line, groove beside a crossing, half the gap around the turning net
const WALL = 3, DEEP = WALL + MOVEMENT.d + 1.5, FLOOR = 1.2, GAP = 1.4, BAR = 1, REST = 54;                      // back plate, depth to the wall, cream floor of the round well, air between the hands, thickness of the moving net, height of the screw
const at = (a, r) => [r * Math.sin(a * DEG), r * Math.cos(a * DEG)], star12 = (r, turn = 15) => poly(Array.from({ length: 12 }, (_, i) => at(turn + i * 30, r)));   // flat sides at 0, 30, 60 ... for turn = 15
const up = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0), quad = l => l.flatMap(s => [0, 1, 2, 3].map(i => s.map(q => { let [x, y] = q; for (let k = 0; k < i; k++) [x, y] = [y, -x]; return [x, y]; })));

// The net: straight lines. 12 of them join contact point k with k + 5: the star. It stands at every node of a square grid with step 2 R; between four stars lies an 8-pointed corner star in a square
const star = (x, y) => Array.from({ length: 12 }, (_, k) => [at(k * 30, R), at(k * 30 + 150, R)].map(p => [p[0] + x, p[1] + y]));
const A = 0.5 * R, B = Math.cos(30 * DEG) * R, E = 0.2588 * R, flip = l => l.flatMap(s => [s, s.map(([x, y]) => [y, x])]);
const FIXED = [...[[0, 1], [1, 0], [0, -1], [-1, 0]].flatMap(([x, y]) => star(x * 2 * R, y * 2 * R)), ...quad([
  ...flip([[[A, B], [1.134 * R, 1.5 * R]], [[A, B], [0.5359 * R, R]], [[A, 2 * R - B], [0.5359 * R, R]]]), [[A, 2 * R - B], [2 * R - B, A]], [[B, 1.5 * R], [1.5 * R, B]],
  [[R - E, R - E], [R + E, R - E]], [[R - E, R - E], [R - E, R + E]], [[R + E, R - E], [R + E, R + E]], [[R - E, R + E], [R + E, R + E]]])].map(clip).filter(Boolean);
function clip([a, b]) { let t0 = 0, t1 = 1; for (const i of [0, 1]) for (const s of [1, -1]) { const d = s * (b[i] - a[i]), q = H - 1 - s * a[i]; if (Math.abs(d) < 1e-9) { if (q < 0) return; } else if (d > 0) t1 = Math.min(t1, q / d); else t0 = Math.max(t0, q / d); } return t1 - t0 > 0.01 && [t0, t1].map(t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
// Crossings go over and under in turn: list of [line on top, line below]
function weave(S) {
  const X = [], on = S.map(() => []);
  S.forEach(([a, b], i) => S.forEach(([c, d], j) => { if (j <= i) return; const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], k = r[0] * s[1] - r[1] * s[0]; if (Math.abs(k) < 1e-6) return;
    const q = [c[0] - a[0], c[1] - a[1]], t = (q[0] * s[1] - q[1] * s[0]) / k, u = (q[0] * r[1] - q[1] * r[0]) / k; if (Math.min(t, 1 - t, u, 1 - u) > 1e-4) { const x = { i, j }; X.push(x); on[i].push([t, x]); on[j].push([u, x]); } }));
  on.forEach(l => l.sort((a, b) => a[0] - b[0]));
  for (const x0 of X) if (x0.over === undefined) { x0.over = x0.i; const todo = [x0]; while (todo.length) { const x = todo.pop(); for (const i of [x.i, x.j]) { const l = on[i], k = l.findIndex(q => q[1] === x); for (const y of [l[k - 1]?.[1], l[k + 1]?.[1]]) if (y && y.over === undefined) { y.over = x.over === i ? y.i + y.j - i : i; todo.push(y); } } } }
  return X.map(x => [x.over, x.i + x.j - x.over]);
}
// Lines as solids: straight sides, then a bevel up to the flat `top`. At a crossing the line below is lowered by `cut` on both sides of the other one. Where two lines end in the same point, both are made a little longer, so their edges meet like in a picture frame
const dir = ([a, b]) => Math.atan2(b[1] - a[1], b[0] - a[0]) / DEG, len = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]), along = (solid, s) => solid.rotate(0, 0, dir(s)).translate(s[0][0], s[0][1], 0);
const miter = (S, i, e) => { const p = S[i][e]; for (let j = 0; j < S.length; j++) if (j !== i) for (const f of [0, 1]) if (Math.hypot(S[j][f][0] - p[0], S[j][f][1] - p[1]) < 0.01) { const t = Math.abs(((dir(S[j]) + (f ? 180 : 0) - dir(S[i]) - (e ? 0 : 180)) % 360 + 540) % 360 - 180); if (t < 100) return Math.tan(t * DEG / 2); } return 0; };
const shape = (S, i, w) => { const [a, b] = [0, 1].map(e => miter(S, i, e) * w / 2), L = len(S[i]); return [[-a, -w / 2], [L + b, -w / 2], [L + b, w / 2], [-a, w / 2]]; }, outline = S => add2(S.map((s, i) => poly(shape(S, i, W)).rotate(dir(s)).translate(...s[0])));
function net(S, z0, z1, top, cut) {
  const X = weave(S), step = [[W, z0], [W, z1 - (W - top) / 2], [top, z1]];
  return union(S.map((s, i) => { const beam = along(Manifold.hull(step.flatMap(([w, z]) => shape(S, i, w).map(q => [...q, z]))), s), over = X.filter(x => x[1] === i).map(([o]) => along(up(rect(-1, len(S[o]) + 1, -W / 2 - SPLIT, W / 2 + SPLIT), z1 - cut, z1 + 1), S[o])); return over.length ? beam.subtract(union(over)) : beam; }));
}
// A plate whose outline moves inwards on the way up (d1) or starts further in (d0): for bevels on outlines of any shape
const inset = (l, d) => l.map((v, i) => { const p = l[(i + l.length - 1) % l.length], n = l[(i + 1) % l.length], u = ([a, b], [c, e]) => { const k = Math.hypot(c - a, e - b); return [(b - e) / k, (c - a) / k]; }, [a, b] = [u(p, v), u(v, n)], k = d / (1 + a[0] * b[0] + a[1] * b[1]); return [v[0] + (a[0] + b[0]) * k, v[1] + (a[1] + b[1]) * k]; });
function taper(cs, z0, z1, d0, d1) {
  const loops = cs.toPolygons().map(l => Array.from(l, q => [q[0], q[1]])), from = loops.flat(), [low, high] = [d0, d1].map(d => loops.flatMap(l => inset(l, d)));
  return cs.extrude(z1 - z0).warp(v => { let k = 0, best = 1e9; from.forEach((q, i) => { const e = (q[0] - v[0]) ** 2 + (q[1] - v[1]) ** 2; if (e < best) [best, k] = [e, i]; }); const q = (v[2] > (z1 - z0) / 2 ? high : low)[k]; v[0] = q[0]; v[1] = q[1]; }).translate(0, 0, z0);
}
const ring = (r0, r1) => circle(r1).subtract(circle(r0)), sq = r => rect(-r, r, -r, r), four = f => [0, 90, 180, 270].map(f);

export function buildSelcuklu(p) {
  const s = p.slide, outside = star12((R + AIR) / Math.cos(15 * DEG)), inside = star12((R - AIR) / Math.cos(15 * DEG)), hole = circle(R + AIR + 0.1), all = outline(FIXED);

  // Hands first: they say how high the fixed net has to stand ---------------------------------------------------------------------------
  const ray = (a, tip, base) => poly([[0, 0], at(a - 15, base), at(a, tip), at(a + 15, base)]), rays = Array.from({ length: 12 }, (_, i) => [i * 30, i ? 38 : 65, i ? 19.7 : 34]);
  const boss = star12(25.5), netFlat = outline(star(0, 0)).intersect(inside), hands = handSet(p, { wall: WALL, gap: GAP,
    hour: { shape: add2(rays.map(q => ray(...q))), color: 'c', hub: 'c', plate: 'star', bar: 0.8 },
    minute: { shape: netFlat.add(boss), color: 'a', hub: 'a', plate: 'net', bar: BAR, up: 1.4 },
    second: { shape: circle(HUB.rim), color: 'b' } });
  const [low1, low2, low3] = hands.low, part = id => hands.parts.find(q => q.id === id), zh = low1 + 0.6, zm = low2 + 0.6, FRONT = zm + BAR;
  const bore = (r, z) => up(circle(r + 0.95 + 0.05 + p.press), z - 1, z + 9);
  // Hour: every ray has a ridge from the middle to its tip
  part('hourplate').solid = union(rays.map(([a, tip, base]) => Manifold.hull([[0, tip, 0], [0, tip, 0.4], ...[-15, 15].flatMap(d => [0, 0.4].map(z => [...at(d, base), z])), [0, 0, 0], [0, base * 0.97, tip > 50 ? 3.2 : 2.6], [0, 0, 3.2]]).rotate(0, 0, -a))).subtract(up(circle(13), 2.4, 9)).translate(0, 0, zh).subtract(bore(HUB.hour, zh));
  // Minute: the net, a flat bowl in the middle and one filled point with a fold
  const q = 0.5176 * R, kite = poly([[0, R], at(15, q), [0, 0.366 * R], at(-15, q)]).offset(W / 2, 'Miter', 9).intersect(inside), fold = [[0.3662 * R - 1, 0.5], [q, 3], [R - AIR, 0.7]];
  const dart = union([Manifold.hull([...kite.toPolygons()[0]].flatMap(([x, y]) => [[x, y, 0], [x, y, 0.5]]).concat([[0, ...fold[1]], [0, R - AIR - 0.5, 0.8]])).subtract(Manifold.hull([[0, 32, 0], [-2.6, q, -0.01], [2.6, q, -0.01], [0, q, 2.5], [0, 62, 0]])), ...[0, 1].map(i => Manifold.hull([fold[i], fold[i + 1]].flatMap(([y, z]) => [[-0.45, y, z - 0.5], [0.45, y, z - 0.5], [-0.45, y, z + 0.35], [0.45, y, z + 0.35]])))]).intersect(up(inside, 0, 9));
  const RIM = 2.4, inner = boss.offset(-1, 'Miter', 9), nick = Manifold.hull([[0, 26, 0.4], [0, 22, 4.4]].flatMap(([, y, z]) => [[-0.5, y + 0.1, z + 0.1], [0.5, y + 0.1, z + 0.1], [0, y - 0.3, z - 0.3]]));
  const bowl = union([up(boss, 0, BAR), taper(boss, BAR - 0.001, BAR + RIM, 0, RIM)]).subtract(union([up(inner, 0.4, BAR), taper(inner, BAR - 0.002, BAR + RIM + 0.01, 0, RIM), around(12, nick, 15)])).add(union(Array.from({ length: 12 }, (_, i) => up(rect(-0.4, 0.4, 10, 24), 0, 1).rotate(0, 0, i * 30)))).add(up(circle(11), 0, 1));
  part('minuteplate').solid = union([net(star(0, 0), 0, BAR, 0.8, 0.4).intersect(up(inside.subtract(boss), -1, 9)), dart.subtract(up(boss, -1, 9)), bowl]).translate(0, 0, zm).subtract(bore(HUB.minute, zm));

  // Second: a small 12-sided tower roof. Its ridges run out into the 12 points of a star. A walnut cap closes it
  const top3 = hands.top, seam = top3 - 0.9, cone = z => HUB.rim - (HUB.rim - 4.4) * Math.max(0, z - low3 - 1.2) / (top3 - 1.7 - low3), rim = cone(seam), second = part('second');
  const knee = low3 + 2.2, wide = cone(knee), side = (r, z) => [-15, 15].map(d => [...at(d, r - 0.1), z]);
  const point = union([Manifold.hull([[0, 18.2, low3], [0, 18.2, low3 + 0.5], ...side(HUB.rim, low3), ...side(HUB.rim, low3 + 0.8), ...side(wide, knee), [0, wide + 1, knee]]), Manifold.hull([...side(wide, knee), [0, wide + 1, knee], ...side(rim, seam), [0, rim + 0.3, seam]])]), core = poly([[0, low3 - 1], [HUB.rim - 0.4, low3 - 1], [HUB.rim - 0.4, low3 + 1.2], [rim - 0.4, seam], [0, seam]]).revolve(96);
  second.solid = second.solid.add(around(12, point).subtract(core));
  const fluted = k => poly(Array.from({ length: 24 }, (_, i) => at(i * 15, (i % 2 ? rim + 0.75 : rim + 1.5) * k)));
  const cap = union([up(fluted(1), seam, seam + 0.5), fluted(1).extrude(3, 0, 0, [0.16, 0.16]).translate(0, 0, seam + 0.49)]).subtract(poly([[0, seam - 1], ...[[rim, seam - 1], [rim, seam], [4.4, top3 - 0.5], [3.8, top3 + 0.05]].map(([r, z]) => [r + 0.05 + p.press, z]), [0, top3 + 0.05]]).revolve(96));

  // Frame: border, net and a wall around it in one piece. It prints on its face, so every line stands on the bed ----------------------------
  const low = FRONT - 3.4, EDGE = 4, SIDE = 1.6, END = 3 - DEEP, IN = H - SIDE, flatBorder = sq(H).subtract(sq(H - EDGE));
  const bev = (r, z0, z1, d) => Manifold.hull([up(sq(r), z0, z0 + 0.01), up(sq(r + d), z1 - 0.01, z1)]), groove = z => up(sq(H + 1), z - 0.6, z + 0.6).subtract(bev(H - 0.6, z - 0.01, z + 0.6, 0.61).add(bev(H, z - 0.6, z + 0.01, -0.61)));
  const ridge = Manifold.hull([[-2.5, IN + 0.1], [2.5, IN + 0.1]].flatMap(([x, y]) => [[x, y, -2.45 + s], [x, y, -3.65 - s]]).concat([[-2.5, IN - s - 0.5, -2.95], [2.5, IN - s - 0.5, -2.95]]));          // the back clicks in behind eight of these
  const frame = union([up(flatBorder, low, FRONT), up(sq(H).subtract(sq(IN)), END, low + 0.1), ...four(a => union([-80, 80].map(x => ridge.translate(x, 0, 0))).rotate(0, 0, a)), net(FIXED, low, FRONT, 1, 1.2).intersect(up(sq(H - 2).subtract(outside), low - 1, FRONT + 1))])
    .subtract(union([up(sq(H + 1), FRONT - 0.7, FRONT + 1).subtract(bev(H, FRONT - 0.7, FRONT + 0.01, -0.71)), bev(H - EDGE, FRONT - 0.7, FRONT + 0.01, 0.71).intersect(up(sq(H).subtract(all), FRONT - 1, FRONT + 1)), groove(low - 2), groove(END + 2.5)]));

  // Front: one cream plate. Its panels come up between the lines of the net, the round middle lies lower -------------------------------------
  const g = s + 0.1, lines = all.subtract(outside), PAD = FRONT - 1.6, TILE = FRONT - 0.8, jewel = sq(9.5).add(sq(9.5).rotate(45)), corners = add2([1, -1].flatMap(x => [1, -1].map(y => jewel.translate(x * R, y * R))));
  const cells = sq(H - EDGE - g).subtract(lines.offset(g, 'Miter', 3)).subtract(hole).offset(-0.5, 'Miter', 3).offset(0.5, 'Miter', 3).decompose(), open = (c, d, e) => c.offset(-d - e, 'Miter', 3).offset(e, 'Miter', 3).simplify(0.01), big = cells.filter(c => c.area() > 200).map(c => open(c, 1.2, 0.9));   // `open` also takes away corners that are too short for the bevel
  const marks = add2(Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5).map(i => poly([[-0.95, 74], [0.95, 74], [0, 69]]).rotate(-6 * i)));
  let front = union([up(sq(IN - 1.5).subtract(hole), 0, low - 0.1), up(hole, 0, FLOOR), ...cells.map(c => up(c, 1, PAD)), ...big.map(c => taper(c, PAD - 0.01, TILE, 0, 0.8))]);
  const cuts = [up(circle(22.5), -1, 9), up(corners, -1, 20), taper(corners.offset(1, 'Miter', 3), TILE - 1, TILE + 0.01, 1, 0)];
  if (p.marks === 'all') cuts.push(up(marks, -1, 3));
  if (p.panels === 'framed') for (const c of big) { const f = open(c, 2.9, 0.7); if (f.area() > 60 && f.intersect(corners).area() < 1) cuts.push(taper(f, TILE - 0.6, TILE + 0.01, 0.6, 0)); }
  front = front.subtract(union(cuts)).simplify(0.01);

  // Back: a turquoise cross. Its flat front shows in the corner stars, it holds the movement and the hook, and its eight springy feet click into the frame -----
  const foot = union([up(rect(64, IN - s, 94.6, IN - s).subtract(rect(66, 94, IN - s - 2.6, IN - s - 1.45)), -2.4, 0), up(rect(70, 96, 86, 95), -2.4, 0)]), hang = hook({ deep: DEEP, enter: REST - 6, print: 'down' });
  const arm = union([up(rect(-6, 6, 0, 96).subtract(add2([1, -1].map(x => rect(x * 4 - 1.8, x * 4 + 1.8 + 1, 67.5, 75.5)))), -2.4, 0), up(rect(-6, 6, 0, 41), -WALL, 0), up(rect(-1.1, 1.1, 42, 103), -9, -2), up(circle(15.6).translate(0, R * Math.SQRT2), -2.4, 0), cyl(DEEP - 1, 5).translate(0, R * Math.SQRT2, -DEEP)]);
  const gusset = Manifold.hull([[10, 61, -2], [12, 61, -2], [10, 66, -2], [12, 66, -2], [10, 61, -14], [12, 61, -14]]);
  const back = union([...[45, 135, 225, 315].map(a => arm.rotate(0, 0, a)), ...four(a => foot.add(foot.mirror([1, -1, 0])).rotate(0, 0, a)), up(circle(16).add(rect(-31.5, 31.5, -9, 9)), -WALL, 0), ...[1, -1].map(x => up(rect(x * 30.05 - 1.45, x * 30.05 + 1.45, -9, 9), -WALL - 3.5, -1)),
    up(ring(55, 65).intersect(poly([[0, 0], [99, 99], [-99, 99]])), -2.4, 0), up(rect(-12, 12, REST + 5, REST + 7.4), -DEEP, -1), gusset, gusset.mirror([1, 0, 0]), hang.plate])
    .subtract(union([hang.cut, shaftHole(-9, 1), collarHole(-WALL - 1, -WALL + 1.2), ...[45, 135, 225, 315].map(a => cyl(DEEP, 3.2).translate(0, R * Math.SQRT2, -DEEP - 2.4).rotate(0, 0, a))]));

  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, H + 20), e = stand.elements, out = k => [e[8] * k, e[9] * k, e[10] * k], still = () => stand.clone(), same = q => q, down = q => q.rotate(180, 0, 0);
  part('minuteplate').print = q => q.rotate(0, 0, 8);                                                                 // turned a little, so it fits into the round opening of the frame on the bed
  part('hourplate').print = q => q.rotate(0, 0, 60);
  for (const q of hands.parts) if (q.note) q.note = q.note.replace(/\.? ?Use a brim/, '');                             // the hubs stand on a wide rim, and a brim would grow into the lines of the frame around them
  const parts = [
    { id: 'net', name: 'Frame with net', qty: 1, color: 'a', solid: frame, print: down, note: 'Prints on its face' },
    { id: 'front', name: 'Front with panels', qty: 1, color: 'b', solid: front, print: same },
    { id: 'back', name: 'Back with four corner stars', qty: 1, color: 'c', solid: back, print: down, note: 'Prints on its face' },
    ...hands.parts,
    { id: 'secondcap', name: 'Cap', qty: 1, color: 'a', solid: cap, print: same },
  ];
  const inst = [{ part: 'net', at: still, away: [0, 0, 0] }, { part: 'front', at: still, away: out(-40) }, { part: 'back', at: still, away: out(-85) }, ...handInst(hands, stand, out), { part: 'secondcap', at: q => turned(stand, q.s), away: out(160) }];
  const bought = [...movementBought(p, WALL, stand, out, -130), screwBought(() => stand.clone().multiply(new Matrix4().makeTranslation(0, REST, -DEEP + SCREW.out)), out(-170))];
  const three = p.sizes === 'three';
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, deep: DEEP, hang, inside: true, look: { assembled: [0.3, -1.3, 0.14], exploded: [1.25, -0.95, 0.4], inside: [0.55, 1.2, 0.4], wall: DEEP },
    shopping: [BUY.movement, BUY.battery, SHOP.screw, { ...BUY.glue, detail: 'A few small drops, for the hour star, the net and the second hand' }],
    steps: [
      'Lay the frame on its face on a soft cloth. Lay the front in from behind, panels down. It fits in all four directions. Press until every panel sits between the lines.',
      'Lay the back on top of it, with its hook facing you. Press down its four corners one after the other until all sides click. The side with the hook is now the top.',
      HAND_STEPS.movement.replace('Put the brass', 'Hold it and turn the clock on its back. Put the brass'),
      `The hour star and the minute net each sit on a small round hub. Try the hubs on the movement first: the one in the color of the hour star goes on the thick shaft, the other one on the thin shaft.${three ? ' Start with the hubs without a dot. If one is loose, take the one with one dot below. If it is too tight, take the one with two dots.' : ''}`,
      'Take the hubs off again. Put the hour star and the net over their hubs from the front, until they lie flat on the rim. Fix each from behind with three small drops of glue and let it dry.',
      'Now put them on for good. Push the hour star on so its long point shows 12, with a gap as thin as a bank card under it. Then push the net on so its filled point also shows 12. Press on the middle, never on the lines. The net is right when it is level with the fixed net and all lines meet.',
      `${HAND_STEPS.middle} The printed second hand is the small star. Put the small cap on top of it with one more drop.`,
      HAND_STEPS.set,
      `Put the screw into the wall, ${REST} mm above the place for the middle of the clock. That is the short side of a bank card. Leave its head 3 mm out. Hold the clock flat on the wall so that the head goes into the wide hole of the hook, and let it slide down 6 mm. It finds the middle by itself.`,
      'For a new battery, or to set the time, lift the clock off the screw. The back is open.',
    ],
    facts: () => [['Size', `${2 * H} × ${2 * H} mm, ${(DEEP + top3 + 2.6).toFixed(0)} mm deep with the hands`], ['The net closes', 'Every 5 minutes, 12 times an hour'], ['Pieces', `3 for the clock, 6 for the hands${three ? ', 4 spare hubs' : ''}`], ['Movement', 'Silent, 56 × 56 mm, one AA battery'], ['Hangs on', 'One screw']] };
}
export default { ...selcuklu, build: buildSelcuklu };
