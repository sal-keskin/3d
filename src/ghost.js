// Op-art clock with a second hand that does not exist. The dial has 59 colored lines, the ring on the minute shaft has 60 slats.
// Where slats and lines take turns the ring glows, on the other side it is dull. When the ring moves by one slat (6 degrees, one minute) the glow
// has gone all the way round: it always stands exactly where a second hand would, and it needs no force at all.
import { Matrix4 } from 'three';
import { cyl, poly, circle, union } from './kit.js';
import { rect, add2 } from './shapes.js';
import { HUB, FIT, PRESS, SLIDE, BUY, HAND_STEPS, HUB_WORDS, HAND_WORDS, HAND_CHECK, MOVEMENT, handSet, handInst, movementBought, shaftHole, collarHole, clockMotion } from './hands.js';
import { SHOP, screwBought, SCREW } from './extras.js';
import { footFor } from './cases.js';

export const ghost = {
  id: 'ghost', family: 'clock',
  title: 'Ghost clock', tab: 'Ghost',
  tagline: 'A glow runs around the dial once a minute and shows the seconds. No part does that: 60 slats glide over 59 lines.',
  colors: [['Case and dial', '#f1ede2'], ['Slats and foot', '#1b1c20'], ['Glow and hour hand', '#f2561d']],
  palettes: [['Paper', ['#f1ede2', '#1b1c20', '#f2561d']], ['Blue glow', ['#eef0ea', '#14263f', '#1f86d6']], ['Night', ['#1b1c20', '#8c9196', '#f2b91d']]],
  params: [
    { key: 'mount', label: 'Where it goes', options: [['wall', 'Wall'], ['desk', 'Desk']], value: 'wall', group: 'Shape' },
    ...FIT, PRESS, SLIDE,
  ],
  words: {
    title: 'Hayalet saat',
    parts: { ...HAND_WORDS, minute: HUB_WORDS.minute, minute1: HUB_WORDS.minute1, minute2: HUB_WORDS.minute2, body: 'Kasa', glow: 'Çizgili renk plakası', minuteplate: ['60 çıtalı yelkovan halkası', { layer: 0.12 }], foot: 'Ayak' },
    notes: ['Kasa, kadran yüzü tablaya bakacak şekilde basılıyor. En çok o yüz görünecek, temiz ve pürüzlü (textured) PEI tabla kullanın.', 'Stokta varsa mat PLA kullanın. İpek ve parlak filament istemiyorum.', '60 çıtalı halka ince. Tabladan soğuyunca, bükmeden alın.'],
    checks: () => ['Çizgili renk plakası, elle bastırınca kasanın yarıklarına oturmalı.', '60 çıtalı halka düz olmalı, masaya koyunca hiçbir yeri kalkmamalı.', 'Çıtaların arasında iplik veya çapak kalmasın.', HAND_CHECK],
  },
};
const R = 78, FACE = 2, DISC = 1.2, SIDE = 2, WALL = FACE + DISC, DEEP = WALL + MOVEMENT.d + 2.4, IN = 43, OUT = 64, LINES = 59, SLATS = 60, BEAD = 3, PROUD = 1.8;   // bead that holds the case on its screw; the lines stand out of the dial, close under the slats, so the glow stays true when it is seen from the side

export function buildGhost(p) {
  const desk = p.mount === 'desk', fan = (n, share, r0, r1, turn = 0) => add2(Array.from({ length: n }, (_, i) => { const a = share * Math.PI / n; return poly([[-r0 * Math.sin(a), r0 * Math.cos(a)], [r0 * Math.sin(a), r0 * Math.cos(a)], [r1 * Math.sin(a), r1 * Math.cos(a)], [-r1 * Math.sin(a), r1 * Math.cos(a)]]).rotate(-360 / n * (i + turn)); }));
  // Dial: 59 lines and 12 marks come up through slots, flush with the front
  const lines = fan(LINES, 0.5, IN + 0.8, OUT - 0.8), ticks = add2(Array.from({ length: 12 }, (_, i) => rect(i % 3 ? -0.9 : -1.6, i % 3 ? 0.9 : 1.6, 67, 71.6).rotate(-30 * i))), color = lines.add(ticks);
  const shell = union([circle(R).extrude(DEEP - 0.8).translate(0, 0, -DEEP), cyl(0.8, R, R - 0.8).translate(0, 0, -0.8)]);
  // The rim hangs on the head of a screw: a low bead on the back edge keeps it there, and a dent finds 12 o'clock
  const inside = poly([[0, -FACE], [R - SIDE, -FACE], [R - SIDE, -DEEP + BEAD + 1.2], [R - SIDE - BEAD, -DEEP + 1.2], [R - SIDE - BEAD, -DEEP - 1], [0, -DEEP - 1]]).revolve(160);
  const hook = R - SIDE - BEAD + 0.6 - SCREW.r - 0.2, dent = circle(SCREW.r + 0.4).extrude(12).translate(0, hook, -DEEP - 1).add(cyl(8, SCREW.head + 0.4).translate(0, hook, -DEEP + SCREW.out - 0.4));
  const body = shell.subtract(union([inside, dent, shaftHole(-FACE - 1, 1), color.offset(p.slide, 'Miter', 2).extrude(FACE + 1).translate(0, 0, -FACE - 0.5)]));
  const glow = circle(R - SIDE - BEAD - 0.4).extrude(DISC).add(ticks.extrude(FACE + DISC - 0.15)).add(lines.extrude(FACE + DISC + PROUD)).translate(0, 0, -WALL).subtract(collarHole(-WALL - 1, -FACE));

  // The ring of the minute hand: 60 slats, one strong arm that goes on as the pointer, two thin ones
  const rim = (r, w) => circle(r).subtract(circle(r - w)), arm = (w, r0, r1) => rect(-w / 2, w / 2, r0, r1);
  const ring = add2([rim(IN + 1.2, 1.2), rim(OUT, 1.2), fan(SLATS, 0.52, IN + 0.6, OUT - 0.6, 0.5), arm(4, 0, IN + 1).add(arm(4, OUT - 1, 72.5)), arm(1.6, 0, IN + 1).rotate(120), arm(1.6, 0, IN + 1).rotate(240), circle(HUB.minute + 3.4)]);
  const hands = handSet(p, { wall: WALL, gap: 0.7, hour: { shape: rect(-3, 3, HUB.hour, 36), color: 'c', bar: 0.8 }, minute: { shape: ring, color: 'b', hub: 'b', plate: 'ring with 60 slats', bar: 0.8, closed: true }, second: null });

  const foot = footFor({ R, deep: DEEP, lean: 10, tail: 26, width: 84 });
  const stand = desk ? new Matrix4().makeTranslation(0, -foot.long / 2, 1.2).multiply(foot.stand) : new Matrix4().makeRotationX(Math.PI / 2).setPosition(0, 0, R + 20);
  const e = stand.elements, out = k => [e[8] * k, e[9] * k, e[10] * k], still = () => stand.clone(), same = q => q, down = [0, 0, -40];
  const parts = [
    { id: 'body', name: 'Case with dial', qty: 1, color: 'a', solid: body, print: q => q.rotate(180, 0, 0), note: 'Prints on its face' },
    { id: 'glow', name: 'Plate with 59 lines', qty: 1, color: 'c', solid: glow, print: same },
    ...(desk ? [{ id: 'foot', name: 'Foot', qty: 1, color: 'b', solid: foot.solid, print: same }] : []),
    ...hands.parts,
  ];
  const inst = [{ part: 'body', at: still, away: [0, 0, 0] }, { part: 'glow', at: still, away: out(-60) }, ...(desk ? [{ part: 'foot', at: () => new Matrix4().makeTranslation(0, -foot.long / 2, 1.2), away: down }] : []), ...handInst(hands, stand, out)];
  const bought = [...movementBought(p, WALL, stand, out, -100),
    ...(desk ? foot.feet.map(([x, y]) => ({ kind: 'foot', r: 4, len: 1.2, at: () => new Matrix4().makeTranslation(x, y - foot.long / 2, 0), away: down })) : [screwBought(() => stand.clone().multiply(new Matrix4().makeTranslation(0, hook, -DEEP + SCREW.out)), [0, 0, 0])])];
  return { parts, inst, bought, motion: clockMotion(), wall: WALL, foot: desk ? [-foot.width / 2 + 4, foot.width / 2 - 4, -foot.long / 2 + 4, foot.long / 2 - 4] : null,
    look: { assembled: [0.3, -1.3, 0.2], exploded: [1.25, -0.85, 0.45], ...(desk ? {} : { wall: DEEP }) },
    shopping: [BUY.movement, BUY.battery, desk ? { name: '4 clear rubber feet, 8 mm wide', detail: 'About 2 mm thick, self-adhesive', tr: '8 mm yapışkanlı silikon tampon', grams: 0.4 } : SHOP.screw, BUY.glue],
    steps: [
      'Lay the case on its face on a soft cloth. Press the colored plate in from behind until its 59 lines come out of the dial.',
      HAND_STEPS.movement,
      'Push the ring with the slats over the minute hub, but do not glue it yet.',
      HAND_STEPS.hands,
      'Set a full minute: the pointer stands exactly on a mark. Turn only the ring by a hair until the glow is at 12, then fix it to its hub with one drop of glue.',
      HAND_STEPS.closed,
      desk ? 'Stick the four rubber feet under the foot and set the clock into it.' : 'Put the screw into the wall and leave its head 3 mm out. Hang the rim of the case over the head: it drops into a small dent at 12 o\'clock.',
    ],
    facts: () => [['Size', `${2 * R} mm across, ${(DEEP + hands.top).toFixed(0)} mm deep with the hands`], ['Seconds', 'The glow, once round a minute'], ['Trick', `${SLATS} slats over ${LINES} lines`], ['Movement', 'Silent, 56 × 56 mm, one AA battery'], ['Good to know', 'From the side the glow shifts a little']] };
}
export default { ...ghost, build: buildGhost };
