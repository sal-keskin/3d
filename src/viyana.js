// Vienna Secession wall clock: everything is a square. Three square frames are the hands, each turns inside the next one and points with its one filled corner.
// At 12, 3, 6 and 9 o'clock all of them stand parallel, like boxes inside boxes.
// Three parts make the body and one click holds them: the gold frame with the 12 hours lies between the front and the back. Its thin line hides in a groove of the back,
// under a closed strip of the front, and eight tongues of the front snap into the walls of the back.
import { Matrix4 } from 'three';
import { cyl, poly, circle, union } from './kit.js';
import { rect, add2, around } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, turned, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { SHOP, SCREW, screwBought } from './extras.js';
import { hook, seat } from './hang.js';

const FINE = { layer: 0.12 };
export const viyana = {
  id: 'viyana', family: 'school', school: 'Vienna Secession, around 1900',
  title: 'Nested squares', tab: 'Squares',
  tagline: 'Three square frames turn inside each other, and the filled corner of each one shows the time. At 12, 3, 6 and 9 o\'clock all squares line up.',
  moment: { label: 'Line up the squares', at: 3 * 3600, from: 2.5 * 3600 },
  colors: [['Front, minute and second frame', '#f1ecdf'], ['Back with dial', '#1d1b1c'], ['Hours, hour hand and hubs', '#c0964a']],
  palettes: [['Ivory and gold', ['#f1ecdf', '#1d1b1c', '#c0964a']], ['Silver and red', ['#dfe2e1', '#23324a', '#c8452f']], ['Night', ['#1f1e20', '#e9dfc8', '#b5322b']]],
  params: [
    { key: 'size', label: 'Width', unit: 'mm', min: 185, max: 209, step: 6, value: 209, group: 'Shape' },
    { key: 'grid', label: 'Holes in the front', options: [['squares', 'Squares'], ['diamonds', 'Diamonds']], value: 'squares', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Kareli duvar saati',
    parts: { ...HAND_WORDS, front: 'Ön çerçeve (kare delikli)', back: 'Arka kasa (kadranlı)', hours: ['Saat işaretleri çerçevesi (12 kareli)', FINE], minute: ['Yelkovan göbeği', FINE], minute1: ['Yedek yelkovan göbeği, dar delikli', FINE], minute2: ['Yedek yelkovan göbeği, geniş delikli', FINE], minuteplate: ['Yelkovan çerçevesi', FINE], second: ['Saniye göbeği', FINE], secondplate: ['Saniye çerçevesi', FINE] },
    notes: [
      'Ön çerçeve ve arka kasa, önden görünen yüzleri tablaya bakacak şekilde basılıyor. Temiz ve dokulu (textured) PEI tabla kullanın.',
      'Ön çerçevede 340 kadar küçük delik var. İlk katmanı yavaş basın, deliklerin kenarı temiz çıksın.',
      'Ön çerçevenin arkasındaki sekiz ince tırnak kırılgan, parçayı tabladan alırken onlardan tutmayın.',
      'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.',
      'Üç ince çerçeveyi tabla soğuyunca bükmeden alın, iki karton arasında düz paketleyin.',
    ],
    checks: () => ['Küçük kare deliklerin içinde iplik veya çapak kalmasın.', 'Saat işaretleri çerçevesi, arka kasanın ön yüzündeki kanala elle oturmalı. Tek bir konumda oturuyor.', 'Ön çerçeveyi arka kasaya tık sesine kadar itmeyin, geri çıkarmak zor.', 'Akrep, yelkovan çerçevesi ve saniye çerçevesi masaya koyunca tam düz oturmalı.', HAND_CHECK.replace('Akrep ve yelkovanların', 'Akreplerin ve yelkovan göbeklerinin')],
  },
};

const FLOOR = 1.4, WALL = 2.6, DEEP = WALL + MOVEMENT.d + 1.6, FACE = 2.4, SIDE = 1.6;                            // dial plate, plastic under the nut, depth down to the wall, front frame, walls of the box
const FOOT = 2, ROOM = 0.3, CATCH = 12, GRIP = 0.45;                                                                // the line between the hours is this thick, the pockets for the squares a little deeper, because their floor is a bridge; depth and height of the click
const EDGE = 0.8, FLAT = 1.2, THIN = 0.9;                                                                           // height of the folded bars at their edges, of the arms and of the second frame

const sq = (r, x = 0, y = 0) => rect(x - r, x + r, y - r, y + r), line = (R, w) => sq(R).subtract(sq(R - w));
const pyr = (r0, r1, z0, z1, x = 0, y = 0) => sq(r0).extrude(z1 - z0, 0, 0, [r1 / r0, r1 / r0]).translate(x, y, z0);          // a square that grows or shrinks on its way from z0 to z1
const slab = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0), four = cs => add2([0, 90, 180, 270].map(a => cs.rotate(a)));
const vee = (r, w, z) => pyr(r + 0.05, r + w / 2, z + 0.05 - w / 2, z).add(slab(sq(r + w / 2), z - 0.001, z + 1)).subtract(pyr(r - 0.05, r - w / 2, z + 0.04 - w / 2, z).add(slab(sq(r - w / 2), z - 0.001, z + 2)));          // a fine line cut along a square, 45 degrees

// Sizes of the border from the outside to the window: rim, two rows of holes (pitch P), closed strip, checker of two rows (pitch Q), moulding.
// The middle of the two rows is 14 P from the shaft, and 14 P x tan 30 is almost exactly 8 P: all twelve hours fall on the grid
export function viyanaDims(p) {
  const S = p.size / 209, P = 6.9 * S, h = 2.3 * S, Q = 4.12 * S, q = (Q - 1) / 2, C = 20 * Q - q, win = C - 2.6, in2 = 21 * Q + q, out1 = 13.5 * P - h, N = 21 * S, M = win - N - 5.4;
  return { S, H: p.size / 2, P, h, Q, q, C, win, M, N, K: Math.sqrt(M * N), ring: (in2 + out1) / 2, wire: Math.min(2, out1 - in2 - 2 * p.slide - 0.5), peg: 0.63 * P, big: 0.8 * P,                          // M, K, N: half sides of the minute, hour and second frame. Each is the same times bigger than the next
    hours: Array.from({ length: 12 }, (_, k) => { const a = k * Math.PI / 6, s = Math.sin(a), c = Math.cos(a), g = 14 / Math.max(Math.abs(s), Math.abs(c)); return [Math.round(s * g) * P, Math.round(c * g) * P]; }) };
}

// A hand lies on its side here: the corner that points is at (+, +). Returned for 12 o'clock.
// flat: arms and the open square in the corner behind; solid: the folded bars and the filled corner, cut like a gem
function frame(R, w, tip, arm, back = arm) {
  const inner = R - tip, flat = (rect(-arm / 2, arm / 2, 0, (inner + 0.6) * Math.SQRT2).rotate(-45).add(rect(-back / 2, back / 2, -(inner + w / 2) * Math.SQRT2, 0).rotate(-45)).add(line(tip / 2, w).translate(-R + tip / 2, -R + tip / 2))).intersect(sq(R - w / 2));
  const m = R - w / 2, c = R - tip / 2, lift = (w / 2 - 0.25) * 0.75, RIDGE = EDGE + lift;          // the two slopes of a bar have 37 degrees and meet in a ridge of half a millimetre, one line of the printer
  const fold = slab(sq(R), 0, EDGE).add(pyr(R, m + 0.25, EDGE, RIDGE)).subtract(slab(sq(R - w), -1, EDGE + 0.01).add(pyr(R - w, m - 0.25, EDGE, RIDGE + 0.001)));
  const gem = slab(sq(tip / 2, c, c), 0, EDGE).add(pyr(tip / 2, tip / 2 - lift, EDGE, RIDGE, c, c));
  return { flat: flat.rotate(45), solid: fold.add(gem).rotate(0, 0, 45), plan: line(R, w).add(sq(tip / 2, c, c)).rotate(45) };
}
// First moment of an area about the x axis: what the upper half pulls against the lower one
const pull = cs => cs.toPolygons().reduce((sum, l) => sum + l.reduce((m, [x0, y0], i) => { const [x1, y1] = l[(i + 1) % l.length]; return m + (y0 + y1) * (x0 * y1 - x1 * y0) / 6; }, 0), 0);

export function buildViyana(p) {
  const d = viyanaDims(p), { S, H, P, h, Q, q, C, win, ring, wire, peg, big, hours, M, K, N } = d, gap = p.slide, half = k => k % 3 ? peg : big;
  const cells = [], checks = [], near = hours.map(([x, y]) => [x, y, 5 * S]);
  for (let i = -15; i < 15; i++) for (let j = -15; j < 15; j++) { const x = (i + 0.5) * P, y = (j + 0.5) * P; if (Math.max(Math.abs(x), Math.abs(y)) > 13 * P && !near.some(([u, v, r]) => Math.abs(x - u) < r && Math.abs(y - v) < r)) cells.push([x, y]); }
  for (let i = -21; i <= 21; i++) for (let j = -21; j <= 21; j++) if (Math.max(Math.abs(i), Math.abs(j)) > 19 && (i + j) % 2 === 0) checks.push(sq(q, i * Q, j * Q));
  const twelve = [[-1.5, 13.5], [1.5, 13.5], [-1.5, 14.5], [1.5, 14.5]].map(c => c.map(v => v * P));               // the four holes beside 12 are filled with gold: that is how one finds 12

  // Hours: twelve cut squares on one thin line. The four big ones are open in the middle, and the black of the back stands inside them -----------------------
  const foot = (k, g) => { const [x, y] = hours[k], r = half(k), w = k ? r + 0.8 : 1.5 * P + h, a = [0, 90, 180, 270][Math.floor(((k + 1) % 12) / 3)], u = k % 3 === 0 ? 0 : (k % 3 === 1 ? 1 : -1) * 8 * P; return rect(u - w - g, u + w + g, ring, k ? 14 * P + r + g : Math.max(14 * P + r, 14.5 * P + h - gap) + g).rotate(-a); };
  const plan = g => line(ring + wire / 2 + g, wire + 2 * g).add(add2(hours.map((_, k) => foot(k, g)))), cores = r => add2([0, 3, 6, 9].map(k => sq(r, ...hours[k])));
  const gem = ([x, y], r, top, slope) => slab(sq(r, x, y), -0.01, FACE + 0.4).add(pyr(r, r - slope, FACE + 0.4, FACE + 0.4 + top, x, y));
  const gold = union([slab(plan(-0.25), -FOOT, 0), slab(plan(0), 0.4 - FOOT, 0), ...hours.map((c, k) => k % 3 ? gem(c, peg, 1.6, 1.6) : gem(c, big, 1.8, 1.8)), ...twelve.map(c => gem(c, h - gap, 1, 1))])
    .subtract(union([slab(cores(h), -FOOT - 1, FACE + 5), ...[0, 3, 6, 9].map(k => pyr(h, h + 0.7, FACE + 1.51, FACE + 2.22, ...hours[k]))]));

  // Back: the dial lies on the print bed. The box behind it is smaller than the front, so the big square floats in front of the wall ------------------------
  const tongue = C - 0.5, inside = tongue + gap, slots = four(add2([-1, 1].map(s => rect(s * 0.6 * win - 5.4, s * 0.6 * win + 5.4, tongue - 1.75, inside)))), hang = hook({ deep: DEEP, enter: Math.ceil(inside - 14.5), print: 'down', wall: inside });
  const walls = slab(line(inside + SIDE, SIDE), -DEEP, -FLOOR + 0.1), windows = four(add2([-1, 1].map(s => rect(s * 0.6 * win - 5.5, s * 0.6 * win + 5.5, inside - 0.01, inside + SIDE + 1)))), hold = -CATCH - gap + 0.05;   // the tongue pulls the front tight with the slope of its bump
  // The groove for the line between the hours ends in a point, 45 degrees on both sides. A flat floor there would be one bridge around the whole clock, and a slicer lays its lines along it, where nothing holds them.
  // Only the twelve short pockets under the squares have a flat floor
  const wide = wire / 2 + gap, ridge = (w, z) => pyr(ring + 0.02, ring + w, z - w, z).subtract(pyr(ring - 0.02, ring - w, z - w - 0.001, z + 0.001)), groove = w => line(ring + w, 2 * w), feet = g => add2(hours.map((_, k) => foot(k, g)));
  const cover = union([slab(feet(gap + 1.2).intersect(sq(H - 1)), -FOOT - ROOM - 1.2, -FLOOR + 0.1), slab(groove(wide + 1.2), -FOOT - 0.5, -FLOOR + 0.1), ridge(wide + 1.2, -FOOT - 0.499).trimByPlane([0, 0, 1], -FOOT - wide - 1.2)]);
  const bed = union([slab(feet(gap).subtract(cores(h - gap)), -FOOT - ROOM, 1), slab(groove(wide), -FOOT, 1), ridge(wide, -FOOT + 0.001)]);
  const ribs = slab(four(rect(-0.8, 0.8, 42, inside * Math.SQRT2)).rotate(45), -FLOOR - 5, -FLOOR + 0.1);
  const back = union([slab(sq(H - 1), -FLOOR, 0), cover, slab(sq(31), -WALL, -FLOOR + 0.1), walls, ribs, seat(WALL), hang.plate])
    .subtract(union([bed, slab(slots, -FLOOR - 1, 1), slab(windows, hold - 3, hold), hang.cut, shaftHole(-WALL - 1, 1), collarHole(-WALL - 1, -WALL + 1.2), ...[M, K, N].map(r => vee(r - 1, 1.1, 0).rotate(0, 0, 45))]));      // three fine lines: here the frames rest when they line up

  // Front: everything is cut into one flat plate, 45 degrees or upright ------------------------------------------------------------------------------------
  const tilt = p.grid === 'diamonds' ? 45 : 0, hr = tilt ? (P - 1.5) / 2 / Math.SQRT2 : h, cut = tilt ? 0.25 : 0.35, hole = sq(hr).rotate(tilt), rim = pyr(hr, hr + cut, FACE - cut, FACE + 0.001).rotate(0, 0, tilt);
  const open = cells.filter(c => !twelve.some(t => Math.hypot(t[0] - c[0], t[1] - c[1]) < 1)), pegs = [...hours.map((c, k) => [half(k) + gap, c]), ...twelve.map(c => [h, c])], window = union([slab(sq(win), -1, FACE), pyr(win, C - 2, FACE - 1.8, FACE - 1.2), slab(sq(C - 2), FACE - 1.21, FACE), pyr(C - 2, C - 1.2, FACE - 0.8, FACE + 0.001)]);
  const bump = GRIP + gap, tab = poly([[tongue - 1.2, -0.4], [tongue - 1.6, 0], [tongue - 1.6, 0.5], [tongue, 0.5], [tongue, -CATCH], [tongue + bump, -CATCH - bump], [tongue + bump, -CATCH - bump - 0.3], [tongue - 0.5, -CATCH - 3], [tongue - 1.2, -CATCH - 3]]).extrude(10).translate(0, 0, -5).rotate(90, 0, 90);    // drawn in (y, z), 10 mm wide
  const tabs = around(4, union([-1, 1].map(s => tab.translate(s * 0.6 * win, 0, 0))));
  const front = slab(sq(H), 0, FACE - 1).add(pyr(H, H - 1, FACE - 1, FACE))
    .subtract(union([slab(add2([...open.map(c => hole.translate(...c)), ...checks, ...pegs.map(([r, c]) => sq(r, ...c))]), -1, FACE + 1), ...pegs.map(([r, c]) => pyr(r, r + 0.3, FACE - 0.3, FACE + 0.001, ...c)), ...open.map(c => rim.translate(...c, 0)), window, vee(ring, 0.9, FACE)])).add(tabs);

  // Hands -----------------------------------------------------------------------------------------------------------------------------------------------------
  const hour = frame(K, 3.5 * S, 15.4 * S, 3.4 * S), minute = frame(M, 2.8 * S, 14.4 * S, 2.6 * S), cone = HUB.minute + 0.95, eye = cone + 0.05 + p.press;       // the middle of the minute frame is a square too: at the moment it stands parallel to the cap above it
  const hands = handSet(p, { wall: WALL, hour: { shape: hour.flat.subtract(circle(HUB.hour)), color: 'c', bar: FLAT }, minute: { shape: minute.flat.add(sq(eye + 1.2)), color: 'a', hub: 'c', plate: 'frame', bar: FLAT, up: 0.5 }, second: { shape: circle(HUB.rim), color: 'c', up: 0.5 + Math.max(0, p.screw - 9), bar: THIN + 0.6 } });
  const [low1, low2, low3] = hands.low, get = id => hands.parts.find(q => q.id === id), sector = add2([45, 135, 225, 315].map(a => rect(-2.5, 2.5, 5, 14).rotate(a)));
  // The minute frame clicks over four small bumps on its cone
  const on = low2 + 0.6, lock = on + FLAT, catches = 0.3 + p.press, nub = (r, z, b) => poly([[r - 0.3, z - 0.3], [r, z], [r + b, z + b], [r + b, z + b + 0.05], [r - 0.3, z + b + 0.25]]), post = slab(circle(cone).subtract(circle(HUB.minute + 0.05)), on - 0.1, lock + 0.2 + catches).add(nub(cone, lock - 0.05, catches).revolve(96).intersect(slab(sector, on, lock + 2)));
  const flat45 = q => q.rotate(0, 0, 45);
  for (const q of hands.parts) { if (/^hour/.test(q.id)) Object.assign(q, { solid: q.solid.add(hour.solid.translate(0, 0, low1)), print: flat45, note: q.note.replace(/(\. )?Use a brim/, '') }); if (/^minute\d?$/.test(q.id)) q.solid = q.solid.add(post).intersect(cyl(40, 10.4)); }
  const plate = get('minuteplate'); plate.solid = plate.solid.add(minute.solid.translate(0, 0, on)); plate.print = flat45;

  // Second hand: a hub like a small stepped pyramid, and a square frame that clicks around its foot. It is hollow and keeps clear of the minute hubs
  const T = p.screw - WALL, tip = T + MOVEMENT.minute[1], top = Math.max(tip + 3, low3 + 5.2), nose = top - 1, zb = low3 + 1.2, free = [];
  for (const id of ['minute', 'minute1', 'minute2']) if (get(id)) for (let z = low3 - 0.2; z < tip; z += 0.4) free.push([get(id).solid.slice(z).bounds().max[0] + 0.6, z + 0.4]);
  // Hollow in two slopes: c0 at zb, c1 at zm, c2 at zt. Above that it narrows to the width that keeps the round metal middle in the centre. `need` is the narrowest start from which a straight slope to half width c clears everything
  const zm = zb + 2.2, zt = nose - 1.3, need = (c, z0, z1, zs) => Math.max(...free.filter(f => f[1] > z0 - 0.5 && f[1] < zs).map(([r, z]) => { const t = Math.max(0, z - z0) / (z1 - z0); return (r - c * t) / (1 - t); }));
  let c2 = 4.7; while (c2 < 6 && need(c2, zm, zt, zt) > 7.4) c2 += 0.1;                                         // wider only for thick shafts
  const c1 = Math.max(6, need(c2, zm, zt, zt)), c0 = Math.max(7.6, need(c1, zb, zm, zm - 0.5)), a = c0 + 0.85, on2 = low3 + 0.6, lock2 = on2 + THIN, step = lock2 + 0.45, high = top + 1.6, e1 = c2 - 0.3;
  const nubs = around(4, nub(0, lock2 - 0.05, 0.25 + p.press).extrude(5).translate(0, 0, -2.5).rotate(90, 0, 90).translate(0, a, 0));
  // The lowest edge inside is cut at a slope: it is the first printed layer, which always spreads a little, and the minute hub turns close to it
  const cap = union([slab(sq(a + 0.7), low3, on2), slab(sq(a), low3, step), nubs, pyr(Math.min(a, c0 - (c0 - c1) * (step - zb) / (zm - zb) + 1.3), Math.min(a - 0.1, c1 + 1.4), step, zm), pyr(c1 + 1, c2 + 0.95, zm, zt), pyr(c2 + 0.95, e1, zt - 0.001, high)])
    .subtract(union([slab(sq(c0), low3 - 1, zb + 0.01), pyr(c0 + 0.5, c0, low3 - 0.001, low3 + 0.5), pyr(c0, c1, zb, zm + 0.001), pyr(c1, c2, zm, zt), pyr(c2, 3.4, zt - 0.001, nose), slab(sq(e1 - 1), top, top + 2)])).add(pyr(e1 - 2.5, 0.5, top - 0.1, top + e1 - 3.1));
  const second = get('second'); second.solid = cap; second.name = 'Second hub';
  const thin = back => { const w = 1.6 * S, t = 6.4 * S, f = frame(N, w, t, 1.5, back); return f.flat.add(f.plan).add(sq(a + p.press + 1)).subtract(sq(a + p.press)); };
  let lo = 0.8, hi = 5; for (let i = 0; i < 24; i++) { const w = (lo + hi) / 2; pull(thin(w)) > 0 ? lo = w : hi = w; }          // the arm behind the middle is a little wider: it weighs as much as the filled corner
  hands.parts.splice(hands.parts.indexOf(second), 0, { id: 'secondplate', name: 'Second frame', qty: 1, color: 'a', solid: slab(thin(lo), on2, on2 + THIN), print: flat45 });

  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, H + 20), e = stand.elements, out = k => [e[8] * k, e[9] * k, e[10] * k], still = () => stand.clone(), face = q => q.rotate(180, 0, 0), turn = (id, k, far) => ({ part: id, at: s => turned(stand, s[k]), away: out(far) });
  const parts = [
    { id: 'front', name: 'Front frame', qty: 1, color: 'a', solid: front, print: face, note: 'Prints on its face' },
    { id: 'back', name: 'Back with dial', qty: 1, color: 'b', solid: back, print: face, note: 'Prints on its face' },
    { id: 'hours', name: 'Frame with the 12 hours', qty: 1, color: 'c', solid: gold, print: q => q },
    ...hands.parts,
  ];
  const inst = [{ part: 'back', at: still, away: [0, 0, 0] }, { part: 'hours', at: still, away: out(28) }, { part: 'front', at: still, away: out(58) }, turn('hour', 'h', 88), turn('minute', 'm', 108), turn('minuteplate', 'm', 126), turn('second', 's', 146), turn('secondplate', 's', 166)];
  const bought = [...movementBought(p, WALL, stand, out, -70), screwBought(() => stand.clone().multiply(new Matrix4().makeTranslation(0, hang.rest, -DEEP + SCREW.out)), out(-95))];
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, dims: { ...d, CATCH, DEEP, FACE, hang, tongue, low: hands.low, a }, look: { assembled: [-0.3, -1.3, 0.16], exploded: [1.1, -1.05, 0.42], inside: [-0.7, 1.2, 0.5], wall: DEEP },
    shopping: [BUY.movement, BUY.battery, SHOP.screw, { ...BUY.glue, detail: 'One drop for the second hand, and a few more if something feels loose' }],
    steps: [
      'Put the back on the table with the dial up. Lay the thin frame with the 12 hours into the groove around the dial. The big square with four small ones beside it is 12. Only one of the pockets is wide enough for it, so the frame fits in one way only.',
      `Put the front over the hour squares, with its eight tongues in the eight slots.${tilt ? ' It fits in one way only: its four small holes that are not diamonds belong to the four small squares beside 12.' : ''} Press beside each tongue until you have heard eight clicks. Now all three parts hold together. If a corner stands off a little, hold it with one tiny drop of glue.`,
      `Turn the clock over onto a soft towel. The hole for the screw is at the top, at 12. ${HAND_STEPS.movement.replace('Put the brass', 'Hold it and turn the clock on its back. Put the brass')}`,
      `You do not need the metal hour and minute hands that came with the movement. Push the hour hand on with its filled corner at 12${p.sizes === 'three' ? ', and try the small round minute hub on the thin shaft. Start with the ones without a dot. If one is loose, take the one with one dot below. If it is too tight, take the one with two dots.' : '.'}`,
      `${p.sizes === 'three' ? 'Pull the minute hub off again, put it' : 'Put the small round minute hub'} on the table and press the big thin frame over it, flat side down, until it clicks. Then push both on with the filled corner at 12. Press in the middle only, and leave a gap as thin as a bank card under the hour hand, and about 1 mm between the two.`,
      `${HAND_STEPS.middle.replace('the printed second hand', 'the small square hub')} Then press the small frame over the hub until it clicks. If a frame feels loose on its hub, one tiny drop of glue holds it.`,
      `${HAND_STEPS.set} For a perfect line-up, wait until the small frame points at 12 and put the big frame exactly on a minute at that moment.`,
      `Put the screw into the wall, ${hang.rest.toFixed(0)} mm above the place for the middle of the clock. That is about ${((H - hang.rest) / 10).toFixed(0)} cm below its top edge. Leave the head 3 mm out. Hold the clock flat on the wall so that the head goes into the wide hole at the back, and let the clock slide down. It finds the middle by itself.`,
      'For a new battery, or to set the time, lift the clock off the screw. The back is open.',
    ],
    facts: () => [['Size', `${p.size} × ${p.size} mm, ${(DEEP + top + 1.5).toFixed(0)} mm deep`], ['Pieces', p.sizes === 'three' ? '8 printed and 4 spare hubs and hands' : '8 printed'], ['Squares in line', 'At 12, 3, 6 and 9 o\'clock'], ['Movement', 'Silent, 56 × 56 mm, one AA battery'], ['Hangs on', 'One screw, out of sight']] };
}
export default { ...viyana, build: buildViyana };
