import * as THREE from 'three';
import {Pool} from '../engine/fluid';
import {bake, Build, circle, copies, lump, put, route, sweep, type V3} from '../engine/kit';
import {clamp, M, mix, n3, rimmed, rng, smooth, TAU} from '../engine/surfaces';
import {germ} from './intake';
import {flocMat} from './settle';
import {S, T, type Station} from './times';

/** Where the camera dives between the sand grains, inside the filter. */
export const DIVE: V3 = [4.2, -3.88, 0.02];

/** Filter bed: crushed coal, then sand, then gravel, over slotted drain blocks. */
export const filter = (): Station => {
  const group = new THREE.Group(), con = M.concrete(), st = M.steel(), b = new Build(3), W = 8.4, D = 5, r = rng(12); group.position.x = S.filter;
  b.box(con, 0.5, 8, D + 0.6, [-0.25, -3.3, -D / 2]).box(con, 0.5, 8, D + 0.6, [W + 0.25, -3.3, -D / 2]).box(con, W + 1, 8, 0.5, [W / 2, -3.3, -D - 0.25]).box(con, W + 1, 0.6, D + 0.6, [W / 2, -7.1, -D / 2]);
  b.rail(M.yellow(), [-0.3, 0.7, -D - 0.2], [W + 0.3, 0.7, -D - 0.2]);
  for (const z of [-1.2, -3.6]) { b.box(st, W, 0.05, 0.75, [W / 2, -1.25, z]); for (const d of [-0.38, 0.38]) { b.box(st, W, 0.55, 0.04, [W / 2, -1, z + d]); for (let i = 0; i < 16; i++) b.bolt(st, 0.025, [0.3 + i * 0.52, -1.1, z + d + (d > 0 ? 0.02 : -0.02)], 'z', Math.sign(d)); } }
  b.cyl(M.blue(), 0.5, 1.2, [1.5, 0.4, -D - 0.9], 'z').flange(M.blue(), st, 0.45, [1.5, 0.4, -D - 1.6], 'z').wheel(M.red(), 0.4, [1.5, 1.6, -D - 1]).cyl(st, 0.05, 0.9, [1.5, 1.15, -D - 1]);
  for (let i = 0; i < 8; i++) { const x = 0.55 + i * 1.045; b.box(M.ceramic(), 1.0, 0.62, D - 0.1, [x, -6.35, -D / 2], [0, 0, 0], 0.05); for (const q of [-0.25, 0.25]) { b.cyl(M.rubber(), 0.17, 0.02, [x + q, -6.4, 0.0], 'z', 28); for (let k = 0; k < 6; k++) b.cyl(M.rubber(), 0.035, 0.02, [x + q, -6.035, -0.12 - k * 0.2], 'y', 12); } }
  for (const [y, m] of [[-2.85, '#17181b'], [-3.85, '#8a734f'], [-5.15, '#5a5650']] as const) { const h = y === -2.85 ? 1.2 : y === -3.85 ? 0.8 : 1.5; const k = new THREE.Mesh(new THREE.BoxGeometry(W, h, D - 0.35), new THREE.MeshStandardMaterial({color: m, roughness: 1})); k.position.set(W / 2, y, -D / 2 - 0.15); group.add(k); }
  group.add(b.done());

  // Every grain at the cut face is its own stone
  const bedOf = (mat: THREE.Material, y1: number, y0: number, s0: number, s1: number, tints: string[], sharp: boolean, seed: number, detail: number) => {
    const at: [number, number, number, number][] = [];
    for (let y = y1; y > y0; ) { const s = mix(s0, s1, (y1 - y) / (y1 - y0)), step = s * 1.62; for (let z = 0; z < 3; z++) for (let x = s * 0.6 + (z % 2) * s * 0.8; x < W; x += s * 1.72) { const px = x + (r() - 0.5) * s * 0.5, py = y + (r() - 0.5) * s * 0.5; if (Math.hypot(px - DIVE[0], (py - DIVE[1]) * 0.86) < 0.36) continue; at.push([px, py, -0.04 - z * s * 1.15 + (r() - 0.5) * s * 0.3, s * (0.82 + r() * 0.42)]); } y -= step; }
    const per = Math.ceil(at.length / 4), cols = tints.map((c) => new THREE.Color(c)); for (let k = 0; k < 4; k++) { const m = copies(lump(seed + k, detail, sharp ? 0.5 : 0.3, sharp), mat, per); at.forEach(([x, y, z, s], i) => { if (i % 4 === k) { put(m, i >> 2, x, y, z, s, r() * 6, r() * 6, r() * 6); m.setColorAt(i >> 2, cols[Math.floor(r() * cols.length)]); } }); group.add(m); }
  };
  bedOf(M.coal(), -2.28, -3.4, 0.075, 0.085, ['#ffffff', '#c8ccd6', '#a7abb5'], true, 200, 3);
  bedOf(M.quartz(), -3.46, -4.22, 0.043, 0.047, ['#e2c48d', '#cfa868', '#f0dfba', '#b98f56', '#d8cbb0'], false, 220, 2);
  bedOf(M.stone(), -4.36, -5.9, 0.075, 0.2, ['#b7b0a4', '#8e877c', '#c9bca4', '#7c8286', '#a5917a'], false, 240, 5);

  // Close-up grains, packed by pushing overlapping ones apart, leaving the real gaps water moves through
  const NG = 300, gp = new Float32Array(NG * 3), gs = Array.from({length: NG}, () => 0.036 + r() * 0.014); for (let i = 0; i < NG; i++) { const a = r() * TAU, R = Math.sqrt(r()) * 0.37; gp[i * 3] = Math.cos(a) * R; gp[i * 3 + 1] = (Math.sin(a) * R) / 0.86; gp[i * 3 + 2] = -0.02 - r() * 0.14; }
  for (let k = 0; k < 260; k++) for (let i = 0; i < NG; i++) { for (let j = i + 1; j < NG; j++) { const dx = gp[j * 3] - gp[i * 3], dy = gp[j * 3 + 1] - gp[i * 3 + 1], dz = gp[j * 3 + 2] - gp[i * 3 + 2], d = Math.hypot(dx, dy, dz) + 1e-6, R = (gs[i] + gs[j]) * 0.97; if (d < R) { const f = ((R - d) / d) * 0.5; gp[i * 3] -= dx * f; gp[i * 3 + 1] -= dy * f; gp[i * 3 + 2] -= dz * f; gp[j * 3] += dx * f; gp[j * 3 + 1] += dy * f; gp[j * 3 + 2] += dz * f; } } gp[i * 3 + 2] = clamp(gp[i * 3 + 2], -0.2, -0.01); const q = Math.hypot(gp[i * 3], gp[i * 3 + 1] * 0.86); if (q > 0.38) { gp[i * 3] *= 0.38 / q; gp[i * 3 + 1] *= 0.38 / q; } }
  const cols = ['#e2c48d', '#cfa868', '#f0dfba', '#b98f56', '#d8cbb0', '#e9e2d2'].map((c) => new THREE.Color(c)); for (let k = 0; k < 5; k++) { const m = copies(lump(260 + k, 14, 0.32), M.quartz(), NG / 5); for (let i = 0; i < NG / 5; i++) { const j = i * 5 + k; put(m, i, DIVE[0] + gp[j * 3], DIVE[1] + gp[j * 3 + 1], DIVE[2] + gp[j * 3 + 2], gs[j] * 1.08, r() * 6, r() * 6, r() * 6); m.setColorAt(i, cols[Math.floor(r() * 6)]); } group.add(m); }

  // Leftover specks ride the water through the gaps and stick where they touch a grain
  const NS = 330, s0 = new Float32Array(NS * 3), stuck = new Uint8Array(NS); for (let i = 0; i < NS; i++) { s0[i * 3] = (r() - 0.5) * 0.46; s0[i * 3 + 1] = 0.1 + r() * 0.95; s0[i * 3 + 2] = 0.01 + r() * 0.05; }
  const ride = bake(34.4, 40.4, s0, (p, v, t, dt) => {
    for (let i = 0; i < NS; i++) {
      if (stuck[i]) continue; v[i * 3] += ((n3(p[i * 3] * 20, p[i * 3 + 1] * 20 - t, i) - 0.5) * 0.12 - v[i * 3]) * 8 * dt; v[i * 3 + 1] += (-0.26 - v[i * 3 + 1]) * 8 * dt; v[i * 3 + 2] += ((0.015 - p[i * 3 + 2]) * 2 - v[i * 3 + 2]) * 8 * dt;
      for (let c = 0; c < 3; c++) p[i * 3 + c] += v[i * 3 + c] * dt;
      for (let j = 0; j < NG; j++) { const dx = p[i * 3] - gp[j * 3], dy = p[i * 3 + 1] - gp[j * 3 + 1], dz = p[i * 3 + 2] - gp[j * 3 + 2], R = gs[j] + 0.007, d2 = dx * dx + dy * dy + dz * dz; if (d2 < R * R) { const d = Math.sqrt(d2) + 1e-6, f = (R - d) / d; p[i * 3] += dx * f; p[i * 3 + 1] += dy * f; p[i * 3 + 2] += dz * f; if (dy > 0 && t > T.every && r() < 0.035) { stuck[i] = 1; break; } } }
    }
  }, 2);
  const specks = copies(lump(3, 3, 0.6), flocMat(), NS); group.add(specks); const germs = Array.from({length: 9}, () => { const g = germ('#4f8f4a', '#9dff8a'); group.add(g.g); return g; });
  const pool = new Pool(W, D, -0.35, -2.22, 0.02, '#2c8fb0', '#7a6642', '#143540'); group.add(pool.group);
  // Trickle: beads of water working down through all three layers
  const NT = 900, beads = copies(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshPhysicalMaterial({color: '#16405a', roughness: 0.03, transparent: true, opacity: 0.45, envMapIntensity: 1.5}), NT, false), q = Array.from({length: NT}, () => [r(), r(), r()]); group.add(beads);
  return {
    group, from: T.but2 + 0.3, to: T.dose + 0.8,
    update: (t) => {
      pool.turb.value = 0.12; pool.update(t); const on = smooth(T.trickles - 0.2, T.trickles + 0.4, t);
      for (let i = 0; i < NT; i++) { const [a, c, d] = q[i], front = 1 - 0.0 * d, u = (t * (0.16 + c * 0.08) + d) % 1, y = -2.25 - u * 3.75 * front, near = Math.hypot(a * W - DIVE[0], y - DIVE[1]) < 0.45; put(beads, i, 0.1 + a * (W - 0.2) + 0.05 * Math.sin(u * 60 + i), y, 0.06 + 0.02 * Math.sin(u * 40 + i), near ? 0 : [0.014 * on, 0.03 * on * (1 + 0.5 * Math.sin(u * 50 + i)), 0.012 * on]); }
      const p = ride(t); for (let i = 0; i < NS; i++) put(specks, i, DIVE[0] + p[i * 3], DIVE[1] + p[i * 3 + 1], DIVE[2] + p[i * 3 + 2], (0.0055 + (i % 5) * 0.001) * smooth(T.gravel, T.every, t), i + t * 0.0, i * 2, i);
      germs.forEach((g, i) => { const k = (t - T.some + 0.1 - i * 0.13) * 0.25, y = 0.36 - k; g.g.visible = k > 0; g.g.position.set(DIVE[0] - 0.16 + (i % 5) * 0.08 + 0.018 * Math.sin(y * 34 + i * 2), DIVE[1] + y, DIVE[2] + 0.05 + 0.008 * Math.sin(y * 20 + i)); g.g.rotation.set(0.2, 0, Math.PI + 0.5 * Math.cos(y * 34 + i * 2)); g.g.scale.setScalar(0.021); g.swim(t, i); });
    },
  };
};

const ico = (n: number): THREE.Vector3[] => { const g = new THREE.IcosahedronGeometry(1, n), p = g.attributes.position, seen = new Map<string, THREE.Vector3>(); for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); seen.set(v.toArray().map((x) => x.toFixed(2)).join(), v); } return [...seen.values()]; };
const virusGeo = (fine: boolean) => {
  const b = new Build(1), m = M.stone(), up = new THREE.Vector3(0, 1, 0), e = new THREE.Euler(), q = new THREE.Quaternion(); b.add(m, new THREE.IcosahedronGeometry(0.7, fine ? 4 : 2));
  for (const d of ico(1)) { e.setFromQuaternion(q.setFromUnitVectors(up, d)); const rot: V3 = [e.x, e.y, e.z], at = (k: number) => d.clone().multiplyScalar(k).toArray() as V3; if (fine) { b.add(m, new THREE.CylinderGeometry(0.035, 0.05, 0.3, 10), at(0.83), rot); b.add(m, new THREE.SphereGeometry(0.09, 14, 10), at(1), rot, [1.2, 0.8, 1.2]); for (const k of ico(0)) if (k.dot(d) > 0.3) b.add(m, new THREE.SphereGeometry(0.05, 8, 6), d.clone().multiplyScalar(0.68).addScaledVector(k.clone().addScaledVector(d, -k.dot(d)), 0.12).toArray() as V3); } else b.add(m, new THREE.CylinderGeometry(0.1, 0.03, 0.34, 5), at(0.86), rot); }
  return (b.done().children[0] as THREE.Mesh).geometry;
};
/** Hypochlorous acid, the form chlorine takes in water: oxygen, hydrogen, chlorine. */
export const hocl = (n: number) => {
  const parts: [THREE.InstancedMesh, V3, number][] = ([['#d8342a', [0, 0, 0], 0.5], ['#f2f5f7', [0.42, 0.34, 0], 0.32], ['#58d04a', [-0.72, 0.22, 0], 0.66]] as [string, V3, number][]).map(([c, o, s]) => [copies(new THREE.SphereGeometry(1, 28, 20), rimmed({color: c, roughness: 0.25, clearcoat: 0.8}, c, 3), n), o, s]);
  const g = new THREE.Group(); parts.forEach(([m]) => g.add(m)); const e = new THREE.Euler(), v = new THREE.Vector3();
  return {g, put: (i: number, x: number, y: number, z: number, s: number, a: number, c: number) => { e.set(a, c, a * 0.7); for (const [m, o, k] of parts) { v.set(...o).applyEuler(e).multiplyScalar(s); put(m, i, x + v.x, y + v.y, z + v.z, s * k); } }};
};
export const KILL: V3 = [S.chlor + 5, -2.8, -1.7];

/** Chlorine contact tank, then the germs and viruses themselves. */
export const chlorine = (): Station => {
  const group = new THREE.Group(), con = M.concrete(), st = M.steel(), b = new Build(3), W = 10, r = rng(9), o = S.chlor;
  b.box(con, 0.5, 6, 6.4, [o - 0.25, -2.7, -3.2]).box(con, 0.5, 6, 6.4, [o + W + 0.25, -2.7, -3.2]).box(con, W + 1, 6, 0.5, [o + W / 2, -2.7, -6.3]).box(con, W + 1, 0.6, 6.4, [o + W / 2, -5.7, -3.2]);
  for (const x of [2.5, 7.5]) b.box(con, 0.25, 4.6, 4.9, [o + x, -3.2, -3.8]);
  b.box(M.galv(), W, 0.15, 1.1, [o + W / 2, 0.4, -4.4]).rail(M.yellow(), [o, 0.48, -4.9], [o + W, 0.48, -4.9]);
  // Chlorine container on cradles, vacuum regulator, feed line and injector
  b.cyl(M.chlor(), 0.75, 2.6, [o + 2.6, 1.5, -5.9], 'x', 56).cyl(M.chlor(), 0.82, 0.14, [o + 1.35, 1.5, -5.9], 'x').cyl(M.chlor(), 0.82, 0.14, [o + 3.85, 1.5, -5.9], 'x'); for (const x of [1.9, 3.3]) b.box(st, 0.2, 0.5, 1.5, [o + x, 0.65, -5.9]); for (const y of [1.2, 1.8]) b.cyl(M.brass(), 0.06, 0.3, [o + 4.05, y, -5.9], 'x', 16).cyl(M.brass(), 0.09, 0.14, [o + 4.2, y, -5.9], 'y', 6);
  b.box(M.white(), 0.5, 0.7, 0.25, [o + 4.9, 1.5, -4.95]).cyl(M.dark(), 0.15, 0.03, [o + 4.9, 1.65, -4.81], 'z', 28); b.add(M.brass(), sweep(route([[o + 4.2, 1.8, -5.9], [o + 4.9, 1.8, -5.9], [o + 4.9, 1.8, -5.0]], 0.15, 0.1), circle(0.03, 12)));
  b.add(M.yellow(), sweep(route([[o + 4.9, 1.15, -4.95], [o + 4.9, 0.8, -4.95], [o + 4.9, 0.8, -2.6], [o + 4.9, -1.5, -2.6]], 0.2, 0.2), circle(0.055, 18))); b.flange(st, st, 0.09, [o + 4.9, 0.1, -2.6], 'y', 6).cyl(st, 0.11, 0.35, [o + 4.9, -1.6, -2.6], 'y', 28, 0.07); for (let i = 0; i < 8; i++) b.cyl(M.rubber(), 0.016, 0.25, [o + 4.9, -1.5 - (i % 3) * 0.07, -2.6], i % 2 ? 'x' : 'z', 8);
  const shell = b.done(); group.add(shell);
  const pool = new Pool(W, 6, -0.5, -5.4, 0.03, '#2f9fc4', '#7a6642', '#143540'); pool.group.position.x = o; group.add(pool.group);
  const NP = 1700, plume = copies(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshPhysicalMaterial({color: '#e8ffd0', roughness: 0.1, transparent: true, opacity: 0.7, emissive: '#5f8a2a', emissiveIntensity: 0.35}), NP, false), pq = Array.from({length: NP}, () => [r(), r(), r(), r()]); group.add(plume);

  // Micro world, true scale change: the camera dives from the tank to the germs
  const micro = new THREE.Group(); micro.position.set(...KILL); micro.scale.setScalar(0.03); group.add(micro);
  const victims = Array.from({length: 9}, (_, i) => { const g = germ(i % 2 ? '#6f7f3a' : '#4f8f4a', '#b9ff9a'); micro.add(g.g); return {...g, at: [((i % 3) - 1) * 2.3 + (r() - 0.5) * 0.8, (Math.floor(i / 3) - 1) * 2.7 + (r() - 0.5), -i * 0.22 - r()] as V3, die: T.finishes - 0.05 + i * 0.1, dark: new THREE.Color('#2f2a22'), live: new THREE.Color(i % 2 ? '#6f7f3a' : '#4f8f4a')}; });
  const NC = 150, mol = hocl(NC), mq = Array.from({length: NC}, () => [r(), r(), r(), r()]); micro.add(mol.g);
  const NF = 360, shards = copies(lump(9, 1, 0.8, true).scale(1, 0.3, 1), rimmed({color: '#8fb04a', roughness: 0.5, side: THREE.DoubleSide}, '#d6ff9a'), NF, false), sq = Array.from({length: NF}, () => [r() - 0.5, r() - 0.5, r() - 0.5, r()]); micro.add(shards);

  // 10,000 viruses; the legal minimum leaves at most one of them
  const NV = 10000, vmat = rimmed({color: '#b34a68', roughness: 0.45, clearcoat: 0.3}, '#ff9fb6'), swarm = copies(virusGeo(false), vmat, NV, false), last = new THREE.Mesh(virusGeo(true), rimmed({color: '#d8452f', roughness: 0.4, clearcoat: 0.5}, '#ffb08a')), vp = Array.from({length: NV}, () => { const a = r() * TAU, h = r() * 2 - 1, R = Math.cbrt(r()); return [Math.cos(a) * Math.sqrt(1 - h * h) * R * 12, h * R * 19, Math.sin(a) * Math.sqrt(1 - h * h) * R * 11 - 2, r()]; }); micro.add(swarm, last);
  return {
    group, from: T.slip, to: T.stays + 0.2,
    update: (t) => {
      const inside = t > T.chlorine + 0.25; shell.visible = pool.group.visible = plume.visible = !inside; micro.visible = t > T.chlorine - 0.5;
      if (!inside) { pool.turb.value = 0; pool.update(t); for (let i = 0; i < NP; i++) { const [a, c, d, e] = pq[i], age = t - (T.dose - 0.5) - a * 2.4; if (age < 0) { put(plume, i, 0, -99, 0, 0); continue; } const k = 1 - Math.exp(-age * 1.6), R = k * (0.5 + d * 1.5), an = c * TAU; put(plume, i, o + 4.9 + Math.cos(an) * R + age * 0.25, -1.8 - k * (0.2 + e * 2.2) + 0.12 * Math.sin(age * 3 + i), -2.6 + Math.sin(an) * R, 0.026 * Math.exp(-age * 0.3) * (0.5 + e)); } }
      const viral = smooth(T.law - 0.25, T.law + 0.2, t);
      victims.forEach((g, i) => { const d = smooth(g.die, g.die + 0.55, t), gone = smooth(g.die + 0.2, g.die + 0.8, t); g.g.visible = t < T.law + 0.1; g.g.position.set(g.at[0] + 0.12 * Math.sin(t + i), g.at[1] + 0.1 * Math.cos(t * 1.2 + i), g.at[2]); g.g.rotation.set(0.3 * Math.sin(t + i), t * 0.2 + i, i * 1.1 + 0.15 * Math.sin(t * 2 + i)); const jolt = d > 0 && d < 1 ? 0.06 * Math.sin(t * 70 + i) : 0; g.g.scale.set(1 - 0.45 * gone + jolt, 1 - 0.3 * gone - jolt, 1 - 0.6 * gone); g.skin.color = g.live.clone().lerp(g.dark, d); g.hairMat.color = g.skin.color; g.swim(d > 0.5 ? g.die : t, i); });
      for (let i = 0; i < NC; i++) { const [a, c, d, e] = mq[i], g = victims[i % 9], hit = g.die - 0.12 + e * 0.35, k = clamp((t - (hit - 1.3)) / 1.3), far = 9 * (1 - k * k * (3 - 2 * k)), an = a * TAU, gone = smooth(hit + 0.35, hit + 0.8, t); mol.put(i, g.at[0] + Math.cos(an) * (0.36 + far), g.at[1] + (c - 0.5) * 0.9 + far * 0.9 * Math.sin(i), g.at[2] + Math.sin(an) * (0.36 + far * 0.5) + 0.1, 0.17 * smooth(0, 0.12, k) * (1 - gone), t * 2 + i, d * 6 + t); }
      if (t > T.law + 0.3) for (let i = 0; i < NC; i++) { const [a, c, d, e] = mq[i], on = smooth(T.viruses - 0.3 + e * 0.5, T.viruses + 0.3 + e * 0.5, t), far = i < 60; mol.put(i, (a - 0.5) * (far ? 24 : 9) + Math.sin(t * 0.8 + i), ((c * 34 + t * (1.2 + e)) % 34) - 17, (far ? -8 : 2) + d * 6, (far ? 0.34 : 0.2) * on, t + i, t * 1.2 + d * 6); }
      for (let i = 0; i < NF; i++) { const g = victims[i % 9], [a, c, d, e] = sq[i], age = t - g.die - 0.15; if (age < 0) { put(shards, i, 0, 0, 0, 0); continue; } const go = (1 - Math.exp(-age * 2.6)) * 1.9; put(shards, i, g.at[0] + a * (0.5 + go * 2), g.at[1] + c * (0.9 + go * 2) - age * 0.1, g.at[2] + d * (0.5 + go * 2), (0.03 + e * 0.07) * Math.exp(-age * 1.3), i + age * 4, i * 2 + age * 3, i); }
      for (let i = 0; i < NV; i++) { const [x, y, z, e] = vp[i], die = mix(T.viruses - 0.1, T.killed + 0.1, 0.8 * (1 - Math.hypot(x, y * 0.63) / 13) * 0.5 + e * 0.6), k = t < die ? 1 : Math.max(0, 1 + 0.7 * Math.sin(Math.min(1, (t - die) * 6) * Math.PI) - (t - die) * 6); put(swarm, i, x + 0.25 * Math.sin(t * 1.3 + i), y + 0.25 * Math.cos(t * 1.1 + i * 2), z, (0.17 + e * 0.06) * k * viral * (i === 0 ? 0 : 1), i + t * 0.5, i * 2 + t * 0.4, 0); }
      last.position.set(0.15 * Math.sin(t), 0.15 * Math.cos(t * 1.2), 8); last.rotation.set(t * 0.4, t * 0.6, 0); last.scale.setScalar(0.26 * viral);
    },
  };
};

/** Inside the water main: cement-lined iron, with a little chlorine riding along. */
export const main = (): Station => {
  const group = new THREE.Group(), r = rng(17), R = 1, len = 80, prof: THREE.Vector2[] = []; group.position.set(S.main, -3, -3);
  for (let i = 0; i <= 800; i++) { const x = (i / 800) * len, j = Math.abs(((x / 3.4) % 1) - 0.5) * 3.4; prof.push(new THREE.Vector2(R + (j < 0.05 ? 0.06 : 0) + 0.006 * Math.sin(x * 22), x)); }
  const lin = M.concrete().clone(); lin.side = THREE.BackSide; lin.roughness = 0.4; lin.clearcoat = 0.6; lin.color.set('#7f969c'); const tube = new THREE.LatheGeometry(prof, 96), uv = tube.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 28);
  const pipe = new THREE.Mesh(tube.rotateZ(-Math.PI / 2), lin); pipe.receiveShadow = true; group.add(pipe);
  const NM = 330, mol = hocl(NM), q = Array.from({length: NM}, () => [r(), r(), r(), r()]); group.add(mol.g);
  const NB = 1100, bub = copies(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshPhysicalMaterial({color: '#d9f3ff', roughness: 0.02, transparent: true, opacity: 0.55, envMapIntensity: 2}), NB, false), bq = Array.from({length: NB}, () => [r(), r(), r()]); group.add(bub);
  return {
    group, from: T.killed + 0.3, to: T.giant + 0.1,
    update: (t) => {
      const s = (t - T.stays) * 3.2;
      for (let i = 0; i < NM; i++) { const [a, c, d, e] = q[i], an = a * TAU + 0.15 * Math.sin(t + i), k = Math.sqrt(c) * 0.8, x = (((d * len + s * (0.9 + 0.25 * (1 - c))) % len) + len) % len; mol.put(i, x, Math.sin(an) * k, Math.cos(an) * k, 0.045 + e * 0.02, t * 1.3 + i, t + i * 2); }
      for (let i = 0; i < NB; i++) { const [a, c, d] = bq[i], an = a * TAU, k = 0.3 + c * 0.66, x = (((d * len + s * 1.35) % len) + len) % len; put(bub, i, x, Math.sin(an) * k, Math.cos(an) * k, 0.005 + c * d * 0.013); }
    },
  };
};
