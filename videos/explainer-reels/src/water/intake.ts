import * as THREE from 'three';
import {Pool} from '../engine/fluid';
import {bake, Build, copies, lump, put, route, soft, sweep, circle, type V3} from '../engine/kit';
import {clamp, dot, fbm, M, mix, n3, rimmed, rng, smooth, TAU} from '../engine/surfaces';
import {go} from '../timing';
import {S, T, type Station} from './times';

export const bed = (x: number, z: number) => Math.min(0.5, -5.1 + fbm((x + 40) / 60, (z + 20) / 60, 12, 4) * 1.3 - (x > 0 ? Math.min(x, 3) * 0.1 : 0) + Math.max(0, -z - 9.5) * 1.5);

/** Rod-shaped bacterium with surface hairs and spinning tails. One unit long. */
export const germ = (color = '#5f8f3a', rim = '#b6ff7a') => {
  const g = new THREE.Group(), body = new THREE.CapsuleGeometry(0.3, 0.75, 24, 48), p = body.attributes.position, v = new THREE.Vector3(), n = body.attributes.normal;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = (n3(v.x * 9, v.y * 9, v.z * 9) - 0.5) * 0.05 + (n3(v.x * 24, v.y * 24, v.z * 24) - 0.5) * 0.018; p.setXYZ(i, v.x + n.getX(i) * k, v.y + n.getY(i) * k, v.z + n.getZ(i) * k); }
  body.computeVertexNormals();
  const skin = rimmed({color, roughness: 0.38, clearcoat: 0.7, clearcoatRoughness: 0.25}, rim), hairMat = rimmed({color, roughness: 0.5}, rim);
  const mesh = new THREE.Mesh(body, skin); mesh.castShadow = true; g.add(mesh);
  const hairs = copies(new THREE.ConeGeometry(0.009, 0.2, 5).translate(0, 0.1, 0), hairMat, 190, false), r = rng(5), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4();
  for (let i = 0; i < 190; i++) {
    const a = r() * TAU, y = (r() - 0.5) * 1.3, cap = Math.max(0, Math.abs(y) - 0.375), rad = Math.sqrt(Math.max(0.002, 0.09 - cap * cap)), dir = v.set(Math.cos(a) * rad, Math.sign(y) * cap, Math.sin(a) * rad).clone().normalize();
    m.compose(new THREE.Vector3(Math.cos(a) * rad * 0.97, y, Math.sin(a) * rad * 0.97), q.setFromUnitVectors(up, dir), new THREE.Vector3(1, 0.5 + r(), 1)); hairs.setMatrixAt(i, m);
  }
  g.add(hairs);
  const tails = [0, 1, 2].map((k) => {
    const path = Array.from({length: 70}, (_, i) => { const u = i / 69, a = u * 15 + k * 2; return new THREE.Vector3(Math.cos(a) * 0.09 * Math.min(1, u * 5), -0.62 - u * 1.25, Math.sin(a) * 0.09 * Math.min(1, u * 5)); });
    const h = new THREE.Mesh(sweep(path, circle(0.016, 8), 0), hairMat), o = new THREE.Group(); o.add(h); o.rotation.z = (k - 1) * 0.28; g.add(o); return h;
  });
  return {g, skin, hairMat, swim: (t: number, i = 0) => { tails.forEach((h, k) => (h.rotation.y = t * 22 + k + i)); g.children[0].rotation.y = -t * 2; }};
};

const leafGeo = (seed: number) => {
  const r = rng(seed), nx = 14, g = new THREE.PlaneGeometry(1, 1, nx, 8), p = g.attributes.position, w = 0.32 + r() * 0.16, col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + 0.5, s = p.getY(i) * 2, edge = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.75)), 0.9) * w * (1 + 0.1 * Math.abs(Math.sin(u * 34))), y = s * edge;
    p.setXYZ(i, u - 0.5, y, 0.16 * Math.sin(u * 3) + Math.abs(s) * 0.1 - 0.05 + 0.02 * Math.sin(u * 40 + Math.abs(s) * 5));
    const vein = Math.abs(s) < 0.13 || Math.abs(((u * 7 + Math.abs(s) * 1.2) % 1) - 0.5) < 0.07 ? 0.65 : 1; col.push(vein, vein, vein);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  return g;
};

const fish = (seed: number) => {
  const g = new THREE.SphereGeometry(1, 40, 24), p = g.attributes.position, col: number[] = [], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const u = (v.x + 1) / 2, h = 0.23 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 0.9) + 0.03;
    const len = Math.hypot(v.y, v.z) || 1; p.setXYZ(i, v.x, (v.y / len) * h * Math.min(1, len * 4), (v.z / len) * h * 0.5 * Math.min(1, len * 4));
    const back = smooth(-0.3, 0.7, v.y / len), sc = 0.85 + 0.3 * Math.abs(Math.sin(v.x * 45) * Math.sin(v.y * 30)); col.push(mix(0.3, 0.05, back) * sc, mix(0.28, 0.065, back) * sc, mix(0.2, 0.035, back) * sc);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const fin = new THREE.BufferGeometry().setFromPoints([[0.9, 0.04, 0], [1.4, 0.32, 0], [1.28, 0, 0], [0.9, 0.04, 0], [1.28, 0, 0], [0.9, -0.04, 0], [0.9, -0.04, 0], [1.28, 0, 0], [1.4, -0.32, 0], [-0.15, 0.28, 0], [0.4, 0.24, 0], [0.32, 0.46, 0], [0.1, -0.26, 0], [0.4, -0.2, 0], [0.38, -0.38, 0]].map((q) => new THREE.Vector3(...(q as V3)))); fin.computeVertexNormals();
  const grp = new THREE.Group(), a = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.45, metalness: 0.1, clearcoat: 0.25})), b = new THREE.Mesh(fin, new THREE.MeshPhysicalMaterial({color: '#4b4a30', side: THREE.DoubleSide, roughness: 0.5}));
  a.castShadow = true; grp.add(a, b); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 12), new THREE.MeshPhysicalMaterial({color: '#050505', roughness: 0.1})); for (const s of [-1, 1]) { const e = eye.clone(); e.position.set(-0.74, 0.05, s * 0.095); grp.add(e); }
  const rest = [g, fin].map((q) => (q.attributes.position.array as Float32Array).slice());
  return {grp, bend: (t: number) => [g, fin].forEach((q, k) => { const arr = q.attributes.position, o = rest[k]; for (let i = 0; i < arr.count; i++) { const x = o[i * 3]; arr.setZ(i, o[i * 3 + 2] + 0.11 * Math.pow((x + 1) / 2, 2) * Math.sin(x * 2.6 - t * 9 + seed)); } arr.needsUpdate = true; })};
};

export const river = (): Station => {
  const group = new THREE.Group(), r = rng(21), st = M.steel(), gal = M.galv(), con = M.concrete();
  const pool = new Pool(21, 13, -0.5, -5.6, 0.16, '#2b6a5e', '#6d5330', '#1d2f2a'); pool.group.position.x = -17; group.add(pool.group);

  // Riverbed: rippled sand, stones of every size, weed that bends with the current
  const bg = new THREE.PlaneGeometry(22, 16, 200, 140).rotateX(-Math.PI / 2).translate(-7, 0, -8), bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) bp.setY(i, bed(bp.getX(i), bp.getZ(i)));
  bg.computeVertexNormals(); const uv = bg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, bp.getX(i) / 4, bp.getZ(i) / 4);
  const bm = new THREE.Mesh(bg, M.sandbed()); bm.receiveShadow = true; group.add(bm);
  const shades = ['#8b8478', '#6f6a62', '#a0937c', '#5c6260', '#947a5f', '#b3aa9a'].map((c) => new THREE.Color(c));
  for (let k = 0; k < 5; k++) {
    const m = copies(lump(k + 1, 7, 0.4), M.stone(), 230);
    for (let i = 0; i < 230; i++) { const x = -17.5 + r() * 20, z = -r() * r() * 11 - 0.15, s = 0.05 + Math.pow(r(), 5) * 0.55 + r() * 0.07; put(m, i, x, bed(x, z) + s * 0.25, z - s * 0.5, s, r() * 6, r() * 6, r() * 6); m.setColorAt(i, shades[Math.floor(r() * 6)]); }
    group.add(m);
  }
  const blade = new THREE.PlaneGeometry(0.09, 1, 2, 12).translate(0, 0.5, 0), weedMat = new THREE.MeshPhysicalMaterial({color: '#4a6b2c', roughness: 0.55, side: THREE.DoubleSide}), clock = {value: 0};
  { const p = blade.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * Math.pow(1 - p.getY(i), 0.6) + (1 - Math.abs(p.getX(i)) * 22) * 0); blade.computeVertexNormals(); }
  weedMat.onBeforeCompile = (s) => { s.uniforms.ck = clock; s.vertexShader = 'uniform float ck;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3;float hh=position.y;transformed.x+=hh*hh*(.35+.16*sin(ck*1.7-hh*2.5+ph));transformed.z+=hh*hh*.14*sin(ck*1.3-hh*2.+ph*2.);'); };
  const weeds = copies(blade, weedMat, 520);
  for (let i = 0; i < 520; i++) { const c = Math.floor(i / 26), q = rng(c + 90), cx = -16 + q() * 14, cz = -1 - q() * 8, x = cx + (r() - 0.5) * 0.9, z = cz + (r() - 0.5) * 0.9; put(weeds, i, x, bed(x, z) - 0.03, z, [1, 0.7 + r() * 1.5, 1], 0, (r() - 0.5) * 1.2, 0); weeds.setColorAt(i, new THREE.Color().setHSL(0.22 + r() * 0.07, 0.5, 0.3 + r() * 0.25)); }
  group.add(weeds);
  const school = Array.from({length: 5}, (_, i) => { const q = fish(i * 2.1); q.grp.scale.setScalar(0.34 + 0.07 * (i % 3)); group.add(q.grp); return q; });

  // Concrete headwall with the intake opening
  const b = new Build(3);
  b.box(con, 1.3, 2.3, 13, [3.65, -0.25, -6.5]).box(con, 1.3, 1.3, 13, [3.65, -5.5, -6.5]).box(con, 1.3, 4.2, 1.1, [3.65, -3, -0.55]).box(con, 1.3, 4.2, 4, [3.65, -3, -11]);
  b.box(con, 7, 0.5, 13, [7.6, -0.05, -6.5]).box(con, 7, 0.9, 13, [7.6, -5.7, -6.5]).box(con, 7, 6, 0.6, [7.6, -3, -9.4]);
  // Bar screen: flat steel bars in a bolted frame, leaning back so the rake can climb it
  const tilt = -0.13, y0 = -4.85, y1 = -1.35, zA = -1.1, zB = -9, sx = (y: number) => 2.62 + (y - y0) * Math.tan(-tilt) * 1;
  for (let i = 0; i < 37; i++) b.box(st, 0.22, 4.4, 0.055, [sx(-2.9), -2.9, zA - 0.1 - i * 0.214], [0, 0, tilt], 0.01);
  for (const y of [-4.6, -3.3, -2]) b.cyl(st, 0.045, 7.9, [sx(y) + 0.13, y, -5.05], 'z', 14);
  for (const z of [zA, zB]) { b.box(gal, 0.4, 6, 0.16, [sx(-2.1), -2.1, z], [0, 0, tilt]); for (let i = 0; i < 9; i++) b.bolt(st, 0.045, [sx(-4.6 + i * 0.6) - 0.2, -4.6 + i * 0.6, z], 'x', -1); }
  // Deck, drive and handrails
  b.box(gal, 2.6, 0.14, 12.6, [4.3, 0.97, -6.4]); for (let i = 0; i < 60; i++) b.box(gal, 2.5, 0.05, 0.03, [4.3, 1.06, -0.4 - i * 0.205], [0, 0, 0], 0.005);
  b.rail(M.yellow(), [5.5, 1.05, -0.2], [5.5, 1.05, -12.4]).rail(M.yellow(), [3.2, 1.05, -10], [3.2, 1.05, -12.4]);
  for (const z of [zA, zB]) { b.box(gal, 0.18, 2.2, 0.22, [3.35, 2, z]).box(gal, 0.5, 0.06, 0.5, [3.35, 1.1, z]); for (const q of [-0.17, 0.17]) for (const w of [-0.17, 0.17]) b.bolt(st, 0.03, [3.35 + q, 1.13, z + w]); }
  b.cyl(st, 0.09, 8.6, [3.35, 2.95, -5.05], 'z', 24).box(M.blue(), 0.7, 0.6, 0.55, [3.45, 2.95, -9.7]).cyl(M.blue(), 0.26, 0.9, [3.45, 2.95, -10.4], 'z', 32); for (let i = 0; i < 16; i++) b.box(M.blue(), 0.62, 0.03, 0.75, [3.45, 2.95, -10.4], [0, 0, (i / 16) * Math.PI], 0.005);
  for (const z of [zA + 0.18, zB - 0.18]) { b.ring(st, 0.12, 0.3, 0.07, [3.35, 2.95, z], 'z'); for (let i = 0; i < 16; i++) b.box(st, 0.07, 0.08, 0.05, [3.35 + Math.cos((i / 16) * TAU) * 0.32, 2.95 + Math.sin((i / 16) * TAU) * 0.32, z], [0, 0, (i / 16) * TAU], 0.01); }
  group.add(b.done());

  // Rake: a toothed beam hauled up the bars by two chains
  const rake = new Build(2); rake.box(st, 0.16, 0.22, 7.8, [0, 0, -5.05]); for (let i = 0; i < 36; i++) rake.box(st, 0.34, 0.05, 0.07, [0.14, 0.06, zA - 0.207 - i * 0.214], [0, 0, 0.15], 0.01); for (const z of [zA - 0.15, zB + 0.15]) rake.cyl(M.rubber(), 0.12, 0.1, [0, 0, z], 'z', 24);
  const rakeG = rake.done(); group.add(rakeG);
  const link = new THREE.TorusGeometry(0.055, 0.016, 8, 16).scale(1, 1.5, 1), chains = copies(link, st, 140); group.add(chains);
  const rakeY = (t: number) => mix(-4.75, 1.2, ((t - 10.2) / 5.6 + 8) % 1);

  // Leaves and twigs: drag toward the screen, hit it, get pinned flat by the flow
  const L = 46, W = 30, N = L + W, p0 = new Float32Array(N * 3), q = rng(33), size = Array.from({length: N}, (_, i) => (i < L ? 0.2 + q() * 0.2 : 0.35 + q() * 0.5));
  for (let i = 0; i < N; i++) { p0[i * 3] = -16 + q() * 18; p0[i * 3 + 1] = -1 - q() * 3.6; p0[i * 3 + 2] = p0[i * 3] < -4 ? -4 - q() * 4.6 : -1.4 - q() * 7.2; } // late arrivals stay behind the camera's path
  const drift = bake(1.4, 14.2, p0, (p, v, t, dt) => {
    const pull = mix(0.9, 2.7, smooth(T.first - 0.3, T.pulls, t));
    for (let i = 0; i < N; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], wall = sx(y) - 0.16 - (i % 5) * 0.025, near = wall - x < 0.03;
      const ux = near ? 0 : pull * (0.8 + 0.4 * n3(x * 0.6 - t, y, z)), uy = (n3(x * 0.5 - t * 0.8, y * 0.7 + 9, z * 0.7) - 0.5) * 1.3 - 0.04, uz = (n3(x * 0.5 - t * 0.8, y * 0.7, z * 0.7 + 31) - 0.5) * 1.1, k = near ? 14 : 4;
      v[i * 3] += (ux - v[i * 3]) * k * dt; v[i * 3 + 1] += ((near ? 0 : uy) - v[i * 3 + 1]) * k * dt; v[i * 3 + 2] += ((near ? 0 : uz) - v[i * 3 + 2]) * k * dt;
      for (let j = i + 1; j < N; j++) { const dx = p[j * 3] - x, dy = p[j * 3 + 1] - y, dz = p[j * 3 + 2] - z, d2 = dx * dx + dy * dy + dz * dz, R = (size[i] + size[j]) * 0.3; if (d2 < R * R && d2 > 1e-6) { const d = Math.sqrt(d2), f = ((R - d) / d) * 12 * dt; v[i * 3 + 1] -= dy * f; v[i * 3 + 2] -= dz * f; v[j * 3 + 1] += dy * f; v[j * 3 + 2] += dz * f; } }
      for (let c = 0; c < 3; c++) p[i * 3 + c] += v[i * 3 + c] * dt;
      if (p[i * 3] > wall) { p[i * 3] = wall; v[i * 3] *= -0.12; }
      p[i * 3 + 1] = clamp(p[i * 3 + 1], -4.7, -0.65); p[i * 3 + 2] = clamp(p[i * 3 + 2], -8.8, -1.3);
    }
  }, 2);
  const leafMat = new THREE.MeshPhysicalMaterial({vertexColors: true, roughness: 0.5, side: THREE.DoubleSide, clearcoat: 0.25}), leaves = [1, 2].map((s) => copies(leafGeo(s), leafMat, L / 2)), fall = ['#b5651d', '#8a5a24', '#c98a2b', '#7a7a2d', '#9b3d1c', '#5f6b25'].map((c) => new THREE.Color(c));
  leaves.forEach((m) => { for (let i = 0; i < L / 2; i++) m.setColorAt(i, fall[Math.floor(q() * 6)]); group.add(m); });
  const tb = new Build(1); { const pts = route([[-0.5, 0, 0], [-0.1, 0.06, 0.03], [0.5, -0.02, 0]], 0.15, 0.1); tb.add(M.wood(), sweep(pts, circle(0.035, 10))); tb.cyl(M.wood(), 0.02, 0.3, [0.12, 0.14, 0.04], 'y', 8, 0.008).cyl(M.wood(), 0.015, 0.22, [-0.25, -0.06, -0.05], 'z', 8, 0.007); }
  const twigMesh = tb.done().children[0] as THREE.Mesh, twigMat = M.wood().clone(); twigMat.color.set('#7d5f42'); const twigs = copies(twigMesh.geometry, twigMat, W); group.add(twigs);

  // Silt: fine enough to ride straight through the bars
  const SN = 5200, silt = new THREE.BufferGeometry(), sp = new Float32Array(SN * 3), s0 = Float32Array.from({length: SN * 3}, () => r()); silt.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const siltMat = new THREE.PointsMaterial({color: '#c9a873', map: dot(), size: 0.045, transparent: true, opacity: 0.8, depthWrite: false}), siltP = new THREE.Points(silt, siltMat); siltP.frustumCulled = false; siltP.renderOrder = 6; group.add(siltP);

  // Germs live in here too: shown when the camera gets close enough
  const germs = Array.from({length: 7}, (_, i) => { const g = germ(i % 3 === 1 ? '#8a6a3a' : '#5f8f3a', i % 3 === 1 ? '#ffd08a' : '#b6ff7a'); group.add(g.g); return g; });
  return {
    group, from: T.river - 0.1, to: T.adds + 0.2,
    update: (t) => {
      clock.value = t; pool.turb.value = 0.38; pool.update(t);
      school.forEach((s, i) => { const x = (t * (0.5 + i * 0.05) + i * 1.5) % 9; s.grp.position.set(-2.6 - x, -3.2 + 0.35 * Math.sin(t * 0.7 + i) + i * 0.22, -3.2 - i * 0.75); s.grp.rotation.set(0, 0.12 * Math.sin(t + i), 0.06 * Math.sin(t * 0.8 + i)); s.bend(t); });
      const ry = rakeY(t); rakeG.position.set(sx(ry) - 0.3, ry, 0);
      for (let i = 0; i < 140; i++) { const side = i % 2, k = ((Math.floor(i / 2) * 0.113 + (t * 5.95) / 5.6) % 7.9 + 7.9) % 7.9, y = -4.9 + k; put(chains, i, sx(Math.min(y, 0.5)) - 0.22, y, side ? zA + 0.18 : zB - 0.18, 1, 0, Math.floor(i / 2) % 2 ? Math.PI / 2 : 0, 0); }
      const p = drift(t);
      for (let i = 0; i < N; i++) {
        let [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]]; const stuck = smooth(0.7, 0.02, sx(y) - 0.16 - (i % 5) * 0.025 - x), tum = t * (0.7 + (i % 7) * 0.22) + i;
        if (stuck > 0.9 && t > T.here - 1 && ry > y && ry - y < 0.0) y = ry;
        if (i < L) put(leaves[i % 2], i >> 1, x, y, z, size[i] * 1.5, mix(tum, 0, stuck), mix(tum * 0.7, Math.PI / 2 + 0.25 * Math.sin(t * 9 + i) * 0.5, stuck), i);
        else put(twigs, i - L, x, y, z, size[i] * 1.5, mix(tum * 0.4, (i * 1.3) % 1.2, stuck), mix(tum * 0.5, Math.PI / 2, stuck), (i * 0.7) % 1.5);
      }
      const pull = t < T.first ? t * 0.9 : T.first * 0.9 + (t - T.first) * 2.4;
      for (let i = 0; i < SN; i++) { const x = ((s0[i * 3] * 25 + pull * (0.8 + 0.4 * s0[i * 3 + 1])) % 25) - 16.5, a = i * 1.7, hy = x > 2 ? clamp((x - 2) / 2) : 0, y = mix(-0.7 - s0[i * 3 + 1] * 4.2, -4.7 + s0[i * 3 + 1] * 3.2, hy), z = mix(-s0[i * 3 + 2] * 10, -1.2 - s0[i * 3 + 2] * 7.6, hy); sp[i * 3] = x; sp[i * 3 + 1] = y + 0.12 * Math.sin(t * 1.3 + a); sp[i * 3 + 2] = z + 0.12 * Math.cos(t * 1.1 + a); }
      silt.attributes.position.needsUpdate = true;
      const near = smooth(T.mud + 0.15, T.germs - 0.15, t) * smooth(T.so + 0.7, T.so + 0.1, t);
      germs.forEach((g, i) => { g.g.visible = near > 0.01; const a = i * 2.4; g.g.position.set(-4 + Math.cos(a) * 0.075 * (i ? 1 : 0.2) + 0.012 * Math.sin(t * 1.7 + a), -2.7 + Math.sin(a * 1.3) * 0.1 * (i ? 1 : 0) + 0.012 * Math.cos(t * 1.4 + a), -2 - (i ? 0.03 + i * 0.022 : 0)); g.g.rotation.set(a + t * 0.35, t * 0.3 + a, 1 + a * 0.6 + 0.2 * Math.sin(t * 2 + i)); g.g.scale.setScalar(0.058 * near); g.swim(t, i); });
    },
  };
};

/** Clay is stacks of thin six-sided plates. They drift and repel each other until the coagulant lets them stick. */
export const specks = (): Station => {
  const group = new THREE.Group(), r = rng(8), N = 210, BOX = 5;
  const plateB = new Build(1), clay = rimmed({color: '#8f6238', roughness: 0.75}, '#6b4418', 2.6); [0, 1, 2, 3, 4].forEach((i) => plateB.add(clay, soft(new THREE.CylinderGeometry(0.5 - i * 0.025, 0.52 - i * 0.02, 0.05, 6)), [0.03 * Math.sin(i * 2), i * 0.058 - 0.1, 0.03 * Math.cos(i * 3)], [0, i * 0.09, 0]));
  const plates = copies((plateB.done().children[0] as THREE.Mesh).geometry, clay, N), gold = rimmed({color: '#e8c46a', roughness: 0.3, clearcoat: 0.6}, '#ffe9a8'), beads = copies(new THREE.IcosahedronGeometry(1, 3), gold, N * 4); group.add(plates, beads);
  const p0 = new Float32Array(N * 3), s = Array.from({length: N}, () => 0.45 + r() * 0.65);
  for (let i = 0; i < N * 3; i++) p0[i] = (r() - 0.5) * BOX * 2 * (i % 3 === 1 ? 1.5 : 1);
  const move = bake(13.3, 21, p0, (p, v, t, dt) => {
    const stick = smooth(T.sticky - 0.75, T.sticky + 0.1, t);
    for (let i = 0; i < N; i++) {
      for (let c = 0; c < 3; c++) v[i * 3 + c] += (-p[i * 3 + c] * 0.32 * stick + (n3(p[i * 3] * 0.5 + t * 0.7, p[i * 3 + 1] * 0.5 + c * 17, p[i * 3 + 2] * 0.5 + i * 0.2) - 0.5) * 5 - v[i * 3 + c] * 2.6) * dt;
      for (let j = i + 1; j < N; j++) {
        const dx = p[j * 3] - p[i * 3], dy = p[j * 3 + 1] - p[i * 3 + 1], dz = p[j * 3 + 2] - p[i * 3 + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-5, R = (s[i] + s[j]) * 0.42;
        if (d > R * 3.6) continue;
        const f = ((d < R ? -(R - d) * 60 : d < R * 1.6 ? -(R * 1.6 - d) * 5 * (1 - stick) : 0) + (d > R ? stick * 7 * Math.exp(-(d - R) / R) : 0)) * dt / d;
        v[i * 3] += dx * f; v[i * 3 + 1] += dy * f; v[i * 3 + 2] += dz * f; v[j * 3] -= dx * f; v[j * 3 + 1] -= dy * f; v[j * 3 + 2] -= dz * f;
      }
      for (let c = 0; c < 3; c++) p[i * 3 + c] += v[i * 3 + c] * dt;
    }
  }, 2);
  const dir = Array.from({length: N * 4}, () => [r() * TAU, (r() - 0.5) * 2.4, r()]);
  return {
    group, from: T.through + 0.1, to: T.slow + 0.5,
    update: (t) => {
      const inTank = t > T.adds - 0.25; group.position.set(...((inTank ? [S.mix + 2.5, -2.7, -1.6] : [6.2, -3, -3]) as V3)); group.scale.setScalar(0.03);
      const p = move(t), slow = 1 - 0.75 * smooth(T.sticky - 0.5, T.sticky + 0.4, t), spin = t * 0.5 * slow;
      for (let i = 0; i < N; i++) {
        const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], a = i * 1.9 + spin * (1 + (i % 4) * 0.3), b = i * 0.7 + spin; put(plates, i, x, y, z, s[i], a, b, 0);
        for (let k = 0; k < 4; k++) { const [u, h, d] = dir[i * 4 + k], q = go(t, T.chemical - 0.1 + d * 0.75, 0.6), far = (1 - q) * (3 + d * 4); put(beads, i * 4 + k, x + Math.cos(u + spin) * (s[i] * 0.45 + far), y + h * 0.1 * s[i] + far * 1.2, z + Math.sin(u + spin) * (s[i] * 0.45 + far), (0.075 + d * 0.06) * smooth(0, 0.1, q + (t > T.chemical - 0.2 ? 0.06 : 0))); }
      }
    },
  };
};

/** Rapid mixer: the coagulant goes in here. */
export const mixer = (): Station => {
  const group = new THREE.Group(), con = M.concrete(), st = M.steel(), b = new Build(3), r = rng(4);
  group.position.x = S.mix;
  b.box(con, 0.5, 5.9, 5.4, [-0.25, -2.6, -2.7]).box(con, 0.5, 5.9, 5.4, [5.25, -2.6, -2.7]).box(con, 6, 5.9, 0.4, [2.5, -2.6, -5.2]).box(con, 6, 0.6, 5.4, [2.5, -5.6, -2.7]);
  b.box(M.galv(), 6, 0.2, 1.1, [2.5, 0.5, -2.2]); for (let i = 0; i < 28; i++) b.box(M.galv(), 0.03, 0.05, 1.1, [-0.3 + i * 0.21, 0.63, -2.2], [0, 0, 0], 0.005);
  b.rail(M.yellow(), [-0.4, 0.6, -2.75], [5.4, 0.6, -2.75]);
  b.box(M.blue(), 0.8, 0.5, 0.7, [2.5, 0.9, -2.2]).cyl(M.blue(), 0.33, 0.95, [2.5, 1.6, -2.2]).cyl(M.dark(), 0.35, 0.12, [2.5, 2.12, -2.2]).box(M.dark(), 0.28, 0.26, 0.22, [2.92, 1.55, -2.2]); for (let i = 0; i < 18; i++) b.box(M.blue(), 0.78, 0.75, 0.025, [2.5, 1.58, -2.2], [0, (i / 18) * Math.PI, 0], 0.005); for (const x of [-0.3, 0.3]) for (const z of [-0.25, 0.25]) b.bolt(st, 0.04, [2.5 + x, 1.15, -2.2 + z]);
  // Chemical feed: tote, pump line, valve, nozzle over the water
  b.cyl(M.white(), 0.7, 1.7, [0.4, 1.4, -4.4]).cyl(M.dark(), 0.3, 0.12, [0.4, 2.3, -4.4]); for (const y of [0.8, 1.4, 2]) b.ring(M.galv(), 0.7, 0.74, 0.08, [0.4, y, -4.4]);
  const feed = route([[0.95, 0.85, -4.4], [1.4, 0.85, -4.4], [1.4, 0.85, -1.4], [1.4, -0.1, -1.4]], 0.18, 0.2); b.add(M.copper(), sweep(feed, circle(0.06, 16))); b.cyl(M.brass(), 0.11, 0.22, [1.4, 0.85, -3], 'z', 24).wheel(M.red(), 0.13, [1.4, 1.1, -3]).cyl(st, 0.025, 0.2, [1.4, 1, -3]).cyl(st, 0.09, 0.12, [1.4, -0.1, -1.4], 'y', 24, 0.05);
  group.add(b.done());
  const imp = new Build(2); imp.cyl(st, 0.08, 4.6, [0, -1.5, 0], 'y', 24); for (const y of [-2.2, -3.6]) { imp.cyl(st, 0.2, 0.34, [0, y, 0], 'y', 32); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; imp.box(st, 1.15, 0.05, 0.42, [Math.cos(a) * 0.72, y, -Math.sin(a) * 0.72], [0.7, a, 0], 0.02); imp.bolt(st, 0.035, [Math.cos(a) * 0.21, y, -Math.sin(a) * 0.21], 'y'); } } const impG = imp.done(); impG.position.set(2.5, 0, -2.2); group.add(impG);
  const pool = new Pool(5, 5, -0.6, -5.3, 0.1, '#3f7f79', '#7a5a33', '#2a352c'); group.add(pool.group);
  // Dosed liquid: falls as drops, then winds down the vortex
  const ND = 1500, dots = copies(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshPhysicalMaterial({color: '#f3d58a', roughness: 0.25, emissive: '#6b4a12', emissiveIntensity: 0.5}), ND, false), q = Array.from({length: ND}, () => [r(), r(), r(), r()]); group.add(dots);
  return {
    group, from: T.through - 0.2, to: T.slow + 2.2,
    update: (t) => {
      impG.rotation.y = -t * 7; pool.update(t); pool.turb.value = 0.95;
      for (let i = 0; i < ND; i++) {
        const [a, b1, c, d] = q[i], born = T.adds - 0.55 + a * 3.2, age = t - born; if (age < 0) { put(dots, i, 0, -99, 0, 0); continue; }
        const drop = Math.sqrt((2 * 0.45) / 9.8); if (age < drop) { put(dots, i, 1.4 + (b1 - 0.5) * 0.05, -0.17 - 4.9 * age * age, -1.4 + (c - 0.5) * 0.05, 0.03); continue; }
        const k = age - drop, R0 = 1.36, th = Math.atan2(0.8, -1.1) - k * (1.1 + b1 * 0.9) * Math.min(1, k * 2), R = mix(R0, 0.5 + d * 1.7, 1 - Math.exp(-k * 1.2)), y = -0.65 - (1 - Math.exp(-k * 0.9)) * (0.6 + c * 4);
        put(dots, i, 2.5 + Math.cos(th) * R + (b1 - 0.5) * k * 0.15, y, -2.2 + Math.sin(th) * R + (c - 0.5) * k * 0.15, (0.018 + d * 0.016) * Math.exp(-k * 0.18));
      }
    },
  };
};
