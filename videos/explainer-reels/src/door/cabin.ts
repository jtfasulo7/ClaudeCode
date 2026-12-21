import * as THREE from 'three';
import {Build, copies, put, type V3} from '../engine/kit';
import {dot, rng, TAU} from '../engine/surfaces';

/** Soft clay-like cartoon paint: flat colour, a little sheen, no texture. */
export const paint = (color: string, rough = 0.85, glow = '#000000', power = 0) => new THREE.MeshStandardMaterial({color, roughness: rough, metalness: 0, emissive: glow, emissiveIntensity: power});
const P = {
  log: paint('#7a4a2c'), logEnd: paint('#c08a58'), roof: paint('#3b2a24'), snow: paint('#eef4ff', 0.75), stone: paint('#6d6a70'),
  frame: paint('#f2e6cf'), glass: paint('#2a1606', 0.4, '#ffb45a', 2.4), dark: paint('#0b1220', 0.3), door: paint('#5a2f22'), knob: paint('#d9b25a', 0.35),
  bark: paint('#3e2a1e'), pine: paint('#1d3a33'), ground: paint('#dfe9f7', 0.9), curtain: paint('#b8402f', 0.9, '#ff7a2a', 0.6),
};

/** Where things are, so later shots line up with the outside. Front of the cabin faces +z. */
export const CABIN = {w: 7, d: 5.2, h: 2.7, window: [-1.6, 1.45, 2.6] as V3, door: [-3.5, 0, 0.9] as V3};

/** Front door on the LEFT side wall (matches the inside), with a step, a small roof, a porch lamp and the woodpile. Built facing +z, turned onto the wall. */
const porch = () => {
  const b = new Build(2), z = 0.02;
  b.box(P.frame, 1.2, 2.25, 0.16, [0, 1.12, z]); b.box(P.door, 0.98, 2.1, 0.12, [0, 1.07, z + 0.05]);
  for (const k of [-0.24, 0.24]) b.box(paint('#4a271c'), 0.36, 0.8, 0.04, [k, 1.45, z + 0.12]);
  b.add(P.knob, new THREE.SphereGeometry(0.06, 16, 12), [0.35, 1.02, z + 0.15]);
  b.box(P.log, 2.4, 0.2, 1.5, [0, 0.1, z + 0.75], [0, 0, 0], 0.05); b.box(P.snow, 2.3, 0.1, 1.3, [0, 0.24, z + 0.8], [0, 0, 0], 0.05);
  b.box(P.roof, 2.6, 0.12, 1.7, [0, 2.6, z + 0.8], [0.28, 0, 0], 0.04); b.box(P.snow, 2.5, 0.16, 1.6, [0, 2.71, z + 0.82], [0.28, 0, 0], 0.08);
  for (const k of [-1.15, 1.15]) b.cyl(P.log, 0.07, 2.5, [k, 1.25, z + 1.5], 'y', 10);
  b.box(P.knob, 0.16, 0.24, 0.16, [-0.8, 2.0, z + 0.12], [0, 0, 0], 0.03); b.add(paint('#fff2c8', 0.5, '#ffd27a', 4), new THREE.SphereGeometry(0.07, 16, 12), [-0.8, 1.95, z + 0.2]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4 - i; j++) b.cyl(P.log, 0.13, 0.9, [1.0 + j * 0.27 + i * 0.135, 0.36 + i * 0.23, z + 0.5], 'z', 12); // woodpile beside the door
  b.box(P.snow, 1.1, 0.12, 0.95, [1.4, 1.27, z + 0.5], [0, 0, 0], 0.06);
  const g = b.done(), bulb = new THREE.PointLight('#ffcf80', 5, 7, 1.6); bulb.position.set(-0.8, 1.9, z + 0.5); bulb.castShadow = true; bulb.shadow.mapSize.set(512, 512); g.add(bulb);
  return g;
};

const cabin = () => {
  const b = new Build(2), {w, d, h} = CABIN, R = 0.17, rows = Math.round(h / (R * 2));
  b.box(P.log, w - 0.2, h, d - 0.2, [0, h / 2, 0], [0, 0, 0], 0.05); // core, so no gap between logs ever shows through
  for (let i = 0; i < rows; i++) { // stacked logs, crossing at the corners
    const y = R + i * R * 2;
    for (const z of [-d / 2, d / 2]) b.cyl(P.log, R, w + 0.55, [0, y, z], 'x', 14);
    for (const x of [-w / 2, w / 2]) b.cyl(P.log, R * 0.96, d + 0.55, [x, y + R * 0.15, 0], 'z', 14);
    for (const x of [-w / 2 - 0.28, w / 2 + 0.28]) for (const z of [-d / 2, d / 2]) b.cyl(P.logEnd, R * 0.88, 0.03, [x, y, z], 'x', 14);
  }
  const rise = 1.9, gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
  for (const x of [-w / 2 + 0.05, w / 2 - 0.35]) b.add(P.log, new THREE.ExtrudeGeometry(gable, {depth: 0.3, bevelEnabled: false}).rotateY(Math.PI / 2), [x, h, 0]);
  const run = d / 2 + 0.55, pitch = Math.atan2(rise, d / 2), slab = Math.hypot(rise, d / 2) + 0.75;
  for (const s of [-1, 1]) { // roof along x, slopes to front (+z) and back
    const z = s * (run / 2 - 0.12), y = h + rise / 2 + 0.12;
    b.box(P.roof, w + 1.2, 0.22, slab, [0, y, z], [s * pitch, 0, 0], 0.06);
    b.box(P.snow, w + 1.1, 0.32, slab - 0.08, [0, y + 0.26, z + s * 0.04], [s * pitch, 0, 0], 0.15);
  }
  b.cyl(P.snow, 0.22, w + 1.1, [0, h + rise + 0.3, 0], 'x', 16); // snow along the ridge
  b.box(P.stone, 0.75, 2.6, 0.75, [w / 2 - 1.4, h + 1.7, -0.9], [0, 0, 0], 0.08);
  b.box(P.snow, 0.85, 0.24, 0.85, [w / 2 - 1.4, h + 3.05, -0.9], [0, 0, 0], 0.12);
  const z = d / 2 + R + 0.02;
  const win = (x: number, lit: boolean) => {
    const y = CABIN.window[1];
    b.box(lit ? P.glass : P.dark, 1.3, 1.0, 0.06, [x, y, z]);
    if (lit) for (const k of [-0.48, 0.48]) b.box(P.curtain, 0.34, 1.0, 0.04, [x + k, y, z + 0.035]);
    b.box(P.frame, 1.5, 0.12, 0.14, [x, y + 0.56, z + 0.04]); b.box(P.frame, 1.62, 0.14, 0.32, [x, y - 0.57, z + 0.1]);
    for (const k of [-0.7, 0.7]) b.box(P.frame, 0.12, 1.24, 0.14, [x + k, y, z + 0.04]);
    b.box(P.frame, 0.07, 1.0, 0.1, [x, y, z + 0.05]); b.box(P.frame, 1.3, 0.07, 0.1, [x, y, z + 0.05]);
    b.box(P.snow, 1.58, 0.14, 0.34, [x, y - 0.45, z + 0.12], [0, 0, 0], 0.07); // snow on the sill
  };
  win(CABIN.window[0], true);
  const r = rng(11);
 // drifts piled against the walls
  for (let i = 0; i < 26; i++) { const a = r() * TAU, side = i % 4, x = side < 2 ? (r() - 0.5) * w : (side === 2 ? -1 : 1) * w / 2, zz = side < 2 ? (side ? 1 : -1) * d / 2 : (r() - 0.5) * d; if (x < 0 && side === 2 && Math.abs(zz - CABIN.door[2]) < 2.6) continue; b.add(P.snow, new THREE.SphereGeometry(1, 18, 12), [x, 0, zz], [0, a, 0], [0.7 + r() * 0.6, 0.35 + r() * 0.3, 0.6 + r() * 0.4]); }
  const g = b.done(), p = porch(); p.position.set(-w / 2 - R, 0, CABIN.door[2]); p.rotation.y = -Math.PI / 2; g.add(p);
  return g;
};

/** Chunky three-tier pines with snow on each tier. */
const pine = () => {
  const b = new Build(2);
  b.cyl(P.bark, 0.16, 1.2, [0, 0.6, 0], 'y', 10);
  for (let i = 0; i < 3; i++) { const y = 1.0 + i * 1.15, r = 1.45 - i * 0.38; b.add(P.pine, new THREE.ConeGeometry(r, 1.9, 9), [0, y + 0.95, 0]); b.add(P.snow, new THREE.ConeGeometry(r * 0.62, 0.75, 9), [0, y + 1.42, 0]); }
  return b.done();
};

/** Ground with soft rolling drifts. */
const ground = () => {
  const g = new THREE.PlaneGeometry(160, 160, 120, 120).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), far = Math.min(1, Math.hypot(x, z) / 12); p.setY(i, far * (Math.sin(x * 0.35) * Math.cos(z * 0.28) * 0.35 + Math.sin(x * 0.11 + z * 0.17) * 0.6) - 0.02); }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, P.ground); m.receiveShadow = true; return m;
};

/** Snow blowing sideways through a box around `at`. Deterministic in t, so frames never flicker. */
export const blizzard = (n = 9000, size = 0.09) => {
  const r = rng(7), base = new Float32Array(n * 4), pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { base[i * 4] = r(); base[i * 4 + 1] = r(); base[i * 4 + 2] = r(); base[i * 4 + 3] = 0.6 + r() * 0.8; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({map: dot(), size, transparent: true, depthWrite: false, color: '#dfe8ff', opacity: 0.9}));
  pts.frustumCulled = false;
  const move = (t: number, at: V3, box: V3 = [30, 14, 30], wind = 4) => {
    const [W, H, D] = box;
    for (let i = 0; i < n; i++) {
      const s = base[i * 4 + 3], wob = Math.sin(t * 1.7 * s + i) * 0.4;
      const fx = (base[i * 4] + (t * wind * s) / W) % 1, fy = 1 - ((base[i * 4 + 1] + (t * 1.6 * s) / H) % 1), fz = base[i * 4 + 2];
      pos[i * 3] = at[0] + (fx - 0.5) * W + wob; pos[i * 3 + 1] = at[1] + (fy - 0.3) * H; pos[i * 3 + 2] = at[2] + (fz - 0.5) * D + wob * 0.5;
    }
    g.attributes.position.needsUpdate = true;
  };
  return {pts, move};
};

/** Outside world: cabin, forest, ground, warm window spill, moon. */
export const outside = () => {
  const group = new THREE.Group();
  group.add(cabin(), ground());
  const tree = pine(), r = rng(23);
  tree.children.forEach((c) => {
    const m = c as THREE.Mesh, t = copies(m.geometry, m.material as THREE.Material, 90), q = rng(23);
    for (let i = 0; i < 90; i++) { let x = 0, z = 0; do { x = (q() - 0.5) * 70; z = (q() - 0.5) * 70 - 8; } while (Math.hypot(x, z + 2) < 9 || (z > 2 && Math.abs(x) < 7 && z < 30)); const s = 0.9 + q() * 1.1; put(t, i, x, 0, z, s, 0, q() * TAU); }
    group.add(t);
  });
  void r;
  const spill = new THREE.SpotLight('#ffa64d', 40, 14, 0.9, 0.7, 1.6); // window light falling on the snow
  spill.position.set(CABIN.window[0], CABIN.window[1] + 0.2, CABIN.d / 2 - 0.3); spill.target.position.set(CABIN.window[0], 0, CABIN.d / 2 + 4);
  spill.castShadow = true; spill.shadow.mapSize.set(1024, 1024);
  const glow = new THREE.PointLight('#ff9a3c', 3, 4, 2); glow.position.set(CABIN.window[0], CABIN.window[1], CABIN.d / 2 + 0.6);
  const moon = new THREE.DirectionalLight('#7f9cff', 0.55); moon.position.set(-20, 30, 10);
  const sky = new THREE.HemisphereLight('#3a4f86', '#0d1424', 0.9);
  group.add(spill, spill.target, glow, moon, sky);
  return group;
};
