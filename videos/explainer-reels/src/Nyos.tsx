import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {Stage, type Shot, type World} from './engine/Stage';
import {clamp, dot, fbm, mix, rng, smooth, TAU} from './engine/surfaces';
import {Build, copies, put, type V3} from './engine/kit';
import {paint} from './door/cabin';

/** Lake Nyos, 21 August 1986, in the code engine. One unit = 10 m. The lake sits in a crater at C, the valley runs
 * downhill toward +z, the village is at about z 70. The gas is shown faint teal: invisible in life, so the picture lets
 * us watch it. Times are the narration's (public/nyos/words.json). Same shot plan as blender/nyos.py. */
export const NYOS = {end: 80.6, total: 82.0};

const C = {x: 0, z: -160}, YL = 58, LR = 44; // lake centre, water level, radius
const valley = (z: number) => 58 * Math.pow(clamp((100 - z) / 260), 1.1);
const height = (x: number, z: number) => {
  const r = Math.hypot(x - C.x, z - C.z), a = Math.atan2(x - C.x, z - C.z); // a = 0 points down the valley
  const notch = 1 - 0.75 * Math.exp(-(a * a) / 0.08);
  let y = valley(z) + Math.min(42, 0.0032 * x * x) + (z < C.z ? (C.z - z) * 0.35 : 0);
  y += 16 * notch * Math.exp(-(((r - 54) / 13) ** 2));
  if (r < 52) y = mix(y, YL - 22 * (1 - (r / 52) ** 2) + 2 * (r / 52) ** 6, smooth(66, 44, r));
  return y + (fbm(x / 900 + 0.5, z / 900 + 0.5, 6, 5) - 0.5) * 9;
};
/** How deep the gas lies at (x, z) at time t: it fills the crater, spills through the notch and runs down the valley. */
const FRONT = (t: number) => mix(C.z, 140, smooth(39.6, 53.5, t) * 0.55 + clamp((t - 39.6) / 14) * 0.45);
const gasDepth = (x: number, z: number, t: number, y = height(x, z)) => {
  if (t < 38.8) return 0;
  const r = Math.hypot(x - C.x, z - C.z), inCrater = smooth(38.8, 41.5, t) * smooth(64, 54, r) * Math.max(0, YL + 7 - y);
  const front = FRONT(t), lead = smooth(front, front - 12, z), level = valley(z) + 5.5 + 4 * smooth(-40, -150, z);
  const thin = 1 - smooth(64.1, 68, t); // the cloud thins out by morning
  return Math.max(inCrater, z > C.z + 30 ? lead * Math.max(0, level - y) : 0) * thin;
};

const VILLAGE = Array.from({length: 26}, (_, i) => { const r = rng(40 + i); return [mix(-26, 24, r()) + (i % 2 ? 4 : -4), mix(52, 98, r())] as [number, number]; });
const FIRES = VILLAGE.filter((_, i) => i % 3 === 0);
const HERO = VILLAGE.reduce((a, b) => (b[1] > a[1] ? b : a)), HERO_FIRE: [number, number] = [HERO[0] + 2.3, HERO[1] + 1.8];
const CATTLE = Array.from({length: 14}, (_, i) => { const r = rng(90 + i); return [mix(32, 50, r()), mix(60, 80, r()), r() * TAU] as [number, number, number]; });
const CUT: V3 = [0, 0, -2000]; // the lake cut in half, far from everything

const build = (): World => {
  const scene = new THREE.Scene();
  const night = new THREE.Group(); scene.add(night);
  // terrain
  const N = 360, S = 640, g = new THREE.PlaneGeometry(S, S, N, N).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i) - 40)), p.setZ(i, p.getZ(i) - 40);
  g.computeVertexNormals();
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = clamp((y - 10) / 60), q = fbm(p.getX(i) / 300 + 0.5, p.getZ(i) / 300 + 0.5, 8, 3); const c = new THREE.Color().setHSL(mix(0.23, 0.2, k), mix(0.42, 0.25, k), mix(0.22, 0.17, k) * (0.8 + q * 0.4)); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.95})); ground.receiveShadow = true; scene.add(ground);
  // the lake
  const waterM = new THREE.MeshStandardMaterial({color: '#16303f', roughness: 0.12, metalness: 0.2});
  const lake = new THREE.Mesh(new THREE.CircleGeometry(LR + 8, 96).rotateX(-Math.PI / 2), waterM); lake.position.set(C.x, YL, C.z); lake.receiveShadow = true; scene.add(lake);
  // trees on the slopes, kept off the village
  const r = rng(5), trunkM = paint('#3a2a1e'), leafM = paint('#1f3a22'), trunks = copies(new THREE.CylinderGeometry(0.18, 0.26, 1, 6), trunkM, 500), crowns = copies(new THREE.IcosahedronGeometry(1, 1), leafM, 500);
  for (let i = 0; i < 500; i++) { let x = 0, z = 0; do { x = (r() - 0.5) * 300; z = r() * 260 - 140; } while ((Math.abs(x) < 34 && z > 40 && z < 110) || Math.hypot(x - C.x, z - C.z) < 50); const y = height(x, z), s = 0.7 + r() * 0.7; put(trunks, i, x, y + s, z, [s, 2 * s, s]); put(crowns, i, x, y + 2.6 * s, z, [1.3 * s, 1.6 * s, 1.3 * s], 0, r() * TAU); }
  scene.add(trunks, crowns);
  // huts: mud walls, thatch roofs; each has a lamp in the doorway
  const wallM = paint('#8a5a3a'), thatch = paint('#6e5a32'), b = new Build(2);
  for (const [x, z] of VILLAGE) { const y = height(x, z); b.cyl(wallM, 1.6, 2.2, [x, y + 1.0, z], 'y', 18); b.add(thatch, new THREE.ConeGeometry(2.1, 1.9, 18), [x, y + 3.0, z]); }
  const huts = b.done(); huts.traverse((o) => { o.castShadow = o.receiveShadow = true; }); scene.add(huts);
  const lampM = paint('#2a1400', 0.5, '#ffb24a', 0), doors = copies(new THREE.PlaneGeometry(0.7, 1.2), lampM, VILLAGE.length, false);
  VILLAGE.forEach(([x, z], i) => put(doors, i, x, height(x, z) + 0.75, z + 1.62)); scene.add(doors);
  // cooking fires: stones, wood, a flame, a light
  const flameM = paint('#3a1000', 0.5, '#ff8a2a', 4), stoneM = paint('#5b5752'), fireG = new Build(2);
  const flames = copies(new THREE.ConeGeometry(0.35, 1.1, 10), flameM, FIRES.length + 1, false), fireLights: THREE.PointLight[] = [];
  [...FIRES, HERO_FIRE].forEach(([x, z], i) => { const y = height(x, z); for (let k = 0; k < 7; k++) fireG.add(stoneM, new THREE.IcosahedronGeometry(0.22, 1), [x + Math.cos((k / 7) * TAU) * 0.6, y + 0.1, z + Math.sin((k / 7) * TAU) * 0.6]); fireG.cyl(trunkM, 0.08, 1.0, [x, y + 0.15, z], 'x'); const L = new THREE.PointLight('#ff8a3a', 0, 16, 1.6); L.position.set(x, y + 1.0, z); fireLights.push(L); scene.add(L); void i; });
  scene.add(fireG.done(), flames);
  const lampLight = new THREE.PointLight('#ffb24a', 0, 9, 1.6); lampLight.position.set(HERO[0], height(...HERO) + 1.0, HERO[1] + 1.2); scene.add(lampLight);
  // cattle: body, head, four legs; they lie down when the gas reaches them
  const hide = paint('#5b3a28'), hideL = paint('#c8b49a'), cattle = CATTLE.map(([x, z, yaw], i) => {
    const c = new THREE.Group(), bd = new Build(2), legs: THREE.Mesh[] = [];
    bd.box(i % 3 ? hide : hideL, 2.2, 1.0, 0.9, [0, 1.25, 0], [0, 0, 0], 0.3); bd.box(i % 3 ? hide : hideL, 0.7, 0.55, 0.5, [1.35, 1.5, 0], [0, 0, -0.4], 0.18); c.add(bd.done());
    for (const [lx, lz] of [[0.8, 0.3], [0.8, -0.3], [-0.8, 0.3], [-0.8, -0.3]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.9, 6), hide); l.position.set(lx, 0.45, lz); l.castShadow = true; c.add(l); legs.push(l); }
    c.position.set(x, height(x, z), z); c.rotation.y = yaw; c.traverse((o) => { o.castShadow = true; }); scene.add(c); return {c, legs, x, z, body: c.children[0]};
  });
  // the gas: a skin laid over the ground that lifts where the cloud lies, plus drifting motes
  const GN = 150, gg = new THREE.PlaneGeometry(260, 380, GN, GN).rotateX(-Math.PI / 2), gp = gg.attributes.position, gx = new Float32Array(gp.count), gz = new Float32Array(gp.count), gy = new Float32Array(gp.count);
  for (let i = 0; i < gp.count; i++) { gx[i] = gp.getX(i); gz[i] = gp.getZ(i) - 50; gy[i] = height(gx[i], gz[i]); }
  const gasM = new THREE.MeshStandardMaterial({color: '#6fe6cf', emissive: '#2fa892', emissiveIntensity: 0.35, transparent: true, opacity: 0.32, roughness: 0.6, depthWrite: false, side: THREE.DoubleSide});
  const gas = new THREE.Mesh(gg, gasM); gas.frustumCulled = false; scene.add(gas);
  const MN = 2600, mr = rng(3), mote = new Float32Array(MN * 3), seed = Float32Array.from({length: MN * 3}, mr), motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(mote, 3)), new THREE.PointsMaterial({map: dot(), size: 0.7, color: '#9ff5e2', transparent: true, opacity: 0.4, depthWrite: false}));
  motes.frustumCulled = false; scene.add(motes);
  const setGas = (t: number) => {
    for (let i = 0; i < gp.count; i++) { const d = gasDepth(gx[i], gz[i], t, gy[i]); gp.setXYZ(i, gx[i], gy[i] + d - 0.25, gz[i]); }
    gp.needsUpdate = true; gg.computeVertexNormals(); gas.visible = t > 38.8 && t < 68.2;
    for (let i = 0; i < MN; i++) { const x = (seed[i * 3] - 0.5) * 120, z = mix(C.z, 130, seed[i * 3 + 1]) + ((t * 3 + seed[i * 3 + 2] * 40) % 40) - 20, y = height(x, z), d = gasDepth(x, z, t, y); mote.set(d > 0.4 ? [x, y + d * seed[i * 3 + 2], z] : [0, -999, 0], i * 3); }
    motes.geometry.attributes.position.needsUpdate = true; motes.visible = t < 54.6 || t >= 64.1; // close shots: specks near the lens look like balls
  };
  // the fountain and its wave
  const sprayN = 1800, spray = new Float32Array(sprayN * 3), sr = Float32Array.from({length: sprayN * 3}, rng(8));
  const fountain = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(spray, 3)), new THREE.PointsMaterial({map: dot(), size: 1.6, color: '#d9e6ee', transparent: true, opacity: 0.8, depthWrite: false}));
  fountain.frustumCulled = false; scene.add(fountain);
  const wave = new THREE.Mesh(new THREE.TorusGeometry(1, 0.35, 8, 64).rotateX(Math.PI / 2), paint('#c9d6de', 0.4)); scene.add(wave);
  const setFountain = (t: number, jet: number, cx: number, cz: number, top: number, wide = 3) => {
    for (let i = 0; i < sprayN; i++) { const life = (t * 0.6 + sr[i * 3]) % 1, a = sr[i * 3 + 1] * TAU, rr = sr[i * 3 + 2] * wide * (0.4 + life); const h = top * jet * (1 - (2 * life - 1) ** 2) * (0.5 + sr[i * 3 + 2] * 0.5); spray.set(jet > 0.01 ? [cx + Math.cos(a) * rr, YL + h, cz + Math.sin(a) * rr] : [0, -999, 0], i * 3); }
    fountain.geometry.attributes.position.needsUpdate = true;
  };
  // the degassing raft and pipe
  const raft = new Build(2); raft.box(paint('#d8d2c4'), 6, 0.6, 6, [0, 0.2, 0]); raft.cyl(paint('#3d4650'), 0.45, 4, [0, 1.8, 0]); for (const [x, z] of [[2.6, 2.6], [-2.6, 2.6], [2.6, -2.6], [-2.6, -2.6]]) raft.cyl(paint('#8b2a20'), 0.5, 1.0, [x, 0.3, z]);
  const pipe = raft.done(); pipe.position.set(C.x + 6, YL, C.z - 4); scene.add(pipe);
  // sky: stars and a moon
  const st = new Float32Array(2400 * 3), sq = rng(77); for (let i = 0; i < 2400; i++) { const a = sq() * TAU, e = 0.05 + sq() * 1.4; st.set([Math.cos(a) * Math.cos(e) * 900, Math.sin(e) * 900, Math.sin(a) * Math.cos(e) * 900], i * 3); }
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(st, 3)), new THREE.PointsMaterial({color: '#cfd8ff', size: 1.6, sizeAttenuation: false, fog: false})); scene.add(stars);
  const moon = new THREE.DirectionalLight('#8fa6ff', 0.35); moon.position.set(-200, 300, 150); moon.target.position.set(0, 0, -40); scene.add(moon, moon.target);
  const sky = new THREE.HemisphereLight('#26365e', '#0b0d10', 0.5); scene.add(sky);
  const sun = new THREE.DirectionalLight('#fff1dc', 0); sun.position.set(150, 260, 200); sun.target.position.set(0, 0, -60); scene.add(sun, sun.target);

  // the cutaway: the lake cut in half. Ground, three layers of water, gas held in the deepest one
  const cut = new THREE.Group(); cut.position.set(...CUT); scene.add(cut);
  const bowl = (w: number, d: number) => { const s = new THREE.Shape(); s.moveTo(-w, 0); for (let i = 0; i <= 40; i++) { const u = -1 + (2 * i) / 40; s.lineTo(u * w * 0.92, -d * (1 - u * u) ** 0.8); } s.lineTo(w, 0); return s; };
  const rock = new THREE.Shape(); rock.moveTo(-60, 14); rock.lineTo(-48, 16); rock.lineTo(-44, 0); for (let i = 0; i <= 40; i++) { const u = -1 + (2 * i) / 40; rock.lineTo(u * 44 * 0.92, -21 * (1 - u * u) ** 0.8 - 0.5); } rock.lineTo(44, 0); rock.lineTo(48, 16); rock.lineTo(60, 14); rock.lineTo(60, -40); rock.lineTo(-60, -40);
  const flat = (s: THREE.Shape, m: THREE.Material, z: number) => { const k = new THREE.Mesh(new THREE.ShapeGeometry(s, 48), m); k.position.z = z; cut.add(k); return k; };
  flat(rock, paint('#5a4a3a', 0.9, '#2a2018', 0.5), -0.5);
  const top = flat(bowl(44, 7), paint('#2f7fa8', 0.3, '#1c5a7a', 0.6), 0), mid = flat(bowl(42, 14), paint('#235f86', 0.3, '#16466a', 0.55), 0.1), deep = flat(bowl(40, 21), paint('#183f62', 0.3, '#10324e', 0.5), 0.2);
  void top; void mid;
  const vent = new THREE.Mesh(new THREE.ConeGeometry(1.8, 4, 8), paint('#a3401c', 0.6, '#ff5a1a', 1.2)); vent.position.set(4, -24, 0.3); cut.add(vent);
  const BN = 900, bub = copies(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({color: '#bff6ff', emissive: '#7fe6ff', emissiveIntensity: 0.6, transparent: true, opacity: 0.85}), BN, false), br = Float32Array.from({length: BN * 4}, rng(21));
  cut.add(bub);
  const slide = new Build(2); for (let i = 0; i < 9; i++) slide.add(paint('#4a3f33'), new THREE.IcosahedronGeometry(1.2 + (i % 3) * 0.5, 0), [-46 + i * 1.6, 10 - i * 0.7, 0.6]);
  const rocks = slide.done(); cut.add(rocks);
  const rainN = 700, rain = new Float32Array(rainN * 3), rq = Float32Array.from({length: rainN * 2}, rng(31));
  const rainP = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(rain, 3)), new THREE.PointsMaterial({color: '#9fc4ff', size: 0.35, transparent: true, opacity: 0.6})); rainP.frustumCulled = false; cut.add(rainP);
  const cutLight = new THREE.PointLight('#bfd8ff', 0, 200, 0.8); cutLight.position.set(0, 20, 60); cut.add(cutLight);
  const setCut = (t: number) => {
    const rise = smooth(32.4, 36.2, t), grow = smooth(33.2, 36.2, t);
    for (let i = 0; i < BN; i++) {
      const a = br[i * 4], b = br[i * 4 + 1], c = br[i * 4 + 2], d = br[i * 4 + 3];
      if (i < 120) { const life = (t * 0.35 + a) % 1, y = mix(-23, -13, life), on = t > 16.9 && t < 36.5; put(bub, i, 4 + (b - 0.5) * 3 + Math.sin(life * 9 + c) * 0.6, y, 0.4, on ? 0.35 * (1 - life) : 0); continue; } // seeping in, dissolving as it rises
      const x = (a - 0.5) * 72, base = mix(-14.8, -20.5, b) * Math.pow(Math.max(0, 1 - (x / 37) ** 2), 0.8), held = t > 18.4 ? smooth(18.4, 20.4, t) : 0;
      const up = rise * (8 + 30 * grow * (1 - Math.abs(x) / 40)) * (0.4 + c), y = Math.min(base + up * smooth(0, 1, rise * 1.2 - d * 0.3), 1), s = mix(0.18, 0.18 + 1.4 * grow * c, rise) * (1 + 0.12 * Math.sin(t * 3 + d * 9) * smooth(21.4, 22.4, t) * (1 - smooth(23.5, 24, t)));
      put(bub, i, x * mix(1, 0.35, grow) , y, 0.45, held * s * (y >= 1 ? 0 : 1));
    }
    const fall = smooth(27.9, 29.0, t); rocks.position.set(fall * 5, -fall * 14, 0); rocks.visible = t > 27.5;
    for (let i = 0; i < rainN; i++) { const on = t > 29.4 && t < 31.2; rain.set(on ? [-44 + rq[i * 2] * 88, 30 - ((t * 40 + rq[i * 2 + 1] * 30) % 30), 0.7] : [0, -999, 0], i * 3); }
    rainP.geometry.attributes.position.needsUpdate = true;
    (deep.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.5 + 0.5 * smooth(18.4, 21, t);
    cutLight.intensity = 3;
  };

  const look = (from: V3, to: V3, fov: number, extra: Partial<Shot> = {}): Shot => {
    const d = [from[0] - to[0], from[1] - to[1], from[2] - to[2]], D = Math.hypot(...d);
    return {at: to, dist: D, az: (Math.atan2(d[0], d[2]) * 180) / Math.PI, el: (Math.asin(d[1] / D) * 180) / Math.PI, fov, ...extra};
  };
  const on = (x: number, z: number, up: number): V3 => [x, height(x, z) + up, z];
  const NIGHT: Partial<Shot> = {fog: '#0a0f1c', haze: 0.3, key: 0.05, env: 0.25};

  const update = (t: number): Shot => {
    const dawn = smooth(63.6, 66, t), day = t > 68 && t < 77.3 ? 1 : 0, dusk = t >= 77.3 ? 1 : 0;
    setGas(t);
    // fires and lamps: lit, then out when the gas reaches them (the opening flash-forward goes out back to front)
    const outAt = (z: number) => 1.0 + (z - 50) * 0.03; // the flash-forward: out from the lake side down
    [...FIRES, HERO_FIRE].forEach(([x, z], i) => {
      const hero = i === FIRES.length, dieB = hero ? 55.0 : 54.7 + (i % 6) * 0.15, k = t < 6.8 ? 1 - smooth(outAt(z), outAt(z) + 0.4, t) : 1 - smooth(dieB, dieB + (hero ? 0.9 : 0.5), t); void x;
      const life = t > 60 ? 0 : k, fl = 0.85 + 0.15 * Math.sin(t * 13 + i) * Math.sin(t * 7.3 + i * 2);
      put(flames, i, x, height(x, z) + 0.55 * life, z, [life, life * fl, life]); fireLights[i].intensity = 18 * life * fl * (1 - day) * (1 - dawn);
    });
    const lampK = t < 6.8 ? 1 - smooth(4.4, 5.0, t) : t > 56.6 ? 1 - smooth(56.8, 57.2, t) : 1;
    lampM.emissiveIntensity = 2.2 * (t < 6.8 || t > 56.6 ? lampK : 1) * (1 - dawn) * (1 - day); lampLight.intensity = 10 * lampK * (1 - day) * (1 - dawn);
    VILLAGE.forEach(([x, z], i) => { if (x !== HERO[0]) put(doors, i, x, height(x, z) + 0.75, z + 1.62, t > 56.7 + (i % 5) * 0.12 && t < 68 ? 0.001 : 1); });
    // cattle
    cattle.forEach((k, i) => { const down = smooth(57.8 + (i % 5) * 0.3, 58.9 + (i % 5) * 0.3, t) * (t > 57 ? 1 : 0); k.body.position.y = -0.75 * down; k.legs.forEach((l) => { l.scale.y = 1 - 0.75 * down; l.position.y = 0.45 * (1 - 0.75 * down); }); k.c.rotation.z = 0.12 * down * (i % 2 ? 1 : -1); });
    // fountain, wave, lake colour, raft
    const jet = smooth(36.4, 37.6, t) * (1 - smooth(41.5, 43.5, t)), pipeJet = t > 71 && t < 77.3 ? 1 : 0;
    if (pipeJet) setFountain(t, 1, pipe.position.x, pipe.position.z, 5, 0.5); else if (dusk) setFountain(t, 0.12, C.x, C.z, 2, 1); else setFountain(t, jet, C.x, C.z, 10);
    const wr = smooth(37.0, 40.5, t); wave.visible = t > 37 && t < 41; wave.position.set(C.x, YL + 0.2, C.z); wave.scale.setScalar(4 + wr * (LR - 4)); wave.scale.y = 2 * (1 - wr) + 0.3;
    waterM.color.set(t > 68 ? (dusk ? '#4a2a22' : '#7a2c1a') : '#16303f'); pipe.visible = t > 71;
    // light
    moon.intensity = 0.35 * (1 - dawn) * (1 - day) + 0.25 * dusk; sky.intensity = mix(0.25, 1.0, dawn) + day * 0.6; sky.color.set(dawn > 0.5 || day ? '#9fb0c8' : '#26365e');
    sun.intensity = day ? 1.4 : dusk ? 0.6 : dawn * 0.25; sun.color.set(dusk ? '#ff9a5a' : '#fff1dc'); stars.visible = !day && dawn < 0.5;
    const DAWN: Partial<Shot> = {fog: '#6c7584', haze: 0.35, key: 0.1, env: 0.6}, DAY: Partial<Shot> = {fog: '#9fb4c8', haze: 0.25, key: 0.4, env: 0.9}, DUSK: Partial<Shot> = {fog: '#2a2030', haze: 0.3, key: 0.12, env: 0.4};
    const cutaway = t >= 16.9 && t < 36.5; cut.visible = cutaway; if (cutaway) setCut(t);
    const [hx, hz] = HERO, k = (a: number, b: number) => smooth(a, b, t);

    if (t < 3.3) return look(on(-30, 150, 60 - 8 * k(0, 3.3)), on(0, 72, 0), 40, NIGHT);
    if (t < 6.8) return look(on(hx + 1.2, hz + 7 - k(3.3, 6.8), 1.3), on(hx, hz + 1.6, 0.8), 34, NIGHT);
    if (t < 10.8) return look(on(mix(40, 30, k(6.8, 10.8)), 130, 22), on(0, 72, 2), 42, NIGHT);
    if (t < 13.1) { const q = k(10.8, 13.1); return look(on(10, 120, 14), [0, mix(10, 70, q), mix(72, -120, q)], 46, NIGHT); }
    if (t < 16.9) { const q = k(13.1, 16.9), a = mix(0.5, 0.15, q); return look([C.x + Math.sin(a) * 95, YL + 45, C.z + Math.cos(a) * 95], [C.x, YL, C.z - 10], 42, {...NIGHT, key: 0.3, env: 0.5}); }
    if (cutaway) { const q = k(16.9, 36.5); return look([CUT[0] + mix(-6, 0, q), CUT[1] - 6, CUT[2] + mix(118, 100, q) - 20 * k(32.4, 36)], [CUT[0], CUT[1] - 8, CUT[2]], 40, {fog: '#06090f', haze: 0.02, key: 0.25, env: 0.6}); }
    if (t < 39.1) return look([C.x + 8, YL + 4, C.z + 38], [C.x, YL + 1 + 5 * k(36.5, 38.6), C.z], 46, {...NIGHT, key: 0.2});
    if (t < 43.3) return look(on(-40, -80, 30), [C.x, YL + 2, C.z + 50], 46, NIGHT);
    if (t < 51.6) { const f = Math.min(FRONT(t), 120); return look(on(32, f + 26, 16 - 10 * k(47, 49.5)), on(0, f - 6, 2), 46, NIGHT); }
    if (t < 54.6) return look(on(-30, 110, 22), on(0, 72, 0), 42, NIGHT);
    if (t < 56.6) return look(on(HERO_FIRE[0] - 3.2, HERO_FIRE[1] + 3.6, 1.6), on(...HERO_FIRE, 0.5), 34, NIGHT);
    if (t < 57.3) return look(on(hx + 1.2, hz + 6, 1.3), on(hx, hz + 1.6, 0.8), 34, NIGHT);
    if (t < 60.3) return look(on(26, 88, 4), on(41, 70, 0.8), 38, NIGHT);
    if (t < 64.1) return look(on(hx - 8, hz + 12, 3 + k(60.3, 64.1)), on(hx, hz, 1.2), 40, NIGHT);
    if (t < 68.2) return look(on(-26, 128, mix(12, 30, k(64.1, 68.2))), on(0, 72, 0), 42, {...NIGHT, ...DAWN});
    if (day && t < 71.2) { const q = k(68.2, 71.2); return look([C.x - 60, YL + mix(40, 34, q), C.z + mix(90, 80, q)], [C.x, YL, C.z], 40, DAY); }
    if (day) { const q = k(71.2, 77.3); return look([pipe.position.x + mix(26, 16, q), YL + 6, pipe.position.z + mix(24, 14, q)], [pipe.position.x, YL + 2, pipe.position.z], 38, DAY); }
    const q = k(77.3, 82); return look([C.x + mix(40, 70, q), YL + mix(18, 34, q), C.z + mix(60, 110, q)], [C.x, YL, C.z], 40, DUSK);
  };
  void night; void Build;
  return {scene, update};
};

export const Nyos: React.FC<{blur: number}> = ({blur}) => {
  const frame = useCurrentFrame(), {fps, width, height: h} = useVideoConfig(), t = frame / fps;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {t < NYOS.end + 1.4 && <Stage t={t} fps={fps} width={width} height={h} build={build} blur={blur} />}
    </AbsoluteFill>
  );
};
