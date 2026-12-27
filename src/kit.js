// Thin layer over the Manifold solid-geometry kernel. All units are millimetres, Z is up.
import Module from 'manifold-3d';

export let Manifold, CrossSection, Mesh;
let pool = [];

// Manifold objects live in WASM memory and must be freed by hand. Every object any call returns
// is remembered here, so a finished model can release everything it created at once.
function track(cls, statics) {
  const wrap = (holder, name) => {
    const f = holder[name];
    if (typeof f !== 'function' || name === 'constructor' || name === 'delete') return;
    holder[name] = function (...a) {
      const r = f.apply(this, a);
      for (const o of Array.isArray(r) ? r : [r]) if (o && typeof o.delete === 'function') pool.push(o);
      return r;
    };
  };
  for (let proto = cls.prototype; proto && !Object.hasOwn(proto, 'isDeleted') && proto !== Object.prototype; proto = Object.getPrototypeOf(proto)) {   // the methods sit on a parent class
    for (const n of Object.getOwnPropertyNames(proto)) if (Object.getOwnPropertyDescriptor(proto, n).writable) wrap(proto, n);
  }
  for (const n of statics) wrap(cls, n);
}

export async function initKit(options) {
  if (Manifold) return;
  const m = await Module(options);
  m.setup();
  ({ Manifold, CrossSection, Mesh } = m);
  track(Manifold, ['cube', 'cylinder', 'sphere', 'extrude', 'revolve', 'union', 'difference', 'intersection', 'hull', 'levelSet']);
  track(CrossSection, ['square', 'circle', 'union', 'difference', 'intersection', 'hull']);
}

export const keep = o => { pool.push(o); return o; };          // remember an object made with `new`
export function freeAll() {
  const seen = new Set();
  for (const o of pool) if (!seen.has(o)) { seen.add(o); try { o.delete(); } catch { /* already gone */ } }
  pool = [];
}

export const segs = r => Math.max(16, Math.min(128, Math.ceil(r * 7 / 4) * 4));
export const cyl = (h, r, r2 = r) => Manifold.cylinder(h, r, r2, segs(Math.max(r, r2)));
export const box = (x0, x1, y0, y1, z0, z1) => Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate(x0, y0, z0);
// Points may be listed in either direction; clockwise outlines are reversed so they stay solid
export const poly = pts => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; a += x0 * y1 - x1 * y0; }
  return keep(new CrossSection([a < 0 ? pts.slice().reverse() : pts]));
};
export const circle = r => CrossSection.circle(r, segs(r));
export const union = list => Manifold.union(list);
// Side profile drawn in (x, z), extruded along Y from y0 to y1
export const sideY = (cs, y0, y1) => cs.extrude(y1 - y0).rotate(90, 0, 0).translate(0, y1, 0);

// Plain arrays, safe to keep after freeAll()
export function toMesh(m) {
  const g = m.getMesh();
  const n = g.numProp, src = g.vertProperties, count = src.length / n;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = src[i * n + k];
  return { pos, tri: new Uint32Array(g.triVerts) };
}
