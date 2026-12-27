// Two-colour patterns without a two-colour printer: a flat plate in the second colour is glued into a pocket.
// Also: lines and studs projected onto any surface.
import { Matrix4, Vector3 } from 'three';

export const PLATE = 1.2, SUNK = 0.9;                       // plate thickness, pocket depth (mm)

// A flat facet: o is a point on it, u and v lie in it, n points outwards. Outlines are drawn in (u, v).
// The plate is always printed flat; on mirrored facets it is simply turned over.
export function facet(o, u, v, n) {
  const U = new Vector3(...u).normalize(), N = new Vector3(...n).normalize();
  const V = new Vector3(...v).addScaledVector(U, -new Vector3(...v).dot(U)).normalize();
  const flip = new Vector3().crossVectors(U, V).dot(N) < 0;
  const place = new Matrix4().makeBasis(U, V, flip ? N.clone().negate() : N).setPosition(...o)
    .multiply(new Matrix4().makeTranslation(0, 0, flip ? SUNK - PLATE : -SUNK));
  return {
    place,
    plate: cs => cs.extrude(PLATE),
    pocket: (cs, gap = 0.15) => cs.offset(gap, 'Miter', 2).extrude(PLATE + 5).translate(0, 0, flip ? -5 : 0).transform(place.elements),
  };
}
export function facet3(a, b, c, inside) {                    // from three corners, seen from outside the point `inside`
  const A = new Vector3(...a), u = new Vector3(...b).sub(A), v = new Vector3(...c).sub(A), n = new Vector3().crossVectors(u, v);
  if (n.dot(A.clone().sub(new Vector3(...inside))) < 0) n.negate();
  const U = u.clone().normalize(), V = v.clone().addScaledVector(U, -v.dot(U)).normalize();
  return { ...facet(a, u.toArray(), v.toArray(), n.toArray()), corners: [[0, 0], [u.length(), 0], [v.dot(U), v.dot(V)]] };
}

// Cut or raise a pattern by a fixed amount on everything that faces `dir`
export const engrave = (solid, tool, dir, depth) => solid.subtract(tool.subtract(solid.translate(...dir.map(d => -d * depth))));
export const emboss = (solid, tool, dir, height) => solid.add(tool.intersect(solid.translate(...dir.map(d => d * height))));
