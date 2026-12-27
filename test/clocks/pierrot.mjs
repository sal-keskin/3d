// The roly-poly: does he really get up, does he look up by the right angle, and does everything go together in a straight line?
import { onBed } from '../../src/models.js';
import { EXTRA_SOLID } from '../../src/extras.js';
import { R, CUT, LIP } from '../../src/pierrot.js';
import { Matrix4, Vector3 } from 'three';

export const variants = [{}, { coins: 12, coinD: 24, coinT: 1.5 }, { coins: 16, coinD: 29, coinT: 2.2, slide: 0.3, press: 0 }, { coins: 12, coinD: 28.15, coinT: 1.8, slide: 0.1, press: 0.2 }, { coins: 14, coinD: 24, coinT: 2 }, { coins: 12, coinD: 29, coinT: 1.5, press: 0.2, slide: 0.3 }, { coins: 16, coinD: 24, coinT: 2.2, press: 0 }];
export const most = 6, beds = 3;
const DEG = Math.PI / 180;

// Weight and centre of a printed part, layer by layer: three wall lines and 1 mm of solid top and bottom, the rest is infill. Not the way the model itself reckons
function printed(solid) {
  const b = solid.boundingBox(), n = Math.max(12, Math.round((b.max[2] - b.min[2]) / 0.8)), dz = (b.max[2] - b.min[2]) / n, cuts = [], inner = [], whole = [0, 0, 0, 0], loose = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) { const c = solid.slice(b.min[2] + (i + 0.5) * dz); cuts.push(c); inner.push(c.offset(-1.35, 'Miter', 2)); }
  const add = (sum, cs, z) => { for (const l of cs.toPolygons()) for (let i = 0; i < l.length; i++) { const [x0, y0] = l[i], [x1, y1] = l[(i + 1) % l.length], c = (x0 * y1 - x1 * y0) * dz * 1.24e-3; sum[0] += c / 2; sum[1] += (x0 + x1) * c / 6; sum[2] += (y0 + y1) * c / 6; sum[3] += z * c / 2; } };
  for (let i = 0; i < n; i++) { const z = b.min[2] + (i + 0.5) * dz; add(whole, cuts[i], z); if (i > 0 && i < n - 1) add(loose, inner[i].intersect(inner[i - 1]).intersect(inner[i + 1]), z); }
  return infill => { const s = whole.map((v, k) => v - (1 - infill) * loose[k]); return { m: s[0], c: s.slice(1).map(v => v / s[0]) }; };
}

export function extra(model, p, { ok, place, slides, cyl, box, union, Manifold, name }) {
  const rest = model.motion.at(0), d = model.dims, at = id => model.inst.filter(i => i.part === id).map(i => place(model, i, rest).solid), O = new Vector3(0, 0, R), all = model.inst.map(i => place(model, i, rest).solid);
  const head = model.bought.find(b => b.kind === 'monitor'), face = head.at(rest), coins = model.bought.filter(b => b.kind === 'shape' && b.hex === '#cda24c').map(b => b.at(rest));
  const up = new Vector3(0, 1, 0).transformDirection(face), hatUp = up.toArray(), n = new Vector3(0, 0, 1).transformDirection(d.stood), open = n.toArray();
  ok(coins.length === p.coins, `${name}: ${coins.length} coins in the picture`);

  // 1. Balance with real masses: monitor 21 g with its battery, coins or washers, prints with little and much infill
  const layers = model.inst.map(i => [i.part, printed(place(model, i, rest).solid)]);
  const G = (infill, rho, mon, bare) => {
    const list = layers.filter(([id]) => !bare || id !== 'hat').map(([, f]) => f(infill)), mid = new Vector3(0, 0, -6.25).applyMatrix4(face);
    if (mon) list.push({ m: mon, c: mid.toArray() });
    for (const m of coins) list.push({ m: rho * Math.PI / 4 * p.coinD ** 2 * p.coinT, c: new Vector3(0, 0, p.coinT / 2).applyMatrix4(m).toArray() });
    const m = list.reduce((s, q) => s + q.m, 0); return { m, c: [0, 1, 2].map(k => list.reduce((s, q) => s + q.m * q.c[k], 0) / m - (k === 2 ? R : 0)) };
  };
  const tilt = Math.asin(new Vector3(0, 0, 1).transformDirection(face).z) / DEG, seen = [];                        // the face leans back by this much in the drawing
  const cases = [['as drawn', 0.15, 7.5e-3, 21], ['10 % infill', 0.1, 7.5e-3, 21], ['25 % infill', 0.25, 7.5e-3, 21], ['40 % infill', 0.4, 7.5e-3, 21], ['washers', 0.15, 6.85e-3, 21], ['old coins', 0.15, 8.04e-3, 21], ['heavier monitor', 0.15, 7.5e-3, 24]];
  for (const [what, ...a] of cases) {
    const g = G(...a), below = -g.c[2], turn = Math.atan2(g.c[1], below) / DEG, looks = tilt + turn, depth = Math.hypot(...g.c); seen.push(`${what} ${depth.toFixed(1)} mm ${looks.toFixed(1)}°`);
    ok(depth >= 4, `${name}: ${what}: the centre of mass is only ${depth.toFixed(2)} mm below the centre of the ball`);
    ok(looks > 5 && looks < 12, `${name}: ${what}: the face leans back ${looks.toFixed(1)} degrees`); ok(Math.abs(g.c[0]) < 0.05, `${name}: ${what}: he leans to one side`);
  }
  const g = G(0.15, 7.5e-3, 21), bare = G(0.15, 7.5e-3, 0, true); console.log(`  ${g.m.toFixed(0)} g. Centre of mass below the centre of the ball, and how far the face looks up: ${seen.join(', ')}. Without the monitor ${Math.hypot(...bare.c).toFixed(1)} mm`);
  ok(Math.abs(g.m / d.mass - 1) < 0.06 && Math.abs(Math.hypot(...g.c) / d.depth - 1) < 0.12, `${name}: the model reckons ${d.mass.toFixed(0)} g and ${d.depth.toFixed(2)} mm, the layers say ${g.m.toFixed(0)} g and ${Math.hypot(...g.c).toFixed(2)} mm`);

  // 2. He gets up when he lies flat on the table, and well beyond that. On a face of the hull he stays only if the centre of mass is right over it. Turned over onto ruff and hat he stays, that is no push any more
  const mesh = Manifold.hull([...all, EXTRA_SOLID.monitor(head).transform(face.elements)]).getMesh(), V = Array.from({ length: mesh.vertProperties.length / mesh.numProp }, (_, i) => new Vector3(...mesh.vertProperties.slice(i * mesh.numProp, i * mesh.numProp + 3)).sub(O)), gv = new Vector3(...g.c), low = gv.clone().normalize(), traps = [];
  for (let i = 0; i < mesh.triVerts.length; i += 3) {
    const t = [0, 1, 2].map(k => V[mesh.triVerts[i + k]]); if (t.every(q => Math.abs(q.length() - R) < 0.02)) continue;
    const u = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])); if (u.length() < 1e-9) continue; u.normalize();
    if ([0, 1, 2].every(k => t[(k + 1) % 3].clone().sub(t[k]).cross(gv.clone().sub(t[k])).dot(u) > -1e-9)) traps.push(u.angleTo(low) / DEG);
  }
  const edge = Math.min(180, ...traps); ok(edge > 105, `${name}: he does not get up when he lies ${edge.toFixed(0)} degrees from upright`); console.log(`  gets up again from every position up to ${edge.toFixed(0)} degrees, lying flat is about 90`);
  // The steps of the print: he rocks on rings 0.12 mm apart. The last layer has to be a dot, a disc would hold him when he swings across it. List of the places where he can stop, in degrees from where he should
  const H = R + CUT + LIP, turn = d.leans * DEG, deep = d.depth, rings = []; for (let k = Math.round((H - 0.2) / 0.12); k > 0; k--) { const under = H - (0.2 + (k - 0.5) * 0.12); if (under > 0) rings.push([Math.sqrt(2 * R * under - under * under), 0.2 + k * 0.12]); if (under > 6) break; }
  const gr = deep * Math.sin(turn), gz = H - R + deep * Math.cos(turn), stops = gr < rings[0][0] ? [-d.leans] : [];
  rings.slice(1).forEach(([r, z], i) => { const e = [r - rings[i][0], rings[i][1] - z], L = Math.hypot(...e), s = ((gr - rings[i][0]) * e[0] + (rings[i][1] - gz) * e[1]) / L; if (s > 0 && s < L) stops.push(Math.atan2(e[1], e[0]) / DEG - d.leans); });
  console.log(`  on layers of 0.12 mm he can stop ${stops.map(v => v.toFixed(1)).join(', ')} degrees from the middle`); ok(rings[0][0] < 1.5, `${name}: the last layer is a disc of ${rings[0][0].toFixed(1)} mm radius`); ok(deep < 6 || stops.every(v => Math.abs(v) < 4), `${name}: he can stop ${Math.max(...stops.map(Math.abs)).toFixed(1)} degrees away`);

  // 3. The motion: he rolls and never slides, nothing goes through the floor, and he comes to rest where he began
  const lap = []; let was = null;
  for (let t = 0; t <= model.motion.duration; t += 0.01) { const f = model.motion.at(t).f; if (t > 0.6 && t < 6 && was !== null && was * f < 0) lap.push(t); was = f; }
  ok(Math.abs(model.motion.at(model.motion.duration).f) < 1e-3 && Math.abs(rest.f) < 1e-6, `${name}: he does not come to rest`); ok(lap.length > 5 && Math.abs((lap.at(-1) - lap[1]) / (lap.length - 2) * 2 / d.period - 1) < 0.06, `${name}: the swing in the picture does not fit its period`);
  for (const t of [0.55, 1.1, 1.7]) { const s = model.motion.at(t), m = model.inst[0].at(s), c = new Vector3().applyMatrix4(m), low = Math.min(...model.inst.map(i => place(model, i, s).box.min[2])); ok(Math.abs(Math.hypot(c.x, c.y) - R * Math.abs(s.f)) < 0.01 && Math.abs(c.z - R) < 1e-6, `${name}: he slides`); ok(low > -0.05, `${name}: ${(-low).toFixed(1)} mm below the floor at ${t} s`); }

  // 4. Everything goes on in a straight line. The tongues of the ruff give way for the last millimetres, then they hold
  slides(name, model, 'ruff', open, ['ball'], { ks: [6, 8, 16, 32, 64] }); slides(name, model, 'ruff', open, ['ball'], { snap: 22, ks: [1, 2, 3, 4, 5] });
  ok(at('ruff')[0].translate(...open.map(v => v * 1.5)).intersect(at('ball')[0]).volume() > 1.5, `${name}: nothing holds the ruff`);
  slides(name, model, 'hat', hatUp, ['ruff', 'ball']);
  const mon = EXTRA_SOLID.monitor(head).transform(face.elements), move = (s, v, k) => s.translate(...v.map(q => q * k)), hat = at('hat')[0], ruff = at('ruff')[0], ball = at('ball')[0];
  for (const k of [0, 0.5, 2, 6, 12, 20, 40]) { ok(move(mon, hatUp, k).intersect(union([ruff, ball])).volume() < 0.3, `${name}: the monitor is stuck ${k} mm before the end`); ok(move(hat, hatUp, k).intersect(mon).volume() < 0.3, `${name}: the hat is stuck ${k} mm before the end`); }
  const pinch = mon.intersect(ruff).volume(), grip = mon.intersect(hat).volume(); ok(pinch > 0.12 && grip > 0.05, `${name}: monitor ${pinch.toFixed(2)} and hat ${grip.toFixed(2)} sit loose`);
  const roll = cyl(p.coins * p.coinT, p.coinD / 2 + 0.15).transform(coins[0].elements); for (const k of [0.4, 2, 10, 30, 60]) ok(move(roll, open, k).intersect(ball).volume() < 0.02, `${name}: the roll of coins does not go in, ${k} mm before the end`);
  ok(roll.intersect(union([ruff, ...at('button')])).volume() < 0.01, `${name}: the coins touch the ruff`);
  for (const i of model.inst.filter(q => q.part === 'button')) { const m = i.at(rest), v = new Vector3(0, 0, 1).transformDirection(m).toArray(), b = place(model, i, rest).solid; for (const k of [0, 1, 4, 9]) ok(move(b, v, k).intersect(union([ball, hat])).volume() < 0.02, `${name}: a button does not go in straight`); const s = move(b, v, -0.7).intersect(union([ball, hat])).volume(); ok(s > 5, `${name}: a button has no stop`); }

  // 5. The monitor can breathe and can be read
  const local = (...b) => box(...b).transform(face.elements), others = union(all), free = (b, what) => { const v = b.intersect(others).volume(); ok(v < 0.01, `${name}: ${what}, ${v.toFixed(1)} mm3 in the way`); };
  free(local(-8, 8, 21.6, 23.6, -30, 20), 'the air holes in the top edge are covered'); free(local(-9, 9, 6, 21.5, -30, -12.55), 'the air holes in the back are covered'); free(local(-14.1, 14.1, -14.1, 14.1, 0.05, 60), 'something stands in front of the window');

  // 6. Enough plastic under the coins, and no part that breaks in the post
  const print = onBed(model.parts.find(q => q.id === 'ball')), size = print.boundingBox().max; ok(Math.abs(size[2] - (R + CUT + LIP)) < 0.03, `${name}: the ball is ${size[2].toFixed(2)} mm high`);
  let thin = 9; for (let r = 0; r <= d.well; r += 0.5) for (const y of [-d.off - r, -d.off + r]) { const step = Math.max(1.6, d.well - 11.9), z = d.floor - Math.min(step, d.well - r); thin = Math.min(thin, R - Math.hypot(y, z)); } console.log(`  thinnest floor under the coins ${thin.toFixed(1)} mm, a swing takes ${d.period.toFixed(2)} s`); ok(thin > 1.4, `${name}: only ${thin.toFixed(1)} mm under the coins`);
}
