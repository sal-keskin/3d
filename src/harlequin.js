// Sunburst wall clock from three crosses. Every cross is one color, four rays and a ring, and the three rings sit on one tube around the movement.
// One cross is also the hub and carries the tube. Ribs on the tube set the 30 degree steps, one of them is wider, so every cross fits in one way only.
// A click holds the crosses, one nut holds the movement. The ray at 12 has a diamond window, and so has the minute hand: it stays readable on top of a ray of its own color.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, box, union } from './kit.js';
import { rect, add2, around } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, handInst, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { SHOP, SCREW, screwBought } from './extras.js';

export const harlequin = {
  id: 'harlequin', family: 'clock',
  title: 'Harlequin clock', tab: 'Harlequin',
  tagline: 'Three crosses make the twelve hours. Two of them slide onto the third and find their places by themselves.',
  colors: [['Long cross and hands', '#3b2a25'], ['Hub cross', '#e0a526'], ['Short cross and second hand', '#2a8480']],
  palettes: [['Harlequin', ['#3b2a25', '#e0a526', '#2a8480']], ['Coral', ['#1f2326', '#d9573a', '#9fb7a4']], ['Navy', ['#2b3a55', '#e9dcc0', '#c4552d']]],
  params: [
    { key: 'size', label: 'Width', unit: 'mm', min: 240, max: 292, step: 4, value: 292, group: 'Shape' },
    { key: 'hub', label: 'Pattern on the hub', options: [['diamonds', 'Diamonds'], ['points', 'Points']], value: 'diamonds', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Işınlı duvar saati',
    parts: { ...HAND_WORDS, hub: 'Işınlı göbek (borulu)', middle: 'Kısa ışınlı halka', long: 'Uzun ışınlı halka' },
    notes: [
      'Işınlı üç parça dosyada çapraz duruyor. Dosyadaki yönü değiştirmeyin, düz çevrilirse tablaya sığmayabilir.',
      'Bu üç parçanın önden görünen yüzü tablaya bakıyor. Temiz ve dokulu (textured) PEI tabla kullanın.',
      'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.',
      "Uzun ışınlardan birindeki baklava biçimli delik tasarımın parçası, saatte 12'yi gösteriyor.",
      'Akrep ve yelkovanların hepsini aynı anda basın, küçük parçalar arada soğusun.',
      'Işınlı parçaları kutuya düz yerleştirin, aralarına karton koyun.',
    ],
    checks: () => ['İki halka, göbeğin arkasındaki boruya elle geçmeli. Borudaki dört çıkıntıdan biri daha geniş, bu yüzden halkalar tek bir konumda oturuyor.', 'Halkaları tık sesine kadar itmeyin, geri çıkarmak zor. Borudaki dört ince dili kırmayın.', HAND_CHECK],
  },
};

const RIM = 45, TUBE = 40, SKIN = 1.8, RIB = 1;                                                                    // edge of the hub, outside of the tube, its wall, height of the ribs
const T = 4.8, EDGE = 0.8, SLOPE = 3.8, AIR = 0.05, WALL = 3.2, DEEP = WALL + MOVEMENT.d + 1.6;                    // thickness of a cross, its straight edge at the back, width of the slopes, hub face, depth down to the wall
const SEAT = MOVEMENT.w / 2 + 0.6;                                                                                 // room for the movement: it drops between four low bars, so it cannot turn while the nut is tightened
const REST = TUBE - 2.15 - SCREW.r - 0.25, ENTER = MOVEMENT.w / 2 + SCREW.head + 0.5, PLATE = 2.4;                 // the screw hangs at REST, its head goes in at ENTER, just above the movement
const layerZ = n => -n * (T + AIR), DEG = Math.PI / 180;
const thin = (cs, z) => cs.extrude(0.01).translate(0, 0, z);
// Notch cut into a face that lies on the print bed: `outline` is its edge, `floor` the points of the line at its bottom. 45 degrees or steeper, so it needs no support
const cut = (outline, floor, depth) => Manifold.hull([...outline.flatMap(([x, y]) => [[x, y, 0], [x, y, 0.01]]), ...floor.map(([x, y]) => [x, y, -depth])]);
const groove = ([x0, y0], [x1, y1], w) => { const l = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / l * w / 2, v = (y1 - y0) / l * w / 2; return cut([[x0 - u - v, y0 - v + u], [x0 - u + v, y0 - v - u], [x1 + u + v, y1 + v - u], [x1 + u - v, y1 + v + u]], [[x0, y0], [x1, y1]], w / 2); };

// One ray at 12 o'clock, cut like a gem: sloping sides and a long fold in the middle. Its front is at z = 0.
// Stations: [radius, half width at the back, half width in front]. The slopes between them are never flatter than 45 degrees
function ray(tip, wide) {
  const root = RIM - 1, at = f => root + (tip - root) * f, st = [[TUBE + 1, 4.7, 3.3], [at(0.17), 2.9, 1.8], [at(0.6), wide, wide - SLOPE], [tip, 1.2, 0.65]];      // even the slimmest place is 5.8 mm wide and 4.8 mm thick
  const slab = (k, trim) => (a, b) => poly([[-a[k], a[0]], [a[k], a[0]], [b[k], b[0] - (b === st[3] ? trim : 0)], [-b[k], b[0] - (b === st[3] ? trim : 0)]]);
  const solid = union(st.slice(1).map((b, i) => Manifold.hull([[slab(2, 1), -0.01], [slab(1, 0), EDGE - T - 0.01], [slab(1, 0), -T]].map(([f, z]) => thin(f(st[i], b), z)))));
  const w = (wide - SLOPE) * 0.42, m = at(0.6);
  return solid.subtract(cut([[0, at(0.24)], [w, m], [0, at(0.93)], [-w, m]], [[0, at(0.38)], [0, at(0.84)]], w));
}

// First moment of an area about the x axis: what one end of the second hand pulls against the other
const pull = cs => cs.toPolygons().reduce((sum, l) => sum + l.reduce((m, [x0, y0], i) => { const [x1, y1] = l[(i + 1) % l.length]; return m + (y0 + y1) * (x0 * y1 - x1 * y0) / 6; }, 0), 0);
const diamond = (y, w, h) => poly([[0, y - h], [w, y], [0, y + h], [-w, y]]);

export function buildHarlequin(p) {
  const far = p.size / 2, near = far * 0.863, four = f => add2([0, 90, 180, 270].map(f));

  // A cross for the tube: ring, four rays, four notches for the ribs. `turn` is its hour in degrees, clockwise from 12
  const inner = TUBE + p.slide, half = a => a ? 2 : 3.5, notch = a => rect(-half(a) - p.slide, half(a) + p.slide, TUBE - 1, TUBE + RIB + p.slide).rotate(-a - 30);         // the rib at 1 o'clock is wider than the others
  const cross = (tip, wide, turn) => around(4, ray(tip, wide)).add(circle(RIM - 0.2).extrude(T).translate(0, 0, -T)).rotate(0, 0, -turn)
    .subtract(union([circle(inner).add(four(notch)).extrude(T + 2).translate(0, 0, -T - 1), cyl(0.7, inner, inner + 0.7).translate(0, 0, -0.69)]));
  const middle = cross(near, 8.6, 60).translate(0, 0, layerZ(1)), eye = RIM - 1 + (far - RIM + 1) * 0.6;
  const long = cross(far, 10, 0).subtract(diamond(eye, 4, far * 0.1).extrude(T + 2).translate(0, 0, -T - 1)).translate(0, 0, layerZ(2));                                            // the window marks 12

  // Hub: a cut disc with four rays, and the tube on its back ------------------------------------------------------------------------
  const sector = (a, w) => poly([[0, 0], ...[a - w / 2, a + w / 2].map(q => [60 * Math.sin(q * DEG), 60 * Math.cos(q * DEG)])]), sectors = (a, w) => four(q => sector(q + a, w));
  const disc = poly([[0, 0], [RIM - SLOPE, 0], [RIM, EDGE - T], [RIM, -T], [TUBE - SKIN, -T], [TUBE - SKIN - (T - WALL), -WALL], [0, -WALL]]).revolve(160);
  // Four tongues beside the corners of the movement. Their bumps click behind the last ring
  const high = 17.6, back = layerZ(3) + AIR, bump = 0.45 + p.slide, z0 = back + p.slide - 0.15;
  const bead = poly([[TUBE - 0.5, z0], [TUBE, z0], [TUBE + bump, z0 - bump], [TUBE + bump, z0 - bump - 0.4], [TUBE, z0 - 3 * bump - 0.4], [TUBE - 0.5, z0 - 3 * bump - 0.4]]).revolve(160);
  const tongues = circle(TUBE).subtract(circle(TUBE - 1.2)).extrude(high - T + 0.5).translate(0, 0, -high).add(bead).intersect(sectors(55, 11).extrude(60).translate(0, 0, -50));
  const tube = circle(TUBE).subtract(circle(TUBE - SKIN)).extrude(DEEP - T + 0.5).translate(0, 0, -DEEP).subtract(sectors(51.5, 22).extrude(60).translate(0, 0, -60 - T));   // open at each corner of the movement, for the tongue, and a slit beside it
  const rib = union([0, 90, 180, 270].map(a => Manifold.hull([rect(-half(a), half(a), TUBE - 1, TUBE + RIB).extrude(DEEP - T - 2.5).translate(0, 0, 3 - DEEP), thin(rect(1 - half(a), half(a) - 1, TUBE - 1, TUBE), 0.6 - DEEP)]).rotate(0, 0, -a - 30)));
  const bars = around(4, rect(-9, 9, SEAT, SEAT + 1.6).extrude(3).translate(0, 0, -WALL - 2.9));
  // Hook at 12: two cheeks carry a plate with a hole for the head of the screw and a hollow above it for the shaft.
  // The hole is wider than the head and its sides run together at the top, so the clock finds the middle by itself when it is lowered
  const top = PLATE - DEEP, low = ENTER - 1.5, H = SCREW.head + 0.45, EASE = 2, wideHole = y => add2([-EASE, EASE].map(x => circle(H).translate(x, y))).hull();
  const cheeks = Manifold.hull([rect(-10, 10, low, TUBE - 1).extrude(PLATE).translate(0, 0, -DEEP), rect(-10, 10, TUBE - 1.6, TUBE - 1).extrude(PLATE + TUBE - low).translate(0, 0, -DEEP)]).intersect(cyl(40, TUBE).translate(0, 0, -30));
  const slot = rect(-H - EASE, H + EASE, 20, ENTER), way = r => wideHole(ENTER).add(circle(r).translate(0, REST)).hull().add(slot);                                                     // the hollow is open at the top: from above the screw can be seen going in
  const hook = union([way(H).add(rect(-3.2, 3.2, REST, 45)).extrude(5).translate(0, 0, top), way(SCREW.r + 0.25).extrude(PLATE + 2).translate(0, 0, top - PLATE - 1)]);

  // The face is quilted with 36 diamonds, all with the same side. The one at 12 has a small one inside
  const side = 11.65, spot = (k, a) => { const r = side * Math.sin(k * Math.PI / 12) / Math.sin(Math.PI / 12); return [r * Math.sin(a * DEG), r * Math.cos(a * DEG)]; };
  const jewel = (r, h) => { const d = Math.min(h * 0.62, 1.6), f = h - d / 0.62; return cut([[0, r - h], [h * 0.8, r], [0, r + h], [-h * 0.8, r]], [[0, r - f], [f * 0.8, r], [0, r + f], [-f * 0.8, r]], d); };
  const hours = Array.from({ length: 12 }, (_, i) => i * 30), lines = p.hub === 'points' ? hours.map(a => jewel(34.4, a ? 2.5 : 3.7).rotate(0, 0, -a))
    : [jewel((spot(2, 0)[1] + spot(4, 0)[1]) / 2, 5), ...hours.flatMap(a => [-15, 15].flatMap(d => [groove(spot(1, a + d), spot(2, a), 1.5), groove(spot(2, a), spot(3, a + d), 1.5), groove(spot(3, a + d), spot(4, a), 1.5)]))];
  const hub = union([disc, around(4, ray(near, 8.6), -30).subtract(cyl(20, TUBE).translate(0, 0, -15)), tube, rib, tongues, bars, cheeks])
    .subtract(union([...lines, shaftHole(-WALL - 1, 1), collarHole(-WALL - 1, -WALL + 1.2), hook, box(-SEAT, SEAT, -SEAT, SEAT, -DEEP - 1, -WALL)]));

  // Hands: diamonds again. The hour hand is solid and stays on the hub, the minute hand is open and reaches over the rays ---------------------
  const kite = (r0, w0, r1, w1, r2, w2, r3) => poly([[-w0 / 2, r0], [w0 / 2, r0], [w1 / 2, r1], [w2 / 2, r2], [0.8, r3], [-0.8, r3], [-w2 / 2, r2], [-w1 / 2, r1]]);
  const reach = far * 0.66, tip = far * 0.58;
  const minute = kite(HUB.minute, 4.2, reach * 0.41, 3.8, reach * 0.67, 19.5, reach).subtract(poly([[0, reach * 0.49], [6.6, reach * 0.67], [0, reach * 0.87], [-6.6, reach * 0.67]]));
  // Second hand: a thin line, and a small cut gem that weighs as much as the line pulls
  const bar = 1.2, line = poly([[-0.8, HUB.second], [0.8, HUB.second], [0.5, tip], [-0.5, tip]]), at = -28, long2 = 9, stem = rect(-0.9, 0.9, at + long2 - 3, -HUB.second), rise = 1.6, flat = 0.3;
  let lo = 2, hi = 9; const gem = w => diamond(at, w, long2), tilt = w => bar * pull(line.add(stem).add(gem(w)).subtract(circle(HUB.rim))) + pull(gem(w)) * rise * (1 + flat + flat * flat) / 3;
  for (let i = 0; i < 30; i++) { const w = (lo + hi) / 2; tilt(w) > 0 ? lo = w : hi = w; }
  const hands = handSet(p, { wall: WALL, bar, hour: { shape: kite(HUB.hour, 5, 14, 4.4, 27, 13, 41), color: 'a' }, minute: { shape: minute, color: 'a' }, second: { shape: line.add(stem).add(gem(lo)), color: 'c' } });
  const fly = hands.parts.find(q => q.id === 'second'); fly.solid = fly.solid.add(Manifold.hull([thin(gem(lo), hands.low[2] + bar - 0.01), thin(diamond(at, lo * flat, long2 * flat), hands.low[2] + bar + rise - 0.01)]));

  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, far + 20), e = stand.elements, out = k => [e[8] * k, e[9] * k, e[10] * k], still = () => stand.clone();
  const lay = turn => q => q.rotate(180, 0, 0).rotate(0, 0, 45 - turn);                                             // front face on the bed, rays along the diagonals
  const parts = [
    { id: 'long', name: 'Long cross', qty: 1, color: 'a', solid: long, print: lay(0), note: 'Prints on its face' },
    { id: 'hub', name: 'Hub cross', qty: 1, color: 'b', solid: hub, print: lay(30), note: 'Prints on its face' },
    { id: 'middle', name: 'Short cross', qty: 1, color: 'c', solid: middle, print: lay(60), note: 'Prints on its face' },
    ...hands.parts,
  ];
  const inst = [{ part: 'hub', at: still, away: [0, 0, 0] }, { part: 'middle', at: still, away: out(-45) }, { part: 'long', at: still, away: out(-90) }, ...handInst(hands, stand, out)];
  const bought = [...movementBought(p, WALL, stand, out, -150), screwBought(() => stand.clone().multiply(new Matrix4().makeTranslation(0, REST, -DEEP + SCREW.out)), out(-190))];
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, dims: { far, near, REST, ENTER, EASE, DEEP, WALL, RIM, back }, look: { assembled: [0.3, -1.3, 0.14], exploded: [1.25, -0.95, 0.4], wall: DEEP },
    shopping: [BUY.movement, BUY.battery, SHOP.screw, BUY.glue],
    steps: [
      'Lay the hub on its face on a soft cloth, tube up. Push the short cross down over the tube, with the cut side of its rays facing down, until it lies flat. One of the four ribs on the tube is wider, so the cross fits in one way only. Then push the long cross on in the same way until it clicks. Press on the rings, not on the rays.',
      `The ray with the window and the hook inside the tube are at 12 o'clock. ${HAND_STEPS.movement}`,
      `Now lay the clock on its back, that is easier for the hands. ${HAND_STEPS.hands}`,
      HAND_STEPS.middle,
      HAND_STEPS.set,
      `Put the screw into the wall, ${REST.toFixed(0)} mm above the place for the middle of the clock, and leave its head 3 mm out. Hold the clock flat on the wall so that the head goes into the wide hole at 12. Let the clock slide down 3 mm: it finds the middle by itself.`,
      'For a new battery, or to set the time, lift the clock off the screw. The movement is open at the back.',
    ],
    facts: () => [['Size', `${p.size} mm across, ${(DEEP + hands.top).toFixed(0)} mm deep`], ['Pieces', p.sizes === 'three' ? '6 printed and 4 spare hands' : '6 printed'], ['Movement', 'Silent, 56 × 56 mm, one AA battery'], ['Hangs on', 'One screw behind the hub'], ['Looks best on', 'A light wall']] };
}
export default { ...harlequin, build: buildHarlequin };
