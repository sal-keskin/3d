import { freeAll, toMesh } from './kit.js';
import { layerStats } from './mass.js';
import { buggy, buildBuggy } from './buggy.js';
import { carousel, buildCarousel } from './carousel.js';
import { fittest, buildFittest } from './fittest.js';

export const MODELS = [
  { ...buggy, build: buildBuggy },
  { ...carousel, build: buildCarousel },
  { ...fittest, build: buildFittest },
];
export const defaults = m => Object.fromEntries(m.params.map(p => [p.key, p.value]));

// Put a part on the print bed: its print orientation, lowest point at z = 0, corner at the origin
export function onBed(part) {
  const m = part.print(part.solid), b = m.boundingBox();
  return m.translate(-b.min[0], -b.min[1], -b.min[2]);
}

export async function buildModel(def, params, { walls = 3, keep = false, pause } = {}) {
  const model = def.build(params);
  for (const part of model.parts) {
    if (pause) await pause();
    const status = part.solid.status();
    if (status !== 'NoError') throw new Error(`${part.name}: ${status}`);
    const bed = onBed(part), bb = bed.boundingBox();
    part.view = toMesh(part.solid);
    part.bed = toMesh(bed);
    part.size = [bb.max[0], bb.max[1], bb.max[2]];
    part.stats = layerStats(bed, walls);
    if (!keep) delete part.solid;
  }
  if (!keep) freeAll();
  return model;
}

// Lay copies of every part out on square beds. One colour and one plastic per bed, so filament never has to be swapped.
export function arrange(parts, bed = 220, gap = 4, margin = 5) {
  const groups = {};
  parts.forEach((part, index) => { const key = `${part.material || ''}/${part.color}`; (groups[key] ||= []).push({ part, index }); });
  return Object.keys(groups).sort().flatMap(key => {
    const plates = [], items = groups[key].flatMap(({ part, index }) => Array.from({ length: part.qty }, () => ({ index, w: part.size[0] + gap, h: part.size[1] + gap })));
    items.sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h);
    for (const it of items) {
      let best = null;                                             // tightest free rectangle, on the earliest bed that has room
      for (let n = 0; n <= plates.length && !best; n++) {
        if (n === plates.length) { const side = bed - 2 * margin + gap; plates.push({ color: groups[key][0].part.color, material: groups[key][0].part.material, items: [], free: [[0, 0, side, side]] }); }
        for (const [x, y, w, h] of plates[n].free) for (const turn of [false, true]) {
          const iw = turn ? it.h : it.w, ih = turn ? it.w : it.h;
          if (iw > w + 1e-6 || ih > h + 1e-6) continue;
          const score = Math.min(w - iw, h - ih);
          if (!best || score < best.score) best = { score, n, x, y, w: iw, h: ih, turn };
        }
        if (!best && n === plates.length - 1 && !plates[n].items.length) break;   // larger than an empty bed
      }
      if (!best) continue;
      const plate = plates[best.n], { x, y, w, h } = best;
      plate.items.push({ index: it.index, x: x + margin, y: y + margin, turn: best.turn });
      const cut = plate.free.flatMap(([a, b, c, e]) => x >= a + c - 1e-6 || x + w <= a + 1e-6 || y >= b + e - 1e-6 || y + h <= b + 1e-6 ? [[a, b, c, e]]
        : [[a, b, x - a, e], [x + w, b, a + c - x - w, e], [a, b, c, y - b], [a, y + h, c, b + e - y - h]].filter(r => r[2] > 1 && r[3] > 1));
      plate.free = cut.filter((r, i) => !cut.some((q, j) => i !== j && r[0] >= q[0] - 1e-6 && r[1] >= q[1] - 1e-6 && r[0] + r[2] <= q[0] + q[2] + 1e-6 && r[1] + r[3] <= q[1] + q[3] + 1e-6 && (j < i || r.some((v, k) => Math.abs(v - q[k]) > 1e-6))));
    }
    return plates.map(({ color, material, items }) => ({ color, material, items }));
  });
}
