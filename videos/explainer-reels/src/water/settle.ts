import * as THREE from 'three';
import {flowing, Pool} from '../engine/fluid';
import {bake, Build, copies, lump, put, type V3} from '../engine/kit';
import {clamp, dot, fbm, M, mix, n3, rimmed, rng, smooth, TAU} from '../engine/surfaces';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {S, T, type Station} from './times';

/** A floc: specks stuck together one at a time at random, which is how real ones get their fluffy shape. */
export const floc = (seed: number, n = 70) => {
  const r = rng(seed), pts = [new THREE.Vector3()], parts: THREE.BufferGeometry[] = [], d = new THREE.Vector3();
  while (pts.length < n) { // land on a random earlier speck, keep only spots with some open water around them
    const p = pts[Math.floor(r() * pts.length)]; d.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); const q = p.clone().addScaledVector(d, 0.17);
    if (pts.every((k) => k.distanceTo(q) > 0.13)) pts.push(q);
  }
  pts.forEach((p, i) => parts.push(lump(i % 4, 1, 0.4).scale(0.12 + r() * 0.09, 0.12 + r() * 0.09, 0.12 + r() * 0.09).translate(p.x, p.y, p.z)));
  const g = mergeGeometries(parts); g.computeBoundingSphere(); const s = 1 / g.boundingSphere!.radius; return g.translate(...(g.boundingSphere!.center.clone().negate().toArray() as V3)).scale(s, s, s);
};
export const flocMat = () => rimmed({color: '#d9c7a2', roughness: 0.8}, '#fff0cf', 2);

/** Slow paddle wheels. Specks meet and grow into flakes. */
export const paddles = (): Station => {
  const group = new THREE.Group(), con = M.concrete(), st = M.steel(), wd = M.wood(), b = new Build(3), xs = [2.8, 7.6, 12.4]; group.position.x = S.floc;
  b.box(con, 0.5, 6, 7.6, [-0.25, -2.65, -3.8]).box(con, 16.2, 6, 0.5, [7.6, -2.65, -7.3]).box(con, 16.2, 0.6, 7.6, [7.6, -5.7, -3.8]);
  for (const x of [5.2, 10]) { b.box(con, 0.22, 2.2, 7, [x, -4.4, -3.6]); for (let i = 0; i < 5; i++) b.box(wd, 0.1, 0.3, 7, [x, -3.1 + i * 0.36, -3.6]); }
  for (const x of xs) { b.box(con, 0.7, 2.5, 0.5, [x, -4.2, -6.7]).box(con, 0.6, 2.3, 0.36, [x, -4.35, -0.25]); for (const z of [-6.35, -0.32]) { b.box(M.blue(), 0.62, 0.34, 0.3, [x, -3, z]).cyl(M.blue(), 0.26, 0.3, [x, -2.95, z], 'z', 32); for (const q of [-0.22, 0.22]) b.bolt(st, 0.035, [x + q, -2.83, z]); } }
  b.box(M.galv(), 15.8, 0.15, 1.1, [7.6, 0.4, -6.6]).rail(M.yellow(), [-0.2, 0.48, -6.05], [15.4, 0.48, -6.05]);
  for (const x of xs) { b.box(M.green(), 0.9, 0.5, 0.6, [x, 0.75, -6.6]).cyl(M.green(), 0.27, 0.8, [x + 0.75, 0.8, -6.6], 'x', 32); for (let i = 0; i < 14; i++) b.box(M.green(), 0.65, 0.62, 0.02, [x + 0.75, 0.8, -6.6], [(i / 14) * Math.PI, 0, 0], 0.004); }
  group.add(b.done());
  const reel = () => { const k = new Build(2); k.cyl(st, 0.11, 6.4, [0, 0, -3.35], 'z', 28); for (const z of [-0.95, -3.3, -5.7]) { k.cyl(st, 0.3, 0.16, [0, 0, z], 'z', 36); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; k.box(st, 1.95, 0.13, 0.07, [Math.cos(a) * 1.02, Math.sin(a) * 1.02, z], [0, 0, a]); k.bolt(st, 0.03, [Math.cos(a) * 0.22, Math.sin(a) * 0.22, z + 0.08], 'z'); } } for (let i = 0; i < 4; i++) for (const R of [0.95, 1.42, 1.88]) { const a = (i / 4) * TAU; k.box(wd, 0.07, 0.26, 5.2, [Math.cos(a) * R, Math.sin(a) * R, -3.3], [0, 0, a], 0.015); for (const z of [-0.95, -3.3, -5.7]) k.bolt(st, 0.028, [Math.cos(a) * (R + 0.04), Math.sin(a) * (R + 0.04), z], Math.abs(Math.cos(a)) > 0.5 ? 'x' : 'y', Math.sign(Math.cos(a) + Math.sin(a))); } return k.done(); };
  const reels = xs.map((x) => { const g = reel(); g.position.set(x, -2.95, 0); group.add(g); return g; });
  const pool = new Pool(15.2, 7.1, -0.55, -5.4, 0.05, '#2f8190', '#73603c', '#22353a'); group.add(pool.group);

  // Each flake follows the swirl of the paddles; half of them merge into a neighbour as they meet
  const N = 520, r = rng(70), p0 = new Float32Array(N * 3), om = 0.95;
  for (let i = 0; i < N; i++) { p0[i * 3] = 0.3 + r() * 14.6; p0[i * 3 + 1] = -0.8 - r() * 4.4; p0[i * 3 + 2] = -0.35 - r() * r() * 6.2; }
  const move = bake(19.4, 25.8, p0, (p, v, t, dt) => {
    for (let i = 0; i < N; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; let ux = 0.1, uy = 0;
      for (const c of xs) { const dx = x - c, dy = y + 2.95, d = Math.hypot(dx, dy), k = om * 0.72 * (d < 2 ? 1 : Math.exp(-(d - 2) * 1.5)); ux += dy * k; uy -= dx * k; }
      ux += (n3(x * 0.8, y * 0.8 + t * 0.5, z) - 0.5) * 1.1; uy += (n3(x * 0.8 + 50, y * 0.8 + t * 0.5, z) - 0.5) * 1.1; const uz = (n3(x * 0.8, y * 0.8 + 50, z + t * 0.4) - 0.5) * 0.7;
      v[i * 3] += (ux - v[i * 3]) * 6 * dt; v[i * 3 + 1] += (uy - v[i * 3 + 1]) * 6 * dt; v[i * 3 + 2] += (uz - v[i * 3 + 2]) * 6 * dt;
      if (i % 2) { const j = i - 1, pull = smooth(T.clump - 0.9 + (i % 9) * 0.1, T.flakes + (i % 9) * 0.05, t) * 16; for (let c = 0; c < 3; c++) v[i * 3 + c] += (p[j * 3 + c] - p[i * 3 + c]) * pull * dt; }
      for (let c = 0; c < 3; c++) p[i * 3 + c] += v[i * 3 + c] * dt;
      p[i * 3] = clamp(p[i * 3], 0.15, 15); p[i * 3 + 1] = clamp(p[i * 3 + 1], -5.25, -0.65); p[i * 3 + 2] = clamp(p[i * 3 + 2], -6.9, -0.12);
    }
  }, 2);
  const mat = flocMat(), flocs = [1, 2, 3, 4].map((s) => { const m = copies(floc(s), mat, N / 4); group.add(m); return m; });
  const fine = new THREE.BufferGeometry(), FN = 4200, f0 = Float32Array.from({length: FN * 3}, () => r()), fp = new Float32Array(FN * 3); fine.setAttribute('position', new THREE.BufferAttribute(fp, 3));
  const fm = new THREE.PointsMaterial({color: '#cfae78', map: dot(), size: 0.045, transparent: true, depthWrite: false}), fpts = new THREE.Points(fine, fm); fpts.frustumCulled = false; fpts.renderOrder = 6; group.add(fpts);
  return {
    group, from: T.sticky, to: T.sink + 0.5,
    update: (t) => {
      reels.forEach((g, i) => (g.rotation.z = -t * om + i * 0.5)); pool.update(t); const grow = smooth(T.slow + 0.7, T.flakes + 0.35, t); pool.turb.value = mix(0.95, 0.42, grow); fm.opacity = 0.8 * (1 - grow * 0.9);
      const p = move(t); for (let i = 0; i < N; i++) { const z = 0.6 + ((i * 7) % 10) * 0.08; put(flocs[i % 4], i >> 2, p[i * 3], p[i * 3 + 1], p[i * 3 + 2], mix(0.02, 0.15, grow) * z * (i % 2 ? 0.8 : 1), t * 0.5 + i, t * 0.35 + i * 2, i); }
      for (let i = 0; i < FN; i++) { const a = f0[i * 3] * TAU - t * om * 0.7, R = 0.2 + f0[i * 3 + 1] * 2.3, c = xs[i % 3]; fp[i * 3] = c + Math.cos(a) * R; fp[i * 3 + 1] = -2.95 + Math.sin(a) * R * 0.95; fp[i * 3 + 2] = -0.15 - f0[i * 3 + 2] * 6; } fine.attributes.position.needsUpdate = true;
    },
  };
};

/** Settling tank: still water, so weight wins. Scrapers clear the floor and clean water leaves over notched weirs. */
export const settling = (): Station => {
  const group = new THREE.Group(), con = M.concrete(), st = M.steel(), b = new Build(3), LEN = 23, TOP = -0.6, FLOOR = -5.4; group.position.x = S.sed;
  b.box(con, 0.5, 6.4, 7.6, [-0.25, -2.8, -3.8]).box(con, 0.5, 6.4, 7.6, [LEN + 0.25, -2.8, -3.8]).box(con, LEN + 1, 6.4, 0.5, [LEN / 2, -2.8, -7.4]).box(con, LEN + 1, 0.6, 7.6, [LEN / 2, FLOOR - 0.3, -3.8]);
  for (let i = 0; i < 9; i++) b.box(M.wood(), 0.1, 0.38, 6.9, [0.7, -1 - i * 0.48, -3.7]);
  b.box(M.galv(), LEN, 0.15, 0.9, [LEN / 2, 0.45, -7.2]).rail(M.yellow(), [0, 0.52, -6.8], [LEN, 0.52, -6.8]);
  // Launders: steel troughs whose edges are a row of V notches
  const x0 = 12.6, x1 = LEN - 0.1, NV = 26, pitch = (x1 - x0) / NV, crest = TOP - 0.02, tr = [[-1.1, -2.3], [-4.1, -5.3]] as const, plate = new THREE.Shape();
  plate.moveTo(0, -0.95); for (let i = 0; i < NV; i++) { const x = i * pitch; plate.lineTo(x, 0.16); plate.lineTo(x + pitch * 0.2, 0.16); plate.lineTo(x + pitch * 0.5, -0.1); plate.lineTo(x + pitch * 0.8, 0.16); } plate.lineTo(x1 - x0, 0.16); plate.lineTo(x1 - x0, -0.95);
  const pg = new THREE.ExtrudeGeometry(plate, {depth: 0.04, bevelEnabled: false}), nappe = flowing('#c4ecfb', 3.4, 2.2, 0.75), sheet: THREE.BufferGeometry[] = [];
  for (const [za, zb] of tr) {
    for (const [z, d] of [[za, -1], [zb, 1]] as const) {
      b.add(st, pg, [x0, crest, z - 0.02]); for (let i = 0; i < NV; i += 2) b.bolt(st, 0.03, [x0 + i * pitch, crest - 0.3, z - d * 0.03], 'z', -d);
      // Water leaving each notch follows a true falling arc
      for (let i = 0; i < NV; i++) { const g = new THREE.PlaneGeometry(1, 1, 6, 14), p = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < p.count; k++) { const u = 0.5 - p.getY(k), s = p.getX(k) * 2, tt = u * 0.36, w = pitch * 0.2 * (1 - 0.45 * u); p.setXYZ(k, x0 + (i + 0.5) * pitch + s * w, crest + 0.02 - 4.9 * tt * tt + (s * s) * 0.08 * (1 - u), z + d * 0.75 * tt); uv.setXY(k, u, 0.5 + s * 0.4); } g.computeVertexNormals(); sheet.push(g); }
    }
    b.box(st, x1 - x0, 0.05, za - zb, [(x0 + x1) / 2, crest - 0.95, (za + zb) / 2]); for (let i = 0; i < 6; i++) b.box(st, 0.06, 0.06, za - zb, [x0 + i * 2, crest + 0.1, (za + zb) / 2]);
  }
  group.add(b.done()); const fall = new THREE.Mesh(mergeGeometries(sheet), nappe); fall.renderOrder = 7; group.add(fall);
  const chan = flowing('#3f9fc4', 1.8, 0.8); for (const [za, zb] of tr) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, za - zb, 60, 8).rotateX(-Math.PI / 2), chan); m.position.set((x0 + x1) / 2, crest - 0.62, (za + zb) / 2); group.add(m); }
  const ND = 700, r = rng(44), drops = copies(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshPhysicalMaterial({color: '#d8f1ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85}), ND, false), dq = Array.from({length: ND}, () => [r(), r(), r(), r()]); group.add(drops);
  // Chain-and-flight scraper
  const flight = new Build(2); flight.box(M.wood(), 0.1, 0.34, 6.6, [0, 0, -3.65]); for (const z of [-0.7, -3.6, -6.5]) flight.box(st, 0.16, 0.1, 0.24, [0, -0.14, z]).bolt(st, 0.03, [0.06, 0.05, z], 'x'); const fls = Array.from({length: 9}, () => { const g = flight.done(); group.add(g); return g; });
  const links = copies(new THREE.TorusGeometry(0.07, 0.02, 8, 14).scale(1.5, 1, 1), st, 560), sp = new Build(2); sp.ring(st, 0.1, 0.36, 0.1, [0, 0, 0], 'z'); for (let i = 0; i < 14; i++) sp.box(st, 0.09, 0.1, 0.08, [Math.cos((i / 14) * TAU) * 0.38, Math.sin((i / 14) * TAU) * 0.38, 0], [0, 0, (i / 14) * TAU], 0.01);
  const sprockets = [[1.7, -4.85], [LEN - 0.9, -4.85]].flatMap(([x, y]) => [-0.45, -6.85].map((z) => { const g = sp.done(); g.position.set(x, y, z); group.add(g); return g; }));
  const run = LEN - 2.6, loop = run * 2 + Math.PI * 0.8, track = (s: number): [number, number, number] => { s = ((s % loop) + loop) % loop; const R = 0.4; if (s < run) return [LEN - 0.9 - s, -4.85 - R, 0]; s -= run; if (s < Math.PI * R) { const a = -Math.PI / 2 - s / R; return [1.7 + Math.cos(a) * R, -4.85 + Math.sin(a) * R, -s / R]; } s -= Math.PI * R; if (s < run) return [1.7 + s, -4.85 + R, Math.PI]; s -= run; const a = Math.PI / 2 - s / R; return [LEN - 0.9 + Math.cos(a) * R, -4.85 + Math.sin(a) * R, Math.PI - s / R]; };
  // Sludge
  const sg = new THREE.PlaneGeometry(LEN, 7, 260, 60).rotateX(-Math.PI / 2).translate(LEN / 2, 0, -3.55), sv = sg.attributes.position, suv = sg.attributes.uv; for (let i = 0; i < suv.count; i++) suv.setXY(i, sv.getX(i) / 3, sv.getZ(i) / 3); const sm = M.soil().clone(); sm.color.set('#b7a68a'); sm.roughness = 0.6; const mud = new THREE.Mesh(sg, sm); mud.receiveShadow = true; group.add(mud);
  const depth = (x: number, z: number, t: number) => FLOOR + 0.06 + (0.12 + 0.34 * smooth(T.sink, T.bottom + 1.2, t)) * (0.45 + fbm(x / 23 + 0.1, z / 23 + 0.5, 22, 4));
  const pool = new Pool(LEN, 7.1, TOP, FLOOR, 0.02, '#2c8fb0', '#7a6642', '#143540'); group.add(pool.group);

  // Falling flakes: each reaches the speed where drag balances weight, so big ones fall faster
  const N = 900, p0 = new Float32Array(N * 3), size = Array.from({length: N}, () => 0.05 + Math.pow(r(), 1.6) * 0.14), rest = new Float32Array(N).fill(-1); for (let i = 0; i < N; i++) { p0[i * 3] = 0.9 + r() * (LEN - 1.2); p0[i * 3 + 1] = -0.8 - r() * 4; p0[i * 3 + 2] = -0.2 - r() * r() * 6.6; }
  const move = bake(23.8, 31, p0, (p, v, t, dt) => {
    const still = smooth(T.now - 0.3, T.sink + 0.1, t);
    for (let i = 0; i < N; i++) {
      const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2], g = depth(x, z, t) + size[i] * 0.45; if (y <= g + 0.002 && rest[i] < 0 && t > T.sink) rest[i] = t;
      if (rest[i] > 0) { p[i * 3 + 1] += (g - y) * Math.min(1, dt * 12); continue; }
      const vt = 0.55 + 13 * size[i] ** 1.0 * 1.15, ux = 0.16 + Math.sin(t * 2.2 + i) * 0.13, uz = Math.cos(t * 1.8 + i * 2) * 0.12, sw = (n3(x * 0.7, y * 0.7 + t * 0.4, z) - 0.5) * 1.2 * (1 - still);
      v[i * 3] += (ux + sw - v[i * 3]) * 4 * dt; v[i * 3 + 1] += (-vt * still + sw - v[i * 3 + 1]) * 3.2 * dt; v[i * 3 + 2] += (uz - v[i * 3 + 2]) * 4 * dt;
      for (let c = 0; c < 3; c++) p[i * 3 + c] += v[i * 3 + c] * dt; p[i * 3 + 1] = Math.min(Math.max(p[i * 3 + 1], g), -0.75); p[i * 3] = clamp(p[i * 3], 0.85, LEN - 0.1); p[i * 3 + 2] = clamp(p[i * 3 + 2], -6.9, -0.1);
    }
  }, 2);
  const mat = flocMat(), flocs = [5, 6, 7].map((s) => { const m = copies(floc(s, 52), mat, N / 3); group.add(m); return m; });
  return {
    group, from: T.snow, to: T.next + 0.9,
    update: (t) => {
      const clear = smooth(T.sink - 0.2, T.bottom + 0.6, t); pool.turb.value = mix(0.55, 0.0, clear); pool.update(t);
      for (let i = 0; i < sv.count; i++) sv.setY(i, depth(sv.getX(i), sv.getZ(i), t)); sv.needsUpdate = true; sg.computeVertexNormals();
      const p = move(t); for (let i = 0; i < N; i++) put(flocs[i % 3], Math.floor(i / 3), p[i * 3], p[i * 3 + 1], p[i * 3 + 2], size[i], i + p[i * 3 + 1] * 0.9, i * 2 + p[i * 3] * 1.4, i);
      const s = t * 0.5; fls.forEach((g, i) => { const [x, y, a] = track(s + (i / 9) * loop); g.position.set(x, y, 0); g.rotation.z = a; }); for (let i = 0; i < 560; i++) { const k = i >> 1, [x, y, a] = track(s + (k / 280) * loop); put(links, i, x, y, i % 2 ? -0.45 : -6.85, 1, k % 2 ? Math.PI / 2 : 0, 0, a); } sprockets.forEach((g) => (g.rotation.z = -s / 0.4));
      for (let i = 0; i < ND; i++) { const [a, c, d, e] = dq[i], [za, zb] = tr[i % 2], side = i % 4 < 2, z = side ? za : zb, dr = side ? -1 : 1, u = (t * (1.4 + e * 0.5) + a) % 1, k = u * 0.46, notch = Math.floor(c * NV); const hit = 0.35; const y = k < hit ? -4.9 * k * k : -0.6 + (1.3 + e) * (k - hit) - 4.9 * (k - hit) ** 2 * 2; put(drops, i, x0 + (notch + 0.5) * pitch + (d - 0.5) * (k < hit ? 0.1 : 0.5 * k), crest + y, z + dr * (0.75 * Math.min(k, hit) + (k > hit ? (e - 0.4) * (k - hit) : 0)), 0.011 + d * 0.013); }
    },
  };
};
