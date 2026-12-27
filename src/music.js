import { Matrix4 } from 'three';
import { Manifold, cyl, box, poly, circle, union, sideY } from './kit.js';
import { ngon, add2, rect, ringOf, around, pair, line, heart, standingHeart, gothic, hexSlab, scroll } from './shapes.js';
import { canopy, hooks, pivot, lead, footPoints, footHeight, trackDrag, FOOT } from './canopy.js';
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
    { key: 'stripes', label: 'Roof stripes', options: [['star', 'Light star'], ['relief', 'Raised']], value: 'star', group: 'Shape' },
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
const RR = 36, RAIL = 3, PT = 4;                                     // horse circle, pole thickness, platform thickness
const POST = 4, HUB = 10.6, SHELL = 1.8, DRUM_H = 11, GROOVE = 4.5;  // centre post, middle column apothem and wall, string drum height, its groove
const RP = 5.7, CORD = 0.8;                                          // string radius on the guide, string half thickness
const AP = 46, RC = AP * SEC, TENT = 16.5, TOP = 13.5, RING = 1.5;   // roof apothem, corner radius, tent height, apothem of the terrace on top, wall of the roof ring
const BEND = 2, MU = 0.3, TIP = 6.4;                                 // friction at the string hole and over the fixed guide; plastic on plastic; pivot height above the column's shoulder

export function musicDims(p) {
  const zb = FL + p.boxH + 1.4, zd = zb + DECK, zP = zd + p.lift + 10, hmin = zP - p.lift - 3.5;   // deck underside, deck, platform, lowest track
  const h = a => hmin + p.lift / 2 * (1 + Math.cos(p.waves * a));
  const footZ = a => footHeight(h, a, RR);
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
  const LACE = AB - WALL - 1.9, SIGN = 17, front = k => k >= 8 && k <= 10, tall = zb - 5.4, low = zb - SIGN - 5, bottom = k => front(k) ? SIGN + 2.6 : 3;
  const arch = k => front(k) ? gothic(Math.min(6.6, low / 1.8), low) : gothic(7, tall);
  const plinth = add2([circle(48.6), ...ringOf(36, circle(2.7).translate(47.9, 0), 5), circle(3).translate(-37, -AB - 10).add(circle(3).translate(37, -AB - 10)).add(circle(12)).hull()]);
  const bx = p.side === 'wide' ? p.boxL / 2 : p.boxW / 2, by = d.ey, nestIn = rect(-bx - 0.4, bx + 0.4, -by - 0.4, by + 0.4);
  const nest = nestIn.offset(1.6, 'Miter', 2).subtract(nestIn).intersect(circle(LACE - 1.7)).intersect(add2([1, -1].flatMap(i => [1, -1].map(j => rect(-7, 7, -7, 7).translate(i * bx, j * by)))));
  const vents = add2([circle(3), ...ringOf(6, heart(5.2).rotate(-90).translate(13.5, 0)), ...ringOf(12, circle(2.2).translate(25, 0), 15)]);
  const ny = -AB - 12, lean = 0.24, sign = (x0, x1, t0, t1) => Manifold.hull([[x0, t0], [x1, t0], [x0, t1], [x1, t1]].flatMap(([x, t]) => [0, SIGN].map(z => [x, ny + t + z * lean, z])));
  let base = union([
    plinth.subtract(vents).extrude(FL), tube(AB - WALL, AB, 0, zb), tube(AB - 1.3, AB, zb - 0.01, zd),
    ngonZ(AB + 1.2, AB, 1.4, FL - 0.01).subtract(ngonZ(AB - WALL, AB - WALL, 20, 0)),
    ngonZ(AB, AB + 1.2, 1.2, zd - 2.2).add(ngonZ(AB + 1.2, AB + 1.2, 1, zd - 1.01)).subtract(ngonZ(AB - 1.3, AB - 1.3, 9, zd - 4)),
    onFaces(AB, 0, k => arch(k).offset(1.3, 'Round', 2, 24).translate(0, bottom(k)).extrude(1.6).translate(0, 0, -0.9)),
    around(SIDES, union([cyl(zd - 1, 1.9), cyl(4.4, 2.9, 2), Manifold.cylinder(2, 1.9, 2.9, 24).translate(0, 0, zd - 5), cyl(3, 2.9).translate(0, 0, zd - 3.01), Manifold.sphere(2.1, 24).translate(0, 0, zd + 1.1)]).translate(AB * SEC + 0.3, 0, 0), 15),
    nest.extrude(14), tube(LACE + 0.3, AB - WALL + 0.1, FL - 0.01, 3.2),
    sign(-37, 37, 0, 4.6), ...[-24, 24].map(x => Manifold.hull([box(x - 1.2, x + 1.2, ny + 5, -AB + 4, 0, 1), box(x - 1.2, x + 1.2, ny + 6, -AB + 4, SIGN - 7, SIGN - 6)])), ...[-37, 37].map(x => cyl(SIGN + 1, 3, 2.4).add(Manifold.sphere(2.9, 32).translate(0, 0, SIGN + 2.6)).translate(x, ny + 4.6, 0)),
  ]).subtract(onFaces(AB, 0, k => arch(k).translate(0, bottom(k)).extrude(14).translate(0, 0, -10)));

  // Lace ring: one part that shows through all twelve windows. Hearts and notes take turns, so any position is right ---------------------------
  const LW = 1.3, lh = zb - FL - 0.5, lw = (LACE - LW) * Math.tan(STEP / 2) - 0.9, medal = zb - 11.4 - FL;
  const lattice = rect(-lw, lw, 1.8, lh - 1.8).subtract(trellis(lw, lh, 3.9, 1, 1.5)).subtract(circle(5.2).translate(0, medal));
  const lace = tube(LACE - LW, LACE, FL, FL + lh).subtract(onFaces(LACE, FL, k => lattice.add((k & 1 ? note(1.75) : standingHeart(3.5)).translate(0, medal)).extrude(8).translate(0, 0, -5)));

  // Sign: one light plate with the text cut out. It slides into a frame from above; the base shows through the letters ----------------------------
  const NW = 33.4, NH = 15.2, label = known(p.name || '').trim(), letters = (label && word(label, 58, 10.6, 11.5)) || heart(5);
  const badge = rect(-NW, NW, 0, NH);
  const signAt = facet([0, ny + 1.6 * lean, 1.6], [1, 0, 0], [0, lean, 1], [0, -1, lean]), LIP = 1.1, inSlot = new Matrix4().copy(signAt.place).multiply(new Matrix4().makeTranslation(0, 0.05, 0.9 - LIP - 1.35));
  const signPlate = badge.subtract(stencil(letters).translate(0, NH / 2 + 0.4)).subtract(pair(heart(1.5).translate(NW - 4, NH / 2 + 0.2))).decompose().sort((a, b) => b.area() - a.area())[0].extrude(1.2);
  const slot = rect(-NW - 0.25, NW + 0.25, 0, NH + 6).extrude(1.6), view = rect(-NW + 1.6, NW - 1.6, 1.6, NH + 6).offset(-0.8, 'Round', 2, 16).offset(0.8, 'Round', 2, 16).extrude(6);
  base = base.subtract(slot.add(view).transform(new Matrix4().copy(signAt.place).multiply(new Matrix4().makeTranslation(0, 0, 0.9 - LIP - 1.6)).elements));

  // Deck: lid of the music chamber with the wavy track, a gallery, a smooth fixed guide for the string, and a post with a rounded tip that carries everything that turns
  const height = zC - 0.2 - zP, hang = pivot(POST, g + 0.05, zP + height + TIP - zd);
  const N = 288, wall = poly(Array.from({ length: N }, (_, i) => [38.6 * Math.cos(i * 2 * Math.PI / N), 38.6 * Math.sin(i * 2 * Math.PI / N)])).subtract(circle(33.4));
  const track = wall.extrude(1).warp(v => { v[2] = v[2] > 0.5 ? d.h(Math.atan2(v[1], v[0])) - zd : -1; });
  const top = p.lift + 6.6, gate = poly([[-4.2, 1.4], [4.2, 1.4], [4.2, top - 6.4], [2.6, top - 3.6], [0, top - 2.2], [-2.6, top - 3.6], [-4.2, top - 6.4]]);
  const gallery = union([circle(42.6).subtract(circle(41)).extrude(top), circle(43.3).subtract(circle(40.8)).extrude(1).translate(0, 0, top - 0.01), around(24, cyl(top + 0.4, 1).translate(42.4, 0, 0), 7.5)]).subtract(around(24, sideY(gate, 38, 46).rotate(0, 0, -90)));
  const turnTo = Math.atan2(d.dy, d.dx) * 180 / Math.PI, local = m => m.rotate(0, 0, turnTo).translate(d.guide[0], d.guide[1], 0), hz = d.zp - zd;   // local frame of the guide: x along the string, outwards
  const horn = r => circle(r).translate(0, hz).add(rect(-r, r * 0.62, -0.5, hz)).intersect(rect(-9, 9, -0.5, 30));
  const guide = union([sideY(horn(RP - CORD), -3, 3), ...[1, -1].map(s => sideY(horn(6.8), s > 0 ? 1.3 : -3.1, s > 0 ? 3.1 : -1.3))]);
  const deck = union([ngon(SIDES, (AB - 1.5) * SEC, STEP / 2).subtract(add2(ringOf(SIDES, circle(3.2).translate(AB * SEC + 0.3, 0), 15))).extrude(DECK).translate(0, 0, -DECK).subtract(local(box(1.6, RP + 2, -1.7, 1.7, -DECK - 1, 1))),
    track, gallery, cyl(zP - DRUM_H - 0.5 - zd, 6.4), hang.post, local(guide)])
    .subtract(add2([...ringOf(6, circle(2.2).translate(11.5, 0), 30), ...ringOf(9, circle(2.4).translate(23, 0), 150).slice(0, 7)]).extrude(DECK + 2).translate(0, 0, -DECK - 1)).translate(0, 0, zd);

  // Spindle: string drum and middle column in one piece. It hangs on the tip of the post, so it turns with very little friction -----------------------------
  const rd = d.rd, rf = rd + 4, hexes = Math.PI / 6, hex = a => ngon(6, a / Math.cos(hexes), hexes), sh = DRUM_H + height, inner = HUB - SHELL;
  const cavity = union([hex(inner).extrude(sh - 6 - DRUM_H - PT - 1.4).translate(0, 0, DRUM_H + PT + 1.5), hexSlab(hex, inner, POST, sh - 6.01, sh - 1.2)]);
  const petal = (r0, r1, w) => { const s = []; for (let i = 0; i <= 10; i++) { const u = i / 10; s.push([r0 + (r1 - r0) * u, w * Math.sin(Math.PI * u) ** 0.75]); } return poly([...s, ...s.slice(1, -1).reverse().map(([x, y]) => [x, -y])]); };
  const gems = [];
  for (let y = DRUM_H + PT + 9, i = 0; y < sh - 9; y += 5.6, i++) gems.push(i & 1 ? pair(ngon(4, 1.6).scale([0.8, 1.4]).translate(2.2, y)) : standingHeart(3).translate(0, y));
  const windows = add2(gems).extrude(5).translate(0, 0, -4);
  const spindle = union([poly([[0, 0], [rf, 0], [rf, 1], [rd, 3], [rd, 6], [rf, 10], [rf, DRUM_H], [0, DRUM_H]]).revolve(96), hex(HUB).extrude(height + 0.01).translate(0, 0, DRUM_H - 0.01), hex(7).extrude(height + 8).translate(0, 0, DRUM_H),
    around(6, cyl(height, 1.1).translate(HUB / Math.cos(hexes) - 0.75, 0, DRUM_H), 30)])
    .subtract(cavity).subtract(hang.bore.translate(0, 0, zd - (zP - DRUM_H))).subtract(lead(circle(POST + g + 0.05)))
    .subtract(union(Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 3; return windows.transform(facet([HUB * Math.cos(a), HUB * Math.sin(a), 0], across(a), [0, 0, 1], dir(a)).place.elements); })))
    .subtract(Manifold.hull([cyl(0.1, 1.2).translate(rd + 1.5, 0, 3.4), cyl(0.1, 1.2).translate(rd + 0.6, 0, -1)]));

  // Platform: a disc with a pearl edge and a petal floor that drops over the column and rests on the drum ------------------------------------------------------
  const poles = (w, t) => add2(ringOf(p.riders, rect(RR - t / 2, RR + t / 2, -w / 2, w / 2), -90)), slots = poles(2 * FOOT.half + 2 * g, RAIL + 2 * g), key = hex(HUB + 0.2).add(add2(ringOf(6, circle(1.35).translate(HUB / Math.cos(hexes) - 0.75, 0), 30)));
  const floor = add2([...ringOf(24, petal(17.6, 31, 2.2)), ...ringOf(24, petal(26, 41.2, 2.5), 7.5), ...ringOf(24, circle(0.9).translate(41.2, 0))]);
  const platform = union([circle(43.6).extrude(PT), circle(44.4).extrude(1.2), around(60, union([cyl(1.4, 1.15), cyl(1.2, 1.15, 0.5).translate(0, 0, 1.39)]).translate(44, 0, PT - 2.6)), circle(43.6).subtract(circle(42.4)).extrude(PT + 0.6)])
    .subtract(floor.extrude(2).translate(0, 0, PT - 0.4)).add(union([hexSlab(hex, HUB + 3.4, HUB + 3.4, 0, PT + 1.4), hexSlab(hex, HUB + 3.4, HUB + 1.6, PT + 1.39, PT + 3)]))
    .subtract(union([slots.extrude(20).translate(0, 0, -1), lead(slots), key.extrude(20).translate(0, 0, -1), lead(key)]));

  // Roof: tent, cupola and heart in one piece. The crested ring drops over it ------------------------------------------------------------------------
  const ap0 = AP - 0.6, LEDGE = 3, stripes = add2([heart(3.7).translate(0, 13.6), pair(scroll(2.1, Math.PI * 0.9, -1.1, 0.8).translate(4.9, 9.4)), pair(circle(0.75).translate(4.6, 15.6)), ngon(4, 1.5).scale([0.8, 1.4]).translate(0, 20.4), heart(1.8).translate(0, 25.2), ngon(4, 1.1).scale([0.8, 1.4]).translate(0, 29.4), ...[-6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6].map(x => circle(0.65).translate(x, 7))]);
  const tent = canopy({ ap0, ap1: TOP, tent: TENT, drum, turn: STEP, hole: 8.3, pattern: stripes }), zt = tent.zt;
  const ro = AP + 0.25 + RING, side = 2 * (ro + 0.8) * Math.tan(STEP / 2);
  const lobes = add2([-2, -1, 0, 1].map(i => poly([[-1.75, -1], [1.75, -1], ...Array.from({ length: 9 }, (_, k) => { const u = 1 - k / 4; return [1.75 * u, 2.2 * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 1.5))]; })]).translate((i + 0.5) * side / 5, 0)));
  const ridge = Manifold.hull([box(RC - 1.6, RC - 0.3, -0.65, 0.65, drum - 0.5, drum + 0.5), box(TOP * SEC - 1.1, TOP * SEC - 0.1, -0.5, 0.5, zt - 0.4, zt + 0.2)]);
  const dome = poly([[0, 0], [6.2, 0], [6.2, 5.4], [7.6, 6.8], [7.6, 7.6], [6.4, 7.6], [7.1, 8.6], [7.5, 9.8], [7.4, 11.2], [6.6, 12.8], [5.2, 14.4], [3.6, 15.8], [2.6, 17], [2.3, 18.4], [0, 18.4]]).revolve(72);
  const niche = sideY(gothic(1.15, 4.2).translate(0, 0.9), 5.4, 9).rotate(0, 0, -90);
  const ribs = around(12, Manifold.hull([box(6, 7.5, -0.35, 0.35, 8.6, 9), box(6, 7.85, -0.35, 0.35, 9.6, 10.6), box(4, 5.5, -0.3, 0.3, 14.2, 14.5)]));
  const crown = sideY(heart(6).translate(0, 5.6).add(rect(-1.7, 1.7, -2, 1.6)).subtract(heart(3).translate(0, 6)), -1.3, 1.3).translate(0, 0, zt + 18.1);
  let roof = union([ngonZ(AP, AP, drum, 0), ngonZ(ro + 0.8, ro + 0.8, LEDGE - 0.01, 0), ngonZ(ap0, TOP, TENT, drum - 0.01), around(SIDES, ridge, 15),
    dome.add(ribs).subtract(around(8, niche)).translate(0, 0, zt - 0.01), crown])
    .subtract(around(SIDES, sideY(lobes, ro - 1.6, AP + 5).rotate(0, 0, -90)));
  const light = p.stripes !== 'relief', holes = poles(RAIL + 2 * g, RAIL + 2 * g), socket = hex(7 + 0.2);
  roof = (light ? roof.subtract(tent.pockets) : roof.add(tent.onRoof).add(tent.onRoof.translate(0, 0, 0.3)))
    .subtract(union([holes.extrude(p.lift + 4.4).translate(0, 0, -0.001), lead(holes), socket.extrude(9).translate(0, 0, -0.001), lead(socket)]));
  const bh = drum - LEDGE, hw = side / 2, crest = u => bh - 1.6 + 6.8 * Math.cos(u * Math.PI / 2) ** 2.2 + 1.1 * Math.cos(u * Math.PI * 3) ** 2 * (1 - Math.abs(u));
  const board = poly([[-hw, 0], [hw, 0], ...Array.from({ length: 41 }, (_, i) => { const u = 1 - i / 20; return [hw * u, crest(u)]; })]);
  const leaf = (l, w, a, x, y) => petal(0, l, w).rotate(a).translate(x, y), sprig = pair(add2([leaf(5.4, 0.8, 14, 4, 1.6), leaf(4.8, 0.85, 46, 4.3, 3.2), leaf(3.4, 0.75, 80, 4.2, 5), circle(0.6).translate(9.6, 5)]));
  const boardCut = board.subtract(add2([standingHeart(3.1).translate(0, bh * 0.6), ngon(4, 1).translate(0, bh + 2.3), sprig]));
  const rc = (ro + 0.15) * SEC, crest3 = onFaces(ro - 0.9, 0, () => boardCut.extrude(RING).translate(0, 0, -RING));
  const roofRing = union([crest3, around(SIDES, union([cyl(bh + 0.6, 1.7), Manifold.sphere(2.1, 24).translate(0, 0, bh + 2)]).translate(rc, 0, 0), 15)]).subtract(ngonZ(AP + 0.25, AP + 0.25, 60, -20)).add(hooks(AP + 0.25, drum - LEDGE - 0.05));

  // Riders: horse and pole in one piece, printed lying flat -----------------------------------------------------------------------------------------------
  const ride = d.seat - d.hmin, grooves = [];
  for (let y = ride + HORSE.back + 2.4; y < d.rail - 2; y += 2.4) { grooves.push(poly([[1.6, y - 0.9], [1.6, y + 0.9], [1, y]])); grooves.push(poly([[-1.6, y + 0.3], [-1.6, y + 2.1], [-1, y + 1.2]])); }
  const neck = ride + 1, F = FOOT.half, pole = poly([...footPoints, [F, neck - 2], [1.5, neck], [1.5, d.rail - 0.8], [0.8, d.rail], [-0.8, d.rail], [-1.5, d.rail - 0.8], [-1.5, neck], [-F, neck - 2]]).subtract(add2(grooves));
  const horse = rider(pole, RAIL, ride).subtract(heart(2.1).translate(0, ride - 5.4).extrude(2).translate(0, 0, RAIL - 0.5)), who = Array.from({ length: p.riders }, (_, i) => i & 1 ? 'a' : 'b'), some = c => who.filter(w => w === c).length;

  const same = m => m, parts = [
    { id: 'base', name: 'Base for the music box', qty: 1, color: 'a', solid: base, print: same },
    { id: 'deck', name: 'Deck with wavy track', qty: 1, color: 'a', solid: deck, print: same },
    { id: 'spindle', name: 'Column with string drum', qty: 1, color: 'a', solid: spindle, print: same },
    { id: 'roof', name: 'Roof', qty: 1, color: 'a', solid: roof, print: same },
    { id: 'horse-dark', name: 'Horse on its pole, dark', qty: some('a'), color: 'a', solid: horse, print: same, note: 'Prints lying flat' },
    { id: 'lace', name: 'Lace ring for the windows', qty: 1, color: 'b', solid: lace, print: same, note: 'Use a brim' },
    { id: 'platform', name: 'Platform', qty: 1, color: 'b', solid: platform, print: same },
    { id: 'roofring', name: 'Roof ring', qty: 1, color: 'b', solid: roofRing, print: same, note: 'Use a brim' },
    { id: 'horse-light', name: 'Horse on its pole, light', qty: some('b'), color: 'b', solid: horse, print: same, note: 'Prints lying flat' },
    { id: 'sign', name: 'Sign', qty: 1, color: 'b', solid: signPlate, print: same, note: 'Slides into the base, no glue' },
    ...(light ? [{ id: 'star', name: 'Roof star', qty: 1, color: 'b', solid: tent.flat, placed: tent.onRoof, print: same, note: 'Prints flat, folds over the roof' }] : []),
  ];

  const T = (x, y, z) => new Matrix4().makeTranslation(x, y, z);
  const rx = a => new Matrix4().makeRotationX(a), rz = a => new Matrix4().makeRotationZ(a);
  const mul = (...m) => m.reduce((a, b) => a.multiply(b), new Matrix4());
  const spin = z => s => mul(T(0, 0, z), rz(s.a)), out = (a, r, z) => [r * Math.cos(a), r * Math.sin(a), z];
  const lid = spin(zC), stage = spin(zP), away = { lace: 26, deck: 56, spindle: 92, stage: 118, horse: 146, roof: 200, star: 226, ring: 250 };
  const inst = [
    { part: 'base', at: () => T(0, 0, 0), away: [0, 0, 0], shell: true },
    { part: 'sign', at: () => inSlot, away: [0, -6, 26], shell: true },
    { part: 'lace', at: () => T(0, 0, 0.1), away: [0, 0, away.lace], shell: true },
    { part: 'deck', at: () => T(0, 0, 0), away: [0, 0, away.deck] },
    { part: 'spindle', at: spin(zP - DRUM_H), away: [0, 0, away.spindle] },
    { part: 'platform', at: stage, away: [0, 0, away.stage], shell: true },
    { part: 'roof', at: lid, away: [0, 0, away.roof], shell: true },
    { part: 'roofring', at: spin(zC + LEDGE + 0.05), away: [0, 0, away.ring], shell: true },
    ...(light ? [{ part: 'star', at: lid, away: [0, 0, away.star], shell: true }] : []),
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
    { kind: 'ring', r: d.re, tube: CORD * 0.9, at: () => mul(T(0, 0, d.zG), rx(Math.PI / 2)), away: [0, 0, away.spindle], cord: true },
  ];
  const shopping = [
    { name: '1 pull-string music box, no battery', detail: `${p.boxL} × ${p.boxW} × ${p.boxH} mm. Ask the seller which melody it plays`, tr: 'ipli müzik kutusu pilsiz', grams: BOX },
    { name: 'Double-sided tape', detail: 'One small piece under the music box so it does not rattle', tr: 'çift taraflı bant', grams: 0 },
    { name: 'A candle', detail: 'Rub a little wax on the wavy track, the string guide and the tip of the post', tr: 'mum', grams: 0 },
  ];
  const steps = [
    'Slide the sign into its frame at the front of the base, from above. Stand the lace ring in the base. Any position is right.',
    'Tape the music box into the base with the string towards the back and its hole near the top.',
    'Clip a clothes peg onto the string close to the box so it cannot slip inside, then untie or cut off the white ring. Keep the ring. Lead the string up through the slot in the deck and over the curved guide, and set the deck into the base.',
    'Lead the string through the small hole in the column, from the groove downwards, and tie a thick knot underneath. Lower the column over the post until it hangs on the tip. Wind any loose string around it, then take off the clothes peg. It must spin with one light push.',
    'Slide the platform down over the column. Drop the horses through the slots, foot first and rounded side out. They must fall under their own weight; rub the foot and the pole with fine sandpaper if they do not.',
    `${light ? 'Fold the six arms of the star gently downwards, lay it over the roof so each arm lies in its hollow, and push' : 'Push'} the crested ring over the roof${light ? ' to hold the arms down' : ''}. Guide the pole tips into the roof and press the roof onto the six-sided column.`,
    `To play it, turn the roof clockwise by hand for about ${Math.floor(turns)} turns, stop when the string gets tight, and let go.`,
    'If the music box is too weak: lead the string out through a heart at the back instead and tie the white ring back on. Pull the ring for the music and turn the carousel by hand.',
  ];
  const f = n => n.toFixed(0), vol = ids => parts.filter(q => !ids || ids.includes(q.id)).reduce((v, q) => v + q.solid.volume() * q.qty, 0);
  const riding = vol(['horse-dark', 'horse-light']) / vol(), turning = vol(['platform', 'roof', 'spindle', 'roofring', 'star']) / vol(), count = parts.reduce((n, q) => n + q.qty, 0);
  const drag = trackDrag(a => p.lift / 2 * p.waves * Math.sin(p.waves * a) / RR, p.riders, zP - d.hmin - p.lift / 2, zC - zP), foot = base.boundingBox(), crownZ = roof.boundingBox().max[2];
  const play = u => u < 0.8 ? u / 0.9 : 1 - (1 - u) ** 2 / 0.36, ease = u => u * u * (3 - 2 * u);      // steady speed, then it runs down
  const motion = { duration: 29, start: 11.2, at: t => ({ a: t < 5 ? -A * ease(t / 5) : t < 6 ? -A : t < 28 ? -A * (1 - play((t - 6) / 22)) : 0 }), label: t => t < 6 ? 'Winding by hand' : 'Music playing' };
  while (motion.start < 20 && Math.abs(Math.sin(motion.at(motion.start).a - 0.37)) > 0.02) motion.start += 0.005;   // open the view when the heart on top faces the viewer
  return { parts, inst, bought, shopping, steps, motion, dims: d, inside: true,
    sound: { kind: 'musicbox', turns },
    facts: total => {
      const printed = total - BOX, pull = (MU * turning * printed * 1 + drag * riding * printed / p.riders * RR) / (d.re - MU * POST) * BEND;   // friction at the tip of the post, on the wavy track and where the string presses the column against the post
      return [
        ['Size', `${f(foot.max[0] - foot.min[0])} × ${f(foot.max[1] - foot.min[1])} × ${f(zC + crownZ)} mm`],
        ['Pieces', `${count}, no glue`],
        ['One winding', `${turns.toFixed(1)} turns of the carousel`],
        ['String must pull', `about ${f(Math.ceil(pull / 10) * 10)} g`],
        ['Horse motion', `${p.lift} mm, ${p.waves} times a turn`],
      ];
    } };
}
