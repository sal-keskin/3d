import { moment } from '../../src/daisy.js';
export const variants = [{}, { size: 220, lines: 'one' }, { size: 204, lines: 'none', slide: 0.3, press: 0 }, { screw: 12, hourShaft: 4.8, minuteShaft: 2.8, sizes: 'one', slide: 0.1 }, { screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2 }];
export const most = 20;                                                 // 16 pieces to put on and 4 spare hands
export const beds = 3;
export function extra(model, p, { ok, place, slides, cyl, name }) {
  const s = model.motion.at(0), of = id => model.inst.filter(i => i.part === id), heart = place(model, of('heart')[0], s).solid, petals = of('petal').map(i => place(model, i, s).solid), grams = v => v / 1000 * 1.24;
  const { magnet, posts, deep, spots } = model.dims, mv = model.bought.find(b => b.kind === 'movement');
  // Petals go in from outside, along the door, one after the other. The heart comes off alone for a new battery
  petals.forEach((q, k) => {
    const a = k * Math.PI / 6, dir = [Math.sin(a), 0, Math.cos(a)], next = petals[(k + 1) % 12];
    for (const d of [0.3, 1, 2, 3, 5, 9, 20, 40]) for (const o of [heart, ...petals.filter(x => x !== q)]) { const v = q.translate(...dir.map(c => c * d)).intersect(o).volume(); ok(v < 0.05, `${name}: petal ${k} is stuck ${d} mm before its place (${v.toFixed(2)} mm3)`); }
    const air = q.minGap(next, 5); ok(air > 0.4 && air < 1.2, `${name}: ${air.toFixed(2)} mm between petal ${k} and the next one`);
  });
  slides(name, model, 'heart', [0, -1, 0], ['petal']);
  // A petal sits straight: turned by 2.5 degrees around its round end, its tongue hits the slot. Lifted at its tip it comes out of the slot by itself
  const c = model.parts.find(q => q.id === 'petal').solid, plain = model.parts.find(q => q.id === 'heart').solid, turn = (y, z, a, axis) => axis === 'z' ? c.translate(0, -y, -z).rotate(0, 0, a).translate(0, y, z) : c.translate(0, -y, -z).rotate(a, 0, 0).translate(0, y, z);
  for (const a of [-1, 1]) ok(turn(58.6, 0, a * 2.5, 'z').intersect(plain).volume() > 0.05, `${name}: nothing holds a petal straight`);
  for (const a of [2, 5, 8]) { const v = turn(44, -deep, a, 'x').translate(0, 0.4, 0).intersect(plain).volume(); ok(v < 0.05, `${name}: the tip of a petal cannot be lifted ${a} degrees (${v.toFixed(2)} mm3)`); }
  // The magnets carry the clock: 60 % of the pull is left through silicone and paint, and 15 % of that works against sliding
  const weight = grams(heart.volume()) + 61 + ['hour', 'minute', 'second'].reduce((g, id) => g + grams(model.parts.find(q => q.id === id).solid.volume()), 0) + posts * magnet.grams, holds = posts * magnet.pull * 0.6 * 0.15, one = grams(c.volume()) + magnet.grams, holdsOne = magnet.pull * 0.6 * 0.15;
  console.log(`  heart ${weight.toFixed(0)} g, its magnets carry ${holds.toFixed(0)} g; petal ${one.toFixed(1)} g, its magnet carries ${holdsOne.toFixed(0)} g; ${model.dims.seeds} seeds, drop ${model.dims.drop.toFixed(1)} mm`);
  ok(holds > 2 * weight && holdsOne > 2 * one, `${name}: the magnets are too weak`);
  for (const [x, y] of spots) { const far = Math.hypot(Math.max(0, Math.abs(x) - mv.w / 2), Math.max(0, Math.abs(y) - mv.w / 2)) - magnet.r; ok(far > 10, `${name}: a magnet is only ${far.toFixed(1)} mm from the movement`); }
  ok(model.dims.reach < model.dims.R - 1, `${name}: the drop looks out behind the heart`);
  ok(plain.slice(-1.2).intersect(cyl(1, 6).translate(0, 35, -0.5).slice(0)).area() < Math.PI * 36 - 8, `${name}: no big seed at 12`);
  ok(deep - model.wall - mv.d > 2.3, `${name}: no room for the setting wheel`);
  const m = moment(model.parts.find(q => q.id === 'second').solid), off = Math.hypot(m.x, m.y) / 1e4 * 1.24; console.log(`  bee and drop: ${off.toFixed(3)} g·cm apart`); ok(off < 0.05, `${name}: the bee is not balanced, ${off.toFixed(3)} g·cm`);
}
