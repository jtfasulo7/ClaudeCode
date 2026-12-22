import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries, toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Line2} from 'three/examples/jsm/lines/Line2.js';
import {LineGeometry} from 'three/examples/jsm/lines/LineGeometry.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {clamp, mix, n3, rng, TAU} from './surfaces';

export type V3 = [number, number, number];
export type Axis = 'x' | 'y' | 'z';
const X = new THREE.Object3D();
export const soft = (g: THREE.BufferGeometry, a = 0.6) => toCreasedNormals(g, a);
const turn = (a: Axis): V3 => (a === 'x' ? [0, 0, -Math.PI / 2] : a === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]);

/** Wraps textures at true size on any shape, so bricks, grain and rust keep the same scale everywhere. */
export const boxUV = (g: THREE.BufferGeometry, scale: number) => {
  const p = g.attributes.position, uv = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c);
    const nx = Math.abs(b.x), ny = Math.abs(b.y), nz = Math.abs(b.z), ax = nx > ny && nx > nz ? 0 : ny > nz ? 1 : 2;
    for (let j = i; j < i + 3; j++) {
      const x = p.getX(j), y = p.getY(j), z = p.getZ(j);
      uv[j * 2] = (ax === 0 ? z : x) / scale; uv[j * 2 + 1] = (ax === 1 ? z : y) / scale;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
};

/** Collects hundreds of parts, then merges them into one mesh per material so fine detail stays cheap. */
export class Build {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  constructor(private uv = 3) {}
  add(mat: THREE.Material, geo: THREE.BufferGeometry, [x, y, z]: V3 = [0, 0, 0], [rx, ry, rz]: V3 = [0, 0, 0], s: number | V3 = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    X.position.set(x, y, z); X.rotation.set(rx, ry, rz); typeof s === 'number' ? X.scale.setScalar(s) : X.scale.set(...s); X.updateMatrix();
    g.applyMatrix4(X.matrix); g.clearGroups(); boxUV(g, this.uv);
    const list = this.parts.get(mat); list ? list.push(g) : this.parts.set(mat, [g]);
    return this;
  }
  box(mat: THREE.Material, w: number, h: number, d: number, at: V3, rot: V3 = [0, 0, 0], r = 0.03) {
    return this.add(mat, new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.5, h / 2.5, d / 2.5)), at, rot);
  }
  cyl(mat: THREE.Material, r: number, len: number, at: V3, axis: Axis = 'y', seg = 36, r2 = r) {
    const e = Math.min(0.02, r * 0.15, len * 0.2);
    return this.add(mat, soft(new THREE.LatheGeometry([[0, -len / 2], [r - e, -len / 2], [r, -len / 2 + e], [r2, len / 2 - e], [r2 - e, len / 2], [0, len / 2]].map(([a, b]) => new THREE.Vector2(a, b)), seg)), at, turn(axis));
  }
  ring(mat: THREE.Material, r0: number, r1: number, len: number, at: V3, axis: Axis = 'y', seg = 48) {
    return this.add(mat, soft(new THREE.LatheGeometry([[r0, -len / 2], [r1, -len / 2], [r1, len / 2], [r0, len / 2], [r0, -len / 2]].map(([a, b]) => new THREE.Vector2(a, b)), seg)), at, turn(axis));
  }
  bolt(mat: THREE.Material, s: number, at: V3, axis: Axis = 'y', dir = 1) {
    const o = (k: number): V3 => [at[0] + (axis === 'x' ? k * dir : 0), at[1] + (axis === 'y' ? k * dir : 0), at[2] + (axis === 'z' ? k * dir : 0)];
    this.cyl(mat, s * 1.5, s * 0.22, o(s * 0.11), axis, 18);
    this.add(mat, soft(new THREE.CylinderGeometry(s, s, s * 0.75, 6)), o(s * 0.6), turn(axis));
    return this.cyl(mat, s * 0.5, s * 0.5, o(s * 1.15), axis, 10);
  }
  flange(mat: THREE.Material, bolt: THREE.Material, r: number, at: V3, axis: Axis, n = 12) {
    const th = r * 0.2, i3 = axis === 'x' ? 0 : axis === 'y' ? 1 : 2, [p, q] = [0, 1, 2].filter((k) => k !== i3);
    for (const d of [-1, 1]) {
      const c = [...at] as V3; c[i3] += d * th * 0.54;
      this.ring(mat, r * 0.98, r * 1.5, th, c, axis);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU, k = [...at] as V3; k[i3] += d * th * 1.05; k[p] += Math.cos(a) * r * 1.27; k[q] += Math.sin(a) * r * 1.27;
        this.bolt(bolt, r * 0.085, k, axis, d);
      }
    }
    return this;
  }
  /** Handrail with posts, two rails, kick plate and bolted base plates. */
  rail(mat: THREE.Material, a: V3, b: V3, h = 1.1) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), n = Math.max(1, Math.round(L / 1.5)), ax: Axis = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]) ? 'x' : 'z', mid = A.clone().lerp(B, 0.5);
    for (let i = 0; i <= n; i++) { const p = A.clone().lerp(B, i / n); this.cyl(mat, 0.035, h, [p.x, p.y + h / 2, p.z], 'y', 12); this.box(mat, 0.16, 0.03, 0.16, [p.x, p.y + 0.015, p.z]); for (const q of [-0.05, 0.05]) this.bolt(mat, 0.015, [p.x + q, p.y + 0.03, p.z + q]); }
    for (const k of [0.55, 1]) this.cyl(mat, 0.035, L + 0.07, [mid.x, mid.y + h * k, mid.z], ax, 12);
    return this.box(mat, ax === 'x' ? L : 0.02, 0.14, ax === 'z' ? L : 0.02, [mid.x, mid.y + 0.1, mid.z]);
  }
  wheel(mat: THREE.Material, r: number, at: V3, axis: Axis = 'y') {
    const rot = turn(axis);
    this.add(mat, new THREE.TorusGeometry(r, r * 0.09, 10, 40).rotateX(Math.PI / 2), at, rot);
    for (let i = 0; i < 5; i++) this.add(mat, new THREE.CylinderGeometry(r * 0.06, r * 0.06, r, 8).rotateZ(Math.PI / 2).translate(r / 2, 0, 0).rotateY((i / 5) * TAU), at, rot);
    return this.cyl(mat, r * 0.2, r * 0.3, at, axis, 16);
  }
  done(shadow = true) {
    const g = new THREE.Group();
    for (const [m, list] of this.parts) { const k = new THREE.Mesh(mergeGeometries(list), m); k.castShadow = shadow; k.receiveShadow = true; g.add(k); }
    return g;
  }
}

// ---------- pipes ----------
/** A run of straight lengths joined by smooth elbows. */
export const route = (pts: V3[], bend = 0.6, step = 0.5) => {
  const p = pts.map((q) => new THREE.Vector3(...q)), out: THREE.Vector3[] = [p[0]];
  const line = (b: THREE.Vector3) => { const a = out[out.length - 1].clone(), n = Math.max(1, Math.ceil(a.distanceTo(b) / step)); for (let i = 1; i <= n; i++) out.push(a.clone().lerp(b, i / n)); };
  for (let i = 1; i < p.length - 1; i++) {
    const a = p[i].clone().add(p[i - 1].clone().sub(p[i]).setLength(bend)), b = p[i].clone().add(p[i + 1].clone().sub(p[i]).setLength(bend));
    line(a);
    for (let k = 1; k <= 14; k++) { const u = k / 14; out.push(a.clone().multiplyScalar((1 - u) ** 2).addScaledVector(p[i], 2 * u * (1 - u)).addScaledVector(b, u * u)); }
  }
  line(p[p.length - 1]);
  return out;
};
export const sweep = (path: THREE.Vector3[], ring: [number, number][], crease = 0.7) => {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], T = new THREE.Vector3(), B = new THREE.Vector3(1, 0, 0), N = new THREE.Vector3(), m = ring.length;
  let L = 0;
  path.forEach((c, i) => {
    T.copy(path[Math.min(i + 1, path.length - 1)]).sub(path[Math.max(i - 1, 0)]).normalize();
    if (i) L += c.distanceTo(path[i - 1]);
    const z = new THREE.Vector3(0, 0, 1).addScaledVector(T, -T.z);
    if (z.lengthSq() > 0.02) B.copy(z).normalize(); else B.addScaledVector(T, -B.dot(T)).normalize();
    N.crossVectors(B, T);
    ring.forEach(([n, b], j) => { pos.push(c.x + N.x * n + B.x * b, c.y + N.y * n + B.y * b, c.z + N.z * n + B.z * b); uv.push(L, j / m); });
    if (i) for (let j = 0; j < m; j++) { const a = (i - 1) * m + j, b = (i - 1) * m + ((j + 1) % m); idx.push(a, b, a + m, b, b + m, a + m); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return crease ? soft(g, crease) : g;
};
export const circle = (r: number, n = 28): [number, number][] => Array.from({length: n}, (_, i) => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r]);
/** A pipe whose front half is cut away, so the water inside shows. */
export const cutPipe = (path: THREE.Vector3[], r: number, wall: THREE.Material, water: THREE.Material, w = r * 0.14) => {
  const n = 24, o: [number, number][] = [], g = new THREE.Group();
  for (let i = 0; i <= n; i++) { const a = Math.PI * (1 + i / n); o.push([Math.cos(a) * (r + w), Math.sin(a) * (r + w)]); }
  for (let i = n; i >= 0; i--) { const a = Math.PI * (1 + i / n); o.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const a = new THREE.Mesh(boxUV(sweep(path, o), 1.5), wall); a.castShadow = a.receiveShadow = true; wall.side = THREE.DoubleSide;
  g.add(a, new THREE.Mesh(sweep(path, circle(r * 0.97), 0), water));
  return g;
};

// ---------- many copies ----------
export const copies = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, shadow = true) => {
  const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = m.receiveShadow = shadow; m.frustumCulled = false;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) m.setMatrixAt(i, zero);
  return m;
};
export const put = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, s: number | V3 = 1, rx = 0, ry = 0, rz = 0) => {
  X.position.set(x, y, z); X.rotation.set(rx, ry, rz); typeof s === 'number' ? X.scale.setScalar(Math.max(s, 1e-6)) : X.scale.set(...s); X.updateMatrix(); m.setMatrixAt(i, X.matrix); m.instanceMatrix.needsUpdate = true;
};
/** An irregular lump: gravel, coal, sand. `sharp` gives broken faces instead of water-worn ones. */
export const lump = (seed: number, detail = 3, rough = 0.35, sharp = false) => {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, r = rng(seed), v = new THREE.Vector3();
  const cuts = Array.from({length: sharp ? 9 : 5}, () => ({n: new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(), d: sharp ? 0.55 + r() * 0.25 : 0.74 + r() * 0.2}));
  const sx = 0.85 + r() * 0.4, sy = 0.65 + r() * 0.35;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    let k = 1 + rough * (n3(v.x * 1.6 + seed, v.y * 1.6 + 7, v.z * 1.6 + 3) - 0.5) + rough * 0.28 * (n3(v.x * 6 + seed, v.y * 6, v.z * 6) - 0.5);
    for (const c of cuts) { const q = v.dot(c.n) * k; if (q > c.d) k *= mix(c.d / q, 1, sharp ? 0 : 0.35); }
    p.setXYZ(i, v.x * k * sx, v.y * k * sy, v.z * k);
  }
  return boxUV(soft(g, sharp ? 0.35 : 1.4), 2);
};

/** Runs a physics step ahead of time, 120 steps a second, and returns the state at any moment. */
export const bake = (t0: number, t1: number, p: Float32Array, step: (p: Float32Array, v: Float32Array, t: number, dt: number) => void, sub = 4) => {
  const v = new Float32Array(p.length), out = [p.slice()], n = Math.ceil((t1 - t0) * 30), r = new Float32Array(p.length);
  for (let i = 0; i < n; i++) { for (let s = 0; s < sub; s++) step(p, v, t0 + (i + s / sub) / 30, 1 / 30 / sub); out.push(p.slice()); }
  return (t: number) => { const x = clamp((t - t0) * 30, 0, n), i = Math.min(n - 1, Math.floor(x)), k = x - i, a = out[i], b = out[i + 1]; for (let j = 0; j < r.length; j++) r[j] = a[j] + (b[j] - a[j]) * k; return r; };
};

// ---------- line art ----------
/** A glowing hairline through `pts`, `width` in pixels, that can be drawn on: `show(opacity, upTo 0-1)`. */
export const glowLine = (pts: THREE.Vector3[] | V3[], color = '#ffc24a', width = 2.4) => {
  const g = new LineGeometry(), flat: number[] = [];
  for (const p of pts) Array.isArray(p) ? flat.push(...p) : flat.push(p.x, p.y, p.z);
  g.setPositions(flat);
  const m = new LineMaterial({color: new THREE.Color(color).getHex(), linewidth: width, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, worldUnits: false});
  const line = new Line2(g, m), n = pts.length - 1; line.frustumCulled = false; line.renderOrder = 9; line.computeLineDistances();
  return {line, m, show(k: number, upTo = 1) { m.opacity = clamp(k); line.visible = k > 0.01 && upTo > 0.001; (g as any).instanceCount = Math.max(1, Math.round(n * clamp(upTo))); }};
};
/** Field-line arcs: `n` half-loops springing up from points on a line from `a` to `b`, heights `h`, the way a field is drawn. */
export const arcs = (a: V3, b: V3, n: number, h: number, up: V3 = [0, 1, 0], seg = 40) => Array.from({length: n}, (_, i) => {
  const c = n === 1 ? 0.5 : i / (n - 1), x0 = mix(a[0], b[0], c), y0 = mix(a[1], b[1], c), z0 = mix(a[2], b[2], c), span = (Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / Math.max(n, 1)) * 0.9, dir = [(b[0] - a[0]), (b[1] - a[1]), (b[2] - a[2])].map((d) => d / Math.max(1e-6, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])));
  return Array.from({length: seg + 1}, (_, j) => { const u = j / seg, s = (u - 0.5) * span, lift = Math.sin(u * Math.PI) * h; return [x0 + dir[0] * s + up[0] * lift, y0 + dir[1] * s + up[1] * lift, z0 + dir[2] * s + up[2] * lift] as V3; });
});

/** Fast cutting: which beat `t` is in, and seconds since that beat began (pass as `Shot.punch`). `times` ascending; before the first, beat 0. */
export const beat = (t: number, times: number[]) => { let i = 0; while (i + 1 < times.length && t >= times[i + 1]) i++; return {i, since: t - times[i]}; };
console.assert(beat(1.5, [0, 1, 2]).i === 1 && Math.abs(beat(1.5, [0, 1, 2]).since - 0.5) < 1e-9 && beat(-1, [0, 1]).i === 0, 'beat');
