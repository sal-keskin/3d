import { freeAll, toMesh } from './kit.js';
import { layerStats } from './mass.js';
import { buggy, buildBuggy } from './buggy.js';
import { carousel, buildCarousel } from './carousel.js';
import { music, buildMusic } from './music.js';
import { pencil, buildPencil } from './pencil.js';
import { clock, buildClock } from './clock.js';
import { fittest, buildFittest } from './fittest.js';

export const MODELS = [
  { ...buggy, build: buildBuggy },
  { ...carousel, build: buildCarousel },
  { ...music, build: buildMusic },
  { ...pencil, build: buildPencil },
  { ...clock, build: buildClock },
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
    part.view = toMesh(part.placed || part.solid);                    // some parts print flat and are folded when they are put on
    part.bed = toMesh(bed);
    part.size = [bb.max[0], bb.max[1], bb.max[2]];
    part.outline = bed.project().offset(SPACE / 2, 'Round', 2, 16).toPolygons().map(l => Array.from(l, q => [q[0], q[1]]));   // grown by half the space between parts
    part.stats = layerStats(bed, walls);
    if (!keep) { delete part.solid; delete part.placed; }
  }
  if (!keep) freeAll();
  return model;
}

// Lay copies of every part out on square beds. One colour and one plastic per bed, so filament never has to be swapped.
// Parts are nested by their real outline on a 1 mm grid: rows of bits, so a clash is a single AND.
const BITS = 30, SPACE = 3.4;                                         // bits per word, space between parts (mm)
function stamp(part, turn) {
  const [w0, h0] = part.size, [W, H] = turn & 1 ? [h0, w0] : [w0, h0], pad = SPACE / 2, w = Math.ceil(W + SPACE), h = Math.ceil(H + SPACE);
  const loops = part.outline.map(l => l.map(([x, y]) => { const [a, b] = turn === 1 ? [h0 - y, x] : turn === 2 ? [w0 - x, h0 - y] : turn === 3 ? [y, w0 - x] : [x, y]; return [a + pad, b + pad]; }));
  const words = Math.ceil(w / BITS) + 1, rows = [];
  for (let y = 0; y < h; y++) {
    const cross = [], row = new Int32Array(words);
    for (const l of loops) for (let i = 0; i < l.length; i++) {
      const [x0, y0] = l[i], [x1, y1] = l[(i + 1) % l.length], v = y + 0.5;
      if (y0 <= v !== y1 <= v) cross.push([x0 + (v - y0) / (y1 - y0) * (x1 - x0), y1 > y0 ? 1 : -1]);
    }
    cross.sort((a, b) => a[0] - b[0]);
    for (let i = 0, n = 0; i < cross.length; i++) { if (n !== 0) for (let x = Math.max(0, Math.round(cross[i - 1][0])); x < Math.min(w, Math.round(cross[i][0])); x++) row[x / BITS | 0] |= 1 << x % BITS; n += cross[i][1]; }
    rows.push(row);
  }
  return { turn, w, h, rows };
}
function nest(items, side) {
  const beds = [], words = Math.ceil(side / BITS) + 2;
  for (const it of items) {
    let best = null;
    for (let n = 0; n <= beds.length && !best; n++) {
      if (n === beds.length) { if (n && !beds[n - 1].items.length) break; beds.push({ items: [], rows: Array.from({ length: side }, () => new Int32Array(words)) }); }
      const rows = beds[n].rows;
      for (const st of it.stamps) {
        search: for (let y = 0; y + st.h <= side; y++) {
          if (best && y + st.h > best.y + best.st.h) break;
          place: for (let x = 0; x + st.w <= side; x++) {
            const k = x / BITS | 0, b = x % BITS;
            for (let r = 0; r < st.h; r++) { const a = st.rows[r], q = rows[y + r]; for (let i = 0; i < a.length; i++) { const v = a[i]; if (v && (q[k + i] & v << b & 0x3fffffff || b && q[k + i + 1] & v >>> BITS - b)) continue place; } }
            if (!best || y + st.h < best.y + best.st.h || x < best.x) best = { n, x, y, st };
            break search;
          }
        }
      }
    }
    if (!best) continue;                                              // larger than an empty bed
    const { n, x, y, st } = best, k = x / BITS | 0, b = x % BITS;
    st.rows.forEach((a, r) => { const q = beds[n].rows[y + r]; a.forEach((v, i) => { if (v) { q[k + i] |= v << b & 0x3fffffff; if (b) q[k + i + 1] |= v >>> BITS - b; } }); });
    beds[n].items.push({ index: it.index, x, y, turn: st.turn });
  }
  return beds.filter(b => b.items.length);
}
export function arrange(parts, bed = 220, margin = 5) {
  const groups = {};
  parts.forEach((part, index) => { const key = `${part.material || ''}/${part.color}`; (groups[key] ||= []).push({ part, index }); });
  return Object.keys(groups).sort().flatMap(key => {
    const { color, material } = groups[key][0].part, side = Math.floor(bed - 2 * margin + SPACE);
    const items = groups[key].flatMap(({ part, index }) => { const stamps = [0, 1, 2, 3].map(t => stamp(part, t)); return Array.from({ length: part.qty }, () => ({ index, stamps, w: part.size[0], h: part.size[1] })); });
    let best = null;
    for (const order of [i => i.w * i.h, i => Math.max(i.w, i.h), i => Math.min(i.w, i.h)]) {
      const beds = nest([...items].sort((a, b) => order(b) - order(a)), side);
      if (!best || beds.length < best.length) best = beds;
      if (best.length < 2) break;
    }
    return best.map(b => ({ color, material, items: b.items.map(({ index, x, y, turn }) => ({ index, turn, ...corner(parts[index].size, x + margin, y + margin, turn) })) }));
  });
}
// Where a part's own origin goes, so that after `turn` quarter turns its lower left corner is at (x, y)
const corner = ([w, h], x, y, turn) => ({ x: x + [0, h, w, 0][turn], y: y + [0, 0, h, w][turn] });
