// Wall clock after Czech Cubism: a hexagon broken into twelve leaning stone pyramids, with a brass crystal in every valley between them.
// The minute hand has the same width and the same folded ridge as the crystals, so every five minutes the two stand end to end as one long crystal.
// Everything goes in from behind: the black dial sits in a cone, the brass star follows through twelve slots and clicks behind six tongues. The dial carries the movement and the hook.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, union } from './kit.js';
import { rect, add2 } from './shapes.js';
import { HUB, HANDS, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, handInst, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { hook, seat, middle } from './hang.js';
import { SHOP, SCREW, screwBought } from './extras.js';

export const kubizm = {
  id: 'kubizm', family: 'school', school: 'Czech Cubism, Prague, 1911 to 1914',
  title: 'Crystal', tab: 'Crystal',
  tagline: 'A broken stone with a crystal for every hour. Every five minutes the minute hand completes one of them.',
  moment: { label: 'Complete the crystal', at: 10 * 3600 + 600, from: 9 * 3600 + 58 * 60 },
  colors: [['Stone', '#dcd2bd'], ['Crystals and hands', '#c8922b'], ['Dial', '#211f20']],
  palettes: [['Sandstone', ['#dcd2bd', '#c8922b', '#211f20']], ['Garnet', ['#e6e0d6', '#c2373b', '#241d20']], ['Slate', ['#a3adb0', '#e3b64a', '#1c2226']]],
  params: [
    { key: 'size', label: 'Width', unit: 'mm', min: 180, max: 198, step: 6, value: 198, group: 'Shape' },
    { key: 'cut', label: 'Stone', options: [['broken', 'Broken'], ['regular', 'Regular']], value: 'broken', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Kristalli duvar saati',
    parts: { ...HAND_WORDS, second: ['Saniye ibresi (altıgen başlıklı)', { layer: 0.12 }], body: ['Altıgen gövde', { layer: 0.16 }], star: ['Kristalli halka', { layer: 0.16 }], dial: 'Kadran (arkası askılı)' },
    notes: [
      'Gövde ve kristalli halka, sivri tarafı yukarı bakacak şekilde basılıyor.',
      'Eğik yüzlerde katman izi az görünsün diye bu iki parçada 0,16 mm katman istiyorum.',
      'Gövde tablanın neredeyse tamamını kaplıyor. Tam ortaya yerleştirin.',
      'Kadranın görünen yüzü tablaya bakıyor. Temiz ve dokulu (textured) PEI tabla kullanın.',
      'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.',
      'Kristallerin uçları ince. Kutuda üstlerine ağır bir şey koymayın.',
    ],
    checks: () => ['Kadran gövdeye arkadan girmeli. Gövdenin içindeki dik kaburga, kadranın kenarındaki çentiğe denk geliyor.', '12 kristal, gövdenin yarıklarından zorlamadan geçmeli. Yarıklarda iplik veya çapak kalmasın.', 'Kristalli halkayı tık sesine kadar itmeyin, geri çıkarmak zor. Gövdenin içindeki altı ince tırnağı kırmayın.', HAND_CHECK],
  },
};

const RAD = Math.PI / 180, WALL = 2.4, DEEP = 20, SKIN = 1.6, GIRDLE = -10, TUCK = 8, RING = 3, AIR = 0.8, BAR = 0.6;                       // dial, distance to the wall, skin of the stone, height of its widest edge and how far the back is drawn in behind it (like a cut gem), thickness of the brass ring, air between the hands, edge of the hour and minute hand
const at = (a, r) => [Math.sin(a * RAD) * r, Math.cos(a * RAD) * r], put = (x, y, a) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [x * c + y * s, y * c - x * s]; }, mix = (p, q, f) => p.map((v, i) => v + (q[i] - v) * f);
// Lean of each crystal in degrees, and the top of the stone pyramid that follows it clockwise: angle, radius, height. Chosen so that no facet lies flatter than about 30 degrees
const CUTS = {
  broken: [[5, 21.2, 75.5, 17.2], [7, 23.5, 83.6, 17.1], [4, 20.8, 80.8, 16.9], [8, 24.7, 82.9, 16.3], [6, 22.2, 76.5, 16.5], [5, 21, 77, 18], [5, 21.5, 76.4, 15.8], [7, 23, 83.4, 18], [4, 21.3, 80.1, 15.9], [8, 24.6, 82.3, 16.8], [6, 22.8, 77, 15.2], [5, 21.2, 77.7, 17.8]],
  regular: Array.from({ length: 12 }, (_, k) => [6, 22, k % 2 ? 86 : 80, 17]),
};
// Plane through three points, its normal looks up: [n, distance from the origin]
const plane = ([p, q, r]) => { const a = q.map((v, i) => v - p[i]), b = r.map((v, i) => v - p[i]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) * Math.sign(n[2]), u = n.map(v => v / l); return [u, u[0] * p[0] + u[1] * p[1] + u[2] * p[2]]; };
const under = (solid, [n, d], skin = 0) => solid.trimByPlane(n.map(v => -v), skin - d);                                           // keeps what lies below a plane, `skin` mm away from it
// Solid between a folded surface of triangles and the level `low`, one column for each triangle. The 3D picture rounds off every fold flatter than 34 degrees, so at such a fold
// one side stands a hair higher (0.012 mm): no printer can show that, but the edge stays as sharp on the screen as it is in plastic
function relief(tris, low) {
  const key = q => q.map(v => v.toFixed(2)).join(), seen = [];
  return union(tris.map(t => {
    const [n] = plane(t), c = t.map(key), close = seen.filter(q => q.c.some(v => c.includes(v))).map(q => [q.up, n[0] * q.n[0] + n[1] * q.n[1] + n[2] * q.n[2]]).filter(q => q[1] > 0.8), same = close.find(q => q[1] > 0.9999); let up = same ? same[0] : 0;
    while (!same && close.some(q => q[0] === up)) up++;
    seen.push({ c, n, up }); return Manifold.hull(t.flatMap(([x, y, z]) => [[x, y, z + up * 0.012], [x, y, low]]));
  }));
}
// First moment of an area about the x axis: what one end of the second hand pulls against the other
const pull = cs => cs.toPolygons().reduce((sum, l) => sum + l.reduce((m, [x0, y0], i) => { const [x1, y1] = l[(i + 1) % l.length]; return m + (y0 + y1) * (x0 * y1 - x1 * y0) / 6; }, 0), 0);
const diamond = (y, w, h) => poly([[0, y - h], [w, y], [0, y + h], [-w, y]]);

export function buildKubizm(p) {
  const f = p.size / 198, T = p.screw - WALL, J = 62.1 * f, W = 6.6 * f, TIP = J - 1.35, FLY = 46 * f;             // place and half width of the joint, tip of the minute hand, tip of the second hand

  // Heights. The short shaft leaves little room for three folded hands, so all ridges share it: `k` is the slope of every ridge, 30 degrees for the shortest thread, 37 at most
  const wide = y => W * (2.4 + 4.2 * (y / f + 3) / 63.75) / 6.6, wh = 8.2 * f, k = Math.min(0.75, (T + 3.4) / (wh + wide(FLY))), low2 = AIR + BAR + k * wh + AIR, EDGE = low2 + BAR;   // half width of the minute hand, of the hour hand; EDGE = where the folds of minute hand and crystals start

  // The stone in points ------------------------------------------------------------------------------------------------------------
  const G = [[0, 104.7], [99, 54.8], [99, -54.8], [0, -104.7], [-99, -54.8], [-99, 54.8]].map(q => q.map(v => v * f)), inward = d => G.map(q => q.map(v => v * (1 - d / Math.hypot(...q)))), K = inward(6.7), up = z => EDGE + z;
  const rim = (a, g = 1) => { const d = at(a, 1); for (let i = 0; i < 6; i++) { const q = K[i], e = K[(i + 1) % 6].map((v, j) => v - q[j]), c = d[0] * e[1] - d[1] * e[0], t = (q[0] * e[1] - q[1] * e[0]) / c, u = (q[0] * d[1] - q[1] * d[0]) / c; if (t > 0 && u > -1e-9 && u < 1 + 1e-9) return at(a, t * g); } };
  const ridge = k * W, P = CUTS[p.cut].map(([lean, a, r, h], i) => { const b = i * 30;
    return { jl: [...put(-W, J, b), up(0)], jr: [...put(W, J, b), up(0)], jm: [...put(0, J, b), up(ridge)], ap: [...at(b + lean / 2, J + 10 * f), up(ridge + 3.6)], T: [...rim(b + lean, 0.955), up(2)], E: [...rim(b + lean), up(0)], C: [...at(b + a, r * f), up(h)] }; });
  const corner = i => [...K[i % 6], up(3)], low = i => [...G[i % 6], GIRDLE], heel = i => [...inward(TUCK)[i % 6], -DEEP];
  for (let i = 0; i < 12; i += 2) { const q = P[i].E, a = corner(i / 2), b = P[i + 1].E; q[2] = a[2] + (b[2] - a[2]) * Math.hypot(q[0] - a[0], q[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]); }                   // the rim is one straight fold from the corner to the middle of the side
  const brass = P.map(({ jl, jr, jm, ap, T }) => [[jl, jm, ap], [jm, jr, ap], [jl, ap, T], [jr, T, ap]]);
  const stone = P.map((a, i) => { const b = P[(i + 1) % 12], c = a.C, e = i % 2 ? [[a.E, c, corner((i + 1) / 2)], [corner((i + 1) / 2), c, b.E]] : [[a.E, c, b.E]]; return [[a.jr, b.jl, c], [a.jr, c, a.T], [b.jl, b.T, c], ...e, [a.T, a.E, c], [b.T, b.E, c]]; });
  const side = [0, 1, 2, 3, 4, 5].flatMap(i => { const n = P[2 * i + 1].E, l = low(i), m = low(i + 1); return [[[corner(i), n, l], [n, l, m]], [[n, l, m], [n, corner(i + 1), m]]]; });                          // twelve half sides, one behind each pyramid

  // Stone body, hollow from behind. It prints with the back down: every ceiling inside rises at 45 degrees or more to the top of its pyramid ------------------
  const flat = h => poly(h.map(q => q.slice(0, 2))), gap = p.slide + 0.1, R0 = Math.hypot(W, J), RS = R0 + 1.75, RO = RS - p.slide, foot = P.map(q => flat([q.jl, q.jr, q.T]));
  const shell = relief([...stone.flat(), ...brass.flat(), ...side.flat()], GIRDLE).add(Manifold.hull([0, 1, 2, 3, 4, 5].flatMap(i => [low(i), heel(i)])));
  const slots = add2(foot.map(c => c.offset(gap, 'Miter', 3)));
  const room = [0, 1, 2, 3, 4, 5].reduce((s, i) => { const [n, d] = plane([low(i), low(i + 1), heel(i)]); return s.trimByPlane(n, d + SKIN); }, cyl(60, 140).translate(0, 0, -DEEP - 1));
  const cells = circle(140).subtract(circle(RS + SKIN)).subtract(add2(foot.map((c, i) => c.offset(gap + 1.2, 'Round', 2, 12).add(rect(-0.6, 0.6, Math.hypot(P[i].T[0], P[i].T[1]), 140).rotate(-i * 30 - CUTS[p.cut][i][0]))))).decompose().map(c => {
    const b = c.bounds(), i = Math.floor((Math.atan2(b.min[0] + b.max[0], b.min[1] + b.max[1]) / RAD + 360) % 360 / 30), top = [P[i].C[0], P[i].C[1], P[i].C[2] - SKIN * Math.SQRT2];
    return [...stone[i], ...side[i], ...i % 2 ? side[(i + 1) % 12] : []].reduce((s, t) => { const [n, d] = plane(t); if (n[2] < Math.SQRT1_2) return under(s, [n, d], SKIN); const h = Math.hypot(n[0], n[1]), m = [n[0] / h * Math.SQRT1_2, n[1] / h * Math.SQRT1_2, Math.SQRT1_2]; return under(s, [m, m[0] * top[0] + m[1] * top[1] + m[2] * top[2]]); }, c.extrude(90).translate(0, 0, -DEEP - 1).intersect(room));
  });
  const well = poly([[0, -DEEP - 1], [RS, -DEEP - 1], [RS, R0 - RS + 0.05], [R0, 0.05], [R0, 60], [0, 60]]).revolve(160);
  const even = q => union([0, 60, 120, 180, 240, 300].map(a => q.rotate(0, 0, -a - 15))), wedge = (w, z0, z1) => rect(-w, w, RS - 4, RS + 6).extrude(z1 - z0).translate(0, 0, z0);
  const ROOT = 18.5, CATCH = -WALL - 0.05 - RING - 0.05, bump = 0.45 + p.slide, tongue = even(poly([[RS, -ROOT], [RS + 1.2, -ROOT], [RS + 1.2, CATCH], [RS - bump, CATCH], [RS - bump, CATCH - 0.4], [RS, CATCH - 0.4 - bump]]).revolve(160).intersect(wedge(4.5, -ROOT - 0.5, 0)));
  const key = (w, r, z) => rect(-w, w, RS - r, RS + 1).extrude(DEEP + z).translate(0, 0, -DEEP).rotate(0, 0, 15);      // one rib inside the stone: the dial goes in with its hook at the top only
  const body = shell.subtract(union([well, slots.extrude(90).translate(0, 0, -DEEP - 1), ...cells, even(wedge(5.5, 0.5 - ROOT, 0.05 + R0 - RS))])).add(tongue).add(key(2, 1.3, -0.5));

  // Brass star: a ring with twelve crystals and the minute marks -----------------------------------------------------------------------
  const RI = J - 8 * f, back = -WALL - 0.05 - RING, marks = Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5).map(i => rect(-0.6, 0.6, J - 6.9 * f, J - 2.5 * f).rotate(-i * 6));
  const star = union([circle(RO).subtract(circle(RI)).extrude(RING).translate(0, 0, back), relief(brass.flat(), back), ...marks.map(c => c.extrude(WALL + 0.5).translate(0, 0, -WALL - 0.1))])
    .subtract(union([0, 180].map(a => key(2 + p.slide, 1.3 + p.slide, 0).rotate(0, 0, a))));

  // Black dial, prints on its face: cone edge, slots for the marks, a star of 24 cut facets, and on its back the seat of the movement and the hook --------------------
  const pit = (...t) => { const l = t.map((_, i) => Math.hypot(t[(i + 1) % 3][0] - t[(i + 2) % 3][0], t[(i + 1) % 3][1] - t[(i + 2) % 3][1])), sum = l[0] + l[1] + l[2], c = [0, 1].map(j => t.reduce((v, q, i) => v + q[j] * l[i], 0) / sum), deep = ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) / sum;
    return Manifold.hull([...t.map(q => [...mix(c, q, 1 + 1 / Math.abs(deep)), 1]), [...c, -Math.abs(deep)]]); };                     // three-sided pyramid cut into the face, every side at 45 degrees
  const ray = a => union([-1, 1].map(s => pit([s * 0.3, 14 * f], [s * 0.3, 52 * f], [s * 3.4, 29 * f]))).rotate(0, 0, -a);
  const plate = poly([[0, -WALL], [RO, -WALL], [RO, R0 - RO], [R0, 0], [0, 0]]).revolve(160), still = [body, star, plate], x = middle(still).x, hang = hook({ deep: DEEP, x, print: 'down', wall: 44.1 });
  const post = rect(x - 9.65, x + 9.65, 44, 52).intersect(circle(RI - 0.6)).extrude(DEEP - WALL + 0.1).translate(0, 0, -DEEP);
  const dial = union([plate, seat(WALL), hang.plate, post]).subtract(union([hang.cut, shaftHole(-WALL - 1, 1), collarHole(-WALL - 1, -WALL + 1.05), slots.add(add2(marks.map(c => c.offset(p.slide, 'Miter', 2)))).extrude(5).translate(0, 0, -WALL - 1),
    ...P.map((_, i) => ray(i * 30)), even(rect(-6, 6, RS - bump - 0.2, RS + 1).extrude(WALL + 1).translate(0, 0, -WALL - 1)), key(2 + p.slide, 1.3 + p.slide, 1)]));

  // Hands: folded crystals, hollow below. `half` = [distance from the middle, half width] along the hand ---------------------------------------------------
  const outline = half => poly([...half.map(([y, w]) => [w, y]), ...half.slice().reverse().map(([y, w]) => [-w, y])]);
  const fold = (half, z) => union(half.slice(1).map((b, i) => Manifold.hull([half[i], b].flatMap(([y, w]) => [[w, y, z - 0.1], [-w, y, z - 0.1], [w, y, z], [-w, y, z], [0, y, z + k * w - i * 0.012]]))));
  const groove = (half, z) => union(half.slice(1).map((b, i) => Manifold.hull([half[i], b].flatMap(([y, w]) => { const g = BAR + k * w - 1.5; return [[g, y, z - 0.01], [-g, y, z - 0.01], [0, y, z + g]]; }))));
  const hour = [[HUB.hour, 4.9 * f], [27 * f, wh], [46 * f, 0.5]], minute = [[HUB.minute, wide(HUB.minute)], [TIP, W]];
  const needle = poly([[-0.8, HUB.second], [0.8, HUB.second], [0.5, FLY], [-0.5, FLY]]), tail = -20 * f, long = 7.5 * f, thick = 1, stem = rect(-0.9, 0.9, tail + long - 3, -HUB.second), rise = 1.1, top = 0.3;
  let lo = 1, hi = 8; const gem = w => diamond(tail, w, long), lean = w => thick * pull(needle.add(stem).add(gem(w)).subtract(circle(HUB.rim))) + pull(gem(w)) * rise * (1 + top + top * top) / 3;
  for (let i = 0; i < 30; i++) { const w = (lo + hi) / 2; lean(w) > 0 ? lo = w : hi = w; }                          // the gem on the tail weighs as much as the needle
  const hands = handSet(p, { wall: WALL, gap: AIR, bar: BAR, hour: { shape: outline(hour), color: 'b' }, minute: { shape: outline(minute), color: 'b', up: k * wh }, second: { shape: needle.add(stem).add(gem(lo)), color: 'b', bar: thick, up: k * wide(FLY) } }), [low1, , low3] = hands.low;
  for (const q of hands.parts) {
    if (/^hour/.test(q.id)) q.solid = q.solid.add(fold(hour, low1 + BAR)).subtract(groove([[19 * f, 4.9 * f + (wh - 4.9 * f) * (19 * f - HUB.hour) / (27 * f - HUB.hour)], [27 * f, wh], [39 * f, 3.5 * f]], low1));
    if (/^minute/.test(q.id)) q.solid = q.solid.add(fold(minute, low2 + BAR)).subtract(groove([[Math.max(18, 19 * f), wide(Math.max(18, 19 * f))], [TIP - 2, wide(TIP - 2)]], low2));          // the hollow begins outside the second dot of the spare
  }
  // The cap is a six-sided crystal around the cone. Inside, a short tube with a lower, sloping roof holds the metal middle when the hand sits high above the shaft. It is wide enough for the neck of the minute hand, even if that sits 0.5 mm too high
  const second = hands.parts.find(q => q.id === 'second'), a0 = HUB.rim + 0.1, steep = Math.max(...[[HUB.rim, low3 + BAR], [4.4, hands.top - 0.5], [3.8, hands.top]].map(([r, z]) => (z - low3 - 1) / (a0 - r))) + 0.02, hex = [0, 1, 2, 3, 4, 5].map(i => at(i * 60 + 10, a0 / Math.cos(30 * RAD))), peak = low3 + 1 + steep * a0;
  const nose = T + MOVEMENT.minute[1] + 2, plug = hands.top - 1 - nose, neck = Math.max(...hands.parts.filter(q => /^minute/.test(q.id)).map(q => q.solid.slice(low3 - 0.5).intersect(circle(HUB.minute)).bounds().max[0])), pin = Math.max(3.4, (p.minuteShaft + HANDS.minute[2]) / 2 + p.press + 1.45, neck + 0.3), bell = second.solid.intersect(cyl(40, HUB.rim));
  const hollow = Manifold.hull([bell]).subtract(bell).decompose().reduce((a, b) => a.volume() > b.volume() ? a : b);
  second.solid = union([second.solid, union(hex.map((q, i) => { const e = hex[(i + 1) % 6], z = low3 + 1 + i % 2 * 0.012; return Manifold.hull([[0, 0, low3], [...q, low3], [...e, low3], [...q, z], [...e, z], [0, 0, z + steep * a0]]); })).subtract(hollow), Manifold.hull([gem(lo).extrude(0.01).translate(0, 0, low3 + thick - 0.01), diamond(tail, lo * top, long * top).extrude(0.01).translate(0, 0, low3 + thick + rise)]), ...(plug > 0.05 ? [cyl(plug + nose + 0.1 - low3, pin + 1.2).translate(0, 0, low3).subtract(cyl(nose - low3 + 0.01, pin).translate(0, 0, low3 - 0.01).add(cyl(Math.min(plug, 1.6), pin, pin - Math.min(plug, 1.6)).translate(0, 0, nose)))] : [])]);

  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, 125), e = stand.elements, out = d => [e[8] * d, e[9] * d, e[10] * d], rest = () => stand.clone(), same = q => q;
  const parts = [
    { id: 'body', name: 'Stone body', qty: 1, color: 'a', solid: body, print: same, note: 'Prints with its peaks up. Fine layers, 0.16 mm' },
    { id: 'dial', name: 'Dial with hook', qty: 1, color: 'c', solid: dial, print: q => q.rotate(180, 0, 0), note: 'Prints on its face' },
    { id: 'star', name: 'Star with 12 crystals', qty: 1, color: 'b', solid: star, print: same, note: 'Prints with its crystals up. Fine layers, 0.16 mm' },
    ...hands.parts,
  ];
  const inst = [{ part: 'body', at: rest, away: [0, 0, 0] }, { part: 'dial', at: rest, away: out(-80) }, { part: 'star', at: rest, away: out(-140) }, ...handInst(hands, stand, out)];
  const bought = [...movementBought(p, WALL, stand, out, -200), screwBought(() => stand.clone().multiply(new Matrix4().makeTranslation(hang.x, hang.rest, -DEEP + SCREW.out)), out(-235))];
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, dims: { DEEP, ROOT, hang, J, W, TIP, EDGE, k, R0, RS, low: hands.low, peak, CATCH, nose, pin, FLY, stone: stone.flat().map(plane) },
    look: { assembled: [0.3, -1.3, 0.14], exploded: [1.45, -0.8, 0.42], wall: DEEP },
    shopping: [BUY.movement, BUY.battery, SHOP.screw, BUY.glue],
    steps: [
      'Lay the stone body on its face on a soft towel. Put the dial in from behind, face down, and turn it until the hook points to a corner and the dial drops in. Only one corner fits: this is the top.',
      'Put the star in from behind, crystals down. Turn it until one of the two notches in its ring sits over the rib inside the stone. Then its crystals go through the twelve slots and its small marks through the dial. Press on the ring all around until the six tongues click.',
      HAND_STEPS.movement.replace('Put the brass', 'Hold it, turn the clock over and put a folded cloth under the movement. Put the brass'),
      `${(p.sizes === 'three' ? HAND_STEPS.hands : HAND_STEPS.hands.replace(/ Start with.*$/, '')).replace('another one under the minute hand', 'about 2 mm under the minute hand')} The minute hand sits right when its edges are level with the edges of the crystals.`,
      HAND_STEPS.middle,
      `${HAND_STEPS.set} At every full five minutes the minute hand and a crystal stand in one line.`,
      `Put the screw into the wall, ${hang.rest.toFixed(0)} mm above the place for the middle of the clock, and leave its head 3 mm out. Hold the clock flat on the wall so that the head goes into the wide hole above the movement, then let the clock slide down 6 mm. It finds the middle by itself.`,
      'For a new battery, or to set the time, lift the clock off the screw. The movement is open at the back.',
    ],
    facts: () => [['Size', `${p.size} × ${(209.4 * f).toFixed(0)} mm, ${(DEEP + Math.max(...P.map(q => q.C[2]))).toFixed(0)} mm deep`], ['Pieces', p.sizes === 'three' ? '6 printed and 4 spare hands' : '6 printed'], ['Crystal', 'Complete 12 times an hour'], ['Movement', 'Silent, 56 × 56 mm, one AA battery'], ['Hangs on', 'One screw behind the dial']] };
}
export default { ...kubizm, build: buildKubizm };
