import { EXTRA_SOLID } from '../../src/extras.js';

export const variants = [{}, { mount: 'desk' }, { monitor: 'none' }, { mount: 'desk', monitor: 'none', slide: 0.1, press: 0.2 }, { screw: 7, hourShaft: 6.2, minuteShaft: 4.2, slide: 0.3, press: 0 }, { screw: 12, hourShaft: 4.8, minuteShaft: 2.8, sizes: 'one', mount: 'desk', slide: 0.3 }, { screw: 12, monitor: 'none', slide: 0.3, press: 0.2 }, { screw: 7, mount: 'desk', slide: 0.1, press: 0 }, { monitor: 'none', press: 0 }];
export const most = 14, beds = 3;
export const allow = { 'lace+roof': 9, 'doors+room': 2.5 };                                                  // thin crush ribs: twelve on the tongues of the carved board, four in the opening of the doors

export function extra(model, p, { ok, place, slides, cyl, box, name }) {
  const s0 = model.motion.at(0), desk = p.mount === 'desk', mi = p.monitor === 'mi', stand = model.inst[0].at(s0), has = id => model.parts.some(q => q.id === id), win = mi ? 'window' : 'doors';
  const now = (id, move = [0, 0, 0]) => place(model, model.inst.find(i => i.part === id), s0).solid.translate(...move), meet = (a, b) => a.intersect(b).volume();
  const dial = solid => solid.transform(stand.elements), behind = [0, 1, 0], front = [0, -1, 0], clicks = [0.5, 1, 2, 4, 8, 16, 32, 64];
  // Every part goes on in one straight line, in the order of the steps
  slides(name, model, 'dial', behind, ['house']);
  slides(name, model, win, front, ['house', 'dial'], { snap: mi ? 24 : 0.05, ks: clicks });
  if (!mi) slides(name, model, 'room', behind, ['doors', 'house', 'dial'], { snap: 2.5, ks: clicks });
  slides(name, model, 'roof', behind, ['house', 'dial', win], { snap: 5 });                                       // the click
  slides(name, model, 'lace', front, ['roof', 'house', 'dial', win], { snap: 9 });
  if (desk) slides(name, model, 'base', behind, ['house', 'dial', 'roof'], { snap: 8 });
  // The roof stays on: it cannot be lifted or pushed forward, going back needs a push over the click, and with the carved board on it stops at the house
  const house = now('house'), roof = now('roof');
  for (const [k, move, least] of [['up', [0, 0, 1], 20], ['to the side', [1, 0, 0], 20], ['forward', [0, -0.8, 0], 5], ['back', [0, 0.8, 0], 0.2]]) ok(meet(house, now('roof', move)) > least, `${name}: the roof is loose ${k}, ${meet(house, now('roof', move)).toFixed(2)} mm3`);
  ok(meet(house, now('lace', [0, 11, 0])) > 100, `${name}: the carved board does not lock the roof`);
  ok(meet(roof, now('lace', [0, 0, -0.5])) > 8, `${name}: the carved board can drop`);
  if (desk) for (const [k, move, least] of [['up', [0, 0, 1], 3], ['back', [0, 1, 0], 0.3], ['forward', [0, -0.8, 0], 0.2]]) ok(meet(house.translate(...move), now('base')) > least, `${name}: the house is loose on its base ${k}, ${meet(house.translate(...move), now('base')).toFixed(2)} mm3`);
  // The window stays in the house
  ok(meet(house, now(win, [0, 0.5, 0])) > 4, `${name}: the window falls in`); if (mi) ok(meet(house, now('window', [0, -0.6, 0])) > 0.5, `${name}: the window falls out`); else { ok(meet(house, now('room', [0, -0.5, 0])) > 20, `${name}: the dark box goes too far in`); ok(meet(now('doors'), now('room')) > 0.2, `${name}: doors and box do not hold each other`); }
  // One screw carries the clock. It comes in below its place, slides up into the corner of the gable, and there it holds
  if (!desk) {
    const b = model.bought.find(q => q.kind === 'screw'), screw = EXTRA_SOLID.screw(b).transform(b.at(s0).elements), all = [house, roof, now('dial'), now(win), ...(mi ? [] : [now('room')])];
    for (const k of [0, 1, 2, 4, 8, 12, 16]) ok(all.every(q => meet(q, screw.translate(0, 0, -k)) < 0.02), `${name}: the screw is blocked ${k} mm below its place`);
    for (const k of [0, 2, 4, 8, 16]) ok(all.every(q => meet(q, screw.translate(0, k, -16)) < 0.02), `${name}: the screw does not get in`);
    ok(meet(house, screw.translate(0, 0, 0.5)) > 0.3 && [-1, 1].every(a => meet(house, screw.translate(0.8 * a, 0, 0)) > 0.3), `${name}: the house does not rest on the screw, ${meet(house, screw.translate(0, 0, 0.5)).toFixed(2)} mm3`);
    ok(meet(house, screw.translate(0, 1.5, 0)) > 4, `${name}: the clock falls off the screw, ${meet(house, screw.translate(0, 1.5, 0)).toFixed(2)} mm3`);
  }
  // The monitor goes in from behind, is held by both clips, and gets air from the attic
  if (mi) {
    const b = model.bought.find(q => q.kind === 'monitor'), solid = EXTRA_SOLID.monitor(b).transform(b.at(s0).elements), [, y, z] = b.at(s0).elements.slice(12, 15), pane = now('window');
    for (const a of [-1, 1]) { const c = pane.intersect(box(a < 0 ? -40 : 0, a < 0 ? 0 : 40, 5, 30, z - 8, z + 8)); ok(meet(c, solid) < 0.05 && meet(c, solid.translate(0, 1, 0)) > 2, `${name}: a clip does not hold the monitor`); }
    for (const k of [0.5, 1, 2, 4, 8, 12, 16, 30]) ok(meet(pane.subtract(box(-30, 30, 7, 40, z - 6.5, z + 6.5)), solid.translate(0, k, 0)) < 0.05 && meet(house, solid.translate(0, k, 0)) < 0.05 && meet(now('dial'), solid.translate(0, k, 0)) < 0.05, `${name}: the monitor is stuck ${k} mm before the end`);
    // The clips have room to bend outwards, and the catches of the window cannot let go while the monitor is inside
    for (const a of [-1, 1]) { const tip = pane.intersect(box(a < 0 ? -40 : 0, a < 0 ? 0 : 40, 4, 30, z - 4.4, z + 4.4)), inner = tip.boundingBox(), over = b.w / 2 - (a < 0 ? -inner.max[0] : inner.min[0]); ok(over > 0.4 && over < 0.75, `${name}: a clip reaches ${over.toFixed(2)} mm over the monitor`); ok(meet(house, tip.translate(a * (over + 0.1), 0, 0)) < 0.02, `${name}: a clip has no room to bend`); }
    for (const a of [-1, 1]) ok(meet(pane.intersect(box(8, 18, y + 10.8, 40, a < 0 ? z - 40 : z + 18, a < 0 ? z - 18 : z + 40)).translate(0, 0, -a * 0.45), solid) > 0.2, `${name}: the window can jump out with the monitor inside`);
    ok(meet(pane, solid.translate(0, -0.4, 0)) > 50, `${name}: the monitor falls out in front`);
    const top = z + b.w / 2, hole = cyl(8, 1.8).rotate(90, 0, 0).translate(0, 4, stand.elements[14] + 118.3), sight = box(-b.window / 2 - 2, b.window / 2 + 2, y - 30, y - 0.05, z - b.window / 2 - 2, z + b.window / 2 + 2);
    for (const i of model.inst) { const q = place(model, i, s0).solid; ok(meet(q, box(-6, 6, y + 3, y + 11, top + 0.1, top + 9)) < 0.01 && meet(q, hole) < 0.01, `${name}: ${i.part} blocks the air`); if (!/^(hour|minute|second)/.test(i.part)) ok(meet(q, sight) < 0.01, `${name}: ${i.part} covers the display`); }
  }
  // Battery and wheel are open to the back
  const free = dial(box(-29, 29, -29, 29, -60, -model.wall - 16.1));
  for (const i of model.inst) ok(meet(place(model, i, s0).solid, free) < 0.01, `${name}: ${i.part} is in the way of the battery`);
  // The bird passes under the sill and never leaves the front of the house
  const bird = model.parts.find(q => q.id === 'second').solid.boundingBox(); ok(Math.hypot(bird.max[1], bird.max[0]) < 57 && bird.max[1] < 54.5, `${name}: the bird flies too far out, ${bird.max[1].toFixed(1)} mm`);
  ok(has('base') === desk && has('room') === !mi, `${name}: wrong parts`);
}
