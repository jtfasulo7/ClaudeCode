import * as THREE from 'three';
import {Build, circle, sweep, type V3} from '../engine/kit';
import {clamp, fbm, M, memo, mix, surf, TAU} from '../engine/surfaces';
import {lathe, limb, mesh, pl, tiled, tube} from '../props';

/** The painted wooden toy cast of "every lie makes you taller". Every head is a unit ball facing +z, so faces are carved onto it by angle. */
export const grain = (r = 1, g = 1, b = 1, rep = 1) => { const m = tiled(M.wood(), rep, rep); m.color.setRGB(r, g, b); m.clearcoat = 0.35; m.clearcoatRoughness = 0.4; return m; };
/** Painted wood: flat colour with the grain still showing through the surface. */
export const paint = (c: string, p: THREE.MeshPhysicalMaterialParameters = {}) => { const m = pl(c, 0.5, {clearcoat: 0.3, clearcoatRoughness: 0.4, ...p}); m.normalMap = M.wood().normalMap; m.normalScale.set(0.35, 0.35); return m; };
/** Pale turned wood with faint rings, so faces stay readable up close. */
const turned = memo(() => surf(1024, 0.5, (u, v, o) => { const ring = Math.sin((v + fbm(u, v, 3, 4) * 0.05) * 120) * 0.5 + 0.5, k = 0.9 + 0.06 * ring + 0.05 * (fbm(u, v, 30, 3, 4) - 0.5); o[0] = o[1] = o[2] = k; o[3] = ring * 0.25; o[4] = 0.55; }));
export const SKIN = (c = '#f0c090') => new THREE.MeshPhysicalMaterial({...turned(), color: c, clearcoat: 0.3, clearcoatRoughness: 0.4});
const dir = (yaw: number, pitch: number) => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
const cap = (r: number, th: number) => new THREE.SphereGeometry(r, 40, 20, 0, TAU, 0, th).rotateX(Math.PI / 2);
const onto = (head: THREE.Object3D, yaw: number, pitch: number, r = 0.965) => { const g = new THREE.Group(), d = dir(yaw, pitch); g.position.copy(d).multiplyScalar(r); g.lookAt(d.multiplyScalar(3)); head.add(g); return g; };

/** `look`: where the eyes point, -1 to 1. `lid`: 0 wide open to 1 shut. `brow`: lift, and `worry` tilts the inner ends up. `smile` -1 to 1, `open` 0 to 1. */
export type Mood = {look?: [number, number]; lid?: number; low?: number; brow?: number; worry?: number; smile?: number; open?: number};
export const face = (head: THREE.Object3D, skin: THREE.Material, o: {brow?: string; eye?: string; size?: number; cheeks?: string; nose?: number; browR?: number; gap?: number; mouthW?: number} = {}) => {
  const s = o.size ?? 1, gap = o.gap ?? 0.36, white = pl('#fffdf6', 0.2), iris = pl(o.eye ?? '#5b3a1e', 0.2), black = pl('#15110f', 0.12, {clearcoat: 1}), glint = new THREE.MeshBasicMaterial({color: '#ffffff'}), lip = pl('#7c2f2a', 0.5), dark = pl('#3a1414', 0.7), bm = paint(o.brow ?? '#5a3a24');
  const eyes = ([-1, 1] as const).map((k) => { const g = onto(head, k * gap, 0.1), e = new THREE.Group(), gaze = new THREE.Group(); e.scale.set(0.175 * s, 0.215 * s, 0.085 * s); g.add(e); mesh(e, new THREE.SphereGeometry(1, 40, 28), white); e.add(gaze); mesh(gaze, cap(1.02, 0.72), iris); mesh(gaze, cap(1.035, 0.46), black); mesh(e, cap(1.055, 0.15), glint, [0, 0, 0], [-0.42, 0.32, 0]);
    const lid = (r: number) => mesh(e, new THREE.SphereGeometry(r, 40, 16, 0, TAU, 0, Math.PI / 2), skin), up = lid(1.1), lo = lid(1.09); lo.rotation.z = Math.PI; return {gaze, up, lo}; });
  const brows = ([-1, 1] as const).map((k) => { const g = new THREE.Group(), pts: V3[] = [-1, -0.5, 0, 0.5, 1].map((u) => [u * 0.19 * s, 0.05 * (1 - u * u), -0.02 * u * u]); mesh(g, tube(pts, 0.036 * (o.browR ?? 1), 24, 12), bm); for (const e of [pts[0], pts[4]]) mesh(g, new THREE.SphereGeometry(0.036 * (o.browR ?? 1), 14, 10), bm, e); head.add(g); return {g, k}; });
  if (o.cheeks) for (const k of [-1, 1]) { const c = onto(head, k * 0.66, -0.24, 0); mesh(c, cap(1.004, 0.15), pl(o.cheeks, 0.6)); }
  mesh(head, new THREE.SphereGeometry(0.12 * (o.nose ?? 1), 28, 20), skin, dir(0, -0.1).multiplyScalar(1.03).toArray() as V3).scale.set(0.9, 1.1, 1);
  const mouth = mesh(head, new THREE.BufferGeometry(), lip), hole = onto(head, 0, -0.5, 0.955); const gapM = mesh(hole, new THREE.SphereGeometry(1, 32, 20), dark); let was = '';
  return (m: Mood) => {
    const {look = [0, 0], lid = 0.12, low = 0.05, brow = 0, worry = 0, smile = 0.5, open = 0} = m;
    for (const e of eyes) { e.gaze.rotation.set(-look[1] * 0.55, look[0] * 0.62, 0); e.up.rotation.x = mix(-1.2, 1.5, clamp(lid)); e.lo.rotation.x = mix(1.35, -1.3, clamp(low)); }
    for (const {g, k} of brows) { const d = dir(k * gap, 0.4 * s + 0.02 + brow * 0.13); g.position.copy(d).multiplyScalar(1.02); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); g.rotateZ(-k * worry * 0.5); }
    const id = `${smile.toFixed(2)}${open.toFixed(2)}`; if (id !== was) { was = id; const w = (o.mouthW ?? 0.3) * (1 - 0.35 * open), p = Array.from({length: 13}, (_, i) => { const u = i / 6 - 1; return dir(u * w, -0.47 + smile * 0.13 * (u * u - 0.5)).multiplyScalar(1.006); }); mouth.geometry.dispose(); mouth.geometry = sweep(p, circle(0.02, 10)); mouth.visible = open < 0.1; gapM.visible = open >= 0.1; gapM.scale.set(0.12 + 0.05 * smile, 0.03 + 0.13 * open, 0.05); }
  };
};
/** Sleeve and peg hand. Both points are in the figure's own space; the elbow bends toward `pole`. */
export const sleeve = (to: THREE.Object3D, cloth: THREE.Material, skin: THREE.Material, r: number, L: number, cuff?: THREE.Material) => {
  const a = limb(to, cloth, r, 1, r * 0.95), b = limb(to, cloth, r * 1.25, 1, r * 0.95), el = mesh(to, new THREE.SphereGeometry(r * 0.98, 24, 16), cloth), hand = mesh(to, new THREE.SphereGeometry(r * 0.95, 28, 20), skin), thumb = mesh(hand, new THREE.SphereGeometry(r * 0.42, 18, 12), skin, [0, r * 0.75, r * 0.45]), ring = cuff && mesh(to, new THREE.TorusGeometry(r * 1.05, r * 0.2, 12, 32), cuff); void thumb; const sho = mesh(to, new THREE.SphereGeometry(r, 24, 16), cloth);
  return (sh: V3, at: V3, pole: V3 = [0, -1, 0]) => { const S = new THREE.Vector3(...sh), P = new THREE.Vector3(...at), d = P.clone().sub(S), len = Math.min(d.length(), L * 1.96); d.normalize(); P.copy(S).addScaledVector(d, len); const q = new THREE.Vector3(...pole); q.addScaledVector(d, -q.dot(d)).normalize(); const E = S.clone().addScaledVector(d, len / 2).addScaledVector(q, Math.sqrt(Math.max(0, L * L - (len / 2) ** 2))), f = P.clone().sub(E).normalize(), W = P.clone().addScaledVector(f, -r * 0.55); sho.position.copy(S); a(S, E); b(W, E); el.position.copy(E); hand.position.copy(P); ring?.position.copy(W); ring?.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), f); return P; };
};

/** Sister Agnes: a turned peg doll. Feet at y 0, 5 units tall, facing +z. */
export const agnes = () => {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), navy = paint('#27375c'), cream = paint('#f7efdd'), skin = SKIN(), brass = M.brass(), veil = paint('#27375c', {side: THREE.DoubleSide}), coif = paint('#f7efdd', {side: THREE.DoubleSide}); g.add(body); body.add(head);
  mesh(body, lathe([[0, 0], [1.24, 0], [1.3, 0.06], [1.3, 0.2], [1.2, 0.3], [1.02, 1.2], [0.82, 2.2], [0.7, 2.8], [0.56, 3.05], [0.3, 3.15], [0, 3.15]]), navy);
  mesh(body, new THREE.TorusGeometry(1.24, 0.045, 12, 64), cream, [0, 0.34, 0], [Math.PI / 2, 0, 0]); mesh(body, lathe([[0.9, 2.28], [0.93, 2.33], [0.78, 2.85], [0.5, 3.16], [0.2, 3.2]], 64), cream);
  mesh(body, new THREE.TorusGeometry(0.93, 0.05, 12, 64), brass, [0, 1.75, 0], [Math.PI / 2, 0, 0]);
  { const b = new Build(1), w = grain(0.7, 0.55, 0.45); b.box(w, 0.1, 0.52, 0.09, [0, 1.98, 1.02], [-0.16, 0, 0], 0.03); b.box(w, 0.32, 0.1, 0.09, [0, 2.08, 1.0], [-0.16, 0, 0], 0.03); body.add(b.done()); }
  head.position.set(0, 3.86, 0.05); head.scale.setScalar(0.86); mesh(head, new THREE.SphereGeometry(1, 72, 54), skin);
  const set = face(head, skin, {brow: '#f4f1ea', cheeks: '#e58f7c', eye: '#4d7fa8', size: 0.95, gap: 0.37, browR: 1.1, mouthW: 0.24, nose: 1.05});
  const hood = (r: number, open: number, tilt: number, m: THREE.Material) => mesh(head, new THREE.SphereGeometry(r, 72, 48, 0, TAU, 0, Math.PI - open), m, [0, 0, 0], [-Math.PI / 2 - tilt, 0, 0]);
  hood(1.06, 0.98, 0.06, coif); hood(1.13, 1.12, -0.1, veil); mesh(head, new THREE.TorusGeometry(1.08 * Math.sin(0.99), 0.05, 14, 72), coif, [0, -0.04, 1.08 * Math.cos(0.99)], [0.06, 0, 0]);
  mesh(head, new THREE.LatheGeometry([[1.12, 0.12], [1.17, -0.3], [1.22, -0.8], [1.34, -1.35], [1.4, -1.6]].map((q) => new THREE.Vector2(...(q as [number, number]))), 72, 0.92, TAU - 1.84), veil);
  // round brass glasses
  for (const k of [-1, 1]) { const e = onto(head, k * 0.37, 0.08, 1.075); mesh(e, new THREE.TorusGeometry(0.245, 0.02, 12, 56), brass); } mesh(head, tube([[-0.15, 0.13, 1.085], [0, 0.17, 1.1], [0.15, 0.13, 1.085]], 0.018, 16, 10), brass);
  const wr = pl('#b98a6a', 0.7); for (const k of [-1, 1]) for (const [y0, y1] of [[-0.33, -0.52]]) mesh(head, tube([dir(k * 0.27, y0), dir(k * 0.37, (y0 + y1) / 2), dir(k * 0.39, y1)].map((v) => v.multiplyScalar(1.002).toArray() as V3), 0.009, 14, 8), wr);
  const R = sleeve(body, navy, skin, 0.24, 0.92, cream), L = sleeve(body, navy, skin, 0.24, 0.92, cream);
  return {g, body, head, face: set, hands: (r: V3, l: V3, pole: V3 = [0, -1, -0.2]) => [R([-0.68, 2.72, 0.05], r, [-0.7 + pole[0], pole[1], pole[2]]), L([0.68, 2.72, 0.05], l, [0.7 - pole[0], pole[1], pole[2]])]};
};

/** A baby the size of a thumb: a swaddled peg, lying along -z to +z is up to the caller. Head centre at the origin. */
export const baby = () => { const g = new THREE.Group(), head = new THREE.Group(), skin = SKIN(), wrap = paint('#f4d9a0'); g.add(head); mesh(head, new THREE.SphereGeometry(1, 64, 48), skin); const set = face(head, skin, {brow: '#a5673a', cheeks: '#ee9a86', size: 1.25, gap: 0.4, nose: 0.75, mouthW: 0.17, eye: '#5b3a1e', browR: 0.8});
  mesh(g, lathe([[0, -4.1], [0.7, -4.0], [1.0, -3.5], [1.2, -2.4], [1.18, -1.4], [0.95, -0.75], [0.6, -0.5], [0, -0.5]]), wrap); for (let i = 0; i < 3; i++) mesh(g, new THREE.TorusGeometry([1.17, 1.2, 1.09][i], 0.07, 12, 64), paint('#d9764a'), [0, -1.35 - i * 0.85, 0], [Math.PI / 2 + 0.22, 0.1, 0]);
  const hair = paint('#a5673a'); for (const [x, a, l] of [[-0.16, 0.6, 0.1], [0.02, -0.25, 0.2], [0.18, -0.7, 0.08]]) mesh(head, tube([[x, 0.94, 0.15], [x - a * 0.25, 1.05 + l * 0.7, 0.25], [x - a * 0.7, 1.0 + l, 0.5]], 0.1, 16, 10), hair); return {g, head, face: set}; };

/** The president's head: carved, with hair like a snow cap. Unit ball, facing +z. */
export const president = (hairC = '#f4f6f8') => { const g = new THREE.Group(), ball = new THREE.Group(), skin = SKIN(), hair = paint(hairC, {roughness: 0.8, clearcoat: 0}); g.add(ball); mesh(ball, new THREE.SphereGeometry(1, 96, 72), skin);
  const set = face(ball, skin, {brow: hairC, cheeks: '#dd8a72', size: 0.86, gap: 0.34, nose: 1.7, mouthW: 0.36, browR: 1.7, eye: '#6b4524'});
  const b = new Build(1); const lock = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, rz = 0) => b.add(hair, new THREE.SphereGeometry(1, 28, 20), [x, y, z], [rx, 0, rz], [sx, sy, sz]);
  lock(0, 0.42, -0.3, 0.98, 0.78, 0.86); lock(0.05, 0.93, 0.26, 0.62, 0.24, 0.42, 0.35, -0.16); lock(-0.36, 0.86, 0.36, 0.4, 0.22, 0.34, 0.5, 0.35); lock(0.5, 0.8, 0.28, 0.38, 0.2, 0.36, 0.45, -0.5); lock(0.02, 1.05, 0.05, 0.5, 0.2, 0.5, 0.1, -0.1); for (const k of [-1, 1]) { lock(k * 0.92, 0.22, 0.05, 0.13, 0.4, 0.34, 0, k * 0.1); lock(k * 0.93, -0.1, 0.12, 0.09, 0.2, 0.14); } ball.add(b.done());
  for (const k of [-1, 1]) { const e = new THREE.Group(); e.position.set(k * 1.02, -0.02, -0.06); e.rotation.y = k * 1.15; ball.add(e); mesh(e, new THREE.SphereGeometry(1, 32, 24), skin).scale.set(0.19, 0.27, 0.09); mesh(e, new THREE.TorusGeometry(0.14, 0.04, 14, 40, 4.6), skin, [0, 0.03, 0.07], [0, 0, -0.9]).scale.set(1, 1.35, 1); mesh(e, new THREE.SphereGeometry(1, 24, 16), pl('#a8694f', 0.8), [0, 0, 0.065]).scale.set(0.075, 0.12, 0.03); }
  return {g, ball, face: set}; };
