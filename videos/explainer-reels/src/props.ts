import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Build, circle, copies, put, soft, sweep, type V3} from './engine/kit';
import {fbm, M, mix, rimmed, smooth, surf, TAU, type MP} from './engine/surfaces';

/** Detailed objects shared by daylight reels. 1 unit = 10 cm. */
export const pl = (color: string, roughness = 0.4, p: MP = {}) => new THREE.MeshPhysicalMaterial({color, roughness, clearcoat: roughness < 0.6 ? 0.5 : 0, clearcoatRoughness: 0.18, ...p});
export const print = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, p: MP = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!; x.textAlign = 'center'; x.textBaseline = 'middle'; draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshPhysicalMaterial({map: t, roughness: 0.6, ...p}); };
export const tiled = (m: THREE.MeshPhysicalMaterial, x: number, y: number, color = '#ffffff', off = 0) => { const n = m.clone(); n.color.set(color); for (const k of ['map', 'normalMap', 'roughnessMap'] as const) if (n[k]) { n[k] = n[k]!.clone(); n[k]!.repeat.set(x, y); n[k]!.offset.set(off, off * 1.7); n[k]!.needsUpdate = true; } return n; };
export const mesh = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, at: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) => { const o = new THREE.Mesh(g, m); o.position.set(...at); o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
export const box = (w: number, h: number, d: number, r = 0.04) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
export const lathe = (p: [number, number][], n = 64) => soft(new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(...q)), n), 0.5);
export const cyl = (r: number, h: number, n = 48, r2 = r) => { const b = Math.min(0.015, h / 4); return lathe([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r2, h / 2 - b], [r2 - b, h / 2], [0, h / 2]], n); };
export const tube = (pts: V3[], r: number, n = 40, seg = 10) => sweep(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))).getPoints(n), circle(r, seg));
export const plaster = (c: [number, number, number]) => new THREE.MeshPhysicalMaterial({...surf(512, 3, (u, v, o) => { const a = fbm(u, v, 5, 5), b = fbm(u, v, 40, 3, 5), k = 0.92 + 0.08 * a; o[0] = c[0] * k; o[1] = c[1] * k; o[2] = c[2] * k; o[3] = a * 1.4 + b * 0.35; o[4] = 0.9; })});
/** Turns a finished `Build` group into `n` cheap copies. Returns a placer. */
export const many = (to: THREE.Object3D, src: THREE.Group, n: number) => { const all = src.children.map((c) => { const m = c as THREE.Mesh, i = copies(m.geometry, m.material as THREE.Material, n); to.add(i); return i; }); return (i: number, at: V3, s: number | V3 = 1, rot: V3 = [0, 0, 0]) => all.forEach((m) => put(m, i, ...at, s, ...rot)); };
/** A window whose panes the sun comes through; stand it `far` along the sun's direction. Never in shot. */
export const sunWindow = (to: THREE.Object3D, sun: V3, at: V3, far = 13, paneW = 2.3) => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), p = (w: number, h: number, x: number, y: number) => mesh(g, new THREE.BoxGeometry(w, h, 0.12), m, [x, y, 0]); for (const x of [-paneW / 2, paneW / 2]) p(0.2, 9, x, 0); for (const y of [-2.2, 0.3, 2.8]) p(7, 0.2, 0, y); p(9, 14, -8, 0); p(9, 14, 8, 0); p(25, 5, 0, 7); p(25, 5, 0, -6.7); const c = new THREE.Vector3(...at); g.position.set(...sun).normalize().multiplyScalar(far).add(c); to.add(g); g.lookAt(to.localToWorld(c.clone())); return g; };

// ---------- rotary desk phone: opens up, dials, rings ----------
const DIG = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], LET = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PRS', 'TUV', 'WXY', 'OPER'];
export const holeA = (digit: number) => TAU * (0.165 + ((digit + 9) % 10) * 0.0785), stopTurn = (digit: number) => holeA(digit) + 0.408;
export const numberCard = (lines: [string, number, string?][], paper = '#e9e1ce') => print(512, 512, (x) => { x.fillStyle = paper; x.fillRect(0, 0, 512, 512); for (const [s, y, c] of lines) { x.fillStyle = c ?? '#1d1a16'; x.font = `700 ${s.length > 7 ? 80 : 100}px "Segoe UI",Arial`; x.fillText(s, 256, y); } }, {roughness: 0.55, clearcoat: 1, clearcoatRoughness: 0.08});
export const rotary = (color = '#1f7f78', card = numberCard([['212', 190], ['555-0134', 300]])) => {
  const g = new THREE.Group(), shell = new THREE.Group(), hand = new THREE.Group(), teal = pl(color, 0.34), seam = pl(new THREE.Color(color).multiplyScalar(0.55).getStyle(), 0.5), metal = M.steel(), chrome = M.chrome(), brass = M.brass(); g.add(shell); shell.add(hand);
  const s = new THREE.Shape(); s.moveTo(-1.02, 0.1); s.lineTo(1.02, 0.1); s.quadraticCurveTo(1.16, 0.12, 1.12, 0.3); s.quadraticCurveTo(1.08, 0.42, 0.95, 0.52); s.lineTo(0.1, 1.12); s.quadraticCurveTo(0, 1.2, -0.12, 1.2); s.lineTo(-0.72, 1.2); s.quadraticCurveTo(-0.88, 1.2, -0.93, 1.05); s.quadraticCurveTo(-1.02, 0.6, -1.12, 0.3); s.quadraticCurveTo(-1.14, 0.12, -1.02, 0.1);
  const bg = new THREE.ExtrudeGeometry(s, {depth: 1.66, bevelEnabled: true, bevelSize: 0.13, bevelThickness: 0.16, bevelSegments: 8, curveSegments: 20}); bg.translate(0, 0, -0.83); bg.rotateY(-Math.PI / 2); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1.04 - 0.14 * p.getY(i))); }
  mesh(shell, soft(bg, 0.7), teal, [0, 0.02, 0]); mesh(shell, box(2.2, 0.035, 2.3, 0.014), seam, [0, 0.12, 0]);
  for (const x of [-0.62, 0.62]) { for (const z of [-0.66, -0.08]) mesh(shell, box(0.2, 0.34, 0.12, 0.05), teal, [x, 1.4, z]); mesh(shell, cyl(0.045, 0.16, 24), pl('#f4f1ea', 0.3), [x, 1.36, -0.37]); }
  const arch = new THREE.CatmullRomCurve3([[-1.03, 1.42], [-1.0, 1.6], [-0.78, 1.73], [-0.35, 1.79], [0.35, 1.79], [0.78, 1.73], [1.0, 1.6], [1.03, 1.42]].map(([x, y]) => new THREE.Vector3(x, y - 1.77, 0))).getPoints(64);
  mesh(hand, sweep(arch, circle(1, 32).map(([a, b]) => [a * 0.17, b * 0.15] as [number, number])), teal);
  const holes = copies(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 10), M.rubber(), 38, false); hand.add(holes); let hi = 0;
  for (const x of [-1, 1]) { const c = new THREE.Group(); mesh(c, lathe([[0, 0.24], [0.1, 0.235], [0.18, 0.2], [0.25, 0.13], [0.295, 0.04], [0.312, -0.05], [0.312, -0.14], [0.3, -0.165], [0.28, -0.175], [0, -0.175]]), teal); mesh(c, new THREE.TorusGeometry(0.313, 0.008, 8, 48), seam, [0, -0.04, 0], [Math.PI / 2, 0, 0]); c.position.set(x * 1.05, -0.35, 0); c.rotation.z = x * 0.16; hand.add(c); for (let i = 0; i < 19; i++) { const rr = i ? (i < 7 ? 0.08 : 0.17) : 0, a = i < 7 ? (i * TAU) / 6 : (i * TAU) / 12; put(holes, hi++, x * 1.02 + Math.cos(a) * rr, -0.53 + 0, Math.sin(a) * rr, 1, 0, 0, x * 0.16); } }
  hand.position.set(0, 1.77, -0.37);
  const dial = new THREE.Group(), wheel = new THREE.Group(); dial.position.set(0, 0.945, 0.635); dial.rotation.x = -0.955; shell.add(dial);
  mesh(dial, cyl(0.66, 0.07, 96), teal, [0, 0, 0], [Math.PI / 2, 0, 0]); mesh(dial, new THREE.TorusGeometry(0.645, 0.022, 16, 96), chrome, [0, 0, 0.035]);
  mesh(dial, new THREE.CircleGeometry(0.62, 96), print(1024, 1024, (x) => { x.fillStyle = '#ddd0b2'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 10; i++) { const a = holeA(i + 1), px = 512 + Math.cos(a) * 371, py = 512 - Math.sin(a) * 371; x.fillStyle = '#1d1a16'; x.font = `700 ${LET[i] ? 66 : 84}px "Segoe UI",Arial`; x.fillText(DIG[i], px, py + (LET[i] ? 20 : 4)); x.fillStyle = '#a63a2a'; x.font = '700 28px "Segoe UI",Arial'; x.fillText(LET[i], px, py - 32); } }, {roughness: 0.5, clearcoat: 0.5}), [0, 0, 0.037]);
  const disc = new THREE.Shape(); disc.absarc(0, 0, 0.59, 0, TAU, false); for (let i = 0; i < 10; i++) { const h = new THREE.Path(), a = holeA(i + 1); h.absarc(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0.095, 0, TAU, true); disc.holes.push(h); }
  mesh(wheel, new THREE.ExtrudeGeometry(disc, {depth: 0.025, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 72}), pl('#e9dfc8', 0.3), [0, 0, 0.055]); dial.add(wheel);
  mesh(wheel, new THREE.TorusGeometry(0.255, 0.014, 12, 64), chrome, [0, 0, 0.095]); const cardM = mesh(wheel, new THREE.CircleGeometry(0.25, 64), card, [0, 0, 0.095]);
  mesh(dial, box(0.05, 0.2, 0.03, 0.012), chrome, [0.555, -0.24, 0.12], [0, 0, 0.95]);
  // works, on the base plate
  mesh(g, box(1.86, 0.07, 2.14, 0.03), metal, [0, 0.11, 0]); const b = new Build(2); for (const x of [-0.75, 0.75]) for (const z of [-0.85, 0.85]) { b.cyl(M.rubber(), 0.13, 0.08, [x, 0.04, z]); b.cyl(brass, 0.05, 0.04, [x * 1.08, 0.16, z * 1.1], 'y', 6); } g.add(b.done());
  return {g, shell, hand, dial, wheel, cardM, teal};
};
/** Turns the wheel through `digit`: 0-1 winds it to the stop, back to 0 lets it go. */
export const dialTo = (p: ReturnType<typeof rotary>, digit: number, k: number) => { p.wheel.rotation.z = -stopTurn(digit) * k; };
/** A coiled cord along `pts`. */
export const cord = (pts: V3[], color: string, turns = 0.62) => { const way = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n = 700, fr = way.computeFrenetFrames(n), P = way.getSpacedPoints(n); const c = P.map((p, i) => { const a = i * turns, k = 0.085 * smooth(0, 50, i) * (1 - smooth(n - 50, n, i)), sd = new THREE.Vector3(0, 1, 0).cross(fr.tangents[i]).normalize(), u = fr.tangents[i].clone().cross(sd); return p.clone().addScaledVector(sd, Math.cos(a) * k).addScaledVector(u, Math.sin(a) * k); }); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 2800, 0.026, 8); };

// ---------- the black mannequin (series figure), now with jointed fingers ----------
const UP = new THREE.Vector3(0, 1, 0);
const headG = (() => { const g = new THREE.SphereGeometry(1, 96, 72), hp = g.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i < hp.count; i++) { q.fromBufferAttribute(hp, i); const low = smooth(0.1, -0.7, q.y), side = q.z * q.z; let x = q.x * 4.3 + low * Math.max(0, q.x) * 0.6 - low * Math.max(0, -q.x) * 1.6; const y = q.y * 5.4 + 0.6, z = q.z * 3.9 * mix(1, 0.8, low);
    x += 0.95 * Math.exp(-((q.y + 0.12) ** 2) / 0.012 - side / 0.008) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y - 0.28) ** 2) / 0.01 - side / 0.06) * smooth(0.5, 0.9, q.x) + 0.3 * Math.exp(-((q.y + 0.47) ** 2) / 0.004 - side / 0.03) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y + 0.78) ** 2) / 0.01 - side / 0.05) * smooth(0.4, 0.9, q.x); hp.setXYZ(i, x, y, z); }
  g.computeVertexNormals(); g.rotateY(-Math.PI / 2); g.scale(0.24, 0.24, 0.24); return g; })();
export const skinOf = (rim: string) => rimmed({color: '#14161a', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35}, new THREE.Color(rim).multiplyScalar(0.5).getStyle(), 3.4);
/** A hand. Wrist at the origin, fingers along +y, palm facing +z. `curl` bends each finger 0-1 (thumb first). */
export const handOf = (skin: THREE.Material, side: 1 | -1 = 1) => {
  const g = new THREE.Group(), j: THREE.Group[][] = []; mesh(g, box(0.8, 0.86, 0.27, 0.12), skin, [0, 0.45, 0]); mesh(g, new THREE.SphereGeometry(0.2, 24, 16), skin); mesh(g, new THREE.SphereGeometry(0.19, 20, 14), skin, [side * 0.27, 0.27, 0.08]).scale.set(1, 1.5, 0.8);
  const finger = (at: V3, rz: number, len: number[], r: number, ry = 0) => { let to: THREE.Object3D = g; const out: THREE.Group[] = []; len.forEach((l, i) => { const k = new THREE.Group(); if (i) k.position.set(0, len[i - 1], 0); else { k.position.set(...at); k.rotation.order = 'ZYX'; k.rotation.set(0, ry, rz); } to.add(k); const R = r * (1 - i * 0.08); mesh(k, new THREE.CapsuleGeometry(R * 0.96, l * 0.86, 8, 18), skin, [0, l / 2, 0]); if (i < 2) mesh(k, new THREE.SphereGeometry(R * 1.05, 18, 12), skin); out.push(k); to = k; }); j.push(out); };
  finger([side * 0.36, 0.3, 0.06], -side * 0.75, [0.36, 0.28, 0.2], 0.115, side * -0.9);
  [[0.3, 0.86, 0.4], [0.1, 0.9, 0.44], [-0.1, 0.88, 0.41], [-0.29, 0.82, 0.33]].forEach(([x, y, l], i) => finger([side * x, y, 0], -side * (0.07 - i * 0.05), [l, l * 0.68, l * 0.52], 0.1 - (i === 3 ? 0.012 : 0)));
  const curl = (c: number[]) => c.forEach((k, f) => j[f].forEach((s, i) => { s.rotation.x = k * (f ? [1.35, 1.6, 1.0][i] : [0.5, 0.7, 0.6][i]); })); curl([0.2, 0.2, 0.2, 0.2, 0.2]);
  return {g, curl};
};
const basis = (x: V3, y: V3, z: V3) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)));
export const TOWARD_AWAY = basis([-1, 0, 0], [0, 0, -1], [0, -1, 0]), TOWARD_US = basis([1, 0, 0], [0, 0, 1], [0, -1, 0]); // palm down, fingers pointing away from / at the camera
export const limb = (to: THREE.Object3D, skin: THREE.Material, r: number, len: number, r2 = r) => { const o = mesh(to, lathe([[0, -0.5], [r * 0.9, -0.5], [r, -0.42], [r * 1.04, -0.2], [r2, 0.42], [r2 * 0.9, 0.5], [0, 0.5]], 36), skin), a = new THREE.Vector3(); return (p: THREE.Vector3, q: THREE.Vector3) => { o.position.copy(p).add(q).multiplyScalar(0.5); a.copy(q).sub(p); o.scale.set(1, a.length(), 1); o.quaternion.setFromUnitVectors(UP, a.normalize()); void len; }; };
/** Facing +z, head centre at the origin. `arm(side, wrist, turn)` really reaches the wrist point (in the figure's own space). */
export const mannequin = (rim = '#3f6fa8', legs = true) => {
  const skin = skinOf(rim), g = new THREE.Group(), head = mesh(g, headG, skin), b = new Build(2); head.castShadow = true;
  b.cyl(skin, 0.46, 1.1, [0, -1.55, -0.05], 'y', 40, 0.54); b.add(skin, new THREE.SphereGeometry(1, 48, 32), [0, -2.95, -0.1], [0, 0, 0], [1.72, 1.15, 0.95]); b.add(skin, new THREE.SphereGeometry(1, 48, 32), [0, -4.1, -0.1], [0, 0, 0], [1.38, 1.7, 0.86]); b.add(skin, new THREE.SphereGeometry(1, 48, 32), [0, -5.9, -0.1], [0, 0, 0], [1.42, 0.95, 0.92]);
  for (const s of [-1, 1]) { b.add(skin, new THREE.SphereGeometry(0.52, 32, 20), [s * 1.66, -2.55, -0.1]); if (!legs) continue; b.cyl(skin, 0.42, 3.9, [s * 0.68, -8.1, -0.1], 'y', 32, 0.6); b.add(skin, new THREE.SphereGeometry(0.45, 24, 16), [s * 0.68, -10.1, -0.1]); b.cyl(skin, 0.28, 3.7, [s * 0.68, -12, -0.1], 'y', 32, 0.42); b.box(skin, 0.72, 0.5, 1.7, [s * 0.68, -14, 0.3], [0, 0, 0], 0.22); } g.add(b.done());
  const arm = (s: 1 | -1) => { const up = limb(g, skin, 0.42, 1, 0.34), fore = limb(g, skin, 0.34, 1, 0.22), ball = mesh(g, new THREE.SphereGeometry(0.36, 28, 18), skin), h = handOf(skin, -s as 1 | -1), sh = new THREE.Vector3(s * 1.72, -2.6, -0.1), L = 2.75; g.add(h.g);
    const set = (wrist: V3, turn: THREE.Quaternion | null, pole: V3 = [s * 0.6, -1, -0.3], bend = Infinity) => { const P = new THREE.Vector3(...wrist), d = P.clone().sub(sh), len = Math.min(d.length(), L * 1.98); d.normalize(); P.copy(sh).addScaledVector(d, len); const q = new THREE.Vector3(...pole); q.addScaledVector(d, -q.dot(d)).normalize(); const e = sh.clone().addScaledVector(d, len / 2).addScaledVector(q, Math.sqrt(Math.max(0, L * L - (len / 2) ** 2))); up(sh, e); fore(e, P); ball.position.copy(e); h.g.position.copy(P); if (turn && bend === Infinity) h.g.quaternion.copy(turn); else { const y = P.clone().sub(e).normalize(), z = new THREE.Vector3(0, -1, 0).addScaledVector(y, y.y).normalize(); h.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)); if (turn) h.g.quaternion.rotateTowards(turn, bend); } const tip = new THREE.Vector3(-s * 0.36, 1.8, 0).applyQuaternion(h.g.quaternion).add(P); return [sh, e, P, tip].map((v): V3 => [v.x, v.y, v.z]); }; // no `turn`: the hand carries straight on from the forearm, palm down. `bend`: the most the wrist may turn away from that, in radians
    set([s * 2.0, -7.6, 0.3], new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, s * Math.PI / 2, 0))); return {set, curl: h.curl}; };
  return {g, head, R: arm(-1), L: arm(1)};
};
