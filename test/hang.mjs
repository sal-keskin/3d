// Shared checks for clocks that hang on one screw with hook() of src/hang.js. Call it from `extra` in test/clocks/<id>.mjs
// hangs(model, tools, { deep, hook, parts: ids of the printed parts that do not move, drop: false when the movement goes in from the front before a back is closed })
import { middle } from '../src/hang.js';
import { SCREW } from '../src/extras.js';

export function hangs(model, { ok, name, cyl, box, union }, { deep, hook, parts, drop = true, most = 1.5 }) {
  const wall = model.wall, solid = id => model.parts.find(q => q.id === id).solid, still = union(parts.map(solid)), hit = (a, b) => a.intersect(b).volume();
  const movement = union([box(-28, 28, -28, 28, -wall - 16, -wall), cyl(1, 7.5).translate(0, 0, -wall)]), all = still.add(movement);
  ok(hit(movement, still) < 0.02, `${name}: the movement does not fit`);
  if (drop) for (const k of [0.5, 1, 3, 8, 16, 30]) ok(hit(movement.translate(0, 0, -k), still) < 0.02, `${name}: the movement is stuck ${k} mm before the end`);
  ok(hit(movement.rotate(0, 0, 4), still) > 0.05 && hit(movement.rotate(0, 0, -4), still) > 0.05, `${name}: the movement can turn while the nut is tightened`);
  const wheel = cyl(2.5, 7).translate(0, 0, -wall - 18.5); ok(still.boundingBox().min[2] >= -deep - 0.01, `${name}: something stands ${(-deep - still.boundingBox().min[2]).toFixed(1)} mm behind the back`);
  ok(deep >= wall + 16 + 1.4, `${name}: no room for the setting wheel behind the movement`); ok(hit(wheel.translate(19.9, 3.4, 0), still) < 0.02, `${name}: the setting wheel is covered`);
  // The head of the screw goes in, slides up, stays there and cannot come out
  const { r, head, t, out } = SCREW, screw = (x, y, z) => cyl(out + 8, r).translate(0, 0, -out - 4).add(cyl(t, head)).translate(x, y, -deep + out + z);
  for (const z of [-10, -6, -4, -2, 0, 0.8]) ok(hit(screw(hook.x, hook.enter, z), all) < 0.02, `${name}: the screw does not go in at ${z}`);
  for (let y = hook.enter; y <= hook.rest + 0.01; y += 0.5) ok(hit(screw(hook.x, y, 0), all) < 0.02, `${name}: the screw is stuck at ${y.toFixed(1)}`);
  for (const d of [-1.9, 1.9]) { ok(hit(screw(hook.x + d, hook.enter, 0), all) < 0.02, `${name}: the screw must be hit too precisely`); ok(hit(screw(hook.x + d, hook.rest, 0), still) > 0.2, `${name}: the clock can hang ${d} mm beside its place`); }
  ok(hit(screw(hook.x, hook.rest + 0.6, 0), still) > 0.2, `${name}: the clock does not rest on the screw`); ok(hit(screw(hook.x, hook.rest, -2), still) > 8, `${name}: the clock falls off the screw`);
  // It hangs straight: the screw is above the center of mass, and the hands cannot pull it aside by more than `most` degrees
  const g = middle(parts.map(solid)), fixed = g.grams * 0.75 + 61, cx = g.grams * 0.75 * g.x / fixed, cy = (g.grams * 0.75 * g.y - 61 * 3) / fixed; let pull = 0;   // the movement and its battery weigh 61 g, prints are not solid inside
  for (const i of model.inst) if (/^(hour|minute|second)/.test(i.part)) { const h = middle([solid(i.part)]); pull += h.grams * 1.24 * Math.hypot(h.x, h.y); }
  const arm = hook.rest - cy, tilt = Math.atan2(cx - hook.x, arm) * 180 / Math.PI, swing = Math.atan2(pull / fixed, arm) * 180 / Math.PI;
  ok(arm > 10, `${name}: the center of mass is only ${arm.toFixed(0)} mm below the screw`); ok(Math.abs(tilt) + swing < most, `${name}: hangs ${tilt.toFixed(1)} degrees out of true, hands add ${swing.toFixed(1)}`);
  console.log(`  hangs ${tilt.toFixed(2)} degrees out of true, the hands add up to ${swing.toFixed(2)}, ${arm.toFixed(0)} mm between screw and center of mass`);
}
