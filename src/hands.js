// What every clock in the family shares: one bought silent movement, hands that fit it, real time, and the texts that go with them.
// Drawn lying on its back: x to the right, y up the dial, z out of the dial, dial surface at z = 0.
import { Matrix4 } from 'three';
import { cyl, poly, union, circle } from './kit.js';
import { rect } from './shapes.js';

const DEG = Math.PI / 180;

// Silent sweep movement with a 16 mm shaft (EXİZ, "askısız 16 mm akar sessiz"). Case, thread and tip are from the seller's pictures, the steps
// of the tip measured in them; nut and wheel are from the drawing of the TruMotion DM-2016. The shafts are counted from the end of the thread
export const MOVEMENT = { w: 56, d: 16, thread: 4, collar: [7.5, 1], nut: 2.5, washer: 0.5, nutR: 6.6, hour: [0.4, 3.5], minute: [3.9, 7], wheel: [19.9, 3.4] };
// Every hand is printed for the shaft itself, for a thinner one (one dot below) and for a thicker one (two dots)
export const HANDS = { hour: [0, -0.4, 0.4], minute: [0, -0.3, 0.3] };
const WALL = 0.95, AIR = 0.55, CAP = 4.4, FLANGE = 0.6;                                                           // cone wall, air between two cones, tip of the closed cone, rim that carries a separate disc
// A hand may begin at these distances from the centre: below them is the cone. `rim` is the outer edge of the second hand's cone
export const HUB = { hour: MOVEMENT.nutR + 0.4, minute: MOVEMENT.nutR + 0.4 + WALL + AIR, second: MOVEMENT.nutR + 0.4 + 2 * (WALL + AIR), rim: MOVEMENT.nutR + 0.4 + 3 * WALL + 2 * AIR };

export const FIT = [
  { key: 'screw', label: 'Thread length', unit: 'mm', min: 7, max: 12, step: 0.5, value: 9, group: 'Your movement' },
  { key: 'hourShaft', label: 'Hour shaft', unit: 'mm', min: 4.8, max: 6.2, step: 0.1, value: 5.5, group: 'Your movement' },
  { key: 'minuteShaft', label: 'Minute shaft', unit: 'mm', min: 2.8, max: 4.2, step: 0.1, value: 3.5, group: 'Your movement' },
  { key: 'sizes', label: 'Hands', options: [['three', 'Three sizes'], ['one', 'One size']], value: 'three', group: 'Your movement' },
];
export const PRESS = { key: 'press', label: 'Gap for tight parts', unit: 'mm', min: 0, max: 0.2, step: 0.05, value: 0.05, group: 'Printer fit' };
export const SLIDE = { key: 'slide', label: 'Gap for loose parts', unit: 'mm', min: 0.1, max: 0.3, step: 0.05, value: 0.15, group: 'Printer fit' };

// Three hollow cones, one inside the other. They hide the nut and bring the hands close to the dial, and they print without supports.
// They are drawn for the given thread. On a longer one they just sit a little higher.
//   wall    plastic between the movement and the nut (mm)
//   gap     air between dial, hour, minute and second hand;  bar: thickness of the flat hands
//   hour, minute, second = { shape, color, dotAt, hub }   shape: a CrossSection seen from the front at 12 o'clock. It may cover the centre (a disc) or start at HUB.hour / HUB.minute / HUB.second
//     hub: 'b'  prints the cone as its own part in that color and the shape as a flat plate that is pressed over it from the front. Only the cones then need spare sizes
//   minute.up, second.up: more air under that hand (mm), for a fixed plate that stands between two hands. The hole in such a plate needs 0.6 mm more than the cone it goes around
//   minute.closed: the minute hand gets a roof and there is no second hand on top of it
//   second.cap: 'cone' (default), 'drum' (straight sides, flat top) or 'dome'. second: null leaves it out, for clocks without a second hand
export function handSet(p, { wall, gap = 0.8, bar: BAR = 1.2, hour: H, minute: M, second: Q }) {
  const T = p.screw - wall, bore = (s, extra) => (s + extra) / 2 + p.press, layer = (z0, z1) => rect(0, 60, z0, z1), grow = (cs, g) => cs.offset(g, 'Miter', 3);
  const funnel = (r0, z0, r1, z1) => poly([[0, z0 - 30], [r0, z0 - 30], [r0, z0], [r1, z1], [r1, z1 + 60], [0, z1 + 60]]);                  // a cylinder that narrows to a bore
  const flat = h => h?.bar ?? BAR, tall = h => flat(h) + (h?.hub ? FLANGE : 0);                                                      // a separate plate sits on a rim, so it needs a little more height
  const cone = (r0, z0, r1, z1) => poly([[0, z0], [r0, z0], [r0, z0 + BAR], [r1, z1], [0, z1]]);
  const steep = (r0, z0, r1, top, flattest = 0.58) => z0 + (r0 - r1) * Math.min(0.95, Math.max(flattest, (top - 1.2 - z0) / (r0 - r1)));  // where the bore starts: at least 1.2 mm of grip, never flatter than 30 degrees, in the minute hand 29. Short threads and thin shafts need it that flat
  const hourTop = T + MOVEMENT.hour[1] - 0.2, minuteTop = T + MOVEMENT.minute[1], hours = p.sizes === 'three' ? HANDS.hour : [0], minutes = p.sizes === 'three' ? HANDS.minute : [0], thick = Math.max(...hours), thickM = Math.max(...minutes);
  const tight = hourTop - 1.2 - 0.58 * (HUB.hour - bore(p.hourShaft, Math.min(...hours))), up = Math.min(MOVEMENT.nut + MOVEMENT.washer + 0.2, Math.max(MOVEMENT.nut + 0.3, tight));       // the cone begins 0.2 mm above nut and washer. Only a thread of 7 mm behind a thick dial leaves a little less room
  const low1 = gap, low2 = low1 + tall(H) + gap + (M.up || 0), low3 = low2 + tall(M) + gap + (Q?.up || 0), top3 = Math.max(minuteTop + 3, low3 + BAR + 4), wide = HUB.hour, r2 = HUB.minute, r3 = HUB.second, rim = HUB.rim;
  const hourIn = extra => { const b = bore(p.hourShaft, extra); return funnel(wide, up, b, steep(wide, up, b, hourTop)).add(funnel(MOVEMENT.thread + 0.5, T + 0.2, b, T + 0.2 + Math.min(2.05, MOVEMENT.thread + 0.5 - b)).intersect(layer(-30, hourTop))); };
  const hourOut = extra => grow(hourIn(extra), WALL).intersect(layer(low1, hourTop)), widest = grow(hours.map(hourOut).reduce((a, b) => a.add(b)), AIR), neck = bore(p.hourShaft, thick) + WALL + AIR;
  const minuteIn = extra => { const b = bore(p.minuteShaft, extra), z = hourTop + AIR; return widest.add(rect(0, r2, -30, low2)).add(funnel(neck, z, b, steep(neck, z, b, minuteTop, 0.55))); };
  const roof = minuteTop + 1.7, open = extra => grow(minuteIn(extra), WALL).intersect(layer(low2, minuteTop));                          // the pin of the second hand stands 1.2 mm above the minute shaft
  const minuteOut = extra => M.closed ? open(extra).add(rect(0, bore(p.minuteShaft, thickM) + WALL, minuteTop - 0.5, roof + 0.5)).add(poly([[0, roof + 0.5], [bore(p.minuteShaft, thickM) + WALL, roof + 0.5], [bore(p.minuteShaft, thickM) + WALL - 0.6, roof + 1.1], [0, roof + 1.1]])) : open(extra);
  const hollow = (solid, inside, z0, y0, dots, top = 60) => solid.subtract(union([inside.intersect(layer(-5, top)).revolve(96), ...[5, 8].slice(0, dots).map(y => cyl(0.5, 0.8).translate(0, y0 + y, z0 - 0.01))]));
  const dots = extra => extra < 0 ? 1 : extra > 0 ? 2 : 0;
  const make = (h, inside, outside, z0, r0, extra) => h.hub
    ? hollow(outside(extra).revolve(96).add(cyl(FLANGE, r0 + WALL + 1.6).translate(0, 0, z0)), inside(extra), z0, r0 + WALL - 5, 0, h.closed ? roof : 60).subtract(union(Array.from({ length: dots(extra) }, (_, i) => cyl(0.5, 0.35).translate((i - (dots(extra) - 1) / 2) * 2.4, -r0 - WALL + 0.2, z0 - 0.01))))
    : hollow(outside(extra).revolve(96).add(h.shape.extrude(flat(h)).translate(0, 0, z0)), inside(extra), z0, h.dotAt ?? r0, dots(extra), h.closed ? roof : 60);
  const same = q => q, parts = [], sized = (id, word, h, inside, outside, z0, r0, extras) => {
    const what = h.hub ? `${word} hub` : `${word} hand`;
    if (h.hub) parts.push({ id: `${id}plate`, name: `${word} ${h.plate || 'disc'}`, qty: 1, color: h.color, solid: h.shape.subtract(circle(r0 + WALL + 0.05 + p.press)).extrude(flat(h)).translate(0, 0, z0 + FLANGE), print: h.print || same });
    extras.forEach((e, i) => parts.push({ id: id + (i || ''), name: i ? `Spare ${what.toLowerCase()}, ${e < 0 ? 'narrow' : 'wide'} hole` : what, qty: 1, color: h.hub || h.color, solid: make(h, inside, outside, z0, r0, e), print: same,
      note: i ? `${e < 0 ? 'One dot' : 'Two dots'} below. Use a brim` : 'Use a brim' }));
  };
  sized('hour', 'Hour', H, hourIn, hourOut, low1, wide, hours);
  sized('minute', 'Minute', M, minuteIn, minuteOut, low2, r2, minutes);
  parts.sort((a, b) => /\d$/.test(a.id) - /\d$/.test(b.id));                                                                          // spares last
  // The second hand is closed on top. Inside sits the small round middle of the metal second hand that comes with the movement
  if (Q) {
    const nose = top3 - 1, free = [[r3, low3 + BAR], ...minutes.flatMap(e => [...minuteOut(e).toPolygons()[0]]).filter(q => q[1] > low3 + BAR).map(q => [q[0] + AIR, q[1] + 0.2])];
    const reach = Math.max(...free.slice(1).map(([r, z]) => (z - low3 - BAR) / (r3 - r)).filter(k => k > 0 && k < 9), (nose - low3 - BAR) / (r3 - CAP + 1));          // steepness that clears the minute hand everywhere
    const inside = poly([[0, low3 - 5], [r3, low3 - 5], [r3, low3 + BAR], [Math.max(CAP - 1, r3 - (nose - low3 - BAR) / reach), nose], [0, nose]]);
    const outside = Q.cap === 'drum' ? poly([[0, low3], [rim, low3], [rim, top3 - 0.8], [rim - 0.8, top3], [0, top3]])
      : Q.cap === 'dome' ? poly([[0, low3], [rim, low3], [rim, low3 + BAR], ...Array.from({ length: 24 }, (_, i) => { const a = i / 23 * Math.PI / 2; return [rim * Math.cos(a) ** 0.8, low3 + BAR + (top3 + 0.4 - low3 - BAR) * Math.sin(a)]; }), [0, top3 + 0.4]]).add(cone(rim, low3, CAP, top3 - 0.5))
      : cone(rim, low3, CAP, top3 - 0.5).add(cone(CAP, top3 - 0.5 - BAR, CAP - 0.6, top3));
    parts.push({ id: 'second', name: `Second ${Q.plate || 'hand'}`, qty: 1, color: Q.color, solid: hollow(outside.revolve(96).add(Q.shape.extrude(flat(Q)).translate(0, 0, low3)), inside, low3, 0, 0), print: same, note: 'Use a brim' });
  }
  return { parts, T, low: [low1, low2, low3], top: Q ? top3 : M.closed ? roof + 1.1 : minuteTop, wall };
}

// Places for the hands. `stand` puts the dial into the world, `out(k)` is a step of k mm away from the dial
export const turned = (stand, a) => stand.clone().multiply(new Matrix4().makeRotationZ(-a * DEG));
export function handInst(set, stand, out, step = 25) {
  const has = id => set.parts.some(q => q.id === id), list = [['hour', 'h'], ['hourplate', 'h'], ['minute', 'm'], ['minuteplate', 'm'], ['second', 's'], ['secondplate', 's']].filter(([id]) => has(id));
  return list.map(([part, k], i) => ({ part, at: s => turned(stand, s[k]), away: out(30 + i * step) }));
}
// Movement and nut. The movement's front lies `wall` behind the dial
export const movementBought = (p, wall, stand, out, away = -115) => [
  { kind: 'movement', ...MOVEMENT, len: p.screw, hourR: p.hourShaft / 2, minuteR: p.minuteShaft / 2, at: () => stand.clone().multiply(new Matrix4().makeTranslation(0, 0, -wall)), away: out(away) },
  { kind: 'nut', r: MOVEMENT.nutR, hole: MOVEMENT.thread, t: MOVEMENT.nut, at: () => stand, away: out(12) },
];
// Hole for the shaft, and the wider one where the raised ring around the shaft disappears
export const shaftHole = (z0, z1) => cyl(z1 - z0, MOVEMENT.thread + 0.25).translate(0, 0, z0);
export const collarHole = (z0, z1) => cyl(z1 - z0, MOVEMENT.collar[0] + 1).translate(0, 0, z0);

// The slider sets the time like the wheel on the movement does. Playing means: go back to the real time and stay there
const two = n => String(Math.floor(n)).padStart(2, '0');
export const clockMotion = (start = 10 * 3600 + 8 * 60 + 37) => ({ duration: 12 * 3600, start, step: 60, at: t => ({ h: t / 120, m: t / 10 % 360, s: t * 6 % 360 }),
  sync: () => { const n = new Date(); return (n.getHours() % 12) * 3600 + n.getMinutes() * 60 + n.getSeconds() + n.getMilliseconds() / 1000; },
  label: t => `${Math.floor(t / 3600) || 12}:${two(t / 60 % 60)}` });

export const BUY = {
  movement: { name: '1 silent clock movement', detail: 'Continuous sweep, 56 × 56 × 16 mm, without hanger, with nut and hands. Shaft 16 mm long, 9 mm of it is thread. The version with a 10 mm shaft is probably too short. Buy it first and compare its thread with the thread length on this page, then order the print', tr: 'askısız 16 mm akar sessiz saat mekanizması akrep yelkovan saniye', grams: 38 },
  battery: { name: '1 AA battery', detail: 'A normal alkaline one, 1.5 V', tr: 'AA kalem pil', grams: 23 },
  glue: { name: 'Super glue', detail: 'One drop, only for the second hand', tr: 'Japon yapıştırıcısı', grams: 0 },
};
export const HAND_STEPS = {
  movement: 'Take the rubber ring off the movement. Push its shaft through from behind, with the battery at the top. Put the brass washer on from the front and tighten the nut.',
  hands: 'You do not need the metal hour and minute hands that came with the movement. Push the hour hand on so it points at 12, then the minute hand, also at 12. Press straight and gently, never down to the stop. Leave a gap as thin as a bank card under the hour hand, and another one under the minute hand. Start with the hands without a dot. If one is loose, take the one with one dot below. If it is too tight, take the one with two dots.',
  hubs: 'You do not need the metal hour and minute hands that came with the movement. Find the right cone first: push the cone without a dot onto the shaft. If it is loose, take the one with one dot below. If it is too tight, take the one with two dots.',
  middle: 'Cut both arms off the metal second hand that came with the movement, with strong scissors. Glue its little round middle into the hollow of the printed second hand with one drop, its small tube pointing out. Keep the hole free of glue, and let it dry.',
  closed: 'Leave the metal second hand in the bag, this clock does not need it. Turn the small wheel on the back of the movement through 12 hours and check that nothing touches. Then put the battery in and set the time.',
  set: 'Push the second hand on, again with a thin gap. Turn the small wheel on the back of the movement through 12 hours and check that no hand touches another. Then put the battery in and set the time.',
};
// Turkish names of the hands for the order form
const FINE = { layer: 0.12 };
export const HAND_WORDS = {
  hour: ['Akrep', FINE], minute: ['Yelkovan', FINE], second: ['Saniye ibresi', FINE], hour1: ['Yedek akrep, dar delikli', FINE], hour2: ['Yedek akrep, geniş delikli', FINE], minute1: ['Yedek yelkovan, dar delikli', FINE], minute2: ['Yedek yelkovan, geniş delikli', FINE],
};
// The same for hands whose cone is its own part (hub: 'b'): the shape is called hourplate, minuteplate or secondplate
export const HUB_WORDS = {
  ...HAND_WORDS, hour: ['Akrep göbeği', FINE], minute: ['Yelkovan göbeği', FINE], second: ['Saniye göbeği', FINE], hour1: ['Yedek akrep göbeği, dar delikli', FINE], hour2: ['Yedek akrep göbeği, geniş delikli', FINE], minute1: ['Yedek yelkovan göbeği, dar delikli', FINE], minute2: ['Yedek yelkovan göbeği, geniş delikli', FINE],
  hourplate: ['Akrep', FINE], minuteplate: ['Yelkovan', FINE], secondplate: ['Saniye ibresi', FINE],
};
export const HAND_CHECK = 'Akrep ve yelkovanların delik ölçüleri bilerek farklı. Delmeyin, genişletmeyin.';
