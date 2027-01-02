// Space Age desk clock: a deep orange ring with a black dial. An orange sun is the hour hand. The minute hand is a white dash, and it also carries a black moon
// that nobody sees until it stands in front of the sun: 11 eclipses in 12 hours. Everything that carries sun, dash and dot is hidden: a black disc on the
// minute hand covers the orange arm of the sun, and the black cone of the second hand covers the white middle of the minute hand.
import { Matrix4 } from 'three';
import { cyl, poly, circle, union, box } from './kit.js';
import { rect, add2 } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, movementBought, shaftHole, collarHole, clockMotion, turned } from './hands.js';

const DEG = Math.PI / 180, FINE = { layer: 0.12 };

export const uzay = {
  id: 'uzay', family: 'school', school: 'Space Age, 1960s and early 1970s',
  title: 'Eclipse', tab: 'Eclipse',
  tagline: 'The sun shows the hour, the dash shows the minute. The dash also carries a dark moon that you do not see until it covers the sun, 11 times in 12 hours.',
  moment: { label: 'Cover the sun', at: 12 * 3600 / 11, from: 48 * 60 },
  colors: [['Body, foot, sun and dots', '#f4661b'], ['Dial, moon and second hand', '#0f0f12'], ['Minute hand and second dot', '#f7f3ea']],
  palettes: [['Tangerine', ['#f4661b', '#0f0f12', '#f7f3ea']], ['Moonlight', ['#f3efe3', '#0f0f12', '#f4661b']], ['Lemon', ['#f5bf1d', '#111c36', '#f7f3ea']]],
  params: [
    { key: 'size', label: 'Width', unit: 'mm', min: 172, max: 196, step: 8, value: 196, group: 'Shape' },
    { key: 'pose', label: 'How it stands', options: [['lean', 'Leans back'], ['straight', 'Upright']], value: 'lean', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Güneş tutulmalı masa saati',
    parts: { ...HAND_WORDS, hour: ['Akrep (güneş diskli)', FINE], body: 'Saat gövdesi (halka)', foot: ['Saat ayağı', FINE], dial: 'Kadran', minuteplate: ['Ay plakası (yelkovanın üstüne geçer)', FINE], dot: ['Saniye noktası', FINE] },
    notes: [
      'Saat gövdesi sırtüstü ve desteksiz basılıyor. Ön kenarı yuvarlak, orada katman basamakları kolay görünür. Üstteki 10 mm için katman kalınlığını 0,12 mm yapın (değişken katman yüksekliği).',
      'Gövdede dikiş izini (seam) ayak yuvasının olduğu tarafa getirin, orası altta kalıyor.',
      'Kadran ve ay plakası yüzüstü basılıyor, görünen yüzleri tablaya bakıyor. Temiz ve dokulu (textured) PEI tabla kullanın.',
      'Kadran, ay plakası ve saniye ibresi mat filamentle, aynı makaradan basılsın. Ay, kadranın önünde fark edilmemeli. Bu parçalarda parlak veya ipek (silk) filament istemiyorum. Gövde parlak olabilir.',
      'Akrep ve yelkovanların hepsini aynı anda basın, küçük parçalar arada soğusun.',
    ],
    checks: () => ['Kadran gövdeye önden girmeli. 60 noktanın hepsi deliklerine denk gelmeli, arkadaki dört tırnak da tık diye oturmalı. Çıkarmak için arkadan itin.', 'Kadranı tabladan alırken kenarından kaldırın, arkasındaki dört tırnağı kırmayın.', 'Saat ayağı, gövdenin altındaki yuvaya elle girmeli ve tık diye oturmalı.', 'Ay plakası yelkovanın üstüne elle, sıkıca geçmeli.', HAND_CHECK],
  },
};

// z is counted from the face of the dial, as in hands.js
const FACE = 1.8, WALL = 3.2, SKIN = 1.3, FRONT = 24, BACK = 30, BELLY = -3, TUBE = -11;                          // dial, all plastic under the nut, walls of the body, how far it stands out in front and behind, widest place, end of the tube that the dial clicks into
const DASH = 1.4, GAP = 0.8, SUN = 1.4, PLATE = 0.8, UNDER = 0.8, PROUD = 0.3, THIN = 0.8, CW = 3.2;           // half width of the dash, air between hands, thickness of sun, of moon plate, of the strip under it, how far the dash stands out of the plate, arm of the second hand, its counterweight

export function uzayDims(p) {
  const k = p.size / 196, OUT = p.size / 2, IN = 77 * k, sun = 17.4 * k;
  return { k, OUT, IN, open: 66 * k, mark: 71 * k, R: 39 * k, sun, moon: sun - 1.3, disc: 21.4 * k, tip: 67.6 * k, dot: 62.5 * k, lean: p.pose === 'lean' ? 8 : 0, H: OUT + 16 };    // R: sun and moon run on the same circle. The moon is 1.3 mm smaller all around: that is the bright ring
}
const curve = (r0, z0, a, b, from, to, n = 2, N = 30) => Array.from({ length: N + 1 }, (_, i) => { const t = (from + (to - from) * i / N) * DEG, e = v => Math.sign(v) * Math.abs(v) ** (2 / n); return [r0 + a * e(Math.cos(t)), z0 + b * e(Math.sin(t))]; });
const firstMoment = cs => { let s = 0; for (const q of cs.toPolygons()) q.forEach(([x, y], i) => { const [u, w] = q[(i + 1) % q.length]; s += (y + w) * (x * w - u * y) / 6; }); return s; };   // area × distance from the middle, up the dial

export function buildUzay(p) {
  const d = uzayDims(p), { k, OUT, IN, open, mark, R, sun, moon, disc, tip, dot } = d, gap = p.slide, at = (a, r) => [r * Math.sin(a * DEG), r * Math.cos(a * DEG)], up = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0);

  // Body: one hollow ring. It prints on its back: outside and inside it never leans out more than 45 degrees, and the nose closes like a pointed arch
  const nose = (OUT + IN) / 2, half = (OUT - IN) / 2, rear = curve(OUT - 20, BELLY, 20, 32, -57.6, 0), rim = Math.min(open + BACK + TUBE, rear[0][0] - 3.2);
  const full = poly([...rear, ...curve(nose, BELLY, half, FRONT - BELLY, 0, 90, 2.15).slice(1), ...curve(nose, 0, half, FRONT, 90, 180, 2.15).slice(1), [IN, -FACE], [open, -FACE], [open, TUBE], [rim, -BACK]]);
  const foldIn = IN + SKIN, low = -FACE - SKIN, top = FRONT - 1.9, roof = poly([[OUT, -BACK], [OUT, top - OUT + nose], [nose, top], [foldIn, top - nose + foldIn], [foldIn, low], [foldIn - BACK, low - BACK]]);                 // ceilings of the hollow: 45 degrees, no flat roofs
  const room = full.offset(-SKIN, 'Round', 2, 32).intersect(roof).offset(-0.5, 'Round', 2, 16).offset(0.5, 'Round', 2, 16), turn = cs => cs.revolve(240);

  const stand = new Matrix4().makeRotationX((90 - d.lean) * DEG).setPosition(0, 0, d.H), E = stand.elements, back = stand.clone().invert().elements;
  // Foot: a trumpet with the saddle of the body on top, and a plug with two springy sides. It is drawn standing on the desk
  const yf = d.lean ? -2 : 3, S = 8, plugTop = d.H - 82 * k, bump = plugTop - 2.6, house = poly([[-S, 6.5], [S, 6.5], [S, -1.5], [2, -7.5], [-2, -7.5], [-S, -1.5]]), lift = (cs, z0, z1) => up(cs, z0, z1).translate(0, yf, 0);
  const horn = poly([[0, 0], [42.4 * k, 0], [43 * k, 0.6], [43 * k, 2.6], ...Array.from({ length: 25 }, (_, i) => { const t = i / 24, u = 1 - t, P = [[42.2 * k, 3.2], [25 * k, 6.4], [15, 11], [15, 24]]; return [0, 1].map(j => u ** 3 * P[0][j] + 3 * u * u * t * P[1][j] + 3 * u * t * t * P[2][j] + t ** 3 * P[3][j]); }), [15, 40], [0, 40]]).revolve(160).translate(0, yf, 0);
  const filled = full.add(rect(0, nose, -BACK, FRONT - 1)).offset(0.1, 'Round', 2, 24);
  const tooth = poly([[S - 1, bump - 1.6], [S, bump - 1.6], [S + gap + 0.4, bump - 1.2 + gap], [S + gap + 0.4, bump - 0.7 + gap], [S - 0.4, bump + 1.6], [S - 1, bump + 1.6]]).extrude(7).rotate(90, 0, 0).translate(0, yf + 6, 0), both = q => q.add(q.mirror([1, 0, 0]));
  const plug = lift(house, 3, plugTop - 0.8).add(lift(house.offset(-0.6, 'Miter', 2), plugTop - 0.81, plugTop)).add(both(tooth)).subtract(lift(rect(S - 2.7, S - 1.4, -20, 20).add(rect(1.4 - S, 2.7 - S, -20, 20)), d.H - OUT + 1.2, 99));
  const foot = horn.subtract(turn(filled).transform(E)).add(plug);
  const channel = lift(house.offset(gap, 'Miter', 2), 0, plugTop + 0.5).add(both(box(S - 1, S + 6, yf - 2, yf + 6.5 + gap, bump - 1.7 + gap, bump + 2)));

  const step = add2(Array.from({ length: 12 }, (_, i) => circle(i ? 2.3 * k : 3.3 * k).rotate(i * 11 + 4).translate(...at(i * 30, mark)))), pin = circle(0.8), pins = add2(Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5).map(i => pin.rotate(i * 7 + 3).translate(...at(i * 6, mark))));
  const pegs = up(step, -FACE - 0.1, 0.1).add(up(step.offset(-0.4, 'Round', 2, 32), 0.09, 0.5)).add(up(pins, -FACE - 0.1, -0.4));
  const body = turn(full).subtract(turn(room).subtract(box(-S - 3, S + 3, -OUT, -IN + 20, -BACK, FRONT))).subtract(channel.transform(back)).add(pegs);

  // Dial: goes in from the front over the dots and clicks. Rays on its back keep it flat, and their ends hold the movement
  const ray = i => rect(-0.7, 0.7, 20, 61 * k).rotate(-15 * i), rays = add2(Array.from({ length: 24 }, (_, i) => ray(i))), slot = rect(-MOVEMENT.w / 2 - 0.5, MOVEMENT.w / 2 + 0.5, -MOVEMENT.w / 2 - 0.5, MOVEMENT.w / 2 + 0.5);
  const rt = open - 0.3 - gap, hook = open - 0.1, flank = r => TUBE - (r - hook) * (BACK + TUBE) / (rim - open), tongue = poly([[rt - 1.2, -FACE + 0.1], [rt, -FACE + 0.1], [rt, flank(rt)], [open + 0.5, flank(open + 0.5)], [open + 0.5, flank(open + 0.5) - 0.3], [rt - 0.5, TUBE - 3.2], [rt - 1.2, TUBE - 3.2]]);
  const clicks = tongue.revolve(240).intersect(union([45, 135, 225, 315].map(a => box(-5, 5, 40, 90, -40, 10).rotate(0, 0, a))));
  const dial = union([up(circle(IN - gap - 0.1), -FACE, -0.4), up(circle(IN - gap - 0.5), -0.41, 0), up(circle(26), -WALL, -FACE + 0.01), up(rays, -WALL, -FACE + 0.01), up(rays.subtract(slot), -7, -FACE + 0.01), clicks])
    .subtract(union([up(step.offset(gap, 'Round', 2, 32).add(pins.offset(gap + 0.05, 'Round', 2, 16)), -FACE - 1, 1), up(step.offset(gap + 0.15, 'Round', 2, 32), -0.3, 1), collarHole(-WALL - 1, -FACE), shaftHole(-FACE - 1, 1)]));

  // Hands --------------------------------------------------------------------------------------------------------------------------------------
  // The moon lies over the white strip like a lid: its edge reaches as low as the strip, so no white shows from the side, and it stands as near to the sun as it can
  const inEnd = R - moon - 1.6, neck = rect(-4.5, 4.5, disc - 3, R - moon + 2), plateShape = add2([circle(disc), circle(moon).translate(0, R), neck]).subtract(rect(-DASH - p.press, DASH + p.press, 0, inEnd).subtract(add2([-1, 1].flatMap(x => [13, disc - 3].map(y => circle(0.35).translate(x * (DASH + 0.25), y))))));   // four tiny ribs in the slot squeeze the dash
  const end = circle(2.4), arm = poly([[-1, HUB.second], [1, HUB.second], [0.6, dot], [-0.6, dot]]).add(end.translate(0, dot)).subtract(circle(1.25 + p.press).translate(0, dot)), head = circle(2.6), need = firstMoment(arm) * THIN + (head.area() + 1.25 ** 2 * Math.PI * THIN) * dot;
  const r1 = HUB.second, r2 = disc - 0.4, half2 = Math.asin(need / (CW * 2 * (r2 ** 3 - r1 ** 3) / 3)) / DEG, arc = (r, a, b) => Array.from({ length: 25 }, (_, i) => at(a + (b - a) * i / 24, r)), weight = poly([...arc(r2, 180 - half2, 180 + half2), ...arc(r1 - 1, 180 + half2, 180 - half2)]);
  const hands = handSet(p, { wall: WALL, gap: GAP, hour: { shape: circle(sun).translate(0, R), color: 'a', bar: SUN }, minute: { shape: plateShape, color: 'b', hub: 'c', plate: 'moon', bar: PLATE, print: q => q.rotate(180, 0, 0) },
    second: { shape: arm.add(weight), color: 'b', bar: THIN, up: PROUD } });
  const [z1, z2, z3] = hands.low, bevel = poly([[sun - 0.7, SUN + 0.01], [sun + 0.02, SUN + 0.01], [sun + 0.02, SUN - 0.71]]).revolve(128).translate(0, R, z1), leaf = circle(1).scale([4.5, moon - 2.2]).translate(0, R);
  const under = rect(-DASH, DASH, HUB.minute + 0.7, tip).add(rect(-2.5, 2.5, HUB.minute + 0.7, R)).add(rect(-2.5, 2.5, R, 99).intersect(circle(moon - 0.05).translate(0, R))).add(leaf), bars = rect(-DASH, DASH, HUB.minute + 0.7, inEnd - 0.1).add(rect(-DASH, DASH, R + moon + 0.1, tip));
  const edges = circle(moon).subtract(circle(moon - 1.4)).translate(0, R).add(circle(disc).add(neck).subtract(circle(disc - 1.4))).subtract(under.offset(0.3, 'Miter', 2)).add(circle(disc).subtract(circle(11.5)).intersect(rect(-99, 99, -99, 0)));      // rims, neck, and half a disc as counterweight
  const slope = poly([[disc + 0.1, z2 + 0.5], [disc + 0.1, z2 + 1.5], [disc - 0.9, z2 + 1.5]]).revolve(128).subtract(up(neck, z2, z2 + 2));           // the disc gets lower at its edge, so it does not bite into the sun when you look from the side
  for (const q of hands.parts) {
    if (q.id === 'minuteplate') { q.name = 'Moon plate'; q.solid = q.solid.add(up(edges, z2, z2 + 0.61)).subtract(up(under.offset(0.2, 'Miter', 2), z2, z2 + UNDER + 0.05)).subtract(slope); }
    else if (q.id.startsWith('minute')) { q.solid = q.solid.add(up(under, z2, z2 + UNDER)).add(up(bars, z2, z2 + 0.6 + PLATE + PROUD)); q.name = q.name.replace('hub', 'hand'); }
    else if (q.id.startsWith('hour')) q.solid = q.solid.subtract(bevel).add(up(rect(-1.7, 1.7, HUB.hour + 0.7, R - sun + 1), z1, z1 + 1.2)).subtract(union([12, 15].slice(0, +q.id.slice(4)).map(y => cyl(0.5, 0.8).translate(0, y, z1 - 0.01))));          // dots below the spares
    else if (q.id === 'second') q.solid = q.solid.add(up(weight, z3, z3 + CW));
  }
  [14, 14, -14].forEach((a, i) => { const q = hands.parts.find(h => h.id === 'hour' + (i || '')); if (q) q.print = s => s.rotate(0, 0, 90 + a); });              // turned so that the three suns fit into the corners beside the body
  const button = up(head, 0.3, 1).add(up(head.offset(-0.3, 'Round', 2, 32), 0, 0.31)).rotate(180, 0, 0).translate(0, 0, 1).add(cyl(THIN + 0.01, 1.25).translate(0, 0, -THIN));

  const UP = 46, out = n => [E[8] * n, E[9] * n, E[10] * n + UP], still = () => stand.clone(), same = q => q, ride = key => s => turned(stand, s[key]);
  const parts = [
    { id: 'body', name: 'Body', qty: 1, color: 'a', solid: body, print: same, note: 'Prints on its back' },
    { id: 'foot', name: 'Foot', qty: 1, color: 'a', solid: foot, print: same },
    { id: 'dial', name: 'Dial', qty: 1, color: 'b', solid: dial, print: q => q.rotate(180, 0, 0), note: 'Prints on its face' },
    ...hands.parts,
    { id: 'dot', name: 'Second dot', qty: 2, color: 'c', solid: button.translate(0, dot, z3 + THIN), print: q => q.rotate(180, 0, 0), note: 'One is a spare. Use a brim' },
  ];
  const inst = [{ part: 'body', at: still, away: out(0), shell: true }, { part: 'foot', at: () => new Matrix4(), away: [0, 0, 0], shell: true }, { part: 'dial', at: still, away: out(66) },
    { part: 'hour', at: ride('h'), away: out(112) }, { part: 'minute', at: ride('m'), away: out(150) }, { part: 'minuteplate', at: ride('m'), away: out(186) }, { part: 'second', at: ride('s'), away: out(224) }, { part: 'dot', at: ride('s'), away: out(244) }];
  const bought = movementBought(p, WALL, stand, out, -95); bought[1].away = out(86);
  const ends = [body.transform(E).boundingBox(), foot.boundingBox()], size = i => (Math.max(...ends.map(b => b.max[i])) - Math.min(...ends.map(b => b.min[i]))).toFixed(0);
  return { parts, inst, bought, dims: d, motion: clockMotion(10 * 3600 + 8 * 60 + 31), wall: WALL, inside: true, foot: [-43 * k, 43 * k, yf - 43 * k, yf + 43 * k],
    look: { assembled: [0.34, -1.3, 0.26], exploded: [1.35, -0.85, 0.4], inside: [0.9, 1.15, 0.4] },
    shopping: [BUY.movement, BUY.battery, BUY.glue],
    steps: [
      'Lay the body on its back. Put the dial in from the front, with its biggest hole over the biggest dot. Press near the edge, all around, until all 60 dots fill their holes and the dial has clicked four times.',
      `The biggest dot is at the top, at 12. ${HAND_STEPS.movement}`,
      `You do not need the metal hour and minute hands that came with the movement.${p.sizes === 'three' ? ' First find the printed ones that fit: start with the hands without a dot. If one is loose, take the one with one dot below. If it is too tight, take the one with two dots.' : ''}`,
      'Lay your minute hand on the table and press the moon plate onto it from above until it lies flat, with the dash in its slot. If the plate is loose, hold it with a tiny drop of super glue.',
      'Push the hour hand on so that the sun stands at 12, then the minute hand, also at 12. Press straight and gently, and leave a gap as thin as a bank card under each of them.',
      'Now look from right in front: the moon must stand in the middle of the sun, with the same thin ring all around. If not, hold the sun and turn the minute hand a little.',
      `${HAND_STEPS.middle} Press the round dot into the small hole at the other end.`,
      'Push the second hand on, again with a thin gap. Then push the foot into the hole under the body until it clicks. It goes in one way round only. Stand the clock up.',
      'Turn the small wheel on the back of the movement through 12 hours and check that no hand touches another. Then put the battery in and set the time. You reach both from behind, nothing has to come off.',
      'If you ever want to take the dial out, push it from behind with both thumbs.',
    ],
    facts: () => [['Size', `${p.size} × ${size(2)} × ${size(1)} mm`], ['Eclipses', '11 in 12 hours'], ['Full eclipse', `About ${Math.round(2 * (sun - moon) / (R * 5.5 * DEG) * 60 / 5) * 5} seconds`], ['Pieces', `8${p.sizes === 'three' ? ', 4 spare hands' : ''} and a spare dot`], ['Movement', 'Silent, 56 × 56 mm, one AA battery']] };
}
export default { ...uzay, build: buildUzay };
