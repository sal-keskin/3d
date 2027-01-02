// Takes still pictures of single parts and of the finished object for the order form
import * as THREE from 'three';
import { smooth } from './scene.js';

export function createCamera(model, colors) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const scene = new THREE.Scene(), lens = new THREE.PerspectiveCamera(24, 1, 1, 5000); lens.up.set(0, 0, 1);
  scene.add(new THREE.HemisphereLight('#ffffff', '#8fa3a1', 1.6), lens);
  const sun = new THREE.DirectionalLight('#ffffff', 2.4), fill = new THREE.DirectionalLight('#ffffff', 0.5); sun.position.set(-0.6, -0.5, 1.2); lens.add(fill); fill.position.set(0.4, 0, 1); scene.add(sun);
  const paint = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  function shoot(group, dir, w, h) {
    scene.add(group); group.updateMatrixWorld(true);
    const mid = new THREE.Box3().setFromObject(group).getCenter(new THREE.Vector3());
    lens.aspect = w / h; lens.updateProjectionMatrix();
    const d = dir.normalize(), fwd = d.clone().negate(), right = new THREE.Vector3().crossVectors(fwd, lens.up).normalize(), up = new THREE.Vector3().crossVectors(right, fwd), t = Math.tan(lens.fov * Math.PI / 360) * 0.92, tx = t * lens.aspect;
    let xa = -1e9, xb = 1e9, ya = -1e9, yb = 1e9;                         // as near as every corner allows, and in the middle
    group.traverse(o => { const q = o.geometry?.attributes.position, v = new THREE.Vector3(); for (let i = 0; q && i < q.count; i++) { v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld).sub(mid); const x = v.dot(right), y = v.dot(up), z = v.dot(d); xa = Math.max(xa, x + tx * z); xb = Math.min(xb, x - tx * z); ya = Math.max(ya, y + t * z); yb = Math.min(yb, y - t * z); } });
    const far = Math.max((xa - xb) / (2 * tx), (ya - yb) / (2 * t)); mid.addScaledVector(right, (xa + xb) / 2).addScaledVector(up, (ya + yb) / 2);
    lens.position.copy(mid).addScaledVector(d, far); lens.lookAt(mid);
    renderer.setSize(w * 2, h * 2, false); renderer.render(scene, lens);
    const out = document.createElement('canvas'); out.width = w * 2; out.height = h * 2; out.getContext('2d').drawImage(renderer.domElement, 0, 0);
    scene.remove(group); return out;
  }
  return {
    part(p, hex, w, h) {
      const g = new THREE.Group(), m = new THREE.Mesh(smooth(p.bed, p.crease), paint(hex)); g.add(m);
      const flat = p.size[2] < 0.2 * Math.max(p.size[0], p.size[1]), pic = shoot(g, new THREE.Vector3(-0.35, -1, flat ? 1.7 : 0.75), w, h);
      m.geometry.dispose(); m.material.dispose(); return pic;
    },
    whole(w, h) {
      const g = new THREE.Group(), s = model.motion.at(model.motion.start), mats = Object.fromEntries(['a', 'b', 'c'].map((k, i) => [k, paint(colors[i] || colors[0])])), made = {};
      for (const i of model.inst) { const p = model.parts.find(q => q.id === i.part), m = new THREE.Mesh(made[p.id] ||= smooth(p.view, p.crease), mats[p.color]); m.matrixAutoUpdate = false; m.matrix.copy(i.at(s)); g.add(m); }
      const bought = paint('#eef0ee');                                 // without the monitor a hat would float in the air
      for (const b of model.bought) if (b.kind === 'monitor') { const m = new THREE.Mesh(made.monitor ||= new THREE.BoxGeometry(b.w, b.w, b.d).translate(0, 0, -b.d / 2), bought); m.matrixAutoUpdate = false; m.matrix.copy(b.at(s)); g.add(m); }
      const front = model.look?.assembled; if (front) sun.position.set(-0.6, -1.3, 1);          // the same side as on the page, with light on the face
      const pic = shoot(g, new THREE.Vector3(...(front || [0.6, -1.25, 0.42])), w, h); sun.position.set(-0.6, -0.5, 1.2); Object.values(made).forEach(q => q.dispose()); Object.values(mats).forEach(q => q.dispose()); return pic;
    },
    close() { renderer.dispose(); renderer.forceContextLoss(); },
  };
}
