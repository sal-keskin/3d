// Plastic use, worked out the way a slicer does it: cut the part into layers, shrink each layer by the
// wall thickness, and count what is left as infill unless the layer above or below leaves it exposed.
export const MATERIALS = {
  PLA: { name: 'PLA', density: 1.24 },
  PETG: { name: 'PETG', density: 1.27 },
  TPU: { name: 'TPU', density: 1.21 },
};
const LINE = 0.45;               // width of one wall line (mm)
const SMALL = 70;                // slicers fill areas below this solid (mm2)

export function layerStats(solid, walls) {
  const b = solid.boundingBox(), z0 = b.min[2], h = b.max[2] - z0;
  const [step, skin] = h > 20 ? [0.9, 0.9] : [0.5, 1];               // thickness of a layer here, and of the solid top and bottom. Flat plates are mostly top and bottom, so low parts need finer layers
  const n = Math.max(3, Math.min(90, Math.round(h / step))), dz = h / n;
  const inset = [], area = [];
  for (let i = 0; i < n; i++) {
    const s = solid.slice(z0 + (i + 0.5) * dz);
    area.push(s.area());
    inset.push(s.offset(-walls * LINE, 'Miter', 2));
  }
  const reach = Math.max(1, Math.round(skin / dz));
  let total = 0, sparse = 0;
  for (let i = 0; i < n; i++) {
    total += area[i] * dz;
    if (i < reach || i >= n - reach || inset[i].isEmpty()) continue;
    let s = inset[i]; for (let k = 1; k <= reach && !s.isEmpty(); k++) s = s.intersect(inset[i - k]).intersect(inset[i + k]);
    for (const c of s.decompose()) if (c.area() > SMALL) sparse += c.area() * dz;
  }
  const v = solid.volume();
  return { volume: v, sparse: v * (total ? sparse / total : 0) };
}

// volume and sparse in mm3, infill 0..1 -> plastic volume in mm3
export const plasticVolume = (st, infill) => st.volume - st.sparse * (1 - infill);
export const grams = (mm3, material) => mm3 / 1000 * MATERIALS[material].density;
export const filamentMetres = mm3 => mm3 / (Math.PI * (1.75 / 2) ** 2) / 1000;
