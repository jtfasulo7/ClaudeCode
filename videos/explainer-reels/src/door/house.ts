import * as THREE from 'three';
import {Build, type V3} from '../engine/kit';
import {paint} from './cabin';

/** Inside the cabin. Living room x -3.5..3.5, z -2.6..2.6; the front door is in the LEFT wall (x -3.5), so it is
 * screen-left in every living-room shot. Hall leaves the back wall at x 2.6 and runs to z -10; bedroom off its
 * right side, office off its left. The interior sits at IN, away from the outside set. */
export const IN: V3 = [0, 0, -400];
export const H = {doorZ: 0.9, hallX: 2.6, bedDoorZ: -5.2, officeDoorZ: -8.4, couch: [-0.3, 1.25] as [number, number], tv: [-0.3, -2.5] as [number, number]};
const T = 0.12, HT = 2.6;

export const M = {
  plank: paint('#6b4630'), plank2: paint('#5a3a28'), floor: paint('#4a3122'), rug: paint('#7d2f2a'), ceil: paint('#3b2a20'),
  couch: paint('#4f5e4a'), cushion: paint('#5d6d56'), wood: paint('#7a5236'), dark: paint('#151515', 0.5), steel: paint('#2a2a2c', 0.35),
  door: paint('#5a2f22'), knob: paint('#d9b25a', 0.35), frame: paint('#3e281c'), bed: paint('#3b2b22'), sheet: paint('#c9cfd8'), quilt: paint('#5b6f93'),
  pillow: paint('#e6e8ee'), hair2: paint('#5a3320'), skin: paint('#e8b48f', 0.7), shirt: paint('#a3352c'), jeans: paint('#2f4a6e'), boot: paint('#3a2a20'),
  hair: paint('#3e2a1c'), white: paint('#f4f1ea', 0.5), black: paint('#0d0d0d', 0.4), lampshade: paint('#e8d3a8', 0.8, '#ffb35a', 1.2),
  stove: paint('#1c1c1e', 0.6), fire: paint('#2a0a00', 0.6, '#ff7a1a', 3), cold: paint('#000000', 1, '#9fc4ff', 2.5), leather: paint('#4a2e1c', 0.6), gun: paint('#1d1e21', 0.3),
};

/** Axis-aligned wall from a to b (x or z), with openings [from, to, y0, y1] measured along it. */
const wall = (b: Build, m: THREE.Material, a: [number, number], c: [number, number], holes: [number, number, number, number][] = [], h = HT) => {
  const alongX = a[1] === c[1], L = alongX ? c[0] - a[0] : c[1] - a[1];
  const seg = (s0: number, s1: number, y0: number, y1: number) => {
    if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return;
    const mid = (s0 + s1) / 2, w = s1 - s0, y = (y0 + y1) / 2;
    if (alongX) b.box(m, w, y1 - y0, T, [a[0] + mid, y, a[1]], [0, 0, 0], 0.01); else b.box(m, T, y1 - y0, w, [a[0], y, a[1] + mid], [0, 0, 0], 0.01);
  };
  const hs = [...holes].sort((p, q) => p[0] - q[0]); let s = 0;
  for (const [h0, h1, y0, y1] of hs) { seg(s, h0, 0, h); seg(h0, h1, 0, y0); seg(h0, h1, y1, h); s = h1; }
  seg(s, L, 0, h);
};

/** TV picture: a football game seen from the high camera, players drifting. */
const tvPicture = () => {
  const c = document.createElement('canvas'); c.width = 320; c.height = 180; const g = c.getContext('2d')!, tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const draw = (t: number) => {
    const pan = (t * 18) % 40;
    g.fillStyle = '#2f7d3a'; g.fillRect(0, 0, 320, 180); g.fillStyle = '#3a8c45'; for (let x = -40; x < 360; x += 40) g.fillRect(x - pan, 0, 20, 180);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2; for (let x = -40; x < 360; x += 40) { g.beginPath(); g.moveTo(x - pan, 0); g.lineTo(x - pan, 180); g.stroke(); }
    for (let i = 0; i < 14; i++) { const x = (i * 53 + Math.sin(t * 1.3 + i) * 30 + 400 - pan * 2) % 320, y = 30 + ((i * 37) % 130) + Math.cos(t + i * 2) * 8; g.fillStyle = i % 2 ? '#e8e8e8' : '#b22a2a'; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(10, 150, 120, 20); // score bug, no words
    g.fillStyle = '#ffffff'; g.fillRect(16, 156, 26, 8); g.fillRect(70, 156, 26, 8);
    tex.needsUpdate = true;
  };
  draw(0); return {tex, draw};
};

/** Phone lock screen: empty signal bars and a cross. */
const phoneScreen = () => {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#0c1424'; g.fillRect(0, 0, 128, 256); g.fillStyle = '#1b2a48'; g.fillRect(0, 120, 128, 136);
  g.strokeStyle = '#8a93a6'; g.lineWidth = 3; for (let i = 0; i < 4; i++) g.strokeRect(30 + i * 15, 70 - i * 9, 9, 18 + i * 9);
  g.strokeStyle = '#ff4b4b'; g.lineWidth = 6; g.beginPath(); g.moveTo(80, 92); g.lineTo(102, 114); g.moveTo(102, 92); g.lineTo(80, 114); g.stroke();
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
};

/** A plain cartoon person: joints are groups, so a pose is a handful of angles. Faces +z. */
export type Pose = {x: number; z: number; yaw: number; hip: number; lean: number; legs: [[number, number], [number, number]]; arms: [[number, number, number], [number, number, number]]; head: [number, number]};
export const STAND: Pose = {x: 0, z: 0, yaw: 0, hip: 0.92, lean: 0, legs: [[0, 0], [0, 0]], arms: [[0.05, 0.08, -0.15], [0.05, -0.08, -0.15]], head: [0, 0]};
const cap = (r: number, len: number, m: THREE.Material, y: number, s: V3 = [1, 1, 1]) => { const k = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), m); k.position.y = y; k.scale.set(...s); k.castShadow = true; k.receiveShadow = true; return k; };
const ball = (r: number, m: THREE.Material, at: V3, s: V3 = [1, 1, 1]) => { const k = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), m); k.position.set(...at); k.scale.set(...s); k.castShadow = true; k.receiveShadow = true; return k; };
const grp = (at: V3 = [0, 0, 0], ...kids: THREE.Object3D[]) => { const g = new THREE.Group(); g.position.set(...at); g.add(...kids); return g; };

export const man = (o: {shirt?: THREE.Material; hair?: THREE.Material; woman?: boolean} = {}) => {
  const shirt = o.shirt ?? M.shirt, hair = o.hair ?? M.hair;
  const root = new THREE.Group(), pelvis = grp([0, 0.92, 0]), torso = grp();
  torso.add(cap(0.21, 0.36, shirt, 0.36, o.woman ? [1.0, 1, 0.8] : [1.15, 1, 0.82]), ball(0.2, M.jeans, [0, 0.05, 0], [1.1, 0.6, 0.85]));
  if (!o.woman) for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.5, 0.012), M.black); s.position.set(-0.17 + i * 0.11, 0.36, 0.17); torso.add(s); } // flannel stripes
  const head = grp([0, 0.66, 0]), face = grp([0, 0.17, 0]);
  face.add(ball(0.19, M.skin, [0, 0, 0], [1, 1.08, 1]), ball(0.198, hair, [0, 0.06, -0.03], [1.02, 0.92, 1]), ball(0.035, M.skin, [0, -0.03, 0.19]));
  for (const s of [-1, 1]) { face.add(ball(0.04, M.skin, [s * 0.19, -0.01, 0])); face.add(ball(0.046, M.white, [s * 0.072, 0.02, 0.158])); face.add(ball(0.026, M.black, [s * 0.072, 0.02, 0.195])); const brow = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.016, 0.02), hair); brow.position.set(s * 0.072, 0.085, 0.175); brow.rotation.z = s * -0.18; face.add(brow); }
  if (o.woman) face.add(ball(0.2, hair, [0, -0.1, -0.07], [1.08, 1.35, 0.85])); // long hair
  else face.add(ball(0.13, hair, [0, -0.1, 0.07], [1.05, 0.65, 0.9])); // beard
  head.add(cap(0.07, 0.08, M.skin, 0.0), face); torso.add(head);
  const arm = (s: number) => {
    const sh = grp([s * 0.29, 0.55, 0]), el = grp([0, -0.3, 0]), hand = grp([0, -0.29, 0]);
    hand.add(ball(0.065, M.skin, [0, 0, 0], [0.9, 1.1, 0.9])); el.add(cap(0.058, 0.2, shirt, -0.13), hand); sh.add(cap(0.068, 0.2, shirt, -0.14), el); torso.add(sh);
    return {sh, el, hand};
  };
  const leg = (s: number) => {
    const hp = grp([s * 0.11, 0, 0]), kn = grp([0, -0.45, 0]);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.26), M.boot); foot.position.set(0, -0.43, 0.05); foot.castShadow = true;
    kn.add(cap(0.075, 0.28, M.jeans, -0.2), foot); hp.add(cap(0.09, 0.26, M.jeans, -0.21), kn); pelvis.add(hp);
    return {hp, kn};
  };
  pelvis.add(torso); root.add(pelvis);
  const L = [leg(1), leg(-1)], A = [arm(1), arm(-1)];
  const set = (p: Pose) => {
    root.position.set(p.x, 0, p.z); root.rotation.y = p.yaw; pelvis.position.y = p.hip; torso.rotation.x = p.lean;
    L.forEach((l, i) => { l.hp.rotation.x = p.legs[i][0]; l.kn.rotation.x = p.legs[i][1]; });
    A.forEach((a, i) => { a.sh.rotation.x = p.arms[i][0]; a.sh.rotation.z = p.arms[i][1]; a.el.rotation.x = p.arms[i][2]; });
    head.rotation.y = p.head[0]; head.rotation.x = p.head[1];
  };
  /** Right hand (screen-left when facing us), where the gun goes. */
  return {root, set, rightHand: A[1].hand, leftHand: A[0].hand, head};
};

/** Revolver, barrel along +z, grip down. `finger` 0 = along the frame, 1 = on the trigger. */
export const revolver = () => {
  const b = new Build(2);
  b.cyl(M.gun, 0.016, 0.2, [0, 0.04, 0.1], 'z', 16); b.box(M.gun, 0.04, 0.06, 0.09, [0, 0.03, -0.01], [0, 0, 0], 0.01);
  b.cyl(M.gun, 0.036, 0.06, [0, 0.03, -0.01], 'z', 6); b.box(M.leather, 0.034, 0.12, 0.05, [0, -0.04, -0.05], [-0.35, 0, 0], 0.012);
  b.add(M.gun, new THREE.TorusGeometry(0.025, 0.005, 6, 16, Math.PI), [0, -0.005, 0.015], [0, Math.PI / 2, Math.PI]); b.box(M.gun, 0.006, 0.026, 0.006, [0, -0.006, 0.012], [0.3, 0, 0], 0.002);
  const g = b.done(), finger = new THREE.Group(), tip = cap(0.011, 0.045, M.skin, 0); tip.rotation.x = Math.PI / 2; tip.position.z = 0.03; finger.add(tip); finger.position.set(-0.024, 0.012, -0.012); g.add(finger);
  g.add(ball(0.05, M.skin, [0.005, -0.045, -0.055], [0.9, 1.2, 1])); // the hand around the grip
  const set = (k: number) => { finger.rotation.x = k * 0.72; finger.position.x = -0.024 + k * 0.022; finger.position.y = 0.012 - k * 0.006; };
  set(0); return {g, set};
};

export const house = () => {
  const g = new THREE.Group(), b = new Build(2), x0 = -3.5, x1 = 3.5, z0 = -2.6, z1 = 2.6, hx0 = 2.05, hx1 = 3.15;
  // floors and ceilings
  b.box(M.floor, 7.2, 0.1, 5.4, [0, -0.05, 0], [0, 0, 0], 0.01); b.box(M.floor, hx1 - hx0, 0.1, 7.6, [H.hallX, -0.05, -6.3], [0, 0, 0], 0.01);
  b.box(M.floor, 4, 0.1, 3.8, [5.1, -0.05, -5.2], [0, 0, 0], 0.01); b.box(M.floor, 3.7, 0.1, 3.2, [0.3, -0.05, -8.5], [0, 0, 0], 0.01);
  b.box(M.ceil, 7.2, 0.1, 5.4, [0, HT + 0.05, 0], [0, 0, 0], 0.01); b.box(M.ceil, 1.2, 0.1, 7.6, [H.hallX, HT + 0.05, -6.3], [0, 0, 0], 0.01); b.box(M.ceil, 4, 0.1, 3.8, [5.1, HT + 0.05, -5.2], [0, 0, 0], 0.01); b.box(M.ceil, 3.7, 0.1, 3.2, [0.3, HT + 0.05, -8.5], [0, 0, 0], 0.01);
  for (let i = 0; i < 7; i++) b.box(M.plank2, 0.12, 0.14, 5.4, [-3 + i, HT - 0.07, 0], [0, 0, 0], 0.01); // beams
  // living room walls: front door left (x0), window front (z1), hall opening back right
  wall(b, M.plank, [x0, z0], [x0, z1], [[H.doorZ - z0 - 0.5, H.doorZ - z0 + 0.5, 0, 2.1], [H.doorZ - z0 + 0.85, H.doorZ - z0 + 1.55, 1.0, 1.8]]);
  wall(b, M.plank, [x0, z1], [x1, z1], [[2.0, 3.2, 0.9, 1.9]]);
  wall(b, M.plank, [x1, z0], [x1, z1]);
  wall(b, M.plank, [x0, z0], [x1, z0], [[hx0 - x0, hx1 - x0, 0, 2.2]]);
  for (let i = 0; i < 26; i++) { const y = 0.1 + i * 0.1; b.box(M.plank2, 5.4, 0.012, 0.02, [-0.8, y, z0 + 0.07], [0, 0, 0], 0.002); } // plank seams on the TV wall
  // hall
  wall(b, M.plank, [hx1, -10], [hx1, z0], [[H.bedDoorZ + 10 - 0.45, H.bedDoorZ + 10 + 0.45, 0, 2.1]]);
  wall(b, M.plank, [hx0, -10], [hx0, z0], [[H.officeDoorZ + 10 - 0.45, H.officeDoorZ + 10 + 0.45, 0, 2.1]]);
  wall(b, M.plank, [hx0, -10], [hx1, -10], [[0.35, 0.75, 1.1, 1.8]]);
  // bedroom x 3.15..7, z -7.1..-3.3
  wall(b, M.plank, [hx1, -3.3], [7, -3.3]); wall(b, M.plank, [7, -7.1], [7, -3.3], [[1.2, 2.4, 0.9, 1.9]]); wall(b, M.plank, [hx1, -7.1], [7, -7.1]);
  // office x -1.5..2.05, z -10..-7
  wall(b, M.plank, [-1.5, -7], [hx0, -7]); wall(b, M.plank, [-1.5, -10], [-1.5, -7], [[0.9, 1.9, 1.0, 1.8]]); wall(b, M.plank, [-1.5, -10], [hx0, -10]);
  // window frames and the cold under the front door
  b.box(M.frame, 0.14, 0.08, 1.2, [x0, 0.98, H.doorZ + 1.2], [0, 0, 0], 0.01); b.box(M.frame, 0.06, 0.8, 0.05, [x0, 1.4, H.doorZ + 1.2], [0, 0, 0], 0.01); b.box(M.frame, 0.06, 0.05, 0.7, [x0, 1.4, H.doorZ + 1.2], [0, 0, 0], 0.01);
  b.box(M.frame, 1.2, 0.05, 0.06, [x0 + 3.1, 1.4, z1], [0, 0, 0], 0.01); b.box(M.frame, 0.05, 1.0, 0.06, [x0 + 3.1, 1.4, z1], [0, 0, 0], 0.01);
  b.box(M.cold, 0.04, 0.012, 0.92, [x0 + 0.02, 0.006, H.doorZ]);
  // living room furniture
  b.box(M.rug, 3.2, 0.02, 2.2, [-0.3, 0.01, -0.3], [0, 0, 0], 0.01);
  const [cx, cz] = H.couch;
  b.box(M.couch, 2.2, 0.42, 0.9, [cx, 0.21, cz], [0, 0, 0], 0.06); b.box(M.couch, 2.2, 0.62, 0.22, [cx, 0.62, cz + 0.4], [0, 0, 0], 0.08);
  for (const s of [-1, 1]) b.box(M.couch, 0.22, 0.62, 0.9, [cx + s * 1.1, 0.42, cz], [0, 0, 0], 0.08);
  for (const s of [-0.5, 0.5]) b.box(M.cushion, 0.98, 0.14, 0.7, [cx + s, 0.48, cz - 0.04], [0, 0, 0], 0.06);
  b.box(M.wood, 1.2, 0.06, 0.6, [cx, 0.42, cz - 1.05], [0, 0, 0], 0.02); for (const [p, q] of [[-0.5, -0.24], [0.5, -0.24], [-0.5, 0.24], [0.5, 0.24]]) b.box(M.wood, 0.05, 0.4, 0.05, [cx + p, 0.2, cz - 1.05 + q], [0, 0, 0], 0.01);
  b.cyl(M.white, 0.04, 0.1, [cx + 0.3, 0.5, cz - 1.0], 'y', 16); // a mug
  const [tx, tz] = H.tv;
  b.box(M.wood, 1.8, 0.5, 0.45, [tx, 0.25, tz + 0.05], [0, 0, 0], 0.03); b.box(M.dark, 1.3, 0.78, 0.07, [tx, 0.98, tz], [0, 0, 0], 0.02);
  b.box(M.stove, 0.6, 0.8, 0.7, [3.05, 0.4, -1.4], [0, 0, 0], 0.04); b.cyl(M.stove, 0.08, 1.8, [3.1, 1.7, -1.4], 'y', 16); b.box(M.fire, 0.36, 0.26, 0.02, [2.74, 0.44, -1.4], [0, Math.PI / 2, 0], 0.01);
  b.cyl(M.steel, 0.02, 1.5, [-1.65, 0.75, 1.75], 'y', 10); b.cyl(M.steel, 0.16, 0.02, [-1.65, 0.01, 1.75], 'y', 20);
  for (let i = 0; i < 3; i++) b.box(M.wood, 0.55, 0.02, 0.22, [-3.3 + 0.27, 0.9 + i * 0.4, -1.7], [0, 0, 0], 0.01); // shelf by the door
  // bedroom
  b.box(M.bed, 1.7, 0.36, 2.2, [5.6, 0.18, -5.6], [0, 0, 0], 0.04); b.box(M.bed, 1.8, 1.0, 0.1, [5.6, 0.5, -6.75], [0, 0, 0], 0.03);
  b.box(M.sheet, 1.6, 0.14, 2.1, [5.6, 0.43, -5.6], [0, 0, 0], 0.06); b.box(M.wood, 0.5, 0.55, 0.45, [6.75, 0.27, -6.4], [0, 0, 0], 0.03);
  for (const s of [-0.38, 0.38]) b.box(M.pillow, 0.62, 0.16, 0.38, [5.6 + s, 0.56, -6.4], [0, 0, 0], 0.08);
  // office: desk against the back wall
  b.box(M.wood, 1.5, 0.06, 0.75, [-0.4, 0.76, -9.5], [0, 0, 0], 0.02); for (const s of [-0.68, 0.68]) b.box(M.wood, 0.06, 0.76, 0.7, [-0.4 + s, 0.38, -9.5], [0, 0, 0], 0.01);
  b.box(M.wood, 0.5, 0.45, 0.5, [-0.4, 0.22, -8.6], [0, 0, 0], 0.05); b.box(M.dark, 0.5, 0.3, 0.03, [-0.6, 0.95, -9.75], [0.2, 0, 0], 0.01);
  for (let i = 0; i < 6; i++) b.box(i % 2 ? M.rug : M.quilt, 0.06, 0.28, 0.2, [1.5, 1.25, -9.7 + i * 0.07], [0, 0, 0], 0.01);
  b.box(M.wood, 0.7, 0.03, 0.25, [1.5, 1.1, -9.55], [0, 0, 0], 0.01);
  b.box(M.leather, 0.12, 0.2, 0.06, [-0.1, 0.64, -9.25], [0, 0, 0], 0.02); // holster under the desk top
  g.add(b.done());

  // doors (hinged groups)
  const door = (w: number, at: V3, yaw: number, hingeSide: number) => {
    const hinge = new THREE.Group(), d = new Build(2); d.box(M.door, w, 2.08, 0.06, [hingeSide * w / 2, 1.04, 0], [0, 0, 0], 0.02);
    for (const y of [0.6, 1.5]) d.box(M.plank2, w * 0.7, 0.6, 0.02, [hingeSide * w / 2, y, 0.035], [0, 0, 0], 0.01);
    d.add(M.knob, new THREE.SphereGeometry(0.045, 16, 12), [hingeSide * (w - 0.1), 1.0, 0.06]); d.add(M.knob, new THREE.SphereGeometry(0.045, 16, 12), [hingeSide * (w - 0.1), 1.0, -0.06]);
    hinge.add(d.done()); hinge.position.set(...at); hinge.rotation.y = yaw; g.add(hinge); return hinge;
  };
  const front = door(0.96, [x0, 0, H.doorZ - 0.48], -Math.PI / 2, 1), bedDoor = door(0.88, [hx1, 0, H.bedDoorZ + 0.44], Math.PI / 2, 1), officeDoor = door(0.88, [hx0, 0, H.officeDoorZ - 0.44], -Math.PI / 2, 1);
  officeDoor.rotation.y = -Math.PI / 2 + 1.7;

  // the wife, asleep on her side, facing the window
  const wife = new THREE.Group(), quilt = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), M.quilt);
  quilt.scale.set(0.42, 0.24, 0.95); quilt.position.set(0.25, 0.58, -5.3); quilt.castShadow = quilt.receiveShadow = true;
  const fold = new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 1.3, 6, 14), M.sheet); fold.rotation.z = Math.PI / 2; fold.position.set(5.6, 0.62, -5.95);
  const hairBack = ball(0.17, M.hair2, [5.85, 0.7, -6.25], [1, 0.9, 1.25]), cheek = ball(0.13, M.skin, [5.95, 0.68, -6.22]);
  wife.add(quilt, ball(0.16, M.quilt, [5.8, 0.62, -6.0], [1.1, 0.9, 1]), hairBack, cheek, ball(0.1, M.hair2, [5.78, 0.68, -6.0], [1, 0.8, 1.6]));
  quilt.position.x = 5.75; g.add(wife);

  // props that move or glow
  const pic = tvPicture(), screen = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.68), new THREE.MeshBasicMaterial({map: pic.tex, color: new THREE.Color(1.6, 1.6, 1.6)}));
  screen.position.set(tx, 0.98, tz + 0.04); g.add(screen);
  const phone = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.15), M.dark), glass = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.135), new THREE.MeshBasicMaterial({map: phoneScreen()}));
  glass.rotation.x = -Math.PI / 2; glass.position.y = 0.007; phone.add(body, glass); phone.position.set(cx - 1.1, 0.74, cz - 0.05); phone.rotation.y = 0.3; g.add(phone);
  const lampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.28, 20, 1, true), M.lampshade); lampHead.position.set(-1.65, 1.55, 1.75); g.add(lampHead);

  // lights
  const lamp = new THREE.PointLight('#ffb466', 6, 9, 1.6); lamp.position.set(-1.65, 1.5, 1.75); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002;
  const tvLight = new THREE.PointLight('#9fc8ff', 3, 6, 1.5); tvLight.position.set(tx, 1.0, tz + 0.6);
  const fire = new THREE.PointLight('#ff7a2a', 2, 5, 1.6); fire.position.set(2.5, 0.5, -1.4);
  const under = new THREE.PointLight('#8fb6ff', 1.2, 1.6, 2); under.position.set(x0 + 0.2, 0.05, H.doorZ);
  const moonBed = new THREE.SpotLight('#86a6ff', 70, 9, 0.7, 0.6, 1.4); moonBed.position.set(6.9, 1.6, -5.2); moonBed.target.position.set(5.6, 0.5, -5.9); moonBed.castShadow = true; moonBed.shadow.mapSize.set(1024, 1024);
  const moonHall = new THREE.SpotLight('#7f9cff', 18, 10, 0.55, 0.7, 1.4); moonHall.position.set(2.6, 1.6, -10.4); moonHall.target.position.set(2.6, 0.2, -6);
  const moonOffice = new THREE.SpotLight('#7f9cff', 22, 8, 0.6, 0.7, 1.4); moonOffice.position.set(-2.0, 1.6, -8.6); moonOffice.target.position.set(0, 0.4, -9.3); moonOffice.castShadow = true; moonOffice.shadow.mapSize.set(1024, 1024);
  const sliver = new THREE.SpotLight('#9bb4ff', 0, 4, 0.08, 0.4, 1.2); // moonlight through the bedroom door crack, onto his face
  const fill = new THREE.HemisphereLight('#26324d', '#120c08', 0.35);
  g.add(lamp, tvLight, fire, under, moonBed, moonBed.target, moonHall, moonHall.target, moonOffice, moonOffice.target, sliver, sliver.target, fill);

  g.position.set(...IN);
  const flicker = (t: number) => {
    pic.draw(t);
    const k = 0.75 + 0.25 * Math.sin(t * 7.1) * Math.sin(t * 3.3 + 1);
    tvLight.intensity = 3 * k; fire.intensity = 2 * (0.8 + 0.2 * Math.sin(t * 11) * Math.sin(t * 5.7));
    quilt.scale.y = 0.24 + 0.01 * Math.sin(t * 1.4); // she is breathing
  };
  return {g, front, bedDoor, flicker, sliver, under, wife, lamp, lampHead, tvLight, screen, fire, moonBed};
};
