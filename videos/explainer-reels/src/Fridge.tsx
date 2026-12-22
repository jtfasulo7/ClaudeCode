import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import data from '../public/fridge/words.json';
import {Stage, type Label, type Shot, type World} from './engine/Stage';
import {clamp, mix, rimmed, rng, smooth, TAU} from './engine/surfaces';
import {beat, Build, copies, glowLine, put, type V3} from './engine/kit';
import {at, type Word} from './timing';

/** Why a full fridge stays cold. Everyday-series look, ice-blue accent. Sets far apart, one on screen at a time:
 * KITCHEN (the mannequin opens a full fridge; cold air pours onto its feet), CUT (side cutaway: evaporator, compressor,
 * coils), EMPTY (cutaway of an empty fridge spilling its cold out the bottom, warm air in at the top), SCALE (one litre
 * of water against 3,500 litres of air), FULL (the cold is in the food; the door shuts and they chill the air), POWER
 * (empty and full use the same), DARK (blackout: a full freezer lasts 48 h, half full 24 h; jugs of water fill the gap).
 * Times come from public/fridge/words.json. Frame 0 is the cold already pouring out. */
const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
const T = {
  open: w('open'), feet: w('feet'), so: w('so'), first: w('first'), make: w('make'), liquid: w('liquid'), boils: w('boils'), soaks: w('soaks'), pump: w('pump'),
  coils: w('coils'), thats: w("that's"), warm: w('warm'), cold3: w('cold', 3), heavy: w('heavy'), spills: w('spills'), water: w('water'), warm2: w('warm', 1),
  rolls: w('rolls'), empty: w('empty'), walks: w('walks'), but: w('but'), one: w('one'), liter: w('liter'), n3500: w('3500'), liters: w('liters'),
  so2: w('so', 2), milk: w('milk'), leftovers: w('leftovers'), jars: w('jars'), shut: w('shut'), chill: w('chill'), does: w('does', 1), say: w('say'), no: w('no', 1),
  same: w('same'), where: w('where'), blackout: w('blackout'), with: w('with'), n48: w('48'), half: w('half'), n24: w('24'), so3: w('so', 3), fill: w('fill'),
  jugs: w('jugs'), free: w('free'), extra: w('extra'), end: words[words.length - 1].e,
};
export const FRIDGE = {total: T.end + 1.4};

const KIT: V3 = [0, 0, 0], CUT: V3 = [0, 0, -300], EMP: V3 = [300, 0, 0], SCL: V3 = [-300, 0, 0], FUL: V3 = [0, 0, 300], POW: V3 = [300, 0, 300], DRK: V3 = [-300, 0, 300];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const ICE = '#8fe3ff', FIRE = '#ff8a2a', RED = '#ff5a5a', GOLD = '#ffd27a';
const W = 7, H = 17, D = 7; // fridge outside: width, height, depth; front at z = D/2, hinge on the left
const glowM = (color: string, k = 1, op = 1) => new THREE.MeshPhysicalMaterial({color: '#050505', emissive: color, emissiveIntensity: k, roughness: 0.5, transparent: op < 1, opacity: op, depthWrite: op >= 1});
const v3 = (p: V3) => new THREE.Vector3(...p);

const build = (): World => {
  const scene = new THREE.Scene(), r = rng(7);
  const sets = [KIT, CUT, EMP, SCL, FUL, POW, DRK].map((p) => { const g = new THREE.Group(); g.position.set(...p); scene.add(g); return g; });
  const [kit, cut, emp, scl, ful, pow, drk] = sets;
  const enamel = new THREE.MeshPhysicalMaterial({color: '#dfe3e6', roughness: 0.25, clearcoat: 0.8, clearcoatRoughness: 0.15});
  const liner = new THREE.MeshPhysicalMaterial({color: '#c9d3da', roughness: 0.45});
  const frost = new THREE.MeshPhysicalMaterial({color: '#bfe6f5', roughness: 0.6, emissive: '#1d4552', emissiveIntensity: 0.4});
  const cutM = new THREE.MeshPhysicalMaterial({color: '#7b8590', roughness: 0.5}); // the foam inside the cut walls
  const steel = new THREE.MeshPhysicalMaterial({color: '#9aa3ad', metalness: 0.85, roughness: 0.32});
  const dark = new THREE.MeshPhysicalMaterial({color: '#1a1d22', roughness: 0.6});
  const glass = new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.25, depthWrite: false});
  const floorM = new THREE.MeshStandardMaterial({color: '#2a2622', roughness: 0.85});
  const wallM = new THREE.MeshStandardMaterial({color: '#1c1f24', roughness: 0.9});
  sets.forEach((g) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), floorM); f.receiveShadow = true; g.add(f); const b = new THREE.Mesh(new THREE.PlaneGeometry(200, 80), wallM); b.position.set(0, 40, -D / 2 - 1.5); g.add(b); });

  // ---------- food ----------
  const milkM = new THREE.MeshPhysicalMaterial({color: '#f4f4f0', roughness: 0.5}), capM = new THREE.MeshPhysicalMaterial({color: '#2f6fd0', roughness: 0.4});
  const boxM = [new THREE.MeshPhysicalMaterial({color: '#c94f3d', roughness: 0.5}), new THREE.MeshPhysicalMaterial({color: '#e0b44a', roughness: 0.5}), new THREE.MeshPhysicalMaterial({color: '#5d9c5a', roughness: 0.5})];
  const jarM = new THREE.MeshPhysicalMaterial({color: '#d9a066', roughness: 0.1, transmission: 0.4, thickness: 0.5}), lidM = new THREE.MeshPhysicalMaterial({color: '#b8bcc0', metalness: 0.8, roughness: 0.3});
  const fill = (b: Build, shelves: number[], rr: () => number) => shelves.forEach((y) => {
    let x = -W / 2 + 1;
    while (x < W / 2 - 1.2) {
      const k = rr(), z = -0.6 + rr() * 1.4;
      if (k < 0.3) { b.box(milkM, 1.2, 2.6, 1.2, [x + 0.6, y + 1.3, z], [0, rr(), 0], 0.08); b.cyl(capM, 0.25, 0.3, [x + 0.6, y + 2.75, z]); x += 1.5; } // milk carton
      else if (k < 0.6) { const m = boxM[Math.floor(rr() * 3)]; b.box(m, 1.8, 1.0, 1.6, [x + 0.9, y + 0.5, z], [0, rr() * 0.3, 0], 0.15); if (rr() < 0.5) b.box(boxM[Math.floor(rr() * 3)], 1.6, 0.8, 1.4, [x + 0.9, y + 1.4, z], [0, rr() * 0.4, 0], 0.15); x += 2.1; } // leftovers
      else { b.cyl(jarM, 0.6, 1.5, [x + 0.6, y + 0.75, z]); b.cyl(lidM, 0.62, 0.25, [x + 0.6, y + 1.6, z]); x += 1.4; } // jar
    }
  });
  const SHELF = [1.6, 5.2, 8.8, 12.4];

  // ---------- one fridge: shell, liner, shelves, door on a hinge at the front left; `cut` leaves off the right wall ----------
  const fridge = (opts: {cut?: boolean; food?: number[]; freezer?: boolean; seed?: number; front?: 'none' | 'glass'}) => {
    const g = new THREE.Group(), b = new Build(2), inner = opts.freezer ? frost : liner;
    b.box(enamel, W, H, 0.5, [0, H / 2 + 0.6, -D / 2 + 0.25], [0, 0, 0], 0.1); // back
    b.box(enamel, W, 0.6, D, [0, H + 0.3, 0], [0, 0, 0], 0.2); b.box(enamel, W, 0.6, D, [0, 0.9, 0], [0, 0, 0], 0.1); b.box(dark, W - 0.4, 0.6, D - 0.6, [0, 0.3, 0.2]); // top, bottom, toe kick
    b.box(enamel, 0.5, H, D, [-W / 2 + 0.25, H / 2 + 0.6, 0], [0, 0, 0], 0.1);
    if (!opts.cut) b.box(enamel, 0.5, H, D, [W / 2 - 0.25, H / 2 + 0.6, 0], [0, 0, 0], 0.1);
    else { b.box(cutM, 0.5, H, 0.06, [W / 2 - 0.25, H / 2 + 0.6, -D / 2 + 0.53], [0, 0, 0], 0.01); b.box(enamel, 0.5, H, 0.3, [W / 2 - 0.25, H / 2 + 0.6, D / 2 - 0.15], [0, 0, 0], 0.05); }
    b.box(inner, W - 1.1, H - 1.2, 0.08, [0, H / 2 + 0.6, -D / 2 + 0.56]); b.box(inner, 0.08, H - 1.2, D - 1, [-W / 2 + 0.55, H / 2 + 0.6, 0]);
    for (const y of SHELF.slice(1)) b.box(glass, W - 1.2, 0.12, D - 1.4, [0, y, -0.2], [0, 0, 0], 0.03);
    g.add(b.done());
    if (opts.food) { const fb = new Build(2), rr = rng(opts.seed ?? 3); fill(fb, opts.food, rr); g.add(fb.done()); }
    const door = new THREE.Group(), db = new Build(2); db.box(enamel, W, H, 0.8, [W / 2, H / 2 + 0.6, 0.4], [0, 0, 0], 0.25); db.box(inner, W - 1, H - 1.5, 0.1, [W / 2, H / 2 + 0.6, -0.05]);
    for (const y of [4, 8, 12]) db.box(inner, W - 1.4, 1.4, 1.0, [W / 2, y, -0.6], [0, 0, 0], 0.1); // door bins
    db.box(steel, 0.35, 5, 0.5, [W - 0.6, 10.5, 1.2], [0, 0, 0], 0.15); door.add(db.done());
    door.position.set(-W / 2, 0, D / 2); g.add(door); door.visible = !opts.front;
    let fg: THREE.Mesh | null = null;
    if (opts.front === 'glass') { fg = new THREE.Mesh(new THREE.BoxGeometry(W - 0.2, H - 0.2, 0.15), new THREE.MeshPhysicalMaterial({color: '#cfefff', roughness: 0.2, transparent: true, opacity: 0.18, depthWrite: false})); fg.position.set(0, H / 2 + 0.6, D / 2 + 0.1); g.add(fg); } // the shut door, drawn see-through
    return {g, door, glass: fg, handle: (open: number) => v3([-W / 2 + (W - 0.6) * Math.cos(open), 10.5, D / 2 + (W - 0.6) * Math.sin(open) + 0.9 * Math.cos(open)])};
  };

  // ---------- spilling air: soft puffs that fall out of the bottom of the open front and run along the floor ----------
  const puffG = new THREE.SphereGeometry(0.6, 10, 8);
  const spill = (g: THREE.Group, n: number, color: string, op: number, dir: 1 | -1) => {
    const m = copies(puffG, new THREE.MeshBasicMaterial({color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending}), n, false); g.add(m);
    const P = Array.from({length: n}, () => [r(), r(), r(), r()]);
    return (t: number, on: number) => {
      P.forEach(([u, a, b, c], i) => {
        if (on <= 0.01) { put(m, i, 0, -99, 0, 0.001); return; }
        const L = dir > 0 ? 2.6 : 2.2, age = ((t / L + u) % 1) * L, k = age / L;
        if (dir > 0) { // cold: out of the lower front, falls to the floor and fans out toward +z
          const y0 = 1.4 + a * 5.5, fall = Math.min(y0 - 0.4, 3.5 * age * age), y = y0 - fall, run = age * mix(2.2, 3.6, c);
          put(m, i, -W / 2 + 1 + b * (W - 2) + (b - 0.5) * run * 0.9, Math.max(0.35, y), D / 2 - 0.5 + run, (0.5 + k * 1.8) * on * (1 - k * k), 0, 0, 0);
        } else { // warm: in over the top of the open front, drifting back and down a little
          put(m, i, -W / 2 + 1 + b * (W - 2), H - 1.5 - a * 4 - k * 2, D / 2 + 4 - k * 6.5, (0.6 + c * 0.6) * on * Math.sin(k * Math.PI), 0, 0, 0);
        }
      });
    };
  };

  // ---------- the mannequin (series look), standing, facing the fridge (-z) ----------
  const sil = rimmed({color: '#15181d', roughness: 0.6}, '#3f6fa8', 2.2), skinSil = rimmed({color: '#1b1f25', roughness: 0.55}, '#5a86c0', 2.0);
  const headG = new THREE.SphereGeometry(1, 96, 72), hp = headG.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i < hp.count; i++) { // the same profile as the voice reel: brow, nose, lips, chin
    q.fromBufferAttribute(hp, i); const low = smooth(0.1, -0.7, q.y), side = q.z * q.z;
    let x = q.x * 4.3 + low * Math.max(0, q.x) * 0.6 - low * Math.max(0, -q.x) * 1.6; const y = q.y * 5.4 + 0.6, z = q.z * 3.9 * mix(1, 0.8, low);
    x += 0.95 * Math.exp(-((q.y + 0.12) ** 2) / 0.012 - side / 0.008) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y - 0.28) ** 2) / 0.01 - side / 0.06) * smooth(0.5, 0.9, q.x) + 0.3 * Math.exp(-((q.y + 0.47) ** 2) / 0.004 - side / 0.03) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y + 0.78) ** 2) / 0.01 - side / 0.05) * smooth(0.4, 0.9, q.x);
    hp.setXYZ(i, x, y, z);
  }
  headG.computeVertexNormals();
  const person = new THREE.Group(), body = new Build(2);
  body.cyl(sil, 1.9, 4.5, [-0.3, -6.4, 0], 'y', 40, 2.3); body.box(sil, 8.5, 14, 13, [-0.8, -15, 0], [0, 0, 0], 3); body.box(sil, 8, 4, 12, [-0.8, -23, 0], [0, 0, 0], 2); // neck, torso, hips
  for (const s of [-1, 1]) { body.cyl(sil, 2.3, 16, [-0.8, -32, s * 3], 'y', 24, 1.8); body.cyl(sil, 1.8, 12, [-0.8, -45, s * 3], 'y', 24, 1.4); body.box(sil, 6.5, 2.2, 3.4, [1.2, -52, s * 3], [0, 0, 0], 1); } // legs, feet
  person.add(new THREE.Mesh(headG, sil), body.done());
  const PS = 0.33; person.scale.setScalar(PS); person.rotation.y = Math.PI / 2; person.position.set(4.6, 53.1 * PS, 10.5); kit.add(person);
  const fist = new Build(2); fist.box(skinSil, 1.7, 2.1, 1.7, [0, 0, 0], [0, 0, 0], 0.7); const fistG = fist.done(); fistG.scale.setScalar(PS * 1.1); kit.add(fistG);
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 1, 16), skinSil), fore = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.38, 1, 16), skinSil); kit.add(upper, fore);
  const bone = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => { const d = b.clone().sub(a); m.position.copy(a.clone().add(b).multiplyScalar(0.5)); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); };
  const SH = v3([4.6 - 3.2 * PS * 0, 53.1 * PS - 11 * PS, 10.5 - 0.5]); // left shoulder (the fridge side)
  const reach = (p: THREE.Vector3) => { fistG.position.copy(p); const e = SH.clone().lerp(p, 0.5).add(new THREE.Vector3(1.1, -1.6, 0.6)); bone(upper, SH, e); bone(fore, e, p); };

  // ---------- KITCHEN ----------
  const fk = fridge({food: SHELF, seed: 4}); kit.add(fk.g); const kSpill = spill(kit, 220, ICE, 0.16, 1);
  const counter = new Build(2); counter.box(dark, 10, 9, 6, [-11, 4.5, -0.5], [0, 0, 0], 0.1); counter.box(new THREE.MeshPhysicalMaterial({color: '#8d8a84', roughness: 0.3, clearcoat: 0.6}), 10.4, 0.5, 6.4, [-11, 9.2, -0.5], [0, 0, 0], 0.08); kit.add(counter.done());

  // ---------- CUT: side cutaway with the refrigerant loop ----------
  const fc = fridge({cut: true, food: [1.6, 8.8], seed: 9}); cut.add(fc.g);
  const evap: V3[] = [], cond: V3[] = [];
  for (let i = 0; i <= 8; i++) { const y = 4 + i * 1.5, x = i % 2 ? 2.4 : -2.4; evap.push([x, y, -D / 2 + 0.75]); }
  for (let i = 0; i <= 10; i++) { const y = 3 + i * 1.3, x = i % 2 ? 2.6 : -2.6; cond.push([x, y, -D / 2 - 0.6]); }
  const comp = new Build(2); comp.cyl(dark, 1.4, 2.4, [1.5, 1.6, -D / 2 - 1.1]); comp.box(dark, 3.5, 0.4, 2.4, [1.5, 0.3, -D / 2 - 1.1]); cut.add(comp.done());
  const loop: V3[] = [...evap, [2.4, 16.5, -D / 2 + 0.75], [2.6, 17.6, -D / 2 - 0.2], [1.5, 17.6, -D / 2 - 1.1], [1.5, 3.2, -D / 2 - 1.1], [1.5, 2.8, -D / 2 - 1.1], [2.6, 1.8, -D / 2 - 0.6], ...cond, [-2.6, 17.4, -D / 2 - 0.6], [-3, 17.8, -D / 2], [-3, 3.5, -D / 2 + 0.6]];
  const evL = glowLine(evap, ICE, 3), coL = glowLine(cond, FIRE, 3); cut.add(evL.line, coL.line);
  const tubeM = new THREE.MeshPhysicalMaterial({color: '#b87333', metalness: 0.9, roughness: 0.35}); // copper tubing under the glow
  cut.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(evap.map(v3), false, 'catmullrom', 0.1), 120, 0.16, 8), tubeM), new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cond.map(v3), false, 'catmullrom', 0.1), 120, 0.16, 8), tubeM));
  const loopC = new THREE.CatmullRomCurve3(loop.map(v3), true, 'catmullrom', 0.05), NDOT = 46;
  const dots = copies(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshBasicMaterial({color: '#ffffff'}), NDOT, false); cut.add(dots);
  const dotCol = new THREE.Color(); for (let i = 0; i < NDOT; i++) dots.setColorAt(i, dotCol.set(ICE));
  const evapAt = evap.length / loop.length; // fraction of the loop that runs through the inside
  const waves = [0, 1, 2].map((i) => { const pts: V3[] = Array.from({length: 33}, (_, j) => [0, Math.sin((j / 32) * TAU) * 0.6 + j * 0.0, (j / 32) * 3 - 1.5]); const g = glowLine(pts, FIRE, 2.2); g.line.position.set(0, 6 + i * 3.5, -D / 2 - 2.6); g.line.rotation.y = Math.PI / 2; cut.add(g.line); return g; });

  // ---------- EMPTY: cutaway of an empty fridge, door open, spilling ----------
  const fe = fridge({cut: true}); emp.add(fe.g); fe.door.rotation.y = -1.7; const eCold = spill(emp, 260, ICE, 0.18, 1), eWarm = spill(emp, 140, FIRE, 0.14, -1);
  const airBox = new THREE.Mesh(new THREE.BoxGeometry(W - 1.2, H - 1.3, D - 1.2), new THREE.MeshBasicMaterial({color: ICE, transparent: true, opacity: 0.12, depthWrite: false})); airBox.position.set(0, H / 2 + 0.6, 0); emp.add(airBox);

  // ---------- SCALE: a litre jug against a 3,500-litre cube of air (1.52 m a side; the jug's water is 10 cm a side) ----------
  const jugM = new THREE.MeshPhysicalMaterial({color: '#ffffff', roughness: 0.15, transmission: 0.6, thickness: 0.3, transparent: true, opacity: 0.6});
  const jug = new Build(2); jug.box(jugM, 1.0, 1.4, 1.0, [0, 0.7, 0], [0, 0, 0], 0.15); jug.cyl(capM, 0.18, 0.2, [0.25, 1.5, 0.25]); jug.ring(jugM, 0.25, 0.32, 0.12, [-0.45, 1.0, 0], 'z'); scl.add(jug.done());
  const water = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.0, 0.9).translate(0, 0.5, 0), glowM(ICE, 1.2, 0.85)); water.position.set(0, 0.06, 0); scl.add(water);
  const CUBE = 15.2, cubeM = new THREE.MeshBasicMaterial({color: ICE, transparent: true, opacity: 0.06, depthWrite: false});
  const cube = new THREE.Mesh(new THREE.BoxGeometry(CUBE, CUBE, CUBE).translate(0, CUBE / 2, 0), cubeM); cube.position.set(13, 0, -6); scl.add(cube);
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(CUBE, CUBE, CUBE).translate(0, CUBE / 2, 0)), new THREE.LineBasicMaterial({color: ICE, transparent: true, opacity: 0.7})); edges.position.copy(cube.position); scl.add(edges);
  const scaleFig = new THREE.Group(); { const s = person.clone(); s.rotation.y = 0; s.position.set(0, 53.1 * PS, 0); scaleFig.add(s); } scaleFig.position.set(23, 0, 2); scl.add(scaleFig); // a person for scale beside the cube

  // ---------- FULL: cutaway of a full fridge; the food holds the cold ----------
  const ff = fridge({cut: true, food: SHELF, seed: 11}); ful.add(ff.g); const fCold = spill(ful, 160, ICE, 0.14, 1), fWarm = spill(ful, 90, FIRE, 0.12, -1);
  const fAir = airBox.clone(); fAir.material = (airBox.material as THREE.MeshBasicMaterial).clone(); ful.add(fAir);
  const auraM = new THREE.MeshBasicMaterial({color: ICE, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending});
  const auras = SHELF.map((y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(W - 1.4, 2.8, D - 1.6), auraM); m.position.set(0, y + 1.4, 0); ful.add(m); return m; });

  // ---------- POWER: an empty and a full fridge on the same meter ----------
  const pe = fridge({front: 'none'}), pf = fridge({front: 'none', food: SHELF, seed: 5}); pe.g.position.set(-5, 0, 0); pf.g.position.set(5, 0, 0); pe.g.scale.setScalar(0.85); pf.g.scale.setScalar(0.85); pow.add(pe.g, pf.g);
  const meters = [-5, 5].map((x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 1.0).translate(0, 0.5, 0), glowM(GOLD, 1.3)); m.position.set(x + 2.6, 0, 6.5); pow.add(m); return m; });
  for (const x of [-5, 5]) pow.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x + 2, 1, -2.8], [x + 2.8, 0.15, -1], [x + 1.6, 0.15, 5.4], [x, 0.4, 6.4]].map((p) => v3(p as V3))), 30, 0.12, 8), dark));

  // ---------- DARK: two freezers in a blackout ----------
  const zf = fridge({freezer: true, front: 'glass', food: SHELF, seed: 21}), zh = fridge({freezer: true, front: 'glass', food: [1.6, 5.2], seed: 22});
  zf.g.position.set(-5, 0, 0); zh.g.position.set(5, 0, 0); zf.g.scale.setScalar(0.85); zh.g.scale.setScalar(0.85); drk.add(zf.g, zh.g);
  const bars = [-5, 5].map((x) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1.2, 1.2).translate(0.5, 0.6, 0), glowM(ICE, 1.3)); m.position.set(x - 4, 0, 7); drk.add(m); return m; });
  const NJ = 6, jugs = Array.from({length: NJ}, (_, i) => { const g = new THREE.Group(), b = new Build(2); b.box(jugM, 1.6, 2.4, 1.6, [0, 1.2, 0], [0, 0, 0], 0.25); b.cyl(capM, 0.3, 0.3, [0.4, 2.55, 0.4]); g.add(b.done()); g.scale.setScalar(0.85); drk.add(g); return {g, x: 5 + (-2.2 + (i % 3) * 2.2) * 0.85, y: (i < 3 ? 8.8 : 12.4) * 0.85, z: 0}; });

  // ---------- each frame ----------
  let labels: Label[] = [];
  const look = (from: V3, to: V3, fov = 26, extra: Partial<Shot> = {}): Shot => {
    const dd = [from[0] - to[0], from[1] - to[1], from[2] - to[2]], Dd = Math.hypot(...dd);
    return {at: to, dist: Dd, az: (Math.atan2(dd[0], dd[2]) * 180) / Math.PI, el: (Math.asin(dd[1] / Dd) * 180) / Math.PI, fov, fog: '#0e1013', haze: 0.02, env: 0.8, key: 0.9, ...extra};
  };
  const update = (t: number): Shot => {
    const k = (a: number, b: number) => smooth(a, b, t), L: Label[] = []; labels = L;
    const lab = (text: string, p: V3, dx: number, dy: number, a: number, b = 1e9, extra: Partial<Label> = {}) => { const o = k(a, a + 0.3) * (1 - k(b - 0.2, b)); if (o > 0) L.push({text, at: p, dx, dy, k: o, ...extra}); };
    const cuts = (times: number[], shots: (() => Shot)[]) => { const b = beat(t, times); return {...shots[b.i](), punch: b.since}; };
    const set = t < T.first - 0.2 ? 'kit' : t < T.cold3 - 0.2 ? 'cut' : t < T.but - 0.2 ? 'emp' : t < T.so2 - 0.2 ? 'scl' : t < T.does - 0.2 ? 'ful' : t < T.where - 0.2 ? 'pow' : 'drk';
    sets.forEach((g, i) => (g.visible = ['kit', 'cut', 'emp', 'scl', 'ful', 'pow', 'drk'][i] === set));
    const K3 = (p: V3) => add(KIT, p), C3 = (p: V3) => add(CUT, p), E3 = (p: V3) => add(EMP, p), S3 = (p: V3) => add(SCL, p), F3 = (p: V3) => add(FUL, p), P3 = (p: V3) => add(POW, p), Z3 = (p: V3) => add(DRK, p);

    if (set === 'kit') { // frame 0: the door already swinging open, the cold already falling
      const open = 0.75 + 0.35 * smooth(-0.2, 1.2, t); fk.door.rotation.y = -open; reach(fk.handle(open)); kSpill(t + 1.2, 1);
      lab('COLD AIR', K3([0, 1.2, 6.5]), -110, -60, 0.4, T.so - 0.2, {color: ICE});
      lab('FULL', K3([0, 8.8, 1.5]), 110, -60, T.so + 0.4, 1e9, {color: GOLD});
      return cuts([0, T.feet - 0.25, T.so - 0.1], [
        () => look(K3([46 - 4 * k(0, 1.4), 9, 9]), K3([1, 8.5, 5.5]), 26, {focus: 0.3}),
        () => look(K3([22, 3, 15]), K3([3, 1.2, 9]), 26, {focus: 0.6}),
        () => look(K3([-10, 9, 58 - 4 * k(T.so, T.first)]), K3([0, 8.5, 0]), 26),
      ]);
    }
    if (set === 'cut') {
      const run = k(T.liquid - 0.2, T.liquid + 0.4); // the refrigerant starts moving on "liquid"
      for (let i = 0; i < NDOT; i++) {
        const u = (i / NDOT + t * 0.06) % 1, p = loopC.getPointAt(u); put(dots, i, p.x, p.y, p.z, run * 0.9 + 0.001);
        const hot = u < evapAt ? 0 : u < evapAt + 0.12 ? (u - evapAt) / 0.12 : u > 0.94 ? (1 - u) / 0.06 : 1; dots.setColorAt(i, dotCol.set(ICE).lerp(new THREE.Color(FIRE), clamp(hot)));
      }
      if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
      evL.show(0.3 + 0.7 * k(T.boils - 0.2, T.boils + 0.3)); coL.show(0.3 + 0.7 * k(T.coils - 0.3, T.coils + 0.3));
      waves.forEach((g, i) => { const u = ((t - T.thats) * 0.6 + i / 3) % 1; g.show(t > T.thats - 0.2 ? 0.8 * Math.sin(u * Math.PI) : 0); g.line.position.z = -D / 2 - 1.8 - u * 3; });
      lab('NO COLD MADE', C3([0, 9, 0]), -110, 0, T.make - 0.1, T.liquid - 0.1, {color: RED});
      lab('BOILS BELOW FREEZING', C3([-2.4, 10, -D / 2 + 0.8]), 110, -60, T.boils - 0.1, T.pump - 0.2, {color: ICE});
      lab('SOAKS UP HEAT', C3([2.4, 7, -D / 2 + 0.8]), 110, 60, T.soaks - 0.1, T.pump - 0.2);
      lab('PUMP', C3([1.5, 2, -D / 2 - 1.1]), 110, 30, T.pump - 0.1, T.thats - 0.1, {color: GOLD});
      lab('COILS', C3([-2.6, 12, -D / 2 - 0.6]), -110, -40, T.coils - 0.1, T.cold3 - 0.3, {color: FIRE});
      lab('WARM', C3([0, 10, -D / 2 - 3]), -100, 60, T.warm - 0.2, T.cold3 - 0.3, {color: FIRE});
      return cuts([T.first - 0.2, T.liquid - 0.2, T.pump - 0.2, T.thats - 0.2], [
        () => look(C3([56, 11, 4]), C3([0, 9, -1]), 26),
        () => look(C3([34, 12, -1]), C3([0, 9.5, -D / 2 + 0.5]), 26, {focus: 0.4}),
        () => look(C3([26, 6, -6]), C3([1, 4, -D / 2 - 0.8]), 26, {focus: 0.5}),
        () => look(C3([40, 10, -36]), C3([0, 9, -D / 2 - 1]), 26),
      ]);
    }
    if (set === 'emp') {
      const on = k(T.spills - 0.4, T.spills + 0.2), warmOn = k(T.warm2 - 0.3, T.rolls + 0.2);
      eCold(t, on); eWarm(t, warmOn);
      const drain = k(T.empty, T.walks + 0.6); (airBox.material as THREE.MeshBasicMaterial).color.set(new THREE.Color(ICE).lerp(new THREE.Color(FIRE), drain * 0.8)); (airBox.material as THREE.MeshBasicMaterial).opacity = 0.12 - 0.04 * drain;
      lab('HEAVY', E3([0, 4, 0]), -110, 40, T.heavy - 0.1, T.spills, {color: ICE});
      lab('COLD OUT', E3([0, 0.8, D / 2 + 3]), 110, 50, T.spills, T.empty - 0.2, {color: ICE});
      lab('WARM IN', E3([0, H - 2, D / 2 + 2]), 110, -40, T.warm2, T.empty - 0.2, {color: FIRE});
      lab('JUST AIR', E3([0, 10, 0]), -110, 0, T.empty, T.but - 0.3, {color: FIRE});
      return cuts([T.cold3 - 0.2, T.spills - 0.2, T.warm2 - 0.2, T.empty - 0.2], [
        () => look(E3([56, 9, 10]), E3([0, 8, 2]), 26),
        () => look(E3([34, 4, 16]), E3([0, 2, 6]), 26, {focus: 0.4}),
        () => look(E3([36, 16, 14]), E3([0, 13, 3]), 26),
        () => look(E3([58 - 4 * k(T.empty, T.but), 10, 14]), E3([0, 8, 2]), 26),
      ]);
    }
    if (set === 'scl') { // the camera starts on the jug and pulls back until the cube of air fills the frame
      const glow = 1 + 0.6 * k(T.n3500 - 0.2, T.liters + 0.3); (water.material as THREE.MeshPhysicalMaterial).emissiveIntensity = glow; cubeM.opacity = 0.03 + 0.08 * k(T.n3500 - 0.2, T.liters + 0.3);
      lab('1 LITER OF WATER', S3([0, 1.5, 0.5]), -110, -70, T.liter - 0.2, T.so2 - 0.3, {color: ICE});
      lab('3,500', S3([13, 9, 1.6]), 0, -90, T.n3500, T.so2 - 0.3, {big: true, color: ICE});
      lab('LITERS OF AIR', S3([13, 4, 1.6]), 110, 40, T.liters - 0.1, T.so2 - 0.3);
      lab('SAME HEAT', S3([6, 1, 0.5]), -110, 80, T.liters + 0.4, T.so2 - 0.3, {color: GOLD});
      const pull = k(T.one - 0.2, T.n3500 + 0.4);
      return {...look(S3([mix(2, 20, pull), mix(2.2, 10, pull), mix(7, 72, pull)]), S3([mix(0, 11, pull), mix(0.8, 7, pull), mix(0, -3, pull)]), 26, {focus: 0.5 * (1 - pull)}), punch: t - (T.but - 0.2)};
    }
    if (set === 'ful') {
      const shutK = k(T.shut - 0.1, T.shut + 0.5), open = 1.7 * (1 - shutK); ff.door.rotation.y = -open;
      fCold(t, 1 - shutK); fWarm(t, (1 - shutK) * k(T.so2, T.so2 + 0.6));
      const cool = k(T.chill - 0.2, T.does - 0.4); (fAir.material as THREE.MeshBasicMaterial).color.set(new THREE.Color(FIRE).lerp(new THREE.Color(ICE), cool)); (fAir.material as THREE.MeshBasicMaterial).opacity = 0.1;
      auraM.opacity = 0.05 + 0.12 * k(T.milk - 0.3, T.milk + 0.3) * (0.7 + 0.3 * Math.sin(t * 4));
      auras.forEach((a, i) => (a.visible = t > [T.milk, T.leftovers, T.jars, T.jars][i] - 0.3));
      lab('NOT IN THE AIR', F3([0, 14.5, 1]), -110, -40, T.so2 + 0.2, T.milk - 0.2, {color: FIRE});
      lab('MILK', F3([-1.5, 3.4, 1]), -110, 30, T.milk - 0.1, T.shut);
      lab('LEFTOVERS', F3([0.5, 6.4, 1]), 110, 0, T.leftovers - 0.1, T.shut);
      lab('JARS', F3([1.5, 13.6, 1]), 110, -40, T.jars - 0.1, T.shut);
      lab('CHILLS THE AIR', F3([0, 10.5, 1]), -110, 40, T.chill - 0.1, T.does - 0.3, {color: ICE});
      return cuts([T.so2 - 0.2, T.milk - 0.3, T.shut - 0.2], [
        () => look(F3([56, 10, 10]), F3([0, 8.5, 1]), 26),
        () => look(F3([36, 8, 6 - 2 * k(T.milk, T.jars)]), F3([0, 7.5, 0]), 26, {focus: 0.4}),
        () => look(F3([54, 9, 16]), F3([0, 8.5, 1]), 26),
      ]);
    }
    if (set === 'pow') {
      const g = k(T.say - 0.2, T.no + 0.4); meters.forEach((m) => m.scale.set(1, Math.max(0.01, g * 3), 1));
      lab('EMPTY', P3([-5, 15, 2]), -100, -50, T.does, 1e9); lab('FULL', P3([5, 15, 2]), 100, -50, T.does, 1e9);
      lab('SAME POWER', P3([0, 5, 6.5]), 0, -100, T.same - 0.3, 1e9, {color: GOLD});
      lab('ACEEE', P3([0, 1.5, 6.5]), 0, 90, T.say - 0.1, 1e9);
      return cuts([T.does - 0.2, T.say - 0.2], [() => look(P3([6, 11, 70]), P3([0, 7.5, 0]), 26), () => look(P3([3, 7, 58]), P3([0, 5.5, 3]), 26)]);
    }
    // DARK: lights out; the hour bars grow; the half freezer runs out at 24; jugs fill it; its bar reaches 48
    const run = k(T.n48 - 0.6, T.n48 + 0.6), half = k(T.n24 - 0.6, T.n24 + 0.2), jugK = (i: number) => k(T.jugs - 0.5 + i * 0.18, T.jugs + 0.2 + i * 0.18), extra = k(T.free - 0.3, T.extra + 0.5);
    bars[0].scale.set(Math.max(0.01, run * 8), 1, 1); bars[1].scale.set(Math.max(0.01, half * 4 + extra * 4), 1, 1);
    (bars[1].material as THREE.MeshPhysicalMaterial).emissive.set(extra > 0.05 ? ICE : half > 0.9 && t > T.n24 + 0.4 ? RED : ICE);
    jugs.forEach((j, i) => { const u = jugK(i); j.g.visible = t > T.fill - 0.2; j.g.position.set(j.x, j.y, j.z + 0.2 + (1 - u) * 12); }); // slid in through the open door
    if (zh.glass) zh.glass.visible = !(t > T.fill - 0.4 && t < T.free - 0.2);
    const lights = 1 - k(T.blackout - 0.3, T.blackout + 0.1) * 0.75;
    lab('FULL', Z3([-5, 15.5, 2]), -100, -50, T.with - 0.2, 1e9); lab('HALF FULL', Z3([5, 15.5, 2]), 100, -50, T.half - 0.2, 1e9);
    if (t < T.so3 - 0.2 || t > T.free - 0.3) lab('48 HRS', Z3([-1, 1.4, 7]), -90, -110, T.n48, 1e9, {big: true, color: ICE});
    lab('24 HRS', Z3([5, 1.4, 7]), 90, -110, T.n24, T.free - 0.2, {big: true, color: RED});
    lab('+1 DAY', Z3([9, 1.4, 7]), 90, -110, T.free, 1e9, {big: true, color: ICE});
    lab('WATER JUGS', Z3([5, 11.5, 2]), 110, -30, T.jugs, T.free - 0.1);
    return cuts([T.where - 0.2, T.with - 0.2, T.so3 - 0.2, T.free - 0.3], [
      () => look(Z3([4, 12, 72]), Z3([0, 8, 0]), 26, {key: 0.9 * lights, env: 0.8 * lights}),
      () => look(Z3([0, 9, 66]), Z3([0, 6.5, 2]), 26, {key: 0.35, env: 0.3, lamp: 0.2}),
      () => look(Z3([12, 11, 40]), Z3([5, 8.5, 0]), 26, {key: 0.35, env: 0.3, lamp: 0.3}),
      () => look(Z3([2, 8, 68]), Z3([0, 6, 2]), 26, {key: 0.4, env: 0.3, lamp: 0.2}),
    ]);
  };
  return {scene, update, labels: () => labels, look: true, dof: true};
};

export const Fridge: React.FC<{blur: number}> = ({blur}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  return <AbsoluteFill style={{background: '#000'}}><Stage t={frame / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>;
};
