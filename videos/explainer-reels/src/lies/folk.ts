import * as THREE from 'three';
import type {V3} from '../engine/kit';
import {M, mix, TAU} from '../engine/surfaces';
import {box, lathe, mesh, pl, tube} from '../props';
import {agnes, face, paint, SKIN, sleeve} from './cast';

/** Jointed toy people. Feet at y 0, about 5.6 tall, facing +z. Arms are given as directions from the shoulder, so an elbow can never fold to a right angle. */
type Look = {shirt?: string; legs?: string; skin?: string; hair?: string; style?: 'tuft' | 'crop' | 'bob' | 'bun' | 'bald' | 'wig'; hat?: 'bowler' | 'top' | 'priest' | 'shower'; stripes?: string; suit?: string; tie?: string; skirt?: boolean; head?: number; nose?: number; sash?: string};
export type Arm = [number, number, number, number?];
export const folk = (o: Look = {}) => {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), skin = SKIN(o.skin), cloth = paint(o.suit ?? o.shirt ?? '#d9764a'), leg = paint(o.legs ?? '#3b4a66'), shoe = paint('#5a3524'), hairM = paint(o.hair ?? '#a5673a'), H = o.head ?? 1.08; g.add(body); body.add(head);
  const P: [number, number][] = [[0.78, 1.5], [0.83, 1.75], [0.8, 2.4], [0.69, 3.15], [0.52, 3.55], [0.26, 3.72]], rad = (y: number) => { let i = 0; while (i < P.length - 2 && y > P[i + 1][1]) i++; return mix(P[i][0], P[i + 1][0], (y - P[i][1]) / (P[i + 1][1] - P[i][1])); };
  mesh(body, lathe([[0, 1.5], ...P, [0, 3.72]]), cloth); mesh(body, lathe([[0, 3.5], [0.27, 3.5], [0.25, 4.1], [0, 4.1]]), skin);
  const panel = (y0: number, y1: number, a: number, m: THREE.Material, e: number) => mesh(body, new THREE.LatheGeometry(Array.from({length: 9}, (_, i) => { const y = mix(y0, y1, i / 8); return new THREE.Vector2(rad(y) + e, y); }), 16, -a, a * 2), m);
  if (o.stripes) for (const y of [1.95, 2.45, 2.95]) mesh(body, new THREE.TorusGeometry(rad(y) - 0.035, 0.085, 12, 56), paint(o.stripes), [0, y, 0], [Math.PI / 2, 0, 0]);
  if (o.suit) { panel(2.35, 3.68, 0.42, paint('#fbf7ee', {side: THREE.DoubleSide}), 0.015); const lap = paint(new THREE.Color(o.suit).multiplyScalar(0.78).getStyle()); for (const s of [-1, 1]) mesh(body, box(0.2, 1.35, 0.07, 0.03), lap, [s * 0.36, 2.98, 0.6], [-0.2, s * 0.5, s * 0.2]); if (o.tie) { panel(2.2, 3.5, 0.13, paint(o.tie, {side: THREE.DoubleSide}), 0.045); mesh(body, new THREE.SphereGeometry(0.13, 20, 14), paint(o.tie), [0, 3.5, 0.52]); } for (const y of [1.85, 2.15]) mesh(body, new THREE.SphereGeometry(0.06, 16, 12), M.brass(), [0, y, rad(y) + 0.02]); }
  if (o.sash) { const m = mesh(body, new THREE.TorusGeometry(0.86, 0.12, 12, 64), paint(o.sash), [0, 2.55, 0], [Math.PI / 2, 0.85, 0]); m.scale.set(1, 1, 1.4); }
  if (o.skirt) mesh(body, lathe([[0, 0.55], [1.08, 0.55], [1.1, 0.66], [0.84, 1.75], [0, 1.75]]), cloth); else mesh(body, new THREE.SphereGeometry(0.76, 40, 24), leg, [0, 1.6, 0]).scale.set(1, 0.55, 1);
  const legs = ([-1, 1] as const).map((s) => { const L = new THREE.Group(); L.position.set(s * 0.37, 1.55, 0); mesh(L, lathe([[0, -1.4], [0.24, -1.4], [0.3, 0], [0, 0.1]], 32), leg); mesh(L, new THREE.SphereGeometry(1, 28, 20), shoe, [0, -1.36, 0.13]).scale.set(0.3, 0.2, 0.47); g.add(L); return L; });
  const hy = 3.86 + H * 0.88; head.position.set(0, hy, 0.02); head.scale.setScalar(0.94 * H); mesh(head, new THREE.SphereGeometry(1, 64, 48), skin); for (const s of [-1, 1]) mesh(head, new THREE.SphereGeometry(1, 20, 16), skin, [s * 0.99, -0.02, 0]).scale.set(0.12, 0.2, 0.15);
  const set = face(head, skin, {brow: o.hair ?? '#a5673a', cheeks: '#e98f78', size: 1.08, gap: 0.38, nose: o.nose ?? 1, mouthW: 0.26, eye: '#5b3a1e'}), side = THREE.DoubleSide, hood = (r: number, open: number, tilt: number, m = paint(o.hair ?? '#a5673a', {side})) => mesh(head, new THREE.SphereGeometry(r, 56, 40, 0, TAU, 0, Math.PI - open), m, [0, 0, 0], [-Math.PI / 2 - tilt, 0, 0]);
  const st = o.style ?? 'crop'; if (st === 'bald') hood(1.045, 1.75, -0.75); else if (st === 'bob') { hood(1.1, 1.22, -0.36); mesh(head, new THREE.LatheGeometry([[1.09, 0.1], [1.2, -0.45], [1.16, -0.85], [1.0, -0.95]].map(([a, b]) => new THREE.Vector2(a, b)), 48, 1.05, TAU - 2.1), paint(o.hair ?? '#a5673a', {side})); } else hood(1.06, 1.38, -0.5);
  if (st === 'tuft') for (const [x, a, l] of [[-0.16, 0.6, 0.14], [0.02, -0.25, 0.26], [0.18, -0.7, 0.12]]) mesh(head, tube([[x, 0.98, 0.15], [x - a * 0.25, 1.08 + l * 0.7, 0.25], [x - a * 0.7, 1.04 + l, 0.5]], 0.11, 16, 10), hairM); if (st === 'bun') mesh(head, new THREE.SphereGeometry(0.42, 28, 20), hairM, [0, 1.2, -0.25]);
  if (st === 'wig') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) mesh(head, new THREE.CylinderGeometry(0.2, 0.2, 0.42, 20), hairM, [s * 1.02, 0.28 - i * 0.36, -0.05], [Math.PI / 2, 0, 0]);
  if (o.hat) { const c = paint({bowler: '#6b4a34', top: '#23262e', priest: '#23262e', shower: '#7fc4d6'}[o.hat]), T: Record<string, [number, number][]> = {bowler: [[0, 0.52], [1.38, 0.5], [1.42, 0.56], [1.36, 0.62], [0.98, 0.62], [0.95, 0.95], [0.75, 1.3], [0.35, 1.45], [0, 1.47]], top: [[0, 0.56], [1.45, 0.56], [1.45, 0.66], [0.92, 0.68], [0.9, 1.9], [1.0, 2.1], [0, 2.1]], priest: [[0, 0.55], [1.75, 0.55], [1.78, 0.62], [1.7, 0.68], [0.9, 0.7], [0.86, 1.0], [0.6, 1.12], [0, 1.14]], shower: [[1.04, 0.3], [1.16, 0.34], [1.18, 0.6], [0.95, 1.1], [0.5, 1.34], [0, 1.4]]}; const q = mesh(head, lathe(T[o.hat], 64), c); q.rotation.x = -0.12; if (o.hat === 'bowler' || o.hat === 'top') mesh(q, new THREE.TorusGeometry(o.hat === 'top' ? 0.92 : 0.98, 0.07, 10, 56), paint(o.hat === 'top' ? '#c8452f' : '#33251d'), [0, 0.74, 0], [Math.PI / 2, 0, 0]); }
  const shirtM = o.suit ? paint('#fbf7ee') : undefined, arms = [sleeve(body, cloth, skin, 0.2, 0.85, shirtM), sleeve(body, cloth, skin, 0.2, 0.85, shirtM)], S: V3[] = [[-0.66, 3.22, 0], [0.66, 3.22, 0]];
  const arm = (i: 0 | 1, [x, y, z, ext = 0.975]: Arm, pole?: V3) => { const n = Math.hypot(x, y, z), k = (ext * 1.7) / n, s = i ? 1 : -1; return arms[i]([...S[i]], [S[i][0] + x * k, S[i][1] + y * k, S[i][2] + z * k], pole ?? [s * 0.8, -0.6, -0.5]); };
  const pose = (r: Arm = [-0.25, -1, 0.12], l: Arm = [0.25, -1, 0.12]) => [arm(0, r), arm(1, l)] as const;
  /** `ph`: how far through the walk, in steps; `k` 0-1 how much. */
  const walk = (ph: number, k = 1) => { const s = Math.sin(ph * Math.PI) * 0.55 * k; legs[0].rotation.x = s; legs[1].rotation.x = -s; body.position.y = g.userData.lift = -0.1 * k * Math.abs(Math.sin(ph * Math.PI)); body.rotation.z = Math.cos(ph * Math.PI) * 0.045 * k; for (const q of legs) q.position.y = 1.55 + body.position.y; return pose([-0.25, -1, 0.12 - s * 0.9], [0.25, -1, 0.12 + s * 0.9]); };
  pose(); return {g, body, head, legs, face: set, pose, walk, hold: (to: THREE.Object3D) => { body.add(to); return to; }};
};
export type Folk = ReturnType<typeof folk>;
/** The boy, always the same: brown tuft and an orange jumper with cream stripes. */
export const boy = (head = 1.28) => folk({style: 'tuft', shirt: '#d9764a', stripes: '#f4d9a0', legs: '#44618a', head});
/** Grows a figure from its feet, with a stretch as it shoots up. */
export const size = (g: THREE.Object3D, s: number, v = 0) => g.scale.set(s * (1 - 0.1 * v), s * (1 + 0.14 * v), s * (1 - 0.1 * v));
/** Directions for Agnes, as for `folk`. */
export const nunArms = (n: ReturnType<typeof agnes>, [x, y, z, e = 0.985]: Arm = [-0.12, -0.85, 0.75], [a, b, c, f = 0.985]: Arm = [0.12, -0.85, 0.75]) => { const k = (e * 1.8) / Math.hypot(x, y, z), q = (f * 1.8) / Math.hypot(a, b, c); return n.hands([-0.68 + x * k, 2.72 + y * k, 0.05 + z * k], [0.68 + a * q, 2.72 + b * q, 0.05 + c * q]); };

/** A wood pigeon, about 15 long, facing +z. `flap` turns the wings. */
export const pigeon = () => {
  const g = new THREE.Group(), grey = paint('#8d9bb0'), pale = paint('#b9c3d1'), dark = paint('#5b6880'), green = paint('#4e9a86'), pink = paint('#e08a7a'), white = pl('#fffdf6', 0.2), black = pl('#15110f', 0.12);
  const b = mesh(g, new THREE.SphereGeometry(1, 56, 40), grey); b.scale.set(3, 2.9, 5.2); b.rotation.x = -0.12; const c = mesh(g, new THREE.SphereGeometry(1, 48, 32), pale, [0, 0.5, 3.1]); c.scale.set(2.45, 2.5, 2.4); const n = mesh(g, new THREE.SphereGeometry(1, 40, 28), green, [0, 2.6, 4.4]); n.scale.set(1.55, 2.1, 1.5); n.rotation.x = 0.35;
  const h = new THREE.Group(); h.position.set(0, 4.6, 5.3); g.add(h); mesh(h, new THREE.SphereGeometry(1.45, 48, 36), grey); mesh(h, new THREE.ConeGeometry(0.42, 1.5, 24), paint('#e8a24a'), [0, -0.2, 1.75], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) { mesh(h, new THREE.SphereGeometry(0.42, 24, 18), white, [s * 1.12, 0.3, 0.7]); mesh(h, new THREE.SphereGeometry(0.24, 20, 14), black, [s * 1.38, 0.32, 0.92]); }
  for (let i = -2; i <= 2; i++) mesh(g, box(1.05, 0.22, 4.2, 0.1), i % 2 ? pale : dark, [i * 0.72, 0.5 - Math.abs(i) * 0.08, -6.1], [0.12, i * 0.13, 0]);
  const wings = ([-1, 1] as const).map((s) => { const w = new THREE.Group(), tip = new THREE.Group(); w.position.set(s * 2.4, 1.4, 1); for (let i = 0; i < 4; i++) mesh(w, new THREE.SphereGeometry(1, 28, 16), i % 2 ? pale : grey, [s * 2.6, 0, 0.9 - i * 1.1], [0, s * 0.12 * i, 0]).scale.set(3, 0.22, 0.95); tip.position.set(s * 4.9, 0, 0); for (let i = 0; i < 5; i++) mesh(tip, new THREE.SphereGeometry(1, 28, 14), i % 2 ? grey : dark, [s * 2.2, -0.02 * i, 0.6 - i * 0.75], [0, s * (0.1 + 0.16 * i), 0]).scale.set(2.8, 0.16, 0.5); w.add(tip); g.add(w); return {w, tip, s}; });
  for (const s of [-1, 1]) mesh(g, tube([[s * 0.9, -2.4, 0.3], [s * 0.95, -3, -0.8], [s * 0.95, -3.1, -1.8]], 0.2, 12, 10), pink);
  return {g, head: h, flap: (a: number) => { for (const {w, tip, s} of wings) { w.rotation.z = s * Math.sin(a) * 0.75; tip.rotation.z = s * Math.sin(a - 0.9) * 0.6; } }};
};
