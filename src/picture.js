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
    const box = new THREE.Box3().setFromObject(group), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    lens.aspect = w / h; lens.updateProjectionMatrix();
    const d = dir.normalize(), fwd = d.clone().negate(), right = new THREE.Vector3().crossVectors(fwd, lens.up).normalize(), up = new THREE.Vector3().crossVectors(right, fwd), t = Math.tan(lens.fov * Math.PI / 360) * 0.9;
    let far = 0;
    for (let i = 0; i < 8; i++) { const v = new THREE.Vector3((i & 1 ? 1 : -1) * size.x / 2, (i & 2 ? 1 : -1) * size.y / 2, (i & 4 ? 1 : -1) * size.z / 2); far = Math.max(far, Math.abs(v.dot(right)) / (t * lens.aspect) - v.dot(fwd), Math.abs(v.dot(up)) / t - v.dot(fwd)); }
    lens.position.copy(mid).addScaledVector(d, far); lens.lookAt(mid);
    renderer.setSize(w * 2, h * 2, false); renderer.render(scene, lens);
    const out = document.createElement('canvas'); out.width = w * 2; out.height = h * 2; out.getContext('2d').drawImage(renderer.domElement, 0, 0);
    scene.remove(group); return out;
  }
  return {
    part(p, hex, w, h) {
      const g = new THREE.Group(), m = new THREE.Mesh(smooth(p.bed), paint(hex)); g.add(m);
      const flat = p.size[2] < 0.2 * Math.max(p.size[0], p.size[1]), pic = shoot(g, new THREE.Vector3(-0.35, -1, flat ? 1.7 : 0.75), w, h);
      m.geometry.dispose(); m.material.dispose(); return pic;
    },
    whole(w, h) {
      const g = new THREE.Group(), s = model.motion.at(model.motion.start), mats = Object.fromEntries(['a', 'b', 'c'].map((k, i) => [k, paint(colors[i] || colors[0])])), made = {};
      for (const i of model.inst) { const p = model.parts.find(q => q.id === i.part), m = new THREE.Mesh(made[p.id] ||= smooth(p.view), mats[p.color]); m.matrixAutoUpdate = false; m.matrix.copy(i.at(s)); g.add(m); }
      const pic = shoot(g, new THREE.Vector3(0.6, -1.25, 0.42), w, h); Object.values(made).forEach(q => q.dispose()); Object.values(mats).forEach(q => q.dispose()); return pic;
    },
    close() { renderer.dispose(); renderer.forceContextLoss(); },
  };
}
