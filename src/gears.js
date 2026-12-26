import { poly } from './kit.js';

// Outline of a spur gear with real involute flanks. A tooth is centred on angle 0.
// thin: how much each tooth is narrowed at the pitch circle, for running clearance.
export function gearOutline(module, teeth, { pressure = 20, thin = 0.15 } = {}) {
  const pr = module * teeth / 2, alpha = pressure * Math.PI / 180;
  const base = pr * Math.cos(alpha), tip = pr + module, root = pr - 1.25 * module;
  const inv = a => Math.tan(a) - a;
  const half = (Math.PI * module / 2 - thin) / 2 / pr;                 // half tooth angle at the pitch circle
  const at = r => half + inv(alpha) - inv(Math.acos(Math.min(1, base / r)));
  const steps = 7, r0 = Math.max(base, root), pts = [];
  for (let t = 0; t < teeth; t++) {
    const c = t * 2 * Math.PI / teeth, side = [];
    if (root < base) side.push([root, at(base)]);
    for (let i = 0; i <= steps; i++) { const r = r0 + (tip - r0) * i / steps; side.push([r, at(r)]); }
    for (const [r, a] of side) pts.push([r * Math.cos(c - a), r * Math.sin(c - a)]);
    for (const [r, a] of side.reverse()) pts.push([r * Math.cos(c + a), r * Math.sin(c + a)]);
  }
  return poly(pts);
}
