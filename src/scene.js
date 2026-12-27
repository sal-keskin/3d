import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { TRACK } from './buggy.js';

const PAINT = { a: '#d3271b', b: '#2a2d33', c: '#b9bec4', rubber: '#15171a' };
const BED = 220;

export function smooth(mesh) {                                         // round faces shade softly, real edges stay sharp
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(mesh.pos, 3));
  g.setIndex(new THREE.BufferAttribute(mesh.tri, 1));
  return toCreasedNormals(g, 0.6);
}

export function createScene(canvas, { onPick, covered = () => [0, 0] }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 5, 6000);
  camera.up.set(0, 0, 1);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.maxPolarAngle = Math.PI * 0.52;
  controls.minDistance = 60; controls.maxDistance = 2500;
  let dirty = true;
  controls.addEventListener('change', () => { dirty = true; });

  scene.add(new THREE.HemisphereLight('#ffffff', '#9fb0ae', 1.7));
  const sun = new THREE.DirectionalLight('#fff4e0', 2.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.6; sun.shadow.bias = -0.0004;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight('#eaf6ff', 0.95);          // soft light from the viewer, so parts under a roof stay readable
  camera.add(fill); fill.position.set(0.3, -0.1, 1); fill.target.position.set(0, 0, -1); camera.add(fill.target); scene.add(camera);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.ShadowMaterial({ opacity: 0.34 }));
  floor.receiveShadow = true; floor.position.z = -0.6;
  scene.add(floor);

  const mats = Object.fromEntries(Object.entries(PAINT).map(([k, c]) => [k, new THREE.MeshStandardMaterial({ color: c, roughness: k === 'rubber' ? 0.9 : 0.55 })]));
  const glow = Object.fromEntries(Object.entries(mats).map(([k, m]) => { const g = m.clone(); g.emissive.set('#19b7a6'); g.emissiveIntensity = 0.55; return [k, g]; }));
  function plastics(list) { ['a', 'b', 'c'].forEach((k, i) => { const c = list[i] || list[0]; mats[k].color.set(c); glow[k].color.set(c); }); dirty = true; }
  const steel = new THREE.MeshStandardMaterial({ color: '#c3cad1', roughness: 0.32, metalness: 0.65 });
  const white = new THREE.MeshStandardMaterial({ color: '#fbfbf8', roughness: 0.35 }), cord = new THREE.MeshStandardMaterial({ color: '#d8cfae', roughness: 0.9 });
  const brass = new THREE.MeshStandardMaterial({ color: '#d2a85a', roughness: 0.35, metalness: 0.55 });
  const rubber = mats.rubber, band = new THREE.MeshStandardMaterial({ color: '#c79a5b', roughness: 0.8 });

  const root = new THREE.Group(), extras = new THREE.Group(), bedGroup = new THREE.Group(), road = new THREE.Group();
  scene.add(root, bedGroup, road);
  root.add(extras);
  let model = null, parts = [], boughtMeshes = [], picked = null, modelId = '';
  const shift = new THREE.Matrix4();

  const geo = smooth;
  const add = (parent, g, m, cast = true) => {
    const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o;
  };
  const clear = group => { group.traverse(o => o.geometry?.dispose()); group.clear(); };

  class Helix extends THREE.Curve {
    constructor(r, turns, len) { super(); Object.assign(this, { r, turns, len }); }
    getPoint(t, v = new THREE.Vector3()) { const a = t * this.turns * 2 * Math.PI; return v.set(this.r * Math.cos(a), this.r * Math.sin(a), t * this.len); }
  }

  function makeBought(b) {
    const g = new THREE.Group(); extras.add(g); g.matrixAutoUpdate = false;
    if (b.kind === 'rod') add(g, new THREE.CylinderGeometry(b.r, b.r, b.len, 24), steel);
    if (b.kind === 'ring') add(g, new THREE.TorusGeometry(b.r, b.tube, 14, 56).rotateX(Math.PI / 2), b.cord ? cord : rubber);
    if (b.kind === 'musicbox') add(g, new RoundedBoxGeometry(...b.size, 5, 6).translate(0, 0, b.size[2] / 2), white);
    if (b.kind === 'cord') { const c = new THREE.CurvePath(), v = b.path.map(q => new THREE.Vector3(...q)); v.slice(1).forEach((q, i) => c.add(new THREE.LineCurve3(v[i], q))); add(g, new THREE.TubeGeometry(c, 160, b.r, 8), cord); }
    if (b.kind === 'spring') add(g, new THREE.TubeGeometry(new Helix(b.r, b.coils, 22), b.coils * 18, b.wire, 6).scale(1, 1, 1 / 22), steel);
    if (b.kind === 'washer') {
      const ring = new THREE.Shape().absarc(0, 0, b.r, 0, 2 * Math.PI); ring.holes.push(new THREE.Path().absarc(0, 0, b.hole, 0, 2 * Math.PI, true));
      add(g, new THREE.ExtrudeGeometry(ring, { depth: b.t - 0.5, bevelThickness: 0.25, bevelSize: 0.25, bevelOffset: -0.25, bevelSegments: 1, curveSegments: 40 }).translate(0, 0, 0.25), steel);
    }
    if (b.kind === 'nut') {
      const hex = new THREE.Shape(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(b.r * Math.cos(i * Math.PI / 3), b.r * Math.sin(i * Math.PI / 3)))); hex.holes.push(new THREE.Path().absarc(0, 0, b.hole, 0, 2 * Math.PI, true));
      add(g, new THREE.ExtrudeGeometry(hex, { depth: b.t, bevelEnabled: false, curveSegments: 32 }), brass);
    }
    if (b.kind === 'movement') {                                          // front at z = 0, battery at the top, setting wheel on the back
      const h = b.w / 2, black = new THREE.MeshStandardMaterial({ color: '#1d1f22', roughness: 0.6 }), grey = new THREE.MeshStandardMaterial({ color: '#d7dadc', roughness: 0.6 }), white = new THREE.MeshStandardMaterial({ color: '#f4f4f1', roughness: 0.5 });
      const slab = (y0, y1, z0, z1, r) => { const s = new THREE.Shape(), x = h; s.moveTo(-x + r, y0); s.lineTo(x - r, y0); s.quadraticCurveTo(x, y0, x, y0 + r); s.lineTo(x, y1 - r); s.quadraticCurveTo(x, y1, x - r, y1); s.lineTo(-x + r, y1); s.quadraticCurveTo(-x, y1, -x, y1 - r); s.lineTo(-x, y0 + r); s.quadraticCurveTo(-x, y0, -x + r, y0); return new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0); };
      const shaft = (r, z0, z1, m, sides = 32) => add(g, new THREE.CylinderGeometry(r, r, z1 - z0, sides).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2), m);
      add(g, slab(-h, h, -b.d * 0.5, 0, 7), black); add(g, slab(-h, h - 17, -b.d, -b.d * 0.5, 4), black);
      const cell = (r, x0, x1, m) => add(g, new THREE.CylinderGeometry(r, r, x1 - x0, 32).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, h - 8.6, 7.1 - b.d), m);
      cell(7, -24, 14, grey); cell(7.02, 14, 24, brass); cell(2.7, 24, 25.2, steel);
      const wheel = new THREE.Shape(Array.from({ length: 96 }, (_, i) => { const a = i / 48 * Math.PI, r = i % 4 < 2 ? 8.2 : 7.7; return new THREE.Vector2(b.wheel[0] + r * Math.cos(a), b.wheel[1] + r * Math.sin(a)); }));
      add(g, new THREE.ExtrudeGeometry(wheel, { depth: 0.8, bevelEnabled: false }).translate(0, 0, -b.d - 0.8), grey);
      shaft(b.collar[0], 0, b.collar[1], black); shaft(b.thread, 0, b.len, brass); shaft(b.hourR, b.len, b.len + b.hour[1], white); shaft(b.minuteR, b.len, b.len + b.minute[1], white); shaft(0.5, b.len, b.len + b.minute[1] + 1.2, steel);
    }
    if (b.kind === 'foot') add(g, new THREE.CylinderGeometry(b.r - 0.6, b.r, b.len, 32).rotateX(-Math.PI / 2).translate(0, 0, b.len / 2), rubber);
    if (b.kind === 'pencil') {                                           // six-sided pencil, point up
      const coat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.5 }), wood = new THREE.MeshStandardMaterial({ color: '#dcbd90', roughness: 0.8 }), lead = new THREE.MeshStandardMaterial({ color: '#2b2d30', roughness: 0.5 });
      const cone = 17, tip = 4.5, body = b.len - cone, rim = b.r * tip / cone, flat = o => toCreasedNormals(o, 0.6);
      add(g, flat(new THREE.CylinderGeometry(b.r, b.r, body, 6).rotateX(Math.PI / 2).translate(0, 0, body / 2)), coat);
      add(g, new THREE.CylinderGeometry(rim, b.r * 0.93, cone - tip, 24).rotateX(Math.PI / 2).translate(0, 0, body + (cone - tip) / 2), wood);
      add(g, new THREE.CylinderGeometry(0.3, rim, tip, 24).rotateX(Math.PI / 2).translate(0, 0, b.len - tip / 2), lead);
    }
    if (b.kind === 'n20') {
      add(g, new THREE.BoxGeometry(12, 10, 9).translate(0, 0, -4.5), new THREE.MeshStandardMaterial({ color: '#d8b36a', roughness: 0.35, metalness: 0.6 }));
      add(g, new THREE.BoxGeometry(12, 10, 15).translate(0, 0, -16.5), steel);
      add(g, new THREE.CylinderGeometry(1.5, 1.5, 10, 20).rotateX(Math.PI / 2).translate(0, 0, 5), steel);
    }
    if (b.kind === 'band') {
      g.matrixAutoUpdate = true;
      const legs = [1, -1].map(() => add(g, new THREE.BoxGeometry(1, 1.1, 1.8), band));
      const nose = add(g, new THREE.BoxGeometry(1.1, 9.4, 1.8), band);
      const wrap = add(g, new THREE.CylinderGeometry(1, 1, 7, 28), band);
      g.userData.band = { legs, nose, wrap };
    }
    return g;
  }

  function placeBand(g, st, off) {
    const { legs, nose, wrap } = g.userData.band, v = new THREE.Vector3();
    g.position.copy(off);
    legs.forEach((leg, i) => {
      const s = i ? -1 : 1, a = st.hook.clone().setY(s * 4.4), b = st.end.clone().setY(s * (st.wound ? 1.8 : 0.9));
      v.subVectors(b, a);
      leg.position.copy(a).addScaledVector(v, 0.5); leg.scale.set(v.length(), 1, 1);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), v.normalize());
    });
    nose.position.copy(st.hook); nose.position.x += 0.3;
    wrap.visible = st.wound; wrap.position.copy(st.axle); wrap.scale.set(st.grip, 1, st.grip);
  }

  function setModel(id, m, plates) {
    model = m; modelId = id;
    for (const g of [bedGroup, extras]) clear(g);
    for (const { mesh } of parts) root.remove(mesh);
    const shared = Object.fromEntries(m.parts.map(p => [p.id, geo(p.view)]));
    for (const p of parts) p.mesh.geometry.dispose();
    parts = m.inst.map(inst => {
      const part = m.parts.find(p => p.id === inst.part), mesh = new THREE.Mesh(shared[part.id], mats[part.color]);
      mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      mesh.userData = { id: part.id, paint: part.color };
      root.add(mesh);
      return { inst, mesh };
    });
    boughtMeshes = m.bought.map(b => ({ b, g: makeBought(b) }));

    const bedGeo = m.parts.map(p => geo(p.bed));
    plates.forEach(({ items }, n) => {
      const g = new THREE.Group(); g.position.set((n - (plates.length - 1) / 2) * (BED + 25) - BED / 2, -BED / 2, 0); bedGroup.add(g);
      const sheet = add(g, new THREE.BoxGeometry(BED, BED, 3).translate(BED / 2, BED / 2, -1.55), new THREE.MeshStandardMaterial({ color: '#b9c6c9', roughness: 0.95 }), false);
      sheet.userData.bed = true;
      const grid = new THREE.GridHelper(BED, 22, '#8c9ea2', '#a3b2b6'); grid.rotation.x = Math.PI / 2; grid.position.set(BED / 2, BED / 2, 0.02); g.add(grid);
      for (const it of items) {
        const p = m.parts[it.index], o = add(g, bedGeo[it.index], mats[p.color]);
        o.position.set(it.x, it.y, 0); o.rotation.z = it.turn * Math.PI / 2; o.userData = { id: p.id, paint: p.color };
      }
    });
    clear(road);
    if (id === 'buggy') buildRoad(m);
    undress(); highlight(picked);
    dirty = true;
  }

  function buildRoad(m) {
    const w = 2 * (m.dims.inner + m.dims.W) + 34;
    const base = add(road, new THREE.PlaneGeometry(TRACK.period * 9, w), roadMat, false); base.position.z = -0.3; base.userData.fixed = true;
    const moving = new THREE.Group(); road.add(moving); road.userData.moving = moving;
    for (let k = -4; k <= 4; k++) {
      for (const [x, h] of TRACK.bumps) {
        const r = TRACK.radius, c = r - h, half = Math.acos(c / r), len = w - 6;
        const s = new THREE.Shape(); s.absarc(0, 0, r, Math.PI / 2 - half, Math.PI / 2 + half);
        const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 20 }).translate(0, -c, 0).rotateX(Math.PI / 2);
        const o = add(moving, g, bumpMat); o.position.set(x + k * TRACK.period, len / 2, 0);
      }
      for (let j = 0; j < 6; j++) { const d = add(moving, new THREE.PlaneGeometry(20, 2.4), dashMat, false); d.position.set(k * TRACK.period + j * TRACK.period / 6, 0, -0.1); }
    }
  }
  const roadMat = new THREE.MeshLambertMaterial(), bumpMat = new THREE.MeshLambertMaterial({ color: '#f3efe2' }), dashMat = new THREE.MeshLambertMaterial();

  let view = 'assembled', explode = 0, explodeTo = 0;
  const off = new THREE.Vector3();
  function pose(t) {
    if (!model) return;
    const s = model.motion.at(t);
    for (const { inst, mesh } of parts) {
      const [x, y, z] = inst.away;
      mesh.matrix.multiplyMatrices(shift.makeTranslation(x * explode, y * explode, z * explode), inst.at(s));
      mesh.matrixWorldNeedsUpdate = true;
    }
    for (const { b, g } of boughtMeshes) {
      off.fromArray(b.away).multiplyScalar(explode);
      const m = b.at(s);
      if (b.together) g.visible = explode < 0.05;
      if (b.kind === 'band') { g.visible = explode < 0.05; placeBand(g, m, off); }
      else { g.matrix.multiplyMatrices(shift.makeTranslation(off.x, off.y, off.z), m); g.matrixWorldNeedsUpdate = true; }
    }
    root.position.z = modelId === 'buggy' ? explode * 36 : 0;
    if (road.userData.moving && modelId === 'buggy') {
      road.userData.moving.position.x = -(((s.x % TRACK.period) + TRACK.period) % TRACK.period);
    }
    dirty = true;
  }

  function frame(instant) {
    if (!model) return;
    const box = new THREE.Box3();
    if (view === 'bed') box.setFromObject(bedGroup);
    else {
      const e = explode; explode = explodeTo; pose(model.motion.start); root.updateMatrixWorld(true);
      for (const { mesh } of parts) if (mesh.visible) box.expandByObject(mesh);
      for (const { b, g } of boughtMeshes) if (g.visible && (view === 'inside' || b.frame)) box.expandByObject(g);
      explode = e; pose(lastT);
    }
    const c = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    const dir = (view === 'bed' ? new THREE.Vector3(0, -0.62, 1) : model.look?.[view] ? new THREE.Vector3(...model.look[view]) : modelId === 'music' ? (view === 'inside' ? new THREE.Vector3(1.1, 1.05, 0.5) : new THREE.Vector3(0.5, -1.3, 0.3)) : modelId === 'carousel' ? new THREE.Vector3(0.8, -1.25, 0.22) : modelId === 'fittest' ? new THREE.Vector3(0.25, -1, 0.95) : view === 'inside' ? new THREE.Vector3(-0.95, -1.05, 1.05) : new THREE.Vector3(0.95, -1.25, 0.72)).normalize();
    // distance at which every corner of the box is inside the view
    const fwd = dir.clone().negate(), right = new THREE.Vector3().crossVectors(fwd, camera.up).normalize(), upv = new THREE.Vector3().crossVectors(right, fwd);
    const [above, below] = covered(), H = canvas.clientHeight || 1, open = Math.max(0.4, (H - above - below) / H);         // buttons lie over the top and bottom of the view
    const full = Math.tan(camera.fov * Math.PI / 360), ty = full * 0.95 * open, tx = full * 0.92 * camera.aspect;
    let dist = 0;
    for (let i = 0; i < 8; i++) {
      const v = new THREE.Vector3((i & 1 ? 1 : -1) * size.x / 2, (i & 2 ? 1 : -1) * size.y / 2, (i & 4 ? 1 : -1) * size.z / 2);
      dist = Math.max(dist, Math.abs(v.dot(right)) / tx - v.dot(fwd), Math.abs(v.dot(upv)) / ty - v.dot(fwd));
    }
    c.addScaledVector(upv, full * dist * (above - below) / H);
    goal = { pos: c.clone().addScaledVector(dir, dist), target: c, left: instant ? 0 : 1 };
    const span = Math.max(size.x, size.y, size.z) * 0.95 + 30, cam = sun.shadow.camera;
    sun.target.position.copy(c); sun.position.copy(c).add(new THREE.Vector3(-0.55, -0.65, 1.5).multiplyScalar(span * 1.6));
    Object.assign(cam, { left: -span, right: span, top: span, bottom: -span, near: 1, far: span * 6 }); cam.updateProjectionMatrix();
    if (instant) { camera.position.copy(goal.pos); controls.target.copy(goal.target); goal = null; controls.update(); }
    dirty = true;
  }
  let goal = null, lastT = 0;
  controls.addEventListener('start', () => { goal = null; });

  // The inside view takes the body off so the drive can be seen working
  function undress() { for (const { inst, mesh } of parts) mesh.visible = !(view === 'inside' && inst.shell); for (const { b, g } of boughtMeshes) if (b.shell) g.visible = view !== 'inside'; }

  function setView(v, instant) {
    view = v; explodeTo = v === 'exploded' ? 1 : 0;
    if (instant) explode = explodeTo;
    undress();
    root.visible = v !== 'bed'; bedGroup.visible = v === 'bed'; road.visible = v !== 'bed' && modelId === 'buggy';
    frame(instant);
  }

  function highlight(id) {
    picked = id;
    const paint = o => { if (o.userData?.id) o.material = (o.userData.id === id ? glow : mats)[o.userData.paint]; };
    root.traverse(paint); bedGroup.traverse(paint);
    dirty = true;
  }

  // A tap that did not drag selects a part
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    const r = canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), camera);
    const hit = ray.intersectObjects(view === 'bed' ? [bedGroup] : parts.map(p => p.mesh).filter(o => o.visible), true).find(h => h.object.isMesh);
    onPick(hit?.object.userData.id ?? null);
  });

  function colours({ stage, road: r, dash }) {
    scene.background = new THREE.Color(stage);
    roadMat.color.set(r); dashMat.color.set(dash);
    dirty = true;
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(w, h, false);
    const before = camera.aspect; camera.aspect = w / h; camera.updateProjectionMatrix();
    if (Math.abs(before - camera.aspect) > 0.02) frame(true);
    dirty = true;
  }
  new ResizeObserver(resize).observe(canvas);

  function tick(t, dt) {
    const moved = t !== lastT; lastT = t;
    if (explode !== explodeTo) { const k = 1 - Math.exp(-dt * 7); explode += (explodeTo - explode) * k; if (Math.abs(explode - explodeTo) < 0.004) explode = explodeTo; pose(t); }
    else if (moved) pose(t);
    if (goal) {
      const k = 1 - Math.exp(-dt * 7);
      camera.position.lerp(goal.pos, k); controls.target.lerp(goal.target, k); dirty = true;
      if (camera.position.distanceTo(goal.pos) < 0.5) goal = null;
    }
    controls.update();
    if (dirty) { renderer.render(scene, camera); dirty = false; }
  }
  return { setModel, setView, frame, pose: t => { lastT = t; pose(t); }, tick, highlight, colours, plastics, resize };
}
