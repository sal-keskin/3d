// A landscape clock for a deep picture frame. The big sun is the hour hand: it runs behind the sea plate and shines through the cut-out waves.
// The moon (minutes) and the star (seconds) pass in front of the sea. Pane, hill, sea, sky and back board hold each other, nothing is glued to the frame.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, union } from './kit.js';
import { rect, add2 } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { FRAME, SHOP, rounded } from './extras.js';
import { waves, land, ridges, wisps, crest, below, furrows, pine, mist, HORIZON, PINES } from './lowsun-picture.js';

export const lowsun = {
  id: 'lowsun', family: 'clock',
  title: 'Low sun, IKEA frame', tab: 'Low sun',
  tagline: 'The big sun is the hour hand. In the evening it sinks behind the sea and glitters through the waves.',
  colors: [['Sky and arms', '#f1dcc0'], ['Sea, islands and hill', '#1f5560'], ['Sun, moon and star', '#e8522b']],
  palettes: [['Evening', ['#f1dcc0', '#1f5560', '#e8522b']], ['Mist', ['#c9d7dc', '#1c2a45', '#f2b91d']], ['Pink hour', ['#e9b7a4', '#3b2f4a', '#f7f1e4']]],
  params: [
    { key: 'room', label: 'Free depth in your frame', unit: 'mm', min: 40, max: 46, step: 0.5, value: 43, group: 'Your frame' },
    { key: 'wide', label: 'Opening, width', unit: 'mm', min: 197, max: 201, step: 0.5, value: 199, group: 'Your frame' },
    { key: 'high', label: 'Opening, height', unit: 'mm', min: 287, max: 291, step: 0.5, value: 289, group: 'Your frame' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Batan güneş manzaralı saat',
    parts: {
      sky: 'Gökyüzü plakası', mist: 'Sis parçası (üst kenar)', sea: 'Dalgalı deniz plakası', hill: 'Çamlı tepe plakası', ...HAND_WORDS, second: ['Çapalı saniye ibresi', { layer: 0.12 }],
      hourplate: 'Güneş diski', minuteplate: 'Ay diski', secondstar: ['Küçük yıldız', { layer: 0.12 }],
    },
    notes: ['Gökyüzü, deniz, tepe, sis, güneş ve ay parçalarının görünen yüzü tablaya bakıyor. Bu yüzden temiz ve dokulu (textured) PEI tabla kullanın.', 'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.', 'Akrep ve yelkovanların hepsini aynı anda basın, küçük parçalar arada soğusun.'],
    checks: () => ['Gökyüzü ve deniz plakaları düz olsun, köşeleri kalkmasın.', 'Deniz plakasındaki dalga yarıklarında iplik veya çapak kalmasın, güneş bu yarıklardan görünecek.', 'Deniz ve sis parçalarının pimleri gökyüzü plakasındaki deliklere, tepenin pimleri deniz plakasındaki deliklere elle girmeli.', 'Güneş diski, akrebin ucundan içeri doğru elle kaymalı ve sonunda sıkışmalı. Ay diski de yelkovana aynı şekilde oturmalı.', HAND_CHECK],
  },
};

// The stack, counted from the front of the sky (z = 0) towards the pane
const SKY = 2, PAD = 1.2, WALL = SKY + PAD, GAP = 0.8, ARM = 1.2, FACE = 0.8, PLAY = 0.2, DISC = ARM + PLAY + FACE;     // plate, pad behind it for the movement, air between the hands, flat arm, front of sun and moon, air above the arm inside them
const WATER = 2, PLATE = 2, WHEEL = 1.5, FOAM = 1, CLEAR = 2;                                                        // sea, hill and mist, room behind the movement, foam under the feet, least air between hub and pane
const SUN = [43, 22], MOON = [74, 9], STAR = 87, MARKS = 88, ANCHOR = 1.03;                                             // distance from the middle, radius; size of the anchor that balances the star
const PIN = 2.4, TIGHT = 5.8;                                                                                        // pins that hold the plates, and how deep they go in

// Air in front of and behind the sea: 1 mm at least. A deeper frame gives up to half a millimetre more, because hands never sit perfectly straight. The hub is as high as handSet makes it
const hubOf = (p, air) => Math.max(p.screw - WALL + MOVEMENT.minute[1] + 3, 2 * (GAP + DISC + air) + WATER + 5.2), needOf = (p, air) => WHEEL + MOVEMENT.d + WALL + hubOf(p, air) + CLEAR;
export function stackOf(p) {
  const need = needOf(p, 1), air = 1 + Math.min(0.5, Math.max(0, Math.floor((p.room - need) * 2.5) / 10)), top = hubOf(p, air), spare = Math.max(0, p.room - needOf(p, air)), pane = top + CLEAR + spare / 2, back = GAP + DISC + air;
  return { need, air, hub: top, pane, board: pane - p.room, sea: [back, back + WATER], minute: back + WATER + air };
}

export function buildLowsun(p) {
  const { pane, board, need, air, hub, sea: SEA, minute: MINUTE } = stackOf(p), half = (p.wide - 1) / 2, top = 116 + (p.high - 289) * 0.4, bottom = top - (p.high - 1), low = top - Math.min(209, p.high - 80);       // edges of the picture; low = lower edge of the sky

  // Hands. A collar under the minute hand lifts it over the sea, the arms are added at the foot of their cones
  const collar = r => circle(r + 0.95).subtract(circle(r)), dot = (y, z) => cyl(0.5, 0.8).translate(0, y, z - 0.01), dots = id => id.endsWith('1') ? [12] : id.endsWith('2') ? [12, 15] : [];
  // Dovetail wedge: sun and moon slide over it from the end of the arm until they sit tight. a, b = half width at both ends, `more` = the groove inside the disc
  const wedge = (y0, y1, a, b, z0, z1, grow = 0) => { const lean = 0.8 * (z1 - z0) / ARM, k = (a - b) / (y1 - y0), f = (y, t) => a - (y - y0) * k + t * lean + grow, slab = t => poly([[-f(y0, t), y0], [f(y0, t), y0], [f(y1, t), y1], [-f(y1, t), y1]]).extrude(0.01).translate(0, 0, t > 0.5 ? z1 - 0.01 : z0); return Manifold.hull([slab(0), slab(1)]); };
  const tongue = { hour: [SUN[0] - SUN[1] + 2.5, SUN[0] + 0.5, 3.6, 2], minute: [MOON[0] - MOON[1] + 1.5, MOON[0] + 3.5, 2.2, 1.3] };
  const lows = { hour: GAP, minute: MINUTE }, grip = (id, g = 0, more = 0) => { const [y0, y1, a, b] = tongue[id], z = lows[id], k = (a - b) / (y1 - y0); return more ? wedge(y0 - 6, y1 + 3, a + 6 * k, b - 3 * k, z - 0.01, z + ARM + PLAY, g + 0.03) : wedge(y0, y1, a, b, z, z + ARM); };
  const tail = circle(2.2).translate(0, -10).add(circle(4.8).translate(0, -20.4)).hull();
  const fluke = poly([[-0.1, -52], [2.6, -51.2], [6.4, -49], [9.4, -45.6], [11.4, -46.6], [11.2, -39.4], [5.2, -42.6], [7.2, -43.8], [4.8, -46.6], [1.6, -48], [0.7, -48.2], [0.7, -36], [-0.1, -36]]), anchor = fluke.add(fluke.mirror([1, 0])).add(rounded(9, 1.8, 0.8).translate(0, -35)).add(circle(1.9).translate(0, -31.4)).scale(ANCHOR);
  const needle = rect(-0.7, 0.7, HUB.second, STAR).add(circle(1.7).translate(0, STAR)).add(rect(-0.7, 0.7, -42, -HUB.second)).add(anchor);
  const set = handSet(p, { wall: WALL, gap: GAP, hour: { shape: collar(HUB.hour), color: 'a', bar: MINUTE - 2 * GAP }, minute: { shape: collar(HUB.minute), color: 'a', bar: DISC }, second: { shape: needle, color: 'a', bar: 1 } });
  const arms = { hour: rect(-2.2, 2.2, HUB.hour, tongue.hour[0] + 1).extrude(ARM).add(tail.extrude(DISC)).translate(0, 0, GAP).add(grip('hour')), minute: rect(-1.5, 1.5, HUB.minute, tongue.minute[0] + 1).extrude(ARM).translate(0, 0, MINUTE).add(grip('minute')) };
  for (const q of set.parts) {
    const id = q.id.replace(/\d/, ''); q.name = q.name.replace('hand', id === 'second' ? 'arm with anchor' : 'arm'); if (arms[id]) q.solid = q.solid.add(arms[id]).subtract(union([dot(500, 0), ...dots(q.id).map(y => dot(y, lows[id]))]));
    else q.solid = q.solid.add(cyl(FACE, 0.9).translate(0, STAR, set.low[2] + 1)); }
  const disc = (id, [R, r]) => circle(r).extrude(FACE).translate(0, 0, lows[id] + ARM + PLAY).add(rounded(2 * tongue[id][2] + 5.4, 60, 2).translate(0, R).intersect(circle(r - 0.8).translate(0, R)).intersect(rect(-20, 20, 0, tongue[id][1] + 5)).translate(0, -R).extrude(ARM + PLAY + 0.01).translate(0, 0, lows[id])).translate(0, R, 0).subtract(grip(id, p.press, 1));
  const craters = [[5.4, 2.4, 1.6], [4.9, -3.6, 1.1], [-5.3, -2.2, 1.35], [-4.6, 4.3, 1]].map(([x, y, r]) => cyl(0.55, r - 0.5, r + 0.05).translate(x, MOON[0] + y, MINUTE + DISC - 0.5));
  const star = poly(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, r = i % 2 ? 2.05 : 4.3; return [r * Math.sin(a), r * Math.cos(a)]; })).offset(0.2, 'Round', 2, 12).subtract(circle(0.95 + p.press)).extrude(FACE).translate(0, STAR, set.low[2] + 1);

  // Plates hang on each other with round pins: a stop, a thinner tapered end, and a sleeve behind the hole. The first pin of a plate finds the place, the second has a slot
  // that forgives a plate that shrank, the others only keep the distance
  const post = (x, y, from, stop, r) => union([cyl(from - stop, r).translate(x, y, stop), cyl(TIGHT - 0.5, PIN - 0.2, PIN).translate(x, y, stop - TIGHT + 0.5), cyl(0.5, PIN - 0.8, PIN - 0.2).translate(x, y, stop - TIGHT)]);
  const FREE = 2, SLOT = 1, hole = ([x, y, kind], z) => { const r = PIN + (kind === FREE ? p.slide + 0.2 : p.press), run = q => kind === SLOT ? Manifold.hull([q.translate(-0.3, 0, 0), q.translate(0.3, 0, 0)]) : q; return union([run(cyl(20, r)).translate(x, y, z - 19), run(cyl(0.5, r, r + 0.5)).translate(x, y, z - 0.49)]); };
  const sleeve = ([x, y], z) => cyl(TIGHT - 1.6, PIN + 2.1).translate(x, y, z - TIGHT + 0.2);
  const onSky = [[-half + 7, -28.5], [half - 7, -28.5, SLOT], [-66, low + 4.6, FREE], [60, low + 4.6, FREE]], mistPins = [[-84, top - 13], [84, top - 9, SLOT], [6, top - 5, FREE]], onSea = [[-84, -95.4], [84, -97.8, SLOT], [-25, -104.4, FREE], [27, -106.6, FREE]];

  // Sky: flat on the bed, everything else stands on its back
  const spot = i => { const a = i * Math.PI / 6; return [MARKS * Math.sin(a), MARKS * Math.cos(a)]; }, inSea = i => i > 3 && i < 9, size = i => i % 3 ? 1.6 : 2.3;
  const marks = f => add2(Array.from({ length: 12 }, (_, i) => i).filter(f).map(i => circle(size(i)).translate(...spot(i))));
  const sheet = rect(-half, half, low, top), feet = sheet.subtract(sheet.offset(-3, 'Miter', 2)).subtract(rect(-half + 24, half - 24, low - 5, top + 5)).subtract(rect(-half - 5, half + 5, low + 24, top - 24));
  const sky = union([sheet.extrude(SKY).translate(0, 0, -SKY), sheet.subtract(sheet.offset(-1.6, 'Miter', 2)).extrude(4.9).translate(0, 0, -5), feet.extrude(-SKY - board - FOAM + 0.1).translate(0, 0, board + FOAM), rounded(62, 62, 6).extrude(WALL).translate(0, 0, -WALL), ...[...onSky, ...mistPins].map(q => sleeve(q, 0))])
    .subtract(union([shaftHole(-WALL - 1, 1), collarHole(-WALL - 1, -SKY), marks(i => !inSea(i)).extrude(10).translate(0, 0, -8), ...[...onSky, ...mistPins].map(q => hole(q, 0))]));

  // Sea: waves are slots, the hour marks in the water are holes that show the light sky
  const tabs = add2(onSea.map(([x, y]) => circle(5.6).translate(x, y))), quiet = marks(inSea).offset(1.3, 'Round', 2, 32);
  // Between the pines there is room on the bed: the sea reaches further down there, so nobody looks past it from above
  const deeper = x => 11 + 8 * Math.min(1, Math.max(0, (x + 44) / 14)) * Math.min(1, Math.max(0, (49 - x) / 14));
  const water = rect(-half, half, -125, HORIZON).subtract(below(x => crest(x) - deeper(x), half + 5, -140)).add(tabs).add(land().intersect(rect(-half, half, -60, 60))).intersect(rect(-half, half, -140, 60));
  const sea = union([water.subtract(waves(half).subtract(quiet)).subtract(marks(inSea)).extrude(SEA[1] - SEA[0]).translate(0, 0, SEA[0]), ...onSky.map(([x, y, kind]) => post(x, y, SEA[0] + 0.1, 0, kind === FREE ? 3.4 : 4)), ...onSea.map(q => sleeve(q, SEA[1]))])
    .subtract(union([ridges(SEA[1]), ...onSea.map(q => hole(q, SEA[1]))]));

  // Hill and mist lie against the pane
  const trees = PINES.map(([x, h, s]) => { const q = pine(h, s), at = c => c.translate(x, crest(x)); return { shape: at(q.shape), trunk: at(q.trunk), cuts: q.cuts.map(c => c(x, crest(x), pane)) }; });
  const ground = below(crest, half, bottom), hill = union([ground.add(add2(trees.map(q => q.shape))).intersect(rect(-half, half, bottom, 0)).extrude(PLATE).translate(0, 0, pane - PLATE), add2(trees.map(q => q.trunk)).extrude(1.6).translate(0, 0, pane - PLATE - 1.5), rect(-half, half, bottom, bottom + 1.6).extrude(9).translate(0, 0, pane - PLATE - 8.9), ...onSea.map(([x, y]) => post(x, y, pane - PLATE + 0.1, SEA[1], 3.4))])
    .subtract(union([furrows(half, bottom, pane), ...trees.flatMap(q => q.cuts)]));
  const cloud = union([mist(half, top).extrude(PLATE).translate(0, 0, pane - PLATE), ...mistPins.map(([x, y]) => post(x, y, pane - PLATE + 0.1, 0, 3.4))]).subtract(wisps(half, top, pane));

  const over = q => q.rotate(180, 0, 0), same = q => q, onFace = 'Prints on its face';
  const parts = [
    { id: 'sky', name: 'Sky', qty: 1, color: 'a', solid: sky, print: over, note: onFace },
    { id: 'mist', name: 'Mist', qty: 1, color: 'a', solid: cloud, print: over, note: onFace },
    { id: 'sea', name: 'Sea with islands', qty: 1, color: 'b', solid: sea, print: over, note: onFace },
    { id: 'hill', name: 'Hill with pines', qty: 1, color: 'b', solid: hill, print: over, note: onFace },
    { id: 'hourplate', name: 'Sun', qty: 1, color: 'c', solid: disc('hour', SUN), print: over, note: onFace },
    { id: 'minuteplate', name: 'Moon', qty: 1, color: 'c', solid: disc('minute', MOON).subtract(union(craters)), print: over, note: onFace },
    { id: 'secondstar', name: 'Star', qty: 2, color: 'c', solid: star, print: same, note: 'One is a spare' },
    ...set.parts,
  ];

  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, 200), still = () => stand, out = (k, x = 0, y = 0) => [x, -k, y];
  const turn = k => s => stand.clone().multiply(new Matrix4().makeRotationZ(-s[k] * Math.PI / 180)), start = clockMotion(), s0 = start.at(start.start), off = (k, r) => [r * Math.sin(s0[k] * Math.PI / 180), r * Math.cos(s0[k] * Math.PI / 180)];
  const inst = [
    { part: 'sky', at: still, away: out(0) }, { part: 'hour', at: turn('h'), away: out(28) }, { part: 'hourplate', at: turn('h'), away: out(28, ...off('h', 62)) }, { part: 'sea', at: still, away: out(72) },
    { part: 'minute', at: turn('m'), away: out(118) }, { part: 'minuteplate', at: turn('m'), away: out(118, ...off('m', 26)) }, { part: 'second', at: turn('s'), away: out(150) }, { part: 'secondstar', at: turn('s'), away: out(165) },
    { part: 'hill', at: still, away: out(190) }, { part: 'mist', at: still, away: out(190) },
  ];
  const middle = (top + bottom) / 2;
  const bought = [
    ...movementBought(p, WALL, stand, k => out(k), -65),
    { kind: 'shape', solid: feet.offset(-0.2, 'Miter', 2).extrude(FOAM - 0.04).translate(0, 0, board + 0.02), hex: '#55585c', shell: true, at: still, away: out(-110) },
    { kind: 'shape', solid: rect(-105, 105, middle - 148.5, middle + 148.5).extrude(0.2).translate(0, 0, board), hex: '#20242a', shell: true, at: still, away: out(-190) },
    { kind: 'frame', ...FRAME, room: p.room, open: [p.wide, p.high], frame: true, shell: true, at: () => stand.clone().multiply(new Matrix4().makeTranslation(0, middle, pane + FRAME.pane + FRAME.lip)), away: out(-215) },
  ];
  const back = FRAME.d - pane - FRAME.pane - FRAME.lip, n = v => String(+v.toFixed(1));
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, inside: true, stack: { sea: SEA, minute: MINUTE, pane, board, need, air, hub, top, bottom, low },
    look: { assembled: [0.3, -1.3, 0.1], exploded: [1.3, -0.72, 0.3], inside: [-0.6, 1.2, 0.3], wall: back },
    shopping: [SHOP.frame, BUY.movement, BUY.battery,
      { name: 'Soft foam tape, 2 to 3 mm thick', detail: 'Self-adhesive, the kind that seals windows. You need about 20 cm', tr: 'tek taraflı yapışkanlı kapı pencere bandı 2 mm', grams: 1 },
      { name: '1 sheet of black paper, A4', detail: 'It goes where the photo would be and makes the hour marks dark', tr: 'A4 siyah fon kartonu', grams: 5 }, { ...BUY.glue, detail: 'Two small drops, for the star and for the second arm' }],
    steps: [
      ...(need > p.room ? [`Stop: with this movement the clock needs ${n(need)} mm of free depth, and your frame has ${n(p.room)} mm. Take a movement with a shorter thread.`] : []),
      'Buy the frame first and take it apart. Measure the opening of the loose inner frame, and how deep that frame is from front to back. That is the free depth. Set these numbers on this page before you order the print.',
      `Take the sky, the big plate with four feet at the back. The edge with three small holes along it is the top. ${HAND_STEPS.movement}`,
      'Slide the sun onto its arm from the free end until it sits tight. Do the same with the moon. Put the star on the little pin of the second arm with a tiny drop of glue.',
      ...(p.sizes === 'three' ? ['Start with the arms without a dot. If one is loose on its shaft, take the arm with one dot below. If it is too tight, take the one with two dots. Sun and moon slide off again and fit every arm.'] : []),
      'Lay the sky on its four feet. Push the hour arm on so the sun is at 12, with a gap as thin as a bank card over the sky. Then push the pins of the sea into the holes of the sky.',
      'Turn the wheel until the sun has passed behind the sea, and look in from the side. It must float between sky and sea and touch neither. If it does not, lift the sea off, move the arm a little on its shaft and try again. Then turn the sun back to 12.',
      'Push the minute arm on, also at 12. Press straight and gently, and leave the same thin gap between the arm and the sea.',
      HAND_STEPS.middle.replace('the printed second hand', 'the printed second arm'),
      'Push the second arm on, again with a thin gap. Turn the wheel through 12 hours and check that nothing touches. Then put the battery in and set the time.',
      'Push the hill into the sea and the mist into the top of the sky. Stick a piece of foam tape on each of the four feet.',
      'Lay the empty frame on its face. Peel the film off both sides of the pane and put it in first. The inner frame goes on top of it, as in the second picture of the IKEA sheet. You do not need the paper mat.',
      'Turn the picture over and lower it into the inner frame until it lies on the pane. Then comes the black paper, then the back board. The frame can stand on a shelf or hang on the wall.',
      'For a new battery, or to set the time, open the back of the frame and lift off the board and the paper. Battery and wheel are right there, the picture stays in the frame.',
    ],
    facts: () => [
      ['Size', `${FRAME.w} × ${FRAME.h} × ${FRAME.d} mm, the frame`],
      ['Free depth', `needs ${n(need)} mm, yours has ${n(p.room)} mm`],
      ['Pieces', p.sizes === 'three' ? '10 printed and 5 spares' : '10 printed and 1 spare'],
      ['Reading it', 'Sun for hours, moon for minutes'],
      ['Battery', 'One AA, behind the back board'],
    ] };
}
export default { ...lowsun, build: buildLowsun };
