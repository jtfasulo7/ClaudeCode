import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import data from '../public/prune/words.json';
import {Stage, type Label, type Shot, type World} from './engine/Stage';
import {clamp, fbm, mix, rimmed, rng, smooth, TAU} from './engine/surfaces';
import {beat, Build, copies, glowLine, put, type V3} from './engine/kit';
import {flowing, U} from './engine/fluid';
import {at, type Word} from './timing';

/** Why your fingers prune in the bath. Everyday-series style lock (reels/everyday/STYLE-LOCK.md): the black mannequin,
 * a new picture on every phrase, magnified cut-aways with hairline labels. Sets, far apart, one on screen at a time:
 * BATH (the mannequin in the tub), TIP (one fingertip, big), NERVE (two fingers, one nerve cut), SKIN (the skin cut open),
 * TREAD (tire tread and wet marbles) and PRINT (the same pattern twice). Every moment is read from public/prune/words.json. */
const words: Word[] = data;
const w = (s: string, n = 0) => at(words, s, n);
const T = {
  long: w('long'), run: w('run'), stay: w('stay'), twenty: w('twenty'), look: w('look'), fingertips: w('fingertips'), prunes: w('prunes'), happened: w('happened'), explain: w('explain'),
  guess: w('guess'), soaked: w('soaked'), didnt: w("didn't"), back: w('back'), doctors: w('doctors'), cut: w('cut'), smooth: w('smooth'), so: w('so'), purpose: w('purpose'),
  heres: w("here's"), water2: w('water', 1), sweat: w('sweat'), notice: w('notice'), tiny: w('tiny'), tighten: w('tighten'), less: w('less'), outer: w('outer'), tied: w('tied'), folds: w('folds'),
  why2: w('why', 1), rain: w('rain'), grooves: w('grooves'), tread: w('tread'), grip: w('grip'), experiment: w('experiment'), marbles: w('marbles'), another: w('another'), nobody: w("nobody's"),
  but3: w('but', 2), barely: w('barely'), y2025: w('2025'), twice: w('twice'), apart: w('apart'), came: w('came'), pattern: w('pattern'), your9: w('bath', 2), second: w('second'), end: words[words.length - 1].e,
};
export const PRUNE = {total: T.end + 1.4};

const BATH: V3 = [0, 0, 0], TIP: V3 = [400, 0, 0], NERVE: V3 = [800, 0, 0], SKIN: V3 = [0, 0, -400], TREAD: V3 = [-400, 0, 0], PRINT: V3 = [0, 0, 400];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const ZOOM = 2.7; // shots were framed for a wider lens; the portrait frame is only 0.56 as wide as tall
const ICE = '#8fe3ff', BLOOD = '#ff5a5a', GOLD = '#ffd27a', SKINC = '#e9c2a2';

/** A fingertip, pad facing +z, tip up. Morph target 0 sinks valleys along a fixed set of curves: the wrinkles. Same seed, same wrinkles. */
const R = 2.2, LEN = 5, NAIL = new THREE.MeshPhysicalMaterial({color: '#6f7886', roughness: 0.15, clearcoat: 1});
const wrinkleCurves = (seed: number) => { const r = rng(seed); return Array.from({length: 9}, (_, i) => { const x0 = -1.75 + i * 0.44 + (r() - 0.5) * 0.12, ph = r() * TAU, a = 0.12 + r() * 0.12;
  return (y: number) => x0 * (1 - 0.35 * smooth(1.6, 3.6, y)) + a * Math.sin(y * 1.4 + ph) + 0.08 * Math.sin(y * 3.3 + ph * 2); }); };
const padZ = (x: number, y: number) => Math.sqrt(Math.max(0, R * R - x * x - Math.max(0, y - LEN / 2) ** 2));
const fingertip = (seed: number, mat: THREE.Material) => {
  const g = new THREE.CapsuleGeometry(R, LEN, 24, 96), p = g.attributes.position, n = g.attributes.normal, target = new Float32Array(p.count * 3), curves = wrinkleCurves(seed);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let d = 9;
    for (const c of curves) d = Math.min(d, Math.abs(x - c(y)));
    const pad = smooth(-0.2, 0.9, z / R) * smooth(-3.4, -2.2, y), dep = 0.5 * Math.exp(-(d * d) / 0.009) * pad + 0.03 * fbm(x * 0.3, y * 0.3, 3, 3) * pad;
    target[i * 3] = -n.getX(i) * dep; target[i * 3 + 1] = -n.getY(i) * dep; target[i * 3 + 2] = -n.getZ(i) * dep;
  }
  g.morphAttributes.position = [new THREE.BufferAttribute(target, 3)]; g.morphTargetsRelative = true;
  const m = new THREE.Mesh(g, mat); m.morphTargetInfluences = [0]; m.castShadow = true;
  const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16).scale(1.55, 2.2, 0.35), NAIL); nail.position.set(0, 2.3, -R + 0.12); m.add(nail);
  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 1.1, 24, 48, 1, true), mat); stalk.position.y = -LEN / 2 - 12; m.add(stalk); // the rest of the finger, down into the water
  const lines = curves.map((c) => glowLine(Array.from({length: 40}, (_, j) => { const y = -2.2 + (j / 39) * 5.2, x = c(y); return [x, y, padZ(x, y) + 0.04] as V3; }), GOLD, 1.6));
  return {m, lines, set: (k: number) => { m.morphTargetInfluences![0] = k; }};
};

const build = (): World => {
  const scene = new THREE.Scene(), r = rng(11);
  const sets = [BATH, TIP, NERVE, SKIN, TREAD, PRINT].map((p) => { const g = new THREE.Group(); g.position.set(...p); scene.add(g); return g; });
  const [bath, tip, nerve, skin, tread, print] = sets;
  const sil = rimmed({color: '#15181d', roughness: 0.6}, '#3f6fa8', 2.2), finger = rimmed({color: '#4a525e', roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2}, '#5a86c0', 2.6);
  const waterM = new THREE.MeshPhysicalMaterial({color: '#5fa9d6', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.82, emissive: '#0b2a40', emissiveIntensity: 0.5});

  // ---------- BATH: a white tub, the water, a tap, a clock on the wall; the mannequin lies back in it ----------
  const porcelain = new THREE.MeshPhysicalMaterial({color: '#e9edf0', roughness: 0.2, clearcoat: 0.8});
  const tub = new Build(2); tub.box(porcelain, 26, 7, 1.2, [0, 3.5, 6.4], [0, 0, 0], 0.5); tub.box(porcelain, 26, 7, 1.2, [0, 3.5, -6.4], [0, 0, 0], 0.5);
  tub.box(porcelain, 1.2, 7, 14, [12.4, 3.5, 0], [0, 0, 0], 0.5); tub.box(porcelain, 1.2, 7, 14, [-12.4, 3.5, 0], [0, 0, 0], 0.5); tub.box(porcelain, 26, 1, 14, [0, 0.5, 0], [0, 0, 0], 0.4); bath.add(tub.done());
  const surfaceG = new THREE.PlaneGeometry(23.6, 11.6, 80, 40).rotateX(-Math.PI / 2), surface = new THREE.Mesh(surfaceG, waterM); surface.position.y = 5.2; bath.add(surface);
  const tap = new Build(2), chrome = new THREE.MeshPhysicalMaterial({color: '#c9d1d8', metalness: 1, roughness: 0.15}); tap.cyl(chrome, 0.45, 4, [11.8, 9, -4.5], 'y', 24); tap.cyl(chrome, 0.4, 3, [10.6, 10.8, -4.5], 'x', 24); bath.add(tap.done());
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 5.6, 16, 1, true), flowing('#bfe6ff', 3, 1.4, 0.75)); stream.position.set(9.2, 8.0, -4.5); bath.add(stream);
  const clock = new THREE.Group(), face = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshStandardMaterial({color: '#dfe4e8', roughness: 0.6})); clock.add(face);
  const handM = new THREE.MeshBasicMaterial({color: '#15181d'}), minute = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.05).translate(0, 1.0, 0.05), handM), hour = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 0.05).translate(0, 0.65, 0.06), handM);
  clock.add(minute, hour); for (let i = 0; i < 12; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 0.04), handM); const a = (i / 12) * TAU; tk.position.set(Math.sin(a) * 2.2, Math.cos(a) * 2.2, 0.03); tk.rotation.z = -a; clock.add(tk); }
  clock.position.set(-4, 15, -8); bath.add(clock);
  const headG = new THREE.SphereGeometry(1, 128, 96), hp = headG.attributes.position, q = new THREE.Vector3();
  for (let i = 0; i < hp.count; i++) { // the series mannequin (Voice.tsx): brow, nose, lips, chin, facing +x
    q.fromBufferAttribute(hp, i); const low = smooth(0.1, -0.7, q.y), side = q.z * q.z;
    let x = q.x * 4.3 + low * Math.max(0, q.x) * 0.6 - low * Math.max(0, -q.x) * 1.6; const y = q.y * 5.4 + 0.6, z = q.z * 3.9 * mix(1, 0.8, low);
    x += 0.95 * Math.exp(-((q.y + 0.12) ** 2) / 0.012 - side / 0.008) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y - 0.28) ** 2) / 0.01 - side / 0.06) * smooth(0.5, 0.9, q.x) + 0.3 * Math.exp(-((q.y + 0.47) ** 2) / 0.004 - side / 0.03) * smooth(0.6, 0.95, q.x) + 0.35 * Math.exp(-((q.y + 0.78) ** 2) / 0.01 - side / 0.05) * smooth(0.4, 0.9, q.x);
    hp.setXYZ(i, x, y, z);
  }
  headG.computeVertexNormals();
  const person = new THREE.Group(), head = new THREE.Mesh(headG, sil), body = new Build(2); body.cyl(sil, 1.9, 4.5, [-0.3, -6.4, 0], 'y', 40, 2.3); body.box(sil, 8.5, 12, 14, [-0.8, -14, 0], [0, 0, 0.12], 3);
  const headPivot = new THREE.Group(); headPivot.position.set(0, -4, 0); head.position.set(0, 4, 0); headPivot.add(head); person.add(headPivot, body.done());
  person.scale.setScalar(0.55); person.position.set(-8.5, 7.2, 0); person.rotation.z = -1.05; bath.add(person); // lying back against the end of the tub, face up toward the ceiling
  const hand = new Build(2); hand.box(finger, 2.2, 2.6, 0.9, [0, 0, 0], [0, 0, 0], 0.4); [-0.75, -0.25, 0.25, 0.75].forEach((x, i) => hand.cyl(finger, 0.26, 2.2 - Math.abs(i - 1.5) * 0.25, [x, 2.4 - Math.abs(i - 1.5) * 0.12, 0], 'y', 16)); hand.cyl(finger, 0.3, 1.6, [-1.3, 0.6, 0], 'y', 16);
  const palm = hand.done(); bath.add(palm); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 1, 20), finger); bath.add(arm);
  const STEAM = 40, steam = copies(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({color: '#cfe4f2', transparent: true, opacity: 0.008, depthWrite: false}), STEAM, false); bath.add(steam);
  const steamP = Array.from({length: STEAM}, () => [(r() - 0.5) * 20, r(), (r() - 0.5) * 9, 1 + r() * 1.5]);

  // ---------- TIP: one fingertip, big, with drops of water on it ----------
  const big = fingertip(7, finger); tip.add(big.m); big.lines.forEach((l) => tip.add(l.line));
  const DR = 26, drops = copies(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshPhysicalMaterial({color: '#cfeeff', roughness: 0, transmission: 0.6, transparent: true, opacity: 0.7, clearcoat: 1}), DR, false); tip.add(drops);
  const dropP = Array.from({length: DR}, () => { const x = (r() - 0.5) * 3.2, y = -2 + r() * 4.5; return [x, y, padZ(x, y) + 0.12, 0.6 + r() * 0.8]; });

  // ---------- NERVE: two fingers in water; the left nerve is whole, the right one is cut ----------
  const left = fingertip(7, finger), right = fingertip(7, finger); left.m.position.set(-3.2, 0, 0); right.m.position.set(3.2, 0, 0); nerve.add(left.m, right.m);
  const nerveLine = (x: number, gap: boolean) => { const pts: V3[] = Array.from({length: 40}, (_, j) => { const y = -9 + j * 0.3; return [x + 0.15 * Math.sin(y * 1.7), y, padZ(0, Math.min(y, 2)) + 0.25]; });
    return gap ? [glowLine(pts.slice(0, 16), ICE, 2), glowLine(pts.slice(21), ICE, 2)] : [glowLine(pts, ICE, 2)]; };
  const nl = nerveLine(-3.2, false), nr = nerveLine(3.2, true); [...nl, ...nr].forEach((g) => nerve.add(g.line));
  const dipM = new THREE.MeshPhysicalMaterial({color: '#5fa9d6', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.55, emissive: '#0b2a40', emissiveIntensity: 0.5, depthWrite: false});
  const nWater = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), dipM); nWater.position.set(0, -0.6, 0); nerve.add(nWater);
  const tWater = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), dipM); tWater.position.set(0, -1.2, 0); tip.add(tWater);
  const pulse = copies(new THREE.SphereGeometry(0.13, 12, 8), new THREE.MeshBasicMaterial({color: '#ffffff'}), 4, false); nerve.add(pulse);

  // ---------- SKIN: the fingertip skin cut open. Outer layer on top, pores through it, vessels and a nerve beneath ----------
  const W = 30, outerG = new THREE.BoxGeometry(W, 1.4, 8, 240, 4, 4), op = outerG.attributes.position, fold = new Float32Array(op.count * 3), ANCH = Array.from({length: 9}, (_, i) => -12 + i * 3);
  for (let i = 0; i < op.count; i++) { const x = op.getX(i); let d = 9; for (const a of ANCH) d = Math.min(d, Math.abs(x - a)); fold[i * 3 + 1] = -1.6 * Math.exp(-(d * d) / 0.5) - 0.9; }
  outerG.morphAttributes.position = [new THREE.BufferAttribute(fold, 3)]; outerG.morphTargetsRelative = true;
  const outer = new THREE.Mesh(outerG, new THREE.MeshPhysicalMaterial({color: SKINC, roughness: 0.55, sheen: 0.5, sheenColor: new THREE.Color('#fff0e0')})); outer.morphTargetInfluences = [0]; outer.position.y = 0.7; skin.add(outer);
  const under = new THREE.Mesh(new THREE.BoxGeometry(W, 8, 8), new THREE.MeshPhysicalMaterial({color: '#d98f86', roughness: 0.6, sheen: 0.6, sheenColor: new THREE.Color('#ffc0b0'), emissive: '#2a0808', emissiveIntensity: 0.5}));
  under.geometry.translate(0, -4, 0); skin.add(under); // its top sinks when the vessels tighten
  const VES = [-10.5, -4.5, 1.5, 7.5].map((x) => { const v = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 8.4, 28).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({color: '#c0262d', roughness: 0.3, clearcoat: 0.6, emissive: '#3a0306', emissiveIntensity: 0.6})); v.position.set(x, -3.2, 0); skin.add(v); return v; });
  const PORES = [-13.5, -7.5, -1.5, 4.5, 10.5], poreM = new THREE.MeshStandardMaterial({color: '#6b4a3a', roughness: 0.8});
  PORES.forEach((x) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 4.8, 12), poreM); p.position.set(x, -0.9, 4.05); skin.add(p); });
  const WD = 60, wdots = copies(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({color: '#7fd0ff'}), WD, false); skin.add(wdots);
  const skinNerve = glowLine(Array.from({length: 80}, (_, j) => { const x = -14 + j * 0.36; return [x, -6.4 + 0.35 * Math.sin(x * 0.9), 4.1] as V3; }), ICE, 2.2); skin.add(skinNerve.line);
  const twigs = [-10.5, -4.5, 1.5, 7.5].map((x) => { const g = glowLine([[x, -6.4 + 0.35 * Math.sin(x * 0.9), 4.1], [x + 0.4, -5.2, 4.1], [x + 0.1, -4.3, 4.1]], ICE, 1.6); skin.add(g.line); return g; });
  const anchors = ANCH.map((x) => { const g = glowLine([[x, 0.2, 4.1], [x, -1.2, 4.1]], GOLD, 1.6); skin.add(g.line); return {g, x}; });
  const cutFace = new THREE.Mesh(new THREE.PlaneGeometry(W, 0.01), poreM); skin.add(cutFace);
  const sPulse = copies(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({color: '#ffffff'}), 3, false); skin.add(sPulse);

  // ---------- TREAD: a tire's tread on a wet road; a bowl of wet marbles ----------
  const rubber = new THREE.MeshPhysicalMaterial({color: '#1a1c20', roughness: 0.75}), road = new THREE.Mesh(new THREE.PlaneGeometry(40, 30).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({color: '#2b2e33', roughness: 0.25, clearcoat: 1})); road.position.y = -0.01; tread.add(road);
  const tire = new Build(2); for (let i = 0; i < 6; i++) tire.box(rubber, 2.2, 1.6, 10, [-6.5 + i * 2.6, 0.8, 0], [0, 0, 0], 0.2); tire.box(rubber, 16, 1.2, 10, [0, 2.2, 0], [0, 0, 0], 0.3); tread.add(tire.done());
  const groove = Array.from({length: 5}, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 12).rotateX(-Math.PI / 2), flowing('#7fd0ff', 4, 1.2, 0.85)); m.position.set(-5.2 + i * 2.6, 0.02, 0); tread.add(m); return m; });
  const bowlM = new THREE.MeshPhysicalMaterial({color: '#e8f4fa', roughness: 0.05, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false});
  const bowls = [-6, 6].map((x) => { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(4, 48, 24, 0, TAU, Math.PI / 2, Math.PI / 2), bowlM), wv = new THREE.Mesh(new THREE.CircleGeometry(3.6, 48).rotateX(-Math.PI / 2), waterM);
    wv.position.y = -1.2; g.add(b, wv); g.position.set(x, 4, 18); tread.add(g); return g; });
  const MB = 14, marbles = copies(new THREE.SphereGeometry(0.55, 24, 16), new THREE.MeshPhysicalMaterial({color: '#9fd8ff', roughness: 0, transmission: 0.5, clearcoat: 1, transparent: true, opacity: 0.85}), MB, false); tread.add(marbles);
  const grab = fingertip(7, finger); grab.m.scale.setScalar(0.45); tread.add(grab.m);

  // ---------- PRINT: the vessels under the skin, then the same fingertip on two days ----------
  const ghost = new THREE.MeshPhysicalMaterial({color: '#2b3038', roughness: 0.3, transparent: true, opacity: 0.35, depthWrite: false});
  const vtip = fingertip(7, ghost); print.add(vtip.m); vtip.m.children.forEach((c) => (c.visible = c.position.y < 0)); // see-through tip: no opaque nail showing through
  const vessels = Array.from({length: 7}, (_, i) => { const x0 = -1.6 + i * 0.55, pts: V3[] = Array.from({length: 30}, (_, j) => { const y = -3 + j * 0.2; return [x0 + 0.25 * Math.sin(y * 1.3 + i), y, padZ(x0, y) + 0.08]; }); const g = glowLine(pts, BLOOD, 2.2); print.add(g.line); return g; });
  const day = [-4.6, 4.6].map((x) => { const f = fingertip(7, finger); f.m.position.x = x + 20; print.add(f.m); f.lines.forEach((l) => { l.line.position.x = x + 20; print.add(l.line); }); return f; });

  // ---------- each frame ----------
  let labels: Label[] = [];
  const look = (from: V3, to: V3, fov: number, extra: Partial<Shot> = {}): Shot => {
    const d = [from[0] - to[0], from[1] - to[1], from[2] - to[2]], D = Math.hypot(...d);
    return {at: to, dist: D * ZOOM, az: (Math.atan2(d[0], d[2]) * 180) / Math.PI, el: (Math.asin(d[1] / D) * 180) / Math.PI, fov, fog: '#0e1013', haze: 0.02, env: 0.8, key: 0.9, ...extra};
  };
  const update = (t: number): Shot => {
    U.t.value = t;
    const k = (a: number, b: number) => smooth(a, b, t), L: Label[] = []; labels = L;
    const lab = (text: string, p: V3, dx: number, dy: number, a: number, b = 1e9, extra: Partial<Label> = {}) => { const o = k(a, a + 0.3) * (1 - k(b - 0.2, b)); if (o > 0) L.push({text, at: p, dx, dy, k: o, ...extra}); };
    const FLASH = 1.0; // startling cold open: a pruned fingertip, water running off it, before the story starts in the bath
    const set = t < FLASH ? 'tip' : t < T.guess - 0.2 ? 'bath' : t < T.back - 0.2 ? 'tip' : t < T.heres - 0.2 ? 'nerve' : t < T.why2 - 0.2 ? 'skin' : t < T.but3 - 0.2 ? 'tread' : 'print';
    bath.visible = set === 'bath'; tip.visible = set === 'tip'; nerve.visible = set === 'nerve'; skin.visible = set === 'skin'; tread.visible = set === 'tread'; print.visible = set === 'print';
    const b3 = (p: V3) => add(BATH, p), t3 = (p: V3) => add(TIP, p), n3 = (p: V3) => add(NERVE, p), s3 = (p: V3) => add(SKIN, p), r3 = (p: V3) => add(TREAD, p), p3 = (p: V3) => add(PRINT, p);

    // bath: tap runs until "stay"; the clock jumps twenty minutes; a hand lifts out; the head tips down to look; steam drifts
    stream.visible = t < T.stay; const spin = k(T.twenty - 0.1, T.twenty + 0.9); minute.rotation.z = -spin * TAU * (20 / 60) - 0.3; hour.rotation.z = -1.9 - spin * TAU * (20 / 720);
    const lift = k(T.look - 0.2, T.look + 0.9), HB: V3 = [-1.5, mix(3.5, 9.5, lift), 2.5]; palm.position.set(...HB); palm.rotation.set(0, -0.3, -0.25 * (1 - lift));
    { const a = new THREE.Vector3(-4.5, 3.8, 2.6), b = new THREE.Vector3(HB[0], HB[1] - 1.2, HB[2]), d = b.clone().sub(a); arm.position.copy(a.clone().add(b).multiplyScalar(0.5)); arm.scale.set(1, d.length(), 1); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }
    headPivot.rotation.z = -0.55 * k(T.look, T.look + 0.6) - 0.18 * k(T.happened, T.explain) * Math.sin(Math.min(1, k(T.happened, T.explain)) * Math.PI); // looks down at the hand, then a small puzzled tilt
    const sp = surfaceG.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), z = sp.getZ(i); sp.setY(i, 0.08 * Math.sin(x * 0.9 + t * 1.6) * Math.cos(z * 1.1 - t * 1.2) + (t < T.stay ? 0.12 * Math.sin(Math.hypot(x - 9.2, z + 4.5) * 3 - t * 9) * Math.exp(-Math.hypot(x - 9.2, z + 4.5) * 0.4) : 0)); }
    sp.needsUpdate = true; surfaceG.computeVertexNormals();
    steamP.forEach(([x, y0, z, s], i) => { const y = ((y0 + t * 0.07) % 1); put(steam, i, x + Math.sin(t * 0.4 + i) * 0.8, 6 + y * 12, z, s * (1 + y * 2) * Math.sin(y * Math.PI)); });

    // tip: the fingertip wrinkles in the bath; on "guess" drops sit on it and run off; the gold wrinkle lines stay hidden until the end
    const wr = set === 'bath' ? k(T.fingertips - 0.2, T.prunes + 0.3) : 1; big.set(set === 'tip' ? 1 : wr); big.lines.forEach((l) => l.show(0, 0));
    dropP.forEach(([x, y, z, s], i) => { const slide = (t < FLASH ? k(0.05, FLASH) : k(T.didnt, T.didnt + 1.2)) * (0.5 + (i % 3) * 0.4); put(drops, i, x, y - slide * 3, z, s * (1 - k(T.didnt + 0.4, T.didnt + 1.4) * 0.6)); });

    // nerve: both fingers start smooth; the whole-nerve finger wrinkles on "cut", the cut one never does; pulses run up the whole nerve on "so your nerves"
    left.set(k(T.cut, T.smooth + 0.4)); right.set(0); left.lines.forEach((l) => l.show(0, 0)); right.lines.forEach((l) => l.show(0, 0));
    [...nl, ...nr].forEach((g) => g.show(0.9, clamp((t - T.doctors + 0.2) * 1.2)));
    for (let i = 0; i < 4; i++) { const u = ((t - T.so) * 0.9 + i * 0.25) % 1, on = t > T.so && t < T.heres ? 1 : 0; put(pulse, i, -3.2 + 0.15 * Math.sin((-9 + u * 11.7) * 1.7), -9 + u * 11.7, padZ(0, Math.min(-9 + u * 11.7, 2)) + 0.3, on * 0.9); }

    // skin: water dots run down the pores; the nerve fires; the vessels narrow; the layer beneath sinks; the tied-down outer layer folds
    const inflow = k(T.water2 - 0.2, T.sweat + 0.8);
    for (let i = 0; i < WD; i++) { const pi = i % PORES.length, u = clamp(((i / WD) * 3 + t * 0.6) % 1), y = 3 - u * 5.5 * inflow; put(wdots, i, PORES[pi] + (u < 0.05 ? (i % 5 - 2) * 0.3 : 0), u < 0.08 ? 3 - u * 10 : y, 4.15, inflow * (u < 0.95 ? 1 : 0)); }
    skinNerve.show(0.9, clamp((t - T.water2) * 0.8)); const fire = k(T.notice - 0.2, T.notice + 0.4);
    twigs.forEach((g) => g.show(0.9 * fire, fire));
    for (let i = 0; i < 3; i++) { const u = ((t - T.notice) * 0.7 + i / 3) % 1, on = t > T.notice && t < T.less ? 1 : 0; put(sPulse, i, -14 + u * 28, -6.4 + 0.35 * Math.sin((-14 + u * 28) * 0.9), 4.2, on); }
    const squeeze = k(T.tiny, T.tighten + 0.3); VES.forEach((v) => { const s = mix(1, 0.45, squeeze); v.scale.set(1, s, s); });
    const sink = k(T.less, T.less + 1.6); under.scale.y = mix(1, 0.86, sink);
    const folded = k(T.tied + 0.4, T.folds + 0.3); outer.morphTargetInfluences![0] = folded * 0.9; outer.position.y = 0.7 - sink * 0.9 * (1 - folded);
    anchors.forEach((a) => a.g.show(0.95 * k(T.tied - 0.2, T.tied + 0.3), 1)); anchors.forEach((a) => { a.g.line.position.y = -folded * 2.1 - sink * 0.6 * (1 - folded); });

    // tread: water runs out of the grooves; marbles move from the left bowl to the right one, then a grey rerun shows no gain
    groove.forEach((g) => (g.visible = t > T.grooves - 0.3));
    const mv = k(T.experiment, T.another); for (let i = 0; i < MB; i++) { const done = clamp(mv * MB - i), sx = mix(-6, 6, smooth(0, 1, done)), hop = Math.sin(clamp(done) * Math.PI) * 4;
      put(marbles, i, sx + ((i % 4) - 1.5) * 0.9, 3.3 + hop + Math.floor(i / 4) * 0.4, 18 + ((i * 7) % 5 - 2) * 0.6, 1); }
    const cur = clamp(mv * MB) % 1, carry = Math.floor(mv * MB); grab.set(1); grab.m.position.set(mix(-6, 6, smooth(0, 1, cur)) + 0.6, 6.5 + Math.sin(cur * Math.PI) * 4, 18 + ((carry * 7) % 5 - 2) * 0.6); grab.m.rotation.z = Math.PI;
    grab.m.visible = t > T.experiment && t < T.another + 0.2;

    // print: the vessels light up under a see-through tip; then two days, same pattern, gold lines traced on both; then one tip, its wrinkles a fingerprint
    vtip.set(0.6); vtip.lines.forEach((l) => l.show(0, 0)); vessels.forEach((g, i) => g.show(0.95 * k(T.but3, T.but3 + 0.4), clamp((t - T.but3 - 0.2 - i * 0.05) * 1.2)));
    day.forEach((d, j) => { d.set(k(T.twice + j * 0.6, T.apart + j * 0.6 + 0.4)); d.lines.forEach((l) => l.show(0.95 * k(T.came, T.pattern), clamp((t - T.came) * 0.9))); });
    big.lines.forEach((l) => l.show(0, 0));

    // ---------- camera and labels, phrase by phrase: a new picture on every phrase, a small punch on each cut ----------
    const cuts = (times: number[], shots: (() => Shot)[]) => { const b = beat(t, times); return {...shots[b.i](), punch: b.since}; };
    if (set === 'bath') {
      if (t > T.look) lab('20 MINUTES', b3([-4, 12, -8]), -90, 40, T.twenty + 0.2, T.look + 0.3, {color: ICE});
      if (t > T.fingertips - 0.1 && t < T.happened) lab('FINGERTIPS', b3([HB[0] + 0.2, HB[1] + 3.2, HB[2] + 0.5]), 120, -40, T.fingertips, T.happened);
      return cuts([0, T.run - 0.1, T.stay - 0.1, T.twenty - 0.1, T.look - 0.1, T.fingertips - 0.1, T.happened - 0.1], [
        () => look(b3([14, 12.5, 6]), b3([9.5, 7.5, -4.5]), 22), // the cold open cuts straight to the tap
        () => look(b3([14, 12.5, 6]), b3([9.5, 7.5, -4.5]), 22),
        () => look(b3([-2, 16, 20]), b3([-7, 9.5, 0]), 22),
        () => look(b3([-3, 15.5, 6]), b3([-4, 15, -8]), 22),
        () => look(b3([3, 13, 22]), b3([-2, 8, 1]), 24),
        () => look(b3([HB[0] + 1, HB[1] + 1.4, HB[2] + 9.5]), b3([HB[0], HB[1] + 1.4, HB[2]]), 22, {focus: 0.6}),
        () => look(b3([6, 14, 18]), b3([-4, 9.5, 1]), 24),
      ]);
    }
    if (set === 'tip') {
      if (t < FLASH) return {...look(t3([3.2 - 1.2 * k(0, FLASH), 4 - 1.2 * k(0, FLASH), 10.5 - 2.5 * k(0, FLASH)]), t3([0, 0.4, 0]), 26, {focus: 0.5}), punch: t};
      lab('WATER SOAKING IN?', t3([1.2, -1, 2.4]), 140, 40, T.guess, T.didnt);
      lab('NOT SWELLING', t3([0, 2.5, 2.2]), -150, -30, T.didnt + 0.1, 1e9, {color: ICE});
      return cuts([T.guess - 0.2, T.didnt - 0.1], [() => look(t3([6, 6, 13.0]), t3([0, 0.3, 0]), 26, {focus: 0.5}), () => look(t3([1, 8, 11.0]), t3([0, 0.6, 0]), 26, {focus: 0.5})]);
    }
    if (set === 'nerve') {
      lab('1930S', n3([0, 5, 0]), 0, -60, T.back, T.doctors + 0.6, {big: true, color: GOLD});
      lab('NERVE', n3([-3.2, -6, 2.5]), -110, 30, T.doctors + 0.3, T.so);
      lab('NERVE CUT', n3([3.2, -4, 2.5]), 120, 30, T.cut, T.so, {color: BLOOD});
      lab('STAYS SMOOTH', n3([3.2, 3.5, 2]), 110, -50, T.smooth, T.heres);
      lab('WRINKLES', n3([-3.2, 3.5, 2]), -110, -50, T.smooth, T.heres, {color: GOLD});
      return cuts([T.back - 0.2, T.doctors - 0.1, T.cut - 0.1, T.smooth - 0.1, T.so - 0.1], [
        () => look(n3([3, 7, 34.0]), n3([0, 0, 0]), 26), () => look(n3([1, 3, 22.0]), n3([0, -3, 0]), 26), () => look(n3([8, 2, 14.0]), n3([3.2, -3.5, 0]), 24, {focus: 0.5}),
        () => look(n3([3, 8, 24.0]), n3([0, 0.5, 0]), 26), () => look(n3([-3, 0, 16.0]), n3([-3.2, -2, 0]), 24, {focus: 0.5}),
      ]);
    }
    if (set === 'skin') {
      lab('MAGNIFIED ILLUSTRATION', s3([-13, -7.8, 4]), 1, 0, T.heres, 1e9, {k: 0.5});
      lab('SWEAT PORE', s3([-1.5, -1.5, 4.2]), 120, -40, T.sweat - 0.3, T.tiny);
      lab('WATER', s3([4.5, 1.6, 4.2]), 110, -60, T.water2, T.notice, {color: '#7fd0ff'});
      lab('NERVE', s3([-8, -6.5, 4.2]), -100, 50, T.notice - 0.2, T.less, {color: ICE});
      lab('BLOOD VESSEL', s3([1.5, -2.2, 4.2]), 120, -50, T.tiny, T.outer, {color: BLOOD});
      lab('OUTER LAYER', s3([-4, 1.3, 4.2]), -110, -60, T.outer, T.folds + 0.6);
      lab('TIED DOWN', s3([3, -0.6, 4.2]), 120, 50, T.tied, T.why2, {color: GOLD});
      return cuts([T.heres - 0.2, T.water2 - 0.1, T.notice - 0.1, T.tiny - 0.1, T.less - 0.1, T.outer - 0.1, T.tied - 0.1, T.folds - 0.3], [
        () => look(s3([0, 4, 40]), s3([0, -2, 0]), 26), () => look(s3([-1, 2, 22]), s3([-1, 0, 0]), 24, {focus: 0.4}), () => look(s3([-6, -4, 20]), s3([-5, -5.5, 0]), 24),
        () => look(s3([3, -1, 18]), s3([2, -3, 0]), 24, {focus: 0.5}), () => look(s3([0, 0, 30]), s3([0, -3, 0]), 26), () => look(s3([-4, 4, 20]), s3([-3, 0.5, 0]), 24),
        () => look(s3([2, 2, 20]), s3([2, -0.5, 0]), 24), () => look(s3([0, 6, 30]), s3([0, -0.5, 0]), 26),
      ]);
    }
    if (set === 'tread') {
      lab('RAIN TREADS', r3([0, 3, 0]), 0, -90, T.rain, T.grooves + 0.2, {color: GOLD});
      lab('WATER OUT', r3([0, 0.2, 5]), 120, 40, T.grooves, T.grip + 0.2, {color: '#7fd0ff'});
      lab('WRINKLY FINGERS', r3([-6, 8, 18]), -60, -60, T.experiment, T.another - 0.1);
      lab('FASTER', r3([6, 7, 18]), 80, -70, T.marbles, T.another - 0.1, {big: true, color: GOLD});
      lab('NO DIFFERENCE', r3([0, 7, 18]), 0, -80, T.another + 0.2, T.but3, {big: true, color: '#9aa3ad'});
      return cuts([T.why2 - 0.2, T.rain - 0.1, T.tread - 0.1, T.experiment - 0.1, T.marbles - 0.1, T.another - 0.1], [
        () => look(r3([0, 6, 26]), r3([0, 1, 4]), 26),
        () => look(r3([0, 12, 18]), r3([0, 1, 0]), 26), () => look(r3([7, 5, 10]), r3([1, 0.5, 0]), 24, {focus: 0.4}),
        () => look(r3([0, 14, 36]), r3([0, 4, 18]), 26), () => look(r3([4, 9, 28]), r3([3, 4, 18]), 24), () => look(r3([0, 16, 38]), r3([0, 4, 18]), 26, {env: 0.5, key: 0.6}),
      ]);
    }
    lab('BLOOD VESSELS', p3([1.2, -1, 2]), 120, 40, T.barely - 0.4, T.y2025);
    lab('2025', p3([20, 6, 0]), 0, -40, T.y2025, T.twice + 0.4, {big: true, color: GOLD});
    lab('DAY 1', p3([15.4, -4, 2]), 0, 60, T.twice, T.your9);
    lab('DAY 2', p3([24.6, -4, 2]), 0, 60, T.apart, T.your9);
    lab('SAME PATTERN', p3([20, 4.5, 2]), 0, -60, T.pattern, T.your9, {color: GOLD});
    return cuts([T.but3 - 0.2, T.barely - 0.2, T.y2025 - 0.1, T.twice - 0.1, T.came - 0.1, T.your9 - 0.1], [
      () => look(p3([3, 2, 13]), p3([0, 0.5, 0]), 26), () => look(p3([0, 0, 10]), p3([0, 0, 0]), 26, {focus: 0.4}),
      () => look(p3([20, 2, 30]), p3([20, 0.5, 0]), 26), () => look(p3([18, 0, 24]), p3([20, 0.3, 0]), 26), () => look(p3([20, 1, 22]), p3([20, 0.5, 0]), 26),
      () => look(p3([25.6, 1, 10]), p3([24.6, 0.6, 0]), 26, {focus: 0.5}),
    ]);
  };
  return {scene, update, labels: () => labels, look: true, dof: true};
};

export const Prune: React.FC<{blur: number}> = ({blur}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig();
  return <AbsoluteFill style={{background: '#000'}}><Stage t={frame / fps} fps={fps} width={width} height={height} build={build} blur={blur} /></AbsoluteFill>;
};
