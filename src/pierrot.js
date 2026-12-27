// Roly-poly figure whose head is the Mi monitor. Coins lie deep in the ball, so the centre of mass is below the centre of the ball: push him and he gets up again.
// Drawn in the frame of the ball: centre of the ball at the origin, z through the middle of the opening (that is also how the ball prints, opening down), y to the back.
// The opening leans to the front and the head leans back. So he rocks on a spot beside the pole of the print, where the layers are fine steps. On the pole the last layer is a small disc, and a disc would hold him.
import { Matrix4, Vector3 } from 'three';
import { Manifold, Mesh, keep, cyl, poly, circle, box, union, toMesh } from './kit.js';
import { rect, add2, wedge } from './shapes.js';
import { PRESS, SLIDE } from './hands.js';
import { MONITOR, SHOP, monitorBought, rounded } from './extras.js';
import { tr } from './turkish.js';

const DEG = Math.PI / 180, FINE = { layer: 0.12 };
export const pierrot = {
  id: 'pierrot', family: 'clock',
  title: 'Pierrot, monitor holder', tab: 'Pierrot',
  tagline: 'Circle, square, triangle. Push him over and he gets up again, still smiling.',
  colors: [['Ball', '#cf3423'], ['Ruff and buttons', '#f4f0e4'], ['Hat', '#1c2a45']],
  palettes: [['Red', ['#cf3423', '#f4f0e4', '#1c2a45']], ['Cream', ['#ece8de', '#363a3f', '#f2b91d']], ['Sky', ['#a9c6d6', '#f4f0e4', '#e8522b']]],
  params: [
    { key: 'coins', label: 'Coins in his belly', min: 12, max: 16, step: 1, value: 14, group: 'Your coins' },
    { key: 'coinD', label: 'Coin, across', unit: 'mm', min: 24, max: 29, step: 0.05, value: 26.15, group: 'Your coins' },
    { key: 'coinT', label: 'Coin, thickness', unit: 'mm', min: 1.5, max: 2.2, step: 0.05, value: 1.65, group: 'Your coins' },
    PRESS, SLIDE,
  ],
  words: {
    title: 'Pierrot, hacıyatmaz termometre tutucu',
    parts: { ball: ['Yuvarlak gövde', FINE], ruff: ['Fırfırlı yaka (termometre yuvalı)', FINE], button: 'Pimli düğme', hat: 'Şapka' },
    notes: ['Yuvarlak gövde, ağzı tablaya bakacak şekilde basılıyor. Baskıda üstte kalan kubbe kullanımda yere değecek, hacıyatmaz onun üstünde sallanacak. Kubbe pürüzsüz çıksın diye 0,12 mm katman kalınlığını değiştirmeyin.', 'Stokta varsa mat PLA kullanın. İpek (silk) ve parlak filament istemiyorum.'],
    checks: p => ['Yaka, elle bastırınca gövdenin ağzına tık sesiyle oturmalı. Yakanın arkasındaki küçük çıkıntı, gövdenin ağzındaki boşluğa denk gelmeli.', `Gövdenin içindeki yuvaya ${tr(p.coinD)} mm çapında madeni para veya pul rahatça girmeli. Yuvada iplik kalmasın.`, 'Yakanın altındaki 6 ince dil esneyerek çalışıyor, onları kırmayın.', 'Brim kalıntılarını temizlerken düğmelerin pimlerini ve şapkanın dört ayağını kırmayın.'],
  },
};

// Ball, opening, ring that goes into the ruff
export const R = 44, LIP = 4.4, CUT = 61.12 - R - LIP, NOD = 14, LOOK = 8.5;                                       // height of the ball: the last layer of 0.12 or 0.2 mm is a dot and not a disc. NOD: how far the opening leans to the front, LOOK: how far the face leans back
const EDGE = Math.sqrt(R * R - CUT * CUT), OUT = EDGE - 1.1, IN = OUT - 2.4, KEY = 4, ALPHA = (NOD + LOOK) * DEG;
const RUFF = EDGE + 5.4, WAVES = 20, WAVE = 3, SHEET = 2, ROOF = LIP + 0.5;
const COIN = 7.5e-3, PLA = 1.24e-3;                                                                        // g per mm3. Coins weigh less than their outline, because of the relief

// Mass, centre and second moments of a printed part: a skin of about 1.25 mm and 15 % infill. Compared with the G-code of a slicer: 1 % off in weight
function massOf(solid, skin = 1.25, rho = PLA, fill = 0.15) {
  const { pos, tri } = toMesh(solid); let V = 0, A = 0; const v = [0, 0, 0], a = [0, 0, 0], VV = Array(9).fill(0), AA = Array(9).fill(0), P = i => [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]];
  for (let i = 0; i < tri.length; i += 3) {
    const p = P(tri[i]), q = P(tri[i + 1]), r = P(tri[i + 2]), s = [0, 1, 2].map(k => p[k] + q[k] + r[k]);
    const cx = (q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]), cy = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]), cz = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const dv = (p[0] * cx + p[1] * cy + p[2] * cz) / 6, da = Math.hypot(cx, cy, cz) / 2; V += dv; A += da;
    for (let k = 0; k < 3; k++) { v[k] += dv * s[k] / 4; a[k] += da * s[k] / 3; for (let l = 0; l < 3; l++) { const m = p[k] * p[l] + q[k] * q[l] + r[k] * r[l]; VV[3 * k + l] += dv / 20 * (m + s[k] * s[l]); AA[3 * k + l] += da / 12 * (m + s[k] * s[l]); } }
  }
  const f = Math.min(1, fill + (1 - fill) * Math.min(1, A * skin / V)), body = A * skin < V, w = body ? skin * (1 - fill) : 0, u = body ? fill : f, m = rho * (u * V + w * A);
  return { m, c: v.map((x, k) => rho * (u * x + w * a[k]) / m), S: VV.map((x, k) => rho * (u * x + w * AA[k])) };
}

const dish = (r, n) => Array.from({ length: n + 1 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI / 2 + Math.asin((CUT - 1.1) / r)) * i / n; return [r * Math.cos(a), r * Math.sin(a)]; });
const up = b => { const a = (b + NOD) * DEG; return new Matrix4().makeBasis(new Vector3(1, 0, 0), new Vector3(0, Math.sin(a), Math.cos(a)), new Vector3(0, -Math.cos(a), Math.sin(a))); };   // z out of the belly, b degrees above the horizon when he stands
const BUTTONS = [-9, -28], BR = 5.6, SEAT = R - 0.5, PIN = [2.5, 7], MOON = [18, 32.5, -24.5, 114];

const round = (r, z0, z1) => rect(0, r, z0, z1).revolve(48), lens = (r, out) => Manifold.sphere(r, 32).translate(0, 0, out - r).intersect(box(-r, r, -r, r, -0.5, r));               // low bump on a flat wall

// Ball with a funnel for the coins. `off`: how far the well for the coins sits in front of the middle
function ballOf(p, off, fine = 160) {
  const well = p.coinD / 2 + 0.3, step = Math.max(1.6, well - 11.9), z1 = CUT - 0.6, top = CUT + LIP, floor = -Math.min(Math.sqrt((R - 2.4) ** 2 - (off + well) ** 2), Math.sqrt((R - 1.75) ** 2 - (off + well - step) ** 2) - step);
  const outer = poly([...dish(R, 48), [OUT, CUT + 0.4 + p.slide], [OUT, top - 0.4], [OUT - 0.4, top], [0, top]]).revolve(fine);
  const hollow = [cyl(IN, 0, IN).translate(0, 0, z1 - IN), cyl(20, IN).translate(0, 0, z1), cyl(0.5, IN, IN + 0.5).translate(0, 0, top - 0.4), cyl(z1 - floor, well).translate(0, -off, floor), cyl(step, well - step, well).translate(0, -off, floor - step + 0.001)];
  // Crescent behind the well: without it the filled back of the ball would pull him over, more with every bit of infill
  const [r0, r1, low] = MOON, moon = poly([[r0, low], [(r0 + r1) / 2, low - (r1 - r0) / 2], [r1, low], [r1, z1 - IN + r1 + 1], [r0, z1 - IN + r0 + 1]]).revolve(fine, MOON[3]).rotate(0, 0, 90 - MOON[3] / 2), ridge = z1 - IN + r0, half = r0 * Math.sin(MOON[3] / 2 * DEG) + 0.6;
  // The wall between well and crescent grows from its two ends at 45 degrees, so it never starts in the air
  const notch = poly([[-half - 2, ridge + 2], [half + 2, ridge + 2], [0, ridge - half]]).extrude(24).rotate(90, 0, 0).translate(0, 24, 0).intersect(cyl(60, r0 + 0.6).translate(0, 0, -45));
  const solid = outer.subtract(union([...hollow, moon, notch, poly([[IN - 1, CUT - 0.1], [IN, CUT + 0.9], [IN + 0.6, CUT + 1.5], [IN + 0.6, CUT + 2.1], [IN - 1, CUT + 3.7]]).revolve(fine),
    box(-KEY / 2, KEY / 2, IN - 3, OUT + 3, CUT, top + 1), ...BUTTONS.map(b => cyl(9, BR + 0.15).translate(0, 0, SEAT).add(round(PIN[0] + p.press, SEAT - PIN[1] - 0.8, SEAT + 1)).transform(up(b).elements))]));
  return { solid, floor, well };
}

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = x => { const t = clamp(x); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * clamp(t);
// Round sheet between two heights, given as functions of radius and angle
function sheet(radii, n, top, bottom) {
  const pos = [0, 0, top(0, 0), 0, 0, bottom(0, 0)], tri = [], at = (j, i, k) => 2 + 2 * (j * n + i % n) + k;
  radii.forEach(r => { for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, c = r * Math.cos(a), s = r * Math.sin(a); pos.push(c, s, top(r, a), c, s, bottom(r, a)); } });
  for (let i = 0; i < n; i++) {
    tri.push(0, at(0, i, 0), at(0, i + 1, 0), 1, at(0, i + 1, 1), at(0, i, 1));
    for (let j = 0; j + 1 < radii.length; j++) { const [a, b, c, d] = [at(j, i, 0), at(j + 1, i, 0), at(j + 1, i + 1, 0), at(j, i + 1, 0)]; tri.push(a, b, c, a, c, d, a + 1, c + 1, b + 1, a + 1, d + 1, c + 1); }
    const e = radii.length - 1, [a, b] = [at(e, i, 0), at(e, i + 1, 0)]; tri.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return keep(new Manifold(new Mesh({ numProp: 3, vertProperties: new Float32Array(pos), triVerts: new Uint32Array(tri) })));
}
const BASE = 4, HEAD = new Matrix4().makeBasis(new Vector3(1, 0, 0), new Vector3(0, Math.sin(ALPHA), Math.cos(ALPHA)), new Vector3(0, -Math.cos(ALPHA), Math.sin(ALPHA)));     // monitor: x right, y up, z out of its face, its middle at the origin
HEAD.setPosition(new Vector3(0, -1, CUT + BASE).add(new Vector3(0, MONITOR.w / 2, MONITOR.d / 2).applyMatrix4(HEAD)));

function ruffOf(p) {
  const swell = r => r * WAVE / RUFF, w = a => Math.cos(WAVES * (a + Math.PI / 2)), rim = r => 0.6 * clamp(r - RUFF + 1) ** 2, low = r => mix(ROOF + 1.2, SHEET - 0.3, clamp((r - OUT + 0.5) / (RUFF - 0.5 - OUT)) ** 1.7);
  const top = (r, a) => low(r) + swell(r) * (1 + w(a)) - rim(r), bottom = (r, a) => Math.max(0, swell(r) * clamp((r - EDGE) / 2.4) * (1 + w(a)) - 0.5) + rim(r);
  const radii = [4, 10, 16, 22, 28, 34, 38, OUT - 0.5, OUT + 0.3, EDGE, EDGE + 0.8, EDGE + 1.6, EDGE + 2.4, (EDGE + 2.4 + RUFF - 1.5) / 2, RUFF - 1.5, RUFF - 1, RUFF - 0.6, RUFF - 0.3, RUFF];
  const arc = (r0, r1, a0, a1) => poly([...Array.from({ length: 9 }, (_, i) => wedge(r1, (a0 + (a1 - a0) * i / 8) * DEG)), ...Array.from({ length: 9 }, (_, i) => wedge(r0, (a1 + (a0 - a1) * i / 8) * DEG))]);
  // Underside: every fold stands on its own rib, so nothing hangs in the air. A thin wall with six springy tongues clicks into the ball
  const inn = IN - p.slide, turn = [0, 60, 120, 180, 240, 300], wall = circle(inn).subtract(circle(inn - 1.7)), free = add2(turn.map(a => arc(inn - 2, inn + 1, a - 9, a + 10))), tongue = add2(turn.map(a => arc(inn - 1.6, inn, a - 10, a + 8.6)));
  const ribs = add2(Array.from({ length: WAVES }, (_, i) => { const a = (i + 0.5) * 360 / WAVES - 90, near = turn.some(t => Math.abs(((a - t) % 360 + 540) % 360 - 180) < 14); return rect(-0.6, 0.6, 8, inn - (near ? 3.2 : 0.5)).rotate(a - 90); }));
  const feet = union([ribs.extrude(ROOF + 0.5), wall.subtract(free).extrude(14).intersect(sheet([inn - 3, inn + 1], WAVES * 14, (r, a) => top(r, a) - 0.4, () => -1)), tongue.extrude(3.7)]);
  const hollow = sheet([...radii.filter(r => r < OUT + p.slide), OUT + p.slide + 0.001], WAVES * 14, (r, a) => top(r, a) - SHEET, () => -1).add(circle(OUT + p.slide).subtract(circle(inn - 3)).extrude(ROOF + 1).translate(0, 0, -1));
  const bump = poly([[inn - 1, 0.3], [inn, 1.0], [IN + 0.45, 1.6], [IN + 0.45, 2.0], [inn, 2.5], [inn - 1, 2.5]]).revolve(160).intersect(add2(turn.map(a => arc(30, 45, a + 4.5, a + 8.6))).extrude(8));
  const key = box(-KEY / 2 + p.slide + 0.15, KEY / 2 - p.slide - 0.15, inn - 1, OUT + 0.6, 0, ROOF + 0.5);
  // The first layer spreads a little on the bed, so the edges that have to fit start 0.4 mm further back
  const edge = (r, s) => poly([[r + s * 0.4, -0.01], [r - s * 0.1, -0.01], [r - s * 0.1, 0.49]]).revolve(160), slot = edge(OUT + p.slide, 1), rib = edge(inn, -1);
  const under = sheet(radii, WAVES * 14, top, bottom).subtract(union([hollow, slot])).add(union([feet, bump]).subtract(rib)).add(key).translate(0, 0, CUT);
  // Neck: a frame that takes the lower edge of the monitor, and a back rest that stays below its air holes. The rest is a spring: two bumps on it press on the monitor by 0.12 mm, so it stays in when he lies flat
  const local = s => s.transform(HEAD.elements), wide = MONITOR.pocket, y0 = -MONITOR.w / 2, back = -MONITOR.d - 0.27, up90 = (cs, a, b) => cs.extrude(b - a).rotate(-90, 0, 0).translate(0, a, 0);
  const band = up90(rounded(wide + 3.4, MONITOR.d + 0.3 + 3.4, 3).translate(0, MONITOR.d / 2 + 0.12), y0 - 12, y0 + 6);
  const rest = rounded(26, 40, 5).translate(0, y0 + 19 - 20).extrude(1.6).translate(0, 0, back - 1.6);
  const pocket = rounded(wide, 80, 3.5).translate(0, y0 - 0.1 + 40).extrude(MONITOR.d + 0.3).translate(0, 0, back);
  return under.add(local(union([band, rest])).intersect(box(-60, 60, -60, 60, CUT, 99))).subtract(local(pocket)).add(local(union([-7, 7].map(x => lens(2.5, 0.42).translate(x, y0 + 15.5, back)))));
}

// Hat, drawn upright: x right, y back, z up from the top edge of the monitor. It stands on four feet beside the air holes. Its front slopes, and the third button sits on it
const HAT = new Matrix4().makeBasis(new Vector3(1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, 1, 0)).setPosition(0, MONITOR.w / 2, -MONITOR.d / 2), TALL = 33, TIP = 1.8, DEEP = MONITOR.d / 2 + 2;
const SLOPE = Math.asin((DEEP - TIP) / Math.hypot(TALL - TIP, DEEP)), POM = new Matrix4().makeBasis(new Vector3(1, 0, 0), new Vector3(0, Math.sin(SLOPE), Math.cos(SLOPE)), new Vector3(0, -Math.cos(SLOPE), Math.sin(SLOPE))).setPosition(0, -DEEP + 12.4 * Math.tan(SLOPE) + 0.55, 12.4);
function hatOf(p) {
  const half = MONITOR.d / 2 + p.slide, wide = 17, grip = 4.4, plan = rounded(2 * wide, 2 * DEEP, 2);
  const shell = Manifold.hull([plan.extrude(0.01), Manifold.sphere(TIP, 48).translate(0, 0, TALL - TIP)]).add(plan.extrude(grip + 0.01).translate(0, 0, -grip));
  const arch = poly([[-10, -9], [10, -9], [10, 0.4], [9.4, 1.9], [8, 3.3], [7.1, 4.2], [-7.1, 4.2], [-8, 3.3], [-9.4, 1.9], [-10, 0.4]]).extrude(40).translate(0, 0, -20).rotate(90, 0, 0);
  const gap = poly([[-half, 0], [-half, -grip + 0.4], [-half - 0.4, -grip], [-half - 0.4, -9], [half + 0.4, -9], [half + 0.4, -grip], [half, -grip + 0.4], [half, 0]]).extrude(40).rotate(90, 0, 90).translate(-20, 0, 0);          // wider at the bed, where the first layer spreads
  return shell.subtract(union([gap, arch, round(PIN[0] + p.press, -PIN[1] - 0.8, 0.5).add(cyl(9, BR + 0.15)).transform(POM.elements)]))
    .add(union([-1, 1].map(a => lens(1.6, p.slide + 0.18).rotate(90, 0, 0).translate(a * 13.2, half, -2.4))));
}
function buttonOf() {
  return union([poly([[0, 0], [BR, 0], [BR, 0.7], [BR - 1.7, 2.4], [0, 2.4]]).revolve(64), poly([[0, 0.1], [PIN[0], 0.1], [PIN[0], -PIN[1] + 0.6], [PIN[0] - 0.6, -PIN[1]], [0, -PIN[1]]]).revolve(48)])
    .subtract(union([0, 1, 2, 3].map(i => cyl(2, 0.8).translate(...wedge(2, (45 + 90 * i) * DEG), 1.2))));
}

export function buildPierrot(p) {
  const ruff = ruffOf(p), hat = hatOf(p), button = buttonOf(), headHat = HEAD.clone().multiply(HAT), places = [...BUTTONS.map(b => up(b).multiply(new Matrix4().makeTranslation(0, 0, SEAT))), headHat.clone().multiply(POM)];
  // Everything that has a weight, in the frame of the ball. Then the well moves until he looks up by the right angle
  const inBall = (solid, m) => m ? solid.transform(m.elements) : solid, coin = COIN * Math.PI / 4 * p.coinD ** 2 * p.coinT, stack = p.coins * p.coinT;
  const lump = (m, c, box) => { const [x, y, z] = box.map(q => q * q * m / 12); return { m, c, S: [0, 1, 2].flatMap(i => [0, 1, 2].map(j => m * c[i] * c[j] + (i === j ? [x, y, z][i] : 0))) }; };
  const fixed = [massOf(ruff), massOf(inBall(hat, headHat)), ...places.map(m => massOf(inBall(button, m))), lump(21, new Vector3(0, 0, -MONITOR.d / 2).applyMatrix4(HEAD).toArray(), [43, 25, 38])];
  const sum = list => { const m = list.reduce((s, q) => s + q.m, 0); return { m, c: [0, 1, 2].map(k => list.reduce((s, q) => s + q.m * q.c[k], 0) / m), S: Array.from({ length: 9 }, (_, k) => list.reduce((s, q) => s + q.S[k], 0)) }; };
  const loaded = (off, fine) => { const b = ballOf(p, off, fine); return { ...b, all: sum([...fixed, massOf(b.solid, 1.4), lump(p.coins * coin, [0, -off, b.floor + stack / 2], [p.coinD * 0.87, p.coinD * 0.87, stack])]) }; };
  const nod = q => Math.atan2(-q.c[1], -q.c[2]) / DEG;                                                              // how far the opening leans to the front when he stands still
  const [a, b] = [4, 8].map(o => nod(loaded(o, 40).all)), off = 4 + 4 * clamp((NOD - a) / (b - a), -0.5, 1.6);
  const ball = loaded(off), G = ball.all, depth = Math.hypot(...G.c), leans = nod(G);
  // Standing: the centre of mass hangs right below the centre of the ball. He is pushed to one side and a little to the back, and rolls without sliding
  const stood = new Matrix4().makeRotationX(leans * DEG), way = new Vector3(0.8, 0.6, 0).normalize(), axis = new Vector3(0, 0, 1).cross(way), seen = axis.clone().applyMatrix4(stood.clone().invert());
  const lean = f => new Matrix4().makeTranslation(way.x * R * f, way.y * R * f, R).multiply(new Matrix4().makeRotationAxis(axis, f)).multiply(stood);
  const about = (() => { const u = seen.toArray(), trace = G.S[0] + G.S[4] + G.S[8]; let q = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) q += u[i] * u[j] * G.S[3 * i + j]; return trace - q - G.m * (depth ** 2 - G.c.reduce((t, x, i) => t + x * u[i], 0) ** 2); })();       // moment of inertia about the centre of mass
  const swing = swingOf({ m: G.m, d: depth, I: about });
  const at = m => s => lean(s.f).multiply(m), here = at(new Matrix4()), upward = new Vector3(0, -Math.sin(NOD * DEG), Math.cos(NOD * DEG)), out = k => upward.clone().multiplyScalar(k).toArray();
  const same = q => q, parts = [
    { id: 'ball', name: 'Round body', qty: 1, color: 'a', solid: ball.solid, print: q => q.rotate(180, 0, 0), note: 'Prints on its opening, in fine layers of 0.12 mm: he rocks on them. Use a brim' },
    { id: 'ruff', name: 'Ruff with a place for the monitor', qty: 1, color: 'b', solid: ruff, print: same, note: 'Every fold prints on its own rib. Fine layers of 0.12 mm' },
    { id: 'button', name: 'Button', qty: 3, color: 'b', solid: button, print: q => q.rotate(180, 0, 0), note: 'Prints on its face. Use a brim' },
    { id: 'hat', name: 'Hat', qty: 1, color: 'c', solid: hat, print: same, note: 'Prints standing on its four feet. Use a brim' },
  ];
  const inst = [
    { part: 'ball', at: here, away: [0, 0, 0] },
    ...places.map((m, i) => ({ part: 'button', at: at(m), away: i < 2 ? [0, -30, 0] : [0, out(124)[1] - 26, out(124)[2]] })),
    { part: 'ruff', at: here, away: out(66) },
    { part: 'hat', at: at(headHat), away: out(124) },
  ];
  const coinAt = i => at(new Matrix4().makeTranslation(0, -off, ball.floor + 0.02 + i * p.coinT)), rim = p.coinD / 2, gap = 0.04;
  const ringed = poly([[rim * 0.66, 0], [rim - 0.3, 0], [rim, 0.3], [rim, p.coinT - 0.3 - gap], [rim - 0.3, p.coinT - gap], [rim * 0.66, p.coinT - gap]]).revolve(64), core = poly([[0, 0.12], [rim * 0.66, 0.12], [rim * 0.66, p.coinT - 0.12 - gap], [0, p.coinT - 0.12 - gap]]).revolve(48);
  const bought = [
    ...Array.from({ length: p.coins }, (_, i) => [{ kind: 'shape', solid: ringed, hex: '#cda24c', metal: true, at: coinAt(i), away: out(26 + 2.6 * i) }, { kind: 'shape', solid: core, hex: '#c9cdd1', metal: true, at: coinAt(i), away: out(26 + 2.6 * i) }]).flat(),
    monitorBought(at(HEAD), out(94)),
  ];
  const high = R + new Vector3(0, 0, TALL).applyMatrix4(headHat).applyMatrix4(stood).z, is = d => Math.abs(p.coinD - d) < 0.3, n = p.coins, washers = is(24) && p.coinT > 1.85;
  return { parts, inst, bought, dims: { off, depth, mass: G.m, period: swing.period, G: G.c, leans, coin, floor: ball.floor, well: ball.well, ALPHA, HEAD, stood }, motion: swing.motion,
    look: { assembled: [0.38, -1.28, 0.24], exploded: [1.15, -1, 0.34] },
    shopping: [
      SHOP.monitor, SHOP.coin,
      washers ? { name: `${n} steel washers for M8 screws, 24 mm across`, detail: '2 mm thick, about 6 g each. Coins of the same size work too', tr: 'M8 geniş pul DIN 9021 24 mm', grams: n * coin }
        : { name: is(26.15) ? `${n} coins of 1 Turkish lira` : is(28.15) ? `${n} coins of 5 Turkish lira` : `${n} coins or steel washers, ${p.coinD} mm across`,
          detail: `${is(26.15) ? 'Old and new ones may be mixed. ' : ''}Steel washers for M8 screws work too, 24 mm across and 2 mm thick. Then set the coin to 24 and 2 mm before you order the print`, tr: 'M8 geniş pul DIN 9021 24 mm', grams: n * coin },
      { name: '1 paper napkin and a strip of tape', detail: `So the ${washers ? 'washers' : 'coins'} do not rattle`, tr: 'kağıt peçete, şeffaf bant', grams: 2 },
    ],
    steps: [
      `Roll the ${n} ${washers ? 'washers' : 'coins'} up in a strip of tape. Drop the roll into the round well in the belly and push a crumpled napkin on top, so nothing rattles.`,
      'Press two buttons into the belly and the third one into the hat.',
      'Turn the ruff until its small rib is over the gap at the back of the ball. Press it down all around until it clicks.',
      'Take the back cover off the monitor, put its battery in and close it again. Slide the monitor into the neck, face to the front.',
      'Push the hat on from above. Its feet stand left and right of the air holes, so the monitor can breathe. If it sits loose, stick a small piece of tape inside one foot.',
      'Set him on a hard, flat table and give him a push. If he likes to stop in a wrong place, rub his round bottom on fine sandpaper for a minute. That takes off the steps of the print.',
      'For a new battery take the hat off and pull the monitor out. Small parts and a button cell are not for children under three.',
    ],
    facts: () => [['Size', `${(2 * RUFF).toFixed(0)} mm across, ${high.toFixed(0)} mm high`], ['Pieces', '6 printed, no glue, no screws'], ['Belly', `${n} ${washers ? 'washers' : 'coins'}, about ${(n * coin).toFixed(0)} g`], ['One swing', `${swing.period.toFixed(1)} seconds`], ['His face', `Looks up by ${(ALPHA / DEG - leans).toFixed(0)}°`]] };
}

// Rolling without sliding, solved in small steps: gravity on a centre of mass that hangs `d` below the centre of the ball, and a little friction
const LONG = 8, PUSH = 0.55, FAR = 36, DRAG = 0.95;
function swingOf({ m, d, I }) {
  const g = 9810, dt = 1 / 480, list = new Float32Array(LONG / dt + 2), hold = f => I + m * (R * R + d * d - 2 * R * d * Math.cos(f));
  let f = 0, v = 0; const push = Math.round(PUSH / dt);
  for (let i = 0; i < list.length; i++) {
    if (i <= push) { f = FAR * DEG * ease(i / push); v = 0; } else { const a = -(m * g * d * Math.sin(f) + m * R * d * Math.sin(f) * v * v) / hold(f) - DRAG * v; v += a * dt; f += v * dt; }
    list[i] = f * (1 - ease((i * dt - LONG + 1.4) / 1.2));
  }
  const at = t => { const k = Math.min(list.length - 2, Math.max(0, t / dt)), i = Math.floor(k); return { f: list[i] + (list[i + 1] - list[i]) * (k - i) }; };
  return { period: 2 * Math.PI * Math.sqrt(hold(0) / (m * g * d)), motion: { duration: LONG, start: 0, step: 0.01, at, label: t => t < 0.02 || t > LONG - 1.2 ? 'Standing' : t < PUSH ? 'Pushed' : 'Getting up' } };
}
export default { ...pierrot, build: buildPierrot };
