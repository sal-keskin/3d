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

// Lay copies of every part out in rows on square beds
export function arrange(parts, bed = 220, gap = 5) {
  const items = [];
  parts.forEach((part, index) => {
    for (let k = 0; k < part.qty; k++) {
      const [w, h] = part.size;
      items.push({ index, w, h });
    }
  });
  items.sort((a, b) => b.h - a.h || b.w - a.w);
  const margin = 5, plates = [];
  for (const it of items) {
    let spot = null;
    for (let pl = 0; pl < plates.length && !spot; pl++) {
      for (const row of plates[pl].rows) if (it.h <= row.h && row.x + it.w <= bed - margin) { spot = [pl, row]; break; }
      if (!spot) {
        const last = plates[pl].rows.at(-1), y = last.y + last.h + gap;
        if (y + it.h <= bed - margin) { const row = { x: margin, y, h: it.h }; plates[pl].rows.push(row); spot = [pl, row]; }
      }
    }
    if (!spot) { const row = { x: margin, y: margin, h: it.h }; plates.push({ rows: [row], items: [] }); spot = [plates.length - 1, row]; }
    const [pl, row] = spot;
    plates[pl].items.push({ index: it.index, x: row.x, y: row.y });
    row.x += it.w + gap;
  }
  return plates.map(p => p.items);
}
