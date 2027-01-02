// Ottoman court ornament as a clock: groups of three dots and wavy tiger stripes on a lobed dish. In the old pattern every dot is a circle in a circle, pushed to one side.
// Both hands follow that rule. The minute hand is a closed white ring with a wide side, the hour hand is a disc that sits off center, and both wide sides point.
// The dish is three flat rings that go into each other from behind: the white pattern comes up through the blue front, the coral dots come up through the white ones, a click holds all of it.
import { Matrix4 } from 'three';
import { cyl, poly, circle, box, union } from './kit.js';
import { rect, add2, ringOf } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, handInst, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { SHOP, SCREW, screwBought } from './extras.js';
import { hook, seat, middle } from './hang.js';

const FINE = { layer: 0.12 };
export const cintemani = {
  id: 'cintemani', family: 'school', school: 'Ottoman court style, Iznik, 1500 to 1600',
  title: 'Three dots', tab: 'Three dots',
  tagline: 'The wide side of the ring points to the minute, and the disc leans to the hour. Eleven times in twelve hours both lean the same way.',
  moment: { label: 'Meet at the top', at: 0, from: 11 * 3600 + 20 * 60 },
  colors: [['Dish', '#1a3f97'], ['Pattern and minute ring', '#f6f0e2'], ['Dots, hour disc and seconds', '#e0563f']],
  palettes: [['Iznik', ['#1a3f97', '#f6f0e2', '#e0563f']], ['Turquoise', ['#14808a', '#f6f0e2', '#e0563f']], ['Night', ['#1b2858', '#efe4cb', '#1f9e98']]],
  params: [
    { key: 'motif', label: 'Between the dots', options: [['stripes', 'Tiger stripes'], ['tulips', 'Tulips']], value: 'stripes', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Çintemani duvar saati',
    parts: {
      ...HAND_WORDS, dish: 'Tabak (saat gövdesi)', white: 'Desenli halka (kabartmalı)', dots: 'Noktalı halka', second: ['Saniye ibresi (konik)', FINE], hourplate: ['Akrep diski', FINE], minuteplate: ['Yelkovan halkası', FINE],
      hour: ['Akrep göbeği', FINE], hour1: ['Yedek akrep göbeği, dar delikli', FINE], hour2: ['Yedek akrep göbeği, geniş delikli', FINE], minute: ['Yelkovan göbeği', FINE], minute1: ['Yedek yelkovan göbeği, dar delikli', FINE], minute2: ['Yedek yelkovan göbeği, geniş delikli', FINE],
    },
    notes: [
      'Tabak, akrep diski ve yelkovan halkası yüzüstü basılıyor, görünen yüzleri tablaya bakıyor. Temiz tabla kullanın. Varsa düz (smooth) PEI tabla daha iyi, yüzey çini gibi parlak olur. Parlaklık tabladan gelsin, ipek (silk) filament istemiyorum.',
      'Tabla düzeninde yelkovan halkası desenli halkanın ortasında, akrep diski noktalı halkanın ortasında duruyor. Böylece her renge bir tabla yetiyor.',
      'Yelkovan halkası çok ince. Tabla iyice soğuyunca bükmeden alın, iki karton arasında düz paketleyin.',
    ],
    checks: () => ['Desenli halkayı arkadan bastırınca desen tabağın yarıklarını doldurmalı.', 'Noktalı halkadaki 18 nokta, desenli halkanın deliklerinden geçmeli. Halkayı tık sesine kadar itmeyin, geri çıkarmak zor.', 'Yelkovan halkası ve akrep diski yüzüstü masaya koyunca tam düz oturmalı.', HAND_CHECK.replace('yelkovanların', 'yelkovan göbeklerinin')],
  },
};

const DEG = Math.PI / 180, at = (a, r) => [Math.sin(a * DEG) * r, Math.cos(a * DEG) * r];                             // point at a clock angle
const R = 104, LIP = 2, FACE = 2, WHITE = 1.8, CORAL = 1.8, WALL = 3.2, DEEP = WALL + MOVEMENT.d + 2.2;               // white edge around the blue, the three layers, plastic under the nut, distance to the wall
const FOOT = 71.7, WELL = 71.5, INNER = 72.9, PROUD = 0.8, RIM = 2.4, BACK = -FACE - WHITE - CORAL;    // foot ring behind the dish, edge of its hollow, inner edge of the white ring (the minute ring prints inside it), how far the pattern and the edge stand out

// Front edges cut at a slope: every corner of the outline moves c mm into the shape over the last `rise` mm. Less where the shape is narrow, so the tips of a stripe stay sharp
// and do not cross. hole: how far the inner edges of a ring move. The shape stands on z = 0 and is h high
function bevel(cs, h, c, rise = c, hole = c) {
  const to = [];
  for (const l of cs.toPolygons()) {
    const n = l.length, inner = l.reduce((k, [x, y], i) => k + x * l[(i + 1) % n][1] - l[(i + 1) % n][0] * y, 0) < 0;
    const N = Array.from(l, ([x, y], i) => { const [a, b] = [l[(i + n - 1) % n], l[(i + 1) % n]], u = Math.hypot(x - a[0], y - a[1]), v = Math.hypot(b[0] - x, b[1] - y); return [(a[1] - y) / u + (y - b[1]) / v, (x - a[0]) / u + (b[0] - x) / v]; });
    N.forEach(([u, v], i) => {
      const [x, y] = l[i], k = Math.hypot(u, v); let wide = 99; if (!inner) l.forEach(([a, b], j) => { if ((u * N[j][0] + v * N[j][1]) / k / Math.hypot(...N[j]) < -0.6) wide = Math.min(wide, Math.hypot(a - x, b - y)); });
      const d = 2.2 * Math.min(inner ? hole : c, wide * 0.4) / Math.max(0.8, k * k); to.push([x, y, x + u * d, y + v * d]);
    });
  }
  // The slope goes on a little above the top and is cut off there, so the flat face gets clean new triangles
  const top = cs.extrude(rise * 1.1).warp(q => { if (q[2] < rise / 2) return; let best = 1e9, g; for (const t of to) { const d = (t[0] - q[0]) ** 2 + (t[1] - q[1]) ** 2; if (d < best) [best, g] = [d, t]; } q[0] = g[2]; q[1] = g[3]; }).trimByPlane([0, 0, -1], -rise);
  return cs.extrude(h - rise).add(top.translate(0, 0, h - rise));
}
// One clean outline along a path: path(t) → [x, y], wide(t) → width, t = 0..1
function stripe(path, wide, n = 28) {
  const L = [], Q = [];
  for (let i = 0; i <= n; i++) { const t = i / n, a = path(Math.max(0, t - 0.01)), b = path(Math.min(1, t + 0.01)), [x, y] = path(t), k = wide(t) / 2 / Math.hypot(b[0] - a[0], b[1] - a[1]), u = (a[1] - b[1]) * k, v = (b[0] - a[0]) * k; L.push([x + u, y + v]); Q.push([x - u, y - v]); }
  return poly([...L, ...Q.reverse()]);
}
const swell = (t, lean, power) => Math.sin(Math.PI * t ** lean) ** power;                                            // thin, wide in the middle, thin again
// Three dots around a point at 12 o'clock, one of them outwards. push moves each dot towards the middle of the clock
const places = (r, step, push = 0) => [[0, r + step * 0.62 - push], [-step * 0.52, r - step * 0.28 - push], [step * 0.52, r - step * 0.28 - push]], three = (dot, ...where) => places(...where).map(q => circle(dot).translate(...q));
const six = (list, turn = 0) => add2(list.flatMap(c => ringOf(6, c, turn)));
const ring = (r0, r1) => circle(r1).subtract(circle(r0));
const band = (a, r, q) => poly([...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(t => at(t * a / 4, q)), ...[4, 3, 2, 1, 0, -1, -2, -3, -4].map(t => at(t * a / 4, r))]);      // piece of a ring, a degrees to both sides of 12 o'clock

// What stands at the odd hours: two waves like the stripes of a tiger, or a tulip with two long leaves
const wave = r => stripe(t => at((t - 0.5) * 23, r + 2.3 * Math.sin(t * Math.PI * 3)), t => 1 + 5.4 * swell(t, 0.8, 1.25));
const leaf = (a, b, c, wide, lean) => stripe(t => [0, 1].map(k => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k]), t => 1 + wide * swell(t, lean, 1.1), 20);
const MOTIFS = {
  stripes: () => [wave(82.8), wave(92.2)],
  tulips: () => [leaf([0, 85.8], [0, 92], [0, 99.6], 4.2, 0.72), rect(-0.7, 0.7, 77.6, 83.4), ...[leaf([2.3, 84.6], [11.2, 87.2], [7.6, 98.8], 3.3, 0.72), leaf([2.6, 78.4], [8, 78.8], [13.8, 87.4], 2.6, 0.85)].flatMap(q => [q, q.mirror([1, 0])])],
};

export function buildCintemani(p) {
  // Dish -----------------------------------------------------------------------------------------------------------------------------
  const s = p.slide, edge = poly(Array.from({ length: 240 }, (_, i) => at(i * 1.5, R - 4.4 + 4.4 * Math.abs(Math.cos(i * 9 * DEG)) ** 0.55))), inner = edge.offset(-LIP, 'Miter', 2).simplify(0.02);
  const red = places(86.3, 12.6, 1.15), pupils = red.map(q => circle(2.9).translate(...q)), spots = six(three(5.5, 86.3, 12.6)), figures = six(MOTIFS[p.motif](), 30), ticks = add2(Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5).map(i => rect(-0.8, 0.8, INNER - 0.1, 76).rotate(-6 * i)));
  // Blue front with a hollow under the minute ring. Behind it the foot ring, a seat for the movement and the hook
  const hang = hook({ deep: DEEP, print: 'down', wall: 45.5 }), bump = 0.45 + s, z0 = BACK + s - 0.15;
  const hollow = poly([[62.9, 0.01], [WELL, 0.01], [67.3, -4.2], [67.1, -4.2]]).revolve(200);
  const foot = poly([[61.2, 0.1 - FACE], [65, -5.7], [70, -5.7], [70, 0.4 - DEEP], [70.4, -DEEP], [FOOT - 0.4, -DEEP], [FOOT, 0.4 - DEEP], [FOOT, z0 - 3 * bump - 0.4], [FOOT + bump, z0 - bump - 0.4], [FOOT + bump, z0 - bump], [FOOT, z0], [FOOT, 0.1 - FACE]]).revolve(200);
  const tower = union([box(-11, 11, 45.5, 47.5, -DEEP, -1.9), ...[-11, 9.4].map(x => box(x, x + 1.6, 46, 70.4, 0.8 - DEEP, -1.9))]);
  const dish = union([bevel(inner, FACE, 0.3).translate(0, 0, -FACE), foot, rect(-31, 31, -31, 31).extrude(WALL - 1.9).translate(0, 0, -WALL), seat(WALL), tower, hang.plate])
    .subtract(union([add2([spots, figures, ticks]).offset(s, 'Miter', 2).extrude(FACE + 2).translate(0, 0, -FACE - 0.5), hollow, shaftHole(-WALL - 1, 1), collarHole(-WALL - 1, -WALL + 1.2), hang.cut]));

  // White ring: its pattern stands a little out of the blue front, its edge stands higher, like the rim of a real dish
  const low = -FACE - WHITE, up = (solid, z) => solid.translate(0, 0, z), root = 0.9;
  const white = union([edge.subtract(circle(INNER)).extrude(WHITE), ...[bevel(edge.subtract(inner.offset(s, 'Round', 2, 48)), RIM - low - root, 0.35, 1.2, 0.8), bevel(add2([spots, figures]), PROUD - low - root, 0.6), ticks.subtract(circle(INNER)).extrude(0.4 - low - root)].map(q => up(q, root))])
    .intersect(up(bevel(edge, 12, 2.2).mirror([0, 0, 1]), 12)).subtract(six(pupils.map(c => c.offset(s, 'Round', 2, 64))).extrude(20));
  // Coral ring: three pegs on each of its six petals. Between them six springs ride over the bead on the foot ring and click behind it
  const r0 = FOOT + bump + 0.15, petal = add2(pupils.map(c => c.offset(4, 'Round', 2, 64))).hull().add(rect(-9, 9, 74, 84));
  const tall = PROUD - BACK, peg = poly([[0, 0], [2.9, 0], ...[0, 1, 2, 3, 4, 5].map(i => [2.9 * Math.cos(i * 0.3) ** 0.8, tall + 1.1 * Math.sin(i * 0.3)]), [0, tall + 1.1]]).revolve(48);
  const dots = ring(r0, 78).add(six([petal])).subtract(six([band(13, r0 + 1.7, r0 + 2.7)], 30)).add(six([band(2.2, FOOT - 1, r0 + 1)], 30)).subtract(circle(FOOT + s)).extrude(CORAL)
    .add(union(red.flatMap(([x, y]) => [0, 60, 120, 180, 240, 300].map(a => peg.translate(x, y, 0).rotate(0, 0, a)))));

  // Hands ----------------------------------------------------------------------------------------------------------------------------
  // Minute ring: the hole sits low, so the side at the top is wide. A tiger stripe carries it, three holes show the blue below
  const OUT = 69, hole = circle(58.7).translate(0, -5), way = t => { const y = -65 + t * 121; return [3.4 * Math.sin(y * Math.PI * 3 / 53.5), y]; }, stem = stripe(way, t => 2.8 + 3.3 * swell(t, 1, 1.2), 60);
  const M = circle(OUT).subtract(hole).add(stem).add(circle(11.2)).subtract(add2(three(2.8, 59.9, 8)));
  // Hour disc: off center, with two tiger stripes cut through its wide side
  const slit = (y, l, a, w) => stripe(t => [(t - 0.5) * l, y + a * Math.sin((t - 0.5) * Math.PI * 3)], t => 1 + w * swell(t, 0.85, 1.2)), H = circle(39).translate(0, 9.5).subtract(slit(39, 28, 1.7, 4.4)).subtract(slit(27, 43, 2.3, 5.4));
  const face = q => q.rotate(180, 0, 0), bar = 0.8;
  const hands = handSet(p, { wall: WALL, gap: 0.7, hour: { shape: H, color: 'c', hub: 'c', bar, print: face }, minute: { shape: M, color: 'b', hub: 'b', plate: 'ring', bar, print: face }, second: { shape: circle(HUB.rim), color: 'c', bar: 1 } });
  const part = id => hands.parts.find(q => q.id === id), [low1, low2, low3] = hands.low;
  // Second hand: a round hole in the slope of its cone shows the white cone below. That is the white dot of the pattern, and it points. The flat rim is moved to the same side just far enough to weigh as much as the hole
  const second = part('second'), eye = cyl(30, 3.2).translate(0, 7, low3 - 1), tip = off => second.solid.add(cyl(1, 12.6).translate(0, off, low3).subtract(cyl(3, HUB.second).translate(0, 0, low3 - 1))).subtract(eye), pulls = off => { const g = middle([tip(off)]); return g.grams * g.y; };
  let shift = 0.5; for (let i = 0; i < 3; i++) { const q = pulls(shift); shift -= q / (pulls(shift + 0.2) - q) * 0.2; } second.solid = tip(shift);
  // Plates with cut edges, and low ribs on their backs: they keep the thin plates and the long stripe stiff and make up for the wide side. Every rib is a list of steps of 0.2 mm
  const spine = stripe(way, () => 1.3, 60).intersect(rect(-9, 9, -61, 52)).subtract(circle(11.6)), under = [35, 31, 26].map((a, i) => { const q = circle(OUT).subtract(hole).intersect(band(a, 20, 90).rotate(180)); return i < 2 ? q.add(spine) : q; });
  const plates = { hourplate: [H, low1 + 0.6, [1, 1].map(() => ring(37.2, 39).translate(0, 9.5))], minuteplate: [M, low2 + 0.6, under] };
  for (const [id, [shape, z, rib]] of Object.entries(plates)) { const q = part(id), r = (id === 'hourplate' ? HUB.hour : HUB.minute) + HUB.rim - HUB.second + 0.05 + p.press; q.solid = union([bevel(shape, bar, 0.3).translate(0, 0, z), ...rib.map((cs, i) => cs.extrude(0.25).translate(0, 0, z - 0.2 - 0.2 * i))]).subtract(cyl(20, r)); }

  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, R + 20), e = stand.elements, out = k => [e[8] * k, e[9] * k, e[10] * k], still = () => stand.clone(), same = q => q;
  const parts = [
    { id: 'dish', name: 'Dish', qty: 1, color: 'a', solid: dish, print: face, note: 'Prints on its face' },
    { id: 'white', name: 'Ring with the pattern', qty: 1, color: 'b', solid: up(white, low), print: same },
    { id: 'dots', name: 'Ring with 18 dots', qty: 1, color: 'c', solid: up(dots, BACK), print: same },
    ...hands.parts.map(q => ({ ...q, name: q.name.replace(' hub', ' cone') })),
  ];
  const inst = [{ part: 'dish', at: still, away: [0, 0, 0] }, { part: 'white', at: still, away: out(-50) }, { part: 'dots', at: still, away: out(-95) }, ...handInst(hands, stand, out)];
  const bought = [...movementBought(p, WALL, stand, out, -145), screwBought(() => stand.clone().multiply(new Matrix4().makeTranslation(0, hang.rest, SCREW.out - DEEP)), out(-185))];
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, dims: { hang, DEEP, BACK, PROUD, spring: [1.7, 26 * DEG * (r0 + 0.85)] }, look: { assembled: [0.3, -1.3, 0.14], exploded: [1.6, -0.9, 0.4], wall: DEEP },
    shopping: [BUY.movement, BUY.battery, SHOP.screw, { ...BUY.glue, detail: 'Seven small drops, for the disc, the ring and the second hand' }],
    steps: [
      'Lay the dish on its face on a folded towel. Press the ring with the pattern in from behind until the pattern fills all the slots. It fits in six positions and all of them are right.',
      'Put the ring with the 18 dots on from behind: every dot goes through a hole in the pattern. Press close to the round wall until it clicks all around. Now the three parts hold each other.',
      `The hook inside the round wall is at 12. ${HAND_STEPS.movement.replace('Put the brass', 'Hold it and turn the clock on its back. Put the brass')}`,
      `The disc and the big ring each sit on a small cone. ${p.sizes === 'three' ? 'Find the right cones first: the short ones go on the thick shaft, the tall ones on the thin shaft. Start with a cone without a dot. If it is loose, take the one with one dot. If it is too tight, take the one with two dots. Then pull the cones off again.' : 'The short one is for the thick shaft, the tall one for the thin shaft.'}`,
      'The low ribs are on the back of the disc and of the big ring. Put the disc over the short cone from the front, and the big ring over the tall one. Fix each with three tiny drops of glue from behind and let them dry lying flat.',
      'Push the disc on so that its two stripes are at 12. Then push the ring on so that its three holes are at 12. Press in the middle only, and leave a gap as thin as a bank card under each of them.',
      HAND_STEPS.middle,
      HAND_STEPS.set,
      `Put the screw into the wall, ${hang.rest.toFixed(0)} mm above the place for the middle of the clock, and leave its head 3 mm out. Hold the clock flat on the wall so that the head goes into the wide hole of the hook, and let the clock slide down 6 mm. For a new battery, lift it off: the back is open.`,
    ],
    facts: () => [['Size', `${2 * R} mm across, ${(DEEP + hands.top).toFixed(0)} mm deep`], ['Minutes', 'Wide side of the ring, three holes'], ['Hours', 'The disc leans, two stripes point'], ['Both meet', 'Every 65 minutes and 27 seconds'], ['Pieces', p.sizes === 'three' ? '8 printed and 4 spare cones' : '8 printed']] };
}
export default { ...cintemani, build: buildCintemani };
