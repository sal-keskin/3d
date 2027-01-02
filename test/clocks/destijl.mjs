import { hangs } from '../hang.mjs';
import { middle } from '../../src/hang.js';
import { rect } from '../../src/shapes.js';
export const variants = [{}, { size: 176, screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, slide: 0.1 }, { screw: 12, hourShaft: 4.8, minuteShaft: 2.8, press: 0, slide: 0.3, sizes: 'one' }, { size: 176, screw: 12, slide: 0.3, marks: 'off' }, { screw: 7, press: 0, slide: 0.1 }, { size: 184, screw: 8, marks: 'off' }, { size: 192, screw: 9.5, minuteShaft: 4.2, press: 0.2 }, { size: 200, screw: 12, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2 }, { screw: 10.5, slide: 0.2 }, { size: 176, screw: 7.5, press: 0, slide: 0.3 }, { size: 184, screw: 11, hourShaft: 5.3, minuteShaft: 3.8, press: 0.15, marks: 'off' }];
export const most = 13, beds = 3;                                       // four parts for the body, two hands of two parts, the second hand, four spare cores, one bed for each color
export const allow = { 'field+grid': 3, 'hour+hourplate': 0.8, 'minute+minuteplate': 0.8 };                          // thin ribs that are pressed flat

export function extra(model, p, tools) {
  const { ok, name, slides, cyl, box, union, Manifold } = tools, d = model.dims, part = id => model.parts.find(q => q.id === id).solid, hit = (a, b) => a.intersect(b).volume();
  const field = part('field'), grid = part('grid'), low = part('low'), plane = part('plane'), fixed = union([field, grid, low, plane]), on = id => part(id).add(part(`${id}plate`));
  hangs(model, tools, { deep: d.DEEP, hook: d.hang, parts: ['field', 'grid', 'low', 'plane'] });

  // Ways in, all straight: grid, second white plane and color plane from behind (in the room that is +y), the black bars of the hands from the front
  slides(name, model, 'grid', [0, 1, 0], ['field'], { snap: 3, ks: [0.2, 0.5, 1, 1.5] }); slides(name, model, 'grid', [0, 1, 0], ['field'], { ks: [2.5, 4, 8, 12, 16, 20, 40] });
  slides(name, model, 'low', [0, 1, 0], ['field', 'grid']); slides(name, model, 'plane', [0, 1, 0], ['grid', 'low']);
  slides(name, model, 'plane', [0, 1, 0], ['field'], { snap: 40, ks: [0.2, 0.5, 1, 2, 3, 4] }); slides(name, model, 'plane', [0, 1, 0], ['field'], { ks: [5, 8, 20, 60] });
  for (const k of ['hour', 'minute']) { slides(name, model, `${k}plate`, [0, -1, 0], [k], { snap: 0.8, ks: [0.2, 0.5] }); slides(name, model, `${k}plate`, [0, -1, 0], [k], { ks: [1, 2, 4, 8, 16] }); }
  // Once it is together nothing can move: the tongues hold the color plane, this one holds the white plane, and pegs and slots hold them sideways
  const movement = box(-28, 28, -28, 28, -model.wall - 16, -model.wall);
  ok(hit(plane.translate(0, 0, -0.4), field) > 2 && hit(plane.translate(0, 0, 0.3), field) > 20, `${name}: the color plane is loose`);
  ok(hit(low.translate(0, 0, -0.3), plane) > 5 && hit(low.translate(0, 0, 0.3), field) > 5, `${name}: the second white plane is loose`);
  ok(hit(grid.translate(0, 0, -0.3), movement) > 5 && hit(grid.translate(0, 0, 0.3), field) > 50, `${name}: nothing holds the grid`); const grip = hit(grid, field); ok(grip > 0.3, `${name}: the ribs of the grid press only ${grip.toFixed(2)} mm3`);
  for (const [dx, dy] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) for (const [id, q] of [['grid', grid], ['low', low], ['plane', plane]]) ok(hit(q.translate(dx, dy, 0), field) > 0.1, `${name}: ${id} can move sideways`);
  for (const [id, q] of [['grid', grid], ['low', low], ['plane', plane]]) { for (const a of [90, 180, 270]) ok(hit(q.rotate(0, 0, a), field) > 20, `${name}: ${id} also fits turned by ${a} degrees`); const b = q.boundingBox(); if (q !== grid) ok([0, 180].every(a => hit(q.rotate(0, 180, a).translate(0, 0, b.min[2] + b.max[2]), field) > 3), `${name}: ${id} also fits with its back to the front`); }
  // Tongues: 13.6 mm long and 1.2 thick, they bend by the height of the bump, and not more than that is free behind them
  const strain = 1.5 * 1.2 * (d.bump - p.slide) / (d.CATCH + 2) ** 2; ok(strain < 0.006 && -d.CATCH - 2 > 13, `${name}: the tongues bend by ${(strain * 100).toFixed(2)} %`);

  // The idea: both lines are closed at 12, 3, 6 and 9 o'clock, seen from the front and also 30 degrees from the side, from above or from below. Everything dark or colored in front of the field counts, the second hand only with the block in the middle
  const arms = k => model.motion.at(k), view = (s, ax, ay) => { const all = union([grid.trimByPlane([0, 0, 1], 0.01), on('hour').rotate(0, 0, -s.h), on('minute').rotate(0, 0, -s.m), cyl(4, 5).translate(0, 0, d.low3)]), m = [1, 0, 0, 0, 0, 1, 0, 0, Math.tan(ax), Math.tan(ay), 1, 0, 0, 0, 0, 1]; return all.transform(m).project().offset(0.06, 'Miter', 2).offset(-0.06, 'Miter', 2); };          // the joint between bar and tip is a hair of 0.1 mm
  const lineH = rect(-100 * d.f, 100 * d.f, -2.1, 2.1), lineV = rect(-2.1, 2.1, -98 * d.f, 100 * d.f), miss = (t, ax = 0, ay = 0) => { const v = view(arms(t), ax, ay); return [lineH.translate(0, ay ? 2.5 * Math.tan(ay) : 0).subtract(v).area(), lineV.translate(ax ? 2.5 * Math.tan(ax) : 0, 0).subtract(v).area()]; };
  const open = miss(2.5 * 3600), side = 30 * Math.PI / 180;
  for (const h of [0, 3, 6, 9]) { const m = miss(h * 3600); ok(Math.max(...m) < 0.05, `${name}: at ${h}:00 ${Math.max(...m).toFixed(2)} mm2 are missing`); for (const a of [-side, side]) { const l = miss(h * 3600, a, 0)[0], u = miss(h * 3600, 0, a)[1]; ok(l < 0.05 && u < 0.05, `${name}: at ${h}:00 a line is open when it is seen from the side: ${l.toFixed(2)}, ${u.toFixed(2)} mm2`); } }
  ok(open[1] > 150 && open[0] > 20, `${name}: at 2:30 the lines are not open`);
  // The ends meet at the same height, and the gap between them is the least air a hand needs
  const top = (q, x0, x1, y0, y1) => q.intersect(box(x0, x1, y0, y1, -1, 40)).boundingBox().max[2], hour = on('hour').rotate(0, 0, -90), minute = on('minute');
  const step = [top(hour, d.HR - 3, d.HR, -2, 2) - top(grid, d.open, d.open + 3, -2, 2), top(minute, -2, 2, d.TIP - 3, d.TIP) - top(grid, -2, 2, d.far, d.far + 3)], gap = [d.open - hour.boundingBox().max[0], d.far - minute.boundingBox().max[1]];
  ok(step.every(v => Math.abs(v) < 0.02) && gap.every(v => v > 0.8 && v < 0.9), `${name}: the ends are ${step.map(v => v.toFixed(2))} mm apart in height, gaps ${gap.map(v => v.toFixed(2))}`);

  // Air: every hand may turn all the way round with 0.78 mm on all sides
  const sweep = id => { const q = id === 'second' ? part('second') : on(id), b = q.subtract(cyl(60, 12).translate(0, 0, -5)).boundingBox(); let r = 0; for (const l of q.project().toPolygons()) for (const [x, y] of l) r = Math.max(r, Math.hypot(x, y)); return cyl(b.max[2] - b.min[2] + 1.56, r + 0.78).translate(0, 0, b.min[2] - 0.78); };
  for (const id of ['hour', 'minute', 'second']) ok(hit(sweep(id), fixed) < 0.02, `${name}: the ${id} hand comes closer than 0.78 mm to the clock`);
  const cores = k => model.parts.filter(q => new RegExp(`^${k}\\d?$`).test(q.id)).map(q => q.solid), least = Math.min(...cores('minute').map(m => m.minGap(part('second'), 2)), ...cores('hour').flatMap(h => [...cores('minute'), part('minuteplate')].map(m => h.minGap(m, 2))), part('hourplate').minGap(part('minuteplate'), 2), part('minuteplate').minGap(part('second'), 2), ...cores('minute').map(m => m.minGap(part('hourplate'), 2)));
  ok(least > 0.5, `${name}: only ${least.toFixed(2)} mm between two hands`); for (const m of cores('minute')) ok(hit(m.add(part('minuteplate')).translate(0, 0, 0.5), part('second')) < 0.02, `${name}: a minute hand touches the second hand when it sits 0.5 mm too high`);
  // The bars of the hands sit tight on every core and cannot turn on it. From the front no cone shows beside the block in the middle
  for (const k of ['hour', 'minute']) for (const c of cores(k)) { const v = hit(part(`${k}plate`), c); ok(v > 0.02 && v < 0.8, `${name}: ${k}: the ribs press ${v.toFixed(2)} mm3`); ok(hit(part(`${k}plate`).rotate(0, 0, 2), c) > 1 && hit(part(`${k}plate`).translate(0, 0, -0.3), c) > 1, `${name}: the ${k} bar is loose on its core`); }
  const cone = part('minute').project().intersect(rect(-11, 11, -11, 11)).subtract(part('minuteplate').slice(d.low2 + 1.75)).subtract(part('second').project()).area(); ok(cone < 0.05, `${name}: ${cone.toFixed(2)} mm2 of the cone show in the middle`);
  const w = middle([part('second')]), off = Math.hypot(w.x, w.y) * w.grams * 0.124; ok(off < 0.03 && w.grams * 1.24 < 1.35, `${name}: second hand ${(w.grams * 1.24).toFixed(2)} g, ${off.toFixed(3)} g·cm`);
  // Nothing but the four storeys: every crossing has one bar that passes over the other by at least 0.5 mm
  const at = (x, y) => grid.intersect(box(x - 0.5, x + 0.5, y - 0.5, y + 0.5, -4, 40)).boundingBox().max[2], f = d.f, cross = [[-58, -66], [-58, 88], [88, -66], [88, 88], [88, 0], [0, -66], [0, 88], [-94, 0], [-58, 0]].map(([x, y]) => { const s = [[10, 0], [-10, 0], [0, 10], [0, -10]].map(([u, v]) => at(x * f + u, y * f + v)).filter(v => v > -4); return at(x * f, y * f) - Math.min(...s); });
  ok(Math.min(...cross) > 0.35, `${name}: two bars cross at the same height`);
  const size = grid.boundingBox(); ok(size.max[0] - size.min[0] <= 208.05 && size.max[1] - size.min[1] <= 208.05, `${name}: the grid is too big`);
  const grams = ['field', 'grid', 'low', 'plane'].reduce((t, id) => t + part(id).volume() / 1000 * 1.24, 0);
  console.log(`  at 2:30 ${open.map(v => v.toFixed(0)).join(' and ')} mm2 of the lines are missing, at 3:00 nothing, also 30 degrees from the side; ends level within ${Math.max(...step.map(Math.abs)).toFixed(2)} mm, ${gap.map(v => v.toFixed(2)).join(' and ')} mm apart; storeys ${[1.4, d.one, d.two, d.three].map(v => v.toFixed(1)).join(' ')}; ribs ${grip.toFixed(2)} mm3; ${least.toFixed(2)} mm between hands; tongues ${(strain * 100).toFixed(2)} %; body ${grams.toFixed(0)} g solid`);
}
