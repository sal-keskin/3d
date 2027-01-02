import { hangs } from '../hang.mjs';
import { middle } from '../../src/hang.js';
export const variants = [{}, { panels: 'plain', marks: 'none' }, { screw: 12, slide: 0.3, press: 0 }, { screw: 7, hourShaft: 6.2, minuteShaft: 4.2, press: 0.2, slide: 0.1 }, { screw: 12, hourShaft: 4.8, minuteShaft: 2.8, sizes: 'one', panels: 'plain', slide: 0.1 }, { screw: 8, slide: 0.2, marks: 'none', press: 0.15 }, { screw: 7, hourShaft: 4.8, minuteShaft: 2.8, press: 0, slide: 0.25, sizes: 'one' }, { screw: 9.5, hourShaft: 6.2, minuteShaft: 2.8, press: 0.1, slide: 0.1, panels: 'plain' }];
export const most = 13, beds = 3;                                       // frame, front, back, two hubs with plates, second hand, its cap, four spare hubs. The round net fits into the opening of the frame, the small star into the hole of the front

const R = 75, DEG = Math.PI / 180, at = (a, r) => [r * Math.sin(a * DEG), r * Math.cos(a * DEG)];
export function extra(model, p, tools) {
  const { ok, name, slides, cyl, circle, box, place } = tools, part = id => model.parts.find(q => q.id === id).solid, hit = (a, b) => a.intersect(b).volume(), zs = id => { const b = part(id).boundingBox(); return [b.min[2], b.max[2]]; };
  hangs(model, tools, { deep: model.deep, hook: model.hang, parts: ['net', 'front', 'back'] });
  // Front and back go in from behind in a straight line (the wall of the room lies at +y). Only the eight feet of the back rub over their ridges in the last millimetres
  slides(name, model, 'front', [0, 1, 0], ['net']); slides(name, model, 'back', [0, 1, 0], ['net', 'front'], { ks: [5, 6, 8, 12, 20, 40, 90] }); slides(name, model, 'back', [0, 1, 0], ['net', 'front'], { ks: [0.5, 1, 1.5, 2, 3, 4], snap: 25 });
  const click = [0.3, 0.6, 1].map(k => hit(part('back').translate(0, 0, -k), part('net'))); ok(click[1] > 2, `${name}: the back does not click (${click[1].toFixed(1)} mm3)`);
  for (const a of [90, 180, 270]) { ok(hit(part('front').rotate(0, 0, a), part('net')) < 0.02, `${name}: the front fits in one way only`); ok(hit(part('back').rotate(0, 0, a), part('net')) < 0.02, `${name}: the back fits in one way only`); }
  ok(hit(part('front').translate(0, 0, 0.3), part('net')) > 20 && hit(part('back').translate(0, 0, 0.1), part('front')) > 20, `${name}: front or back can rattle`);
  // Level: both nets end in the same plane for every thread length, and there is a gap of 1.4 mm all around
  const rest = model.motion.at(36000), moving = part('minuteplate'), fixed = part('net'), top = zs('net')[1], bar = 1, ground = 1.2;
  const flat = moving.subtract(cyl(40, 30).translate(0, 0, -9)).subtract(box(-13, 13, 20, 80, -1, 40)).boundingBox(), air = [flat.min[2], flat.max[2]]; ok(Math.abs(air[1] - top) < 0.05, `${name}: the nets are ${(air[1] - top).toFixed(2)} mm out of level`);
  const far = Math.max(...moving.project().toPolygons().flatMap(l => l.map(q => Math.hypot(...q)))), wall = part('front').add(fixed).slice(top - 0.9), gap = Math.sqrt(-Math.max(...circle(R + 20).intersect(wall).toPolygons().flatMap(l => l.map(q => -(q[0] ** 2 + q[1] ** 2)))));
  ok(gap - far > 1.3 && gap - far < 1.5, `${name}: ${(gap - far).toFixed(2)} mm of air around the turning net`);
  // The moment: every line of the turning net goes on in the fixed net. Both are cut just beside the gap, and the middles of the cuts are compared with the straight line through the contact point. The filled point has no lines, it is left out
  const ring = (a, b) => circle(b).subtract(circle(a)), cutM = moving.slice(top - 0.5).intersect(ring(68, 69)), cutF = fixed.slice(top - 0.5).intersect(ring(81, 82)), mid = q => { const b = q.bounds(); return [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2]; };
  const miss = seconds => { const turn = -model.motion.at(seconds).m, M = cutM.rotate(turn).decompose().filter(q => q.area() < 4).map(mid), F = cutF.decompose().map(mid); let worst = 0;
    for (let k = 0; k < 12; k++) if (Math.abs((k * 30 + turn + 540) % 360 - 180) > 16) for (const side of [-1, 1]) { const c = at(k * 30, R), d = [Math.sin((k * 30 + side * 15) * DEG), Math.cos((k * 30 + side * 15) * DEG)], off = l => Math.min(...l.filter(q => Math.hypot(q[0] - c[0], q[1] - c[1]) < 25).map(q => Math.abs((q[0] - c[0]) * d[1] - (q[1] - c[1]) * d[0]))); worst = Math.max(worst, off(M) + off(F)); } return worst; };
  const marks = Array.from({ length: 12 }, (_, i) => miss(36000 + i * 300)), closed = Math.max(...marks), open = [30, 60, 150].map(s => miss(36000 + s));
  ok(closed < 0.15, `${name}: the net does not close, ${closed.toFixed(2)} mm`); ok(open[2] > 4, `${name}: the net is never open`);
  const a = model.motion.at(36000); ok(a.h === 300 && a.m === 0 && a.s === 0, `${name}: the moment is not 10:00:00`);
  // Air between everything that turns, in the plane of the dial and in height
  ok(zs('hourplate')[0] - ground >= 0.79, `${name}: the hour star rubs on the dial`); ok(air[0] - zs('hourplate')[1] >= 0.79, `${name}: hour star and net are ${(air[0] - zs('hourplate')[1]).toFixed(2)} mm apart`);
  ok(part('hourplate').intersect(cyl(40, 11.1)).boundingBox().max[2] < zs('minute')[0] - 0.79, `${name}: the hour star touches the minute hub`);
  // The bevels of the panels are warped outlines: where an edge is shorter than the bevel the surface would fold over itself. In the front nothing above the floor may look down
  const { vertProperties: P, triVerts: V, numProp: np } = part('front').getMesh(); let folds = 0; for (let t = 0; t < V.length; t += 3) { const [A, B, C] = [0, 1, 2].map(j => [0, 1, 2].map(c => P[V[t + j] * np + c])), down = -((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) / 2; if (down > 0.02 && A[2] + B[2] + C[2] > 6) folds++; }
  ok(!folds, `${name}: ${folds} places where a panel folds over itself`);
  // Lines stay whole below the grooves of the crossings, or the thin net breaks in the post
  const sound = moving.slice(air[0] + 0.58), frame = fixed.slice(top - 1.3); ok(sound.decompose().length === 1, `${name}: the turning net is cut too deep at its crossings`); ok(frame.decompose().length === 1, `${name}: the fixed net is in pieces`);
  // The small star turns freely in the bowl
  const bowl = moving.slice(zs('second')[0] + 0.3), inner = Math.min(...bowl.toPolygons().flatMap(l => l.map(q => Math.hypot(...q)))); ok(inner - 18.2 > 1.5, `${name}: only ${(inner - 18.2).toFixed(1)} mm around the small star`);
  const w = middle([part('second'), part('secondcap')]); ok(Math.hypot(w.x, w.y) * w.grams * 0.124 < 0.03, `${name}: the small star is not in balance`);
  // The long springs of the feet bend by 0.5 mm: a strip of 28 mm, held at both ends, and a ridge of 5 mm that pushes at its two edges
  const L = 28, x = (L - 5) / 2, m = x * (L - x) / L, strain = m * 1.45 / 2 * 0.5 / (m * x ** 2 / 2 - x ** 3 / 6); ok(strain < 0.015, `${name}: the feet break`);
  console.log(`  net closes within ${closed.toFixed(2)} mm at all 12 marks, open by ${open.map(v => v.toFixed(1)).join(' / ')} mm after 30 / 60 / 150 s; ${(gap - far).toFixed(2)} mm of air around it, tops ${Math.abs(air[1] - top).toFixed(2)} mm apart; click ${click.map(v => v.toFixed(1)).join(' / ')} mm3; feet bend ${(strain * 100).toFixed(1)} %`);
}
