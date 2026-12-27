import { Matrix4 } from 'three';
import { Manifold, cyl, box, poly, circle, union, sideY } from './kit.js';
import { ngon, add2, rect, ringOf, around, pair, line, heart, standingHeart, gothic, hexSlab, scroll } from './shapes.js';
import { facet } from './inlay.js';
import { word, known } from './letters.js';
import { rider, HORSE } from './horse.js';

export const music = {
  id: 'music',
  title: 'Music carousel', tab: 'Music carousel',
  tagline: 'Turn the top by hand and let go: the music box plays and pulls the horses round.',
  colors: [['Roof and base', '#b5304f'], ['Platform and lace', '#f7ecd8']],
  params: [
    { key: 'name', label: 'Text on the sign', text: 18, value: 'Seni Seviyorum', group: 'Shape' },
    { key: 'riders', label: 'Horses', unit: '', min: 3, max: 6, step: 1, value: 6, group: 'Shape' },
    { key: 'waves', label: 'Ups and downs per turn', unit: '', min: 1, max: 4, step: 1, value: 3, group: 'Shape' },
    { key: 'lift', label: 'Bob height', unit: 'mm', min: 6, max: 10, step: 1, value: 8, group: 'Shape' },
    { key: 'stripes', label: 'Roof stripes', options: [['plates', 'Light, glued on'], ['relief', 'Raised, no glue']], value: 'plates', group: 'Shape' },
    { key: 'boxL', label: 'Length', unit: 'mm', min: 50, max: 57, step: 0.5, value: 55, group: 'Music box: measure yours' },
    { key: 'boxW', label: 'Width', unit: 'mm', min: 44, max: 52, step: 0.5, value: 50, group: 'Music box: measure yours' },
    { key: 'boxH', label: 'Thickness', unit: 'mm', min: 24, max: 38, step: 0.5, value: 32, group: 'Music box: measure yours' },
    { key: 'side', label: 'String comes out of', options: [['narrow', 'Narrow side'], ['wide', 'Wide side']], value: 'narrow', group: 'Music box: measure yours' },
    { key: 'hole', label: 'String hole to nearest flat face', unit: 'mm', min: 4, max: 16, step: 1, value: 7, group: 'Music box: measure yours' },
    { key: 'cord', label: 'String length, fully pulled', unit: 'mm', min: 150, max: 500, step: 10, value: 250, group: 'Music box: measure yours' },
    { key: 'slide', label: 'Gap for moving parts', unit: 'mm', min: 0.1, max: 0.5, step: 0.05, value: 0.3, group: 'Printer fit' },
  ],
};

const SIDES = 12, STEP = 2 * Math.PI / SIDES, SEC = 1 / Math.cos(STEP / 2);
const AB = 46, WALL = 3, FL = 2.4, DECK = 2.6;                       // base: apothem, wall, floor, deck
const RR = 36, FOOT = 2.4, RAIL = 3, PT = 4;                         // horse circle, foot radius, pole thickness, platform thickness
const POST = 4, HUB = 10.6, SLEEVE = 1.5, DRUM_H = 11, GROOVE = 4.5; // centre post, middle column apothem, its cover, string drum height, its groove
const RP = 5.7, CORD = 0.8;                                          // string radius on the guide, string half thickness
const AP = 46, RC = AP * SEC, TENT = 19, CUP = 9, RING = 1.5;        // roof apothem, corner radius, tent height, cupola radius, wall of the roof ring
const BEND = 2, MU = 0.3;                                            // friction at the string hole and over the fixed guide; plastic on plastic

export function musicDims(p) {
  const zb = FL + p.boxH + 1.4, zd = zb + DECK, zP = zd + p.lift + 10, hmin = zP - p.lift - 3.5;   // deck underside, deck, platform, lowest track
  const h = a => hmin + p.lift / 2 * (1 + Math.cos(p.waves * a));
  const footZ = a => { let z = 0; for (let i = -12; i <= 12; i++) { const u = i / 12 * FOOT; z = Math.max(z, h(a + u / RR) + Math.sqrt(FOOT * FOOT - u * u)); } return z - FOOT; };
  const seat = zP + PT + 1.2, zC = seat + p.lift + HORSE.top + 2.4;                                   // lowest hooves, roof underside
  // String drive: drum sized for three turns of the free string, and a guide in the plane that holds both the string hole and the drum's edge
  const rd = Math.min(14, Math.max(9, (p.cord - 20) / (6 * Math.PI) - CORD)), re = rd + CORD, turns = (p.cord - 20) / (2 * Math.PI * re);
  const ey = (p.side === 'wide' ? p.boxW : p.boxL) / 2, dx = -re / ey, dy = Math.sqrt(1 - dx * dx);
  const out = r => -ey * dy + Math.sqrt(ey * ey * dy * dy - ey * ey + r * r), along = u => [dx * u, ey + dy * u];         // distance along the string's plane at which it is r from the centre
  const t = Math.min(out(30.7), Math.max(3.4, out(rd + 6.6) + RP + 6.8));                                                 // the string rises here: clear of the drum, inside the track wall
  const zG = zP - DRUM_H + GROOVE, zE = FL + p.boxH - p.hole;
  return { zb, zd, zP, hmin, h, footZ, seat, zC, rail: zC + 3 - hmin, drum: p.lift + 5.5, rd, re, turns, ey, dx, dy, t, along, guide: along(t - RP), zp: zG - RP, zG, zE };
}

const ngonZ = (a0, a1, h, z) => Manifold.cylinder(h, a0 * SEC, a1 * SEC, SIDES).rotate(0, 0, 15).translate(0, 0, z);   // twelve-sided, measured across the flats, a flat face to the front
const tube = (inner, outer, z0, z1) => ngonZ(outer, outer, z1 - z0, z0).subtract(ngonZ(inner, inner, z1 - z0 + 2, z0 - 1));
const trellis = (w, h, gap, bar, slope) => { const b = [], run = h / slope; for (let c = -w - run - gap; c < w + run + gap; c += gap) for (const s of [1, -1]) b.push(line([[s * c, -1], [s * (c + run + 2 / slope), h + 1]], bar)); return add2(b); };
const note = s => add2([circle(1).scale([1.25, 0.95]).rotate(20).translate(-0.7, -1.7), rect(0.05, 0.6, -1.6, 2.4), poly([[0.05, 2.4], [0.05, 1.2], [1.9, 0], [1.7, 1.3]]), poly([[-1.7, -1.5], [0.1, -1.7], [0.1, 0.5]])]).scale([s, s]);

// Letters as holes. Every island inside a letter keeps a small tie to the plate, like a stencil.
function stencil(letters) {
  let cutout = letters;
  for (const loop of letters.toPolygons()) {
    let area = 0; loop.forEach(([x, y], i) => { const [u, v] = loop[(i + 1) % loop.length]; area += x * v - u * y; });
    if (area > 0) continue;
    const xs = loop.map(q => q[0]), ys = loop.map(q => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, y0 = Math.min(...ys), y1 = Math.max(...ys);
    let best = null;
    for (let l = 0.6; l < 5 && !best; l += 0.2) for (const [a, b] of [[y1 - 0.2, y1 + l], [y0 - l, y0 + 0.2]]) if (!best && letters.intersect(circle(0.3).translate(cx, a < y0 ? a : b)).isEmpty()) best = [a, b];
    if (best) cutout = cutout.subtract(rect(cx - 0.4, cx + 0.4, ...best));
  }
  return cutout;
}

export function buildMusic(p) {
  const d = musicDims(p), { zb, zd, zP, zC, drum } = d, g = p.slide;
  const dir = a => [Math.cos(a), Math.sin(a), 0], across = a => [-Math.sin(a), Math.cos(a), 0], face = k => k * STEP;   // face k looks towards k * 30 degrees; face 9 is the front, face 3 the back
  const wallAt = (k, ap, z) => { const a = face(k); return facet([ap * Math.cos(a), ap * Math.sin(a), z], across(a), [0, 0, 1], dir(a)).place.elements; };   // drawing plane on a flat face
  const onFaces = (ap, z, solid, pick = () => true) => union(Array.from({ length: SIDES }, (_, k) => k).filter(pick).map(k => solid(k).translate(0, 0, 0.9).transform(wallAt(k, ap, z))));

  // Base: a twelve-sided drum that holds the music box, with arched windows. The lace ring stands inside it -------------------------------
  const SIGN = 17, front = k => k >= 8 && k <= 10, tall = zb - 5.4, low = zb - SIGN - 5, bottom = k => front(k) ? SIGN + 2.6 : 3;
  const arch = k => front(k) ? gothic(Math.min(6.6, low / 1.8), low) : gothic(7, tall);
  const plinth = add2([circle(48.6), ...ringOf(36, circle(2.7).translate(47.9, 0), 5), circle(3).translate(-37, -AB - 10).add(circle(3).translate(37, -AB - 10)).add(circle(12)).hull()]);
  const bx = p.side === 'wide' ? p.boxL / 2 : p.boxW / 2, by = d.ey, nestIn = rect(-bx - 0.4, bx + 0.4, -by - 0.4, by + 0.4);
  const nest = nestIn.offset(1.6, 'Miter', 2).subtract(nestIn).intersect(add2([1, -1].flatMap(i => [1, -1].map(j => rect(-7, 7, -7, 7).translate(i * bx, j * by)))));
  const vents = add2([circle(3), ...ringOf(6, heart(5.2).rotate(-90).translate(13.5, 0)), ...ringOf(12, circle(2.2).translate(25, 0), 15)]);
  const ny = -AB - 12, lean = 0.24, sign = (x0, x1, t0, t1) => Manifold.hull([[x0, t0], [x1, t0], [x0, t1], [x1, t1]].flatMap(([x, t]) => [0, SIGN].map(z => [x, ny + t + z * lean, z])));
  let base = union([
    plinth.subtract(vents).extrude(FL), tube(AB - WALL, AB, 0, zb), tube(AB - 1.3, AB, zb - 0.01, zd),
    ngonZ(AB + 1.2, AB, 1.4, FL - 0.01).subtract(ngonZ(AB - WALL, AB - WALL, 20, 0)),
    ngonZ(AB, AB + 1.2, 1.2, zd - 2.2).add(ngonZ(AB + 1.2, AB + 1.2, 1, zd - 1.01)).subtract(ngonZ(AB - 1.3, AB - 1.3, 9, zd - 4)),
    onFaces(AB, 0, k => arch(k).offset(1.3, 'Round', 2, 24).translate(0, bottom(k)).extrude(1.6).translate(0, 0, -0.9)),
    around(SIDES, union([cyl(zd - 1, 1.9), cyl(4.4, 2.9, 2), Manifold.cylinder(2, 1.9, 2.9, 24).translate(0, 0, zd - 5), cyl(3, 2.9).translate(0, 0, zd - 3.01), Manifold.sphere(2.1, 24).translate(0, 0, zd + 1.1)]).translate(AB * SEC + 0.3, 0, 0), 15),
    nest.extrude(14),
    sign(-37, 37, 0, 4), ...[-24, 24].map(x => Manifold.hull([box(x - 1.2, x + 1.2, ny + 5, -AB + 4, 0, 1), box(x - 1.2, x + 1.2, ny + 6, -AB + 4, SIGN - 7, SIGN - 6)])), ...[-37, 37].map(x => cyl(SIGN + 1, 3, 2.4).add(Manifold.sphere(2.9, 32).translate(0, 0, SIGN + 2.6)).translate(x, ny + 4.6, 0)),
  ]).subtract(onFaces(AB, 0, k => arch(k).translate(0, bottom(k)).extrude(14).translate(0, 0, -10)));

  // Lace ring: one part that shows through all twelve windows. Hearts and notes take turns, so any position is right ---------------------------
  const LACE = AB - WALL - 0.3, LW = 1.3, lh = zb - FL - 0.5, lw = (LACE - LW) * Math.tan(STEP / 2) - 0.9, medal = zb - 11.4 - FL;
  const lattice = rect(-lw, lw, 1.8, lh - 1.8).subtract(trellis(lw, lh, 3.9, 1, 1.5)).subtract(circle(5.2).translate(0, medal));
  const lace = tube(LACE - LW, LACE, FL, FL + lh).subtract(onFaces(LACE, FL, k => lattice.add((k & 1 ? note(1.75) : standingHeart(3.5)).translate(0, medal)).extrude(8).translate(0, 0, -5)));

  // Sign: one light plate with the text cut out; the base shows through the letters --------------------------------------------------------------
  const NW = 33.4, NH = 13.6, label = known(p.name || '').trim(), letters = (label && word(label, 58, 10.6, 11.5)) || heart(5);
  const badge = rect(-NW, NW, 0, NH).subtract(add2([-1, 1].flatMap(i => [0, NH].map(y => circle(2.2).translate(i * NW, y)))));
  const signAt = facet([0, ny + 1.6 * lean, 1.6], [1, 0, 0], [0, lean, 1], [0, -1, lean]);
  const signPlate = badge.subtract(stencil(letters).translate(0, NH / 2)).subtract(pair(heart(1.5).translate(NW - 2.6, NH / 2 - 0.2))).decompose().sort((a, b) => b.area() - a.area())[0].extrude(1.2);
  base = base.subtract(signAt.pocket(badge));

  // Deck: lid of the music chamber with the wavy track, a gallery, the centre post and a smooth fixed guide for the string ------------------------
  const N = 288, wall = poly(Array.from({ length: N }, (_, i) => [38.6 * Math.cos(i * 2 * Math.PI / N), 38.6 * Math.sin(i * 2 * Math.PI / N)])).subtract(circle(33.4));
  const track = wall.extrude(1).warp(v => { v[2] = v[2] > 0.5 ? d.h(Math.atan2(v[1], v[0])) - zd : -1; });
  const top = p.lift + 6.6, gate = poly([[-4.2, 1.4], [4.2, 1.4], [4.2, top - 6.4], [2.6, top - 3.6], [0, top - 2.2], [-2.6, top - 3.6], [-4.2, top - 6.4]]);
  const gallery = union([circle(42.6).subtract(circle(41)).extrude(top), circle(43.3).subtract(circle(40.8)).extrude(1).translate(0, 0, top - 0.01), around(24, cyl(top + 0.4, 1).translate(42.4, 0, 0), 7.5)]).subtract(around(24, sideY(gate, 38, 46).rotate(0, 0, -90)));
  const turnTo = Math.atan2(d.dy, d.dx) * 180 / Math.PI, local = m => m.rotate(0, 0, turnTo).translate(d.guide[0], d.guide[1], 0), hz = d.zp - zd;   // local frame of the guide: x along the string, outwards
  const horn = r => circle(r).translate(0, hz).add(rect(-r, r * 0.62, -0.5, hz)).intersect(rect(-9, 9, -0.5, 30));
  const guide = union([sideY(horn(RP - CORD), -3, 3), ...[1, -1].map(s => sideY(horn(6.8), s > 0 ? 1.3 : -3.1, s > 0 ? 3.1 : -1.3))]);
  const deck = union([ngon(SIDES, (AB - 1.5) * SEC, STEP / 2).subtract(add2(ringOf(SIDES, circle(3.2).translate(AB * SEC + 0.3, 0), 15))).extrude(DECK).translate(0, 0, -DECK).subtract(local(box(1.6, RP + 2, -1.7, 1.7, -DECK - 1, 1))),
    track, gallery, cyl(zP - DRUM_H - zd, 6.4), cyl(zP + 26 - zd, POST).subtract(cyl(2, 9).subtract(cyl(2, POST, POST - 0.8)).translate(0, 0, zP + 24.6 - zd)), local(guide)])
    .subtract(add2([...ringOf(6, circle(2.2).translate(11.5, 0), 30), ...ringOf(9, circle(2.4).translate(23, 0), 150).slice(0, 7)]).extrude(DECK + 2).translate(0, 0, -DECK - 1)).translate(0, 0, zd);

  // String drum: the platform sits on its three pegs ----------------------------------------------------------------------------------------------
  const rd = d.rd, rf = rd + 4, pegR = (POST + rd) / 2 + 0.2;
  const spool = poly([[0, 0], [rf, 0], [rf, 1], [rd, 3], [rd, 6], [rf, 10], [rf, DRUM_H], [0, DRUM_H]]).revolve(96)
    .add(around(3, cyl(3, 1.6, 1.4).translate(pegR, 0, DRUM_H - 0.01))).subtract(cyl(30, POST + g + 0.05).translate(0, 0, -1))
    .subtract(Manifold.hull([cyl(0.1, 1.2).translate(rd + 1.5, 0, 3.4), cyl(0.1, 1.2).translate(rd + 0.6, 0, -1)]));

  // Platform with the middle column: pearl edge and petal floor. A lace cover slides over the column ------------------------------------------------
  const poles = (w, t) => add2(ringOf(p.riders, rect(RR - t / 2, RR + t / 2, -w / 2, w / 2), -90));
  const hexes = Math.PI / 6, hex = a => ngon(6, a / Math.cos(hexes), hexes), height = zC - 0.2 - zP;
  const petal = (r0, r1, w) => { const s = []; for (let i = 0; i <= 10; i++) { const u = i / 10; s.push([r0 + (r1 - r0) * u, w * Math.sin(Math.PI * u) ** 0.75]); } return poly([...s, ...s.slice(1, -1).reverse().map(([x, y]) => [x, -y])]); };
  const floor = add2([...ringOf(24, petal(17.6, 31, 2.2)), ...ringOf(24, petal(26, 41.2, 2.5), 7.5), ...ringOf(24, circle(0.9).translate(41.2, 0))]);
  const platform = union([circle(43.6).extrude(PT), circle(44.4).extrude(1.2), around(60, union([cyl(1.4, 1.15), cyl(1.2, 1.15, 0.5).translate(0, 0, 1.39)]).translate(44, 0, PT - 2.6)), circle(43.6).subtract(circle(42.4)).extrude(PT + 0.6), hex(HUB).extrude(height), hex(7).extrude(height + 8)])
    .subtract(floor.extrude(2).translate(0, 0, PT - 0.4)).subtract(poles(2 * FOOT + 2 * g, RAIL + 2 * g).extrude(20).translate(0, 0, -1)).subtract(cyl(height + 20, POST + g + 0.05).translate(0, 0, -1))
    .subtract(around(3, cyl(3.4, 1.6 + 0.2).translate(pegR, 0, -0.01)));
  const ch = height - PT - 0.4, co = HUB + 0.25 + SLEEVE, gems = [];
  for (let y = 7, i = 0; y < ch - 6; y += 5.4, i++) gems.push(i & 1 ? pair(ngon(4, 1.5).scale([0.8, 1.4]).translate(1.9, y)) : standingHeart(2.7).translate(0, y));
  const holes = add2([...gems, pair(ngon(4, 0.9).translate(3.6, 3.6)), ngon(4, 0.9).translate(0, 3.6)]).extrude(9).translate(0, 0, -5);
  const cover = union([hex(co).extrude(ch), hexSlab(hex, co + 1.6, co + 1.6, 0, 1), hexSlab(hex, co + 1.6, co, 0.99, 2.4), hexSlab(hex, co, co + 1.6, ch - 3, ch - 1.4), hexSlab(hex, co + 1.6, co + 1.6, ch - 1.41, ch), around(6, cyl(ch, 1.4).translate(co / Math.cos(hexes), 0, 0), 30)])
    .subtract(hex(HUB + 0.25).extrude(ch + 2).translate(0, 0, -1)).subtract(union(Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return holes.transform(facet([co * Math.cos(a), co * Math.sin(a), 0], across(a), [0, 0, 1], dir(a)).place.elements); })));

  // Roof: tent, cupola and heart in one piece. The crested ring drops over it ------------------------------------------------------------------------
  const ap0 = AP - 0.6, ap1 = CUP * Math.cos(STEP / 2), run = ap0 - ap1, len = Math.hypot(run, TENT), zt = drum + TENT, LEDGE = 3;
  const goreAt = Array.from({ length: SIDES / 2 }, (_, k) => { const a = face(2 * k + 1), [x, y] = dir(a); return facet([ap0 * x, ap0 * y, drum], across(a), [-run * x, -run * y, TENT], [TENT * x, TENT * y, run]); });
  const wide = v => (ap0 - v * run / len) * Math.tan(STEP / 2) - 1.3, v0 = 6.6, v1 = len - 2.4;
  const gore = poly([[-wide(v0), v0], [wide(v0), v0], [wide(v1), v1], [-wide(v1), v1]]);
  const gorePlate = gore.subtract(add2([heart(3.7).translate(0, 14.4), pair(scroll(2.1, Math.PI * 0.9, -1.1, 0.8).translate(4.9, 10.2)), pair(circle(0.75).translate(4.6, 16.4)), ngon(4, 1.5).scale([0.8, 1.4]).translate(0, 21.4), heart(1.8).translate(0, 26.4), ngon(4, 1.1).scale([0.8, 1.4]).translate(0, 30.6), ...[-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6].map(x => circle(0.65).translate(x, 8))])).extrude(1.2);
  const ro = AP + 0.25 + RING, side = 2 * (ro + 0.8) * Math.tan(STEP / 2);
  const lobes = add2([-2, -1, 0, 1].map(i => poly([[-1.75, -1], [1.75, -1], ...Array.from({ length: 9 }, (_, k) => { const u = 1 - k / 4; return [1.75 * u, 2.2 * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 1.5))]; })]).translate((i + 0.5) * side / 5, 0)));
  const ridge = Manifold.hull([box(RC - 1.6, RC - 0.3, -0.65, 0.65, drum - 0.5, drum + 0.5), box(CUP - 0.6, CUP + 0.4, -0.5, 0.5, zt - 0.2, zt + 0.4)]);
  const dome = poly([[0, 0], [6.2, 0], [6.2, 5.4], [7.6, 6.8], [7.6, 7.6], [6.4, 7.6], [7.1, 8.6], [7.5, 9.8], [7.4, 11.2], [6.6, 12.8], [5.2, 14.4], [3.6, 15.8], [2.6, 17], [2.3, 18.4], [0, 18.4]]).revolve(72);
  const niche = sideY(gothic(1.15, 4.4).translate(0, 0.7), 5.4, 9).rotate(0, 0, -90), pearls = around(12, cyl(1.4, 1.1).add(cyl(0.9, 1.1, 0.4).translate(0, 0, 1.39)).translate(CUP - 1.5, 0, 0));
  const ribs = around(12, Manifold.hull([box(6, 7.5, -0.35, 0.35, 8.6, 9), box(6, 7.85, -0.35, 0.35, 9.6, 10.6), box(4, 5.5, -0.3, 0.3, 14.2, 14.5)]));
  const crown = sideY(heart(6).translate(0, 5.6).add(rect(-1.7, 1.7, -2, 1.6)).subtract(heart(3).translate(0, 6)), -1.3, 1.3).translate(0, 0, zt + 19);
  let roof = union([ngonZ(AP, AP, drum, 0), ngonZ(ro + 0.8, ro + 0.8, LEDGE - 0.01, 0), ngonZ(ap0, ap1, TENT, drum - 0.01), around(SIDES, ridge, 15),
    cyl(1.6, CUP + 0.6).translate(0, 0, zt - 0.6), pearls.translate(0, 0, zt + 0.98), dome.add(ribs).subtract(around(8, niche)).translate(0, 0, zt + 0.9), crown])
    .subtract(around(SIDES, sideY(lobes, ro - 1.6, AP + 5).rotate(0, 0, -90)))
    .subtract(poles(RAIL + 2 * g, RAIL + 2 * g).extrude(p.lift + 4.4).translate(0, 0, -0.001)).subtract(hex(7 + 0.2).extrude(9).translate(0, 0, -0.001));
  const plates = p.stripes === 'plates';
  roof = plates ? roof.subtract(union(goreAt.map(m => m.pocket(gore)))) : roof.add(union(goreAt.map(m => gorePlate.translate(0, 0, 0.6).transform(m.place.elements))));
  const bh = drum - LEDGE, hw = side / 2, crest = u => bh - 1.6 + 6.8 * Math.cos(u * Math.PI / 2) ** 2.2 + 1.1 * Math.cos(u * Math.PI * 3) ** 2 * (1 - Math.abs(u));
  const board = poly([[-hw, 0], [hw, 0], ...Array.from({ length: 41 }, (_, i) => { const u = 1 - i / 20; return [hw * u, crest(u)]; })]);
  const leaf = (l, w, a, x, y) => petal(0, l, w).rotate(a).translate(x, y), sprig = pair(add2([leaf(5.4, 0.8, 14, 4, 1.6), leaf(4.8, 0.85, 46, 4.3, 3.2), leaf(3.4, 0.75, 80, 4.2, 5), circle(0.6).translate(9.6, 5)]));
  const boardCut = board.subtract(add2([standingHeart(3.1).translate(0, bh * 0.6), ngon(4, 1).translate(0, bh + 2.3), sprig]));
  const rc = (ro + 0.15) * SEC, crest3 = onFaces(ro - 0.9, 0, () => boardCut.extrude(RING).translate(0, 0, -RING));
  const roofRing = union([crest3, around(SIDES, union([cyl(bh + 0.6, 1.7), Manifold.sphere(2.1, 24).translate(0, 0, bh + 2)]).translate(rc, 0, 0), 15)]).subtract(ngonZ(AP + 0.25, AP + 0.25, 60, -20));

  // Riders: horse and pole in one piece, printed lying flat -----------------------------------------------------------------------------------------------
  const ride = d.seat - d.hmin, grooves = [];
  for (let y = ride + HORSE.back + 2.4; y < d.rail - 2; y += 2.4) { grooves.push(poly([[1.6, y - 0.9], [1.6, y + 0.9], [1, y]])); grooves.push(poly([[-1.6, y + 0.3], [-1.6, y + 2.1], [-1, y + 1.2]])); }
  const neck = ride + 1, pole = circle(FOOT).translate(0, FOOT).add(poly([[-FOOT, FOOT], [FOOT, FOOT], [FOOT, neck - 0.9], [1.5, neck], [1.5, d.rail - 0.8], [0.8, d.rail], [-0.8, d.rail], [-1.5, d.rail - 0.8], [-1.5, neck], [-FOOT, neck - 0.9]])).subtract(add2(grooves));
  const horse = rider(pole, RAIL, ride), who = Array.from({ length: p.riders }, (_, i) => i & 1 ? 'a' : 'b'), some = c => who.filter(w => w === c).length;

  const same = m => m, parts = [
    { id: 'base', name: 'Base for the music box', qty: 1, color: 'a', solid: base, print: same },
    { id: 'deck', name: 'Deck with wavy track', qty: 1, color: 'a', solid: deck, print: same },
    { id: 'drum', name: 'String drum', qty: 1, color: 'a', solid: spool, print: same },
    { id: 'cover', name: 'Column cover', qty: 1, color: 'a', solid: cover, print: same },
    { id: 'roof', name: 'Roof', qty: 1, color: 'a', solid: roof, print: same },
    { id: 'horse-dark', name: 'Horse on its pole, dark', qty: some('a'), color: 'a', solid: horse, print: same, note: 'Prints lying flat' },
    { id: 'lace', name: 'Lace ring for the windows', qty: 1, color: 'b', solid: lace, print: same, note: 'Use a brim' },
    { id: 'platform', name: 'Platform with column', qty: 1, color: 'b', solid: platform, print: same },
    { id: 'roofring', name: 'Roof ring', qty: 1, color: 'b', solid: roofRing, print: same, note: 'Use a brim' },
    { id: 'horse-light', name: 'Horse on its pole, light', qty: some('b'), color: 'b', solid: horse, print: same, note: 'Prints lying flat' },
    { id: 'sign', name: 'Sign', qty: 1, color: 'b', solid: signPlate, print: same, note: 'Glue into its pocket' },
    ...(plates ? [{ id: 'stripe', name: 'Roof stripe', qty: SIDES / 2, color: 'b', solid: gorePlate, print: same, note: 'Glue into its pocket' }] : []),
  ];

  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
  const rx = a => new Matrix4().makeRotationX(a), rz = a => new Matrix4().makeRotationZ(a);
  const mul = (...m) => m.reduce((a, b) => a.multiply(b), new Matrix4());
  const spin = z => s => mul(T(0, 0, z), rz(s.a)), out = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z];
  const lid = spin(zC), stage = spin(zP), away = { lace: 26, deck: 56, drum: 80, stage: 104, cover: 124, horse: 142, roof: 196, ring: 222 };
  const inst = [
    { part: 'base', at: () => T(0, 0, 0), away: [0, 0, 0], shell: true },
    { part: 'sign', at: () => signAt.place, away: [0, -16, 0], shell: true },
    { part: 'lace', at: () => T(0, 0, 0.1), away: [0, 0, away.lace], shell: true },
    { part: 'deck', at: () => T(0, 0, 0), away: [0, 0, away.deck] },
    { part: 'drum', at: spin(zP - DRUM_H), away: [0, 0, away.drum] },
    { part: 'platform', at: stage, away: [0, 0, away.stage], shell: true },
    { part: 'cover', at: spin(zP + PT + 0.1), away: [0, 0, away.cover], shell: true },
    { part: 'roof', at: lid, away: [0, 0, away.roof], shell: true },
    { part: 'roofring', at: spin(zC + LEDGE + 0.05), away: [0, 0, away.ring], shell: true },
    ...(plates ? goreAt.map((m, k) => ({ part: 'stripe', at: s => mul(lid(s), m.place), away: out(face(2 * k + 1), 34, away.roof + 4), shell: true })) : []),
    ...who.map((w, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / p.riders; return { part: w === 'a' ? 'horse-dark' : 'horse-light', at: s => mul(rz(s.a + a), T(RR, 0, d.footZ(s.a + a)), rz(Math.PI / 2), rx(Math.PI / 2), T(0, 0, -RAIL / 2)), away: [0, 0, away.horse] }; }),
  ];

  // Bought: the music box and its string, led over the guide to the drum ------------------------------------------------------------------------------------
  const E = (u, z) => [...d.along(u), z], path = [[0, d.ey - 3, d.zE], [0, d.ey, d.zE]], cu = d.t - RP;
  const first = Math.atan2(d.zE - d.zp, -cu) + Math.acos(RP / Math.hypot(cu, d.zE - d.zp));                          // where the string first touches the guide
  for (let i = 0; i <= 12; i++) { const a = first + (Math.PI / 2 - first) * i / 12; path.push(E(cu + RP * Math.cos(a), d.zp + RP * Math.sin(a))); }
  path.push(E(-d.ey * d.dy, d.zG));
  const size = p.side === 'wide' ? [p.boxL, p.boxW, p.boxH] : [p.boxW, p.boxL, p.boxH], turns = d.turns, A = turns * 2 * Math.PI, BOX = 60;
  const bought = [
    { kind: 'musicbox', size, at: () => T(0, 0, FL), away: [0, 0, 30] },
    { kind: 'cord', path, r: CORD * 0.9, at: () => T(0, 0, 0), away: [0, 0, 34], together: true },
    { kind: 'ring', r: d.re, tube: CORD * 0.9, at: () => mul(T(0, 0, d.zG), rx(Math.PI / 2)), away: [0, 0, away.drum], cord: true },
  ];
  const shopping = [
    { name: '1 pull-string music box, no battery', detail: `${p.boxL} × ${p.boxW} × ${p.boxH} mm. Ask the seller which melody it plays`, tr: 'ipli müzik kutusu pilsiz', grams: BOX },
    { name: 'Super glue', detail: plates ? 'Only for the sign and the six roof stripes' : 'Only for the sign', tr: 'japon yapıştırıcısı', grams: 0 },
    { name: 'Double-sided tape', detail: 'One small piece under the music box so it does not rattle', tr: 'çift taraflı bant', grams: 0 },
    { name: 'A candle', detail: 'Rub a little wax on the string guide, the wavy track and the post', tr: 'mum', grams: 0 },
  ];
  const steps = [
    `Glue the sign into the front of the base${plates ? ' and the six stripes into the roof' : ''}. This is the only gluing. Try each plate dry first.`,
    'Stand the lace ring in the base. Any position is right.',
    'Tape the music box into the base with the string towards the back and its hole near the top.',
    'Clip a clothes peg onto the string close to the box so it cannot slip inside, then untie or cut off the white ring. Keep the ring. Lead the string up through the slot in the deck and over the curved guide, and set the deck into the base.',
    'Lead the string through the small hole in the drum, from the groove downwards, and tie a thick knot underneath. Slide the drum onto the post with its three pegs up. Wind any loose string around the drum, then take off the clothes peg.',
    'Lower the platform onto the three pegs. It must turn freely. Slide the red cover over the column.',
    'Drop the horses through the slots, round end down and rounded side out. They must fall under their own weight; sand the pole lightly if they do not.',
    'Drop the roof ring over the roof. Guide the pole tips into the roof and press the roof onto the six-sided column.',
    `To play it, turn the roof clockwise by hand for about ${Math.floor(turns)} turns, stop when the string gets tight, and let go.`,
    'If the music box is too weak: lead the string out through a heart at the back instead and tie the white ring back on. Pull the ring for the music and turn the carousel by hand.',
  ];
  const f = n => n.toFixed(0), vol = ids => parts.filter(q => !ids || ids.includes(q.id)).reduce((v, q) => v + q.solid.volume() * q.qty, 0);
  const riding = vol(['horse-dark', 'horse-light']) / vol(), turning = riding + vol(['platform', 'roof', 'drum', 'cover', 'roofring', 'stripe']) / vol();
  const play = u => u < 0.8 ? u / 0.9 : 1 - (1 - u) ** 2 / 0.36, ease = u => u * u * (3 - 2 * u);      // steady speed, then it runs down
  const motion = { duration: 29, start: 11.2, at: t => ({ a: t < 5 ? -A * ease(t / 5) : t < 6 ? -A : t < 28 ? -A * (1 - play((t - 6) / 22)) : 0 }), label: t => t < 6 ? 'Winding by hand' : 'Music playing' };
  while (motion.start < 20 && Math.abs(Math.sin(motion.at(motion.start).a - 0.37)) > 0.02) motion.start += 0.005;   // open the view when the heart on top faces the viewer
  return { parts, inst, bought, shopping, steps, motion, dims: d, inside: true,
    sound: { kind: 'musicbox', turns },
    facts: total => {
      const printed = total - BOX, pull = MU * (turning * printed * 5.3 + riding * printed * 1.6 * RR) / d.re * BEND;   // friction under the drum and on the wavy track, in grams at the string
      return [
        ['Size', `${f(2 * 50.4)} × ${f(2 * 50.4 + 8.6)} × ${f(zC + zt + 30.6)} mm`],
        ['Pieces', `${parts.reduce((n, q) => n + q.qty, 0)}, of which ${plates ? 7 : 1} glued`],
        ['One winding', `${turns.toFixed(1)} turns of the carousel`],
        ['String must pull', `about ${f(Math.ceil(pull / 10) * 10)} g`],
        ['Horse motion', `${p.lift} mm, ${p.waves} times a turn`],
      ];
    } };
}
