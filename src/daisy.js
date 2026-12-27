// Fridge clock: a daisy whose twelve petals are loose magnets. Every petal marks an hour and can hold a note.
// The yellow heart carries the movement. A small tongue of every petal slides under its edge, so the petals find their angle
// and the heart can be lifted off for a new battery while the flower stays on the door.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, union } from './kit.js';
import { rect, add2, line, wedge } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, handInst, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { SHOP } from './extras.js';

export const daisy = {
  id: 'daisy', family: 'clock',
  title: 'Daisy clock', tab: 'Daisy',
  tagline: 'Twelve loose petals mark the hours on your fridge, and each one can hold a note. A bee flies one round a minute.',
  colors: [['Petals', '#faf8f2'], ['Heart and bee', '#f4b71e'], ['Hour and minute hand', '#1f4a3a']],
  palettes: [['Daisy', ['#faf8f2', '#f4b71e', '#1f4a3a']], ['Coral', ['#e2674a', '#f4b71e', '#2a2d30']], ['Aster', ['#b8a2dc', '#f4b71e', '#2c2450']]],
  params: [
    { key: 'size', label: 'Flower', unit: 'mm', min: 204, max: 220, step: 2, value: 214, group: 'Shape' },
    { key: 'lines', label: 'Lines on a petal', options: [['three', 'Three'], ['one', 'One'], ['none', 'None']], value: 'three', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Papatya biçimli saat',
    parts: { ...HAND_WORDS, second: ['Arılı saniye ibresi', { layer: 0.12 }], heart: 'Papatya göbeği (saat kasası)', petal: 'Papatya yaprağı (mıknatıs yuvalı)' },
    notes: ['Yaprakların ve göbeğin görünen yüzü tablaya bakıyor. Temiz ve dokulu (textured) PEI tabla kullanın.', 'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.', 'Akrep ve yelkovanların hepsini aynı anda basın, küçük parçalar arada soğusun.'],
    checks: () => ['12 yaprağın hepsi aynı. Yaprağın dar ucundaki küçük dil, göbeğin arka kenarındaki yarıklara elle rahatça girmeli.', 'Yapraklardaki ve göbekteki yuvarlak yuvalara 8 × 3 mm mıknatıs yapıştıracağım. Yuvaların içinde iplik veya çapak kalmasın.', HAND_CHECK, 'Saniye ibresindeki arının antenleri ince. İbreyi tabladan dikkatle ayırın.'],
  },
};

const DEG = Math.PI / 180, N = 12, SIN = Math.sin(Math.PI / N);
const R = 50, SKIN = 2.4, WALL = 3, DEEP = WALL + MOVEMENT.d + 2.4, DOOR = 0.5;                                    // heart: radius, wall, front plate, depth; thin silicone between its magnets and the door
const MAG = { r: 4, t: 3, pull: 1150, grams: 1.1 }, POSTS = [15, 75, 105, 165, 255, 285], AT = R - 1.6 - MAG.r - 0.2;   // 8 × 3 mm discs. The six posts stand between two petals, as far from the movement as the heart allows
const NOSE = 11.9, NEST = 58.6, GAP = 0.3, THICK = 6, TONGUE = [8, 2.9];                                             // round inner end of a petal and its distance from the middle; petal thickness; width and length of its tongue
const MAGNET_AT = 82, PAPER = 0.2, BIG = [3.3, 35];                                                                   // BIG: radius and place of the big seed at 12

// Sum of volume × place, from the mesh: with it the drop is made exactly as heavy as the bee
export function moment(solid) {
  const g = solid.getMesh(), n = g.numProp, v = g.vertProperties, t = g.triVerts, at = i => [v[i * n], v[i * n + 1], v[i * n + 2]]; let vol = 0, x = 0, y = 0;
  for (let i = 0; i < t.length; i += 3) { const a = at(t[i]), b = at(t[i + 1]), c = at(t[i + 2]), w = (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6; vol += w; x += w * (a[0] + b[0] + c[0]) / 4; y += w * (a[1] + b[1] + c[1]) / 4; }
  return { vol, x, y };
}
const slab = (layers) => Manifold.hull(layers.map(([cs, z]) => cs.extrude(0.01).translate(0, 0, z)));               // convex shapes at their heights, joined
const oval = (x, y, a, b, turn) => circle(b).scale([a / b, 1]).rotate(turn).translate(x, y);
const both = s => s.add(s.mirror([0, 1]));

// A V-shaped cut that swells in the middle and runs out at both ends, like a cut with a chisel. Its sides rise at 45 degrees
const carve = (x0, y0, x1, y1, w) => { const n = 9; return union(Array.from({ length: n - 1 }, (_, i) => Manifold.hull([i, i + 1].map(k => { const t = k / (n - 1), r = 0.35 + (w / 2 - 0.35) * Math.sin(Math.PI * t ** 0.8) ** 0.7; return Manifold.cylinder(r + 0.3, 0, r + 0.3, 12).translate(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, -r); })))); };

export function petalOf(p) {
  const tip = p.size / 2, C = (tip + 0.4) / (1 + SIN), r = tip - C;                                                     // the round outer end leaves 0.8 mm to its neighbours
  const flat = add2(Array.from({ length: 15 }, (_, i) => { const t = i / 14; return circle(NOSE + (r - NOSE) * t + 0.9 * Math.sin(Math.PI * t)).translate(0, NEST + (C - NEST) * t); })).hull().simplify(0.01);
  const body = slab([[-0.8, 0], [0, 0.8], [0, 2], [-0.35, 3.3], [-1.1, 4.7], [-2.4, THICK - 0.01]].map(([q, z]) => [q ? flat.offset(q, 'Round', 2, 64) : flat, z]));       // like a pillow, never flatter than 45 degrees
  const y0 = NEST - NOSE, tongue = poly([[y0 + 3, 0], [y0 + 3, 4.7], [y0 + 0.8, 4.7], [y0 - TONGUE[1], 3.9 - TONGUE[1]], [y0 - TONGUE[1], 0]]).extrude(TONGUE[0]).rotate(90, 0, 0).rotate(0, 0, 90).translate(-TONGUE[0] / 2, 0, 0);
  const top = tip - 11, cuts = p.lines === 'none' ? [] : [[0, NEST + 1, 0, top, 3.4], ...(p.lines === 'three' ? [[4.2, NEST + 5, 11.4, top - 7, 3], [-4.2, NEST + 5, -11.4, top - 7, 3]] : [])];
  const pocket = cyl(MAG.t + 0.05 + 1, MAG.r + 0.1 + p.press).translate(0, MAGNET_AT, -1);
  return body.add(tongue).subtract(union([pocket, ...cuts.map(q => carve(...q).translate(0, 0, THICK))])).translate(0, 0, -DEEP - DOOR + PAPER + 0.05);
}

export function heartOf(p) {
  const nest = Array.from({ length: N }, (_, k) => circle(NOSE + GAP).translate(0, NEST).rotate(30 * k)), edge = circle(R).subtract(add2(nest)).offset(-1.4, 'Round', 2, 64).offset(1.4, 'Round', 2, 64).simplify(0.01);
  // The front edge is rounded off like a cushion. Every step is at most 45 degrees, because it prints on its face
  const steps = [[0, 3.9], [1.5, 2.4], [3.2, 1.2], [5, 0.4], [7, 0]], scale = inset => 1 - inset / R;
  const body = union([...steps.slice(1).map(([z, i], k) => edge.scale(scale(i)).extrude(z - steps[k][0], 0, 0, [scale(steps[k][1]) / scale(i), scale(steps[k][1]) / scale(i)]).translate(0, 0, -z)), edge.extrude(DEEP - 7).translate(0, 0, -DEEP)]);
  const spots = POSTS.map(a => wedge(AT, a * DEG)), post = circle(MAG.r + 1.6).add(rect(0, 12, -MAG.r - 1.6, MAG.r + 1.6));
  const room = q => edge.offset(-SKIN - q, 'Round', 2, 64).subtract(add2(POSTS.map(a => post.translate(AT, 0).rotate(a)))), hollow = union([0, 0.4, 0.8, 1.2].map(q => room(1.2 - q).extrude(DEEP).translate(0, 0, -DEEP - WALL - q)));      // in small steps at the front corner, where the cushion leaves less plastic
  const rail = add2([0, 90, 180, 270].map(a => rect(-11, 11, MOVEMENT.w / 2 + 0.4, MOVEMENT.w / 2 + 2).rotate(a))).extrude(4).translate(0, 0, -WALL - 3.99);                    // four low rails, so the movement cannot turn when the nut is tightened
  const slot = [TONGUE[0] + 2 * p.slide + 0.3, THICK - 0.8], slots = add2(Array.from({ length: N }, (_, k) => rect(-slot[0] / 2, slot[0] / 2, NEST - NOSE - 5, NEST - NOSE + 2).rotate(30 * k))).extrude(slot[1] + 1).translate(0, 0, -DEEP - 1);
  // Seeds on the golden angle, like in a real daisy. Small cones, so they print clean on the bed. One big seed marks 12
  const seeds = []; for (let n = 24; n < 400; n++) { const d = 2.42 * Math.sqrt(n), a = n * 137.508 * DEG, [x, y] = wedge(d, a), k = Math.round(a / (30 * DEG)) * 30 * DEG, [u, v] = wedge(NEST * scale(3.9), k); if (d < R - 3.9 - 2.7 && Math.hypot(x, y - BIG[1]) > BIG[0] + 1.9 && Math.hypot(x - u, y - v) > NOSE + GAP + 2.7) seeds.push([x, y, 0.85 + 0.65 * d / R]); }
  const dots = union([...seeds.map(([x, y, r]) => Manifold.cylinder(r + 0.01, 0.01, r + 0.01, 14).translate(x, y, -r)), Manifold.cylinder(1.51, BIG[0] - 1.5, BIG[0] + 0.01, 32).translate(0, BIG[1], -1.5)]);
  const holes = spots.map(([x, y]) => cyl(MAG.t + 0.05 + 1, MAG.r + 0.1 + p.press).translate(x, y, -DEEP - 1));
  return { solid: body.subtract(hollow).add(rail).subtract(union([slots, dots, ...holes, shaftHole(-WALL - 1, 1), collarHole(-WALL - 6, -WALL + 1.15)])), spots, seeds: seeds.length };
}

// The bee flies clockwise, so it looks to the right when it is at the top. Lace wings, a round body with two stripes cut through, and a drop of honey as its counterweight.
// The drop has the color of the heart and stays in front of it, so from a distance only the bee is seen
const BAR = 0.8, BEE = 66, DROP = 42;
function flight() {
  const trunk = oval(0, 0, 6.2, 3.8, 0).add(circle(0.6).translate(-7.6, 0)).hull(), head = circle(2.5).translate(6.5, 0), stripes = add2([-3.2, 0.6].map(x => rect(x - 0.75, x + 0.75, -9, 9)));
  const lace = w => w.subtract(w.offset(-0.95, 'Round', 2, 32)), wings = both(lace(oval(0.7, 7.2, 5.7, 3, 110)).add(lace(oval(-3.6, 5, 4.4, 2.2, 142)))).subtract(trunk);
  const feel = both(line([[7.9, 1], [9.7, 1.9], [10.7, 3.4]], 0.95).add(circle(0.8).translate(10.7, 3.4)));
  const plate = add2([trunk.subtract(stripes.intersect(trunk.offset(-1, 'Round', 2, 32))), head, wings, feel]);
  const round = union([...trunk.subtract(stripes).decompose(), head].map(q => slab([[q, 0], [q, 0.1], [q.offset(-0.6, 'Round', 2, 32), 0.7]])));
  const bee = plate.extrude(BAR).add(round.translate(0, 0, BAR - 0.01)), m = moment(bee), dx = -m.x / m.vol;                                                                 // the weight of the bee sits over the arm
  const bar = (w0, w1) => poly([[-w0, HUB.second - 0.3], [w0, HUB.second - 0.3], [w1, BEE - 3], [-w1, BEE - 3]]), arm = bar(0.72, 0.55), stem = rect(-0.6, 0.6, 4 - DROP, 0.3 - HUB.second), spine = bar(0.42, 0.4).add(rect(-0.4, 0.4, 4 - DROP, 0.3 - HUB.second)).extrude(0.4).translate(0, 0, BAR);
  const drop = s => circle(s).translate(0, -DROP).add(circle(0.6).translate(0, 2.5 * s - DROP)).hull(), bead = s => slab([[drop(s), 0], [drop(s), BAR + 0.4], [drop(s).offset(-1.5, 'Round', 2, 48), BAR + 1.9]]);
  const rest = union([bee.translate(dx, BEE, 0), arm.extrude(BAR), stem.extrude(BAR), spine]), hub = cyl(9, HUB.rim); let a = 2, b = 11;
  for (let i = 0; i < 16; i++) { const s = (a + b) / 2; moment(rest.add(bead(s)).subtract(hub)).y > 0 ? a = s : b = s; }
  return { shape: add2([plate.translate(dx, BEE), arm, stem, drop(a)]), relief: union([round.translate(dx, BEE, BAR - 0.01), bead(a), spine]), drop: a };
}

// Leaf from y0 to y1, as wide as w a little below its middle, with an open vein
const leaf = (y0, y1, w, vein) => { const L = y1 - y0, side = Array.from({ length: 25 }, (_, i) => { const t = i / 24; return [w / 2 * Math.sin(Math.PI * t ** 0.82) ** 0.9, y0 + L * t]; });
  return poly([...side, ...side.slice(1, -1).reverse().map(([x, y]) => [-x, y])]).offset(0.5, 'Round', 2, 24).subtract(poly([[-vein * 0.35, y0 + L * 0.2], [vein * 0.35, y0 + L * 0.2], [vein / 2, y0 + L * 0.4], [0.3, y0 + L * 0.78], [-0.3, y0 + L * 0.78], [-vein / 2, y0 + L * 0.4]])); };

export function buildDaisy(p) {
  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, p.size / 2 + 20), e = stand.elements, out = k => [e[8] * k, e[9] * k, e[10] * k], still = () => stand.clone(), same = q => q;
  const heart = heartOf(p), petal = petalOf(p), second = flight();
  const hands = handSet(p, { wall: WALL, hour: { shape: rect(-2.2, 2.2, HUB.hour, 17).add(leaf(12, 43, 11, 1.8)), color: 'c' }, minute: { shape: poly([[-1.9, HUB.minute], [1.9, HUB.minute], [1.5, 42], [-1.5, 42]]).add(leaf(34, 78, 8.4, 1.6)), color: 'c' },
    second: { shape: second.shape, color: 'b', bar: BAR } });
  const fly = hands.parts.find(q => q.id === 'second'); fly.solid = fly.solid.add(second.relief.translate(0, 0, hands.low[2])); fly.name = 'Second hand with the bee';

  const parts = [
    { id: 'heart', name: 'Heart', qty: 1, color: 'b', solid: heart.solid, print: q => q.rotate(180, 0, 0), note: 'Prints on its face' },
    { id: 'petal', name: 'Petal', qty: N, color: 'a', solid: petal, print: q => q.rotate(180, 0, 0), note: 'All twelve are the same. They print on their face' },
    ...hands.parts,
  ];
  const turn = k => stand.clone().multiply(new Matrix4().makeRotationZ(-30 * k * DEG)), ray = (k, d, back = 0) => { const a = 30 * k * DEG, o = out(back); return [Math.sin(a) * d + o[0], o[1], Math.cos(a) * d + o[2]]; };
  const inst = [{ part: 'heart', at: still, away: [0, 0, 0] }, ...Array.from({ length: N }, (_, k) => ({ part: 'petal', at: () => turn(k), away: ray(k, 26, -30) })), ...handInst(hands, stand, out, 21)];
  const magnet = (at, away) => ({ kind: 'magnet', r: MAG.r, t: MAG.t, at, away }), floor = -DEEP - DOOR;
  // A note under the petal at four o'clock
  const sheet = rect(0, 60, -80, 0), wavy = (x, y, w, i) => line(Array.from({ length: 41 }, (_, j) => [x + j / 40 * w, y + 0.6 * Math.sin(j * 0.75 + i) * (1 - j / 90)]), 0.8);
  const ink = add2([40, 50, 60, 70].flatMap((y, i) => [rect(14, 19, -y - 2.5, 2.5 - y).subtract(rect(14.8, 18.2, -y - 1.7, 1.7 - y)), wavy(23, -y, [29, 20, 31, 15][i], i), ...(i < 2 ? [line([[15, -y + 0.2], [16.7, -y - 1.6], [20.6, -y + 3.8]], 1.1)] : [])]));
  const note = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0), there = () => stand.clone().multiply(new Matrix4().makeTranslation(63, -35, floor)).multiply(new Matrix4().makeRotationZ(-6 * DEG)), away = [38, out(-45)[1], -22];
  const bought = [...movementBought(p, WALL, stand, out, -95),
    ...heart.spots.map(([x, y]) => magnet(() => stand.clone().multiply(new Matrix4().makeTranslation(x, y, -DEEP)), out(-45))),
    ...Array.from({ length: N }, (_, k) => magnet(() => turn(k).multiply(new Matrix4().makeTranslation(0, MAGNET_AT, floor + PAPER + 0.05)), ray(k, 26, -58))),
    { kind: 'shape', solid: note(sheet, 0, PAPER - 0.04), hex: '#ffffff', shell: true, frame: true, at: there, away }, { kind: 'shape', solid: note(ink, PAPER - 0.04, PAPER), hex: '#5b6b78', shell: true, at: there, away }];

  const count = N + POSTS.length;
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, inside: true, dims: { spots: heart.spots, seeds: heart.seeds, drop: second.drop, reach: DROP + second.drop, R, deep: DEEP, magnet: MAG, posts: POSTS.length },
    look: { assembled: [0.2, -1.3, 0.13], exploded: [1, -1.05, 0.34], inside: [-0.55, 1.2, 0.35], wall: DEEP + DOOR },
    shopping: [BUY.movement, BUY.battery,
      { name: `${count} magnets, 8 × 3 mm`, detail: 'Neodymium discs, sold in packs of 20, 30 or 50. First check with any magnet that your fridge door holds one. Glue them in well: loose magnets are dangerous for children', tr: 'neodyum mıknatıs 8x3 mm yuvarlak 30 adet', grams: +(count * MAG.grams).toFixed(1) },
      { ...SHOP.grip, detail: 'The kind for bathtubs, 0.5 to 1 mm thick. Six small pieces go over the magnets of the heart, so it does not slide down the door. The sandy tape for stairs scratches the door' }, SHOP.glue],
    steps: [
      'Glue one magnet into every petal and six into the heart. They must not stick out. It does not matter which side faces out. Let the glue dry overnight, then put a small piece of the soft tape over each of the six in the heart.',
      `Turn the heart so that its one big seed is on top. This is 12 o'clock. ${HAND_STEPS.movement}`, `Now lay the heart on its back, that is easier for the hands. ${HAND_STEPS.hands}`, HAND_STEPS.middle, HAND_STEPS.set,
      'Put the heart on the fridge with the big seed on top.',
      'Lay the petals on the door around it, one after the other, and push each one towards the middle. Its small tongue slides into a slot under the edge of the heart and holds it straight.',
      'For a note, lift the tip of a petal and put the paper under it. For a new battery, or to set the time, take the heart by its edge and pull only the heart off. The petals stay where they are.',
    ],
    facts: () => [['Size', `${p.size} mm across, ${Math.round(DEEP + hands.top)} mm deep`], ['Pieces', `12 petals, 1 heart, 3 hands${p.sizes === 'three' ? ', 4 spare hands' : ''}`], ['Holds with', `${count} magnets, on a steel door`], ['Seeds', `${heart.seeds}, on the golden angle`], ['White door?', 'Coral or lilac petals stand out more']] };
}
export default { ...daisy, build: buildDaisy };
