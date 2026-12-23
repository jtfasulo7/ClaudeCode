import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js';
import {staticFile} from 'remotion';
import {rng} from './paint';
/** A real hand with 15 finger joints, cut from the MakeHuman man (CC0). 1 unit = 1 hand length. */
type V = THREE.Vector3;
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'] as const;
export type Curl = [number, number, number] | number;
export type Pose = {[k in (typeof FINGERS)[number]]?: Curl} & {spread?: number; /** thumb swing across the palm */ across?: number};

/** Splits each triangle in four, bowing the new points out along the normals, so the outline stays round close up. */
const subdivide = (g: THREE.BufferGeometry) => {
  const src = g.index!.array, names = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'], at = names.map((n) => g.getAttribute(n) as THREE.BufferAttribute), out = at.map((a) => Array.from(a.array as ArrayLike<number>)), idx: number[] = [], seen = new Map<string, number>();
  const P = (i: number, k = 0) => new THREE.Vector3(out[k][i * 3], out[k][i * 3 + 1], out[k][i * 3 + 2]);
  const mid = (a: number, b: number) => { const key = a < b ? `${a}_${b}` : `${b}_${a}`, old = seen.get(key); if (old !== undefined) return old; const n = out[0].length / 3, pa = P(a), pb = P(b), na = P(a, 1), nb = P(b, 1), m = pa.clone().add(pb).multiplyScalar(0.5), pull = (p: V, q: V) => q.clone().multiplyScalar(-m.clone().sub(p).dot(q)); m.addScaledVector(pull(pa, na).add(pull(pb, nb)), 0.36); out[0].push(m.x, m.y, m.z); const nn = na.add(nb).normalize(); out[1].push(nn.x, nn.y, nn.z); for (const c of [0, 1]) out[2].push((out[2][a * 2 + c] + out[2][b * 2 + c]) / 2);
    const w = new Map<number, number>(); for (const v of [a, b]) for (let c = 0; c < 4; c++) w.set(out[3][v * 4 + c], (w.get(out[3][v * 4 + c]) ?? 0) + out[4][v * 4 + c] / 2); const top = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = top.reduce((s, x) => s + x[1], 0) || 1; for (let c = 0; c < 4; c++) { out[3].push(top[c]?.[0] ?? 0); out[4].push((top[c]?.[1] ?? 0) / sum); } seen.set(key, n); return n; };
  for (let i = 0; i < src.length; i += 3) { const [a, b, c] = [src[i], src[i + 1], src[i + 2]], x = mid(a, b), y = mid(b, c), z = mid(c, a); idx.push(a, x, z, x, b, y, z, y, c, x, y, z); }
  const r = new THREE.BufferGeometry(); names.forEach((n, k) => r.setAttribute(n, k === 3 ? new THREE.Uint16BufferAttribute(out[k], 4) : new THREE.Float32BufferAttribute(out[k], at[k].itemSize))); r.setIndex(idx); return r;
};
const pores = () => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!, R = rng(77); x.fillStyle = '#909090'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const a = (R() - 0.5) * 1.2 + (R() > 0.5 ? 1 : 0), l = 4 + R() * 12, px = R() * 512, py = R() * 512; x.strokeStyle = `rgba(${R() > 0.4 ? '20,20,20' : '230,230,230'},${0.15 + R() * 0.3})`; x.lineWidth = 0.7 + R(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); return t; };

export type Hand = {g: THREE.Group; pose: (p: Pose) => void; /** bend at the wrist: up-down, side to side */ wrist: (x: number, y?: number) => void; tip: (f: (typeof FINGERS)[number]) => V; mats: THREE.MeshStandardMaterial[]; bones: Record<string, THREE.Object3D>};
let source: Promise<THREE.Group> | undefined;
/** The hand sits with its wrist at 0,0,0, fingers along +y, back of the hand toward +z. `side` r or l. */
export const loadHand = async (side: 'r' | 'l' = 'r'): Promise<Hand> => {
  const src = await (source ??= new GLTFLoader().loadAsync(staticFile('sheriff/assets/moves_mh/walk.glb')).then((g) => g.scene as unknown as THREE.Group)), rig = clone(src) as THREE.Group, mats: THREE.MeshStandardMaterial[] = [], bump = pores();
  rig.traverse((o: any) => { if (o.isSkinnedMesh) { o.skeleton.pose(); } });
  const bones: Record<string, THREE.Object3D> = {}; rig.traverse((o: any) => { if (o.isBone) bones[o.name] = o; });
  const drop: THREE.Object3D[] = [];
  rig.traverse((o: any) => { if (!o.isMesh) return; if (!/Human\.(body|fingernails)/.test(o.material?.name ?? '')) { drop.push(o); return; }
    const keep = new Set<number>(); o.skeleton.bones.forEach((b: any, i: number) => { if (new RegExp(`^(hand|lowerarm|thumb.*|index.*|middle.*|ring.*|pinky.*)_${side}$`).test(b.name)) keep.add(i); });
    const g = o.geometry, si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), ok = (v: number) => { let s = 0; for (let c = 0; c < 4; c++) if (keep.has(si.getComponent(v, c))) s += sw.getComponent(v, c); return s > 0.55; }, id: number[] = []; for (let i = 0; i < g.index.count; i += 3) { const t = [0, 1, 2].map((k) => g.index.getX(i + k)); if (t.every(ok)) id.push(...t); }
    if (!id.length) { drop.push(o); return; } const map = new Map<number, number>(), sm = new THREE.BufferGeometry(), used: number[] = []; const ni = id.map((v) => { if (!map.has(v)) { map.set(v, used.length); used.push(v); } return map.get(v)!; });
    for (const n of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) { const a = g.getAttribute(n), arr: number[] = []; for (const v of used) for (let c = 0; c < a.itemSize; c++) arr.push(a.getComponent(v, c)); sm.setAttribute(n, n === 'skinIndex' ? new THREE.Uint16BufferAttribute(arr, 4) : new THREE.Float32BufferAttribute(arr, a.itemSize)); } sm.setIndex(ni);
    o.geometry = subdivide(subdivide(sm)); const nail = /nail/.test(o.material.name), m = new THREE.MeshPhysicalMaterial({map: o.material.map, roughness: nail ? 0.28 : 0.5, metalness: 0, bumpMap: nail ? null : bump, bumpScale: 0.9, sheen: nail ? 0 : 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color('#c0503a')}); o.material = m; mats.push(m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; });
  drop.forEach((o) => o.parent?.remove(o));
  rig.updateMatrixWorld(true); const wp = (n: string) => bones[n].getWorldPosition(new THREE.Vector3()), w = wp(`hand_${side}`), kn = wp(`middle_01_${side}`), idx = wp(`index_01_${side}`), pk = wp(`pinky_01_${side}`), y = kn.clone().sub(w).normalize(), x0 = idx.clone().sub(pk); const z = new THREE.Vector3().crossVectors(x0, y).normalize(); if (side === 'r') z.negate(); const x = new THREE.Vector3().crossVectors(y, z).normalize(), len = wp(`middle_03_${side}`).distanceTo(w) * 1.18;
  const M = new THREE.Matrix4().makeBasis(x, y, z).setPosition(w).invert(), g = new THREE.Group(), inner = new THREE.Group(); inner.matrixAutoUpdate = false; inner.matrix.copy(new THREE.Matrix4().makeScale(1 / len, 1 / len, 1 / len).multiply(M)); inner.add(rig); g.add(inner);
  // Axes in the hand's own frame: curl is a turn about the knuckle line. Stored per bone, in its parent's space.
  const sgn = side === 'r' ? 1 : -1, base = new Map<string, THREE.Quaternion>(), axis = new Map<string, THREE.Vector3[]>();
  const toParent = (n: string, v: V) => v.clone().applyQuaternion(bones[n].parent!.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  g.updateMatrixWorld(true); const ax = new THREE.Vector3(1, 0, 0), az = new THREE.Vector3(0, 0, 1);
  for (const f of FINGERS) for (const j of [1, 2, 3]) { const n = `${f}_0${j}_${side}`; base.set(n, bones[n].quaternion.clone()); if (f === 'thumb') { const d = bones[`thumb_03_${side}`].getWorldPosition(new THREE.Vector3()).sub(bones[`thumb_02_${side}`].getWorldPosition(new THREE.Vector3())).normalize(), up = az.clone().multiplyScalar(0.45).addScaledVector(ax, -sgn).addScaledVector(d, -az.clone().multiplyScalar(0.45).addScaledVector(ax, -sgn).dot(d)).normalize(); axis.set(n, [toParent(n, new THREE.Vector3().crossVectors(up, d).negate()), toParent(n, up), toParent(n, d)]); } else axis.set(n, [toParent(n, ax), toParent(n, az), toParent(n, az)]); }
  const hn = `hand_${side}`, hb = bones[hn].quaternion.clone(), ha = [toParent(hn, ax), toParent(hn, az)], q = new THREE.Quaternion(), rot = (n: string, a: V, k: number) => bones[n].quaternion.premultiply(q.setFromAxisAngle(a, k));
  const spreadBy = {thumb: 0, index: 1, middle: 0.2, ring: -0.6, pinky: -1.3};
  return {g, mats, bones, wrist: (a, b = 0) => { bones[hn].quaternion.copy(hb); rot(hn, ha[1], b); rot(hn, ha[0], -a); },
    pose: (p) => { for (const f of FINGERS) { const c = p[f] ?? 0.15, k = typeof c === 'number' ? [c, c * 1.1, c * 0.7] : c; for (const j of [1, 2, 3]) { const n = `${f}_0${j}_${side}`, a = axis.get(n)!; bones[n].quaternion.copy(base.get(n)!); if (j === 1) rot(n, a[1], f === 'thumb' ? (p.across ?? 0) * sgn : (p.spread ?? 0) * spreadBy[f] * sgn); rot(n, a[0], -k[j - 1]); } } },
    tip: (f) => { const a = bones[`${f}_03_${side}`].getWorldPosition(new THREE.Vector3()), b = bones[`${f}_02_${side}`].getWorldPosition(new THREE.Vector3()); return a.add(a.clone().sub(b).multiplyScalar(0.85)); }};
};

/** Finger joints and pads in the hand's own space (wrist straight, hand at the origin with no parent). */
const beads = (h: Hand, f: string, side: string) => { const at = (j: number) => h.bones[`${f}_0${j}_${side}`].getWorldPosition(new THREE.Vector3()), a = at(1), b = at(2), c = at(3), t = c.clone().add(c.clone().sub(b).multiplyScalar(0.72)); return [a, b, c, t, a.clone().lerp(b, 0.6), b.clone().lerp(c, 0.5), c.clone().lerp(t, 0.55)]; };
/** Closes each finger joint by joint until it touches a shape, given as a distance function in hand space. The thumb goes to the free spot on the surface nearest `thumb`. */
export const grasp = (h: Hand, side: 'r' | 'l', sdf: (p: V) => number, thumb: V, o: {spread?: number; pad?: number; max?: [number, number, number]} = {}): Pose => {
  const pad = o.pad ?? 0.043, max = o.max ?? [1.5, 1.75, 1.2], out: Record<string, [number, number, number]> = {}, near = (ps: V[]) => Math.min(...ps.map(sdf));
  for (const f of ['index', 'middle', 'ring', 'pinky']) { const k: [number, number, number] = [-0.25, 0.05, 0.05]; for (const j of [0, 1, 2] as const) { const use = j === 0 ? [1, 2, 3, 4, 5, 6] : j === 1 ? [2, 3, 5, 6] : [3, 6]; let met = false; while (k[j] < max[j]) { k[j] += 0.04; h.pose({...out, [f]: k, spread: o.spread}); h.g.updateMatrixWorld(true); const b = beads(h, f, side); if (near(use.map((i) => b[i])) < pad) { met = true; break; } } if (!met) { const last = Object.values(out).pop() ?? [0.5, 0.6, 0.35]; if (j === 0) { k[0] = last[0] * 0.9 + 0.1; k[1] = Math.max(0.35, last[1]); k[2] = Math.max(0.2, last[2]); break; } k[j] = j === 1 ? 0.55 : 0.35; } } out[f] = k; } // a finger that finds nothing rests beside its neighbour
  let best = 1e9, kb: [number, number, number] = [0, 0, 0], ab = 0; for (let a = -0.9; a <= 1.21; a += 0.15) for (let u = -0.7; u <= 0.71; u += 0.14) for (let v = -0.1; v <= 1; v += 0.18) { h.pose({...out, spread: o.spread, across: a, thumb: [u, v, v * 0.9]}); h.g.updateMatrixWorld(true); const b = beads(h, 'thumb', side), gap = near(b.slice(1)) - pad * 1.05, cost = Math.abs(sdf(b[3]) - pad) * 3 + (gap < 0 ? -gap * 14 : 0) + b[3].distanceTo(thumb) + 0.02 * (Math.abs(a) + Math.abs(u)); if (cost < best) { best = cost; kb = [u, v, v * 0.9]; ab = a; } }
  return {...out, thumb: kb, across: ab, spread: o.spread};
};
export const blendPose = (a: Pose, b: Pose, k: number): Pose => { const arr = (c?: Curl) => (c === undefined ? [0.15, 0.165, 0.105] : typeof c === 'number' ? [c, c * 1.1, c * 0.7] : c), r: Pose = {spread: (a.spread ?? 0) * (1 - k) + (b.spread ?? 0) * k, across: (a.across ?? 0) * (1 - k) + (b.across ?? 0) * k}; for (const f of FINGERS) { const x = arr(a[f]), y = arr(b[f]); r[f] = [0, 1, 2].map((i) => x[i] * (1 - k) + y[i] * k) as [number, number, number]; } return r; };
