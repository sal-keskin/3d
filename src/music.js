import { Matrix4 } from 'three';
import { Manifold, cyl, box, poly, circle, union, sideY } from './kit.js';
import { facet } from './inlay.js';
import { word, known } from './letters.js';
import { horseHalf, HORSE } from './horse.js';

export const music = {
  id: 'music',
  title: 'Music carousel', tab: 'Music carousel',
  tagline: 'Turn the top by hand and let go: the music box plays and pulls the horses round.',
  colors: [['Roof and base', '#b5304f'], ['Horses and trim', '#f7ecd8']],
  params: [
    { key: 'name', label: 'Text on the sign', text: 18, value: 'Seni Seviyorum', group: 'Shape' },
    { key: 'riders', label: 'Horses', unit: '', min: 3, max: 6, step: 1, value: 6, group: 'Shape' },
    { key: 'waves', label: 'Ups and downs per turn', unit: '', min: 1, max: 4, step: 1, value: 3, group: 'Shape' },
    { key: 'lift', label: 'Bob height', unit: 'mm', min: 6, max: 10, step: 1, value: 8, group: 'Shape' },
    { key: 'boxL', label: 'Length', unit: 'mm', min: 50, max: 57, step: 0.5, value: 55, group: 'Music box: measure yours' },
    { key: 'boxW', label: 'Width', unit: 'mm', min: 44, max: 52, step: 0.5, value: 50, group: 'Music box: measure yours' },
    { key: 'boxH', label: 'Thickness', unit: 'mm', min: 24, max: 38, step: 0.5, value: 32, group: 'Music box: measure yours' },
    { key: 'side', label: 'String comes out of', options: [['narrow', 'Narrow side'], ['wide', 'Wide side']], value: 'narrow', group: 'Music box: measure yours' },
    { key: 'hole', label: 'String hole to nearest flat face', unit: 'mm', min: 4, max: 16, step: 1, value: 7, group: 'Music box: measure yours' },
    { key: 'cord', label: 'String length, fully pulled', unit: 'mm', min: 150, max: 500, step: 10, value: 250, group: 'Music box: measure yours' },
    { key: 'slide', label: 'Gap for moving parts', unit: 'mm', min: 0.1, max: 0.4, step: 0.05, value: 0.2, group: 'Printer fit' },
    { key: 'press', label: 'Gap for tight parts', unit: 'mm', min: 0, max: 0.2, step: 0.05, value: 0.05, group: 'Printer fit' },
  ],
};

const SIDES = 12, STEP = 2 * Math.PI / SIDES, SEC = 1 / Math.cos(STEP / 2);
const AB = 46, WALL = 3, FL = 2.4, DECK = 2.6;                       // base: apothem, wall, floor, deck
const RR = 36, FOOT = 2.4, RAIL = 3, PT = 4;                         // horse circle, foot radius, pole thickness, platform thickness
const POST = 4, HUB = 12.5, DRUM_H = 11, GROOVE = 4.5;               // centre post, middle column apothem, string drum height, its groove
const RP = 5.7, CORD = 0.8;                                          // string radius on the pulley, string half thickness
const AP = 47, RC = AP * SEC, TENT = 19, CUP = 9;                    // roof apothem, corner radius, tent height, cupola radius
const BEND = 1.3, MU = 0.3;                                          // friction losses at the string hole and pulley; plastic on plastic

export function musicDims(p) {
  const zb = FL + p.boxH + 1.4, zd = zb + DECK, zP = zd + p.lift + 10, hmin = zP - p.lift - 3.5;   // deck underside, deck, platform, lowest track
  const h = a => hmin + p.lift / 2 * (1 + Math.cos(p.waves * a));
  const footZ = a => { let z = 0; for (let i = -12; i <= 12; i++) { const u = i / 12 * FOOT; z = Math.max(z, h(a + u / RR) + Math.sqrt(FOOT * FOOT - u * u)); } return z - FOOT; };
  const seat = zP + PT + 1.2, zC = seat + p.lift + HORSE.top + 2.4;                                   // lowest hooves, roof underside
  // String drive: drum sized for three turns of the free string, a pulley in the plane that holds both the string hole and the drum's edge
  const rd = Math.min(14, Math.max(9, (p.cord - 20) / (6 * Math.PI) - CORD)), re = rd + CORD, turns = (p.cord - 20) / (2 * Math.PI * re);
  const ey = (p.side === 'wide' ? p.boxW : p.boxL) / 2, dx = -re / ey, dy = Math.sqrt(1 - dx * dx);
  const t = -ey * dy + Math.sqrt(ey * ey * dy * dy - ey * ey + 30.7 ** 2), along = u => [dx * u, ey + dy * u];   // t: string rises just inside the track wall
  const zG = zP - DRUM_H + GROOVE, zE = FL + p.boxH - p.hole;
  return { zb, zd, zP, hmin, h, footZ, seat, zC, rail: zC + 3 - hmin, drum: p.lift + 5.5, rd, re, turns, ey, dx, dy, t, along, pulley: along(t - RP), zp: zG - RP, zG, zE, shoulder: DRUM_H, R: RC + 1.9 };
}

const wedge = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const ngon = (n, r, turn = 0) => poly(Array.from({ length: n }, (_, i) => wedge(r, turn + i * 2 * Math.PI / n)));
const add2 = list => list.reduce((a, b) => a.add(b));
const rect = (x0, x1, y0, y1) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
const ringOf = (n, shape, turn = 0) => Array.from({ length: n }, (_, i) => shape.rotate(turn + i * 360 / n));
const around = (n, solid, turn = 0) => union(Array.from({ length: n }, (_, i) => solid.rotate(0, 0, turn + i * 360 / n)));
const pair = s => s.add(s.mirror([1, 0]));                            // a shape and its mirror image
const line = (pts, w) => add2(pts.slice(1).map((q, i) => circle(w / 2).translate(...pts[i]).add(circle(w / 2).translate(...q)).hull()));
const heart = s => poly(Array.from({ length: 36 }, (_, i) => { const t = i * Math.PI / 18; return [s * Math.sin(t) ** 3, s / 16 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) + s * 0.1]; }));
const scroll = (r, from, turns, w) => line(Array.from({ length: 19 }, (_, i) => wedge(r * (1 - 0.8 * i / 18), from + turns * 2 * Math.PI * i / 18)), w);
const arch = (w, h, rise) => poly([[-w, 0], [w, 0], ...Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [w * Math.cos(u * Math.PI), h - rise + rise * Math.sin(u * Math.PI) ** 0.8]; })]);
const grille = (w, h, gap, bar) => { const b = []; for (let c = -Math.ceil(h / gap); c <= Math.ceil((2 * w + h) / gap); c++) for (const s of [1, -1]) b.push(line([[s * (-w + c * gap - h), -1], [s * (-w + c * gap + 2), h + 1]], bar)); return add2(b); };
const ngonZ = (r0, r1, h, z) => Manifold.cylinder(h, r0, r1, SIDES).rotate(0, 0, 15).translate(0, 0, z);   // twelve-sided, a flat face to the front

// Openwork panels: a frame that holds the motif. Everything is at least two print lines wide.
const frame = (shape, w) => shape.subtract(shape.offset(-w, 'Round', 2, 24));
function notesPanel(w, h) {                                           // five staff lines with a pair of notes
  const shape = arch(w, h, 7), y0 = 6, gap = 2.9, wave = x => 0.7 * Math.sin(x / w * 3);
  const staff = Array.from({ length: 5 }, (_, i) => line(Array.from({ length: 9 }, (_, k) => { const x = -w + k * w / 4; return [x, y0 + i * gap + wave(x)]; }), 0.9));
  const dot = circle(1).scale([2, 1.5]).rotate(20), notes = [dot.translate(-3.6, y0 + 1), dot.translate(3, y0 + 3), rect(-2.6, -1.6, y0 + 1, y0 + 11.4), rect(4, 5, y0 + 3, y0 + 13.4), poly([[-2.6, y0 + 9.4], [-2.6, y0 + 12], [5, y0 + 14], [5, y0 + 11.4]])];
  return { shape, plate: frame(shape, 1.5).add(add2([...staff, ...notes])).intersect(shape).add(heart(2.6).translate(0, h - 3.6)).subtract(circle(0.6).translate(0, h - 3.6)) };
}
function heartPanel(w, h, s, y) {                                     // a heart window in a trellis
  const shape = h > 20 ? arch(w, h, 7) : arch(w, h, 3.5);
  return { shape, plate: frame(shape, 1.5).add(grille(w, h, 3.9, 0.9).subtract(heart(s + 0.6).translate(0, y))).add(heart(s + 1.3).translate(0, y)).intersect(shape).subtract(heart(s).translate(0, y)) };
}

export function buildMusic(p) {
  const d = musicDims(p), { zb, zd, zP, zC, drum } = d, g = p.slide;
  const dir = a => [Math.cos(a), Math.sin(a), 0], across = a => [-Math.sin(a), Math.cos(a), 0], face = k => k * STEP;   // face k looks towards k * 30 degrees; face 9 is the front, face 3 the back

  // Base: a twelve-sided drum that holds the music box. Openwork panels cover its sound windows ---------------------------------
  const PW = 8.6, tall = zb - 5.6, SIGN = 17, low = zb - SIGN - 5.6;
  const panels = [['notes', notesPanel(PW, tall)], ['hearts', heartPanel(PW, tall, 3.9, tall * 0.56)], ['low', heartPanel(PW, low, Math.min(3.4, low / 2 - 3), low / 2 - 0.4)]];
  const which = k => k >= 8 && k <= 10 ? 2 : k & 1 ? 1 : 0;
  const spots = Array.from({ length: SIDES }, (_, k) => { const a = face(k), n = which(k); return { a, n, ...facet([AB * Math.cos(a), AB * Math.sin(a), n === 2 ? SIGN + 3 : 3.2], across(a), [0, 0, 1], dir(a)) }; });
  const plinth = add2([circle(48.6), ...ringOf(36, circle(2.7).translate(47.9, 0), 5), circle(3).translate(-37, -AB - 10).add(circle(3).translate(37, -AB - 10)).add(circle(12)).hull()]);
  const bx = p.side === 'wide' ? p.boxL / 2 : p.boxW / 2, by = d.ey, nestIn = rect(-bx - 0.4, bx + 0.4, -by - 0.4, by + 0.4);
  const nest = nestIn.offset(1.6, 'Miter', 2).subtract(nestIn).intersect(add2([1, -1].flatMap(i => [1, -1].map(j => rect(-7, 7, -7, 7).translate(i * bx, j * by)))));
  const vents = add2([circle(3), ...ringOf(6, heart(5.2).rotate(-90).translate(13.5, 0)), ...ringOf(12, circle(2.2).translate(25, 0), 15)]);
  const ny = -AB - 12, lean = 0.24, sign = (x0, x1, t0, t1) => { const at = (t, z) => [ny + t + z * lean, z]; return Manifold.hull([[x0, t0], [x1, t0], [x0, t1], [x1, t1]].flatMap(([x, t]) => [0, SIGN].map(z => [x, ...at(t, z)]))); };
  let base = union([
    plinth.subtract(vents).extrude(FL), ngon(SIDES, AB * SEC, STEP / 2).subtract(ngon(SIDES, (AB - WALL) * SEC, STEP / 2)).extrude(zb),
    ngon(SIDES, AB * SEC, STEP / 2).subtract(ngon(SIDES, (AB - 1.3) * SEC, STEP / 2)).extrude(DECK).translate(0, 0, zb - 0.01),
    ngonZ(AB * SEC + 1.2, AB * SEC, 1.4, FL - 0.01).subtract(cyl(20, AB - WALL)),
    ngonZ(AB * SEC, AB * SEC + 1.2, 1.2, zd - 2.2).add(ngonZ(AB * SEC + 1.2, AB * SEC + 1.2, 1, zd - 1.01)).subtract(ngonZ((AB - 1.3) * SEC, (AB - 1.3) * SEC, 9, zd - 4)),
    around(SIDES, union([cyl(zd - 1, 1.9), cyl(4.4, 2.9, 2), Manifold.cylinder(2, 1.9, 2.9, 24).translate(0, 0, zd - 5), cyl(3, 2.9).translate(0, 0, zd - 3.01), Manifold.sphere(2.1, 24).translate(0, 0, zd + 1.1)]).translate(AB * SEC + 0.3, 0, 0), 15),
    nest.extrude(14),
    sign(-37, 37, 0, 4), ...[-24, 24].map(x => Manifold.hull([box(x - 1.2, x + 1.2, ny + 5, -AB + 4, 0, 1), box(x - 1.2, x + 1.2, ny + 6, -AB + 4, SIGN - 7, SIGN - 6)])), ...[-37, 37].map(x => cyl(SIGN + 1, 3, 2.4).add(Manifold.sphere(2.9, 32).translate(0, 0, SIGN + 2.6)).translate(x, ny + 4.6, 0)),
  ]);
  const windows = spots.map(s => { const h = (s.n === 2 ? low : tall) - 1.7, w = PW - 1.7, gable = poly([[-w, 1.7], [w, 1.7], [w, h - w], [0, h], [-w, h - w]]);   // a gable prints without sagging
    return gable.extrude(12).translate(0, 0, -11).transform(s.place.elements); });
  base = base.subtract(union(windows)).subtract(union(spots.map(s => s.pocket(panels[s.n][1].shape))));

  // Name sign: raised letters of the first colour come up through the second colour ----------------------------------------------
  const NW = 33.4, NH = 13.6, mid = [0, NH / 2], NB = 1;
  const label = known(p.name || '').trim(), letters = (label && word(label, 58, 10.6, 11.5)) || heart(5);
  const solidWord = add2(letters.toPolygons().map(q => poly(q)));                 // letters without their holes, so no loose islands
  const badge = rect(-NW, NW, 0, NH).subtract(add2([-1, 1].flatMap(i => [0, NH].map(y => circle(2.2).translate(i * NW, y)))));
  const signAt = facet([0, ny + 1.6 * lean, 1.6], [1, 0, 0], [0, lean, 1], [0, -1, lean]);
  const signPocket = badge.offset(0.15, 'Miter', 2).extrude(8).translate(0, 0, -1.9 + 0.9).transform(signAt.place.elements);
  base = base.subtract(signPocket);
  const signPlace = z => signAt.place.clone().multiply(new Matrix4().makeTranslation(0, 0, z));
  const nameBack = badge.extrude(NB).add(letters.translate(...mid).extrude(NB + 1.7)), tiny = pair(heart(1.5).translate(NW - 2.6, NH / 2 - 0.2));
  const nameFront = badge.subtract(solidWord.offset(0.2, 'Round', 2, 16).translate(...mid)).subtract(tiny).decompose().sort((a, b) => b.area() - a.area())[0].extrude(1.2);

  // Deck: lid of the music chamber with the wavy track, a gallery, the centre post and the pulley ------------------------------------
  const N = 288, wall = poly(Array.from({ length: N }, (_, i) => wedge(38.6, i * 2 * Math.PI / N))).subtract(circle(33.4));
  const track = wall.extrude(1).warp(v => { v[2] = v[2] > 0.5 ? d.h(Math.atan2(v[1], v[0])) - zd : -1; });
  const top = p.lift + 6.6, gate = poly([[-4.2, 1.4], [4.2, 1.4], [4.2, top - 6.4], [2.6, top - 3.6], [0, top - 2.2], [-2.6, top - 3.6], [-4.2, top - 6.4]]);
  const gallery = union([circle(42.6).subtract(circle(41)).extrude(top), circle(43.3).subtract(circle(40.8)).extrude(1).translate(0, 0, top - 0.01), around(24, cyl(top + 0.4, 1).translate(42.4, 0, 0), 7.5)]).subtract(around(24, sideY(gate, 38, 46).rotate(0, 0, -90)));
  const turnTo = Math.atan2(d.dy, d.dx) * 180 / Math.PI;      // local frame of the pulley: x along the string plane, outwards
  const local = m => m.rotate(0, 0, turnTo).translate(d.pulley[0], d.pulley[1], 0), hz = d.zp - zd;
  const cheeks = union([1, -1].map(s => box(-4, 4, s > 0 ? 3.1 : -6.1, s > 0 ? 6.1 : -3.1, -0.5, hz + 3.2))).subtract(sideY(circle(1.7).add(rect(-1.7, 1.7, 0, 20)).translate(0, hz), -5.3, 5.3));
  let deck = union([ngon(SIDES, (AB - 1.5) * SEC, STEP / 2).subtract(add2(ringOf(SIDES, circle(3.2).translate(AB * SEC + 0.3, 0), 15))).extrude(DECK).translate(0, 0, -DECK), track, gallery, cyl(zP - DRUM_H - zd, 6.4), cyl(zP + 26 - zd, POST).subtract(cyl(2, 9).subtract(cyl(2, POST, POST - 0.8)).translate(0, 0, zP + 24.6 - zd)), local(cheeks)])
    .subtract(local(box(-7.4, RP + 1.6, -3.1, 3.1, -DECK - 1, 0.01)))
    .subtract(add2([...ringOf(6, circle(2.2).translate(11.5, 0), 30), ...ringOf(9, circle(2.4).translate(23, 0), 150).slice(0, 7)]).extrude(DECK + 2).translate(0, 0, -DECK - 1));
  deck = deck.translate(0, 0, zd);

  // String drum and pulley -------------------------------------------------------------------------------------------------------------
  const rd = d.rd, rf = rd + 4, pegR = (POST + rd) / 2 + 0.2;
  const spool = poly([[0, 0], [rf, 0], [rf, 1], [rd, 3], [rd, 6], [rf, 10], [rf, DRUM_H], [0, DRUM_H]]).revolve(96)
    .add(around(3, cyl(3, 1.6).translate(pegR, 0, DRUM_H - 0.01))).subtract(cyl(30, POST + g + 0.05).translate(0, 0, -1))
    .subtract(Manifold.hull([cyl(0.1, 1.2).translate(rd + 1.5, 0, 3.4), cyl(0.1, 1.2).translate(rd + 0.6, 0, -1)]));
  const pulley = poly([[0, 0], [6.6, 0], [6.6, 0.8], [RP - CORD, 2], [RP - CORD, 3.2], [6.6, 4.9], [6.6, 5.7], [0, 5.7]]).revolve(64).subtract(cyl(9, 1.5 + g + 0.05).translate(0, 0, -1));
  const pin = sideY(circle(1.5), 0, 10.2).trimByPlane([0, 0, 1], -1.25);

  // Platform: pearl edge, petal floor and a six-sided middle with openwork mirrors ----------------------------------------------------------
  const poles = (w, t) => add2(ringOf(p.riders, rect(RR - t / 2, RR + t / 2, -w / 2, w / 2), -90));
  const hexes = Math.PI / 6, hex = a => ngon(6, a / Math.cos(hexes), hexes), height = zC - 0.2 - zP;
  const petal = (r0, r1, w) => { const s = []; for (let i = 0; i <= 10; i++) { const u = i / 10; s.push([r0 + (r1 - r0) * u, w * Math.sin(Math.PI * u) ** 0.75]); } return poly([...s, ...s.slice(1, -1).reverse().map(([x, y]) => [x, -y])]); };
  const floor = add2([...ringOf(24, petal(17.6, 31, 2.2)), ...ringOf(24, petal(26, 41.2, 2.5), 7.5), ...ringOf(24, circle(0.9).translate(41.2, 0))]);
  const slab = (a, b, z0, z1) => Manifold.hull([hex(a).extrude(0.01).translate(0, 0, z0), hex(b).extrude(0.01).translate(0, 0, z1 - 0.01)]);
  const ribbon = [0, 1, 2, 3, 4, 5].map(i => cyl(height, 1.6).translate(HUB / Math.cos(hexes), 0, 0).rotate(0, 0, 30 + i * 60));
  let platform = union([circle(43.6).extrude(PT), circle(44.4).extrude(1.2), around(60, union([cyl(1.4, 1.15), cyl(1.2, 1.15, 0.5).translate(0, 0, 1.39)]).translate(44, 0, PT - 2.6)), circle(43.6).subtract(circle(42.4)).extrude(PT + 0.6),
    hex(HUB).extrude(height), slab(HUB + 2.2, HUB + 2.2, PT - 0.1, PT + 1), slab(HUB + 2.2, HUB, PT + 1, PT + 2.6), slab(HUB, HUB + 2.2, height - 3.6, height - 1.4), slab(HUB + 2.2, HUB + 2.2, height - 1.4, height), ...ribbon, hex(7).extrude(height + 8)])
    .subtract(floor.extrude(2).translate(0, 0, PT - 0.4));
  const MW = 5, mh = height - PT - 7.4, mirror = arch(MW, mh, 5), mirrorAt = Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return facet([HUB * Math.cos(a), HUB * Math.sin(a), PT + 3.2], across(a), [0, 0, 1], dir(a)); });
  const gems = []; for (let y = 5.4, i = 0; y < mh - 5.4; y += 5.2, i++) gems.push(i & 1 ? pair(ngon(4, 1.5).scale([0.8, 1.35]).translate(1.7, y)) : heart(2.5).translate(0, y));
  const mirrorPlate = mirror.subtract(add2([...gems, circle(1).translate(0, mh - 2.6), pair(circle(0.75).translate(3.1, 1.7)), circle(0.75).translate(0, 1.7)]));
  platform = platform.subtract(union(mirrorAt.map(m => m.pocket(mirror)))).subtract(poles(2 * FOOT + 2 * g, RAIL + 2 * g).extrude(20).translate(0, 0, -1)).subtract(cyl(height + 20, POST + g + 0.05).translate(0, 0, -1))
    .subtract(around(3, cyl(3.4, 1.6 + g).translate(pegR, 0, -0.01)));

  // Roof: crested boards, a striped tent, a little domed cupola and a heart on top ----------------------------------------------------------------
  const ap0 = AP - 0.6, ap1 = CUP * Math.cos(STEP / 2), run = ap0 - ap1, len = Math.hypot(run, TENT), side = 2 * AP * Math.tan(STEP / 2);
  const boardAt = Array.from({ length: SIDES }, (_, k) => { const a = face(k); return facet([AP * Math.cos(a), AP * Math.sin(a), 3.4], across(a), [0, 0, 1], dir(a)); });
  const goreAt = Array.from({ length: SIDES / 2 }, (_, k) => { const a = face(2 * k + 1), [x, y] = dir(a); return facet([ap0 * x, ap0 * y, drum], across(a), [-run * x, -run * y, TENT], [TENT * x, TENT * y, run]); });
  const bh = drum - 3.4, crest = u => bh - 2.2 + 7.4 * Math.cos(u * Math.PI / 2) ** 2.2 + 1.1 * Math.cos(u * Math.PI * 3) ** 2 * (1 - Math.abs(u));
  const board = poly([[-10.1, 0], [10.1, 0], ...Array.from({ length: 41 }, (_, i) => { const u = 1 - i / 20; return [10.1 * u, crest(u)]; })]);
  const curls = pair(add2([scroll(2.5, Math.PI * 0.95, -1.15, 0.85).translate(6.4, bh * 0.45), line([[3.6, 1.6], [5.4, 1.3], [8.6, 1.3]], 0.8)]));
  const boardPlate = board.subtract(add2([heart(2.9).translate(0, bh * 0.62), circle(0.8).translate(0, bh + 2.6), pair(circle(0.55).translate(1.8, bh + 1.4)), curls]));
  const wide = v => (ap0 - v * run / len) * Math.tan(STEP / 2) - 1.3, v0 = 6.6, v1 = len - 2.4;
  const gore = poly([[-wide(v0), v0], [wide(v0), v0], [wide(v1), v1], [-wide(v1), v1]]);
  const gorePlate = gore.subtract(add2([heart(3.7).translate(0, 14.4), pair(scroll(2.1, Math.PI * 0.9, -1.1, 0.8).translate(4.9, 10.2)), pair(circle(0.75).translate(4.6, 16.4)), ngon(4, 1.5).scale([0.8, 1.4]).translate(0, 21.4), heart(1.8).translate(0, 26.4), ngon(4, 1.1).scale([0.8, 1.4]).translate(0, 30.6), ...[-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6].map(x => circle(0.65).translate(x, 8))]));
  const lobes = add2([-2, -1, 0, 1].map(i => poly([[-1.75, -1], [1.75, -1], ...Array.from({ length: 9 }, (_, k) => { const u = 1 - k / 4; return [1.75 * u, 2.5 * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 1.5))]; })]).translate((i + 0.5) * side / 5, 0)));
  const band = (z, out) => ngonZ(RC, RC + out, out, z).add(ngonZ(RC + out, RC + out, 0.7, z + out - 0.01)), zt = drum + TENT;
  const ridge = Manifold.hull([box(RC - 1.6, RC - 0.3, -0.65, 0.65, drum - 0.5, drum + 0.5), box(CUP - 0.6, CUP + 0.4, -0.5, 0.5, zt - 0.2, zt + 0.4)]);
  const dome = poly([[0, 0], [6.2, 0], [6.2, 5.4], [7.6, 6.8], [7.6, 7.6], [6.4, 7.6], [7.1, 8.6], [7.5, 9.8], [7.4, 11.2], [6.6, 12.8], [5.2, 14.4], [3.6, 15.8], [2.6, 17], [2.3, 18.4], [0, 18.4]]).revolve(72);
  const niche = sideY(arch(1.15, 4.4, 1.4).translate(0, 0.7), 5.4, 9).rotate(0, 0, -90), pearls = around(12, cyl(1.4, 1.1).add(cyl(0.9, 1.1, 0.4).translate(0, 0, 1.39)).translate(CUP - 1.5, 0, 0));
  const ribs = around(12, Manifold.hull([box(6, 7.5, -0.35, 0.35, 8.6, 9), box(6, 7.85, -0.35, 0.35, 9.6, 10.6), box(4, 5.5, -0.3, 0.3, 14.2, 14.5)]));
  const roof = union([ngon(SIDES, RC, STEP / 2).extrude(drum), band(1.9 + 0.9, 0.7), ngonZ(RC - 0.6, CUP, TENT, drum - 0.01), around(SIDES, ridge, 15),
    around(SIDES, union([cyl(drum + 1, 1.85), Manifold.sphere(2.2, 24).translate(0, 0, drum + 2.4), cyl(1.4, 2.4, 1.85).translate(0, 0, 0)]).translate(RC, 0, 0), 15),
    cyl(1.6, CUP + 0.6).translate(0, 0, zt - 0.6), pearls.translate(0, 0, zt + 0.98), dome.add(ribs).translate(0, 0, zt + 0.9).subtract(around(8, niche).translate(0, 0, zt + 0.9))])
    .subtract(around(SIDES, sideY(lobes, AP - 2.4, AP + 5).rotate(0, 0, -90)))
    .subtract(union([...boardAt.map(m => m.pocket(board)), ...goreAt.map(m => m.pocket(gore))]))
    .subtract(poles(RAIL + 2 * g, RAIL + 2 * g).extrude(p.lift + 4.4).translate(0, 0, -0.001)).subtract(hex(7 + g).extrude(9).translate(0, 0, -0.001))
    .subtract(box(-1.15, 1.15, -0.95, 0.95, zt + 13, zt + 30));
  const finial = add2([heart(5.6).translate(0, 11.4), rect(-1, 1, 0, 8)]).subtract(heart(3).translate(0, 11.8)).extrude(1.7);

  // Horses and poles -------------------------------------------------------------------------------------------------------------------------------
  const cloth = poly([[-4.6, 5.4], [4.4, 5.4], [5, 1.6], [4.4, 0.2], [3, -0.7], [1.6, 0], [0, -1], [-1.6, 0], [-3, -0.7], [-4.4, 0.2], [-5, 1.6]].map(([x, y]) => [x - 0.4, y])).offset(-0.4, 'Round', 2, 16).offset(0.4, 'Round', 2, 16);
  const clothPlate = cloth.subtract(heart(1.75).translate(-0.4, 2.7)).subtract(add2([-3.6, 2.8].map(x => circle(0.5).translate(x, 1.3))));
  const clothAt = facet([0, 9.4, HORSE.flat], [1, 0, 0], [0, 1, 0], [0, 0, 1]), q = RAIL / 2 + p.press;
  const half = s => horseHalf(s, q).subtract(clothAt.pocket(cloth));
  const right = half('right'), left = half('left').mirror([1, 0, 0]);          // bed positions: the left half faces the other way
  const up = d.seat - d.hmin + HORSE.belly - 0.6, grooves = [];
  for (let y = d.seat - d.hmin + HORSE.back + 1.6; y < d.rail - 2; y += 2.4) { grooves.push(poly([[1.6, y - 0.9], [1.6, y + 0.9], [1, y]])); grooves.push(poly([[-1.6, y + 0.3], [-1.6, y + 2.1], [-1, y + 1.2]])); }
  const pole = circle(FOOT).translate(0, FOOT).add(poly([[-FOOT, FOOT], [FOOT, FOOT], [FOOT, up - 0.9], [1.5, up], [1.5, d.rail - 0.8], [0.8, d.rail], [-0.8, d.rail], [-1.5, d.rail - 0.8], [-1.5, up], [-FOOT, up - 0.9]])).subtract(add2(grooves)).extrude(RAIL);

  // Spare pull handle, for using the music box on its own
  const handle = heart(13).subtract(heart(8.6).translate(0, 0.4)).add(circle(3.4).translate(0, 11)).subtract(circle(1.3).translate(0, 11.4)).extrude(3);

  const same = m => m, count = n => spots.filter(s => s.n === n).length, flatPlate = 'Glue into its pocket';
  const parts = [
    { id: 'roof', name: 'Roof', qty: 1, color: 'a', solid: roof, print: same },
    { id: 'base', name: 'Base for the music box', qty: 1, color: 'a', solid: base, print: same },
    { id: 'deck', name: 'Deck with wavy track', qty: 1, color: 'a', solid: deck, print: same },
    { id: 'drum', name: 'String drum', qty: 1, color: 'a', solid: spool, print: same },
    { id: 'pulley', name: 'Pulley', qty: 1, color: 'a', solid: pulley, print: same },
    { id: 'pin', name: 'Pulley pin', qty: 1, color: 'a', solid: pin, print: same, note: 'Use a brim' },
    { id: 'mirror', name: 'Mirror panel', qty: 6, color: 'a', solid: mirrorPlate.extrude(1.2), print: same, note: flatPlate },
    { id: 'saddle', name: 'Saddle cloth', qty: 2 * p.riders, color: 'a', solid: clothPlate.extrude(1.2), print: same, note: flatPlate },
    { id: 'letters', name: 'Sign letters', qty: 1, color: 'a', solid: nameBack, print: same, note: 'Goes behind the sign face' },
    { id: 'handle', name: 'Heart pull handle', qty: 1, color: 'a', solid: handle, print: same, note: 'Spare: see the last step' },
    { id: 'platform', name: 'Platform', qty: 1, color: 'b', solid: platform, print: same },
    { id: 'horse-left', name: 'Horse, left half', qty: p.riders, color: 'b', solid: left, print: same },
    { id: 'horse-right', name: 'Horse, right half', qty: p.riders, color: 'b', solid: right, print: same },
    { id: 'pole', name: 'Horse pole', qty: p.riders, color: 'a', solid: pole, print: same, note: 'Prints lying flat; use a brim' },
    ...panels.map(([n, q], i) => ({ id: `panel-${n}`, name: ['Music panel', 'Heart panel', 'Small heart panel'][i], qty: count(i), color: 'b', solid: q.plate.extrude(1.2), print: same, note: flatPlate })),
    { id: 'sign', name: 'Sign face', qty: 1, color: 'b', solid: nameFront, print: same, note: flatPlate },
    { id: 'board', name: 'Roof board', qty: SIDES, color: 'b', solid: boardPlate.extrude(1.2), print: same, note: flatPlate },
    { id: 'stripe', name: 'Tent stripe', qty: SIDES / 2, color: 'b', solid: gorePlate.extrude(1.2), print: same, note: flatPlate },
    { id: 'finial', name: 'Heart for the top', qty: 1, color: 'b', solid: finial, print: same },
  ];

  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
  const rx = a => new Matrix4().makeRotationX(a), rz = a => new Matrix4().makeRotationZ(a);
  const mul = (...m) => m.reduce((a, b) => a.multiply(b), new Matrix4());
  const spin = z => s => mul(T(0, 0, z), rz(s.a)), turnBase = Math.atan2(d.dy, d.dx);
  const out = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z], pulleyAt = mul(T(...d.pulley, d.zp), rz(turnBase), rx(Math.PI / 2));
  const lid = spin(zC), stage = spin(zP), away = { deck: 34, drum: 58, stage: 86, horse: 118, roof: 158 };
  const inst = [
    { part: 'base', at: () => T(0, 0, 0), away: [0, 0, 0], shell: true },
    ...spots.map(s => ({ part: `panel-${panels[s.n][0]}`, at: () => s.place, away: out(s.a, 16, 0), shell: true })),
    { part: 'letters', at: () => signPlace(-1), away: [0, -14, 0], shell: true },
    { part: 'sign', at: () => signPlace(0), away: [0, -24, 0], shell: true },
    { part: 'deck', at: () => T(0, 0, 0), away: [0, 0, away.deck] },
    { part: 'pulley', at: () => mul(pulleyAt, T(0, 0, -2.85)), away: [0, 0, away.deck + 18] },
    { part: 'pin', at: () => mul(T(...d.pulley, d.zp - 0.15), rz(turnBase), T(0, -5.1, 0)), away: [0, 0, away.deck + 30] },
    { part: 'drum', at: spin(zP - DRUM_H), away: [0, 0, away.drum] },
    { part: 'platform', at: stage, away: [0, 0, away.stage], shell: true },
    { part: 'roof', at: lid, away: [0, 0, away.roof], shell: true },
    { part: 'finial', at: s => mul(lid(s), T(0, 0.85, zt + 13.2), rx(Math.PI / 2)), away: [0, 0, away.roof + 16], shell: true },
    ...mirrorAt.map((m, i) => ({ part: 'mirror', at: s => mul(stage(s), m.place), away: out(i * Math.PI / 3, 14, away.stage), shell: true })),
    ...boardAt.map((m, k) => ({ part: 'board', at: s => mul(lid(s), m.place), away: out(face(k), 14, away.roof), shell: true })),
    ...goreAt.map((m, k) => ({ part: 'stripe', at: s => mul(lid(s), m.place), away: out(face(2 * k + 1), 9, away.roof + 12), shell: true })),
  ];
  for (let i = 0; i < p.riders; i++) {
    const a = -Math.PI / 2 + i * 2 * Math.PI / p.riders, seat = s => mul(rz(s.a + a), T(RR, 0, d.footZ(s.a + a)), rz(Math.PI / 2));   // x along the direction of travel, y towards the middle
    const ride = d.seat - d.hmin;
    inst.push({ part: 'pole', at: s => mul(seat(s), T(0, RAIL / 2, 0), rx(Math.PI / 2)), away: [0, 0, away.horse] });
    const L = s => mul(seat(s), T(0, 0, ride), rx(Math.PI / 2));
    inst.push({ part: 'horse-right', at: L, away: [...out(a, 9, away.horse)] });
    inst.push({ part: 'saddle', at: s => mul(L(s), clothAt.place), away: [...out(a, 16, away.horse)] });
    const flip = s => mul(L(s), new Matrix4().makeRotationY(Math.PI));
    inst.push({ part: 'horse-left', at: flip, away: [...out(a, -9, away.horse)] });
    inst.push({ part: 'saddle', at: s => mul(L(s), new Matrix4().makeScale(1, 1, -1), clothAt.place), away: [...out(a, -16, away.horse)] });
  }

  // Bought: the music box and its string, led over the pulley to the drum -------------------------------------------------------------------------
  const E = (u, z) => [...d.along(u), z], path = [[0, d.ey - 3, d.zE], [0, d.ey, d.zE]], cu = d.t - RP;
  const first = Math.atan2(d.zE - d.zp, -cu) + Math.acos(RP / Math.hypot(cu, d.zE - d.zp));                          // where the string first touches the pulley
  for (let i = 0; i <= 12; i++) { const a = first + (Math.PI / 2 - first) * i / 12; path.push(E(cu + RP * Math.cos(a), d.zp + RP * Math.sin(a))); }
  path.push(E(-d.ey * d.dy, d.zG));
  const size = p.side === 'wide' ? [p.boxL, p.boxW, p.boxH] : [p.boxW, p.boxL, p.boxH], turns = d.turns, A = turns * 2 * Math.PI;
  const bought = [
    { kind: 'musicbox', size, at: () => T(0, 0, FL), away: [0, 0, 17] },
    { kind: 'cord', path, r: CORD * 0.9, at: () => T(0, 0, 0), away: [0, 0, 34], together: true },
    { kind: 'ring', r: d.re, tube: CORD * 0.9, at: () => mul(T(0, 0, d.zG), rx(Math.PI / 2)), away: [0, 0, away.drum], cord: true },
  ];
  const shopping = [
    { name: '1 pull-string music box, no battery', detail: `${p.boxL} × ${p.boxW} × ${p.boxH} mm. Ask the seller which melody it plays`, tr: 'ipli müzik kutusu pilsiz', grams: 60 },
    { name: 'Super glue', detail: 'For the panels, saddles and horses. Keep it off everything that turns', tr: 'japon yapıştırıcısı', grams: 0 },
    { name: 'Double-sided tape', detail: 'One small piece under the music box so it does not rattle', tr: 'çift taraflı bant', grams: 0 },
  ];
  const steps = [
    'Test the music box before you print. Pull its string, tie on something of about 200 g, such as a phone, and let go. If it lifts that while it plays, it can turn the carousel with plenty to spare. If not, use it as in the last step.',
    'Measure the music box and the fully pulled string, and enter the sizes above. Then print.',
    'Glue the base panels, mirrors, roof boards and tent stripes into their pockets. Try each one dry first. For the sign, glue in the letters first, then press the light face over them.',
    'Tape the music box into the base with the string towards the back and its hole near the top.',
    'Clip a clothes peg onto the string close to the box so it cannot slip inside, then cut off the white ring. Lead the string up through the slot in the deck and set the deck into the base.',
    'Put the pulley between its two cheeks, string over the top, and drop the pin into the slots from above.',
    'Lead the string through the small hole in the drum, from the groove downwards, and tie a thick knot underneath. Slide the drum onto the post with its three pegs up. Wind any loose string around the drum, then take off the peg.',
    'Lower the platform onto the post so the three pegs go into its holes. It must turn freely.',
    'Slide the poles through the platform slots, round end down. They must drop under their own weight; sand them lightly if they do not.',
    'Glue a left and a right horse half together around each pole, resting on the step, all facing counterclockwise as seen from above. Then glue on the saddle cloths.',
    'Guide the pole tips into the roof, press the roof onto the six-sided column and push the heart into the top.',
    `To play it, turn the roof clockwise by hand for about ${Math.floor(turns)} turns, stop when the string gets tight, and let go. A little candle wax on the wavy track and the post helps.`,
    'If the music box is too weak: leave out the pulley, lead the string out through the heart in the back panel and tie on the heart handle. Pull the heart for the music and turn the carousel by hand.',
  ];
  const f = n => n.toFixed(0), vol = ids => parts.filter(q => !ids || ids.includes(q.id)).reduce((v, q) => v + q.solid.volume() * q.qty, 0);
  const riding = vol(['pole', 'horse-left', 'horse-right', 'saddle']) / vol(), turning = riding + vol(['platform', 'roof', 'drum', 'mirror', 'board', 'stripe', 'finial']) / vol();
  const ease = u => u * u * (3 - 2 * u), motion = { duration: 26, start: 11.2, at: t => ({ a: t < 5 ? -A * ease(t / 5) : t < 6 ? -A : -A * (1 - ease((t - 6) / 20) * 0.35 - (t - 6) / 20 * 0.65) }), label: t => t < 6 ? 'Winding by hand' : 'Music playing' };
  return { parts, inst, bought, shopping, steps, motion, dims: d, inside: true,
    facts: total => {
      const printed = total - 60, pull = MU * (turning * printed * 5.3 + riding * printed * 1.6 * RR) / d.re * BEND;   // friction under the drum and on the wavy track, in grams at the string
      return [
        ['Size', `${f(2 * 50.4)} × ${f(2 * 50.4 + 8.6)} × ${f(zC + zt + 28.6)} mm`],
        ['One winding', `${turns.toFixed(1)} turns of the carousel`],
        ['String must pull', `about ${f(Math.ceil(pull / 10) * 10)} g`],
        ['Horse motion', `${p.lift} mm, ${p.waves} times a turn`],
      ];
    } };
}
