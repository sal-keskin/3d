// Russian avant-garde wall clock from flat shapes: a tilted dark square in front of a white sheet and white bars, and a long bar across its corner.
// The hour hand is a white disc with a wedge cut out of it. The minute hand is a wedge of the same shape: every 65 minutes it lands in the cut.
// All white behind the square is one piece. A tall ring on it carries the 60 marks up into slots of the square, and four tongues of the square hold it.
import { Matrix4 } from 'three';
import { Manifold, cyl, poly, circle, union, box } from './kit.js';
import { rect, add2 } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HUB_WORDS, HAND_CHECK, MOVEMENT, handSet, turned, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { SHOP, SCREW, screwBought } from './extras.js';
import { hook, seat, middle } from './hang.js';

const FINE = { layer: 0.12 };
export const konstruktivizm = {
  id: 'konstruktivizm', family: 'school', school: 'Russian avant-garde, around 1920',
  title: 'Wedge', tab: 'Wedge',
  tagline: 'The disc shows the hour, the wedge shows the minute. The disc has a cut of the same shape, and 11 times in 12 hours the wedge fits into it.',
  moment: { label: 'Fit the wedge', at: 27490.9, from: 7 * 3600 + 600 },
  colors: [['Square and second hand', '#1a1718'], ['Sheet, thin bars and disc', '#f4f0e7'], ['Wedge, long bar and dot', '#d5261a']],
  palettes: [['Ink and red', ['#1a1718', '#f4f0e7', '#d5261a']], ['Navy and orange', ['#1c2c47', '#efe7d6', '#ee6a24']], ['Green and yellow', ['#1b4030', '#f1ead8', '#eeb01f']]],
  params: [
    { key: 'size', label: 'Side of the square', unit: 'mm', min: 150, max: 166, step: 4, value: 166, group: 'Shape' },
    { key: 'sheet', label: 'Sheet behind it', options: [['lines', 'With lines'], ['plain', 'Plain']], value: 'lines', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Kamalı duvar saati',
    parts: { ...HUB_WORDS, body: 'Eğik kare (saat kasası)', sheet: 'Arka parça (60 işaretli)', bar: 'Uzun çubuk', hourplate: ['Kesikli disk (akrep)', FINE], minute: ['Kama (yelkovan)', FINE], minute1: ['Yedek kama, dar delikli', FINE], minute2: ['Yedek kama, geniş delikli', FINE], second: ['Saniye ibresi', FINE], dot: ['Saniye noktası', FINE] },
    notes: [
      'Arka parça neredeyse bütün tablayı kaplıyor. Taşmasın diye dosyada çapraz duruyor, yönünü değiştirmeyin.',
      'Üç tabla yetiyor. Hazır tabla dosyasında kesikli disk, arka parçanın ortasındaki boşlukta duruyor.',
      'Eğik kare ve uzun çubuk yüzüstü basılıyor, görünen yüzleri tablaya bakıyor. Temiz ve dokulu (textured) PEI tabla kullanın.',
      'Arka parçanın, kesikli diskin ve kamaların görünen yüzü üstte kalıyor. Üst katmanları yavaş basın, ütüleme (ironing) yapmayın.',
      'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.',
      'Eğik karenin içinde dört geniş ve iki küçük tırnak var, onları kırmayın. Parçayı tabladan alırken tırnaklardan tutmayın.',
      'Kesikli disk, akrep göbekleri ve saniye ibresi ince. Tabla soğuyunca bükmeden alın, balonlu naylona sarıp düz paketleyin.',
      'Arka parçanın kenarından üç ince çubuk çıkıyor. Paketlerken kırılmamalarına dikkat edin.',
    ],
    checks: () => ['Arka parçadaki 60 işaret, eğik karenin yarıklarına arkadan girmeli. Tık sesine kadar itmenize gerek yok.', 'Yarıkların içinde iplik veya çapak kalmasın.', 'Kesikli disk düz olmalı, masaya koyunca hiçbir yeri havada kalmamalı.', 'Akrep göbekleri, diskteki kesiğin içine zorlamadan oturmalı.', HAND_CHECK.replace('Akrep ve yelkovanların', 'Akrep göbeklerinin ve kamaların')],
  },
};

// z is counted from the face of the square, as in hands.js
const TILT = 14, FACE = 2, WALL = 3.2, SKIN = 1.5, DEEP = WALL + MOVEMENT.d + 1.6, REAR = DEEP - 3, LOW = REAR - 2, HIGH = REAR - 5;       // plate, all plastic under the nut, side walls, depth down to the wall, back of sheet and side walls, front of the sheet, front of the thin bars
const GAP = 0.8, DISC = 0.8, UNDER = 0.6, TOP = 1.2, LINE = 0.6, EDGE = 0.8, FOLD = 3.4, THIN = 0.8, FLOAT = 3, CAM = 13.2, CAMT = 2.6;                          // air between hands; hour hand: disc, strips in the cut, rim; air around the wedge in its cut; wedge: edges, height of the fold above them; arm of the second hand; air behind the long bar; round plate under the cap: radius, thickness
const LINES = [[87.5, 2.6], [80, 2.3], [73.2, 2], [67.2, 1.8], [61.8, 1.6], [57, 1.4], [52.8, 1.2], [49, 1.2]];                          // engraved lines on the sheet: distance from its middle, width

const up = (cs, z0, z1) => cs.extrude(z1 - z0).translate(0, 0, z0), turn = (cs, a) => cs.rotate(-a), flip = q => q.rotate(180, 0, 0);      // turn: clockwise like a clock
const bevel = (cs, z0, z1, c) => up(cs, z0, z1 - c).add(Manifold.hull([up(cs, z1 - c - 0.01, z1 - c), up(cs.offset(-c, 'Miter', 4), z1 - 0.01, z1)]));      // a convex plate with 45 degree edges in front

export function konstruktivizmDims(p) {
  const k = p.size / 166, at = n => n * k;
  return { k, S: p.size / 2, R: at(45), base: at(-24), half: at(17), tip: at(78), hole: at(60), mark: at(80), dot: at(63), far: at(94) };                // disc; wedge; opening in the sheet; outer end of the marks; second dot; distance of the long bar
}

export function buildKonstruktivizm(p) {
  const d = konstruktivizmDims(p), { k, S, R, base, half, tip, hole, mark, far } = d, gap = p.slide, sq = h => turn(rect(-h, h, -h, h), TILT);
  const bar = (a, r, len, w, slip) => turn(rect((slip - len / 2) * k, (slip + len / 2) * k, r * k - w / 2, r * k + w / 2), a);                    // passes the middle at the distance r; a: clock angle of its nearest point

  // The white part prints on its back: sheet, three thin bars, and the ring that lifts the marks. The ring is hollow, with a pointed roof
  const lay = [-27, 4 * k, 7 * k], paper = turn(rect(-50 * k, 50 * k, -95 * k, 95 * k), lay[0]).translate(lay[1], lay[2]), bars = add2([bar(207, 91, 97, 5, -14.5), bar(46, 91, 76, 5, -21), bar(46, 101, 68, 2.5, -9)]), inner = S - SKIN - 0.3;
  const marks = Array.from({ length: 60 }, (_, i) => turn(i % 15 ? i % 5 ? rect(-0.6, 0.6, mark - 3.5, mark) : rect(-1.5, 1.5, mark - 8, mark) : rect(-3.5, 3.5, mark - 10, mark), i * 6)), slots = add2(marks);
  const r0 = mark - 10.6, r1 = Math.min(mark + 1, inner), a0 = r0 + 1.3, a1 = r1 - 1.3, arch = [[a1, -REAR], [a1, -FACE - 1.2 - (a1 - a0) / 2], [(a0 + a1) / 2, -FACE - 1.2], [a0, -FACE - 1.2 - (a1 - a0) / 2], [a0, -REAR]];
  const ring = poly([[r0, -REAR], [r0, -FACE - 0.05], [r1, -FACE - 0.05], [r1, -REAR], ...arch]).revolve(200);
  const groove = (y, w) => Manifold.hull([up(rect(-46 * k, 46 * k, y - w / 2 - 0.1, y + w / 2 + 0.1), -LOW, 0.1 - LOW), up(rect(w / 2 - 0.2 - 46 * k, 46 * k - w / 2 + 0.2, y - 0.2, y + 0.2), 0.2 - LOW - w / 2, -LOW)]).rotate(0, 0, -lay[0]).translate(lay[1], lay[2], 0);
  const plain = union([up(sq(inner).add(paper).subtract(circle(hole)).subtract(circle(a1).subtract(circle(a0))), -REAR, -LOW), up(bars, -REAR, -HIGH), ring, ...marks.map((m, i) => bevel(m, -FACE - 0.1, i % 5 ? 0.3 : 0.6, i % 5 ? 0.2 : 0.5))]);
  const sheet = p.sheet === 'lines' ? plain.subtract(union(LINES.flatMap(([y, w]) => [groove(y * k, w), groove(-y * k, w)])).subtract(up(sq(S - 1), -REAR, 1))) : plain;

  // The long bar stands in front of the square. Its two posts reach through the plate. Each has a notch on both sides, so the bar fits from both ends
  const posts = [-9 * k, 9 * k], side = (pts, w) => poly(pts).extrude(w).rotate(90, 0, 90), tooth = -13.4, dent = (y, s) => side([[y, tooth + 0.75], [y - s * 0.75, tooth], [y, tooth - 0.75], [y + s, tooth - 0.75], [y + s, tooth + 0.75]], 12);
  const post = Manifold.hull([up(rect(-4.5, 4.5, far - 3, far + 3), -14, 1), up(rect(-3.5, 3.5, far - 2, far + 2), -15.2, 0)]).subtract(dent(far - 3, -1).translate(-6, 0, 0)).subtract(dent(far + 3, 1).translate(-6, 0, 0));
  const long = union([bevel(rect(-69 * k, 69 * k, far - 4.5, far + 4.5), FLOAT, FLOAT + 4, 1.2), up(rect(posts[0] - 6, posts[1] + 6, far - 3.5, far + 3.5), 0, FLOAT + 0.1), ...posts.map(x => post.translate(x, 0, 0))]).rotate(0, 0, -238);
  const eyes = turn(add2(posts.map(x => rect(x - 4.5 - gap, x + 4.5 + gap, far - 3 - gap, far + 3 + gap))), 238);
  const clipAt = far - 3 - gap, bite = 0.4 + gap, clip = side([[clipAt - 2.6, 0.1 - FACE], [clipAt, 0.1 - FACE], [clipAt, tooth + bite], [clipAt + bite, tooth + 0.1], [clipAt + bite, tooth - 0.1], [clipAt, tooth - bite], [clipAt - 0.4, -15.2], [clipAt - 1.2, -15.2], [clipAt - 1.2, -FACE - 1.4]], 8), clips = union(posts.map(x => clip.translate(x - 4, 0, 0))).rotate(0, 0, -238);

  // The square: an open box, printed on its face. Its side walls stand on the sheet and go around the thin bars
  const pass = up(paper.offset(gap + 0.1, 'Miter', 3), -REAR - 1, 0.2 - LOW).add(up(bars.offset(gap + 0.1, 'Miter', 3), -REAR - 1, 0.2 - HIGH)), edge = sq(S).subtract(sq(S - SKIN));
  const shell = bevel(sq(S), -REAR, 0, 1).subtract(up(sq(S - SKIN), -REAR - 1, -FACE)).subtract(pass);
  const feet = up(edge, -DEEP, 1 - REAR).intersect(union([135, 225].map(a => up(turn(rect(-8, 8, S, S * 1.5), a + TILT), -DEEP, 0))));                // two corners below reach the wall, so the clock cannot rock
  const rt = hole - gap - 0.1, grip = rt + 0.6 + gap, tongues = poly([[rt - 3, 0.1 - FACE], [rt, 0.1 - FACE], [rt, gap + 0.05 - REAR], [grip, -REAR - 0.55], [grip, -REAR - 1], [rt - 0.4, -REAR - 2.2], [rt - 1.4, -REAR - 2.2], [rt - 1.4, -FACE - 1.6]])
    .revolve(200).intersect(union([45, 135, 225, 315].map(a => box(-6, 6, 30, 90, -40, 10).rotate(0, 0, a))));
  const fixed = middle([shell, sheet, long]), x = fixed.x * fixed.grams * 0.75 / (fixed.grams * 0.75 + 61), hang = hook({ deep: DEEP, x, enter: 35, print: 'down', wall: 50.5 });      // the hook sits above the center of mass of everything that does not turn
  const body = union([shell, feet, tongues, clips, up(circle(26), -WALL, 0.01 - FACE), seat(FACE, WALL - FACE + 3), hang.plate, box(x - 10, x + 10, 50.5, 52.9, -DEEP, 0.01 - FACE)])
    .subtract(union([up(slots.offset(gap, 'Miter', 2), -FACE - 1, 1), up(slots.offset(gap + 0.2, 'Miter', 2), -0.4, 1), up(eyes, -FACE - 1, 1), up(eyes.offset(0.2, 'Miter', 2), -0.4, 1), hang.cut, shaftHole(-WALL - 1, 1), collarHole(-WALL - 1, 1.2 - WALL)]));

  // Hour hand: thin strips cross the cut of the disc and carry the pointer. The dark hub lies on them like a lid, so the cut looks empty
  const blade = poly([[-half, base], [half, base], [0.45, tip], [-0.45, tip]]), cut = blade.offset(LINE, 'Miter', 4), disc = circle(R).subtract(cut), tail = R + 3.5 * k, point = poly([[-3 * k, tail], [3 * k, tail], [0.45, R + 15 * k], [-0.45, R + 15 * k]]);
  const neck = (low, w, end) => poly([[-3, low - 8], [3, low - 8], [half, low + 2], [half, R - 4], [w, R], [end, tail + 0.5], [-end, tail + 0.5], [-w, R], [-half, R - 4], [-half, low + 2]]);
  const web = (r, h, low, w, end) => add2([circle(r), rect(-30, 30, -h, h), rect(-h, h, base - 5, R - 5)]).intersect(circle(R - 2)).add(neck(low, w, end)), z1 = GAP;
  const plate = union([up(disc, z1, z1 + DISC), up(disc.subtract(disc.offset(-1.2, 'Miter', 3)), z1, z1 + TOP), up(web(10.4, 2, R - 7, 3.6 * k, 2.6 * k).subtract(circle(HUB.hour + 0.3)), z1, z1 + UNDER), up(point, z1, z1 + TOP)]);
  const lid = web(11.6, 2.9, R - 8, 4.4 * k, 3.5 * k).intersect(cut.offset(-gap, 'Miter', 3)).subtract(rect(-9, 9, tail - gap, 99));

  // Minute hand: a wedge with a fold. Second hand: a thin arm with a dot, and a cap with a round plate off the middle as its counterweight
  const arm = rect(-0.55, 0.55, HUB.second, d.dot).add(circle(2.2).translate(0, d.dot)).subtract(circle(1.25 + p.press).translate(0, d.dot));
  const hands = handSet(p, { wall: WALL, gap: GAP + UNDER, hour: { shape: lid, color: 'a', bar: TOP - UNDER, dotAt: 3.2 }, minute: { shape: circle(HUB.minute + 1.1), color: 'c', bar: EDGE + FOLD, up: -UNDER }, second: { shape: arm, color: 'a', bar: THIN, up: -UNDER } });
  const [, z2, z3] = hands.low, roof = Manifold.hull([up(blade, z2, z2 + EDGE), box(-0.3, 0.3, base, base + 0.01, z2, z2 + EDGE + FOLD)]).subtract(cyl(20, HUB.minute + 0.6).translate(0, 0, z2 - 1));
  const button = up(circle(3.8), 0, 0.4).add(up(circle(3.5), 0.39, 0.7)).add(up(circle(1.25), -THIN, 0.01)).translate(0, d.dot, z3 + THIN);
  for (const q of hands.parts) {
    if (q.id !== 'second') q.note = { 1: 'One dot below', 2: 'Two dots below' }[q.id.slice(-1)];                                              // hub and wedge lie flat on the bed and hold without a brim
    if (q.id.startsWith('hour')) q.name = q.name.replace('hand', 'cone');
    else if (q.id.startsWith('minute')) { q.solid = q.solid.add(roof).subtract(union([13.5, 16.5].slice(0, +q.id.slice(6)).map(y => cyl(0.5, 0.8).translate(0, y, z2 - 0.01)))); q.name = q.id === 'minute' ? 'Wedge' : `Spare wedge, ${q.id === 'minute1' ? 'narrow' : 'wide'} hole`; }
    else {
      // The cap is an upright cone on a round plate that sits off the middle, just as far as the arm needs for its balance
      const cone = q.solid, hole = cone.intersect(cyl(40, HUB.rim + 0.01)).hull().subtract(cone), base = s => bevel(circle(CAM).translate(0, -s), z3, z3 + CAMT, 0.5), pull = list => { const g = middle(list); return g.y * g.grams; }, need = pull([cone, button]), full = s => base(s).subtract(cone).subtract(hole);
      let lo = 0, hi = 8; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; pull([full(m)]) + need > 0 ? lo = m : hi = m; }
      q.solid = cone.add(full(lo)); d.lean = lo;
    }
  }

  const stand = new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, 130), e = stand.elements, out = n => [e[8] * n, e[9] * n, e[10] * n], still = () => stand.clone(), ride = key => s => turned(stand, s[key]);
  const parts = [
    { id: 'body', name: 'Tilted square', qty: 1, color: 'a', solid: body, print: q => flip(q).rotate(0, 0, -TILT), note: 'Prints on its face' },
    { id: 'sheet', name: 'Sheet with the marks', qty: 1, color: 'b', solid: sheet, print: q => q.rotate(0, 0, 22.5), note: 'Prints on its back' },
    { id: 'bar', name: 'Long bar', qty: 1, color: 'c', solid: long, print: q => flip(q.rotate(0, 0, 238)), note: 'Prints on its face' },
    { id: 'hourplate', name: 'Disc with the cut', qty: 1, color: 'b', solid: plate, print: q => q },
    ...hands.parts,
    { id: 'dot', name: 'Dot of the second hand', qty: 2, color: 'c', solid: button, print: flip, note: 'One is a spare. Use a brim' },
  ];
  const inst = [{ part: 'body', at: still, away: [0, 0, 0] }, { part: 'sheet', at: still, away: out(-75) }, { part: 'bar', at: still, away: out(28) },
    { part: 'hourplate', at: ride('h'), away: out(55) }, { part: 'hour', at: ride('h'), away: out(85) }, { part: 'minute', at: ride('m'), away: out(120) }, { part: 'second', at: ride('s'), away: out(155) }, { part: 'dot', at: ride('s'), away: out(172) }];
  const bought = [...movementBought(p, WALL, stand, out, -135), screwBought(() => stand.clone().multiply(new Matrix4().makeTranslation(hang.x, hang.rest, -DEEP + SCREW.out)), out(-175))];
  const whole = add2([sq(S), paper, bars, long.project()]).bounds(), span = i => (whole.max[i] - whole.min[i]).toFixed(0);
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, dims: { ...d, DEEP, REAR, LOW, hang, grip, bite, low: hands.low }, look: { assembled: [0.3, -1.3, 0.16], exploded: [1.25, -0.95, 0.4], wall: DEEP },
    shopping: [BUY.movement, BUY.battery, SHOP.screw, { ...BUY.glue, detail: 'Three small drops for the hour hand and two for the second hand' }],
    steps: [
      'Lay the square on its face on a soft cloth. Put the sheet on it from above, with the 60 marks facing down. It fits in one way only: the sheet lies in the gaps of the side walls. Press near the four tongues until each one clicks.',
      'Turn the square over. Push the long bar into the two holes in its corner until it clicks. It does not matter which end is up.',
      `Hold the clock so that the long bar is at the bottom left. Now the top is up, and the plate with the wide hole for the screw is above the middle. ${HAND_STEPS.movement}`,
      p.sizes === 'three' ? `The cones with flat arms are the hour cones, they go on the thick shaft. ${HAND_STEPS.hubs} Find the right wedge for the thin shaft in the same way, then take both off again.` : 'You do not need the metal hour and minute hands that came with the movement. The cone with flat arms is the hour cone.',
      'Lay the disc on the table with its raised rim up. Put three very small drops of glue on the thin strips in the cut, away from the hole in the middle. Lay the hour cone on the strips, so that its flat arms lie in the cut, press it down and let it dry.',
      'Lay the clock on its back. Push the disc on so that its pointer shows 12, then the wedge, also at 12. Press straight and gently in the middle, and leave a gap as thin as a bank card under each of them.',
      'Now look from right in front: the wedge must lie in the cut, with the same thin dark line on both sides. If not, hold the disc and turn the wedge a little.',
      `${HAND_STEPS.middle} Put a tiny drop of glue into the small hole at the other end and press the round dot on.`,
      HAND_STEPS.set,
      `Put the screw into the wall, ${hang.rest.toFixed(0)} mm above the place for the middle of the clock, and leave its head 3 mm out. Hold the clock flat on the wall so that the head goes into the wide hole above the movement, and let the clock slide down 6 mm.`,
      'For a new battery, or to set the time, lift the clock off the screw. The back is open in the middle.',
    ],
    facts: () => [['Size', `${span(0)} × ${span(1)} mm, ${(DEEP + hands.top).toFixed(0)} mm deep`], ['The wedge fits', '11 times in 12 hours'], ['Pieces', p.sizes === 'three' ? '8 printed, 4 spare hands and 1 spare dot' : '8 printed and 1 spare dot'], ['Movement', 'Silent, 56 × 56 mm, one AA battery'], ['Hangs on', 'One screw']] };
}
export default { ...konstruktivizm, build: buildKonstruktivizm };
