// Swiss Style wall clock: a white page with black arcs around a point that is off centre. Every cut lies on one of the twelve hours, the grid of the page is 38.5 mm
// and touches the thin ring on all four sides. The two rings have a gap each, and the red pieces that are missing there are the hands: at 12:00 both rings are complete.
// Two parts make the body: the page with its box, printed on its face, and a plate with all the black arcs and ticks that comes up through slots until both are one surface.
import { Matrix4 } from 'three';
import { Manifold, poly, circle, union, sideY } from './kit.js';
import { rect, add2 } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, turned, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { SHOP, SCREW, screwBought } from './extras.js';
import { middle } from './hang.js';

const FINE = { layer: 0.12 };
export const isvicre = {
  id: 'isvicre', family: 'school', school: 'Swiss Style, 1950s and 1960s',
  title: 'Poster', tab: 'Poster',
  tagline: 'Two rings with a gap, and the missing pieces are the hands. The front edge of each piece shows the time. At 12:00 both rings are complete.',
  moment: { label: 'Close the rings', at: 0, from: 11.5 * 3600 },
  colors: [['Page and line on the cap', '#f7f6f2'], ['Rings, ticks and middle', '#101012'], ['Hour and minute hand', '#df1f18']],
  palettes: [['Red arcs', ['#f7f6f2', '#101012', '#df1f18']], ['Red page', ['#d9281e', '#101012', '#f7f6f2']], ['Blue rings', ['#efece3', '#1d3f8f', '#f0601e']]],
  params: [
    { key: 'size', label: 'Width', unit: 'mm', min: 180, max: 200, step: 5, value: 200, group: 'Shape' },
    { key: 'grid', label: 'Grid in the page', options: [['wide', 'Wide'], ['fine', 'Fine'], ['none', 'None']], value: 'wide', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Poster duvar saati',
    parts: { ...HAND_WORDS, second: ['Saniye kapağı (konik)', FINE], page: 'Ön yüz (kasasıyla birlikte)', arcs: 'Kadran plakası (halkalı)', line: ['Saniye çizgisi', FINE] },
    notes: [
      'Ön yüz, düz yüzü tablaya bakacak şekilde basılıyor. En çok o yüz görünecek, bu yüzden temiz ve dokulu (textured) PEI tabla kullanın. Çizik olmasın.',
      'Ön yüzdeki dar yarıklar ve sığ çizgiler tasarımın parçası. İlk katmanı yavaş basın, kenarları keskin çıksın.',
      'Kadran plakasında kabartma halkaların üstü görünüyor. Üst katman desenini tek yönlü (monotonic) seçin. Ütüleme (ironing) yapmayın.',
      'Saniye kapağı ince duvarlı bir koni. İçine destek koymayın.',
      'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.',
      'Akrep ve yelkovanlar ince. Tabla soğuyunca bükmeden alın, balonlu naylona sarıp düz paketleyin.',
      'Saniye çizgisi çok küçük, kaybolmaması için ayrı bir poşete koyun.',
    ],
    checks: () => ['Kadran plakasındaki bütün halkalar ve çizgiler, ön yüzün yarıklarına arkadan elle girmeli. Tek bir konumda giriyor.', 'Kadran plakasını tık sesine kadar itmeyin, geri çıkarmak zor. Kenarındaki sekiz ince tırnağı kırmayın.', 'Yarıkların içinde iplik veya çapak kalmasın.', 'Akrep ve yelkovanlar düz olmalı, masaya koyunca hiçbir yeri havada kalmamalı.', HAND_CHECK],
  },
};

const FACE = 2, BASE = 1.4, WALL = FACE + BASE, DEEP = WALL + MOVEMENT.d + 1.6, SKIN = 1.4, BEVEL = 1;          // page, plate behind it, plastic under the nut, distance to the wall, walls of the box, cut edge of the page like the window of a passe-partout
const HOUR = 60, MINUTE = 90, PLATE = 1, RIDGE = 1.4, THIN = 1.2;                                                  // length of the two missing pieces in degrees, thickness of the hour arc, of its front edge and of the minute hand
const SPRING = { long: 16, wide: 2.2, slit: 1.2, play: 0.2, bite: 0.5 };                                           // tongues in the edge of the plate: they bend sideways, along the printed lines, and click behind small ledges on the walls

const RAD = Math.PI / 180, at = (a, r) => [Math.sin(a * RAD) * r, Math.cos(a * RAD) * r], slab = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0);
// Piece of a ring between two clock angles
const sector = (a0, a1, r0, r1) => { const n = Math.ceil((a1 - a0) / 1.5), side = r => Array.from({ length: n + 1 }, (_, i) => at(a0 + (a1 - a0) * i / n, r)); return poly([...side(r1), ...(r0 ? side(r0).reverse() : [[0, 0]])]); };

export function isvicreDims(p) {
  const S = p.size / 200, mm = l => l.map(v => v * S), H = mm([22, 53]), M = mm([74, 77]), near = M[1] + 0.25 + p.slide, lip = 83 * S - near - SKIN;
  return { S, H, M, C: 17.5 * S, G: 38.5 * S, edge: 83 * S, far: 117 * S, near, top: 117 * S - lip - SKIN, lip };          // wide and thin ring, black middle, grid, page (the shaft is off centre), inside of the box
}

export function buildIsvicre(p) {
  const d = isvicreDims(p), { S, H, M, C, G, edge, far, near, top } = d, gap = p.slide, square = (a, b) => rect(-a, b, -b, a);

  // The picture: two rings with their gaps, a quarter arc, a fine line and 60 ticks
  const tick = i => (i % 5 ? rect(-0.47, 0.47, 65.4 * S, 69 * S) : rect(-0.8, 0.8, 58 * S, 69 * S)).rotate(-6 * i);
  const ink = add2([sector(0, 360 - HOUR, ...H), sector(0, 360 - MINUTE, ...M), sector(270, 360, 90 * S, 99 * S), sector(240, 390, 104.5 * S, 104.5 * S + 1.2), ...Array.from({ length: 60 }, (_, i) => tick(i))]);

  // Eight tongues in the edge of the plate, two at each wall of the box: [wall clockwise from the top, its distance from the shaft, place of the free end along it]
  const { play: E, wide, slit, long, bite } = SPRING, spots = [0, 1, 2, 3].flatMap(k => [-1, 1].map(way => [k, k === 1 || k === 2 ? near : top, way * (k === 1 || k === 2 ? 43 : 46) * S])), side = (k, cs) => cs.rotate(-90 * k);
  const cuts = add2(spots.map(([k, w, u]) => { const way = Math.sign(u), v = w - E - wide, x = (a, b) => [Math.min(way * a, way * b), Math.max(way * a, way * b)], tip = Math.abs(u); return side(k, rect(...x(tip - long, tip + 30), v - slit, v).add(rect(...x(tip, tip + 30), v - 0.1, w + 1))); }));
  const deep = -WALL + 0.58 * E, out1 = E + bite, low = -WALL - 0.58 * bite, ledge = poly([[0.1, deep], [0, deep], [-out1, low], [-out1, low - 0.3], [0, low - 0.3 - 1.5 * out1], [0.1, low - 0.3 - 1.5 * out1]]);
  const ledges = union(spots.map(([k, w, u]) => sideY(ledge, -3, 3).translate(w, 0, 0).rotate(0, 0, 90).translate(u - Math.sign(u) * 3.5, 0, 0).rotate(0, 0, -90 * k)));

  // Page: the grid is a fine cut of 45 degrees. It keeps a little distance from everything black
  const page = square(far, edge), lines = p.grid === 'none' ? [] : Array.from({ length: p.grid === 'fine' ? 11 : 6 }, (_, i) => (p.grid === 'fine' ? i * G / 2 - 3 * G : i * G - 3 * G)).filter(v => Math.abs(v) <= M[1] + 0.01 || (v < 0 && v > -far + 4));
  const calm = page.subtract(circle(M[1] + 1.5)).subtract(ink.offset(1.5, 'Round', 2, 32)), groove = v => Manifold.hull([[-0.5, 0.01], [0.5, 0.01], [-0.5, 0], [0.5, 0], [-0.1, -0.45], [0.1, -0.45]].flatMap(([x, z]) => [[v + x, -far - 1, z], [v + x, far + 1, z]]));
  const grid = lines.flatMap(v => [[groove(v), rect(v - 0.5, v + 0.5, -far, far)], [groove(v).rotate(0, 0, 90), rect(-far, far, v - 0.5, v + 0.5)]]).flatMap(([cut, strip]) => strip.intersect(calm).decompose().filter(q => q.area() > 4).map(q => cut.intersect(slab(q, -1, 1))));
  // The two empty places are marked with lines just as fine: at 12:00 the red pieces cover them completely
  const mark = (r, span) => poly([[r - 0.4, 0.01], [r + 0.4, 0.01], [r + 0.4, 0], [r + 0.1, -0.35], [r - 0.1, -0.35], [r - 0.4, 0]]).revolve(240).intersect(slab(sector(-span, 0, 1, 99), -1, 1)), places = [mark(H[0] + 0.5, HOUR), mark(H[1] - 0.5, HOUR), mark((M[0] + M[1]) / 2, MINUTE)];
  const slots = union([slab(ink.offset(gap, 'Miter', 2), -FACE - 1, 1), slab(ink.offset(gap + 0.1, 'Miter', 2), -0.4, 1), slab(ink.offset(gap + 0.2, 'Miter', 2), -0.2, 1), slab(ink.offset(gap + 0.15, 'Miter', 2), -FACE - 1, 0.3 - FACE)]);      // a little wider on the print bed, and behind, where the arcs come in
  const q = MOVEMENT.w / 2, angle = g => rect(-q - 3 - g, -2 + g, q + 0.6 - g, q + 3 + g).add(rect(-q - 3 - g, -q - 0.6 + g, 20 - g, q + 3 + g)), corner = slab(angle(0), -WALL - 4, 0.1 - FACE);      // the movement leans against one corner that stands in the gap of the wide ring, so it cannot turn
  const foot45 = Manifold.hull([slab(square(top + SKIN + 1.2, near + SKIN + 1.2), -FACE - 0.01, 0.1 - FACE), slab(square(top + SKIN, near + SKIN), -FACE - 1.21, -FACE)]).subtract(slab(square(top, near), -DEEP, 0));
  const shell = union([Manifold.hull([slab(page, -FACE, -BEVEL), slab(square(far - BEVEL, edge - BEVEL), -0.01, 0)]), slab(square(top + SKIN, near + SKIN).subtract(square(top, near)), -DEEP, 0.1 - FACE), foot45, corner, ledges]).subtract(union([slots, ...grid, ...places, shaftHole(-FACE - 1, 1)]));

  // Plate with the black arcs
  const round = (cs, r) => cs.offset(-r, 'Round', 2, 64).offset(2 * r, 'Round', 2, 64).offset(-r, 'Round', 2, 64);
  const foot = round(circle(89.5 * S).add(sector(236, 394, 0, 122 * S)).intersect(square(top - E, near - E)), 4).subtract(cuts);
  const brim = 104.5 * S + 1.7, arcs = slab(foot.subtract(angle(0.35)).subtract(rect(-12.3 * S - 12, -12.3 * S + 12, brim, top)), -WALL, -FACE).add(slab(ink, -FACE - 0.1, 0)).subtract(collarHole(-WALL - 1, -FACE + 0.001));

  // A lip behind the top edge hangs on the head of one screw. Lower down it would stand in the way of the plate. Its notch is a V, so the clock finds its place by itself.
  // The screw sits above the center of mass: the movement with its battery weighs 61 g, a slicer says that the page is nearly solid and the plate to 86 %
  const [A, B] = [shell, arcs].map(q => middle([q])), a = A.grams * 1.23, b = B.grams * 1.07, x = (a * A.x + b * B.x) / (a + b + 61), R = SCREW.head + 0.45, r = SCREW.r + 0.25, rest = top - R, thin = (cs, h) => cs.extrude(0.01).translate(0, 0, h - DEEP), low1 = brim + 0.3;
  const lip = Manifold.hull([thin(rect(-10, 10, low1, top + 0.5), 0), thin(rect(-10, 10, low1, top + 0.5), 2.4), thin(rect(-10, 10, top, top + 0.5), 2.4 + top - low1)]), vee = circle(r).translate(0, rest).add(poly([[-r / Math.SQRT2, rest + r / Math.SQRT2], [r / Math.SQRT2, rest + r / Math.SQRT2], [8, rest + r * Math.SQRT2 - 8], [-8, rest + r * Math.SQRT2 - 8]])).hull(), head = circle(R).translate(0, rest).add(rect(-10.5, 10.5, rest - 12, rest - 11)).hull();
  const notch = union([slab(vee, -DEEP - 1, 0.81 - DEEP), Manifold.hull([thin(vee, 0.8), thin(head, 0.8 + R - r)]), slab(head, 0.8 + R - r - DEEP, 9 - DEEP)]), front = shell.add(lip.subtract(notch).translate(x, 0, 0)), hang = { x, rest, enter: rest - 6 };

  // Hands: each one is the missing piece of its ring, and its front edge is a line from the middle. Under the black middle, where nobody sees it, the line gets wider
  const strip = (w, r0, r1, wide) => rect(-w / 2, w / 2, r0, r1).add(poly([[-wide / 2, r0], [wide / 2, r0], [w / 2, C - 0.8], [-w / 2, C - 0.8]]));
  const hands = handSet(p, { wall: WALL, hour: { shape: strip(2.6, HUB.hour, H[1] + 4 * S, 10), color: 'c', bar: RIDGE, dotAt: 6 }, minute: { shape: strip(1.6, HUB.minute, M[1], 9).add(sector(-MINUTE, 0, ...M)), color: 'c', bar: THIN, dotAt: 6 }, second: { shape: circle(C), color: 'b', bar: 0.8, plate: 'cap' } });
  for (const q of hands.parts) if (/^hour/.test(q.id)) q.solid = q.solid.add(slab(sector(-HOUR, 0, ...H), hands.low[0], hands.low[0] + PLATE));
  // The middle is one flat cone with a round tip over everything that carries the hands, 0.7 mm thin. The second is a line on it: a small strip that fills a slot.
  // Across from it the cone has the same line in its own color, so both halves weigh the same
  const L = hands.low[2], tip = hands.top, k = (tip - L - 1.2) / (C - 4.4), z = r => L + 0.7 + (C - r) * k, skin = 0.7 * Math.hypot(1, k), high = 0.6 * Math.hypot(1, k), band = (r0, r1, a, b) => poly([[r0, z(r0) + a], [r1, z(r1) + a], [r1, z(r1) + b], [r0, z(r0) + b]]);
  const cone = poly([[0, L], [C, L], [C, L + 0.7], ...Array.from({ length: 9 }, (_, i) => [4.4 - 0.55 * i, tip - 0.5 + k * (4.4 ** 2 - (4.4 - 0.55 * i) ** 2) / 8.8])]).subtract(poly([[0, L - 1], [C - 1.1, L - 1], [C - 1.1, z(C - 1.1) - skin], [4.8, z(4.8) - skin], [3.4, tip - 1], [0, tip - 1]])).revolve(128);
  const upright = (cs, w) => sideY(cs, -w, w).rotate(0, 0, 90), ends = [6, C - 0.6], held = [7.2, C - 2.2], line = upright(band(...ends, 0, high).add(band(...held, -skin, 0.05)), 0.7), cap = hands.parts.find(q => q.id === 'second');
  cap.name = 'Cap of the second hand'; cap.solid = cone.add(upright(band(...ends, -0.1, high), 0.7).rotate(0, 0, 180)).subtract(upright(band(held[0] - 0.05, held[1] + 0.05, -3, 3), 0.7 + p.press));

  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, edge + 20), e = stand.elements, out = k => [e[8] * k, e[9] * k, e[10] * k], still = () => stand.clone(), turn = (id, k, far) => ({ part: id, at: s => turned(stand, s[k]), away: out(far) });
  const parts = [
    { id: 'page', name: 'Page with box', qty: 1, color: 'a', solid: front, print: q => q.rotate(180, 0, 0), note: 'Prints on its face' },
    { id: 'arcs', name: 'Plate with the rings', qty: 1, color: 'b', solid: arcs, print: q => q.rotate(0, 0, 180) },
    ...hands.parts,
    { id: 'line', name: 'Line on the cap', qty: 1, color: 'a', solid: line, print: q => q.rotate(0, 90, 0), note: 'Prints on its side' },
  ];
  const inst = [{ part: 'page', at: still, away: [0, 0, 0] }, { part: 'arcs', at: still, away: out(-80) }, turn('hour', 'h', 38), turn('minute', 'm', 70), turn('second', 's', 104), turn('line', 's', 122)];
  const bought = [...movementBought(p, WALL, stand, out, -125), screwBought(() => stand.clone().multiply(new Matrix4().makeTranslation(x, hang.rest, -DEEP + SCREW.out)), out(-155))];
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, dims: { ...d, FACE, DEEP, hang, low: hands.low, spots, SPRING, HOUR, MINUTE }, look: { assembled: [0.3, -1.3, 0.14], exploded: [1.25, -0.8, 0.5], inside: [-0.7, 1.2, 0.5], wall: DEEP },
    shopping: [BUY.movement, BUY.battery, SHOP.screw, { ...BUY.glue, detail: 'Two drops, both for the cap of the second hand' }],
    steps: [
      'Lay the page on its face on a soft towel. Put the plate with the rings in from behind, it fits in one way only. Press with both thumbs, first around the middle, then along the edge, until you have heard eight clicks. Now page and rings are one flat surface.',
      `The side with the small notch for the screw is the top. ${HAND_STEPS.movement}`,
      `Turn the clock on its back. You do not need the metal hour and minute hands that came with the movement.${p.sizes === 'three' ? ' First find the printed ones that fit: start with the hands without a dot. If one is loose, take the one with one dot below. If it is too tight, take the one with two dots.' : ''}`,
      'Push the hour hand on so that its wide piece fills the gap in the wide ring. Then push the minute hand on so that its thin piece fills the gap in the thin ring. That is 12:00, and the fine marks in the gaps have disappeared. Press gently in the middle, and leave a gap as thin as a bank card under each hand.',
      'The round cap is the second hand, and a small line on it shows the seconds. Press this line into the slot of the cap, with one drop of glue.',
      HAND_STEPS.middle.replace('the printed second hand', 'the cap'),
      HAND_STEPS.set.replace('the second hand', 'the cap'),
      `The screw sits ${(far - rest).toFixed(0)} mm below the top edge of the clock and ${(x + 17 * S).toFixed(0)} mm to the right of its middle. Without a ruler: lay a sheet of paper on the back of the clock, level with the top edge of the page, and push a pencil through it at the top of the small notch. Hold the paper on the wall with the side that touched the clock towards you, and mark the hole.`,
      'Put the screw into the wall and leave its head 3 mm out. Hold the clock flat on the wall, a little too high, and let it slide down. The notch behind the top edge drops onto the screw and finds its place by itself.',
      'For a new battery, or to set the time, lift the clock off the screw. The back is open.',
    ],
    facts: () => [['Size', `${p.size} × ${p.size} mm, ${(DEEP + tip - 0.5 + 2.2 * k).toFixed(0)} mm deep`], ['Pieces', p.sizes === 'three' ? '6 printed and 4 spare hands' : '6 printed'], ['Rings complete', 'The thin one every hour, both at 12:00'], ['Movement', 'Silent, 56 × 56 mm, one AA battery'], ['Hangs on', 'One screw, out of sight']] };
}
export default { ...isvicre, build: buildIsvicre };
